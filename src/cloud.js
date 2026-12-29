// Comptes et synchronisation (Firebase). Regroupé dans firebase.js par esbuild.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signInWithCredential, reauthenticateWithCredential, onAuthStateChanged, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, collectionGroup, documentId, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, deleteDoc, getDocs, onSnapshot, writeBatch, getDoc, getDocFromServer, query, where, limit, orderBy, getDocsFromCache, getDocsFromServer, getDocFromCache, Bytes, increment, serverTimestamp, runTransaction, deleteField, Timestamp, getCountFromServer, waitForPendingWrites, terminate, clearIndexedDbPersistence, arrayUnion, arrayRemove, FieldPath } from 'firebase/firestore';
import { getMessaging, getToken, deleteToken } from 'firebase/messaging';
import qrcode from 'qrcode-generator';
const KINDS = ['points', 'routes', 'folders', 'prefs', 'seances'];
let auth, db, appli;
const col = k => collection(db, 'users', auth.currentUser.uid, k);
const google = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
const forget = async () => { await window.Native?.signOut().catch(() => {}); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); };
export const init = (config, onUser) => {
  const app = appli = initializeApp(config);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  auth.languageCode = 'fr';
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  onAuthStateChanged(auth, u => onUser(u && { uid: u.uid, email: u.email || '' }));
};
// Dans l'appli installée, Google refuse les fenêtres web : la connexion passe par Android (window.Native)
const token = async () => GoogleAuthProvider.credential(await window.Native.google());
export const login = async () => window.Native ? signInWithCredential(auth, await token()) : signInWithPopup(auth, google());
// fromCache distingue « rien sur le serveur » de « pas encore de réponse du serveur »
export const watch = (kind, next, fail) => onSnapshot(col(kind), { includeMetadataChanges: kind === 'prefs' || kind === 'routes' }, s => next(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache), fail);
export const put = (kind, { id, ...data }) => setDoc(doc(col(kind), id), data);
export const del = (kind, id) => deleteDoc(doc(col(kind), id));
// Refuse de se déconnecter tant que des changements ne sont pas arrivés sur le serveur
// appareil : l'adresse de cet appareil pour les notifications, à oublier en partant
export const logout = async appareil => {
  const sent = await Promise.race([waitForPendingWrites(db).then(() => true), new Promise(r => setTimeout(r, 6000, false))]);
  if (!sent) return false;
  if (appareil) await Promise.race([oublierAppareil(appareil), new Promise(r => setTimeout(r, 6000))]);
  await signOut(auth); await forget(); return true;
};
export const remove = async () => {
  if (window.Native) await reauthenticateWithCredential(auth.currentUser, await token()); else await reauthenticateWithPopup(auth.currentUser, google());
  for (const k of KINDS) {
    const all = (await getDocs(col(k))).docs;
    for (let i = 0; i < all.length; i += 400) { const b = writeBatch(db); all.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
  }
  for (const d of (await getDocs(col('passages'))).docs) await effacer(d.data().r, d.id);
  for (const s of await siPermis(mesSites())) await effacerSite(s.id);
  await oterRetours();
  for (const g of await mesGroupes()) await quitter(g.id);
  for (const d of (await getDocs(col('moi'))).docs) await deleteDoc(d.ref);
  for (const d of (await getDocs(mesAvisQ())).docs) await deleteDoc(d.ref);
  await deleteDoc(suivi()).catch(e => { if (e.code !== 'permission-denied') throw e; });
  await deleteDoc(monProfil());
  await deleteUser(auth.currentUser); await forget();
};

// ----- Refuges, onglet Communauté : passages publiés par les utilisateurs. Les droits sont dans regles/firestore.rules -----
const passages = r => collection(db, 'refuges', String(r), 'passages'), passage = (r, p) => doc(passages(r), p), monProfil = () => doc(db, 'profils', auth.currentUser.uid);
const lirePassage = r => d => { const { v, ...x } = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, r: String(r), v: (v || []).map(b => b.toUint8Array()), attente: d.metadata.hasPendingWrites }; };
export const profil = async () => { const d = await getDoc(monProfil()); return d.exists() ? d.data() : null; };
export const moderateur = async () => (await getDoc(doc(db, 'moderateurs', auth.currentUser.uid))).exists();
export const compter = async r => (await getCountFromServer(query(passages(r), where('masque', '==', false)))).data().count;
// Les passages visibles de tous, plus les siens même masqués. L'identifiant commence par la date à l'envers : les plus récents arrivent d'abord
export const suivre = (r, next, fail) => {
  const V = [null, []], dire = () => V[0] && next([...new Map([...V[0], ...V[1]].map(p => [p.id, p])).values()]), o = { includeMetadataChanges: true };
  const S = [onSnapshot(query(passages(r), where('masque', '==', false), limit(40)), o, s => { if (s.metadata.fromCache && s.empty && navigator.onLine !== false) return; V[0] = s.docs.map(lirePassage(r)); dire(); }, fail)];
  if (auth.currentUser) S.push(onSnapshot(query(passages(r), where('u', '==', auth.currentUser.uid), limit(20)), o, s => { V[1] = s.docs.map(lirePassage(r)); dire(); }, fail));
  return () => S.forEach(f => f());
};
export const photo = async (r, p, i) => { const d = await getDoc(doc(passage(r, p), 'photos', String(i))); return d.exists() ? d.data().b.toUint8Array() : null; };
// Tout part ensemble, ou rien. photos : [grand, vignette] par photo
export const publier = (r, { id, d, s, e, t }, photos, ancien, pseudo) => {
  const b = writeBatch(db), ref = passage(r, id), u = auth.currentUser.uid, contenu = { d, s, e, t, v: photos.map(p => Bytes.fromUint8Array(p[1])) };
  if (ancien) {
    b.update(ref, { ...contenu, ...(ancien.masque ? { masque: false, n: 0, raison: '', corr: true } : {}) });
    for (let i = photos.length; i < ancien.v.length; i++) b.delete(doc(ref, 'photos', String(i)));
  } else {
    b.set(ref, { ...contenu, u, a: pseudo, le: serverTimestamp(), masque: false, n: 0, raison: '', corr: false, retire: false });
    b.update(monProfil(), { n: increment(1) });
    b.set(doc(db, 'users', u, 'passages', id), { r: String(r) });
  }
  photos.forEach((p, i) => b.set(doc(ref, 'photos', String(i)), { b: Bytes.fromUint8Array(p[0]) }));
  return b.commit();
};
export const effacer = (r, p) => {
  const b = writeBatch(db); for (let i = 0; i < 4; i++) b.delete(doc(passage(r, p), 'photos', String(i)));
  b.delete(passage(r, p)); b.delete(doc(db, 'users', auth.currentUser.uid, 'passages', p)); return b.commit();
};
export const signaler = async (r, p, m, nom) => { if (await compterSignal(r, p, m)) await setDoc(doc(db, 'alertes', p + '_' + auth.currentUser.uid), { r: String(r), p, nom: String(nom || 'Sans nom').slice(0, 120), m, le: serverTimestamp() }).catch(e => console.warn('alerte', e)); };
// Vrai s'il faut prévenir le modérateur : nouveau signalement, fait par quelqu'un d'autre que lui
const compterSignal = (r, p, m) => runTransaction(db, async t => {
  const ref = passage(r, p), s = doc(ref, 'signalements', auth.currentUser.uid), mod = await t.get(doc(db, 'moderateurs', auth.currentUser.uid)), d = await t.get(ref), deja = await t.get(s);
  if (!d.exists() || deja.exists()) return;
  const n = d.data().n + 1; t.set(s, { m, le: serverTimestamp() }); t.update(ref, { n, raison: m, masque: n >= 3 || mod.exists() }); return !mod.exists();
});
export const contestee = async p => (await getDoc(doc(db, 'contestations', p))).exists();
export const contester = (r, p, nom) => setDoc(doc(db, 'contestations', p), { r: String(r), nom: String(nom).slice(0, 120), u: auth.currentUser.uid, le: serverTimestamp() });
// Pour le modérateur
export const contestations = async () => Promise.all((await getDocs(query(collection(db, 'contestations'), limit(30)))).docs.map(async c => {
  const d = await getDoc(passage(c.data().r, c.id)); return { id: c.id, ...c.data(), p: d.exists() ? lirePassage(c.data().r)(d) : null };
}));
// Signalements à relire, réunis par passage. Si l'auteur a tout effacé entre-temps, il n'y a plus rien à décider
export const alertes = async () => {
  const M = new Map(); for (const d of (await getDocs(query(collection(db, 'alertes'), limit(60)))).docs) { const a = d.data(), x = M.get(a.p) || { id: a.p, r: a.r, nom: a.nom, m: [], al: [] }; if (!x.m.includes(a.m)) x.m.push(a.m); x.al.push(d.id); M.set(a.p, x); }
  const L = await Promise.all([...M.values()].map(async x => { const d = await getDoc(passage(x.r, x.id)); return { ...x, p: d.exists() && !d.data().retire ? lirePassage(x.r)(d) : null }; }));
  for (const x of L) if (!x.p) for (const i of x.al) deleteDoc(doc(db, 'alertes', i)).catch(() => {});
  return L.filter(x => x.p);
};
export const juger = (c, garder) => {
  const b = writeBatch(db), ref = passage(c.r, c.id);
  if (c.p && garder) b.update(ref, { masque: false, n: 0, raison: '' });
  else if (c.p) { b.update(ref, { masque: true, retire: true, t: '', e: {}, v: [] }); for (let i = 0; i < 4; i++) b.delete(doc(ref, 'photos', String(i))); }
  for (const i of c.al || []) b.delete(doc(db, 'alertes', i));
  b.delete(doc(db, 'contestations', c.id)); return b.commit();
};
export const bloquer = u => setDoc(doc(db, 'bloques', u), { le: serverTimestamp() });

