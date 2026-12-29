# Fiche d'un itinéraire : quatre chiffres, repères sur le profil, points de passage, revêtement et types de voies (aussi sur la carte), photos libres, retour, réseau muet
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json,math
from urllib.parse import unquote
# Du Village au col par le refuge, puis 400 m sans aucun chemin. Une rue goudronnée, un chemin non revêtu, un sentier dont la carte ne dit pas le sol
ETAPES=[(45.8905,6.8605),(45.8955,6.8700),(45.9003,6.8802),(45.9100,6.9000),(45.9136,6.9000)];ALT=[1100,1350,1720,2345,2100]
def ligne(n=40):
  o=[]
  for j in range(4):
    (a,b),(c_,d)=ETAPES[j],ETAPES[j+1]
    for i in range(n):f=i/n;o.append([round(a+(c_-a)*f,6),round(b+(d-b)*f,6),round(ALT[j]+(ALT[j+1]-ALT[j])*f,1)])
  return o+[[*ETAPES[4],ALT[4]]]
PTS=ligne();DEC=.00006  # les chemins de la carte passent à 7 m du tracé
VOIES=[('minor','',{'surface':'paved'},ETAPES[0:2]),('track','',{'surface':'unpaved'},ETAPES[1:3]),('path','path',{},ETAPES[2:4]),('rail','rail',{},ETAPES[3:5]),('path','footway',{'surface':'paved'},[(45.8925,6.8700),(45.8985,6.8700)])]
def tuile(r,z,x,y):
  import mapbox_vector_tile as mv
  P=lambda la,lo:(((lo+180)/360*2**z-x)*4096,4096-((.5-math.asinh(math.tan(math.radians(la)))/(2*math.pi))*2**z-y)*4096)
  L={'mountain_peak':[],'poi':[],'place':[],'transportation':[]}
  for l,n,la,lo,t in LX:
    a,b=P(la,lo)
    if l in L and 0<=a<4096 and 0<b<=4096:L[l].append({'geometry':f'POINT({int(a)} {int(b)})','properties':{'name':n,**t}})
  for c_,s,t,e in VOIES:
    q=[P(a+DEC,o) for a,o in e]
    if max(v[0] for v in q)>-200 and min(v[0] for v in q)<4300 and max(v[1] for v in q)>-200 and min(v[1] for v in q)<4300:L['transportation'].append({'geometry':'LINESTRING('+','.join(f'{round(a)} {round(b)}' for a,b in q)+')','properties':{'class':c_,**({'subclass':s} if s else {}),**t}})
  return r.fulfill(body=mv.encode([{'name':k,'features':v} for k,v in L.items()]),content_type='application/x-protobuf',headers=H)
def geo(i,n,la,lo):return {'pageid':i,'ns':6,'title':f'File:{n}','lat':la,'lon':lo,'dist':1}
GEO=[geo(1,'Le Village vu du pont.jpg',45.8906,6.8607),geo(2,'Refuge_du_Milieu.JPG',45.9004,6.8803),geo(3,'Trop loin.jpg',45.95,6.95),geo(4,'Plan.svg',45.9004,6.8803),geo(5,'Sans licence.jpg',45.905,6.8901)]
def info(i,n,lic='CC BY-SA 4.0'):return {'pageid':i,'title':f'File:{n}','imageinfo':[{'thumburl':f'https://{"thumb" if i%2 else "upload"}.wikimedia.org/x/330px-{i}.jpg?utm_source=commons','descriptionurl':f'https://commons.wikimedia.org/wiki/File:{i}','extmetadata':{'Artist':{'value':'<a href="//x" onclick="alert(1)">Zoé <img src=x onerror="window.__xss=1"></a>'},'ImageDescription':{'value':'Le <b>refuge</b> au printemps'},'DateTimeOriginal':{'value':'2019-06-02 10:00'},**({'LicenseShortName':{'value':lic},'LicenseUrl':{'value':'http://creativecommons.org/licenses/by-sa/4.0'}} if lic else {})}}]}
ETAT_={'tuiles':True,'photos':True};D_=[]
def rt7(r):
  u=unquote(r.request.url);D_.append(u)
  if 'openfreemap' in u and not u.endswith('planet'):
    if not ETAT_['tuiles']:return r.abort()
    return tuile(r,*map(int,re.search(r'p/(\d+)/(\d+)/(\d+)',u).groups()))
  if 'commons.wikimedia' in u:
    if not ETAT_['photos']:return r.abort()
    if 'geosearch' in u:return r.fulfill(json={'query':{'geosearch':ETAT_.get('geo',GEO)}},headers=H)
    return r.fulfill(json={'query':{'pages':{'1':info(1,'Le Village vu du pont.jpg'),'2':info(2,'Refuge du Milieu.JPG'),'5':info(5,'Sans licence.jpg','')}}},headers=H)
  if re.match(r'https://(upload|thumb)\.wikimedia',u):
    if '?' in u:er.append('marque de suivi envoyée')
    return r.fulfill(body=sol(u,(120,160,190)),content_type='image/png',headers=H)
  return rt(r)
