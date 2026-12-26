# Vue 3D : une carte abandonnée avant d'être demandée (on change de fond ou de lieu très vite) ne doit pas bloquer les suivantes.
# Défaut de MapLibre 5.24.2, corrigé dans maplibre-gl.js ; trouvé par hasard.py. À refaire si on met MapLibre à jour
import os
from playwright.sync_api import sync_playwright
er=[]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  pg=b.new_page(viewport={'width':390,'height':400});pg.on('pageerror',lambda e:er.append(str(e)))
  pg.goto('http://localhost:8124/mentions.html');pg.add_script_tag(url='/maplibre-gl.js')
  R=pg.evaluate("""async()=>{const d=document.createElement('div');d.style.cssText='width:300px;height:300px';document.body.prepend(d);
   const m=new maplibregl.Map({container:d,center:[6.88,45.9],zoom:9,style:{version:8,sources:{f:{type:'raster',tiles:['http://localhost:8124/icon-192.png?{z}-{x}-{y}'],tileSize:256}},layers:[{id:'f',type:'raster',source:'f'}]}});
   await new Promise(r=>m.once('idle',r));const s=m.getSource('f'),t=n=>({tileID:{canonical:{url:()=>'http://localhost:8124/icon-192.png?'+n}},state:'loading',aborted:false,setExpiryData(){}}),vus=[];
   // La file est pleine, puis vingt cartes sont abandonnées aussitôt : elles restent dans la file, devant les trois dernières
   for(let i=0;i<16;i++)s.loadTile(t('avant'+i)).catch(()=>{});
   for(let i=0;i<20;i++){const a=t('abandonnee'+i);s.loadTile(a).catch(()=>{});a.aborted=true;s.abortTile(a)}
   const suite=[1,2,3].map(async n=>{await s.loadTile(t(n));vus.push(n)});await Promise.race([Promise.all(suite),new Promise(r=>setTimeout(r,4000))]);return vus.sort()}""")
  egal('les cartes suivantes arrivent',R,[1,2,3]);b.close()
print('errors',er)
