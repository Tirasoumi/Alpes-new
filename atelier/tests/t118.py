# Créateur d'un groupe : tout ce que voit un administrateur, il le voit aussi, page par page. Même base factice que t112
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t112.py')).read().split('\nwith sync_playwright')[0])
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH,W in (('jour',(390,800)),('nuit',(360,640))):
      c=b.new_context(viewport={'width':W[0],'height':W[1]},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
      pg.clock.install(time=dt.datetime(2026,12,27,8,40,tzinfo=dt.timezone.utc));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;");pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
      N_={'u':'Thibault','m0':'Léa','m1':'Zed'};g=lambda n,**o:{'nom':n,'u':'u','ad':['m0'],'code':'ABCDEFGH23','sj':[{'n':n,'d':'2026-12-26','f':'2027-01-02'}],'tp':'temp','vit':False,'pr':'ad','m':{k:{'a':v,'p':None,'le':i} for i,(k,v) in enumerate(N_.items())},**o}
      GG={'G':{'g0':g('Les Rouleurs'),'g1':g('Fermé',arc=True)},'prof':{k:{'pseudo':v,'regl':1,'n':0} for k,v in N_.items()},'ph':{}}
      S={'s0':{'g':'g0','u':'m1','act':'route','d':'2026-12-29','h':'09:00','t':'Sortie de Zed','rv':'Gare','la':None,'lo':None,'pre':'','x':{},'tr':None,'et':'ok','rep':{'m1':'oui'},'le':1,'maj':1}}
      Tr={'0':{'g':'g0','u':'m1','nom':'Trace de Zed','act':'rando','km':1,'up':None,'dn':None,'le':1766800000000,'T':'{}'}}
      R={'it1':{'name':'Tour','act':'rando','but':'temps','dossier':'','maj':1,'km':1,'data':json.dumps({'wps':[[45.9,6.88],[45.91,6.89]],'segs':[{'snap':False,'pts':[[45.9,6.88],[45.91,6.89]]}]})}}
      pg.evaluate("([t,g,s,r,i])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage.zU='1';localStorage.zG=JSON.stringify(g);localStorage.zS=JSON.stringify(s);localStorage.zT=JSON.stringify(r);localStorage.zD=JSON.stringify({points:{},routes:i,folders:{},prefs:{profil:{acts:['rando']}}})}",[TH,GG,S,Tr,R])
      bt=lambda t:pg.locator('#gdb button',has_text=t).last
      # Ce qu'on peut toucher sur une page, sans le détail qui change d'une personne à l'autre
      def actions():return set(pg.evaluate("[...document.querySelectorAll('#gdb button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.querySelector('b')?.textContent||e.textContent).replace(/\\s+/g,' ').trim())"))
      vus={}
      for qui in ('u','m0','m1'):
          pg.evaluate("u=>localStorage.zMoi=u",qui);pg.reload();pg.wait_for_timeout(1200);V=vus[qui]={}
          def groupe(n):pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(250);bt(n).click();pg.wait_for_timeout(400)
          groupe('Les Rouleurs');V['groupe']=actions()
          for nom,cible in (('membres','Membres et rôles'),('personnaliser','Personnaliser le groupe'),('gérer','Gérer le groupe'),('sortie d’un autre','Sortie de Zed'),('itinéraire d’un autre','Trace de Zed'),('inviter','Inviter quelqu’un')):
              if pg.locator('#gdb button',has_text=cible).count():
                  bt(cible).click();pg.wait_for_timeout(250);V[nom]=actions()
                  if nom=='membres':
                      if qui=='u':pg.screenshot(path=f'{OUT}/t118-{TH}-roles.png');egal('déborde',pg.evaluate('gd.scrollWidth-gd.clientWidth'),0)
                      if qui!='m1':pg.locator('[aria-label="Gérer Zed"]').click();pg.wait_for_timeout(200);V['un membre']=actions();pg.click('#gdx')
                  pg.click('#gdx');pg.wait_for_timeout(200)
              else:V[nom]=set()
          while pg.is_visible('#gd'):pg.click('#gdx');pg.wait_for_timeout(100)
          groupe('Fermé');V['archivé']=actions()
      egal('pages comparées',len(vus['m0']),9)
      for k in vus['m0']:egal('le créateur a tout ce qu’a l’administrateur : '+k,sorted(vus['m0'][k]-vus['u'][k]-{'Gérer Thibault'}),[])
      egal('en plus : ',sorted(set().union(*vus['u'].values())-set().union(*vus['m0'].values())),sorted(['Challenges du classement','Choisir les challenges','Gérer Léa','Nommer administrateur','Passer la main','Supprimer le groupe']))
      egal('un simple membre n’a pas ces pouvoirs',[vus['m1'][k] for k in ('personnaliser','gérer')],[set(),set()]);c.close()
  b.close()
print('errors',er)
