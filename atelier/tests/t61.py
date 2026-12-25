# Pseudo et photo : demandés à la création du compte, montrés et changés dans le profil. La base est factice ; les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;");pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t61-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd');bt=lambda t:pg.locator('#gdb button',has_text=t).last;prof=lambda:pg.evaluate("JSON.parse(localStorage.zG||'{}').prof?.[localStorage.zMoi||'u']||null")
    def neuf(**k):pg.evaluate("([t,k])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';Object.assign(localStorage,k)}",[TH,k]);pg.reload();pg.wait_for_timeout(1300)
    def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button,#gd label.chx,#ac button,#ai button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
    # Compte neuf : le pseudo d'abord, les activités ensuite
    neuf();pg.click('#fb');egal('sans compte : pas de pseudo',pg.is_visible('#mo'),False);pg.click('#in');pg.wait_for_timeout(600);dit('pseudo à la création',gd(),'Ton profil','Ton pseudo','Facultative','15 ans','J’accepte le règlement');egal('activités après',pg.is_visible('#wel'),False);egal('rien sans pseudo',pg.is_disabled('#gdb .bt'),True);zones('création');ph('creation')
    pg.fill('#ap','Putain_74');egal('accords exigés',pg.is_disabled('#gdb .bt'),True);pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');dit('pseudo refusé',gd(),'Ce pseudo n’est pas permis');pg.fill('#ap','T');pg.click('#gdb .bt');dit('trop court',gd(),'Deux lettres au moins')
    pg.fill('#ap','Thib74');pg.set_input_files('#gri',{'name':'moi.jpg','mimeType':'image/jpeg','buffer':img((100,150,200))});pg.wait_for_selector('.moi2 img',timeout=60000)
    bt('Lire le règlement').click();dit('règlement',gd(),'Rien d’obscène');pg.evaluate('window.retour()');pg.wait_for_timeout(200);egal('saisie gardée',[pg.input_value('#ap'),pg.is_checked('#ag'),pg.is_checked('#ak'),pg.locator('.moi2 img').count()],['Thib74',True,True,1]);ph('remplie')
    c.set_offline(True);pg.click('#gdb .bt');pg.wait_for_timeout(200);dit('hors réseau',pg.inner_text('#msg'),'Il faut du réseau');egal('rien de fait',prof(),None);c.set_offline(False)
    pg.click('#gdb .bt');pg.wait_for_timeout(500);egal('profil enregistré',prof(),{'n':0,'pseudo':'Thib74','regl':1});egal('activités maintenant',pg.is_visible('#wel'),True);egal('page fermée',pg.is_visible('#gd'),False);pg.click('[data-w=piste]');pg.click('#wo');pg.wait_for_timeout(300)
    # Dans le profil
    pg.click('#fb');dit('pseudo dans le profil',pg.inner_text('#ac'),'Thib74','a@b.fr');egal('photo dans le profil',pg.locator('#av img').count(),1);zones('profil');ph('profil')
    pg.evaluate("mo.click()");dit('changer',gd(),'Mon pseudo et ma photo');egal('sans règlement',pg.locator('#ak').count(),0);egal('déjà rempli',pg.input_value('#ap'),'Thib74');zones('changer');ph('changer');pg.fill('#ap','Thibault');bt('Enlever la photo').click();bt('Enregistrer').click();pg.wait_for_timeout(400);dit('changé',pg.inner_text('#ac'),'Thibault');egal('dessin revenu',pg.locator('#av img').count(),0)
    pg.reload();pg.wait_for_timeout(1500);egal('plus rien demandé',[pg.is_visible('#gd'),pg.is_visible('#wel')],[False,False]);pg.click('#fb');dit('pseudo retrouvé',pg.inner_text('#ac'),'Thibault')
    pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Créer un groupe').click();pg.wait_for_timeout(300);egal('groupe : pas redemandé',pg.is_visible('#grn'),True)
    # Page fermée sans répondre : la suite s'ouvre, puis c'est redemandé à la prochaine ouverture
    neuf(zU='1');egal('demandé',pg.is_visible('#ap'),True);pg.evaluate('window.retour()');pg.wait_for_timeout(300);egal('les activités quand même',pg.is_visible('#wel'),True);pg.click('[data-w=piste]');pg.click('#wo');pg.click('#fb');dit('à choisir',pg.inner_text('#ai'),'Choisir mon pseudo');ph('sans-pseudo');pg.reload();pg.wait_for_timeout(1500);egal('redemandé',[pg.is_visible('#ap'),pg.is_visible('#wel')],[True,False]);pg.fill('#ap','Paul');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(400);egal('compte ancien : pas d’activités',[pg.is_visible('#gd'),pg.is_visible('#wel')],[False,False]);egal('fait',prof()['pseudo'],'Paul')
    # L'outil qui examine les photos ne vient pas : relu autrement, puis pris sur le site si son empreinte est la bonne, sinon le dire
    PHO={'name':'moi.jpg','mimeType':'image/jpeg','buffer':img((100,150,200))};BON=open(os.path.join(ICI,'..','..','filtre-photos.js'),'rb').read();essai={'mode':0,'vus':[]}
    def outil(r):
      q=r.request;site='github.io' in q.url;essai['vus'].append((site,q.resource_type));m=essai['mode']
      if q.resource_type=='script' or m>=2 and not site or m==4:return r.abort()
      return r.fulfill(body=b'window.FiltrePhotos={juger:()=>({})}' if m==3 else BON,headers={'access-control-allow-origin':'*','content-type':'text/javascript'})
    pg.route(re.compile('filtre-photos'),outil)
    for m,nom in ((1,'relu'),(2,'pris sur le site'),(3,'empreinte fausse'),(4,'introuvable')):
      pg.reload();pg.wait_for_timeout(1300);essai.update(mode=m,vus=[]);pg.click('#fb');pg.evaluate("mo.click()");pg.wait_for_timeout(300);pg.set_input_files('#gri',PHO)
      if m<3:pg.wait_for_selector('.moi2 img',timeout=60000);egal('outil '+nom,essai['vus'][-1][0],m==2)
      else:
        pg.wait_for_selector('#gdb .rf:not([hidden])');dit('outil '+nom,gd(),'n’a pas démarré',*(['empreinte'] if m==3 else ['absent']));egal('sans photo : '+nom,pg.locator('.moi2 img').count(),0)
        if m==3:egal('faux outil jamais lancé',pg.evaluate('!!window.FiltrePhotos'),False)
        else:ph('outil-absent')
      pg.evaluate('window.retour()')
    pg.unroute(re.compile('filtre-photos'),outil);pg.evaluate("mo.click()");pg.wait_for_timeout(300);pg.set_input_files('#gri',PHO);pg.wait_for_selector('.moi2 img',timeout=60000);egal('réessai sans recharger',pg.locator('.moi2 img').count(),1)
    pg.set_input_files('#gri',{'name':'x.heic','mimeType':'image/heic','buffer':b'pas une image'});pg.wait_for_timeout(500);dit('format inconnu',gd(),'JPEG ou PNG');pg.evaluate('window.retour()');pg.reload();pg.wait_for_timeout(1300)
    # Petit écran, pseudo le plus long
    pg.set_viewport_size({'width':320,'height':640});pg.click('#fb');pg.evaluate("mo.click()");pg.wait_for_timeout(300);pg.fill('#ap','Connard');pg.click('#gdb .bt');dit('refus, petit écran',gd(),'n’est pas permis');zones('petit écran');ph('petit-refus');pg.fill('#ap','W'*24);pg.click('#gdb .bt');pg.wait_for_timeout(400);egal('profil : rien ne dépasse',pg.evaluate("prof.scrollWidth-prof.clientWidth"),0);ph('petit-profil');pg.set_viewport_size({'width':390,'height':800})
    # Pas de réseau, ou base muette : la carte reste libre
    neuf(zU='1');pg.add_init_script("if(localStorage.zMuet)Cloud.profil=async()=>{throw{code:'unavailable'}}");pg.evaluate("localStorage.zMuet='1'");pg.reload();pg.wait_for_timeout(1300);egal('panne : pas demandé',pg.is_visible('#ap'),False);c.close()
  b.close()
print('errors',er)
