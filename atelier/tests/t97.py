# Vue 3D : l'échelle suit le premier plan quand on dézoome (1/25 000, 1/100 000, 1/250 000…) et reste la même jusqu'à l'horizon ; la carte à plat garde ses échelles
import os,re
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
V=[];three3=False
def rt3(r):
  u=r.request.url;m=re.search(r'LAYER=(?:GEOGRAPHICALGRIDSYSTEMS\.|IGNF_CARTES_)(MAPS|MAPS\.SCAN25TOUR|SCAN-REGIONAL|SCAN-1000)&.*TILEMATRIX=(\d+)',u) or re.search(r'pixelkarte-farbe(-pk\d+\.noscale)?/default/current/3857/(\d+)/',u)
  if m and 'essai=2' not in u:V.append((('fr ' if 'geopf' in u else 'ch ')+(m[1] or 'multi'),int(m[2])))
  # Une image du 1/100 000 manque sur quatre : pas de trou, le 1/25 000 prend la place
  if m and m[1]=='MAPS' and m[2]=='13' and re.search(r'TILEROW=\d*[02468]&TILECOL=\d*[02468]$',u) and three3:return r.abort()
  return rt(r)
def attend(f,n=40):
  while n and not f():pg.wait_for_timeout(250);n-=1
# Pour chaque zoom : nom affiché, cartes demandées
R={'fr':[(14,'IGN 1/25 000',{'MAPS.SCAN25TOUR'}),(13,'IGN 1/100 000',{'MAPS','MAPS.SCAN25TOUR'}),(12,'IGN 1/250 000',{'SCAN-REGIONAL'}),(11,'IGN 1/250 000',{'SCAN-REGIONAL'}),(10,'IGN 1/1 000 000',{'SCAN-1000'})],
 'ch':[(14,'swisstopo 1/25 000',{'-pk25.noscale'}),(13,'swisstopo 1/100 000',{'-pk100.noscale'}),(12,'swisstopo 1/200 000',{'-pk200.noscale'}),(11,'swisstopo 1/200 000',{'-pk200.noscale'}),(10,'swisstopo 1/500 000',{'-pk500.noscale'})]}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for lieu,la,lo in(('fr',45.53,6.4),('ch',46.75,8.2)):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True,locale='fr-FR',service_workers='block');pg=c.new_page();pg.set_default_timeout(20000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt3)
    pg.add_init_script(f"localStorage.setItem('alpes.mes.ok','non');if(!localStorage['alpes.view'])localStorage['alpes.view']='[{la},{lo},13]'");pg.goto(os.environ.get('PAGE','http://localhost:8124/index.html'));pg.wait_for_timeout(1500)
    info=lambda:pg.inner_text('#info');plat=info();egal(lieu+' à plat, zoom 13 : pas le 1/25 000','1/25 000' in plat,False);egal(lieu+' à plat : carte multi-échelles',{k for k,z in V if k[:2]==lieu and z==13},{'fr MAPS' if lieu=='fr' else 'ch multi'})
    pg.evaluate("document.getElementById('zi').click()");attend(lambda:'1/25 000' in info());pg.wait_for_timeout(800)
    for k,(z,nom,cartes) in enumerate(R[lieu]):
      three3=lieu=='fr';V.clear();pg.evaluate("i=>document.getElementById(i).click()",'zo' if k else 'td');pg.wait_for_timeout(3500 if k else 6000);attend(lambda:info()==nom);T=[(c[3:],n) for c,n in V if c[:2]==lieu]
      # Pendant le mouvement, l'ancienne échelle peut encore demander quelques images : on regarde à partir de la première de la nouvelle
      if k:T=T[next((i for i,(c,_) in enumerate(T) if c in cartes-{'MAPS.SCAN25TOUR'}),len(T)):]
      egal(f'{lieu} en 3D, zoom {z} : nom affiché',info(),nom);egal(f'{lieu} en 3D, zoom {z} : une seule échelle jusqu’à l’horizon',{c for c,_ in T}-cartes,set())
      if k!=3:egal(f'{lieu} en 3D, zoom {z} : la carte de cette échelle est lue',bool(T),True)
      # Le 1/100 000 n'existe qu'au zoom 13 : c'est lui qu'on réduit, jamais la carte multi-échelles d'un autre zoom ; le 1/25 000 ne sert qu'au fond
      if nom=='IGN 1/100 000':egal('fr en 3D : 1/100 000 pris au bon zoom',{n for c,n in T if c=='MAPS'},{13});egal('fr en 3D : 1/25 000 au fond, ou à la place d’une image manquante',12 in {n for c,n in T if c!='MAPS'} and all(n<13 for c,n in T if c!='MAPS'),True)
    V.clear()
    for z,nom,_ in R[lieu][3::-1]:pg.evaluate("document.getElementById('zi').click()");attend(lambda:info()==nom);pg.wait_for_timeout(1000)
    egal(lieu+' en 3D : 1/25 000 en se rapprochant',info(),R[lieu][0][1])
    pg.evaluate("document.getElementById('zo').click()");pg.wait_for_timeout(900);pg.click('#td');pg.wait_for_timeout(1500);egal(lieu+' retour à plat : nom',info(),plat);egal(lieu+' retour à plat : carte',pg.evaluate("[...document.querySelectorAll('#map .leaflet-nat-pane img')].some(i=>/SCAN25TOUR|pk\\d|SCAN-/.test(i.src))"),False);egal(lieu+' retour à plat : carte posée',pg.evaluate("document.querySelectorAll('#map .leaflet-nat-pane img').length>0"),True);c.close()
  print('errors',er)
