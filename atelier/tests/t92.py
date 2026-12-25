# Neige estimée d'après les bulletins : lecture des phrases, troisième bouton, étiquette, pays sans bulletin, panne
import os,re
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t38.py')).read().split('\nwith sync_playwright')[0])
S=open(os.path.join(ICI,'..','page','52-neige-estimee.js')).read();S=S[S.index('const limiteNeige'):S.index('const dateCourte')]
# Phrases des bulletins du 10 au 24 décembre 2026, puis limites attendues (nord, sud) ; 9999 : sud cité sans altitude, None : pas d'estimation
PH=[('On peut chausser les skis au-dessus de 1300 m. Vers 900/1300 m, les quantités de neige sont encore un peu faibles pour skier.',[1300,1300]),
('Limites skiables : en Nord dès 1200 m au cœur du massif, plutôt 1300/1400 m en terrain herbeux. En Sud, 1500 m pour avoir une sous couche.',[1200,1500]),
('dès 1400 m pour trouver un enneigement faible mais continu, 1600 m pour trouver une épaisseur conséquente',[1400,1400]),
('Limites skiables : Vers 1100/1300m.',[1300,1300]),
('on peut chausser vers 1300/1400 m, mais il faut monter vers 1600/1700 m pour pouvoir skier en ubacs, vers 2000/2100 m en adrets',[1400,2100]),
('au plus bas 1700/1800 m vers le Briançonnais, plutôt 2000 m sur l’est du massif, rarement sous 2200/2400 m en adrets',[1800,2400]),
('on peut chausser les skis à partir de 1500/1600 m en ubacs, plutôt 1700/1800 m en adrets',[1600,1800]),
('on peut chausser les skis à partir de 1400/1500 m en versant nord, 1900/2000 m en sud. État de la neige de surface : souvent durcie',[1500,2000]),
('Limites skiables : Vers 1500/1700m en Nord, plutôt vers 1800 / 1900m en Sud exposé.',[1700,1900]),
('Limites skiables : Vers 1500/1700m en Nord. De moins en moins de pentes skiables en Sud. Qualité de la neige : poudreuse',[1700,9999]),
('Limite skiable : dès 1500/1600 m pour trouver un enneigement faible mais continu. Qualité de la neige : croûte jusqu’à 2400 m en sud',[1600,1600]),
('Limites de l’enneigement skiable : en ubacs vers 1600/1800 m sur pentes herbeuses favorables. Pratique du ski limitée en adrets',[1800,9999]),
('Au-dessus de 1600 m, 30/50 cm de neige récente. Il y a 219 cm à 2970 m.',None),('Enneigement excellent.',None),('',None)]
TX={'t':'On peut chausser les skis au-dessus de 1300 m.'}
def rt2(r):
  u=r.request.url
  if 'eaws_bulletins' in u and TX['t'] is not None and '-FR.json' in u:
    d=re.search(r'/(\d{4}-\d\d-\d\d)/',u).group(1)
    if d>DD(0):return r.fulfill(status=404,body='',headers=H)
    return r.fulfill(json={'bulletins':[{'regions':[{'regionID':'FR-03'}],'publicationTime':DD(0)+'T15:00:00Z','dangerRatings':[],'snowpackStructure':{'comment':TX['t']}}]},headers=H)
  if 'eaws_bulletins' in u and TX['t'] is None:return r.abort()
  return rt(r)
