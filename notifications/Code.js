// Prévient les membres d'un groupe qu'une sortie est proposée ou annulée, appli fermée comprise.
// Google Apps Script, dans le compte Google de Thibault : ce fichier y est recopié à la main, avec appsscript.json.
// Aucune clé ici : le script agit avec les droits de son propriétaire sur le projet Firebase.
//
// La page envoie { jeton, g, s } : le jeton de connexion de l'auteur, le groupe et la sortie. Rien d'autre n'est cru :
// - la sortie est lue avec le jeton de l'auteur, donc les règles de la base vérifient qu'il est membre du groupe ;
// - le texte vient de la base, jamais de la demande ;
// - une sortie ne prévient qu'une fois, dans les dix minutes, et un groupe dix fois par heure au plus.
const PROJET = 'alpes-topo', BASE = `projects/${PROJET}/databases/(default)/documents`, API = 'https://firestore.googleapis.com/v1/';
const DELAI = 10 * 60e3, PAR_HEURE = 10, APPAREILS = 5;
const NOMS = { piste: 'ski de piste', ski: 'ski de rando', rando: 'à pied', trail: 'trail', alpi: 'alpinisme', glace: 'cascade de glace', raq: 'raquettes', para: 'parapente', route: 'vélo de route', gravel: 'gravel', vtt: 'VTT' };
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function doPost(e) {
  let r;
  try { r = prevenir(JSON.parse(e.postData.contents)); } catch (x) { console.error(String(x && x.stack || x)); r = { ok: false, m: 'panne' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('GROSSECARTE'); }
// À lancer une fois depuis l'éditeur, pour donner les autorisations. N'envoie rien à personne
function autoriser() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const p = ['firestore.googleapis.com/v1/' + BASE + '/codes?pageSize=1', 'fcm.googleapis.com/v1/projects/' + PROJET + '/messages:send'];
  const lu = UrlFetchApp.fetch('https://' + p[0], { headers: moi_(), muteHttpExceptions: true }).getResponseCode();
  // Un essai à blanc vers une adresse qui n'existe pas : 400 veut dire « droit d'envoyer, mais adresse fausse »
  const env = UrlFetchApp.fetch('https://' + p[1], { method: 'post', contentType: 'application/json', headers: moi_(), muteHttpExceptions: true, payload: JSON.stringify({ validate_only: true, message: { token: 'essai', data: { t: 'essai' } } }) }).getResponseCode();
  console.log(`Base : ${lu === 200 ? 'bon' : 'erreur ' + lu}. Envoi : ${env === 400 ? 'bon' : 'erreur ' + env}.`);
}

function moi_() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; }
// Une valeur de Firestore, remise en clair
function clair_(v) {
  if (!v) return undefined;
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, clair_(x)]));
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(clair_);
  return 'integerValue' in v ? +v.integerValue : 'nullValue' in v ? null : Object.values(v)[0];
}
const doc_ = t => clair_({ mapValue: { fields: JSON.parse(t).fields } });
const lire_ = (chemin, entetes) => UrlFetchApp.fetch(API + BASE + chemin, { headers: entetes, muteHttpExceptions: true });

