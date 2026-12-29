# Plan des pistes : ce que la station annonce fermé, fiche sans changer de zoom, aller au départ ou à l'arrivée, toucher large en 3D. Le décor est celui de t74
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'t74.py'),encoding='utf8').read().split('with sync_playwright() as p:')[0].replace("print('ok ' if a==b else 'NON',n,a if a!=b else '')","print('ok ' if a==b else 'NON',n,a if a!=b else '',flush=True)"))
import base64;PX=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation'],geolocation={'latitude':45.4999,'longitude':6.6802,'accuracy':8});pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.route(re.compile(r'terrarium/\d+/\d+/\d+'),lambda r:(lambda z,x,y:r.fulfill(body=relief(x,y,z),content_type='image/png',headers=H))(*map(int,re.search(r'terrarium/(\d+)/(\d+)/(\d+)',r.request.url).groups())));pg.route(re.compile('wmts|tile'),lambda r:r.fulfill(body=PX,content_type='image/png',headers=H) if 'terrarium' not in r.request.url and 'elevation' not in r.request.url and 'openfreemap' not in r.request.url else r.fallback());pg.goto('http://localhost:8123/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.4978,6.67,15]';localStorage['alpes.connus']='[\"piste\"]';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",TH)
    kl=lambda:pg.inner_text('#kl').replace('\u202f',' ').replace('\xa0',' ')
    def fini(det=True):
      pg.wait_for_function("!kl.hidden&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.wait_for_timeout(300)
      if det and pg.locator('.pps.apr').count():pg.locator('.act2 button').first.click();pg.wait_for_timeout(200)
      return kl()
    def ouvre(b_,det=True):
      M['b']=b_;pg.wait_for_timeout(700);pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.click('#kl .se .bt');pg.wait_for_function("!gui.hidden||!kl.hidden&&!kl.querySelector('.se')&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.is_visible('#gui') and pg.click('#gui .cx');return fini(det)
    gui=lambda:pg.inner_text('#gui').replace('\u202f',' ').replace('\xa0',' ');import math
    px=lambda a,o,z=15:(256*2**z*(o+180)/360,256*2**z*(1-math.asinh(math.tan(math.radians(a)))/math.pi)/2)
    def voir(b_,vue=(45.504,6.674)):
      M['b']=b_;pg.evaluate("v=>{localStorage['alpes.view']=JSON.stringify(v)}",[*vue,15]);pg.reload();pg.wait_for_timeout(1800);pg.clock.run_for(1000);pg.wait_for_timeout(500)
    noms=lambda:pg.evaluate("[...document.querySelectorAll('.spi.f b,.srm.f b')].map(e=>e.textContent).sort()")
    def touche(la,lo):
      x,y=px(la,lo);x0,y0=px(45.504,6.674);pg.mouse.click(195+x-x0,400+y-y0);pg.wait_for_selector('#kl .se');pg.wait_for_timeout(500);return kl()
    echelle=lambda:vue()[2];vue=lambda:pg.evaluate("JSON.parse(localStorage['alpes.view'])")
    # Ouvert : rien de barré. Fermé : nom barré, message, et la fiche le dit
    voir(bulletin());egal('tout ouvert : rien de barré',noms(),[])
    voir(bulletin(('ALPHA','RUBIS')));egal('remontée et piste fermées barrées',[x in noms() for x in('Alpha','Le Rubis')],[True,True]);pg.wait_for_timeout(300);[pg.clock.run_for(1000) or pg.wait_for_timeout(30) for i in range(20) if 'pointillé' not in pg.evaluate("document.querySelector('#msg').textContent")];dit('annoncé une fois',pg.inner_text('#msg'),'En pointillé : fermé d’après la station (La Plagne)');pg.screenshot(path=f'/tmp/essais/t109-plan-{TH}.png')
    voir(bulletin(('ALPHA','RUBIS')),(45.504,6.70));[pg.clock.run_for(1000) or pg.wait_for_timeout(30) for i in range(12)];egal('rien de fermé à l’écran : pas de message sur une station voisine',[pg.evaluate("[...document.querySelectorAll('.spi.f,.srm.f')].filter(e=>{const r=e.getBoundingClientRect();return r.right>0&&r.left<innerWidth}).length"),'pointillé' in pg.evaluate("document.querySelector('#msg').textContent")],[0,False]);voir(bulletin(('ALPHA','RUBIS')))
    dit('fiche : fermée',touche(45.504,6.68),'Fermée d’après la station');pg.click('#kl .cx')
    voir(None);egal('sans bulletin : rien de barré',noms(),[]);t=touche(45.504,6.672);egal('sans bulletin : pas d’état inventé','Ouverte' in t.replace('Ouverture','') or 'Fermée' in t,False);pg.click('#kl .cx')
    # La fiche ne change pas le zoom et garde l'endroit touché visible
    voir(bulletin());z=echelle();v0=vue();dit('fiche',touche(45.5075,6.67667),'Bleuet','Ouverte en partie','Voir toute la piste');egal('même zoom',echelle(),z);egal('carte immobile si l’endroit reste visible',max(abs(a-b) for a,b in zip(vue(),v0))<1e-4,True)
    pg.locator('#kl .lr',has_text='Voir toute').click();pg.wait_for_timeout(700);egal('piste entière au-dessus de la fiche',pg.evaluate("(()=>{const h=kl.getBoundingClientRect().top;return document.querySelectorAll('.spi:not(.pale)').length>0&&h>300})()"),True);pg.click('#kl .cx')
    # Aller en bas de la piste
    va=lambda la,lo:(c.set_geolocation({'latitude':la,'longitude':lo,'accuracy':8}),pg.clock.run_for(5000),pg.wait_for_timeout(200));va(45.4999,6.6802);voir(bulletin());touche(45.504,6.672);pg.locator('#kl .se .b2').click();pg.wait_for_selector('#gui',state='visible');va(45.49995,6.68);dit('à l’arrivée',gui(),'Prends','Télésiège Alpha','Puis Piste Bleuet');pg.click('#gui .cx');dit('nom de l’arrivée',kl(),'Bleuet, arrivée');
    pg.click('#kl .act2 .b2') if pg.locator('.pps.apr').count() else 0;pg.wait_for_timeout(300)
    pg.locator('#kl .lr',has_text='Exporter').click()
    with pg.expect_download() as dl:pg.locator('#gdb .apl button',has_text='Enregistrer le fichier').click()
    pg.click('#gdx')
    g=open(dl.value.path(),encoding='utf8').read();dit('GPX du trajet',g,'<trk>','Ski vers Piste Bleuet, arrivée','<ele>2');egal('GPX : du départ à l’arrivée',[g.count('<trkpt')>20,'lat="45.498' in g],[True,True])
    pg.click('#kl .cx')
    # En 3D, un doigt à 14 px du trait suffit
    voir(bulletin(('ALPHA',)),(45.504,6.672));pg.clock.resume();pg.click('#td');pg.wait_for_timeout(9000)
    for i in range(5):
      pg.mouse.click(209,400);pg.wait_for_timeout(4000)
      if pg.is_visible('#kl'):break
    pg.wait_for_selector('#kl .se',timeout=30000);dit('3D : touché à côté du trait',kl(),'Bleuet');pg.wait_for_timeout(5000);pg.screenshot(path=f'/tmp/essais/t109-3d-{TH}.png');c.close()
  b.close()
print('errors',er)
