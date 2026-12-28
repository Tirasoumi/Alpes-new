# Corrections du deuxième essai complet (décembre 2026) : bulletin d'avalanche du massif de l'itinéraire, double appui sur « Pause » et « Reprendre », sortie supprimée pendant qu'on la lit, temps d'arrêt gardé quand l'appli se rouvre. La base et le GPS sont factices
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t103.py')).read().split('\nwith sync_playwright')[0])
MOCK+="window.Cloud.suivreTraces=(g,n)=>{setTimeout(()=>n(g==='g0'?[{id:'t0',nom:'Tour du voisin',act:'ski',km:3,up:900,dn:900,u:'m0',le:1}]:[]),30);return()=>{}};window.Cloud.lireDessin=async()=>localStorage.zTrace;window.Cloud.mesGroupesGeres=async()=>[];"
# Deux massifs voisins : le départ et le centre de la carte sont dans le premier, le sommet est dans le second
def carre(i,x0,x1):return {'type':'Feature','properties':{'id':i},'geometry':{'type':'Polygon','coordinates':[[[x0,45.7],[x1,45.7],[x1,46.1],[x0,46.1],[x0,45.7]]]}}
def rt5(r):
  u=r.request.url
  if 'FR_micro-regions' in u:return r.fulfill(json={'type':'FeatureCollection','features':[carre('FR-98',6.5,6.95),carre('FR-99',6.95,7.04)]},headers=H)
  if '_names/fr.json' in u:return r.fulfill(json={'FR-98':'Massif du départ','FR-99':'Massif du sommet'},headers=H)
  if 'avalanche.report' in u:return r.fulfill(json={'bulletins':[{'regions':[{'regionID':i}],'dangerRatings':[{'mainValue':v}],'validTime':{'startTime':'2026-12-26T00:00:00Z','endTime':'2027-01-05T00:00:00Z'}} for i,v in (('FR-98','low'),('FR-99','considerable'))]},headers=H)
  if 'terrarium' in u and PANNE:return r.abort()
  return rt2(r)
