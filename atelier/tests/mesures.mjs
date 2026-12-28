// Suivi de l'utilisation et avis : le vrai code de src/cloud.js et les vraies règles, sur le simulateur officiel de Firestore. Rien ne part chez Google.
//   Même préparation que groupes.mjs ; lancer depuis le dossier où sont ces modules, FIRESTORE_EMULATOR_HOST donné
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const R = createRequire(process.cwd() + '/x.js'), { initializeTestEnvironment, assertFails } = R('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, collectionGroup, serverTimestamp } = R('firebase/firestore');
const env = await initializeTestEnvironment({ projectId: 'demo-mesures', firestore: { rules: readFileSync(process.env.REGLES || new URL('../../regles/firestore.rules', import.meta.url), 'utf8') } });
await env.clearFirestore();
let errors = [], n = 0; const trie = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, trie(o[k])])) : o;
const egal = (t, a, b) => { n++; a = JSON.stringify(trie(a)); b = JSON.stringify(trie(b)); if (a !== b) errors.push(`${t} : ${a} au lieu de ${b}`); };
const oui = async (t, p) => { n++; try { return await p; } catch (e) { errors.push('refusé à tort : ' + t + ' ' + String(e.message || e.code).slice(0, 160)); } }, non = async (t, p) => { n++; try { await assertFails(p); } catch { errors.push('accepté à tort : ' + t); } };
const src = readFileSync(new URL('../../src/cloud.js', import.meta.url), 'utf8').replace('let auth, db, appli;', 'let auth, db, appli; export const poser = (a, d) => { auth = a; db = d; };')
  .replace(/import \{([^}]*)\} from '(firebase\/[a-z]+)';/g, (_, a, b) => `import { createRequire as cr${b.slice(9)} } from 'node:module'; const {${a}} = cr${b.slice(9)}(process.cwd() + '/x.js')('${b}');`).replace("import qrcode from 'qrcode-generator';", '');
const f = process.cwd() + '/.cloud-mesures.mjs'; writeFileSync(f, src);
const D = {}, C = {}; for (const u of ['modo', 'lea', 'marc', 'bloque', 'anon']) { D[u] = u === 'anon' ? env.unauthenticatedContext().firestore() : env.authenticatedContext(u).firestore(); C[u] = await import(pathToFileURL(f) + '?' + u); C[u].poser({ currentUser: u === 'anon' ? null : { uid: u } }, D[u]); if (u !== 'anon') await setDoc(doc(D[u], 'profils', u), { pseudo: u, regl: 1, le: serverTimestamp(), n: 0 }); }
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'moderateurs/modo'), {}); await setDoc(doc(c.firestore(), 'bloques/bloque'), {}); });
const il = k => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10), M = (o = {}) => ({ p: 'a', v: 80, e: -1, f: [], a: [], c: {}, ...o });

// ----- Déposer -----
await oui('sans compte', C.anon.poserMesure(il(0), M())); await oui('avec un compte, hier', C.lea.poserMesure(il(1), M({ p: 'w', e: 3, f: ['3d', 'ref'], a: ['ski', 'raq', 'para'], c: { iti: 2 } })));
for (const [t, j, m] of [['jour ancien', il(4), M()], ['jour futur', il(-3), M()], ['jour faux', 'hier', M()], ['champ en plus', il(0), { ...M(), u: 'lea' }], ['champ manquant', il(0), (({ c, ...x }) => x)(M())], ['fonction inconnue', il(0), M({ f: ['espion'] })], ['activité inconnue', il(0), M({ a: ['peche'] })],
  ['même jour deux fois', il(0), M({ e: 0 })], ['nombre énorme', il(0), M({ c: { iti: 201 } })], ['nombre en texte', il(0), M({ c: { iti: 'x' } })], ['création inconnue', il(0), M({ c: { lieu: 1 } })], ['version en texte', il(0), M({ v: 'x' })], ['ni appli ni site', il(0), M({ p: 'x' })]]) await non(t, C.anon.poserMesure(j, m));
await non('lire sans droit', getDocs(collection(D.lea, 'mesures', il(0), 'envois'))); await non('tout lire sans droit', getDocs(collectionGroup(D.lea, 'envois'))); await non('totaux sans droit', getDocs(collection(D.lea, 'mesures'))); await non('écrire un total', setDoc(doc(D.lea, 'mesures', il(3)), { g: { a1: 9 } })); await non('la page de suivi sans droit', C.lea.lireMesures(il(60), il(2), il(760)));

