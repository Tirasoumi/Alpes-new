// Copie les bulletins d'avalanche officiels de Météo-France (BERA, en PDF) des 35 massifs français.
//   METEOFRANCE_CLE=… node robot/bera.mjs <dossier>
// <dossier>/bera.json est le sommaire d'avant, s'il existe. Seuls les bulletins nouveaux sont repris, dans <dossier>/pdf/, puis le sommaire est réécrit.
// Un massif qui ne répond pas garde son bulletin d'avant, avec ses dates : l'appli ne montre plus un bulletin périmé.
// Essais : BASE (adresse du service) et PAUSE (ms entre deux demandes ; le service en accepte 50 par minute)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { heureParis } from './ouvertures.mjs';
// Mêmes numéros que les contours de l'appli (FR-01 à FR-74). 71 est l'Andorre, sans bulletin français
export const MASSIFS = [...Array(23).keys()].map(i => i + 1).concat(40, 41, 64, 65, 66, 67, 68, 69, 70, 72, 73, 74);
const BASE = process.env.BASE || 'https://public-api.meteofrance.fr/public/DPBRA/v1', PAUSE = +(process.env.PAUSE ?? 1400);
// Le secret peut contenir la commande entière copiée sur le portail : on n'en garde que la clé
export const cle = t => /eyJ[\w-]+=*\.[\w-]+=*\.[\w-]+=*/.exec(t || '')?.[0];
const temps = t => { const d = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(t || ''); return d ? heureParis([0, d[3], d[2], d[1], d[4], d[5]]) : NaN; };
// En-tête du bulletin : massif, heure de rédaction (d), fin de validité (v)
export const entete = (xml, n) => {
  const T = /<BULLETINS_NEIGE_AVALANCHE\b[^>]*>/.exec(xml)?.[0], a = k => new RegExp(`\\b${k}="([^"]*)"`).exec(T || '')?.[1];
  if (!T || +a('ID') !== n) throw new Error('bulletin illisible ou d’un autre massif');
  const e = { nom: a('MASSIF'), d: temps(a('DATEBULLETIN')), v: temps(a('DATEVALIDITE')), p: a('DATEDIFFUSION') || a('DATEBULLETIN') };
  if (!e.nom || !(e.v > e.d)) throw new Error('dates du bulletin illisibles');
  return e;
};
const nomFichier = e => `BERA-${e.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-')}-${e.p.slice(0, 16).replace(/:/g, 'h')}.pdf`;
const [, moi, dossier] = process.argv;
if (moi?.endsWith('/bera.mjs')) {
  const K = cle(process.env.METEOFRANCE_CLE);
  if (!K) { console.log('Clé METEOFRANCE_CLE absente ou illisible.'); process.exit(1); }
  if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${K}`);
  const demander = async (n, format) => {
    await new Promise(f => setTimeout(f, PAUSE));
    const r = await fetch(`${BASE}/massif/BRA?id-massif=${n}&format=${format}`, { headers: { apikey: K }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`réponse ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  };
  mkdirSync(`${dossier}/pdf`, { recursive: true });
  let avant = {};
  try { avant = JSON.parse(readFileSync(`${dossier}/bera.json`, 'utf8')).massifs; } catch { /* premier passage */ }
  const M = { ...avant };
  let neufs = 0, rates = 0;
  for (const n of MASSIFS) try {
    const e = entete(String(await demander(n, 'xml')), n), f = nomFichier(e);
    // L'été, le service peut encore donner le dernier bulletin : il est périmé, inutile de le copier
    if (avant[n]?.f === f || e.v <= Date.now()) continue;
    const pdf = await demander(n, 'pdf');
    if (pdf.subarray(0, 5).toString() !== '%PDF-' || !pdf.subarray(-1024).includes('%%EOF')) throw new Error('PDF incomplet');
    writeFileSync(`${dossier}/pdf/${f}`, pdf);
    M[n] = { f, d: e.d, v: e.v };
    neufs++;
  } catch (e) { rates++; console.log(`Massif ${n} : ${e.message}`); }
  if (neufs) writeFileSync(`${dossier}/bera.json`, JSON.stringify({ format: 1, massifs: M }));
  console.log(`${neufs} bulletins nouveaux, ${rates} sans réponse, ${Object.values(M).filter(m => m.v > Date.now()).length} en cours de validité`);
  // Quelques massifs muets ne sont pas une panne : le passage suivant les reprend
  process.exit(rates > MASSIFS.length / 2 ? 1 : 0);
}
