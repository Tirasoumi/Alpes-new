# C'est parti : aperçu du trajet, guidage par le GPS, remontée qui ferme en route, sortie du trajet, arrivée, reprise après rechargement. Le décor est celui de t74
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'t74.py'),encoding='utf8').read().split('with sync_playwright() as p:')[0].replace("print('ok ' if a==b else 'NON',n,a if a!=b else '')","print('ok ' if a==b else 'NON',n,a if a!=b else '',flush=True)"))
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation'],geolocation={'latitude':45.4999,'longitude':6.6802,'accuracy':8});pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.clock.install(time=dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8123/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.4978,6.67,15]';localStorage['alpes.connus']='[\"piste\"]';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",TH)
    kl=lambda:pg.inner_text('#kl').replace('\u202f',' ').replace('\xa0',' ')
    def fini(det=True):
      pg.wait_for_function("!kl.hidden&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.wait_for_timeout(300)
      if det and pg.locator('.pps.apr').count():pg.locator('.act2 button').first.click();pg.wait_for_timeout(200)
      return kl()
    def ouvre(b_,det=True):
      M['b']=b_;pg.wait_for_timeout(700);pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(1500);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.click('#kl .se .bt');pg.wait_for_function("!gui.hidden||!kl.hidden&&!kl.querySelector('.se')&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.is_visible('#gui') and pg.click('#gui .cx');return fini(det)
    # L'aperçu montre tout le trajet au-dessus du panneau, puis « C'est parti » guide étape par étape
    gui=lambda:pg.inner_text('#gui').replace('\u202f',' ').replace('\xa0',' ')
    def va(la,lo,n=1,pas=5000):
      for i in range(n):c.set_geolocation({'latitude':la,'longitude':lo+i*1e-6,'accuracy':8});pg.clock.run_for(pas);pg.wait_for_timeout(150)
    pg.clock.set_system_time(dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.evaluate("localStorage['alpes.ski.max']='1'");va(45.4999,6.6802)
    t=ouvre(bulletin(),False);dit('aperçu',t,'Vers Télésiège But','C’est parti','Voir le détail');pg.wait_for_timeout(600)
    egal('couleur à changer sans ouvrir le détail',[pg.locator('#kl .nv4 button').count(),pg.locator('#kl .nv4 [aria-pressed=true]').inner_text()],[4,'Bleue']);pg.locator('#kl .nv4 button').nth(3).click();pg.wait_for_timeout(700);egal('changée, toujours l’aperçu',[pg.locator('#kl .nv4 [aria-pressed=true]').inner_text(),pg.locator('.pps.apr').count(),pg.evaluate("localStorage['alpes.ski.max']")],['Noire',1,'3']);pg.locator('#kl .nv4 button').nth(1).click();pg.wait_for_timeout(900);egal('trajet entier au-dessus du panneau',pg.evaluate("(()=>{const h=kl.getBoundingClientRect().top,P=[...document.querySelectorAll('.epi')].map(p=>p.getBoundingClientRect());return P.length===2&&P.every(r=>r.top>0&&r.bottom<h&&r.left>=0&&r.right<=innerWidth)})()"),True);egal('barre de recherche rangée',pg.is_visible('#top'),False);pg.screenshot(path=f'/tmp/essais/t78-apercu-{TH}.png')
    pg.mouse.click(30,350);pg.wait_for_timeout(300);egal('aperçu fermé : la recherche revient',pg.is_visible('#top'),True);r=pg.locator('.epi.ski-dep').bounding_box();pg.mouse.click(r['x']+r['width']/2,r['y']+r['height']-2);pg.wait_for_timeout(300);pg.click('#kl .bt');va(45.49995,6.68);dit('départ',gui(),'Prends','Télésiège Alpha','Encore','Regarde l’écran à l’arrêt');egal('guide : zones à toucher',pg.evaluate("[...gui.querySelectorAll('button')].filter(e=>e.offsetHeight&&(e.offsetHeight<44||e.offsetWidth<44)).length"),0)
    va(45.4999,6.6802);pg.mouse.move(195,500);pg.mouse.down();pg.mouse.move(195,540,steps=4);pg.mouse.up();egal('déplacer la carte arrête le suivi','Me suivre' in gui(),True);pg.locator('#gui .g2 button').first.click();va(45.504,6.68,2,20000);dit('sur la remontée',gui(),'Tu es sur','En haut : Piste Bleuet');pg.screenshot(path=f'/tmp/essais/t78-guide-{TH}.png');va(45.5099,6.68,3,20000);va(45.5085,6.678,2);dit('sur la piste',gui(),'Suis','Piste Bleuet')
    pg.locator('#gui .g2 button').first.click();egal('vue entière','Me suivre' in gui(),True);pg.locator('#gui .g2 button').first.click()
    # Ecran verrouillé : la page dort 6 min pendant que le skieur avance, puis se réveille plus loin sur la piste
    cache=lambda v:pg.evaluate("v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}",v)
    pg.click('#gui .cx');va(45.4999,6.6802);ouvre(bulletin(),False);pg.click('#kl .bt');va(45.49995,6.68);dit('avant le verrouillage',gui(),'Prends','Télésiège Alpha')
    cache(True);pg.clock.fast_forward(360000);cache(False);va(45.504,6.672,1,1000);dit('réveil sur le trajet',gui(),'Suis','Piste Bleuet');pg.wait_for_timeout(500);q=pg.evaluate("(()=>{const r=document.querySelector('.me').getBoundingClientRect();return[r.x,r.y]})()");egal('réveil : carte sur la position',90<q[0]<300 and 200<q[1]<650,True)
    # Réveil ailleurs que sur le trajet, mais près des pistes : un nouveau trajet part de là
    cache(True);pg.clock.fast_forward(120000);cache(False);va(45.5097,6.6828,4,5000);pg.wait_for_timeout(600);dit('réveil hors du trajet',gui(),'Tu as quitté le trajet. En voici un nouveau')
    # Une remontée ferme pendant le guidage : il faut un autre trajet
    pg.click('#gui .cx');egal('guidage arrêté',[pg.is_visible('#gui'),'C’est parti' in kl()],[False,True]);va(45.4999,6.6802);ouvre(bulletin(),False);pg.click('#kl .bt');va(45.49995,6.68);M['b']=bulletin(('ALPHA',));[pg.clock.run_for(290000) for i in range(6)];[(pg.clock.run_for(5000),pg.wait_for_timeout(500)) for i in range(16) if 'annoncé comme' not in gui()];dit('fermeture en route',gui(),'Télésiège Alpha est annoncé comme fermé','Téléski Bêta')
    va(45.5,6.6804);c.set_geolocation({'latitude':45.5,'longitude':6.6805,'accuracy':400});pg.clock.run_for(25000);pg.wait_for_timeout(200);dit('position imprécise',gui(),'Signal GPS perdu')
    # Loin du trajet : nouveau calcul ; aucun réseau autour : l'ancien trajet reste
    va(45.52,6.70,5);dit('hors du trajet',gui(),'Tu t’éloignes du trajet','Pas de nouveau trajet d’ici')
    va(45.4999,6.6803,2);va(45.5045,6.6821,2,20000);va(45.5099,6.6839,3,20000);va(45.5085,6.678,3,20000);va(45.504,6.672,3,20000);va(45.4990,6.6704,2,20000);va(45.4979,6.67,3,1000);egal('arrivé',[pg.is_visible('#gui'),'Tu es arrivé : Télésiège But' in pg.inner_text('#msg')],[False,True])
    # Page rechargée en route
    va(45.4999,6.6802);ouvre(bulletin(),False);pg.click('#kl .bt');va(45.49995,6.68);pg.reload();pg.wait_for_timeout(1500);pg.clock.run_for(3000);dit('reprise proposée',pg.inner_text('#msg'),'Guidage interrompu vers Télésiège But');pg.click('#msg button');dit('reprise',fini(False),'Vers Télésiège But')
    # Appli Android : la position passe par le service, et le guidage avance page cachée
    pg.evaluate("()=>{window.Native={niveau:2,suivre:async f=>{window.__gps=f;return()=>{window.__stop=1}},notifications:()=>{},reglages:()=>{}}}");pg.click('#kl .bt');pg.wait_for_timeout(300);dit('Android : verrouillage permis',gui(),'Tu peux verrouiller le téléphone')
    cache(True);[(pg.evaluate("([a,b])=>__gps({la:a,lo:b,acc:8,t:Date.now()})",q),pg.clock.run_for(60000)) for q in((45.49995,6.68),(45.504,6.68),(45.5095,6.68),(45.504,6.672))];t=pg.evaluate("document.querySelector('#gui').textContent");dit('Android : avance verrouillé',t,'Suis','Piste Bleuet')
    cache(False);pg.click('#gui .cx');egal('Android : suivi coupé',pg.evaluate('window.__stop'),1);pg.evaluate("()=>{delete window.Native}")
    # Android : la consigne s'écrit sur l'écran verrouillé, sans jamais couper le suivi entre deux textes
    pg.evaluate("()=>{const W=new Map();let n=0;window.__W=W;window.__min=9;window.__T=[];window.Native={niveau:2,suivre:async()=>()=>{},notifications:()=>{},reglages:()=>{}};window.Capacitor={Plugins:{BackgroundGeolocation:{addWatcher:async(o,f)=>{const id='w'+ ++n;W.set(id,[o,f]);__T.push(o.backgroundTitle+' | '+o.backgroundMessage);return id},removeWatcher:async({id})=>{W.delete(id);__min=Math.min(__min,W.size)}}}}}")
    pg.click('#kl .bt');pg.wait_for_timeout(300);dit('verrouillé : annoncé',gui(),'la consigne s’affiche dans une notification');cache(True);envoi="([a,b])=>[...__W.values()].pop()[1]({latitude:a,longitude:b,accuracy:8})"
    [(pg.evaluate(envoi,q),pg.wait_for_timeout(80),pg.clock.run_for(60000)) for q in((45.49995,6.68),(45.504,6.68),(45.5095,6.68),(45.504,6.672))];t=' / '.join(pg.evaluate('__T')).replace('\u202f',' ').replace('\xa0',' ');dit('verrouillé : consignes',t,'Prends : Télésiège Alpha | Puis Piste Bleuet','Tu es sur : Télésiège Alpha | En haut : Piste Bleuet','Suis : Piste Bleuet | Dans ');pg.clock.run_for(45000);pg.wait_for_timeout(100);dit('verrouillé : GPS perdu',pg.evaluate("__T.at(-1)"),'Signal GPS perdu')
    egal('verrouillé : suivi jamais coupé, un seul à la fois',pg.evaluate('[__min,__W.size]'),[1,1]);[(pg.evaluate(envoi,q),pg.wait_for_timeout(80),pg.clock.run_for(5000)) for q in((45.4990,6.6704),(45.4979,6.67))];egal('verrouillé : arrivée affichée',pg.evaluate("[...__W.values()].map(w=>w[0].backgroundTitle)"),['Tu es arrivé']);pg.evaluate('window.setTimeout=()=>0');pg.clock.set_system_time(pg.evaluate('Date.now()+61000')/1000);pg.evaluate(envoi,(45.4979,6.67));pg.wait_for_timeout(100);egal('verrouillé : puis plus rien',pg.evaluate('__W.size'),0)
    cache(False);pg.evaluate("()=>{delete window.Native;delete window.Capacitor}");va(45.4999,6.6802);ouvre(bulletin(),False)
    # Le bouton du + suit le choix « ski » sous la recherche
    pg.click('#kl .cx') if pg.is_visible('#kl .cx') else 0;pg.click('#rt');egal('plus de « Aller à ski » dans Tracer','ski' in pg.inner_text('#menu').lower(),False);pg.click('#rt');pg.wait_for_timeout(300)
    # Fiche d'une piste : un toucher lance le guidage jusqu'à son départ, sans aperçu
    M['b']=bulletin();va(45.4999,6.6802)
    def fiche(la,lo):
      pg.evaluate("localStorage['alpes.view']='[45.504,6.674,15]'");pg.reload();pg.wait_for_timeout(1500);import math
      px=lambda a,o:(256*2**15*(o+180)/360,256*2**15*(1-math.asinh(math.tan(math.radians(a)))/math.pi)/2)
      x,y=px(la,lo);x0,y0=px(45.504,6.674);pg.mouse.click(195+x-x0,400+y-y0);pg.wait_for_selector('#kl .se .bt');pg.wait_for_timeout(400);return kl()
    dit('fiche de piste',fiche(45.504,6.672),'Bleuet','Se rendre au départ','Se rendre à l’arrivée','Voir toute la piste');pg.screenshot(path=f'/tmp/essais/t78-fiche-{TH}.png')
    pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');va(45.49995,6.68);dit('piste : guidage lancé',gui(),'Prends','Télésiège Alpha');egal('sans aperçu',pg.is_visible('#kl'),False);pg.clock.run_for(3000);egal('pas de faux « Guidage interrompu »','interrompu' in pg.inner_text('#msg'),False);pg.screenshot(path=f'/tmp/essais/t78-depart-{TH}.png');pg.click('#gui .cx')
    M['b']=None;va(45.4999,6.6802);fiche(45.504,6.672);pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');dit('ouvertures inconnues, dit',pg.inner_text('#msg'),'Ouvertures du jour inconnues');pg.click('#gui .cx')
    M['b']=bulletin(('ALPHA','BETA'));fiche(45.504,6.672);pg.click('#kl .se .bt');pg.wait_for_function("kl.innerText.includes('Pas de trajet en ce moment')");egal('pas de trajet : pas de guidage',pg.is_visible('#gui'),False);pg.click('#kl .cx')
    M['b']=bulletin();va(45.504,6.68);dit('fiche de remontée',fiche(45.504,6.68),'Se rendre au départ','Voir toute la remontée')
    pg.reload();pg.wait_for_timeout(1200);va(45.4999,6.6802);ouvre(bulletin(),False)
    c.clear_permissions();pg.click('#kl .bt');pg.wait_for_timeout(800);egal('position refusée',[pg.is_visible('#gui'),'a besoin de ta position' in pg.inner_text('#msg')],[False,True]);c.close()
  b.close()
print('errors',er)
