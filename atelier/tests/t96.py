# Challenges du classement : rien d'ouvert dans un nouveau groupe, le créateur seul choisit, ce qui n'est pas choisi ne se voit pas et ne part pas, la main qui passe. Les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t60.py')).read().split('\nwith sync_playwright')[0])
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script(NATIF+"(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;");pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
      GG={'G':{'g0':{'nom':'La Plagne','u':'u','code':'ABCDEFGH23','sj':[{'n':'La Plagne','d':'2026-12-26','f':'2027-01-02'}],'vit':False,'ch':{'k':[]},'m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS)}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
      pg.evaluate("([t,g,r])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zF='{\"g0\":true}';localStorage.zG=JSON.stringify(g);localStorage.zR=JSON.stringify(r);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}",[TH,GG,RESU]);pg.reload();pg.wait_for_timeout(1500)
      N=[0]
      def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t96-{TH}-{N[0]:02d}-{n}.png')
      gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;G=lambda k:pg.evaluate("k=>JSON.parse(localStorage.zG).G.g0[k]",k)
      def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button,#gd label.cq')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
      def groupe(g='La Plagne'):pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt(g).click();pg.wait_for_timeout(700)
      def change(js):pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG),g=d.G.g0;"+js+";localStorage.zG=JSON.stringify(d);__ecoutes.forEach(f=>f())})()");pg.wait_for_timeout(300)
      # Nouveau groupe : rien
      groupe();dit('le créateur est invité à choisir',gd(),'Choisir les challenges ?','n’a pas encore de classement','Challenges du classement','À choisir');egal('aucun total',pg.locator('#gdb .tot').count(),0);zones('groupe');ph('nouveau')
      bt('Voir le classement').click();pg.wait_for_timeout(300);dit('pas de challenge',gd(),'Pas de challenge','Choisis ce que le groupe compare');egal('aucun podium',pg.locator('.pod').count(),0);zones('vide');ph('vide')
      bt('Choisir les challenges').click();pg.wait_for_timeout(200);dit('le choix',gd(),'tu en es responsable','prendre des risques','Vitesse et chronos','aller trop vite','Vitesse max','Meilleurs temps','lpinisme, cascade de glace et parapente');egal('rien de coché',pg.locator('#gdb input:checked').count(),0);egal('onze challenges',pg.locator('#gdb input').count(),11);zones('choix');ph('choix');pg.evaluate("gd.scrollTop=9999");ph('choix-bas')
      pg.check('#gdb input[value=j]');bt('Valider les challenges').click();dit('trophées seuls',gd(),'choisis-en au moins un autre');egal('rien écrit',G('ch'),{'k':[]});ph('refus')
      pg.check('#gdb input[value=k]');pg.check('#gdb input[value=b]');bt('Valider les challenges').click();pg.wait_for_timeout(700);egal('écrit',[G('ch')['k'],G('ch')['u'],G('vit')],[['k','b','j'],'u',False])
      dit('revenu au classement',gd(),'Tu as choisi les challenges','Changer les challenges');egal('mesures',pg.locator('.mes button').all_inner_texts(),['Km skiés','Descentes']);egal('rien d’autre',[w for w in('Vitesse max','km/h','La fusée','Mange-dénivelé','Curieux') if w in gd()],[]);dit('trophées du jour',gd(),'Lève-tôt');dit('ce que le groupe voit',gd(),'distance, heure de départ, pauses');zones('classement');ph('classement');pg.evaluate("gd.scrollTop=9999");ph('classement-bas')
      pg.click('#gdx');pg.wait_for_timeout(200);dit('page du groupe',gd(),'km','skiés','descentes','Distance, nombre de descentes');egal('pas de dénivelé','descendus' in gd(),False);ph('groupe')
      # Ce qui part : seulement les chiffres choisis
      pg.click('#gdx');pg.click('#gdx');pg.evaluate("document.querySelector('#cb').click()");pg.click('#rt') if pg.is_visible('#rt') else None;pg.wait_for_timeout(300);pg.click('#mg');pg.wait_for_timeout(200);pg.locator('#gdb .ga button',has_text=re.compile('^Ski$')).click();bt('Démarrer').click();pg.wait_for_timeout(300)
      pg.evaluate("f=>{const P=eval('('+f+')')();for(const q of P)__gps(q)}",JOURNEE);pg.wait_for_timeout(300);pg.click('#ep');pg.clock.run_for(1000);pg.click('#ef');pg.wait_for_selector('#gdb .gb',timeout=20000);pg.clock.run_for(3500);pg.wait_for_timeout(500)
      x=pg.evaluate("JSON.parse(localStorage.zR).u||null");egal('envoyé',bool(x),True)
      if x:egal('seulement ce qui est choisi',[sorted(x['j'][A27]),x['s'],x['a']],[['a','b','d','k','r'],{},{}])
      pg.evaluate("gdx.click()");pg.wait_for_timeout(300)
      # Un membre, puis un administrateur : ils voient qui a choisi, sans pouvoir changer
      change("g.u='m0';g.ch.u='m0'");groupe();egal('membre : pas de réglage',[w for w in('Challenges du classement','Choisir les challenges') if w in gd()],[]);bt('Voir le classement').click();pg.wait_for_timeout(300);dit('qui a choisi',gd(),'Challenges choisis par Léa');egal('pas de bouton','Changer les challenges' in gd(),False);dit('je suis classé',gd(),'Toi');ph('membre')
      change("g.ad=['u']");pg.click('#gdx');pg.wait_for_timeout(200);egal('administrateur : pas de réglage',[w for w in('Challenges du classement','Vitesses et chronos') if w in gd()],[]);bt('Gérer le groupe').click();egal('ni dans « Gérer »','hrono' in gd(),False);pg.click('#gdx');pg.wait_for_timeout(200)
      # Aucun challenge, vu par un membre
      change("g.ch={k:[],u:'m0',le:1}");bt('Voir le classement').click();pg.wait_for_timeout(200);dit('membre sans challenge',gd(),'Le créateur du groupe décide');pg.click('#gdx');pg.wait_for_timeout(200)
      # La main passe : le nouveau créateur confirme
      change("g.ad=[];g.u='u';g.ch={k:['k'],u:'m0',le:1}");dit('à confirmer',gd(),'Confirmer les challenges ?','À confirmer');ph('confirmer');bt('Voir les challenges').click();pg.wait_for_timeout(200);egal('choix repris',pg.locator('#gdb input:checked').count(),1);bt('Valider les challenges').click();pg.wait_for_timeout(500);egal('confirmé',G('ch')['u'],'u');egal('plus de question','Confirmer les challenges' in gd(),False)
      # Challenges sans rapport avec le ski de piste : la page tient
      change("g.ch={k:['w'],u:'u',le:1}");bt('Voir le classement').click();pg.wait_for_timeout(300);dit('rando seule',gd(),'Rien pour l’instant');pg.click('#gdx');pg.wait_for_timeout(200)
      # Groupe d'avant : tout reste, et le créateur est invité à choisir
      change("delete g.ch;g.vit=true");dit('groupe d’avant',gd(),'compare tout','Choisir les challenges');bt('Voir le classement').click();pg.wait_for_timeout(300);dit('classement inchangé',gd(),'Vitesse max','km/h','Dénivelé descendu');ph('avant');c.close()
  print('errors',er)
