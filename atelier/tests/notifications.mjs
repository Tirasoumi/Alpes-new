// Le script d'envoi des notifications (notifications/Code.js), avec la vraie base simulée et les vraies règles. L'envoi lui-même est factice : rien ne part chez Google.
//   Même préparation que groupes.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const R = createRequire(process.cwd() + '/x.js'), { initializeTestEnvironment } = R('@firebase/rules-unit-testing'), { doc, setDoc, updateDoc, getDoc, Timestamp } = R('firebase/firestore');
const H = process.env.FIRESTORE_EMULATOR_HOST, P = 'demo-notif', env = await initializeTestEnvironment({ projectId: P, firestore: { rules: readFileSync(new URL('../../regles/firestore.rules', import.meta.url), 'utf8') } });
await env.clearFirestore();
let errors = [], n = 0; const egal = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${t} : ${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`); };
// Les services de Google Apps Script, imités
const partis = [], morts = new Set(), cache = new Map(), rep = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
const fetch1 = (url, o = {}) => {
  if (url.includes('fcm.googleapis.com')) { const m = JSON.parse(o.payload).message; if (o.headers.Authorization !== 'Bearer owner') return rep(401, ''); if (morts.has(m.token)) return rep(404, 'UNREGISTERED'); partis.push(m); return rep(200, '{}'); }
  const u = url.replace('https://firestore.googleapis.com', 'http://' + H).replaceAll('alpes-topo', P).replace('(default)', '%28default%29').replaceAll('`', '%60');
  const a = ['-s', '-g', '-w', '\n%{http_code}', '-X', (o.method || 'get').toUpperCase(), u]; for (const [k, v] of Object.entries(o.headers || {})) a.push('-H', `${k}: ${v.replace(/\.x$/, '.')}`); // le simulateur veut des jetons sans signature
  if (o.payload) a.push('-H', 'content-type: application/json', '--data-binary', o.payload.replaceAll('alpes-topo', P));
  const s = execFileSync('curl', a, { encoding: 'utf8', env: { ...process.env, no_proxy: '*' } }), i = s.lastIndexOf('\n'); return rep(+s.slice(i + 1), s.slice(0, i));
};
const monde = vm.createContext({ console: { log() {}, warn() {}, error: m => errors.push('script : ' + m) }, Date, JSON,
  ScriptApp: { getOAuthToken: () => 'owner' }, UrlFetchApp: { fetch: fetch1, fetchAll: L => L.map(x => fetch1(x.url, x)) },
  Utilities: { newBlob: b => ({ getDataAsString: () => Buffer.from(b).toString() }), base64DecodeWebSafe: t => [...Buffer.from(t, 'base64url')], formatDate: () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Paris' }) },
  CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) } });
