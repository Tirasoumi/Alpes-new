// Robot de GrosseCarte : une fois par mois, copie les pistes de ski (OpenStreetMap) et les refuges et courses (Camptocamp).
// Il range tout avec src/partage.js, le même code que l'appli. Voir robot/CONNAISSANCES.md.
//   node robot/collecte.mjs <dossier de sortie> [--sauf ski|c2c]
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const P = createRequire(import.meta.url)('../src/partage.js');

const D = process.argv[2] || 'donnees', sauf = process.argv[3] === '--sauf' ? process.argv[4] : '';
const AGENT = 'GrosseCarte-robot/1 (+https://github.com/Tirasoumi/Alpes-new)';
const OVERPASS = (process.env.OVERPASS || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter').split(',');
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

// ----- OpenStreetMap, par blocs de carreaux. Un bloc refusé est coupé en quatre, puis laissé tel quel s'il refuse encore -----
let tour = 0;
async function overpass(q) {
  let e;
  for (let i = 0; i < 4; i++) {
    if (i) await attendre(PAUSE * 40 * i);
    try {
      const d = await demander(OVERPASS[tour % OVERPASS.length], { method: 'POST', body: new URLSearchParams({ data: q }) }, 200000);
      if (/error|timed out/i.test(d.remark || '')) throw new Error(d.remark.slice(0, 90));
      return d.elements;
    } catch (x) { e = x; tour++ }
  }
  throw e;
}
async function ski(I) {
  const [s, o, n, e] = P.ZONE, a = P.norm([o, n]).map(v => Math.floor(v * P.N)), b = P.norm([e, s]).map(v => Math.floor(v * P.N));
  const avant = new Set(I.ski?.cases || []), cases = new Set(), trous = [], vieux = []; let lues = 0, blocs = 0, refus = 0;
  const bloc = async (x0, y0, x1, y1) => {
    const K = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) K.push(x + '/' + y);
    let E; try { if (tard()) throw new Error('plus de temps'); if (refus > 5) throw new Error('serveurs indisponibles'); E = await overpass(P.qPistes(P.coin(x0, y0, x1, y1), 180)); blocs++; refus = 0 } catch (e) {
      refus++;
      if (!tard() && refus <= 5 && (x1 - x0 > 1 || y1 - y0 > 1)) { const mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1; dire(`  bloc ${x0}/${y0} coupé (${e.message})`); for (const [u, v, w, z] of [[x0, y0, mx, my], [mx + 1, y0, x1, my], [x0, my + 1, mx, y1], [mx + 1, my + 1, x1, y1]]) if (u <= w && v <= z) await bloc(u, v, w, z); return }
      dire(`  bloc ${x0}/${y0} abandonné (${e.message})`); for (const k of K) if (avant.has(k)) { cases.add(k); vieux.push(k) } else trous.push(k); return
    }
    for (const [k, v] of P.pistes(E, K)) if (v.p.length || v.r.length) { cases.add(k); lues++; ecrire(`ski/${k.replace('/', '-')}.json`, v) } else rmSync(join(D, `ski/${k.replace('/', '-')}.json`), { force: true });
    await attendre(PAUSE * 4);
  };
  for (let x = a[0]; x <= b[0]; x += 8) for (let y = a[1]; y <= b[1]; y += 8) await bloc(x, y, Math.min(x + 7, b[0]), Math.min(y + 7, b[1]));
  if (blocs) for (const k of avant) if (!cases.has(k)) rmSync(join(D, `ski/${k.replace('/', '-')}.json`), { force: true });
  let S = null; if (blocs) try {
    const K = []; for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) K.push(x + '/' + y); const T = {};
    for (let x = a[0]; x <= b[0]; x += 26) { const x1 = Math.min(x + 25, b[0]); for (const [k, v] of P.stations(await overpass(P.qStations(P.coin(x, a[1], x1, b[1]), 180)), K.filter(k => { const u = +k.split('/')[0]; return u >= x && u <= x1 }))) if (v.length) T[k] = v }
    ecrire('stations.json', T); S = Object.values(T).flat().length;
  } catch (e) { dire(`  stations non relues (${e.message})`) }
  if (!blocs) throw new Error('aucun bloc lu, copie précédente gardée');
  I.ski = { date: jour, cases: [...cases].sort(), trous, vieux: vieux.length, stations: S ?? I.ski?.stations ?? 0, st: S == null ? I.ski?.st || '' : jour };
  dire(`Ski : ${blocs} blocs lus, ${lues} carreaux avec des pistes, ${vieux.length} gardés de la fois d'avant, ${trous.length} manquants, ${I.ski.stations} stations`);
}

// ----- Camptocamp, une demande à la fois -----
async function camp(chemin) {
  let e; for (let i = 0; i < 4; i++) { await attendre(PAUSE * (i ? 20 * i : 1)); try { return await demander(C2C + chemin) } catch (x) { e = x; if (x.code === 404 || x.code === 403) break } } throw e;
}
async function camptocamp(I) {
  const [s, o, n, e] = P.ZONE, M = (lat, lon) => { const [u, v] = P.norm([lon, lat]), R = 20037508.342789244; return [(u - .5) * 2 * R, (.5 - v) * 2 * R] }, bb = [...M(s, o), ...M(n, e)].map(Math.round).join();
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

mkdirSync(D, { recursive: true });
let I = lire('index.json', {}), rate = 0; if (I.format !== P.FORMAT) { if (I.format) dire(`Format ${I.format} remplacé par ${P.FORMAT} : on repart de zéro`); for (const d of ['ski', 'c2c']) rmSync(join(D, d), { recursive: true, force: true }); I = {} }
for (const [k, f] of [['ski', ski], ['c2c', camptocamp]]) { if (sauf === k) continue; try { await f(I) } catch (e) { rate++; dire(`ÉCHEC ${k} : ${e.message}`) } }
I = { format: P.FORMAT, date: jour, ...I, format: P.FORMAT, date: jour };
ecrire('index.json', I);
writeFileSync(join(D, 'README.md'), `# Copie mensuelle pour GrosseCarte\n\nÉcrite par un robot le ${jour}. Ne pas modifier à la main : tout est remplacé au passage suivant.\n\n- \`ski/\` et \`stations.json\` : © les contributeurs d'OpenStreetMap, licence ODbL 1.0, https://www.openstreetmap.org/copyright\n- \`c2c/\` : refuges et courses de Camptocamp.org, licence CC BY-SA 3.0. L'auteur et l'historique de chaque fiche sont sur https://www.camptocamp.org/routes/history/NUMERO/fr ou /waypoints/history/NUMERO/fr\n`);
writeFileSync(join(D, 'journal.txt'), journal.join('\n') + '\n');
process.exit(rate ? 1 : 0);
