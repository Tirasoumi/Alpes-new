# Règles et mentions : avertissement de départ, mentions légales, données personnelles, sources citées, signaler sans compte, signalements reçus par le modérateur
import os,sys;os.environ['AVERTI']='0'
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
MOCK+="""(()=>{const J=()=>JSON.parse(localStorage.zC);Object.assign(window.Cloud,{alertes:async()=>{if(localStorage.zSansDroit)throw{code:'permission-denied'};return Object.entries(J().al||{}).filter(([p])=>J().P[p]).map(([p,x])=>({id:p,r:'2',nom:'Refuge des Cosmiques',m:x,al:[p+'_x'],p:{...J().P[p],id:p,v:[]}}))},
juger:async(c,g)=>{const D=J();Object.assign(D.P[c.id],g?{masque:false,n:0}:{masque:true,retire:true,t:''});delete D.cont[c.id];delete D.al[c.id];localStorage.zC=JSON.stringify(D);window.__al=c.al}})})();"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=int(os.environ.get('DPR','1')));pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage['alpes.mes.ok']='non'}",[{**D0,'al':{}},TH]);pg.reload();pg.wait_for_timeout(1200)
    def ph(n):pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t98-{TH}-{n}.png')
    kl=lambda:pg.inner_text('#kl');gd=lambda:pg.inner_text('#gd')
    dit('avertissement au départ',pg.inner_text('#sec'),'c’est toi qui décides','112','conditions d’utilisation');ph('avertissement');egal('par-dessus tout',pg.evaluate("!!document.elementFromPoint(195,300).closest('#sec')"),True);egal('liens à 44 px',pg.evaluate("[...document.querySelectorAll('#sec a')].every(a=>a.offsetHeight>=44)"),True);egal('déborde',pg.evaluate("sec.scrollWidth-sec.clientWidth"),0)
    pg.reload();pg.wait_for_timeout(1000);egal('revient tant qu’il n’est pas lu',pg.is_visible('#sec'),True);pg.click('#sek');egal('fermé',pg.is_visible('#sec'),False);pg.reload();pg.wait_for_timeout(1000);egal('une seule fois',pg.is_visible('#sec'),False)
    # Signaler sans compte
    pg.evaluate("document.querySelector('#ri').click()");pg.wait_for_timeout(1300);pg.mouse.click(195,400);pg.wait_for_timeout(1500);pg.click('[data-o=avis]');pg.wait_for_timeout(300)
    pg.locator('[aria-label="Signaler le passage de Tom"]').click();dit('sans compte',gd(),'Se connecter et signaler','Signaler par e-mail');h=pg.get_attribute('#gdb a[href^="mailto:"]','href');dit('e-mail prérempli',h,'Signalement','2%2Fa3','Tom');ph('signaler');pg.locator('#gdb .bt').first.click();dit('connexion',pg.inner_text('#gt'),'Après la connexion','15 ans ou plus','Lire les conditions');ph('connexion');pg.click('#gtl')
    pg.evaluate("gd.hidden=true;kl.hidden=true;document.querySelector('#fb').click()");dit('15 ans dans le profil',pg.inner_text('#ac'),'15 ans ou plus','Lire les conditions');ph('profil')
    pg.locator('#pm button',has_text='Réglages').click();pg.locator('a[href="mentions.html"]').first.scroll_into_view_if_needed();ph('reglages')
    # Le modérateur voit un signalement seul, le laisse ou le retire
    pg.evaluate("(()=>{const D=JSON.parse(localStorage.zC);D.P.a1.n=1;D.P.a1.raison='droits';D.al={a1:['droits'],a3:['faux','prive']};localStorage.zC=JSON.stringify(D);localStorage.zU='1';localStorage.zMoi='modo';localStorage.zModo='1'})()");pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0
    pg.click('#fb');dit('à relire',pg.inner_text('#pm'),'2 publications à relire');pg.locator('#pm button',has_text='Modération').click();pg.wait_for_timeout(400);dit('signalés',gd(),'Signalé, encore visible','photo ou texte volé','faux ou dangereux, visage ou info privée','Laisser en ligne');ph('moderation')
    pg.locator('#gdb .du button',has_text='Laisser en ligne').first.click();pg.wait_for_timeout(300);egal('signalements emportés',pg.evaluate('__al'),['a1_x']);egal('compteur remis',pg.evaluate("JSON.parse(localStorage.zC).P.a1.n"),0)
    R=pg.locator('#gdb .du .d',has_text='Retirer');R.click();pg.locator('#gdb .du .d').first.click();pg.wait_for_timeout(300);egal('retiré',pg.evaluate("JSON.parse(localStorage.zC).P.a3.retire"),True);dit('plus rien',gd(),'Plus rien à relire')
    # Droits Firebase pas encore en service : les contestations restent lisibles
    pg.evaluate("localStorage.zSansDroit='1'");pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0;pg.click('#fb');pg.locator('#pm button',has_text='Modération').click();pg.wait_for_timeout(300);dit('sans le nouveau droit',gd(),'Rien à relire');pg.evaluate("localStorage.removeItem('zSansDroit')")
    # Pistes affichées : la source est dans le coin de la carte, et repart avec elles
    osm=lambda:pg.evaluate("document.querySelectorAll('.leaflet-control-attribution a[href*=\"openstreetmap.org/copyright\"]').length")
    for a,n in(('rando',0),('piste',1),('rando',0)):pg.evaluate("a=>{localStorage.zU='1';localStorage['alpes.connus']=JSON.stringify([a]);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:[a]}}})}",a);pg.reload();pg.wait_for_timeout(1500);egal('OpenStreetMap cité, '+a,osm(),n)
    # Les deux pages
    for u,MO in(('mentions',('Hébergement','GitHub, Inc.','Conditions d’utilisation','112','15 ans','Camptocamp.org','Signaler','Groupes et classements','répond de ce choix')),('confidentialite',('Qui est responsable','Combien de temps','Tes droits','CNIL','15 ans'))):
      pg.goto(f'http://localhost:8124/{u}.html');dit(u,pg.inner_text('body'),*MO);egal('fond '+u,pg.evaluate("getComputedStyle(document.documentElement).backgroundColor"),'rgb(7, 26, 34)' if TH=='nuit' else 'rgb(255, 255, 255)');egal('déborde '+u,pg.evaluate("document.documentElement.scrollWidth-innerWidth"),0);pg.screenshot(path=f'{OUT}/t98-{TH}-{u}.png',full_page=True)
    c.close()
  print('errors',er)
