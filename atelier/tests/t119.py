# Relevés quatre fois par jour, départ des remontées, épingles de départ et d'arrivée : heures du robot, âge d'un relevé, sens d'une remontée dessinée à l'envers
import re,os,sys,json,subprocess,copy,datetime as dt
src=open(os.path.dirname(os.path.abspath(__file__))+'/t74.py',encoding='utf8').read();exec(src[:src.index('\nwith sync_playwright')])
from PIL import Image
import io
# Le robot : quand relever ?
js="import('"+RAC+"/robot/ouvertures.mjs').then(m=>console.log(JSON.stringify(JSON.parse(process.argv[1]).map(([t,l])=>m.attente(Date.parse(t),l?Date.parse(l):0)))))"
C=[('2026-12-28T05:07Z','2026-12-27T14:01Z',None),('2026-12-28T06:50Z','2026-12-27T14:01Z',2400),('2026-12-28T08:10Z','2026-12-27T14:01Z',0),('2026-12-28T08:10Z','2026-12-28T07:31Z',3000),('2026-12-28T09:20Z','2026-12-28T09:01Z',None),('2026-12-28T15:39Z','2026-12-28T11:31Z',0),('2026-12-28T15:41Z','2026-12-28T11:31Z',None),('2027-04-10T07:59Z','2027-04-10T06:31Z',60)]
r=subprocess.run(['node','-e',js,json.dumps([c[:2] for c in C])],capture_output=True,text=True);egal('robot : 8 h 30, 10 h, 12 h 30, 15 h',json.loads(r.stdout or '0'),[c[2] for c in C])
open(OUT+'/stations.json','w').write(json.dumps({'format':1,'lu':0,'s':[]}));r=subprocess.run(['node',RAC+'/robot/ouvertures.mjs',OUT,'attente'],capture_output=True,text=True);egal('robot : réponse au script',bool(re.fullmatch(r'\d+|non',r.stdout.strip())),True)
# La remontée « But » dessinée du haut vers le bas
for w in SKI['r']:
  if w['id']==12:w['l'].reverse()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation'],geolocation={'latitude':45.4999,'longitude':6.6802,'accuracy':8});pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt)
    pg.goto('http://localhost:8123/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.4978,6.67,15]';localStorage['alpes.connus']='[\"piste\"]';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",TH)
    kl=lambda:pg.inner_text('#kl').replace('\u202f',' ').replace('\xa0',' ')
    def fiche(o):
      M['b']=o;pg.wait_for_timeout(700);pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.wait_for_function("!kl.innerText.includes('Lecture des')");return kl()
    def heure(h,m):pg.clock.set_system_time(dt.datetime(2026,12,28,h-1,m,tzinfo=dt.timezone.utc))
    dit('relevé frais',fiche(bulletin()),'Ouverte, ferme à 16 h 30','Relevé de 11 h 50.')
    # Entre deux relevés, l'heure est dite, et qu'il faut vérifier
    dit('relevé de deux heures',fiche(bulletin((),'28/12/2026 à 10:00')),'Ouverte, ferme à 16 h 30','Relevé de 10 h 00, à vérifier sur place')
    o=bulletin((),'28/12/2026 à 10:00');[x.__setitem__(2,'p') or x.__setitem__(3,630) for x in o['r'] if x[0]=='BUT'];dit('prévue depuis le relevé : pas confirmée',fiche(o),'Ouverture prévue à 10 h 30, pas confirmée')
    [x.__setitem__(3,735) for x in o['r'] if x[0]=='BUT'];dit('prévue plus tard',fiche(o),'Pas encore ouverte, prévue à 12 h 15')
    # Écrite « fermée » avec une heure d'ouverture passée depuis le relevé, ou en retard au relevé : pas fermée, pas confirmée
    def but(e,deb,msg=''):
      o=bulletin((),'28/12/2026 à 10:00');[(x.__setitem__(2,e),x.__setitem__(3,deb),x.__setitem__(5,msg)) for x in o['r'] if x[0]=='BUT'];return o
    dit('fermée avant son heure',fiche(but('f',610)),'Ouverture prévue à 10 h 10, pas confirmée');egal('pas barrée sur le plan',pg.locator('.srm.f').count(),0)
    dit('retardée',fiche(but('r',540)),'Retardée au dernier relevé');dit('fermée à son heure',fiche(but('f',540)),'Fermée d’après la station');dit('fermeture annoncée',fiche(but('p',610,'FERMÉE POUR LA SAISON')),'Fermée d’après la station')
    heure(9,40);o=bulletin((),'28/12/2026 à 08:30');[x.__setitem__(2,'f') for x in o['r']];dit('matin, avant le deuxième relevé',fiche(o),'Ouverture pas encore confirmée','Relevé de 8 h 30');heure(12,0);o=but('p',735)
    heure(13,45);dit('relevé trop vieux',fiche(o),'Ouverture inconnue');heure(12,0)
    # Le départ est en bas, même dessinée à l'envers
    fiche(bulletin());pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');pg.click('#gui .cx');pg.wait_for_selector('.pps.apr');pg.wait_for_timeout(700)
    e=pg.evaluate("['ski-dep','ski-arr'].map(k=>{const E=document.querySelectorAll('.epi.'+k),r=E[0].getBoundingClientRect();return[E.length,r.width,r.height,r.x+r.width/2,r.bottom-3]})");egal('une épingle au départ, une à l’arrivée',[x[:3] for x in e],[[1,32,40],[1,32,40]])
    v=pg.evaluate("(()=>{const m=JSON.parse(localStorage['alpes.view']);return m})()");n=256*2**v[2]
    import math
    px=lambda a,o:(195+n*(o-v[1])/360,400+n*(-math.asinh(math.tan(math.radians(a)))+math.asinh(math.tan(math.radians(v[0]))))/(2*math.pi))
    ec=lambda p,q:max(abs(p[0]-q[0]),abs(p[1]-q[1]))<4
    egal('départ : ma position',ec(e[0][3:],px(45.4999,6.6802)),True);egal('arrivée : la gare du bas',ec(e[1][3:],px(45.4978,6.67)),True)
    pg.screenshot(path=f'/tmp/essais/t119-{TH}.png')
    # Changer de départ sur la carte reste possible depuis le détail du trajet
    pg.locator('.act2 button').first.click();pg.locator('.dea .kb').first.click();egal('panneau rangé pendant le choix',pg.is_visible('#kl'),False);dit('consigne',pg.inner_text('#msg'),'d’où tu pars')
    c.close()
  b.close()
print('errors',er)
