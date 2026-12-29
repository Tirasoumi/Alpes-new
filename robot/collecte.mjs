// Robot de GrosseCarte : une fois par mois, copie les pistes de ski (OpenStreetMap, extrait de Geofabrik) et les refuges, courses et itinéraires à VTT et à raquettes (Camptocamp).
// Il range tout avec src/partage.js, le même code que l'appli. Voir robot/CONNAISSANCES.md.
//   node robot/collecte.mjs <dossier de sortie> [--sauf ski,c2c,vtt,raquettes,courses,topos,cascades,vol] ou [--seul escalade]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createReadStream, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as LIEUX from './lieux.mjs';
const P = createRequire(import.meta.url)('../src/partage.js');

const D = process.argv[2] || 'donnees', sauf = process.argv[3] === '--sauf' ? process.argv[4].split(',') : [];
const seul = process.argv[3] === '--seul' ? process.argv[4] : '';
const AGENT = 'GrosseCarte-robot/1 (+https://github.com/Tirasoumi/Alpes-new)';
// Tous les pays de l'appli, du plus grand au plus petit : 30 Go en tout, un seul à la fois sur le disque
const PAYS_OSM = 'france germany poland italy netherlands spain czech-republic united-kingdom norway sweden austria finland ukraine switzerland portugal belgium romania greece denmark hungary slovakia croatia slovenia serbia belarus bosnia-herzegovina bulgaria lithuania latvia estonia ireland-and-northern-ireland albania luxembourg iceland moldova macedonia montenegro kosovo cyprus andorra liechtenstein malta faroe-islands isle-of-man guernsey-jersey azores monaco'.split(' ');
const ILES = { canaries: 'https://download.geofabrik.de/africa/canary-islands-latest.osm.pbf' };
const EXTRAITS = [...PAYS_OSM.map(n => ['', n + '/'].map(d => `https://download.geofabrik.de/europe/${d}${n}-latest.osm.pbf`)), ...Object.values(ILES).map(u => [u, u])]; // deux adresses possibles : Geofabrik range peu à peu chaque pays dans son dossier
const C2C = process.env.C2C || P.C2C, PAUSE = +(process.env.PAUSE ?? 500), DEBUT = Date.now(), LIMITE = +(process.env.LIMITE_MIN || 150) * 6e4;
const attendre = ms => new Promise(r => setTimeout(r, ms)), jour = new Date().toISOString().slice(0, 10), journal = [];
const dire = t => { const l = `${new Date().toISOString().slice(11, 19)} ${t}`; journal.push(l); console.log(l) };
const lire = (f, x) => { try { return JSON.parse(readFileSync(join(D, f), 'utf8')) } catch { return x } };
const ecrire = (f, v) => { const p = join(D, f); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, JSON.stringify(v)) };
const tard = () => Date.now() - DEBUT > LIMITE;

async function demander(url, o = {}, ms = 60000) {
  const r = await fetch(url, { ...o, headers: { 'user-agent': AGENT, accept: 'application/json', ...o.headers }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: r.status });
  return r.json();
}

