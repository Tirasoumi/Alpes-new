# Classement d'un groupe : une journée enregistrée au GPS, ses chiffres, les périodes, la vitesse cachée, les trophées, les séjours passés. La base est factice ; les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t59.py')).read().split('\nwith sync_playwright')[0])
MOCK+="""
(()=>{const G=()=>JSON.parse(localStorage.getItem('zG')||'null')||{G:{}},E=()=>JSON.parse(localStorage.getItem('zR')||'{}'),S=d=>localStorage.setItem('zR',JSON.stringify(d)),F=()=>JSON.parse(localStorage.getItem('zF')||'{}');window.__poses=0;
Object.assign(window.Cloud,{mesGroupes:async()=>Object.entries(G().G).filter(([,g])=>g.m.u).map(([id,g])=>({id,nom:g.nom,res:F()[id]})),unGroupe:async g=>({...G().G[g],id:g}),resultats:async()=>{if(localStorage.getItem('zPanne'))throw{code:'unavailable'};return Object.entries(E()).map(([u,x])=>({...x,u}))},
poserResultats:async(g,f)=>{if(JSON.stringify(f).includes('undefined'))throw 0;__poses++;const d=E();d.u=f;S(d)},compterMoi:async(g,o)=>{localStorage.setItem('zF',JSON.stringify({...F(),[g]:o}));if(!o){const d=E();delete d.u;S(d)}}})})();
"""
NATIF="window.Native={niveau:2,suivre:async f=>{window.__gps=f;return()=>{}},notifications:()=>{},reglages:()=>{}};"
def jr(v,k,n,b_,l,h,p_,d,a,r):return dict(v=v,k=k,n=n,b=b_,l=l,h=h,p=p_,d=d,a=a,r=r)
A27,A28='2026-12-27','2026-12-28'
RESU={'m0':{'j':{A27:jr(684,24100,5200,14,820,2710,9,8*60+58,35,18000),A28:jr(601,18000,4100,11,790,2680,8,9*60+20,70,15000),'2026-02-10':jr(655,20000,4000,10,700,2600,5,600,20,9000)},'s':{'2026-12-26':12,'2026-02-08':5},'a':{'2026':12,'2025':5}},
 'm1':{'j':{A27:jr(579,31500,6900,19,760,2700,12,9*60+31,20,22000),'2026-02-10':jr(702,15000,3000,8,600,2500,4,560,10,8000)},'s':{'2026-12-26':12},'a':{'2026':12}},
 'm2':{'j':{A27:jr(493,12000,2600,7,510,2450,5,11*60+12,95,9000)},'s':{},'a':{}},'m3':{'j':{A27:jr(528,19800,4300,12,640,2600,7,9*60+5,50,14000)},'s':{},'a':{}},
 'm4':{'j':{A27:jr(721,28000,6100,16,900,3080,10,9*60+10,15,19000)},'s':{},'a':{}},'parti':{'j':{A27:jr(999,99000,9900,30,900,3000,20,300,0,1)},'s':{},'a':{}},
 'm5':{'j':{A27:{'v':99999,'k':'<b>x</b>','n':-5,'b':3},'__proto__x':{'v':1}},'s':{},'a':{}}}
