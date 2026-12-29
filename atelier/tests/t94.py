# Suivi de l'appli : annonce, message quotidien, refus, chiffres de l'administrateur, avis et réponses. La base est factice ; les vraies règles sont essayées par mesures.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
MOCK=MOCK.replace("uid:'u'","uid:localStorage.getItem('zMoi')||'u'")+"""
(()=>{const L=k=>JSON.parse(localStorage.getItem(k)||'[]'),S=(k,v)=>localStorage.setItem(k,JSON.stringify(v)),moi=()=>localStorage.getItem('zU')?localStorage.getItem('zMoi')||'u':null;
Object.assign(window.Cloud,{profil:async()=>({pseudo:moi()==='modo'?'Thib':'Lea',regl:1,n:0}),maPhoto:async()=>null,changerFiche:async()=>{},mesGroupes:async()=>[],moderateur:async()=>{if(localStorage.getItem('zMuet'))throw{code:'unavailable'};return moi()==='modo'},contestations:async()=>[],
poserMesure:async(j,m)=>{if(localStorage.getItem('zPanne'))throw Error('panne');S('zM',[...L('zM'),[j,m]])},
lireMesures:async(de)=>{window.__de=de;if(localStorage.getItem('zPanne'))throw{code:'permission-denied'};return{J:JSON.parse(localStorage.getItem('zJ')||'{}'),plein:false}},
donnerAvis:async(a,v)=>{if(localStorage.getItem('zPanne'))throw Error('panne');S('zA',[{id:moi()+'_'+L('zA').length,u:moi(),a,...v,le:Date.now(),et:'lire',r:''},...L('zA')])},mesAvis:async()=>L('zA').filter(a=>a.u===moi()),oterAvis:async i=>S('zA',L('zA').filter(a=>a.id!==i)),
nbComptes:async()=>{if(localStorage.getItem('zCpt'))throw{code:'permission-denied'};return 23},avisRecus:async()=>L('zA'),avisALire:async()=>L('zA').filter(a=>a.et==='lire').length,traiterAvis:async(i,v)=>S('zA',L('zA').map(a=>a.id===i?{...a,...v}:a))})})();
"""
er=[];OUT=os.environ.get('OUT','/tmp/essais')
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def dit(n,ou,*mots):
  m=[x for x in mots if x not in ou];print(('ok   ' if not m else 'NON  ')+n,m or '')
  if m:er.append(f'{n} : manque {m}')
# 30 jours : 3 fidèles Android chaque jour, 1 appareil du site le samedi et le dimanche. Le premier jour, tous sont nouveaux
J={};der=None
for i in range(29,-1,-1):
  d=datetime.date.today()-datetime.timedelta(days=i);g={'a-1':3} if i==29 else {'a1':3}
  if d.weekday()>4:g['w-1' if der is None else 'w'+str((d-der).days)]=1;der=d
  s={'n':3,'v':2} if i in(29,20) else {'v':3}
  if i==18:s['s11']=2
  if i==12:s['s8']=1
  if i==20:s['pas']=2
  n=sum(g.values());J[d.isoformat()]={'g':g,'v':{'a79':3} if i>2 else {'a80':2,'a79':1},'f':{'ref':2,'3d':1} if i<29 else {},'a':{'ski':2} if i<29 else {},'c':{'iti':1,'gro':1} if i==4 else {},'s':s,'x':{'a79':2} if i==9 else {'a80':1} if i==1 else {}}
