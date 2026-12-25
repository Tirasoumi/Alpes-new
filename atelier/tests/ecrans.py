from playwright.sync_api import sync_playwright
import re,io,json,collections,math
from PIL import Image
C=collections.Counter();M={'r':'ok'}
v=1500+32768;b_=io.BytesIO()
im=Image.new('RGB',(256,256))
for x in range(256):
  h=32768+1500+x
  for y in range(256):im.putpixel((x,y),(h//256,h%256,0))
im.save(b_,'PNG')
H={'access-control-allow-origin':'*'}
LX=[('place','Le Village',45.8905,6.8605,{'class':'hamlet'}),('mountain_peak',"Col de l'Essai",45.91,6.9,{'class':'saddle','ele':2345}),('poi','refuge du Milieu',45.9003,6.8802,{'class':'lodging','subclass':'alpine_hut'}),('mountain_peak','Pointe Loin',45.95,6.95,{'class':'peak','ele':3000}),
 ('place','Départville',45.921,6.8405,{'class':'village'}),('water_name','Lac Vert',45.921,6.871,{'class':'lake'}),('mountain_peak','Pic Final',45.9221,6.9001,{'class':'peak','ele':2801,'name:fr':'Pic du Bout'})]

MOCK="""
window.__log=[];(()=>{const D=JSON.parse(localStorage.getItem('zD')||'{"points":{},"routes":{},"folders":{},"prefs":{}}');const W={};let on;const emit=k=>{localStorage.setItem('zD',JSON.stringify(D));W[k]&&W[k](Object.entries(D[k]||{}).map(([id,v])=>({...v,id})))};
window.Cloud={init:(c,f)=>{on=f;setTimeout(()=>f(localStorage.getItem('zU')?{uid:'u',email:'a@b.fr'}:null),50)},login:async()=>{localStorage.setItem('zU','1');on({uid:'u',email:'a@b.fr'})},
watch:(k,n)=>{W[k]=n;setTimeout(()=>emit(k),50);return()=>{delete W[k]}},put:async(k,{id,...v})=>{if(JSON.stringify(v).includes('undefined'))throw 0;(D[k]||={})[id]=v;emit(k)},del:async(k,id)=>{delete D[k][id];emit(k)},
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

import struct,zlib,math
def mkcog(spp,bits):
  # deux niveaux suffisent mal : cinq niveaux, blocs 512, dégradé avec bande sombre
  L=[10980,5490,2745,1373,687];body=b'';ifds=[];off=8
  out=bytearray(65536);hdr=8;pos=65536;data=b''
  for w in L:
    n=math.ceil(w/512);dt='<u2' if bits==16 else 'u1'
    bl=np.zeros((512,512,spp),dt);bl[:]=6000 if bits==16 else 255;bl[200:260]=500 if bits==16 else 60
    df=bl.copy();df[:,1:]=bl[:,1:]-bl[:,:-1];z=zlib.compress(df.tobytes());at=pos;pos+=len(z);data+=z;ifds.append((w,n*n,at,len(z)))
  struct.pack_into('<2sHI',out,0,b'II',42,8);p=8;q=2000
  for i,(w,n,at,ln) in enumerate(ifds):
    T=[(256,3,1,w),(257,3,1,w),(258,3,1,bits),(277,3,1,spp),(317,3,1,2),(322,3,1,512)]
    if n>1:
      struct.pack_into(f'<{n}I',out,q,*[at]*n);T.append((324,4,n,q));q+=4*n;struct.pack_into(f'<{n}I',out,q,*[ln]*n);T.append((325,4,n,q));q+=4*n
    else:T+=[(324,4,1,at),(325,4,1,ln)]
    struct.pack_into('<H',out,p,len(T))
    for k,t in enumerate(T):
      struct.pack_into('<HHI',out,p+2+k*12,*t[:3]);struct.pack_into('<H' if t[1]==3 else '<I',out,p+10+k*12,t[3])
    e=p+2+len(T)*12;nx=e+4 if i<4 else 0;struct.pack_into('<I',out,e,nx);p=nx
  assert q<65536
  return bytes(out)+data
COG={'v':mkcog(3,8),'g':mkcog(1,16)}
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
  if 'element84' in u:
    C['stac']+=1
    if M.get('s2')=='down':return r.abort()
    ft=lambda d,c,k:{'id':f'S2_31TGL_{d}_0_L2A','properties':{'eo:cloud_cover':c,'datetime':DD(-k)+'T10:30:00Z','proj:epsg':32631},'assets':{'visual':{'href':f'https://cog.test/{d}/v.tif','proj:transform':[10,0,699960,0,-10,5100000]},'green':{'href':f'https://cog.test/{d}/g.tif'}}}
    return r.fulfill(json={'features':[ft('A',4,12),ft('B',60,3),ft('C',30,8)]},headers=H)
  if 'cog.test' in u:
    C['cog']+=1;d=COG[u[-5]];a,b=map(int,r.request.headers['range'][6:].split('-'))
    return r.fulfill(status=206,body=d[a:b+1],headers=H)
  if 'wms-r' in u:
    C['bil']+=1;return r.fulfill(body=(np.zeros((256,256),'f4')+2500).tobytes(),headers=H)
  if 'LIDAR' in u or 'swissalti' in u:
    C['lidar']+=1;return r.fulfill(body=sol(u,(180,180,180)),content_type='image/png',headers=H)
  if 'wfs' in u:
    C['wfs']+=1
    if M.get('wfs')=='down':return r.abort()
    F=lambda i,n,c,p=False:{'type':'Feature','geometry':{'type':'LineString','coordinates':c},'properties':{'cleabs':i,'nom_de_la_trace':n,'passage_delicat':p}}
    A="Col de l'Essai depuis Village";a,b,c_=[6.86,45.89],[6.88,45.90],[6.90,45.91]
    f=[F('1',A,[a,b]),F('2',A,[c_,b],True)]
    if 'CQL' not in u:f+=[F('3','Pointe Voisine depuis Village',[a,b]),F('4','Pointe Voisine depuis Village',[b,[6.88,45.93]])]
    else:C['cql']+=1
    return r.fulfill(json={'type':'FeatureCollection','features':f},headers=H)
  if 'MapServer/identify' in u:return r.fulfill(json={'results':[]},headers=H)
  if 'overpass' in u:
    from urllib.parse import unquote_plus
    q=unquote_plus(r.request.post_data or u);C['ovp']+=1
    if M.get('ovp')=='down':return r.fulfill(status=504,body='x',headers=H)
    if 'winter_sports' in q:return r.fulfill(json={'elements':[{'type':'way','id':1,'bounds':{'minlat':45.88,'minlon':6.84,'maxlat':45.94,'maxlon':6.92},'tags':{'name':'Domaine skiable de La Testaz','website':'www.testaz.com'}},{'type':'way','id':2,'bounds':{'minlat':45.98,'minlon':7.0,'maxlat':46.0,'maxlon':7.02},'tags':{'name':'Petite Station'}},{'type':'node','id':3,'lat':45.7,'lon':6.6,'tags':{'name':"Espace nordique du Col"}}]},headers=H)
    B=list(map(float,re.search(r'\(([\d.,]+)\)',q).group(1).split(',')));g=lambda *P:[{'lat':a,'lon':b} for a,b in P]
    W=lambda i,t,*P:{'type':'way','id':i,'tags':t,'geometry':g(*P)}
    E=[W(10,{'aerialway':'gondola','name':'Télécabine du Milieu','aerialway:occupancy':'10','aerialway:duration':'7:30','aerialway:capacity':'2400'},(45.905,6.865),(45.915,6.885)),W(11,{'aerialway':'chair_lift','name':'Les Crêtes','aerialway:occupancy':'6'},(45.900,6.880),(45.912,6.882)),
     W(12,{'aerialway':'platter','name':'Le Petit Ours'},(45.898,6.872),(45.903,6.874)),W(13,{'aerialway':'magic_carpet'},(45.8995,6.866),(45.9005,6.867)),W(14,{'aerialway':'cable_car','name':'Grande Aiguille'},(45.893,6.862),(45.897,6.89)),W(15,{'railway':'funicular','name':'Funi'},(45.91,6.868),(45.915,6.866)),W(16,{'aerialway':'rope_tow','name':'Baby'},(45.9075,6.888),(45.9085,6.889)),W(17,{'aerialway':'mixed_lift','name':'Combi'},(45.902,6.888),(45.899,6.893)),
     W(20,{'piste:type':'downhill','piste:difficulty':'intermediate','name':'La Combe','piste:grooming':'classic'},(45.914,6.884),(45.911,6.880),(45.909,6.874)),W(21,{'piste:type':'downhill','piste:difficulty':'intermediate','name':'La Combe'},(45.909,6.874),(45.907,6.870)),W(22,{'piste:type':'downhill','piste:difficulty':'advanced'},(45.912,6.8825),(45.906,6.884),(45.902,6.883)),W(23,{'piste:type':'downhill','piste:difficulty':'easy','piste:ref':'12'},(45.911,6.882),(45.9055,6.876),(45.900,6.878)),
     W(24,{'piste:type':'downhill','piste:difficulty':'novice','name':'Zone débutants','area':'yes'},(45.899,6.865),(45.901,6.865),(45.901,6.869),(45.899,6.869),(45.899,6.865)),{'type':'relation','id':30,'tags':{'type':'route','route':'piste','piste:type':'downhill','name':'Mur noir','piste:difficulty':'advanced'},'members':[{'type':'way','ref':22,'role':''}]}]
    return r.fulfill(json={'elements':[e for e in E if e['type']=='relation' or any(B[0]<=p['lat']<=B[2] and B[1]<=p['lon']<=B[3] for p in e['geometry'])]},headers=H)
  if 'waymarkedtrails.org/api' in u:
    C['wmt']+=1;m=lambda p:[p[0]*111319.49,math.log(math.tan(math.pi/4+math.radians(p[1])/2))*6378137]
    if 'by_area' in u:return r.fulfill(json={'results':[{'id':7,'name':'Tour du Test','group':'LOC','ref':'TT'},{'id':8,'group':'AL2'},{'id':9,'name':'Grand Sentier','ref':'GR 99','group':'NAT','itinerary':['Paris','Rome']}]},headers=H)
    P=[m([6.84,45.92]),m([6.87,45.92]),m([6.90,45.922])]
    if 'segments' in u:return r.fulfill(json={'type':'FeatureCollection','features':[{'type':'Feature','id':i,'geometry':{'type':'MultiLineString','coordinates':[P]},'properties':{}} for i in (7,8,9)]},headers=H)
    i=int(u.split('/')[-1]);C['det%d'%i]+=1
    return r.fulfill(json={'id':i,'url':'https://exemple.fr/tour','operator':'Club du Test','subroutes':{'1':{'itinerary':['Paris','Lyon']},'2':{'itinerary':['Lyon','Rome']}} if i==9 else {},'tags':{7:{'osmc:symbol':'red:white:red_bar:7:black','from':'Départville','to':'Pic du Bout','description':'Un sentier en balcon, face aux glaciers, avec un long passage en forêt.','wikipedia':'fr:Tour du Test'},8:{},9:{'sac_scale':'demanding_mountain_hiking'}}[i],'route':{'length':4660,'main':[{'route_type':'linear','ways':[{'geometry':{'type':'LineString','coordinates':P[:2]}},{'geometry':{'type':'LineString','coordinates':P[1:]}}]}],'appendices':[]}},headers=H)
  if 'wikipedia.org' in u:return r.fulfill(json={'type':'standard','extract':'Le Tour du Test est un itinéraire de randonnée. '*9,'content_urls':{'mobile':{'page':'https://fr.m.wikipedia.org/wiki/Tour_du_Test'}}},headers=H)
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
    if not re.search(r'p/(\d+)/(\d+)/(\d+)',u):return r.fulfill(body=b'',headers=H)
    import mapbox_vector_tile as mv
    z,x,y=map(int,re.search(r'p/(\d+)/(\d+)/(\d+)',u).groups());L={'mountain_peak':[],'poi':[],'place':[],'water_name':[]};C['vt%d'%z]+=1
    for l,n,la,lo,t in LX:
      X=(lo+180)/360*2**z;Y=(.5-math.asinh(math.tan(math.radians(la)))/(2*math.pi))*2**z
      if int(X)==x and int(Y)==y:L[l].append({'geometry':f'POINT({int((X-x)*4096)} {4096-int((Y-y)*4096)})','properties':{'name':n,**t}})
    return r.fulfill(body=mv.encode([{'name':k,'features':v} for k,v in L.items()]),content_type='application/x-protobuf',headers=H)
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
rt53=rt
def rt52(r):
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
  if 'element84' in u:
    C['stac']+=1
    if M.get('s2')=='down':return r.abort()
    ft=lambda d,c,k:{'id':f'S2_31TGL_{d}_0_L2A','properties':{'eo:cloud_cover':c,'datetime':DD(-k)+'T10:30:00Z','proj:epsg':32631},'assets':{'visual':{'href':f'https://cog.test/{d}/v.tif','proj:transform':[10,0,699960,0,-10,5100000]},'green':{'href':f'https://cog.test/{d}/g.tif'}}}
    return r.fulfill(json={'features':[ft('A',4,12),ft('B',60,3),ft('C',30,8)]},headers=H)
  if 'cog.test' in u:
    C['cog']+=1;d=COG[u[-5]];a,b=map(int,r.request.headers['range'][6:].split('-'))
    return r.fulfill(status=206,body=d[a:b+1],headers=H)
  if 'wms-r' in u:
    C['bil']+=1;return r.fulfill(body=(np.zeros((256,256),'f4')+2500).tobytes(),headers=H)
  if 'LIDAR' in u or 'swissalti' in u:
    C['lidar']+=1;return r.fulfill(body=sol(u,(180,180,180)),content_type='image/png',headers=H)
  if 'wfs' in u:
    C['wfs']+=1
    if M.get('wfs')=='down':return r.abort()
    F=lambda i,n,c,p=False:{'type':'Feature','geometry':{'type':'LineString','coordinates':c},'properties':{'cleabs':i,'nom_de_la_trace':n,'passage_delicat':p}}
    A="Col de l'Essai depuis Village";a,b,c_=[6.86,45.89],[6.88,45.90],[6.90,45.91]
    f=[F('1',A,[a,b]),F('2',A,[c_,b],True)]
    if 'CQL' not in u:f+=[F('3','Pointe Voisine depuis Village',[a,b]),F('4','Pointe Voisine depuis Village',[b,[6.88,45.93]])]
    else:C['cql']+=1
    return r.fulfill(json={'type':'FeatureCollection','features':f},headers=H)
  if 'MapServer/identify' in u:return r.fulfill(json={'results':[]},headers=H)
  if 'overpass' in u:
    from urllib.parse import unquote_plus
    q=unquote_plus(r.request.post_data or u);C['ovp']+=1
    if M.get('ovp')=='down':return r.fulfill(status=504,body='x',headers=H)
    if 'winter_sports' in q:return r.fulfill(json={'elements':[{'type':'way','id':1,'bounds':{'minlat':45.88,'minlon':6.84,'maxlat':45.94,'maxlon':6.92},'tags':{'name':'Domaine skiable de La Testaz','website':'www.testaz.com'}},{'type':'way','id':2,'bounds':{'minlat':45.98,'minlon':7.0,'maxlat':46.0,'maxlon':7.02},'tags':{'name':'Petite Station'}},{'type':'node','id':3,'lat':45.7,'lon':6.6,'tags':{'name':"Espace nordique du Col"}}]},headers=H)
    B=list(map(float,re.search(r'\(([\d.,]+)\)',q).group(1).split(',')));g=lambda *P:[{'lat':a,'lon':b} for a,b in P]
    W=lambda i,t,*P:{'type':'way','id':i,'tags':t,'geometry':g(*P)}
    E=[W(10,{'aerialway':'gondola','name':'Télécabine du Milieu','aerialway:occupancy':'10','aerialway:duration':'7:30','aerialway:capacity':'2400'},(45.905,6.865),(45.915,6.885)),W(11,{'aerialway':'chair_lift','name':'Les Crêtes','aerialway:occupancy':'6'},(45.900,6.880),(45.912,6.882)),
     W(12,{'aerialway':'platter','name':'Le Petit Ours'},(45.898,6.872),(45.903,6.874)),W(13,{'aerialway':'magic_carpet'},(45.8995,6.866),(45.9005,6.867)),W(14,{'aerialway':'cable_car','name':'Grande Aiguille'},(45.893,6.862),(45.897,6.89)),W(15,{'railway':'funicular','name':'Funi'},(45.91,6.868),(45.915,6.866)),W(16,{'aerialway':'rope_tow','name':'Baby'},(45.9075,6.888),(45.9085,6.889)),W(17,{'aerialway':'mixed_lift','name':'Combi'},(45.902,6.888),(45.899,6.893)),
     W(20,{'piste:type':'downhill','piste:difficulty':'intermediate','name':'La Combe','piste:grooming':'classic'},(45.914,6.884),(45.911,6.880),(45.909,6.874)),W(21,{'piste:type':'downhill','piste:difficulty':'intermediate','name':'La Combe'},(45.909,6.874),(45.907,6.870)),W(22,{'piste:type':'downhill','piste:difficulty':'advanced'},(45.912,6.8825),(45.906,6.884),(45.902,6.883)),W(23,{'piste:type':'downhill','piste:difficulty':'easy','piste:ref':'12'},(45.911,6.882),(45.9055,6.876),(45.900,6.878)),
     W(24,{'piste:type':'downhill','piste:difficulty':'novice','name':'Zone débutants','area':'yes'},(45.899,6.865),(45.901,6.865),(45.901,6.869),(45.899,6.869),(45.899,6.865)),{'type':'relation','id':30,'tags':{'type':'route','route':'piste','piste:type':'downhill','name':'Mur noir','piste:difficulty':'advanced'},'members':[{'type':'way','ref':22,'role':''}]}]
    return r.fulfill(json={'elements':[e for e in E if e['type']=='relation' or any(B[0]<=p['lat']<=B[2] and B[1]<=p['lon']<=B[3] for p in e['geometry'])]},headers=H)
  if 'waymarkedtrails.org/api' in u:
    C['wmt']+=1;m=lambda p:[p[0]*111319.49,math.log(math.tan(math.pi/4+math.radians(p[1])/2))*6378137]
    if 'by_area' in u:return r.fulfill(json={'results':[{'id':7,'name':'Tour du Test','group':'LOC','ref':'TT'},{'id':8,'group':'AL2'},{'id':9,'name':'Grand Sentier','ref':'GR 99','group':'NAT','itinerary':['Paris','Rome']}]},headers=H)
    P=[m([6.84,45.92]),m([6.87,45.92]),m([6.90,45.922])]
    if 'segments' in u:return r.fulfill(json={'type':'FeatureCollection','features':[{'type':'Feature','id':i,'geometry':{'type':'MultiLineString','coordinates':[P]},'properties':{}} for i in (7,8,9)]},headers=H)
    i=int(u.split('/')[-1]);C['det%d'%i]+=1
    return r.fulfill(json={'id':i,'url':'https://exemple.fr/tour','operator':'Club du Test','subroutes':{'1':{'itinerary':['Paris','Lyon']},'2':{'itinerary':['Lyon','Rome']}} if i==9 else {},'tags':{7:{'osmc:symbol':'red:white:red_bar:7:black','from':'Départville','to':'Pic du Bout','description':'Un sentier en balcon, face aux glaciers, avec un long passage en forêt.','wikipedia':'fr:Tour du Test'},8:{},9:{'sac_scale':'demanding_mountain_hiking'}}[i],'route':{'length':4660,'main':[{'route_type':'linear','ways':[{'geometry':{'type':'LineString','coordinates':P[:2]}},{'geometry':{'type':'LineString','coordinates':P[1:]}}]}],'appendices':[]}},headers=H)
  if 'wikipedia.org' in u:return r.fulfill(json={'type':'standard','extract':'Le Tour du Test est un itinéraire de randonnée. '*9,'content_urls':{'mobile':{'page':'https://fr.m.wikipedia.org/wiki/Tour_du_Test'}}},headers=H)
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
    if not re.search(r'p/(\d+)/(\d+)/(\d+)',u):return r.fulfill(body=b'',headers=H)
    import mapbox_vector_tile as mv
    z,x,y=map(int,re.search(r'p/(\d+)/(\d+)/(\d+)',u).groups());L={'mountain_peak':[],'poi':[],'place':[],'water_name':[]};C['vt%d'%z]+=1
    for l,n,la,lo,t in LX:
      X=(lo+180)/360*2**z;Y=(.5-math.asinh(math.tan(math.radians(la)))/(2*math.pi))*2**z
      if int(X)==x and int(Y)==y:L[l].append({'geometry':f'POINT({int((X-x)*4096)} {4096-int((Y-y)*4096)})','properties':{'name':n,**t}})
    return r.fulfill(body=mv.encode([{'name':k,'features':v} for k,v in L.items()]),content_type='application/x-protobuf',headers=H)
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
import random
RF=[]
random.seed(4)
def rf(i,n,t,la,lo,a,p,e=''):RF.append({'type':'Feature','id':i,'geometry':{'type':'Point','coordinates':[lo,la]},'properties':{'nom':n,'type':{'id':t,'valeur':{7:'cabane non gardée',9:"gîte d'étape",10:'refuge gardé'}[t],'icone':'x'},'id':i,'coord':{'alt':a},'etat':{'valeur':e},'places':{'nom':'Places','valeur':p},'lien':f'https://www.refuges.info/point/{i}/x/'}})
rf(1,'Refuge de Véran',7,45.905,6.878,1608,25,'Clés à récupérer');rf(2,'refuge des Cosmiques',10,45.905,6.884,2516,45);rf(3,'Gîte du Moulin',9,45.895,6.86,1040,12);rf(4,'Abri détruit',7,45.912,6.862,2360,0,'Détruite')
for i in range(200):rf(100+i,f'Lieu {i}',[7,7,7,9,10][i%5],45.6+random.random()*.8,6.5+random.random()*.9,1000+i*10,i%30,['','','','Fermé'][i%4] if i%5==4 else '')
FI={'type':'FeatureCollection','features':[{'type':'Feature','id':1,'geometry':{'type':'Point','coordinates':[6.878,45.905]},'properties':{'nom':'Refuge de Véran','type':{'id':7},'id':1,'coord':{'alt':1608},'etat':{'valeur':'Clés à récupérer'},'lien':'https://www.refuges.info/point/1/x/','date':{'creation':'2004-10-23 00:00:00+02','derniere_modif':'2025-06-09 19:10:30+02'},
 'info_comp':{'bois':{'nom':'Forêt à moins de 100m','valeur':'Oui'},'cheminee':{'nom':'Cheminée','valeur':'Oui'},'latrines':{'nom':'Latrines','valeur':'Non'},'manque_un_mur':{'nom':'Manque un mur','valeur':'Non'},'couvertures':{'nom':'Couvertures','valeur':'Inconnu'},'places':{'nom':'Places prévues pour dormir','nb':25,'valeur':25},'places_matelas':{'nom':'Places sur Matelas','nb':25,'valeur':25}},
 'proprio':{'nom':'Auprès de qui se renseigner / accessibilité','valeur':'CAF exemple\r\nContact : 06 12 34 56 78 ou +41 27 955 22 88\nSite officiel: https://refuge.exemple.fr/infos. Le 01-07-2023 12h.'},'acces':{'nom':'Accès','valeur':"Depuis le village, sentier jusqu'aux alpages.\r\n\r\n\r\n3h00 de marche."},'remarque':{'nom':'Remarque','valeur':'*Pas de local d\'hiver* : prévoir [url=https://a.fr]la clé[/url]. <b>x</b>'}}}]}
CO={str(i):{'id_point':1,'id_commentaire':i,'date_commentaire':f'202{i}-07-31 09:30:01+02','texte_commentaire':'***Fiche à jour***, avis numéro '+str(i)+' assez long pour passer sur deux lignes au moins.','auteur_commentaire':'Phiss',**({'photo-reduite':f'/photos_points/{i}-reduite.jpeg','photo-originale':f'/photos_points/{i}-originale.jpeg'} if i%2 else {})} for i in range(6)}
_rt=rt
def rt52(r):
  u=r.request.url
  if 'refuges.info' in u:
    C['ri']+=1
    if M.get('ri')=='down':return r.abort()
    if 'photos_points' in u:return r.fulfill(body=sol(u,(120,150,190)),content_type='image/png')
    if '/bbox' in u:
      b=[float(x) for x in re.search(r'bbox=([^&]+)',u)[1].split(',')];C['bbox']+=1;print('   demande',b)
      return r.fulfill(json={'features':[f for f in RF if b[0]<=f['geometry']['coordinates'][0]<b[2] and b[1]<=f['geometry']['coordinates'][1]<b[3]]},headers=H)
    if '/commentaires' in u:return r.fulfill(json=CO,headers=H)
    if 'id=2&' in u:
      f=json.loads(json.dumps(FI));q=f['features'][0]['properties'];q['etat']={'valeur':''};q['info_comp']={'eau':{'nom':'Eau gratuite en libre accès','valeur':'Oui'},'latrines':{'nom':'Latrines','valeur':'Oui'},'places':{'nom':"Capacité d'accueil",'valeur':45}}
      q['proprio']={'nom':'Propriétaires','valeur':'CAF exemple\r\nTéléphone du refuge : 04 50 00 00 00\r\nPortable hors gardiennage 06 00 00 00 00\r\nSite officiel: https://refugeexemple.ffcam.fr/\r\nRéservation hors gardiennage ici : https://refugeexemple.ffcam.fr/reservation-hg.html\r\nhttps://www.facebook.com/x'}
      q['remarque']={'nom':'Remarque','valeur':"Gardé de mi-juin à mi-septembre. Demi-pension, douche payante, couvertures. Pas de wifi. CB non acceptée. Les chiens sont interdits.\r\n\r\nHors période de gardiennage, un refuge d'hiver de 12 places est à disposition. Il y a un poêle, du bois et des couvertures. Pas de gaz, apporter sa vaisselle.\r\n\r\nTarif : 25 €."}
      return r.fulfill(json=f,headers=H)
    if 'id=1&' in u:return r.fulfill(json=FI,headers=H)
    return r.fulfill(json={'features':[]},headers=H)
  return _rt(r)


def rt(r):
  return (rt52 if 'refuges.info' in r.request.url else rt53)(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  pg=b.new_page(viewport={'width':390,'height':800},has_touch=True,accept_downloads=True);er=[];pg.on('pageerror',lambda e:er.append(str(e)))
  pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(600);0
  S=lambda l:print(l,'|',pg.inner_text('#st').replace('\n',' / '),'| br',C['br'])
  cdp=pg.context.new_cdp_session(pg)
  T=lambda k,*p:cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(p)]})
  P=lambda:json.loads(pg.evaluate("localStorage.getItem('alpes.points')||'[]'"))
  def lp(x,y,ms=800):T('touchStart',(x,y));pg.wait_for_timeout(ms);T('touchEnd');pg.wait_for_timeout(400)
  L=lambda k:len(json.loads(pg.evaluate("k=>localStorage.getItem('alpes.'+k)||'[]'",k)))
  R=lambda:pg.evaluate("""Object.values(JSON.parse(localStorage.getItem('zD')||'{"points":{},"routes":{},"folders":{},"prefs":{}}')).map(o=>Object.keys(o).length)""")
  Msg=lambda:pg.inner_text('#msg') if pg.is_visible('#msg') else ''

  shot=lambda n:pg.screenshot(path=f'/tmp/essais/{n}.png')
  Rt=lambda:pg.evaluate("Object.values(JSON.parse(localStorage.getItem('zD')).routes).map(r=>[r.name,r.act,r.but,r.dossier,r.km])")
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




  go=lambda a,b,z=13:(pg.evaluate(f"localStorage['alpes.view']='[{a},{b},{z}]'"),pg.reload(),pg.wait_for_timeout(2500))
  Nd=lambda:pg.inner_text('#nd').replace(chr(10),' ') if pg.is_visible('#nd') else '-'
  Rt=lambda:pg.evaluate("Object.values(JSON.parse(localStorage.getItem('zD')).routes).map(r=>[r.name,r.act,r.km,r.up,r.data.length,'known' in r])")
  tap=lambda a,b:(lambda q:(pg.mouse.click(q[0],q[1]),pg.wait_for_timeout(900)))(pg.evaluate("""([a,b])=>{const s=l=>{const x=Math.sin(l*Math.PI/180);return .5-Math.log((1+x)/(1-x))/(4*Math.PI)};const v=JSON.parse(localStorage['alpes.view']),n=256*2**v[2];return[195+(b-v[1])/360*n,innerHeight/2+(s(a)-s(v[0]))*n]}""",[a,b]))
  vu=lambda *i:[k for k in i if pg.is_visible('#'+k)];K=lambda:pg.inner_text('#kl').replace('\n',' / ') if pg.is_visible('#kl') else '-'
  Lb=lambda:pg.evaluate("[...document.querySelectorAll('.leaflet-marker-icon:is(.sst,.srm,.spi)')].map(e=>e.className.match(/sst|srm|spi/)[0]+':'+(e.querySelector('b')?.textContent||'-')).join(' | ')")

  import sys,traceback
  TH=sys.argv[1];OUT='/tmp/tour/'+TH;import os;os.makedirs(OUT,exist_ok=True);N=[0];LST=[]
  def ph(n):
    pg.wait_for_timeout(350);N[0]+=1;f=f'{OUT}/{N[0]:02d}-{n}.png';pg.screenshot(path=f);LST.append(f)
  def st(n,f):
    try:f()
    except Exception as e:print('ÉCHEC',n,str(e).split('\n')[0][:200])
  pg.set_default_timeout(4000)
  pg.evaluate(f"localStorage.setItem('alpes.theme','{TH}')");go(45.905,6.878,12);ph('accueil')
  def connexion():
    pg.click('#fb');ph('profil-hors');pg.click('#in');pg.wait_for_timeout(500);ph('activites');pg.click('[data-w=piste]');pg.click('[data-w=ski]');pg.click('[data-w=rando]');ph('activites-choix');pg.click('#wo');pg.wait_for_timeout(400);pg.click('#fb');ph('profil');pg.evaluate("document.querySelector('#prof').scrollTop=9999");ph('profil-bas')
  st('connexion',connexion)
  def reg():
    pg.click('#pm [data-r=reg]');ph('reglages');pg.click('#prb')
    for k in('act','vit','sav'):pg.click(f'#pm [data-r={k}]');ph(k);pg.click('#prb')
    pg.click('#cb')
  st('reglages',reg)
  on=lambda k:pg.evaluate(f"document.querySelector('[data-k={k}]').click()") if pg.get_attribute(f'[data-k={k}]','aria-pressed')!='true' else 0
  st('fonds',lambda:(pg.click('#op'),pg.wait_for_timeout(700),ph('fonds'),pg.click('#op')))
  st('pentes',lambda:(pg.click('#op'),pg.click('#sl'),pg.wait_for_timeout(500),ph('pentes'),pg.click('#op')))
  st('massifs',lambda:(pg.evaluate("document.querySelector('#mb').scrollIntoView({inline:'center'})"),pg.click('#mb'),pg.wait_for_timeout(500),ph('massifs'),pg.click('#mb'),pg.evaluate("document.querySelector('#sl').click()")))
  st('menu',lambda:(pg.click('#rt'),ph('menu'),pg.click('#mg'),ph('enregistrer'),pg.click('#gdx')))
  st('cherche',lambda:(pg.fill('#q','refuge'),pg.wait_for_timeout(1200),ph('recherche'),pg.click('#qx')))
  def ref():
    go(45.905,6.878,14);pg.evaluate("document.querySelector('#ri').scrollIntoView({inline:'center'})");pg.evaluate("document.querySelector('#ri').click()");pg.wait_for_timeout(1500);ph('refuges');tap(45.905,6.884);pg.wait_for_timeout(2500);ph('refuge');pg.evaluate("document.querySelector('#kl').scrollTop=380");ph('refuge2');pg.evaluate("document.querySelector('#kl').scrollTop=900");ph('refuge3');pg.click('#kl .cx');pg.evaluate("document.querySelector('#ri').click()")
  st('refuges',ref)
  def ski():
    go(45.905,6.878,10);on('piste');pg.wait_for_timeout(2000);ph('stations');go(45.906,6.877,14);on('piste');pg.wait_for_timeout(2500);ph('pistes');tap(45.9101,6.8752);pg.wait_for_timeout(1500);pg.focus('.pc');pg.keyboard.press('ArrowRight');ph('piste');pg.click('#kl .cx');pg.wait_for_timeout(300)
    go(45.906,6.877,14);pg.wait_for_timeout(1000);tap(45.9055,6.8809);pg.wait_for_timeout(1500);ph('remontee');pg.click('#kl .cx')
    pg.click('#td');pg.wait_for_timeout(9000);ph('3d-ski');pg.click('#td');pg.wait_for_timeout(800);pg.evaluate("document.querySelector('[data-k=piste]').click()") if pg.get_attribute('[data-k=piste]','aria-pressed')=='true' else 0
  st('ski',ski)
  def connus():
    go(45.905,6.88,13);pg.evaluate("document.querySelector('[data-k=ski]').click()");pg.wait_for_timeout(1500);tap(45.905,6.89);pg.wait_for_timeout(2500);ph('connu');pg.evaluate("document.querySelector('#sv').scrollTop=9999");ph('connu2');pg.click('#sy');pg.wait_for_timeout(600);ph('enregistre')
    tap(45.9065,6.893);pg.wait_for_timeout(1500);pg.click('#se');pg.wait_for_timeout(1500);ph('trace');pg.click('#re');ph('trace-reglage');pg.evaluate('window.retour()');pg.wait_for_timeout(300);ph('apres-rq');pg.evaluate("localStorage.removeItem('alpes.route')")
  st('connus',connus)
  def points():
    go(45.905,6.88,13);lp(150,420);ph('point');pg.fill('#pn','Bivouac');pg.click('#ps');pg.wait_for_timeout(500);ph('point-pose')
  st('points',points)
  st('import',lambda:(go(45.905,6.88,13),imp(mk('Tour du lac','hiking')),ph('import'),pg.click('#io'),pg.wait_for_timeout(1500),ph('importe')))
  def journal():
    go(45.905,6.88,13);pg.click('#fb');pg.locator('#pm button',has_text='Mes sauvegardes').click();pg.wait_for_timeout(400);ph('sauvegardes');pg.locator('#fo .seg button').nth(1).click();ph('sauvegardes-iti');pg.locator('#fo .pt1').first.click();pg.wait_for_timeout(1200);ph('fiche');pg.click('#jn');pg.locator('#gdb .et button',has_text='Bonnes').click();pg.locator('#gdb .tg button').nth(0).click();ph('sortie');pg.evaluate("document.querySelector('#gd').scrollTop=9999");ph('sortie2');pg.click('#gdb .bt');pg.wait_for_timeout(500);ph('fiche-sortie')
  st('journal',journal)
  def guides():
    go(45.905,6.88,13)
    for t in('Mes sorties','Risque d','Débuter','Comprendre'):
      pg.click('#fb');pg.locator('#pm button',has_text=t).click();pg.wait_for_timeout(1500);ph('guide-'+t[:5]);pg.evaluate("document.querySelector('#gd').scrollTop=700");ph('guide2-'+t[:5]);pg.click('#gdx');pg.wait_for_timeout(200);pg.click('#cb')
  st('guides',guides)
  def enr():
    pg.click('#rt');pg.click('#mg');pg.locator('#gdb .bt').click();pg.wait_for_timeout(1200);ph('enregistrement');pg.click('#ep');ph('pause')
  st('enr',enr)
  print('errors',er)
  from PIL import Image,ImageDraw
  for k in range(0,len(LST),8):
    im=Image.new('RGB',(4*300,2*640),'#888')
    for i,f in enumerate(LST[k:k+8]):
      a=Image.open(f).convert('RGB').resize((292,599));im.paste(a,(i%4*300+4,i//4*640+24));ImageDraw.Draw(im).text((i%4*300+6,i//4*640+6),os.path.basename(f),fill='white')
    im.save(f'{OUT}/planche{k//8}.png')
