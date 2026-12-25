# Toute la France : la carte hors des Alpes, le satellite hiver limité aux Alpes, l'Espagne, les massifs, la recherche, les liens d'avalanche
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');er=[];VU=[]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def rt2(r):VU.append(r.request.url);return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",TH)
    def va(lat,lon,z,fonds=None,ms=1800):
      pg.evaluate("([v,f])=>{localStorage['alpes.view']=JSON.stringify(v);if(f)localStorage['alpes.fonds']=JSON.stringify(f)}",[[lat,lon,z],fonds]);pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))")
      VU.clear();pg.reload();pg.wait_for_timeout(700)
      if pg.is_visible('#wel'):pg.click('#wl')
      pg.wait_for_timeout(ms)
    info=lambda:pg.inner_text('#info')
    CARTE={'fr':'topo','ch':'topo','it':'topo','es':'topo'};HIV={'fr':'neige','ch':'neige','it':'neige','es':'sat'}
    for n,la,lo in(('Gavarnie',42.735,-.01),('Corse',42.22,9.05),('Sancy',45.53,2.81),('Vosges',48.04,7.01),('Saint-Malo',48.65,-2.02),('Paris',48.86,2.35),('Alpes',45.9,6.87)):
      va(la,lo,14,CARTE,300);egal('carte IGN, '+n,info(),'IGN 1/25 000')
    va(42.62,.03,14,CARTE);egal('Espagne',info(),'OpenTopoMap');egal('Espagne, tuiles',any('opentopomap' in u for u in VU),True)
    # Satellite hiver : calculé dans les Alpes, photos d'été ailleurs
    va(45.9,6.87,14,HIV,5000);egal('hiver aux Alpes : satellite lu',any('element84' in u for u in VU),True);egal('hiver aux Alpes : choix de date',pg.is_visible('#nd'),True)
    for n,la,lo in(('Pyrénées',42.78,-.15),('Corse',42.22,9.05)):
      va(la,lo,14,HIV,3000);egal(f'hiver, {n} : aucun satellite',[u for u in VU if 'element84' in u or 'cog.test' in u],[]);egal(f'hiver, {n} : photo',info(),'Photo aérienne IGN');egal(f'hiver, {n} : pas de date',pg.is_visible('#nd'),False);egal(f'hiver, {n} : photos lues',any('ORTHOPHOTOS' in u for u in VU),True)
    va(43.45,6.5,12,HIV,5000);egal('limite des Alpes : les deux',[any('element84' in u for u in VU),any('ORTHOPHOTOS' in u for u in VU)],[True,True]);pg.screenshot(path=f'{OUT}/t70-{TH}-limite.png')
    # Choisir l'hiver hors des Alpes : l'appli le dit
    va(42.78,-.15,13,CARTE);pg.click('#op');pg.click('#fpl');pg.wait_for_timeout(300);t=pg.inner_text('#fc');egal('titre du fond','satellite hiver (alpes)' in t.lower(),True);egal('Espagne au choix','espagne et andorre' in t.lower(),True);pg.locator('#fc').scroll_into_view_if_needed();pg.screenshot(path=f'{OUT}/t70-{TH}-fonds.png')
    pg.click('[data-g=hiver]');pg.wait_for_timeout(400);egal('message','seulement les Alpes' in pg.inner_text('#msg'),True);egal('bouton allumé',pg.get_attribute('[data-g=hiver]','aria-pressed'),'true');egal('Espagne en été',pg.get_attribute('[data-c=es][data-f=sat]','aria-pressed'),'true');pg.click('[data-g=carte]')
    # Un ancien réglage, sans l'Espagne
    va(45.9,6.87,13,{'fr':'neige','ch':'neige','it':'neige'},800);pg.click('#op');egal('ancien réglage',pg.get_attribute('[data-c=es][data-f=sat]','aria-pressed'),'true')
    # Massifs
    va(45.9,6.87,13,CARTE);pg.click('#mb');pg.wait_for_timeout(300);egal('titres',[x.lower() for x in pg.locator('#mas h3').all_inner_texts()],['alpes françaises','pyrénées','corse','vosges, jura, massif central','suisse','italie et slovénie']);pg.screenshot(path=f'{OUT}/t70-{TH}-massifs.png')
    egal('massifs',pg.locator('#mas button').count()>=34,True);pg.click('#mas button:has-text("Vignemale")');pg.wait_for_timeout(700);egal('Vignemale',pg.inner_text('#gps').startswith('42.77'),True)
    # Recherche : l'IGN cherche d'abord autour de la carte
    VU.clear();pg.fill('#q','vignemale');pg.keyboard.press('Enter');pg.wait_for_timeout(900);egal('recherche autour',any('geocodage' in u and 'lat=42.8' in u for u in VU),True)
    # Vue d'ensemble
    va(46.6,2.5,6,CARTE);pg.screenshot(path=f'{OUT}/t70-{TH}-france.png');egal('zoom 6',info(),'IGN, vue d’ensemble')
    c.close()
  b.close()
print('errors',er)
