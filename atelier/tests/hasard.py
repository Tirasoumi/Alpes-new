#!/usr/bin/env python3
"""Utilise l'appli au hasard, avec de vrais appuis, et note ce qui casse. Ce n'est pas un test de la suite : il cherche, il ne prouve rien.

  python3 atelier/tests/hasard.py 7              tirage n° 7, 150 gestes ; le même numéro refait les mêmes choix, aux lenteurs près
  python3 atelier/tests/hasard.py 7 400 nuit     400 gestes, de nuit
  python3 atelier/tests/hasard.py 7 pannes       une réponse sur sept est une erreur, une page vide ou un contenu inattendu

Cherche : erreurs de la page, « undefined », « NaN » ou « null » à l'écran, texte de l'utilisateur pris pour du code, page plus large que l'écran.
Cartes, données du robot et comptes sont factices (ceux des tests t55 à t90). Une erreur sur une fonction absente de « Cloud » vient du décor, pas de l'appli.
Pour chaque problème : les derniers gestes et une capture dans /tmp/hasard."""
import json, os, random, re, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI)); SORTIE = '/tmp/hasard'
os.makedirs(SORTIE, exist_ok=True)


def decor(n):
    """Ce qu'un test prépare avant d'ouvrir le navigateur"""
    f = f'{ICI}/t{n}.py'; g = {'__file__': f, '__name__': 'decor'}
    exec(open(f, encoding='utf8').read().split('\nwith sync_playwright')[0], g); return g


def ajout(n):
    """Le morceau de faux « Cloud » propre à un test"""
    s = open(f'{ICI}/t{n}.py', encoding='utf8').read(); a = s.index('"""', s.index('MOCK=MOCK.replace')) + 3
    return s[a:s.index('"""', a)]


class Copie:
    """Fausse requête : garde la réponse d'un décor, pour réunir plusieurs décors"""
    def __init__(self, r): self.request = r.request; self.k = None
    def fulfill(self, **k): self.k = k
    def abort(self, *a): self.k = {'status': 404, 'body': ''}


GROUPE = {'G': {'g0': {'nom': 'La <i>Bande</i>', 'u': 'u', 'code': 'ABCDEFGH23', 'sj': [], 'tp': 'perm', 'vit': True, 'pr': 'tous',
          'm': {'u': {'a': 'Tom', 'p': None, 'le': 1}, 'm1': {'a': 'Léa', 'p': None, 'le': 2}, 'm2': {'a': 'Sam', 'p': None, 'le': 3}}}}, 'prof': {'u': {'pseudo': 'Tom', 'regl': 1, 'n': 0}}, 'ph': {}}
TEXTES = ['<b>gras</b>', '', 'a' * 300, '-5', '0', "L'été « à » 2 000 m & plus", '99999', '🏔️', '12:30', 'chamo']
# Ce qu'on peut toucher : visible, dans l'écran, et pas recouvert
CIBLES = """()=>{const o=[];for(const e of document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[data-o],label')){
 if(e.disabled)continue;const r=e.getBoundingClientRect();if(r.width<4||r.height<4)continue;const x=r.x+r.width/2,y=r.y+r.height/2;if(x<0||y<0||x>=innerWidth||y>=innerHeight)continue;
 const h=document.elementFromPoint(x,y);if(!h||!(e===h||e.contains(h)))continue;if(e.tagName==='A'&&!/^#|^javascript/.test(e.getAttribute('href')))continue;
 o.push({x,y,t:e.tagName,k:e.type||'',n:(e.id?'#'+e.id+' ':'')+(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.name||'').trim().replace(/\\s+/g,' ').slice(0,50)})}return o}"""
# Des écrans profonds, atteints par les boutons de l'appli : le hasard seul y arrive rarement
PORTES = ['Profil', 'Mes groupes', 'La Bande', 'Réglages', 'Tracer', 'Enregistrer', 'Choisir une course', 'Choisir une cascade', 'Choisir une voie', 'Aller à ski', 'Créer un groupe', 'Proposer une sortie', 'Donner mon avis', 'Importer', 'Nouveau dossier', 'Ma séance', 'Classement', 'Sorties']
ETAT = """()=>{const v=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.data;if(!/undefined|NaN|\\[object|\\bnull\\b|Infinity|Invalid Date/.test(s))continue;const p=n.parentElement;if(/SCRIPT|STYLE|TEXTAREA/.test(p.tagName)||!p.checkVisibility())continue;v.push('texte « '+s.trim().slice(0,120)+' » dans '+(p.closest('[id]')?.id||p.tagName))}
 for(const b of document.querySelectorAll('b,i'))if(b.textContent==='gras'||b.textContent==='Bande')v.push('texte pris pour du code dans '+(b.closest('[id]')?.id||'?'));
 if(document.documentElement.scrollWidth>innerWidth+1)v.push('page plus large que l’écran');return v}"""


