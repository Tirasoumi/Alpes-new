# Troisième essai complet (décembre 2026) : remarques d'un tracé gardées dans sa fiche, aller-retour, météo, horaire et sortie depuis une fiche, course d'alpinisme gardée ou suivie, recherche d'une commune, message sous une fiche en plein écran
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t125.py')).read().split('\nwith sync_playwright')[0])
CO_={'__file__':os.path.join(ICI,'t75.py')};exec(open(os.path.join(ICI,'t75.py')).read().split('\nwith sync_playwright')[0],CO_)
PRA=[poi('Pralognan-la-Vanoise','','73',4,45.35125,6.718869,['administratif','commune']),poi('Pralognan-la-Vanoise','Pralognan-la-Vanoise','73',7,45.382622,6.71978,['lieu-dit habité',"zone d'habitation"]),poi('Pralognan','Saint-André','73',7,45.213874,6.590979,['lieu-dit habité',"zone d'habitation"])]
MT={'n':0,'panne':False,'u':''}
def meteo():
  j0=dt.date.today();T=[f'{j0+dt.timedelta(days=d)}T{h:02d}:00' for d in range(4) for h in range(24)];n=len(T)
  return {'hourly':{'time':T,'temperature_2m':[-8.4+(i%24)/4 for i in range(n)],'precipitation':[.7 if i//24==1 else 0 for i in range(n)],'snowfall':[.49 if i//24==1 else 0 for i in range(n)],'weather_code':[75 if i//24==1 else 95 if i//24==2 and i%24>14 else 1 for i in range(n)],'wind_speed_10m':[42]*n,'wind_gusts_10m':[71]*n,'freezing_level_height':[1840]*n}}
def rt7(r):
  u=r.request.url
  if 'api.open-meteo.com' in u:
    MT['n']+=1;MT['u']=u;return r.abort() if MT['panne'] else r.fulfill(json=meteo(),headers=H)
  if 'geocodage' in u:return r.fulfill(json={'features':PRA},headers=H)
  if '/donnees/' in u:return CO_['rt3'](r)
  return rt6(r)
def page7(r):r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('window.retour=','window.PARTAGE=PARTAGE;window.T={CO,PREP,SOR,TRA,sheet,say,ENR,dist,long,nfo,lineOf,routes:()=>routes,trace:()=>[wps,segs],load};window.retour=',1),content_type='text/html')
def ligne(a,b,n=12,z=1800,m=40):return [[round(a[0]+(b[0]-a[0])*i/n,6),round(a[1]+(b[1]-a[1])*i/n,6),z+m*i] for i in range(n+1)]
A_,B_,C_,D_=[45.900,6.880],[45.905,6.884],[45.909,6.888],[45.913,6.891]
def iti(i,n,act,S,**k):return {'name':n,'act':act,'but':'temps','dossier':'','km':1.7,'up':900,'dn':0,'maj':1,'data':json.dumps({'wps':[[45.900,6.880]]+[s['pts'][-1][:2] for s in S],'segs':S}),**k}
S1={'snap':True,'pts':ligne(A_,B_)};S2={'snap':True,'off':True,'pts':ligne(B_,C_,z=2280)};S3={'snap':False,'miss':True,'pts':ligne(C_,D_,z=2760)}
IT={'r1':iti('r1','Tour en raquettes','raq',[S1,S2,S3]),'v1':iti('v1','Boucle VTT','vtt',[{**S1,'av':'Tracé plus direct par les sentiers, portage possible.','hs':[240,0]}]),'p1':iti('p1','Balade simple','rando',[S1])}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0];W=(390,800) if TH=='jour' else (360,640);CO_['M'].clear();CO_['M']['r']='ok';MT['panne']=False
    c=b.new_context(viewport={'width':W[0],'height':W[1]},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;"+GPS);pg.route(re.compile('^https'),rt7);pg.route(re.compile(r'/index\.html'),page7)
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t126-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);txt=lambda s:net(pg.inner_text(s));bt=lambda s,t:pg.locator(s+' button',has_text=t).first
    pg.goto('http://localhost:8124/version.json');MB={'u':{'a':'Thibault','p':None,'le':1},'m1':{'a':'Nico','p':None,'le':2}}
    G={'G':{'g0':{'nom':'La Plagne','u':'u','code':'ABCDEFGH23','sj':[],'tp':'perm','vit':True,'pr':'tous','m':MB}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
    pg.evaluate("([t,g,i])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zS='{}';localStorage.zD=JSON.stringify({points:{},routes:i,folders:{},prefs:{profil:{acts:['alpi','raq'],maj:1}}})}",[TH,G,IT])
    pg.goto('http://localhost:8124/index.html?z');pg.wait_for_timeout(1800)
    ouvre=lambda i:(pg.evaluate("i=>T.sheet(T.routes().find(r=>r.id===i),false,true)",i),pg.wait_for_timeout(500))
    # ----- Ce que le tracé a d'incertain reste dans la fiche, même pour un ancien itinéraire -----
    ouvre('r1');t=txt('#sva');dit('raquettes : remarques',t,'hors sentier. Calculé sur le relief seul','en ligne droite : aucun chemin trouvé','Sentiers d’été : vérifie le risque d’avalanche.');print('     ',t.replace('\n',' / '));egal('distances plausibles',[int(x) for x in re.findall(r'Environ (\d+) m',t)],[round(pg.evaluate("l=>T.long(l)",s['pts'])/10)*10 for s in (S3,S2)])
    dit('de quoi se préparer',txt('#svp'),'Météo au point haut','Voir le risque d’avalanche ici','Mon horaire','Proposer une sortie');ph('raquettes')
    egal('les remarques partent avec un partage',pg.evaluate("(()=>{const p=T.routes().find(r=>r.id==='r1'),t=T.SOR.texteTrace(p),q=T.SOR.lireTrace(t,'x',1,{nom:'x',act:'raq',km:1,up:1,dn:1});return JSON.stringify(T.PREP.reserves(q))===JSON.stringify(T.PREP.reserves(p))})()"),True)
    egal('texte reçu borné et sans balise',pg.evaluate("(()=>{const r=T.routes().find(r=>r.id==='p1'),d=JSON.parse(r.data);d.av=['<img src=x onerror=alert(1)>',3,'a'.repeat(900)];T.sheet({...r,data:JSON.stringify(d)});return[document.querySelectorAll('#sva img').length,document.querySelectorAll('#sva p').length,sva.innerText.length<400]})()"),[0,2,True])
    ouvre('v1');dit('vélo : remarques',txt('#sva'),'portage possible','240 m hors sentier');ouvre('p1');egal('rien à signaler',pg.is_visible('#sva'),False)
    # ----- Aller-retour en un geste -----
    pg.evaluate("T.load(T.routes().find(r=>r.id==='r1'))");pg.wait_for_timeout(900);k0=pg.evaluate("T.long(T.trace()[1].flatMap(s=>s.pts))");ph('avant-retour');egal('proposé',pg.is_visible('#rar'),True);pg.click('#rar');pg.wait_for_timeout(400)
    q=pg.evaluate("(()=>{const[w,s]=T.trace(),t=s.flatMap(x=>x.pts);return[T.long(t),s.length,w.length,T.dist(w[0],w.at(-1))<1,s.every((x,i)=>T.dist(x.pts[0],w[i])<1&&T.dist(x.pts.at(-1),w[i+1])<1)]})()");egal('retour par le même chemin',[abs(q[0]-2*k0)<2,*q[1:]],[True,6,7,True,True]);egal('déjà revenu : plus proposé',pg.is_visible('#rar'),False);ph('aller-retour')
    egal('l’arrivée ajoutée n’est pas le départ',pg.evaluate("(()=>{const w=T.trace()[0];return[w.indexOf(w.at(-1))===w.length-1,new Set(w).size===w.length]})()"),[True,True])
    pg.click('#ru');pg.wait_for_timeout(200);egal('annulé en un geste',pg.evaluate("T.trace()[1].length"),3);pg.click('#rar');pg.click('#rs');pg.wait_for_timeout(600);ouvre('r1');t=txt('#sva');egal('remarques gardées après enregistrement',('hors sentier' in t,'ligne droite' in t),(True,True))
    # ----- Message avec bouton : le texte garde toute la largeur -----
    pg.click('#sc');pg.evaluate("T.say('Pas de sentier direct : passage tracé sur le terrain. Calculé sur le relief seul, sans tenir compte des barres, des crevasses ni des torrents : à vérifier.',0,['Suivre l’itinéraire connu',()=>{}])");q=pg.evaluate("(()=>{const m=msg.getBoundingClientRect(),b=msg.querySelector('button').getBoundingClientRect(),r=document.createRange();r.selectNodeContents(msg.firstChild);const t=r.getBoundingClientRect();return[t.width>m.width*.75,b.top>=t.bottom-6,b.right<=m.right,m.height<190]})()");egal('message lisible',q,[True,True,True,True]);ph('message');pg.evaluate("T.say('')")
    # ----- Horaire -----
    ouvre('p1');bt('#svp','Mon horaire').click();pg.wait_for_timeout(300);dit('horaire',txt('#gd'),'Balade simple','Temps estimé','Du début de l’itinéraire','Lever du soleil');egal('pas de glacier',('glacier' in txt('#gd')),False);pg.fill('#hoa','07:00');pg.fill('#hor','15:30');ph('horaire');bt('#gdb','Enregistrer').click();pg.wait_for_timeout(300);dit('gardé dans la fiche',txt('#svp'),'départ 7 h 00, retour 15 h 30')
    # ----- Météo -----
    bt('#svp','Météo').click();pg.wait_for_timeout(600);t=txt('#gd');dit('météo',t,'À 2 280 m, au point haut','Matin : neige','−7 à −5 °C','42 km/h, rafales 71 km/h','1 800 m','Après-midi : orages','pas l’avis d’un prévisionniste','Open-Meteo, CC BY 4.0');dit('endroit et altitude demandés',MT['u'],'latitude=45.905','longitude=6.884','elevation=2280');egal('neige comptée une fois',('2,9 cm' in t,'Pluie' in t),(True,False));ph('meteo')
    n=MT['n'];pg.evaluate("window.retour()");pg.wait_for_timeout(300);egal('retour à la fiche',[pg.is_visible('#gd'),pg.is_visible('#sv')],[False,True]);bt('#svp','Météo').click();pg.wait_for_timeout(300);egal('pas relue avant trente minutes',MT['n'],n)
    MT['panne']=True;pg.evaluate("(()=>{const o=JSON.parse(localStorage['alpes.meteo']);for(const k in o)o[k].t-=36e5;localStorage['alpes.meteo']=JSON.stringify(o);window.retour()})()");pg.wait_for_timeout(300);bt('#svp','Météo').click();pg.wait_for_timeout(500);dit('sans réseau : la dernière lue, et c’est dit',txt('#gd'),'Pas de réseau : c’est la prévision lue le','Matin')
    pg.evaluate("localStorage.removeItem('alpes.meteo');window.retour()");pg.wait_for_timeout(300);bt('#svp','Météo').click();pg.wait_for_timeout(500);dit('sans rien',txt('#gd'),'La météo n’a pas pu être lue');MT['panne']=False;bt('#gdb','Réessayer').click();pg.wait_for_timeout(500);dit('réessayer',txt('#gd'),'Matin');pg.evaluate("window.retour()");pg.wait_for_timeout(300)
    # ----- Sortie de groupe -----
    egal('une seule page à refermer',[pg.is_visible('#gd'),pg.is_visible('#sv')],[False,True]);bt('#svp','Proposer une sortie').click();pg.wait_for_timeout(500);bt('#gdb','La Plagne').click();pg.wait_for_timeout(700);egal('formulaire rempli',[pg.input_value('#srt'),pg.input_value('#srir')],['Balade simple','p1']);dit('bonne activité',txt('#gd'),'À pied');ph('sortie')
    pg.fill('#srrv','Parking');bt('#gdb','Proposer la sortie').click();pg.wait_for_timeout(700);egal('envoyée avec le tracé',pg.evaluate("Object.values(JSON.parse(localStorage.zS)).map(s=>[s.t,s.act,s.tr.nom])"),[['Balade simple','rando','Balade simple']]);pg.goto('http://localhost:8124/index.html?x');pg.wait_for_timeout(1500)
    # ----- Course d'alpinisme : gardée, suivie ; chiffres avant le topo papier -----
    c506=CO_['SO'][1];cs="([c])=>void T.CO.depuis(c,{s:1,i:'s506',n:'Aiguille du Tour',m:c[9],a:3544,c:[c]})"
    pg.evaluate(cs,[c506]);pg.wait_for_selector('.act2 .b2');pg.wait_for_timeout(500);egal('boutons',[b_.inner_text() for b_ in pg.locator('#kl .act2 button').all()],['Ajouter','Démarrer']);ph('course');egal('chiffres avant le topo',pg.evaluate("(()=>{const s=document.querySelector('#kl .st').getBoundingClientRect(),t=[...document.querySelectorAll('#kl *')].find(e=>/^topos? papier/i.test(e.textContent.trim())&&e.children.length<4);return!t||s.bottom<=t.getBoundingClientRect().top})()"),True)
    bt('#kl .act2','Ajouter').dblclick();pg.wait_for_timeout(900);R=pg.evaluate("T.routes().filter(r=>r.act==='alpi').map(r=>[r.name,r.km>1,T.lineOf(r).length>10,T.nfo(r).s.includes('CC BY-SA'),T.nfo(r).x[0]])");egal('gardée une seule fois, source citée',R,[[c506[1],True,True,True,'Tracé de Camptocamp, à vérifier sur le terrain.']])
    # Un message ne couvre plus une fiche ouverte en grand
    pg.evaluate("document.querySelector('#kl').classList.add('plein')");pg.evaluate("T.say('Ajouté à tes itinéraires.')");q=pg.evaluate("(()=>{const m=msg.getBoundingClientRect();return[m.top>innerHeight*.6,m.bottom<=innerHeight]})()");egal('message en bas',q,[True,True]);ph('message-fiche');pg.evaluate("T.say('');document.querySelector('#kl').classList.remove('plein')")
    bt('#kl .act2','Voir mon itinéraire').click();pg.wait_for_timeout(500);dit('ouvre l’itinéraire gardé',txt('#sv')+pg.input_value('#sn'),'Camptocamp',c506[1]);ph('course-gardee');I=pg.evaluate("(()=>{const r=T.routes().find(r=>r.act==='alpi');T.load(r);return r.id})()");pg.wait_for_timeout(500);pg.click('#rs');pg.wait_for_timeout(500);egal('modifiée : la source reste',pg.evaluate("i=>{const n=T.nfo(T.routes().find(r=>r.id===i));return[n.s.includes('CC BY-SA'),n.l.length,n.t.endsWith(', modifié')]}",I),[True,1,True]);pg.evaluate(cs,[c506]);pg.wait_for_selector('.act2 .b2');pg.wait_for_timeout(500);egal('toujours reconnue',pg.locator('#kl .act2 .b2').inner_text(),'Voir mon itinéraire')
    pg.evaluate("0");egal('retour à la course',pg.is_visible('#kl .act2'),True)
    bt('#kl .act2','Démarrer').click();pg.wait_for_timeout(600);egal('enregistrement en route',[pg.evaluate("T.ENR.actif"),pg.evaluate("T.routes().filter(r=>r.act==='alpi').length")],[True,1]);ph('demarree')
    pg.reload();pg.evaluate("localStorage.removeItem('alpes.enr')");pg.goto('http://localhost:8124/index.html?y');pg.wait_for_timeout(1500)
    pg.evaluate("([c])=>void T.CO.depuis(c,{s:1,i:'s501',n:'Aiguille du Tour',m:c[9],a:3540,c:[c]})",[CO_['SO'][0]]);pg.wait_for_selector('#kl .act2');pg.wait_for_timeout(700);egal('sans tracé : rien à garder',[b_.inner_text() for b_ in pg.locator('#kl .act2 button').all()],['Démarrer']);dit('durée dans l’ordre',txt('#kl'),'1 à 2 jours');egal('dans tous les ordres',pg.evaluate("['2,1','1','10,2','3,3'].map(T.CO.outils.jours)"),['1 à 2 jours','1 jour','2 à 10 jours','3 jours'])
    # ----- Une commune mène à son village -----
    pg.evaluate("window.retour()");pg.click('#q');pg.fill('#q','pralognan');pg.wait_for_selector('#res button');pg.wait_for_timeout(900);pg.locator('#res button',has_text='Pralognan-la-Vanoise').first.click();pg.wait_for_timeout(900);v=json.loads(pg.evaluate("localStorage['alpes.view']"));egal('au village, pas au milieu de la commune',abs(v[0]-45.3826)<.002,True)
    # ----- Texte agrandi : les tuiles d'activité grandissent avec leur nom -----
    pg.evaluate("(()=>{gdb.innerHTML='<div class=ga><button style=\"width:80px;font-size:26px\">Cascade de glace</button></div>';gd.hidden=false})()");egal('tuile entière',pg.evaluate("(()=>{const b=gdb.querySelector('button');return b.scrollHeight<=b.clientHeight+1})()"),True)
    c.close()
  b.close()
print('errors',er)
