# Appli Android (faux téléphone) : dénivelé au baromètre, et sorties de la montre par Santé Connect. Les capteurs et la partie Java ne sont pas essayés ici
import os,sys,random
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t48.py')).read().split('\nwith sync_playwright')[0])
OUT=os.environ.get('SORTIE','/tmp/essais');er=[]
def egal(n,a,b):
  print('ok  ' if a==b else 'NON ',n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def dit(n,t,*mots):egal(n,[m for m in mots if m not in t.replace('\u202f',' ').replace('\xa0',' ')],[])
def pres(n,a,b,e):
  print(f'     {n} : {a} pour {b}');egal(n,abs(a-b)<=e,True)
MOCK=MOCK.replace('t:o.timestamp})','t:o.timestamp,hp:o.hp})').replace('v,acc]of L','v,acc,hp]of L').replace('timestamp:t})','timestamp:t,hp})')
AUJ=datetime.datetime.now().replace(hour=9,minute=0,second=0,microsecond=0)-datetime.timedelta(days=2);T0=int(AUJ.timestamp()*1000)
J=864e5;H_=36e5
HC=[dict(id='a1',genre='ski',t0=T0,t1=T0+3*H_,nom='Ski',source='Garmin Connect',d=14200,u=1240),dict(id='a2',genre='ski',t0=T0+6e5,t1=T0+3*H_,nom='Morning ski',source='Strava',d=14000),
 dict(id='b1',genre='velo',t0=T0-2*J,t1=T0-2*J+2*H_,nom='<b>Vélo</b>',source='Garmin Connect',d=41000,u=610),dict(id='c1',genre='rando',t0=T0-3*J,t1=T0-3*J+H_,nom='',source='',d=5200),
 dict(id='d1',genre='autre',t0=T0-4*J,t1=T0-4*J+H_,nom='Yoga',source='X'),dict(id='e1',genre='course',t0=T0-5*J,t1=T0-5*J+3e5,nom='Court',source='X',d=900)]
SANTE="""window.__e=localStorage.zE||'default';window.__a=[];window.Native.sante={etat:async()=>__e,relier:async()=>{__a.push('relier');return localStorage.zE=__e=localStorage.zRep||'granted'},lire:async d=>{__a.push('lire');if(window.__panne)throw Error('x');window.__d=d;return JSON.parse(localStorage.zHC||'[]')},reglages:async()=>{__a.push('reglages')}};"""
# Trois montées de 600 m : le GPS tremble, l'air est froid (moins de mètres pour la même pression) et la météo dérive
def journee():
  random.seed(4);L=[];z=1500;la=45.9;b=0;t=0;sens=1
  for k in range(6):
    n=300 if sens>0 else 120
    for i in range(n):
      z+=sens*600/n;t+=4;la+=sens*(.012/n);b=b*.97+random.gauss(0,2.2);vrai=z/.94+8*t/3600;p=1013.25*(1-(vrai+random.gauss(0,.4))/44330.8)**(1/.190263);L.append([la,6.88,z+b,T0-9*J+t*1000,None,5,p])
    sens=-sens
  return L
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    N=[0]
    def ouvrir(init='',**S):
      c=b.new_context(viewport={'width':390,'height':800},has_touch=True,timezone_id='Europe/Paris');pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.route(re.compile('^https'),rt)
      pg.goto('http://localhost:8124/version.json');pg.evaluate("([t,s])=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.88,14]';localStorage.zU='1';localStorage.zD=JSON.stringify({points:{},routes:{},folders:{},prefs:{profil:{acts:['piste','ski']}},seances:{}});Object.assign(localStorage,s)}",[TH,S]);pg.add_init_script(MOCK+init);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);return c,pg
    def ph(n):N[0]+=1;pg.wait_for_timeout(300);pg.screenshot(path=f'{OUT}/t116-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd').replace('\u202f',' ').replace('\xa0',' ');bt=lambda t:pg.locator('#gdb button',has_text=t).first;msg=lambda:pg.evaluate("msg.hidden?'':msg.innerText")
    def carnet():pg.click('#fb');pg.locator('#pm button',has_text='Mes sorties').click();pg.wait_for_timeout(500)
    # ----- Baromètre -----
    c,pg=ouvrir();pg.click('#eb');bt('Démarrer').click();pg.wait_for_timeout(300)
    egal('points',pg.evaluate('L=>gps(L)',journee()),1260);dit('en direct',pg.inner_text('#en2'),'m descendus');pg.click('#ep');pg.wait_for_timeout(1300) if pg.inner_text('#ep')!='Reprendre' else None
    if pg.inner_text('#ep')!='Reprendre':pg.click('#ep')
    pg.wait_for_timeout(1000);pg.click('#ef');pg.wait_for_selector('#gdb .gb',timeout=40000);pg.wait_for_timeout(500);dit('bilan',gd(),'Mesure du dénivelé','Baromètre','Sans le baromètre');g=json.loads(list(pg.evaluate("JSON.parse(localStorage.zD).routes").values())[0]['gps'])
    pres('descente au baromètre',g['dr'],1800,45);egal('mieux que sans',abs(g['dr']-1800)<abs(g['b'][1]-1800),True);print('     sans :',g['b']);egal('descentes',g['nb'],3);bt('Voir sur la carte').scroll_into_view_if_needed();ph('barometre');c.close()
    # Baromètre muet : comme avant
    c,pg=ouvrir();pg.click('#eb');bt('Démarrer').click();pg.wait_for_timeout(1400);pg.evaluate('L=>gps(L)',[x[:6] for x in journee()]);pg.click('#ep');pg.wait_for_timeout(1000);pg.click('#ef');pg.wait_for_selector('#gdb .gb',timeout=40000);egal('sans capteur, rien de dit','Baromètre' in gd(),False);c.close()
    # ----- Montre -----
    c,pg=ouvrir(SANTE,zHC=json.dumps(HC));egal('rien lu avant l’accord',pg.evaluate('__a'),[]);carnet();dit('proposé',gd(),'Ma montre','Santé Connect','sans la descente ni le tracé');ph('relier');bt('Relier ma montre').click();pg.wait_for_timeout(500)
    dit('à ajouter',gd(),'14,2 km · 3 h','D+ 1 240 m','Ski de piste','Ski de rando','<b>Vélo</b>','Gravel','Randonnée','Garmin Connect');T=gd();egal('ni double, ni yoga, ni trop court',[m for m in('Morning ski','Yoga','Court') if m in T],[]);egal('trente jours',29<(datetime.datetime.now().timestamp()*1000-pg.evaluate('__d'))/J<31,True)
    egal('zones à toucher',pg.evaluate("[...document.querySelectorAll('#gd button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde',pg.evaluate("gd.scrollWidth-gd.clientWidth"),0);ph('a-ajouter')
    bt('Ski de rando').click();pg.wait_for_timeout(400);S=lambda:pg.evaluate("JSON.parse(localStorage.zD).seances");egal('rangée',S()['m-a1']['mo'],{'act':'ski','t0':T0,'dur':10800,'d':14200,'u':1240,'src':'Garmin Connect'});dit('dans mes sorties',gd(),'ski de rando · Garmin Connect');egal('plus proposée',pg.locator('#gdb .row button',has_text='Ski de piste').count(),0)
    bt('Ne pas l’ajouter').click();pg.wait_for_timeout(300);egal('vélo écarté','<b>Vélo</b>' in gd(),False);pg.locator('#gdb section',has_text='Garmin Connect').last.scroll_into_view_if_needed();ph('ajoutee')
    pg.click('#gdx');pg.wait_for_timeout(300);dit('au profil',pg.inner_text('#pm'),'1 sortie de ta montre à ajouter');egal('la saison la compte',[pg.inner_text('#con').replace('\u202f',' ').split('\n')[0].startswith('1 240')],[True]);ph('profil')
    pg.reload();pg.wait_for_timeout(1500);carnet();pg.wait_for_timeout(300);dit('retrouvée',gd(),'ski de rando · Garmin Connect');n=pg.locator('#gdb button',has_text='Supprimer').first.element_handle();n.click();n.click();pg.wait_for_timeout(300);egal('supprimée, pas reproposée',[S(),'14,2 km' in gd(),'14 km' in gd()],[{},False,False])
    # Une sortie déjà ajoutée n'est pas effacée par deux minutes de GPS ; une mesure ratée attend
    bt('Ajouter à mes sorties').click();pg.wait_for_timeout(300);pg.evaluate("(()=>{const d=JSON.parse(localStorage.zD);d.routes.r={name:'Bout',act:'rando',maj:1,km:0,data:JSON.stringify({wps:[[45.9,6.88],[45.91,6.88]],segs:[{snap:false,pts:[[45.9,6.88,1],[45.91,6.88,2]]}]}),gps:JSON.stringify({d:99,dur:120,t0:%d,u:0,n:0,mov:99})};localStorage.zD=JSON.stringify(d);const h=JSON.parse(localStorage.zHC);h.push({id:'z',genre:'raq',t0:%d,t1:%d,nom:'Ratée',source:'',rate:true});localStorage.zHC=JSON.stringify(h)})()"%(T0-3*J+6e5,T0-7*J,T0-7*J+H_));pg.reload();pg.wait_for_timeout(1500);carnet();pg.wait_for_timeout(300);dit('gardée',gd(),'à pied · montre','n’a pas tout donné');egal('ratée pas proposée','Ratée' in gd(),False)
    pg.evaluate("__panne=true");bt('Ne plus la lire').click();pg.wait_for_timeout(300);dit('coupée',gd(),'Relier ma montre');c.close()
    # Refus, puis réglages ; téléphone sans Santé Connect ; APK d'avant
    c,pg=ouvrir(SANTE,zRep='denied');carnet();bt('Relier ma montre').click();pg.wait_for_timeout(300);dit('refus',msg(),'Sans ton accord');bt('Autoriser dans les réglages').click();egal('réglages',pg.evaluate('__a'),['relier','reglages']);c.close()
    c,pg=ouvrir(SANTE);carnet();bt('Relier ma montre').click();pg.wait_for_timeout(500);dit('Santé Connect vide : quoi faire',gd(),'aucune sortie à nous donner','réglages de Garmin Connect');ph('vide');c.close()
    c,pg=ouvrir(SANTE,zE='absent');carnet();egal('absent : rien','Ma montre' in gd(),False);c.close();c,pg=ouvrir();carnet();egal('APK d’avant : rien','Ma montre' in gd(),False);c.close()
  print('errors',er)
