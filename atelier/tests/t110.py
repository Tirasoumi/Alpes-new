# Ouvertures de plusieurs stations : la liste du robot, un trajet d'une station à la voisine, une station qui annonce seulement ce qui est prévu. Le décor est celui de t74
import os
S_=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'t74.py'),encoding='utf8').read().split('with sync_playwright() as p:')
exec(S_[0])
import copy
# La Plagne au nord (Bleuet), la voisine au sud (Alpha, Bêta, But)
LISTE={'format':1,'s':[{'id':'la-plagne','nom':'La Plagne','z':[[45.505,6.5,45.6,6.8]]},{'id':'voisine','nom':'Voisine','z':[[45.4,6.5,45.505,6.8]]}]};V={};LUS=[]
def rt2(r):
  u=r.request.url
  if '/ouvertures/' not in u:return rt(r)
  k=u.split('/')[-1].split('.')[0];LUS.append(k);j=LISTE if k=='stations' else V.get(k)
  return r.fulfill(json={**j,'nom':'Voisine'} if k=='voisine' else j,headers=H) if j else r.fulfill(status=404,body='',headers=H)
def etats(o,e,sorte='pr',sauf={}):
  o=copy.deepcopy(o)
  for k in sorte:
    for x in o[k]:x[2]=sauf.get(x[0],e)
  return o
