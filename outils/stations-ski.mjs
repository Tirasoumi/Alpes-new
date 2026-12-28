// Fabrique robot/stations-ski.json : la zone de chaque station dont on lit le bulletin (robot/ouvertures.mjs), d'après les noms retrouvés sur la carte.
//   node outils/stations-ski.mjs <bulletins> <copie>
//   <bulletins> : dossier des pages enregistrées, une par station (la-plagne.html). <copie> : la branche « donnees » du dépôt
// À relancer pour ajouter une station : l'ajouter dans NOMS, enregistrer sa page, lire le tableau affiché. Une station dont trop peu de remontées sont retrouvées est refusée.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { lire } from '../robot/ouvertures.mjs';
const [, , BUL, COPIE] = process.argv;
// Un domaine qui réunit plusieurs stations est lu en une fois quand son bulletin est complet
const NOMS = {
  abondance: 'Abondance', 'albiez-montrond': 'Albiez-Montrond', aussois: 'Aussois', 'autrans-meaudre': 'Autrans-Méaudre', bernex: 'Bernex', bessans: 'Bessans', 'bonneval-sur-arc': 'Bonneval-sur-Arc',
  chamonix: 'Chamonix', 'col-de-rousset': 'Col de Rousset', courchevel: 'Courchevel', 'deux-alpes': 'Les Deux Alpes', 'espace-diamant': 'Espace Diamant', 'evasion-montblanc': 'Évasion Mont-Blanc', megeve: 'Megève',
  'font-d-urle': 'Font d’Urle', foretblanche: 'Forêt Blanche', formigueres: 'Formiguères', 'galibier-thabor': 'Galibier-Thabor', gavarnie: 'Gavarnie', gourette: 'Gourette', 'grand-massif': 'Grand Massif',
  'grand-tourmalet': 'Grand Tourmalet', grandbornand: 'Le Grand-Bornand', 'isola-2000': 'Isola 2000', 'la-clusaz': 'La Clusaz', manigod: 'Manigod', 'la-norma': 'La Norma', 'la-pierre-st-martin': 'La Pierre Saint-Martin',
  'la-plagne': 'La Plagne', 'lans-en-vercors': 'Lans-en-Vercors', 'le-cambre-daze': 'Cambre d’Aze', 'les-angles': 'Les Angles', 'les-arcs': 'Les Arcs', 'les-menuires': 'Les Menuires', 'meribel-alpina': 'Méribel',
  'meribel-mottaret': 'Méribel-Mottaret', orelle: 'Orelle', pds: 'Portes du Soleil', 'portes-du-mont-blanc': 'Portes du Mont-Blanc', 'praz-lys-sommand': 'Praz de Lys Sommand', 'puy-saint-vincent': 'Puy-Saint-Vincent', queyras: 'Queyras',
  'saint-francois-longchamp': 'Saint-François-Longchamp', 'saint-gervais': 'Saint-Gervais', 'sainte-foy-tarentaise': 'Sainte-Foy-Tarentaise', sauze: 'Le Sauze', seignus: 'Le Seignus', 'super-devoluy': 'SuperDévoluy', sybelles: 'Les Sybelles',
  thollon: 'Thollon-les-Mémises', tignes: 'Tignes', 'val-d-allos': 'Val d’Allos', 'val-d-arly': 'Val d’Arly', 'val-d-isere': 'Val d’Isère', 'val-thorens': 'Val Thorens', valberg: 'Valberg', valfrejus: 'Valfréjus',
  'le-lioran': 'Le Lioran', 'monts-jura': 'Monts Jura', 'les-rousses': 'Les Rousses', artouste: 'Artouste', luchon: 'Luchon', 'luz-ardiden': 'Luz Ardiden', mourtis: 'Le Mourtis', peyragudes: 'Peyragudes', piau: 'Piau-Engaly', 'porte-puymorens': 'Porté-Puymorens',
  'saint-lary': 'Saint-Lary', 'val-louron': 'Val Louron', metabief: 'Métabief', 'chastreix-sancy': 'Chastreix-Sancy', laguiole: 'Laguiole', 'mont-dore': 'Le Mont-Dore', 'super-besse': 'Super-Besse', gerardmer: 'Gérardmer', bresse: 'La Bresse', 'la-schlucht': 'La Schlucht', 'rouge-gazon': 'Le Rouge Gazon',
  'sept-laux': 'Les Sept Laux', 'plaine-joux': 'Plaine-Joux',
  vars: 'Vars', risoul: 'Risoul', flaine: 'Flaine', samoens: 'Samoëns', morillon: 'Morillon', 'les-carroz': 'Les Carroz', sixt: 'Sixt', valloire: 'Valloire', valmeinier: 'Valmeinier', 'saint-sorlin': 'Saint-Sorlin', 'la-toussuire': 'La Toussuire', 'le-corbier': 'Le Corbier', 'saint-colomban': 'Saint-Colomban', 'les-saisies': 'Les Saisies', 'crest-voland': 'Crest-Voland',
};
// Restées sur l'ancien site de Lumiplan. Les autres y ont laissé une page figée depuis des mois (Alpe d'Huez, Orcières, Saint-Lary…) : ne pas les ajouter sans regarder leur date
const ANCIEN = new Set(['sept-laux', 'plaine-joux']);
// Les règles de comparaison des noms sont celles de la page, lues dans sa source
const flat = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const PAGE = readFileSync(new URL('../atelier/page/39-itineraire-ski.js', import.meta.url), 'utf8'), ligne = d => PAGE.split('\n').find(l => l.startsWith(' ' + d));
const [mots, motsR, GENRE] = new Function('flat', ['const mots=', 'const SORTE=', 'const GENRE='].map(ligne).join('\n') + '\nreturn [mots, motsR, GENRE]')(flat);
const nomDe = (x, n) => (x === 'r' ? motsR : mots)(n || '').join(' ');
const PAS = [0.01, 0.014], cel = q => [Math.floor(q[0] / PAS[0] + 1e-9), Math.floor(q[1] / PAS[1] + 1e-9)];
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180));

