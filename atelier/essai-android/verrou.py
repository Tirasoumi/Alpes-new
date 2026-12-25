# Guidage à ski, téléphone verrouillé : la page de la branche dans l'APK des amis, un GPS simulé sur de vraies pistes de La Plagne,
# et la notification relue pendant que l'écran est éteint. Ne fabrique aucun APK.
import subprocess as S, time, re, os, json, zipfile, glob, shutil, urllib.request as U, websocket
os.makedirs('/tmp/r', exist_ok=True); P = 'fr.tirasoumi.alpestopo'; J = open('/tmp/r/journal.txt', 'w'); N = [0]; rate = []
def sh(c, t=60):
    try: return S.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t).stdout
    except S.TimeoutExpired: return '(délai)'
def dit(*a): print(*a, flush=True); print(*a, file=J, flush=True)
def juge(n, ok, lu=''): dit('ok ' if ok else 'NON', n, lu); ok or rate.append(n)
def photo(n): N[0] += 1; open(f'/tmp/r/{N[0]:02d}-{n}.png', 'wb').write(S.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
def gps(q): S.run(['adb', 'emu', 'geo', 'fix', str(q[1]), str(q[0])], capture_output=True)
class Page:
    def __init__(s):
        S.run(['adb', 'forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + sh(f'pidof {P}').split()[0]], check=True)
        l = [x for x in json.loads(U.urlopen('http://localhost:9222/json').read()) if x['type'] == 'page']
        s.w = websocket.create_connection(l[0]['webSocketDebuggerUrl'], suppress_origin=True, timeout=40); s.n = 0
    def __call__(s, js):
        s.n += 1; s.w.send(json.dumps({'id': s.n, 'method': 'Runtime.evaluate', 'params': {'expression': js, 'returnByValue': True, 'awaitPromise': True}}))
        while True:
            r = json.loads(s.w.recv())
            if r.get('id') == s.n: return r['result'].get('result', {}).get('value', r['result'].get('exceptionDetails'))
def attends(pg, js, n=40):
    for _ in range(n):
        if pg(js) is True: return True
        time.sleep(1)
    return False
def notif():
    x = sh('dumpsys notification --noredact'); i = x.find('Notification List'); x = x[i:x.find('\n  \n', i) if x.find('\n  \n', i) > 0 else None]
    return [' | '.join(re.findall(r'android\.(?:title|text)=String \((.*)\)', b)) for b in x.split('NotificationRecord(')[1:] if f'pkg={P}' in b]

S.run(['adb', 'root']); time.sleep(4); S.run(['adb', 'wait-for-device']); sh('settings put global hide_error_dialogs 1; locksettings set-disabled false; settings put secure location_mode 3; svc power stayon false'); time.sleep(25)
S.run(['adb', 'install', '-g', '/tmp/a.apk'], check=True); depart = (45.50608, 6.67758); gps(depart)
sh(f'am start -W -n {P}/.MainActivity'); time.sleep(12); sh(f'am force-stop {P}')
# La page de la branche prend la place de celle de l'APK, avec le code Android de l'APK
D = '/tmp/dep'; os.makedirs(D, exist_ok=True); F = f'/data/data/{P}/files/maj/verrou'; X = f'/data/data/{P}/shared_prefs/CapWebViewSettings.xml'
for f in json.load(open('version.json'))['fichiers']: shutil.copy(f, D)
shutil.copy('version.json', D); h = open(D + '/index.html', encoding='utf8').read(); i = h.rindex('}</script></body></html>'); assert h.count('<div id="map"></div>') == 1
h = (h[:i] + '\nwindow.__x={PISTER};' + h[i:]).replace('<div id="map"></div>', '<script src="native.js"></script><div id="map"></div>'); open(D + '/index.html', 'w', encoding='utf8').write(h)
open(D + '/native.js', 'wb').write(zipfile.ZipFile('/tmp/a.apk').read('assets/public/native.js')); S.run(['adb', 'push', D, '/data/local/tmp/dep'], check=True, capture_output=True)
dit(sh(f'u=$(stat -c %u:%g /data/data/{P}/files); mkdir -p {F} && cp -r /data/local/tmp/dep/. {F}/ && chown -R $u /data/data/{P}/files/maj && restorecon -R /data/data/{P}/files; sed -i \'s#<string name="serverBasePath"></string>#<string name="serverBasePath">/data/user/0/{P}/files/maj/verrou</string>#\' {X}; chown $u {X}; restorecon {X}; cat {X}'))
sh('logcat -c'); sh(f'am start -W -n {P}/.MainActivity'); time.sleep(14); pg = Page()
dit('page', pg('JSON.stringify([!!window.__x,!!window.Native,Object.keys(window.Capacitor?.Plugins||{}),typeof window.Capacitor?.Plugins?.BackgroundGeolocation?.addWatcher])'))
pg("""localStorage['alpes.connus']='["piste"]';localStorage['alpes.ski.max']='2';localStorage['alpes.ski.guide']=JSON.stringify({B:{q:[45.47305,6.68958],n:'Télésiège Borseliers'},t:Date.now()});setTimeout(()=>location.reload(),200);1"""); time.sleep(6); pg = Page()
attends(pg, "document.querySelector('#msg button')?.textContent==='Reprendre'"); photo('reprendre'); pg("document.querySelector('#msg button')?.click()")
for _ in range(30):
    gps(depart)
    if pg("!!document.querySelector('#kl .bt')?.offsetHeight"): break
    time.sleep(1)
photo('trajet'); dit('trajet', pg("kl.innerText")); L = json.loads(pg('JSON.stringify(__x.PISTER.lignes().map(l=>[l[2].x,l[0].map(p=>[p[0],p[1]])]))'))
pg("document.querySelector('#kl .bt').click()"); time.sleep(2); gps(depart); time.sleep(4); photo('guidage'); dit('écran', pg('gui.innerText')); dit('notification', notif())
sh('input keyevent SLEEP'); time.sleep(3); dit('écran éteint', re.findall(r'mWakefulness=\w+', sh('dumpsys power')))
vus = []; debut = time.time()
def avance(q, n=1):
    for _ in range(n): gps(q); time.sleep(1)
    x = notif()
    if not vus or vus[-1] != x: vus.append(x); dit(f'{int(time.time() - debut):4d} s', x)
    return x
seul = True
for k, (x, l) in enumerate(L):
    # Des points tous les 100 m environ, une seconde chacun : la suite du trajet se lit sans rallumer l'écran
    for a, b in zip(l, l[1:]):
        d = (((a[0] - b[0]) * 111195) ** 2 + ((a[1] - b[1]) * 78000) ** 2) ** .5; n = max(1, int(d // 100))
        for j in range(n): t = avance((a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n)); seul &= len(t) == 1
    if k == 1:
        for _ in range(22): avance(l[-1], 15) # plus de cinq minutes immobile, au-delà du moment où Android ralentit les pages cachées
        sh('input keyevent WAKEUP'); time.sleep(3); photo('ecran-verrouille'); sh('input keyevent SLEEP'); time.sleep(2)
avance(L[-1][1][-1], 8); sh('input keyevent WAKEUP'); time.sleep(3); photo('arrivee-verrouille'); fin = [t for v in vus for t in v]
juge('la consigne change écran éteint', len({t.split(' | ')[0] for t in fin}) >= 4, len(vus)); juge('le suivi ne se coupe jamais, une seule notification', seul)
juge('arrivée annoncée', any(t.startswith('Tu es arrivé') for t in fin)); time.sleep(55); gps(L[-1][1][-1]); time.sleep(3); gps(L[0][1][0]); time.sleep(12); juge('plus de notification ensuite', notif() == [], notif())
sh('wm dismiss-keyguard'); sh('input swipe 500 1800 500 400 200'); time.sleep(4); photo('deverrouille')
dit(sh('dumpsys activity services ' + P)[:1500]); open('/tmp/r/logcat.txt', 'w').write(sh("logcat -d | grep -iE 'capacitor|alpestopo|chromium|equimaps' | tail -900"))
dit('RATÉ' if rate else 'TOUT PASSE', rate); raise SystemExit(len(rate))
