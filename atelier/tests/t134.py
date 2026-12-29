# « Exporter » : où va le GPX selon l'appareil (nouvel et ancien APK, iPhone, navigateur) ; les heures d'une sortie enregistrée sont dans le fichier ; un dossier part par le même écran
import os,re,json
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t130.py')).read().split("\n  for th in (")[0].split('\nwith sync_playwright')[0])
from datetime import datetime,timezone
T0=1766998800000
corps=open(os.path.join(ICI,'t130.py')).read().split('\nwith sync_playwright')[1].split("\n  for th in (")[0]
exec('def lance(suite):\n with sync_playwright'+corps.replace('\n','\n ')+"\n   suite(ouvre,page_)")
def suite(ouvre,page_):
  cartes=lambda pg:pg.evaluate("[...document.querySelectorAll('#gdb .apl b')].map(e=>e.textContent)")
  carte=lambda pg,t:(pg.wait_for_timeout(850),pg.locator('#gdb .apl button',has_text=t).first.click())
  NEUF=NATIF+"Native.niveau=3;Native.ouvrirAvec=async(n,t)=>{if(window.__rate)throw 0;__p.push(['ouvrir',n,t])};"
  RECU="[__p[0][0],__p[0][1].path||__p[0][1],__p[0][2]||__p[0][1].data]"
  def recu(pg,n,quoi,nom=NOM):pg.wait_for_timeout(250);q=pg.evaluate(RECU);egal(n,(q[0],q[1],lu(q[2])),(quoi,nom,BON));pg.evaluate("__p=[]")
  for th in ('jour','nuit'):
    pg=ouvre(AND,NEUF,th);pg.click('#sg');page_(pg,'export-apk',th);egal('nouvel APK : choix',cartes(pg),['Ouvrir dans une application','Envoyer le fichier','Enregistrer le fichier','Envoyer vers Garmin'])
    pg.set_viewport_size({'width':320,'height':600});page_(pg,'export-petit',th);pg.set_viewport_size({'width':390,'height':800})
    carte(pg,'Ouvrir dans');recu(pg,'ouvert dans une application','ouvrir');carte(pg,'Envoyer le');recu(pg,'envoyé','share');carte(pg,'Enregistrer');recu(pg,'enregistré','ecrit','Download/'+NOM);dit('dit où',pg.inner_text('#msg'),NOM,'téléchargements')
    pg=ouvre(IOS,PARTAGE,th);pg.click('#sg');page_(pg,'export-iphone',th);egal('iPhone : choix',cartes(pg),['Choisir une application','Envoyer vers Garmin']);carte(pg,'Choisir');pg.wait_for_timeout(250);egal('iPhone : partagé',pg.evaluate("__p[0].slice(0,2)"),[NOM,'application/gpx+xml'])
    pg=ouvre(AND,th=th);pg.click('#sg');page_(pg,'export-web',th);egal('navigateur : choix',cartes(pg),['Enregistrer le fichier','Envoyer vers Garmin'])
  # Aucune application pour l'ouvrir : le fichier est quand même gardé
  pg=ouvre(AND,NEUF);pg.click('#sg');pg.evaluate("__rate=1");carte(pg,'Ouvrir dans');recu(pg,'secours','ecrit','Download/'+NOM)
  # Partage annulé : silence ; échoué : dit
  pg.evaluate("msg.hidden=true;Native.share=async()=>{throw new Error('Share canceled')};0");carte(pg,'Envoyer le');pg.wait_for_timeout(250);egal('annulé : rien',pg.is_visible('#msg'),False)
  pg.evaluate("Native.share=async()=>{throw new Error('x')};0");carte(pg,'Envoyer le');pg.wait_for_timeout(250);dit('échec dit',pg.inner_text('#msg'),'a échoué')
  pg.click('#gdx');egal('retour à la fiche',pg.evaluate("[gd.hidden,sv.hidden]"),[True,False])
  # Ancien APK : pas d'« Ouvrir avec »
  pg=ouvre(AND,NATIF);pg.click('#sg');egal('ancien APK : choix',cartes(pg),['Envoyer le fichier','Enregistrer le fichier','Envoyer vers Garmin'])
  # Double toucher : un seul envoi ; nom changé sur la fiche, accents en deux signes ; fichier du même nom gardé
  pg=ouvre(AND,NEUF+"Capacitor.Plugins.Filesystem.stat=async o=>{if(window.__la!==o.path)throw 0};");pg.fill('#sn','Che\u0301rie');pg.click('#sg');pg.wait_for_timeout(300);pg.evaluate("window.__la='Download/Ch\u00e9rie.gpx'");pg.locator('#gdb .apl button',has_text='Enregistrer').dblclick();pg.wait_for_timeout(300);egal('nom affiché, un seul fichier, rien de remplacé',pg.evaluate("__p.map(q=>q[1].path)"),['Download/Ch\u00e9rie (2).gpx'])
  # Un dossier garde toutes les parties, dit ce qu'il contient et les altitudes manquantes
  pg=ouvre(AND,NEUF);pg.evaluate("()=>{const R=JSON.parse(localStorage['alpes.routes']);for(const r of R){const d=JSON.parse(r.data);d.autres=[[[45.95,6.9],[45.951,6.9]]];r.data=JSON.stringify(d)}localStorage['alpes.routes']=JSON.stringify(R)}");pg.reload();pg.wait_for_timeout(1500)
  pg.click('#fb');pg.locator('#pm [data-r=sav]').click();pg.locator('#fo button',has_text='Tout exporter').click();dit('contenu dit',page_(pg,'export-parties','nuit'),'1 itinéraire','n’ont pas d’altitude');carte(pg,'Envoyer le');pg.wait_for_timeout(250);egal('toutes les parties',pg.evaluate(RECU)[2].count('<trk>'),2)
  # Tout exporter : mêmes choix sans la montre ; sur un navigateur, un seul choix, donc aucun écran
  def tout(pg):pg.click('#sc') if pg.is_visible('#sc') else 0;pg.click('#fb');pg.locator('#pm [data-r=sav]').click();return pg.locator('#fo button',has_text='Tout exporter')
  pg=ouvre(AND,NEUF);tout(pg).click();pg.wait_for_timeout(200);egal('tout : choix',cartes(pg),['Ouvrir dans une application','Envoyer le fichier','Enregistrer le fichier']);page_(pg,'export-tout','jour')
  pg=ouvre(AND);x=tout(pg)
  with pg.expect_download() as d:x.click()
  egal('tout : téléchargé aussitôt',[d.value.suggested_filename,pg.evaluate('gd.hidden')],['Mes sauvegardes GROSSECARTE.gpx',True])
  # Une vraie sortie enregistrée : chaque point garde son heure
  P=[[45.915+i*.0002,6.887+(i%7)*.0001,1500+i*2,i*8.5,1.2,0] for i in range(55)]
  pg=ouvre(AND,NEUF);pg.evaluate("([P,t0])=>{localStorage['alpes.enr']=JSON.stringify({act:'rando',etat:'pause',t0,ec:460000,dep:t0});localStorage['alpes.enr.0']=JSON.stringify(P)}",[P,T0]);pg.reload();pg.wait_for_timeout(1500);pg.click('#ef');pg.wait_for_selector('#gd:not([hidden])',timeout=60000)
  R=pg.evaluate("JSON.parse(localStorage['alpes.routes']||'[]')");so=[r for r in R if r.get('gps')][0];pts=json.loads(so['data'])['segs'][0]['pts'];h=json.loads(so['data'])['h'];egal('une heure par point',[len(h)==len(pts)>5,h[0],h[-1]],[True,0,459])
  def sortie():
    pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);pg.click('#fb');pg.locator('#pm [data-r=sav]').click();pg.locator('#fo .tabs button',has_text='Itinéraires').click();pg.locator('#fo .pt1',has_text='29 décembre').first.click();pg.wait_for_selector('#sv:not([hidden])');pg.wait_for_timeout(600);pg.evaluate("__p=[]");pg.click('#sg')
  sortie();dit('heures annoncées',page_(pg,'export-sortie','jour'),'la date et les heures');carte(pg,'Ouvrir dans');pg.wait_for_timeout(250);g=pg.evaluate(RECU)[2]
  N='{http://www.topografix.com/GPX/1/1}';H=[datetime.fromisoformat(e.text.replace('Z','+00:00')).timestamp() for e in ET.fromstring(g.encode()).findall('.//'+N+'trkpt/'+N+'time')]
  egal('heures du fichier',[len(H)==len(pts),H[0],H[-1],H==sorted(H)],[True,T0/1000,T0/1000+459,True])
  # Heures et points qui ne vont plus ensemble, ou sortie d'avant : aucune heure plutôt qu'une fausse
  pg.evaluate("()=>{const R=JSON.parse(localStorage['alpes.routes']);for(const r of R)if(r.gps){const d=JSON.parse(r.data);d.h.pop();r.data=JSON.stringify(d)}localStorage['alpes.routes']=JSON.stringify(R)}");sortie();egal('jamais d’heure fausse',['heures' in pg.inner_text('#gdb'),cartes(pg)[0]],[False,'Ouvrir dans une application']);carte(pg,'Ouvrir dans');pg.wait_for_timeout(250);egal('sans heure',pg.evaluate(RECU)[2].count('<time>'),1)
lance(suite)
print('errors',er)
