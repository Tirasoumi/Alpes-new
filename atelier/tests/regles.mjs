// Règles de la base, essayées sur le simulateur officiel de Firestore. Rien ne part chez Google.
//   npm install firebase firebase-tools @firebase/rules-unit-testing    (dans un dossier à part, Java 25 ; avec Java 21, lancer à la main le simulateur Firestore 1.19.8 et donner FIRESTORE_EMULATOR_HOST)
//   npx firebase emulators:exec --only firestore --project demo-grossecarte "node atelier/tests/regles.mjs"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const R = createRequire(process.cwd() + '/x.js'), { initializeTestEnvironment, assertSucceeds, assertFails } = R('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, query, where, limit, Bytes, increment, serverTimestamp } = R('firebase/firestore');
const env = await initializeTestEnvironment({ projectId: 'demo-grossecarte', firestore: { rules: readFileSync(process.env.REGLES || new URL('../../regles/firestore.rules', import.meta.url), 'utf8') } });
let errors = [], n = 0; const oui = async (t, p) => { n++; try { await assertSucceeds(p); } catch (e) { errors.push('refusé à tort : ' + t + ' ' + String(e.message).slice(0, 200)); } }, non = async (t, p) => { n++; try { await assertFails(p); } catch { errors.push('accepté à tort : ' + t); } };
const B = u => env.authenticatedContext(u).firestore(), anon = env.unauthenticatedContext().firestore(), oct = k => Bytes.fromUint8Array(new Uint8Array(k));
const P = (db, id) => doc(db, 'refuges/7/passages', id), base = { d: '2026-01-10', s: 'h', e: { gaz: false }, t: 'Bien', v: [] };
const publier = (db, u, id, o = {}, photos = 0, k = 1000) => { const b = writeBatch(db); b.set(P(db, id), { ...base, v: Array.from({ length: photos }, () => oct(900)), u, a: u, le: serverTimestamp(), masque: false, n: 0, raison: '', corr: false, retire: false, ...o }); b.update(doc(db, 'profils', u), { n: increment(1) }); b.set(doc(db, 'users', u, 'passages', id), { r: '7' }); for (let i = 0; i < photos; i++) b.set(doc(P(db, id), 'photos', String(i)), { b: oct(k) }); return b.commit(); };
const signaler = (db, u, id, nb, masque, m = 'insulte') => { const b = writeBatch(db); b.set(doc(P(db, id), 'signalements', u), { m, le: serverTimestamp() }); b.update(P(db, id), { n: nb, raison: m, masque }); return b.commit(); };
const profil = (db, u, o = {}) => setDoc(doc(db, 'profils', u), { pseudo: u, regl: 1, le: serverTimestamp(), n: 0, ...o });
await env.clearFirestore();
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'moderateurs/modo'), {}));
const lea = B('lea'), marc = B('marc'), ana = B('ana'), tom = B('tom'), modo = B('modo');