def gestes(pg):
  # De vrais gestes du doigt : faire défiler sur le graphique ne choisit rien, glisser de côté choisit, le retour enlève
  st=lambda:pg.inner_text('#gdb [role=status]');haut=lambda:pg.evaluate('gd.scrollTop');retour=lambda:pg.evaluate('retour()');c=pg.context.new_cdp_session(pg)
  def doigt(x0,y0,x1,y1):
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
    for i in range(1,13):c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/12,'y':y0+(y1-y0)*i/12}]});pg.wait_for_timeout(16)
    c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(250)
  egal('retour enlève la colonne',(retour(),st().startswith('Le plus fort'),pg.is_visible('#gd'),pg.locator('#gdb .fig rect').count()),(True,True,True,0))
  B=pg.locator('#gdb .fig').bounding_box();x,y=B['x']+B['width']/2,B['y']+B['height']/2;h=haut();doigt(x,y,x+25,y-150);egal('défiler sur le graphique',(haut()>h+60,st().startswith('Le plus fort')),(True,True));pg.evaluate('h=>gd.scrollTop=h',h);pg.wait_for_timeout(200)
  B=pg.locator('#gdb .fig').bounding_box();y=B['y']+B['height']/2;doigt(x,y,x+90,y+4);a=st();egal('glisser de côté',('appareil' in a and not a.startswith('Le plus fort'),haut()),(True,h))
  pg.touchscreen.tap(x,y);pg.wait_for_timeout(100);t=st();egal('un appui choisit',t not in('',a) and not t.startswith('Le plus fort'),True);pg.touchscreen.tap(x,y);pg.wait_for_timeout(100);egal('un second appui enlève',st().startswith('Le plus fort'),True)
  # Tirer vers le bas : les chiffres sont relus, la période reste choisie ; une panne garde les anciens
  gb=lambda:pg.evaluate("+document.querySelector('#gdb .gb b').textContent");pg.evaluate("gd.scrollTop=0;localStorage.zJ0=localStorage.zJ;const J=JSON.parse(localStorage.zJ),k=Object.keys(J).sort().pop();J[k].g['w-1']=5;localStorage.zJ=JSON.stringify(J)");v=gb()
  def relu():
    for _ in range(12):pg.clock.run_for(200);pg.wait_for_timeout(20)
  doigt(200,260,204,430);relu();egal('chiffres relus',(gb(),pg.is_visible('#raf')),(v+5,False));pg.evaluate("localStorage.zPanne='1'");doigt(200,260,204,430);relu();egal('panne : chiffres gardés',(gb(),'pas pu être relus' in pg.inner_text('#msg')),(v+5,True));pg.evaluate("localStorage.removeItem('zPanne');localStorage.zJ=localStorage.zJ0");doigt(200,260,204,430);relu();egal('chiffres d’avant',gb(),v)
  egal('sans choix, retour quitte la page',(retour(),pg.is_visible('#gd')),(True,False));pg.click('#fb') if not pg.is_visible('#pm') else 0;pg.locator('#pm button',has_text='Suivi de l’appli').click();pg.wait_for_timeout(250)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=int(os.environ.get('DPR','1')));pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK)
    # Une horloge que le test avance, pour ne pas attendre
    pg.clock.install();pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(150);pg.screenshot(path=f'{OUT}/t94-{TH}-{N[0]:02d}-{n}.png')
    msg=lambda:pg.inner_text('#msg') if pg.is_visible('#msg') else '';gd=lambda:pg.inner_text('#gd');M_=lambda:pg.evaluate("JSON.parse(localStorage.getItem('zM')||'[]')")
    cible=lambda:pg.evaluate("[...document.querySelectorAll('#gd button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)")
    def avance(ms):
      for _ in range(ms//2000):pg.clock.run_for(2000);pg.wait_for_timeout(30)
    def ouvre():pg.reload();pg.wait_for_timeout(700);pg.clock.run_for(1500);pg.click('#wl') if pg.is_visible('#wel') else 0
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]'}",TH);ouvre()
    # Avant l'annonce : rien n'est noté
    pg.evaluate("document.querySelector('#op').click()");pg.click('#sl');pg.click('#op');pg.evaluate("document.getElementById('msg').hidden=true");pg.clock.run_for(5000);egal('rien noté avant',pg.evaluate("localStorage.getItem('alpes.mes.ok')"),None);egal('rien envoyé avant',M_(),[])
    avance(10000);dit('annonce',msg(),'sans nom ni position','Voir ou refuser');ph('annonce');egal('pas encore envoyé',M_(),[]);avance(8000);egal('annonce lue',pg.evaluate("localStorage.getItem('alpes.mes.ok')"),'1')
    avance(62000);m=M_();j=DD(0);egal('premier message',[len(m),m and m[0]],[1,[j,{'p':'w','v':79 if not m else m[0][1]['v'],'e':-1,'f':[],'a':[],'c':{},'s':'','x':0}]]);egal('version connue',m[0][1]['v']>0,True)
    # Le même jour : noté, pas renvoyé
    pg.evaluate("document.querySelector('#op').click()");pg.click('#sl');pg.click('#sl');pg.click('#op');pg.click('#q');pg.fill('#q','chamonix secret');pg.wait_for_timeout(100);pg.clock.run_for(800);pg.click('#qx');avance(130000);egal('un seul par jour',len(M_()),1)
    # Une erreur de l'appli est notée avec sa version, une panne de réseau non. Tracer le premier jour envoie le premier pas, une fois
    x=lambda:pg.evaluate("JSON.parse(localStorage['alpes.mes']).n.x");pg.evaluate("dispatchEvent(new PromiseRejectionEvent('unhandledrejection',{promise:Promise.resolve(),reason:new TypeError('Failed to fetch')}))");avance(500);egal('panne de réseau non notée',x(),0);pg.evaluate("dispatchEvent(new PromiseRejectionEvent('unhandledrejection',{promise:Promise.resolve(),reason:new TypeError('x secret')}))");avance(500);egal('erreur notée',x(),m[0][1]['v'])
    pg.evaluate("(()=>{const S=JSON.parse(localStorage['alpes.mes']);S.n.c.iti=1;localStorage['alpes.mes']=JSON.stringify(S)})()");ouvre();avance(130000);q=M_();egal('premier pas',[len(q),q[-1][0],q[-1][1]],[2,j,{'p':'w','v':m[0][1]['v'],'e':0,'f':[],'a':[],'c':{},'s':'pas','x':0}]);avance(130000);egal('premier pas une seule fois',len(M_()),2)
    pg.click('#fb');pg.locator('#pm button',has_text='Comprendre les cotations').click();pg.click('#gdx');pg.click('#cb')
    # Trois jours plus tard, sur la page rouverte
    pg.clock.set_system_time(datetime.datetime.now()+datetime.timedelta(days=3));ouvre();pg.evaluate("localStorage.zPanne='1'");avance(12000);egal('panne : rien de perdu',len(M_()),2);pg.evaluate("localStorage.removeItem('zPanne')");avance(64000);m=M_()
    egal('message suivant',[len(m),m[-1][0],m[-1][1]['e'],sorted(m[-1][1]['f'])],[3,DD(3),3,['gui','pen','rech']]);egal('erreur envoyée, retour pas encore',[m[-1][1]['x'],m[-1][1]['s']],[m[0][1]['v'],'']);
    pg.clock.set_system_time(datetime.datetime.now()+datetime.timedelta(days=9));ouvre();avance(70000);m=M_();egal('retour après une semaine',[len(m),m[-1][1]['e'],m[-1][1]['s'],m[-1][1]['x']],[4,6,'s9',0]);pg.clock.set_system_time(datetime.datetime.now()+datetime.timedelta(days=11));ouvre();avance(70000);m=M_();egal('retour dit une seule fois',[len(m),m[-1][1]['s']],[5,''])
    egal('rien de tapé ne part','secret' in json.dumps(m),False);egal('champs',sorted(m[-1][1]),['a','c','e','f','p','s','v','x'])
    # Refuser depuis les réglages
    pg.click('#fb');pg.locator('#pm button',has_text='Réglages').click();pg.locator('#mz').scroll_into_view_if_needed();ph('reglages');egal('bouton assez haut',pg.evaluate("document.querySelector('#mz').offsetHeight>=44"),True);pg.click('#mz');dit('ce qui est compté',gd(),'Compté','Le jour, sans l’heure','Ce qu’il ne contient jamais');egal('allumé',pg.get_attribute('#gdb .it','aria-checked'),'true');ph('compteur');egal('zones',cible(),[])
    pg.click('#gdb .it');dit('refusé',gd(),'Pas compté');egal('éteint',pg.get_attribute('#gdb .it','aria-checked'),'false');dit('confirmé',msg(),'plus rien n’est compté');pg.click('#gdx')
    pg.clock.set_system_time(datetime.datetime.now()+datetime.timedelta(days=14));ouvre();pg.evaluate("document.querySelector('#op').click()");pg.click('#sl');pg.click('#op');avance(70000);egal('refus : plus d’envoi',len(M_()),5);egal('refus : rien noté',pg.evaluate("JSON.parse(localStorage['alpes.mes']).n.f.length"),0);egal('refus : plus d’annonce','sans nom ni position' in msg(),False)
    # Donner son avis : il faut un compte
    pg.clock.set_system_time(datetime.datetime.now());ouvre();pg.click('#fb');egal('suivi caché','Suivi de l’appli' in pg.inner_text('#pm'),False);pg.locator('#pm button',has_text='Donner mon avis').click();dit('compte demandé',pg.inner_text('#gt'),'il faut un compte');pg.evaluate("localStorage.zMoi='lea'");pg.click('#gto');pg.wait_for_timeout(400);pg.clock.run_for(600);pg.wait_for_timeout(200)
    if pg.is_visible('#wel'):pg.click('#wl')
    dit('formulaire',gd(),'C’est pour','Ton message','Seul l’administrateur');egal('vide refusé',pg.is_disabled('#gdb .bt'),True);pg.click('#gdb .sg button:nth-child(2)');pg.fill('#gdb textarea','La fiche se ferme <b>quand</b> je tourne.');ph('avis');egal('zones avis',cible(),[])
    pg.evaluate("localStorage.zPanne='1'");pg.click('#gdb .bt');pg.wait_for_timeout(200);dit('échec dit',msg(),'pas marché');egal('texte gardé',pg.input_value('#gdb textarea')[:8],'La fiche');pg.evaluate("localStorage.removeItem('zPanne')");pg.click('#gdb .bt');pg.wait_for_timeout(300);dit('envoyé',msg(),'Merci');egal('formulaire vidé',pg.input_value('#gdb textarea'),'');dit('mes avis',gd(),'Mes avis','<b>quand</b>')
    egal('avis rangé',pg.evaluate("(({u,a,ty,p,et})=>[u,a,ty,p,et])(JSON.parse(localStorage.zA)[0])"),['lea','Lea','pb','w','lire']);pg.click('#gdx');egal('suivi caché à un utilisateur','Suivi de l’appli' in pg.inner_text('#pm'),False)
    # L'administrateur
    pg.evaluate("J=>{localStorage.zMoi='modo';localStorage.zJ=JSON.stringify(J)}",J);pg.evaluate("localStorage.zMuet='1'");ouvre();pg.click('#fb');egal('réseau muet, premier passage','Suivi de l’appli' in pg.inner_text('#pm'),False);pg.clock.run_for(16000);pg.evaluate("localStorage.removeItem('zMuet')");pg.clock.run_for(25000);pg.wait_for_timeout(100);dit('retrouvé sans relancer',pg.inner_text('#pm'),'Suivi de l’appli')
    pg.evaluate("localStorage.zMuet='1'");ouvre();pg.click('#fb');dit('réseau muet, déjà connu',pg.inner_text('#pm'),'Suivi de l’appli');egal('rien d’inventé','Rien à relire' in pg.inner_text('#pm'),False);pg.evaluate("localStorage.removeItem('zMuet')")
    ouvre();pg.click('#fb');dit('menu',pg.inner_text('#pm'),'Suivi de l’appli','1 avis à lire');pg.locator('#pm button',has_text='Suivi de l’appli').scroll_into_view_if_needed();ph('profil');pg.locator('#pm button',has_text='Suivi de l’appli').click();pg.wait_for_timeout(200)
    we=sum('w' in k for v in J.values() for k in v['g'])
    g=pg.evaluate("[...document.querySelector('#gdb .gb').querySelectorAll('b')].map(e=>+e.textContent)");egal('appareils différents, 30 jours',g,[4,4,3,1]);ph('resume');egal('30 colonnes',pg.locator('#gdb .fig path[fill]').count(),30);egal('texte du graphique, 12 px',pg.evaluate("document.querySelector('#gdb .fig').getBoundingClientRect().width===document.querySelector('#gdb .fig').viewBox.baseVal.width"),True);egal('zones suivi',cible(),[]);egal('déborde',pg.evaluate("gdb.scrollWidth-gdb.clientWidth"),0)
    pg.locator('#gdb .fig').click(position={'x':200,'y':100});ph('lu');dit('colonne touchée',pg.inner_text('#gdb [role=status]'),'appareils' );gestes(pg);dit('contributions',gd(),'Itinéraires enregistrés','Groupes créés','Installations Android');pg.evaluate("gd.scrollTop=9999");ph('resume2')
    # Retour : 6 nouveaux (il y a 29 et 20 jours), 3 revenus. Premier pas : 2 des 6. Erreurs : 3 visites
    s=gd();dit('avant la sortie',s,'Avant la sortie','50 %','3 sur 6','33 %','2 sur 6','3 sur 88','23','Version 79, appli Android','Version 80, appli Android');pg.evaluate("[...document.querySelectorAll('#gdb h2')].find(e=>e.textContent==='Avant la sortie').scrollIntoView()");ph('sortie')
    pg.locator('#gdb .sg button',has_text='7 jours').click();pg.wait_for_timeout(200);g=pg.evaluate("[...document.querySelector('#gdb .gb').querySelectorAll('b')].map(e=>+e.textContent)");egal('7 jours',g,[4,0,3,1]);dit('contre avant',gd(),'contre 4 avant');egal('7 colonnes',pg.locator('#gdb .fig path[fill]').count(),7);ph('semaine')
    pg.locator('#gdb .sg button',has_text='12 mois').click();pg.wait_for_timeout(200);egal('12 mois',pg.evaluate("+document.querySelector('#gdb .gb b').textContent"),4);egal('deux ans demandés',pg.evaluate('__de'),DD(-730));ph('annee')
    pg.locator('#gdb .sg button',has_text='30 jours').click();pg.locator('#gdn button',has_text='Fonctions').click();pg.wait_for_timeout(200);nj=87+we-1;dit('fonctions',gd(),'Fiche d’un refuge',f'{round(58/nj*100)} %','Les moins utilisées','Ski de rando',f'{nj} jours');ph('fonctions')
    pg.locator('#gdn button',has_text='Avis (1)').click();pg.wait_for_timeout(200);dit('avis reçus',gd(),'Lea, site, version','<b>quand</b>','À lire (1)','Ce qui revient le plus');ph('avis-recus');egal('zones avis reçus',cible(),[]);pg.locator('#gdb .du button',has_text='Répondre').click();egal('réponse vide refusée',pg.is_disabled('#gdb .bt'),True);pg.fill('#gdb textarea','Merci, c’est corrigé.');ph('repondre');pg.click('#gdb .bt');pg.wait_for_timeout(300);dit('répondu',msg(),'Lea verra ta réponse');dit('plus rien à lire',gd(),'Aucun avis à lire')
    pg.locator('#gdb .sg button',has_text='Classés (1)').click();dit('classé',gd(),'Ta réponse','c’est corrigé');pg.locator('#gdb .du button',has_text='Remettre à lire').click();pg.wait_for_timeout(200);dit('remis',gd(),'Aucun avis classé','À lire (1)')
    pg.evaluate("localStorage.zPanne='1'");ouvre();pg.click('#fb');pg.locator('#pm button',has_text='Suivi de l’appli').click();pg.wait_for_timeout(200);dit('refus expliqué',gd(),'La base a refusé','Réessayer');pg.evaluate("localStorage.removeItem('zPanne');localStorage.zJ='{}'");pg.locator('#gdb .bt').click();pg.wait_for_timeout(200);dit('vide',gd(),'Rien à montrer')
    # Lea retrouve la réponse
    pg.evaluate("localStorage.zMoi='lea'");ouvre();pg.click('#fb');egal('autre compte, même téléphone : caché','Suivi de l’appli' in pg.inner_text('#pm'),False);pg.wait_for_timeout(200);dit('réponse annoncée',pg.inner_text('#pm'),'Tu as une réponse');pg.locator('#pm button',has_text='Donner mon avis').click();pg.wait_for_timeout(300);dit('réponse lue',gd(),'Réponse','c’est corrigé');pg.evaluate("gd.scrollTop=9999");ph('reponse');pg.click('#gdx');dit('plus annoncée',pg.inner_text('#pm'),'Une idée, un problème')
    pg.locator('#pm button',has_text='Donner mon avis').click();pg.wait_for_timeout(300);X=pg.locator('#gdb .sav .du button');X.click();dit('deux touches',X.inner_text(),'Confirmer');X.click();pg.wait_for_timeout(200);egal('effacé',pg.evaluate("localStorage.zA"),'[]')
    c.close()
  print('errors',er)
