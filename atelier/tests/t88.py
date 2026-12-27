# Télécharger un tracé : bouton visible dès l'ouverture d'un itinéraire connu, toutes les parties d'un tracé interrompu, source en panne avouée, course d'alpinisme, itinéraire enregistré
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t75.py')).read().split('\nwith sync_playwright')[0])
import math,xml.dom.minidom
m3=lambda p:[p[0]*111319.49,math.log(math.tan(math.pi/4+math.radians(p[1])/2))*6378137]
A=[[6.874,45.905],[6.884,45.905],[6.894,45.905]];B=[[6.920,45.905],[6.930,45.906]]
SKI=[[6.874,45.895],[6.884,45.8955],[6.894,45.896]]
P={'rel':'ok','wfs':'ok'}
def rt4(r):
  u=r.request.url
  if 'waymarkedtrails.org/api' in u and 'hiking' in u:
    if 'by_area' in u:return r.fulfill(json={'results':[{'id':7,'name':'Tour du Test','group':'LOC'}]},headers=H)
    if 'segments' in u:return r.fulfill(json={'type':'FeatureCollection','features':[{'type':'Feature','id':7,'geometry':{'type':'MultiLineString','coordinates':[[m3(p) for p in A]]},'properties':{}}]},headers=H)
    if P['rel']=='panne':return r.abort()
    return r.fulfill(json={'id':7,'name':'Tour du Test','route':{'main':[{'ways':[{'geometry':{'type':'LineString','coordinates':[m3(p) for p in l]}} for l in (A,B)]}]}},headers=H)
  if 'wfs' in u and 'traces_rando_hivernale' in u:
    if 'CQL_FILTER' in u and P['wfs']=='panne':return r.abort()
    return r.fulfill(json={'type':'FeatureCollection','features':[{'type':'Feature','id':'t1','geometry':{'type':'LineString','coordinates':SKI},'properties':{'cleabs':'t1','nom_de_la_trace':'Col du Test depuis le Parking','toponyme_de_depart':'Parking','toponyme_d_arrivee':'Col du Test'}}]},headers=H)
  return rt3(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    M.clear();M['r']='ok';P.update(rel='ok',wfs='ok')
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2,accept_downloads=True);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt4);N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t88-{TH}-{N[0]:02d}-{n}.png')
    def neuf(k):
      pg.goto('http://localhost:8124/version.json');pg.evaluate("([t,k])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';localStorage.zU='1';localStorage['alpes.connus']=JSON.stringify([k]);localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:[k],maj:1}}})}",[TH,k])
      pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(2500)
      if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    def ouvre(x,y):
      for _ in range(12):
        pg.mouse.click(x,y);pg.wait_for_timeout(700)
        if pg.is_visible('#kl .kb'):pg.locator('#kl .kb').first.click();pg.wait_for_timeout(700)
        if pg.is_visible('#sv'):return pg.wait_for_timeout(1200)
    def prend(s):
      with pg.expect_download() as d:pg.click(s)
      x=open(d.value.path()).read();xml.dom.minidom.parseString(x.encode());return d.value.suggested_filename,x
    sv=lambda:re.sub('[\u00a0\u202f]',' ',pg.inner_text('#sv'));msg=lambda:pg.inner_text('#msg')
    def bouton(n):
      egal('visible sans faire défiler : '+n,pg.evaluate("(()=>{const r=sg.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.height>=48&&sg.contains(e)})()"),True);egal('rien ne déborde : '+n,pg.evaluate("[sv.scrollWidth-sv.clientWidth,sg.scrollWidth-sg.clientWidth]"),[0,0])
    # À pied, tracé en deux parties : les deux sont dans le fichier
    neuf('rando');ouvre(195,400);dit('fiche',sv(),'Ajouter à mes itinéraires','Télécharger','toutes les parties');bouton('itinéraire balisé');egal('pas de départ sur un itinéraire non gardé',pg.is_visible('#sgo'),False);ph('rando')
    for _ in(1,2):pg.evaluate("document.querySelector('#sv .tpo').click()");pg.wait_for_timeout(500)
    egal('réduite : la carte est rendue',pg.evaluate('sv.offsetHeight')<200,True);ph('reduite');pg.evaluate("document.querySelector('#sv .tpo').click()");pg.wait_for_timeout(500)
    f,x=prend('#sg');egal('fichier',f,'Tour du Test.gpx');egal('deux parties',[x.count('<trk>'),re.findall('<name>(.*?)</name>',x)[1:]],[2,['Tour du Test, partie 1','Tour du Test, partie 2']]);dit('source citée',x,'<desc>Waymarked Trails, OpenStreetMap');dit('la deuxième partie est la bonne',x,'lon="6.920000"','lon="6.930000"');egal('altitudes',x.count('<ele>'),x.count('<trkpt'))
    # La source ne répond plus : jamais un morceau à la place de l'itinéraire
    P['rel']='panne';neuf('rando');ouvre(195,400);dit('incomplet avoué',sv(),'il peut manquer des morceaux');pg.click('#sg');pg.wait_for_timeout(600);dit('refus expliqué',msg(),'n’a pas pu être lu');egal('bouton rendu',pg.is_enabled('#sg'),True);P['rel']='ok';f,x=prend('#sg');egal('réessai : tout le tracé',x.count('<trk>'),2)
    # Ski de rando
    neuf('ski');dy=pg.evaluate("(()=>{const s=l=>{const x=Math.sin(l*Math.PI/180);return .5-Math.log((1+x)/(1-x))/(4*Math.PI)};return(s(45.8955)-s(45.905))*256*2**14})()");ouvre(195,400+dy);dit('fiche ski',sv(),'Ski de rando','Télécharger');bouton('ski');ph('ski');f,x=prend('#sg');egal('fichier ski',[f,x.count('<trk>')],['Col du Test depuis le Parking.gpx',1]);dit('source ski',x,'IGN et Fondation Petzl')
    Z=[float(v) for v in re.findall('<ele>(.*?)</ele>',x)];egal('dans le sens de la montée',Z[0]<=Z[-1],True)
    # Gardé, puis repris depuis mes itinéraires : même bouton, à côté de « Démarrer »
    pg.click('#sy');pg.wait_for_timeout(500);pg.evaluate("document.querySelector('#fb').click()");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#pm button,#fo button')].find(e=>/Mes sauvegardes/.test(e.textContent))?.click()");pg.wait_for_timeout(300)
    pg.evaluate("[...document.querySelectorAll('#fo button')].find(e=>/^Itinéraires/.test(e.textContent.trim()))?.click()");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#fo button')].find(e=>/Col du Test/.test(e.textContent))?.click()");pg.wait_for_timeout(900)
    dit('mon itinéraire',sv(),'Démarrer','Télécharger','Supprimer');bouton('mon itinéraire');ph('le-mien');f,x=prend('#sg');egal('mon fichier',f,'Col du Test depuis le Parking.gpx')
    # Course d'alpinisme : le tracé dessiné sur Camptocamp
    neuf('alpi');pg.evaluate("document.querySelector('.crs[aria-label^=Aiguille]').click()");pg.wait_for_timeout(500);pg.locator('#kl button',has_text='Arête de la Table').first.click();pg.wait_for_timeout(1500);egal('bouton de la course',pg.evaluate("(e=>[e.offsetHeight>=44,kl.scrollWidth-kl.clientWidth])(document.querySelector('.tlc'))"),[True,0]);ph('course')
    f,x=prend('.tlc');egal('fichier de la course',[f,x.count('<trk>')],['Aiguille du Tour Arête de la Table.gpx',1]);dit('licence',x,'CC BY-SA','route 506','Alpinisme')
    # Trop long pour le compte : le message donne le fichier au lieu d'y renvoyer sans bouton
    neuf('rando');pg.evaluate("()=>{const d=JSON.parse(localStorage.zD),P=Array.from({length:36000},(_,i)=>[45.9+i%700*1e-5,6.87+i*4e-7,1000.5+i%90]);d.routes.r={id:'r',name:'Très long',km:9,up:9,dn:9,act:'rando',but:'temps',dossier:'',maj:1,data:JSON.stringify({wps:[P[0],P[9]],segs:[{snap:false,pts:P}]})};localStorage.zD=JSON.stringify(d)}");pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(3000)
    if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#fb').click()");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#fo button')].find(e=>/^Itinéraires/.test(e.textContent.trim()))?.click()");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#fo button')].find(e=>/Très long/.test(e.textContent))?.click()");pg.wait_for_timeout(1500)
    pg.fill('#sn','Encore plus long');pg.click('#sy');pg.wait_for_timeout(600);dit('trop long',msg(),'trop long','Télécharger');f,x=prend('#msg button');egal('fichier du trop long',[f,x.count('<trkpt')>30000],['Encore plus long.gpx',True])
    c.close()
  b.close()
print('errors',er)
