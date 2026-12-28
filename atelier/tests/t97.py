# Vue 3D : la carte garde le même dessin du premier plan à l'horizon (1/25 000 partout), la carte à plat garde ses échelles
import os,re
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
V=[]
def rt3(r):
  u=r.request.url;m=re.search(r'LAYER=GEOGRAPHICALGRIDSYSTEMS\.MAPS(\.SCAN25TOUR)?&.*TILEMATRIX=(\d+)',u) or re.search(r'pixelkarte-farbe(-pk25\.noscale)?/default/current/3857/(\d+)/',u)
  if m:V.append((('fr' if 'geopf' in u else 'ch')+(' 25' if m[1] else ' multi'),int(m[2])))
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for lieu,la,lo,nom in(('fr',45.53,6.65,'IGN'),('ch',46.55,7.6,'swisstopo')):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True,locale='fr-FR',service_workers='block');pg=c.new_page();pg.set_default_timeout(20000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt3)
    pg.add_init_script(f"localStorage.setItem('alpes.mes.ok','non');if(!localStorage['alpes.view'])localStorage['alpes.view']='[{la},{lo},13]'");pg.goto(os.environ.get('PAGE','http://localhost:8124/index.html'));pg.wait_for_timeout(1500)
    info=lambda:pg.inner_text('#info');plat=info();egal(lieu+' à plat, zoom 13 : pas le 1/25 000','1/25 000' in plat,False);egal(lieu+' à plat : carte multi-échelles',{k for k,z in V if k[:2]==lieu and z==13},{lieu+' multi'})
    V.clear();pg.click('#td');pg.wait_for_timeout(7000);T=[(k,z) for k,z in V if k[:2]==lieu]
    egal(lieu+' en 3D : plusieurs niveaux jusqu’à l’horizon',len({z for _,z in T})>1,True);egal(lieu+' en 3D : 1/25 000 partout',{k for k,_ in T},{lieu+' 25'});egal(lieu+' en 3D : nom affiché',info(),nom+' 1/25 000')
    pg.click('#td');pg.wait_for_timeout(1500);egal(lieu+' retour à plat : nom',info(),plat);egal(lieu+' retour à plat : carte',pg.evaluate("[...document.querySelectorAll('#map .leaflet-nat-pane img')].some(i=>/SCAN25TOUR|pk25/.test(i.src))"),False);egal(lieu+' retour à plat : carte posée',pg.evaluate("document.querySelectorAll('#map .leaflet-nat-pane img').length>0"),True);c.close()
  print('errors',er)
