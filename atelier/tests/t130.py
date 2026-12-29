# « Appareils et applications » dans le profil, et envoyer un tracé vers Garmin : le bon chemin selon l'appareil (Android, iPhone, ordinateur, appli Android), et un fichier lisible
import os,re
import xml.etree.ElementTree as ET
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t31.py')).read().split('\nwith sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');os.makedirs(OUT,exist_ok=True);er=[]
def egal(n,a,b):
  print('ok ' if a==b else 'NON',n,'' if a==b else (a,b));a==b or er.append(n)
def dit(n,t,*m):egal(n,[x for x in m if x not in t],[])
AND='Mozilla/5.0 (Linux; Android 15; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'
IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
PARTAGE="window.__p=[];navigator.canShare=d=>!!d.files;navigator.share=async d=>{__p.push([d.files[0].name,d.files[0].type,await d.files[0].text()])};"
NATIF="window.__p=[];window.Native={share:async(n,t)=>{__p.push(['share',n,t])}};window.Capacitor={Plugins:{Filesystem:{writeFile:async o=>{if(window.__vieux)throw new Error('refusé');__p.push(['ecrit',o])}}}};"
pts=[[45.90+i*.001,6.88+i*.0005,1500+i*20] for i in range(30)]
IT={'name':'Lac Blanc & retour <été>'};from xml.sax.saxutils import escape
SOURCE='<?xml version="1.0"?><gpx version="1.1" creator="t" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+escape(IT['name'])+'</name><type>hiking</type><trkseg>'+''.join(f'<trkpt lat="{a:.6f}" lon="{o:.6f}"><ele>{z}</ele></trkpt>' for a,o,z in pts)+'</trkseg></trk></gpx>'
def lu(t):
  x=ET.fromstring(t.encode());N='{http://www.topografix.com/GPX/1/1}';return x.find(N+'trk/'+N+'name').text,len(x.findall('.//'+N+'trkpt')),x.find('.//'+N+'ele').text