const W = new Map();
for (const f of readdirSync(`${COPIE}/ski`)) {
  const c = JSON.parse(readFileSync(`${COPIE}/ski/${f}`, 'utf8')), Q = new Map();
  for (const q of c.q) for (const i of q.m) Q.set(i, q);
  for (const x of ['p', 'r']) for (const w of c[x]) if (!w.a) { const r = Q.get(w.id), n = nomDe(x, w.n || w.f || (x === 'p' ? r?.n || r?.f : '')); W.set(x + w.id, { x, n, t: w.t, l: w.l, m: w.l[w.l.length >> 1], d: w.l[0] }); }
}
const T = [...W.values()], par = new Map();
for (const w of T) if (w.n) { const k = w.x + w.n; par.has(k) ? par.get(k).push(w) : par.set(k, [w]); }

const B = [];
for (const [id, nom] of Object.entries(NOMS)) {
  const f = `${BUL}/${id}.html`; if (!existsSync(f)) continue;
  let O; try { O = lire(readFileSync(f, 'utf8'), { id, nom, url: '', min: 5, ancien: ANCIEN.has(id) }); } catch { console.log(`${nom} : pas de bulletin lisible`); continue; }
  const cles = k => [...new Set(O[k].map(x => nomDe(k, x[0].split(' - ')[0])).filter(Boolean))], V = { p: cles('p'), r: cles('r') };
  // Un téléski et un télésiège du même nom ne sont pas la même remontée
  const TY = new Map(); for (const x of O.r) { const n = nomDe('r', x[0].split(' - ')[0]); TY.set(n, [...(TY.get(n) || []), x[1]]); }
  const accord = w => w.x === 'p' || !w.t || TY.get(w.n).some(t => { const G = GENRE.filter(([a]) => a.test(t)); return !G.length || G.some(([, b]) => b.test(w.t)); });
  const M = ['p', 'r'].flatMap(x => V[x].flatMap(n => (par.get(x + n) || []).filter(accord).map(w => ({ ...w, k: x + n }))));
  // Le cœur de la station : là où le plus de noms différents se retrouvent dans un rayon de 9 km
  let c = null, n = 0; for (const a of M) { const s = new Set(M.filter(b => km(a.m, b.m) < 9).map(b => b.k)).size; if (s > n) { n = s; c = a.m; } }
  // Un nom courant se retrouve aussi chez la voisine : il ne compte que si, à 1 km autour, au moins un nom de la carte sur quatre est au bulletin
  const loin = (a, b) => Math.abs(a[0] - b[0]) > 0.0145, sur = w => { const A = T.filter(t => t.n && !loin(t.m, w.m) && km(t.m, w.m) < 1); return A.filter(t => V[t.x].includes(t.n)).length >= A.length * 0.25; };
  // Puis de proche en proche, par groupes sans saut de plus de 1,5 km. Un groupe à plus de 9 km du cœur doit toucher (3 km) un groupe gardé
  const reste = new Set(M.filter(w => c && km(c, w.m) < 25 && sur(w))), H = [];
  while (reste.size) {
    const [a] = reste, L = [a]; reste.delete(a);
    for (let i = 0; i < L.length; i++) for (const w of reste) if (km(w.m, L[i].m) < 1.5) { reste.delete(w); L.push(w); }
    if (new Set(L.map(w => w.k)).size >= 3) H.push(L);
  }
  const G = H.filter(L => L.some(w => km(c, w.m) < 9)).flat();
  for (let plus = true; plus;) { plus = false; for (const L of H) if (!G.includes(L[0]) && L.some(w => G.some(g => km(g.m, w.m) < 3))) { G.push(...L); plus = true; } }
  const vu = x => new Set(G.filter(w => w.x === x).map(w => w.k)).size;
  B.push({ id, nom, O, V, G, r: vu('r'), p: vu('p') });
}
// Un bulletin partiel ne sert pas si un plus complet couvre déjà ses remontées ; deux voisins se partagent la carte au plus près
B.sort((a, b) => b.r + b.p - a.r - a.p);
const pris = [], pos = w => w.x + w.m.map(v => v.toFixed(4)).join();
for (const b of B) {
  const part = b.r / (b.V.r.length || 1), deja = pris.find(o => { const S = new Set(o.G.map(pos)); return b.G.filter(w => S.has(pos(w))).length > b.G.length * 0.6; });
  const non = part < 0.5 && b.r < 25 || b.r < 3 ? 'trop peu de noms retrouvés' : deja ? `déjà dans ${deja.nom}` : '';
  console.log(`${non ? '  -' : 'oui'} ${b.nom.padEnd(26)} remontées ${b.r}/${b.V.r.length}, pistes ${b.p}/${b.V.p.length}${non ? ' : ' + non : ''}`);
  if (process.env.DETAIL === b.id) { const S = new Set(b.G.map(w => w.k)); console.log(['p', 'r'].flatMap(x => b.V[x].filter(n => !S.has(x + n)).map(n => x + ':' + n)).join(' | ')); }
  if (!non) pris.push(b);
}
// Chaque morceau de carte revient à la station du nom retrouvé le plus proche, à 1,5 km au plus ; une case, à la station la plus présente
const C = new Map();
for (const w of T) {
  let m = 1.5, s = null; for (const b of pris) for (const g of b.G) { if (Math.abs(g.m[0] - w.m[0]) > 0.03) continue; const d = g.k === w.x + w.n && g.d === w.d ? 0 : km(g.m, w.m); if (d < m) { m = d; s = b; } }
  if (s) { const k = cel(w.d).join(); if (!C.has(k)) C.set(k, new Map()); const n = C.get(k); n.set(s, (n.get(s) || 0) + (m === 0 ? 3 : 1)); }
}
const Z = new Map(pris.map(b => [b, []])); for (const [k, n] of C) Z.get([...n].sort((a, b) => b[1] - a[1])[0][0]).push(k.split(',').map(Number));
const rond = v => +v.toFixed(3);
const S = pris.map(b => {
  // Les cases côte à côte, puis les bandes pareilles d'une ligne à l'autre, sont réunies en rectangles sud, ouest, nord, est
  const L = Z.get(b).sort((a, c) => a[0] - c[0] || a[1] - c[1]), R = [];
  for (const [y, x] of L) { const r = R[R.length - 1]; if (r && r[0] === y && r[3] === x) r[3]++; else R.push([y, x, y + 1, x + 1]); }
  const F = []; for (const r of R) { const o = F.find(f => f[2] === r[0] && f[1] === r[1] && f[3] === r[3]); if (o) o[2]++; else F.push(r); }
  return { id: b.id, nom: b.nom, ...(ANCIEN.has(b.id) ? { ancien: 1 } : {}), min: Math.max(5, Math.round((b.O.p.length + b.O.r.length) / 2)), z: F.map(r => [rond(r[0] * PAS[0]), rond(r[1] * PAS[1]), rond(r[2] * PAS[0]), rond(r[3] * PAS[1])]) };
}).filter(s => s.z.length).sort((a, b) => a.id < b.id ? -1 : 1);
writeFileSync(new URL('../robot/stations-ski.json', import.meta.url), '[\n' + S.map(s => JSON.stringify(s)).join(',\n') + '\n]\n');
console.log(`${S.length} stations, ${S.reduce((n, s) => n + s.z.length, 0)} rectangles`);