// ----- OpenStreetMap : les extraits de Geofabrik, un par pays, triés par osmium l'un après l'autre puis réunis, sans charger le serveur Overpass. Trois pays au plus peuvent manquer : leur copie précédente reste -----
const MANQUE = [], VUS = []; // VUS : lieux à voir, lus au passage dans chaque extrait
const net = v => v.replace(/%([0-9a-f]+)%/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
async function osm(pbf) {
  const tmp = mkdtempSync(join(tmpdir(), 'osm-')), run = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'] });
  try {
    const F = [];
    for (const [i, u] of (pbf ? pbf.split(',') : EXTRAITS).entries()) {
      let f = u; if (!pbf) { f = join(tmp, 'extrait.osm.pbf'); let e; for (let t = 0; t < 6; t++) { if (t && t % 2 === 0) await attendre(6e4); try { run('curl', ['-fsSL', '--connect-timeout', '30', '-A', AGENT, '-o', f, u[t % 2]]); e = null; break } catch (x) { e = x; dire(`  ${u[t % 2]} : curl ${x.status}`) } } const nom = u[0].split('/').pop().replace('-latest.osm.pbf', ''); if (e) { MANQUE.push(nom); if (MANQUE.length > 3) throw new Error('extraits introuvables ou serveur injoignable'); continue } dire(`  ${nom} : ${Math.round(statSync(f).size / 1e6)} Mo`) }
      // L'extrait entier n'est lu qu'une fois : tout ce qui sert est mis de côté, puis trié
      const u1 = join(tmp, 'utile.osm.pbf'); run('osmium', ['tags-filter', f, ...P.FILTRE, ...LIEUX.FILTRE, '--no-progress', '--overwrite', '-o', u1]); if (!pbf) rmSync(f); // la place manque pour garder les deux
      F.push(join(tmp, `f${i}.osm.pbf`)); run('osmium', ['tags-filter', u1, ...P.FILTRE, '--no-progress', '-o', F.at(-1)]);
      // Un souci avec les lieux à voir ne doit pas faire perdre les pistes
      if (VUS.rate) continue; try { for (const o of await LIEUX.lire(u1, tmp)) VUS.push(o) } catch (x) { VUS.rate = true; dire(`  lieux à voir : ${x.message}`) }
    }
    run('osmium', ['merge', ...F, '--no-progress', '-o', join(tmp, 'f.osm.pbf')]);
    run('osmium', ['cat', join(tmp, 'f.osm.pbf'), '--no-progress', '-f', 'opl,add_metadata=false', '-o', join(tmp, 'f.opl')]);
    // Une ligne par objet, dans l'ordre : points, chemins, relations
    const N = new Map(), W = new Map(), E = [], grand = (b, q) => { if (q) { b.minlat = Math.min(b.minlat, q.minlat ?? q.lat); b.maxlat = Math.max(b.maxlat, q.maxlat ?? q.lat); b.minlon = Math.min(b.minlon, q.minlon ?? q.lon); b.maxlon = Math.max(b.maxlon, q.maxlon ?? q.lon) } return b }, vide = () => ({ minlat: 90, minlon: 180, maxlat: -90, maxlon: -180 });
    for await (const l of createInterface({ input: createReadStream(join(tmp, 'f.opl')), crlfDelay: Infinity })) {
      const id = +l.slice(1, l.indexOf(' ') < 0 ? undefined : l.indexOf(' ')), F = {}; for (const c of l.split(' ').slice(1)) F[c[0]] = c.slice(1);
      const tags = {}; if (F.T) for (const kv of F.T.split(',')) { const i = kv.indexOf('='); tags[net(kv.slice(0, i))] = net(kv.slice(i + 1)) }
      if (l[0] === 'n') { const n = { lat: +F.y, lon: +F.x }; N.set(id, n); const e = { type: 'node', id, tags, ...n }; if (P.estStation(e) || P.estAbri(e) || P.estCime(e)) E.push(e) }
      else if (l[0] === 'w') { const g = (F.N || '').split(',').map(n => N.get(+n.slice(1).split('x')[0])).filter(Boolean), b = g.reduce(grand, vide()), e = { type: 'way', id, tags, geometry: g, bounds: b }; if (g.length) W.set(id, b); if (P.estPiste(e) || P.estStation(e) || g.length && P.estAbri(e)) E.push(e) }
      else if (l[0] === 'r') { const members = (F.M || '').split(',').filter(Boolean).map(m => ({ type: { n: 'node', w: 'way', r: 'relation' }[m[0]], ref: +m.slice(1).split('@')[0] })), b = members.reduce((b, m) => grand(b, m.type === 'way' ? W.get(m.ref) : m.type === 'node' ? N.get(m.ref) : null), vide()), e = { type: 'relation', id, tags, members, ...(b.minlat < 90 ? { bounds: b } : {}) }; if (P.estPiste(e) || P.estStation(e) || P.estAbri(e)) E.push(e) }
    }
    return [...new Map(E.map(e => [e.type + e.id, e])).values()]; // un objet présent dans plusieurs extraits ne compte qu'une fois
  } finally { rmSync(tmp, { recursive: true, force: true }) }
}
async function ski(I) {
  const [s, o, n, e] = P.EUROPE, a = P.norm([o, n]).map(v => Math.floor(v * P.N)), b = P.norm([e, s]).map(v => Math.floor(v * P.N)), K = []; for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) K.push(x + '/' + y);
  const E = await osm(process.env.OSM_PBF), cases = [], np = new Set(), nr = new Set();
  const G = P.pistes(E.filter(P.estPiste), K), avant = (I.ski?.cases || []).length, vu = new Set([...G.values()].flatMap(v => [...v.p, ...v.r].map(w => w.id)));
  // Un pays n'a pas pu être lu : ce que la copie précédente a de plus est gardé un mois de plus
  if (MANQUE.length) for (const k of I.ski?.cases || []) { const v = lire(`ski/${k.replace('/', '-')}.json`, null), g = G.get(k); if (!v || !g) continue; for (const c of ['p', 'r']) g[c].push(...v[c].filter(w => !vu.has(w.id))); g.q.push(...v.q.filter(q => !g.q.some(x => x.m.join() === q.m.join()))) }
  const plein = [...G].filter(([, v]) => v.p.length || v.r.length);
  if (!plein.length || plein.length < avant / 2) throw new Error(`${plein.length} carreaux au lieu de ${avant}, copie précédente gardée`);
  rmSync(join(D, 'ski'), { recursive: true, force: true });
  for (const [k, v] of plein) { cases.push(k); v.p.forEach(w => np.add(w.id)); v.r.forEach(w => nr.add(w.id)); ecrire(`ski/${k.replace('/', '-')}.json`, v) }
  const T = {}; for (const [k, v] of P.stations(E.filter(P.estStation), K)) if (v.length) T[k] = v;
  if (MANQUE.length) for (const [k, v] of Object.entries(lire('stations.json', {}))) if (!T[k]) T[k] = v; ecrire('stations.json', T);
  // Sommets nommés, tirés des mêmes extraits. S'il en manque la moitié, la copie précédente reste
  const C = P.cimes(E.filter(P.estCime)), nc = [...C.values()].flat().length, dc = I.cimes?.nombre || 0;
  if (nc && nc >= dc / 2 && !MANQUE.length) { rmSync(join(D, 'cimes'), { recursive: true, force: true }); for (const [k, v] of C) ecrire(`cimes/${k.replace('/', '-')}.json`, v); I.cimes = { date: jour, cases: [...C.keys()].sort(), nombre: nc } }
  dire(`Sommets : ${nc} nommés${nc && nc >= dc / 2 && !MANQUE.length ? '' : `, au lieu de ${dc} : copie précédente gardée`}`);
  // Lieux à voir, tirés des mêmes extraits. Un pays pas lu : ce que la copie précédente a de plus est gardé, comme pour les refuges
  if (MANQUE.length) for (const k of I.lieux?.cases || []) VUS.push(...lire(`lieux/${k.replace('/', '-')}.json`, []));
  const V = LIEUX.ranger(VUS), nv = [...V.values()].flat().length, dv = I.lieux?.nombre || 0, bon = nv && nv >= dv / 2 && !VUS.rate;
  if (bon) { rmSync(join(D, 'lieux'), { recursive: true, force: true }); for (const [k, v] of V) ecrire(`lieux/${k.replace('/', '-')}.json`, v); I.lieux = { date: jour, cases: [...V.keys()].sort(), nombre: nv } }
  dire(`Lieux à voir : ${nv}${bon ? '' : `, au lieu de ${dv} : copie précédente gardée`}`);
  I.ski = { date: jour, cases: cases.sort(), trous: [], zone: P.EUROPE, manque: MANQUE, stations: Object.values(T).flat().length, st: jour };
  dire(`Ski : ${cases.length} carreaux, ${np.size} pistes, ${nr.size} remontées, ${I.ski.stations} stations${MANQUE.length ? `. Pas lus, copie précédente gardée : ${MANQUE.join(', ')}` : ''}`);
  const A = P.abris(E.filter(P.estAbri)), deja = new Set([...A.values()].flat().map(a => a.i)); if (MANQUE.length) for (const k of I.abris?.cases || []) { const v = lire(`abris/${k.replace('/', '-')}.json`, []).filter(a => !deja.has(a.i)); if (v.length) A.set(k, [...(A.get(k) || []), ...v]) }
  rmSync(join(D, 'abris'), { recursive: true, force: true }); for (const [k, v] of A) ecrire(`abris/${k.replace('/', '-')}.json`, v);
  I.abris = { date: jour, cases: [...A.keys()].sort(), zone: P.EUROPE, nombre: [...A.values()].flat().length }; dire(`Refuges et cabanes d'OpenStreetMap : ${I.abris.nombre}`);
}

