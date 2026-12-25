# Charte : tracés de l'utilisateur distincts des pistes, une seule croix pour fermer, nom entier en haut de la fiche
import os,re
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
er=[]
def egal(n,a,b):
  print('ok ' if a==b else 'NON',n,a);a==b or er.append(n)
PISTES={'#17803a','#1259c3','#c81e37','#1b1b1f','#b35900'}
NOM="Refuge du Goûter depuis le Nid d'Aigle par la voie normale"
def lum(c):
  v=[x/255 for x in c];v=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v];return .2126*v[0]+.7152*v[1]+.0722*v[2]
def contraste(a,b):
  a,b=sorted((lum(a),lum(b)));return (b+.05)/(a+.05)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for th in('jour','nuit'):
    pg=b.new_page(viewport={'width':390,'height':800},has_touch=True);pg.set_default_timeout(5000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pts=[[45.9+.02*math.sin(i/25),6.862+i*.00035,1500+i*6] for i in range(100)]
    pg.evaluate("""([P,n,t])=>{const d=JSON.stringify({segs:[{pts:P}],wps:[]});localStorage.setItem('zU','1');localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.878,13]';
      localStorage.zD=JSON.stringify({points:{a:{name:'Bivouac',lat:45.905,lon:6.866,dossier:''}},routes:{r:{name:n,km:7,up:900,act:'rando',data:d,dossier:'',maj:1}},folders:{},prefs:{}})}""",[pts,NOM,th])
    pg.reload();pg.wait_for_timeout(2500)
    if pg.is_visible('#wl'):pg.click('#wl');pg.wait_for_timeout(400)
    T=re.findall(r"#[0-9a-f]{6}",re.search(r'const TINTS=\{(.*?)\}',open(os.path.join(ICI,'../page/40-mes-points.js')).read())[1]);egal('aucun dossier aux couleurs des pistes',PISTES&set(T),set())
    bord=pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bord').trim()");rgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
    egal('dossiers clairs, bord sombre',[t for t in T if contraste(rgb(t),rgb(bord))<4.5],[])
    val=lambda n:pg.evaluate("n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()",n);rep=[val(n) for n in('--repere','--bord','--gite')]
    egal('repères lisibles sur leur bord blanc',[t for t in rep if contraste(rgb(t),[255]*3)<4],[]);egal('repères distincts des points et entre eux',len({*rep,*T}),len(rep)+len(T))
    egal('tracé bordé de sombre',pg.evaluate("[...document.querySelectorAll('.leaflet-saved-pane path')].filter(e=>+e.getAttribute('stroke-opacity')>0).slice(0,2).map(e=>e.getAttribute('stroke'))"),[bord,T[0]])
    croix=lambda s:pg.evaluate("s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect(),f=e.closest('.card').getBoundingClientRect();return[Math.round(r.width),Math.round(r.height),c.borderRadius,c.backgroundColor===getComputedStyle(document.documentElement).getPropertyValue('--case')||c.backgroundColor,f.right-r.right<24&&r.top-f.top<24]}",s)
    pg.mouse.click(192,275);pg.wait_for_timeout(900);ref=croix('#sc');egal('croix 44, ronde, en haut à droite',[ref[0],ref[1],ref[2],ref[4]],[44,44,'50%',True])
    egal('nom entier visible',pg.evaluate("(e=>[e.value,e.scrollHeight<=e.clientHeight+1])(document.querySelector('#sn'))"),[NOM,True])
    pg.focus('#sn');pg.keyboard.press('Enter');egal('Entrée ne coupe pas le nom',pg.input_value('#sn'),NOM);pg.click('#sc');pg.wait_for_timeout(400)
    pg.locator('.pt').first.click();pg.wait_for_timeout(500);egal('même croix sur un point',croix('#pc'),ref);pg.click('#pc');egal('point fermé',pg.is_visible('#pin'),False)
    pg.close()
  print('errors',er)
