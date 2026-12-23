// Fonctions propres à l'appli installée (Capacitor). Absent de la version web.
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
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
  async share(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri], dialogTitle: 'Enregistrer ou partager le GPX' });
  }
};