await oui('mes données', setDoc(doc(lea, 'users/lea/points/1'), { a: 1 })); await non('données d’un autre', getDoc(doc(marc, 'users/lea/points/1')));
await non('publier sans règlement', publier(lea, 'lea', 'a0'));
for (const [d, u] of [[lea, 'lea'], [marc, 'marc'], [ana, 'ana'], [tom, 'tom'], [modo, 'modo']]) await oui('profil ' + u, profil(d, u));
await non('profil d’un autre', getDoc(doc(marc, 'profils/lea'))); await non('pseudo trop long', profil(marc, 'marc', { pseudo: 'x'.repeat(25) })); await non('remettre son compteur', profil(marc, 'marc', { n: -5 }));
await non('se nommer modérateur', setDoc(doc(marc, 'moderateurs/marc'), {}));
await oui('publier avec 4 photos', publier(lea, 'lea', 'a1', {}, 4, 590000));
await non('sans compte', setDoc(P(anon, 'z'), base)); await non('sous un autre nom', publier(marc, 'marc', 'a2', { a: 'lea' })); await non('au nom d’un autre compte', publier(marc, 'marc', 'a2', { u: 'lea' }));
await non('date future', publier(marc, 'marc', 'a2', { d: '2099-01-01' })); await non('date fausse', publier(marc, 'marc', 'a2', { d: 'hier' })); await non('avis trop long', publier(marc, 'marc', 'a2', { t: 'x'.repeat(601) }));
await non('équipement inconnu', publier(marc, 'marc', 'a2', { e: { sauna: true } })); await non('équipement mal rempli', publier(marc, 'marc', 'a2', { e: { gaz: 'peut-être' } })); await non('passage vide', publier(marc, 'marc', 'a2', { e: {}, t: '' })); await non('champ en trop', publier(marc, 'marc', 'a2', { mail: 'x' }));
await non('photo trop lourde', publier(marc, 'marc', 'a2', {}, 1, 600001)); await non('sans compter', setDoc(P(marc, 'a2'), { ...base, u: 'marc', a: 'marc', le: serverTimestamp(), masque: false, n: 0, raison: '', corr: false, retire: false }));
const visibles = d => getDocs(query(collection(d, 'refuges/7/passages'), where('masque', '==', false), limit(40)));
await oui('lire sans compte', visibles(anon)); await oui('photo sans compte', getDoc(doc(P(anon, 'a1'), 'photos/0'))); await non('tout lire, masqués compris', getDocs(collection(anon, 'refuges/7/passages')));
await oui('corriger le sien', updateDoc(P(lea, 'a1'), { t: 'Mieux' })); await non('corriger celui d’un autre', updateDoc(P(marc, 'a1'), { t: 'Non' })); await non('effacer celui d’un autre', deleteDoc(P(marc, 'a1'))); await non('photo chez un autre', setDoc(doc(P(marc, 'a1'), 'photos/0'), { b: oct(10) }));
await non('masquer sans signaler', updateDoc(P(marc, 'a1'), { masque: true })); await non('masquer au premier signalement', signaler(marc, 'marc', 'a1', 1, true)); await non('se signaler soi-même', signaler(lea, 'lea', 'a1', 1, false));
await non('contester trop tôt', setDoc(doc(lea, 'contestations/a1'), { r: '7', nom: 'X', u: 'lea', le: serverTimestamp() }));
await oui('signaler 1', signaler(marc, 'marc', 'a1', 1, false)); await non('signaler deux fois', signaler(marc, 'marc', 'a1', 2, false)); await oui('signaler 2', signaler(ana, 'ana', 'a1', 2, false)); await non('oublier de masquer', signaler(tom, 'tom', 'a1', 3, false)); await oui('signaler 3', signaler(tom, 'tom', 'a1', 3, true));
await non('masqué pour les autres', getDoc(P(marc, 'a1'))); await non('photo masquée', getDoc(doc(P(anon, 'a1'), 'photos/0'))); await oui('visible pour l’auteur', getDoc(P(lea, 'a1'))); await oui('ses passages', getDocs(query(collection(lea, 'refuges/7/passages'), where('u', '==', 'lea'), limit(20))));
await non('se remettre en ligne sans corriger', updateDoc(P(lea, 'a1'), { masque: false, n: 0, raison: '' })); await oui('corriger un masqué', updateDoc(P(lea, 'a1'), { t: 'Corrigé', masque: false, n: 0, raison: '', corr: true }));
await oui('le modérateur masque seul', signaler(modo, 'modo', 'a1', 1, true, 'faux')); await non('corriger deux fois', updateDoc(P(lea, 'a1'), { t: 'Encore', masque: false, n: 0, raison: '', corr: true }));
await oui('contester', setDoc(doc(lea, 'contestations/a1'), { r: '7', nom: 'Refuge', u: 'lea', le: serverTimestamp() })); await non('contester pour un autre', setDoc(doc(marc, 'contestations/a1b'), { r: '7', nom: 'Refuge', u: 'marc', le: serverTimestamp() })); await non('lire les contestations', getDocs(collection(marc, 'contestations'))); await oui('le modérateur les lit', getDocs(collection(modo, 'contestations')));
await oui('remettre en ligne', updateDoc(P(modo, 'a1'), { masque: false, n: 0, raison: '' })); await non('le modérateur réécrit', updateDoc(P(modo, 'a1'), { t: 'Autre texte' }));
await oui('retirer', updateDoc(P(modo, 'a1'), { masque: true, retire: true, t: '', e: {}, v: [] })); await oui('retirer la photo', deleteDoc(doc(P(modo, 'a1'), 'photos/0'))); await non('ranimer un retiré', updateDoc(P(lea, 'a1'), { t: 'Retour', masque: false, n: 0, raison: '', corr: true }));
await oui('pseudo changé, passages aussi', (() => { const b = writeBatch(lea); b.set(doc(lea, 'profils/lea'), { pseudo: 'Lea2', regl: 1, le: serverTimestamp(), n: 1 }); b.update(P(lea, 'a1'), { a: 'Lea2' }); return b.commit(); })());
await non('un autre pseudo que le sien', updateDoc(P(lea, 'a1'), { a: 'marc' })); await non('renommer le passage d’un autre', updateDoc(P(marc, 'a1'), { a: 'marc' })); await non('pseudo et texte ensemble', updateDoc(P(lea, 'a1'), { a: 'Lea2', t: 'x' }));
await oui('l’auteur efface', deleteDoc(P(lea, 'a1')));
await non('bloquer sans droit', setDoc(doc(marc, 'bloques/lea'), {})); await oui('bloquer', setDoc(doc(modo, 'bloques/lea'), { le: serverTimestamp() })); await non('bloqué publie', publier(lea, 'lea', 'a9')); await non('se débloquer', deleteDoc(doc(lea, 'bloques/lea')));
await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), 'profils/ana'), { n: 100 })); await non('101e passage', publier(ana, 'ana', 'b1'));
// Une course : même endroit que les refuges, clé « c<numéro> », contenu différent
const S = (db, u, id, o = {}, r = 'c53774') => { const b = writeBatch(db); b.set(doc(db, 'refuges', r, 'passages', id), { d: '2026-07-12', s: 'o', e: {}, t: '', v: [], u, a: u, le: serverTimestamp(), masque: false, n: 0, raison: '', corr: false, retire: false, ...o }); b.update(doc(db, 'profils', u), { n: increment(1) }); return b.commit(); };
await oui('sortie : date et résultat suffisent', S(marc, 'marc', 's1')); await oui('sortie complète', S(marc, 'marc', 's2', { s: 'x', t: 'x'.repeat(2000), e: { co: 3, ter: ['pas', 'cre'], ho: 'Départ 4 h', mat: 'Corde' }, v: [oct(900)] }));
await non('résultat inconnu', S(marc, 'marc', 's3', { s: 'h' })); await non('conditions inconnues', S(marc, 'marc', 's3', { e: { co: 4 } })); await non('terrain inconnu', S(marc, 'marc', 's3', { e: { ter: ['lave'] } })); await non('terrain mal rempli', S(marc, 'marc', 's3', { e: { ter: 'pas' } }));
await non('horaire trop long', S(marc, 'marc', 's3', { e: { ho: 'x'.repeat(121) } })); await non('matériel trop long', S(marc, 'marc', 's3', { e: { mat: 'x'.repeat(201) } })); await non('récit trop long', S(marc, 'marc', 's3', { t: 'x'.repeat(2001) })); await non('équipement de refuge sur une course', S(marc, 'marc', 's3', { e: { gaz: true } })); await non('sortie sur un refuge', S(marc, 'marc', 's3', {}, '7')); await non('sortie sous un autre nom', S(marc, 'marc', 's3', { a: 'tom' }));
const Q = (db, id) => doc(db, 'refuges/c53774/passages', id);
await oui('lire les sorties sans compte', getDocs(query(collection(anon, 'refuges/c53774/passages'), where('masque', '==', false), limit(40)))); await oui('corriger sa sortie', updateDoc(Q(marc, 's1'), { s: 'x', e: { co: 2 } })); await non('corriger celle d’un autre', updateDoc(Q(tom, 's1'), { t: 'Non' }));
await oui('signaler une sortie', (() => { const b = writeBatch(tom); b.set(doc(Q(tom, 's1'), 'signalements', 'tom'), { m: 'faux', le: serverTimestamp() }); b.update(Q(tom, 's1'), { n: 1, raison: 'faux', masque: false }); return b.commit(); })());
await oui('le modérateur retire une sortie', (async () => { const b = writeBatch(modo); b.set(doc(Q(modo, 's2'), 'signalements', 'modo'), { m: 'faux', le: serverTimestamp() }); b.update(Q(modo, 's2'), { n: 1, raison: 'faux', masque: true }); await b.commit(); await updateDoc(Q(modo, 's2'), { masque: true, retire: true, t: '', e: {}, v: [] }); })()); await oui('effacer sa sortie', deleteDoc(Q(marc, 's1')));
await env.cleanup(); console.log(n, 'essais'); console.log('errors', errors); process.exit(errors.length ? 1 : 0);
