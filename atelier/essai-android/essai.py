# Installe l'APK des amis, met à jour depuis le site, ferme l'appli de plusieurs façons et regarde quelle version revient.
import subprocess as S, time, re, os
os.makedirs('/tmp/r', exist_ok=True); P = 'fr.tirasoumi.alpestopo'; J = open('/tmp/r/journal.txt', 'w'); N = [0]
def sh(c, t=60):
    try: return S.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t).stdout
    except S.TimeoutExpired: return '(délai)'
def dit(*a): print(*a, flush=True); print(*a, file=J, flush=True)
def photo(n): N[0] += 1; open(f'/tmp/r/{N[0]:02d}-{n}.png', 'wb').write(S.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
def noeuds():
    sh('uiautomator dump /sdcard/u.xml'); x = sh('cat /sdcard/u.xml')
    return [(t or d, [int(v) for v in b]) for t, d, *b in re.findall(r'text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)]
def touche(mot, essais=6, glisse=False):
    for _ in range(essais):
        if glisse: sh('input swipe 500 1500 500 500 400'); time.sleep(1)
        for t, (a, b, c, d) in noeuds():
            if mot in t and d > b: sh(f'input tap {(a+c)//2} {(b+d)//2}'); dit('touché', t); time.sleep(2); return True
        time.sleep(2)
    dit('PAS TROUVÉ', mot, [t for t, _ in noeuds() if t][:30]); photo('introuvable'); return False
def etat(n):
    dit('---', n); dit(sh(f'cat /data/data/{P}/shared_prefs/CapWebViewSettings.xml')); dit(sh(f'ls -la /data/data/{P}/files /data/data/{P}/files/maj /data/data/{P}/files/maj/* 2>&1'))
    dit('notes', sh(f"strings -a /data/data/{P}/app_webview/Default/Local\\ Storage/leveldb/* | grep -a 'dossier\\|echec' | tail -5 | cut -c1-600"))
def ouvre(): sh(f'am start -W -n {P}/.MainActivity'); time.sleep(14)
def version(n):
    if not any('Mettre à jour' in t for t, _ in noeuds()): touche('Profil'); time.sleep(2); touche('Réglages', glisse=True); time.sleep(2)
    dit('VERSION', n, [t for t, _ in noeuds() if 'ersion' in t or 'mise à jour' in t]); photo(n)
S.run(['adb', 'root']); time.sleep(4); S.run(['adb', 'wait-for-device']); sh('settings put global hide_error_dialogs 1'); time.sleep(30) # le téléphone simulé finit de démarrer
S.run(['adb', 'install', '-g', '/tmp/a.apk'], check=True)
dit(sh('dumpsys webviewupdate | grep -i current'), sh(f'dumpsys package {P} | grep -i versionCode')); sh('logcat -c')
ouvre(); photo('ouverture'); dit([t for t, _ in noeuds() if t][:40]); 
version('depart')
if os.environ.get('SOURCE') != 'site':
    # Page de départ : la v74 en ligne, qui prend sa mise à jour sur la branche d'essai au lieu du site. Le code Android reste celui de l'APK.
    import urllib.request as U, json, hashlib, zipfile
    B = 'https://raw.githubusercontent.com/Tirasoumi/Alpes-new/'; D = '/tmp/dep'; os.makedirs(D, exist_ok=True); F = f'/data/data/{P}/files/maj/depart'
    v = json.loads(U.urlopen(B + '2ea9de7/version.json').read())
    for f in v['fichiers']: open(f'{D}/{f}', 'wb').write(U.urlopen(B + '2ea9de7/' + f).read())
    h = open(D + '/index.html', encoding='utf8').read(); ou = B + os.environ['GITHUB_SHA'] + '/'
    A = "MAJ=(()=>{const SITE='https://tirasoumi.github.io/Alpes-new/'"; assert h.count(A) == 1
    h = h.replace(A, A.split("'")[0] + f"'{ou}'").replace('<div id="map"></div>', '<script src="native.js"></script><div id="map"></div>'); open(D + '/index.html', 'w', encoding='utf8').write(h)
    v['fichiers']['index.html'] = hashlib.sha256(h.encode()).hexdigest(); json.dump(v, open(D + '/version.json', 'w')); open(D + '/native.js', 'wb').write(zipfile.ZipFile('/tmp/a.apk').read('assets/public/native.js'))
    sh(f'am force-stop {P}'); sh('rm -rf /data/local/tmp/dep'); S.run(['adb', 'push', D, '/data/local/tmp/dep'], check=True, capture_output=True)
    X = f'/data/data/{P}/shared_prefs/CapWebViewSettings.xml'
    dit(sh(f'u=$(stat -c %u:%g /data/data/{P}/files); mkdir -p {F} && cp -r /data/local/tmp/dep/. {F}/ && chown -R $u /data/data/{P}/files/maj && restorecon -R /data/data/{P}/files; sed -i \'s#<string name="serverBasePath"></string>#<string name="serverBasePath">/data/user/0/{P}/files/maj/depart</string>#\' {X}; chown $u {X}; restorecon {X}'))
    etat('page de départ posée'); ouvre(); touche('Continuer', 1); touche('Passer', 1); version('page de départ')
touche('Mettre à jour'); time.sleep(60); photo('apres-maj'); dit([t for t, _ in noeuds() if t][:40]); etat('juste après')
for n, c in (('balayee', f'am force-stop {P}'), ('tuee', f'input keyevent HOME; sleep 3; am kill {P}; sleep 1; pidof {P}'), ('arretee', f'am force-stop {P}')):
    dit(sh(c)); time.sleep(3); etat('fermée ' + n); ouvre(); photo('reouverte-' + n); touche('Continuer', 1); touche('Passer', 1); version(n); etat('rouverte ' + n)
open('/tmp/r/logcat.txt', 'w').write(sh("logcat -d | grep -iE 'capacitor|alpestopo|chromium' | tail -900"))
