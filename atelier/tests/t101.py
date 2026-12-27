# Position en direct (point qui bouge, reprise au retour, refus, position approximative), sorties enregistrées cachées, photo réduite sans vagues
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
er=[]
def egal(n,a,b=True):
  print('ok ' if a==b else 'NON',n,a if a==b else f'{a!r} au lieu de {b!r}');a==b or er.append(n)
GEO="""(()=>{let n=0;window.__W=new Map();window.__E=[];const S={state:'%s'};navigator.permissions.query=async()=>S;window.__pose=(la,lo,acc=8,v=null)=>{for(const[f]of __W.values())f({coords:{latitude:la,longitude:lo,accuracy:acc,altitude:null,speed:v},timestamp:Date.now()})};window.__non=c=>{for(const[,e]of __W.values())e({code:c})};
Object.defineProperty(navigator,'geolocation',{value:{watchPosition(f,e){__W.set(++n,[f,e]);__E.push(n);return n},clearWatch(i){__W.delete(i)},getCurrentPosition(){}}});
let h=false;Object.defineProperty(document,'hidden',{get:()=>h});window.__cache=v=>{h=v;document.dispatchEvent(new Event('visibilitychange'))}})()"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  def ouvrir(etat,avant=''):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True,service_workers='block',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.clock.install()
    pg.add_init_script(MOCK);pg.add_init_script(GEO%etat);pg.add_init_script("if(!localStorage['alpes.view']){localStorage['alpes.view']='[45.912,6.878,14]';localStorage['alpes.mes.ok']='non';"+avant+"}");pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1200);return c,pg
  def outils(pg):
    pt=lambda:pg.evaluate("(e=>{if(!e)return null;const r=e.getBoundingClientRect();return[Math.round(r.x),Math.round(r.y)]})(document.querySelector('.me'))");return pt,lambda:pg.inner_text('#msg') if pg.is_visible('#msg') else '',lambda t:(pg.clock.run_for(t),pg.wait_for_timeout(150)),lambda:pg.evaluate('__W.size')
  # Déjà permise : le point apparaît seul, puis bouge
  c,pg=ouvrir('granted');pt,msg,av,ec=outils(pg);av(4000);egal('écoute dès l’ouverture',ec(),1);v0=pg.evaluate("localStorage['alpes.view']")
  pg.evaluate("__pose(45.912,6.878)");av(500);a=pt();pg.evaluate("__pose(45.9125,6.879)");av(500);egal('le point bouge',a is not None and pt()!=a);egal('sans déplacer la carte',pg.evaluate("localStorage['alpes.view']"),v0);egal('pas de question',msg(),'')
  pg.click('#me');av(700);egal('bouton allumé',pg.get_attribute('#me','aria-pressed'),'true');pg.evaluate("__pose(45.92,6.89)");av(1500);x=pt();egal('la carte suit',abs(x[0]+10-195)<90 and abs(x[1]+10-400)<150)
  egal('cercle si imprécis',(pg.evaluate("__pose(45.92,6.89,120)"),av(200),pg.locator('.mec').count())[2],1);pg.evaluate("__pose(45.92,6.89,8)");av(200);egal('cercle retiré',pg.locator('.mec').count(),0)
  pg.mouse.move(150,450);pg.mouse.down();pg.mouse.move(230,520,steps=6);pg.mouse.up();av(800);egal('déplacer la carte lâche le suivi',pg.get_attribute('#me','aria-pressed'),'false')
  av(36000);egal('position ancienne : point creux',pg.evaluate("document.querySelector('.me').classList.contains('vieux')"));n=pg.evaluate('__E.length');av(16000);egal('silence du téléphone : redemandé',pg.evaluate('__E.length')>n);pg.evaluate("__pose(45.92,6.891)");av(200);egal('bleu à nouveau',pg.evaluate("document.querySelector('.me').classList.contains('vieux')"),False)
  pg.evaluate('__cache(true)');av(200);egal('page cachée : plus d’écoute',ec(),0);pg.evaluate('__cache(false)');av(200);egal('au retour : écoute relancée',ec(),1)
  pg.click('#td');pg.wait_for_timeout(2500);pg.evaluate("__pose(45.921,6.892)");av(500);egal('3D sans erreur',pg.get_attribute('#td','aria-pressed'),'true');pg.click('#td');av(500)
  # Enregistrement : trou signalé
  pg.click('#eb');av(300);pg.locator('#gdb .bt').click();av(500);egal('deux écoutes',ec(),2)
  for i in range(8):pg.evaluate(f"__pose({45.921+i*.0003},6.892,8,3)");av(5000)
  pg.evaluate('__cache(true)');av(180000);pg.evaluate('__cache(false)');av(300);egal('enregistrement relancé au retour',ec(),2)
  for i in range(8,16):pg.evaluate(f"__pose({45.921+i*.0003},6.892,8,3)");av(1000 if i==8 else 5000);i==8 and egal('coupure dite','Aucune position pendant 3 min' in msg())
  traits=lambda:pg.evaluate("[...document.querySelectorAll('.leaflet-saved-pane path')].filter(e=>+e.getAttribute('stroke-opacity')>0).length")
  pg.click('#ep');av(1500);pg.click('#ef')
  for _ in range(30):
    av(1000)
    if pg.locator('#gdb .gb').count():break
  egal('trou dans le bilan','Sans signal GPS' in pg.inner_text('#gdb'));pg.locator('#gdb .b2',has_text='Compléter plus tard').click();av(500);egal('sortie cachée par défaut',traits(),0)
  # La montrer, puis la cacher, depuis sa fiche et depuis la liste
  pg.click('#fb');av(500);pg.locator('#pm [data-r=sav]').click();av(200);pg.locator('#fo .tabs button').nth(0).click();av(200);egal('dossier décoché',pg.locator('#fo label.f input').first.is_checked(),False)
  pg.locator('#fo .tabs button').nth(1).click();av(200);egal('œil fermé',pg.get_attribute('#fo .oe','aria-pressed'),'false');pg.locator('#fo .pt1').first.click();av(900);egal('visible tant que la fiche est ouverte',traits()>0);egal('case dans la fiche',[pg.is_visible('#svm'),pg.is_checked('#svc')],[True,False]);egal('zone assez haute',pg.evaluate('svm.offsetHeight>=44'))
  pg.evaluate("document.getElementById('svc').click()");av(200);pg.click('#sc');av(300);egal('gardée sur la carte',traits()>0);pg.reload();pg.wait_for_timeout(1200);av(500);egal('encore là après rechargement',traits()>0)
  pg.click('#fb');av(500);pg.locator('#pm [data-r=sav]').click();av(200);egal('dossier coché',pg.locator('#fo label.f input').first.is_checked());pg.locator('#fo label.f input').first.uncheck();av(300);egal('dossier décoché : cachée',traits(),0);pg.locator('#fo label.f input').first.check();av(300);egal('recoché : montrée',traits()>0);c.close()
  # Pas encore permise : l'appli demande, puis refus et position approximative
  c,pg=ouvrir('prompt',"localStorage['alpes.pos.dem']='0'");pt,msg,av,ec=outils(pg);av(8000);egal('question posée','localisation' in msg());egal('rien d’écouté avant l’accord',ec(),0);pg.locator('#msg button').click();av(200);egal('écoute après l’accord',ec(),1);pg.evaluate("__pose(45.93,6.9)");av(800);egal('placé',pt() is not None)
  dit=[(pg.evaluate("__pose(45.93,6.9,2000)"),av(300)) for _ in range(4)];egal('position approximative expliquée','approximative' in msg());c.close()
  c,pg=ouvrir('prompt');pt,msg,av,ec=outils(pg);av(8000);egal('question coupée',msg(),'');pg.click('#me');av(200);pg.evaluate('__non(1)');av(200);egal('refus expliqué','Position refusée' in msg());egal('refus : plus d’écoute',[ec(),pg.get_attribute('#me','aria-pressed')],[0,'false']);c.close()
  # Photo : un pull à rayures fines devient gris uni, pas des vagues
  s=open(os.path.join(ICI,'../page/38-mon-profil.js')).read();s=s[s.index('const REDUIT='):s.index('// ---------- Mon pseudo')]
  pg=b.new_page();r=pg.evaluate("s=>{const el=t=>document.createElement(t),R=new Function('el',s+';return REDUIT')(el),c=el('canvas');c.width=1179;c.height=2556;const g=c.getContext('2d');for(let y=0;y<2556;y++){g.fillStyle=y%9<4?'#222':'#ddd';g.fillRect(0,y,1179,1)}const o=R(c,256,256,0,688,1179,1179),d=o.getContext('2d').getImageData(8,8,240,240).data;let a=255,b=0;for(let i=0;i<d.length;i+=4){a=Math.min(a,d[i]);b=Math.max(b,d[i])}return[o.width,o.height,b-a]}",s)
  egal('photo carrée',r[:2],[256,256]);egal('rayures sans vagues',r[2]<60);print('écart',r[2]);print('errors',er)
