# Corrections après l'essai complet (décembre 2026) : réseau lent sans doublon, heure passée refusée, invitation gardée, message après un échec, double appui sur « Démarrer », descente à ski, suppression en deux touches, pentes gardées et légende. La base et le GPS sont factices
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t90.py')).read().split('\nwith sync_playwright')[0])
GPS="""(()=>{let cb=null,id=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(f){cb=f;return ++id},clearWatch(){cb=null},getCurrentPosition(){}}});window.__fix=(la,lo,z,t)=>cb&&cb({coords:{latitude:la,longitude:lo,altitude:z,accuracy:5,speed:10},timestamp:t})})();"""
# Une réponse de la base qui se fait attendre : localStorage.zLent, en millisecondes
LENT="(()=>{for(const k of['creerGroupe','ecrireSortie','quitter']){const f=Cloud[k];Cloud[k]=async(...a)=>{window.__envois=(window.__envois||0)+1;const n=+localStorage.zLent||0;if(n)await new Promise(r=>setTimeout(r,n));return f(...a)}}})();"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0]
    def ouvrir(h,prof=True,plus='',q=''):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,h,0,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;"+GPS+LENT);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
      MB={'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS[:3])}}
      GG={'G':{'g0':{'nom':'Les Rouleurs','u':'u','code':'ABCDEFGH23','sj':[],'tp':'perm','vit':True,'pr':'tous','m':MB},'g1':{'nom':'Invités','u':'m1','code':'ZZZZZZZZ22','sj':[],'tp':'perm','vit':True,'pr':'tous','m':{'m1':MB['m1']}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}} if prof else {},'ph':{}}
      def route(i,n,**k):return {'name':n,'act':'piste','but':'temps','dossier':'','km':1,'up':0,'dn':0,'maj':1,'data':json.dumps({'wps':[[45.9,6.88],[45.91,6.89]],'segs':[{'snap':False,'pts':[[45.9,6.88,2000],[45.905,6.885,1800],[45.91,6.89,1640]]}]}),**k}
      IT={'a':route('a','Journée à Bellecôte',gps=json.dumps({'d':21000,'dur':14400,'u':2600,'n':3900,'dr':3100,'ds':14200,'nb':6,'dd':700,'vm':61,'mov':7000,'lo':1800,'hi':2700,'t0':1}),log=json.dumps([{'id':'e','d':'2026-12-26','e':1,'t':[],'g':1}])),'b':route('b','Autre trace')}
      pg.evaluate("([t,g,i])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zS='{}';localStorage.zD=JSON.stringify({points:{},routes:i,folders:{},prefs:{profil:{acts:['piste']}}})}",[TH,GG,IT]);pg.goto('http://localhost:8124/index.html?'+q);pg.wait_for_timeout(1500);return c,pg
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t99-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText").replace('\xa0',' ');nS=lambda:pg.evaluate("Object.keys(JSON.parse(localStorage.zS)).length");nG=lambda:pg.evaluate("Object.keys(JSON.parse(localStorage.zG).G).length")
    lent=lambda n:pg.evaluate("n=>localStorage.zLent=n",str(n) if n else '')
    def mes():pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(500)
    # ----- Groupes, un soir à 19 h -----
    c,pg=ouvrir(18);mes();bt('Les Rouleurs').click();pg.wait_for_timeout(500);R=lambda t:pg.locator('#gdb',has=pg.locator('button')).evaluate("(e,t)=>[...e.querySelectorAll('button,h2')].findIndex(x=>x.textContent===t)",t)
    egal('la carte du groupe avant les sorties',R('Voir le groupe sur la carte')<R('Sorties à venir'),True);ph('groupe')
    bt('Proposer une sortie').click();pg.locator('.ga button',has_text='Ski de piste').click();egal('le soir, demain est proposé',[pg.input_value('#srd'),pg.input_value('#srh')],['2026-12-28','09:00'])
    pg.fill('#srrv','La gare');pg.fill('#srd','2026-12-27');bt('Proposer la sortie').click();pg.wait_for_timeout(200);dit('heure passée refusée',gd(),'Cette heure est déjà passée');egal('rien envoyé',nS(),0)
    # Réseau lent : douze secondes sans réponse, on appuie encore, une seule sortie ; le texte corrigé entre-temps est gardé
    pg.fill('#srd','2026-12-28');lent(20000);bt('Proposer la sortie').click();pg.clock.run_for(12500);pg.wait_for_timeout(200);dit('réseau lent',msg(),'très lent');pg.fill('#srrv','La gare routière');bt('Proposer la sortie').click();pg.clock.run_for(9000);pg.wait_for_timeout(200);pg.clock.run_for(21000);pg.wait_for_timeout(300)
    egal('une seule sortie',nS(),1);egal('avec la correction',pg.evaluate("Object.values(JSON.parse(localStorage.zS))[0].rv"),'La gare routière');dit('la sortie est ouverte',gd(),'Demain','La gare routière')
    # Même chose pour un groupe, sans appuyer deux fois : la réponse tardive ouvre le groupe
    pg.click('#gdx');pg.wait_for_timeout(200);pg.click('#gdx');pg.wait_for_timeout(400);bt('Créer un groupe').click();pg.fill('#grn','Tarentaise');bt('Permanent').click();n=nG();bt('Créer le groupe').click();pg.clock.run_for(12500);pg.wait_for_timeout(200);bt('Créer le groupe').click();pg.clock.run_for(9000);pg.wait_for_timeout(600);egal('un seul groupe',nG()-n,1);dit('ouvert',gd(),'Tarentaise');dit('dit',msg(),'Groupe créé')
    # Quitter sans réseau : on dit pourquoi rien ne s'est passé
    lent(0);pg.clock.run_for(1000);pg.click('#gdx');pg.wait_for_timeout(400);bt('Les Rouleurs').click();pg.wait_for_timeout(400);bt('Quitter le groupe').click();pg.context.set_offline(True);pg.wait_for_timeout(100);pg.locator('#gdb button',has_text='Quitter le groupe').last.click();pg.wait_for_timeout(300);dit('échec dit',msg(),'Il faut du réseau');pg.context.set_offline(False);c.close()
    # ----- Invitation reçue sans pseudo : fermer « Ton profil » ne la perd pas -----
    c,pg=ouvrir(9,prof=False,q='x#groupe=ZZZZZZZZ22');pg.wait_for_timeout(600);dit('profil demandé',gd(),'Ton profil');pg.click('#gdx');pg.wait_for_timeout(500);dit('on peut y revenir',msg(),'Il te manque un pseudo');ph('invitation');pg.locator('#msg button',has_text='Choisir mon pseudo').click();pg.wait_for_timeout(300);pg.fill('#ap','Lea_randos');pg.check('#ag');pg.check('#ak');bt('Créer mon profil').click();pg.wait_for_timeout(900);dit('l’invitation est toujours là',gd(),'Rejoindre un groupe','Invités');c.close()
    def liste():
      if not pg.is_visible('#prof'):pg.click('#fb');pg.wait_for_timeout(300)
      if pg.is_visible('#pm button[data-r=sav]'):pg.click('#pm button[data-r=sav]')
      pg.locator('#fo .tabs button',has_text='Itinéraires').click();pg.wait_for_timeout(200)
    # ----- Journée de ski : descente skiée, sans les remontées -----
    c,pg=ouvrir(9);pg.click('#fb');pg.wait_for_timeout(500);dit('accueil du profil',pg.inner_text('#prof').replace('\u202f',' ').replace('\xa0',' '),'3 100 m');liste();dit('liste des sauvegardes',pg.inner_text('#fo').replace('\u202f',' ').replace('\xa0',' '),'14,2 km · 3 100 m de descente');pg.locator('#fo .pt1',has_text='Journée à Bellecôte').click();pg.wait_for_timeout(700);si=pg.inner_text('#si').replace('\u202f',' ').replace('\xa0',' ').replace('\n',' ');dit('fiche de la journée',si,'14,2 km skiés','3 100 m de descente');egal('pas de montée',['montée' in si,'3 900' in pg.inner_text('#sv').replace('\u202f',' ')],[False,False]);ph('journee')
    # Une touche sur « Supprimer », puis une autre fiche : la deuxième fiche ne part pas du premier coup
    pg.evaluate("sd.click()");dit('à confirmer',pg.evaluate("sd.textContent"),'?')
    pg.click('#sc');liste();pg.locator('#fo .pt1',has_text='Autre trace').click();pg.wait_for_timeout(500);egal('remis à zéro',pg.evaluate("sd.textContent"),'Supprimer');pg.evaluate("sd.click()");pg.wait_for_timeout(200);egal('toujours là',pg.evaluate("Object.keys(JSON.parse(localStorage.zD).routes).length"),2);pg.click('#sc')
    # ----- Enregistrer : un double appui sur « Démarrer » n'arrête rien ; à ski, les mètres descendus -----
    pg.click('#eb');pg.wait_for_timeout(200);pg.locator('#gdb .ga button',has_text=re.compile('^Ski$')).click();bt('Démarrer').click();pg.click('#ep');pg.wait_for_timeout(200);egal('toujours en cours',pg.inner_text('#ep'),'Pause')
    t0=int(dt.datetime(2026,12,27,9,1,tzinfo=dt.timezone.utc).timestamp()*1000)
    pg.evaluate("t=>{for(let i=0;i<60;i++)__fix(45.905-i*.0006,6.884,2400-i*8,t+i*5000)}",t0);pg.clock.run_for(1500);pg.wait_for_timeout(300);e2=pg.inner_text('#en2').replace('\u202f',' ').replace('\xa0',' ');dit('mètres descendus',e2,'m descendus');egal('pas de D+','D+' in e2,False);z=int(re.search(r'· (\d+) m',e2)[1]);egal('environ 470 m',440<=z<=475,True);egal('altitude une seule fois',pg.inner_text('#en4'),'');ph('enregistrement-ski')
    pg.click('#ep');pg.wait_for_timeout(200);egal('pause volontaire',pg.inner_text('#ep'),'Reprendre');c.close()
    # ----- Pentes : gardées d'une ouverture à l'autre, avec leur légende -----
    c,pg=ouvrir(9);egal('éteintes au départ',pg.is_visible('#pgl'),False);pg.click('#op');pg.click('#sl');pg.wait_for_timeout(200);dit('légende du panneau',pg.inner_text('#pgs').replace('\xa0',' '),'30 à 35°','35 à 40°','40 à 45°','plus de 45°');ph('pentes-panneau');pg.click('#opx');pg.wait_for_timeout(300);egal('légende sur la carte',pg.is_visible('#pgl'),True);ph('pentes-carte')
    pg.reload();pg.wait_for_timeout(1500);egal('revenues, sans message',[pg.get_attribute('#sl','aria-pressed'),pg.is_visible('#pgl'),msg()],['true',True,'']);pg.click('#op');pg.click('#sl');pg.reload();pg.wait_for_timeout(1200);egal('éteintes et gardées éteintes',pg.get_attribute('#sl','aria-pressed'),'false');c.close()
    # ----- Réseau coupé puis revenu : la carte se remplit sans rien toucher -----
    c,pg=ouvrir(9);K=lambda:pg.evaluate("[...document.querySelectorAll('img.leaflet-tile')].filter(i=>i.complete&&i.naturalWidth).length");n0=K();egal('carte remplie',n0>5,True);coupe=[True];pg.route(re.compile('^https'),lambda r:r.abort() if coupe[0] else r.fallback());pg.reload();pg.wait_for_timeout(1500);egal('carte vide, et dit',[K(),'ne se chargent pas' in msg()],[0,True]);coupe[0]=False;pg.evaluate("dispatchEvent(new Event('online'))");pg.clock.run_for(500);pg.wait_for_timeout(1500);egal('carte revenue, message parti',[K()>5,msg()],[True,'']);c.close()
  print('errors',er)