PANNE=[]
TRACE=lambda alt=True:json.dumps({'wps':[[45.905,6.884],[45.905,6.885]],'segs':[{'snap':False,'pts':[[45.905,6.884]+[1200]*alt,[45.906,6.96]+[2900]*alt,[45.905,6.885]+[1210]*alt]}]})
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0];W=(390,800) if TH=='jour' else (360,640)
    c=b.new_context(viewport={'width':W[0],'height':W[1]},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,27,9,0,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;"+GPS);pg.route(re.compile('^https'),rt5);pg.goto('http://localhost:8124/index.html')
    MB={'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS[:3])}}
    GG={'G':{'g0':{'nom':'Les Rouleurs','u':'m1','code':'ABCDEFGH23','sj':[],'tp':'perm','vit':True,'pr':'tous','m':MB}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
    def sortie(t,d,**k):return {'g':'g0','u':'m1','le':1,'maj':1,'et':'ok','rep':{'m1':'oui'},'act':'ski','d':d,'h':'09:00','t':t,'rv':'Parking','la':None,'lo':None,'pre':'','x':{},'tr':None,**k}
    SS={'s0':sortie('Col des amis','2026-12-28'),'s1':sortie('Avec tracé','2026-12-29',la=45.905,lo=6.884,tr={'nom':'Sommet','act':'ski','km':3,'up':1700,'dn':1690},T=TRACE()),'s2':sortie('Avec repère','2026-12-30',la=45.905,lo=6.97),'s3':sortie('Hier','2026-12-26')}
    info=json.dumps({'t':'Montée à ski de randonnée','a':[],'b':[],'l':[],'s':'Test'})
    IT={i:{'name':n,'act':'ski','but':'temps','dossier':'','km':3,'up':1700,'dn':1690,'maj':1,'data':d,'info':info} for i,n,d in (('a','Le sommet voisin',TRACE()),('b','Sans altitude',TRACE(False)),('d','En deux parties',json.dumps({'wps':[[45.905,6.884],[45.905,6.885]],'segs':[{'snap':False,'pts':[[45.905,6.884,1200],[45.905,6.885,1210]]}],'autres':[[[45.906,6.95,2500],[45.906,6.96,2900]]]})))}
    pg.evaluate("([t,g,i,s,z])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zS=JSON.stringify(s);localStorage.zTrace=z;localStorage['alpes.sorties.vues']=JSON.stringify({u:'u',g:{g0:9e15}});localStorage.zD=JSON.stringify({points:{},routes:i,folders:{},prefs:{profil:{acts:['ski']}}})}",[TH,GG,IT,SS,TRACE()]);pg.reload();pg.wait_for_timeout(1500)
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t113-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);gd=lambda:net(pg.inner_text('#gd'));bt=lambda t:pg.locator('#gdb button',has_text=t).last;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText")
    def bulletin(quoi,nom,non):pg.wait_for_timeout(700);t=gd();dit(quoi,t,'Risque d’avalanche',nom);egal(quoi+' : pas l’autre massif',non in t,False)
    # ----- Bulletin : le massif du sommet de l'itinéraire, où que soit la carte -----
    for n in ('Le sommet voisin','En deux parties','Sans altitude'):
      if n=='Sans altitude':PANNE.append(1)
      pg.click('#fb');pg.wait_for_timeout(300)
      if pg.is_visible('#pm button[data-r=sav]'):pg.click('#pm button[data-r=sav]')
      pg.locator('#fo .tabs button',has_text='Itinéraires').click();pg.wait_for_timeout(200);pg.locator('#fo .pt1',has_text=n).click();pg.wait_for_timeout(700);pg.evaluate("document.querySelector('#sq .lk').click()")
      if n!='Sans altitude':bulletin(n,'Massif du sommet','Massif du départ');dit('dit lequel',gd(),'point le plus haut de l’itinéraire','Risque marqué');ph('bulletin')
      else:pg.wait_for_timeout(700);dit('relief muet : le milieu, et on le dit',gd(),'Massif du milieu de l’itinéraire','n’a pas pu être trouvé');ph('milieu');PANNE.clear()
      pg.click('#gdx');pg.wait_for_timeout(300);pg.is_visible('#sc') and pg.click('#sc')
    pg.click('#fb');pg.wait_for_timeout(200);pg.is_visible('#prb') and pg.click('#prb');pg.locator('#pm button',has_text='Risque d’avalanche').click();bulletin('depuis le menu, le centre de la carte','Massif du départ','Massif du sommet');pg.click('#gdx')
    def groupe():
      if not pg.is_visible('#prof'):pg.click('#fb');pg.wait_for_timeout(200)
      pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Les Rouleurs').click();pg.wait_for_timeout(500)
    groupe();ouvre=lambda t:(pg.locator('.so1',has_text=t).click(),pg.wait_for_timeout(300));base=lambda js:(pg.evaluate("(()=>{const d=JSON.parse(localStorage.zS);"+js+";localStorage.zS=JSON.stringify(d);__maj()})()"),pg.wait_for_timeout(400))
    for t,nom,non in (('Avec tracé','Massif du sommet','Massif du départ'),('Avec repère','Massif du sommet','Massif du départ'),('Tour du voisin','Massif du sommet','Massif du départ')):
      ouvre(t);bt('Lire le bulletin').click();bulletin(t,nom,non);pg.click('#gdx');pg.wait_for_timeout(500);dit('retour',gd(),t);pg.click('#gdx');pg.wait_for_timeout(500)
    # Tracé illisible : le rendez-vous. Base muette : on n'attend pas sans fin
    base("d.s1.T='x'");ouvre('Avec tracé');bt('Lire le bulletin').click();pg.wait_for_timeout(700);dit('tracé illisible',gd(),'Massif du rendez-vous','n’a pas pu être lu');pg.click('#gdx');pg.wait_for_timeout(500);pg.click('#gdx');pg.wait_for_timeout(500);base('d.s1.T='+json.dumps(TRACE()))
    pg.reload();pg.wait_for_timeout(1500);groupe();pg.evaluate("void(Cloud.lireDessin=()=>new Promise(()=>{}))");ouvre('Tour du voisin');bt('Lire le bulletin').click();pg.wait_for_timeout(300);dit('on attend',gd(),'Lecture du bulletin');pg.clock.run_for(12500);pg.wait_for_timeout(300);dit('base muette : le lien officiel',gd(),'Bulletin indisponible','BERA Météo-France');pg.click('#gdx');pg.wait_for_timeout(500);pg.click('#gdx');pg.wait_for_timeout(500)
    ouvre('Col des amis');egal('sans lieu : ni bulletin au hasard',bt('Lire le bulletin').count(),0);ph('sans-lieu');bt('Choisir le massif').click();pg.wait_for_timeout(600);egal('la carte des massifs',[pg.is_visible('#gd'),pg.get_attribute('#bv','aria-pressed')],[False,'true'])
    # ----- Sortie annulée, puis supprimée par l'organisateur pendant qu'on la lit -----
    groupe();ouvre('Col des amis');dit('prévue',gd(),'Je viens');base("d.s0.et='non'");dit('annulée',gd(),'Sortie annulée');egal('on ne répond plus',pg.locator('.rep').count(),0)
    base("delete d.s0");t=gd();dit('supprimée, et dit',t,'Cette sortie a été supprimée');egal('plus rien à répondre',[pg.locator('.rep').count(),'Demain' in t],[0,False]);ph('supprimee');pg.click('#gdx');pg.wait_for_timeout(400)
    ouvre('Avec repère');base("delete d.s2");dit('supprimée sans être annulée',gd(),'Cette sortie a été supprimée');pg.click('#gdx');pg.wait_for_timeout(400)
    ouvre('Avec tracé');bt('Lire le bulletin').click();pg.wait_for_timeout(500);base("delete d.s1");pg.click('#gdx');pg.wait_for_timeout(700);dit('supprimée pendant qu’on lit le bulletin',gd(),'Cette sortie a été supprimée');pg.click('#gdx');pg.wait_for_timeout(400)
    bt('Voir les sorties passées').click();pg.wait_for_timeout(300);ouvre('Hier');base("d.s9={...d.s3,d:'2026-12-31',t:'Autre'}");dit('une sortie passée reste lisible',gd(),'Hier','Parking');pg.evaluate("document.querySelector('#gdc')?.click()");pg.reload();pg.wait_for_timeout(1500)
    # ----- Enregistrer : un double appui ne termine rien, et ne remet pas en pause -----
    t0=pg.evaluate('Date.now()');fix=lambda la,z=2000:pg.evaluate("([a,z])=>__fix(a,6.884,z,Date.now())",[la,z]);en=lambda:net(pg.inner_text('#en1'));sec=lambda t:sum(int(x)*60**i for i,x in enumerate(reversed(t.split(':'))))
    pg.click('#eb');pg.wait_for_timeout(200);pg.locator('#gdb .ga button',has_text='Raquettes').click();bt('Démarrer').click();pg.clock.run_for(2000)
    for i in range(30):fix(45.905+i*.0002);pg.clock.run_for(10000)
    def deux(s):r=pg.locator(s).bounding_box();x,y=r['x']+r['width']*.75,r['y']+r['height']/2;pg.touchscreen.tap(x,y);pg.clock.run_for(180);pg.touchscreen.tap(x,y);pg.wait_for_timeout(300)
    deux('#ep');egal('en pause, pas terminé',[pg.is_visible('#enr'),pg.inner_text('#ep'),pg.is_visible('#ef')],[True,'Reprendre',True]);ph('pause');pg.clock.run_for(1500);deux('#ep');egal('repris, pas en pause',[pg.inner_text('#ep'),pg.is_visible('#ef')],['Pause',False])
    # ----- Une heure à l'arrêt, puis l'appli se ferme et se rouvre : l'heure compte, dans le compteur et dans la sortie -----
    fix(45.911)
    for i in range(60):pg.clock.run_for(60000);fix(45.911+(i%2)*1e-5)
    avant=sec(en());pg.reload();pg.wait_for_timeout(1500);apres=sec(en());print('  compteur',avant,apres);egal('une heure à l’arrêt gardée',[avant>3800,0<=avant-apres<=75],[True,True]);ph('rouvert')
    # Le temps passé appli fermée, lui, n'est pas compté
    avant=sec(en());pg.goto('http://localhost:8124/version.json');pg.clock.run_for(1800000);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);egal('appli fermée, pas compté',abs(sec(en())-avant)<=75,True)
    pg.clock.run_for(2000)
    for i in range(10):fix(45.911+i*.0002);pg.clock.run_for(10000)
    fin=sec(en());pg.click('#ep');pg.clock.run_for(1500);pg.wait_for_timeout(200);pg.click('#ef')
    for _ in range(40):
      pg.wait_for_timeout(300);pg.clock.run_for(1000)
      if pg.is_visible('#gd'):break
    dit('« Terminer » termine',gd(),'Sortie enregistrée');g=pg.evaluate("Object.values(JSON.parse(localStorage.zD).routes).map(r=>r.gps).filter(Boolean).map(JSON.parse)[0]");print('  durée',fin,g and g['dur']);egal('durée de la sortie',abs(fin-g['dur'])<=180,True);ph('terminee');c.close()
  print('errors',er)
