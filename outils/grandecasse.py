#!/usr/bin/env python3
"""Refait l'image de l'accueil du profil : la Grande Casse vue du nord-est, et le tracé de sa crête à l'écran.

  python3 outils/grandecasse.py     écrit grande-casse.webp et atelier/lib/grande-casse-crete.json

La crête : une hauteur dans l'image (390 sur 844) tous les 3 points, du bord gauche jusqu'au sommet compris.
La page y fait avancer le trait de la saison (atelier/page/41-saison.js). Ce qui est derrière la crête est bleui pour qu'elle ressorte.
Photos : IGN. Relief : Terrain Tiles (AWS). Demande Playwright et Pillow."""
import functools, http.server, io, json, os, threading
from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L, H, PAS = 390, 844, 3
SOMMET = [6.8268, 45.4051]
VUE = json.loads(os.environ.get('VUE', '[[6.839,45.4125],13.4,74,212]'))  # centre, zoom, inclinaison, cap
LOIN = 9.6  # km : la crête est plus près, tout ce qui est derrière est plus loin
IGN = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'
MNT = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
CARTE = """([ign,mnt,[centre,zoom,pitch,cap]])=>{const d=()=>({type:'raster-dem',tiles:[mnt],encoding:'terrarium',tileSize:256,maxzoom:14});
 window.map=new maplibregl.Map({container:'m',preserveDrawingBuffer:true,attributionControl:false,center:centre,zoom,pitch,bearing:cap,maxPitch:85,fadeDuration:0,style:{version:8,
  sources:{o:{type:'raster',tiles:[ign],tileSize:256,maxzoom:17},h:d(),r:d()},terrain:{source:'r',exaggeration:1.25},
  layers:[{id:'o',type:'raster',source:'o',paint:{'raster-saturation':-.45,'raster-contrast':.16}},
   {id:'h',type:'hillshade',source:'h',paint:{'hillshade-exaggeration':.22,'hillshade-shadow-color':'#03161e','hillshade-highlight-color':'#bfefff','hillshade-accent-color':'#052732','hillshade-illumination-direction':320}},
   {id:'c',type:'color-relief',source:'h',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],1500,'rgba(5,39,50,.6)',2700,'rgba(5,39,50,.2)',3400,'rgba(5,39,50,0)']}}],
  sky:{'sky-color':'#0a3345','horizon-color':'#2b7f9f','fog-color':'#0d4a61','fog-ground-blend':.12,'horizon-fog-blend':.6,'sky-horizon-blend':.8,'atmosphere-blend':0}}});
 map.on('idle',()=>window.pret=1)}"""
# Pour chaque colonne, le premier point en partant du haut qui est du bon côté de la crête
CRETE = """([pas,loin,sommet,H])=>{const cam=map.transform.getCameraLngLat(),pres=(x,y)=>{const q=map.unproject([x,y]);return Math.hypot((q.lng-cam.lng)*78200,(q.lat-cam.lat)*111200)<loin*1000};
 const fin=Math.round(map.project(sommet).x/pas)*pas,Y=[];for(let x=0;x<=fin;x+=pas){let a=40,b=H*.7;while(b-a>.5){const m=(a+b)/2;pres(x,m)?b=m:a=m}Y.push(b)}
 const T=[];for(let x=0;x<=390;x+=pas){let a=40,b=H*.7;while(b-a>.5){const m=(a+b)/2;pres(x,m)?b=m:a=m}T.push(b)}return{Y,T}}"""


class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Muet, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = nav.new_page(viewport={'width': L, 'height': H}, device_scale_factor=2)
    pg.goto(f'http://localhost:{srv.server_port}/confidentialite.html')
    pg.set_content('<style>body{margin:0;background:#000}#m{width:100vw;height:100vh}</style><div id="m"></div>')
    pg.add_style_tag(url='/maplibre-gl.css')
    pg.add_script_tag(url='/maplibre-gl.js')
    pg.evaluate(CARTE, [IGN, MNT, VUE])
    pg.wait_for_function('window.pret', timeout=110000)
    vue = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    c = pg.evaluate(CRETE, [PAS, LOIN, SOMMET, H])
    nav.close()
derriere = Image.new('L', vue.size, 0)
ImageDraw.Draw(derriere).polygon([(0, 0)] + [(i * PAS * 2, y * 2) for i, y in enumerate(c['T'])] + [(L * 2, 0)], fill=150)
vue.paste(Image.new('RGB', vue.size, '#0d3f52'), mask=derriere.filter(ImageFilter.GaussianBlur(1.5)))
lib = os.environ.get('SORTIE') or os.path.join(RACINE, 'atelier', 'lib')
vue.resize((585, 1266), Image.LANCZOS).save(os.path.join(os.environ.get('SORTIE') or RACINE, 'grande-casse.webp'), quality=76, method=6)
json.dump([round(y, 1) for y in c['Y']], open(os.path.join(lib, 'grande-casse-crete.json'), 'w'), separators=(',', ':'))
print('grande-casse.webp', os.path.getsize(os.path.join(os.environ.get('SORTIE') or RACINE, 'grande-casse.webp')), 'octets, sommet', (len(c['Y']) - 1) * PAS, c['Y'][-1], 'gauche', c['Y'][0])
