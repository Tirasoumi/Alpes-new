# Raquettes : menu des activités, itinéraires décrits sur Camptocamp (carte, liste, fiche, dès le zoom 10), tracer, enregistrer, journal, profil, refuge ; copie absente ou sans raquettes
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json
IT=[{'i':501,'n':'Pointe <b>du Test</b>','a':['raquettes'],'l':[[[45.895,6.874],[45.905,6.884],[45.915,6.894]]],'s':'Un belvédère.','d':'Par la forêt.','r':'Risque après une chute de neige.','c':'R3','h':750,'z':2100,'o':'NW,N','q':3},
    {'i':502,'n':'Crêt commun','a':['ski','raquettes'],'l':[[[45.895,6.894],[45.905,6.884],[45.915,6.874]]],'s':'','d':'Court.','r':'','c':'','h':0,'z':0,'o':'','q':1}]
CAS={'v':'oui'}
def rt2(r):
  u=r.request.url
  if '/donnees/' in u:
    if CAS['v']=='panne':return r.fulfill(status=404,body='',headers=H)
    if u.endswith('index.json'):return r.fulfill(json={'format':1,**({'raquettes':{'date':'x','cases':['13/91']}} if CAS['v']=='oui' else {})},headers=H)
    if 'raquettes/13-91' in u:return r.fulfill(json=IT,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  if 'waymarkedtrails.org' in u:er.append('Waymarked Trails demandé pour les raquettes : '+u)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t105-{TH}-{N[0]:02d}-{n}.png')
    def neuf(cas,acts=('raq',),z=14):
      CAS['v']=cas;pg.goto('http://localhost:8124/version.json')
      pg.evaluate("([t,d,z,k])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']=`[45.905,6.884,${z}]`;localStorage.zU='1';localStorage.zD=d;localStorage['alpes.connus']=k}",[TH,json.dumps({'points':{},'routes':{},'folders':{},'prefs':{'profil':{'acts':list(acts),'maj':1}}}),z,json.dumps(list(acts))])
      pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(2500)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    def croise():
      for _ in range(12):
        pg.mouse.click(195,400);pg.wait_for_timeout(700)
        if pg.is_visible('#kl') or pg.is_visible('#sv'):return
    sv=lambda:pg.inner_text('#sv');gd=lambda:pg.inner_text('#gd');bt=lambda t:pg.locator('#gdb button',has_text=t).last
    # Ajoutée depuis le menu de la carte
    neuf('oui',('ski',));pg.click('#apl');pg.click('#acl [data-autre]');pg.click('#acl [data-n=raq]');pg.wait_for_timeout(300);egal('ajoutée au profil',pg.evaluate("JSON.parse(localStorage.zD).prefs.profil.acts"),['ski','raq']);dit('nom',pg.inner_text('#acl'),'Raquettes');egal('icône dessinée',pg.evaluate("(()=>{const r=document.querySelector('#acl [data-k=raq] svg use, #acl [data-k=raq] svg path').getBoundingClientRect();return r.width>8})()"),True);ph('menu')
    # Sur la carte, dès le zoom 10
    neuf('oui',z=10);croise();dit('touchés au zoom 10',pg.inner_text('#kl'),'2 itinéraires passent ici')
    neuf('oui');dit('pastille',pg.inner_text('#chips')+pg.inner_text('#cc'),'Raquettes','Camptocamp');ph('carte');croise()
    dit('liste au croisement',pg.inner_text('#kl'),'2 itinéraires passent ici','Pointe <b>du Test</b>','Décrit sur Camptocamp, R3','Crêt commun');ph('liste')
    pg.locator('#kl .kb',has_text='Pointe').click();pg.wait_for_timeout(1800);dit('fiche',sv(),'Itinéraire à raquettes décrit sur Camptocamp','R3, pente modérée','montée 750 m','point haut 2 100 m'.replace(' 100','\u202f100'),'NO, N','Un belvédère.','Remarques','CC BY-SA 3.0','Raideur','Voir le risque d’avalanche ici');ph('fiche')
    egal('ses liens',pg.evaluate("[...document.querySelectorAll('#sq a')].map(a=>a.href).filter(h=>/=501$|routes.501$/.test(h)).length"),2);egal('secteur en raquettes',pg.evaluate("[...document.querySelectorAll('#sq a')].some(a=>a.href.includes('act=snowshoeing'))"),True)
    pg.evaluate("document.querySelector('#sq').scrollIntoView()");ph('texte');egal('rien ne déborde',pg.evaluate("sv.scrollWidth-sv.clientWidth"),0)
    pg.locator('#sy').click();pg.wait_for_timeout(500);R=json.loads(pg.evaluate("JSON.stringify(Object.values(JSON.parse(localStorage.zD).routes))"));egal('gardé dans mes itinéraires',[len(R),R[0]['act']],[1,'raq'])
    # Journal : la neige, pas le sentier
    pg.evaluate("window.retour()");pg.click('#fb');pg.locator('#pm button',has_text='Mes sauvegardes').click();pg.wait_for_timeout(400);pg.locator('#fo .seg button').nth(1).click();pg.locator('#fo .pt1').first.click();pg.wait_for_timeout(1200);dit('sauvegardé en raquettes',sv(),'Raquettes');pg.evaluate("document.querySelector('#jn').click()");dit('journal',gd(),'Poudreuse','Trace déjà faite','Plaques à vent','Raquettes aux pieds dès');egal('pas de boue','Boue' in gd(),False);ph('journal')
    neuf('oui');croise();pg.locator('#kl .kb',has_text='Crêt commun').click();pg.wait_for_timeout(1000);dit('fiche commune',sv(),'Fiche commune avec : ski de rando','ébauche','non notée')
    # Tracer : l'avertissement, une fois
    neuf('oui');pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(300);pg.click('#rg [data-a=raq]');ph('tracer');pg.click('#rn');pg.click('#rn');pg.wait_for_timeout(300);dit('avertissement',pg.inner_text('#msg'),'Sentiers d’été','avalanches','Bulletin');ph('avertissement');pg.locator('#msg button').click();pg.wait_for_timeout(500);dit('bulletin',gd(),'Risque d’avalanche')
    pg.evaluate('window.retour()');pg.wait_for_timeout(400);dit('rappel qui reste',pg.inner_text('#route'),'vérifie le risque d’avalanche');ph('rappel')
    # Enregistrer
    neuf('oui');pg.click('#rt');pg.click('#mg');pg.wait_for_timeout(300);dit('enregistrer',gd(),'Raquettes');egal('proposée en premier',pg.evaluate("document.querySelector('#gdb .ga button').textContent"),'Raquettes');ph('enregistrer')
    # Cotations
    neuf('oui');pg.click('#cc .q');pg.wait_for_timeout(300);dit('cotations',gd(),'R1','R5','Alpin')
    # Profil : son propre grand chiffre
    neuf('oui');pg.evaluate("""()=>{const j=new Date().toLocaleDateString('sv'),d=JSON.parse(localStorage.zD),x=(n,act,up)=>({name:n,act,but:'temps',dossier:'',km:7,up,dn:up,maj:1,data:JSON.stringify({wps:[[45.9,6.88],[45.91,6.89]],segs:[{snap:false,pts:[[45.9,6.88,1500],[45.91,6.89,1900]]}]}),log:JSON.stringify([{id:'e'+n,d:j,e:1,t:[]}])});
      d.routes={a:x('Crêt','raq',620),b:x('Bois','raq',380),c:x('Col','rando',900)};localStorage.zD=JSON.stringify(d)}""");pg.reload();pg.wait_for_timeout(2500)
    if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    pg.click('#fb');pg.wait_for_timeout(1700)
    pr=lambda:pg.inner_text('#cou').replace('\u202f',' ').replace('\xa0',' ');dit('grand chiffre du profil',pr(),'Ta montée en raquettes','1 000','Raquettes','À pied');ph('profil')
    pg.click('#con');pg.wait_for_timeout(300);dit('chiffres au choix',pg.inner_text('#cch'),'Montée','Distance','Sorties','Temps dehors');pg.locator('#cch button',has_text='Distance').click();pg.wait_for_timeout(1500);dit('distance',pr(),'Ta distance en raquettes','14')
    # En 3D : les mêmes tracés, sans calque manquant
    neuf('oui');pg.click('#td');pg.wait_for_timeout(9000);egal('3D ouverte',pg.is_visible('#gl'),True);ph('3d')
    for cas in('sans','panne'):neuf(cas);pg.mouse.click(195,400);pg.wait_for_timeout(400);egal('copie '+cas+' : rien',pg.is_visible('#sv') or pg.is_visible('#kl'),False)
    c.close()
  b.close()
print('errors',er)
