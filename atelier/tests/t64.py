# Vélo électrique, descente en VTT, « Par la route », pente en couleur sur le tracé
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t58.py')).read().split('\nwith sync_playwright')[0])
import json
def route(id,act,pts):return {'id':id,'name':'Essai '+act,'act':act,'but':'temps','dossier':'','km':10,'maj':1,'data':json.dumps({'wps':[pts[0][:2],pts[-1][:2]],'segs':[{'snap':False,'pts':pts}]})}
# 5 km à +10 %, puis 5 km à -10 %
PAS=5000/50/111194.9;PTS=[[45.85+i*PAS,6.88,1000+10*(i if i<=50 else 100-i)] for i in range(101)]
# 3 km à +35 %, puis 2 km à +50 % : à ski, deux couleurs nettes et non un seul rouge foncé
RAIDE=[[45.85+i*PAS,6.88,1000+(35*i if i<=30 else 1050+50*(i-30))] for i in range(51)]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,device_scale_factor=2);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)))
    Q=[]
    def ecoute(r):
      if 'valhalla' in r.request.url and 'json=' in r.request.url:
        from urllib.parse import unquote
        Q.append(json.loads(unquote(r.request.url.split('json=')[1])))
      rt(r)
    pg.add_init_script(MOCK);pg.route(re.compile('^https'),ecoute);pg.goto('http://localhost:8124/index.html')
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t64-{TH}-{N[0]:02d}-{n}.png')
    def neuf(**k):pg.evaluate("([t,k])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]';Object.assign(localStorage,k)}",[TH,k]);pg.reload();pg.wait_for_timeout(1300)
    def ouvre(n):
      if pg.is_visible('#sc'):pg.click('#sc')
      if not pg.is_visible('#fo'):
        pg.click('#fb');pg.evaluate("document.querySelector('#prb').offsetParent&&document.querySelector('#prb').click()");pg.locator('#pm button',has_text='Mes sauvegardes').first.click()
      if not pg.locator('#fo button',has_text='Essai '+n).count():pg.locator('#fo button',has_text='Itinéraires').first.click()
      pg.locator('#fo button',has_text='Essai '+n).first.click();pg.wait_for_timeout(500)
    si=lambda:pg.inner_text('#si');traits=lambda:pg.evaluate("[...new Set([...document.querySelectorAll('.leaflet-saved-pane path')].map(e=>e.getAttribute('stroke')))]")
    R={'alpes.routes':json.dumps([route(k,k,PTS) for k in('vtt','gravel','rando')]+[route('ski','ski',RAIDE)]),'alpes.vitesses':json.dumps({'vtt':[13,550]})}
    neuf(**R)
    # Temps calculés à la main : la descente du VTT compte seule, les autres activités ne bougent pas
    ouvre('rando');dit('à pied inchangé',si(),'3 h 55');ouvre('gravel');dit('gravel inchangé',si(),'1 h 05');ouvre('vtt');dit('VTT, descente à part',si(),'1 h 25');dit('explication',pg.inner_text('#sk'),'1500 m/h en descente','Descente 20 min')
    # Pente : éteinte au départ, puis gardée
    egal('éteinte, légende du profil toujours là',[pg.is_checked('#ptc'),pg.is_visible('#ptl')],[False,True]);n0=len(traits());ph('fiche');pg.check('#ptc');pg.wait_for_timeout(200)
    T=traits();egal('couleurs en plus',len(T)>n0,True);egal('montée et descente',['rgb(208,56,111)' in T,'rgb(95,127,156)' in T],[True,True]);egal('case et texte côte à côte',pg.evaluate("[ptc.offsetWidth,ptc.nextElementSibling.offsetWidth>150,ptq.firstElementChild.offsetHeight]"),[22,True,44]);egal('au-dessus des autres',pg.evaluate("(l=>/^rgb/.test(l[l.length-1]))([...document.querySelectorAll('.leaflet-saved-pane path')].filter(e=>+e.getAttribute('stroke-opacity')>0&&e.getAttribute('fill')==='none').map(e=>e.getAttribute('stroke')))"),True);dit('légende',pg.inner_text('#ptl'),'descente 20 %','plat','montée 20 %');egal('profil en couleur',pg.locator('#pr svg path[fill^=rgb]').count()>50,True);ph('pente')
    pg.locator('#sk .lk').click();pg.wait_for_timeout(300);egal('VTT choisi',pg.input_value('#vs'),'vtt')
    egal('ancien réglage complété',[pg.input_value(f'#v{i} input') for i in range(3)],['13','550','1500']);egal('sans moteur',pg.locator('#ve [aria-pressed=true]').inner_text(),'Sans moteur')
    pg.locator('#ve button',has_text='Électrique').click();egal('électrique',pg.input_value('#v1 input'),'1000');dit('prévenu',pg.inner_text('#vn'),'estimation');ph('electrique')
    egal('zones à toucher',pg.evaluate("[...document.querySelectorAll('#pv button,#pv input')].filter(e=>e.offsetParent&&e.offsetHeight<44).length"),0)
    pg.click('#v1 button >> nth=1');egal('réglée',pg.input_value('#v1 input'),'1050');pg.locator('#ve button',has_text='Sans moteur').click();egal('chacun ses vitesses',pg.input_value('#v1 input'),'550');pg.locator('#ve button',has_text='Électrique').click();egal('retrouvée',pg.input_value('#v1 input'),'1050');pg.click('#vr');egal('base électrique',pg.input_value('#v1 input'),'1000')
    pg.select_option('#vs','rando');egal('pas à pied',pg.is_visible('#ve'),False);pg.select_option('#vs','route');egal('route aussi',pg.is_visible('#ve'),True)
    pg.reload();pg.wait_for_timeout(1300);ouvre('vtt');dit('plus rapide en électrique',si(),'1 h 00');dit('dit électrique',pg.inner_text('#sk'),'en électrique');egal('pente gardée',pg.is_checked('#ptc'),True)
    # À ski, l'échelle va jusqu'à 60 % : la couleur varie dans la montée, le bord blanc est large, la légende le dit
    ouvre('ski');T=traits();egal('nuances à ski',['rgb(188,46,97)' in T,'rgb(149,25,68)' in T,'rgb(109,4,40)' in T],[True,True,False]);dit('échelle à ski',pg.inner_text('#ptl'),'montée 60 %','pas celle du versant');egal('trait large',pg.evaluate("(l=>[l.at(-1).getAttribute('stroke-width'),Math.max(...l.map(e=>+e.getAttribute('stroke-width')))])([...document.querySelectorAll('.leaflet-saved-pane path')].filter(e=>+e.getAttribute('stroke-opacity')>.5&&e.getAttribute('fill')==='none'))"),['7',12]);ph('ski')
    ouvre('rando');dit('échelle à pied',pg.inner_text('#ptl'),'montée 40 %');ouvre('vtt');dit('échelle à vélo',pg.inner_text('#ptl'),'montée 20 %')
    # Vue 3D avec la pente en couleur
    pg.evaluate("document.querySelector('#td')?.click()");pg.wait_for_timeout(3000);pg.evaluate("sv.style.visibility='hidden'");pg.mouse.move(195,500);[pg.mouse.wheel(0,400) or pg.wait_for_timeout(400) for _ in range(4)];pg.wait_for_timeout(1500);ph('3d');pg.evaluate("sv.style.visibility=''")
    # Par la route : au VTT seulement, tronçon par tronçon
    neuf()
    def neuve(a):pg.click('#rt');pg.click('#mn');pg.wait_for_timeout(200);pg.click(f'[data-a={a}]');pg.click('#rn');pg.wait_for_timeout(200);pg.click('#rn');pg.wait_for_timeout(300)
    neuve('rando');egal('pas à pied',pg.is_visible('[data-m=road]'),False);pg.click('#rx');neuve('vtt');egal('au VTT',pg.is_visible('[data-m=road]'),True);egal('hauteur',pg.evaluate("[...document.querySelectorAll('#gm button')].filter(e=>e.offsetParent&&e.offsetHeight<44).length"),0)
    pg.click('[data-m=road]');pg.mouse.click(120,200);pg.wait_for_timeout(500);Q.clear();pg.mouse.click(200,300);pg.wait_for_timeout(2500);egal('par la route',{q['costing_options']['bicycle'].get('bicycle_type') for q in Q if q['costing']=='bicycle'},{'Road'});ph('route')
    pg.click('[data-m=snap]');Q.clear();pg.mouse.click(120,380);pg.wait_for_timeout(2500);egal('puis par les chemins',{q['costing_options']['bicycle'].get('bicycle_type') for q in Q if q['costing']=='bicycle'},{'Mountain'})
    S=pg.evaluate("JSON.parse(localStorage['alpes.route']).segs.map(s=>!!s.road)");egal('gardé par tronçon',S,[True,False]);pg.reload();pg.wait_for_timeout(1500);egal('retrouvé',pg.evaluate("JSON.parse(localStorage['alpes.route']).segs.map(s=>!!s.road)"),[True,False])
    # Avec un compte : le choix suit d'un appareil à l'autre
    neuf(zU='1',zD=json.dumps({'points':{},'routes':{},'folders':{},'prefs':{'profil':{'acts':['vtt'],'pace':{'vtt-e':[14,1200,1500]},'elec':['vtt','rando','x'],'maj':1}}}))
    if pg.is_visible('#gd'):pg.evaluate('window.retour()');pg.wait_for_timeout(300)
    pg.click('#fb');pg.locator('#pm button',has_text='itesses').first.click();pg.select_option('#vs','vtt');egal('autre appareil',[pg.locator('#ve [aria-pressed=true]').inner_text(),pg.input_value('#v1 input')],['Électrique','1200']);pg.locator('#ve button',has_text='Sans moteur').click();pg.wait_for_timeout(1000);egal('envoyé',pg.evaluate("JSON.parse(localStorage.zD).prefs.profil.elec"),[]);c.close()
  b.close()
print('errors',er)
