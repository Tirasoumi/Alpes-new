# Appli Android (faux téléphone) : annonces des sorties, et ouverture par une annonce ou par un fichier GPX. La partie Java n'est pas essayée ici
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t62.py')).read().split('\nwith sync_playwright')[0])
MOCK+="""
(()=>{const J=()=>JSON.parse(localStorage.zN||'{"g":[],"j":[]}'),S=v=>{localStorage.zN=JSON.stringify(v)},X=(k,v)=>{const a=JSON.parse(localStorage.zX||'[]');a.push([k,...v]);localStorage.zX=JSON.stringify(a)};
Object.assign(window.Cloud,{mesAlertes:async()=>J(),inscrireAppareil:async a=>{X('inscrit',[a||null]);if(localStorage.zPN)throw Error('service');const t=localStorage.zT||'adresse1',v=J();v.j=[...v.j.filter(x=>x!==a&&x!==t),t];S(v);return t},alerter:async(g,o)=>{const v=J();v.g=v.g.filter(x=>x!==g);if(o)v.g.push(g);S(v)},envoyerAlerte:async(u,g,s)=>{X('envoi',[u,g,s]);if(localStorage.zPE)throw Error('réseau');return{ok:true,n:3}},logout:async t=>{X('adieu',[t]);localStorage.removeItem('zU');return true}})})();
"""
URL_='https://script.google.com/macros/s/essai/exec'
def page115(r):
  if re.search(r'index\.html(\?.*)?$',r.request.url.split('#')[0]):
    s=open(os.path.join(ICI,'..','..','index.html')).read();s,n=re.subn(r"ENVOI='[^']*'","ENVOI='%s'"%URL_,s);assert n==1;return r.fulfill(body=s,content_type='text/html')
  r.fallback()
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0]
    def ouvrir(perm,init='',**k):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=perm,**k);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;"+init);pg.route(re.compile('^https'),rt2);pg.route(re.compile('localhost:8124'),page115);pg.goto('http://localhost:8124/version.json')
      GG={'G':{'g0':{'nom':'Les Rouleurs','u':'u','code':'ABCDEFGH23','sj':[],'vit':True,'pr':'tous','m':{'u':{'a':'Thibault','p':None,'le':1},**{f'm{i}':{'a':a,'p':None,'le':i+2} for i,a in enumerate(NOMS[:5])}}}},'prof':{'u':{'pseudo':'Thibault','regl':1,'n':0}},'ph':{}}
      pg.evaluate("([t,g])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zR='{}';localStorage.zF=JSON.stringify({g0:{res:true,tout:true}});localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['route','piste']}}})}",[TH,GG]);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);return c,pg
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t115-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).last;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText");X=lambda:pg.evaluate("JSON.parse(localStorage.zX||'[]')");IT_=lambda:pg.get_by_role('switch',name='Me prévenir des sorties')
    def groupe():pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Les Rouleurs').click();pg.wait_for_timeout(500)
    def sortie():bt('Proposer une sortie').click();pg.locator('.ga button',has_text='Vélo de route').click();pg.fill('#srrv','La gare');bt('Proposer la sortie').click();pg.wait_for_timeout(500)
    # Le faux téléphone : autorisation, et ce qui ouvre l'appli
    TEL="""window.__p=localStorage.zPerm||'default';window.__s=[];window.Native={niveau:2,reglages:()=>__s.push('reglages'),share:async()=>{},partager:async()=>{},messages:{permission:async()=>__p,demander:async()=>{__s.push('demande');return __p=localStorage.zRep||'granted'},adresse:async()=>'tel',oublier:async()=>{}},arrivee:f=>{window.__a=f;const o=localStorage.zArr;if(o){localStorage.removeItem('zArr');f(JSON.parse(o))}}};"""
    revenir=lambda:pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    GPX='<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Tour du lac</name><trkseg>'+''.join(f'<trkpt lat="{45.9+i/1000}" lon="6.88"><ele>{1000+i*10}</ele></trkpt>' for i in range(9))+'</trkseg></trk></gpx>'
    gpx=lambda t=GPX,n='tour.gpx':(pg.evaluate("([t,n])=>__a({fichier:new File([t],n)})",[t,n]),pg.wait_for_timeout(400))
    c,pg=ouvrir([],TEL);groupe();dit('éteint au départ',gd(),'Me prévenir des sorties','Éteint');egal('rien demandé d’avance',pg.evaluate('__s'),[])
    IT_().click();pg.wait_for_timeout(500);egal('allumé',[pg.evaluate('__s'),IT_().get_attribute('aria-checked'),pg.evaluate("JSON.parse(localStorage.zN).g")],[['demande'],'true',['g0']]);dit('appli',gd(),'même appli fermée');IT_().scroll_into_view_if_needed();ph('allume')
    pg.evaluate("__p='denied'");revenir();pg.wait_for_timeout(300);dit('coupées dans les réglages',gd(),'réglages du téléphone');egal('plus d’interrupteur',IT_().count(),0);bt('Ouvrir les réglages').scroll_into_view_if_needed();egal('hauteur',bt('Ouvrir les réglages').bounding_box()['height']>=44,True);ph('refus');bt('Ouvrir les réglages').click();egal('réglages ouverts',pg.evaluate('__s.at(-1)'),'reglages')
    pg.evaluate("__p='granted'");revenir();pg.wait_for_timeout(300);egal('rétabli au retour',IT_().get_attribute('aria-checked'),'true')
    # Un GPX arrive alors qu'une page est ouverte
    gpx();egal('page fermée, import proposé',[pg.is_visible('#gd'),pg.is_visible('#ig'),pg.input_value('#ia')],[False,True,'Tour du lac']);ph('gpx');pg.click('#io');pg.wait_for_timeout(800);egal('importé',pg.evaluate("Object.values(JSON.parse(localStorage.zD).routes).map(r=>r.name)"),['Tour du lac'])
    gpx('bonjour','note.xml');dit('pas un GPX',msg(),'note.xml','n’est pas un fichier GPX lisible');egal('rien d’ouvert',pg.is_visible('#ig'),False)
    pg.evaluate("document.getElementById('cim').click()");pg.wait_for_timeout(400);egal('sommets ouverts',pg.is_visible('#pano'),True);gpx();egal('un GPX ferme les sommets',[pg.is_visible('#pano'),pg.is_visible('#ig')],[False,True]);pg.evaluate('retour()');pg.wait_for_timeout(300)
    pg.evaluate("__a({echec:true})");dit('illisible',msg(),'Fichier illisible')
    pg.evaluate('retour()');pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(300);gpx();dit('tracé en cours gardé',msg(),'tracé en cours');egal('pas d’import',pg.is_visible('#ig'),False);c.close()
    # L'appli s'ouvre par une annonce touchée : la connexion n'est pas encore connue
    c,pg=ouvrir([],TEL);groupe();sortie();pg.evaluate("localStorage.zArr=JSON.stringify({sortie:'g0/s0'})");pg.reload();pg.wait_for_timeout(1800);dit('la sortie s’ouvre',gd(),'La gare');egal('sans demander de compte',pg.is_visible('#gt'),False)
    pg.click('#gdx');pg.evaluate("__a({sortie:'g0/s0<img>'})");pg.wait_for_timeout(600);egal('lien douteux ignoré',pg.is_visible('#ig'),False);c.close()
    # Question refusée, puis APK d'avant
    c,pg=ouvrir([],TEL+"localStorage.zRep='denied';");groupe();pg.evaluate("localStorage.zRep='denied'");IT_().click();pg.wait_for_timeout(400);dit('refusé',msg(),'réglages du téléphone','Ouvrir les réglages');egal('pas d’inscription',X(),[]);c.close()
    c,pg=ouvrir([],"window.Native={niveau:1,share:async()=>{}};");groupe();dit('APK d’avant',gd(),'Pas encore dans cette version de l’appli Android');egal('pas d’interrupteur',IT_().count(),0);c.close()
  print('errors',er)
