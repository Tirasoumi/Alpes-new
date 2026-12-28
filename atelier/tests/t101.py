# Calque « Avalanche par massif » : couleurs, légende, toucher un massif, de près, 3D, tracé en cours, été, panne, bulletin périmé, mémoire allégée
import os
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
OUT=os.environ.get('OUT','/tmp/essais');er=[]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def dit(n,t,*L):
  for x in L:egal(f'{n} : {x}',x in t,True)
# Un massif suisse à côté, dont le fichier porte un gros texte inutile
def rt2(r):
  u=r.request.url
  if re.search(r'eaws_bulletins/.*-CH\.json',u) and M.get('ava')!='down':
    now=datetime.datetime.now(datetime.timezone.utc);iso=lambda h:(now+datetime.timedelta(hours=h)).isoformat();C['ch']+=1
    return r.fulfill(json=[{'regions':[{'regionID':'CH-4115'}],'dangerRatings':[{'mainValue':'high'}],'validTime':{'startTime':iso(-8),'endTime':iso(M.get('fin',10))},'customData':{'CH':{'x':'LOURD'*999}},'weatherReview':{'comment':'LOURD'}}],headers=H)
  # Sommaire du robot : Mont-Blanc copié, avec un bulletin en cours, en retard, périmé ou un nom de fichier douteux ; ou pas de réponse
  if '/bera/bera.json' in u:
    t=int(datetime.datetime.now().timestamp()*1000);k=M.get('pdf','ok');h=36e5
    if k=='panne':return r.abort()
    return r.fulfill(json={'format':1,'massifs':{'3':{'f':'../x.pdf' if k=='nom' else 'BERA-Mont-Blanc-2026-12-27T16h07.pdf','d':t-(40 if k=='retard' else 8)*h,'v':t+(-1 if k=='perime' else 10)*h}}},headers=H)
  return rt(r)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in ('jour','nuit'):
    M.pop('ava',None);M.pop('fin',None)
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t}",TH)
    def va(lat,lon,z,vide=True,ms=1500):
      pg.evaluate("v=>{localStorage['alpes.view']=JSON.stringify(v)}",[lat,lon,z])
      if vide:pg.evaluate("caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x))))")
      pg.reload();pg.wait_for_timeout(600)
      if pg.is_visible('#wel'):pg.click('#wl')
      pg.wait_for_timeout(ms)
    msg=lambda:pg.inner_text('#msg');niv=lambda:sorted(pg.locator('.brn .nv').all_inner_texts())
    def bouton():pg.click('#op');pg.click('#bv');pg.wait_for_timeout(1500);m=msg();pg.click('#opx');return m
    va(45.95,6.95,9);egal('éteint au départ',[pg.locator('.brn').count(),pg.get_attribute('#bv','aria-pressed'),pg.is_visible('#opn')],[0,'false',False])
    # Éteint, un toucher sur la carte n'ouvre rien
    pg.mouse.click(120,420);pg.wait_for_timeout(300);egal('éteint, rien ne s’ouvre',pg.is_visible('#gd'),False)
    pg.click('#op');pg.click('#bv');pg.wait_for_timeout(1500);dit('allumé',msg(),'Touche un massif');dit('légende',pg.inner_text('#bvl'),'Faible','Très fort','Pas d’information','pas pour ta pente');egal('compteur',pg.inner_text('#opn'),'1');pg.screenshot(path=f'{OUT}/t101-{TH}-panneau.png');pg.click('#opx')
    egal('niveaux',niv(),['3','4']);dit('noms',pg.inner_text('.leaflet-marker-pane'),'Mont-Blanc');pg.screenshot(path=f'{OUT}/t101-{TH}-carte.png')
    # Le bulletin s'ouvre d'un toucher, pour le massif touché et non celui du centre
    pg.mouse.click(120,420);pg.wait_for_timeout(700);t=pg.inner_text('#gdb');dit('Mont-Blanc',t,'Mont-Blanc','Massif choisi sur la carte','Risque marqué','Neige ventée','Météo-France');pg.screenshot(path=f'{OUT}/t101-{TH}-bulletin.png');pg.click('#gdx');egal('retour à la carte',pg.is_visible('#gd'),False)
    # Le PDF officiel du massif, et à défaut les liens d'avant
    HR='https://github.com/Tirasoumi/Alpes-new/releases/download/bera/BERA-Mont-Blanc-2026-12-27T16h07.pdf';N1='https://meteofrance.com/meteo-montagne/alpes-du-nord/risques-avalanche';N2=N1.replace('nord','sud')
    for k,attendu in (('ok',[HR,N1]),('retard',[HR,N1]),('perime',[N1,N2]),('nom',[N1,N2]),('panne',[N1,N2])):
      M['pdf']=k;va(45.95,6.95,9);pg.mouse.click(120,420);pg.wait_for_timeout(900);egal(f'PDF {k}',pg.locator('#gdb a.bt').evaluate_all('L=>L.map(a=>a.href)'),attendu);t=pg.inner_text('#gdb')
      if k in('ok','retard'):dit(f'PDF {k}',t,'BERA complet, Mont-Blanc (PDF)','PDF officiel de Météo-France, rédigé');egal(f'PDF {k}, retard dit','plus récent' in t,k=='retard');pg.locator('#gdb a.bt').first.scroll_into_view_if_needed();pg.screenshot(path=f'{OUT}/t101-{TH}-pdf-{k}.png')
      pg.click('#gdx')
    M.pop('pdf')
    x=pg.locator('.brn',has_text='Martigny').bounding_box();pg.mouse.click(x['x']+20,x['y']);pg.wait_for_timeout(700);egal('Suisse, pas de PDF français',pg.locator('#gdb a[href*=releases]').count(),0);dit('Martigny',pg.inner_text('#gdb'),'Martigny-Verbier','Risque fort','SLF');pg.click('#gdx')
    egal('fichier suisse allégé',pg.evaluate("caches.open('alpes-bera').then(async b=>{let n=0;for(const q of await b.keys())n+=(await (await b.match(q)).text()).includes('LOURD');return n})"),0)
    # Dehors, rien ; panneau ouvert, le toucher le ferme d'abord
    pg.mouse.click(30,620);pg.wait_for_timeout(300);egal('hors massif',pg.is_visible('#gd'),False)
    va(45.95,6.9,11,False);pg.click('#op');pg.mouse.click(200,200);pg.wait_for_timeout(300);egal('panneau fermé d’abord',[pg.is_visible('#gd'),pg.is_visible('#set')],[False,False])
    # Gardé au redémarrage, sans message ; de près, plus de couleur à toucher
    va(45.95,6.95,9,False);egal('gardé',[niv(),pg.get_attribute('#bv','aria-pressed'),'Touche' in msg()],[['3','4'],'true',False])
    va(45.95,6.9,14,False);pg.mouse.click(150,420);pg.wait_for_timeout(400);egal('de près',[pg.locator('.brn').count(),pg.is_visible('#gd')],[0,False])
    pg.click('#av1');pg.wait_for_timeout(500);pg.click('#gdb button:has-text("Voir les massifs")');pg.wait_for_timeout(900);egal('voir les massifs',[pg.is_visible('#gd'),pg.locator('.brn').count()>0],[False,True])
    # 3D
    va(45.95,6.9,10,False);pg.click('#td');pg.wait_for_timeout(4500);pg.screenshot(path=f'{OUT}/t101-{TH}-3d.png');pg.mouse.click(130,420);pg.wait_for_timeout(1200);egal('3D, bulletin',pg.is_visible('#gd') and 'Risque marqué' in pg.inner_text('#gdb'),True)
    if pg.is_visible('#gd'):pg.click('#gdx')
    pg.click('#td');pg.wait_for_timeout(500);egal('retour à plat',pg.locator('.brn').count()>0,True)
    # Pendant un tracé, toucher pose un point
    va(45.95,6.9,11,False);pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(300);pg.locator('[data-a=rando]').click();pg.click('#rn');pg.click('#rn');pg.wait_for_timeout(300);pg.mouse.click(150,350);pg.wait_for_timeout(500);egal('tracé, pas de bulletin',pg.is_visible('#gd'),False);pg.click('#rx')
    # Bulletin périmé : gris, jamais l'ancien niveau. Puis l'été, puis la panne
    M['fin']=-1;va(45.95,6.95,9);pg.screenshot(path=f'{OUT}/t101-{TH}-perime.png');egal('périmé',niv(),['3','—'])
    M['ava']='ete';M['fin']=-1;va(45.95,6.95,9);bouton();dit('été',bouton(),'Aucun bulletin en cours');egal('été, gris',niv(),['—','—'])
    M['ava']='down';va(45.95,6.95,9);bouton();dit('panne',bouton(),'pas pu être lus');egal('panne, rien',pg.locator('.brn').count(),0)
    M.pop('fin');M.pop('ava');va(47.5,1,9);pg.evaluate("localStorage['alpes.bera']='0'");va(47.5,1,9);dit('loin des massifs',bouton(),'Aucun massif suivi ici');bouton();egal('éteint',[pg.locator('.brn').count(),pg.is_visible('#opn')],[0,False])
    c.close()
  b.close()
print('errors',er)