def main():
    graine = int(sys.argv[1]) if len(sys.argv) > 1 else 1; gestes = int(next((a for a in sys.argv[2:] if a.isdigit()), 150)); theme = 'nuit' if 'nuit' in sys.argv else 'jour'
    pannes = 'pannes' in sys.argv; h2 = random.Random(graine)
    h = random.Random(graine); D = [decor(n) for n in (80, 81, 82, 59)]; R = [D[0]['rt4'], D[1]['rt3'], D[2]['rt3'], D[3]['rt2']]; H = D[0]['H']

    def route(r):
        u = r.request.url
        if pannes and h2.random() < .15:
            return h2.choice([lambda: r.abort(), lambda: r.fulfill(status=500, body='', headers=H), lambda: r.fulfill(body='<html>', headers=H), lambda: r.fulfill(json={}, headers=H), lambda: r.fulfill(json=[], headers=H)])()
        if '/donnees/' not in u:
            return D[0]['rt'](r)
        L = []
        for f in R:
            c = Copie(r); f(c)
            if c.k and c.k.get('status', 200) == 200: L.append(c.k)
        if not L:
            return r.fulfill(status=404, body='', headers=H)
        if u.split('?')[0].endswith('index.json'):
            m = {}
            for k in L: m.update({c: v for c, v in k['json'].items() if c not in m or (isinstance(v, dict) and v.get('cases'))})
            return r.fulfill(json=m, headers=H)
        r.fulfill(**L[0])

    class Muet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    os.chdir(RACINE); srv = ThreadingHTTPServer(('127.0.0.1', 0), Muet); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    acts = h.sample(['piste', 'ski', 'rando', 'trail', 'alpi', 'glace', 'escalade', 'route', 'gravel', 'vtt'], 4); fil = []; vus = {}; faits = {}
    garde = {'alpes.averti': '1', 'alpes.mes.ok': 'non', 'alpes.theme': theme, 'alpes.view': '[45.905,6.884,14]', 'zC': json.dumps(D[0]['D0']), 'zG': json.dumps(GROUPE),
             'zD': json.dumps({'points': {}, 'routes': {}, 'folders': {}, 'prefs': {'profil': {'acts': acts}}}), **({'zU': '1'} if h.random() < .7 else {})}
    print(f'tirage {graine}, {gestes} gestes, {theme}{", pannes" if pannes else ""}, activités {acts}, {"avec" if "zU" in garde else "sans"} compte')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': h.choice([360, 390, 412]), 'height': h.choice([640, 800, 915])}, has_touch=True, is_mobile=True, locale='fr-FR', timezone_id='Europe/Paris', service_workers='block', permissions=['geolocation'], geolocation={'latitude': 45.9055, 'longitude': 6.8842, 'accuracy': 8})
        pg = c.new_page(); pg.set_default_timeout(5000)

        def note(quoi):
            k = re.sub(r'\d+', '#', quoi)[:160]
            if k in vus: return
            vus[k] = 1; print(f'\n** {quoi}\n   gestes : ' + ' > '.join(fil[-9:]), flush=True)
            try: pg.screenshot(path=f'{SORTIE}/{graine}-{len(vus)}.png')
            except Exception: pass
        E = []; pg.on('pageerror', lambda e: E.append('erreur ' + str(e)[:200] + ' | ' + ' '.join(re.findall(r'/([\w.-]+(?:\.html|\.js)[^)\s]*)', e.stack or '')[:5])))
        pg.on('dialog', lambda d: d.dismiss()); c.on('page', lambda q: q.close() if q != pg else None)
        pg.add_init_script('if(!localStorage.__pret){localStorage.__pret=1;Object.assign(localStorage,%s)}' % json.dumps(garde))
        pg.add_init_script(decor(90)['MOCK'] + ';(()=>{const c0={...Cloud};try{(0,eval)(%s)}catch{}Object.assign(Cloud,c0)})()' % json.dumps(ajout(56)))
        pg.route(re.compile('^https'), route); u = f'http://localhost:{srv.server_port}/index.html'; pg.goto(u); pg.wait_for_timeout(2500)
        for _ in range(gestes):
            try:
                if not pg.url.startswith(u): fil.append('(rouvrir)'); c.set_offline(False); pg.goto(u); pg.wait_for_timeout(1500)
                if h.random() < .06:
                    m = h.choice(PORTES); e = pg.evaluate("m=>{const L=[...document.querySelectorAll('button,summary,label,[role=button]')].filter(e=>(e.innerText+' '+(e.getAttribute('aria-label')||'')).includes(m)&&e.checkVisibility());if(!L.length)return false;L[0].scrollIntoView({block:'center'});return true}", m)
                    if e:
                        pg.wait_for_timeout(200); L = [x for x in pg.evaluate(CIBLES) if m in x['n']]
                        if L: fil.append(L[0]['n']); faits[L[0]['n']] = faits.get(L[0]['n'], 0) + 1; pg.touchscreen.tap(L[0]['x'], L[0]['y']); pg.wait_for_timeout(500)
                L = pg.evaluate(CIBLES); q = h.random(); W, V = pg.viewport_size['width'], pg.viewport_size['height']
                if q < .74 and L:
                    cle = [re.sub(r'\d+', '', e['n'] or e['t']) for e in L]; i = h.choices(range(len(L)), [(1 + faits.get(k, 0)) ** -1.5 for k in cle])[0]; e = L[i]; faits[cle[i]] = faits.get(cle[i], 0) + 1; fil.append(e['n'] or e['t'])  # de préférence ce qui a peu servi
                    if e['k'] == 'file': continue
                    pg.touchscreen.tap(e['x'], e['y'])
                    if h.random() < .08: fil.append('(double)'); pg.touchscreen.tap(e['x'], e['y'])
                    if e['t'] == 'TEXTAREA' or e['t'] == 'INPUT' and e['k'] in ('text', 'search', 'number', 'tel', 'email', ''):
                        t = h.choice(TEXTES); fil.append(f'écrire « {t[:12]} »'); pg.keyboard.press('Control+A'); pg.keyboard.type(t)
                        if h.random() < .5: pg.keyboard.press('Enter')
                elif q < .85: x, y = h.randint(20, W - 20), h.randint(80, V - 120); fil.append(f'écran {x},{y}'); pg.touchscreen.tap(x, y)
                elif q < .91: fil.append('retour'); pg.evaluate('history.back()')
                elif q < .95: x = W // 2; fil.append('glisser'); pg.mouse.move(x, V * .7); pg.mouse.down(); pg.mouse.move(x + h.randint(-60, 60), V * h.choice([.3, .95]), steps=5); pg.mouse.up()
                elif q < .97: fil.append('appui long'); pg.mouse.move(W / 2, V / 2.5); pg.mouse.down(); pg.wait_for_timeout(700); pg.mouse.up()
                elif q < .985: z = h.random() < .5; fil.append('sans réseau' if z else 'réseau'); c.set_offline(z); c.set_geolocation({'latitude': 45.9055 + h.random() / 200, 'longitude': 6.8842, 'accuracy': 8})
                else: fil.append('recharger'); c.set_offline(False); pg.reload(); pg.wait_for_timeout(1500)
                pg.wait_for_timeout(h.choice([30, 150, 500]))
                for v in pg.evaluate(ETAT): note(v)
            except Exception as x:
                m = str(x).split('\n')[0]
                if 'navigation' in m or 'Page.reload: Timeout' in m or 'destroyed' in m: pg.wait_for_timeout(800)
                else: note('geste impossible : ' + m)
            for e in E:
                if "'localStorage' property" not in e: note(e)  # retour depuis l'accueil : on quitte l'appli
            E.clear()
        b.close()
    if 'liste' in sys.argv: print('essayés : ' + ' | '.join(sorted(faits)))
    print(f'\ntirage {graine} : {len(vus)} problème(s) différent(s), {len(faits)} boutons et champs essayés')


if __name__ == '__main__':
    main()
