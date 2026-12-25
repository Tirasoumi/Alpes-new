# Personnaliser un groupe : photo, description, activités ; qui peut le faire, qui le voit. La base est factice ; les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t62.py')).read().split('\nwith sync_playwright')[0])
MOCK+="""
(()=>{const J=()=>JSON.parse(localStorage.zG),B=a=>a?new Uint8Array(a):null;let lus=0;window.__lus=()=>lus;
Object.assign(window.Cloud,{photoGroupe:async(g,v)=>{const x=JSON.parse(localStorage.zP||'{}')[g];if(!v)return localStorage.zVu&&x?B(x.b):null;lus++;localStorage.zVu='1';return x&&x.v===v?B(x.b):null},
personnaliser:async(G,de,ac,p)=>{if(localStorage.zNon)throw{code:'permission-denied'};const d=J(),g=d.G[G.id];g.de=de;g.ac=ac;if(p!==undefined){g.ph=p?(g.ph||0)+1:0;localStorage.zP=JSON.stringify(p?{[G.id]:{v:g.ph,b:[...p]}}:{})}localStorage.zG=JSON.stringify(d);window.__ecoutes?.forEach(f=>f())}})})();
"""
def paysage():
  a=np.zeros((900,1600,3));y=np.arange(900)[:,None];x=np.arange(1600)[None];a[:]=(150,190,225);m=y>330+160*np.abs(np.sin(x/210))+40*np.sin(x/47);a[np.broadcast_to(m,(900,1600))]=(235,240,246);m=y>640+60*np.sin(x/300);a[np.broadcast_to(m,(900,1600))]=(60,95,75);q=io.BytesIO();Image.fromarray(a.astype('uint8')).save(q,'JPEG');return q.getvalue()
