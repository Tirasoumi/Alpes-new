# Accueil du profil par sport : le plus pratiqué d'abord, un grand chiffre par sport, remplacé au toucher et retenu
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
import datetime
J=lambda n:(datetime.date(2026,12,26)-datetime.timedelta(days=n)).isoformat()
SEM="""J=>{const r={},add=(i,act,name,o,jours,gps)=>r[i]={id:i,name,dossier:'',act,but:'temps',maj:1,dn:0,...o,...(gps?{gps:JSON.stringify(gps)}:{}),log:JSON.stringify(jours.map((d,j)=>({id:i+j,d,e:0,t:[],g:gps?1:0}))),data:JSON.stringify({wps:[],segs:[{snap:true,pts:Array.from({length:61},(_,k)=>[45.922-k*.00033,6.868+k*.0002+Math.sin(k/4)*.002,1035+k*19.5])}]})};
 add('a','ski','Col de Balme',{km:12,up:1405},J.slice(0,6),{d:12000,u:1405,n:1400,dur:16000,vm:4});add('b','piste','La Plagne',{km:31,up:3900},J.slice(1,4),{d:31000,ds:22000,u:3900,n:6200,dur:15300,vm:20});add('c','route','Col du Galibier',{km:103,up:2100},J.slice(6,10));add('d','rando','Lac Blanc',{km:14,up:1100},J.slice(8,10));
 localStorage['alpes.view']='[45.912,6.878,14]';localStorage.zD=JSON.stringify({points:{},routes:r,folders:{},seances:{s1:{id:'s1',i:'1',n:'Orpierre',d:J[7],a:'',t:'',v:[{n:'A',c:'6a',r:0,h:300},{n:'B',c:'6b',r:1,h:25},{n:'C',c:'6c',r:2,h:30},{n:'D',c:'5a',r:1}],maj:1}},prefs:{profil:{acts:['ski','piste','route','rando','escalade','alpi']}}})}"""
JJ=[J(n) for n in(2,5,9,14,18,25,40,50,60,70)]
er=[]
def egal(n,a,b=True):
  print('ok ' if a==b else 'NON',n,a);a==b or er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for th,L,HT in(('jour',360,640),('nuit',320,568),('jour',390,844)):
    pg=b.new_page(viewport={'width':L,'height':HT},has_touch=True);pg.set_default_timeout(5000);pg.on('pageerror',lambda e:er.append(str(e)));pg.clock.set_fixed_time(datetime.datetime(2026,12,26,12));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate(SEM,JJ);pg.evaluate("t=>{localStorage.setItem('zU','1');localStorage['alpes.theme']=t}",th);pg.reload();pg.wait_for_timeout(1500)
    lu=lambda i:re.sub(r'[\s\u00a0\u202f\u2011]+',' ',pg.evaluate("i=>document.getElementById(i).textContent",i)).strip()
    pg.click('#fb');pg.wait_for_timeout(1600)
    egal('le plus pratiqué d’abord',[lu('cot'),lu('con'),lu('cop')],['Ta montée en ski de rando','8 430m','720 m grimpés sur 3 855'])
    egal('sports',pg.evaluate("[...csp.children].map(e=>e.dataset.s)"),['ski','piste','route','rando','escalade','alpi'])
    va=lambda k:(pg.click(f'#csp [data-s={k}]'),pg.wait_for_timeout(1400))
    va('piste');egal('descente',[lu('con'),lu('cop')],['18 600m','3 180 m descendus sur 3 855'])
    va('route');egal('distance',[lu('con'),lu('cop'),lu('coe')],['412km','412 km roulés sur 720','Encore 308 km pour finir ta 1re route des Grandes Alpes.'])
    va('escalade');egal('mètres grimpés vers les Drus, voies enchaînées seulement',[lu('con'),pg.is_visible('#cop'),pg.is_visible('#com')],['325m',True,False]);egal('Drus','Directe américaine aux Drus' in lu('coe') and '675' in lu('coe'),True)
    va('alpi');egal('rien encore',[lu('con'),pg.is_visible('#coz')],['0m',True])
    va('rando');pg.click('#con');egal('feuille',pg.evaluate("[...cch.querySelectorAll('button:not(.cx)')].map(e=>[e.firstChild.textContent,e.offsetHeight>=44,e.getAttribute('aria-pressed')])"),[['Montée',True,'true'],['Distance',True,'false'],['Sorties',True,'false'],['Temps dehors',True,'false']])
    egal('feuille à l’écran',pg.evaluate("(()=>{const r=cch.getBoundingClientRect();return r.top>40&&r.bottom<=innerHeight+1&&r.right<=innerWidth})()"));pg.screenshot(path=f'/tmp/essais/t99-{th}{L}.png')
    pg.evaluate("window.retour()");pg.wait_for_timeout(200);egal('retour ferme la feuille, pas le profil',[pg.is_visible('#cch'),pg.is_visible('#prof')],[False,True])
    pg.click('#con');egal('croix',pg.evaluate("cch.querySelector('.cx').offsetHeight>=44"));pg.click('#cch .cx');egal('la croix ferme',pg.is_visible('#cch'),False);pg.click('#con');pg.click('#cch button:nth-of-type(3)');pg.wait_for_timeout(1400);egal('remplacé',[lu('cot'),lu('con'),lu('cop')],['Ta distance à pied','28km','28 km parcourus sur 165']);egal('les autres sous le profil',lu('pst'),'À pied, cette saison2 200 mde montée2sorties')
    egal('rien ne se chevauche',pg.evaluate("(()=>{const q=e=>e.getBoundingClientRect(),a=q(csp),l=q(cop),t=q(cob);return l.top>=a.bottom-2&&l.bottom<=t.top+2&&l.right<=innerWidth})()"))
    pg.reload();pg.wait_for_timeout(1500);pg.click('#fb');pg.wait_for_timeout(900);va('rando');egal('retenu',lu('con'),'28km');pg.evaluate("()=>{const D=JSON.parse(localStorage.zD);for(const v of D.seances.s1.v)delete v.h;localStorage.zD=JSON.stringify(D)}");pg.reload();pg.wait_for_timeout(1500);pg.click('#fb');pg.wait_for_timeout(900);va('escalade');egal('aucune hauteur : les voies, pas 0 m',[lu('con'),pg.is_visible('#cop')],['3voies',False]);egal('rien ne dépasse',pg.evaluate('document.documentElement.scrollWidth'),L);pg.close()
  print('errors',er)