// ----- Camptocamp, une demande à la fois -----
async function camp(chemin) {
  let e; for (let i = 0; i < 4; i++) { await attendre(PAUSE * (i ? 20 * i : 1)); try { return await demander(C2C + chemin) } catch (x) { e = x; if (x.code === 404 || x.code === 403) break } } throw e;
}
const emprise = (Z = P.ZONE) => { const [s, o, n, e] = Z, M = (lat, lon) => { const [u, v] = P.norm([lon, lat]), R = 20037508.342789244; return [(u - .5) * 2 * R, (.5 - v) * 2 * R] }; return [...M(s, o), ...M(n, e)].map(Math.round).join() };
const bb = emprise();
// Itinéraires à VTT (vtt/) et à raquettes (raquettes/) : la liste, puis chaque fiche pour son texte et son tracé. Une fiche illisible garde sa version précédente
async function itineraires(I, cle, titre, act, ranger) {
  const L = []; for (let d = 0, t = 1; d < t && d < 9900; d += 100) { const r = await camp(`routes?act=${act}&bbox=${bb}&offset=${d}&limit=100&pl=fr`); t = r.total; L.push(...r.documents); if (!r.documents.length) break }
  dire(`${titre} : ${L.length} itinéraires à lire`); if (!L.length) throw new Error('liste vide, copie précédente gardée');
  const V = new Map(), G = new Map(), avant = I[cle]?.itineraires || 0; for (const k of I[cle]?.cases || []) for (const r of lire(`${cle}/${k.replace('/', '-')}.json`, [])) V.set(r.i, r);
  let faits = 0, gardes = 0, sans = 0, rates = 0, suite = 0;
  for (const d of L) {
    let r = null; if (!tard() && suite <= 15) try { r = ranger(await camp('routes/' + d.document_id)); suite = 0 } catch (x) { suite++; if (suite === 1 || suite === 16) dire(`  itinéraire ${d.document_id} : ${x.message}`) }
    if (!r) { r = V.get(d.document_id); if (!r) { rates++; continue } gardes++ } else if (!r.n || !P.entier(r)) { sans++; continue } else faits++;
    // Dans chaque carreau traversé, pour le trouver d'où qu'on regarde
    for (const k of new Set(r.l.flat().map(p => P.CARREAU(...p)))) { if (!G.has(k)) G.set(k, []); G.get(k).push(r) }
  }
  if (!G.size || faits + gardes < avant / 2) throw new Error(`${faits + gardes} itinéraires au lieu de ${avant}, copie précédente gardée`);
  rmSync(join(D, cle), { recursive: true, force: true }); for (const [k, v] of G) ecrire(`${cle}/${k.replace('/', '-')}.json`, v);
  I[cle] = { date: jour, cases: [...G.keys()].sort(), itineraires: faits + gardes, manque: rates };
  dire(`${titre} : ${faits} itinéraires relus, ${gardes} gardés de la fois d'avant, ${rates} manquants, ${sans} sans tracé, ou avec un tracé réduit à son début, laissés de côté`);
}
const vtt = I => itineraires(I, 'vtt', 'VTT', 'mountain_biking', P.vtt), raquettes = I => itineraires(I, 'raquettes', 'Raquettes', 'snowshoeing', P.raquette);
async function camptocamp(I) {
  const L = []; for (let d = 0, t = 1; d < t && d < 9900; d += 100) { const r = await camp(`waypoints?wtyp=${P.ABRIS}&bbox=${bb}&offset=${d}&limit=100&pl=fr`); t = r.total; L.push(...r.documents); if (!r.documents.length) break }
  dire(`Camptocamp : ${L.length} refuges à lire`); if (!L.length) throw new Error('liste vide, copie précédente gardée');
  const G = new Map(), V = new Map(); for (const k of I.c2c?.cases || []) for (const h of lire(`c2c/${k.replace('/', '-')}.json`, { h: [] }).h) V.set(h.i, [h, k]);
  const range = (h, R) => { if (!h.m) return; const k = P.CARREAU(...h.m), g = G.get(k) || { h: [], c: {} }; g.h.push(h); for (const c of R) g.c[c[0]] = c; G.set(k, g) };
  const garde = d => { const v = V.get(d.document_id); if (!v) return false; const c = lire(`c2c/${v[1].replace('/', '-')}.json`, { c: {} }).c; range(v[0], v[0].r.map(i => c[i]).filter(Boolean)); return true };
  let faits = 0, gardes = 0, rates = 0, suite = 0, nc = 0;
  for (const d of L) {
    if (tard() || suite > 15) { garde(d) ? gardes++ : rates++; continue }
    try {
      const f = await camp('waypoints/' + d.document_id), R = []; let r, off = 0;
      do { r = await camp(`routes?w=${d.document_id}&offset=${off}&limit=100&pl=fr`); R.push(...r.documents.map(P.course)); off += 100 } while (off < r.total && off < 500 && r.documents.length);
      const C = R.filter(c => c[1] && c[2]).sort((a, b) => b[6] - a[6]); nc += C.length; range(P.refuge(f, C.map(c => c[0])), C); faits++; suite = 0; if (faits % 200 === 0) dire(`  ${faits} refuges lus, ${nc} courses`);
    } catch (x) { suite++; if (suite === 1 || suite === 16) dire(`  refuge ${d.document_id} : ${x.message}`); garde(d) ? gardes++ : rates++ }
  }
  if (faits < L.length / 2 && !gardes) throw new Error(`seulement ${faits} refuges lus`);
  rmSync(join(D, 'c2c'), { recursive: true, force: true }); for (const [k, v] of G) ecrire(`c2c/${k.replace('/', '-')}.json`, v);
  I.c2c = { date: jour, cases: [...G.keys()].sort(), refuges: faits + gardes, manque: rates };
  dire(`Camptocamp : ${faits} refuges relus, ${gardes} gardés de la fois d'avant, ${rates} manquants, ${nc} liens vers des courses`);
}

