// Lit le bulletin public d'ouverture des pistes et remontées d'une station, et le range pour l'appli.
//   node robot/ouvertures.mjs <dossier>            lit les bulletins et écrit un fichier par station
//   node robot/ouvertures.mjs <dossier> <page>     relit une page enregistrée (essais)
// Une lecture par passage et par station. Un bulletin illisible ou trop court n'écrit rien : la copie précédente reste, avec son heure.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const STATIONS = [{ id: 'la-plagne', nom: 'La Plagne', url: 'https://bulletinv3.lumiplan.pro/bulletin.php?station=la-plagne&lang=fr&isSoir=false', min: 100 }];
// o ouvert, p prévu, r retardé, a à l'arrêt, f fermé, h hors période
const ETAT = { opened: 'o', scheduled: 'p', delayed: 'r', on_hold: 'a', closed: 'f', out_period: 'h' };
const COUL = { GREEN: 0, BLUE: 1, RED: 2, BLACK: 3 };
const net = t => (t || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// L'heure du bulletin est celle de Paris, été comme hiver
export const heureParis = ([, j, m, a, h, n]) => {
  const u = Date.UTC(+a, m - 1, +j, +h, +n);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(u).map(x => [x.type, x.value]));
  return u - (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - u);
};
export const lire = (html, S) => {
  const d = /Mis à jour le\s+(\d\d)\/(\d\d)\/(\d{4})\s+à\s+(\d\d):(\d\d)/.exec(html);
  if (!d) throw new Error('heure du bulletin introuvable');
  const O = { format: 1, id: S.id, nom: S.nom, source: S.url, maj: heureParis(d), p: [], r: [] };
  let sorte = '';
  for (const b of html.split(/(?=<div class="POI_info">|<div class="POI_title">)/)) {
    if (b.startsWith('<div class="POI_title">')) { sorte = net(/class="title">([^<]*)/.exec(b)?.[1]); continue; }
    if (!b.startsWith('<div class="POI_info">')) continue;
    const type = /image\/type\/(\w+)\.svg/.exec(b)?.[1] || '', nom = net(/class="nom">([^<]*)/.exec(b)?.[1]), e = ETAT[/etats\/lp_runway_trail_(\w+)\.svg/.exec(b)?.[1]];
    if (!nom || !e) continue;
    // Plages horaires : la première ouverture et la dernière fermeture
    const H = [...(/class="heure">([\s\S]*?)<\/div>/.exec(b)?.[1] || '').matchAll(/\b(\d\d):(\d\d)\b/g)].map(x => x[1] * 60 + +x[2]);
    const fin = [H.length ? H[0] : null, H.length > 1 ? H[H.length - 1] : null, net(/class="message">([^<]*)/.exec(b)?.[1])];
    const c = /^DOWNHILL_SKIING_(\w+)$/.exec(type);
    if (c && COUL[c[1]] != null) O.p.push([nom, COUL[c[1]], e, ...fin]);
    else if (/^Remontées/i.test(sorte)) O.r.push([nom, type, e, ...fin]);
  }
  if (O.p.length + O.r.length < S.min || !O.r.length) throw new Error(`bulletin trop court : ${O.p.length} pistes, ${O.r.length} remontées`);
  return O;
};
const [, moi, dossier, page] = process.argv;
if (moi?.endsWith('ouvertures.mjs')) {
  mkdirSync(dossier, { recursive: true });
  let rate = 0;
  for (const S of STATIONS) try {
    let html;
    if (page) html = readFileSync(page, 'utf8');
    else { const r = await fetch(S.url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`réponse ${r.status}`); html = await r.text(); }
    const O = lire(html, S);
    writeFileSync(`${dossier}/${S.id}.json`, JSON.stringify(O));
    console.log(`${S.nom} : ${O.p.length} pistes, ${O.r.length} remontées, bulletin du ${new Date(O.maj).toISOString()}`);
  } catch (e) { rate++; console.log(`${S.nom} : ${e.message}`); }
  process.exit(rate ? 1 : 0);
}