function prevenir(q) {
  const non = m => ({ ok: false, m }), id = /^[A-Za-z0-9]{1,40}$/;
  if (!q || !id.test(q.g) || !id.test(q.s) || typeof q.jeton !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(q.jeton) || q.jeton.length > 4000) return non('demande');
  const lu = lire_(`/groupes/${q.g}/sorties/${q.s}`, { Authorization: 'Bearer ' + q.jeton });
  if (lu.getResponseCode() !== 200) return non('refus');
  // Firestore vient de contrôler la signature du jeton : on peut en croire l'identifiant
  const t = q.jeton.split('.')[1], u = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(t + '='.repeat((4 - t.length % 4) % 4))).getDataAsString()).sub;
  const s = doc_(lu.getContentText()), gr = lire_('/groupes/' + q.g, moi_());
  if (gr.getResponseCode() !== 200) return non('refus');
  const G = doc_(gr.getContentText()), annule = s.et === 'non';
  if (s.u !== u && !(annule && (G.u === u || (G.ad || []).includes(u)))) return non('refus');
  if (lire_('/bloques/' + u, moi_()).getResponseCode() !== 404) return non('refus');
  if (!(Date.now() - Date.parse(annule ? s.maj : s.le) < DELAI) || s.d < Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd')) return non('tard');
  // Une fois par sortie, et pas trop par groupe. Le verrou évite deux envois au même instant
  const C = CacheService.getScriptCache(), V = LockService.getScriptLock(), k = `${q.g}/${q.s}/${annule ? 'non' : 'ok'}`, h = `${q.g}/${Math.floor(Date.now() / 36e5)}`;
  if (!V.tryLock(5000)) return non('occupe');
  try {
    const n = +(C.get(h) || 0); if (C.get(k)) return non('deja'); if (n >= PAR_HEURE) return non('trop');
    C.put(k, '1', 21600); C.put(h, String(n + 1), 3700);
  } finally { V.releaseLock(); }
  return envoyer_(appareils_(q.g, u), {
    t: (annule ? 'Sortie annulée : ' : 'Nouvelle sortie : ') + s.t,
    c: `${NOMS[s.act] && s.t.toLowerCase() !== NOMS[s.act] ? NOMS[s.act].replace(/^./, c => c.toUpperCase()) + ', ' : ''}${date_(s.d)} à ${+s.h.slice(0, 2)} h ${s.h.slice(3)}. Groupe « ${G.nom} ».`.replace(/^./, c => c.toUpperCase()),
    g: q.g, s: q.s,
  });
}
function date_(d) { const [a, m, j] = d.split('-').map(Number); return `${JOURS[new Date(Date.UTC(a, m - 1, j)).getUTCDay()]} ${j === 1 ? '1er' : j} ${MOIS[m - 1]}`; }

// Les appareils des membres qui ont demandé à être prévenus pour ce groupe, sauf ceux de l'auteur
function appareils_(g, auteur) {
  const m = lire_(`/groupes/${g}/membres?pageSize=100&mask.fieldPaths=le`, moi_());
  if (m.getResponseCode() !== 200) throw new Error('membres ' + m.getResponseCode());
  const U = (JSON.parse(m.getContentText()).documents || []).map(d => d.name.split('/').pop()).filter(x => x !== auteur);
  if (!U.length) return [];
  const r = UrlFetchApp.fetch(API + BASE + ':batchGet', { method: 'post', contentType: 'application/json', headers: moi_(), muteHttpExceptions: true, payload: JSON.stringify({ documents: U.map(x => `${BASE}/users/${x}/moi/notif`) }) });
  if (r.getResponseCode() !== 200) throw new Error('appareils ' + r.getResponseCode());
  return JSON.parse(r.getContentText()).flatMap(x => {
    if (!x.found) return [];
    const v = clair_({ mapValue: { fields: x.found.fields } });
    if (!Array.isArray(v.g) || !v.g.includes(g) || !v.j || typeof v.j !== 'object') return [];
    return Object.entries(v.j).filter(([t]) => /^[\w:-]{20,400}$/.test(t)).sort((a, b) => (b[1]?.le || 0) - (a[1]?.le || 0)).slice(0, APPAREILS).map(([t]) => ({ u: x.found.name.split('/').slice(-3)[0], t }));
  });
}
function envoyer_(A, data) {
  if (!A.length) return { ok: true, n: 0 };
  const R = UrlFetchApp.fetchAll(A.map(a => ({
    url: `https://fcm.googleapis.com/v1/projects/${PROJET}/messages:send`, method: 'post', contentType: 'application/json', headers: moi_(), muteHttpExceptions: true,
    payload: JSON.stringify({ message: { token: a.t, data, android: { priority: 'high', ttl: '86400s' }, webpush: { headers: { TTL: '86400', Urgency: 'high' } } } }),
  })));
  const partis = new Set(); let rate = 0;
  R.forEach((r, i) => {
    const c = r.getResponseCode(); if (c === 200) return partis.add(A[i].u);
    if (c !== 404) { rate++; console.warn(c + ' ' + r.getContentText().slice(0, 300)); return; }
    // Appareil parti : page désinstallée ou autorisation retirée. On l'oublie
    UrlFetchApp.fetch(`${API}${BASE}/users/${A[i].u}/moi/notif?updateMask.fieldPaths=${encodeURIComponent('j.`' + A[i].t + '`')}&currentDocument.exists=true`, { method: 'patch', contentType: 'application/json', headers: moi_(), muteHttpExceptions: true, payload: '{"fields":{}}' });
  });
  return { ok: !rate || partis.size > 0, n: partis.size };
}
