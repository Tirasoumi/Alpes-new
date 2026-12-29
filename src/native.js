// Fonctions propres à l'appli installée (Capacitor). Absent de la version web.
import { Capacitor, registerPlugin, WebView } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
const Suivi = registerPlugin('BackgroundGeolocation'), Appareil = registerPlugin('Appareil'), Partage = registerPlugin('Partage'), Barometre = registerPlugin('Barometre'), Sante = registerPlugin('Sante');

// Dernière pression reçue du baromètre, tant qu'un suivi tourne
let pression = null, suivis = 0;
Barometre.addListener('pression', o => { pression = { p: o.p, t: Date.now() }; }).catch(() => {});

// ---------- Mise à jour de la page sans nouvel APK ----------
// La nouvelle page est rangée dans un dossier de l'appli, puis ouverte à l'essai. Android ne la retient que si elle a démarré ;
// sinon la page d'avant revient, tout de suite ou à la prochaine ouverture. Un nouvel APK remet toujours sa propre page.
const NOTE = 'alpes.maj', RANGE = { path: 'maj', directory: Directory.Data };
// Android rend l'adresse d'un dossier avec un « / » final : sans l'ôter, le ménage ne reconnaît plus la version en cours et l'efface
const net = p => p.replace(/\/+$/, '');
const base = async () => net((await WebView.getServerBasePath()).path);
const ouvrir = p => p.startsWith('/') ? WebView.setServerBasePath({ path: p }) : WebView.setServerAssetPath({ path: p });
const noter = o => o ? localStorage.setItem(NOTE, JSON.stringify(o)) : localStorage.removeItem(NOTE);
const menage = async () => {
  const garder = await base(), { files } = await Filesystem.readdir(RANGE).catch(() => ({ files: [] }));
  for (const f of files) if (!garder.endsWith('/maj/' + f.name)) await Filesystem.rmdir({ path: 'maj/' + f.name, directory: Directory.Data, recursive: true }).catch(() => {});
};
const demarree = () => new Promise(fin => {
  const t0 = Date.now(), voir = () => window.pret ? fin(true) : Date.now() - t0 > 20000 ? fin(false) : setTimeout(voir, 200);
  voir();
});
// Rend { ok: version }, { echec: version } ou rien
const verdict = async () => {
  let n = null;
  try { n = JSON.parse(localStorage.getItem(NOTE)); } catch { /* note illisible : rien à juger */ }
  if (!n) return null;
  if (n.dossier && await base() === net(n.dossier)) {
    if (await demarree()) { await WebView.persistServerBasePath(); noter(null); await menage(); return { ok: n.version }; }
    noter({ echec: n.version });
    await ouvrir(n.avant);
    return null;
  }
  noter(null);
  await menage();
  return { echec: n.version || n.echec };
};
const en64 = octets => new Promise((ok, non) => {
  const l = new FileReader();
  l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1)); l.onerror = () => non(l.error);
  l.readAsDataURL(new Blob([octets]));
});