// ----- Refuges ajoutés par les utilisateurs. « users/…/retours » garde la liste de mes retours, « profils/…/places » mes trois ajouts en attente -----
const sites = () => collection(db, 'sites'), site = s => doc(db, 'sites', s), placeDe = k => doc(monProfil(), 'places', k), retourDe = s => doc(site(s), 'retours', auth.currentUser.uid);
const lireSite = d => { const { le, ...x } = d.data({ serverTimestamps: 'estimate' }); return { ...x, le: le?.toMillis() || 0, id: d.id }; };
// Lecture refusée : la liste est vide si les droits ne sont pas encore en service, et un site masqué n'existe plus pour les autres
const refus = v => e => { if (e.code === 'permission-denied') return v; throw e; }, siPermis = p => p.catch(refus([]));
// Ceux de ces carreaux d'un demi-degré, trente à la fois
export const sitesDe = async K => { const L = []; for (let i = 0; i < K.length; i += 30) L.push(...(await getDocsFromServer(query(sites(), where('c', 'in', K.slice(i, i + 30)), where('masque', '==', false), limit(1000)))).docs.map(lireSite)); return L; };
export const mesSites = async () => (await getDocs(query(sites(), where('u', '==', auth.currentUser.uid), limit(100)))).docs.map(lireSite);
export const unSite = async s => { const d = await getDoc(site(s)).catch(refus(null)); return d?.exists() ? lireSite(d) : null; };
export const photoSite = async (s, i) => { const d = await getDoc(doc(site(s), 'photos', i)); return d.exists() ? d.data().b.toUint8Array() : null; };
export const monRetour = async s => { const d = await getDoc(retourDe(s)); return d.exists() ? d.data().v : null; };
// Une transaction : tout part ensemble, jamais plus tard. photo : [grand, vignette]. Trois ajouts en attente au plus : erreur « plein »
export const ajouterSite = (id, o, photo, a) => runTransaction(db, async t => {
  const u = auth.currentUser.uid; let k = null;
  for (const x of ['0', '1', '2']) { const p = await t.get(placeDe(x)); if (p.exists()) { const s = await t.get(site(p.data().s)); if (s.exists() && s.data().vu - s.data().nv < 2) continue; } k = x; break; }
  if (k === null) throw Object.assign(new Error('plein'), { code: 'plein' });
  t.set(site(id), { ...o, u, a, k, le: serverTimestamp(), vu: 0, nv: 0, der: o.d, masque: false, retire: false, sig: 0, raison: '', rev: false, tenu: false });
  ['0', 'v'].forEach((i, n) => t.set(doc(site(id), 'photos', i), { b: Bytes.fromUint8Array(photo[n]) }));
  t.set(placeDe(k), { s: id }); t.update(monProfil(), { n: increment(1) }); return { ...o, id, u, a, k, le: Date.now(), vu: 0, nv: 0, der: o.d, masque: false, retire: false, tenu: false };
});
// « Je l'ai vu » (vrai) ou « Introuvable » (faux), le jour j. Rend le site à jour
export const direSite = (id, v, j) => runTransaction(db, async t => {
  const d = await t.get(site(id)).catch(refus(null)), r = await t.get(retourDe(id)); if (!d?.exists()) throw Object.assign(new Error('parti'), { code: 'parti' });
  const x = d.data(), old = r.exists() ? r.data().v : null, vu = x.vu + (v ? 1 : 0) - (old === true ? 1 : 0), nv = x.nv + (v ? 0 : 1) - (old === false ? 1 : 0), masque = !x.tenu && nv - vu >= 3, der = v && j > x.der ? j : x.der;
  t.set(retourDe(id), { v, j, le: serverTimestamp() }); t.set(doc(col('retours'), id), { le: serverTimestamp() });
  t.update(site(id), { vu, nv, masque, rev: x.rev || masque, der });
  return { ...lireSite(d), vu, nv, masque, der };
});
export const effacerSite = async id => {
  const d = await getDoc(site(id)); if (!d.exists()) return; const k = placeDe(d.data().k), p = await getDoc(k), b = writeBatch(db);
  for (const i of ['0', 'v']) b.delete(doc(site(id), 'photos', i)); b.delete(site(id)); if (p.exists() && p.data().s === id) b.delete(k); await b.commit();
};
// Compte supprimé : mes retours ne comptent plus. Si le site n'existe plus, il ne reste que mon retour à effacer
const oterRetours = async () => { for (const { id, ref } of (await getDocs(col('retours'))).docs) {
  const r = await getDoc(retourDe(id));
  if (r.exists()) { const b = writeBatch(db); b.delete(r.ref); b.update(site(id), { [r.data().v ? 'vu' : 'nv']: increment(-1) }); await b.commit().catch(() => deleteDoc(r.ref)); }
  await deleteDoc(ref);
} };
export const signalerSite = (id, m) => runTransaction(db, async t => {
  const s = doc(site(id), 'signalements', auth.currentUser.uid), mod = await t.get(doc(db, 'moderateurs', auth.currentUser.uid)), d = await t.get(site(id)), deja = await t.get(s); if (!d.exists() || deja.exists()) return;
  const sig = d.data().sig + 1; t.set(s, { m, le: serverTimestamp() }); t.update(site(id), { sig, raison: m, masque: sig >= 3 || mod.exists(), rev: true });
});
// Pour le modérateur : signalés, ou masqués par trois « introuvable » de trop
export const sitesARelire = async () => (await getDocs(query(sites(), where('rev', '==', true), limit(60)))).docs.map(lireSite);
export const jugerSite = (s, garder) => { const b = writeBatch(db); if (garder) b.update(site(s.id), { masque: false, sig: 0, raison: '', rev: false, tenu: true }); else { b.update(site(s.id), { masque: true, retire: true, rev: false, n: '', e: {}, ...(s.sig ? {} : { raison: 'absent' }) }); for (const i of ['0', 'v']) b.delete(doc(site(s.id), 'photos', i)); } return b.commit(); };