// ----- Camptocamp : description des courses d'alpinisme. Une fiche inchangée n'est pas relue ; ce qui manque attend le passage suivant -----
async function courses(I) {
  const L = new Map(), H = new Map(), S = new Map(), A = {}, F = {}, Z = new Map(); let lues = 0, gardees = 0, rates = 0, suite = 0, echec = null;
  // Les courses qui partent d'un refuge, puis toutes celles de la zone : beaucoup se font sans refuge
  for (const k of I.c2c?.cases || []) { const f = lire(`c2c/${k.replace('/', '-')}.json`, { h: [], c: {} }); for (const h of f.h) for (const i of h.r) { const c = f.c[i]; if (!c || !P.ALPINISME(c)) continue; L.set(c[0], c[8]); H.set(c[0], [...(H.get(c[0]) || []), [h.i, h.n, k, h.t]]) } }
  try {
    const T = new Map();
    for (const act of P.ALPI) for (let d = 0, t = 1; d < t && d < 9900; d += 100) { const r = await camp(`routes?act=${act}&bbox=${bb}&offset=${d}&limit=100&pl=fr`); t = r.total; if (!r.documents.length) throw new Error(`liste coupée à ${d} sur ${t}`); for (const x of r.documents) T.set(x.document_id, x) }
    if (T.size < (I.courses?.placees || 0) / 2) throw new Error(`${T.size} courses au lieu de ${I.courses.placees}`);
    let n = 0; for (const [id, d] of T) { const c = P.placee(d, (H.get(id) || []).slice(0, 4)); if (!c[1] || !c[9]) continue; L.set(id, c[8]); Z.set(id, P.versionTrace(d)); const k = P.CARREAU(...c[9]); S.set(k, [...(S.get(k) || []), c]); n++ }
    if (!n) throw new Error('liste vide');
    rmSync(join(D, 'sommets'), { recursive: true, force: true }); for (const [k, v] of S) ecrire(`sommets/${k.replace('/', '-')}.json`, v);
    I.courses = { ...I.courses, placees: n, cases: [...S.keys()].sort() }; dire(`Courses d'alpinisme : ${n}, posées sur ${S.size} carreaux`);
  } catch (x) { echec = x; for (const k of I.courses?.cases || []) for (const c of lire(`sommets/${k.replace('/', '-')}.json`, [])) if (!L.has(c[0])) L.set(c[0], c[8]) }
  if (!L.size) throw new Error('aucune course connue, copie précédente gardée');
  for (let n = 0; n < P.LOTS; n++) Object.assign(A, lire(`courses/${n}.json`, {}));
  dire(`Descriptions : ${L.size} courses d'alpinisme, ${Object.keys(A).length} déjà copiées`);
  const garde = id => { if (A[id]) { F[id] = A[id]; gardees++ } else rates++ };
  for (const [id, v] of L) {
    if (A[id] && A[id].v === v && (!Z.has(id) || Z.get(id) === (A[id].t?.g || 0)) || tard() || suite > 15) { garde(id); continue }
    try { const f = P.fiche(await camp('routes/' + id), true); suite = 0; if (f) { F[id] = f; lues++; if (lues % 500 === 0) dire(`  ${lues} descriptions lues`) } else rates++ }
    catch (x) { if (x.code !== 404) suite++; if (suite === 1 || suite === 16) dire(`  course ${id} : ${x.message}`); if (x.code === 404) rates++; else garde(id) }
  }
  const N = Object.keys(F).length; if (!N) throw new Error('aucune description lue');
  const G = {}; for (const [id, f] of Object.entries(F)) (G[P.LOT(+id)] ||= {})[id] = f;
  rmSync(join(D, 'courses'), { recursive: true, force: true }); for (let n = 0; n < P.LOTS; n++) ecrire(`courses/${n}.json`, G[n] || {});
  I.courses = { ...I.courses, date: jour, nombre: N, manque: rates, traces: Object.values(F).filter(f => f.t?.l).length };
  dire(`Descriptions : ${lues} lues, ${gardees} gardées de la fois d'avant, ${rates} manquantes ; ${I.courses.traces} avec un tracé`);
  if (echec) throw new Error(`liste des courses non relue, copie précédente gardée : ${echec.message}`);
}