window.Native = {
  // À augmenter à chaque nouveauté Android dont la page dépend, avec NATIF dans atelier/version.py
  niveau: 4,
  photo: true, // l'autorisation de l'appareil photo est dans AndroidManifest.xml
  maj: {
    verdict: verdict().catch(() => null),
    // fichiers : { nom: octets }, déjà contrôlés. La page est rechargée juste après.
    async installer(version, fichiers) {
      const marque = '<div id="map"></div>', page = new TextDecoder().decode(fichiers['index.html']);
      if (page.split(marque).length !== 2) throw new Error('page inattendue');
      const r = await fetch('native.js');
      if (!r.ok) throw new Error('native.js absent');
      const tout = { ...fichiers, 'index.html': new TextEncoder().encode(page.replace(marque, '<script src="native.js"></script>' + marque)), 'native.js': await r.arrayBuffer() };
      await menage();
      const path = `maj/v${version}-${Date.now()}`;
      for (const [nom, o] of Object.entries(tout)) await Filesystem.writeFile({ path: `${path}/${nom}`, data: await en64(o), directory: Directory.Data, recursive: true });
      const dossier = net(decodeURIComponent(new URL((await Filesystem.getUri({ path, directory: Directory.Data })).uri).pathname));
      noter({ version, dossier, avant: await base() });
      await WebView.setServerBasePath({ path: dossier });
    }
  },
  async google() {
    try {
      const r = await FirebaseAuthentication.signInWithGoogle();
      if (!r.credential?.idToken) throw new Error('jeton absent');
      return r.credential.idToken;
    } catch (e) {
      const m = String(e?.message || e);
      throw { code: /cancel/i.test(m) ? 'auth/user-cancelled' : m };
    }
  },
  signOut: () => FirebaseAuthentication.signOut(),
  // Suivi GPS par un service au premier plan : il continue écran éteint. Rend la fonction d'arrêt.
  async suivre(suite, echec) {
    if (!suivis++) Barometre.ecouter().catch(() => {});
    const finir = () => { if (!--suivis) { pression = null; Barometre.arreter().catch(() => {}); } };
    const id = await Suivi.addWatcher(
      { backgroundTitle: 'Sortie en cours d’enregistrement', backgroundMessage: 'Touche pour revenir à GROSSECARTE.', requestPermissions: true, stale: false, distanceFilter: 0 },
      (l, e) => { if (e) echec(e.code); else if (l) suite({ la: l.latitude, lo: l.longitude, acc: l.accuracy ?? 99, z: l.altitude, v: l.speed, t: l.time, hp: pression && Date.now() - pression.t < 10000 ? pression.p : null }); }
    ).catch(e => { finir(); throw e; });
    let fini = false;
    return () => { if (fini) return; fini = true; finir(); return Suivi.removeWatcher({ id }).catch(() => {}); };
  },
  reglages: () => Suivi.openSettings(),
  notifications: () => Appareil.notifications().catch(() => {}),
  // Annonces de sorties, appli fermée comprise (Messages.java). permission et demander rendent « granted », « denied » ou « default »
  messages: {
    permission: async () => (await Appareil.permission()).etat,
    demander: async () => (await Appareil.notifications()).etat,
    adresse: async () => (await Appareil.adresse()).adresse,
    oublier: () => Appareil.oublier()
  },
  // Ce qui a ouvert l'appli : { sortie: 'groupe/sortie' }, { fichier: File } ou { echec: true }. Rien n'est perdu si la page écoute tard
  arrivee: suite => Appareil.addListener('arrivee', async o => {
    if (!o.fichier) return suite(o);
    try {
      const r = await fetch(Capacitor.convertFileSrc(o.fichier));
      if (!r.ok) throw new Error('fichier illisible');
      suite({ fichier: new File([await r.blob()], o.nom || 'Tracé importé.gpx') });
    } catch { suite({ echec: true }); }
    // La copie ne sert plus : seul ce qui est importé est gardé
    finally { Filesystem.deleteFile({ path: 'recu.gpx', directory: Directory.Cache }).catch(() => {}); }
  }).catch(() => {}),
  // Position partagée avec un groupe, écran éteint compris : c'est Android qui l'envoie (PartageService.java)
  partage: { demarrer: o => Partage.demarrer(o), couper: () => Partage.couper(), etat: () => Partage.etat() },
  partager: (title, text, url) => Share.share({ title, text, url }),
  // Sorties de la montre (Sante.java) : etat et relier rendent « absent », « granted », « denied » ou « default »
  sante: {
    etat: async () => (await Sante.etat()).etat,
    relier: async () => (await Sante.relier()).etat,
    lire: async depuis => (await Sante.lire({ depuis })).sorties,
    reglages: () => Sante.reglages()
  },
  // « Ouvrir avec » : pour les applis absentes de la liste de partage, comme Garmin Connect
  async ouvrirAvec(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Appareil.ouvrirAvec({ uri, titre: 'Ouvrir le GPX avec' });
  },
  async share(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri], dialogTitle: 'Enregistrer ou partager le GPX' });
  }
};
