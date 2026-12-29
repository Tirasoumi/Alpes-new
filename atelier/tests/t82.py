# Cascade de glace : secteurs sur la carte, choix, fiche avec son danger, horaire, sorties publiées. La base est factice ; les vraies règles sont essayées par regles.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
Q=lambda i,n,g,h,e,x,m,o,p,dry=0,q=2:[i,n,g,h,e,x,m,q,o,'1.1.fr',p,dry]
CA=[Q(601,'Gramusat : Le Dièdre','5+',250,'IV','X3','','N,NW',[45.905,6.884],q=4),Q(602,'Gramusat : Happy','4',100,'I','','','N',[45.9052,6.8842]),Q(603,'Gramusat : Sans chiffres','',0,'','','','',[45.9051,6.8841]),Q(604,'Gramusat : Tunnel [Dry-tooling]','',0,'','','M7','S',[45.9051,6.8843],1),
 Q(605,'Petite Combe','2',40,'II','X1','','E',[45.899,6.876]),Q(606,'Grotte [Dry-tooling] : Toit','',0,'','','M11+','',[45.9,6.893],1)]
TX={601:{'v':'1.1.fr','l':'fr','s':'Belle ligne.','d':'## Approche\nMonter <b>x</b>.\n\nL1 · 4+ · 30 m','r':'Stalactites au-dessus.','z':1370,'dd':250,'j':'1','ac':[['Dormillouse',1440]]},602:{'v':'1.1.it','l':'it','d':'Salire.'},605:{'v':'1.1.fr','l':'fr','g':'Broches.'}}
def rt3(r):
  u=r.request.url
  if '/donnees/' in u:
    f=u.split('/donnees/')[1]
    if M.get('copie')=='down':return r.abort()
    if f=='index.json':return r.fulfill(json={'format':1,'c2c':{'date':'2026-12-24','cases':[]},'topos':{'date':'2026-12-24'},'courses':{'date':'2026-12-24','nombre':1,'cases':['13/91']},**({} if M.get('sans') else {'cascades':{'date':'2026-12-24','placees':6,'cases':['13/91']}})},headers=H)
    if f=='cascades/13-91.json':return r.fulfill(json=CA,headers=H)
    if f=='sommets/13-91.json':return r.fulfill(json=[[700,'Pic : Voie','neige','PD',500,3000,2,'N','1.1.fr',[45.9051,6.8841],[]]],headers=H)
    if f=='topos/5.json':return r.fulfill(json={'r':{'605':[9]},'l':{'9':{'t':'Glaces d’ici','a':'S. Auteur','y':2020,'i':'9782918970101'}}},headers=H)
    if f.startswith('glace/'):
      if M.get('texte')=='down':return r.abort()
      n=int(f[6:-5]);return r.fulfill(json={str(k):v for k,v in TX.items() if k%200==n},headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
def so(u,a,d,s,e,t,**k):return {**pas(u,a,d,s,e,t,**k),'r':'c601'}
Z0={'P':{'s1':so('lea','Lea_randos',DD(-10),'o',{'co':1,'ter':['epa','eau'],'ho':'Départ 8 h 30'},'Belle glace.'),'s2':so('tom','Tom',DD(-20),'x',{'co':3,'ter':['fin','vid']},'')},'prof':{},'cont':{},'sig':{},'bloq':{},'ph':{}}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok'
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.set_default_navigation_timeout(30000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt3);pg.route('**/index.html',lambda r:r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('const map=L.map(','const map=window.carte=L.map(',1),content_type='text/html'));pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['glace','alpi']}}})}",[Z0,TH]);pg.reload();pg.wait_for_timeout(1500)
    if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t82-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));gd=lambda:net(pg.inner_text('#gd'));msg=lambda:pg.inner_text('#msg');MK=lambda s='.gla':pg.evaluate("s=>[...document.querySelectorAll(s)].map(e=>e.getAttribute('aria-label')).sort()",s)
    def zones(n):
      egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd:not([hidden]) :is(button,input),#kl:not([hidden]) button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)&&!e.closest('.cachee,.ph')).map(e=>e.textContent||e.id)"),[]);egal('déborde : '+n,pg.evaluate("[gd.scrollWidth-gd.clientWidth,kl.scrollWidth-kl.clientWidth]"),[0,0])
    G=lambda t:pg.locator('#gdb button',has_text=re.compile('^'+re.escape(t).replace('\\ ',r'\s')+'$'));centre=lambda:(pg.evaluate("carte.setView([45.905,6.884],14,{animate:false})"),pg.wait_for_timeout(500))
    def sec(t):centre();return pg.locator(f'.gla[aria-label^="{t}"]')
    # Éteint : rien. Allumé : un repère par secteur, le dry-tooling masqué
    egal('éteint',MK(),[]);pg.evaluate("document.querySelector('#chips [data-k=glace]').click()");pg.wait_for_timeout(900);egal('secteurs',MK(),['Gramusat, 3 cascades','Petite Combe, 1 cascade']);dit('mode d’emploi',msg(),'ne sait pas si elles sont formées');dit('source',pg.inner_text('.leaflet-control-attribution'),'Camptocamp');dit('bouton',pg.inner_text('#cc'),'Choisir une cascade');egal('icône',pg.evaluate("!!document.querySelector(document.querySelector('.gla use').getAttribute('href'))"),True);ph('carte')
    # Avec l'alpinisme : jamais deux repères l'un sur l'autre
    pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()");pg.wait_for_timeout(900);egal('alpinisme aussi',MK('.crs:not(.gla)'),['Pic, 1 course']);egal('chevauchement',pg.evaluate("(()=>{const A=[...document.querySelectorAll('.crs')].map(e=>e.querySelector('i').getBoundingClientRect());return A.some((a,i)=>A.some((b,j)=>i<j&&a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom))})()"),False);pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()");pg.wait_for_timeout(500);egal('revenus',len(MK()),2)
    # Choisir
    pg.locator('#cc [data-c=glace]').click();pg.wait_for_timeout(400);dit('page du choix',gd(),'Difficulté de la glace','Hauteur de glace','Engagement','Orientation','Dry-tooling','Voir les 4 cascades de la zone');zones('choix');ph('choix')
    G('4').click();G('5').click();dit('glace',gd(),'Voir les 2 cascades','1 autre cascade');G('200 m').click();dit('hauteur',gd(),'Voir la cascade de la zone');G('I').click();G('N').click();dit('tout',gd(),'Voir la cascade');G('S').click();G('N').click();dit('rien',gd(),'Aucune cascade de la zone');G('S').click();ph('choisi');pg.click('#gdb .bt');pg.wait_for_timeout(400);egal('filtrée',MK(),['Gramusat, 1 cascade']);dit('résumé',pg.inner_text('#cc'),'Cascades : glace 4, 5')
    sec('Gramusat').click();pg.wait_for_timeout(300);dit('liste filtrée',kl(),'1 cascade à ton choix, sur 3','Happy','Il manque une information (1)','Sans chiffres','Glace non cotée · hauteur non indiquée','1 cascade de dry-tooling masquée.','CC BY-SA');zones('liste');ph('liste')
    pg.locator('#kl button',has_text='Modifier').click();G('Tout effacer').click();G('Affiché').click();dit('dry',gd(),'Voir les 6 cascades');pg.click('#gdb .bt');pg.wait_for_timeout(300);egal('dry affiché',MK(),['Gramusat, 4 cascades','Grotte [Dry-tooling], 1 cascade','Petite Combe, 1 cascade']);sec('Grotte').click();pg.locator('#kl .rs button',has_text='Toit').click();pg.wait_for_timeout(400);dit('fiche dry',kl(),'Mixte','M11+','Danger non noté');pg.click('#kl .cx')
    # Fiche
    sec('Gramusat').click();pg.locator('#kl .rs button',has_text='Le Dièdre').click();pg.wait_for_timeout(600);k=kl();dit('fiche',k,'Le Dièdre','Gramusat · versant N, NO','ne sait pas si la cascade est formée','5+','250 m','IV','Vertical sur 20 m','X3','Danger : exposée.','avalanches','Bulletin d’avalanche','Mon horaire','Dormillouse (1 440 m)','1 370 m','<b>x</b>','L1 · 4+ · 30 m','Stalactites au-dessus','Sorties (2)');egal('liens',pg.locator('#kl [aria-label=Infos] a').evaluate_all("e=>e.map(x=>x.getAttribute('href'))"),['https://www.camptocamp.org/routes/601','https://www.camptocamp.org/routes/history/601/fr','https://creativecommons.org/licenses/by-sa/3.0/deed.fr']);egal('icônes absentes',pg.evaluate("[...kl.querySelectorAll('use')].map(u=>u.getAttribute('href')).filter(h=>!document.querySelector(h))"),[]);zones('fiche');ph('fiche');pg.evaluate("kl.scrollTop=420");ph('fiche-bas')
    pg.locator('#kl button',has_text='Mon horaire').click();pg.fill('#hoa','08:30');zones('horaire');G('Enregistrer').click();pg.wait_for_timeout(400);dit('horaire gardé, retour à la cascade',kl(),'départ 8 h 30','Danger : exposée')
    pg.locator('#kl button',has_text='Comprendre les cotations').click();dit('guide',gd(),'Risques objectifs en cascade');pg.click('#gdx')
    # Sorties
    pg.click('#kl [data-o=avis]');pg.wait_for_timeout(400);k=kl();dit('sorties',k,'Cascade finie','Bien formée','Glace épaisse, eau qui coule.','Demi-tour','Pas formée','Glace fine, creuse ou décollée.');egal('mots d’alpinisme','Sommet' in k or 'Conditions' in k.split('Récits')[0],False);zones('sorties');ph('sorties')
    pg.click('#kl .aj');pg.wait_for_timeout(400)
    if pg.locator('#ap').count():pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(400)
    k=gd();dit('formulaire',k,'Cascade finie','La glace','Formée en partie','Stalactites au-dessus','Relais visibles');egal('pas de rimaye','Rimaye' in k,False);zones('ma sortie');ph('ma-sortie')
    G('Demi-tour').click();G('Formée en partie').click();G('Fissurée').click();pg.fill('#am','8 broches');pg.click('#gdb .bt');pg.wait_for_timeout(500);dit('publiée',kl(),'Toi','Formée en partie','Fissurée.','8 broches','Sorties (3)');q=pg.evaluate("Object.values(JSON.parse(localStorage.zC).P).find(p=>p.u==='u')");egal('rangée',[q['r'],q['s'],q['e']],['c601','x',{'co':2,'ter':['fis'],'mat':'8 broches'}])
    # Italien, sans texte, sans description
    def ouvre(s,t):
      pg.click('#kl .cx');pg.wait_for_timeout(200);sec(s).click();pg.wait_for_timeout(200);pg.locator('#kl .rs button',has_text=t).click();pg.wait_for_timeout(500);return kl()
    dit('italien',ouvre('Gramusat','Happy'),'texte en italien','Salire','Danger non noté');dit('seule',ouvre('Petite Combe','Petite Combe'),'Cascade de glace · versant E','Sous le degré 3','abritée','Personne ne l’a encore décrit','Broches.','Cette cascade est dans un topo','Glaces d’ici');egal('l’avertissement, les chiffres, puis le topo',pg.evaluate("[...document.querySelector('#kl .vol').children].filter(e=>/^(rx|st|tps|vol)$/.test(e.className)).map(e=>e.className)"),['rx','st','tps','vol']);ph('topo');dit('sans rien',ouvre('Gramusat','Sans chiffres'),'La fiche ne cote pas la glace','La description n’est pas encore dans l’appli');ph('sans-description');pg.click('#kl .cx')
    # En 3D, puis en traçant
    pg.evaluate("document.querySelector('#td').click()");pg.wait_for_timeout(3500);egal('en 3D',len(MK())>0,True);ph('3d');pg.click('#td');pg.wait_for_timeout(600)
    # Activité : tracer, enregistrer, profil, sortie de groupe
    egal('partout',pg.evaluate("[!!document.querySelector('#rg [data-a=glace]'),!!document.querySelector('#pg [data-p=glace]'),[...document.querySelectorAll('#ik option')].some(o=>o.value==='glace')]"),[True]*3)
    # Choix gardé ; robot pas encore passé ; pannes
    M['sans']=1;pg.reload();pg.wait_for_timeout(2500);egal('sans copie des cascades',MK(),[]);dit('dit',msg(),'pas encore dans l’appli');M.pop('sans')
    M['texte']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(2000);egal('dry gardé',len(MK()),3);sec('Gramusat').click();pg.locator('#kl .rs button',has_text='Le Dièdre').click();pg.wait_for_timeout(500);dit('panne',kl(),'n’a pas pu être lue');M.pop('texte');pg.locator('#kl button',has_text='Réessayer').click();pg.wait_for_timeout(500);dit('réessayé',kl(),'Belle ligne.')
    M['copie']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(2000);egal('sans copie',MK(),[]);dit('dit',msg(),'n’ont pas pu être lues');c.close()
  b.close()
print('errors',er)