// ----- Camptocamp : sites et voies d'escalade. Lancé à part (--seul escalade), car la première lecture dure plusieurs heures -----
// Camptocamp ne donne pas plus de 10 000 réponses par liste : au-delà, la zone est coupée en deux
async function liste(q, Z = P.ZONE, T = new Map()) {
  const [s, o, n, e] = Z; let t = 1;
  for (let d = 0; d < t; d += 100) {
    const r = await camp(`${q}&bbox=${emprise(Z)}&offset=${d}&limit=100&pl=fr`); t = r.total;
    if (t > 9900) { const m = (o + e) / 2; await liste(q, [s, o, n, m], T); return liste(q, [s, m, n, e], T) }
    if (t && !r.documents.length) throw new Error(`liste coupée à ${d} sur ${t}`); for (const x of r.documents) T.set(x.document_id, x);
  }
  return T;
}
async function escalade(I) {
  const V = new Map(), S = new Map(), A = {}, F = {}, vieux = new Map(); let lues = 0, gardees = 0, rates = 0, suite = 0;
  for (const k of I.escalade?.cases || []) for (const l of lire(`grimpe/${k.replace('/', '-')}.json`, { l: [] }).l) vieux.set(l.i, l);
  for (let n = 0; n < P.LOTS; n++) Object.assign(A, lire(`voies/${n}.json`, {}));
  const LS = await liste('waypoints?wtyp=climbing_outdoor'), LV = await liste('routes?act=rock_climbing');
  if (!LS.size || !LV.size || LV.size < (I.escalade?.connues || 0) / 2) throw new Error(`${LS.size} sites et ${LV.size} voies, copie précédente gardée`);
  for (const [id, d] of LV) { const c = P.voie(d); if (c[1] && c[13]) V.set(id, c) }
  dire(`Escalade : ${LS.size} sites et ${V.size} voies, ${Object.keys(A).length} textes déjà copiés`);
  const garde = id => { if (A[id]) { F[id] = A[id]; gardees++ } else rates++ }, stop = () => tard() || suite > 15;
  const lireUn = async (id, f) => { try { await f(); suite = 0; lues++; if (lues % 500 === 0) dire(`  ${lues} fiches lues`); return true } catch (x) { if (x.code !== 404) suite++; if (suite === 1 || suite === 16) dire(`  fiche ${id} : ${x.message}`); return false } };
  // Les sites d'abord : la carte en dépend. Un site pas encore lu garde ce que la liste en dit
  for (const [id, d] of LS) {
    const base = P.lieu(d), av = vieux.get(id);
    if (av && A[id] && av.v === base.v) { S.set(id, av); garde(id); continue }
    if (!stop() && await lireUn(id, async () => { const f = await camp('waypoints/' + id), l = P.lieu(f), n = f.associations?.all_routes?.total || 0; if (n > (l.r || []).length) { l.r = []; for (let o = 0; o < n && o < 1000; o += 100) l.r.push(...(await camp(`routes?w=${id}&act=rock_climbing&offset=${o}&limit=100&pl=fr`)).documents.map(r => r.document_id)) } S.set(id, l); F[id] = P.falaise(f) })) continue;
    S.set(id, av || base); garde(id);
  }
  // Puis les textes des voies, les fiches les plus complètes en premier
  for (const c of [...V.values()].sort((a, b) => b[11] - a[11])) {
    const id = c[0]; if (A[id] && A[id].v === c[12] || stop()) { garde(id); continue }
    if (!await lireUn(id, async () => { const f = P.fiche(await camp('routes/' + id)); if (f) F[id] = f })) garde(id);
  }
  const G = P.ranger([...S.values()], V), L = {}; if (!G.size) throw new Error('aucun site rangé');
  for (const [id, f] of Object.entries(F)) (L[P.LOT(+id)] ||= {})[id] = f;
  for (const d of ['grimpe', 'voies']) rmSync(join(D, d), { recursive: true, force: true });
  for (const [k, v] of G) ecrire(`grimpe/${k.replace('/', '-')}.json`, v); for (let n = 0; n < P.LOTS; n++) ecrire(`voies/${n}.json`, L[n] || {});
  I.escalade = { date: jour, cases: [...G.keys()].sort(), connues: LV.size, sites: S.size, voies: V.size, textes: Object.keys(F).length, manque: rates };
  dire(`Escalade : ${lues} fiches lues, ${gardees} gardées de la fois d'avant, ${rates} manquantes`);
}

