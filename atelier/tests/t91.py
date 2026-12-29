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
    pg.click('#apl');egal('menu',pg.evaluate("[...document.querySelectorAll('#acl button')].filter(e=>e.offsetParent).map(e=>[e.textContent,e.offsetHeight>=44])"),[['Ski de rando',True],['À pied',True],['Autre activité',True]]);pg.screenshot(path=f'/tmp/essais/t91-{th}-menu.png')
    pg.click('#acl [data-k=rando]');pg.wait_for_timeout(500);egal('pastille',pg.inner_text('#apl').strip(),'À pied');pg.evaluate("document.querySelector('#acl [data-k=rando]').click()");pg.wait_for_timeout(300)
    actifs="[...document.querySelectorAll('#acl [aria-pressed=true]')].map(e=>e.textContent)"
    pg.evaluate("document.querySelector('#acl').hidden&&document.querySelector('#apl').click()");pg.click('#acl [data-autre]');tout=pg.locator('#acl button').count();egal('toutes les activités',tout>=10,True);noms=pg.evaluate("[...document.querySelectorAll('#acl button')].map(e=>e.textContent)")
    pg.evaluate("document.querySelector('#acl [data-n=vtt]').click()");pg.wait_for_timeout(300);egal('ajoutée et allumée, menu ouvert, même ordre',[pg.evaluate("JSON.parse(localStorage.zD).prefs.profil.acts"),'VTT' in ' '.join(pg.evaluate(actifs)),pg.is_visible('#acl'),pg.evaluate("[...document.querySelectorAll('#acl button')].map(e=>e.textContent)")==noms,pg.is_visible('#msg')],[['ski','rando','vtt'],True,True,True,False]);pg.screenshot(path=f'/tmp/essais/t91-{th}-autres.png')
    pg.evaluate("document.querySelector('#acl [data-k=vtt]').click();document.querySelector('#apl').click()")
    egal('colonne de droite',pg.evaluate("[...document.querySelectorAll('#side button')].filter(e=>e.offsetParent).slice(0,2).map(e=>e.id)"),['op','mb'])
    egal('rien dehors',[pg.is_visible('#sl'),pg.is_visible('#ri')],[False,False])
    pg.click('#op');egal('dans le panneau, sans défiler',pg.evaluate("[...document.querySelectorAll('#fx button')].map(e=>{const r=e.getBoundingClientRect();return[e.textContent,r.height>=44,r.top>120&&r.bottom<innerHeight-66,e.scrollWidth<=e.clientWidth]})"),[['Pentes 30°',True,True,True],['Avalanche par massif',True,True,True],['Refuges',True,True,True],['Lieux à voir',True,True,True]])
    egal('réglage caché',pg.is_visible('#so'),False);pg.click('#sl');pg.click('#ri');pg.wait_for_timeout(1500)
    egal('allumés, panneau ouvert',[pg.get_attribute('#sl','aria-pressed'),pg.get_attribute('#ri','aria-pressed'),pg.is_visible('#so'),pg.is_visible('#set')],['true','true',True,True])
    egal('le message ne couvre pas les boutons',pg.evaluate("[...document.querySelectorAll('#fx button,#so')].every(e=>{const r=e.getBoundingClientRect();return r.y+r.height/2>=innerHeight||e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})"),True);pg.screenshot(path=f'/tmp/essais/t91-{th}-panneau.png')
    pg.evaluate("()=>{const s=document.querySelector('#so');s.value=80;s.dispatchEvent(new Event('input'))}")
    egal('opacité',pg.evaluate("[...document.querySelectorAll('.leaflet-slope-pane .leaflet-layer')].map(e=>e.style.opacity)"),['0.8']*3)
    pg.click('#op');pg.wait_for_timeout(500);egal('refuges sur la carte',pg.locator('.rif').count()>0,True);pg.screenshot(path=f'/tmp/essais/t91-{th}-carte.png')
    pg.click('#op');pg.click('#sl');pg.click('#ri');pg.wait_for_timeout(400);egal('éteints',[pg.locator('.rif').count(),pg.is_visible('#so')],[0,False])
    pg.close()
    # Sans activité choisie : la pastille le propose et montre tout ; sans compte, elle invite à se connecter
  for th,u in(('jour','1'),('nuit','1'),('jour','')):
    pg=b.new_page(viewport={'width':320,'height':568},has_touch=True);pg.set_default_timeout(5000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([t,u])=>{u?localStorage.setItem('zU',u):localStorage.removeItem('zU');localStorage['alpes.theme']=t;localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:[]}}})}",[th,u]);pg.reload();pg.wait_for_timeout(1500)
    egal('invite à choisir',pg.inner_text('#apl').strip(),'Choisir mes activités');pg.click('#apl');egal('toutes, sans « Autre »',[pg.locator('#acl [data-n]').count()>=10,pg.locator('#acl [data-autre]').count(),pg.evaluate("(()=>{const r=acl.getBoundingClientRect();return r.bottom<nav.getBoundingClientRect().top&&r.right<=side.getBoundingClientRect().left})()")],[True,0,True]);pg.screenshot(path=f'/tmp/essais/t91-{th}-aucune{u}.png')
    pg.click('#acl [data-n=ski]');pg.wait_for_timeout(300)
    if u:
      pg.click('#acl [data-n=rando]');pg.wait_for_timeout(300);egal('deux à la suite',[pg.evaluate("JSON.parse(localStorage.zD).prefs.profil.acts"),pg.inner_text('#apl').strip()],[['ski','rando'],'Ski de rando +1'])
    else:egal('sans compte',[pg.is_visible('#gt'),'Tes activités se gardent dans ton compte.' in pg.inner_text('#gtp')],[True,True])
print('errors',er)