# Le robot : la liste publiée suit robot/stations-ski.json, sans doublon ni zone vide
L_=json.load(open(RAC+'/robot/stations-ski.json',encoding='utf8'));P_=json.load(open(OUT+'/stations.json',encoding='utf8'))
egal('robot : liste publiée',[(s['id'],s['nom'],s['z']) for s in P_['s']]==[(s['id'],s['nom'],s['z']) for s in L_],True);egal('robot : stations uniques',len({s['id'] for s in L_}),len(L_))
egal('robot : zones dans le bon sens',[s['id'] for s in L_ if not s['z'] or any(not(z[0]<z[2] and z[1]<z[3]) for z in s['z'])],[])
Z_=[(s['id'],z) for s in L_ for z in s['z']];egal('robot : zones sans recouvrement',[(a,b) for i,(a,x) in enumerate(Z_) for b,y in Z_[:i] if x[0]<y[2]-1e-6 and y[0]<x[2]-1e-6 and x[1]<y[3]-1e-6 and y[1]<x[3]-1e-6],[])
# L'ancien site de bulletins : autre page, même résultat. A- est le ski alpin, F- le ski de fond
vieux=lambda n,t,e,h:f'<div class="col-lg-6 col-12 prl_group border_right" title=\'{n}\'><img src="image/type/{t}.svg" class="img_type"><div class="col-lg-3 col-3 prl_name">\n <div class="text">{n}</div>\n<div class="subtext">{h}</div></div><div class="col-lg-6 col-6 prl_message" >\n<div class="text"></div></div><img src="image/damage/0.svg"><img src="image/etats/{e}.svg" class="image_status"></div>'
open(OUT+'/v.html','w',encoding='utf8').write('<div class="intro_maj">Mise à jour le 28/12/2026 à 11:40 </div>'+vieux('TSD GRAND CERF','TSD','O','09:00 16:30')+vieux('Chanterelle (2.2 km)','A-V','P','')+vieux('Fond','F-V','O','')+''.join(vieux(f'TK {i}','TK','F','') for i in range(80)))
subprocess.run(['node',RAC+'/robot/ouvertures.mjs',OUT,OUT+'/v.html','sept-laux'],capture_output=True);v=json.load(open(OUT+'/sept-laux.json',encoding='utf8'));egal('robot : ancien site',[v['maj'],v['p'],v['r'][0],len(v['r'])],[1798454400000,[['Chanterelle (2.2 km)',0,'p',None,None,'']],['TSD GRAND CERF','DETACHABLE_CHAIRLIFT','o',540,990,''],81])
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris',permissions=['geolocation'],geolocation={'latitude':45.4999,'longitude':6.6802,'accuracy':8});pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)))
  pg.clock.install(time=dt.datetime(2026,12,28,11,0,tzinfo=dt.timezone.utc));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt2);pg.goto('http://localhost:8123/index.html')
  pg.evaluate("()=>{localStorage.clear();localStorage['alpes.view']='[45.4978,6.67,15]';localStorage['alpes.connus']='[\"piste\"]';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste']}}})}")
  kl=lambda:pg.inner_text('#kl').replace('\u202f',' ').replace('\xa0',' ')
  def recharge():pg.wait_for_timeout(800);pg.evaluate("localStorage['alpes.view']='[45.4978,6.67,15]'");LUS.clear();pg.reload();pg.wait_for_timeout(1700)
  def trajet():
    recharge();pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.click('#kl .se .bt');pg.wait_for_function("!gui.hidden||!kl.hidden&&!kl.querySelector('.se')&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.is_visible('#gui') and pg.click('#gui .cx')
    pg.wait_for_function("!kl.hidden&&!kl.innerText.includes('Calcul')&&(kl.querySelector('.act2')||kl.querySelector('.vi'))");pg.wait_for_timeout(300)
    if pg.locator('.pps.apr').count():pg.locator('.act2 button').first.click();pg.wait_for_timeout(200)
    return kl()
  def fiche():recharge();pg.mouse.click(195,400);pg.wait_for_selector('#kl .se .bt');pg.wait_for_function("!kl.innerText.includes('Lecture des')");return kl()
  o=bulletin();V.update({'la-plagne':o,'voisine':o})
  t=trajet();dit('deux stations en direct',t,'La Plagne : ouvertures relevées à 11 h 50','Voisine : ouvertures relevées à 11 h 50','Arrivée vers','Télésiège Alpha','Télésiège But');egal('chaque bulletin lu',{'stations','la-plagne','voisine'}<=set(LUS),True)
  V['voisine']=None;t=trajet();dit('la voisine ne répond pas',t,'La Plagne : ouvertures relevées','Ailleurs sur le trajet, ouvertures inconnues','État inconnu')
  # Le même nom fermé chez la voisine ne ferme rien ici
  V['voisine']=o;V['la-plagne']=bulletin(('ALPHA',));t=trajet();egal('un bulletin ne vaut que chez lui','Fermé' in t,False)
  V['la-plagne']=o;V['voisine']=bulletin(('ALPHA',));dit('fermeture chez la voisine',trajet(),'Fermé d’après la station : Télésiège Alpha','Téléski Bêta')
  # Une station qui annonce le matin et ne change plus rien : prévu, donc ni fermé ni « ouvert »
  V['voisine']=etats(o,'p');t=trajet();dit('prévu',t,'Voisine : ouvertures prévues aujourd’hui, relevées à 11 h 50','Télésiège But');egal('prévu ne ferme rien','Pas de trajet en ce moment' in t or 'Fermé' in t,False);dit('fiche prévue',fiche(),'Prévue ouverte aujourd’hui');pg.screenshot(path='/tmp/essais/t110.png')
  V['voisine']=etats(o,'p','pr',{'BUT':'f'});dit('fermée parmi les prévues',fiche(),'Fermée d’après la station')
  V['voisine']=etats(o,'o','pr',{'BUT':'p'});dit('pas encore partie',fiche(),'Pas encore ouverte')
  # Prévue ou en retard : le plan ne la dit pas fermée
  pg.keyboard.press('Escape');egal('pas encore partie : pas barrée sur le plan',pg.locator('.srm.f').count(),0)
  # Matin de vent, presque tout est en retard : ce n'est pas « prévu », le trajet n'y envoie pas
  V['voisine']=etats(o,'r','pr',{'BUT':'o'});dit('retardée',trajet(),'Pas de trajet en ce moment')
  # Même nom, autre sorte de remontée : l'état ne passe pas de l'une à l'autre
  V['voisine']=copy.deepcopy(o);[x.__setitem__(1,'SURFACE_LIFT') for x in V['voisine']['r'] if x[0]=='BUT'];dit('téléski et télésiège du même nom',fiche(),'Ouverture inconnue')
  # Tout affiché ouvert à 22 h : le domaine est fermé quand même
  pg.clock.set_system_time(dt.datetime(2026,12,28,21,0,tzinfo=dt.timezone.utc));V['voisine']=V['la-plagne']=bulletin((),'28/12/2026 à 21:55');dit('ouvert affiché la nuit',fiche(),'Domaine fermé en ce moment')
  b.close()
print('errors',er)