er=[];mal=0
def ok(n,c,v=''):
  global mal
  print('ok  ' if c else 'NON ',n,v)
  if not c:er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  def page(vue,fonds='recente'):
    c=b.new_context(viewport={'width':390,'height':800},service_workers='block');pg=c.new_page();pg.on('pageerror',lambda e:er.append(str(e)))
    c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('http://localhost'),rt2)
    c.add_init_script("if(!localStorage['alpes.fonds']){localStorage['alpes.fonds']='"+json.dumps({'fr':fonds,'ch':fonds,'it':fonds,'es':'sat'})+"';localStorage['alpes.view']='"+vue+"'}")
    pg.goto('http://127.0.0.1:8124/index.html');pg.wait_for_timeout(3500);return pg
  info=lambda pg:pg.inner_text('#info')
  clair=lambda pg:pg.evaluate("(()=>{let s=0,n=0;for(const c of document.querySelectorAll('canvas.leaflet-tile')){if(c.width<2)continue;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=400){s+=d[i];n++}}return s/n})()")
  pg=page('[45.905,6.88,13]')
  for t,a in PH:
    v=pg.evaluate('t=>{'+S+';const l=limiteNeige(t);return l&&[l.nord,l.sud]}',t);ok('phrase',v==a,(t[:45],v))
  av=clair(pg);ok('trois boutons',pg.locator('#nd button').all_inner_texts()==['Plein hiver','Récente','Estimée'],pg.locator('#nd button').all_inner_texts())
  ok('récente au départ',pg.get_attribute('#n2','aria-pressed')=='true' and 'Image' in info(pg),info(pg))
  pg.click('#n3');pg.wait_for_timeout(4000);ap=clair(pg)
  ok('message',pg.is_visible('#msg') and 'Estimation, pas une photo' in pg.inner_text('#msg'),pg.inner_text('#msg')[:60])
  ok('étiquette',info(pg).startswith('Neige estimée '),info(pg));ok('neige ajoutée',ap>av+.5,(round(av,1),round(ap,1)))
  pg.screenshot(path='/tmp/essais/t92.png');L=pg.evaluate("(()=>{const r=document.querySelector('#nd').getBoundingClientRect();return[r.left,r.right]})()");ok('boutons dans l’écran',L[0]>=0 and L[1]<=390,L)
  B=pg.evaluate("['bar','msg','nd'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return[r.top,r.right,r.bottom]})");ok('étiquette avant les boutons ronds',B[0][1]<=330,B[0]);ok('message sous le choix',B[1][0]>=B[2][2],B)
  pg.reload();pg.wait_for_timeout(4000);ok('gardée au retour',pg.get_attribute('#n3','aria-pressed')=='true' and info(pg).startswith('Neige estimée'),info(pg))
  pg.click('#n2');pg.wait_for_timeout(3000);ok('retour au satellite',info(pg).startswith('Image') and abs(clair(pg)-av)<.5,(info(pg),round(clair(pg),1)))
  pg.click('#n3');pg.wait_for_timeout(500);pg.evaluate("document.querySelector('[data-c=fr][data-f=recente]').click()");pg.wait_for_timeout(1500);ok('« Récent » du panneau : satellite seul',pg.get_attribute('#n2','aria-pressed')=='true' and pg.get_attribute('#n3','aria-pressed')=='false')
  pg.click('#op');pg.wait_for_timeout(300);pg.click('#sl');pg.wait_for_timeout(300);h=pg.evaluate("(()=>{const r=document.getElementById('msg').getBoundingClientRect();return[r.top,r.bottom]})()");ok('panneau ouvert : message en bas',h[0]>600 and h[1]<=800,h);pg.click('#sl');pg.evaluate("document.getElementById('op').click()");pg.wait_for_timeout(300)
  pg.evaluate("Theme.poser('nuit')");pg.click('#n3');pg.wait_for_timeout(2500);pg.screenshot(path='/tmp/essais/t92-nuit.png')
  pg=page('[46.02,7.3,13]');pg.click('#n3');pg.wait_for_timeout(3500);ok('Suisse : pas d’estimation',info(pg).startswith('Pas d’estimation ici'),info(pg))
  TX['t']='Enneigement excellent.';pg=page('[45.905,6.88,13]');pg.click('#n3');pg.wait_for_timeout(3500);ok('phrase non comprise',info(pg).startswith('Pas d’estimation ici') and 'sans estimation' in pg.inner_text('#msg'),info(pg))
  TX['t']=None;pg=page('[45.905,6.88,13]');pg.click('#n3');pg.wait_for_timeout(3500);ok('bulletins en panne',info(pg).startswith('Pas d’estimation ici'),info(pg))
  b.close()
print('errors',er)
