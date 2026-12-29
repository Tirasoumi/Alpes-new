# L'APK des amis, avec la page de cette branche, reçoit l'annonce « Nouvelle APK à installer » et ouvre le téléchargement dans le navigateur.
# L'annonce est factice (niveau 99) et lue dans l'appli ; le lien, lui, est le vrai. Rien n'est publié.
import json, os, shutil, subprocess as S, time, zipfile
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.dirname(os.path.dirname(ICI))
exec(open(ICI + '/essai.py', encoding='utf8').read().split("S.run(['adb', 'root'])")[0])
import hashlib
# « … isn't responding » du téléphone simulé, trop lent : ce n'est pas l'appli, et la fenêtre cache tout
def attendre():
    for _ in range(6):
        T = [t for t, _ in noeuds()]
        if any("isn't responding" in t for t in T): touche('Wait', 1); time.sleep(12)
        elif any('compris' in t or 'Continuer' in t for t in T): return
        else: time.sleep(6)
X = f'/data/data/{P}/shared_prefs/CapWebViewSettings.xml'; F = f'/data/data/{P}/files/maj/essai'; D = '/tmp/page'
S.run(['adb', 'root']); time.sleep(4); S.run(['adb', 'wait-for-device']); sh('settings put global hide_error_dialogs 1'); time.sleep(30)
# Chrome sans ses écrans d'accueil
sh("echo '_ --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome")
# L'avertissement de départ fait attendre l'annonce une minute (« calme » dans 44-mise-a-jour.js), d'où la pause plus bas
S.run(['adb', 'install', '-g', '/tmp/a.apk'], check=True); ouvre(); photo('ouverture')
# La page fabriquée, avec le code Android de l'APK des amis, posée comme le ferait le bouton de mise à jour
os.makedirs(D, exist_ok=True); v = json.load(open(RAC + '/version.json', encoding='utf8'))
for f in v['fichiers']: shutil.copy(f'{RAC}/{f}', D)
h = open(D + '/index.html', encoding='utf8').read()
for a, b in (("MAJ=(()=>{const SITE='https://tirasoumi.github.io/Alpes-new/'", "MAJ=(()=>{const SITE='annonce-'"), ('<div id="map"></div>', '<script src="native.js"></script><div id="map"></div>')):
    assert h.count(a) == 1, a; h = h.replace(a, b)
open(D + '/index.html', 'w', encoding='utf8').write(h); v['fichiers']['index.html'] = hashlib.sha256(h.encode()).hexdigest()
json.dump(v, open(D + '/version.json', 'w')); json.dump({**v, 'apk': {'niveau': 99, 'mo': 10.5, 't': ['Annonce d’essai']}}, open(D + '/annonce-version.json', 'w'))
open(D + '/native.js', 'wb').write(zipfile.ZipFile('/tmp/a.apk').read('assets/public/native.js'))
sh(f'am force-stop {P}'); S.run(['adb', 'push', D, '/data/local/tmp/page'], check=True, capture_output=True)
dit(sh(f'u=$(stat -c %u:%g /data/data/{P}/files); mkdir -p {F} && cp -r /data/local/tmp/page/. {F}/ && chown -R $u /data/data/{P}/files/maj && restorecon -R /data/data/{P}/files; sed -i \'s#<string name="serverBasePath"></string>#<string name="serverBasePath">/data/user/0/{P}/files/maj/essai</string>#\' {X}; chown $u {X}; restorecon {X}'))
sh('logcat -c'); ouvre(); photo('page-posee'); dit([t for t, _ in noeuds() if t][:30])
attendre(); touche('J’ai compris', 1); time.sleep(3); photo('apres-averti'); touche('Continuer', 1); time.sleep(75); photo('annonce'); vus = [t for t, _ in noeuds() if t]; dit(vus[:30])
ok = any('Nouvelle APK' in t for t in vus) and touche('Télécharger'); time.sleep(15); photo('navigateur')
devant = sh('dumpsys activity activities | grep -m3 -i ResumedActivity'); dit('devant :', devant)
lien = sh("logcat -d | grep -a 'START u0' | grep -a 'GrosseCarte.apk'"); dit('demande :', lien)
for _ in range(4):
    if 'chrome' not in sh('dumpsys activity activities | grep -m1 -i ResumedActivity').lower() or 'GrosseCarte' in sh('ls /sdcard/Download'): break
    touche('Download', 1) or touche('Télécharger', 1) or touche('Allow', 1); time.sleep(8); photo('telechargement')
time.sleep(20); fichier = sh('ls -l /sdcard/Download'); dit('téléchargé :', fichier); photo('fin')
open('/tmp/r/logcat.txt', 'w').write(sh('logcat -d | tail -1500'))
dit('RÉSULTAT', 'annonce', ok, '| navigateur ouvert', bool(lien.strip()), '| fichier reçu', 'GrosseCarte' in fichier)
assert ok and lien.strip()