vm.runInContext(readFileSync(new URL('../../notifications/Code.js', import.meta.url), 'utf8'), monde);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), jeton = u => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: u, user_id: u, iss: 'https://securetoken.google.com/' + P, aud: P, iat: 1, auth_time: 1, exp: 4e9, firebase: { sign_in_provider: 'google.com', identities: {} } })}.x`;
const appel = (u, g, s, x = {}) => { partis.length = 0; return JSON.parse(vm.runInContext('doPost', monde)({ postData: { contents: JSON.stringify({ jeton: jeton(u), g, s, ...x }) } })); };
const T = x => `${x}:APA91b_-${'z'.repeat(40)}`, J = (d = 5) => new Date(Date.now() + d * 864e5).toLocaleDateString('sv', { timeZone: 'Europe/Paris' });
const poser = (c, v) => env.withSecurityRulesDisabled(x => setDoc(doc(x.firestore(), c), v)), sortie = (id, v) => poser('groupes/g1/sorties/' + id, { u: 'thib', act: 'route', t: 'Col de la Madeleine', d: J(), h: '08:30', et: 'ok', le: Timestamp.now(), maj: Timestamp.now(), rep: {}, rv: 'x', ...v });
await poser('groupes/g1', { nom: 'Les Rouleurs', u: 'chef', ad: ['adj'], n: 6 }); for (const u of ['chef', 'adj', 'thib', 'lea', 'nico', 'ines']) await poser('groupes/g1/membres/' + u, { a: u, le: Timestamp.now() });
await poser('users/lea/moi/notif', { g: ['g1'], j: { [T('lea1')]: { w: 'web', le: 2 }, [T('lea2')]: { w: 'web', le: 1 } } }); await poser('users/nico/moi/notif', { g: ['autre'], j: { [T('nico')]: { le: 1 } } });
await poser('users/thib/moi/notif', { g: ['g1'], j: { [T('thib')]: { le: 1 } } }); await poser('users/dehors/moi/notif', { g: ['g1'], j: { [T('dehors')]: { le: 1 } } }); await poser('users/ines/moi/notif', { g: ['g1'], j: { 'pas une adresse': { le: 1 }, ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => [T('ines' + i), { le: i }])) } });

await sortie('s1'); egal('envoi', appel('thib', 'g1', 's1'), { ok: true, n: 2 }); egal('à qui', partis.map(m => m.token.split(':')[0]).sort(), ['ines3', 'ines4', 'ines5', 'ines6', 'ines7', 'lea1', 'lea2']);
const [a, m, j] = J().split('-').map(Number), jj = new Date(Date.UTC(a, m - 1, j)); egal('titre', partis[0].data.t, 'Nouvelle sortie : Col de la Madeleine'); egal('texte', partis[0].data.c, `Vélo de route, ${jj.toLocaleDateString('fr', { weekday: 'long', timeZone: 'UTC' })} ${j === 1 ? '1er' : j} ${jj.toLocaleDateString('fr', { month: 'long', timeZone: 'UTC' })} à 8 h 30. Groupe « Les Rouleurs ».`); egal('lien', [partis[0].data.g, partis[0].data.s], ['g1', 's1']);
egal('une seule fois', appel('thib', 'g1', 's1'), { ok: false, m: 'deja' }); egal('rien de plus', partis.length, 0);
await sortie('s2'); egal('pas l’auteur', appel('lea', 'g1', 's2').m, 'refus'); egal('ni le créateur, à sa place', appel('chef', 'g1', 's2').m, 'refus'); egal('pas membre', appel('dehors', 'g1', 's2').m, 'refus'); egal('sortie inconnue', appel('thib', 'g1', 'rien').m, 'refus');
egal('jeton absent', appel('thib', 'g1', 's2', { jeton: 'x' }).m, 'demande'); egal('chemin détourné', appel('thib', 'g1/../g2', 's2').m, 'demande'); egal('jeton faux', appel('thib', 'g1', 's2', { jeton: 'a.b.c' }).m, 'refus');
await poser('bloques/thib', {}); egal('compte bloqué', appel('thib', 'g1', 's2').m, 'refus'); await env.withSecurityRulesDisabled(x => R('firebase/firestore').deleteDoc(doc(x.firestore(), 'bloques/thib')));
await sortie('s3', { le: Timestamp.fromMillis(Date.now() - 11 * 60e3) }); egal('trop tard', appel('thib', 'g1', 's3').m, 'tard'); await sortie('s4', { d: J(-1) }); egal('sortie passée', appel('thib', 'g1', 's4').m, 'tard');
await sortie('s1', { et: 'non', le: Timestamp.fromMillis(1) }); egal('membre annule', appel('lea', 'g1', 's1').m, 'refus'); egal('administrateur annule', appel('adj', 'g1', 's1').ok, true); egal('annulée', partis[0].data.t, 'Sortie annulée : Col de la Madeleine');
morts.add(T('lea2')); await sortie('s5', { act: 'ski', t: 'Ski de rando' }); egal('adresse morte', appel('thib', 'g1', 's5'), { ok: true, n: 2 }); egal('sans répéter l’activité', partis[0].data.c.includes('Ski de rando'), false);
await env.withSecurityRulesDisabled(async x => egal('oubliée, le reste gardé', await getDoc(doc(x.firestore(), 'users/lea/moi/notif')).then(d => [Object.keys(d.data().j), d.data().g]), [[T('lea1')], ['g1']]));
for (let i = 0; i < 12; i++) await sortie('t' + i); const L = []; for (let i = 0; i < 12; i++) L.push(appel('thib', 'g1', 't' + i).m || 'ok'); egal('dix par heure', [L.filter(x => x === 'ok').length, L.at(-1)], [7, 'trop']);
await env.cleanup(); console.log(n, 'essais'); console.log('errors', errors); process.exit(errors.length ? 1 : 0);
