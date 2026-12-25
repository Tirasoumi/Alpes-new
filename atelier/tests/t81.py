# Escalade : falaises, grandes voies et blocs sur la carte, choix d'une voie, fiches et longueurs, séances privées, sorties publiées. La base est factice
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
def li(i,n,m,k,r,**x):return {'i':i,'v':'1.1.fr','n':n,'m':m,'a':1100,'k':k,'r':r,**x}
LI=[li(701,'La Dalle du Test',[45.905,6.884],'s',[801,802,803,804,805],q=52,c='4a',C='7c',h=[10,35],o='SE,S',p='4,5,6,9,10',ap='20min',pl='exposed',en='very_safe',ro='gneiss',st='slab,vertical'),
 li(702,'Paroi des Essais',[45.913,6.891],'p',[811,812,813],a=2300,o='SW',ap='2h'),li(703,'Bois aux Blocs',[45.899,6.876],'b',[],q=20,c='4a',C='8b',en='safe'),li('v820','Tour Jaune',[45.9085,6.8755],'p',[820,821]),li(705,'Falaise dure',[45.9005,6.893],'s',[806],q=1,c='7b',C='8a',o='N')]
def vo(i,n,t,l,o='',e='',h=0,a='',x='',g='',f=''):return [i,n,t,l,o,e,h,a,x,g,f,3,'1.1.fr',[45.9,6.88]]
VO={str(v[0]):v for v in (vo(801,'La Dalle du Test : La Facile','s','4c','','P1',20),vo(802,'La Dalle du Test : La Belle','s','5b','','P1+',25),vo(803,'La Dalle du Test : La Dure','s','6b+','','P2',30),vo(804,'La Dalle du Test : La Muette','s',''),vo(805,'La Dalle du Test : Accès',''  ,''),vo(806,'Falaise dure : Le Toit','s','7b','','P1',15),
 vo(811,'Paroi des Essais : Voie <b>x</b> des Amis','m','6a+','5c','P1+',250,'SW','E2','TD- II','A0'),vo(812,'Paroi des Essais : La Directe','m','7a','6b','P3',300),vo(813,'Paroi des Essais : Sans cote','m',''),vo(820,'Tour Jaune : Le Chant','m','5c','5b','P1',120),vo(821,'Tour Jaune : La Sirène','m','6a','','',150))}
