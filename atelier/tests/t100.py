# Corrections après l'essai complet (décembre 2026), côté montagne : texte de Camptocamp nettoyé, brouillon gardé, horaire vérifié, bulletin du bon massif, nom et croix toujours là en plein écran. La base est factice
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t82.py')).read().split('\nwith sync_playwright')[0])
TX[601]['d']='## Approche\n**Gramusat XIII\n**\nLa face &amp;#39;nord&amp;#39; est raide.\nL1 ·  ·  · Départ en neige\n____\n_Par le bas_\n=> Sortie.\n'+'\n'.join('Paragraphe %d.'%i for i in range(40))
# Deux massifs voisins : la cascade est dans le premier, le centre de la carte sera dans le second
def carre(i,x0,x1):return {'type':'Feature','properties':{'id':i},'geometry':{'type':'Polygon','coordinates':[[[x0,45.7],[x1,45.7],[x1,46.1],[x0,46.1],[x0,45.7]]]}}
def rt4(r):
  u=r.request.url
  if 'FR_micro-regions' in u:return r.fulfill(json={'type':'FeatureCollection','features':[carre('FR-98',6.5,6.95),carre('FR-99',6.95,7.04)]},headers=H)
  if '_names/fr.json' in u:return r.fulfill(json={'FR-98':'Massif de la glace','FR-99':'Massif voisin'},headers=H)
  if 'avalanche.report' in u:return r.fulfill(json={'bulletins':[]},headers=H)
  return rt3(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok';N=[0]
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt4);pg.route('**/index.html',lambda r:r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('const map=L.map(','const map=window.carte=L.map('),content_type='text/html'));pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['glace','alpi']}}})}",[Z0,TH]);pg.reload();pg.wait_for_timeout(1500)
    if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500)
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t100-{TH}-{N[0]:02d}-{n}.png')
    net=lambda t:re.sub('[\u00a0\u202f]',' ',t);kl=lambda:net(pg.inner_text('#kl'));gd=lambda:net(pg.inner_text('#gd'));msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText")
    pg.evaluate("document.querySelector('#chips [data-k=glace]').click()");pg.wait_for_timeout(900);pg.locator('.gla[aria-label^="Gramusat"]').click();pg.wait_for_timeout(500);pg.locator('#kl button',has_text='Le Dièdre').first.click();pg.wait_for_timeout(900)
    # ----- Texte -----
    t=kl();dit('texte',t,'Gramusat XIII',"La face 'nord' est raide",'Départ en neige','Par le bas','→ Sortie');egal('aucun signe parasite',[x for x in('**','&amp;','#39','____','=>','·  ·','_Par') if x in t],[])
    # ----- Plein écran : le nom et la croix restent en haut pendant la lecture -----
    pg.evaluate("kl.scrollTop=200");pg.wait_for_timeout(700);pg.evaluate("kl.scrollTop=700;msg.hidden=true");pg.wait_for_timeout(400)
    egal('plein écran',pg.evaluate("kl.classList.contains('plein')&&kl.scrollTop>400"),True);egal('nom et croix visibles',pg.evaluate("(()=>{const k=kl.getBoundingClientRect(),v=s=>{const r=kl.querySelector(s).getBoundingClientRect(),e=document.elementFromPoint(r.x+Math.min(80,r.width/2),r.y+r.height/2);return r.top>=k.top-1&&r.bottom<k.top+140&&!!e?.closest(s)};return[v('.cx'),v('.sd')]})()"),[True,True]);ph('plein-ecran')
    # ----- Horaire -----
    pg.evaluate("kl.scrollTop=0");pg.locator('#kl button',has_text='Mon horaire').click();pg.wait_for_timeout(300)
    def heures(a,d,r):
      for k,v in zip('abr',(a,d,r)):pg.fill('#ho'+k,v)
      pg.locator('#gdb .bt').first.click();pg.wait_for_timeout(250)
    heures('05:00','14:00','13:00');dit('retour avant le demi-tour',gd(),'le retour vient après le demi-tour');ph('horaire');heures('05:00','14:00','02:00');egal('retour dans la nuit accepté','Vérifie' in gd() and pg.is_visible('#gd'),False)
    if pg.is_visible('#gd'):pg.click('#gdx')
    pg.wait_for_timeout(300)
    # ----- Bulletin : le massif de la cascade, pas celui du centre de la carte -----
    pg.evaluate("carte.setView([45.905,7.0],14,{animate:false})");pg.wait_for_timeout(300);pg.locator('#kl button',has_text='Bulletin d’avalanche').click();pg.wait_for_timeout(900);dit('massif',gd(),'Massif de la glace');egal('pas le voisin','Massif voisin' in gd(),False);pg.click('#gdx');pg.wait_for_timeout(200)
    # ----- Une sortie commencée reste là après un retour en arrière -----
    pg.locator('#kl button',has_text=re.compile('^Sorties')).first.click();pg.wait_for_timeout(400);R=pg.locator('#kl button',has_text=re.compile('Raconter|Publier|Ajouter|Écrire')).first;R.click();pg.wait_for_timeout(600)
    pg.fill('#aw','Belle glace bleue, relais en place.');pg.fill('#ah','départ 8 h');pg.click('#gdx');pg.wait_for_timeout(300);R.click();pg.wait_for_timeout(600);egal('brouillon retrouvé',[pg.input_value('#aw'),pg.input_value('#ah')],['Belle glace bleue, relais en place.','départ 8 h']);pg.locator('#gdb .bt').last.click();pg.wait_for_timeout(700);dit('publiée',msg(),'publiée')
    R=pg.locator('#kl button',has_text=re.compile('Raconter|Publier|Ajouter|Écrire')).first
    if R.count():R.click();pg.wait_for_timeout(500);egal('vide après publication',pg.input_value('#aw'),'')
    c.close()
  print('errors',er)
