# Itinéraires VTT décrits sur Camptocamp : sur la carte, dans la liste, dans la fiche ; copie absente ou sans VTT
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json
LONG='Montée : Petit col\n• Par la route puis la piste. '+'Le sentier monte en lacets dans la forêt. '*20+'\n\nDescente\n• Droit dans la pente. FIN DU TEXTE'
IT=[{'i':1700709,'n':'Petit col <b>du Test</b>','a':['vtt'],'l':[[[45.895,6.874],[45.905,6.884],[45.915,6.894]]],'s':'Belle boucle en balcon.','d':LONG,'r':'Beaucoup de troupeaux.','u':'M2','v':'V3','e':'E2','h':1150,'z':2400,'p':120,'q':3},
    {'i':133346,'n':'Mont commun','a':['ski','vtt'],'l':[[[45.895,6.894],[45.905,6.884],[45.915,6.874]]],'s':'','d':'Court.','r':'','u':'','v':'V2','e':'','h':900,'z':2500,'p':0,'q':1}]
CAS={'v':'oui'}
def rt2(r):
  u=r.request.url
  if '/donnees/' in u:
    if CAS['v']=='panne':return r.fulfill(status=404,body='',headers=H)
    if u.endswith('index.json'):return r.fulfill(json={'format':1,**({'vtt':{'date':'x','cases':['13/91']}} if CAS['v']=='oui' else {})},headers=H)
    if 'vtt/13-91' in u:return r.fulfill(json=IT,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  if 'waymarkedtrails.org/api' in u:return r.fulfill(status=503,body='',headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t65-{TH}-{N[0]:02d}-{n}.png')
    def neuf(cas):
      CAS['v']=cas;pg.goto('http://localhost:8124/version.json') # pas l'appli : elle réécrirait ses données après l'effacement
      pg.evaluate("([t,d])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zD=d;localStorage['alpes.connus']='[\"vtt\"]'}",[TH,json.dumps({'points':{},'routes':{},'folders':{},'prefs':{'profil':{'acts':['vtt'],'maj':1}}})])
      pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))");pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(2500)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    # Les tracés arrivent quand la copie est lue : on retouche la carte jusqu'à les trouver
    def croise():
      for _ in range(12):
        pg.mouse.click(195,400);pg.wait_for_timeout(700)
        if pg.is_visible('#kl'):return
    neuf('oui');ph('carte');croise()
    dit('liste au croisement',pg.inner_text('#kl'),'2 itinéraires passent ici','Petit col <b>du Test</b>','montée M2, descente V3','Mont commun');ph('liste')
    pg.locator('#kl .kb',has_text='Petit col').click();pg.wait_for_timeout(1500);sv=lambda:pg.inner_text('#sv')
    dit('fiche',sv(),'Itinéraire VTT décrit sur Camptocamp','M2, roulant','V3, technique','E2, modérée','120 m de montée','Belle boucle en balcon.','Remarques','Beaucoup de troupeaux.','CC BY-SA 3.0','VTT');egal('texte replié','FIN DU TEXTE' in sv(),False);ph('fiche')
    egal('liens',pg.evaluate("[...document.querySelectorAll('#sq a')].map(a=>a.href).filter(h=>/=1700709|routes.1700709/.test(h)).length"),2)
    pg.evaluate("document.querySelector('#sq').scrollIntoView()");ph('texte');egal('bouton assez haut',pg.evaluate("[...document.querySelectorAll('#sq button')].every(b=>b.offsetHeight>=44)"),True);pg.locator('#sq button',has_text='Lire la suite').click();egal('texte entier','FIN DU TEXTE' in sv(),True);egal('rien ne déborde',pg.evaluate("sv.scrollWidth-sv.clientWidth"),0)
    pg.locator('#sy').click();pg.wait_for_timeout(500);R=json.loads(pg.evaluate("JSON.stringify(Object.values(JSON.parse(localStorage.zD).routes))"));egal('gardé dans mes itinéraires',[len(R),R[0]['act'],'FIN DU TEXTE' in R[0]['info']],[1,'vtt',True])
    neuf('oui');croise();pg.locator('#kl .kb',has_text='Mont commun').click();pg.wait_for_timeout(1000);dit('fiche commune',sv(),'Fiche commune avec : ski de rando','ébauche','V2, facile');pg.evaluate("document.querySelector('#sq').scrollIntoView()");ph('commune');egal('pas de montée inventée','M2' in sv(),False)
    for cas in('sans','panne'):neuf(cas);pg.mouse.click(195,400);pg.wait_for_timeout(400);egal('copie '+cas+' : rien',pg.is_visible('#sv') or pg.is_visible('#kl'),False)
    c.close()
  b.close()
print('errors',er)
