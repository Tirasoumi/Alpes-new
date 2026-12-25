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
def rt(r):
  u=r.request.url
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
  pg.click('#rt');pg.wait_for_timeout(200);print('menu',pg.inner_text('#menu').replace(chr(10),' | '));pg.click('#mn');pg.wait_for_timeout(150);print('etape1',pg.inner_text('#rt1'),pg.is_enabled('#rn'));shot('a')
  pg.click('[data-a=route]');pg.click('[data-g=court]');pg.click('#rn');pg.wait_for_timeout(100);print('etape2',pg.inner_text('#rt1'));pg.fill('#gn','Tour du lac');pg.select_option('#gf','+');pg.fill('#gz','Vélo');shot('b');pg.mouse.click(90,250);pg.click('#rb');print('retour',pg.is_visible('#rg'));pg.click('#rn');print('nom garde',pg.input_value('#gn'),pg.input_value('#gz'));pg.click('#rn');pg.wait_for_timeout(200)
  print('edition',pg.inner_text('#re').replace(chr(10),' / '),W());M['sale']=(2,)
  pg.mouse.click(80,300);pg.wait_for_timeout(100);print(W());pg.mouse.click(250,350);pg.wait_for_timeout(6000);S('route propre: alternative choisie');print(dict(C),Msg() if 0 else pg.inner_text('#msg'),M['q']['locations'][0]);
  M['sale']=(2,3);pg.mouse.click(300,480);pg.wait_for_timeout(7000);S('repli voiture');print('auto',C['auto'],'msg',pg.inner_text('#msg'),W());shot('c')
  pg.locator('.wp.step').click();pg.wait_for_timeout(150);print('bulle',pg.inner_text('#bub'));shot('d');pg.mouse.click(60,560);pg.wait_for_timeout(100);print('bulle fermee',pg.is_visible('#bub'),len(W()));pg.locator('.wp.step').click();pg.click('#bub button');pg.wait_for_timeout(5000);print('supprime',W());pg.click('#ru');pg.wait_for_timeout(3000);print('annule',W())
  pg.locator('.wp.first').click();print(pg.inner_text('#bub'));pg.click('#bub button');pg.wait_for_timeout(1500);print('nouveau depart',W())
  M['sale']=(2,3,5);pg.locator('.wp.last').click();pg.click('#bub button');pg.mouse.click(260,250);pg.wait_for_timeout(7000);print('rien de propre:',pg.inner_text('#msg'))
  pg.reload();pg.wait_for_timeout(1200);print('recharge en edition',pg.is_visible('#route'),W(),pg.inner_text('#re').replace(chr(10),' / '),pg.inner_text('#msg'))
  pg.click('#re');pg.wait_for_timeout(100);shot('e');pg.click('[data-a=gravel]');pg.click('[data-g=plat]');pg.fill('#gn','Tour 2');pg.click('#rn');pg.wait_for_timeout(5000);print('reglages',pg.inner_text('#re').replace(chr(10),' / '));pg.click('#re');pg.fill('#gn','zzz');pg.click('#rq');print('reglages annules',pg.inner_text('#re1'))
  pg.click('#rs');pg.wait_for_timeout(300);print('enregistre',Rt(),pg.is_visible('#route'),pg.inner_text('#msg'));shot('f')
  pg.reload();pg.wait_for_timeout(800);print('apres',pg.is_visible('#route'))
  def new(a='gravel'):pg.click('#rt');pg.click('#mn');pg.click(f'[data-a={a}]');pg.click('#rn');pg.click('#rn');pg.wait_for_timeout(100)
  new();print('dossier propose, vide:',W());pg.mouse.click(90,300);pg.mouse.click(250,380);pg.wait_for_timeout(3000);pg.click('#rx');pg.wait_for_timeout(200);print('abandon',pg.inner_text('#msg').replace(chr(10),' | '),pg.locator('.wp').count(),pg.locator('.leaflet-overlay-pane path').count());pg.click('#msg button');pg.wait_for_timeout(300);print('abandon annule',W());pg.click('#rx');pg.wait_for_timeout(7500);print('msg',pg.is_visible('#msg'));pg.click('#rt');pg.wait_for_timeout(100);print('menu',pg.inner_text('#menu').replace(chr(10),' | '));pg.mouse.click(60,300)
  print(pg.evaluate("JSON.parse(localStorage['alpes.route']).wps.length"));pg.reload();pg.wait_for_timeout(700);print('brouillon apres recharge',pg.is_visible('#route'),pg.locator('.wp').count())
  new();pg.mouse.click(90,300);pg.click('#rx');pg.wait_for_timeout(100);print('un point: ',pg.is_visible('#msg'))
  pg.click('#rt');pg.click('#mk');pg.wait_for_timeout(200);pg.click('#fo >> text=Tour 2');pg.wait_for_timeout(900);print('fiche',pg.input_value('#sn'));pg.click('#se');pg.wait_for_timeout(900);print('modif',W(),pg.inner_text('#re').replace(chr(10),' / '));pg.locator('.wp.last').click();pg.click('#bub button');pg.wait_for_timeout(400);pg.click('#rx');pg.wait_for_timeout(200);print(pg.inner_text('#msg').replace(chr(10),' | '),Rt())
  new('rando');pg.click('[data-m=free]');pg.mouse.move(80,300);pg.mouse.down();pg.mouse.move(200,360,steps=8);pg.mouse.move(280,300,steps=8);pg.mouse.up();pg.wait_for_timeout(800);S('main levee');pg.click('[data-m=snap]');pg.click('#td');pg.wait_for_timeout(6000);pg.mouse.click(200,560);pg.wait_for_timeout(5000);shot('g');print('3D',S('3D'))
  w=pg.evaluate("1");pg.click('#ru');pg.wait_for_timeout(300);pg.click('#rs');pg.wait_for_timeout(300);print(Rt());pg.click('#td')
  print('errors',er);b.close()
