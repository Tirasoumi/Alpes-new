# Refuges et cabanes d'OpenStreetMap dans toute l'Europe, à côté de Refuges.info ; pistes hors de France et message quand il n'y en a pas
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');er=[];VU=[];ZONE=[[27,-32,71.5,45]]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
AB={'25-94':[{'i':'n901','n':'Stüdlhütte','k':'r','m':[47.0547,12.6806],'a':2802,'p':106,'u':'https://refuge.example','t':'+43 4876 8209','o':'Jun-Oct'},{'i':'w902','k':'c','m':[47.08,12.72]}],
 '13-91':[{'i':'n1','n':'Refuge du Lac Blanc','k':'r','m':[45.9815,6.8925]},{'i':'n2','n':'Abri Perdu','k':'c','m':[45.96,6.92]}]}
def rt2(r):
  u=r.request.url;VU.append(u)
  if '/donnees/' in u:
    f=u.split('/donnees/')[1]
    if f=='index.json':return r.fulfill(json={'format':1,'date':'2026-12-25','ski':{'date':'2026-12-25','cases':['1096/717'],'trous':[],'st':'2026-12-25',**({'zone':ZONE[0]} if ZONE else {})},'abris':{'date':'2026-12-25','cases':[k.replace('-','/') for k in AB]}},headers=H)
    if f.startswith('abris/'):return r.fulfill(json=AB[f[6:-5]],headers=H)
    if f=='stations.json':return r.fulfill(json={},headers=H)
    return r.fulfill(status=404,body='',headers=H)
  if 'refuges.info/api/bbox' in u:return r.fulfill(json={'type':'FeatureCollection','features':[{'type':'Feature','id':55,'properties':{'id':55,'nom':'Refuge du Lac Blanc','type':{'id':10},'coord':{'alt':2352},'places':{'valeur':40},'lien':'https://www.refuges.info/point/55'},'geometry':{'type':'Point','coordinates':[6.8912,45.9822]}}]} if (lambda b:b[0]<6.89<b[2] and b[1]<45.98<b[3])([float(v) for v in re.search(r'bbox=([-\d.,]+)',u)[1].split(',')]) else {'type':'FeatureCollection','features':[]},headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",TH)
    def va(lat,lon,z,pays,ms=1500):
      pg.evaluate("([v,p])=>{localStorage['alpes.view']=JSON.stringify(v);localStorage['alpes.pays']=JSON.stringify(p)}",[[lat,lon,z],pays]);VU.clear();pg.reload();pg.wait_for_timeout(700)
      if pg.is_visible('#wel'):pg.click('#wl')
      pg.wait_for_timeout(ms)
    noms=lambda:sorted(pg.locator('.rif b').all_inner_texts())
    allume=lambda:((pg.click('#op'),pg.click('#ri'),pg.click('#op')) if pg.get_attribute('#ri','aria-pressed')!='true' else 0,pg.wait_for_timeout(2000))
    va(47.065,12.70,13,['at']);allume();egal('Autriche',noms(),['Cabane','Stüdlhütte']);pg.screenshot(path=f'{OUT}/t85-{TH}-carte.png')
    x=pg.locator('.rif:has-text("Stüdlhütte") i').bounding_box();pg.mouse.click(x['x']+x['width']/2,x['y']+x['height']/2);pg.wait_for_timeout(1500);t=pg.inner_text('#kl')
    egal('fiche',['Stüdlhütte' in t,'106 places' in t and '2\u202f802 m' in t.replace('\xa0','\u202f'),'pas connus' in t,'OpenStreetMap' in t,'Avis' in t,'juin à octobre' in t,pg.get_attribute('#kl .ra a','href'),pg.locator('#kl a[href="tel:+4348768209"]').count()>0],[True,True,True,True,False,True,'https://refuge.example',True]);pg.screenshot(path=f'{OUT}/t85-{TH}-fiche.png')
    # En France : la fiche de Refuges.info reste seule, OpenStreetMap ajoute ce qui manque
    va(45.972,6.905,13,['fr']);allume();egal('France, pas de doublon',noms(),['Abri Perdu','Refuge du Lac Blanc'])
    if TH=='jour':
      va(47.065,12.70,13,['at']);allume();pg.click('#td');pg.wait_for_timeout(5000);egal('3D sans erreur',pg.is_visible('#gl'),True)
    c.close()
  b.close()
print('errors',er)