def route(id,act,pts,**k):return {'id':id,'name':'Essai '+act,'act':act,'but':'temps','dossier':'','km':4.1,'maj':1,'data':json.dumps({'wps':[pts[0][:2],pts[-1][:2]],'segs':[{'snap':False,'pts':pts}]}),**k}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    W=(390,800) if TH=='jour' else (360,640);ETAT_.update(tuiles=True,photos=True);ETAT_.pop('geo',0)
    c=b.new_context(viewport={'width':W[0],'height':W[1]},has_touch=True,is_mobile=True,device_scale_factor=2,service_workers='block',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt7);pg.goto('http://localhost:8124/index.html');N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(350);pg.screenshot(path=f'{OUT}/t135-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);txt=lambda s:net(pg.inner_text(s))
    long_=[[45.3+i*.004,6.88,1000+i%50] for i in range(300)]
    R=[route('a','rando',PTS),route('b','ski',PTS),route('c','vtt',[q[:2] for q in PTS]),route('d','gravel',long_)]
    def ouvre(n):
      if pg.is_visible('#sc'):pg.click('#sc')
      pg.click('#fb');pg.evaluate("document.querySelector('#prb').offsetParent&&document.querySelector('#prb').click()");pg.locator('#pm button',has_text='Mes sauvegardes').first.click()
      if not pg.locator('#fo button',has_text='Essai '+n).count():pg.locator('#fo button',has_text='Itinéraires').first.click()
      pg.locator('#fo button',has_text='Essai '+n).first.click();pg.wait_for_timeout(1500)
    traits=lambda:pg.evaluate("[...new Set([...document.querySelectorAll('.leaflet-saved-pane path')].map(e=>e.getAttribute('stroke')))]")
    pg.evaluate("([t,r])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.902,6.88,14]';localStorage['alpes.routes']=r}",[TH,json.dumps(R)]);pg.reload();pg.wait_for_timeout(1300)
    ouvre('rando');dit('quatre chiffres',txt('#si'),'4,1 km','Distance','Temps estimé','Montée','245 m','Descente');egal('chiffres sans débordement',pg.evaluate("si.scrollWidth<=si.clientWidth+1&&[...si.children].every(e=>e.offsetHeight>=44)"),True)
    egal('repères sur le profil',pg.evaluate("[...document.querySelectorAll('#pr use')].map(e=>e.getAttribute('href')).sort()"),['#i-massifs','#i-refuge']);egal('profil toujours en couleur',pg.evaluate("document.querySelectorAll('#pr path[fill^=rgb]').length>50"),True);egal('tracé sans pente au départ','rgb(208,56,111)' in traits(),False);ph('fiche')
    # Revêtement et voies : longueurs attendues à 60 m près
    pg.evaluate("sv.scrollTop=9999");pg.wait_for_selector('#fsol .fba');s=txt('#fsol');print('     ',s.replace('\n',' | '));dit('voies',s,'Revêtu','Non revêtu','Non précisé','Rue ou petite route','Chemin carrossable','Sentier','Hors des chemins connus','370 m');egal('ni voie ferrée ni chemin croisé',['Piste cyclable' in s,'Chemin piéton' in s],[False,False])
    pc=[int(x) for x in re.findall(r'(\d+) %',s)];egal('totaux proches de 100 %',abs(sum(pc)-200)<=4,True);ph('revetement');egal('zones à toucher',pg.evaluate("[...document.querySelectorAll('#sv button')].filter(e=>e.offsetParent&&!e.matches('.lk')&&e.offsetHeight<44).map(e=>e.id+e.className)"),[])
    egal('sol surtout inconnu : types de voies d’abord',[t.strip() for t in pg.locator('#fsol h3').all_inner_texts()],['Types de voies','Revêtement']);pg.locator('#fsol .fvo[aria-label$="Types de voies"]').click();pg.wait_for_timeout(500);T=traits();egal('voies sur la carte',[x in T for x in('#6f8f9e','#8a5a2b','#c27a12','#a83279')],[True]*4);egal('fiche à moitié : la carte se voit',pg.evaluate(f"sv.offsetHeight<={W[1]}*.56"),True);dit('légende au-dessus du profil',txt('#ftl'),'Sentier','Retirer');egal('plus la légende de la pente',pg.is_visible('#ptq'),False);ph('voies-carte')
    pg.click('#ftl button');pg.wait_for_timeout(200);egal('couleurs retirées','#8a5a2b' in traits(),False)
    # Passages
    pg.evaluate("document.getElementById('so-p').click()");pg.wait_for_timeout(300);s=txt('#sop');print('     ',s.replace('\n',' | ')[:330]);egal('dans l’ordre',[s.index(x) for x in('Le Village','Refuge du Milieu','Col de l')]==sorted(s.index(x) for x in('Le Village','Refuge du Milieu','Col de l')),True)
    h=[int(a or 0)*60+int(m) for a,m in re.findall(r'(?:(\d+) h )?(\d\d?)(?: min)?(?=\n|$)',s)];dit('altitude et montée',s,'2 345 m','m montés');pg.evaluate("sv.scrollTop=300");ph('passages')
    pg.evaluate("[...document.querySelectorAll('#sop button')].find(b=>b.textContent.includes('Refuge')).click()");pg.wait_for_timeout(900);dit('curseur au refuge',txt('#pl'),'Refuge du Milieu','1 720 m');q=pg.evaluate("(r=>[r.x,r.y])(document.querySelector('.cu').getBoundingClientRect())");egal('le refuge est visible au-dessus de la fiche',0<q[0]<W[0] and 60<q[1]<pg.evaluate("sv.getBoundingClientRect().top"),True);ph('refuge')
    # Photos
    pg.evaluate("document.getElementById('so-f').click()");pg.wait_for_selector('.fga button');egal('deux photos : ni loin, ni plan, ni sans licence',pg.locator('.fga button').count(),2);pg.evaluate("sv.scrollTop=300");ph('photos')
    pg.locator('.fga button').nth(1).click();pg.wait_for_selector('.fph img');s=txt('.fph');dit('auteur et licence',s,'Refuge du Milieu','Photo : Zoé','CC BY-SA 4.0','Wikimedia Commons','Le refuge au printemps','2019');egal('rien d’exécuté',pg.evaluate('window.__xss'),None);ph('photo')
    # Retour : photo, puis onglet, puis fiche
    pg.evaluate('window.retour()');pg.wait_for_timeout(300);egal('retour aux photos',[pg.is_visible('#gd'),pg.get_attribute('#so-f','aria-selected')],[False,'true']);pg.evaluate('window.retour()');pg.wait_for_timeout(300);egal('retour aux passages',pg.get_attribute('#so-p','aria-selected'),'true');pg.evaluate('window.retour()');pg.wait_for_timeout(300);egal('retour aux détails',[pg.is_visible('#sv'),pg.get_attribute('#so-d','aria-selected')],[True,'true'])
    # Rouvrir ne redemande rien
    k=len([u for u in D_ if 'openfreemap' in u]);ouvre('rando');egal('gardé sur l’appareil',len([u for u in D_ if 'openfreemap' in u]),k);egal('revêtement tout de suite',pg.locator('#fsol .fba').count(),2)
    # À ski : pas de revêtement. Sans altitudes : passages et voies, sans temps
    ouvre('ski');egal('pas de revêtement à ski',pg.is_visible('#fsol'),False);dit('pente de la trace',txt('#ptl'),'pas celle du versant')
    ouvre('vtt');dit('sans altitudes',txt('#si'),'4,1 km');egal('pas de profil',pg.is_visible('#pr'),False);pg.evaluate("document.getElementById('so-p').click()");dit('passages sans altitude',txt('#sop'),'Refuge du Milieu')
    # Long : seulement si on le demande
    k=len([u for u in D_ if '/14/' in u]);ouvre('gravel');dit('long : on demande',txt('#fsol'),'Lire le revêtement');egal('peu de tuiles',len([u for u in D_ if '/14/' in u])-k<12,True)
    # Réseau muet
    ETAT_.update(tuiles=False,photos=False);pg.evaluate("delete localStorage['alpes.fiches']");pg.reload();pg.wait_for_timeout(1300);ouvre('rando');dit('panne dite',txt('#fsol'),'n’ont pas pu être lus','Réessayer');pg.evaluate("document.getElementById('so-p').click()");dit('lieux en panne : dit, et rien de faux gardé',txt('#sop'),'pas pu être lus','Réessayer');egal('rien gardé','pas' in (pg.evaluate("localStorage['alpes.fiches']") or ''),False);ph('panne-lieux');pg.evaluate("document.getElementById('so-f').click()");pg.wait_for_timeout(400);dit('photos en panne',txt('#sof'),'pas pu être lues','Réessayer');ph('panne')
    ETAT_.update(tuiles=True,photos=True,geo=[]);pg.evaluate("document.querySelector('#sof .fbt').click()");pg.wait_for_timeout(500);dit('aucune photo',txt('#sof'),'Aucune photo libre');pg.evaluate("document.getElementById('so-d').click();document.querySelector('#fsol .fbt').click()");pg.wait_for_selector('#fsol .fba')
    c.close()
print('errors',er)
