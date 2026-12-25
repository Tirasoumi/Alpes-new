#!/usr/bin/env python3
"""Refait les deux images de l'accueil du profil : le mont Blanc vu du nord, et l'altitude de chacun de ses points.

  python3 outils/montblanc.py     écrit atelier/lib/mont-blanc.webp et atelier/lib/mont-blanc-alt.webp

La seconde image est en gris : noir = pas le mont Blanc, sinon altitude = 800 + (gris - 1) * 4050 / 254 mètres.
La page s'en sert pour colorier la montagne jusqu'à la hauteur grimpée (atelier/page/41-saison.js).
Photos : IGN. Relief : Terrain Tiles (AWS). Demande Playwright, Pillow et numpy."""
import functools, http.server, io, os, tempfile, threading
import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L, H = 390, 844
IGN = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'
MNT = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
JS = """([ign,mnt,altitude])=>{const d=b=>({type:'raster-dem',tiles:[mnt],encoding:'terrarium',tileSize:256,maxzoom:14,...b});
 const vue=[{id:'o',type:'raster',source:'o',paint:{'raster-saturation':-.35,'raster-contrast':.12,'raster-brightness-max':.92}},
  {id:'h',type:'hillshade',source:'h',paint:{'hillshade-exaggeration':.35,'hillshade-shadow-color':'#03161e','hillshade-highlight-color':'#bfefff','hillshade-accent-color':'#052732','hillshade-illumination-direction':70}},
  {id:'c',type:'color-relief',source:'h',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],900,'rgba(5,39,50,.62)',2400,'rgba(5,39,50,.42)',3300,'rgba(5,39,50,.12)',4000,'rgba(5,39,50,0)']}}];
 const alt=[{id:'f',type:'background',paint:{'background-color':'#000'}},{id:'c',type:'color-relief',source:'a',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],800,'rgb(1,1,1)',4850,'rgb(255,255,255)']}}];
 const map=new maplibregl.Map({container:'m',preserveDrawingBuffer:true,attributionControl:false,center:[6.872,45.870],zoom:12.3,pitch:71,bearing:168,maxPitch:85,fadeDuration:0,style:{version:8,
  sources:{o:{type:'raster',tiles:[ign],tileSize:256,maxzoom:17},h:d(),r:d(),a:d({bounds:[6.75,45.8325,7.05,45.99]})},layers:altitude?alt:vue,terrain:{source:'r',exaggeration:1.25},
  ...(altitude?{}:{sky:{'sky-color':'#0a3345','horizon-color':'#2b7f9f','fog-color':'#0d4a61','fog-ground-blend':.12,'horizon-fog-blend':.6,'sky-horizon-blend':.8,'atmosphere-blend':0}})}});
 map.on('idle',()=>window.pret=1)}"""


def photo(nav, port, altitude):
    pg = nav.new_page(viewport={'width': L, 'height': H}, device_scale_factor=2)
    pg.goto(f'http://localhost:{port}/confidentialite.html')
    pg.set_content('<style>body{margin:0;background:#000}#m{width:100vw;height:100vh}</style><div id="m"></div>')
    pg.add_style_tag(url='/maplibre-gl.css')
    pg.add_script_tag(url='/maplibre-gl.js')
    pg.evaluate(JS, [IGN, MNT, altitude])
    pg.wait_for_function('window.pret', timeout=110000)
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    pg.close()
    return im


class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Muet, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    vue, alt = photo(nav, srv.server_port, False), photo(nav, srv.server_port, True)
    nav.close()
lib = os.path.join(RACINE, 'atelier', 'lib')
vue.resize((585, 1266), Image.LANCZOS).save(os.path.join(lib, 'mont-blanc.webp'), quality=74, method=6)
alt.convert('L').resize((L, H), Image.BOX).save(os.path.join(lib, 'mont-blanc-alt.webp'), lossless=True, method=6)
for n in ('mont-blanc.webp', 'mont-blanc-alt.webp'): print(n, os.path.getsize(os.path.join(lib, n)), 'octets')
