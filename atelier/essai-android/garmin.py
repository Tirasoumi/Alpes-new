# Envoyer vers Garmin : la page de la branche dans l'APK des amis doit ranger le fichier dans les téléchargements du téléphone.
# Garmin Connect n'est pas installé sur l'Android simulé : ce qui suit chez Garmin n'est pas essayé. Ne fabrique aucun APK.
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
D = '/tmp/dep'; os.makedirs(D, exist_ok=True); F = f'/data/data/{P}/files/maj/garmin'; X = f'/data/data/{P}/shared_prefs/CapWebViewSettings.xml'
for f in json.load(open('version.json'))['fichiers']: shutil.copy(f, D)
shutil.copy('version.json', D); h = open(D + '/index.html', encoding='utf8').read(); i = h.rindex('}</script></body></html>'); assert h.count('<div id="map"></div>') == 1
h = (h[:i] + '\nwindow.__x={GARMIN};' + h[i:]).replace('<div id="map"></div>', '<script src="native.js"></script><div id="map"></div>'); open(D + '/index.html', 'w', encoding='utf8').write(h)
open(D + '/native.js', 'wb').write(zipfile.ZipFile('/tmp/a.apk').read('assets/public/native.js')); S.run(['adb', 'push', D, '/data/local/tmp/dep'], check=True, capture_output=True)
dit(sh(f'u=$(stat -c %u:%g /data/data/{P}/files); mkdir -p {F} && cp -r /data/local/tmp/dep/. {F}/ && chown -R $u /data/data/{P}/files/maj && restorecon -R /data/data/{P}/files; sed -i \'s#<string name="serverBasePath"></string>#<string name="serverBasePath">/data/user/0/{P}/files/maj/garmin</string>#\' {X}; chown $u {X}; restorecon {X}; cat {X}'))
sh(f'am start -W -n {P}/.MainActivity'); time.sleep(14); pg = Page()
dit('page', pg('JSON.stringify([!!window.__x,!!window.Native,Object.keys(window.Capacitor?.Plugins||{})])'))
pg("""__x.GARMIN.ouvrir({id:'e',name:'Essai été',act:'rando',data:JSON.stringify({wps:[[45.9,6.88],[45.91,6.89]],segs:[{snap:false,pts:[[45.9,6.88,1500],[45.91,6.89,1600]]}]})});1"""); time.sleep(2); photo('page')
pg("document.querySelector('#gd .bt').click()"); time.sleep(3); photo('range'); dit('message', pg('msg.innerText'))
x = sh("cat '/sdcard/Download/Essai été.gpx'"); juge('fichier dans les téléchargements', '<trkpt lat="45.900000" lon="6.880000"><ele>1500</ele>' in x, x[:300])
y = sh("content query --uri content://media/external/downloads --projection _display_name:mime_type"); juge('visible des autres applications', 'Essai été.gpx' in y, y[:300])
dit('RATÉ' if rate else 'TOUT PASSE', rate); raise SystemExit(len(rate))
