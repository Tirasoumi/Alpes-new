# Parapente : décollages sur la carte, idées de hike & fly, fiche, speed riding, monter à pied, enregistrement qui ne compte pas le vol, profil ; copie absente ou en panne
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json
AT=[['Le Pré',[45.898,6.872],1010,1400,'Fermé pendant les foins.']]
VO=[{'i':'f985','s':'f','n':'Crêt <b>x</b> du Loup','v':'La Clusaz','m':[45.905,6.884],'a':1830,'o':'N,NO','od':'S,SO','sr':1,'r':'Interdit du 1er novembre au 30 avril.','ac':'Par le télésiège.','c':77,'w':'Câble à gauche.','hk':'Par le sentier du Loup.','pk':20,'nv':4,'at':AT,'mo':820,'hf':1},
 {'i':'c12','s':'c','n':'Pointe Haute','m':[45.912,6.876],'a':2400,'o':'E,SE,S,SO','c':12,'q':'2','d':'Pente herbeuse.','at':AT,'mo':1390,'hf':1},
 {'i':'p50','s':'p','n':'Sans rien','m':[45.899,6.894],'a':1500},
 {'i':'f987','s':'f','n':'Le Lac','m':[45.8985,6.878],'x':1,'r':'Arrêté municipal.'}]
