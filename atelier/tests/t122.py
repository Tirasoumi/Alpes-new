# Suivi avec le pseudo : éteint au départ, demandé une fois, retiré à tout moment ; onglet « Comptes » de l'administrateur. Les vraies règles sont essayées par mesures.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t94.py')).read().split('\n# 30 jours :')[0])
MOCK+="""
(()=>{const L=()=>JSON.parse(localStorage.getItem('zS')||'{}'),S=o=>localStorage.setItem('zS',JSON.stringify(o)),moi=()=>localStorage.getItem('zMoi')||'u',panne=()=>{if(localStorage.getItem('zPanne'))throw Error('panne')};
Object.assign(window.Cloud,{monSuivi:async()=>{panne();return moi()in L()},accepterSuivi:async(d,p,v)=>{panne();const o=L();o[moi()]||={id:moi(),a:'Lea',le:Date.now(),d,n:1,p,v,f:{},act:[],c:{}};S(o)},refuserSuivi:async()=>{panne();const o=L();delete o[moi()];S(o)},
ajouterSuivi:async(q,p,v)=>{panne();const o=L(),x=o[moi()],d=q.d;if(!x)return false;if(x.k===q.k)return true;x.k=q.k;x.n+=q.n-(d<=x.d?1:0);x.d=d;x.p=p;x.v=v;for(const k in q.f)x.f[k]=(x.f[k]||0)+q.f[k];for(const k in q.c)x.c[k]=(x.c[k]||0)+q.c[k];if(q.a)x.act=q.a;S(o);if(localStorage.getItem('zPerdu')){localStorage.removeItem('zPerdu');throw Error('réponse perdue')}return true},lireSuivis:async()=>{panne();return Object.values(L())}})})();
"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':360 if TH=='jour' else 390,'height':800},has_touch=True,device_scale_factor=int(os.environ.get('DPR','1')));pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK)
    pg.clock.install();pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html');T0=datetime.datetime.now();jour=lambda n:(T0+datetime.timedelta(days=n)).date().isoformat()
    ph=lambda n:(pg.wait_for_timeout(150),pg.screenshot(path=f'{OUT}/t122-{TH}-{n}.png'));msg=lambda:pg.inner_text('#msg') if pg.is_visible('#msg') else '';gd=lambda:pg.inner_text('#gd');S=lambda:pg.evaluate("JSON.parse(localStorage.getItem('zS')||'{}')")
    cible=lambda:pg.evaluate("[...document.querySelectorAll('#gd button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)")
    def avance(ms):
      for _ in range(ms//5000):pg.clock.run_for(5000);pg.wait_for_timeout(15)
    def ouvre(n):
      pg.clock.set_system_time(T0+datetime.timedelta(days=n));pg.reload();pg.wait_for_timeout(600);pg.clock.run_for(1500);pg.click('#wl') if pg.is_visible('#wel') else 0
    def reglage():pg.evaluate("document.querySelector('#mz').click()");pg.wait_for_timeout(150)
    pentes=lambda:(pg.evaluate("document.querySelector('#op').click()"),pg.click('#sl'),pg.click('#sl'),pg.click('#op'),pg.evaluate("document.getElementById('msg').hidden=true"))
    pg.evaluate("t=>{localStorage.zU='1';localStorage.zMoi='lea';localStorage['alpes.theme']=t;localStorage['alpes.mes.ok']='1'}",TH)
    ouvre(0);avance(140000);egal('premier jour : rien demandé',[DIT in msg() for DIT in ['avec ton pseudo']],[False]);egal('rien rangé',S(),{})
    ouvre(1);pentes();avance(15000);dit('question',msg(),'avec ton pseudo','Choisir');ph('question');pg.locator('#msg button').click();pg.wait_for_timeout(200);egal('Choisir montre le bon bouton',pg.evaluate("(()=>{const r=document.querySelectorAll('#gdb .it')[1].getBoundingClientRect();return r.top>60&&r.bottom<innerHeight})()"),True);pg.click('#gdx');avance(60000);egal('sans réponse, c’est non',S(),{})
    ouvre(2);avance(80000);egal('une seule fois','avec ton pseudo' in msg(),False);egal('toujours rien',S(),{})
    reglage();dit('page',gd(),'Avec mon pseudo','Éteint','L’éteindre efface tout cela');sw=pg.locator('#gdb .it').nth(1);sw.scroll_into_view_if_needed();ph('eteint');egal('zones',cible(),[]);egal('déborde',pg.evaluate("gdb.scrollWidth-gdb.clientWidth"),0)
    pg.evaluate("localStorage.zPanne='1'");sw.click();pg.wait_for_timeout(150);dit('panne dite',msg(),'pas marché');egal('reste éteint',sw.get_attribute('aria-checked'),'false');pg.evaluate("localStorage.removeItem('zPanne')")
    sw.click();pg.wait_for_timeout(200);egal('allumé',sw.get_attribute('aria-checked'),'true');egal('accord rangé, rien d’avant',[(x['a'],x['n'],x['f']) for x in S().values()],[('Lea',1,{})]);sw.scroll_into_view_if_needed();ph('allume')
    # Le lendemain : ce qui a servi depuis l'accord, pas avant ; puis un jour de plus
    ouvre(3);avance(70000);x=S()['lea'];egal('jour de l’accord : seulement compté',[x['n'],x['f'],x['d']],[2,{},jour(3)]);pentes();avance(5000)
    pg.evaluate("localStorage.zPanne='1'");ouvre(4);avance(20000);pg.evaluate("localStorage.removeItem('zPanne')");avance(70000);x=S()['lea'];egal('panne rattrapée',[x['n'],x['f'],x['d']],[3,{'pen':1},jour(4)]);avance(130000);egal('compté une fois',S()['lea']['n'],3)
    # La base a enregistré mais la réponse s'est perdue : renvoyé, compté une fois
    pentes();avance(5000);pg.evaluate("localStorage.zPerdu='1'");ouvre(5);avance(140000);x=S()['lea'];egal('réponse perdue',[x['n'],x['f'],pg.evaluate("localStorage.getItem('zPerdu')")],[4,{'pen':2},None])
    # Quelqu'un d'autre sur le même appareil : rien sous son pseudo, ni sous celui de Lea
    pentes();avance(5000);pg.evaluate("localStorage.zMoi='marc'");ouvre(5);pentes();avance(5000);ouvre(6);avance(70000);egal('autre compte : rien',[list(S()),S()['lea']['n']],[['lea'],4]);pg.evaluate("localStorage.zMoi='lea'");ouvre(7);avance(70000);x=S()['lea'];egal('jour partagé écarté',[x['n'],x['f']],[5,{'pen':2}])
    # Accord retiré depuis un autre appareil : pas recréé ici
    pg.evaluate("localStorage.zS0=localStorage.zS;localStorage.zS='{}'");ouvre(8);avance(70000);egal('pas recréé',[S(),pg.evaluate("localStorage['alpes.mes.ps']")],[{},'']);pg.evaluate("localStorage.zS=localStorage.zS0");pentes();avance(5000);reglage();pg.wait_for_timeout(200);egal('accord donné ailleurs',pg.locator('#gdb .it').nth(1).get_attribute('aria-checked'),'true')
    pg.click('#gdx');ouvre(9);avance(70000);egal('fait avant de connaître l’accord : pas envoyé',S()['lea']['f'],{'pen':2})
    # Sans réseau, retirer son accord vaut tout de suite, et la base suit au retour du réseau
    reglage();pg.wait_for_timeout(200);pg.evaluate("localStorage.zPanne='1'");sw=pg.locator('#gdb .it').nth(1);sw.click();pg.wait_for_timeout(200);dit('retrait sans réseau',msg(),'dès que le réseau revient');egal('éteint tout de suite',[sw.get_attribute('aria-checked'),list(S())],['false',['lea']]);pg.evaluate("localStorage.removeItem('zPanne')");pg.click('#gdx');avance(70000);ouvre(9);avance(20000);egal('effacé ensuite',[S(),pg.evaluate("localStorage['alpes.mes.ps']")],[{},''])
    reglage();pg.locator('#gdb .it').nth(1).click();pg.wait_for_timeout(200);egal('rallumé, à neuf',[(x['n'],x['f']) for x in S().values()],[(1,{})])
    # Deux appuis rapides sur le refus, sans réseau : c'est non
    pg.evaluate("localStorage.zPanne='1'");pg.evaluate("(()=>{const b=document.querySelector('#gdb .it');b.click();b.click()})()");pg.wait_for_timeout(200);egal('double appui : refusé',[pg.evaluate("localStorage['alpes.mes.ok']"),pg.locator('#gdb .it').first.get_attribute('aria-checked')],['non','false']);pg.evaluate("localStorage.removeItem('zPanne')");pg.click('#gdx');avance(70000);egal('effacé même compteur coupé',S(),{});reglage();pg.locator('#gdb .it').first.click();pg.wait_for_timeout(150);pg.locator('#gdb .it').nth(1).click();pg.wait_for_timeout(200)
    # Refuser tout compte retire aussi l'accord
    pg.locator('#gdb .it').first.click();pg.wait_for_timeout(200);egal('tout refusé',[S(),pg.locator('#gdb .it').count()],[{},1]);pg.click('#gdx')
    # L'administrateur
    pg.evaluate("([a,b])=>{localStorage.zMoi='modo';localStorage.zS=JSON.stringify({lea:{id:'lea',a:'Lea',le:Date.now(),d:a,n:12,p:'a',v:87,f:{pen:7,ref:3,gps:1},act:['ski','raq'],c:{iti:4,gro:1}},marc:{id:'marc',a:'<b>Marc</b>',le:Date.now(),d:b,n:1,p:'w',v:0,f:{},act:[],c:{}}})}",[jour(5),jour(6)])
    ouvre(9);pg.click('#fb');pg.locator('#pm button',has_text='Suivi de l’appli').click();pg.wait_for_timeout(200);pg.locator('#gdn button',has_text='Comptes').click();pg.wait_for_timeout(200);dit('comptes',gd(),'2 sur 23 comptes acceptent','Lea','12 jours d’utilisation','<b>Marc</b>');egal('dernière visite d’abord',pg.locator('#gdb .svc b').all_inner_texts(),['<b>Marc</b>','Lea']);ph('comptes');egal('zones comptes',cible(),[]);pg.locator('#gdn button',has_text='Avis').click();pg.wait_for_timeout(200);egal('onglet choisi en entier',pg.evaluate("document.querySelector('#gdn [aria-pressed=true]').getBoundingClientRect().right<=innerWidth"),True);pg.locator('#gdn button',has_text='Comptes').click();pg.wait_for_timeout(200)
    pg.locator('#gdb .svc',has_text='Lea').click();pg.wait_for_timeout(100);dit('un compte',gd(),'Calque des pentes','7 jours','Raquettes','Itinéraires enregistrés','appli Android, version 87');ph('compte');pg.evaluate('retour()');pg.wait_for_timeout(200);dit('retour à la liste',gd(),'2 sur 23')
    pg.locator('#gdb .svc').first.click();pg.wait_for_timeout(100);dit('compte vide',gd(),'Rien pour l’instant','1 jour');pg.evaluate('retour()');pg.evaluate("localStorage.zS='{}'");pg.locator('#gdn button',has_text='Comptes').click();pg.wait_for_timeout(200);dit('personne',gd(),'0 sur 23','Personne pour l’instant')
    c.close()
  print('errors',er)