BON=(IT['name'],30,'1500');NOM='Lac Blanc retour été.gpx'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def ouvre(ua=None,init='',th='jour',large=False):
    c=b.new_context(viewport={'width':1200 if large else 390,'height':800},has_touch=not large,accept_downloads=True,device_scale_factor=2,**({'user_agent':ua} if ua else {}));pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script("if(!localStorage['alpes.theme']){localStorage['alpes.theme']='%s';localStorage['alpes.view']='[45.915,6.887,14]'}"%th);pg.add_init_script(init);pg.route(re.compile('^https'),rt)
    pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);pg.set_input_files('#gi',{'name':'lac.gpx','mimeType':'application/gpx+xml','buffer':SOURCE.encode()});pg.click('#io');pg.wait_for_selector('#sv:not([hidden])');pg.wait_for_timeout(900);return pg
  def mg(pg):pg.click('#sg');pg.locator('#gdb .apl button',has_text='Envoyer vers Garmin').click()
  def page_(pg,n,th):
    t=pg.inner_text('#gd');egal(n+' : zones à toucher',pg.evaluate("[...document.querySelectorAll('#gd button,#gd a')].filter(e=>e.offsetParent&&e.offsetHeight<44).map(e=>e.textContent)"),[]);egal(n+' : rien ne déborde',pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
    pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t130-{n}-{th}.png');return t
  for th in ('jour','nuit'):
    pg=ouvre(AND,th=th);pg.screenshot(path=f'{OUT}/t130-fiche-{th}.png');mg(pg);t=page_(pg,'android',th)
    dit('android',t,'Lac Blanc & retour <été>','Enregistrer le fichier','Téléchargements','Envoyer à l’appareil')
    with pg.expect_download() as d:pg.click('#gd .bt')
    egal('fichier',(d.value.suggested_filename,lu(open(d.value.path()).read())),(NOM,BON));pg.click('#gdx');egal('retour au choix',pg.inner_text('#gdh'),'Exporter');pg.click('#gdx');egal('retour à la fiche',pg.evaluate("[gd.hidden,sv.hidden]"),[True,False])
    pg=ouvre(IOS,PARTAGE,th);mg(pg);t=page_(pg,'iphone',th);dit('iphone',t,'Partager le fichier','Garmin Connect');egal('pas de téléchargement',"Téléchargements" in t,False)
    pg.click('#gd .bt');pg.wait_for_timeout(200);q=pg.evaluate('__p');egal('partagé',(q[0][:2],lu(q[0][2])),([NOM,'application/gpx+xml'],BON))
    pg=ouvre(th=th,large=True);mg(pg);t=page_(pg,'ordinateur',th);dit('ordinateur',t,'Importer','Ouvrir mes parcours Garmin');egal('lien',pg.get_attribute('#gdb a[href*=garmin]','href'),'https://connect.garmin.com/modern/courses')
  # iPhone qui ne sait pas partager ce fichier : téléchargement
  pg=ouvre(IOS,"navigator.canShare=()=>false;");mg(pg);dit('iphone sans partage',pg.inner_text('#gd'),'Enregistrer le fichier')
  # Appli Android : écrit dans les téléchargements ; Android trop ancien : liste de partage
  pg=ouvre(AND,NATIF);mg(pg);pg.click('#gd .bt');pg.wait_for_timeout(200);q=pg.evaluate('__p');egal('appli : écrit',(q[0][0],q[0][1]['path'],q[0][1]['directory'],q[0][1]['encoding'],lu(q[0][1]['data'])),('ecrit','Download/'+NOM,'EXTERNAL_STORAGE','utf8',BON));dit('appli : dit',pg.inner_text('#msg'),NOM,'téléchargements')
  pg.wait_for_timeout(900);pg.evaluate("__vieux=1;__p=[]");pg.click('#gd .bt');pg.wait_for_timeout(200);q=pg.evaluate('__p');egal('appli ancienne : partage',(q[0][:2],lu(q[0][2])),(['share',NOM],BON))
  # Nouvel APK : « Ouvrir avec » d'un geste ; s'il échoue, le fichier va dans les téléchargements
  pg=ouvre(AND,NATIF+"Native.niveau=3;Native.ouvrirAvec=async(n,t)=>{if(window.__rate)throw 0;__p.push(['ouvrir',n,t])};");mg(pg);t=page_(pg,'apk','jour');dit('nouvel APK',t,'Ouvrir avec Garmin Connect','dans la liste');pg.click('#gd .bt');pg.wait_for_timeout(200);q=pg.evaluate('__p');egal('ouvert',(q[0][:2],lu(q[0][2])),(['ouvrir',NOM],BON))
  pg.wait_for_timeout(900);pg.evaluate("__rate=1;__p=[]");pg.click('#gd .bt');pg.wait_for_timeout(200);egal('secours',pg.evaluate('__p[0][0]'),'ecrit')
  # Tracé en plusieurs parties, puis illisible
  def change(pg,js):
    pg.evaluate("js=>{const f=new Function('x',js);for(const k of Object.keys(localStorage)){let v;try{v=JSON.parse(localStorage[k])}catch{continue}if(Array.isArray(v)&&v.some(x=>x&&x.data)){v.forEach(x=>x.data&&f(x));localStorage[k]=JSON.stringify(v)}}}",js)
    pg.reload();pg.wait_for_timeout(1500);pg.click('#fb');pg.locator('#pm [data-r=sav]').click();pg.locator('#fo .tabs button',has_text='Itinéraires').click();pg.locator('#fo .pt1',has_text='Lac Blanc').click();pg.wait_for_selector('#sv:not([hidden])');pg.wait_for_timeout(600)
  pg=ouvre(AND);change(pg,"const d=JSON.parse(x.data);d.autres=[[[45.95,6.9],[45.951,6.9]]];x.data=JSON.stringify(d)")
  mg(pg);dit('parties dites',page_(pg,'parties','jour'),'ses 2 parties')
  with pg.expect_download() as d:pg.click('#gd .bt')
  g=open(d.value.path()).read();egal('toutes les parties',(g.count('<trk>'),g.count('<trkpt')>=32,', partie 2' in g),(2,True,True))
  change(pg,"x.data='{'");pg.evaluate("sg.click()");pg.wait_for_timeout(200);egal('illisible',(pg.evaluate('gd.hidden'),pg.inner_text('#msg')),(True,'Cet itinéraire est illisible.'))
  # Le profil : sans Santé Connect, puis avec
  SANTE="window.__e='default';window.Native={niveau:3,sante:{etat:async()=>__e,relier:async()=>__e='granted',lire:async()=>[],reglages:async()=>{}}};"
  for th in ('jour','nuit'):
    for nom,init in (('site',''),('sante',SANTE)):
      pg=ouvre(AND,init,th);pg.wait_for_timeout(5200 if init else 0);pg.click('#sc');pg.click('#fb');pg.locator('#pm button',has_text='Appareils et applications').click();pg.wait_for_timeout(300);t=page_(pg,'liste-'+nom,th);egal('icône '+nom,pg.evaluate("!!document.querySelector('#t-montre path,#t-montre rect,#t-montre circle')"),True);dit('liste '+nom,t,'Garmin','Autre montre');egal('Santé Connect '+nom,'Santé Connect' in t,bool(init))
      c=lambda x:pg.locator('#gdb button',has_text=x).first
      if init:
        c('Santé Connect').click();pg.wait_for_timeout(200);page_(pg,'santeconnect',th);c('Relier ma montre').click();pg.wait_for_timeout(500);dit('reliée, page gardée',pg.inner_text('#gd'),'Reliée');egal('titre',pg.inner_text('#gdh'),'Santé Connect');pg.click('#gdx');pg.wait_for_timeout(200);dit('retour à la liste',pg.inner_text('#gd'),'Reliée')
      c('Garmin').click();pg.wait_for_timeout(200);t=page_(pg,'garmin',th);dit('garmin',t,'Pas encore possible','Choisir un itinéraire','Importer le fichier GPX')
      with pg.expect_file_chooser():c('Importer le fichier').click()
      egal('page fermée',pg.evaluate('gd.hidden'),True);pg.click('#fb');pg.locator('#pm button',has_text='Appareils et applications').click();c('Garmin').click();c('Choisir un itinéraire').click();pg.wait_for_timeout(300);egal('sauvegardes',[pg.evaluate('gd.hidden'),pg.is_visible('#fo'),pg.locator('#fo .pt1',has_text='Lac Blanc').count()],[True,True,1])
print('errors',er)
