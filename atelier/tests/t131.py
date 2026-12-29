# Lieux à voir : absents de loin, les plus connus d'abord puis tous en zoomant ; fiche avec photo, auteur et texte ; texte étranger, panne, lieu nu ; enregistrer ; éteindre ; tracer au travers ; 3D ; copie sans lieux
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json,urllib.parse
P0=(45.905,6.884)
LI=[{'i':'n1','g':'c','n':'Cascade <b>du Test</b>','m':[45.905,6.884],'r':3,'a':1540,'h':35,'q':'Q1','w':'fr:Cascade du Test'},
    {'i':'w2','g':'l','n':'lac Bleu','m':[45.925,6.92],'r':2,'q':'Q2'},
    {'i':'n3','g':'v','n':'Belvédère','m':[45.89,6.86],'r':1,'d':45,'a':1900},
    {'i':'n4','g':'v','m':[45.9092,6.8890],'d':360},
    {'i':'n5','g':'v','n':'Collé à la cascade','m':[45.90505,6.88405]},
    {'i':'n7','g':'n','n':'Grotte Renommée','m':[45.9,6.879],'q':'Q2','w':'fr:Disparu'},
    {'i':'n6','g':'z','n':'Genre inconnu','m':[45.90,6.89],'r':3}]
CAS={'v':'oui','wiki':'oui'};vus=[]
PH=sol(0,(90,150,200))
def rt2(r):
  u=urllib.parse.unquote(r.request.url)
  if '/donnees/' in u:
    if u.endswith('index.json'):return r.fulfill(json={'format':1,'abris':{'date':'2026-12-29','cases':['13/91']},**({'lieux':{'date':'2026-12-29','cases':['13/91']}} if CAS['v']=='oui' else {})},headers=H)
    if 'abris/13-91' in u:__import__('time').sleep(2);return r.fulfill(json=[{'i':'n9','n':'Refuge Voisin','k':'r','m':[45.9002,6.8792],'a':1900}],headers=H)
    if 'lieux/13-91' in u:return r.fulfill(json=LI,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  if 'wikidata' in u or 'wikipedia' in u or 'wikimedia' in u:
    vus.append(u)
    if CAS['wiki']=='panne':return r.abort()
    if 'wbgetclaims' in u:return r.fulfill(json={'claims':{'P18':[{'mainsnak':{'datavalue':{'value':'Ma photo.jpg'}}}]} if 'Q1' in u else {}},headers=H)
    if 'wbgetentities' in u:return r.fulfill(json={'entities':{'Q2':{'sitelinks':{'itwiki':{'title':'Lago Blu'}}}}},headers=H)
    if 'commons' in u:return r.fulfill(json={'query':{'pages':{'5':{'imageinfo':[{'thumburl':'https://thumb.wikimedia.org/x/500px-Ma.jpg','descriptionurl':'https://commons.wikimedia.org/wiki/File:Ma.jpg','extmetadata':{'Artist':{'value':'<a href="x"><img src=x onerror="window.__mal=1">Anne Photo</a>'},'LicenseShortName':{'value':CAS.get('lic','CC BY-SA 4.0')}}}]}}}},headers=H)
    if 'thumb.' in u:return r.fulfill(body=PH,headers={**H,'content-type':'image/png'})
    if 'Disparu' in u:return r.fulfill(status=404,body='',headers=H)
    if 'summary' in u:return r.fulfill(json={'extract':'Une belle <i>chute</i> d’eau.' if 'fr.' in u else 'Un bel lago.','type':'standard'},headers=H)
  return rt(r)
PAGE=open(os.path.join(ICI,'..','..','index.html')).read();assert PAGE.count('const LIEUX=(')==1
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.route(re.compile('8124/index.html'),lambda r:r.fulfill(body=PAGE.replace('const LIEUX=(','const LIEUX=window.__LX=('),headers={'content-type':'text/html; charset=utf-8'}))
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t131-{TH}-{N[0]:02d}-{n}.png')
    def neuf(z=14,cas='oui',wiki='oui',plus=None):
      CAS['v']=cas;CAS['wiki']=wiki;vus.clear();pg.goto('http://localhost:8124/version.json')
      pg.evaluate("([t,z,p])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']=`[45.905,6.884,${z}]`;for(const k in p||{})localStorage[k]=p[k]}",[TH,z,plus])
      pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(2600)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    noms=lambda:sorted(pg.evaluate("[...document.querySelectorAll('.lvu')].map(e=>e.getAttribute('aria-label'))"))
    kl=lambda:pg.inner_text('#kl').replace('\u202f',' ').replace('\xa0',' ')
    # Apparition au zoom
    neuf(10);egal('rien de loin',noms(),[]);ph('zoom10')
    pg.evaluate("document.querySelector('#zi').click()");pg.wait_for_timeout(1200);egal('zoom 11 : les plus connus',noms(),['Cascade <b>du Test</b>, cascade'])
    pg.evaluate("document.querySelector('#zi').click()");pg.wait_for_timeout(1200);egal('zoom 12',len(noms()),2)
    pg.evaluate("document.querySelector('#zi').click()");pg.wait_for_timeout(1200);egal('zoom 13',len(noms()),3);ph('zoom13')
    pg.evaluate("document.querySelector('#zi').click()");pg.wait_for_timeout(1200);egal('zoom 14 : même les sans nom, pas les superposés',[('Point de vue' in noms()),any('Collé' in x for x in noms())],[True,False]);ph('zoom14')
    for _ in range(3):pg.evaluate("document.querySelector('#zo').click()");pg.wait_for_timeout(900)
    egal('dézoomé : ils repartent',len(noms()),1);pg.evaluate("document.querySelector('#zo').click()");pg.wait_for_timeout(900);egal('puis plus rien',noms(),[])
    egal('rien demandé à Wikimedia avant une fiche',vus,[])
    # Fiche
    neuf();z=pg.evaluate("(()=>{const r=document.querySelector('.lvu').getBoundingClientRect(),q=getComputedStyle(document.querySelector('.lvu'),'::after');return[r.width+parseFloat(q.left)*-1+parseFloat(q.right)*-1>=44]})()");egal('zone à toucher',z,[True])
    pg.locator('.lvu[aria-label^=Cascade]').click();pg.wait_for_selector('#kl .lph img');pg.wait_for_timeout(500);dit('fiche',kl(),'Cascade <b>du Test</b>','1 540 m','35 m de haut','Une belle <i>chute</i> d’eau.','Anne Photo, CC BY-SA 4.0','Wikipédia','OpenStreetMap','Enregistrer ce point');egal('rien d’exécuté',pg.evaluate('window.__mal'),None);egal('image vue',pg.evaluate("document.querySelector('.lph img').naturalWidth>0"),True);egal('ne déborde pas',pg.evaluate("kl.scrollWidth-kl.clientWidth"),0);ph('fiche')
    n=len(vus);pg.evaluate('window.retour()');pg.wait_for_timeout(300);egal('retour ferme',pg.is_visible('#kl'),False);pg.locator('.lvu[aria-label^=Cascade]').click();pg.wait_for_timeout(500);egal('relue sans rien redemander',[len([x for x in vus if 'thumb.' not in x])<=n,pg.locator('.lph').count()],[True,1])
    # Point de vue sans nom, sans article
    neuf();pg.locator('.lvu[aria-label="Point de vue"]').click();pg.wait_for_timeout(400);dit('lieu nu',kl(),'Point de vue','Vue vers le nord','Personne n’a encore décrit');ph('lieu-nu')
    neuf();pg.locator('.lvu[aria-label^=Grotte]').click();pg.wait_for_timeout(700);dit('article disparu : l’autre langue',kl(),'Un bel lago.');egal('pas dit en panne','pas pu' in kl(),False)
    # Texte étranger, sans photo
    neuf(12);pg.locator('.lvu[aria-label^=Lac]').click();pg.wait_for_timeout(700);dit('texte étranger',kl(),'Lac Bleu','en italien','Un bel lago.');egal('pas de photo',pg.locator('.lph').count(),0)
    # Licence absente : photo cachée ; panne : dite, puis réessayée
    CAS['lic']='';neuf();pg.locator('.lvu[aria-label^=Cascade]').click();pg.wait_for_timeout(700);egal('sans licence, pas de photo',pg.locator('.lph').count(),0);dit('le texte reste',kl(),'Une belle');CAS.pop('lic')
    neuf(wiki='panne');pg.locator('.lvu[aria-label^=Cascade]').click();pg.wait_for_timeout(700);dit('panne dite',kl(),'n’a pas pu être lu','Enregistrer ce point');CAS['wiki']='oui';pg.evaluate('window.retour()');pg.wait_for_timeout(300);pg.locator('.lvu[aria-label^=Cascade]').click();pg.wait_for_timeout(700);egal('réessayée',pg.locator('.lph').count(),1)
    # Enregistrer
    pg.locator('#kl button',has_text='Enregistrer ce point').click();pg.wait_for_timeout(400);egal('point prêt',[pg.input_value('#pn'),pg.is_visible('#pin')],['Cascade <b>du Test</b>',True]);ph('enregistrer')
    # Éteindre, et ça reste éteint
    neuf();pg.click('#op');pg.locator('#lv').scroll_into_view_if_needed();ph('panneau');pg.click('#lv');pg.wait_for_timeout(400);egal('éteint',[noms(),pg.get_attribute('#lv','aria-pressed')],[[],'false']);pg.reload();pg.wait_for_timeout(2600);egal('toujours éteint',noms(),[])
    pg.click('#op');pg.click('#lv');pg.wait_for_timeout(900);egal('rallumé',len(noms())>1,True)
    # Un refuge arrivé après coup prend la place : le lieu collé s'efface, puis revient quand les refuges s'éteignent
    neuf();av=any('Grotte' in x for x in noms());pg.click('#op');pg.click('#ri');pg.wait_for_timeout(4500);la=pg.locator('.rif:not(.lvu)').count()>0;pd=any('Grotte' in x for x in noms());pg.click('#ri');pg.wait_for_timeout(700);egal('refuge d’abord',[av,la,pd,any('Grotte' in x for x in noms())],[True,True,False,True])
    # Pendant un tracé, le doigt passe au travers
    neuf(plus={'zU':'1','zD':json.dumps({'points':{},'routes':{},'folders':{},'prefs':{'profil':{'acts':['rando'],'maj':1}}})});pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(300);pg.click('#rg [data-a=rando]');pg.click('#rn');pg.click('#rn');pg.wait_for_timeout(500);x=pg.evaluate("(()=>{const r=document.querySelector('.lvu i').getBoundingClientRect();return[r.x+15,r.y+15]})()");pg.mouse.click(*x);pg.wait_for_timeout(500);egal('étape posée, pas de fiche',[pg.locator('.wp').count()>=1,pg.is_visible('#kl')],[True,False])
    # Copie sans lieux : silence à l'ouverture, message si on les demande
    neuf(cas='sans');egal('rien, sans message',[noms(),'lieux' in (pg.inner_text('#msg') if pg.is_visible('#msg') else '')],[[],False]);pg.click('#op');pg.click('#lv');pg.click('#lv');pg.wait_for_timeout(800);dit('dit pourquoi',pg.inner_text('#msg'),'pas encore dans l’appli')
    # Pour la fiche d'un itinéraire : les lieux au bord d'un tracé, dans son ordre, calque éteint compris
    neuf(plus={'alpes.lieux':'0'});A=pg.evaluate("__LX.autour([[45.89,6.8605,1900],[45.898,6.8790,1700],[45.9052,6.8835,1540],[45.92,6.90,1600]]).then(L=>L.map(o=>[o.n,o.k,o.d<=150,o.icone]))");egal('au bord du tracé',[[a[0],a[1]] for a in A][:3],[['Belvédère',0],['Grotte Renommée',1],['Cascade <b>du Test</b>',2]]);egal('tous proches',all(a[2] for a in A),True);egal('tracé vide',pg.evaluate('__LX.autour([])'),[])
    pg.evaluate("__LX.autour([[45.89,6.8605],[45.8901,6.861]]).then(L=>L[0].ouvrir())");pg.wait_for_timeout(500);dit('ouvre la fiche',kl(),'Belvédère')
    # 3D
    neuf();pg.click('#td');pg.wait_for_timeout(8000);egal('3D',pg.locator('#gl .lvu').count()>=1,True);ph('3d');pg.click('#td');pg.wait_for_timeout(1500);egal('retour à plat',[pg.locator('#gl .lvu').count(),len(noms())>1],[0,True])
    c.close()
  b.close()
print('errors',er)