PH={'name':'groupe.jpg','mimeType':'image/jpeg','buffer':paysage()}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;");pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    GG={'G':{'g0':{'nom':'Les Rouleurs','u':'u','code':'ABCDEFGH23','sj':[],'vit':True,'pr':'tous','m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS[:5])}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0},'m1':{'pseudo':'Nico','regl':1,'n':0}},'ph':{}}
    pg.evaluate("([t,g])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",[TH,GG]);pg.reload();pg.wait_for_timeout(1500)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t79-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText");gr=lambda:pg.evaluate("JSON.parse(localStorage.zG).G.g0")
    def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button,#gd .chx,#gd textarea')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
    def mes():pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(400)
    mes();egal('sans photo : une icône',pg.locator('.mng .tu img').count(),0);bt('Les Rouleurs').click();pg.wait_for_timeout(500);egal('montagnes',[pg.locator('.bng svg').count(),pg.locator('.bng img').count(),pg.locator('.apr').count()],[1,0,0])
    bt('Personnaliser le groupe').click();pg.wait_for_timeout(200);dit('page',gd(),'Seuls les membres la voient','Choisir une photo','Description');zones('personnaliser');ph('vide')
    pg.evaluate("window.FiltrePhotos={juger:async()=>({porno:.9,dessinX:0,sexy:0})}");pg.set_input_files('#grp',PH);pg.wait_for_timeout(900);dit('photo refusée',gd(),'Photo refusée');egal('rien de posé',pg.locator('.phg img').count(),0)
    pg.evaluate("window.FiltrePhotos={juger:async()=>({porno:0,dessinX:0,sexy:0})}");pg.set_input_files('#grp',PH);pg.wait_for_selector('.phg img');pg.fill('#grb','On roule le dimanche matin, à un rythme tranquille.\nCafé au retour.\n\n\n\n');bt('Vélo de route').click();bt('Gravel').click();egal('choisies',pg.locator('.ga [aria-pressed=true]').count(),2);zones('rempli');pg.evaluate('gd.scrollTop=0');ph('rempli');pg.evaluate('gd.scrollTop=500');ph('rempli-bas')
    pg.fill('#grb','Bande de connards');bt('Enregistrer').click();pg.wait_for_timeout(200);dit('gros mot',gd(),'pas permis dans une description');pg.fill('#grb','On roule le dimanche matin, à un rythme tranquille.\nCafé au retour.\n\n\n\n')
    pg.evaluate("localStorage.zNon='1'");bt('Enregistrer').click();pg.wait_for_timeout(300);dit('refus dit',msg(),'Refusé');pg.evaluate("localStorage.removeItem('zNon')");bt('Enregistrer').click();pg.wait_for_timeout(700)
    g=gr();egal('enregistré',[g['de'],g['ac'],g['ph']],['On roule le dimanche matin, à un rythme tranquille.\nCafé au retour.',['route','gravel'],1]);T=Image.open(io.BytesIO(bytes(pg.evaluate("JSON.parse(localStorage.zP).g0.b"))));egal('photo réduite',[T.size,len(T.getexif())],[(960,432),0]);egal('poids',pg.evaluate("JSON.parse(localStorage.zP).g0.b.length")<=145000,True)
    dit('sur la page',gd(),'On roule le dimanche matin','Café au retour','Vélo de route','Gravel');pg.wait_for_selector('.bng img');egal('photo à la place des montagnes',pg.locator('.bng svg').count(),0);pg.evaluate('gd.scrollTop=0;msg.hidden=true');zones('groupe');ph('groupe')
    pg.evaluate("__ecoutes.forEach(f=>f())");pg.wait_for_timeout(300);egal('lue une seule fois',pg.evaluate('__lus()'),1)
    bt('Proposer une sortie').click();egal('ses activités d’abord',pg.evaluate("[...document.querySelectorAll('.ga button')].slice(0,3).map(e=>e.textContent)"),['Vélo de route','Gravel','Ski de piste']);pg.click('#gdx');pg.wait_for_timeout(200)
    # Un simple membre voit tout, ne change rien ; la liste montre la photo
    pg.evaluate("localStorage.zMoi='m1'");pg.goto('http://localhost:8124/index.html?m1');pg.wait_for_timeout(1500);mes();egal('photo dans la liste',pg.locator('.mng .tu img').count(),1);ph('liste');bt('Les Rouleurs').click();pg.wait_for_timeout(600);dit('membre',gd(),'On roule le dimanche');egal('ne personnalise pas',[bt('Personnaliser le groupe').count(),pg.locator('.bng img').count()],[0,1])
    # Changer sans toucher à la photo, puis l'enlever
    pg.evaluate("localStorage.zMoi='u'");pg.goto('http://localhost:8124/index.html?u');pg.wait_for_timeout(1500);mes();bt('Les Rouleurs').click();pg.wait_for_timeout(600);bt('Personnaliser').click();pg.wait_for_timeout(200);egal('repris',[pg.input_value('#grb')[:8],pg.locator('.phg img').count(),pg.locator('.ga [aria-pressed=true]').count()],['On roule',1,2])
    pg.fill('#grb','');bt('Gravel').click();bt('Enregistrer').click();pg.wait_for_timeout(500);egal('photo gardée',[gr()['ph'],gr()['de'],gr()['ac']],[1,'',['route']]);bt('Personnaliser').click();bt('Enlever la photo').click();dit('enlevée',gd(),'Choisir une photo');bt('Enregistrer').click();pg.wait_for_timeout(500);egal('montagnes de retour',[gr()['ph'],pg.locator('.bng svg').count()],[0,1])
    # Revenir pendant l'examen : l'écran rouvert reçoit la photo
    bt('Personnaliser').click();pg.evaluate("window.FiltrePhotos={juger:()=>new Promise(k=>{window.__fin=()=>k({porno:0,dessinX:0,sexy:0})})}");pg.set_input_files('#grp',PH);pg.wait_for_function('!!window.__fin');dit('examen',gd(),'Examen…');pg.click('#gdx');pg.wait_for_timeout(200);bt('Personnaliser').click();pg.evaluate('__fin()');pg.wait_for_selector('.phg img');egal('enregistrer possible',bt('Enregistrer').is_disabled(),False);bt('Enregistrer').click();pg.wait_for_timeout(500);egal('photo posée',gr()['ph'],1)
    # Photo pas encore reçue en ouvrant l'écran : elle s'affiche dès qu'elle arrive
    pg.add_init_script("(()=>{const f=Cloud.photoGroupe;Cloud.photoGroupe=async(g,v)=>{if(v)await new Promise(k=>setTimeout(k,2500));return f(g,v)}})()");pg.reload();pg.wait_for_timeout(1500);mes();bt('Les Rouleurs').click();pg.wait_for_timeout(500);bt('Personnaliser').click();pg.wait_for_selector('.phg img');dit('arrivée plus tard',gd(),'Changer la photo');pg.click('#gdx');pg.wait_for_timeout(200)
    # Abandonner ne garde rien
    bt('Personnaliser').click();pg.fill('#grb','Essai');pg.click('#gdx');pg.wait_for_timeout(200);egal('abandon',gr()['de'],'');c.close()
  print('errors',er)
