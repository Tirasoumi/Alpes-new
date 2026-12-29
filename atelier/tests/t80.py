# Topos papier : bloc commun posé dans la fiche d'une course. Livre en librairie, livre étranger, livre épuisé, aucun topo, copie sans topos, panne
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t75.py')).read().split('\nwith sync_playwright')[0])
LIV={'1':{'t':'Vieux guide <i>x</i>','a':'A. Ancien','e':'Édition','y':1974,'n':240,'i':'9782207252321','l':'fr'},'2':{'t':'Voies normales','a':'S. Auteur','e':'Éditions Auteur','y':2017,'i':'9782918970101','u':'https://exemple.fr/topo'},'3':{'t':'Granito','a':'M. Rossi','e':'M. Rossi','y':2020,'n':464,'i':'9788896634899','l':'it,de'},'4':{'t':'Topo perdu','y':2021,'x':1}}
TO={101:{'r':{'501':[1,2,3,4,99]},'l':LIV},106:{'r':{'506':[3]},'l':{'3':LIV['3']}}}
def rt4(r):
  u=r.request.url
  if '/donnees/index.json' in u and not M.get('sans2'):return r.fulfill(json={'format':1,'ski':{'date':'2026-12-24','cases':[],'trous':[]},'c2c':{'date':'2026-12-24','cases':['13/91']},'courses':{'date':'2026-12-24','nombre':3,'cases':['13/91']},'topos':{'date':'2026-12-24'}},headers=H)
  if '/donnees/topos/' in u:
    C['topos']+=1
    if M.get('livres')=='down':return r.abort()
    if 'lent' in M:M['lent']=r;return
    return r.fulfill(json=TO.get(int(u.split('/')[-1][:-5]),{'r':{},'l':{}}),headers=H)
  return rt3(r)
def rt4_fin(r):r.fulfill(json=TO[101],headers=H)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok'
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt4);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['alpi','ski']}}})}",[Z0,TH]);pg.reload();pg.wait_for_timeout(1500)
    if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));B='#kl .tps';liens=lambda:pg.locator(B+' a').evaluate_all("e=>e.map(x=>x.getAttribute('href'))")
    def ouvre(sommet,t):
      if pg.locator('#kl:not([hidden]) .cx').count():pg.click('#kl .cx');pg.wait_for_timeout(200)
      pg.locator(f'.crs[aria-label^="{sommet}"]').dispatch_event('click');pg.wait_for_timeout(300);pg.locator('#kl .rs button',has_text=t).click();pg.wait_for_timeout(600)
    def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#kl .tps :is(a,button)')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("kl.scrollWidth-kl.clientWidth"),0)
    if pg.locator('#chips [data-k=alpi][aria-pressed=true]').count()==0:pg.evaluate("document.querySelector('#chips [data-k=alpi]').click()")
    pg.wait_for_timeout(900);ouvre('Refuge','Sommet S par le col')
    k=pg.inner_text(B);dit('le livre récent d’abord',k,'Cette course est dans 4 topos, d’après Camptocamp','Voies normales','S. Auteur, Éditions Auteur','Édition 2017','Voir en librairie','Site du topo','Voir les 3 autres topos','ne gagne rien sur les ventes','CC BY-SA');egal('un seul livre montré',pg.locator(B+' .tp').count(),1);egal('liens',liens(),['https://www.librairiesindependantes.com/product/9782918970101','https://exemple.fr/topo','https://www.camptocamp.org/books/2']);egal('ouverts à part',pg.locator(B+' a').evaluate_all("e=>e.every(x=>x.target==='_blank'&&x.rel==='noopener')"),True);zones('un livre')
    pg.locator(B).scroll_into_view_if_needed();pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t80-{TH}-1.png')
    pg.locator(B+' button',has_text='Voir les 3 autres').click();k=pg.inner_text(B);dit('les autres',k,'Granito','en italien, allemand','464 pages','Chercher où l’acheter','Vieux guide <i>x</i>','Livre ancien, peut-être épuisé','Topo perdu','Épuisé d’après Camptocamp','Chercher d’occasion');egal('épuisé en dernier',pg.locator(B+' .tp b').all_inner_texts(),['Voies normales','Granito','Vieux guide <i>x</i>','Topo perdu']);egal('un seul bouton rouge',pg.locator(B+' .un').count(),1);egal('recherche',[h for h in liens() if 'google' in h],['https://www.google.com/search?q=9788896634899','https://www.google.com/search?q=Topo%20perdu%20occasion']);zones('tous');pg.screenshot(path=f'{OUT}/t80-{TH}-2.png')
    ouvre('Refuge','Sans chiffres');egal('aucun topo : rien',pg.is_visible(B),False)
    ouvre('Aiguille du Tour','Arête de la Table');k=pg.inner_text(B);dit('un seul topo',k,'est dans un topo','M. Rossi\n');egal('pas d’autre',pg.locator(B+' button').count(),0)
    egal('après les chiffres, avant la description',pg.evaluate("(()=>{const t=document.querySelector('#kl .tps').getBoundingClientRect(),y=s=>document.querySelector('#kl '+s).getBoundingClientRect();return[y('.st').bottom<=t.top,y('.rs').bottom<=t.top,t.bottom<=y('.rt').top]})()"),[True,True,True])
    # Topos lents : ce qu'on lit déjà ne bouge pas
    pg.evaluate("caches.delete('grossecarte-copie-1')");M['lent']=None;ouvre('Refuge','Sommet S par le col');egal('pas encore là',pg.is_visible(B),False);pg.evaluate("kl.scrollTop=200");pg.wait_for_timeout(500);y=pg.evaluate("document.querySelector('#kl .ct').getBoundingClientRect().top");rt4_fin(M.pop('lent'));pg.wait_for_selector(B+' .tp');egal('la lecture ne saute pas',abs(pg.evaluate("document.querySelector('#kl .ct').getBoundingClientRect().top")-y)<2,True)
    M['livres']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");ouvre('Refuge','Sommet S par le col');egal('panne : rien, la fiche reste',[pg.is_visible(B),'Aiguille du Tour' in kl()],[False,True])
    M['sans2']=1;C['topos']=0;pg.reload();pg.wait_for_timeout(1800);ouvre('Refuge','Sommet S par le col');egal('robot pas encore passé',[pg.is_visible(B),C['topos']],[False,0]);c.close()
  b.close()
print('errors',er)
