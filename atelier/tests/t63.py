# Notifications des sorties : le bouton, l'autorisation, l'envoi, le retour par la notification, chaque refus. L'inscription et le script sont factices ; le script est essayé par notifications.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t62.py')).read().split('\nwith sync_playwright')[0])
MOCK+="""
(()=>{const J=()=>JSON.parse(localStorage.zN||'{"g":[],"j":[]}'),S=v=>{localStorage.zN=JSON.stringify(v)},X=(k,v)=>{const a=JSON.parse(localStorage.zX||'[]');a.push([k,...v]);localStorage.zX=JSON.stringify(a)};
Object.assign(window.Cloud,{mesAlertes:async()=>J(),inscrireAppareil:async a=>{X('inscrit',[a||null]);if(localStorage.zPN)throw Error('service');const t=localStorage.zT||'adresse1',v=J();v.j=[...v.j.filter(x=>x!==a&&x!==t),t];S(v);return t},alerter:async(g,o)=>{const v=J();v.g=v.g.filter(x=>x!==g);if(o)v.g.push(g);S(v)},envoyerAlerte:async(u,g,s)=>{X('envoi',[u,g,s]);if(localStorage.zPE)throw Error('réseau');return{ok:true,n:3}},logout:async t=>{X('adieu',[t]);localStorage.removeItem('zU');return true}})})();
"""
URL_='https://script.google.com/macros/s/essai/exec'
def page63(r):
  if re.search(r'index\.html(\?.*)?$',r.request.url.split('#')[0]):
    s=open(os.path.join(ICI,'..','..','index.html')).read();s,n=re.subn(r"ENVOI='[^']*'","ENVOI='%s'"%URL_,s);assert n==1;return r.fulfill(body=s,content_type='text/html')
  r.fallback()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0]
    def ouvrir(perm,init='',**k):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=perm,**k);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;"+init);pg.route(re.compile('^https'),rt2);pg.route(re.compile('localhost:8124'),page63);pg.goto('http://localhost:8124/version.json')
      GG={'G':{'g0':{'nom':'Les Rouleurs','u':'u','code':'ABCDEFGH23','sj':[],'vit':True,'pr':'tous','m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS[:5])}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
      pg.evaluate("([t,g])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zR='{}';localStorage.zF=JSON.stringify({g0:{res:true,tout:true}});localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['route','piste']}}})}",[TH,GG]);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);return c,pg
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t63-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText");X=lambda:pg.evaluate("JSON.parse(localStorage.zX||'[]')");IT_=lambda:pg.get_by_role('switch',name='Me prévenir des sorties')
    def groupe():pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Les Rouleurs').click();pg.wait_for_timeout(500)
    def sortie():bt('Proposer une sortie').click();pg.locator('.ga button',has_text='Vélo de route').click();pg.fill('#srrv','La gare');bt('Proposer la sortie').click();pg.wait_for_timeout(500)
    c,pg=ouvrir(['notifications']);groupe();dit('éteint au départ',gd(),'Me prévenir des sorties','Éteint');egal('rien envoyé',X(),[]);egal('hauteur',IT_().bounding_box()['height']>=44,True);IT_().scroll_into_view_if_needed();ph('eteint')
    IT_().click();pg.wait_for_timeout(400);egal('allumé',[IT_().get_attribute('aria-checked'),pg.evaluate("JSON.parse(localStorage.zN)")],['true',{'g':['g0'],'j':['adresse1']}]);dit('dit',gd(),'même page fermée');dit('message',msg(),'t’enverront une notification');pg.evaluate("msg.hidden=true");ph('allume')
    sortie();egal('envoi demandé',X()[-1],['envoi',URL_,'g0','s0']);dit('combien',msg(),'Sortie proposée','3 membres ont reçu une notification');ph('envoyee')
    A_=pg.locator('#gdb .b2.w');A_.click();A_.click();pg.wait_for_timeout(400);egal('annulation envoyée',X()[-1],['envoi',URL_,'g0','s0']);dit('annulée',msg(),'Sortie annulée','3 membres');pg.click('#gdx');pg.wait_for_timeout(300)
    pg.evaluate("localStorage.zPE='1'");sortie();dit('envoi raté : la sortie reste',msg(),'Sortie proposée','préviens-le aussi par message');egal('enregistrée',pg.evaluate("Object.keys(JSON.parse(localStorage.zS)).length"),2)
    # Notification touchée, page déjà ouverte
    pg.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{aller:'#sortie=g0/s0'}}))");pg.wait_for_timeout(1200);dit('ouvre la sortie',gd(),'Sortie annulée')
    pg.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{aller:'#sortie=g0/s0<img>'}}))");egal('lien douteux ignoré',pg.evaluate('location.hash'),'')
    # Le lendemain, l'adresse a changé
    n0=len(X());pg.reload();pg.wait_for_timeout(1200);egal('pas de nouvelle inscription le jour même',len(X()),n0);pg.evaluate("(()=>{const o=JSON.parse(localStorage['alpes.notif']);o.le-=9e7;localStorage['alpes.notif']=JSON.stringify(o);localStorage.zT='adresse2'})()");pg.reload();pg.wait_for_timeout(1200);egal('adresse remplacée',[X()[-1],pg.evaluate("JSON.parse(localStorage.zN).j")],[['inscrit','adresse1'],['adresse2']])
    groupe();egal('encore allumé',IT_().get_attribute('aria-checked'),'true');IT_().click();pg.wait_for_timeout(400);egal('coupé',[IT_().get_attribute('aria-checked'),pg.evaluate("JSON.parse(localStorage.zN).g")],['false',[]])
    pg.evaluate("localStorage.zPN='1'");IT_().click();pg.wait_for_timeout(400);dit('inscription impossible',msg(),'n’a pas pu s’inscrire');egal('reste éteint',IT_().get_attribute('aria-checked'),'false')
    pg.evaluate("ou.onclick()") if pg.evaluate("typeof ou==='object'&&!!ou.onclick") else None;pg.wait_for_timeout(1500);egal('appareil oublié à la déconnexion',[x for x in X() if x[0]=='adieu'],[['adieu','adresse2']]);c.close()
    # Refus, iPhone hors écran d'accueil, appli Android
    c,pg=ouvrir([],"Object.defineProperty(Notification,'permission',{get:()=>window.__r||'default'});Notification.requestPermission=async()=>window.__r='denied';");groupe();IT_().click();pg.wait_for_timeout(400);dit('refusé',msg(),'bloquées');dit('expliqué',gd(),'Autorise-les dans les réglages');egal('plus de bouton',IT_().count(),0);egal('pas d’inscription',X(),[]);c.close()
    c,pg=ouvrir([],"delete window.PushManager;",user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');pg.evaluate("Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})");groupe();dit('iPhone',gd(),'écran d’accueil');pg.locator('#gdb h2',has_text='Me prévenir').scroll_into_view_if_needed();ph('iphone')
    # Sur un téléphone : SMS, et le partage du téléphone pour les autres applications
    pg.evaluate("(()=>{navigator.share=o=>{window.__p=o;return Promise.resolve()};localStorage.zS=JSON.stringify({s0:{g:'g0',u:'u',le:1,maj:1,et:'ok',rep:{u:'oui'},act:'route',d:'2027-01-03',h:'08:30',t:'Col & lac',rv:'Gare #2',la:null,lo:null,pre:'',x:{},tr:null}});__maj()})()");pg.wait_for_timeout(300);pg.locator('.so1').click();pg.wait_for_timeout(300);pg.locator('#gdb button',has_text='Prévenir le groupe').click();pg.wait_for_timeout(200);ph('message-telephone')
    egal('SMS',pg.evaluate("(()=>{const h=[...document.querySelectorAll('#gdb>a')].find(a=>a.textContent==='Envoyer par SMS').getAttribute('href');return[h.slice(0,10),/[ #]/.test(h),decodeURIComponent(h).endsWith('#sortie=g0/s0/TMPTMPTMP2'),h.slice(10).includes('&')]})()"),['sms:&body=',False,True,False]);pg.locator('#gdb button',has_text='autre application').click();egal('partage du téléphone',pg.evaluate('[__p.url.split("=")[1],__p.text.includes("Col & lac")]'),['g0/s0/TMPTMPTMP2',True]);c.close()
  # Le vrai sw.js : une vraie notification, reçue puis touchée
  c=b.new_context(permissions=['notifications']);pg=c.new_page();pg.goto('http://localhost:8124/confidentialite.html');pg.evaluate("navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>0)")
  q=c.new_cdp_session(pg);R=[];q.on('ServiceWorker.workerRegistrationUpdated',lambda e:R.extend(x['registrationId'] for x in e['registrations']));q.send('ServiceWorker.enable');pg.wait_for_timeout(500)
  def pousser(d):q.send('ServiceWorker.deliverPushMessage',{'origin':'http://localhost:8124','registrationId':R[-1],'data':d});pg.wait_for_timeout(500);return pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(L=>L.map(n=>[n.title,n.body,n.tag,n.data]))")
  egal('notification',pousser(json.dumps({'data':{'t':'Nouvelle sortie : Col','c':'Dimanche à 8 h 30.','g':'g0','s':'s0'}})),[['Nouvelle sortie : Col','Dimanche à 8 h 30.','s0',{'g':'g0','s':'s0'}]]);egal('illisible : on prévient quand même',len(pousser('???')),2);c.close()
  print('errors',er)
