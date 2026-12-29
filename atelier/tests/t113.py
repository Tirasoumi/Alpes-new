# Reconnaître les sommets : relief factice, noms visibles ou cachés, boussole d'Android et d'iPhone, calage au doigt, appareil photo refusé, sans position, sans copie du robot, sans réseau
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json,math,mapbox_vector_tile
# Un plateau à 1 000 m et trois pointes : au nord 2 500 m (elle en cache une autre, plus loin), à l'est 3 000 m, au sud 1 800 m
LA,LO=45.9,6.87;k=math.cos(math.radians(LA))*111195
PICS=[('Pic <b>Nord</b>',LA+5000/111195,LO,2500),('Le Caché',LA+9000/111195,LO,2000),('Dent de l’Est',LA,LO+10000/k,3000),('Sans Altitude',LA-4000/111195,LO,1800)]
def relief(z,x,y):
  n=2**z;X=(x+(np.arange(256)+.5)/256)/n*360-180;Y=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+(np.arange(256)+.5)/256)/n))));lo,la=np.meshgrid(X,Y);h=np.full((256,256),1000.)
  for _,a,o,s in PICS:h=np.maximum(h,s-np.hypot((la-a)*111195,(lo-o)*k)*.9)
  v=h+32768;q=io.BytesIO();Image.fromarray(np.dstack([v//256,v%256,(v%1)*256]).astype('uint8')).save(q,'PNG');return q.getvalue()
CAS={'copie':True,'ofm':'oui','relief':True};DEM={};VU=[]
def rt2(r):
  u=r.request.url;m=re.search(r'terrarium/(\d+)/(\d+)/(\d+)',u)
  if m:
    if not CAS['relief']:return r.abort()
    t=tuple(map(int,m.groups()));VU.append(t);DEM[t]=DEM.get(t) or relief(*t);return r.fulfill(body=DEM[t],content_type='image/png',headers=H)
  if 'openfreemap' in u:
    if CAS['ofm']=='panne':return r.fulfill(status=503,body='',headers=H)
    m=re.search(r'/(\d+)/(\d+)/(\d+)\.pbf',u)
    if not m:return r.fulfill(json={'tiles':['https://tiles.openfreemap.org/planet/x/{z}/{x}/{y}.pbf']},headers=H)
    z,x,y=map(int,m.groups());n=2**z;F=[]
    for nom,a,o,s in PICS:
      X=(o+180)/360*n-x;Y=(1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*n-y
      if 0<=X<1 and 0<=Y<1:F.append({'geometry':f'POINT({round(X*4096)} {round(Y*4096)})','properties':{'class':'peak','name':nom,'ele':s}})
    return r.fulfill(body=mapbox_vector_tile.encode([{'name':'mountain_peak','features':F}],default_options={'y_coord_down':True}),headers=H)
  if '/donnees/' in u:
    if u.endswith('index.json') and CAS['copie']:return r.fulfill(json={'format':1,'cimes':{'date':'x','cases':['13/91','14/91']}},headers=H)
    if 'cimes/' in u and CAS['copie']:c=re.search(r'cimes/(\d+)-(\d+)',u);return r.fulfill(json=[[n,a,o,0 if n=='Sans Altitude' else s] for n,a,o,s in PICS if (int(o*2),int(a*2))==tuple(map(int,c.groups()))],headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-fake-device-for-media-stream'])
  for TH,W,HA in [x for x in (('jour',390,800),('nuit',360,640)) if x[0] in sys.argv[1:] or not {'jour','nuit'}&set(sys.argv[1:])]:
    N=[0]
    def neuf(perm=('geolocation','camera'),geo=(LA,LO),cap=True):
      global c,pg
      c=b.new_context(viewport={'width':W,'height':HA},has_touch=True,device_scale_factor=2,permissions=list(perm),service_workers='block',**({'geolocation':{'latitude':geo[0],'longitude':geo[1],'accuracy':8}} if geo else {}));pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2)
      pg.goto('http://localhost:8124/version.json');pg.evaluate("([t,v])=>{localStorage['alpes.theme']=t;localStorage['alpes.view']=v;localStorage['alpes.pos.dem']='9'}",[TH,f'[{LA},{LO},13]']);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500)
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t113-{TH}-{N[0]:02d}-{n}.png')
    noms=lambda:sorted(pg.evaluate("[...document.querySelectorAll('#pan b')].map(e=>e.textContent)"));pab=lambda:pg.inner_text('#pab').replace('\u202f',' ');cap=lambda:pg.inner_text('#pah')
    def tenir(alpha,beta=90,gamma=0,iphone=None,n=40):
      pg.evaluate("""async([a,b,g,i,n])=>{for(let k=0;k<n;k++){const e=new Event(i==null?'deviceorientationabsolute':'deviceorientation');Object.assign(e,{alpha:a,beta:b,gamma:g});if(i!=null)Object.assign(e,{webkitCompassHeading:i,webkitCompassAccuracy:10});dispatchEvent(e);if(i==null&&!window.SEULE)dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha:a+(window.BRUT||77),beta:b,gamma:g}));await new Promise(r=>setTimeout(r,8))}}""",[alpha,beta,gamma,iphone,n]);pg.wait_for_timeout(500)
    def pret():pg.wait_for_function("document.querySelector('#pah').textContent&&!/Calcul/.test(document.querySelector('#pab').textContent)",timeout=30000);pg.wait_for_timeout(700)
    # Avec l'appareil photo et la boussole
    neuf();r=pg.evaluate("(()=>{const r=cim.getBoundingClientRect(),n=nav.getBoundingClientRect();return[r.width>=44&&r.height>=44,r.bottom<n.top,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('button')?.id]})()");egal('bouton libre',r,[True,True,'cim']);ph('carte')
    pg.click('#cim');pret();pg.evaluate("dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha:220,beta:90,gamma:0}))");egal('image de l’appareil photo',pg.evaluate("!pvi.hidden&&pvi.videoWidth>0"),True);tenir(0);dit('boussole',pab(),'les noms se calent sur les crêtes','OpenStreetMap')
    egal('vers le nord, écart magnétique compris',cap(),'N 3°');egal('au nord : l’un visible, l’autre caché, texte neutralisé',noms(),['Pic <b>Nord</b>']);ph('nord')
    tenir(270);egal('vers l’est',(cap(),noms()),('E 93°',['Dent de l’Est']))
    # Le nom est à sa place : 3,3° à gauche du centre, à l'échelle de l'image
    pt=pg.evaluate("(()=>{const r=document.querySelector('#pan button').getBoundingClientRect();return r.x+r.width/2})()");vw,vh=pg.evaluate("[pvi.videoWidth,pvi.videoHeight]");F=max(W/vw,HA/vh)*max(vw,vh)/2/math.tan(math.radians(33.5));egal('nom posé au bon endroit',abs(pt-(W/2-F*math.tan(math.radians(3.27))))<6,True)
    tenir(0,90);y=pg.evaluate("document.querySelector('#pan button').getBoundingClientRect().y");egal('horizon haut dans l’image : le nom passe dessous',(cap(),y>70,noms()),('N 3°',True,['Pic <b>Nord</b>']));ph('horizon-haut')
    tenir(270,60);egal('téléphone penché : même direction',cap(),'E 93°');tenir(270,90)
    # Caler au doigt : 100 points vers la droite
    pg.mouse.move(200,400);pg.mouse.down();pg.mouse.move(250,400);pg.mouse.move(300,400);pg.mouse.up();pg.wait_for_timeout(400);egal('calé au doigt',cap(),f'E {round(93.27-math.degrees(100/F))}°')
    tenir(270);egal('le calage reste',cap(),f'E {round(93.27-math.degrees(100/F))}°')
    pg.locator('#pan button').first.click();dit('fiche',pab(),'Dent de l’Est','3 000 m','10 km','à l’est');ph('fiche');egal('zones à toucher',pg.evaluate("[...document.querySelectorAll('#pano button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).length"),0)
    # Verrouiller un sommet reconnu : on le vise, il reste au milieu ; ensuite ni le doigt ni la boussole déviée ne bougent les noms
    def verrou(nom):pg.locator('#pab button',has_text=nom).click();pg.wait_for_timeout(400)
    def capteurs(vrai,ecart,n=30,brut=77):
      pg.evaluate("async([v,e,n,o])=>{window.BRUT=o;for(let k=0;k<n;k++){for(const[t,a]of[['deviceorientation',v+o],['deviceorientationabsolute',v+e]])dispatchEvent(Object.assign(new Event(t),{alpha:a,beta:90,gamma:0}));await new Promise(r=>setTimeout(r,8))}}",[vrai,ecart,n,brut]);pg.wait_for_timeout(500)
    milieu=lambda:pg.evaluate("(()=>{const r=[...document.querySelectorAll('#pan button')].find(e=>/Est/.test(e.textContent)).getBoundingClientRect();return Math.round(r.x+r.width/2)})()")
    avant=cap();verrou('Viser');dit('visée',pab(),'dans le rond');egal('au milieu',(cap(),milieu()),('E 90°',W//2));capteurs(280,0);egal('le téléphone tourne, le sommet reste au milieu',(cap(),milieu(),noms()),('E 90°',W//2,['Dent de l’Est']));ph('visee')
    egal('visée : zones à toucher',pg.evaluate("[...document.querySelectorAll('#pano button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44||e.scrollWidth>e.clientWidth)).length"),0)
    pg.evaluate('retour()');egal('visée annulée',(pg.is_visible('#pano'),'Dent' in pab(),'rond' in pab()),(True,True,False));capteurs(270,0);egal('calage d’avant rendu',cap(),avant)
    verrou('Viser');tenir(270,60);verrou('Verrouiller');dit('mauvaise hauteur dite',pab(),'bonne hauteur');capteurs(280,0);verrou('Verrouiller');dit('verrouillé',pab(),'Calé sur Dent de l’Est');ph('verrouille')
    pg.mouse.move(200,300);pg.mouse.down();pg.mouse.move(300,300,steps=3);pg.mouse.up();pg.wait_for_timeout(300);egal('le doigt ne déplace plus',cap(),'E 90°')
    capteurs(280,25);egal('boussole déviée : le repère tient',cap(),'E 90°')
    pg.wait_for_timeout(700);pg.evaluate('SEULE=1');tenir(300);pg.evaluate('SEULE=0');egal('téléphone immobile, boussole seule : le repère tient',cap(),'E 90°');capteurs(280,25);verrou('Recaler');capteurs(280,25);verrou('Annuler');pg.evaluate('retour()') if 'Voir sur' in pab() else 0;egal('recalage annulé, boussole déviée',cap(),'E 90°')
    pg.set_viewport_size({'width':740,'height':360});verrou('Recaler');egal('couché : le rond est dégagé',pg.evaluate("(()=>{const r=pab.firstChild.getBoundingClientRect(),b=document.querySelector('#pan button').getBoundingClientRect();return[r.left>innerWidth/2+30,b.bottom<innerHeight/2-26,r.top>=0]})()"),[True,True,True]);ph('couche');verrou('Annuler');pg.evaluate('retour()') if 'Voir sur' in pab() else 0;pg.set_viewport_size({'width':W,'height':HA});pg.wait_for_timeout(300)
    capteurs(10,25);egal('un quart de tour : les autres suivent',(cap(),noms()),('N 0°',['Pic <b>Nord</b>']));capteurs(280,0)
    pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");pg.wait_for_timeout(600);capteurs(280,0,30,140);egal('après une veille, le repère tient',(cap(),'Calé' in pab(),pg.is_visible('#pvi')),('E 90°',True,True));dit('pause dite',pab(),'Après la pause')
    verrou('Recaler');dit('viser à nouveau',pab(),'dans le rond');verrou('Annuler');pg.evaluate('retour()') if 'Voir sur' in pab() else 0;pg.wait_for_timeout(300);dit('repère rendu',pab(),'Calé sur')
    verrou('Déverrouiller');egal('déverrouillé','Calé' in pab(),False);pg.mouse.move(40,200);pg.mouse.down();pg.mouse.move(100,200,steps=3);pg.mouse.up();pg.wait_for_timeout(300);egal('le doigt cale de nouveau',cap()!='E 90°',True);tenir(280);pg.locator('#pan button').first.click()
    pg.evaluate('retour()');egal('retour : la fiche se ferme',(pg.is_visible('#pano'),'Dent' in pab()),(True,False));pg.click('#paf');pg.wait_for_timeout(300);egal('dessin : caméra coupée',pg.evaluate("pvi.srcObject===null&&pvi.hidden"),True);ph('dessin')
    tenir(180);dit('sans altitude',' '.join(noms()),'Sans Altitude');pg.locator('#pan button').first.click();dit('altitude inconnue dite',pab(),'Altitude inconnue','au sud')
    pg.locator('#pab .k').click();pg.wait_for_timeout(500);egal('sur la carte',(pg.is_visible('#pano'),pg.inner_text('#msg')[:13]),(False,'Sans Altitude'));ph('sur-la-carte')
    # Rouvrir : tout repart à zéro. Fermer pendant le calcul ne laisse rien
    pg.click('#cim');pret();egal('dessin retenu',pg.is_visible('#pvi'),False);pg.click('#pax');pg.click('#cim');pg.click('#pax');pg.wait_for_timeout(1500);egal('fermé',(pg.is_visible('#pano'),pg.evaluate("document.querySelectorAll('#pan button').length")),(False,0))
    # Sans réseau : l'endroit déjà vu s'ouvre
    pg.evaluate("localStorage['alpes.cim.vue']=''");CAS['relief']=False;pg.reload();pg.wait_for_timeout(1500);pg.click('#cim');pret();tenir(0);egal('déjà vu, sans réseau',noms(),['Pic <b>Nord</b>']);CAS['relief']=True
    # iPhone : alpha part de n'importe où, la boussole est à part
    pg.click('#pax');pg.click('#cim');pret();tenir(123,90,0,90,80);egal('iPhone vers l’est',cap(),'E 93°');pg.evaluate("localStorage['alpes.cim.vue']=''");pg.click('#paf') if not pg.is_visible('#pvi') else 0;pg.wait_for_timeout(800);pg.locator('#pan button').first.click();pg.locator('#pab button',has_text='Viser').click();pg.locator('#pab button',has_text='Verrouiller').click();tenir(123,90,0,110,80);egal('iPhone verrouillé : boussole déviée sans effet',cap(),'E 90°');c.close()
    # Position imprécise : dite
    neuf();c.set_geolocation({'latitude':LA,'longitude':LO,'accuracy':1800});pg.click('#cim');pret();dit('position imprécise dite',pab(),'Position approximative','peuvent être faux');c.close()
    # Appareil photo refusé, pas de boussole
    neuf(('geolocation',));pg.click('#cim');pret();dit('refus dit',pab(),'n’est pas autorisé','horizon dessiné','glisser');egal('tourné vers un sommet',len(noms())>0,True);ph('refus');x=cap();pg.focus('#pac');pg.keyboard.press('ArrowRight');pg.wait_for_timeout(200);egal('clavier',cap()!=x,True);c.close()
    # Appli Android sans l'autorisation
    neuf();pg.evaluate("window.Native={niveau:1}");pg.click('#cim');pret();dit('appli Android actuelle',pab(),'nouvelle version de l’appli Android');egal('pas de bouton Photo',pg.is_visible('#paf'),False);c.close()
    # Sans position, puis depuis la carte ; relief en panne ; noms absents
    CAS.update(copie=False,ofm='panne');neuf(('camera',),None);pg.click('#cim');pg.wait_for_timeout(1500);dit('sans position',pab(),'introuvable','Utiliser la carte');ph('sans-position');CAS['relief']=False;pg.locator('#pab .k').click();pg.wait_for_function("/relief n/.test(pab.textContent)");CAS['relief']=True;pg.locator('#pab .k').click();pret();dit('noms absents dits',pab(),'milieu de la carte','n’ont pas pu se charger');ph('sans-noms');c.close()
    CAS['ofm']='oui';neuf();pg.click('#cim');pret();tenir(0);egal('sans copie du robot : OpenFreeMap',noms(),['Pic <b>Nord</b>']);CAS['copie']=True;c.close()
  print('tuiles de relief par horizon :',len(set(VU)));b.close()
print('errors',er)
