# Suite des corrections du deuxième essai complet (décembre 2026) : altitude d'arrivée d'un tracé qui redescend et tronçons en double, tracés réduits à leur début, recherche d'un sommet, bouton « Pause » entier, GPX en plusieurs morceaux, textes sans signes en trop, échelle et crédits, pseudo gardé, nom du refuge qui reste en haut
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t103.py')).read().split('\nwith sync_playwright')[0])
CARTE=[[6.88,45.90],[6.885,45.905],[6.89,45.91]];DESC=[[6.89,45.91],[6.885,45.9145],[6.882,45.919]]
def troncon(c,l):return {'type':'Feature','properties':{'cleabs':c,'nom_de_la_trace':'Dôme Essai','toponyme_d_arrivee':'le Dôme Essai','toponyme_de_depart':'le Hameau'},'geometry':{'type':'MultiLineString','coordinates':[l]}}
def poi(n,v,d,k,la,lo,cat):return {'type':'Feature','properties':{'toponym':n,'city':[v],'depcode':[d],'classification':k,'category':cat},'geometry':{'type':'Point','coordinates':[lo,la]}}
# Réponses de l'annuaire de l'IGN relues le 28 décembre 2026, dans un ordre défavorable
POI=[poi('Grande Casse','Tréminis','38',4,44.75,5.80,['sommet']),poi('la Grande Casse','Le Monêtier-les-Bains','05',7,44.963,6.504,['lieu-dit non habité']),poi('Glacier de la Grande Casse','Pralognan-la-Vanoise','73',7,45.408,6.804,['glacier, névé']),poi('la Grande Casse','Val-Cenis','73',3,45.405,6.827,['sommet'])]
def itineraire(i,n,l,h,d):return {'i':i,'n':n,'a':['raquettes'],'l':[l],'s':'Le *lac* fait partie du _tour_.','d':d,'r':'!!!! Zone de tranquillité.','c':'R2','h':h,'z':2500,'o':'N','q':2}
RAQ=[itineraire(1,'Long tour',[[45.905,6.880],[45.912,6.886],[45.918,6.892]],600,'L# | 25 km, 400mD+ | Névache - Le Rosier\n*Variante :\npar la crête.*'),itineraire(2,'Bout de tracé',[[45.9050,6.8840],[45.9051,6.8841]],1050,'')]
VOL_={'format':1,'raquettes':{'date':'2026-12-24','cases':['13/91']}}
def rt6(r):
  u=r.request.url
  if 'geocodage' in u:return r.fulfill(json={'features':POI},headers=H)
  if 'geocoding-api' in u:return r.fulfill(json={},headers=H)
  if 'photon' in u:return r.fulfill(json={'features':[]},headers=H)
  if 'api3.geo.admin' in u and 'SearchServer' in u:return r.fulfill(json={'results':[]},headers=H)
  if 'CQL_FILTER' in u:return r.fulfill(json={'features':[troncon('A',CARTE),troncon('B',DESC),troncon('A',CARTE),troncon('B',DESC)]},headers=H)
  if '/donnees/' in u:
    if u.endswith('index.json'):return r.fulfill(json=VOL_,headers=H)
    if 'raquettes/13-91' in u:return r.fulfill(json=RAQ,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt2(r)
def page(r):r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('window.retour=','window.PARTAGE=PARTAGE;window.T={openKn,get readGpx(){return readGpx},DECRIT,get lireGpx(){return lireGpx},ranked,flat,sansArticle,routes:()=>routes,voir:()=>look,long,lineOf,relief:f=>{alts=f},REF};window.retour=',1).replace('const alts=','let alts=',1),content_type='text/html')
def gpx(*S):return '<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Sortie du 27</name>'+''.join('<trkseg>'+''.join(f'<trkpt lat="{a}" lon="{o}"><ele>{z}</ele></trkpt>' for a,o,z in s)+'</trkseg>' for s in S)+'</trk></gpx>'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0];W=(390,800) if TH=='jour' else (360,640)
    c=b.new_context(viewport={'width':W[0],'height':W[1]},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;"+GPS);pg.route(re.compile('^https'),rt6);pg.route(re.compile(r'/index\.html'),page)
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t125-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);gd=lambda:net(pg.inner_text('#gd'))
    def neuf(prof=True,suite='',**s):
      pg.goto('http://localhost:8124/version.json');G={'G':{'g0':{'nom':'La Plagne','u':'m0','code':'ABCDEFGH23','sj':[],'tp':'perm','vit':True,'pr':'tous','m':{'m0':{'a':'Nico','p':None,'le':1}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}} if prof else {},'ph':{}}
      pg.evaluate("([t,g,s])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['ski'],maj:1}}});Object.assign(localStorage,s)}",[TH,G,{k.replace('_','.'):v for k,v in s.items()}])
      pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");pg.goto('http://localhost:8124/index.html?z'+suite);pg.wait_for_timeout(1800)
    # ----- Ski de rando : tronçons donnés deux fois par l'IGN, trace qui redescend après le sommet -----
    neuf();pg.evaluate("void T.openKn({id:'skiD',ign:'Dôme Essai',k:'ski',name:'Dôme Essai',dep:'le Hameau',arr:'le Dôme Essai',src:'IGN',lines:[]}).catch(e=>{window.__e=String(e)})");pg.wait_for_selector('#sv:not([hidden])',timeout=15000);pg.wait_for_timeout(2500)
    vrai=pg.evaluate("([a,b])=>[a,b].reduce((s,l)=>s+T.long(l.map(q=>[q[1],q[0]])),0)/1000",[CARTE,DESC]);km=pg.evaluate("T.voir().km");egal('chaque tronçon compté une fois',abs(km-vrai)<.05,True);print('     ',km,'km pour',round(vrai,2))
    z=pg.evaluate("T.lineOf(T.voir()).map(q=>q[2])");info=net(pg.inner_text('#kd'));print('     ',info.replace('\n',' / ')[:200],'| altitudes',z[0],max(z),z[-1])
    if max(z)-z[-1]>100:
      ar=info.split('Arrivée')[1].split('\n')[1];egal('pas l’altitude de la fin du tracé',re.search(r'\d',ar),None)
    else:er.append('le relief factice ne redescend pas')
    ph('dome');pg.click('#sc')
    # ----- Raquettes : tracé réduit à son début écarté, textes sans signes en trop -----
    R=pg.evaluate("T.DECRIT.raq(1063,730).then(async a=>{for(let x=1060;x<1068;x++)for(let y=726;y<734;y++)a.push(...await T.DECRIT.raq(x,y));return[...new Map(a.map(r=>[r.name,r])).values()].map(r=>[r.name,T.DECRIT.nfo(r.c2c,'raq').x.join('\\n')])})");egal('un seul itinéraire, celui qui a un vrai tracé',[r[0] for r in R],['Long tour']);t=R[0][1] if R else ''
    dit('textes propres',t,'• 25 km, 400mD+ · Névache - Le Rosier','Le lac fait partie du tour.','Variante :\npar la crête.','Zone de tranquillité.');egal('sans signes en trop',re.findall(r'[*_|]|L#|!!',t),[])
    # ----- Recherche : le sommet voisin, avec ou sans son article -----
    pg.evaluate("localStorage['alpes.view']='[45.51,6.68,13]'");pg.reload();pg.wait_for_timeout(1500)
    for q in ('grande casse','la grande casse'):
      pg.click('#q');pg.fill('#q',q);pg.wait_for_selector('#res button');pg.wait_for_timeout(900);t=net(pg.locator('#res button').first.inner_text());dit('premier pour « '+q+' »',t,'la Grande Casse','Val-Cenis')
    egal('seuil d’une pente gardé',pg.evaluate("PARTAGE.sobre('> 45° sur 200 m\\n> Mars 2018')"),'> 45° sur 200 m\nMars 2018') if pg.evaluate('typeof PARTAGE')!='undefined' else None
    ph('recherche');pg.evaluate('window.retour()')
    # ----- GPX : un vrai trou sépare deux tracés, une courte coupure est recollée -----
    A=[(45.905+i*.001,6.884,1500+i*10) for i in range(10)];B=[(45.955+i*.001,6.884,1700+i*10) for i in range(10)];C1=[(45.9155+i*.001,6.884,1600+i*10) for i in range(10)]
    def ouvre(t):pg.evaluate("t=>void T.lireGpx(new File([t],'sortie.gpx'))",t);pg.wait_for_selector('#ig:not([hidden])');return net(pg.inner_text('#ii'))
    t=ouvre(gpx(A,B));dit('deux tracés, sans le trou',t,'2 tracés','2,0 km');ph('gpx');pg.click('#io');pg.wait_for_timeout(1500);L=pg.evaluate("T.routes().map(r=>[r.name,r.km])");egal('noms et distances',sorted(L),[['Sortie du 27, partie 1',1],['Sortie du 27, partie 2',1]])
    pg.is_visible('#sc') and pg.click('#sc');t=ouvre(gpx(A,C1));dit('courte coupure : un seul tracé',t,'2,2 km');egal('un seul',('tracés' in t),False);pg.click('#ix')
    egal('grand fichier en deux morceaux',pg.evaluate("(()=>{const s=(a,n)=>'<trkseg>'+Array.from({length:n},(_,i)=>`<trkpt lat=\"${(a+i*1e-6).toFixed(6)}\" lon=\"6.884\"/>`).join('')+'</trkseg>';return T.readGpx('<gpx xmlns=\"http://www.topografix.com/GPX/1/1\"><trk>'+s(45.905,10)+s(45.9051,140000)+'</trk></gpx>','x').ways.map(w=>w.pts.length>130000)})()"),[True])
    t=ouvre(gpx(A));egal('un morceau : comme avant',t,'1,0 km');pg.click('#ix')
    # ----- Panneau d'enregistrement pendant la recherche du GPS : « Pause » entier -----
    for act in ('ski','piste'):
      neuf(alpes_enr_act=act);pg.click('#eb');pg.wait_for_timeout(400)
      pg.locator('#gdb button',has_text='Démarrer').last.click();pg.wait_for_timeout(700);egal('altitude entière en grand',pg.evaluate("(()=>{const z=document.querySelector('#ez');z.hidden=false;const t=z.textContent;z.textContent='3 855';const o=getComputedStyle(z).overflowX;z.textContent=t;return o})()"),'visible');pg.click('#eg');pg.wait_for_timeout(300);dit('petit panneau, sans signal',pg.inner_text('#enr')+' '.join([] if pg.evaluate("document.querySelector('#enr').classList.contains('gr')") else ['petit']),'Recherche du signal','petit',*(['descendus'] if act=='piste' else ['D+']))
      for w in (320,360,W[0]):
        pg.set_viewport_size({'width':w,'height':W[1]});pg.wait_for_timeout(150);q=pg.evaluate("(()=>{const r=document.querySelector('#enr').getBoundingClientRect(),b=document.querySelector('#ep').getBoundingClientRect(),t=[...document.querySelectorAll('#en1,#en2,#en3,#en4')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.id);return[b.right<=r.right,b.width>=60,document.querySelector('#bar').getBoundingClientRect().bottom<=r.top+1,t]})()");egal(f'panneau entier en {w} ({act})',q,[True,True,True,[]])
      ph('pause-'+act)
    # ----- Échelle et crédits -----
    neuf()
    def ecart():return pg.evaluate("(()=>{const a=document.querySelector('.leaflet-control-attribution').getBoundingClientRect(),b=document.querySelector('#bar').getBoundingClientRect(),v=document.querySelector('#av1').getBoundingClientRect();return[Math.round(a.height),b.bottom<=a.top+1,!v.height||v.bottom<=b.top+1]})()")
    e0=ecart();pg.evaluate("document.querySelector('.leaflet-control-attribution').append(', © Les contributeurs de Refuges.info (CC BY-SA), Météo-France, SLF, AINEVA (EAWS), Waymarked Trails, Copernicus Sentinel-2, © contributeurs de Camptocamp.org (CC BY-SA), Fondation Petzl, Club alpin suisse, ParaglidingEarth, FFVL')");pg.wait_for_timeout(300);e=ecart();egal('échelle au-dessus des crédits',(e0[1:],e[1:]),([True,True],[True,True]));print('     hauteurs',e0[0],e[0]);egal('crédits vraiment longs',e[0]>31,True);ph('credits')
    # ----- Invitation : le pseudo tapé est gardé quand on revient -----
    neuf(False,'#groupe=ABCDEFGH23');pg.click('#ap');pg.fill('#ap','Zoé');pg.check('#ag');pg.wait_for_timeout(200);pg.go_back();pg.wait_for_timeout(500);egal('retour ferme la page',pg.is_visible('#gd'),False);pg.click('#msg button');pg.wait_for_timeout(300);egal('ce qui était rempli',[pg.input_value('#ap'),pg.is_checked('#ag'),pg.is_checked('#ak')],['Zoé',True,False]);ph('pseudo')
    pg.check('#ak');pg.locator('#gdb button',has_text='Créer mon profil').click();pg.wait_for_timeout(900);dit('la suite reprend',gd(),'La Plagne')
    # ----- Fiche de refuge : le nom et la croix restent en haut -----
    neuf();pg.evaluate("(()=>{const k=document.querySelector('#kl');k.className='card long';const d=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e};k.replaceChildren(d('button','cx','×'),d('div','sd','<span class=rif></span><div><h2>Refuge du Milieu</h2><small>Refuge gardé · 2 500 m</small></div>'),...Array.from({length:30},(_,i)=>d('p','','Ligne '+i)));k.hidden=false;document.body.classList.add('pin');k.scrollTop=250})()");pg.wait_for_timeout(200)
    q=pg.evaluate("(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),k=r('#kl'),h=r('#kl h2'),x=r('#kl .cx'),e=document.elementFromPoint(x.x+x.width/2,x.y+x.height/2);return[h.top>=k.top,h.bottom<k.top+80,x.top>=k.top&&x.bottom<k.top+80,h.right<=x.left+1,e.className]})()");egal('nom et croix en haut',q,[True,True,True,True,'cx']);ph('refuge')
    c.close()
  b.close()
print('errors',er)
