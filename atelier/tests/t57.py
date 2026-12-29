# Mise à jour de l'appli Android : vraie page, vrai src/native.js, faux téléphone (fichiers et réglages en mémoire) et faux site.
# Non couvert ici : le vrai système Android. À essayer sur un téléphone avant de donner l'APK.
import os,sys,json,base64,hashlib,subprocess
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
RAC=os.path.dirname(os.path.dirname(ICI));OUT=os.environ.get('OUT','/tmp/essais');er=[]
if not os.path.exists(RAC+'/app/node_modules/esbuild'):subprocess.run(['npm','ci','--silent'],cwd=RAC+'/app',check=True)
subprocess.run([RAC+'/app/node_modules/.bin/esbuild',RAC+'/src/native.js','--bundle','--minify','--format=iife','--target=es2020','--outfile=/tmp/essais/native.js','--log-level=error'],env={**os.environ,'NODE_PATH':RAC+'/app/node_modules'},check=True)
subprocess.run([sys.executable,RAC+'/atelier/version.py','--controle'],check=True)
V=json.load(open(RAC+'/version.json'));NUM=V['version'];lu=lambda f:open(f,'rb').read()
EMB={f:lu(f'{RAC}/{f}') for f in V['fichiers']};EMB['version.json']=lu(RAC+'/version.json');NEUF,APK82=lu('/tmp/essais/native.js'),lu(ICI+'/native-apk82.js');EMB['native.js']=APK82 # celui des téléphones d'aujourd'hui, avec son défaut
MAP=b'<div id="map"></div>';assert EMB['index.html'].count(MAP)==1
EMB['index.html']=EMB['index.html'].replace(MAP,b'<script src="native.js"></script>'+MAP)
def site(n,page=None,natif=1,apk=1):
  F={f:lu(f'{RAC}/{f}') for f in V['fichiers']};F['index.html']=(page or (lambda s:s))(F['index.html'].replace(b'<title>',b'<!--v%d--><title>'%n,1))
  F['version.json']=json.dumps({'version':n,'natif':natif,'apk':{'niveau':apk,'mo':9.6,'t':['La position partagée, téléphone verrouillé','La nouvelle icône sur ton écran d’accueil']},'nouveautes':[{'v':k,'t':[f'Nouveauté de la {k}, <b>avec</b> une ligne assez longue pour passer à la suivante',f'Autre ajout de la {k}'],'d':[f'Explication de la {k}, où trouver la nouveauté et ce qu’elle change pour toi.',f'Détail {k}']} for k in range(n,NUM-3,-1)],'fichiers':{f:hashlib.sha256(o).hexdigest() for f,o in F.items()},'blobs':{f:hashlib.sha1(b'blob %d\0'%len(o)+o).hexdigest() for f,o in F.items()}}).encode();return F
DATA='/data/user/0/fr.tirasoumi.alpestopo/files/'
T={};S={}
def neuf():T.clear();T.update(base='public',garde='',disque={})
def natif(source,g,m,o):
  o=o or {}
  if g=='WebView':
    if m=='getServerBasePath':return {'path':T['base']}
    if m=='persistServerBasePath':T['garde']=T['base'];return {}
    T['base']=o['path'];return {} # la page se recharge elle-même (PONT) : appeler la page depuis ici bloque les versions récentes de Playwright
  if g=='Filesystem':
    p=o['path']
    if m=='writeFile':
      if T.get('plein'):raise Exception('disque plein')
      T['disque'][DATA+p]=base64.b64decode(o['data']);return {'uri':'file://'+DATA+p}
    if m=='getUri':return {'uri':'file://'+DATA+p+'/'} # un vrai Android finit l'adresse d'un dossier par « / »
    if m=='readdir':return {'files':[{'name':x} for x in sorted({k[len(DATA+p)+1:].split('/')[0] for k in T['disque'] if k.startswith(DATA+p+'/')})]}
    if m=='rmdir':
      for k in [k for k in T['disque'] if k.startswith(DATA+p+'/')]:del T['disque'][k]
      return {}
  raise Exception(g+'.'+m)
