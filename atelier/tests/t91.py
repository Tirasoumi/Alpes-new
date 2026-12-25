# Accueil dégagé : une pastille d'activités et son menu ; pentes et refuges dans « Fond de carte » ; aucun bouton « Groupe »
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
er=[]
def egal(n,a,b):
  print('ok ' if a==b else 'NON',n,a);a==b or er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for th in('jour','nuit'):
    pg=b.new_page(viewport={'width':360,'height':740},has_touch=True);pg.set_default_timeout(5000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("""t=>{localStorage.setItem('zU','1');localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.878,13]';localStorage['alpes.groupe.carte']=JSON.stringify({g:'g',nom:'Essai',u:'u'});localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['ski','rando']}}})}""",th)
    pg.reload();pg.wait_for_timeout(2500)
    egal('barre',pg.evaluate("[...document.querySelectorAll('#chips>*')].filter(e=>e.offsetParent).map(e=>e.textContent)"),['Activités'])
    pg.click('#apl');egal('menu',pg.evaluate("[...document.querySelectorAll('#acl button')].filter(e=>e.offsetParent).map(e=>[e.textContent,e.offsetHeight>=44])"),[['Ski de rando',True],['À pied',True]])
    pg.click('#acl [data-k=rando]');pg.wait_for_timeout(500);egal('pastille',pg.inner_text('#apl').strip(),'À pied');pg.evaluate("document.querySelector('#acl [data-k=rando]').click()");pg.wait_for_timeout(300)
    egal('colonne de droite',pg.evaluate("[...document.querySelectorAll('#side button')].filter(e=>e.offsetParent).slice(0,2).map(e=>e.id)"),['op','mb'])
    egal('rien dehors',[pg.is_visible('#sl'),pg.is_visible('#ri')],[False,False])
    pg.click('#op');egal('dans le panneau, sans défiler',pg.evaluate("[...document.querySelectorAll('#fx button')].map(e=>{const r=e.getBoundingClientRect();return[e.textContent,r.height>=44,r.top>120&&r.bottom<innerHeight-66,e.scrollWidth<=e.clientWidth]})"),[['Pentes 30°',True,True,True],['Refuges.info',True,True,True]])
    egal('réglage caché',pg.is_visible('#so'),False);pg.click('#sl');pg.click('#ri');pg.wait_for_timeout(1500)
    egal('allumés, panneau ouvert',[pg.get_attribute('#sl','aria-pressed'),pg.get_attribute('#ri','aria-pressed'),pg.is_visible('#so'),pg.is_visible('#set')],['true','true',True,True])
    egal('le message ne couvre pas les boutons',pg.evaluate("[...document.querySelectorAll('#fx button,#so')].every(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})"),True);pg.screenshot(path=f'/tmp/essais/t91-{th}-panneau.png')
    pg.evaluate("()=>{const s=document.querySelector('#so');s.value=80;s.dispatchEvent(new Event('input'))}")
    egal('opacité',pg.evaluate("[...document.querySelectorAll('.leaflet-slope-pane .leaflet-layer')].map(e=>e.style.opacity)"),['0.8'])
    pg.click('#op');pg.wait_for_timeout(500);egal('refuges sur la carte',pg.locator('.rif').count()>0,True);pg.screenshot(path=f'/tmp/essais/t91-{th}-carte.png')
    pg.click('#op');pg.click('#sl');pg.click('#ri');pg.wait_for_timeout(400);egal('éteints',[pg.locator('.rif').count(),pg.is_visible('#so')],[0,False])
    pg.close()
  print('errors',er)