// ----- Camptocamp : cascades de glace de la zone (cascades/), puis leurs descriptions (glace/), relues seulement si elles ont changé -----
async function cascades(I) {
  const T = new Map(), S = new Map(), A = {}, G = {}; let lues = 0, gardees = 0, rates = 0, suite = 0;
  for (const act of P.GLACE) for (let d = 0, t = 1; d < t && d < 9900; d += 100) { const r = await camp(`routes?act=${act}&bbox=${bb}&offset=${d}&limit=100&pl=fr`); t = r.total; if (!r.documents.length) throw new Error(`liste coupée à ${d} sur ${t}`); for (const x of r.documents) { const c = P.cascade(x); if (c[1] && c[10]) T.set(c[0], c) } }
  if (!T.size || T.size < (I.cascades?.placees || 0) / 2) throw new Error(`${T.size} cascades au lieu de ${I.cascades?.placees || 'quelques-unes'}, copie précédente gardée`);
  for (let n = 0; n < P.LOTS; n++) Object.assign(A, lire(`glace/${n}.json`, {}));
  dire(`Cascades de glace : ${T.size}, ${Object.keys(A).length} descriptions déjà copiées`);
  const poser = (id, f) => { (G[P.LOT(id)] ||= {})[id] = f }, garde = id => { if (A[id]) { poser(id, A[id]); gardees++ } else rates++ };
  for (const [id, c] of T) {
    const k = P.CARREAU(...c[10]); S.set(k, [...(S.get(k) || []), c]);
    if (A[id] && A[id].v === c[9] || tard() || suite > 15) { garde(id); continue }
    try { const f = P.fiche(await camp('routes/' + id)); suite = 0; if (f) { poser(id, f); lues++ } else rates++ }
    catch (x) { if (x.code === 404) { rates++; continue } if (++suite === 1 || suite === 16) dire(`  cascade ${id} : ${x.message}`); garde(id) }
  }
  for (const d of ['cascades', 'glace']) rmSync(join(D, d), { recursive: true, force: true });
  for (const [k, v] of S) ecrire(`cascades/${k.replace('/', '-')}.json`, v); for (let n = 0; n < P.LOTS; n++) ecrire(`glace/${n}.json`, G[n] || {});
  I.cascades = { date: jour, placees: T.size, cases: [...S.keys()].sort(), nombre: lues + gardees, manque: rates };
  dire(`Cascades de glace : ${lues} descriptions lues, ${gardees} gardées de la fois d'avant, ${rates} manquantes`);
}