// ----- Groupes d'amis. Les droits sont dans regles/firestore.rules. « users/…/groupes » garde la liste de mes groupes, « users/…/moi/photo » ma photo -----
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', groupe = g => doc(db, 'groupes', g), membres = g => collection(db, 'groupes', g, 'membres'), membre = (g, u) => doc(membres(g), u), monGroupe = g => doc(col('groupes'), g), code = c => doc(db, 'codes', c);
// Dix lettres tirées au hasard parmi 32 : plus d'un million de milliards de codes
const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), v => LETTRES[v % 32]).join('');
const fiche = (pseudo, photo, c) => ({ a: pseudo, code: c, le: serverTimestamp(), ...(photo ? { p: Bytes.fromUint8Array(photo) } : {}) });
export const maPhoto = async () => { const d = await getDoc(doc(col('moi'), 'photo')); return d.exists() ? d.data().b.toUint8Array() : null; };
export const mesGroupes = async () => (await getDocs(col('groupes'))).docs.map(d => ({ id: d.id, nom: d.data().nom, res: d.data().res, tout: d.data().tout, arch: d.data().arch === true }));
// sejour : rien pour un groupe à l'année
export const creerGroupe = async (nom, sejour, pseudo) => {
  const g = doc(collection(db, 'groupes')).id, c = nouveauCode(), b = writeBatch(db), u = auth.currentUser.uid, photo = await maPhoto();
  b.set(groupe(g), { nom, u, code: c, sj: sejour ? [sejour] : [], vit: false, ch: { k: [] }, pr: 'tous', tp: sejour ? 'temp' : 'perm', n: 1, le: serverTimestamp() });
  b.set(membre(g, u), fiche(pseudo, photo, c)); b.set(code(c), { g, nom }); b.set(monGroupe(g), { nom, res: true, tout: true });
  await b.commit(); return g;
};
// Le groupe derrière un code, ou rien
// Un code temporaire passé n'est plus lisible : c'est comme s'il n'existait pas
export const chercherCode = async c => { const d = await getDoc(code(c)).catch(e => { if (e.code === 'permission-denied') return null; throw e; }); return d?.exists() && !(d.data().fin?.toMillis() <= Date.now()) ? { id: d.data().g, nom: d.data().nom, code: c } : null; };
// Code temporaire, valable jusqu'à fin (en ms). Il ne donne plus rien après, ni si le code du groupe change. Au passage, les invitations passées sont effacées
const invitations = g => collection(db, 'groupes', g, 'invitations');
const oterInvitations = L => { const b = writeBatch(db); L.forEach(d => { b.delete(code(d.id)); b.delete(d.ref); }); return b.commit(); };
export const inviter = async (G, fin) => {
  const c = nouveauCode(), b = writeBatch(db), f = Timestamp.fromMillis(fin);
  b.set(code(c), { g: G.id, nom: G.nom, fin: f }); b.set(doc(invitations(G.id), c), { k: G.code, fin: f }); await b.commit();
  getDocs(query(invitations(G.id), where('fin', '<=', Timestamp.fromMillis(Date.now() - 36e5)), limit(20))).then(s => s.size && oterInvitations(s.docs)).catch(() => {});
  return c;
};
export const rejoindre = async (i, pseudo) => {
  if ((await getDoc(monGroupe(i.id))).exists() && await getDoc(membre(i.id, auth.currentUser.uid)).then(d => d.exists(), () => false)) return;
  const photo = await maPhoto(), b = writeBatch(db);
  b.set(membre(i.id, auth.currentUser.uid), fiche(pseudo, photo, i.code)); b.update(groupe(i.id), { n: increment(1) }); b.set(monGroupe(i.id), { nom: i.nom, res: true, tout: true });
  await b.commit();
};
// Au-delà, un groupe est une communauté : ses membres sont relus une fois par jour au plus, et les positions ne se partagent plus (regles/firestore.rules)
export const GRAND = 20;
const enMembre = d => { const v = d.data({ serverTimestamps: 'estimate' }); return { u: d.id, a: v.a, p: v.p ? v.p.toUint8Array() : null, le: v.le?.toMillis?.() || 0 }; };
// Les membres d'une communauté : gardés sur l'appareil tant que leur nombre ne change pas, pour ménager le quota gratuit
const lireMembres = async (g, n) => {
  const k = 'alpes.membres.' + g; let vu = null; try { vu = JSON.parse(localStorage.getItem(k)); } catch { /* illisible : on relit */ }
  if (vu && vu.n === n && Date.now() - vu.t < 864e5) { const s = await getDocsFromCache(membres(g)).catch(() => null); if (s?.size === n) return s.docs.map(enMembre); }
  const s = await getDocs(membres(g)); try { localStorage.setItem(k, JSON.stringify({ n, t: Date.now() })); } catch { /* plein : on relira */ } return s.docs.map(enMembre);
};
// Écoute un groupe tant que sa page est ouverte. perdu : on n'en fait plus partie, ou il n'existe plus
export const suivreGroupe = (g, next, perdu, fail) => {
  let G = null, M = null, vifs = null, lu = 0, quand = 0, att = 0, fini = false; const non = e => fini ? null : e.code === 'permission-denied' ? perdu() : fail(e);
  const dire = () => !fini && G && M && next({ ...G, ad: G.ad || [], pr: G.pr || 'tous', id: g, moi: auth.currentUser?.uid, membres: M.slice().sort((a, b) => a.le - b.le) });
  const relire = () => { att = 0; lu = G.n; quand = Date.now(); lireMembres(g, G.n).then(v => { M = v; dire(); }, non); };
  const S = [onSnapshot(groupe(g), d => {
    if (!d.exists()) return d.metadata.fromCache ? null : perdu(); G = d.data();
    if (!vifs && G.n <= GRAND) { vifs = onSnapshot(membres(g), s => { M = s.docs.map(enMembre); dire(); }, non); S.push(vifs); }
    else if (!vifs && lu !== G.n && !att) { if (!lu) relire(); else att = setTimeout(relire, Math.max(0, quand + 60000 - Date.now())); }
    dire();
  }, non)];
  return () => { fini = true; clearTimeout(att); S.forEach(f => f()); };
};
// Mes archives à moi : le groupe continue sans changement pour les autres, et ne me prévient plus
export const rangerGroupe = (g, oui) => { const b = writeBatch(db); b.set(monGroupe(g), { arch: oui }, { merge: true }); if (oui) b.set(notif(), { g: arrayRemove(g) }, { merge: true }); return b.commit(); };
export const oublierGroupe = g => deleteDoc(monGroupe(g));
export const reglerGroupe = (G, v) => { const b = writeBatch(db); b.update(groupe(G.id), v); if (v.nom) { b.update(code(G.code), { nom: v.nom }); b.set(monGroupe(G.id), { nom: v.nom }, { merge: true }); } return b.commit(); };
// Challenges du classement, choisis par le créateur : on garde qui et quand. vit suit, pour les pages d'avant
export const choisirDefis = (G, k) => updateDoc(groupe(G.id), { ch: { k, u: auth.currentUser.uid, le: serverTimestamp() }, vit: k.includes('v') || k.includes('t') });
export const renouveler = async G => { const c = nouveauCode(), b = writeBatch(db); b.update(groupe(G.id), { code: c }); b.set(code(c), { g: G.id, nom: G.nom }); b.delete(code(G.code)); await b.commit(); };
// Photo du groupe, à part pour ne pas la relire à chaque nouvelle : G.ph dit laquelle, et une photo déjà reçue vient de l'appareil. Sans ph : seulement ce que l'appareil a déjà
const photoG = g => doc(db, 'groupes', g, 'plus', 'photo');
export const photoGroupe = async (g, ph) => {
  const d = await getDocFromCache(photoG(g)).catch(() => null), v = d?.exists() && d.data();
  if (v && (!ph || v.v === ph)) return v.b.toUint8Array(); if (!ph) return null;
  const n = await getDoc(photoG(g)); return n.exists() ? n.data().b.toUint8Array() : null;
};
// photo : rien pour garder l'actuelle, null pour l'enlever
export const personnaliser = async (G, de, ac, photo) => {
  const b = writeBatch(db), v = { de, ac }; if (photo !== undefined) { v.ph = photo ? Date.now() : 0; if (photo) b.set(photoG(G.id), { b: Bytes.fromUint8Array(photo), v: v.ph }); else b.delete(photoG(G.id)); }
  b.update(groupe(G.id), v); await b.commit();
};
// Retirer quelqu'un change aussi le code : l'ancien ne lui sert plus à revenir
export const retirer = async (G, u) => { const T = await tracesDe(G.id, u), ad = (G.ad || []).filter(x => x !== u); const c = nouveauCode(), b = writeBatch(db); b.delete(membre(G.id, u)); b.delete(position(G.id, u)); b.delete(resultat(G.id, u)); b.update(groupe(G.id), { code: c, n: increment(-1), ...((G.ad || []).includes(u) ? { ad } : {}) }); b.set(code(c), { g: G.id, nom: G.nom }); b.delete(code(G.code)); const reste = joindreTraces(b, G.id, T); await b.commit();
  // La personne est partie : un effacement manqué ici ne doit pas faire croire le contraire, le reste se retire à la main
  await effacerTraces(G.id, reste).catch(e => console.warn('itinéraires', e)); };
