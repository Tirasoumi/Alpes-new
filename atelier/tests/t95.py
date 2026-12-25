# Satellite d'hiver : de près, le relief laser de l'IGN précise l'image ; s'il ne répond pas, l'image reste affichée. En 3D, relief fin en hiver seulement
import os,sys,struct,math
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t38.py')).read().split('\nwith sync_playwright')[0])
N=collections.Counter();Q={'laser':'ok'}
def ravins(u): # versant raide, coupé de ravins de 25 m
  b=[float(v) for v in re.search(r'BBOX=([^&]+)',u.replace('%2C',',')).group(1).split(',')];X=b[0]+(np.arange(512)+.5)*(b[2]-b[0])/512;Y=b[3]-(np.arange(512)+.5)*(b[3]-b[1])/512
  return (2500+((Y-5767000)*.8)[:,None]%1500+4*np.sin(X/4)[None,:]).astype('<f4').tobytes()
def rt2(r):
  u=r.request.url
  if 'LIDAR-HD_MNT' in u:
    N['laser']+=1
    if Q['laser']!='ok':return r.abort()
    return r.fulfill(body=ravins(u),headers=H)
  return rt(r)
er=[]
def ok(n,c,v=''):
  print('ok  ' if c else 'NON ',n,v)
  if not c:er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def page(z,laser):
    Q['laser']=laser;N.clear();c=b.new_context(viewport={'width':390,'height':800},service_workers='block');pg=c.new_page();pg.on('pageerror',lambda e:er.append(str(e)))
    c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('http://localhost'),rt2)
    c.add_init_script("localStorage['alpes.fonds']='"+json.dumps({'fr':'recente','ch':'recente','it':'recente','es':'sat'})+"';localStorage['alpes.view']='[45.905,6.88,"+str(z)+"]'")
    pg.route('**/index.html',lambda r:r.fulfill(body=open(os.path.join(ICI,'../../index.html')).read().replace('new maplibregl.Map(','window.GL=new maplibregl.Map(',1),content_type='text/html'))
    pg.goto('http://127.0.0.1:8124/index.html');pg.wait_for_timeout(5000);return pg
  # Écart moyen entre points voisins : le dessin fin
  fin=lambda pg:pg.evaluate("(()=>{let s=0,n=0;for(const c of document.querySelectorAll('canvas.leaflet-tile')){if(c.width<2)continue;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,w=c.width;for(let y=0;y<c.height;y+=5)for(let x=0;x<w-4;x++){const i=(y*w+x)*4;s+=Math.abs(d[i]-d[i+12]);n++}}return n?s/n:-1})()")
  pg=page(12,'ok');ok('de loin : pas de relief laser',N['laser']==0,N['laser']);pg.context.close()
  pg=page(16,'non');a=fin(pg);t=pg.inner_text('#info');ok('laser en panne : image affichée',a>=0 and N['laser']>0 and t.startswith('Image'),(round(a,2),t));pg.context.close()
  pg=page(16,'ok');d=fin(pg);ok('de près : plus de dessin',d>a+.5,(round(a,2),round(d,2),N['laser']));pg.screenshot(path='/tmp/essais/t95.png')
  # En 3D : relief fin sous le satellite d'hiver seulement, échangé quand on change de fond
  fond=lambda k:pg.evaluate("k=>document.querySelector(`#ft [data-g=${k}]`).click()",k);maille=lambda:pg.evaluate("[GL.getSource('dem').tileSize,GL.getSource('dem').maxzoom,!!GL.getTerrain()]")
  pg.evaluate("document.querySelector('#td').click()");pg.wait_for_function("window.GL&&GL.getSource('dem')&&GL.isStyleLoaded()",timeout=30000);ok('3D en hiver : relief fin',maille()==[128,17,True],maille())
  fond('carte');pg.wait_for_timeout(1000);ok('3D, carte : relief léger',maille()==[256,15,True],maille())
  fond('hiver');pg.wait_for_timeout(1000);ok('retour à l’hiver',maille()==[128,17,True],maille());pg.context.close()
  b.close()
print('errors',er)