CAS={'v':'oui'}
def rt2(r):
  u=r.request.url
  if '/donnees/' in u:
    if CAS['v']=='panne':return r.fulfill(status=404,body='',headers=H)
    if u.endswith('index.json'):return r.fulfill(json={'format':1,**({'vol':{'date':'2026-12-24','cases':['13/91']}} if CAS['v']=='oui' else {})},headers=H)
    if CAS['v']=='sans' and 'vol/' in u:er.append('lu en ligne : '+u)
    if 'vol/13-91' in u:return r.fulfill(json=VO,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2,timezone_id='Europe/Paris',locale='fr-FR',geolocation={'latitude':45.9,'longitude':6.87},permissions=['geolocation']);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.route('**/index.html',lambda r:r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('const map=L.map(','const map=window.carte=L.map(',1).replace('const analyser=async(P,act)','const analyser=window.essai=async(P,act)',1).replace('Promise.race([alts(P),','Promise.race([(window.sol||alts)(P),',1),content_type='text/html'))
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t117-{TH}-{N[0]:02d}-{n}.png')
    def neuf(cas,acts=('para',),z=14):
      CAS['v']=cas;pg.goto('http://localhost:8124/version.json')
      pg.evaluate("([t,d,z,k])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']=`[45.905,6.884,${z}]`;localStorage.zU='1';localStorage.zD=d;localStorage['alpes.connus']=k}",[TH,json.dumps({'points':{},'routes':{},'folders':{},'prefs':{'profil':{'acts':list(acts),'maj':1}}}),z,json.dumps(list(acts))])
      pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(2500)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    def recharge():
      pg.reload();pg.wait_for_timeout(2500)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));gd=lambda:net(pg.inner_text('#gd'));msg=lambda:net(pg.inner_text('#msg'));G=lambda t:pg.locator('#gdb button',has_text=re.compile('^'+re.escape(t).replace('\\ ',r'\s')+'$'))
    MK=lambda:[net(x) for x in pg.evaluate("[...document.querySelectorAll('.vol1')].map(e=>e.getAttribute('aria-label')).sort()")];rep=lambda t:(pg.evaluate("carte.setView([45.905,6.884],14,{animate:false})"),pg.wait_for_timeout(500),pg.locator(f'.vol1[aria-label^="{t}"]'))[2]
    def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd:not([hidden]) :is(button,input),#kl:not([hidden]) :is(button,.lk)')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent||e.id)"),[]);egal('déborde : '+n,pg.evaluate("[gd.scrollWidth-gd.clientWidth,kl.scrollWidth-kl.clientWidth]"),[0,0])
    # Ajoutée depuis le menu
    neuf('oui',('ski',));pg.click('#apl');pg.click('#acl [data-autre]');pg.click('#acl [data-n=para]');pg.wait_for_timeout(300);egal('ajoutée au profil',pg.evaluate("JSON.parse(localStorage.zD).prefs.profil.acts"),['ski','para']);dit('nom',pg.inner_text('#acl'),'Parapente');ph('menu')
    # Carte
    neuf('oui');egal('repères',MK(),['Crêt <b>x</b> du Loup, décollage, 820 m à monter à pied, speed riding','Le Lac, décollage interdit','Pointe Haute, décollage, 1 390 m à monter à pied','Sans rien, décollage']);dit('étiquettes',net(' '.join(pg.locator('.vol1').all_inner_texts())),'+820 m','+1 390 m','Interdit');dit('bouton',pg.inner_text('#cc'),'Idées de hike & fly');dit('sources',pg.inner_text('.leaflet-control-attribution'),'FFVL','ParaglidingEarth');ph('carte')
    # Idées
    pg.locator('#cc [data-c=para]').click();pg.wait_for_timeout(500);dit('idées',gd(),'Monte à pied, redescends en volant','Crêt <b>x</b> du Loup','+820 m','Pointe Haute','Voir les 3 décollages');egal('interdit jamais proposé','Le Lac' in gd() or 'Sans rien' in gd(),False);zones('idées');ph('idees');pg.evaluate("document.querySelector('#gdb .tg').scrollIntoView({block:'center'})");ph('choix')
    G('1 000 m').click();egal('idées filtrées','Pointe Haute' in gd(),False);dit('manque dit',gd(),'1 décollage ne dit pas tout','Voir le décollage');G('Toutes').click();G('E').click();egal('vent',['Crêt' in gd(),'Pointe Haute' in gd()],[False,True]);G('E').click();G('Speed riding').click();dit('speed',gd(),'Voir le décollage de la zone');pg.locator('#gdb .bt').first.click();pg.wait_for_timeout(400);egal('speed riding sur la carte',[x[:4] for x in MK()],['Crêt']);dit('résumé',pg.inner_text('#cc'),'Décollages : Speed riding')
    recharge();egal('choix gardé',len(MK()),1);pg.locator('#cc [data-c=para]').click();G('Tout effacer').click();pg.locator('#gdb .idh button',has_text='Pointe Haute').click();pg.wait_for_timeout(700)
    # Fiches
    dit('fiche depuis une idée',kl(),'Pointe Haute','2 400 m','+1 390 m','4 secteurs','Vent favorable : E, SE, S, SO','Speed riding : inconnu.','Pente herbeuse.','CC BY-SA');pg.click('#kl .cx');pg.wait_for_timeout(300);rep('Crêt');egal('tous revenus',len(MK()),4)
    rep('Crêt').click();pg.wait_for_timeout(500);dit('fiche',kl(),'Crêt <b>x</b> du Loup','site FFVL','1 830 m','+820 m','N, NO','Monter à pied','Restrictions','Interdit du 1er novembre','À éviter : S, SO.','Speed riding déclaré.','Câble à gauche.','Par le sentier du Loup.','À 20 min à pied du parking.','IPPI 4','Le Pré, 1 010 m','Fermé pendant les foins.','L’appli ne sait pas si ça vole.','Fédération française de vol libre');egal('liens',pg.evaluate("[...document.querySelectorAll('#kl a')].map(a=>a.href)"),['https://federation.ffvl.fr/terrain/985','https://www.camptocamp.org/waypoints/77']);zones('fiche');ph('fiche');pg.evaluate("kl.scrollTop=420");ph('fiche-bas');pg.evaluate("kl.scrollTop=9999");ph('fiche-fin');pg.click('#kl .cx')
    rep('Le Lac').click();pg.wait_for_timeout(400);dit('interdit',kl(),'Décollage interdit','Ne vole pas ici.','Arrêté municipal.');egal('pas de montée','Monter' in kl(),False);ph('interdit');pg.click('#kl .cx')
    rep('Sans rien').click();pg.wait_for_timeout(400);dit('sans données',kl(),'Vent favorable inconnu','Aucun atterrissage répertorié','Speed riding : inconnu.');pg.click('#kl .cx')
    # Monter à pied : depuis l'atterrissage
    rep('Crêt').click();pg.wait_for_timeout(300);pg.locator('#kl .aj').click();pg.wait_for_timeout(400);dit('départs',kl(),'D’où pars-tu ?','Le Pré','820 m à monter','Depuis ma position','Choisir sur la carte');zones('départs');ph('departs')
    pg.locator('#kl .rs button',has_text='Le Pré').click();pg.wait_for_timeout(5000);r=json.loads(pg.evaluate("localStorage['alpes.route']"));egal('tracé vers le décollage',[r['act'],r['name'],len(r['wps']),len(r['segs'])],['para','Hike & fly, Crêt <b>x</b> du Loup',2,1]);egal('calculé',bool(r['segs'][0]['pts']),True);egal('repères cachés en traçant',MK(),[]);ph('trace');pg.click('#rx');pg.wait_for_timeout(400)
    # Bouton retour : départs, fiche, carte ; puis de la fiche ouverte par une idée à la page des idées
    neuf('oui');rep('Crêt').click();pg.wait_for_timeout(300);pg.locator('#kl .aj').click();pg.wait_for_timeout(300);pg.evaluate('retour()');pg.wait_for_timeout(300);dit('retour à la fiche',kl(),'Crêt <b>x</b> du Loup','1 830 m');pg.evaluate('retour()');egal('retour à la carte',pg.is_visible('#kl'),False)
    pg.locator('#cc [data-c=para]').click();pg.locator('#gdb .idh button',has_text='Pointe Haute').click();pg.wait_for_timeout(500);pg.evaluate('retour()');pg.wait_for_timeout(300);dit('retour aux idées',gd(),'Pointe Haute','Vent favorable');pg.evaluate('retour()');egal('carte',pg.is_visible('#gd'),False)
    # Départ touché sur la carte, puis abandon : le tracé suivant ne s'en souvient pas
    rep('Crêt').click();pg.wait_for_timeout(300);pg.locator('#kl .aj').click();pg.locator('#kl .rs button',has_text='Choisir sur la carte').click();pg.wait_for_timeout(300);dit('consigne',msg(),'Touche la carte là où tu pars');pg.mouse.click(120,300);pg.wait_for_timeout(4000);r=json.loads(pg.evaluate("localStorage['alpes.route']"));egal('départ choisi, arrivée connue',[len(r['wps']),abs(r['wps'][1][0]-45.905)<.01],[2,True]);pg.click('#rx');pg.wait_for_timeout(300)
    rep('Crêt').click();pg.wait_for_timeout(300);pg.locator('#kl .aj').click();pg.locator('#kl .rs button',has_text='Choisir sur la carte').click();pg.wait_for_timeout(300);pg.click('#rx');pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(300);pg.click('#rg [data-a=rando]');pg.click('#rn');pg.click('#rn');pg.wait_for_timeout(300);pg.mouse.click(120,300);pg.wait_for_timeout(500);egal('oublié',len(json.loads(pg.evaluate("localStorage['alpes.route']"))['wps']),1);pg.click('#rx')
    # Profil : mètres montés à pied
    neuf('oui');pg.evaluate("""()=>{const j=new Date().toLocaleDateString('sv'),d=JSON.parse(localStorage.zD);d.routes={a:{name:'Vol',act:'para',but:'temps',dossier:'',km:7,up:820,dn:0,maj:1,data:JSON.stringify({wps:[[45.9,6.88],[45.91,6.89]],segs:[{snap:false,pts:[[45.9,6.88,1010],[45.91,6.89,1830]]}]}),log:JSON.stringify([{id:'e',d:j,e:1,t:[]}])}};localStorage.zD=JSON.stringify(d)}""");recharge();pg.click('#fb');pg.wait_for_timeout(1700);dit('profil',net(pg.inner_text('#cou')),'Ta montée en hike & fly','820');ph('profil')
    # Montée à pied de 400 m, puis long vol : 200 m repris en ligne droite, 300 m repris en tournant sur place. Seule la montée à pied compte
    vol="async act=>{const P=[];let la=45.9,z=1000,t=0;const sol=[],pas=(n,v,w,air,rond)=>{for(let i=0;i<n;i++){t+=5;la+=(rond&&i%4>1?-1:1)*v*5/111195;z+=w*5;P.push([la,6.88,z,t,v]);sol.push(air?900:z)}};pas(400,.9,.2);pas(24,0,0);pas(30,10,-1,1);pas(40,10,1,1);pas(500,9,.12,1,1);pas(110,10,-1.2,1);window.sol=async()=>sol;P.t0=1;const g=(await essai(P,act)).g;return[g.u,g.hi,g.d]}"
    u=pg.evaluate(vol,'para');egal('seule la montée à pied compte',(380<=u[0]<=420 and u[1]<1450 and 1600<u[2]<2000) or u,True)
    # Un télésiège lent, 2,3 m/s à 12 m du sol, n'est pas une montée à pied
    lift=vol.replace('pas(400,.9,.2)','pas(200,2.3,.55);pas(100,.9,.2)');u=pg.evaluate(lift,'para');egal('télésiège lent',85<=u[0]<=115 or u,True)
    # Enregistrer : proposée
    neuf('oui');pg.click('#rt');pg.click('#mg');pg.wait_for_timeout(300);egal('proposée en premier',pg.evaluate("document.querySelector('#gdb .ga button').textContent"),'Parapente');pg.evaluate('window.retour()')
    # En 3D
    neuf('oui');pg.evaluate("document.querySelector('#td').click()");pg.wait_for_timeout(3500);egal('en 3D',len(MK())>0,True);ph('3d')
    # Copie sans parapente, puis en panne
    neuf('sans');egal('rien',MK(),[]);dit('dit',msg(),'pas encore dans l’appli');
    # APK d'essai : les décollages emportés dans l'appli servent tant que la copie en ligne ne les a pas
    pg.route('**/essai/**',lambda r:r.fulfill(json={'format':1,'vol':{'date':'2026-12-24','cases':['13/91']}} if 'index' in r.request.url else VO));pg.add_init_script("if(localStorage.essai)window.Native=new Proxy({},{get:(o,k)=>k==='then'?undefined:o[k]})")
    neuf('sans');pg.evaluate("localStorage.essai=1");recharge();egal('emportés dans l’appli',len(MK()),4);pg.evaluate("localStorage.removeItem('essai')");neuf('panne');dit('panne dite',msg(),'n’ont pas pu être lus');c.close()
  b.close()
print('errors',er)