// ----- Préparer la sortie : nouveaux, premier pas, retour, erreurs -----
await oui('nouveau', C.anon.poserMesure(il(1), M({ s: '', x: 0 }))); await oui('premier pas', C.anon.poserMesure(il(1), M({ e: 0, s: 'pas', x: 0 }))); await oui('retour et erreur', C.anon.poserMesure(il(1), M({ e: 5, s: 's9', x: 84 })));
for (const [t, m] of [['premier pas avec une fonction', { e: 0, s: 'pas', x: 0, f: ['ref'] }], ['premier pas avec une erreur', { e: 0, s: 'pas', x: 84 }], ['premier pas un autre jour', { e: 3, s: 'pas', x: 0 }], ['même jour sans premier pas', { e: 0, s: '', x: 0 }], ['signe inconnu', { e: 3, s: 's6', x: 0 }], ['signe trop tard', { e: 3, s: 's14', x: 0 }], ['texte d’erreur', { e: 3, s: '', x: 'boum' }], ['version négative', { e: 3, s: '', x: -1 }]]) await non(t, C.anon.poserMesure(il(0), M(m)));
egal('comptes ouverts', await C.modo.nbComptes(), 4); await non('compter les comptes sans droit', C.lea.nbComptes()); await non('lister les comptes sans compte', getDocs(collection(D.anon, 'profils')));

// ----- Totaux : 450 messages finis (deux envois groupés), plus ceux d'hier et d'aujourd'hui -----
await env.withSecurityRulesDisabled(async c => { const d = c.firestore(); for (let i = 0; i < 450; i += 400) { const b = writeBatch(d); for (let k = i; k < Math.min(450, i + 400); k++) b.set(doc(collection(d, 'mesures', il(5), 'envois')), M({ e: k < 50 ? -1 : 2, f: ['ref'], c: { pts: 1 } })); await b.commit(); } await setDoc(doc(d, 'mesures', il(800)), { g: { a1: 1 } }); });
const un = await oui('lire', C.modo.lireMesures(il(60), il(2), il(760)));
egal('jour fini', un?.J[il(5)], { g: { 'a-1': 50, a2: 400 }, v: { a80: 450 }, f: { ref: 450 }, c: { pts: 450 } });
egal('hier', un?.J[il(1)], { g: { w3: 1, 'a-1': 1, a5: 1 }, v: { w80: 1, a80: 2 }, f: { '3d': 1, ref: 1 }, a: { ski: 1, raq: 1, para: 1 }, c: { iti: 2 }, s: { n: 1, pas: 1, v: 1, s9: 1 }, x: { a84: 1 } }); egal('aujourd’hui', un?.J[il(0)], { g: { 'a-1': 1 }, v: { a80: 1 } });
egal('messages finis effacés', (await getDocs(collection(D.modo, 'mesures', il(5), 'envois'))).size, 0); egal('hier gardé', (await getDocs(collection(D.modo, 'mesures', il(1), 'envois'))).size, 4); egal('vieux total effacé', (await getDoc(doc(D.modo, 'mesures', il(800)))).exists(), false);
egal('relire ne compte pas deux fois', (await C.modo.lireMesures(il(60), il(2), il(760))).J, un?.J);
// Un retardataire s'ajoute au total ; un message déjà effacé ne peut pas être recompté
await env.withSecurityRulesDisabled(c => setDoc(doc(collection(c.firestore(), 'mesures', il(5), 'envois')), M({ e: 7 }))); egal('retardataire', (await C.modo.lireMesures(il(60), il(2), il(760))).J[il(5)].g, { 'a-1': 50, a2: 400, a7: 1 });
await non('effacer deux fois', deleteDoc(doc(D.modo, 'mesures', il(5), 'envois', 'parti')));

