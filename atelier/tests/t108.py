# Refuges : la période en cours (gardiennage ou hors gardiennage) mise en avant selon la date, les deux périodes gardées. Dates lues par saisons.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
FT={'proprio':'CAF exemple','remarque':''}
C2=[{'i':11,'n':'Refuge des Cosmiques','m':[45.905,6.884],'a':2516,'t':'hut','g':'','p':45,'h':12,'u':'','e':{'couv':True},'r':[]}]
def rt5(r):
  u=r.request.url
  if '/donnees/' in u:
    if u.endswith('/index.json') and M.get('c2c'):return r.fulfill(json={'format':1,'c2c':{'date':'2026-12-24','cases':['13/91']}},headers=H)
    if u.endswith('c2c/13-91.json') and M.get('c2c'):return r.fulfill(json={'h':[{**C2[0],'o':M['c2c']}],'c':{}},headers=H)
    return r.fulfill(status=404,body='',headers=H)
  if 'refuges.info' in u and 'id=2&' in u and 'commentaires' not in u:
    f=json.loads(json.dumps(FI));q=f['features'][0]['properties'];q.update(id=2,nom='refuge des Cosmiques',etat={'valeur':''},coord={'alt':2516});q['type']['id']=10
    for k,v in FT.items():q[k]={'nom':k,'valeur':v}
    return r.fulfill(json=f,headers=H)
  return rt(r)
GARDE='Refuge gardé de mi-juin à mi-septembre. Repas chauds.\n\nHors gardiennage : refuge d’hiver ouvert, 12 places, couvertures.'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',locale='fr-FR');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt5)
    def fiche(jour,remarque,c2c=''):
      FT['remarque']=remarque;M['c2c']=c2c;pg.clock.set_fixed_time(jour+'T12:00:00+01:00');pg.goto('http://localhost:8124/index.html')
      pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage.zU='1';localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';return new Promise(k=>{let n=0;const f=()=>--n||k();indexedDB.databases().then(L=>{n=L.length+1;for(const x of L){const q=indexedDB.deleteDatabase(x.name);q.onsuccess=q.onerror=q.onblocked=f}f()})}).then(()=>caches.keys()).then(K=>Promise.all(K.map(k=>caches.delete(k))))}",[D0,TH])
      pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0
      if pg.is_visible('#gd'):pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(500);pg.click('#wl') if pg.is_visible('#wel') else 0
      pg.evaluate("{const r=document.querySelector('#ri');r.getAttribute('aria-pressed')==='true'||r.click()}");pg.wait_for_timeout(1300);pg.mouse.click(195,400);pg.wait_for_selector('#kl .eq');pg.wait_for_timeout(400)
    # Titre de chaque bloc, dans l'ordre, avec * sur celui mis en avant
    blocs=lambda:pg.evaluate("[...document.querySelectorAll('#kl .eq')].map(e=>(e.classList.contains('ecm')&&e.innerText.includes('En ce moment')?'*':'')+e.querySelector('h3').firstChild.textContent)")
    kl=lambda:re.sub('[\u00a0\u202f]',' ',pg.inner_text('#kl'))
    def ph(n):
      pg.evaluate("document.querySelector('#kl .eq')?.scrollIntoView({block:'start'});kl.scrollTop-=70");pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t108-{TH}-{n}.png');egal('déborde : '+n,pg.evaluate("kl.scrollWidth-kl.clientWidth"),0)
    fiche('2026-12-28',GARDE);egal('hiver',blocs(),['*Hors gardiennage','Gardiennage']);dit('à vérifier soi-même',kl(),'À vérifier : c’est l’appli qui le déduit','Renseigne-toi toi-même auprès du refuge');dit('phrase citée',kl(),'D’après la fiche : « Refuge gardé de mi-juin à mi-septembre. »');ph('hiver')
    pg.click('[data-o=avis]');pg.wait_for_timeout(300);dit('Communauté : à vérifier aussi',kl(),'Renseigne-toi toi-même');egal('Communauté : hiver d’abord',blocs()[0][:17],'*Hors gardiennage');ph('communaute')
    pg.click('.aj');pg.wait_for_timeout(300)
    per=lambda:pg.inner_text('#gdb .sg [aria-pressed=true]');egal('publier : période du jour',per(),'Hors gardiennage')
    pg.fill('#ad','2026-08-01');egal('la période suit la date',per(),'Gardiennage');pg.locator('#gdb .ch button').first.click();pg.fill('#ad','2026-02-01');egal('mais pas une fois une case cochée',per(),'Gardiennage')
    fiche('2026-08-01',GARDE);egal('été',blocs(),['*Gardiennage','Hors gardiennage']);ph('ete')
    fiche('2026-06-14',GARDE);egal('changement de période : rien en avant',blocs(),['Gardiennage','Hors gardiennage']);dit('on le dit',kl(),'Pas sûr qu’il soit gardé en ce moment','Renseigne-toi toi-même');ph('bord')
    fiche('2026-12-28','Beau refuge.');egal('sans dates : rien en avant',blocs(),['Gardiennage','Hors gardiennage']);dit('on le dit aussi',kl(),'La fiche ne donne pas de dates claires');ph('inconnu')
    fiche('2026-08-01','Beau refuge.','Mi-juin à mi-septembre');egal('dates de Camptocamp',blocs(),['*Gardiennage','Hors gardiennage']);dit('source dite',kl(),'D’après Camptocamp : « Mi-juin à mi-septembre »')
    fiche('2026-08-01','Beau refuge.','<b>x</b> '+'très long '*60);egal('texte bizarre',pg.locator('#kl .qd b b').count(),0)
    c.close()
  b.close()
print('errors',er)
