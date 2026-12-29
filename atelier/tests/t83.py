# Mes pays : choisir les pays affichés, carte, satellite, 3D, recherche, emprise, messages hors des pays choisis
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');er=[];VU=[]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def rt2(r):
  u=r.request.url;VU.append(u)
  if 'geocoding-api' in u and 'countryCode=AT' in u:return r.fulfill(json={'results':[{'name':'Heiligenblut','latitude':47.04,'longitude':12.84,'admin1':'Carinthie','country':'Autriche','population':1000}]},headers=H)
  if 'geocoding-api' in u and 'countryCode=' not in u:return r.fulfill(json={'results':[{'name':'Heiligenblut','latitude':47.04,'longitude':12.84,'admin1':'Carinthie','country':'Autriche'},{'name':'Heiligenblut','latitude':10,'longitude':10,'country':'Nigeria'}]},headers=H)
  if 'photon' in u:return r.fulfill(json={'features':[{'geometry':{'coordinates':[12.6939,47.0745]},'properties':{'name':'Heiligen Spitze','country':'Autriche'}},{'geometry':{'coordinates':[11.58,48.14]},'properties':{'name':'Heiligen Munich','country':'Allemagne'}}]},headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,geolocation={'latitude':47.27,'longitude':11.39},permissions=['geolocation']);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",TH)
    def va(lat,lon,z,pays=None,fonds=None,ms=1200):
      pg.evaluate("([v,p,f])=>{localStorage['alpes.view']=JSON.stringify(v);if(p)localStorage['alpes.pays']=JSON.stringify(p);if(f)localStorage['alpes.fonds']=JSON.stringify(f)}",[[lat,lon,z],pays,fonds])
      VU.clear();pg.reload();pg.wait_for_timeout(700)
      if pg.is_visible('#wel'):pg.click('#wl')
      pg.wait_for_timeout(ms)
    info=lambda:pg.inner_text('#info')
    otm=lambda:any('opentopomap' in u for u in VU)
    # Au départ : France, Suisse, Italie, Espagne. L'Autriche se voit comme non choisie
    va(47.27,11.6,11);egal('Autriche pas choisie',info(),'Pays non choisi');egal('rien de chargé',otm(),False)
    va(41.9,12.5,12);egal('Rome',info(),'OpenTopoMap');va(40.4,-3.7,12);egal('Madrid',info(),'IGN Espagne');egal('Madrid, tuiles',[otm(),any('ign.es' in u for u in VU)],[False,True])
    va(37.7,15,12,fonds={'fr':'neige','ch':'neige','it':'neige','es':'sat','eu':'sat'});egal('hiver en Sicile : satellite d’été',info(),'Satellite Sentinel-2');egal('Sicile, pas de date',pg.is_visible('#nd'),False)
    va(45.9,6.87,13,fonds={'fr':'topo','ch':'topo','it':'topo','es':'topo'})
    egal('contours pas lus pour rien',[pg.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('europe.json')).length"),pg.evaluate("localStorage['alpes.contours']||''")],[0,''])
    # Ma position hors des pays choisis : l'appli propose de choisir
    pg.click('#me');pg.wait_for_timeout(900);egal('position hors des pays','hors des pays' in pg.inner_text('#msg'),True);pg.click('#msg button');pg.wait_for_timeout(300)
    egal('page Mes pays',[pg.inner_text('#prt'),pg.locator('#pyl input').count()>=42,pg.locator('#pyl input:checked').count()],['Mes pays',True,4]);pg.screenshot(path=f'{OUT}/t83-{TH}-pays.png')
    # Choisir l'Autriche, y aller
    VU.clear();pg.click('#pyl label:has-text("Autriche")');pg.wait_for_timeout(400);egal('message','Pays ajouté : Autriche' in pg.inner_text('#msg'),True);pg.screenshot(path=f'{OUT}/t83-{TH}-ajout.png');pg.click('#msg button');pg.wait_for_timeout(1500)
    egal('en Autriche',[info(),otm(),pg.evaluate("localStorage['alpes.pays']")],['OpenTopoMap',True,'["fr","ch","it","es","at"]']);pg.screenshot(path=f'{OUT}/t83-{TH}-autriche.png')
    # L'Autriche reste affichée à l'ouverture suivante, même si europe.json ne répond pas ; un autre pays demande alors du réseau
    pg.route('**/europe.json',lambda r:r.abort());va(47.27,11.6,11);egal('réouverte sans europe.json',info(),'OpenTopoMap')
    pg.click('#op');pg.click('#fcp');pg.click('#pyl label:has-text("Norvège")');pg.wait_for_timeout(500);egal('pays sans réseau',['pas pu se charger' in pg.inner_text('#msg'),pg.is_checked('[data-p=no]')],[True,False]);pg.unroute('**/europe.json');pg.click('#cb')
    pg.click('#op');pg.click('#fpl');pg.wait_for_timeout(300);egal('panneau',pg.locator('#fc h3:visible').all_inner_texts(),['France','Suisse','Italie','Espagne et Andorre','Autriche']);VU.clear();pg.click('[data-c=eu][data-f=sat]');pg.wait_for_timeout(900);egal('satellite',[info(),any('s2cloudless' in u for u in VU)],['Photo basemap.at',True]);pg.locator('#fcp').scroll_into_view_if_needed();pg.screenshot(path=f'{OUT}/t83-{TH}-fonds.png');pg.click('#fcp');egal('raccourci',pg.inner_text('#prt'),'Mes pays');pg.click('#cb')
    # Recherche : un lieu d'Autriche, mais pas d'un pays non choisi
    VU.clear();pg.fill('#q','heiligen');pg.keyboard.press('Enter');pg.wait_for_timeout(1200);t=pg.inner_text('#res');egal('recherche',['Heiligenblut' in t,'Heiligen Spitze' in t,'Munich' in t],[True,True,False]);pg.fill('#q','');pg.click('#qx')
    # À la frontière, chaque pays garde sa carte
    va(47.2,9.62,12,ms=1500);egal('frontière',[any('swisstopo.pixelkarte' in u for u in VU),any('s2cloudless' in u for u in VU)],[True,True]);pg.screenshot(path=f'{OUT}/t83-{TH}-frontiere.png')
    # 3D
    if TH=='jour':
      va(47.0745,12.6939,13);VU.clear();pg.click('#td');pg.wait_for_timeout(6000);egal('3D',[any('s2cloudless' in u for u in VU),any('terrarium' in u for u in VU)],[True,True]);pg.screenshot(path=f'{OUT}/t83-3d.png')
    # Retirer des pays : au moins un reste
    va(45.9,6.87,13,['fr','at']);pg.click('#op');pg.click('#fpl');egal('sections',pg.locator('#fc h3:visible').all_inner_texts(),['France','Autriche']);pg.click('#fcp');pg.click('#pyl label:has-text("Autriche")');pg.wait_for_timeout(200);pg.click('#pyl label:has-text("France")');pg.wait_for_timeout(200)
    egal('au moins un',['au moins un' in pg.inner_text('#msg'),pg.is_checked('[data-p=fr]'),pg.evaluate("localStorage['alpes.pays']")],[True,True,'["fr"]'])
    # Un seul pays, loin : l'appli s'ouvre dessus ; toute l'Europe d'un coup
    va(45.9,6.87,13,['no']);pg.wait_for_timeout(600);lat=float(pg.inner_text('#gps').split(',')[0]);egal('ouverte en Norvège',57<lat<72,True)
    va(50,10,4,['fr','ch','it','es','no','se','fi','pl','de','cz','at','hu','gr','gb','ie','is','pt','ro','bg','rs','hr','ua','by','dk','nl','be'],{'fr':'topo','ch':'topo','it':'topo','es':'topo','eu':'topo'},2500);pg.screenshot(path=f'{OUT}/t83-{TH}-europe.png');egal('zoom 4',pg.evaluate("JSON.parse(localStorage['alpes.view'])[2]"),4)
    pg.click('#fb');pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t83-{TH}-profil.png')
    # Avalanche et pistes : l'appli dit ce qu'elle ne sait pas
    va(49.2,20.1,11,['sk']);pg.click('#fb');pg.click('#pm button:has-text("avalanche")');pg.wait_for_timeout(900);egal('avalanche ailleurs','Aucun bulletin connu' in pg.inner_text('#gdb'),True)
    c.close()
  b.close()
print('errors',er)