PONT="""if(location.hostname==='localhost'&&location.protocol==='https:'){window.androidBridge={};window.Capacitor={PluginHeaders:Object.entries({WebView:['getServerBasePath','setServerBasePath','setServerAssetPath','persistServerBasePath'],Filesystem:['writeFile','getUri','readdir','rmdir']}).map(([name,m])=>({name,methods:m.map(n=>({name:n,rtype:'promise'}))})),nativePromise:(g,m,o)=>window.__natif(g,m,o).then(r=>{if(/^setServer/.test(m))setTimeout(()=>location.replace('https://localhost/'),150);return r})}}"""
TY={'html':'text/html','js':'text/javascript','css':'text/css','json':'application/json','webmanifest':'application/json','png':'image/png','woff2':'font/woff2'}
def rt2(r):
  u=r.request.url.split('#')[0].split('?')[0]
  if u.startswith('https://localhost/'):
    n=u[18:] or 'index.html';o=EMB.get(n) if T['base']=='public' else T['disque'].get(T['base'].rstrip('/')+'/'+n)
    return r.fulfill(body=o,content_type=TY.get(n.split('.')[-1],'text/plain')) if o is not None else r.fulfill(status=404,body='')
  if 'api.github.com' in u:
    C['blob']+=1;o=S.get('blobs',{}).get(u.split('/')[-1]);return r.fulfill(body=o,headers=H) if o is not None else r.fulfill(status=403,body='',headers=H)
  if 'tirasoumi.github.io' in u:
    n=u.split('/')[-1];C['site:'+n]+=1
    if S.get('panne'):return r.abort()
    if n!='version.json' and S.get('coupe'):return r.abort()
    return r.fulfill(body=S['F'][n],headers=H,content_type=TY.get(n.split('.')[-1],'text/plain'))
  return rt(r)
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def dit(n,ou,mot):
  print(('ok   ' if mot in ou else 'NON  ')+n,'' if mot in ou else ou)
  if mot not in ou:er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def tel(th='jour'):
    neuf();EMB['native.js']=NEUF if th=='nuit' else APK82;c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(30000);c.expose_binding('__natif',natif);pg.add_init_script(MOCK);pg.add_init_script(PONT)
    pg.route(re.compile('^https'),rt2);pg.err=[];pg.on('pageerror',lambda e:pg.err.append(str(e)));pg.goto('https://localhost/');pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",th);relance(pg);return pg
  def relance(pg):T['base']=T['garde'] or 'public';pg.goto('https://localhost/');pg.wait_for_function('window.pret')
  def installee(pg):
    pg.wait_for_function("document.querySelector('#mjp.lu:not([hidden]) #mjh')?.textContent==='Mise à jour installée !'")
  def fermer(pg):pg.click('#mjn');egal('nouveautés fermées',pg.is_visible('#mjp'),False)
  def regl(pg):
    if pg.is_visible('#wel'):pg.click('#wl')
    pg.click('#fb');pg.click('#pm [data-r=reg]');pg.wait_for_selector('#mjb')
    pg.locator('#mjb').scroll_into_view_if_needed()
  T_=lambda pg:pg.inner_text('#mjt')
  attend=lambda pg,m:pg.wait_for_function("m=>document.querySelector('#mjt').textContent.includes(m)",arg=m)
  ver=lambda pg:pg.evaluate("fetch('version.json').then(r=>r.json()).then(v=>v.version)")
  for th in ('jour','nuit'):
    pg=tel(th);S.update(F=site(NUM),panne=False);regl(pg);egal(th+' : version affichée',T_(pg),f'Version {NUM}.');pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-1.png')
    egal(th+' : bouton assez grand',pg.evaluate("mjb.offsetHeight>=48"),True)
    pg.click('#mjb');attend(pg,'C’est la dernière');egal(th+' : déjà à jour',T_(pg),f'Version {NUM}. C’est la dernière.')
    C.clear();S['F']=site(NUM+1);pg.evaluate("localStorage['alpes.temoin']='1'");pg.click('#mjb')
    installee(pg);egal(th+' : nouvelle version ouverte',ver(pg),NUM+1);pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-2.png')
    egal(th+' : explications de la version installée',(pg.locator('#mjl li b').count(),pg.locator('#mjl li span').first.inner_text()),(2,f'Explication de la {NUM+1}, où trouver la nouveauté et ce qu’elle change pour toi.'));dit(th+' : version dite',pg.inner_text('#mjq'),f'version {NUM+1}');egal(th+' : un seul bouton',(pg.is_visible('#mjo'),pg.inner_text('#mjn')),(False,'Continuer'))
    relance(pg);installee(pg);fermer(pg);relance(pg);pg.wait_for_timeout(4000);egal(th+' : nouveautés montrées une seule fois',pg.is_visible('#mjp'),False)
    egal(th+' : seul le fichier changé est téléchargé',sorted(k for k in C if k.startswith('site:')),['site:index.html','site:version.json']);egal(th+' : données gardées',pg.evaluate("localStorage['alpes.temoin']"),'1')
    egal(th+' : retenue par le téléphone',T['garde']!='' and T['garde']==T['base'],True);egal(th+' : dossier en cours gardé par le ménage',T['garde']+'/filtre-photos.js' in T['disque'],True);relance(pg);egal(th+' : toujours là après fermeture',ver(pg),NUM+1)
    S['F']=site(NUM+2);regl(pg);pg.click('#mjb');installee(pg);egal(th+' : deuxième mise à jour',ver(pg),NUM+2);fermer(pg)
    egal(th+' : ancien dossier effacé',len({k[len(DATA):].split('/')[1] for k in T['disque']}),1);egal(th+' : page sans erreur',pg.err,[]);pg.context.close()
  # Annonce à l'ouverture
  pop=lambda pg:pg.is_visible('#mjp')
  def attend_pop(pg):
    if pg.is_visible('#wel'):pg.click('#wl')
    pg.wait_for_selector('#mjp',state='visible',timeout=15000)
  for th in ('jour','nuit'):
    S['F']=site(NUM);pg=tel(th);pg.wait_for_timeout(4000);egal(th+' annonce : rien si à jour',pop(pg),False)
    S['panne']=True;relance(pg);pg.wait_for_timeout(4000);egal(th+' annonce : rien sans réseau',pop(pg),False);S['panne']=False
    S['F']=site(NUM+1);relance(pg);attend_pop(pg);dit(th+' annonce : titre',pg.inner_text('#mjp'),f'La version {NUM+1} est prête');pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-pop.png')
    egal(th+' annonce : nouveautés de la seule version manquée',pg.locator('#mjl li').all_inner_texts(),[f'Nouveauté de la {NUM+1}, <b>avec</b> une ligne assez longue pour passer à la suivante',f'Autre ajout de la {NUM+1}'])
    egal(th+' annonce : boutons assez grands',pg.evaluate("[mjo,mjn].every(e=>e.offsetHeight>=48)"),True)
    pg.click('#mjn');egal(th+' annonce : passer ferme et garde la version',(pop(pg),ver(pg),T['base']),(False,NUM,'public'));relance(pg);pg.wait_for_timeout(4000);egal(th+' annonce : passée, pas répétée',pop(pg),False)
    S['F']=site(NUM+2);relance(pg);attend_pop(pg);egal(th+' annonce : retour ferme',(pg.evaluate('retour()'),pop(pg)),(True,False))
    S['F']=site(NUM+3);relance(pg);attend_pop(pg);egal(th+' annonce : trois versions manquées',pg.locator('#mjl li').count(),6);pg.set_viewport_size({'width':320,'height':560});pg.wait_for_timeout(300);egal(th+' annonce : boutons visibles sur petit écran',pg.evaluate('mjo.getBoundingClientRect().bottom<=innerHeight&&mjl.scrollHeight>mjl.clientHeight&&mjl.clientHeight>=96'),True);pg.screenshot(path=f'{OUT}/t57-{th}-pop-petit.png');pg.set_viewport_size({'width':780,'height':360});pg.wait_for_timeout(300);egal(th+' annonce : boutons visibles téléphone couché',pg.evaluate('mjo.getBoundingClientRect().bottom<=innerHeight-18&&mjp.firstElementChild.scrollHeight<=mjp.firstElementChild.clientHeight'),True);pg.screenshot(path=f'{OUT}/t57-{th}-pop-couche.png');pg.set_viewport_size({'width':390,'height':800});bon=S['F']['index.html'];S['F']['index.html']=bon+b' ';pg.click('#mjo');pg.wait_for_function("mjq.textContent.includes('dix minutes')");egal(th+' annonce : échec dit dans le popup',(pop(pg),pg.is_enabled('#mjo')),(True,True))
    S['F']['index.html']=bon;pg.click('#mjo');installee(pg);egal(th+' annonce : télécharger installe',ver(pg),NUM+3)
    egal(th+' annonce : explique les trois versions franchies',pg.locator('#mjl li b').count(),6);fermer(pg)
    S['F']=site(NUM+4,natif=99);relance(pg);attend_pop(pg);dit(th+' annonce : APK nécessaire',pg.inner_text('#mjq'),'fichier APK');egal(th+' annonce : pas de téléchargement',pg.is_visible('#mjo'),False);pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-pop-apk.png')
    S['F']=site(NUM+5);relance(pg);pg.evaluate("document.querySelector('#enr').hidden=false");pg.wait_for_timeout(5000);egal(th+' annonce : pas pendant un enregistrement',pop(pg),False);
    relance(pg);pg.wait_for_timeout(600);pg.evaluate("document.querySelector('#pil').hidden=false");pg.wait_for_timeout(4500);egal(th+' annonce : pas pendant un partage de position',pop(pg),False)
    pg.add_init_script('Cloud.mesGroupes=async()=>[]');pg.goto('https://localhost/?i#groupe=ABCDE23456');pg.wait_for_function('window.pret');pg.wait_for_timeout(4500);egal(th+' annonce : pas par-dessus une invitation',pop(pg),False);egal(th+' annonce : page sans erreur',pg.err,[]);pg.context.close()
  S['F']=site(NUM)
  # Nouvel APK posé par-dessus une version plus ancienne : mêmes explications, avec les vrais textes
  for th in ('jour','nuit'):
    pg=tel(th);pg.wait_for_timeout(3500);egal(th+' première installation : pas de nouveautés',pop(pg),False)
    pg.evaluate("v=>{localStorage['alpes.maj.lu']=v}",str(NUM-2));relance(pg);installee(pg);combien=sum(len(n['t']) for n in V['nouveautes'] if n['v']>NUM-2);egal(th+' nouvel APK : nouveautés expliquées',pg.locator('#mjl li b').count(),combien);pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-installee.png')
    pg.set_viewport_size({'width':780,'height':360});pg.wait_for_timeout(200);egal(th+' nouvel APK : bouton visible téléphone couché',pg.evaluate('mjn.getBoundingClientRect().bottom<=innerHeight-18'),True);egal(th+' retour ferme les nouveautés',(pg.evaluate('retour()'),pop(pg)),(True,False));pg.context.close()
  # Page cassée : elle ne démarre pas, l'ancienne revient seule
  casse=lambda s:s.replace(b'MAJ.demarre();',b'throw Error("cassee");',1)
  pg=tel();S['F']=site(NUM+1,casse);regl(pg);pg.click('#mjb');pg.wait_for_function("document.querySelector('#msg')?.textContent.includes('n’a pas démarré')",timeout=60000)
  egal('page cassée : ancienne version remise',(ver(pg),T['base'],T['garde']),(NUM,'public',''));egal('page cassée : dossier effacé',T['disque'],{});pg.screenshot(path=f'{OUT}/t57-echec.png')
  pg.wait_for_timeout(4000);egal('page cassée : pas proposée à nouveau',pop(pg),False)
  # Même chose, mais l'appli est fermée avant le retour automatique
  regl(pg);pg.click('#mjb');
  while T['base']=='public':pg.wait_for_timeout(100)
  pg.wait_for_timeout(3000);egal('essai non retenu',(T['base']!='public',T['garde']),(True,''));relance(pg);pg.wait_for_function("document.querySelector('#msg')?.textContent.includes('n’a pas démarré')");egal('fermée pendant l’essai : ancienne version',ver(pg),NUM);pg.context.close()
  # Téléchargements refusés
  pg=tel();regl(pg);S['F']=site(NUM+1);S['F']['index.html']+=b' ';pg.click('#mjb');attend(pg,'dix minutes');egal('fichier abîmé refusé',(T['disque'],T['base']),({},'public'))
  S['coupe']=True;pg.click('#mjb');attend(pg,'s’est interrompu');egal('réseau coupé en route : rien installé',T['disque'],{});S['coupe']=False
  S['panne']=True;pg.click('#mjb');attend(pg,'Impossible de joindre');S['panne']=False
  S['F']=site(NUM+1,natif=99);pg.click('#mjb');attend(pg,'nouveau fichier APK');egal('partie Android trop ancienne : rien installé',T['disque'],{});pg.screenshot(path=f'{OUT}/t57-apk.png')
  S['F']=site(NUM-1);pg.click('#mjb');attend(pg,'C’est la dernière');egal('jamais en arrière',T['disque'],{})
  S['F']=site(NUM+1);T['plein']=True;pg.click('#mjb');attend(pg,'reste en place');egal('téléphone plein',T['base'],'public');T['plein']=False
  pg.evaluate("document.querySelector('#enr').hidden=false");pg.evaluate("document.querySelector('#mjb').click()");attend(pg,'enregistrement est en cours');egal('pas pendant un enregistrement',T['disque'],{});pg.context.close()
  # Juste après une publication : version.json neuf, mais le site sert encore l'ancienne page
  pg=tel();F=site(NUM+1);neuve=F['index.html'];F['index.html']=lu(RAC+'/index.html');S.update(F=F,blobs={});regl(pg);pg.click('#mjb');attend(pg,f'La version {NUM+1} vient de sortir');egal('ancienne page servie, sans secours : rien installé',(T['disque'],T['base']),({},'public'))
  C.clear();S['blobs']={hashlib.sha1(b'blob %d\0'%len(neuve)+neuve).hexdigest():neuve};pg.click('#mjb');installee(pg);egal('ancienne page servie : la bonne vient de GitHub',(ver(pg),C['blob'],pg.err),(NUM+1,1,[]));pg.context.close()
  # Nouvel APK sur le lien des amis
  ouvre=lambda pg:pg.evaluate('window.__ouvert||[]')
  for th in ('jour','nuit'):
    S.update(F=site(NUM,apk=9),panne=False);pg=tel(th);pg.add_init_script("window.__ouvert=[];window.open=u=>{window.__ouvert.push(u);return null}");relance(pg);attend_pop(pg)
    egal(th+' APK : titre',pg.inner_text('#mjh'),'Nouvelle APK à installer');egal(th+' APK : boutons',(pg.inner_text('#mjo'),pg.inner_text('#mjn')),('Télécharger','Plus tard'));dit(th+' APK : taille et consigne',pg.inner_text('#mjq').replace('\u00a0',' '),'9,6 Mo');dit(th+' APK : ne pas désinstaller',pg.inner_text('#mjq'),'Ne désinstalle pas');egal(th+' APK : ce qu’il apporte',pg.locator('#mjl li').count(),2);pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t57-{th}-nouvel-apk.png')
    pg.set_viewport_size({'width':780,'height':360});pg.wait_for_timeout(200);egal(th+' APK : boutons visibles téléphone couché',pg.evaluate('mjo.getBoundingClientRect().bottom<=innerHeight-18'),True);pg.set_viewport_size({'width':390,'height':800})
    egal(th+' APK : retour ferme',(pg.evaluate('retour()'),pop(pg),ouvre(pg)),(True,False,[]));relance(pg);pg.wait_for_timeout(4000);egal(th+' APK : pas répété tout de suite',pop(pg),False)
    pg.evaluate("localStorage['alpes.maj.apk']=JSON.stringify({n:9,t:Date.now()-4*864e5})");relance(pg);attend_pop(pg);egal(th+' APK : rappelé après trois jours',pg.inner_text('#mjh'),'Nouvelle APK à installer');pg.click('#mjn')
    regl(pg);dit(th+' APK : bouton des réglages',(pg.click('#mjb'),pg.wait_for_selector('#mjp',state='visible'),pg.inner_text('#mjh'))[2],'Nouvelle APK');pg.click('#mjo');egal(th+' APK : le lien des amis est ouvert',(ouvre(pg),pop(pg)),(['https://github.com/Tirasoumi/Alpes-new/raw/apk/GrosseCarte.apk'],False));dit(th+' APK : suite dite',T_(pg),'dans ton navigateur');egal(th+' APK : page sans erreur',pg.err,[])
    # Une nouvelle page et un nouvel APK : la page d'abord, puis l'APK
    pg.evaluate("localStorage.removeItem('alpes.maj.apk')");S['F']=site(NUM+1,apk=9);relance(pg);attend_pop(pg);egal(th+' page puis APK : page',pg.inner_text('#mjh'),'Nouvelle version !');pg.click('#mjo');installee(pg);egal(th+' page puis APK : installée',ver(pg),NUM+1);fermer(pg);attend_pop(pg);egal(th+' page puis APK : APK proposée tout de suite',pg.inner_text('#mjh'),'Nouvelle APK à installer')
    # La nouvelle page a besoin de l'APK : seul l'APK est proposé, rien n'est installé à moitié
    S['F']=site(NUM+2,natif=9,apk=9);pg.evaluate("localStorage.removeItem('alpes.maj.apk')");relance(pg);attend_pop(pg);egal(th+' APK obligatoire',pg.inner_text('#mjh'),'Nouvelle APK à installer');pg.click('#mjn');relance(pg);pg.wait_for_timeout(4000);egal(th+' APK obligatoire : pas répété',pop(pg),False);regl(pg);pg.click('#mjb');pg.wait_for_selector('#mjp',state='visible');egal(th+' APK obligatoire : proposé par le bouton',(pg.inner_text('#mjh'),ver(pg)),('Nouvelle APK à installer',NUM+1));pg.context.close()
  # Sur le site : la version, sans bouton
  c=b.new_context(viewport={'width':390,'height':800});pg=c.new_page();pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html');pg.wait_for_function('window.pret');pg.click('#wl') if pg.is_visible('#wel') else 0;pg.click('#fb');pg.click('#pm [data-r=reg]');pg.wait_for_selector('#mjt');dit('site : version',T_(pg),'à chaque ouverture');egal('site : pas de bouton',pg.is_visible('#mjb'),False)
  pg.locator('#mjt').scroll_into_view_if_needed();pg.screenshot(path=f'{OUT}/t57-site.png')
print('errors',er)
