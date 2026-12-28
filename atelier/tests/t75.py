# Alpinisme : refuges de départ sur la carte, choix d'une course, fiche avec sa description, horaire, sorties publiées. La base est factice ; les vraies règles sont essayées par regles.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
HUTS=[{'i':11,'n':'Refuge des Cosmiques','m':[45.905,6.884],'a':2516,'t':'hut','g':'','p':45,'h':0,'u':'','e':{},'r':[501,502,503,504,505]},{'i':12,'n':'Bivouac du Test','m':[45.913,6.891],'a':2900,'t':'bivouac','g':'','p':0,'h':6,'u':'','e':{},'r':[502]},{'i':13,'n':'Gîte sans course','m':[45.899,6.876],'a':1200,'t':'gite','g':'','p':0,'h':6,'u':'','e':{},'r':[505]}]
CC={'501':[501,'Aiguille du Tour : Sommet S par le col (voie normale)','ski,neige','F 3.1 II',840,3540,3,'E','13.28.fr'],'502':[502,'Aiguille Verte : Couloir','neige,alpi','D+ III 4+',1100,4122,4,'S,SW','1.1.en'],'503':[503,'Pointe : Sans chiffres','alpi','PD+ 3c',0,0,1,'','1.1.fr'],'504':[504,'Grande Face : Directe','alpi','ABO- V 7a>6b A2',900,3800,2,'NW','1.1.fr'],'505':[505,'Balade du lac','rando','T2',300,2300,2,'N','1.1.fr']}
SO=[CC['501']+[[45.899,6.879],[[11,'Refuge des Cosmiques','13/91','hut']]],[506,'Aiguille du Tour : Arête de la Table','alpi','PD+ 4a',1200,3544,3,'E','1.1.fr',[45.8991,6.8791],[]]]
TX={506:{'t':{'g':1,'l':[[[45.88,6.86],[45.89,6.87],[45.899,6.879]]]},'v':'1.1.fr','l':'fr','d':'Du parking, monter.','ac':[['Le Tour',1453]]},501:{'v':'13.28.fr','l':'fr','s':'Course d’initiation.','d':'## Montée\nMonter la rive droite <b>x</b>.\n- Variante S\n\nL1 · 4c · Dalle','r':'Attention à la rimaye.','z':2702,'dd':100,'gl':'glacier_safety_gear','j':'1,2'},502:{'v':'1.1.en','l':'en','d':'Climb the couloir.','gl':'no'},504:{'v':'1.1.fr','l':'fr','g':'Friends.'}}
def rt3(r):
  u=r.request.url
  if 'hiking.waymarked' in u or 'waymarkedtrails.org/hiking' in u:C['rando']+=1
  if '/donnees/' in u:
    f=u.split('/donnees/')[1];C[f]+=1
    if M.get('copie')=='down':return r.abort()
    if f=='index.json':return r.fulfill(json={'format':1,'ski':{'date':'2026-12-24','cases':[],'trous':[]},'c2c':{'date':'2026-12-24','cases':['13/91']},**({} if M.get('sans') else {'courses':{'date':'2026-12-24','nombre':3,'cases':['13/91']}})},headers=H)
    if f=='c2c/13-91.json':return r.fulfill(json={'h':HUTS,'c':CC},headers=H)
    if f=='sommets/13-91.json':return r.fulfill(json=SO,headers=H)
    if f.startswith('courses/'):
      if M.get('texte')=='down':return r.abort()
      n=int(f[8:-5]);return r.fulfill(json={str(k):v for k,v in TX.items() if k%200==n},headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
def so(u,a,d,s,e,t,**k):return {**pas(u,a,d,s,e,t,**k),'r':'c501'}
Z0={'P':{'s1':so('lea','Lea_randos',DD(-40),'o',{'co':1,'ter':['reg','nei'],'ho':'Départ 4 h 30','mat':'Crampons'},'Belle course. <b>y</b>'),'s2':so('tom','Tom',DD(-90),'x',{'co':3,'ter':['pas','inconnu']},'')},'prof':{},'cont':{},'sig':{},'bloq':{},'ph':{}}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok';C.clear()
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR',permissions=['clipboard-read','clipboard-write']);pg=c.new_page();pg.set_default_timeout(6000);pg.set_default_navigation_timeout(30000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK+"delete navigator.__proto__.share;");pg.route(re.compile('^https'),rt3);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['alpi','ski']}}})}",[Z0,TH]);pg.reload();pg.wait_for_timeout(1500)
    if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t75-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));gd=lambda:net(pg.inner_text('#gd'));msg=lambda:pg.inner_text('#msg');MK=lambda:pg.evaluate("[...document.querySelectorAll('.crs')].map(e=>e.getAttribute('aria-label')).sort()")
    def zones(n):
      egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd:not([hidden]) :is(button,input),#kl:not([hidden]) button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)&&!e.closest('.cachee,.ph')).map(e=>e.textContent||e.id)"),[]);egal('déborde : '+n,pg.evaluate("[gd.scrollWidth-gd.clientWidth,kl.scrollWidth-kl.clientWidth]"),[0,0])
    G=lambda t:pg.locator('#gdb button',has_text=re.compile('^'+t.replace(' ',r'\s')+'$'))
    # Éteint : rien sur la carte. Allumé : les refuges et leur nombre de courses d'alpinisme, la rando n'en est pas
    egal('éteint',MK(),[]);pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()");pg.wait_for_timeout(900);egal('refuges',MK(),['Aiguille du Tour, 2 courses','Bivouac du Test, 1 course','Refuge des Cosmiques, 4 courses']);dit('source citée',pg.inner_text('.leaflet-control-attribution'),'Camptocamp');dit('bouton',pg.inner_text('#cc'),'Choisir une course');ph('carte')
    egal('cible du doigt',pg.evaluate("(()=>{const r=document.querySelector('.crs').getBoundingClientRect(),d=[[-20,0],[20,0],[0,-20],[0,20]];return d.every(([x,y])=>document.elementFromPoint(r.x+15+x,r.y+15+y)?.closest('.crs'))})()"),True)
    # Aucun itinéraire de randonnée au long cours : ils viennent avec « À pied »
    egal('pas de GR',C['rando'],0)
    # Avec le calque Refuges.info en plus : une seule icône au même endroit
    pg.evaluate("document.querySelector('#ri').click()");pg.wait_for_timeout(1500);egal('icônes qui se chevauchent',pg.evaluate("(()=>{const A=[...document.querySelectorAll('.crs')].map(e=>e.getBoundingClientRect());return[...document.querySelectorAll('.rif:not(.crs)>i,.rif:not(.crs)>b')].map(e=>e.getBoundingClientRect()).filter(r=>A.some(a=>r.x<a.right+16&&r.right>a.x&&r.y<a.bottom&&r.bottom>a.y)).length})()"),0);ph('deux-calques');pg.evaluate("document.querySelector('#ri').click()");pg.wait_for_timeout(300)
    # Choisir
    pg.locator('#cc [data-c=alpi]').click();pg.wait_for_timeout(400);dit('page du choix',gd(),'Cotation','Dénivelé','Orientation','Voir les 5 courses de la zone');zones('choix');ph('choix')
    G('F').click();G('PD').click();pg.wait_for_timeout(100);dit('F et PD',gd(),'Voir les 3 courses');G('1 000 m').click();dit('dénivelé absent : à part',gd(),'Voir la course de la zone','1 autre course');G('E').click();dit('orientation',gd(),'Voir la course');ph('choisi');G('N').click();G('E').click();dit('rien',gd(),'Aucune course de la zone ne correspond','Voir la carte');G('N').click()
    pg.click('#gdb .bt');pg.wait_for_timeout(400);egal('carte filtrée',MK(),['Aiguille du Tour, 1 course','Refuge des Cosmiques, 1 course']);dit('mode d’emploi',msg(),'Touche un refuge');dit('résumé',pg.inner_text('#cc'),'Courses : F, PD');ph('filtree')
    # Liste du refuge
    pg.locator('.crs[aria-label^=Refuge]').click();pg.wait_for_timeout(400);k=kl();dit('liste',k,'Refuge des Cosmiques','1 course à ton choix, sur 4','Aiguille du Tour','F II · D+ 840 m','Il manque une information (1)','Pointe : Sans chiffres','dénivelé non indiqué','CC BY-SA');egal('cotation de ski cachée','3.1' in k,False);zones('liste');ph('liste')
    pg.locator('#kl button',has_text='Tout voir').click();dit('tout',kl(),'4 courses','Aiguille Verte');pg.locator('#kl button',has_text='Voir la fiche du refuge').click();pg.wait_for_timeout(1500);dit('fiche du refuge',kl(),'Gardiennage','Communauté','Courses depuis le refuge');egal('hauteur normale',pg.evaluate("kl.classList.contains('haut')"),False)
    # Depuis la fiche du refuge
    pg.locator('#kl .rs button',has_text='Aiguille du Tour').first.click();pg.wait_for_timeout(600);k=kl();dit('fiche',k,'Aiguille du Tour','Sommet S par le col','840 m','3 540 m','Facile en alpinisme','Engagement II','Départ : Refuge des Cosmiques','Matériel de glacier','matériel de sécurité','1 à 2 jours','100 m','Montée','<b>x</b>','Variante S','L1 · 4c · Dalle','Attention à la rimaye','Sorties (2)','ne sait pas si la course est en condition','contributeurs de Camptocamp.org');egal('titre de paragraphe',pg.locator('#kl .rt h4').all_inner_texts(),['Montée']);egal('liens',pg.locator('#kl [aria-label=Infos] a').evaluate_all("e=>e.map(x=>x.getAttribute('href'))"),['https://www.camptocamp.org/routes/501','https://www.camptocamp.org/routes/history/501/fr','https://creativecommons.org/licenses/by-sa/3.0/deed.fr']);zones('fiche');egal('icônes absentes',pg.evaluate("[...kl.querySelectorAll('use')].map(u=>u.getAttribute('href')).filter(h=>!document.querySelector(h))"),[]);egal('refuge visible au-dessus de la fiche',pg.evaluate("(()=>{const i=document.querySelector('.crs[aria-label^=Refuge]').getBoundingClientRect();return i.top>=114&&i.bottom<=kl.getBoundingClientRect().top})()"),True);ph('fiche');pg.evaluate("kl.scrollTop=420");ph('fiche-bas')
    # Horaire
    pg.locator('#kl button',has_text='Mon horaire').click();egal('rien d’inventé',[pg.input_value('#ho'+x) for x in 'abr'],['','','']);G('Enregistrer').click();dit('vide refusé',gd(),'Écris au moins une heure');pg.fill('#hod','2027-07-10');dit('lever du soleil',gd(),'5 h 51');pg.fill('#hoa','04:30');pg.fill('#hob','03:00');G('Enregistrer').click();dit('à l’envers',gd(),'Vérifie les heures');pg.fill('#hob','09:00');pg.fill('#hor','11:30');zones('horaire');ph('horaire')
    G('Envoyer à un proche').click();pg.wait_for_timeout(200);dit('texte envoyé',pg.evaluate('navigator.clipboard.readText()'),'Aiguille du Tour','samedi 10 juillet','Refuge : Refuge des Cosmiques','Départ 4 h 30, demi-tour 9 h 00, retour 11 h 30','camptocamp.org/routes/501');G('Enregistrer').click();pg.wait_for_timeout(400);dit('gardé',kl(),'départ 4 h 30, demi-tour 9 h 00')
    # Sorties
    pg.click('#kl [data-o=avis]');pg.wait_for_timeout(400);k=kl();dit('sorties',k,'Lea_randos','Sommet atteint','Conditions bonnes','Bon regel, neige portante.','Horaire : Départ 4 h 30','Matériel utile : Crampons','<b>y</b>','Tom','Demi-tour','Conditions mauvaises','Pas de regel.','Publier ma sortie');egal('pas d’équipement de refuge','Équipements' in k,False);zones('sorties');ph('sorties')
    pg.click('#kl .aj');pg.wait_for_timeout(400)
    if pg.locator('#ap').count():pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(400)
    dit('formulaire',gd(),'Ma sortie','Date de la sortie','Sommet atteint','Conditions','Corniches','Horaire','Matériel utile','Ton récit','0 sur 2000');zones('ma sortie');ph('ma-sortie');pg.evaluate("gd.scrollTop=520");ph('ma-sortie-bas')
    G('Demi-tour').click();G('Moyennes').click();G('Bon regel').click();G('Corniches').click();G('Bon regel').click();pg.fill('#ah','Putain, 4 h');pg.click('#gdb .bt');dit('mot refusé',gd(),'« putain »');pg.fill('#ah','Départ 4 h');pg.fill('#am','Corde de 40 m');pg.fill('#aw','Trop de vent au col.');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    dit('publiée',kl(),'Toi','Demi-tour','Conditions moyennes','Corniches.','Départ 4 h','Corde de 40 m','Trop de vent','Sorties (3)');dit('dit',msg(),'Sortie publiée');q=pg.evaluate("Object.values(JSON.parse(localStorage.zC).P).find(p=>p.u==='u')");egal('rangée',[q['r'],q['s'],q['e'],q['t']],['c501','x',{'co':2,'ter':['cor'],'ho':'Départ 4 h','mat':'Corde de 40 m'},'Trop de vent au col.']);ph('publiee')
    pg.locator('.pg button',has_text='Modifier').click();pg.wait_for_timeout(300);egal('retrouvée',[pg.input_value('#ah'),pg.input_value('#aw'),G('Moyennes').get_attribute('aria-pressed'),G('Demi-tour').get_attribute('aria-pressed')],['Départ 4 h','Trop de vent au col.','true','true']);G('Sommet atteint').click();G('Moyennes').click();G('Enregistrer').click();pg.wait_for_timeout(400);q=pg.evaluate("Object.values(JSON.parse(localStorage.zC).P).find(p=>p.u==='u')");egal('modifiée',[q['s'],'co' in q['e']],['o',False])
    pg.locator('[aria-label="Signaler la sortie de Tom"]').click();dit('signaler',gd(),'Sortie de Tom');pg.click('#gdx')
    # Autres fiches : anglais, sans description, copie sans description, panne
    def ouvre(t):
      pg.click('#kl .cx');pg.wait_for_timeout(200);pg.locator('.crs[aria-label^="Refuge"]').click();pg.wait_for_timeout(200)
      if pg.locator('#kl button',has_text='Tout voir').count():pg.locator('#kl button',has_text='Tout voir').click()
      pg.locator('#kl .rs button',has_text=t).click();pg.wait_for_timeout(500);return kl()
    dit('en anglais',ouvre('Aiguille Verte'),'Pas de version française : texte en anglais','Climb the couloir','aucun d’après la fiche','Autres cotations : 4+','Difficile en alpinisme');dit('non décrite',ouvre('Directe'),'Personne ne l’a encore décrit','Friends.','Abominable','non précisé','7a>6b, A2');dit('sans chiffres',ouvre('Sans chiffres'),'La description n’est pas encore dans l’appli','?');ph('sans-description')
    # Par le sommet : une course sans refuge, avec son accès ; une autre renvoie à son refuge
    def cime():
      if pg.is_visible('#kl .cx'):pg.click('#kl .cx')
      pg.wait_for_timeout(300);pg.locator('.crs[aria-label^=Aiguille]').click();pg.wait_for_timeout(300)
      if pg.locator('#kl button',has_text='Tout voir').count():pg.locator('#kl button',has_text='Tout voir').click()
    cime();k=kl();dit('sommet',k,'Aiguille du Tour','3 544 m · 2 courses','Arête de la Table','Sommet S par le col');egal('pas de fiche de refuge','Voir la fiche du refuge' in k,False);zones('sommet');ph('sommet')
    pg.locator('#kl .rs button',has_text='Arête de la Table').click();pg.wait_for_timeout(500);k=kl();dit('sans refuge',k,'voir ses 2 courses','Le Tour (1 453 m)','Du parking, monter','Sorties (0)','Tracé de Camptocamp, à vérifier');egal('aucun refuge inventé','Refuge' in k,False);zones('sans refuge');ph('sans-refuge')
    # Son tracé, seul sur la carte : au-dessus de la fiche, les autres repères ne se voient plus et ne se touchent plus
    AUT=lambda:pg.evaluate("[...document.querySelectorAll('.leaflet-marker-pane>*,#chips')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none').length");TRA=lambda:pg.evaluate("(()=>{const P=[...document.querySelectorAll('.leaflet-cours-pane path')];if(!P.length)return 0;const r=P[1].getBoundingClientRect(),h=kl.getBoundingClientRect().top;return r.top>60&&r.bottom<h&&r.left>=0&&r.right<=innerWidth&&r.height>40?Math.round(r.height):-1})()")
    pg.wait_for_timeout(900);egal('autres repères cachés',AUT(),0);a=TRA();egal('tracé visible en entier',a>0,True);egal('sommet montré',pg.locator('.crk').count(),1);pg.touchscreen.tap(195,100);pg.wait_for_timeout(500);egal('toucher la carte ne ferme pas',[pg.is_visible('#kl'),AUT()],[True,0]);ph('trace')
    # Coulisser au doigt : réduite, moitié, plein écran. Le tracé se recadre, sauf si la carte a été déplacée
    S=c.new_cdp_session(pg);HA=lambda:pg.evaluate("Math.round(kl.offsetHeight/innerHeight*100)")
    def doigt(x,y0,y1,x1=None,n=10,pas=16):
      S.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
      for q in range(1,n+1):S.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+((x1 or x)-x)*q/n,'y':y0+(y1-y0)*q/n}]});pg.wait_for_timeout(pas)
      S.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(1300)
    egal('à moitié au départ',HA() in range(46,53),True);y=pg.evaluate("kl.getBoundingClientRect().top");doigt(150,y+30,y+330);egal('réduite',[HA()<20,pg.evaluate("kl.className.includes('bas')")],[True,True]);egal('tracé plus grand',TRA()>a,True);dit('réduite : le résumé',kl(),'Arête de la Table','PD+ 4a','D+ 1 200 m');zones('réduite');ph('trace-grand')
    m=lambda:pg.evaluate("document.querySelector('.leaflet-map-pane').style.transform+document.querySelector('.leaflet-cours-pane path').getAttribute('d')");q=m();doigt(150,300,380,220);egal('la carte se déplace, la fiche reste',[m()!=q,pg.is_visible('#kl')],[True,True]);q=m()
    y=pg.evaluate("kl.getBoundingClientRect().top");doigt(150,y+30,y-230,pas=40);egal('rouverte à moitié',HA() in range(46,53),True);egal('carte laissée où elle est',m()==q,True);dit('fiche revenue',kl(),'Du parking, monter')
    doigt(150,700,480,pas=40);egal('lire la fait monter',[HA()>85,pg.evaluate("kl.className.includes('plein')")],[True,True]);zones('plein écran');ph('plein');h=pg.evaluate("kl.scrollTop");doigt(150,600,300);egal('puis le texte défile',pg.evaluate("kl.scrollTop")>h or pg.evaluate("kl.scrollHeight-kl.clientHeight-kl.scrollTop")<3,True);pg.evaluate("kl.scrollTop=0");doigt(150,300,560,pas=40);egal('tirée vers le bas',HA() in range(46,53),True)
    egal('la poignée dit ce qu’elle fait',[pg.get_attribute('.tpo','aria-label'),(pg.click('.tpo'),pg.wait_for_timeout(400),pg.get_attribute('.tpo','aria-label'))[2],(pg.click('.tpo'),pg.wait_for_timeout(400),pg.get_attribute('.tpo','aria-label'))[2]],['Agrandir la fiche','Réduire la fiche','Ouvrir la fiche']);pg.click('.tpo');pg.wait_for_timeout(400)
    pg.click('#kl .cx');pg.wait_for_timeout(700);egal('fermée : tout revient',[TRA(),AUT()>0,pg.evaluate("document.body.classList.contains('iso')")],[0,True,False]);cime();pg.locator('#kl .rs button',has_text='Arête de la Table').click();pg.wait_for_timeout(900)
    pg.locator('#kl button',has_text='Mon horaire').click();dit('départ sans refuge',gd(),'Du refuge ou de la voiture');egal('aucun refuge','Refuge :' in gd(),False);pg.click('#gdx');pg.wait_for_timeout(300)
    cime();pg.locator('#kl .rs button',has_text='Sommet S').click();pg.wait_for_timeout(400);egal('sans tracé : rien d’inventé',[TRA(),AUT()>2],[0,True]);dit('refuge de la course',kl(),'Personne n’a encore dessiné le tracé','Départ : Refuge des Cosmiques','Sorties (3)');pg.locator('#kl .rs button',has_text='Départ : ').click();pg.wait_for_timeout(400);dit('vers le refuge',kl(),'Voir la fiche du refuge')
    def Z(n,k):
      for _ in range(n):pg.evaluate(f"z{k[0]}.click()");pg.wait_for_timeout(450)
    # De loin, les sommets attendent
    pg.click('#kl .cx');Z(4,'out');pg.wait_for_timeout(700);egal('de loin',[x for x in MK() if x.startswith('Aiguille')],[]);Z(4,'in');pg.wait_for_timeout(700)
    # En traçant, les refuges s'effacent ; en 3D, ils restent. Le relief factice est fait de falaises impossibles : le cadrage du tracé en 3D se regarde avec le vrai relief
    pg.locator('.crs[aria-label^=Refuge]').click();pg.wait_for_timeout(200);pg.click('#kl .cx');pg.evaluate("document.querySelector('#td').click()");pg.wait_for_timeout(3500);egal('en 3D',len(MK())>1,True);ph('3d');pg.evaluate("document.querySelector('.crs[aria-label^=Refuge]').click()");pg.wait_for_timeout(400);dit('liste en 3D',kl(),'Refuge des Cosmiques');pg.click('#kl .cx');pg.wait_for_timeout(300);pg.evaluate("document.querySelector('.crs[aria-label^=Aiguille]').click()");pg.wait_for_timeout(300);pg.locator('#kl button',has_text='Tout voir').click();pg.locator('#kl .rs button',has_text='Arête de la Table').click();pg.wait_for_timeout(2500);egal('tracé en 3D',pg.evaluate("[...document.querySelectorAll('#gl .maplibregl-marker')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.className.includes('crk'))"),[True]);ph('trace-3d');pg.click('#kl .cx');pg.wait_for_timeout(2500);egal('3D remise',pg.evaluate("[...document.querySelectorAll('#gl .crs')].filter(e=>getComputedStyle(e).display!=='none').length")>0,True);pg.click('#td');pg.wait_for_timeout(600)
    pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()");pg.wait_for_timeout(300);egal('éteint de nouveau',MK(),[])
    # Choix gardé ; copie sans descriptions, puis sans réseau
    VUE="localStorage['alpes.view']='[45.905,6.884,14]'";M['sans']=1;pg.evaluate(VUE);pg.reload();pg.wait_for_timeout(1500);pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()");pg.wait_for_timeout(700);dit('choix gardé',pg.inner_text('#cc'),'F, PD');pg.locator('.crs[aria-label^=Refuge]').click();pg.locator('#kl .rs button').first.click();pg.wait_for_timeout(400);dit('robot pas encore passé',kl(),'La description n’est pas encore dans l’appli')
    M.pop('sans');M['texte']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(1500);pg.wait_for_selector('.crs');pg.locator('.crs[aria-label^=Refuge]').click();pg.locator('#kl .rs button').first.click();pg.wait_for_timeout(500);dit('panne',kl(),'n’a pas pu être lue','Réessayer');M.pop('texte');pg.locator('#kl button',has_text='Réessayer').click();pg.wait_for_timeout(500);dit('réessayé',kl(),'Course d’initiation')
    M['copie']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(2000);egal('sans copie',MK(),[]);dit('dit',msg(),'n’ont pas pu être lues');c.close()
  b.close()
print('errors',er)