# Une matinée : descente de la piste Mira en virages, un saut du GPS, remontée par le télésiège, retour en bas par le même câble
JOURNEE="""()=>{let t=Date.now(),la=45.9099,lo=6.88,z=2300;const P=[],p=(v)=>P.push({la,lo,z,acc:5,t,v});const dt=s=>{t+=s*1000};
 const N=110;for(let i=0;i<=N;i++){la=45.9099-.0098*i/N;lo=6.88+Math.sin(i*.8)*.00012;z=2300-300*i/N;p(null);dt(1)}
 {const a=la,b=lo;la+=.00036;p(null);dt(1);la=a;lo=b;p(null);dt(60)}
 for(let i=0;i<=20;i++){lo=6.88+.01*i/20;la=45.9001;p(null);dt(6)}
 for(let i=0;i<=200;i++){la=45.9001+.0098*i/200;lo=6.89;z=2000+300*i/200;p(null);dt(2)}
 dt(120);for(let i=0;i<=200;i++){la=45.9099-.0098*i/200;lo=6.89;z=2300-300*i/200;p(null);dt(2)}
 return P}"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation','clipboard-read','clipboard-write'],geolocation={'latitude':45.905,'longitude':6.884,'accuracy':8});pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script(NATIF+"(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;");pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
      GG={'G':{'g0':{'nom':'La Plagne','u':'u','code':'ABCDEFGH23','sj':[{'n':'Les Arcs','d':'2026-02-08','f':'2026-02-14'},{'n':'La Plagne','d':'2026-12-26','f':'2027-01-02'}],'vit':True,'m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':list(img(x,200,200)) if x else None,'le':i+2} for i,(a,x) in enumerate(zip(NOMS,((60,120,170),(150,60,50),None,(90,70,140),(70,130,90),None,(180,140,60))))}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
      # Un itinéraire importé, avec sortie notée à la main, ne doit rien donner
      IMP={'imp':{'name':'Trace importée','act':'piste','but':'temps','dossier':'','km':50,'up':0,'dn':9000,'maj':1,'data':json.dumps({'wps':[[45.9,6.88],[45.91,6.88]],'segs':[{'snap':False,'pts':[[45.91,6.88,2500],[45.9,6.88,1500]]}]}),'log':json.dumps([{'id':'e','d':A27,'e':0,'t':[]}])}}
      pg.evaluate("([t,g,r,i])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zR=JSON.stringify(r);localStorage.zD=JSON.stringify({points:{},routes:i,folders:{},prefs:{profil:{acts:['piste']}}})}",[TH,GG,RESU,IMP]);pg.reload();pg.wait_for_timeout(1500)
      N=[0]
      def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t60-{TH}-{N[0]:02d}-{n}.png')
      gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;moi=lambda:pg.evaluate("JSON.parse(localStorage.zR).u||null")
      msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText")
      def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
      def groupe(g='La Plagne'):pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt(g).click();pg.wait_for_timeout(700)
      # Entré avant le classement : on demande d'abord
      groupe();dit('on demande',gd(),'Compter tes résultats ?','Jamais tes tracés','Ne pas compter');egal('rien envoyé sans accord',[moi(),pg.evaluate('__poses')],[None,0]);dit('totaux du jour',gd(),'115,4 km','skiés aujourd’hui','25 100 m','descendus','68');zones('groupe');ph('groupe');pg.evaluate("gd.scrollTop=9999");ph('groupe-bas')
      pg.locator('#gdb .du button').first.click();pg.wait_for_timeout(600);egal('question partie','Compter tes résultats ?' in gd(),False);egal('fichier importé : rien à envoyer',moi(),None);pg.click('#gdx');pg.click('#gdx')
      pg.evaluate("document.querySelector('#cb').click()")
      # Enregistrer une sortie
      pg.click('#rt') if pg.is_visible('#rt') else None;pg.wait_for_timeout(300);pg.click('#mg');pg.wait_for_timeout(200);pg.locator('#gdb .ga button',has_text=re.compile('^Ski$')).click();bt('Démarrer').click();pg.wait_for_timeout(300)
      pg.evaluate("f=>{const P=eval('('+f+')')();for(const q of P)__gps(q)}",JOURNEE);pg.clock.run_for(1300);pg.wait_for_timeout(300);pg.click('#ep')
      # En pause, petit panneau : les chiffres restent et la poignée ne gêne aucun bouton, même sur un petit téléphone
      for w in (360,390):
        pg.set_viewport_size({'width':w,'height':800});pg.click('#eg');pg.wait_for_timeout(200);egal('petit panneau',pg.evaluate("enr.className.includes('gr')"),False);dit('pause réduite',pg.inner_text('#enr').replace('\xa0',' ').replace('\u202f',' '),'En pause','km','Reprendre','Terminer')
        egal('boutons libres',pg.evaluate("['ep','ef'].filter(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.height<44||r.right>enr.getBoundingClientRect().right||[[.2,.1],[.5,.1],[.8,.1],[.5,.5],[.2,.9],[.8,.9]].some(([x,y])=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)?.id!==i)})"),[]);ph(f'pause-{w}');pg.click('#eg');egal('grand panneau',pg.evaluate("enr.className.includes('gr')"),True)
      pg.click('#ef');pg.wait_for_selector('#gdb .gb',timeout=20000)
      g=json.loads(pg.evaluate("(()=>{const r=JSON.parse(localStorage.zD).routes;return Object.values(r).find(x=>x.gps).gps})()"));print('sortie',{k:g.get(k) for k in('nb','ds','dr','dd','vm','pi','hi','d','dur','mov')})
      egal('une descente, pas la cabine',g['nb'],1);egal('piste reconnue',g.get('pi'),['Mira|easy']);egal('distance sans remontées',1050<g['ds']<1500,True);egal('dénivelé',270<=g['dr']<=310,True);egal('saut du GPS écarté',30<g['vm']<60,True)
      pg.clock.run_for(3500);pg.wait_for_timeout(500);x=moi();egal('envoyé tout seul',bool(x),True)
      if x:egal('ma journée',[list(x['j']),x['j'][A27]['b'],x['j'][A27]['p'],x['s'],x['a']],[[A27],1,1,{'2026-12-26':1},{'2026':1}]);egal('ni tracé ni nom','Mira' in json.dumps(x) or '45.9' in json.dumps(x),False);egal('heure de départ',x['j'][A27]['d'],9*60+40)
      pg.evaluate("gdx.click()");pg.wait_for_timeout(200);n0=pg.evaluate('__poses')
      # Classement
      groupe();dit('mes chiffres dans les totaux',gd(),'69');bt('Voir le classement').click();pg.wait_for_timeout(300);dit('classement',gd(),'Aujourd’hui','Le séjour','La saison','Vitesse max','Marmotte73','72,1 km/h','Léa','68,4 km/h','Nico','Trophées du jour','La fusée','Marmotte73, pointe à 72,1 km/h','Lève-tôt','départ à 8 h 58','Pilier de terrasse','Inès, 1 h 35 d’arrêt','Sans résultat : ','Max_le_descendeur')
      egal('ancien membre absent','99,9' in gd(),False);egal('podium',pg.locator('.pod>div').evaluate_all("L=>L.map(e=>e.className)"),['m1','m2','m3']);egal('chiffres truqués écartés',pg.locator('.rg,.pod>div',has_text='Gus').count(),0);egal('rien renvoyé',pg.evaluate('__poses'),n0);zones('classement');ph('classement');pg.evaluate("gd.scrollTop=9999");ph('trophees');pg.evaluate("gd.scrollTop=0")
      for t,v in (('Km skiés','31,5 km'),('Dénivelé descendu','6 900 m'),('Descentes','19'),('Plus longue descente','900 m'),('Point le plus haut','3 080 m'),('Pistes différentes','12')):
        pg.locator('.mes button',has_text=re.compile('^'+t+'$')).click();dit(t,pg.inner_text('.pod .m1').replace('\u202f',' ').replace('\xa0',' '),v)
      ph('pistes')
      bt('Le séjour').click();pg.wait_for_timeout(200);pg.locator('.mes button',has_text='Pistes différentes').click();egal('à égalité',pg.locator('.pod .m1').count(),2);dit('jour par jour',gd(),'Jour par jour','Lundi 28 décembre');pg.locator('.mes button',has_text='Km skiés').click();dit('séjour additionné',pg.inner_text('.pod .m1'),'Léa','42,1 km');ph('sejour')
      pg.locator('.re',has_text='28').click();pg.wait_for_timeout(200);ph('journee');dit('une journée',pg.inner_text('#gd'),'Lundi 28 décembre','Léa');egal('seule : pas de trophée','Trophées' in gd(),False);pg.click('#gdx');pg.wait_for_timeout(200);dit('retour',pg.inner_text('#gdh'),'Classement')
      bt('La saison').click();ph('saison');egal('saison en cours seulement',pg.locator('.pod .m1').inner_text().split('\n')[0],'Léa')
      bt('Envoyer ce classement').click();pg.wait_for_timeout(300);t=pg.evaluate('navigator.clipboard.readText()');dit('texte à envoyer',t,'La Plagne, ski de piste, saison 2026-2027','Vitesse max : Marmotte73, 72,1 km/h')
      # Ne plus compter
      pg.locator('#gdb .it').first.click();pg.wait_for_timeout(600);egal('effacé',moi(),None);egal('interrupteur',pg.get_attribute('#gdb .it','aria-checked'),'false');pg.locator('#gdb .it').first.click();pg.wait_for_timeout(600);egal('de retour',bool(moi()),True)
      # Vitesse cachée par le créateur
      pg.click('#gdx');pg.wait_for_timeout(200);bt('Gérer le groupe').click();dit('réglage',gd(),'Vitesses et chronos');egal('pas de nouveau séjour pendant celui-ci','nouveau séjour' in gd(),False);pg.locator('#gdb .it').last.click();pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG);__ecoutes.forEach(f=>f())})()");pg.wait_for_timeout(300);zones('gérer');egal('éteint',pg.locator('#gdb .it').last.get_attribute('aria-checked'),'false');ph('gerer');pg.click('#gdx');pg.wait_for_timeout(200);bt('Voir le classement').click();pg.wait_for_timeout(200)
      egal('plus de vitesse',[w for w in ('Vitesse max','La fusée','km/h') if w in gd()],[]);pg.click('#gdx');pg.click('#gdx');pg.wait_for_timeout(200);bt('La Plagne').click();pg.wait_for_timeout(700);egal('ma vitesse ne part plus','v' in moi()['j'][A27],False)
      # Séjours passés
      bt('Séjours passés').click();dit('liste',gd(),'Les Arcs','8 février');zones('passés');ph('passes');bt('Les Arcs').click();pg.wait_for_timeout(300);dit('archive',gd(),'Les Arcs, 2026','Léa','Nico','Mardi 10 février');zones('archive');ph('archive');pg.click('#gdx');pg.click('#gdx')
      # Après le séjour
      pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG);d.G.g0.sj[1].f='2026-12-26';localStorage.zG=JSON.stringify(d);__ecoutes.forEach(f=>f())})()");pg.wait_for_timeout(300);bt('Gérer le groupe').click();ph('gerer-fini');bt('Préparer un nouveau séjour').click();pg.fill('#grd','2026-12-26');pg.fill('#grf','2027-03-01');bt('Créer le séjour').click();ph('refus');dit('dates qui se suivent',gd(),'Il doit commencer après');pg.fill('#grn','Tignes');pg.fill('#grd','2027-02-20');zones('nouveau');ph('nouveau');bt('Créer le séjour').click();pg.wait_for_timeout(400);egal('trois séjours',pg.evaluate("JSON.parse(localStorage.zG).G.g0.sj.map(s=>s.n)"),['Les Arcs','La Plagne','Tignes'])
      # Panne de lecture
      pg.evaluate("localStorage.zPanne='1'");pg.reload();pg.wait_for_timeout(1500);pg.evaluate("localStorage.removeItem('zPanne');Cloud.resultats=async()=>{throw 0};0");groupe('Tignes');bt('Voir le classement').click();pg.wait_for_timeout(300);ph('panne');dit('panne',gd(),'n’a pas pu être lu','Réessayer');c.close()
  print('errors',er)