// ----- Camptocamp : topos papier et ce qu'ils décrivent. On part des livres : un lien ajouté à un livre ne change pas la version de la course -----
async function topos(I) {
  const T = new Map(), R = {}, L = {}, A = { r: {}, l: {} }, V = {}; let lus = 0, gardes = 0, rates = 0, suite = 0;
  for (const act of P.GRIMPE) for (let d = 0, t = 1; d < t && d < 9900; d += 100) { const r = await camp(`books?act=${act}&btyp=topo&offset=${d}&limit=100&pl=fr`); t = r.total; if (!r.documents.length) throw new Error(`liste coupée à ${d} sur ${t}`); for (const x of r.documents) T.set(x.document_id, x) }
  if (!T.size || T.size < (I.topos?.connus || 0) / 2) throw new Error(`${T.size} topos au lieu de ${I.topos?.connus || 'quelques-uns'}, copie précédente gardée`);
  for (let n = 0; n < P.LOTS; n++) { const f = lire(`topos/${n}.json`, { r: {}, l: {} }); Object.assign(A.r, f.r); Object.assign(A.l, f.l) }
  for (const [c, B] of Object.entries(A.r)) for (const b of B) (V[b] ||= []).push(+c);
  dire(`Topos papier : ${T.size} à lire`);
  const poser = (b, l, C) => { L[b] = l; for (const c of C) (R[c] ||= []).push(b) }, garde = b => { if (A.l[b]) { poser(b, A.l[b], V[b] || []); gardes++ } else rates++ };
  for (const b of T.keys()) {
    if (tard() || suite > 15) { garde(b); continue }
    try { const d = await camp('books/' + b), l = P.livre(d), C = P.couvre(d); suite = 0; lus++; if (l && C.length) poser(b, l, C) }
    catch (x) { if (x.code === 404) { rates++; continue } if (++suite === 1 || suite === 16) dire(`  topo ${b} : ${x.message}`); garde(b) }
  }
  const N = Object.keys(L).length; if (!N) throw new Error('aucun topo lu, copie précédente gardée');
  // Chaque lot porte les livres qu'il cite : la fiche n'a qu'un petit fichier à lire
  const G = {}; for (const [c, B] of Object.entries(R)) { const g = G[P.LOT(+c)] ||= { r: {}, l: {} }; g.r[c] = B; for (const b of B) g.l[b] = L[b] }
  rmSync(join(D, 'topos'), { recursive: true, force: true }); for (let n = 0; n < P.LOTS; n++) ecrire(`topos/${n}.json`, G[n] || { r: {}, l: {} });
  I.topos = { date: jour, connus: T.size, nombre: N, courses: Object.keys(R).length, manque: rates };
  dire(`Topos papier : ${lus} lus, ${gardes} gardés de la fois d'avant, ${rates} manquants ; ${N} décrivent ${I.topos.courses} courses ou sites de la zone`);
}

