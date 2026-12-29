# Refuges ajoutés par les utilisateurs : ajouter (sur place, doublon, photo), repères, retours, signaler, modérer. La base est factice ; les vraies règles sont essayées par sites.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t56.py')).read().split('\nwith sync_playwright')[0])
import time
MOCK+="""
(()=>{const K='zS',G=()=>JSON.parse(localStorage.getItem(K)||'{"S":{},"R":{},"ph":{}}'),W=d=>localStorage.setItem(K,JSON.stringify(d)),moi=()=>localStorage.getItem('zU')?(localStorage.getItem('zMoi')||'u'):null,L=()=>Object.values(G().S),B=a=>new Uint8Array(a);window.__q=0;
Object.assign(window.Cloud,{sitesDe:async K=>{window.__q++;if(localStorage.getItem('zPanneS'))throw Error('panne');return L().filter(s=>K.includes(s.c)&&!s.masque)},mesSites:async()=>L().filter(s=>s.u===moi()),unSite:async i=>G().S[i]||null,photoSite:async(i,k)=>G().ph[i]?B(G().ph[i][k==='v'?1:0]):null,monRetour:async i=>G().R[i+'/'+moi()]??null,
ajouterSite:async(id,o,f,a)=>{const D=G();if(L().filter(s=>s.u===moi()&&s.vu-s.nv<2).length>2)throw{code:'plein'};window.__envoi=o;D.S[id]={...o,id,u:moi(),a,k:'0',le:Date.now(),vu:0,nv:0,der:o.d,masque:false,retire:false,sig:0,raison:'',rev:false,tenu:false};D.ph[id]=f.map(x=>Array.from(x));W(D);return D.S[id]},
direSite:async(i,v,j)=>{const D=G(),s=D.S[i];if(!s)throw{code:'parti'};const k=i+'/'+moi(),a=D.R[k];s.vu+=(v?1:0)-(a===true?1:0);s.nv+=(v?0:1)-(a===false?1:0);s.masque=!s.tenu&&s.nv-s.vu>2;s.rev=s.rev||s.masque;window.__j=j;if(v&&j>s.der)s.der=j;D.R[k]=v;W(D);return{...s}},
effacerSite:async i=>{const D=G();delete D.S[i];W(D)},signalerSite:async(i,m)=>{const D=G(),s=D.S[i];s.sig++;s.raison=m;s.rev=true;s.masque=s.sig>2;W(D)},sitesARelire:async()=>L().filter(s=>s.rev),
jugerSite:async(s,g)=>{const D=G();Object.assign(D.S[s.id],g?{masque:false,sig:0,raison:'',rev:false,tenu:true}:{masque:true,retire:true,rev:false,n:'',e:{}});W(D)}})})();
"""
AN=365*864e5;NOW=time.time()*1000
def site(i,n,la,lo,vu=0,nv=0,**k):return {'id':i,'u':'lea','a':'Lea_randos','n':n,'t':'cab','la':la,'lo':lo,'al':2210,'c':'13/91','p':4,'e':{'poele':True,'gaz':False},'d':DD(-30),'k':'0','le':NOW-30*864e5,'vu':vu,'nv':nv,'der':DD(-30),'masque':False,'retire':False,'sig':0,'raison':'','rev':False,'tenu':False,**k}
S0={'S':{s['id']:s for s in (site('s1','Cabane <b>x</b> du Test',45.9120,6.8840,1),site('s2','Bivouac Confirmé',45.8990,6.8840,3,1,t='biv',der=DD(0)),site('s3','Vieil Abri',45.9050,6.8925,6,0,t='abr',le=NOW-10*864e5,der=DD(-1100)),site('s4','Masqué Secret',45.905,6.872,0,3,masque=True,rev=True))},'R':{},'ph':{i:[VIG,VIG] for i in ('s1','s2','s3','s4')}}
VUE='[45.905,6.884,14]'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':int(os.environ.get('W',390)),'height':int(os.environ.get('HT',800))},has_touch=True,permissions=['geolocation'],geolocation={'latitude':45.95,'longitude':6.95,'accuracy':10});pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,s,t,v])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage.zS=JSON.stringify(s);localStorage['alpes.theme']=t;localStorage['alpes.view']=v}",[D0,S0,TH,VUE])
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t127-{TH}-{N[0]:02d}-{n}.png')
    kl=lambda:re.sub('[\u00a0\u202f]',' ',pg.inner_text('#kl'));gd=lambda:pg.inner_text('#gd').replace('\u00a0',' ');msg=lambda:pg.inner_text('#msg').replace('\u00a0',' ');base=lambda:pg.evaluate("JSON.parse(localStorage.zS).S")
    ici=lambda la,lo,a=10:(c.set_geolocation({'latitude':la,'longitude':lo,'accuracy':a}),pg.wait_for_timeout(300))
    xy=lambda la,lo:pg.evaluate("([a,b])=>{const n=256*2**14,p=([la,lo])=>{const s=Math.sin(la*Math.PI/180);return[(lo+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]},[x,y]=p([a,b]),[u,v]=p([45.905,6.884]);return[innerWidth/2+x-u,innerHeight/2+y-v]}",[la,lo])
    def ouvrir():
      pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0;pg.evaluate("{const r=document.querySelector('#ri');r.getAttribute('aria-pressed')==='true'||r.click()}");pg.wait_for_timeout(1500)
    def aller(la,lo,droit=False):pg.evaluate("v=>{localStorage['alpes.view']=v}",VUE);ouvrir();x,y=xy(la,lo);pg.mouse.click(x,y,button='right' if droit else 'left');pg.wait_for_timeout(700)
    large=lambda n,z='kl':egal('déborde : '+n,pg.evaluate(f"document.querySelector('#{z}').scrollWidth-document.querySelector('#{z}').clientWidth"),0)
    petits=lambda n,z='kl':egal('zones à toucher : '+n,pg.evaluate(f"[...document.querySelectorAll('#{z} button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[])

    # Carte et légende
    ouvrir();egal('repères',sorted(pg.evaluate("[...document.querySelectorAll('.leaflet-marker-icon.rif.u')].map(e=>e.classList.contains('a')+' '+(e.textContent||''))")),['false Bivouac Confirmé','false Vieil Abri','true Cabane <b>x</b> du Test']);q=pg.evaluate('__q');ph('carte')
    pg.locator('#msg button',has_text='Légende').click();dit('légende',kl(),'Ajouté par un utilisateur, confirmé','Ajouté par un utilisateur, à confirmer','Ajouter un refuge qui manque');large('légende');ph('legende');pg.locator('#kl .rm').click();dit('comment faire',msg(),'Garde le doigt appuyé')
    ouvrir();egal('gardé sur l’appareil : rien n’est redemandé',pg.evaluate('__q'),0)

    # Fiche d'un autre, sans compte
    aller(45.9120,6.8840);dit('fiche à confirmer',kl(),'Cabane <b>x</b> du Test','Cabane, site ajouté par un utilisateur','À confirmer','1 personne l’a vu','Ne compte pas dessus pour dormir','Je l’ai vu','Introuvable','Chauffage','Non précisé','Lea_randos','non vérifié');petits('fiche');large('fiche');ph('fiche');pg.evaluate("kl.scrollTop=9999");ph('fiche-bas')
    pg.locator('#kl .rp button').click();pg.wait_for_timeout(300);egal('photo en grand',pg.locator('#gdb .grd').count(),1);pg.evaluate('retour()');pg.wait_for_timeout(300);dit('retour à la fiche',kl(),'À confirmer')
    pg.locator('.vuq button').first.click();dit('compte demandé',pg.inner_text('#gt'),'Pour confirmer un refuge, il faut un compte');pg.click('#gto');pg.wait_for_timeout(600)
    pg.fill('#ap','Thib');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(900);pg.click('#wl') if pg.is_visible('#wel') else 0;egal('profil créé : la page se ferme',pg.is_visible('#gd'),False);dit('et le contrôle a lieu',msg(),'Tu n’es pas sur place');egal('loin : rien compté',base()['s1']['vu'],1)
    aller(45.9120,6.8840);pg.locator('.vuq button').first.click();pg.wait_for_timeout(500);dit('loin : refusé',msg(),'Tu n’es pas sur place','moins de 200 m');ph('loin')
    ici(45.9121,6.8841,400);pg.wait_for_timeout(200);pg.locator('.vuq button').first.click();pg.wait_for_timeout(500);egal('imprécis : rien compté',base()['s1']['vu'],1)
    ici(45.9121,6.8841);aller(45.9120,6.8840);pg.locator('.vuq button').first.click();pg.wait_for_timeout(600);dit('confirmé',kl(),'Confirmé','2 personnes l’ont vu');egal('mon choix',pg.locator('.vuq [aria-pressed=true]').inner_text(),'Je l’ai vu');egal('repère plein',pg.locator('.leaflet-marker-icon.rif.u.a').count(),0);ph('confirme')
    pg.locator('.vuq button').nth(1).click();pg.wait_for_timeout(600);dit('je change d’avis',kl(),'À confirmer','1 personne l’a vu, 1 ne l’a pas trouvé');egal('un seul retour par compte',[base()['s1'][k] for k in ('vu','nv')],[1,1])
    aller(45.9050,6.8925);dit('sans nouvelles',kl(),'Bien confirmé, à revérifier','Plus de nouvelles depuis');ph('vieux')

    # Ajouter
    ici(45.95,6.95);aller(45.8950,6.8840,True);egal('bouton sur le point',pg.is_visible('#pj'),True);petits('point','pin');ph('point');pg.click('#pj');pg.wait_for_timeout(1500)
    dit('pas sur place',gd(),'Tu n’es pas sur place','moins de 200 m','Ajout impossible ici','Vérifier à nouveau');egal('bloqué',pg.is_disabled('#gdb>.bt'),True);ph('ajout-loin')
    pg.fill('#un','Cabane du Berger');ici(45.8951,6.8841);pg.locator('.ctl~.b2').click();pg.wait_for_timeout(1500);dit('sur place',gd(),'Tu es sur place','Cherché dans : Refuges.info','ajouts des utilisateurs','Un autre refuge est tout près','Voir Bivouac Confirmé','Ajoute une photo');egal('nom gardé',pg.input_value('#un'),'Cabane du Berger')
    pg.fill('#un','Putain de cabane');pg.set_input_files('#uf',PH);pg.wait_for_function("document.querySelectorAll('#gdb .ph img').length===1",timeout=60000);pg.wait_for_timeout(300);pg.click('#gdb>.bt');dit('nom refusé',gd(),'« putain » n’est pas permis');egal('rien envoyé',len(base()),4)
    pg.fill('#un','Cabane du Berger');pg.locator('#gdb .tg button',has_text='Abri').click();pg.fill('#up','6');pg.locator('#gdb .ch button').nth(6).click();petits('formulaire','gdb');large('formulaire','gdb');pg.evaluate("gd.scrollTop=0");ph('ajout');pg.evaluate("gd.scrollTop=9999");ph('ajout-bas')
    pg.evaluate("window.__a=Cloud.ajouterSite;Cloud.ajouterSite=async()=>{throw{code:'plein'}};0");pg.click('#gdb>.bt');pg.wait_for_timeout(500);dit('trois en attente',msg(),'déjà trois refuges à confirmer');egal('saisie gardée',pg.input_value('#un'),'Cabane du Berger');pg.evaluate('Cloud.ajouterSite=__a;0')
    pg.click('#gdb>.bt');pg.wait_for_timeout(900);dit('ajouté',kl(),'Cabane du Berger','Abri, site ajouté par un utilisateur','À confirmer','Personne d’autre ne l’a confirmé','C’est toi qui l’as ajouté','Supprimer ce refuge');egal('pas de retour sur le sien',pg.locator('.vuq').count(),0);dit('message',msg(),'Refuge ajouté');ph('ajoute')
    e=pg.evaluate('__envoi');egal('envoyé, sans ma position',[sorted(e),abs(e['la']-45.895)<2e-4,e['c'],e['p'],e['e'],e['t'],e['d']],[['al','c','d','e','la','lo','n','p','t'],True,'13/91',6,{'poele':True},'abr',DD(0)])
    aller(45.8952,6.8842,True);pg.click('#pj');pg.wait_for_timeout(1500);dit('doublon refusé',gd(),'Déjà sur la carte','Ajoute plutôt ton passage','Voir Cabane du Berger');egal('bloqué',pg.is_disabled('#gdb>.bt'),True);ph('doublon');pg.locator('.ctl .lr').first.click();pg.wait_for_timeout(500);dit('fiche du doublon',kl(),'Cabane du Berger')
    S=pg.locator('#kl .rm.d');S.click();egal('deux touches',len(base()),5);S.click();pg.wait_for_timeout(500);egal('supprimé',len(base()),4);egal('parti de la carte',pg.locator('.leaflet-marker-icon.rif.u',has_text='Berger').count(),0)
    # Effacé par son auteur pendant que la carte le montre encore ; réponse donnée pendant que la photo arrive
    ici(45.8991,6.8841);aller(45.8990,6.8840);pg.evaluate("window.__p=Cloud.photoSite;window.__u=Cloud.unSite;Cloud.photoSite=(i,k)=>new Promise(r=>setTimeout(r,2500,null));0");pg.evaluate("document.querySelector('#kl .cx').click()");pg.wait_for_timeout(300);x,y=pg.evaluate("(()=>{const r=[...document.querySelectorAll('.rif.u')].find(e=>e.textContent.includes('Confirmé')).getBoundingClientRect();return[r.x+15,r.y+15]})()");pg.evaluate("caches.keys()");pg.mouse.click(x,y);pg.wait_for_timeout(400);pg.locator('.vuq button').first.click();pg.wait_for_timeout(500);dit('réponse comptée',kl(),'4 personnes l’ont vu');pg.wait_for_timeout(2300);dit('la lecture lente ne l’efface pas',kl(),'4 personnes l’ont vu');egal('mon choix reste',pg.locator('.vuq [aria-pressed=true]').count(),1);egal('jour envoyé',pg.evaluate('__j'),DD(0));pg.evaluate("Cloud.photoSite=__p;0")
    pg.evaluate("{const d=JSON.parse(localStorage.zS);window.__s3=d.S.s3;delete d.S.s3;localStorage.zS=JSON.stringify(d)}");s3=pg.evaluate("__s3");aller(45.9050,6.8925);dit('effacé entre-temps',msg(),'n’est plus sur la carte');egal('repère parti',pg.locator('.rif.u',has_text='Vieil').count(),0)
    # Une sortie enregistrée qui y passe vaut présence, un GPX importé non
    ici(45.95,6.95)
    SUR=[[45.892+i*.001,6.884,2000] for i in range(6)];gp=lambda j:json.dumps({'d':9000,'u':500,'dur':7200,'t0':NOW-j*864e5});NON='Tu n’es pas sur place'
    for gps,pts,mot in ((None,SUR,NON),(gp(500),SUR,NON),(gp(5),[[45.880,6.884,2000],[45.910,6.8845,2100]],NON),(gp(5),SUR,'Tu y es passé')):
      pg.evaluate("([g,pts])=>{const d=JSON.parse(localStorage.zD||'{}');d.routes={r1:{name:'Tour du berger',act:'rando',km:9,up:500,maj:1,dossier:'',data:JSON.stringify({segs:[{pts:pts}]}),...(g?{gps:g}:{})}};localStorage.zD=JSON.stringify(d)}",[gps,pts]);aller(45.8952,6.8842,True);pg.click('#pj');pg.wait_for_timeout(1500);dit('sortie : '+mot,gd(),mot)
    pg.evaluate("localStorage.zPanneS='1'")
    aller(45.8952,6.8842,True);pg.click('#pj');pg.wait_for_timeout(1500);dit('sortie enregistrée',gd(),'Tu y es passé','Tour du berger');dit('doublons non vérifiés : bloqué',gd(),'Doublons pas vérifiés','Ajout impossible ici');pg.evaluate("localStorage.removeItem('zPanneS')")

    # Trois « introuvable » de trop : masqué. Puis signaler, et le modérateur
    pg.evaluate("{const d=JSON.parse(localStorage.zS);Object.assign(d.S.s1,{vu:0,nv:2});d.R={};localStorage.zS=JSON.stringify(d);caches.keys().then(K=>K.map(k=>caches.delete(k)))}");ici(45.9121,6.8841);aller(45.9120,6.8840);dit('contesté',kl(),'Contesté');ph('conteste');pg.locator('.vuq button').nth(1).click();pg.wait_for_timeout(600);dit('masqué',msg(),'masqué, une personne va vérifier');egal('à relire',[base()['s1'][k] for k in ('masque','rev')],[True,True])
    aller(45.8990,6.8840);pg.locator('#kl .lr',has_text='Signaler').click();pg.wait_for_timeout(300);dit('signaler',gd(),'Refuge ajouté de Lea_randos','Il disparaît tout de suite pour toi');pg.locator('.mo button',has_text='Faux').click();pg.click('#gdb .bt');pg.wait_for_timeout(500);egal('disparu pour moi',pg.locator('.leaflet-marker-icon.rif.u',has_text='Confirmé').count(),0);egal('signalé',[base()['s2'][k] for k in ('sig','rev','masque')],[1,True,False])
    pg.evaluate("localStorage.zMoi='modo';localStorage.zModo='1'");ouvrir();pg.click('#fb');dit('profil du modérateur',pg.inner_text('#pm'),'3 publications à relire');pg.locator('#pm button',has_text='Modération').click();pg.wait_for_timeout(500);dit('à relire',gd(),'Masqué Secret','Refuge ajouté par Lea_randos','Encore visible','Signalé 1 fois. Raison : faux ou dangereux','Bloquer Lea_randos');large('modération','gdb');ph('moderation')
    x=pg.locator('#gdb section',has_text='Bivouac Confirmé');x.locator('button',has_text='Garder').click();pg.wait_for_timeout(300);egal('gardé',base()['s2']['tenu'],True);x=pg.locator('#gdb section',has_text='Masqué Secret');r=x.locator('.du button').nth(1);r.click();r.click();pg.wait_for_timeout(300);egal('retiré',[base()['s4'][k] for k in ('retire','n')],[True,'']);dit('il en reste un',gd(),'du Test')
    c.close()
  b.close()
print('errors',er)
