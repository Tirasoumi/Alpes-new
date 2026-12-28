# Positions d'un groupe : partage éteint par défaut, carte à huit, position ancienne, départ, coupure, hors réseau, fin de journée, appli Android. La base est factice ; les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import datetime as dt
MOCK+="""
(()=>{const lire=()=>JSON.parse(localStorage.getItem('zP')||'{}'),E=new Set(),S=d=>{localStorage.setItem('zP',JSON.stringify(d));E.forEach(f=>f())};window.__pos=(u,v)=>{const d=lire();if(v)d[u]=v;else delete d[u];S(d)};window.__lit=()=>E.size;window.__envois=0;
Object.assign(window.Cloud,{poserPosition:async(g,x,fin)=>{if(!navigator.onLine)throw{code:'unavailable'};if(localStorage.getItem('zRefus'))throw{code:'permission-denied'};__envois++;const d=lire();d.u={...x,t:Date.now(),fin};S(d)},effacerPosition:async()=>{const d=lire();delete d.u;S(d)},
suivrePositions:(g,U,n)=>{const f=()=>{const d=lire();U.forEach(u=>n(u,d[u]&&d[u].fin>Date.now()?d[u]:null))};E.add(f);setTimeout(f,60);return()=>E.delete(f)},passe:()=>({cle:'c',projet:'p',jeton:'j',u:'u'})})})();
"""
NATIF="""window.Native={niveau:2,suivre:async()=>()=>{},notifications:()=>{},reglages:()=>{window.__regl=1},partage:(()=>{const e={actif:false,g:'',fin:0,dernier:0,la:45.905,lo:6.884};window.__nat=e;return{demarrer:async o=>{if(window.__refus)throw{code:window.__refus};window.__dem=o;Object.assign(e,{actif:true,g:o.g,fin:o.fin,dernier:Date.now()})},couper:async()=>{e.actif=false;window.__coupe=(window.__coupe||0)+1},etat:async()=>({...e})}})()};"""
# L'APK 82 des amis : pas de partage par Android, mais le service de l'enregistrement, qui donne la position téléphone verrouillé
APK82="""window.Native={niveau:1,suivre:async()=>()=>{},reglages:()=>{window.__regl=1}};window.__w=new Map();window.Capacitor={Plugins:{BackgroundGeolocation:{addWatcher:async(o,f)=>{const id='w'+(window.__nw=(window.__nw||0)+1);window.__note=o;__w.set(id,f);if(window.__non)setTimeout(()=>f(null,{code:'NOT_AUTHORIZED'}),20);return id},removeWatcher:async({id})=>{__w.delete(id)}}}};window.__bg=(la,lo)=>__w.forEach(f=>f({latitude:la,longitude:lo,accuracy:8}));"""
# Un carreau de ski du robot : une piste et un télésiège près du centre
n_=2048;cx=int((6.884+180)/360*n_);s_=math.sin(math.radians(45.905));cy=int((.5-math.log((1+s_)/(1-s_))/(4*math.pi))*n_)
SKI={'p':[{'id':1,'n':'Mira','f':'','c':'easy','l':[[45.9,6.88],[45.91,6.88]]}],'r':[{'id':2,'n':'Boulevard','f':'','t':'chair_lift','o':4,'l':[[45.9,6.89],[45.91,6.89]]}],'q':[]}
def rt2(r):
  u=r.request.url
  if '/donnees/' in u:
    if u.endswith('index.json'):return r.fulfill(json={'format':1,'ski':{'date':'x','cases':[f'{cx}/{cy}'],'trous':[]}},headers=H)
    if f'ski/{cx}-{cy}' in u:return r.fulfill(json=SKI,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
PLACES=[('m0',45.9055,6.8901,0),('m1',45.903,6.88005,1),('m2',45.908,6.8865,1),('m3',45.902,6.8875,2),('m4',45.9075,6.8815,0),('m5',45.9065,6.878,47)]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    for APP in (False,True):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation'],geolocation={'latitude':45.905,'longitude':6.884,'accuracy':8});pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,13,32,tzinfo=dt.timezone.utc));pg.add_init_script((NATIF if APP else '')+"(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;");pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
      T0=pg.evaluate('Date.now()');GG={'G':{'g0':{'nom':'La Plagne','u':'u','code':'ABCDEFGH23','sj':[{'n':'La Plagne','d':'2026-12-26','f':'2027-01-02'}],'vit':True,'m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':list(img(x,200,200)) if x else None,'le':i+2} for i,(a,x) in enumerate(zip(NOMS,((60,120,170),(150,60,50),None,(90,70,140),(70,130,90),None,(180,140,60))))}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
      ZP={u:{'la':a,'lo':o,'p':8,'t':T0-m*60000,'fin':T0+3*36e5} for u,a,o,m in PLACES};ZP['m6']={'la':45.9,'lo':6.88,'p':8,'t':T0-9*36e5,'fin':T0-36e5}
      pg.evaluate("([t,g,z])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zP=JSON.stringify(z);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",[TH,GG,ZP]);pg.reload();pg.wait_for_timeout(1500)
      N=[0];MODE='appli' if APP else 'web'
      def ph(n):
        N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t59-{TH}-{MODE}-{N[0]:02d}-{n}.png')
      gd=lambda:pg.inner_text('#gd');bt=lambda t:pg.locator('#gdb button',has_text=t).last;zp=lambda:pg.evaluate("JSON.parse(localStorage.zP).u||null");carte=lambda:pg.inner_text('#gca')
      msg=lambda:pg.evaluate("(()=>{const r=msg.getBoundingClientRect(),e=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2)[0];return !msg.hidden&&(e===msg||msg.contains(e))?msg.innerText:'(caché) '})()")
      def revoir():pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('La Plagne').click();pg.wait_for_timeout(300);bt('Voir le groupe sur la carte').click();pg.wait_for_timeout(1500)
      def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button,#pil button,#gca button,#gcd')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.id+e.textContent)"),[])
      def dessus(n):egal('rien ne se recouvre : '+n,pg.evaluate("(()=>{const V=['#top','#chips>button','#pil','#side','#gca>p','#gcl .cm','#nav','#enr','#av1','#bar'].flatMap(s=>[...document.querySelectorAll(s)].slice(0,s[1]==='c'?9:1).map(e=>[s,e])).filter(([,e])=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(([s,e])=>[s,e.getBoundingClientRect()]).filter(([,r])=>r.width&&r.x<390),O=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const[a,x]=V[i],[c,y]=V[j];if(a!==c&&x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1)O.push(a+' et '+c)}return O})()"),[])
      egal('pastille cachée au départ',[pg.is_visible('#pil'),pg.locator('#gpc').count(),pg.evaluate('__lit()')],[False,0,0])
      pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('La Plagne').click();pg.wait_for_timeout(300)
      dit('éteint par défaut',gd(),'Partager ma position','Éteint. Personne ne voit où tu es','Voir le groupe sur la carte');egal('interrupteur',pg.get_attribute('#gdb .it','aria-checked'),'false');egal('aucune position lue ici',pg.evaluate('__lit()'),0);zones('groupe');ph('groupe')
      # La carte, sans partager
      bt('Voir le groupe sur la carte').click();pg.wait_for_timeout(1800);egal('carte ouverte',[pg.is_visible('#gd'),pg.is_visible('#prof'),pg.is_visible('#gca')],[False,False,True])
      dit('pastille',pg.inner_text('#pil'),'Position non partagée','Partager');egal('six sur la carte',pg.locator('.gmb').count(),6);dit('fiches',carte(),'Léa','Télésiège Boulevard','Nico','Piste Mira','à 14 h 32','pas un outil de secours','112');dit('ancienne',pg.locator('.gmb.vieux').inner_text(),'Gus, 47 min');dit('ancienne, fiche',pg.inner_text('#gcl .vx'),'il y a 47 min')
      dit('sans position',carte(),'Max_le_descendeur ne partage pas sa position');egal('Léa la distance',pg.evaluate("/Léa\\n(4[5-9]0|5[0-3]0) m, à 14 h/.test(gca.innerText)"),True);egal('je n’envoie rien',[zp(),pg.evaluate('__envois')],[None,0]);zones('carte');dessus('carte');egal('tous dans l’écran',pg.evaluate("[...document.querySelectorAll('.gmb .av')].every(e=>{const r=e.getBoundingClientRect();return r.top>170&&r.bottom<560&&r.left>0&&r.right<390})"),True);ph('carte')
      pg.locator('#gcl .cm',has_text='Nico').click();pg.wait_for_timeout(500);egal('Nico choisi',pg.locator('.gmb.on').count(),1);ph('choisi')
      # Partager : l'explication d'abord, une seule fois
      pg.click('#pib');dit('explication',gd(),'dernière position','Jamais ton trajet','17 h 30','112','verrouiller ton téléphone' if APP else 'Garde cette page ouverte');zones('explication');ph('explication');egal('toujours rien',zp(),None)
      if APP:
        pg.evaluate("window.__refus='REFUSE'");bt('Partager jusqu').click();pg.wait_for_timeout(200);dit('localisation refusée',msg(),'n’a pas accès','Ouvrir les réglages');egal('pas de partage',pg.evaluate("localStorage['alpes.partage']||''"),'');pg.evaluate("window.__refus=''")
      bt('Partager jusqu’à 17 h 30').click();pg.wait_for_timeout(900);egal('la carte est là',pg.is_visible('#gd'),False);dit('pastille allumée',pg.inner_text('#pil').replace('\xa0',' '),'Position partagée jusqu’à 17 h 30','Couper');dessus('partage');fin=pg.evaluate("JSON.parse(localStorage['alpes.partage']).fin")
      egal('fin à 17 h 30',fin,int(dt.datetime(2026,12,27,16,30,tzinfo=dt.timezone.utc).timestamp()*1000))
      if APP:
        egal('Android démarre',pg.evaluate("[__dem.g,__dem.nom,__dem.jeton,__dem.u,__dem.fin,__envois]"),['g0','La Plagne','j','u',fin,0])
      else:
        egal('envoyée',[zp()['la'],zp()['fin']],[45.905,fin]);egal('un seul envoi',pg.evaluate('__envois'),1);dit('moi sur la carte',' '.join(pg.locator('.gmb').all_inner_texts()),'Toi')
      ph('partage')
      if not APP:
        # Sans bouger : pas d'envoi chaque minute, un toutes les cinq minutes ; en bougeant, une par minute
        pg.clock.run_for(130000);pg.wait_for_timeout(100);egal('immobile, on économise',pg.evaluate('__envois'),1);c.set_geolocation({'latitude':45.906,'longitude':6.884,'accuracy':8});pg.wait_for_timeout(300);pg.clock.run_for(21000);pg.wait_for_timeout(200);egal('déplacé, envoyé',[pg.evaluate('__envois'),zp()['la']],[2,45.906])
        c.set_offline(True);c.set_geolocation({'latitude':45.907,'longitude':6.884,'accuracy':8});pg.wait_for_timeout(200);pg.clock.run_for(80000);egal('hors réseau : rien ne part',pg.evaluate('__envois'),2);c.set_offline(False);pg.wait_for_timeout(100);pg.clock.run_for(21000);pg.wait_for_timeout(200);egal('retour du réseau : la dernière',[pg.evaluate('__envois'),zp()['la']],[3,45.907])
        # Un ami arrive, un autre coupe, un autre part
        pg.evaluate("__pos('m6',{la:45.904,lo:6.8835,p:8,t:Date.now(),fin:Date.now()+36e5});__pos('m1',null)");pg.wait_for_timeout(300);t=' '.join(pg.locator('.gmb').all_inner_texts());egal('Max arrive, Nico coupe',['Max_le_descendeur' in t,'Nico' in t],[True,False])
        pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG);delete d.G.g0.m.m3;localStorage.zG=JSON.stringify(d);[...__ecoutes].forEach(f=>f())})()");pg.wait_for_timeout(400);egal('Zoé partie','Zoé' in pg.inner_text('#gca')+' '.join(pg.locator('.gmb').all_inner_texts()),False)
        # La lecture s'arrête dès qu'on quitte la carte
        pg.click('#fb');pg.wait_for_timeout(200);egal('profil : plus de lecture',pg.evaluate('__lit()'),0);dit('rappel dans le profil',pg.inner_text('#pm'),'Position partagée jusqu’à 17 h 30');pg.click('#cb');pg.wait_for_timeout(300);egal('carte : lecture reprise',pg.evaluate('__lit()'),1)
        # Rechargée, la page reprend le partage en cours et le montre
        pg.reload();pg.wait_for_timeout(1500);dit('repris après rechargement',pg.inner_text('#pil'),'Position partagée')
      # Vue 3D et sortie en cours
      if not APP and TH=='jour':
        revoir();pg.click('#td');pg.wait_for_timeout(3500);egal('membres en 3D',pg.locator('#gl .gmb').count()>=5,True);ph('3d')
        # Petit écran, sortie en cours : le bouton qui ramène à la carte à plat reste là
        pg.evaluate("document.body.classList.add('enr');document.getElementById('enr').hidden=false");pg.set_viewport_size({'width':360,'height':640});pg.wait_for_timeout(400);egal('retour à la 2D possible',pg.is_visible('#td'),True);dessus('3D et sortie, petit écran');ph('3d-sortie');pg.set_viewport_size({'width':390,'height':800});pg.evaluate("document.body.classList.remove('enr');document.getElementById('enr').hidden=true");pg.wait_for_timeout(300)
        pg.click('#td');pg.wait_for_timeout(800);egal('retour en 2D',[pg.locator('#gl .gmb').count(),pg.locator('#map .gmb').count()>=5],[0,True]);pg.click('#gcl .mq');pg.wait_for_timeout(300);egal('groupe masqué',[pg.is_visible('#gca'),pg.locator('.gmb').count(),pg.evaluate('__lit()')],[False,0,0])
      if not pg.is_visible('#gca'):revoir()
      pg.evaluate("$=>0");pg.evaluate("document.body.classList.add('enr');document.getElementById('enr').hidden=false;document.getElementById('en1').textContent='12:04';document.getElementById('en2').textContent='3,2 km';document.getElementById('en3').textContent='42 km/h';document.getElementById('en4').textContent='2 310 m';document.getElementById('ep').textContent='Pause'");pg.wait_for_timeout(300);dessus('avec une sortie en cours');pg.click('#gcd');pg.wait_for_timeout(700);ph('avec-sortie');[(pg.set_viewport_size({'width':w,'height':h}),pg.wait_for_timeout(250),dessus(f'sortie, {w} x {h}')) for w,h in ((360,640),(360,720),(390,800))];pg.evaluate("document.body.classList.remove('enr');document.getElementById('enr').hidden=true")
      pg.set_viewport_size({'width':360,'height':640});pg.wait_for_timeout(300);dessus('petit écran');pg.set_viewport_size({'width':390,'height':800});pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('La Plagne').click();pg.wait_for_timeout(400);egal('interrupteur allumé',pg.get_attribute('#gdb .it','aria-checked'),'true');dit('jusqu’à quand',gd(),'Ça s’arrête tout seul à 17 h 30');ph('groupe-partage');bt('Voir le groupe sur la carte').click();pg.wait_for_timeout(300)
      # Couper en un geste
      if APP:
        pg.evaluate('__nat.actif=false');pg.clock.run_for(41000);pg.wait_for_timeout(200);egal('coupé dans la notification',[pg.inner_text('#pil').split(chr(10))[0].strip(),pg.evaluate("localStorage['alpes.partage']")],['Position non partagée','']);pg.click('#pib');pg.wait_for_timeout(500);egal('repris sans explication',pg.is_visible('#gd'),False);dit('message',msg(),'Tu peux verrouiller');egal('message sous la pastille',pg.evaluate("msg.getBoundingClientRect().top>=pil.getBoundingClientRect().bottom"),True);dit('allumée',pg.inner_text('#pil'),'Position partagée')
      pg.click('#pib');pg.wait_for_timeout(500);dit('coupé',msg(),'Partage coupé. Ta position est effacée');egal('effacée',[zp(),pg.evaluate("localStorage['alpes.partage']")],[None,'']);dit('pastille éteinte',pg.inner_text('#pil'),'Position non partagée')
      if APP:egal('Android coupé',pg.evaluate('__nat.actif'),False)
      # Fin de journée
      pg.click('#pib');pg.wait_for_timeout(500);dit('rallumé',pg.inner_text('#pil').replace('\xa0',' '),'17 h 30');pg.clock.fast_forward(3*3600*1000);pg.clock.run_for(41000);pg.wait_for_timeout(400);egal('arrêt tout seul',[zp(),'non partagée' in pg.inner_text('#pil')],[None,True]);egal('positions finies : personne',pg.locator('.gmb').count(),0);dit('personne',carte(),'Personne ne partage sa position')
      # Retiré du groupe pendant qu'on partage
      if not APP:
        pg.click('#pib');pg.wait_for_timeout(400);egal('le soir, deux heures',pg.evaluate("Math.round((JSON.parse(localStorage['alpes.partage']).fin-Date.now())/6e4)"),120);pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG);delete d.G.g0.m.u;localStorage.zG=JSON.stringify(d);[...__ecoutes].forEach(f=>f())})()");pg.wait_for_timeout(400);egal('retiré : tout s’arrête',[pg.is_visible('#pil'),pg.is_visible('#gca'),pg.evaluate("localStorage['alpes.partage']"),pg.evaluate('__lit()')],[False,False,'',0]);dit('prévenu',msg(),'Tu ne fais plus partie')
      c.close()
  # L'envoi tient dans la durée : retour d'un écran éteint, envoi sans réponse, appli des amis téléphone verrouillé
  for APP in (False,True):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=[] if APP else ['geolocation'],geolocation={'latitude':45.905,'longitude':6.884,'accuracy':8});pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,27,13,32,tzinfo=dt.timezone.utc))
    # __v : écoutes du partage (délai de 60 s) ; __m : celle du point bleu, qui vit sa vie (14-ma-position.js)
    pg.add_init_script((APK82 if APP else '')+"""(()=>{const g=navigator.geolocation,w=g.watchPosition.bind(g),c=g.clearWatch.bind(g);window.__v=new Set();window.__ouv=0;window.__m=new Set();g.watchPosition=(...a)=>{const i=w(...a);if(a[2]?.timeout===6e4){__ouv++;__v.add(i)}else __m.add(i);return i};g.clearWatch=i=>{__v.delete(i);__m.delete(i);c(i)};let h=false;Object.defineProperty(document,'hidden',{get:()=>h});window.__cacher=x=>{h=x;document.dispatchEvent(new Event('visibilitychange'))};window.__eveil=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{__eveil++;return{released:false,release:async()=>{__eveil--}}}}})})();"""+MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("g=>{localStorage.clear();localStorage['alpes.partage.lu']='1';localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",GG);pg.reload();pg.wait_for_timeout(1500)
    zp=lambda:pg.evaluate("JSON.parse(localStorage.zP||'{}').u||null");msg=lambda:pg.inner_text('#msg');pil=lambda:pg.inner_text('#pil').replace('\xa0',' ');n=lambda:pg.evaluate('__envois')
    def va(la):
      if APP:pg.evaluate("a=>__bg(a,6.884)",la)
      else:c.set_geolocation({'latitude':la,'longitude':6.884,'accuracy':8})
      pg.wait_for_timeout(300)
    pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);pg.locator('#gdb button',has_text='La Plagne').last.click();pg.wait_for_timeout(300);pg.locator('#gdb button',has_text='Voir le groupe sur la carte').click();pg.wait_for_timeout(800);pg.click('#pib');pg.wait_for_timeout(400);va(45.9051);egal('premier envoi',n(),1)
    if APP:
      dit('dit au départ',msg(),'verrouiller','batterie');dit('notification',json.dumps(pg.evaluate('__note'),ensure_ascii=False).replace('\xa0',' '),'Position partagée avec « La Plagne »','17 h 30');egal('pas le GPS de la page',pg.evaluate('__ouv'),0)
    else:dit('dit au départ',msg(),'Garde cette page ouverte');egal('écran gardé allumé',pg.evaluate('__eveil'),1)
    pg.evaluate('__cacher(true)');pg.clock.run_for(61000)
    if APP:va(45.907);egal('verrouillé, ça part quand même',[n(),zp()['la']],[2,45.907])
    else:
      # Ce que font certains téléphones : au retour, l'écoute d'avant ne donne plus rien
      pg.evaluate("[...__v].forEach(i=>navigator.geolocation.clearWatch(i))");va(45.907);egal('écoute morte',n(),1)
    pg.evaluate('__cacher(false)');pg.wait_for_timeout(500);egal('au retour, la nouvelle position est partie',[n(),zp()['la']],[2,45.907]);egal('une seule écoute pour le partage',pg.evaluate('__w.size' if APP else '__v.size'),1);egal('au plus une pour le point bleu',pg.evaluate('__m.size')<2,True)
    # Un envoi sans réponse ne bloque pas les suivants
    pg.evaluate("window.__vrai=Cloud.poserPosition;Cloud.poserPosition=()=>new Promise(()=>{});0");pg.clock.run_for(60000);va(45.909);egal('sans réponse',zp()['la'],45.907);pg.evaluate("Cloud.poserPosition=__vrai;0");pg.clock.run_for(66000);va(45.9095);pg.wait_for_timeout(200);egal('le suivant part',zp()['la'],45.909)
    # Rien ne part depuis longtemps : on le dit à celui qui partage
    pg.evaluate("Cloud.poserPosition=async()=>{throw{code:'unavailable'}};0");pg.clock.run_for(8*60000);pg.wait_for_timeout(200);dit('silence annoncé',pil(),'Rien d’envoyé depuis 14 h','Couper');pg.screenshot(path=f'{OUT}/t59-silence.png');pg.evaluate("Cloud.poserPosition=__vrai;0");va(45.911);pg.clock.run_for(21000);pg.wait_for_timeout(200);dit('reparti',pil(),'Position partagée jusqu’à 17 h 30')
    pg.click('#pib');pg.wait_for_timeout(400);egal('coupé : plus d’écoute, position effacée',[pg.evaluate('__w.size' if APP else '__v.size'),pg.evaluate('__eveil'),zp()],[0,0,None])
    if APP:pg.evaluate('window.__non=1');pg.click('#pib');pg.wait_for_timeout(400);dit('refusée',msg(),'n’est pas autorisée');dit('coupé',pil(),'Position non partagée')
    c.close()
  print('errors',er)