// ----- Parapente : décollages de la FFVL (France), de Camptocamp (sommets d'où l'on vole à pied) et de ParaglidingEarth (Suisse, Italie). Une source muette garde ce qu'elle avait donné la dernière fois -----
const FFVL = process.env.FFVL || 'https://www.data.gouv.fr/api/1/datasets/r/4375c95d-cf26-4e71-b72d-2e09be5a0e36', PGE = process.env.PGE || 'https://www.paragliding.earth/api/geojson/getBoundingBoxSites.php';
async function vol(I) {
  const avant = { f: [], c: [], p: [] }, n = I.vol?.lus || {}, lus = {}; const L = [];
  for (const [k, v] of Object.entries(lire('vol-sources.json', {}))) if (avant[k]) avant[k] = v;
  const source = async (k, nom, f) => {
    let R; try { R = (await f()).filter(Boolean); if (!R.length || R.length < (n[k] || 0) / 2) throw new Error(`${R.length} lieux au lieu de ${n[k] || 'quelques-uns'}`) }
    catch (x) { R = avant[k]; dire(`  ${nom} : ${x.message}. ${R.length} lieux gardés de la fois d'avant`) }
    avant[k] = R; lus[k] = R.length; L.push(...structuredClone(R));
  };
  await source('f', 'FFVL', async () => { const r = await demander(FFVL, {}, 180000); return (Array.isArray(r) ? r : Object.values(r)).map(P.terrain) });
  await source('c', 'Camptocamp', async () => {
    const R = [], vieux = new Map(avant.c.map(t => [t.i, t]));
    for (const w of ['paragliding_takeoff', 'paragliding_landing']) for (const [id, d] of await liste('waypoints?wtyp=' + w)) {
      const b = P.decolle(d), v = vieux.get('c' + id); if (!b) continue;
      // Un atterrissage est entier dans la liste. Un décollage dont la fiche n'a pas été lue garde son ancienne version, ou aucune : il sera relu au passage suivant
      if (w === 'paragliding_landing') { R.push(b); continue }
      if (v && v.vs === b.vs || tard()) { R.push(v || { ...b, vs: '' }); continue }
      try { R.push(P.decolle(await camp('waypoints/' + id))) } catch { R.push(v || { ...b, vs: '' }) }
    } return R;
  });
  await source('p', 'ParaglidingEarth', async () => {
    const R = new Map(); for (let y = 43; y < 49; y += 2) for (let x = 5; x < 14; x += 3) { await attendre(PAUSE * 2); for (const f of (await demander(`${PGE}?north=${y + 2}&south=${y}&west=${x}&east=${x + 3}&limit=2000&style=detailled`)).features || []) { const t = P.planeur(f); if (t) R.set(t.i, t) } } return [...R.values()];
  });
  const G = P.voler(L), T = [...G.values()].flat(); if (!T.length) throw new Error('aucun décollage lu, copie précédente gardée');
  rmSync(join(D, 'vol'), { recursive: true, force: true }); for (const [k, v] of G) ecrire(`vol/${k.replace('/', '-')}.json`, v);
  ecrire('vol-sources.json', avant);
  I.vol = { date: jour, cases: [...G.keys()].sort(), nombre: T.filter(t => !t.x).length, speed: T.filter(t => t.sr && !t.x).length, marche: T.filter(t => t.hf).length, lus };
  dire(`Parapente : ${I.vol.nombre} lieux, ${I.vol.marche} pour monter à pied, ${I.vol.speed} où le speed riding est cité (lus : FFVL ${lus.f}, Camptocamp ${lus.c}, ParaglidingEarth ${lus.p})`);
}

mkdirSync(D, { recursive: true });
let I = lire('index.json', {}), rate = 0; if (I.format !== P.FORMAT) { if (I.format) dire(`Format ${I.format} remplacé par ${P.FORMAT} : on repart de zéro`); for (const d of ['ski', 'abris', 'cimes', 'lieux', 'c2c', 'vtt', 'raquettes', 'courses', 'sommets', 'topos', 'cascades', 'glace', 'grimpe', 'voies', 'vol']) rmSync(join(D, d), { recursive: true, force: true }); I = {} }
for (const [k, f] of [['ski', ski], ['c2c', camptocamp], ['vtt', vtt], ['raquettes', raquettes], ['courses', courses], ['topos', topos], ['cascades', cascades], ['vol', vol], ['escalade', escalade]]) { if (seul ? k !== seul : sauf.includes(k) || k === 'escalade') continue; try { await f(I) } catch (e) { rate++; dire(`ÉCHEC ${k} : ${e.message}`) } }
I = { format: P.FORMAT, date: jour, ...I, format: P.FORMAT, date: jour };
ecrire('index.json', I);
writeFileSync(join(D, 'README.md'), `# Copie mensuelle pour GrosseCarte\n\nÉcrite par un robot le ${jour}. Ne pas modifier à la main : tout est remplacé au passage suivant.\n\n- \`ski/\`, \`abris/\`, \`stations.json\`, \`cimes/\` et \`lieux/\` : © les contributeurs d'OpenStreetMap, licence ODbL 1.0, https://www.openstreetmap.org/copyright (extrait préparé par Geofabrik)\n- \`c2c/\`, \`sommets/\`, \`courses/\`, \`cascades/\`, \`glace/\`, \`grimpe/\` et \`voies/\` : refuges, courses, cascades de glace, sites et voies d'escalade, et descriptions de Camptocamp.org (textes sans images ni liens), licence CC BY-SA 3.0. L'auteur et l'historique de chaque fiche sont sur https://www.camptocamp.org/routes/history/NUMERO/fr ou /waypoints/history/NUMERO/fr\n- \`vtt/\` et \`raquettes/\` : itinéraires à VTT et à raquettes de Camptocamp.org (textes remis en forme, tracés allégés), licence CC BY-SA 3.0, même adresse pour l'auteur et l'historique\n- \`topos/\` : références des topos papier (titre, auteur, éditeur, ISBN) et courses qu'ils décrivent, de Camptocamp.org, licence CC BY-SA 3.0, https://www.camptocamp.org/books/history/NUMERO/fr. Ni couverture ni contenu des livres\n- \`vol/\` et \`vol-sources.json\` : décollages et atterrissages de parapente. « s » dit la source de chaque lieu : « f » Fédération française de vol libre (« Terrains de pratique de la FFVL », Licence Ouverte 2.0, https://www.data.gouv.fr), « c » Camptocamp.org (CC BY-SA 3.0), « p » ParaglidingEarth (CC BY-SA 3.0, https://www.paragliding.earth)\n`);
writeFileSync(join(D, 'journal.txt'), journal.join('\n') + '\n');
process.exit(rate ? 1 : 0);