TX={701:{'v':'1','l':'fr','s':'Belle falaise d’initiation.','d':'Trois secteurs.','ac':'Du parking, suivre le sentier.','pe':'Fermé du 1er mars au 15 juin : nidification.'},811:{'v':'1','l':'fr','s':'Une classique.','d':'Au pied de la dalle.\n'+'\n'.join(f'L{i} · {c} · {h} m · {t}' for i,(c,h,t) in enumerate([('4c',30,'Dalle'),('5b+',35,'Fissure <b>y</b>'),('6a+ > 5c',40,'Dièdre')]+[('4a',25,'Gradins')]*11,1))+'\nL15 · Arête facile\n\n## Descente\nEn rappel : 40 m.','g':'10 dégaines.','r':'Rocher à surveiller.','ac':[['Le Tour',1453]]},812:{'v':'1','l':'en','d':'Climb.'},803:{'v':'1','l':'fr'}}
def rt3(r):
  u=r.request.url
  if '/donnees/' in u:
    f=u.split('/donnees/')[1];C[f]+=1
    if M.get('copie')=='down':return r.abort()
    if f=='index.json':return r.fulfill(json={'format':1,'ski':{'date':'2026-12-24','cases':[],'trous':[]},**({} if M.get('sans') else {'escalade':{'date':'2026-12-24','cases':['13/91']}})},headers=H)
    if f=='grimpe/13-91.json':return r.fulfill(json={'l':LI,'v':VO},headers=H)
    if f.startswith('voies/'):
      if M.get('texte')=='down':return r.abort()
      n=int(f[6:-5]);return r.fulfill(json={str(k):v for k,v in TX.items() if k%200==n},headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
Z0={'P':{'s1':{**pas('lea','Lea_randos',DD(-40),'o',{'co':1,'ter':['sec'],'mat':'12 dégaines'},'Belle voie. <b>y</b>'),'r':'c811'}},'prof':{},'cont':{},'sig':{},'bloq':{},'ph':{}}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok'
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt3);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},seances:{},prefs:{profil:{acts:['escalade','rando']}}})}",[Z0,TH]);pg.reload();pg.wait_for_timeout(1500)
    if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t81-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));gd=lambda:net(pg.inner_text('#gd'));msg=lambda:pg.inner_text('#msg');MK=lambda:pg.evaluate("[...document.querySelectorAll('.esc')].map(e=>e.getAttribute('aria-label')).sort()")
    def zones(n):
      egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd:not([hidden]) :is(button,input,select),#kl:not([hidden]) button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)&&!e.closest('.cachee,.ph')).map(e=>e.textContent||e.id)"),[]);egal('déborde : '+n,pg.evaluate("[gd.scrollWidth-gd.clientWidth,kl.scrollWidth-kl.clientWidth]"),[0,0]);egal('un seul gros bouton rouge : '+n,pg.evaluate("[...document.querySelectorAll('#gd:not([hidden]) .bt:not(.b),#kl:not([hidden]) .bt:not(.b)')].filter(e=>e.offsetParent).length")<2,True)
    G=lambda t:pg.locator('#gdb button',has_text=re.compile('^'+t.replace(' ',r'\s')+'$'));K=lambda t:pg.locator('#kl button',has_text=t)
    def va(t):pg.evaluate("t=>document.querySelector(`.esc[aria-label^='${t}']`).click()",t);pg.wait_for_timeout(300)
    TOUT=['Bois aux Blocs, bloc, 20 voies','Falaise dure, falaise, 1 voie','La Dalle du Test, falaise, 52 voies','Paroi des Essais, grande voie, 3 voies','Tour Jaune, grande voie, 2 voies']
    # Carte
    egal('éteint',MK(),[]);pg.click('#chips [data-k=escalade]');pg.wait_for_timeout(1000);egal('carte',MK(),TOUT);dit('source citée',pg.inner_text('.leaflet-control-attribution'),'Camptocamp');dit('bouton',pg.inner_text('#cc'),'Choisir une voie');dit('mode d’emploi',msg(),'Falaises, grandes voies et blocs');ph('carte')
    pg.click('#cc .q');dit('guide',gd(),'libre','xposition');pg.click('#gdx')
    # Choisir
    pg.locator('#cc [data-c=escalade]').click();pg.wait_for_timeout(300);dit('choix',gd(),'Ce que tu cherches','Tu grimpes jusqu’à','Équipement en place','Orientation','Voir 5 grandes voies et 3 sites');zones('choix');ph('choix')
    G('5c').click();dit('5c',gd(),'Voir 2 grandes voies et 2 sites','reste affiché');G('Bien équipé').click();dit('bien équipé',gd(),'Voir 1 grande voie et 2 sites');G('Bien équipé').click();G('N').click();dit('orientation inconnue ou contraire',gd(),'Voir 1 site');G('N').click();G('Bloc').click();dit('sans blocs',gd(),'Voir 2 grandes voies et 1 site');ph('choisi');pg.click('#gdb .bt');pg.wait_for_timeout(300);egal('carte filtrée',MK(),['La Dalle du Test, falaise, 52 voies','Paroi des Essais, grande voie, 1 voie','Tour Jaune, grande voie, 1 voie']);dit('résumé',pg.inner_text('#cc'),'Voies : jusqu’à 5c');ph('filtree')
    # Falaise
    va('La Dalle');pg.wait_for_timeout(500);k=kl();dit('falaise',k,'La Dalle du Test','1 100 m','52','4a à 7c','10 à 35 m','SE, S','20 min','avril à juin, septembre à octobre','gneiss','pas abrité','« très sûr » sur Camptocamp','nidification','Belle falaise','Trois secteurs','Du parking','CC BY-SA','ne sait pas si le rocher est sec','Voies (4)','Sorties (0)');egal('interdiction en tête',k.index('nidification')<k.index('Trois secteurs'),True);egal('une seule fois',k.count('nidification'),1);egal('liens',pg.locator('#kl [aria-label=Infos] a').evaluate_all("e=>e.map(x=>x.getAttribute('href'))"),['https://www.camptocamp.org/waypoints/701','https://www.camptocamp.org/waypoints/history/701/fr']);egal('icônes absentes',pg.evaluate("[...kl.querySelectorAll('use')].map(u=>u.getAttribute('href')).filter(h=>!document.querySelector(h))"),[]);zones('falaise');ph('falaise');pg.evaluate("kl.scrollTop=420");ph('falaise-bas')
    pg.click('#kl [data-o=voies]');pg.wait_for_timeout(200);k=kl();dit('voies',k,'4 voies décrites sur 52','La Facile','La Belle','à compléter','Il manque une information (1)','La Muette');egal('trop dure cachée','La Dure' in k,False);egal('chemin d’accès écarté','Accès' in k,False);zones('voies');ph('voies');K('Tout voir').click();dit('tout',kl(),'La Dure','Voir mon choix')
    K('La Dure').click();pg.wait_for_timeout(400);dit('voie de falaise',kl(),'La Dure','6b+','30 m','P2','Personne ne l’a encore décrite');egal('pas de sommet inventé','sommet' in kl().lower(),False)
    # Grande voie
    pg.click('#kl .cx');pg.wait_for_timeout(300);va('Paroi');pg.wait_for_timeout(300);dit('paroi : les voies d’abord',kl(),'Voie <b>x</b> des Amis','5c obligatoire','250 m','Sans cote');K('des Amis').click();pg.wait_for_timeout(500);k=kl();dit('grande voie',k,'6a+','5c','250 m','Équipement P1+','peut se franchir','SO','E2','TD- II','A0','Une classique','L2','5b+','35 m · Fissure <b>y</b>','6a+','Voir les 3 autres longueurs','Descente','En rappel : 40 m','10 dégaines','Rocher à surveiller','Le Tour (1 453 m)','Sorties (1)');zones('grande voie');ph('grande-voie');pg.evaluate("kl.scrollTop=520");ph('longueurs');K('Voir les 3 autres').click();dit('toutes les longueurs',kl(),'L14','L15','Arête facile')
    # Sorties publiées
    pg.click('#kl [data-o=avis]');pg.wait_for_timeout(400);k=kl();dit('sorties',k,'Lea_randos','Voie terminée','12 dégaines','<b>y</b>');pg.click('#kl .aj');pg.wait_for_timeout(400)
    if pg.locator('#ap').count():pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(400)
    g=gd();dit('formulaire',g,'Ma sortie','Voie terminée','Demi-tour');egal('rien de l’alpinisme',[x for x in ('Corniches','Rimaye','Bon regel','Sommet atteint') if x in g],[]);zones('ma sortie');ph('ma-sortie');pg.fill('#aw','Très beau.');pg.click('#gdb .bt');pg.wait_for_timeout(400);dit('publiée',kl(),'Très beau','Sorties (2)');q=pg.evaluate("Object.values(JSON.parse(localStorage.zC).P).find(p=>p.u==='u')");egal('rangée',q['r'],'c811')
    # Site sans fiche Camptocamp, puis blocs
    pg.click('#kl .cx');pg.wait_for_timeout(300);va('Tour');pg.wait_for_timeout(300);dit('sans fiche de site',kl(),'Tour Jaune','Le Chant');egal('pas d’onglet',pg.locator('#kl .on').count(),0);zones('sans fiche')
    # Ma séance, depuis une voie
    pg.click('#kl .cx');pg.wait_for_timeout(200);va('La Dalle');pg.wait_for_timeout(300);pg.click('#kl [data-o=voies]');K('La Belle').click();pg.wait_for_timeout(300);K('Noter ma séance').click();pg.wait_for_timeout(300);dit('séance',gd(),'Ma séance','La Dalle du Test','La Belle','5b','Visible par toi seul');G('Enregistrer').click();dit('résultat demandé',gd(),'enchaînée ou essayée')
    G('Du premier coup').click();pg.fill('#sea','Léa');pg.select_option('#sev','803');G('Essayée').nth(1).click();pg.select_option('#sev','+');pg.fill('[aria-label="Nom de la voie"]','Voie du <b>topo</b>');pg.fill('[aria-label="Cotation"]','5a');G('Enchaînée').nth(2).click();pg.fill('#set2','Rocher sec.');zones('séance');ph('seance');pg.evaluate("gd.scrollTop=9999");ph('seance-bas');G('Enregistrer').click();pg.wait_for_timeout(500);dit('gardée',kl(),'1 séance déjà notée ici')
    D=pg.evaluate("Object.values(JSON.parse(localStorage.zD).seances||{})");egal('dans le compte',[[s['i'],s['a'],s['t'],[[v.get('k'),v['n'],v['r']] for v in s['v']]] for s in D],[['701','Léa','Rocher sec.',[[802,'La Belle',0],[803,'La Dure',2],[None,'Voie du <b>topo</b>',1]]]]);egal('pas publiée',len(pg.evaluate("Object.values(JSON.parse(localStorage.zC).P)")),2)
    K('La Dalle du Test').first.click();pg.wait_for_timeout(300);dit('déjà grimpée',kl(),'déjà grimpée');pg.click('#kl .cx');pg.wait_for_timeout(200)
    pg.click('#fb');pg.wait_for_timeout(400);pg.locator('button:visible',has_text='Mes sorties').first.click();pg.wait_for_timeout(400);dit('mes sorties',gd(),'La Dalle du Test','avec Léa','Du premier coup','Voie du <b>topo</b>','Rocher sec.');zones('carnet');ph('mes-sorties');G('Modifier').click();pg.wait_for_timeout(300);egal('retrouvée',[pg.input_value('#sea'),pg.input_value('#set2'),pg.locator('.vo').count()],['Léa','Rocher sec.',3]);pg.locator('[aria-label="Retirer La Dure"]').click();G('Enregistrer').click();pg.wait_for_timeout(400);dit('modifiée',gd(),'La Belle');egal('retirée','La Dure' in gd(),False)
    G('Supprimer').click();pg.wait_for_timeout(200);pg.locator('.jo button').last.click();pg.wait_for_timeout(400);egal('supprimée','La Belle' in gd(),False);egal('effacée du compte',pg.evaluate("Object.keys(JSON.parse(localStorage.zD).seances||{}).length"),0);pg.click('#gdx');pg.wait_for_timeout(200)
    # Textes en panne, choix gardé, 3D, sans copie
    pg.evaluate("caches.delete('grossecarte-copie-1')");M['texte']='down';pg.evaluate("localStorage['alpes.view']='[45.905,6.884,14]'");pg.reload();pg.wait_for_timeout(2000);dit('choix gardé',pg.inner_text('#cc'),'5c');pg.locator('#cc [data-c=escalade]').click();G('Tout effacer').click();pg.wait_for_timeout(200);pg.click('#gdb .bt');pg.wait_for_timeout(300);egal('tout revenu',MK(),TOUT);va('La Dalle');pg.wait_for_timeout(500);dit('panne',kl(),'n’a pas pu être lue','Réessayer');M.pop('texte');K('Réessayer').click();pg.wait_for_timeout(500);dit('réessayé',kl(),'Trois secteurs');pg.click('#kl .cx')
    pg.evaluate("document.querySelector('#td').click()");pg.wait_for_timeout(3500);egal('en 3D',len(MK())>1,True);pg.click('#td');pg.wait_for_timeout(500);pg.click('#chips [data-k=escalade]');pg.wait_for_timeout(300);egal('éteint de nouveau',MK(),[])
    M['sans']=1;pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(1500);pg.click('#chips [data-k=escalade]');pg.wait_for_timeout(900);dit('robot pas encore passé',msg(),'pas encore dans la copie');M.pop('sans')
    M['copie']='down';pg.evaluate("caches.delete('grossecarte-copie-1')");pg.reload();pg.wait_for_timeout(2000);egal('sans copie',MK(),[]);dit('dit',msg(),'n’ont pas pu être lues');c.close()
  b.close()
print('errors',er)
