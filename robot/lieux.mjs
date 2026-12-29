// Lieux à voir, tirés des extraits d'OpenStreetMap : points de vue, cascades, lacs, grottes et gorges, patrimoine, curiosités.
// Seul le robot s'en sert : la page lit les fichiers déjà rangés (src/lieux.js), sans lecture en direct.
//   g genre (v point de vue, c cascade, l lac, n nature, p patrimoine, s curiosité), n nom, m position, r rang (3 dès le zoom 11, puis 2, 1, 0 de plus en plus près)
//   a altitude, h hauteur d'une cascade en mètres, d direction de la vue en degrés, q Wikidata, w Wikipédia (« fr:Titre »), i numéro OpenStreetMap
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const P = createRequire(import.meta.url)('../src/partage.js');
const HISTO = 'castle,fort,fortress,ruins,monastery,archaeological_site,city_gate,tower,aqueduct';
export const FILTRE = ['nw/tourism=viewpoint', 'nwr/tourism=attraction', 'nw/waterway=waterfall', 'nw/natural=waterfall,cave_entrance,arch,gorge', 'nwr/natural=water', 'nwr/historic=' + HISTO];
const EAU = ['nwr/natural=water'], CONNU = ['nwr/wikidata', 'nwr/wikipedia', 'nwr/ele'];
const texte = v => String(v ?? '').trim(), H = new Set(HISTO.split(','));
// « 1 850 », « 1.850 » et « 1,850 » valent mille huit cent cinquante
const nombre = (v, max, min = 1) => { const n = Math.round(parseFloat(texte(v).replace(/\s/g, '').replace(/^(\d)[.,](\d{3})(?!\d)/, '$1$2').replace(',', '.'))); return n >= min && n < max && !/ft|'|pied/i.test(texte(v)) ? n : 0 };
const ROSE = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
// Une direction seulement si elle est unique et se lit sans doute. 0 (plein nord) est noté 360
const direction = v => { const t = texte(v).toUpperCase(), i = ROSE.indexOf(t); return i >= 0 ? Math.round(i * 22.5) || 360 : /^\d{1,3}(\.\d+)?$/.test(t) && +t <= 360 ? Math.round(+t) || 360 : 0 };
// « fr:Titre ». Une adresse complète est remise sous cette forme ; un renvoi à un paragraphe est retiré
const article = v => { let t = texte(v); const u = /^https?:\/\/([a-z-]{2,12})\.(?:m\.)?wikipedia\.org\/wiki\/([^?#]+)/.exec(t); if (u) try { t = u[1] + ':' + decodeURIComponent(u[2]).replace(/_/g, ' ') } catch { return '' } t = t.split('#')[0].trim(); return /^(?!https?:)[a-z-]{2,12}:.{1,120}$/.test(t) ? t : '' };
const dansZone = ([la, lo], Z) => la >= Z[0] && la <= Z[2] && lo >= Z[1] && lo <= Z[3];

// Un objet d'OpenStreetMap et son centre : un lieu, ou null
export function lieu(e, m) {
  const t = e.tags || {}, n = texte(t['name:fr'] || t.name).slice(0, 80), w = article(t.wikipedia), q = /^Q\d{1,12}$/.test(texte(t.wikidata)) ? texte(t.wikidata) : '';
  if (!m || !dansZone(m, P.EUROPE) || /^(private|no)$/.test(t.access || '') || ['ruins', 'abandoned', 'disused', 'demolished', 'destroyed'].some(k => t[k] === 'yes' && k !== 'ruins') || t.indoor === 'yes') return null;
  const chute = t.waterway === 'waterfall' || t.natural === 'waterfall';
  let g = '', r = 0;
  if (chute) { g = 'c'; r = w ? 3 : n ? 2 : 0 }
  else if (t.tourism === 'viewpoint') { g = 'v'; r = w ? 3 : n ? 2 : 0 }
  else if (/^(cave_entrance|arch|gorge)$/.test(t.natural || '')) { if (!n) return null; g = 'n'; r = w ? 3 : q ? 2 : 1 }
  // Des lacs, il y en a des centaines de milliers : ceux que quelqu'un a décrits ou mesurés, et hors de France et des Alpes, seulement ceux qui ont un article
  else if (t.natural === 'water') { if (!n || /^(river|stream|canal|ditch|drain|lock|moat|basin|wastewater|fountain|harbour|reflecting_pool|swimming_pool|fishpond)$/.test(t.water || '') || !(w || dansZone(m, P.ZONE) && (q || t.ele))) return null; g = 'l'; r = w ? 3 : 1 }
  else if (H.has(t.historic)) { if (!n || !w && !q) return null; g = 'p'; r = w ? 2 : 1 }
  else if (t.tourism === 'attraction') { if (!n || !w && !q || /^(peak|volcano|saddle|ridge|glacier)$/.test(t.natural || '') || t.attraction || t.aerialway || t.leisure || t.shop || t.amenity === 'restaurant') return null; g = t.natural || t.geological ? 'n' : t.historic || t.building ? 'p' : 's'; r = w ? 2 : 1 }
  else return null;
  const o = { i: e.type[0] + e.id, g, n, m: m.map(v => +v.toFixed(5)), r, a: nombre(t.ele, 4900, 10), h: chute ? nombre(t.height, 1000) : 0, d: g === 'v' ? direction(t.direction) : 0, q, w };
  for (const k in o) if (!o[k]) delete o[k]; return o;
}
// Par carreau d'un demi-degré. Le même lieu dessiné deux fois (un point et un contour, ou deux pays voisins) ne compte qu'une fois : le mieux renseigné reste
export function ranger(L) {
  const G = new Map(), vus = new Map(), vu = new Set(), note = o => (o.r || 0) * 4 + (o.q ? 2 : 0) + (o.a ? 1 : 0), cles = o => [o.q, o.q && !o.n ? '' : o.g + '|' + (o.n || '').toLowerCase()].filter(Boolean);
  for (const o of [...L].sort((a, b) => note(b) - note(a) || (a.i < b.i ? -1 : 1))) {
    if (vu.has(o.i)) continue; vu.add(o.i);
    const K = cles(o), M = K.flatMap(k => vus.get(k) || []), c = Math.cos(o.m[0] * Math.PI / 180), loin = o.n || o.q ? 400 : 60;
    if (M.some(m => Math.hypot((m[0] - o.m[0]) * 111195, (m[1] - o.m[1]) * 111195 * c) < loin)) continue;
    for (const k of K) vus.set(k, [...(vus.get(k) || []), o.m]); const x = P.CARREAU(...o.m); if (!G.has(x)) G.set(x, []); G.get(x).push(o);
  }
  return G;
}
const net = v => v.replace(/%([0-9a-f]+)%/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
const milieu = b => b && [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], unir = (a, b) => !a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
// Lit un extrait déjà réduit à FILTRE. Osmium écrit les positions dans les contours : aucun point n'est gardé en mémoire
export async function lire(extrait, tmp) {
  const run = a => execFileSync('osmium', [...a, '--no-progress', '--overwrite'], { stdio: ['ignore', 'inherit', 'inherit'] }), f = n => join(tmp, 'lieux-' + n), L = [];
  run(['tags-filter', extrait, ...FILTRE.filter(x => !EAU.includes(x)), '-o', f('a.osm.pbf')]);
  run(['tags-filter', extrait, ...EAU, '-o', f('e.osm.pbf')]); run(['tags-filter', f('e.osm.pbf'), ...CONNU, '-o', f('b.osm.pbf')]);
  for (const x of ['a', 'b']) {
    run(['add-locations-to-ways', f(x + '.osm.pbf'), '-f', 'opl,add_metadata=false', '-o', f('x.opl')]);
    const W = new Map(), N = new Map();
    for await (const l of createInterface({ input: createReadStream(f('x.opl')), crlfDelay: Infinity })) {
      const C = l.split(' '), id = +C[0].slice(1), F = {}; for (const c of C.slice(1)) F[c[0]] = c.slice(1);
      const tags = {}; if (F.T) for (const kv of F.T.split(',')) { const i = kv.indexOf('='); tags[net(kv.slice(0, i))] = net(kv.slice(i + 1)) }
      let b = null; const type = { n: 'node', w: 'way', r: 'relation' }[l[0]]; if (!type) continue;
      if (type === 'node') { b = [+F.y, +F.x, +F.y, +F.x]; N.set(id, b) }
      else if (type === 'way') { for (const p of (F.N || '').split(',')) { const m = /x(-?[\d.]+)y(-?[\d.]+)$/.exec(p); if (m) b = unir(b, [+m[2], +m[1], +m[2], +m[1]]) } W.set(id, b) }
      else for (const p of (F.M || '').split(',')) { const i = +p.slice(1).split('@')[0]; b = unir(b, p[0] === 'w' ? W.get(i) : p[0] === 'n' ? N.get(i) : null) }
      const o = F.T && b && lieu({ type, id, tags }, milieu(b)); if (o) L.push(o);
    }
  }
  return L;
}
