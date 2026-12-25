from playwright.sync_api import sync_playwright
import re,io,json,collections
from PIL import Image
C=collections.Counter();M={'r':'ok'}
v=1500+32768;b_=io.BytesIO()
im=Image.new('RGB',(256,256))
for x in range(256):
  h=32768+1500+x
  for y in range(256):im.putpixel((x,y),(h//256,h%256,0))
im.save(b_,'PNG')
H={'access-control-allow-origin':'*'}

MOCK="""
window.__log=[];(()=>{const D=JSON.parse(localStorage.getItem('zD')||'{"points":{},"routes":{},"folders":{},"prefs":{}}');const W={};let on;const emit=k=>{localStorage.setItem('zD',JSON.stringify(D));W[k]&&W[k](Object.entries(D[k]||={}).map(([id,v])=>({...v,id})))};
window.Cloud={init:(c,f)=>{on=f;setTimeout(()=>f(localStorage.getItem('zU')?{uid:'u',email:'a@b.fr'}:null),50)},login:async()=>{localStorage.setItem('zU','1');on({uid:'u',email:'a@b.fr'})},
watch:(k,n)=>{W[k]=n;setTimeout(()=>emit(k),50);return()=>{delete W[k]}},put:async(k,{id,...v})=>{if(JSON.stringify(v).includes('undefined'))throw 0;D[k][id]=v;emit(k)},del:async(k,id)=>{delete D[k][id];emit(k)},
logout:async()=>{localStorage.removeItem('zU');return true},remove:async()=>{D.points={};D.routes={};D.folders={};emit('points');localStorage.removeItem('zU');localStorage.setItem('zD',JSON.stringify(D))}}})();
"""
import numpy as np
def png(a):
  q=io.BytesIO();Image.fromarray(a.astype('uint8')).save(q,'PNG');return q.getvalue()
def relief(z,x,y):
  n=256*2**z;Y,X=np.mgrid[0:256,0:256];X=(x*256+X)/n;Y=(y*256+Y)/n;h=2200+900*np.sin(X*9e4)*np.cos(Y*8e4)+300*np.sin(X*3e5+Y*2e5)+32768
  return png(np.dstack([h//256,h%256,(h%1)*256]))
def sol(u,c):
  a=np.zeros((256,256,3))+np.array(c);a[::32]=a[::32]*.8;a[:,::32]=a[:,::32]*.8;return png(a)
import datetime
DD=lambda n:(datetime.date.today()+datetime.timedelta(days=n)).isoformat()
def sq(a,b,c,d):return {'type':'MultiPolygon','coordinates':[[[[a,b],[c,b],[c,d],[a,d],[a,b]]]]}
def rt(r):
  u=r.request.url
  if 'avalanches.org' in u or 'avalanche.report' in u:
    C['bera']+=1
    if M.get('ava')=='down':return r.abort()
    if '_names' in u:return r.fulfill(json={'FR-03':'Mont-Blanc','CH-4115':'Martigny-Verbier'},headers=H)
    if 'micro-regions' in u:
      f=[{'type':'Feature','properties':{'id':'FR-99','start_date':None,'end_date':'2020-01-01'},'geometry':sq(6,45.7,7.2,46.1)},{'type':'Feature','properties':{'id':'FR-03','start_date':'2020-01-01','end_date':None},'geometry':sq(6.6,45.8,7.1,46.1)},{'type':'Feature','properties':{'id':'FR-18'},'geometry':sq(5.8,44.5,6.1,44.8)}] if '/FR' in u else [{'type':'Feature','properties':{'id':'CH-4115'},'geometry':sq(7,45.9,7.5,46.2)}] if '/CH' in u else []
      return r.fulfill(json={'features':f},headers=H)
    now=datetime.datetime.now(datetime.timezone.utc);iso=lambda h_:(now+datetime.timedelta(hours=h_)).isoformat()
    if M.get('ava')=='ete':return r.fulfill(status=404,body='',headers=H)
    d=int((datetime.date.fromisoformat(re.search(r'/(\d{4}-\d\d-\d\d)/',u).group(1))-datetime.date.today()).days)
    B=[{'regions':[{'regionID':'FR-03'}],'dangerRatings':[{'mainValue':'moderate','elevation':{'upperBound':'2200'},'validTimePeriod':'all_day'},{'mainValue':'considerable' if d>=0 else 'very_high','aspects':['N','NE'],'elevation':{'lowerBound':'2200'},'validTimePeriod':'all_day'}],'customData':{'MeteoFrance':{'avalancheProneLocation':{'aspects':['N','NE','E','NW']}}},'avalancheActivity':{'comment':'Neige ventée.\n\nDéclenchements provoqués :\n* plaques <b>x</b>\n- autre'},'publicationTime':iso(-8),'validTime':{'startTime':iso(-8 if d<=0 else 6),'endTime':iso(10 if d>=0 else -14)},'source':{'provider':{'name':'Meteo France'}}}] if '-FR' in u else [{'regions':[{'regionID':'CH-4115'}],'dangerRatings':[{'mainValue':'high','validTimePeriod':'all_day'}],'validTime':{'startTime':iso(-5),'endTime':iso(9)},'source':{'provider':{'name':'SLF'}}}]
    return r.fulfill(json={'bulletins':B},headers=H)
  if 'geocodage' in u or 'geocoding-api' in u or 'photon' in u or 'SearchServer' in u:
    k='ign' if 'geocodage' in u else 'om'+u.split('countryCode=')[1][:2] if 'geocoding' in u else 'pho' if 'photon' in u else 'ch';C['s_'+k]+=1
    if M.get('rech')=='down':return r.abort()
    if k=='ign':return r.fulfill(json={'features':[{'geometry':{'coordinates':[6.44,45.3]},'properties':{'toponym':'Chamousset','city':['Montdenis'],'category':['lieu-dit'],'classification':7}},{'geometry':{'coordinates':[6.9376,45.93]},'properties':{'toponym':'Chamonix-Mont-Blanc','category':['administratif','commune'],'classification':3}}] if 'chamo' in u else []},headers=H)
    if k=='omFR':return r.fulfill(json={'results':[{'name':'Chamoy','latitude':48.1,'longitude':3.9,'admin2':'Aube'},{'name':'Chamonix-Mont-Blanc','latitude':45.9237,'longitude':6.8693,'admin2':'Haute-Savoie','population':10614}] if 'chamo' in u else []},headers=H)
    if k=='omIT':
      import time;time.sleep(M.get('lent',0));return r.fulfill(json={'results':[{'name':'Chamois','latitude':45.8385,'longitude':7.62,'admin3':'Chamois','admin1':"Vallée d'Aoste",'population':100}] if 'chamo' in u else []},headers=H)
    return r.fulfill(json={'results':[]} if k=='ch' else {'features':[]},headers=H)
  if 'openfreemap' in u:
    C['ofm']+=1
    if u.endswith('planet'):return r.fulfill(json={'tilejson':'3.0.0','tiles':['https://tiles.openfreemap.org/p/{z}/{x}/{y}.pbf'],'minzoom':0,'maxzoom':14},headers=H)
    return r.fulfill(body=b'',content_type='application/x-protobuf',headers=H)
  m_=re.search(r'terrarium/(\d+)/(\d+)/(\d+)',u)
  if m_:C['dem']+=1;return r.fulfill(body=relief(*map(int,m_.groups())),content_type='image/png',headers=H)
  if 'waymarked' in u or 'eox' in u or 'geopf.fr/wmts' in u or 'geopf.fr/private' in u or 'wmts.geo.admin' in u or 'opentopomap' in u:
    k='hiv' if 'PLANIGN' in u or 'winter' in u else 'otm' if 'opentopomap' in u else 'marq' if 'waymarked' in u else 'sat' if 'ORTHO' in u or 'swissimage' in u or 'eox' in u else 'ski' if 'TRACES' in u or 'skitour' in u else 'pentes' if 'SLOPES' in u else 'topo';C[k]+=1
    return r.fulfill(body=sol(u,{'sat':(120,140,110),'hiv':(225,238,248),'otm':(190,220,170),'marq':(250,120,120),'topo':(235,225,205),'ski':(90,120,235),'pentes':(240,190,60)}[k]),content_type='image/png',headers=H)
  if 'terrarium' in u:C['dem']+=1;return r.fulfill(body=b_.getvalue(),content_type='image/png',headers=H)
  if 'navigation' in u or 'routed-foot' in u:
    C['ign']+=1;return r.fulfill(status=500,body='x',headers=H)
  if 'trace_attributes' in u:
    C['mesure']+=1;n=len(r.request.post_data_json['shape']);bad=n in M.get('sale',())
    return r.fulfill(json={'edges':[{'length':5,'surface':'dirt' if bad else 'paved_smooth','use':'track' if bad else 'road'}]},headers=H)
  if 'valhalla' in u:
    from urllib.parse import unquote as uq
    q=json.loads(uq(u.split('json=')[1]))
    if q['costing']=='pedestrian' or M.get('v')=='down':C['val']+=1;return r.fulfill(status=500,body='x',headers=H)
    C['velo' if q['costing']=='bicycle' else 'auto']+=1;a,b=[(l['lat'],l['lon']) for l in q['locations']];M['q']=q
    def en(P):
      o='';pv=(0,0)
      for c in P:
        c=tuple(round(x*1e6) for x in c)
        for d in (c[0]-pv[0],c[1]-pv[1]):
          d=~(d<<1) if d<0 else d<<1
          while d>=32:o+=chr((32|d&31)+63);d>>=5
          o+=chr(d+63)
        pv=c
      return o
    tr=lambda P:{'legs':[{'shape':en(P)}]}
    if q['costing']=='auto':return r.fulfill(json={'trip':tr([a,(a[0]+.02,a[1]),(b[0]+.02,b[1]),(b[0]+.001,b[1]),b])},headers=H)
    return r.fulfill(json={'trip':tr([a,b]),'alternates':[{'trip':tr([a,(a[0],b[1]),b])}]},headers=H)
  if 'brouter' in u:
    C['br']+=1
    if M['r']=='400':return r.fulfill(status=400,body='to-position not mapped in existing datafile',headers=H)
    if M['r']=='down':return r.abort()
    from urllib.parse import unquote
    p=[list(map(float,q.split(','))) for q in re.search('lonlats=([^&]*)',unquote(u)).group(1).split('|')]
    (a,b)=p;return r.fulfill(json={'features':[{'geometry':{'coordinates':[[a[0]+.0003,a[1],1],[a[0]+.0003,b[1],2],[b[0]+.0003,b[1],3]]}}]},headers=H)
  col='#fbd' if 'geopf' in u else '#bdf' if 'admin' in u else '#dfd';C[col]+=1
  r.fulfill(content_type='image/svg+xml',body=f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="{col}" stroke="#888"/></svg>')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  pg=b.new_page(viewport={'width':390,'height':800},has_touch=True,accept_downloads=True);er=[];pg.on('pageerror',lambda e:er.append(str(e)))
  pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8123/index.html');pg.wait_for_timeout(600);print(dict(C))
  S=lambda l:print(l,'|',pg.inner_text('#st').replace('\n',' / '),'| br',C['br'])
  cdp=pg.context.new_cdp_session(pg)
  T=lambda k,*p:cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(p)]})
  P=lambda:json.loads(pg.evaluate("localStorage.getItem('alpes.points')||'[]'"))
  def lp(x,y,ms=800):T('touchStart',(x,y));pg.wait_for_timeout(ms);T('touchEnd');pg.wait_for_timeout(400)
  L=lambda k:len(json.loads(pg.evaluate("k=>localStorage.getItem('alpes.'+k)||'[]'",k)))
  R=lambda:pg.evaluate("""Object.values(JSON.parse(localStorage.getItem('zD')||'{"points":{},"routes":{},"folders":{},"prefs":{}}')).map(o=>Object.keys(o).length)""")
  Msg=lambda:pg.inner_text('#msg') if pg.is_visible('#msg') else ''

  shot=lambda n:pg.screenshot(path=f'/tmp/essais/{n}.png')
  Rt=lambda:pg.evaluate("JSON.parse(localStorage.getItem('alpes.routes')||'[]').map(r=>[r.name,r.act,r.but,r.dossier,r.km])")
  W=lambda:pg.locator('.wp:not(.mid)').evaluate_all("e=>e.map(x=>x.className.match(/first|last|step/)[0])")

  def g(body,n='Essai_course.gpx'):return {'name':n,'mimeType':'application/octet-stream','buffer':('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1">'+body+'</gpx>').encode()}
  tp=lambda n,t,e=True:''.join(f'<{t} lat="{45.92+i*.0002}" lon="{6.86+i*.0003}">'+(f'<ele>{1000+i*10}</ele>' if e else '')+f'</{t}>' for i in range(n))
  def imp(f):
    pg.click('#rt');pg.wait_for_timeout(100)
    with pg.expect_file_chooser() as c:pg.click('#mi')
    c.value.set_files(f);pg.wait_for_timeout(500)
  I=lambda:pg.evaluate("[...document.querySelectorAll('#ig input:not([type=checkbox]),#ig select')].filter(e=>e.offsetParent).map(e=>e.selectedOptions?e.selectedOptions[0].text:e.value).join(' | ')+' || '+document.querySelector('#ii').innerText")

  import math
  Z=lambda i:1700+1200*math.sin(i/300*3.0)**2+60*math.sin(i/9)
  def mk(nm,ty,f=Z,n=300,e=True):return g(f'<trk><name>{nm}</name><type>{ty}</type><trkseg>'+''.join(f'<trkpt lat="{45.9+.03*math.sin(i/60):.6f}" lon="{6.84+i*.00035:.6f}">'+(f'<ele>{f(i):.1f}</ele>' if e else '')+'</trkpt>' for i in range(n))+'</trkseg></trk>')
  X=lambda:(pg.inner_text('#si')+' / '+pg.inner_text('#sj')+' / '+pg.inner_text('#sk'))



  Av=lambda:pg.inner_text('#av1').replace(chr(10),' ') if pg.is_visible('#av1') else '-'
  go=lambda a,b,z=13:(pg.evaluate(f"localStorage['alpes.view']='[{a},{b},{z}]'"),pg.reload(),pg.wait_for_timeout(1700))
  pg.wait_for_timeout(1200);print('mont-blanc',Av());shot('a');pg.click('#av1');pg.wait_for_timeout(600);pg.set_viewport_size({'width':390,'height':2300});pg.wait_for_timeout(200);shot('b');print(pg.inner_text('#gdb').replace(chr(10),' / ')[:900]);print(pg.locator('#gdb a').evaluate_all("e=>e.map(a=>a.href)"));pg.set_viewport_size({'width':390,'height':800});pg.click('#gdx')
  go(46.02,7.2);print('suisse',Av());pg.click('#av1');pg.wait_for_timeout(400);print(pg.locator('#gdb a').evaluate_all("e=>e.map(a=>a.href)"),pg.inner_text('#gdb section >> nth=0').replace(chr(10),' / '));pg.click('#gdx')
  go(44.68,5.95);print('devoluy sans bulletin',Av());pg.click('#fb');pg.click('#pm >> text=Risque');pg.wait_for_timeout(500);print(pg.inner_text('#gdb section >> nth=0').replace(chr(10),' / '),pg.locator('#gdb a').evaluate_all("e=>e.map(a=>a.href)"));pg.click('#gdx');pg.click('#cb')
  go(45.9,6.9,8);print('zoom 8',Av());go(45.9,6.9);print('retour',Av());M['ava']='down';pg.reload();pg.wait_for_timeout(1700);print('hors ligne (copie)',Av());pg.evaluate("caches.delete('alpes-bera')");pg.reload();pg.wait_for_timeout(1700);print('panne sans copie',Av());pg.click('#fb');pg.click('#pm >> text=Risque');pg.wait_for_timeout(500);print(pg.inner_text('#gdb section >> nth=0').replace(chr(10),' / '));pg.click('#gdx');M['ava']='ete';pg.reload();pg.wait_for_timeout(1500);print('ete',Av());M['ava']='';pg.reload();pg.wait_for_timeout(1700);print('revenu',Av())
  R1=lambda:[x.replace(chr(10),' : ') for x in pg.locator('#pm button').all_inner_texts()]
  pg.click('#fb');print('menu',R1(),pg.inner_text('#prt'),pg.is_visible('#prb'));shot('c');pg.click('[data-r=vit]');print(pg.inner_text('#prt'),pg.is_visible('#pv'),pg.is_visible('#ac'),pg.is_visible('#fo'));shot('d');pg.click('#prb');print(pg.inner_text('#prt'),pg.is_visible('#pm'))
  pg.click('[data-r=sav]');shot('e');pg.fill('#fo input[type=text]','Test');pg.click('#fo >> text=Créer');pg.click('#fo [aria-label="Ouvrir Test"]');pg.click('#prb');print('retour depuis un dossier',pg.inner_text('#prt'),pg.is_visible('#pm'))
  pg.click('[data-r=reg]');pg.uncheck('#bk');pg.click('#cb');pg.wait_for_timeout(200);print('masque',Av());pg.click('#fb');pg.click('[data-r=reg]');pg.check('#bk');pg.click('#fb');print('re-toucher Profil',pg.inner_text('#prt'));pg.click('#cb');pg.wait_for_timeout(800);print('remis',Av())
  pg.click('#rt');pg.click('#mk');print('+ > liste',pg.inner_text('#prt'),pg.is_visible('#fo'));pg.click('#fb');pg.click('#in');pg.wait_for_timeout(500);pg.click('[data-w=alpi]');pg.click('#wo');pg.wait_for_timeout(300);pg.click('#fb');print('connecte',R1()[0]);pg.click('[data-r=act]');print(pg.is_visible('[data-p=ski]'));pg.click('#cb');pg.evaluate("document.querySelector('[data-k=alpi]').click()");pg.wait_for_timeout(5500);shot('f');pg.click('#fb');pg.click('[data-r=reg]');print('supprimer compte',pg.is_visible('#rm'))
  print('errors',er);b.close()
