#!/usr/bin/env python3
"""Mesure la vitesse de l'appli et la compare aux objectifs de PRODUIT.md. Sortie 1 si un objectif est manqué.

  python3 atelier/tests/vitesse.py              la page du dépôt, 3 ouvertures de chaque sorte, médiane
  python3 atelier/tests/vitesse.py 9            9 ouvertures
  RACINE=/tmp/avant python3 atelier/tests/vitesse.py    une autre version, pour comparer avant et après

Téléphone moyen imité : processeur ralenti 4 fois, 10 Mbit/s, 80 ms d'attente. Serveur local qui compresse comme GitHub Pages ;
cartes et comptes remplacés par du vide : on mesure la page, pas les serveurs des autres. Des secondes d'une machine à l'autre
ne se comparent pas : pour juger un changement, mesurer les deux versions sur la même machine, à la suite."""
import gzip, os, statistics, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

RACINE = os.environ.get('RACINE', os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OBJECTIFS = {'poids de la page (ko)': 450, 'première ouverture (ms)': 1500, 'ouverture suivante (ms)': 1200, 'réseau muet (ms)': 4000}
ATTENTE = 8  # secondes avant que le serveur réponde, quand on imite un réseau qui ne répond plus
muet = threading.Event()
memo = {}


class Pages(SimpleHTTPRequestHandler):
    def do_GET(self):
        if muet.is_set():
            time.sleep(ATTENTE)
        f = self.translate_path(self.path)
        if os.path.isdir(f):
            f = os.path.join(f, 'index.html')
        if not os.path.isfile(f):
            return self.send_error(404)
        if f not in memo:
            memo[f] = gzip.compress(open(f, 'rb').read(), 6)
        marque = f'"{os.path.getmtime(f)}"'
        try:
            if self.headers.get('If-None-Match') == marque:
                self.send_response(304); self.end_headers(); return
            self.send_response(200)
            for k, v in (('Content-Type', self.guess_type(f)), ('Content-Encoding', 'gzip'), ('Content-Length', str(len(memo[f]))), ('ETag', marque), ('Cache-Control', 'max-age=600')):
                self.send_header(k, v)
            self.end_headers(); self.wfile.write(memo[f])
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *a):
        pass


# Prête : la carte est posée et la barre du bas se voit. Lu à chaque image, sans rien demander à la page
PRETE = """addEventListener('DOMContentLoaded',()=>{const f=()=>{const m=document.querySelector('.leaflet-tile-pane'),b=[...document.querySelectorAll('button')].some(e=>/Explorer/.test(e.textContent)&&e.offsetParent);m&&b?window.__prete=performance.now():requestAnimationFrame(f)};f()})"""


def ouvrir(c, u, limite=60000):
    pg = c.new_page(); s = c.new_cdp_session(pg)
    s.send('Emulation.setCPUThrottlingRate', {'rate': 4}); s.send('Network.enable')
    s.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 80, 'downloadThroughput': 10e6 / 8, 'uploadThroughput': 2e6 / 8})
    pg.goto(u, timeout=limite, wait_until='commit')
    pg.wait_for_function('window.__prete', timeout=limite)
    t = pg.evaluate('window.__prete')
    # La page ne garde sa copie hors réseau qu'en https : ici, on la lui fait garder pareil
    if not muet.is_set():
        pg.evaluate("navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>0)")
    pg.wait_for_timeout(500); pg.close()
    return t


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    os.chdir(RACINE)
    srv = ThreadingHTTPServer(('127.0.0.1', 0), Pages); srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    u = f'http://localhost:{srv.server_port}/'
    un, deux, trois = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        for _ in range(n):
            c = b.new_context(viewport={'width': 390, 'height': 800}, has_touch=True)
            c.add_init_script(PRETE); c.add_init_script("try{localStorage['alpes.averti']='1';localStorage['alpes.mes.ok']='non'}catch{}")
            c.route(lambda x: x.startswith('https'), lambda r: r.fulfill(status=204, body=''))
            un.append(ouvrir(c, u)); deux.append(ouvrir(c, u))
            muet.set(); trois.append(ouvrir(c, u)); muet.clear(); c.close()
        b.close()
    R = {'poids de la page (ko)': len(gzip.compress(open('index.html', 'rb').read(), 6)) / 1000,
         'première ouverture (ms)': statistics.median(un), 'ouverture suivante (ms)': statistics.median(deux), 'réseau muet (ms)': statistics.median(trois)}
    rate = 0
    for k, v in R.items():
        bon = v <= OBJECTIFS[k]; rate |= not bon
        print(f"{'ok ' if bon else 'NON'}  {k} : {v:.0f}, objectif {OBJECTIFS[k]}")
    for k, L in (('première', un), ('suivante', deux), ('muet', trois)):
        print(f"     {k} : de {min(L):.0f} à {max(L):.0f}")
    sys.exit(rate)


if __name__ == '__main__':
    main()
