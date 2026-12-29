// Lit le bulletin public d'ouverture des pistes et remontées d'une station, et le range pour l'appli.
//   node robot/ouvertures.mjs <dossier>                      lit les bulletins et écrit un fichier par station, plus stations.json (la liste, avec la zone de chacune)
//   node robot/ouvertures.mjs <dossier> attente              dit dans combien de secondes faire le prochain relevé, ou « non » s'il n'y a rien à faire (robot/ouvertures.sh)
//   node robot/ouvertures.mjs <dossier> <page> [station]     relit une page enregistrée (essais)
// Les stations viennent de robot/stations-ski.json, fabriqué par outils/stations-ski.mjs. Le site est public et partagé : une page à la fois, une seconde de pause, quatre relevés par jour (choix de Thibault). Un bulletin illisible ou trop court n'écrit rien : la copie précédente reste, avec son heure.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const ICI = import.meta.url, STATIONS = JSON.parse(readFileSync(new URL('stations-ski.json', ICI), 'utf8')).map(S => ({ ...S, url: S.ancien ? `https://bulletin.lumiplan.pro/bulletin.php?station=${S.id}&region=alpes&pays=france&lang=fr` : `https://bulletinv3.lumiplan.pro/bulletin.php?station=${S.id}&lang=fr&isSoir=false` }));
const PAUSE = 1000;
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
// Les quatre relevés, heure de Paris : le plan du matin, une fois les remontées parties, le midi, l'après-midi
const RELEVES = [[8, 30], [10, 0], [12, 30], [15, 0]], FIN = 100 * 6e4, AVANCE = 60 * 6e4;
// GitHub retarde ou saute beaucoup de départs : un départ rattrape le relevé manqué, attend celui de l'heure qui vient, ou ne fait rien. lu : heure du dernier relevé
export const attente = (t, lu) => {
  const [j, m, a] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t).split('/');
  const H = RELEVES.map(([h, n]) => heureParis([, j, m, a, h, n])), du = H.findLast(h => h <= t), suivant = H.find(h => h > t);
  if (du && lu < du && (suivant || t < du + FIN)) return 0;
  return suivant && suivant - t <= AVANCE ? Math.ceil((suivant - t) / 1000) : null;
};
const assez = (O, S) => {
  if (O.p.length + O.r.length < S.min || !O.r.length) throw new Error(`bulletin trop court : ${O.p.length} pistes, ${O.r.length} remontées`);
  return O;
};
// L'ancien site (S.ancien) : même contenu, autre page
const COUL2 = { V: 0, B: 1, R: 2, N: 3 }, GENRE2 = { TK: 'SURFACE_LIFT', TS: 'CHAIRLIFT', TSD: 'DETACHABLE_CHAIRLIFT', TC: 'GONDOLA', TMX: 'GONDOLA', TPH: 'TRAM', TR: 'MAGIC_CARPET' }, ETAT2 = { O: 'o', P: 'p', F: 'f', HP: 'h' };
const lire2 = (html, S) => {
  const d = /Mise à jour le\s+(\d\d)\/(\d\d)\/(\d{4})\s+à\s+(\d\d):(\d\d)/.exec(html);
  if (!d) throw new Error('heure du bulletin introuvable');
  const O = { format: 1, id: S.id, nom: S.nom, source: S.url, maj: heureParis(d), p: [], r: [] };
  for (const b of html.split(/(?=<div class="[^"]*\bprl_group\b)/).slice(1)) {
    const type = /image\/type\/([\w-]+)\.svg/.exec(b)?.[1] || '', [nom, heures, message] = [/prl_name">\s*<div class="text">([^<]*)/, /class="subtext">([^<]*)/, /prl_message"\s*>\s*<div class="text">([^<]*)/].map(x => net(x.exec(b)?.[1])), e = ETAT2[/image\/etats\/(\w+)\.svg/.exec(b)?.[1]];
    if (!nom || !e) continue;
    const H = [...heures.matchAll(/\b(\d\d):(\d\d)\b/g)].map(x => x[1] * 60 + +x[2]), fin = [H.length ? H[0] : null, H.length > 1 ? H[H.length - 1] : null, message], c = /^A-(\w)$/.exec(type); // A : alpin ; F : fond
    if (c && COUL2[c[1]] != null) O.p.push([nom, COUL2[c[1]], e, ...fin]);
    else if (GENRE2[type]) O.r.push([nom, GENRE2[type], e, ...fin]);
  }
  return O;
};
export const lire = (html, S) => {
  if (S.ancien) return assez(lire2(html, S), S);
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
  return assez(O, S);
};
const [, moi, dossier, page, id = 'la-plagne'] = process.argv;
if (moi?.endsWith('ouvertures.mjs') && page === 'attente') {
  let lu = 0; try { lu = JSON.parse(readFileSync(`${dossier}/stations.json`, 'utf8')).lu || 0; } catch {}
  console.log(attente(Date.now(), lu) ?? 'non');
} else if (moi?.endsWith('ouvertures.mjs')) {
  mkdirSync(dossier, { recursive: true });
  let lus = 0, rates = [];
  const passer = async L => { rates = []; let suite = 0; for (const [i, S] of L.entries()) {
    try {
      let html;
      if (page) html = readFileSync(page, 'utf8');
      else {
        if (lus + rates.length) await new Promise(ok => setTimeout(ok, PAUSE));
        const r = await fetch(S.url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`réponse ${r.status}`); html = await r.text();
      }
      const O = lire(html, S);
      writeFileSync(`${dossier}/${S.id}.json`, JSON.stringify(O)); lus++; suite = 0;
      console.log(`${S.nom} : ${O.p.length} pistes, ${O.r.length} remontées, bulletin du ${new Date(O.maj).toISOString()}`);
    } catch (e) { rates.push(S); suite++; console.log(`${S.nom} : ${e.message}`); }
    // Le site ne répond plus : inutile d'insister sur les suivantes
    if (suite > 9) { rates.push(...L.slice(i + 1)); break; }
  } };
  await passer(STATIONS.filter(S => !page || S.id === id));
  // Le prochain relevé est loin : une deuxième chance pour les stations ratées
  if (!page && lus && rates.length) { await new Promise(ok => setTimeout(ok, 60000)); await passer(rates); }
  // Moins de la moitié des stations lues : le relevé reste à faire, le prochain départ s'en charge
  let lu = 0; try { lu = JSON.parse(readFileSync(`${dossier}/stations.json`, 'utf8')).lu || 0; } catch {}
  if (lus * 2 >= STATIONS.length) lu = Date.now();
  writeFileSync(`${dossier}/stations.json`, JSON.stringify({ format: 1, lu, s: STATIONS.map(({ id, nom, z }) => ({ id, nom, z })) }));
  console.log(`${lus} bulletins lus, ${rates.length} ratés`);
  // Quelques stations fermées ou en panne n'empêchent pas de publier les autres
  process.exit(rates.length && !lus ? 1 : 0);
}
