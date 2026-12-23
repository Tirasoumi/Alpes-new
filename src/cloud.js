// Comptes et synchronisation (Firebase). Regroupé dans firebase.js par esbuild.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signInWithCredential, reauthenticateWithCredential, onAuthStateChanged, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, writeBatch, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';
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
  await deleteUser(auth.currentUser); await forget();
};
