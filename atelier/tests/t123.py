# Bouton retour : il ramène à l'écran d'avant, quel qu'il soit (fiches, listes, profil, choix, recherche, tracé, 3D, groupes, trajet à ski), et la croix ramène à la carte. Dans le navigateur aussi
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));LIRE=lambda f,fin:open(os.path.join(ICI,f),encoding='utf8').read().split(fin)[0]
exec(LIRE('t75.py','\nwith sync_playwright'));import json
SKI={'__file__':os.path.abspath(__file__),'__name__':'ski'};exec(LIRE('t74.py','with sync_playwright() as p:'),SKI)
GRP={'__file__':os.path.abspath(__file__),'__name__':'grp'};exec(LIRE('t62.py','\nwith sync_playwright'),GRP)
# Ce qu'on voit, du dessous au dessus
ECRAN="""()=>{const v=i=>!document.getElementById(i).hidden,t=e=>(e?.textContent||'').replace(/[\\u00a0\\u202f]/g,' ').trim(),B=document.body.classList,L=[];
if(B.contains('three'))L.push('3D');if(v('route'))L.push('tracé '+(v('ra')?v('r1')?v('r2')?'réglages':'activité':'nom':document.querySelectorAll('.wp:not(.mid)').length+' points'));
if(v('prof')&&!v('gd'))L.push('profil '+t(prt)+(v('fo')&&v('prb')?' '+(t(fo.querySelector('.tabs [aria-pressed=true]'))||'dossier '+(fo.querySelector('input')?.value||'')):''));
if(v('kl')&&!v('gd'))L.push('fiche '+t(kl.querySelector('h2')));if(v('sv')&&!v('gd'))L.push('itinéraire '+sn.value);if(v('pin'))L.push('point '+pn.value);if(B.contains('seek'))L.push('recherche '+q.value);
for(const[i,n]of[['set','fonds'],['mas','massifs'],['menu','menu'],['acl','activités'],['vis','repère'],['gt','connexion']])if(v(i))L.push(n);if(v('rdb'))L.push('bandeau');if(v('gd'))L.push('page '+t(gdh));return L.join(' + ')||'carte'}"""
ROUTE=lambda n,lo:{'name':n,'act':'rando','but':'temps','dossier':'d1','km':3,'up':300,'dn':100,'maj':1,'data':json.dumps({'wps':[[45.88,lo],[45.89,lo]],'segs':[{'snap':False,'pts':[[45.88,lo,1000],[45.885,lo+.002,1200],[45.89,lo,1400]]}]})}
def rtA(r):
  if 'geopf.fr/geocodage/search' in r.request.url:return r.fulfill(json={'features':[{'properties':{'toponym':'Lac Blanc','city':['Chamonix'],'category':['x'],'classification':3},'geometry':{'coordinates':[6.95,45.95]}}]},headers=H)
  return rt3(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def page(mock,route,port=8124,**k):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',**k);pg=c.new_page();pg.set_default_timeout(6000);pg.set_default_navigation_timeout(30000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script(mock);pg.route(re.compile('^https'),route);return c,pg
  ici=lambda:pg.evaluate(ECRAN)
  def est(n,v,t=25):
    for _ in range(t):
      if ici()==v:break
      pg.wait_for_timeout(100)
    egal(n,ici(),v)
  def ret(n,v,oui=True):egal('retour pris : '+n,pg.evaluate('retour()'),oui);est('retour : '+n,v)
  vue=lambda:[round(x,3) for x in json.loads(pg.evaluate("localStorage['alpes.view']"))]
  # ----- 1. Fiches, choix, profil, recherche -----
  M.clear();M['r']='ok';c,pg=page(MOCK,rtA);pg.goto('http://localhost:8124/index.html')
  pg.evaluate("([d,z])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.view']='[45.905,6.884,14]';localStorage['alpes.connus']='[\"alpi\"]';localStorage.zU='1';localStorage.zD=JSON.stringify(z)}",[Z0,{'points':{'p1':{'name':'Mon coin','note':'','lat':45.885,'lon':6.86,'alt':1500,'dossier':'d1','maj':1}},'routes':{'r1':ROUTE('Balade une',6.86),'r2':ROUTE('Balade deux',6.90)},'folders':{'d1':{'name':'Vacances','color':'bleu','maj':1}},'prefs':{'profil':{'acts':['alpi','ski'],'maj':1}}}]);pg.reload();pg.wait_for_timeout(1500)
  if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
  pg.wait_for_timeout(800);est('départ','carte');egal('rien à défaire',pg.evaluate('retour()'),False)
  crs=lambda t:pg.locator(f'.crs[aria-label^="{t}"]').click();kb=lambda t:pg.locator('#kl button',has_text=t).first.click();REFU='fiche Refuge des Cosmiques';TOUR='fiche Aiguille du Tour'
  crs('Refuge');est('liste',REFU);kb('Aiguille du Tour');est('course',TOUR);kb('Comprendre les cotations');est('guide',"page Comprendre les cotations");pg.locator('#gdn button',has_text='Escalade').click()
  egal('rubrique',pg.locator('#gdn [aria-pressed=true]').inner_text(),'Escalade');ret('rubrique d’avant','page Comprendre les cotations');egal('rubrique revenue',pg.locator('#gdn [aria-pressed=true]').inner_text(),'Alpinisme')
  pg.click('#gdx');est('flèche de la page : la course',TOUR);ret('la liste',REFU);ret('la carte','carte');egal('puis rien',pg.evaluate('retour()'),False)
  # La croix ferme tout : retour n'a plus rien à rouvrir
  crs('Refuge');kb('Aiguille du Tour');est('course',TOUR);pg.click('#kl .cx');est('croix','carte');egal('croix : fini',pg.evaluate('retour()'),False)
  # Refuge, puis un autre : retour les rouvre dans l'ordre, sur le même onglet et au même endroit
  crs('Refuge');kb('Tout voir') if pg.locator('#kl button',has_text='Tout voir').count() else None;kb('Voir la fiche du refuge');est('refuge',REFU);pg.wait_for_function("kl.innerText.includes('Communauté')");pg.locator('#kl [data-o=avis]').click();pg.evaluate("document.querySelector('.crs[aria-label^=Bivouac]').click()");est('autre refuge','fiche Bivouac du Test')
  ret('la fiche du refuge',REFU);egal('le même onglet',pg.locator('#kl .on [aria-selected=true]').get_attribute('data-o'),'avis');ret('l’onglet d’avant',REFU);egal('Infos',pg.locator('#kl .on [aria-selected=true]').get_attribute('data-o'),'infos');ret('la liste des courses',REFU);egal('c’est bien la liste',pg.locator('#kl .on').count(),0);ret('la carte','carte')
  # Choisir, voir la carte, et revenir au choix
  pg.locator('#cc [data-c=alpi]').click();est('choix','page Choisir une course');pg.click('#gdb .bt');est('carte du choix','carte');ret('le choix','page Choisir une course');ret('la carte','carte');egal('puis rien',pg.evaluate('retour()'),False)
  # Profil, dossiers, itinéraire, page du journal
  pg.click('#fb');est('profil','profil Thib');pg.locator('#pm button',has_text='Mes sauvegardes').click();est('sauvegardes','profil Mes sauvegardes Dossiers');pg.click('#fo [aria-label="Ouvrir Vacances"]');est('dossier','profil Mes sauvegardes dossier Vacances')
  pg.locator('#fo .pt1',has_text='Balade une').click();est('itinéraire','itinéraire Balade une');ret('le dossier','profil Mes sauvegardes dossier Vacances');pg.locator('#fo .pt1',has_text='Mon coin').click();est('point','point Mon coin');ret('le dossier','profil Mes sauvegardes dossier Vacances')
  ret('les dossiers','profil Mes sauvegardes Dossiers');pg.locator('#fo .tabs button').nth(1).click();est('onglet','profil Mes sauvegardes Itinéraires (2)');pg.locator('#fo .pt1',has_text='Balade deux').click();est('itinéraire','itinéraire Balade deux')
  # Supprimé entre-temps : retour saute ce qui n'existe plus
  pg.evaluate("fb.click()");est('profil','profil Thib');pg.evaluate("(()=>{const d=JSON.parse(localStorage.zD);delete d.routes.r2;localStorage.zD=JSON.stringify(d)})()");pg.evaluate("Cloud.del('routes','r2')");pg.wait_for_timeout(300);ret('l’itinéraire supprimé est sauté','profil Mes sauvegardes Itinéraires (1)');ret('les dossiers','profil Mes sauvegardes Dossiers');ret('le profil','profil Thib');ret('la carte','carte')
  # Menu Tracer, itinéraires déjà tracés : retour ramène à la carte, pas à un profil jamais ouvert
  pg.click('#rt');est('menu','menu');pg.click('#mk');est('tracés','profil Mes sauvegardes Itinéraires (1)');pg.click('#prb');est('flèche du profil','carte')
  # Recherche : le lieu choisi, puis les réponses et l'endroit d'avant
  v0=vue();pg.click('#q');pg.fill('#q','lac blanc');pg.locator('#res button',has_text='Lac Blanc').click();est('lieu','carte');pg.wait_for_timeout(600);egal('la carte a bougé',vue()!=v0,True);ret('les réponses','recherche lac blanc');pg.locator('#res button',has_text='Lac Blanc').wait_for();pg.wait_for_timeout(600);egal('au même endroit',vue(),v0);ret('la carte','carte')
  pg.click('#mb');est('massifs','massifs');pg.locator('#mas button',has_text='Vanoise').click();est('massif','carte');pg.wait_for_timeout(500);ret('l’endroit d’avant','carte');pg.wait_for_timeout(500);egal('même vue',vue(),v0)
  # Tracé : le dernier point, puis les réglages, puis la carte
  pg.click('#rt');pg.click('#mn');est('activité','tracé activité');pg.locator('#rg button').first.click();pg.click('#rn');est('nom','tracé nom');ret('activité','tracé activité');pg.click('#rn');pg.click('#rn');est('prêt','tracé 0 points')
  pg.locator('[data-m=wild]').click();pg.mouse.click(150,300);est('un point','tracé 1 points');pg.wait_for_timeout(450);pg.mouse.click(230,380);est('deux points','tracé 2 points');ret('un point','tracé 1 points');ret('aucun point','tracé 0 points');ret('le nom','tracé nom');ret('activité','tracé activité');ret('fin','carte')
  # Une sortie commencée dans le journal revient si l'on quitte la page
  pg.click('#fb');pg.locator('#pm button',has_text='Mes sauvegardes').click();pg.locator('#fo .tabs button').nth(1).click();pg.locator('#fo .pt1',has_text='Balade une').click();NO=lambda:pg.click('#jn');NO();pg.locator('#gdb .et button',has_text='Bonnes').click();pg.fill('#jw','Névé au col');pg.evaluate('retour()');est('la fiche','itinéraire Balade une');NO();egal('récit gardé',[pg.input_value('#jw'),pg.locator('#gdb .et [aria-pressed=true]').inner_text()],['Névé au col','Bonnes'])
  pg.locator('#gdb .bt').click();pg.wait_for_timeout(300);NO();egal('récit enregistré : page neuve',pg.input_value('#jw'),'');pg.reload();pg.wait_for_timeout(1500)
  # Modifier un itinéraire, puis renoncer : sa fiche revient
  pg.click('#rt');pg.click('#mk');pg.locator('#fo .pt1',has_text='Balade une').click();est('itinéraire','itinéraire Balade une');pg.click('#se');est('modifier','tracé 2 points');ret('la fiche','itinéraire Balade une');ret('la liste','profil Mes sauvegardes Itinéraires (1)');ret('la carte','carte')
  # 3D : la fiche ouverte en 3D, puis la carte à plat
  pg.click('#td',timeout=30000);est('3D','3D',200);pg.click('#op');est('fonds','3D + fonds');ret('3D','3D');pg.click('#td',timeout=30000);est('à plat','carte');egal('puis rien',pg.evaluate('retour()'),False);pg.click('#td',timeout=30000);est('3D','3D',200);ret('à plat','carte')
  # Le bouton du navigateur, sans rien toucher entre deux
  back=lambda n,v:(pg.evaluate('history.back()'),est('navigateur : '+n,v))
  pg.click('#fb');pg.locator('#pm button',has_text='Mes sauvegardes').click();pg.locator('#fo .tabs button').nth(0).click();pg.click('#fo [aria-label="Ouvrir Vacances"]');pg.locator('#fo .pt1',has_text='Balade une').click();est('itinéraire','itinéraire Balade une');pg.wait_for_timeout(200)
  back('le dossier','profil Mes sauvegardes dossier Vacances');back('dossiers','profil Mes sauvegardes Dossiers')
  back('avant l’onglet','profil Mes sauvegardes Itinéraires (1)');back('profil','profil Thib');back('carte','carte');back('prévenu','carte');dit('avant de quitter',pg.inner_text('#msg'),'Appuie encore');c.close()
  # ----- 2. Groupes : une sortie sur la carte, et retour à la sortie, au groupe, au profil -----
  c,pg=page(GRP['MOCK'],GRP['rt2']);pg.goto('http://localhost:8124/index.html')
  jd=(datetime.date.today()+datetime.timedelta(days=5)).isoformat();DATA=ROUTE('Col',6.88)
  G0={'G':{'g0':{'nom':'Les Rouleurs','u':'u','code':'ABCDEFGH23','sj':[],'vit':True,'pr':'tous','m':{'u':{'a':'Thibault','p':None,'le':1},'m1':{'a':'Lea','p':None,'le':2}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
  SO0={'s0':{'g':'g0','u':'u','le':1,'maj':1,'et':'ok','rep':{'u':'oui'},'act':'route','d':jd,'h':'08:30','t':'Col du matin','rv':'Gare','la':45.9,'lo':6.88,'pre':'','T':DATA['data'],'tr':{'nom':'Col','act':'route','km':3,'up':300,'dn':100}}}
  SO0['s1']={**SO0['s0'],'t':'Tour du soir','h':'17:00','rv':'Mairie'}
  pg.evaluate("([g,s])=>{localStorage.clear();localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zS=JSON.stringify(s);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['route'],maj:1}}})}",[G0,SO0]);pg.reload();pg.wait_for_timeout(1500)
  pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();est('groupes','page Mes groupes');pg.locator('#gdb button',has_text='Les Rouleurs').last.click();est('groupe','page Les Rouleurs');pg.locator('.so1',has_text='Col du matin').click();pg.wait_for_timeout(300);T0=ici();egal('sortie',T0.startswith('page ') and T0!='page Les Rouleurs',True)
  pg.locator('#gdb button',has_text='Voir sur la carte').first.click();est('rendez-vous','bandeau');pg.click('#fb');est('profil par-dessus','profil Thibault + bandeau');ret('rendez-vous','bandeau');ret('la sortie',T0);dit('la même',pg.inner_text('#gd'),'Col du matin','Gare');ret('le groupe','page Les Rouleurs');ret('les groupes','page Mes groupes');ret('profil','profil Thibault');ret('carte','carte')
  pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.locator('#gdb button',has_text='Les Rouleurs').last.click();pg.locator('.so1',has_text='Col du matin').click();pg.locator('#gdb button',has_text='Voir sur la carte').first.click();est('rendez-vous','bandeau');pg.click('#rdr');est('« Retour » du bandeau',T0);ret('pas de boucle','page Les Rouleurs')
  # L'itinéraire de la sortie fermé par sa croix : le bandeau et le retour ramènent encore à la sortie
  for comment in('bandeau','téléphone'):
   pg.locator('.so1',has_text='Col du matin').click();pg.locator('#gdb button',has_text='Voir l’itinéraire').first.click();pg.wait_for_selector('#sv',state='visible');pg.click('#sc');est('itinéraire fermé','bandeau')
   if comment=='bandeau':pg.click('#rdr');est('la sortie, par le bandeau',T0)
   else:ret('la sortie, par le téléphone',T0)
   ret('le groupe','page Les Rouleurs')
  # Nom du groupe tapé puis retour : gardé ; bouton à confirmer : retour l'annule sans quitter la page
  pg.locator('#gdb button',has_text='Gérer le groupe').click();pg.fill('#grn','Les Grimpeurs');pg.evaluate('retour()');pg.locator('#gdb button',has_text='Gérer le groupe').click();egal('nom gardé',pg.input_value('#grn'),'Les Grimpeurs')
  pg.locator('#gdb button',has_text='Renouveler le code').click();egal('à confirmer',pg.locator('#gdb button',has_text='Confirmer ?').count(),1);egal('retour pris',pg.evaluate('retour()'),True);egal('annulé, même page',[pg.locator('#gdb button',has_text='Renouveler le code').count(),pg.locator('#gdb button',has_text='Confirmer ?').count()],[1,0]);ret('le groupe','page Les Rouleurs')
  # Une deuxième sortie montrée après la première : « Retour » ramène à la deuxième
  va=lambda t:(pg.locator('.so1',has_text=t).click(),pg.locator('#gdb button',has_text='Voir sur la carte').first.click(),est('sur la carte : '+t,'bandeau'))
  va('Col du matin');pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.locator('#gdb button',has_text='Les Rouleurs').last.click();va('Tour du soir');pg.click('#rdr');pg.wait_for_timeout(300);dit('la deuxième sortie',pg.inner_text('#gd'),'Tour du soir','Mairie');c.close()
  # ----- 3. Ski : piste, trajet, choix d'un départ -----
  dt=SKI['dt'];c,pg=page(SKI['MOCK'],SKI['rt'],permissions=['geolocation'],geolocation={'latitude':45.4999,'longitude':6.6802,'accuracy':8});SKI['M']['b']=SKI['M'].get('b')
  pg.clock.install(time=dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.goto('http://localhost:8124/index.html')
  pg.evaluate("()=>{localStorage.clear();localStorage['alpes.view']='[45.4978,6.67,15]';localStorage['alpes.connus']='[\"piste\"]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste'],maj:1}}})}");pg.reload();pg.wait_for_timeout(2500)
  if pg.is_visible('#gd'):pg.evaluate('retour()');pg.wait_for_timeout(300)
  pg.mouse.click(195,400);pg.locator('#kl button',has_text='Se rendre au départ').wait_for();P0=ici();egal('fiche d’une piste ou remontée',P0.startswith('fiche '),True);ret('la carte','carte')
  # Pendant le guidage, retour laisse le guidage : il ne s'arrête qu'avec sa croix
  pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.wait_for_timeout(600);pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');est('guidage','carte');egal('rien à défaire',pg.evaluate('retour()'),False);egal('guidage gardé',pg.is_visible('#gui'),True);pg.click('#gui .cx')
  # « Se rendre au départ » abandonné pendant la recherche de la position : rien ne reste du trajet
  pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.evaluate('navigator.geolocation.getCurrentPosition=navigator.geolocation.watchPosition=()=>0');pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');P1=ici();pg.click('#kl .se .bt');est('position cherchée','carte');ret('la piste',P1);ret('la carte','carte');egal('aucune arrivée gardée',pg.locator('.epi').count(),0)
  # Guidage arrêté à la croix : le trajet, son détail, puis le choix d'une autre arrivée
  AL='fiche Aller à ski';pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.wait_for_timeout(600);pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');pg.click('#gui .cx');pg.wait_for_selector('.pps.apr');pg.wait_for_timeout(600);A0=ici();pg.locator('.act2 button',has_text='Voir le détail').click();est('détail',AL)
  pg.locator('.dea .kb').nth(1).click();est('choix de l’arrivée','carte');ret('le panneau',AL);dit('le départ est gardé',pg.inner_text('#kl'),'Ma position')
  ret('le trajet',A0);ret('la carte','carte');egal('plus de trajet',pg.locator('.epi').count(),0);egal('rien à défaire',pg.evaluate('retour()'),False);c.close()
  b.close()
print('errors',er+SKI['er']+GRP['er'])
