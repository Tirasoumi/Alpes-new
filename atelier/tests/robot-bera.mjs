// Le robot des bulletins d'avalanche, face à un faux service Météo-France : premier passage, rien de neuf, panne, mauvais massif, clé cachée
import { execFile } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { MASSIFS, cle, entete } from '../../robot/bera.mjs';
let rate = 0, mode = '', pdfs = 0, mauvaise = 0;
const egal = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) rate++; console.log((ok ? 'ok   ' : 'NON  ') + n, ok ? '' : `${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`); };
const K = 'eyJfaux.eyJfaux=.sig_na-ture==', iso = h => new Date(Date.now() + h * 36e5).toISOString().slice(0, 16) + ':00';
let d = iso(-10), v = iso(20);
const S = createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), n = +u.searchParams.get('id-massif');
  if (q.headers.apikey !== K) { mauvaise++; r.writeHead(401).end(); return; }
  if (mode === 'panne' || (mode === 'un' && n === 3)) { r.writeHead(500).end(); return; }
  if (u.searchParams.get('format') === 'pdf') { pdfs++; r.end(mode === 'coupe' ? '%PDF-1.7 moitié' : `%PDF-1.7 ${n} %%EOF`); return; }
  r.end(`<?xml version="1.0"?><BULLETINS_NEIGE_AVALANCHE ID="${mode === 'autre' ? n + 1 : n}" MASSIF="Massif é ${n}" DATEBULLETIN="${d}" DATEVALIDITE="${v}" DATEDIFFUSION="${d}" AMENDEMENT="false"></BULLETINS_NEIGE_AVALANCHE>`);
}).listen(0);
const D = mkdtempSync(`${tmpdir()}/bera-`), robot = (env = {}) => new Promise(f => execFile('node', [new URL('../../robot/bera.mjs', import.meta.url).pathname, D], { env: { ...process.env, GITHUB_ACTIONS: '', PAUSE: '0', BASE: `http://localhost:${S.address().port}`, METEOFRANCE_CLE: `Voici\ncurl -H 'apikey: ${K}'`, ...env } }, (e, o) => f({ code: e ? e.code : 0, o })));
const lu = () => JSON.parse(readFileSync(`${D}/bera.json`, 'utf8')), nb = () => { const t = readdirSync(`${D}/pdf`).length; rmSync(`${D}/pdf`, { recursive: true }); return t; };
egal('35 massifs, sans l’Andorre', [MASSIFS.length, MASSIFS.includes(71)], [35, false]);
egal('clé trouvée dans la commande', cle(`x 'apikey: ${K}'`), K);
const e = entete('<BULLETINS_NEIGE_AVALANCHE ID="3" MASSIF="Mont-Blanc" DATEBULLETIN="2026-12-27T16:00:00" DATEVALIDITE="2026-12-28T18:00:00">', 3);
egal('heure de Paris', [new Date(e.d).toISOString(), new Date(e.v).toISOString()], ['2026-12-27T15:00:00.000Z', '2026-12-28T17:00:00.000Z']);
egal('sans clé, échec', (await robot({ METEOFRANCE_CLE: '' })).code, 1);
let r = await robot();
egal('premier passage', [r.code, nb(), Object.keys(lu().massifs).length], [0, 35, 35]);
egal('clé jamais écrite', r.o.includes('eyJ') || JSON.stringify(lu()).includes('eyJ'), false);
egal('nom de fichier simple', /^BERA-Massif-e-3-\d{4}-\d\d-\d\dT\d\dh\d\d\.pdf$/.test(lu().massifs[3].f), true);
pdfs = 0; r = await robot(); egal('rien de neuf, rien de repris', [r.code, nb(), pdfs], [0, 0, 0]);
const vieux = lu().massifs; d = iso(-1); v = iso(28);
mode = 'panne'; r = await robot(); egal('panne : échec, sommaire gardé', [r.code, nb(), lu().massifs], [1, 0, vieux]);
mode = 'autre'; r = await robot(); egal('mauvais massif refusé', [r.code, nb(), lu().massifs], [1, 0, vieux]);
mode = 'coupe'; r = await robot(); egal('PDF incomplet refusé', [r.code, nb(), lu().massifs], [1, 0, vieux]);
mode = 'un'; r = await robot(); egal('un massif muet garde l’ancien', [r.code, nb(), lu().massifs[3], lu().massifs[4].f !== vieux[4].f], [0, 34, vieux[3], true]);
mode = ''; d = iso(-60); v = iso(-30); r = await robot(); egal('périmé, pas copié', [r.code, nb()], [0, 0]);
egal('clé toujours envoyée', mauvaise, 0);
S.close(); rmSync(D, { recursive: true });
process.exit(rate ? 1 : 0);