export const supprimerGroupe = async g => {
  const I = (await getDocs(invitations(g))).docs; for (let i = 0; i < I.length; i += 200) await oterInvitations(I.slice(i, i + 200));
  const L = (await getDocs(sorties(g))).docs; for (let i = 0; i < L.length; i += 200) { const e = writeBatch(db); L.slice(i, i + 200).forEach(x => { e.delete(trace(g, x.id)); e.delete(x.ref); }); await e.commit(); }
  await effacerTraces(g, await tracesDe(g));
  const d = await getDoc(groupe(g)), M = (await getDocs(membres(g))).docs, b = writeBatch(db);
  M.forEach(m => { b.delete(m.ref); b.delete(position(g, m.id)); b.delete(resultat(g, m.id)); }); b.delete(code(d.data().code)); b.delete(photoG(g)); b.delete(groupe(g)); b.delete(monGroupe(g)); await b.commit();
};
// Le créateur qui part passe la main à un administrateur, sinon au plus ancien membre ; seul, il emporte le groupe
export const quitter = async g => {
  const u = auth.currentUser.uid; let d; try { d = await getDoc(groupe(g)); } catch (e) { if (e.code !== 'permission-denied') throw e; }
  if (!d?.exists()) return oublierGroupe(g);
  // Mes réponses aux sorties à venir partent avec moi
  for (const x of (await getDocs(query(sorties(g), where('d', '>=', jourLocal())))).docs) if (u in x.data().rep) await updateDoc(x.ref, { ['rep.' + u]: deleteField() });
  const T = await tracesDe(g, u);
  const b = writeBatch(db), v = { n: increment(-1) }, ad = d.data().ad || [], place = m => (ad.includes(m.id) ? 0 : 1);
  if (ad.includes(u)) v.ad = ad.filter(x => x !== u);
  if (d.data().u === u) {
    const suite = (await getDocs(membres(g))).docs.filter(m => m.id !== u).sort((x, y) => place(x) - place(y) || x.data().le.toMillis() - y.data().le.toMillis())[0];
    if (!suite) return supprimerGroupe(g);
    v.u = suite.id; if (ad.includes(suite.id)) v.ad = ad.filter(x => x !== suite.id);
  }
  await effacerTraces(g, joindreTraces(b, g, T)); b.update(groupe(g), v); b.delete(membre(g, u)); b.delete(position(g, u)); b.delete(resultat(g, u)); b.delete(monGroupe(g)); await b.commit();
};
// Pseudo, règlement accepté et photo, changés d'un coup partout : groupes et passages déjà publiés. photo : null pour l'enlever
export const changerFiche = async (pseudo, regl, photo) => {
  const G = await mesGroupes(), p = await getDoc(monProfil()), b = writeBatch(db), avant = p.data();
  if (avant?.pseudo !== pseudo || avant.regl !== regl) b.set(monProfil(), { pseudo, regl, le: serverTimestamp(), n: avant?.n || 0 });
  if (avant && avant.pseudo !== pseudo) for (const d of (await getDocs(col('passages'))).docs) b.update(passage(d.data().r, d.id), { a: pseudo });
  if (avant && avant.pseudo !== pseudo) for (const x of await siPermis(mesSites())) b.update(site(x.id), { a: pseudo });
  if (photo) b.set(doc(col('moi'), 'photo'), { b: Bytes.fromUint8Array(photo) }); else b.delete(doc(col('moi'), 'photo'));
  for (const g of G) if (await getDoc(membre(g.id, auth.currentUser.uid)).then(d => d.exists(), () => false)) b.update(membre(g.id, auth.currentUser.uid), { a: pseudo, p: photo ? Bytes.fromUint8Array(photo) : deleteField() });
  await b.commit();
};
// ----- Positions partagées : une seule par membre, remplacée à chaque envoi -----
const position = (g, u) => doc(db, 'groupes', g, 'positions', u);
// Une transaction ne se met pas en attente sans réseau : une vieille position ne part jamais plus tard avec une heure neuve
export const poserPosition = (g, { la, lo, p }, fin) => runTransaction(db, async t => { t.set(position(g, auth.currentUser.uid), { la, lo, p, t: serverTimestamp(), fin: Timestamp.fromMillis(fin) }); });
// L'effacement, lui, doit partir dès que possible, même plus tard
export const effacerPosition = g => deleteDoc(position(g, auth.currentUser.uid));
// Écoute la position de chaque membre. next(u, position ou null). Une position périmée est refusée par les règles : on l'efface, puis on écoute la suivante
export const suivrePositions = (g, U, next) => {
  let fini = false; const S = new Map();
  const ecouter = (u, essais) => S.set(u, onSnapshot(position(g, u), d => {
    essais = 0; if (d.metadata.fromCache && !d.exists()) return;
    const v = d.data({ serverTimestamps: 'estimate' }); next(u, v && v.fin.toMillis() > Date.now() ? { la: v.la, lo: v.lo, p: v.p, t: v.t.toMillis(), fin: v.fin.toMillis() } : null);
  }, async e => {
    if (fini) return;
    // Une écoute refusée ou tombée est toujours reprise : sinon ce membre ne bougerait plus sur la carte
    if (e.code !== 'permission-denied' || essais > 2) { if (e.code === 'permission-denied') next(u, null); setTimeout(() => { if (!fini) ecouter(u, 0); }, 60000); return; }
    next(u, null);
    await deleteDoc(position(g, u)).catch(() => {}); if (!fini) ecouter(u, essais + 1);
  }));
  U.forEach(u => ecouter(u, 0)); return () => { fini = true; S.forEach(f => f()); };
};
// ----- Résultats, une feuille par membre : j par jour de ski de piste, x par activité puis par jour, s et a nombre de pistes par séjour et par saison -----
const resultat = (g, u) => doc(db, 'groupes', g, 'resultats', u);
export const unGroupe = async g => { const d = await getDoc(groupe(g)); return d.exists() ? { ...d.data(), id: g } : null; };
export const poserResultats = (g, f) => setDoc(resultat(g, auth.currentUser.uid), { ...f, le: serverTimestamp() });
export const resultats = async g => (await getDocs(collection(db, 'groupes', g, 'resultats'))).docs.map(d => ({ ...d.data(), u: d.id }));
// Compter ou non dans un groupe ; arrêter efface la feuille
export const compterMoi = (g, oui) => { const b = writeBatch(db); b.update(monGroupe(g), { res: oui, tout: oui }); if (!oui) b.delete(resultat(g, auth.currentUser.uid)); return b.commit(); };
// Compter aussi les activités autres que le ski
export const compterTout = (g, oui) => updateDoc(monGroupe(g), { tout: oui });
// ----- Sorties proposées à un groupe -----
const sorties = g => collection(db, 'groupes', g, 'sorties'), trace = (g, s) => doc(sorties(g), s, 'plus', 'trace'), jourLocal = () => new Date().toLocaleDateString('sv');
const lireSortie = d => { const v = d.data({ serverTimestamps: 'estimate' }); return { ...v, id: d.id, le: v.le?.toMillis?.() || 0, maj: v.maj?.toMillis?.() || 0 }; };
export const suivreSorties = (g, next, fail) => onSnapshot(query(sorties(g), where('d', '>=', jourLocal()), orderBy('d'), limit(30)), s => next(s.docs.map(lireSortie)), fail);
export const sortiesPassees = async g => (await getDocs(query(sorties(g), where('d', '<', jourLocal()), orderBy('d', 'desc'), limit(20)))).docs.map(lireSortie);
export const uneSortie = async (g, s) => { const d = await getDoc(doc(sorties(g), s)); return d.exists() ? lireSortie(d) : null; };
// v : ce que l'organisateur a écrit. id : rien pour une nouvelle sortie, qui est alors annoncée au groupe. tr : texte du tracé, null pour l'enlever, rien pour ne pas y toucher
export const ecrireSortie = async (g, id, v, tr) => {
  const u = auth.currentUser.uid, ref = id ? doc(sorties(g), id) : doc(sorties(g)), b = writeBatch(db);
  if (id) b.update(ref, { ...v, maj: serverTimestamp() });
  else { b.set(ref, { ...v, u, le: serverTimestamp(), maj: serverTimestamp(), et: 'ok', rep: { [u]: 'oui' } }); b.update(groupe(g), { ds: { id: ref.id, act: v.act, d: v.d, t: v.t, u, le: serverTimestamp() } }); }
  if (tr) b.set(trace(g, ref.id), { g: tr }); else if (tr === null && id) b.delete(trace(g, ref.id));
  await b.commit(); return ref.id;
};
export const repondre = (g, s, r) => updateDoc(doc(sorties(g), s), { ['rep.' + auth.currentUser.uid]: r });
export const annulerSortie = (g, s, et) => updateDoc(doc(sorties(g), s), { et, maj: serverTimestamp() });
export const effacerSortie = (g, s) => { const b = writeBatch(db); b.delete(trace(g, s)); b.delete(doc(sorties(g), s)); return b.commit(); };
export const traceSortie = async (g, s) => { const d = await getDoc(trace(g, s)); return d.exists() ? d.data().g : null; };
// Itinéraires partagés avec un groupe, trente au plus : le numéro du document (0 à 29) fait la limite. Le tracé est à part, lu seulement quand on l'ouvre
const MAXT = 30, traces = g => collection(db, 'groupes', g, 'traces'), dessin = (g, t) => doc(traces(g), t, 'plus', 'trace');
const lireTrace = d => { const v = d.data({ serverTimestamps: 'estimate' }); return { ...v, id: d.id, le: v.le?.toMillis?.() || 0 }; };
export const suivreTraces = (g, next, fail) => onSnapshot(query(traces(g), limit(MAXT)), s => next(s.docs.map(lireTrace).sort((x, y) => y.le - x.le)), fail);
export const publierTrace = async (g, v, tr) => {
  const pris = new Set((await getDocs(traces(g))).docs.map(d => d.id)), t = Array.from({ length: MAXT }, (_, i) => String(i)).find(i => !pris.has(i)); if (!t) throw 'plein';
  const b = writeBatch(db); b.set(doc(traces(g), t), { ...v, u: auth.currentUser.uid, le: serverTimestamp() }); b.set(dessin(g, t), { g: tr }); await b.commit(); return t;
};
export const lireDessin = async (g, t) => { const d = await getDoc(dessin(g, t)); return d.exists() ? d.data().g : null; };
export const effacerTrace = (g, t) => { const b = writeBatch(db); b.delete(dessin(g, t)); b.delete(doc(traces(g), t)); return b.commit(); };
// Ceux d'un membre (u), ou tous. Chacun dans son envoi : la base limite ce qu'un envoi groupé peut vérifier. Une base qui ne connaît pas encore ces itinéraires n'empêche pas de partir
const tracesDe = async (g, u) => { try { return (await getDocs(u ? query(traces(g), where('u', '==', u)) : traces(g))).docs.map(x => x.id); } catch (e) { if (e.code !== 'permission-denied') throw e; return []; } };
const effacerTraces = (g, T) => Promise.all(T.map(t => effacerTrace(g, t)));
// Quand un membre part, ses itinéraires partent dans le même envoi que lui : si l'envoi échoue, rien n'est perdu. Trois au plus : la base limite à vingt les vérifications d'un envoi, et le simulateur ne le montre pas ; retourne les autres
const joindreTraces = (b, g, T) => { T.slice(0, 3).forEach(t => { b.delete(dessin(g, t)); b.delete(doc(traces(g), t)); }); return T.slice(3); };
// Mes groupes dont je suis créateur ou administrateur, avec ce qui dit s'ils sont archivés
export const mesGroupesGeres = async () => { const u = auth.currentUser.uid; return (await Promise.all((await mesGroupes()).filter(x => !x.arch).map(x => getDoc(groupe(x.id)).then(d => { const v = d.data(); return v && (v.u === u || (v.ad || []).includes(u)) ? { id: x.id, nom: v.nom, sj: v.sj, tp: v.tp, arc: v.arc } : null; }, e => { if (e.code !== 'permission-denied') throw e; return null; })))).filter(Boolean); };
// Prévient quand une sortie est proposée dans un de mes groupes, tant que l'appli est ouverte. next({ g, nom, ds })
// etat reçoit aussi ce qu'il faut pour ranger un groupe dans les archives. Un groupe que j'ai rangé moi-même n'annonce plus rien
export const suivreAnnonces = (next, etat) => {
  let fini = false; const S = [];
  mesGroupes().then(L => { if (!fini) for (const x of L) if (!x.arch) S.push(onSnapshot(groupe(x.id), d => { const v = d.data(); if (v) etat?.({ id: x.id, nom: v.nom, sj: v.sj, tp: v.tp, arc: v.arc }); if (v?.ds?.le) next({ g: x.id, nom: v.nom, ds: { ...v.ds, le: v.ds.le.toMillis() } }); }, () => {})); }, () => {});
  return () => { fini = true; S.forEach(f => f()); };
};
// ----- Notifications, page fermée. « users/…/moi/notif » : j, les adresses de mes appareils ; g, les groupes qui peuvent me prévenir. Lu par moi, et par le script d'envoi (notifications/Code.js) -----
const notif = () => doc(col('moi'), 'notif'), adresse = async () => window.Native?.messages ? Native.messages.adresse() : getToken(getMessaging(appli), { serviceWorkerRegistration: await navigator.serviceWorker.ready });
export const mesAlertes = async () => { const d = await getDoc(notif()); return d.exists() ? { g: d.data().g || [], j: Object.keys(d.data().j || {}) } : { g: [], j: [] }; };
// L'adresse peut changer : avant, celle d'hier, est alors remplacée
export const inscrireAppareil = async avant => {
  const t = await adresse(); await setDoc(notif(), { j: { [t]: { w: window.Native ? 'android' : 'web', le: Date.now() }, ...(avant && avant !== t ? { [avant]: deleteField() } : {}) } }, { merge: true }); return t;
};
export const alerter = (g, oui) => setDoc(notif(), { g: oui ? arrayUnion(g) : arrayRemove(g) }, { merge: true });
export const oublierAppareil = async t => { await updateDoc(notif(), new FieldPath('j', t), deleteField()).catch(() => {}); await (window.Native?.messages ? Native.messages.oublier() : deleteToken(getMessaging(appli))).catch(() => {}); };
// Demande au script de prévenir le groupe. Envoyé en texte simple : ce serveur ne répond pas aux demandes préalables des navigateurs
export const envoyerAlerte = async (url, g, s) => (await fetch(url, { method: 'POST', body: JSON.stringify({ jeton: await auth.currentUser.getIdToken(), g, s }), signal: AbortSignal.timeout(30000) })).json();
// ----- Suivi de l'utilisation. « mesures/<jour>/envois » : un message par appareil et par jour ; « mesures/<jour> » : le total du jour -----
// Une transaction ne se met pas en attente sans réseau : rien ne part plus tard, et rien ne bloque la déconnexion
export const poserMesure = (jour, m) => runTransaction(db, async t => { t.set(doc(collection(db, 'mesures', jour, 'envois')), m); });
// Ajoute un message à un total. Rangé par nombre de jours depuis la visite d'avant (g), pour compter des appareils différents sans jamais les reconnaître
export const ajouter = (T, m) => {
  const plus = (k, x, n = 1) => { (T[k] ||= {})[x] = (T[k][x] || 0) + n; };
  // Le premier pas d'un nouveau part seul, le même jour que son premier message : il ne compte pas comme une visite
  if (m.e === 0) { plus('s', 'pas'); return T; }
  // n : nouveaux ; v : visites terminées. Seulement ceux dont l'appli envoie ces signes, pour que les parts soient justes
  if (m.s !== undefined) { plus('s', m.e < 0 ? 'n' : 'v'); if (m.s) plus('s', m.s); if (m.x) plus('x', m.p + m.x); }
  plus('g', m.p + m.e); plus('v', m.p + m.v); m.f.forEach(x => plus('f', x)); m.a.forEach(x => plus('a', x)); Object.entries(m.c).forEach(([k, n]) => plus('c', k, n)); return T;
};
// Pour l'administrateur : les totaux depuis un jour. Au passage, les messages des jours finis (avant « clos ») deviennent des totaux et sont effacés, comme les totaux d'avant « vieux »
export const lireMesures = async (depuis, clos, vieux) => {
  const E = new Map(); let plein = false;
  for (let tour = 0; tour < 5; tour++) {
    const S = (await getDocs(query(collectionGroup(db, 'envois'), limit(2000)))).docs, V = new Map(); E.clear(); plein = S.length === 2000;
    for (const d of S) { const j = d.ref.parent.parent.id, M = j < clos ? V : E; if (!M.has(j)) M.set(j, []); M.get(j).push(d); }
    for (const [j, L] of V) for (let i = 0; i < L.length; i += 400) {
      const b = writeBatch(db), T = L.slice(i, i + 400).reduce((T, d) => { b.delete(d.ref); return ajouter(T, d.data()); }, {});
      b.set(doc(db, 'mesures', j), Object.fromEntries(Object.entries(T).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([x, n]) => [x, increment(n)]))])), { merge: true }); await b.commit();
    }
    if (!plein || !V.size) break;
  }
  const R = {}, M = collection(db, 'mesures');
  for (const d of (await getDocs(query(M, where(documentId(), '>=', depuis)))).docs) R[d.id] = d.data();
  for (const [j, L] of E) R[j] = L.reduce((T, d) => ajouter(T, d.data()), R[j] || {});
  for (const d of (await getDocs(query(M, where(documentId(), '<', vieux), limit(200)))).docs) await deleteDoc(d.ref);
  return { J: R, plein };
};
export const nbComptes = async () => (await getCountFromServer(collection(db, 'profils'))).data().count;
// ----- Suivi avec le pseudo. « suivis/<compte> » n'existe que si la personne l'a accepté : des totaux, jamais le détail des jours. Toujours par une transaction : rien ne part plus tard, et un accord retiré ailleurs n'est pas recréé -----
const suivi = () => doc(db, 'suivis', auth.currentUser.uid);
export const monSuivi = async () => (await getDocFromServer(suivi())).exists(); // jamais la copie de l'appareil : elle peut dater d'avant un retrait
export const accepterSuivi = (d, p, v) => runTransaction(db, async t => {
  const S = await t.get(suivi()), P = await t.get(monProfil()); if (!P.exists()) throw { code: 'pseudo' };
  if (!S.exists()) t.set(suivi(), { a: P.data().pseudo, le: serverTimestamp(), d, n: 1, p, v, f: {}, act: [], c: {}, k: '' });
});
export const refuserSuivi = () => runTransaction(db, async t => { t.delete(suivi()); });
// q : un lot. k, son numéro : renvoyé après une réponse perdue, il n'est pas compté deux fois ; d, son dernier jour ; n jours d'utilisation, celui de la visite compris (il compte une fois, même sur deux appareils), f : combien de jours pour chaque fonction, c : choses créées. Rend faux si l'accord n'existe plus
export const ajouterSuivi = (q, p, v) => runTransaction(db, async t => {
  const S = await t.get(suivi()), P = await t.get(monProfil()); if (!S.exists() || !P.exists()) return false;
  const o = S.data(), d = q.d; if (o.k === q.k) return true; const plus = (A, B) => { const R = { ...A }; for (const k in B) R[k] = (R[k] || 0) + B[k]; return R; };
  t.set(suivi(), { ...o, a: P.data().pseudo, d: d > o.d ? d : o.d, n: Math.min(9999, o.n + q.n - (d <= o.d ? 1 : 0)), p, v, f: plus(o.f, q.f), act: q.a || o.act, c: plus(o.c, q.c), k: q.k }); return true;
});
// Pour l'administrateur. Un compte sans visite depuis « vieux » n'est plus suivi
export const lireSuivis = async vieux => { const D = (await getDocs(query(collection(db, 'suivis'), limit(1000)))).docs, V = D.filter(d => d.data().d < vieux); for (const d of V) await deleteDoc(d.ref); return D.filter(d => !V.includes(d)).map(d => ({ ...d.data(), id: d.id, le: d.data().le.toMillis() })); };
// ----- Avis des utilisateurs. Vingt au plus par compte : le numéro fait partie du nom -----
const avis = () => collection(db, 'avis'), mesAvisQ = () => query(avis(), where('u', '==', auth.currentUser.uid)), lireAvis = d => { const v = d.data({ serverTimestamps: 'estimate' }); return { ...v, id: d.id, le: v.le?.toMillis?.() || 0 }; };
export const mesAvis = async () => (await getDocs(mesAvisQ())).docs.map(lireAvis).sort((a, b) => b.le - a.le);
export const donnerAvis = async (a, { ty, t, v, p }) => {
  const u = auth.currentUser.uid, pris = new Set((await getDocs(mesAvisQ())).docs.map(d => d.id)), n = Array.from({ length: 20 }, (_, i) => `${u}_${i}`).find(i => !pris.has(i));
  if (!n) throw { code: 'plein' }; await setDoc(doc(avis(), n), { u, a, ty, t, v, p, le: serverTimestamp(), et: 'lire', r: '' });
};
export const oterAvis = i => deleteDoc(doc(avis(), i));
export const avisRecus = async () => (await getDocs(query(avis(), orderBy('le', 'desc'), limit(200)))).docs.map(lireAvis);
export const avisALire = async () => (await getCountFromServer(query(avis(), where('et', '==', 'lire')))).data().count;
export const traiterAvis = (i, v) => updateDoc(doc(avis(), i), v);
// Ce qu'il faut à la partie Android pour envoyer la position téléphone verrouillé
export const passe = () => ({ cle: auth.app.options.apiKey, projet: auth.app.options.projectId, jeton: auth.currentUser.refreshToken, u: auth.currentUser.uid });
// QR code d'un texte : un tracé SVG et son côté, en cases
export const qr = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return { n, d }; };
