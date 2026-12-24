// Comptes et synchronisation (Firebase). Regroupé dans firebase.js par esbuild.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signInWithCredential, reauthenticateWithCredential, onAuthStateChanged, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, writeBatch, getDoc, query, where, limit, Bytes, increment, serverTimestamp, runTransaction, getCountFromServer, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';
const KINDS = ['points', 'routes', 'folders', 'prefs'];
let auth, db;
const col = k => collection(db, 'users', auth.currentUser.uid, k);
const google = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
const forget = async () => { await window.Native?.signOut().catch(() => {}); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); };
export const init = (config, onUser) => {
  const app = initializeApp(config);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  auth.languageCode = 'fr';
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  onAuthStateChanged(auth, u => onUser(u && { uid: u.uid, email: u.email || '' }));
};
// Dans l'appli installée, Google refuse les fenêtres web : la connexion passe par Android (window.Native)
const token = async () => GoogleAuthProvider.credential(await window.Native.google());
export const login = async () => window.Native ? signInWithCredential(auth, await token()) : signInWithPopup(auth, google());
// fromCache distingue « rien sur le serveur » de « pas encore de réponse du serveur »
export const watch = (kind, next, fail) => onSnapshot(col(kind), { includeMetadataChanges: kind === 'prefs' }, s => next(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata.fromCache), fail);
export const put = (kind, { id, ...data }) => setDoc(doc(col(kind), id), data);
export const del = (kind, id) => deleteDoc(doc(col(kind), id));
// Refuse de se déconnecter tant que des changements ne sont pas arrivés sur le serveur
export const logout = async () => {
  const sent = await Promise.race([waitForPendingWrites(db).then(() => true), new Promise(r => setTimeout(r, 6000, false))]);
  if (!sent) return false;
  await signOut(auth); await forget(); return true;
};
export const remove = async () => {
  if (window.Native) await reauthenticateWithCredential(auth.currentUser, await token()); else await reauthenticateWithPopup(auth.currentUser, google());
  for (const k of KINDS) {
    const all = (await getDocs(col(k))).docs;
    for (let i = 0; i < all.length; i += 400) { const b = writeBatch(db); all.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
  }
  for (const d of (await getDocs(col('passages'))).docs) await effacer(d.data().r, d.id);
  await deleteDoc(monProfil());
  await deleteUser(auth.currentUser); await forget();
};

// ----- Refuges, onglet Communauté : passages publiés par les utilisateurs. Les droits sont dans regles/firestore.rules -----
const passages = r => collection(db, 'refuges', String(r), 'passages'), passage = (r, p) => doc(passages(r), p), monProfil = () => doc(db, 'profils', auth.currentUser.uid);
const lirePassage = r => d => { const { v, ...x } = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, r: String(r), v: (v || []).map(b => b.toUint8Array()), attente: d.metadata.hasPendingWrites }; };
export const profil = async () => { const d = await getDoc(monProfil()); return d.exists() ? d.data() : null; };
export const accepter = async (pseudo, regl) => { const d = await getDoc(monProfil()); await setDoc(monProfil(), { pseudo, regl, le: serverTimestamp(), n: d.exists() ? d.data().n : 0 }); };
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
export const signaler = (r, p, m) => runTransaction(db, async t => {
  const ref = passage(r, p), s = doc(ref, 'signalements', auth.currentUser.uid), mod = await t.get(doc(db, 'moderateurs', auth.currentUser.uid)), d = await t.get(ref), deja = await t.get(s);
  if (!d.exists() || deja.exists()) return;
  const n = d.data().n + 1; t.set(s, { m, le: serverTimestamp() }); t.update(ref, { n, raison: m, masque: n >= 3 || mod.exists() });
});
export const contestee = async p => (await getDoc(doc(db, 'contestations', p))).exists();
export const contester = (r, p, nom) => setDoc(doc(db, 'contestations', p), { r: String(r), nom: String(nom).slice(0, 120), u: auth.currentUser.uid, le: serverTimestamp() });
// Pour le modérateur
export const contestations = async () => Promise.all((await getDocs(query(collection(db, 'contestations'), limit(30)))).docs.map(async c => {
  const d = await getDoc(passage(c.data().r, c.id)); return { id: c.id, ...c.data(), p: d.exists() ? lirePassage(c.data().r)(d) : null };
}));
export const juger = (c, garder) => {
  const b = writeBatch(db), ref = passage(c.r, c.id);
  if (c.p && garder) b.update(ref, { masque: false, n: 0, raison: '' });
  else if (c.p) { b.update(ref, { masque: true, retire: true, t: '', e: {}, v: [] }); for (let i = 0; i < 4; i++) b.delete(doc(ref, 'photos', String(i))); }
  b.delete(doc(db, 'contestations', c.id)); return b.commit();
};
export const bloquer = u => setDoc(doc(db, 'bloques', u), { le: serverTimestamp() });
