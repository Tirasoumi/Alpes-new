# Style Relief : fiche en trois hauteurs, « Démarrer », enregistrement en grand, sauvegardes en images, profil
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'ecrans.py')).read().split('\nwith sync_playwright')[0])
er=[]
def egal(n,a,b=True):
  print('ok ' if a==b else 'NON',n,a);a==b or er.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for th in('jour','nuit'):
    c=b.new_context(viewport={'width':360,'height':640},has_touch=True,is_mobile=True,service_workers='block',geolocation={'latitude':45.916,'longitude':6.872,'altitude':1400,'accuracy':8},permissions=['geolocation'])
    pg=c.new_page();pg.set_default_timeout(5000);pg.on('pageerror',lambda e:er.append(str(e)))
    pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("""t=>{localStorage.setItem('zU','1');localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.912,6.878,14]';const l=(n,f,d,act)=>({id:n,name:n,dossier:d,act,but:'temps',km:6.5,up:1170,dn:20,maj:1,...(act==='rando'?{log:JSON.stringify([{id:'x',d:'2026-12-19',e:0,t:[]}])}:{}),data:JSON.stringify({wps:[f(0),f(60)],segs:[{snap:true,pts:Array.from({length:61},(_,i)=>f(i))}]})});
   localStorage.zD=JSON.stringify({points:{},routes:{a:l('Refuge du Plan de l’Aiguille par le sentier',i=>[45.922-i*.00033,6.868+i*.0002+Math.sin(i/4)*.002,1035+i*19.5],'e','rando'),b:l('Boucle des Pèlerins',i=>[45.91+.006*Math.sin(i/9.55),6.868+.006*Math.cos(i/9.55),1100+Math.round(200*Math.sin(i/19.1))],'s','trail')},folders:{e:{id:'e',name:'Été',color:'bleu',maj:1},s:{id:'s',name:'Ski',color:'rose',maj:1}},prefs:{profil:{acts:['ski','rando','alpi','piste']}}})}""",th)
    pg.reload();pg.wait_for_timeout(2500);js=pg.evaluate
    egal('quatre boutons en bas',js("[...document.querySelectorAll('#nav button')].filter(e=>e.offsetParent&&e.offsetHeight>=44).map(e=>e.innerText.trim())"),['Explorer','Tracer','Enregistrer','Profil'])
    traits=lambda:js("[...document.querySelectorAll('.leaflet-saved-pane path')].filter(e=>+e.getAttribute('stroke-opacity')>0).length");n0=traits();egal('deux itinéraires sur la carte',n0>0)
    pg.click('#rt');pg.click('#mk');pg.wait_for_timeout(500)
    egal('une image par itinéraire',js("[...document.querySelectorAll('#fo .cts .vgn')].map(e=>[!!e.querySelector('img'),!!e.querySelector('svg path')])"),[[True,True]]*2)
    pg.locator('#fo .oe').first.click();pg.wait_for_timeout(300);egal('œil fermé',pg.locator('#fo .oe').first.get_attribute('aria-pressed'),'false');egal('caché sur la carte',traits()<n0);pg.locator('#fo .oe').first.click();pg.wait_for_timeout(300);egal('remontré',traits(),n0)
    pg.locator('#fo .pt1').first.click();pg.wait_for_timeout(1200);haut=lambda:js('sv.offsetHeight')
    egal('trois grands chiffres',js("[...document.querySelectorAll('#si b')].map(e=>e.textContent.replace(/\\s/g,' '))"),['6,5','1 170','4 h 15']);egal('moitié',300<=haut()<=325);egal('Démarrer visible',js("sgo.getBoundingClientRect().bottom<=innerHeight"))
    pg.click('#sv .tpo');pg.wait_for_timeout(500);egal('plein écran',haut()>560);pg.click('#sv .tpo');pg.wait_for_timeout(500);egal('réduite',haut()<300);egal('nom et croix encore là',js("[sn,sc].every(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.bottom<=innerHeight})"))
    pg.click('#sgo');pg.wait_for_timeout(2000);egal('enregistrement en grand',js("[enr.classList.contains('gr'),ep.offsetHeight>=60,!enr.hidden]"),[True]*3);egal('altitude ou aveu',js("ez.hidden?eu.textContent==='Altitude inconnue':/\\d/.test(ez.textContent)"))
    pg.wait_for_timeout(1000);egal('ma position au-dessus du panneau',js("document.querySelector('.leaflet-marker-icon.me').getBoundingClientRect().bottom<enr.getBoundingClientRect().top"))
    pg.click('#eg');pg.wait_for_timeout(300);egal('réduit',js("enr.classList.contains('gr')"),False);egal('la barre revient',pg.is_visible('#nav'));egal('un seul accès au profil',js("[!!document.getElementById('pav'),!!document.querySelector('#fb .mav svg'),Math.round(innerWidth-top_.right)]".replace('top_',"document.getElementById('top').getBoundingClientRect()")),[False,True,10])
    pg.click('#fb');pg.wait_for_timeout(600);pg.wait_for_timeout(1400);T="replace(/[\\s\u00a0\u202f]+/g,' ')"
    egal('montée de la saison',js(f"[cot,con,cop].map(e=>e.textContent.{T})"),['Ta montée cette saison','1 170m','1 170 m grimpés sur 3 855']);egal('ce qui reste',js(f"coe.textContent.{T}"),'Encore 2 685 m à monter pour finir ta 1re Grande Casse.')
    bleu=lambda:js("(()=>{const[r,f]=[...cos.querySelectorAll('path')].map(e=>e.getAttribute('d')?e.getTotalLength():0);return f/(r+f)})()");egal('part de la crête',abs(bleu()-1170/3855)<.02)
    egal('étiquette à l’écran',js("(()=>{const r=cop.getBoundingClientRect(),t=cob.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=t.top&&r.top>40})()"))
    pg.click('#cod');pg.wait_for_timeout(1000);egal('le profil recouvre la montagne',js("prof.classList.contains('plein')&&prc.getBoundingClientRect().top<=61"));egal('dernière sortie',js("[/19 décembre, à pied/.test(pde.textContent),!!pde.querySelector('.der .vgn img')]"),[True,True])
    pg.click('#pm [data-r=reg]');egal('dans une rubrique, plus de montagne',[pg.is_visible('#cou'),pg.is_visible('#pde'),pg.is_visible('#pz')],[False,False,True]);pg.click('#prb');egal('retour au même endroit',js('prof.scrollTop')>200);egal('boutons assez grands',js("[...document.querySelectorAll('#prof button')].filter(e=>e.offsetParent&&e.offsetHeight<44).length"),0)
    # Sans sortie, puis en ski de piste : la descente seule compte, jamais la remontée
    pg.evaluate("(()=>{const d=JSON.parse(localStorage.zD);window.__d=localStorage.zD;d.routes={};localStorage.zD=JSON.stringify(d)})()");pg.reload();pg.wait_for_timeout(1500);pg.click('#fb');pg.wait_for_timeout(700);egal('saison vide',[pg.inner_text('#cot'),pg.is_visible('#coz'),pg.is_visible('#cop'),pg.is_visible('#pde'),bleu()],['Ta saison commence ici',True,False,False,0])
    pg.evaluate("(()=>{const d=JSON.parse(localStorage.zD);d.routes={p:{id:'p',name:'La Plagne',dossier:'',act:'piste',but:'temps',km:31,up:3900,dn:4100,maj:1,gps:JSON.stringify({d:31000,ds:22000,u:3900,n:4100,dur:15300,vm:20}),log:JSON.stringify([{id:'x',d:'2026-12-19',g:1,e:0,t:[]}]),data:JSON.stringify({wps:[],segs:[{snap:true,pts:[[45.9,6.87,1500],[45.91,6.88,1700]]}]})}};localStorage.zD=JSON.stringify(d)})()");pg.reload();pg.wait_for_timeout(1500);pg.click('#fb');pg.wait_for_timeout(1700);egal('ski de piste',js(f"[cot,cop].map(e=>e.textContent.{T})"),['Déjà 1 Grande Casse descendue cette saison','245 m descendus sur 3 855'])
    egal('rien ne dépasse',js('document.documentElement.scrollWidth'),360);c.close()
  print('errors',er)
