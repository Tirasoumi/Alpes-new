// Groupes d'amis : le vrai code de src/cloud.js et les vraies règles, avec huit faux membres, sur le simulateur officiel de Firestore. Rien ne part chez Google.
//   Même préparation que regles.mjs, plus « npm install qrcode-generator » ; lancer depuis le dossier où sont ces modules, FIRESTORE_EMULATOR_HOST donné
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const R = createRequire(process.cwd() + '/x.js'), { initializeTestEnvironment, assertFails } = R('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, increment, serverTimestamp, Bytes } = R('firebase/firestore');
const env = await initializeTestEnvironment({ projectId: 'demo-groupes', firestore: { rules: readFileSync(process.env.REGLES || new URL('../../regles/firestore.rules', import.meta.url), 'utf8') } });
await env.clearFirestore();
let errors = [], n = 0; const egal = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${t} : ${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`); };
const oui = async (t, p) => { n++; try { return await p; } catch (e) { errors.push('refusé à tort : ' + t + ' ' + String(e.message).slice(0, 160)); } }, non = async (t, p) => { n++; try { await assertFails(p); } catch { errors.push('accepté à tort : ' + t); } };
// Un exemplaire de cloud.js par personne, avec son compte
const src = readFileSync(new URL('../../src/cloud.js', import.meta.url), 'utf8').replace('let auth, db;', 'let auth, db; export const poser = (a, d) => { auth = a; db = d; };')
  .replace(/import \{([^}]*)\} from '(firebase\/[a-z]+)';/g, (_, a, b) => `import { createRequire as cr${b.slice(9)} } from 'node:module'; const {${a}} = cr${b.slice(9)}(process.cwd() + '/x.js')('${b}');`).replace("import qrcode from 'qrcode-generator';", '');
const f = process.cwd() + '/.cloud-essai.mjs'; writeFileSync(f, src);
const D = {}, C = {}, NOMS = ['thib', 'lea', 'nico', 'ines', 'zoe', 'marmotte', 'gus', 'max'];
const compte = async u => { D[u] = env.authenticatedContext(u).firestore(); C[u] = await import(pathToFileURL(f) + '?' + u); C[u].poser({ currentUser: { uid: u } }, D[u]); await setDoc(doc(D[u], 'profils', u), { pseudo: u, regl: 1, le: serverTimestamp(), n: 0 }); };
for (const u of [...NOMS, 'intrus']) await compte(u);
const anon = env.unauthenticatedContext().firestore(), G = (d, g) => doc(d, 'groupes', g), M = (d, g, u) => doc(d, 'groupes', g, 'membres', u), photo = k => new Uint8Array(k), lire = async (u, g) => (await getDoc(G(D[u], g))).data();
const sejour = { n: 'La Plagne', d: '2026-12-26', f: '2027-01-02' };

await oui('photo avant le groupe', C.lea.changerFiche('lea', 1, photo(30000)));
const g = await oui('créer', C.thib.creerGroupe('La Plagne', sejour, 'thib')); let code = (await lire('thib', g)).code;
egal('code', /^[A-HJ-NP-Z2-9]{10}$/.test(code), true);
await non('non-membre lit le groupe', getDoc(G(D.lea, g))); await non('non-membre lit les membres', getDocs(collection(D.lea, 'groupes', g, 'membres'))); await non('sans compte', getDoc(G(anon, g))); await non('code sans compte', getDoc(doc(anon, 'codes', code)));
await non('lister les codes', getDocs(collection(D.lea, 'codes'))); await non('lister les groupes', getDocs(collection(D.thib, 'groupes'))); egal('mauvais code', await C.lea.chercherCode('AAAAAAAAAA'), null);
await non('entrer avec un faux code', C.intrus.rejoindre({ id: g, nom: 'x', code: 'AAAAAAAAAA' }, 'intrus')); await non('entrer sous un autre pseudo', C.intrus.rejoindre({ id: g, nom: 'x', code }, 'thib'));
{ const b = writeBatch(D.intrus); b.set(M(D.intrus, g, 'intrus'), { a: 'intrus', code, le: serverTimestamp() }); await non('entrer sans être compté', b.commit()); }
await non('se compter sans entrer', updateDoc(G(D.intrus, g), { n: increment(1) }));
for (const u of NOMS.slice(1)) { const i = await C[u].chercherCode(code); await oui('entrer ' + u, C[u].rejoindre(i, u)); }
await oui('entrer deux fois ne change rien', C.lea.rejoindre({ id: g, nom: 'La Plagne', code }, 'lea')); egal('huit membres', (await lire('max', g)).n, 8);
const vu = await new Promise((k, x) => { const s = C.zoe.suivreGroupe(g, v => { if (v.membres.length === 8) { s(); k(v); } }, () => x('perdu'), x); }); egal('créateur en tête', vu.membres[0].u, 'thib'); egal('photo reçue', vu.membres.find(m => m.u === 'lea').p?.length, 30000);
await non('régler sans être créateur', updateDoc(G(D.lea, g), { nom: 'Pirate' })); await non('membre retire un autre', C.lea.retirer({ id: g, nom: 'La Plagne', code }, 'gus')); await non('se nommer créateur', updateDoc(G(D.lea, g), { u: 'lea' }));
await non('modifier la fiche d’un autre', updateDoc(M(D.lea, g, 'gus'), { a: 'lea' })); await non('photo trop lourde', updateDoc(M(D.lea, g, 'lea'), { p: Bytes.fromUint8Array(photo(40001)) })); await non('pseudo différent du profil', updateDoc(M(D.lea, g, 'lea'), { a: 'autre' }));
await non('le créateur change la fiche d’un membre', updateDoc(M(D.thib, g, 'gus'), { a: 'x' })); await non('partir sans être décompté', deleteDoc(M(D.lea, g, 'lea'))); await non('créateur part en laissant le groupe sans créateur', (() => { const b = writeBatch(D.thib); b.update(G(D.thib, g), { n: increment(-1) }); b.delete(M(D.thib, g, 'thib')); return b.commit(); })());
await oui('renommer', C.thib.reglerGroupe(vu, { nom: 'Les Plagnards' })); egal('nom derrière le code', (await C.intrus.chercherCode(code)).nom, 'Les Plagnards'); await oui('cacher la vitesse', C.thib.reglerGroupe(vu, { vit: false })); await non('nom vide', C.thib.reglerGroupe(vu, { nom: '' }));
await oui('changer pseudo et photo', C.nico.changerFiche('nico74', 1, photo(900))); egal('pseudo partout', (await getDoc(M(D.lea, g, 'nico'))).data().a, 'nico74'); await oui('enlever la photo', C.nico.changerFiche('nico74', 1, null)); egal('photo enlevée', 'p' in (await getDoc(M(D.lea, g, 'nico'))).data(), false);
await oui('renouveler', C.thib.renouveler({ ...vu, nom: 'Les Plagnards', code })); egal('ancien code mort', await C.intrus.chercherCode(code), null); await non('entrer avec l’ancien code', C.intrus.rejoindre({ id: g, nom: 'x', code }, 'intrus')); code = (await lire('thib', g)).code;
await oui('quitter', C.gus.quitter(g)); await non('ancien membre lit le groupe', getDoc(G(D.gus, g))); await non('ancien membre lit les membres', getDocs(collection(D.gus, 'groupes', g, 'membres'))); egal('plus dans sa liste', (await C.gus.mesGroupes()).length, 0);
await oui('retirer', C.thib.retirer({ id: g, nom: 'Les Plagnards', code }, 'max')); await non('retiré ne lit plus', getDoc(G(D.max, g))); await non('retiré ne revient pas avec l’ancien code', C.max.rejoindre({ id: g, nom: 'x', code }, 'max')); await oui('retiré : la liste se nettoie', C.max.quitter(g)); egal('six membres', (await lire('thib', g)).n, 6);
await oui('le créateur part', C.thib.quitter(g)); egal('la main passe à Léa', [(await lire('lea', g)).u, (await lire('lea', g)).n], ['lea', 5]); await non('ancien créateur lit', getDoc(G(D.thib, g))); await non('ancien créateur supprime', deleteDoc(G(D.thib, g)));
await env.withSecurityRulesDisabled(c => updateDoc(G(c.firestore(), g), { n: 12 })); code = (await lire('lea', g)).code; await non('treizième membre', C.intrus.rejoindre({ id: g, nom: 'x', code }, 'intrus')); await env.withSecurityRulesDisabled(c => updateDoc(G(c.firestore(), g), { n: 5 }));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'bloques/intrus'), {})); await non('compte bloqué', C.intrus.rejoindre({ id: g, nom: 'x', code }, 'intrus'));
await non('un membre supprime le groupe', deleteDoc(G(D.zoe, g))); await oui('supprimer le groupe', C.lea.supprimerGroupe(g)); await env.withSecurityRulesDisabled(async c => { const d = c.firestore(); egal('rien ne reste', [(await getDocs(collection(d, 'groupes', g, 'membres'))).size, (await getDoc(G(d, g))).exists(), (await getDocs(collection(d, 'codes'))).size], [0, false, 0]); });
const seul = await oui('groupe seul', C.zoe.creerGroupe('Solo', sejour, 'zoe')); await oui('seul, on emporte le groupe', C.zoe.quitter(seul)); await env.withSecurityRulesDisabled(async c => egal('groupe seul effacé', (await getDocs(collection(c.firestore(), 'groupes'))).size, 0));
await env.cleanup(); console.log(n, 'essais'); console.log('errors', errors); process.exit(errors.length ? 1 : 0);
