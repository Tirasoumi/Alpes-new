# Groupes d'amis : créer, inviter, rejoindre par lien, photo, gérer, retirer, quitter. La base est factice ; les vraies règles sont essayées par groupes.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
MOCK=MOCK.replace("uid:'u'","uid:localStorage.getItem('zMoi')||'u'")+"""
(()=>{const lire=()=>JSON.parse(localStorage.getItem('zG')||'null')||{G:{},prof:{},ph:{}},ab=new Set(),S=d=>{localStorage.setItem('zG',JSON.stringify(d));ab.forEach(f=>f())},moi=()=>localStorage.getItem('zU')?(localStorage.getItem('zMoi')||'u'):null,o=b=>b&&Array.from(b),B=a=>a?new Uint8Array(a):null,non=()=>{throw{code:'permission-denied'}},code=()=>Array.from({length:10},()=>'ABCDEFGH23456789'[Math.random()*16|0]).join('');
const ici=f=>async(...a)=>{if(localStorage.getItem('zPanne'))throw{code:'unavailable'};return f(...a)};
Object.assign(window.Cloud,{profil:async()=>lire().prof[moi()]||null,maPhoto:async()=>B(lire().ph[moi()]),moderateur:async()=>false,
mesGroupes:ici(async()=>Object.entries(lire().G).filter(([,g])=>g.m[moi()]).map(([id,g])=>({id,nom:g.nom}))),
creerGroupe:ici(async(nom,s,a)=>{const d=lire(),id='g'+Object.keys(d.G).length;d.G[id]={nom,u:moi(),code:code(),sj:[s],vit:false,ch:{k:[]},m:{[moi()]:{a,p:d.ph[moi()]||null,le:Date.now()}}};S(d);return id}),
chercherCode:ici(async c=>{const e=Object.entries(lire().G).find(([,g])=>g.code===c);return e?{id:e[0],nom:e[1].nom,code:c}:null}),
rejoindre:ici(async(i,a)=>{const d=lire(),g=d.G[i.id];if(!g||g.code!==i.code||Object.keys(g.m).length>=12)non();g.m[moi()]={a,p:d.ph[moi()]||null,le:Date.now()};S(d)}),
suivreGroupe:(id,n,perdu,f)=>{if(localStorage.getItem('zPanne')){setTimeout(f,50);return()=>{}}const g=()=>{const v=lire().G[id];if(!v||!v.m[moi()])return perdu();n({...v,id,moi:moi(),membres:Object.entries(v.m).map(([u,m])=>({u,a:m.a,p:B(m.p),le:m.le})).sort((a,b)=>a.le-b.le)})};ab.add(g);window.__ecoutes=ab;setTimeout(g,60);return()=>ab.delete(g)},
oublierGroupe:async()=>{},reglerGroupe:ici(async(G,v)=>{const d=lire();Object.assign(d.G[G.id],v);S(d)}),choisirDefis:ici(async(G,k)=>{const d=lire();Object.assign(d.G[G.id],{ch:{k,u:moi(),le:Date.now()},vit:k.includes('v')||k.includes('t')});S(d)}),renouveler:ici(async G=>{const d=lire();d.G[G.id].code=code();S(d)}),
retirer:ici(async(G,u)=>{const d=lire();delete d.G[G.id].m[u];d.G[G.id].code=code();S(d)}),supprimerGroupe:ici(async g=>{const d=lire();delete d.G[g];S(d)}),
quitter:ici(async g=>{const d=lire(),v=d.G[g];delete v.m[moi()];const k=Object.entries(v.m).sort((a,b)=>a[1].le-b[1].le)[0];if(!k)delete d.G[g];else if(v.u===moi())v.u=k[0];S(d)}),
changerFiche:ici(async(a,r,p)=>{const d=lire();d.prof[moi()]={n:0,...d.prof[moi()],pseudo:a,regl:r};d.ph[moi()]=o(p);window.__photo=p?.length;for(const g of Object.values(d.G))if(g.m[moi()])Object.assign(g.m[moi()],{a,p:o(p)});S(d)})})})();
"""
# Le vrai dessin du QR code, pris dans firebase.js
QR=open(os.path.join(ICI,'..','..','firebase.js')).read()
def img(c,w=900,h=600):
  a=np.zeros((h,w,3))+np.array(c);a[:,w//2-60:w//2+60]=(235,200,170);q=io.BytesIO();Image.fromarray(a.astype('uint8')).save(q,'JPEG');return q.getvalue()
NOMS=['Léa','Nico','Inès','Zoé','Marmotte73','Gus','Max_le_descendeur']
OUT=os.environ.get('OUT','/tmp/essais');er=[]
def egal(n,a,b):
  print(('ok   ' if a==b else 'NON  ')+n,'' if a==b else f'{a!r} au lieu de {b!r}')
  if a!=b:er.append(n)
def dit(n,ou,*mots):
  m=[x for x in mots if x not in ou];print(('ok   ' if not m else 'NON  ')+n,m or '')
  if m:er.append(f'{n} : manque {m}')
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for TH in [a for a in sys.argv[1:] if a in ('jour','nuit')] or ('jour','nuit'):
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True,permissions=['clipboard-read','clipboard-write']);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script("(()=>{"+QR+";window.__qr=Cloud.qr})();");pg.add_init_script(MOCK+"window.Cloud.qr=window.__qr;delete navigator.__proto__.share;");pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("t=>{localStorage.clear();localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]'}",TH);pg.reload();pg.wait_for_timeout(1200)
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/t58-{TH}-{N[0]:02d}-{n}.png')
    gd=lambda:pg.inner_text('#gd');msg=lambda:pg.evaluate("(()=>{const r=msg.getBoundingClientRect(),e=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2)[0];return !msg.hidden&&(e===msg||msg.contains(e))?msg.innerText:'(caché) '})()");bt=lambda t:pg.locator('#gdb button',has_text=t).last;G=lambda k='':pg.evaluate("k=>{const g=JSON.parse(localStorage.zG).G.g0;return k?g?.[k]:g}",k)
    def zones(n):egal('zones à toucher : '+n,pg.evaluate("[...document.querySelectorAll('#gd button,#gd label.chx')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde : '+n,pg.evaluate("gd.scrollWidth-gd.clientWidth"),0)
    def fermeWel():
      if pg.is_visible('#wel'):pg.click('#wl')
    # Sans compte
    pg.click('#fb');dit('rubrique du profil',pg.inner_text('#pm'),'Mes groupes');ph('profil');pg.locator('#pm button',has_text='Mes groupes').click();dit('sans compte',gd(),'Sortir entre amis','Créer un groupe','J’ai un code');ph('vide');bt('Créer un groupe').click();dit('compte demandé',pg.inner_text('#gt'),'Pour créer un groupe, il faut un compte');pg.click('#gto');pg.wait_for_timeout(500)
    dit('pseudo à la création',gd(),'Ton pseudo','15 ans');pg.fill('#ap','Thibault');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(400);fermeWel()
    # Créer
    dit('formulaire',gd(),'Nom du groupe','Premier jour');bt('Créer le groupe').click();dit('nom exigé',gd(),'Donne un nom');pg.fill('#grn','Bande de connards');bt('Créer le groupe').click();dit('mot refusé',gd(),'n’est pas permis')
    pg.fill('#grn','La Plagne');pg.fill('#grd','2026-12-26');pg.fill('#grf','2026-12-20');bt('Créer le groupe').click();dit('dates à l’envers',gd(),'Vérifie les dates');pg.fill('#grf','2027-01-02');zones('créer');ph('creer');bt('Créer le groupe').click();pg.wait_for_timeout(500)
    dit('page du groupe',gd(),'La Plagne','Du 26 décembre 2026 au 2 janvier 2027','Tu es seul','créateur','Gérer le groupe');dit('message',msg(),'Groupe créé');ph('seul')
    # Inviter
    bt('Inviter quelqu’un').click();code=G('code');beau=code[:4]+' '+code[4:8]+' '+code[8:];dit('code affiché',gd(),beau);egal('QR dessiné',pg.evaluate("document.querySelector('#gdb .qr path').getAttribute('d').length>2000"),True);zones('inviter');ph('inviter')
    bt('Envoyer le lien').click();pg.wait_for_timeout(200);dit('lien copié',pg.evaluate('navigator.clipboard.readText()'),'https://tirasoumi.github.io/Alpes-new/#groupe='+code,beau);bt('Copier le code').click();pg.wait_for_timeout(200);egal('code copié',pg.evaluate('navigator.clipboard.readText()'),beau);pg.click('#gdx')
    # Huit membres
    pg.evaluate("([N,P])=>{const d=JSON.parse(localStorage.zG);N.forEach((a,i)=>{d.G.g0.m['m'+i]={a,p:P[i],le:Date.now()+i+1};d.prof['m'+i]={pseudo:a,regl:1,n:0};d.ph['m'+i]=P[i]});localStorage.zG=JSON.stringify(d);__ecoutes.forEach(f=>f())}",[NOMS,[list(img(x,200,200)) if x else None for x in ((60,120,170),(150,60,50),None,(90,70,140),(70,130,90),None,(180,140,60))]])
    pg.wait_for_timeout(300);dit('huit membres, en direct',gd(),'8 membres','Toi',*NOMS);egal('portraits',pg.locator('.grm img').count(),5);zones('groupe');ph('groupe');pg.evaluate("gd.scrollTop=9999");ph('groupe-bas')
    # Photo et pseudo
    bt('Mon pseudo et ma photo').click();dit('ma fiche',gd(),'Facultative','Choisir une photo');pg.set_input_files('#gri',{'name':'moi.jpg','mimeType':'image/jpeg','buffer':img((100,150,200))});pg.wait_for_selector('.moi2 img',timeout=60000);zones('fiche');ph('fiche')
    pg.evaluate("window.__j=FiltrePhotos.juger;window.FiltrePhotos={juger:async()=>({porno:.9,dessinX:0,sexy:0})}");pg.set_input_files('#gri',{'name':'non.jpg','mimeType':'image/jpeg','buffer':img((200,50,50))});pg.wait_for_timeout(500);dit('photo refusée',gd(),'Photo refusée');egal('ancienne photo gardée',pg.locator('.moi2 img').count(),1);pg.evaluate("window.FiltrePhotos={juger:window.__j}")
    pg.fill('#ap','Putain_74');bt('Enregistrer').click();dit('pseudo refusé',gd(),'Ce pseudo n’est pas permis');pg.fill('#ap','Thib74');bt('Enregistrer').click();pg.wait_for_timeout(400);egal('photo réduite',0<pg.evaluate('__photo')<=38000,True);egal('pseudo partout',G('m')['u']['a'],'Thib74');egal('revenu au groupe',pg.inner_text('#gdh'),'La Plagne');egal('six portraits',pg.locator('.grm img').count(),6)
    # Gérer
    bt('Gérer le groupe').click();egal('gérer : en haut',pg.evaluate('gd.scrollTop'),0);dit('gérer',gd(),'Tout le monde propose','Renouveler le code','Supprimer le groupe');zones('gérer');ph('gerer');pg.evaluate("gd.scrollTop=420");ph('gerer-membres')
    pg.fill('#grn','Les Plagnards');pg.locator('#gdb .bt',has_text='Enregistrer').click();pg.wait_for_timeout(300);egal('renommé',G('nom'),'Les Plagnards')
    pg.click('#gdx');pg.wait_for_timeout(200);bt('Membres et rôles').click();retire=lambda q:pg.locator('.mlg',has_text=q).locator('button').click();retire('Gus');R=pg.locator('#gdb .b2.w');R.click();egal('deux touches','m5' in G('m'),True);R.click();pg.wait_for_timeout(400);egal('Gus retiré','m5' in G('m'),False);egal('code changé',G('code')!=code,True);dit('dit',msg(),'Gus ne fait plus partie');c2=G('code');egal('revenu aux membres',pg.inner_text('#gdh'),'Membres et rôles');pg.click('#gdx');pg.wait_for_timeout(200);bt('Gérer le groupe').click();K=pg.locator('#gdb .du button').first;K.click();K.click();pg.wait_for_timeout(300);egal('code renouvelé',G('code')!=c2,True)
    # Hors réseau : rien ne part en cachette
    pg.click('#gdx');pg.wait_for_timeout(200);bt('Membres et rôles').click();retire('Zoé');c.set_offline(True);R.click();R.click();pg.wait_for_timeout(200);dit('hors réseau',msg(),'Il faut du réseau');egal('Zoé reste','m3' in G('m'),True);c.set_offline(False)
    pg.click('#gdx');pg.click('#gdx');pg.click('#gdx');pg.wait_for_timeout(300);dit('retour à la liste',gd(),'Mes groupes','Les Plagnards');egal('écoute coupée',pg.evaluate('__ecoutes.size'),0);ph('liste')
    # Un ami arrive par le lien, sans compte
    def autre(u,h='',compte=True):
      pg.evaluate("([u,c])=>{localStorage.zMoi=u;c?localStorage.zU='1':localStorage.removeItem('zU')}",[u,compte]);N[0]+=0;pg.goto(f'http://localhost:8124/index.html?{u}{h}');pg.wait_for_timeout(1500)
    code=G('code');autre('ami','#groupe='+code,False);dit('invité sans compte',pg.inner_text('#gt'),'Un ami t’invite');ph('invite');pg.click('#gto');pg.wait_for_timeout(500);pg.fill('#ap','Paul');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');pg.wait_for_timeout(600);fermeWel()
    dit('accueil',gd(),'Les Plagnards','« Paul »','Ta position reste éteinte');egal('code retiré de l’adresse',pg.evaluate('location.hash'),'');zones('accueil');ph('accueil');bt('Rejoindre le groupe').click();pg.wait_for_timeout(400);dit('entré',gd(),'8 membres','Léa');egal('pas de gestion','Gérer le groupe' in gd(),False);dit('bienvenue',msg(),'Bienvenue')
    # Retiré pendant qu'il regarde
    pg.evaluate("(()=>{const d=JSON.parse(localStorage.zG);delete d.G.g0.m.ami;localStorage.zG=JSON.stringify(d);[...__ecoutes].forEach(f=>f())})()");pg.wait_for_timeout(400);dit('prévenu',msg(),'Tu ne fais plus partie');egal('plus rien à lire','Léa' in gd(),False)
    # Code tapé à la main
    bt('J’ai un code').click();pg.fill('#grc','abc');bt('Continuer').click();dit('code trop court',gd(),'dix lettres');pg.fill('#grc','AAAA AAAA AA');bt('Continuer').click();pg.wait_for_timeout(200);dit('code inconnu',gd(),'Aucun groupe avec ce code');ph('code');pg.fill('#grc',(code[:4]+' '+code[4:8]+' '+code[8:]).lower());bt('Continuer').click();pg.wait_for_timeout(300);dit('minuscules acceptées',gd(),'Rejoindre le groupe');pg.evaluate('window.retour()');pg.wait_for_timeout(200);egal('retour : le code',pg.is_visible('#grc'),True)
    # Le créateur s'en va, la main passe
    autre('u');pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Les Plagnards').click();pg.wait_for_timeout(300);bt('Quitter le groupe').click();dit('suite annoncée',gd(),'Léa prendra la suite');ph('quitter');pg.locator('#gdb .bt').click();pg.wait_for_timeout(400);dit('parti',msg(),'Tu as quitté');egal('Léa créatrice',G('u'),'m0')
    # Léa supprime
    autre('m0');pg.click('#fb');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);bt('Les Plagnards').click();pg.wait_for_timeout(300);bt('Gérer le groupe').click();S=pg.locator('#gdb .b2.w');S.click();S.click();pg.wait_for_timeout(400);dit('supprimé',msg(),'Groupe supprimé');egal('plus de groupe',G(),None)
    pg.evaluate("localStorage.zPanne='1'");pg.click('#gdx');pg.locator('#pm button',has_text='Mes groupes').click();pg.wait_for_timeout(300);dit('panne',gd(),'n’ont pas pu être lus','Réessayer');c.close()
  print('errors',er)
