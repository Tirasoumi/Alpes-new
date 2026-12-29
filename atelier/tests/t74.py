# Aller à ski : trajet par pistes et remontées, couleur maximale, fermetures, bulletin absent ou ancien, lecture du bulletin par le robot
import re,io,json,os,sys,math,subprocess,tempfile,datetime as dt
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
H={'access-control-allow-origin':'*'};er=[];M={'b':None};OUT=tempfile.mkdtemp();RAC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
def egal(n,a,b):
  print('ok ' if a==b else 'NON',n,a if a!=b else '')
  if a!=b:er.append(n)
def dit(n,t,*M_):
  for m in M_:
    egal(n+' : '+m,m in t,True)
    if m not in t:print('   lu :',t[:400].replace('\n',' / '))
def norm(la,lo,n):s=math.sin(math.radians(la));return (lo+180)/360*n,(.5-math.log((1+s)/(1-s))/(4*math.pi))*n
# Le terrain monte vers le nord : 40 m par millième de degré
def relief(x,y,z=13):
  n=256*2**z;Y=np.arange(256)+y*256+.5;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*Y/n))));h=2000+(la-45.49)*40000+32768;h=np.repeat(np.clip(h,32768,40000)[:,None],256,1)
  q=io.BytesIO();Image.fromarray(np.dstack([h//256,h%256,(h%1)*256]).astype('uint8')).save(q,'PNG');return q.getvalue()
P=lambda i,n,c,*l:{'id':i,'n':n,'f':'','c':c,'a':0,'g':'','e':'','l':[list(q) for q in l]}
R=lambda i,n,t,*l:{'id':i,'n':n,'f':'','t':t,'o':4,'d':'','k':0,'l':[list(q) for q in l]}
SKI={'p':[P(1,'Bleuet','easy',(45.51,6.68),(45.5085,6.678),(45.504,6.672),(45.498,6.67)),P(2,'Le Rubis','intermediate',(45.51,6.68),(45.498,6.6702)),P(3,'Liaison Haute','easy',(45.51,6.684),(45.5085,6.678))],
 'r':[R(10,'Alpha','chair_lift',(45.5,6.68),(45.51,6.68)),R(11,'Bêta','drag_lift',(45.5,6.6804),(45.51,6.684)),R(12,'But','chair_lift',(45.4978,6.67),(45.506,6.664))],'q':[]}
CASE='-'.join(str(int(v)) for v in norm(45.5,6.68,2048))
# Un bulletin comme celui de la station, relu par le vrai robot
def bulletin(ferme=(),quand='28/12/2026 à 11:50',extra={}):
  poi=lambda n,t,e,m,h='09:00',f='16:30':f'<div class="POI_info"><div class="poi_type_picto"><img src="image/type/{t}.svg"></div><div class="poi_content"><div class="nom_heure"><span class="nom">{n}</span><div class="heure"><span>{h}</span>\n<span> - </span>\n<span>{f} </span></div></div>'+(f'<span class="message">{m}</span>' if m else '')+f'</div><div class="picto"><img src="image/etats/lp_runway_trail_{e}.svg"></div></div>'
  k=lambda n:'closed' if n in ferme else 'opened'
  h=f'<div class="title">Bulletin Mis à jour le {quand}</div><div class="POI_title"><div class="title">Remontées Mécaniques</div></div>'+poi('ALPHA.','DETACHABLE_CHAIRLIFT',k('ALPHA'),'',f=extra.get('ALPHA','16:30'))+poi('BÊTA','SURFACE_LIFT',k('BETA'),'')+poi('BUT','CHAIRLIFT','opened','')+''.join(poi(f'AUTRE{i}','GONDOLA','opened','') for i in range(40))
  h+='<div class="POI_title"><div class="title">Pistes et activités</div></div>'+poi('BLEUETS','DOWNHILL_SKIING_BLUE',k('BLEUET'),'PISTE PARTIELLEMENT OUVERTE')+poi('RUBIS','DOWNHILL_SKIING_RED',k('RUBIS'),'PISTE FERMÉE' if 'RUBIS' in ferme else '')+poi('RANDO','SKI_TOURING','opened','')+''.join(poi(f'PISTE X{i}','DOWNHILL_SKIING_BLACK','closed','') for i in range(80))
  f=OUT+'/b.html';open(f,'w',encoding='utf8').write(h);r=subprocess.run(['node',RAC+'/robot/ouvertures.mjs',OUT,f],capture_output=True,text=True);egal('robot : lit le bulletin',r.returncode,0);return json.load(open(OUT+'/la-plagne.json',encoding='utf8'))
MOCK="""(()=>{const D=JSON.parse(localStorage.getItem('zD')||'{"points":{},"routes":{},"folders":{},"prefs":{}}');const W={};window.Cloud={init:(c,f)=>{setTimeout(()=>f({uid:'u',email:'a@b.fr'}),50)},login:async()=>{},watch:(k,n)=>{setTimeout(()=>n(Object.entries(D[k]||{}).map(([id,v])=>({...v,id}))),50);return()=>{}},put:async()=>{},del:async()=>{},logout:async()=>true}})();"""
def rt(r):
  u=r.request.url
  if '/ouvertures/' in u:return r.fulfill(json=M['b'],headers=H) if M['b'] else r.fulfill(status=404,body='',headers=H)
  if u.endswith('/donnees/index.json'):return r.fulfill(json={'format':1,'date':'2026-12-24','ski':{'date':'2026-12-24','cases':[CASE.replace('-','/')],'trous':[]}},headers=H)
  if '/donnees/ski/'+CASE in u:return r.fulfill(json=SKI,headers=H)
  m=re.search(r'terrarium/13/(\d+)/(\d+)',u)
  if m:return r.fulfill(body=relief(*map(int,m.groups())),content_type='image/png',headers=H)
  return r.fulfill(status=404,body='',headers=H)
o=bulletin();egal('robot : contenu',[o['maj'],len(o['p']),len(o['r']),o['r'][0],o['p'][0]],[1798455000000,82,43,['ALPHA.','DETACHABLE_CHAIRLIFT','o',540,990,''],['BLEUETS',1,'o',540,990,'PISTE PARTIELLEMENT OUVERTE']])
open(OUT+'/vide.html','w').write('<p>Mis à jour le 28/12/2026 à 12:00</p>');av=open(OUT+'/la-plagne.json').read();r=subprocess.run(['node',RAC+'/robot/ouvertures.mjs',OUT,OUT+'/vide.html'],capture_output=True);egal('robot : page vide refusée, copie gardée',[r.returncode,open(OUT+'/la-plagne.json').read()==av],[1,True])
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
    niv=lambda i:(pg.locator('.nv4 button').nth(i).click(),fini())[1]
    t=ouvre(bulletin());dit('tout ouvert, bleue',t,'Télésiège But','Télésiège Alpha','Piste Bleuet','Piste partiellement ouverte','relevées à 11 h 50','Arrivée vers','Ferme à 16 h 30');egal('pas de rouge','Rubis' in t,False)
    egal('zones à toucher',pg.evaluate("[...kl.querySelectorAll('button')].filter(e=>e.offsetHeight<44||e.offsetWidth<44).map(e=>e.textContent)"),[]);egal('déborde',pg.evaluate('kl.scrollWidth-kl.clientWidth'),0);pg.screenshot(path=f'/tmp/essais/t74-{TH}.png')
    t=niv(2);dit('rouge',t,'Piste Le Rubis','Trajets possibles','Le plus rapide','Max de bleues');egal('le plus rapide choisi au départ',pg.evaluate("[...kl.querySelectorAll('.pps [aria-pressed=true]')].map(b=>b.firstChild.textContent)"),['Le plus rapide'])
    egal('styles : zones à toucher',pg.evaluate("[...kl.querySelectorAll('.pps button')].every(e=>e.offsetHeight>=44&&e.querySelector('i').offsetWidth>100)"),True);pg.screenshot(path=f'/tmp/essais/t74-styles-{TH}.png')
    pg.locator('.pps button',has_text='Max de bleues').click();t=kl();dit('max de bleues',t,'Piste Bleuet');egal('max de bleues : sans rouge','Piste Le Rubis' in t,False)
    t=niv(3);egal('style gardé',pg.evaluate("kl.querySelector('.pps [aria-pressed=true] small').textContent"),'Max de bleues');dit('style absent, dit',t,'Pas de trajet avec nettement plus','de noires');niv(2);pg.locator('.pps button',has_text='Le plus rapide').click()
    dit('verte',niv(0),'sans dépasser les vertes','en acceptant les bleues');niv(1)
    # Toucher la carte range le panneau et garde le trajet ; la croix l'efface
    pg.click('#kl .cx');egal('croix',pg.is_visible('#kl'),False);egal('effacé',pg.locator('.epi').count(),0)
    t=ouvre(bulletin(('ALPHA',)));dit('détour',t,'Trajet adapté','Fermé d’après la station : Télésiège Alpha','Téléski Bêta','Piste Liaison Haute','État inconnu')
    dit('fermée avant le passage',ouvre(bulletin(extra={'ALPHA':'12:02'})),'Fermé avant ton passage : Télésiège Alpha','Téléski Bêta')
    dit('tout bloqué',ouvre(bulletin(('ALPHA','BETA'))),'Pas de trajet en ce moment','Télésiège Alpha')
    t=ouvre(None);dit('sans bulletin',t,'Ouvertures du jour inconnues','Télésiège Alpha');egal('pas d’heure promise','Arrivée vers' in t,False)
    t=ouvre(bulletin(('ALPHA',),'28/12/2026 à 08:10'));dit('bulletin ancien',t,'trop ancien','Télésiège Alpha')
    # Un relevé d'avant l'ouverture, tout fermé, ne vaut pas pour la journée ; un relevé tout fermé en pleine journée, si
    def tout(q):
      o=bulletin((),q)
      for k in 'pr':
        for x in o[k]:x[2]='f'
      return o
    pg.clock.set_system_time(dt.datetime(2026,12,28,8,20,tzinfo=dt.timezone.utc));dit('relevé d’avant l’ouverture',ouvre(tout('28/12/2026 à 08:57')),'avant l’ouverture (8 h 57)','Télésiège Alpha')
    pg.clock.set_system_time(dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));dit('tempête',ouvre(tout('28/12/2026 à 11:50')),'Pas de trajet en ce moment')
    # Le soir, seules les fermetures annoncées comptent
    pg.clock.set_system_time(dt.datetime(2026,12,28,20,0,tzinfo=dt.timezone.utc));o=bulletin(('RUBIS',),'28/12/2026 à 20:50')
    for k in 'pr':
      for x in o[k]:x[2]='f'
    t=ouvre(o);dit('le soir',t,'domaine fermé en ce moment','Télésiège Alpha','Piste Bleuet');t=niv(2);egal('fermeture annoncée respectée','Piste Le Rubis\n' in t,False)
    # Depuis la fiche d'une remontée
    pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");pg.reload();pg.wait_for_timeout(2000);pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.click('#kl .se .bt');pg.wait_for_selector('#gui',state='visible');dit('depuis la fiche',pg.inner_text('#gui'),'Télésiège');c.close()
  b.close()
print('errors',er)
