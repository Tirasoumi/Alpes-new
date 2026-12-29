// Refuges ajoutés par les utilisateurs : droits de la base, essayés comme regles.mjs. Finit par « errors [] »
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const R = createRequire(process.cwd() + '/x.js'), { initializeTestEnvironment, assertSucceeds, assertFails } = R('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, query, where, limit, Bytes, increment, serverTimestamp } = R('firebase/firestore');
const env = await initializeTestEnvironment({ projectId: 'demo-grossecarte', firestore: { rules: readFileSync(process.env.REGLES || new URL('../../regles/firestore.rules', import.meta.url), 'utf8') } });
let errors = [], n = 0; const oui = async (t, p) => { n++; try { await assertSucceeds(p); } catch (e) { errors.push('refusé à tort : ' + t + ' ' + String(e.message).slice(0, 300)); } }, non = async (t, p) => { n++; try { await assertFails(p); } catch { errors.push('accepté à tort : ' + t); } };
const B = u => env.authenticatedContext(u).firestore(), anon = env.unauthenticatedContext().firestore(), oct = k => Bytes.fromUint8Array(new Uint8Array(k));
const S = (db, id) => doc(db, 'sites', id), lire = async id => { let d; await env.withSecurityRulesDisabled(async c => { d = (await getDoc(S(c.firestore(), id))).data() || {}; }); return d; }, egal = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${t} : ${JSON.stringify(a)}, attendu ${JSON.stringify(b)}`); };
const base = { n: 'Cabane du Test', t: 'cab', la: 45.62, lo: 6.71, al: 2210, c: '13/91', p: 6, e: { gaz: false, poele: true }, d: '2026-08-10' };
// sauf : ce qu'on oublie exprès d'envoyer. gros, vig : taille des photos
const ajouter = (db, u, id, k = '0', o = {}, { sauf = '', gros = 590000, vig = 39000 } = {}) => { const b = writeBatch(db);
  b.set(S(db, id), { ...base, u, a: u, k, le: serverTimestamp(), vu: 0, nv: 0, der: base.d, masque: false, retire: false, sig: 0, raison: '', rev: false, tenu: false, ...o });
  if (sauf !== 'photo') b.set(doc(S(db, id), 'photos/0'), { b: oct(gros) }); if (sauf !== 'v') b.set(doc(S(db, id), 'photos/v'), { b: oct(vig) });
  if (sauf !== 'place') b.set(doc(db, 'profils', u, 'places', k), { s: id }); if (sauf !== 'compte') b.update(doc(db, 'profils', u), { n: increment(1) }); return b.commit(); };
const retour = (db, u, id, v, dvu, dnv, o = {}, j = '2026-09-01') => { const b = writeBatch(db); b.set(doc(S(db, id), 'retours', u), { v, j, le: serverTimestamp() }); b.update(S(db, id), { vu: increment(dvu), nv: increment(dnv), ...(v ? { der: j } : {}), ...o }); return b.commit(); };
const signaler = (db, u, id, sig, masque, m = 'faux') => { const b = writeBatch(db); b.set(doc(S(db, id), 'signalements', u), { m, le: serverTimestamp() }); b.update(S(db, id), { sig, raison: m, masque, rev: true }); return b.commit(); };
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'moderateurs/modo'), {}); await setDoc(doc(c.firestore(), 'bloques/banni'), {}); });
const D = Object.fromEntries(['lea', 'marc', 'ana', 'tom', 'eva', 'modo', 'banni'].map(u => [u, B(u)])), { lea, marc, ana, tom, eva, modo, banni } = D;
await non('ajouter sans règlement', ajouter(lea, 'lea', 's0'));
for (const [u, d] of Object.entries(D)) await setDoc(doc(d, 'profils', u), { pseudo: u, regl: 1, le: serverTimestamp(), n: 0 });

await oui('ajouter', ajouter(lea, 'lea', 's1'));
await non('sans compte', setDoc(S(anon, 'z'), base)); await non('compte bloqué', ajouter(banni, 'banni', 'z'));
for (const [t, o, x] of [['sous un autre nom', { a: 'lea' }], ['pour un autre', { u: 'lea' }], ['déjà confirmé', { vu: 5 }], ['déjà gardé', { tenu: true }], ['confirmé à une date', { der: '2026-09-01' }], ['nom vide', { n: '' }], ['nom trop long', { n: 'x'.repeat(61) }], ['type inconnu', { t: 'hotel' }],
  ['mauvais carreau', { c: '12/91' }], ['latitude impossible', { la: 95, c: '13/190' }], ['position en texte', { la: '45' }], ['altitude impossible', { al: 9000 }], ['places impossibles', { p: 900 }], ['équipement inconnu', { e: { sauna: true } }], ['équipement mal rempli', { e: { gaz: 'oui' } }], ['date future', { d: '2099-01-01' }], ['champ en trop', { mail: 'x' }],
  ['sans photo', {}, { sauf: 'photo' }], ['sans prendre de place', {}, { sauf: 'place' }], ['sans compter', {}, { sauf: 'compte' }], ['photo trop lourde', {}, { gros: 600001 }], ['vignette trop lourde', {}, { vig: 40001 }]]) await non(t, ajouter(marc, 'marc', 'z', '0', o, x));
await non('quatrième place', ajouter(marc, 'marc', 'z', '3'));
await oui('longitude à l’ouest', ajouter(ana, 'ana', 'ouest', '0', { la: 42.9, lo: -0.62, c: '-2/85', al: null, p: null, e: {} }));

const visibles = d => getDocs(query(collection(d, 'sites'), where('c', 'in', ['13/91', '-2/85']), where('masque', '==', false), limit(300)));
await oui('lire sans compte', visibles(anon)); egal('deux sites', (await visibles(anon)).size, 2); await oui('photo sans compte', getDoc(doc(S(anon, 's1'), 'photos/0'))); await non('tout lire, masqués compris', getDocs(collection(anon, 'sites'))); await non('la liste à relire', getDocs(query(collection(marc, 'sites'), where('rev', '==', true))));
await non('place occupée', ajouter(lea, 'lea', 's2', '0')); await oui('deuxième place', ajouter(lea, 'lea', 's2', '1')); await oui('troisième place', ajouter(lea, 'lea', 's3', '2'));
await non('libérer une place occupée', deleteDoc(doc(lea, 'profils/lea/places/0'))); await non('prendre une place pour rien', setDoc(doc(marc, 'profils/marc/places/0'), { s: 'rien' })); await non('place d’un autre', getDoc(doc(marc, 'profils/lea/places/0')));
await non('déplacer', updateDoc(S(lea, 's1'), { la: 45.7 })); await non('renommer', updateDoc(S(lea, 's1'), { n: 'Autre' })); await non('changer la photo', setDoc(doc(S(lea, 's1'), 'photos/0'), { b: oct(9) })); await non('effacer celui d’un autre', deleteDoc(S(marc, 's1')));

// Retours
await non('se confirmer soi-même', retour(lea, 'lea', 's1', true, 1, 0)); await non('confirmer sans compte', updateDoc(S(anon, 's1'), { vu: 1 })); await non('compter sans retour', updateDoc(S(marc, 's1'), { vu: increment(1) }));
await non('retour sans compter', setDoc(doc(S(marc, 's1'), 'retours/marc'), { v: true, j: '2026-09-01', le: serverTimestamp() })); await non('compter double', retour(marc, 'marc', 's1', true, 2, 0)); await non('au nom d’un autre', retour(marc, 'ana', 's1', true, 1, 0)); await non('compte bloqué', retour(banni, 'banni', 's1', true, 1, 0)); await non('masquer tout seul', retour(marc, 'marc', 's1', false, 0, 1, { masque: true, rev: true }));
await non('vu dans le futur', retour(marc, 'marc', 's1', true, 1, 0, {}, '2099-01-01')); await non('vieille sortie qui rajeunit', retour(marc, 'marc', 's1', true, 1, 0, {}, '2025-01-01'));
await oui('je l’ai vu', retour(marc, 'marc', 's1', true, 1, 0)); await non('deux fois', retour(marc, 'marc', 's1', true, 1, 0)); await oui('toujours là', retour(marc, 'marc', 's1', true, 0, 0)); await oui('vieille sortie, date gardée', retour(marc, 'marc', 's1', true, 0, 0, { der: '2026-09-01' }, '2025-01-01')); egal('dernier jour vu', (await lire('s1')).der, '2026-09-01'); await oui('un site qui n’existe pas : rien', getDoc(S(marc, 'jamais'))); await non('lire le retour d’un autre', getDoc(doc(S(ana, 's1'), 'retours/marc')));
await non('une confirmation ne libère pas la place', ajouter(lea, 'lea', 's4', '0')); await oui('introuvable', retour(ana, 'ana', 's1', false, 0, 1)); await non('changer d’avis sans décompter', retour(ana, 'ana', 's1', true, 1, 0)); await oui('changer d’avis', retour(ana, 'ana', 's1', true, 1, -1));
{ const d = await lire("s1"); egal('compteurs', [d.vu, d.nv, d.masque, d.rev], [2, 0, false, false]); }
await oui('deux confirmations libèrent la place', ajouter(lea, 'lea', 's4', '0'));
{ const b = writeBatch(marc); b.delete(doc(S(marc, 's1'), 'retours/marc')); await non('retirer son retour sans décompter', b.commit()); }
{ const b = writeBatch(marc); b.delete(doc(S(marc, 's1'), 'retours/marc')); b.update(S(marc, 's1'), { vu: increment(-1) }); await oui('retirer son retour', b.commit()); }

// Trois « introuvable » masquent, le modérateur décide
await oui('introuvable 1', retour(marc, 'marc', 's2', false, 0, 1)); await oui('introuvable 2', retour(ana, 'ana', 's2', false, 0, 1)); await non('troisième sans masquer', retour(tom, 'tom', 's2', false, 0, 1)); await oui('troisième', retour(tom, 'tom', 's2', false, 0, 1, { masque: true, rev: true }));
await non('masqué pour les autres', getDoc(S(marc, 's2'))); await non('photo masquée', getDoc(doc(S(anon, 's2'), 'photos/0'))); await oui('visible pour l’auteur', getDocs(query(collection(lea, 'sites'), where('u', '==', 'lea'), limit(100)))); await non('confirmer un masqué', retour(eva, 'eva', 's2', true, 1, 0));
{ const b = writeBatch(tom); b.delete(doc(S(tom, 's2'), 'retours/tom')); b.update(S(tom, 's2'), { nv: increment(-1) }); await oui('son retour part avec son compte, même masqué', b.commit()); }
await non('l’auteur se remet en ligne', updateDoc(S(lea, 's2'), { masque: false, sig: 0, raison: '', rev: false, tenu: true })); await oui('la liste du modérateur', getDocs(query(collection(modo, 'sites'), where('rev', '==', true), limit(60))));
await oui('garder', updateDoc(S(modo, 's2'), { masque: false, sig: 0, raison: '', rev: false, tenu: true })); await non('masquer un site gardé', retour(tom, 'tom', 's2', false, 0, 1, { masque: true, rev: true })); await oui('introuvable sur un site gardé', retour(tom, 'tom', 's2', false, 0, 1));

// Signalements
await non('se signaler', signaler(lea, 'lea', 's3', 1, false)); await non('masquer au premier', signaler(marc, 'marc', 's3', 1, true)); await non('raison inconnue', signaler(marc, 'marc', 's3', 1, false, 'bof')); await oui('signaler 1', signaler(marc, 'marc', 's3', 1, false)); await non('deux fois', signaler(marc, 'marc', 's3', 2, false)); await oui('signaler 2', signaler(ana, 'ana', 's3', 2, false)); await oui('signaler 3', signaler(tom, 'tom', 's3', 3, true)); egal('masqué', (await lire('s3')).masque, true);
await non('le modérateur réécrit', updateDoc(S(modo, 's3'), { n: 'Autre', rev: false })); await non('un autre retire', updateDoc(S(marc, 's3'), { masque: true, retire: true, n: '', e: {}, rev: false }));
{ const b = writeBatch(modo); b.update(S(modo, 's3'), { masque: true, retire: true, n: '', e: {}, rev: false }); b.delete(doc(S(modo, 's3'), 'photos/0')); b.delete(doc(S(modo, 's3'), 'photos/v')); await oui('retirer', b.commit()); }
await non('remettre un site retiré', updateDoc(S(modo, 's3'), { masque: false, sig: 0, raison: '', rev: false, tenu: true })); await oui('le modérateur masque seul', signaler(modo, 'modo', 'ouest', 1, true));

// Pseudo, avis dans la fiche, suppression
{ const b = writeBatch(lea); b.set(doc(lea, 'profils/lea'), { pseudo: 'lea2', regl: 1, le: serverTimestamp(), n: 4 }); for (const i of ['s1', 's2', 's3', 's4']) b.update(S(lea, i), { a: 'lea2' }); await oui('changer de pseudo', b.commit()); } await non('un pseudo inventé', updateDoc(S(lea, 's1'), { a: 'Marc' }));
{ const b = writeBatch(marc); b.set(doc(marc, 'refuges/us1/passages/p1'), { u: 'marc', a: 'marc', d: '2026-08-11', s: 'h', e: {}, t: 'Bien', v: [], le: serverTimestamp(), masque: false, n: 0, raison: '', corr: false, retire: false }); b.update(doc(marc, 'profils/marc'), { n: increment(1) }); await oui('raconter son passage', b.commit()); }
for (const [i, k] of [['s1', ''], ['s3', '2'], ['s4', '0']]) { const b = writeBatch(lea); for (const x of ['0', 'v']) b.delete(doc(S(lea, i), 'photos', x)); b.delete(S(lea, i)); if (k) b.delete(doc(lea, 'profils/lea/places', k)); await oui('supprimer ' + i, b.commit()); }
await oui('place rendue', ajouter(lea, 'lea', 's5', '0', { a: 'lea2' })); await oui('retour orphelin effacé', deleteDoc(doc(S(ana, 's1'), 'retours/ana')));
console.log(n + ' essais'); console.log('errors', JSON.stringify(errors, null, 1)); await env.cleanup(); process.exit(errors.length ? 1 : 0);
