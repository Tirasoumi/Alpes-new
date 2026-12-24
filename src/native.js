// Fonctions propres à l'appli installée (Capacitor). Absent de la version web.
import { registerPlugin } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
const Suivi = registerPlugin('BackgroundGeolocation'), Appareil = registerPlugin('Appareil'), Partage = registerPlugin('Partage');
window.Native = {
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
    const id = await Suivi.addWatcher(
      { backgroundTitle: 'Sortie en cours d’enregistrement', backgroundMessage: 'Touche pour revenir à GROSSECARTE.', requestPermissions: true, stale: false, distanceFilter: 0 },
      (l, e) => { if (e) echec(e.code); else if (l) suite({ la: l.latitude, lo: l.longitude, acc: l.accuracy ?? 99, z: l.altitude, v: l.speed, t: l.time }); }
    );
    return () => Suivi.removeWatcher({ id }).catch(() => {});
  },
  reglages: () => Suivi.openSettings(),
  notifications: () => Appareil.notifications().catch(() => {}),
  // Position partagée avec un groupe, écran éteint compris : c'est Android qui l'envoie (PartageService.java)
  partage: { demarrer: o => Partage.demarrer(o), couper: () => Partage.couper(), etat: () => Partage.etat() },
  partager: (title, text, url) => Share.share({ title, text, url }),
  async share(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri], dialogTitle: 'Enregistrer ou partager le GPX' });
  }
};
