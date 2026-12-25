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

  X=lambda:(pg.inner_text('#si')+' / '+pg.inner_text('#sk'))
  VV=lambda:(pg.locator('#vs option:checked').inner_text(),[pg.locator(f'#v{i} input').input_value() for i in range(3) if pg.is_visible(f'#v{i}')],pg.is_visible('#vr'))
  imp(mk('Goûter','Alpinisme'));pg.click('#io');pg.wait_for_timeout(700);print('base',X());pg.wait_for_timeout(5000);shot('a');pg.click('.lk');pg.wait_for_timeout(300);print(VV());shot('b')
  pg.click('#v1 button >> nth=1');pg.click('#v1 button >> nth=1');pg.click('#v0 button >> nth=0');pg.fill('#v2 input','750');pg.keyboard.press('Enter');pg.wait_for_timeout(200);print(VV(),pg.inner_text('#v1 small'));shot('c')
  pg.fill('#v0 input','4,2');pg.keyboard.press('Enter');print('virgule',VV());pg.fill('#v0 input','abc');pg.keyboard.press('Enter');print('invalide',VV());pg.fill('#v1 input','99999');pg.keyboard.press('Enter');print('borne',VV());pg.fill('#v1 input','400');pg.keyboard.press('Enter')
  pg.select_option('#vs','route');pg.wait_for_timeout(100);print(VV(),pg.is_visible('#vn'));pg.reload();pg.wait_for_timeout(800);pg.click('#fb');pg.click('#fo >> text=/^Itinéraires/');pg.click('#fo >> text=Goûter');pg.wait_for_timeout(500);print('apres recharge',X());pg.click('#se');pg.wait_for_timeout(500);print('edition',pg.inner_text('#hy'));pg.click('#rx')
  DB=lambda:pg.evaluate("JSON.parse(localStorage.zD||'{}').prefs")
  pg.click('#fb');pg.click('#in');pg.wait_for_timeout(500);pg.click('[data-w=alpi]');pg.click('#wo');pg.wait_for_timeout(300);print('compte',DB());pg.click('#fb');pg.select_option('#vs','alpi');print(VV());pg.click('#v1 button >> nth=1');pg.click('[data-p=ski]');pg.wait_for_timeout(1000);print('sync',DB(),VV())
  pg.evaluate("(()=>{localStorage.removeItem('alpes.vitesses');const d=JSON.parse(localStorage.zD);d.prefs.profil.pace.ski=[5,700,3000];d.prefs.profil.pace.route=['x',1];localStorage.zD=JSON.stringify(d)})()");pg.reload();pg.wait_for_timeout(900);pg.click('#fb');pg.select_option('#vs','ski');print('autre appareil',VV());pg.select_option('#vs','route');print('donnee invalide ignoree',VV());pg.select_option('#vs','ski');pg.click('#vr');pg.wait_for_timeout(900);print('retour base',VV(),DB())
  print('errors',er);b.close()
