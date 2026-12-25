# Europe complète : cartes et photos nationales, carte de secours, pentes calculées, bulletins d'avalanche hors de France
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');er=[];VU=[];KO=set()
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
SRV={'ign.es':(230,210,170),'kartverket':(200,225,200),'cuzk':(210,230,190),'lmi.is':(225,235,245),'wien.gv.at':(90,110,70),'geoportal.gov.pl':(80,100,60),'pdok':(100,120,80),'geoportail.lu':(95,115,75),'geodatenzentrum':(240,240,220),'hangneigung':(248,0,0)}
carte=lambda i,a,b,c,d,**k:{'type':'Feature','properties':{'id':i,**k},'geometry':sq(a,b,c,d)}
now=datetime.datetime.now(datetime.timezone.utc);iso=lambda h:(now+datetime.timedelta(hours=h)).isoformat()
bul=lambda i,R,nom:{'bulletins':[{'regions':[{'regionID':i}],'publicationTime':iso(-5),'validTime':{'startTime':iso(-4),'endTime':iso(8)},'dangerRatings':R,'source':{'provider':{'name':nom}}}]}
def rt2(r):
  u=r.request.url;VU.append(u)
  if any(k in u for k in KO):return r.abort()
  for k,c in SRV.items():
    if k in u:return r.fulfill(body=sol(u,c),content_type='image/png',headers=H)
  if 'micro-regions/' in u:
    k=u.split('/')[-1].split('_')[0];G={'AT-07':carte('AT-07-29',12,46.5,13,47.5),'GB':carte('GB-SCT-6',-6,56,-4,58),'FI':carte('FI-01',20,68,22,70),'ES-AR':carte('ES-AR-08',0,42,.8,43)}
    return r.fulfill(json={'type':'FeatureCollection','features':[G[k]] if k in G else []},headers=H)
  if 'micro-regions_names' in u:return r.fulfill(json={'AT-07-29':'Glocknergruppe Süd','GB-SCT-6':'Lochaber','FI-01':'Kilpisjärvi','ES-AR-08':'Maladeta'},headers=H)
  if 'eaws_bulletins' in u:
    D={'AT-07':bul('AT-07-29',[{'mainValue':'considerable','elevation':{'upperBound':'1800'}},{'mainValue':'high','elevation':{'lowerBound':'1800'}}],'LWD Tirol'),'GB':bul('GB-SCT-6',[{'mainValue':'low','elevation':{'lowerBound':'900','upperBound':'1200'}}],'SAIS'),'FI':bul('FI-01',None,'FMI')}
    for k,v in D.items():
      if u.endswith(f'-{k}.json'):return r.fulfill(json=v,headers=H)
    return r.fulfill(status=404,body='',headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",TH)
    def va(lat,lon,z,pays,f='topo',ms=1600):
      pg.evaluate("([v,p,f])=>{localStorage['alpes.view']=JSON.stringify(v);localStorage['alpes.pays']=JSON.stringify(p);localStorage['alpes.fonds']=JSON.stringify({fr:f,ch:f,it:f,es:f,eu:f})}",[[lat,lon,z],pays,f])
      VU.clear();pg.reload();pg.wait_for_timeout(700)
      if pg.is_visible('#wel'):pg.click('#wl')
      pg.wait_for_timeout(ms)
    info=lambda:pg.inner_text('#info');vu=lambda k:any(k in u for u in VU)
    # Chaque pays a sa carte ; OpenTopoMap n'est pas demandé pour rien
    for lat,lon,z,pays,f,k,nom in [(61.636,8.312,13,'no','topo','kartverket','Kartverket'),(49.8,15.5,13,'cz','topo','cuzk','ČÚZK'),(64.6,-18.5,13,'is','topo','lmi.is','LMI Islande'),(42.5,-.3,13,'es','topo','ign.es','IGN Espagne'),(28.27,-16.64,13,'ic','topo','ign.es','IGN Espagne'),
      (47.2,12.6,13,'at','sat','wien.gv.at','Photo basemap.at'),(52,19.5,13,'pl','sat','geoportal.gov.pl','Photo GUGiK'),(52.2,5.6,13,'nl','sat','pdok','Photo PDOK'),(49.75,6.1,13,'lu','sat','geoportail.lu','Photo geoportail.lu'),(49.8,15.5,13,'cz','sat','cuzk','Photo ČÚZK'),(42.5,-.3,13,'es','sat','ign.es','Photo aérienne IGN Espagne')]:
      if TH=='nuit' and pays!='no':continue
      va(lat,lon,z,[pays],f);egal(f'{pays} {f}',[info(),vu(k),vu('opentopomap') or vu('s2cloudless')],[nom,True,False])
    if TH=='jour':
      va(42.55,1.55,12,['es']);egal('Andorre',[info(),vu('opentopomap')],['OpenTopoMap',True])
      va(61.636,8.312,8,['no']);egal('de loin',[info(),vu('kartverket'),vu('opentopomap')],['OpenTopoMap',False,True])
      # Un serveur en panne : la carte suivante, puis celle de l'agence allemande ; ensuite on n'insiste plus
      KO.add('kartverket');va(61.636,8.312,13,['no']);egal('panne Norvège',vu('opentopomap'),True);egal('tuiles à l’écran',pg.evaluate("[...document.querySelectorAll('.leaflet-nat-pane img.leaflet-tile')].every(i=>i.naturalWidth)"),True)
      KO.add('opentopomap');va(61.636,8.312,13,['no'],ms=2600);egal('double panne',[vu('geodatenzentrum'),'BKG' in pg.inner_text('.leaflet-control-attribution')],[True,True])
      n=sum('kartverket' in u for u in VU);pg.evaluate("0");VU.clear();pg.mouse.move(200,300);pg.mouse.down();pg.mouse.move(200,700,steps=5);pg.mouse.up();pg.wait_for_timeout(1500);egal('serveur laissé de côté',[vu('kartverket'),vu('geodatenzentrum')],[False,True])
      va(61.636,8.312,17,['no'],ms=2600);egal('panne, de très près',[vu('geodatenzentrum'),pg.evaluate("[...document.querySelectorAll('.leaflet-nat-pane img.leaflet-tile')].some(i=>i.src.startsWith('blob:')&&i.naturalWidth===256)")],[True,True]);KO.clear()
      KO.add('wien');va(47.2,12.6,13,['at'],'sat');egal('photo en panne',[vu('s2cloudless'),vu('opentopomap')],[True,False]);KO.clear()
    # Pentes : officielles en Suisse, calculées en Autriche
    va(46.5,8,13,['fr','ch','at']);VU.clear();(pg.click('#op'),pg.click('#sl'),pg.click('#op'));pg.wait_for_timeout(900);egal('pentes suisses',[vu('hangneigung'),vu('terrarium')],[True,False]);egal('avertissement','calculées' in pg.inner_text('#msg'),True)
    va(47.2,12.6,13,['at']);VU.clear();(pg.click('#op'),pg.click('#sl'),pg.click('#op'));pg.wait_for_timeout(2500);egal('pentes autrichiennes',[vu('SLOPES'),vu('terrarium')],[False,True])
    egal('couleurs',pg.evaluate("(()=>{let n=0;const S=new Set();for(const t of document.querySelectorAll('.leaflet-slope-pane canvas.leaflet-tile')){if(t.width<256)continue;const d=t.getContext('2d').getImageData(0,0,256,256).data;for(let i=0;i<d.length;i+=4)if(d[i+3]===255)S.add([d[i],d[i+1],d[i+2]].join())}return[...S].every(c=>['203,135,186','248,0,0','248,111,33','241,231,11'].includes(c))&&S.size>1})()"),True);pg.screenshot(path=f'{OUT}/t84-{TH}-pentes.png')
    # Avalanche
    va(47.0,12.6,11,['at'],ms=2200);egal('risque Autriche',pg.inner_text('#av1').replace('\n',' '),'4 Risque fort · Glocknergruppe Süd');pg.click('#av1');pg.wait_for_timeout(700);egal('fiche',[('Données : LWD Tirol' in pg.inner_text('#gdb')),pg.get_attribute('#gdb a.bt','href')],[True,'https://avalanche.report']);pg.screenshot(path=f'{OUT}/t84-{TH}-avalanche.png')
    va(56.8,-5,11,['gb'],ms=2200);pg.click('#av1');pg.wait_for_timeout(700);egal('Écosse : rien d’inventé en bas','pas de niveau donné' in pg.get_attribute('#gdb svg.fig','aria-label'),True)
    va(69,20.9,11,['fi'],ms=2200);egal('Finlande, pas de pastille',pg.is_visible('#av1'),False);pg.click('#fb');pg.click('#pm button:has-text("avalanche")');pg.wait_for_timeout(900);egal('Finlande, bulletin sans niveau','Pas de niveau de risque pour Kilpisjärvi' in pg.inner_text('#gdb'),True)
    va(47.0,12.6,11,['fr'],ms=1500);egal('pays non choisi : rien',pg.is_visible('#av1'),False)
    c.close()
  b.close()
print('errors',er)