// ----- Suivi avec le pseudo : rien sans accord, et l'accord se retire -----
const Q = { n: 1, f: { ref: 1 }, a: ['ski'], c: { iti: 2 } }, lot = (k, d) => ({ ...Q, k, d });
egal('sans accord', await C.lea.monSuivi(), false); egal('sans accord, rien ne part', await C.lea.ajouterSuivi(lot('a', il(0)), 'a', 87), false); egal('toujours rien', await C.modo.lireSuivis(il(760)), []);
await oui('accepter', C.lea.accepterSuivi(il(1), 'w', 87)); await oui('accepter deux fois', C.lea.accepterSuivi(il(0), 'w', 87)); await C.lea.ajouterSuivi(lot('a', il(0)), 'a', 88); await C.lea.ajouterSuivi(lot('b', il(1)), 'a', 88); egal('réponse perdue, renvoyé', await C.lea.ajouterSuivi(lot('b', il(1)), 'a', 88), true); await non('date dans le futur', C.lea.ajouterSuivi(lot('c', il(-400)), 'a', 88));
egal('totaux du compte', (await C.modo.lireSuivis(il(760))).map(({ le, a, d, n, p, v, f, act, c, id }) => [id, le > 1e12, a, d, n, p, v, f, act, c]), [['lea', true, 'lea', il(0), 2, 'a', 88, { ref: 2 }, ['ski'], { iti: 4 }]]);
const bon = { a: 'marc', le: serverTimestamp(), d: il(0), n: 1, p: 'a', v: 88, f: {}, act: [], c: {}, k: '' }, poser = (u, d) => setDoc(doc(D[u], 'suivis/marc'), { ...bon, ...d });
for (const [t, u, d] of [['pour un autre', 'lea', {}], ['sans compte', 'anon', {}], ['faux pseudo', 'marc', { a: 'lea' }], ['champ en plus', 'marc', { lieu: 'x' }], ['fonction inconnue', 'marc', { f: { espion: 1 } }], ['activité inconnue', 'marc', { act: ['peche'] }], ['création inconnue', 'marc', { c: { lieu: 1 } }], ['jour faux', 'marc', { d: 'hier' }], ['jour futur', 'marc', { d: il(-3) }], ['texte à la place d’un nombre', 'marc', { f: { cla: 'x' } }], ['nombre négatif', 'marc', { c: { gro: -1 } }], ['nombre énorme', 'marc', { f: { rech: 1e6 } }], ['numéro d’envoi trop long', 'marc', { k: 'x'.repeat(41) }]]) await non('suivi ' + t, poser(u, d));
await non('lire le suivi d’un autre', getDoc(doc(D.marc, 'suivis/lea'))); await non('lister les suivis', C.marc.lireSuivis(il(760))); await non('retirer celui d’un autre', deleteDoc(doc(D.marc, 'suivis/lea')));
await oui('retirer son accord', C.lea.refuserSuivi()); egal('effacé', await C.modo.lireSuivis(il(760)), []); egal('pas recréé', await C.lea.ajouterSuivi(lot('d', il(0)), 'a', 88), false); await oui('retirer deux fois', C.lea.refuserSuivi());
await oui('tout rempli', poser('marc', { f: Object.fromEntries('rech 3d pen sat ava tra con gpx ski gui top ref cou voi cas dec hik sta gps dir pos cim gro sor par cla'.split(' ').map(x => [x, 9])), c: Object.fromEntries('cpt iti pts gps ref sor gro'.split(' ').map(x => [x, 9])), act: ['piste', 'para'] }));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'suivis/marc'), { ...bon, d: il(800) })); egal('trop ancien, pas montré', await C.modo.lireSuivis(il(760)), []); egal('trop ancien, effacé', await C.marc.monSuivi(), false);

// ----- Avis -----
const A = { ty: 'idee', t: 'Voir la météo', v: 80, p: 'a' };
await oui('donner', C.lea.donnerAvis('lea', A)); await non('sous un autre pseudo', C.marc.donnerAvis('lea', A)); await non('vide', C.marc.donnerAvis('marc', { ...A, t: '' })); await non('trop long', C.marc.donnerAvis('marc', { ...A, t: 'x'.repeat(1001) })); await non('compte bloqué', C.bloque.donnerAvis('bloque', A)); await non('sans compte', setDoc(doc(D.anon, 'avis/x_0'), { ...A, u: 'x', a: 'x', le: serverTimestamp(), et: 'lire', r: '' }));
await non('lire celui d’un autre', getDoc(doc(D.marc, 'avis/lea_0'))); await non('lire tous les avis', getDocs(collection(D.marc, 'avis'))); await non('se répondre', updateDoc(doc(D.lea, 'avis/lea_0'), { r: 'oui' }));
egal('à lire', await C.modo.avisALire(), 1); egal('reçu', (await C.modo.avisRecus()).map(a => [a.a, a.t, a.et]), [['lea', 'Voir la météo', 'lire']]); await oui('répondre', C.modo.traiterAvis('lea_0', { r: 'Bonne idée', et: 'clos' })); await non('réécrire un avis', updateDoc(doc(D.modo, 'avis/lea_0'), { t: 'x' }));
egal('réponse lue', (await C.lea.mesAvis()).map(a => a.r), ['Bonne idée']); egal('plus rien à lire', await C.modo.avisALire(), 0);
for (let i = 1; i < 20; i++) await C.lea.donnerAvis('lea', A).catch(e => errors.push('avis ' + i + ' ' + e.message)); let c; await C.lea.donnerAvis('lea', A).catch(e => { c = e.code; }); egal('vingt au plus', c, 'plein'); await non('vingt et unième', setDoc(doc(D.lea, 'avis/lea_20'), { ...A, u: 'lea', a: 'lea', le: serverTimestamp(), et: 'lire', r: '' }));
await non('effacer celui d’un autre', C.marc.oterAvis('lea_3')); await oui('effacer le sien', C.lea.oterAvis('lea_3')); await oui('la place est libre', C.lea.donnerAvis('lea', A));
await env.cleanup(); console.log(n, 'essais'); console.log('errors', errors); process.exit(errors.length ? 1 : 0);
