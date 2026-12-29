# Refuges, onglet Communauté : lire, règlement, publier, filtres, signaler, contester, modérer. La base est factice ; les vraies règles sont essayées par regles.mjs
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t55.py')).read().split('with sync_playwright')[0])
MOCK=MOCK.replace("uid:'u'","uid:localStorage.getItem('zMoi')||'u'")+"""
(()=>{const K='zC',lire=()=>JSON.parse(localStorage.getItem(K)||'null')||{P:{},prof:{},cont:{},sig:{},bloq:{},ph:{}},G=()=>lire(),S=d=>{localStorage.setItem(K,JSON.stringify(d));ab.forEach(f=>f())},ab=new Set(),moi=()=>localStorage.getItem('zU')?(localStorage.getItem('zMoi')||'u'):null,o=b=>Array.from(b),B=a=>new Uint8Array(a),vu=(p,id)=>({...p,id,v:p.v.map(B)});
Object.assign(window.Cloud,{profil:async()=>G().prof[moi()]||null,maPhoto:async()=>null,changerFiche:async(pseudo,regl)=>{const d=G();d.prof[moi()]={pseudo,regl,n:0};S(d)},moderateur:async()=>!!localStorage.getItem('zModo'),
compter:async r=>Object.values(G().P).filter(p=>p.r==r&&!p.masque).length,
suivre:(r,n,f)=>{if(localStorage.getItem('zPanne')){setTimeout(f,50);return()=>{}}const g=()=>n(Object.entries(G().P).filter(([,p])=>p.r==r&&(!p.masque||p.u===moi())).map(([i,p])=>vu(p,i)));ab.add(g);setTimeout(g,60);return()=>ab.delete(g)},
photo:async(r,p,i)=>{const b=G().ph[p+'/'+i];return b?B(b):null},
publier:async(r,{id,d,s,e,t},ph,anc,a)=>{const D=G(),v=ph.map(p=>o(p[1]));window.__tailles=ph.map(p=>[p[0].length,p[1].length]);D.P[id]=anc?{...D.P[id],d,s,e,t,v,...(anc.masque?{masque:false,n:0,raison:'',corr:true}:{})}:{r:String(r),u:moi(),a,d,s,e,t,v,masque:false,n:0,raison:'',corr:false,retire:false};ph.forEach((p,i)=>D.ph[id+'/'+i]=o(p[0]));S(D)},
effacer:async(r,p)=>{const D=G();delete D.P[p];S(D)},signaler:async(r,p,m)=>{const D=G(),q=D.P[p];q.n++;q.raison=m;q.masque=q.n>=3;S(D)},
contestee:async p=>!!G().cont[p],contester:async(r,p,nom)=>{const D=G();D.cont[p]={r:String(r),nom,u:moi()};S(D)},contestations:async()=>Object.entries(G().cont).map(([id,c])=>({...c,id,p:G().P[id]?vu(G().P[id],id):null})),
juger:async(c,g)=>{const D=G();if(D.P[c.id])Object.assign(D.P[c.id],g?{masque:false,n:0,raison:''}:{masque:true,retire:true,t:'',e:{},v:[]});delete D.cont[c.id];S(D)},bloquer:async u=>{const D=G();D.bloq[u]=1;S(D)}})})();
"""
q=io.BytesIO();Image.fromarray((np.dstack([np.full((1500,2000),70),np.tile(np.arange(2000)%200,(1500,1)),np.full((1500,2000),190)])).astype('uint8')).save(q,'JPEG');PH={'name':'dortoir.jpg','mimeType':'image/jpeg','buffer':q.getvalue()}
q2=io.BytesIO();Image.new('RGB',(320,220),(120,90,60)).save(q2,'JPEG');VIG=list(q2.getvalue())
def pas(u,a,d,s,e,t,v=0,**k):return {'r':'2','u':u,'a':a,'d':d,'s':s,'e':e,'t':t,'v':[VIG]*v,'masque':False,'n':0,'raison':'','corr':False,'retire':False,**k}
D0={'P':{'a1':pas('lea','Lea_randos',DD(-40),'h',{'couv':True,'poele':True,'gaz':False},'Local d’hiver ouvert. <b>x</b>',2),'a2':pas('marc','Marco74',DD(-120),'g',{'eau':False,'douche':True},'Source à sec.',1),'a3':pas('tom','Tom',DD(-200),'h',{'bois':True},'Beaucoup de bois.',n=2),'a4':pas('zoe','Zoe',DD(-9),'h',{},'Invisible',masque=True)},'prof':{u:{'pseudo':n,'regl':1,'n':1} for u,n in (('tom','Tom'),('modo','Modo'))},'cont':{},'sig':{},'bloq':{},'ph':{'a1/0':VIG,'a1/1':VIG,'a2/0':VIG}}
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
    c=b.new_context(viewport={'width':390,'height':800},has_touch=True);pg=c.new_page();pg.set_default_timeout(6000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.route(re.compile('^https'),rt);pg.goto('http://localhost:8124/index.html')
    pg.evaluate("([d,t])=>{localStorage.clear();localStorage.zC=JSON.stringify(d);localStorage['alpes.theme']=t;localStorage['alpes.view']='[45.905,6.884,14]'}",[D0,TH])
    N=[0]
    def ph(n):N[0]+=1;pg.wait_for_timeout(200);pg.screenshot(path=f'{OUT}/t56-{TH}-{N[0]:02d}-{n}.png')
    kl=lambda:pg.inner_text('#kl');gd=lambda:pg.inner_text('#gd');msg=lambda:pg.inner_text('#msg')
    def fiche(o='avis'):
      pg.evaluate("localStorage['alpes.view']='[45.905,6.884,14]'");pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0;pg.evaluate("{const r=document.querySelector('#ri');r.getAttribute('aria-pressed')==='true'||r.click()}");pg.wait_for_timeout(1300);pg.mouse.click(195,400);pg.wait_for_timeout(1500)
      if o=='avis':pg.click('[data-o=avis]');pg.wait_for_timeout(300)
    fiche('infos');dit('Infos : la fiche d’avant',kl(),'Site officiel','Gardiennage','Hors gardiennage','Communauté (3)','Commentaires');ph('infos')
    pg.click('[data-o=avis]');pg.wait_for_timeout(300);k=kl();dit('lecture sans compte',k,'Lea_randos','<b>x</b>','Source à sec.','à revérifier','Dernier avis','Lire le règlement','Passages (3)');egal('masqué invisible','Invisible' in k,False);egal('infos cachées','Site officiel' in k,False);ph('avis');pg.evaluate("kl.scrollTop=360");ph('avis2');pg.evaluate("kl.scrollTop=9999");ph('avis3')
    egal('zones à toucher',pg.evaluate("[...document.querySelectorAll('#kl button')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>e.textContent)"),[]);egal('déborde',pg.evaluate("kl.scrollWidth-kl.clientWidth"),0)
    pg.click('.lr');dit('règlement lu',gd(),'Rien d’obscène','Une question');egal('adresse de contact',pg.locator('#gdb .rgl a[href^="mailto:"]').count(),1);pg.locator('#gdb .rgl a').scroll_into_view_if_needed();ph('contact');egal('sans formulaire',pg.locator('#ap').count(),0);pg.click('#gdx')
    pg.click('.aj');dit('compte demandé',pg.inner_text('#gt'),'il faut un compte');pg.click('#gto');pg.wait_for_timeout(500);dit('pseudo demandé',gd(),'Ton pseudo','15 ans','J’accepte');egal('accord exigé',pg.is_disabled('#gdb .bt'),True);
    egal('les activités attendent',pg.is_visible('#wel'),False);ph('reglement');AU="(()=>{const r=document.querySelector('#msg').getBoundingClientRect();return !!document.elementFromPoint(r.x+20,r.y+10)?.closest('#msg')})()"
    pg.fill('#ap','Putain_74');pg.check('#ag');pg.check('#ak');pg.click('#gdb .bt');dit('pseudo refusé',gd(),'Ce pseudo n’est pas permis');ph('pseudo');pg.fill('#ap','Thib');pg.click('#gdb .bt');pg.wait_for_timeout(400);pg.click('#wl')
    dit('formulaire',gd(),'Refuge des Cosmiques','Équipement','Ajoute au moins une info');ph('formulaire')
    B=pg.locator('#gdb .ch button');B.nth(0).click();B.nth(5).click();B.nth(6).click();ph('gaz');B.nth(6).click();B.nth(6).click();B.nth(5).click();ph('cases');egal('cases',[B.nth(i).get_attribute('aria-label') for i in (0,1,5)],['Couvertures : oui','Matelas : pas vérifié','Gaz : non'])
    for t,g in (('Quelle M3RDE ce poêle','merde'),('p.u.t.a.i.n','putain'),('Connaaaard !','connard')):
      pg.fill('#aw',t);pg.click('#gdb .bt');dit('mot refusé : '+t,gd(),f'« {g} »')
    ph('refus-mot');pg.fill('#aw','voir https://pub.fr');pg.click('#gdb .bt');dit('lien refusé',gd(),'pas de lien ni d’adresse mail')
    pg.set_input_files('#af',PH);pg.wait_for_function("document.querySelectorAll('#gdb .ph img').length===1",timeout=60000);ph('photo-ajoutee')
    pg.evaluate("window.__j=FiltrePhotos.juger;window.FiltrePhotos={juger:async()=>({porno:.9,dessinX:0,sexy:0,neutre:.1})}");pg.set_input_files('#af',PH);pg.wait_for_timeout(1200);dit('photo refusée',gd(),'Photo refusée');egal('pas ajoutée',pg.locator('#gdb .ph img').count(),1);ph('refus-photo');pg.evaluate("window.FiltrePhotos={juger:window.__j}")
    egal('date future impossible',pg.get_attribute('#ad','max'),DD(0));pg.evaluate("window.__p=Cloud.publier;Cloud.publier=async()=>{throw{code:'permission-denied'}};0");pg.fill('#aw','Essai');pg.click('#gdb .bt');pg.wait_for_timeout(400);dit('échec dit',msg(),'Refusé. Ton compte');egal('échec visible',pg.evaluate(AU),True);egal('formulaire gardé',pg.input_value('#aw'),'Essai');ph('echec');pg.evaluate('Cloud.publier=window.__p;0')
    pg.fill('#aw','Bitte lächeln : cul-de-sac au col, cotation PD.');pg.click('#gdb .bt');pg.wait_for_timeout(600);dit('publié',kl(),'Toi','cul-de-sac','Passages (4)','Modifier');dit('message',msg(),'Passage publié')
    egal('photos réduites',pg.evaluate("__tailles.length===1&&__tailles[0][0]<=55e4&&__tailles[0][1]<=38e3"),True);ph('publie')
    pg.locator('.pg button',has_text='Modifier').click();pg.wait_for_timeout(500);egal('photo retrouvée',pg.locator('#gdb .ph img').count(),1);egal('avis retrouvé',pg.input_value('#aw')[:5],'Bitte');pg.fill('#aw','Tout va bien.');egal('bouton',pg.inner_text('#gdb .bt'),'Enregistrer');pg.click('#gdb .bt');pg.wait_for_timeout(400);dit('modifié',kl(),'Tout va bien.')
    pg.locator('#kl .rp button').nth(1).click();pg.wait_for_timeout(300);dit('photo',gd(),'Lea_randos','Signaler');ph('photo');pg.evaluate('window.retour()');egal('retour',pg.is_visible('#gd'),False)
    pg.locator('[aria-label="Signaler le passage de Tom"]').click();egal('raison exigée',pg.is_disabled('#gdb .bt'),True);ph('signaler');pg.locator('.mo button',has_text='Insulte').click();ph('raison');pg.click('#gdb .bt');pg.wait_for_timeout(400);egal('signalé, disparu','Beaucoup de bois' in kl(),False);egal('troisième : masqué',pg.evaluate("JSON.parse(localStorage.zC).P.a3.masque"),True)
    # Tom retrouve son passage masqué, conteste ; le modérateur le remet
    pg.evaluate("localStorage.zMoi='tom';localStorage.removeItem('alpes.caches')");fiche();dit('auteur prévenu',kl(),'Masqué après signalement. Raison : insulte ou haine','Contester');pg.evaluate("document.querySelector('.pg .rf').scrollIntoView({block:'center'})");ph('masque');pg.locator('.pg button',has_text='Contester').click();pg.wait_for_timeout(300);dit('contesté',kl(),'Contesté')
    pg.evaluate("localStorage.zMoi='modo';localStorage.zModo='1'");pg.reload();pg.wait_for_timeout(1500);pg.click('#wl') if pg.is_visible('#wel') else 0;pg.click('#fb');dit('profil du modérateur',pg.inner_text('#pm'),'Modération','1 publication à relire');pg.locator('#pm button',has_text='Modération').scroll_into_view_if_needed();ph('profil');pg.locator('#pm button',has_text='Modération').click();pg.wait_for_timeout(400);dit('contestation',gd(),'Tom','Beaucoup de bois','Bloquer Tom');ph('moderation')
    R=pg.locator('#gdb .du .d',has_text='Retirer');R.click();egal('deux touches pour retirer',pg.evaluate("!!JSON.parse(localStorage.zC).cont.a3"),True);pg.locator('#gdb .du button',has_text='Remettre en ligne').click();pg.wait_for_timeout(300);egal('suite visible',pg.evaluate(AU),True);ph('remis');egal('remis en ligne',pg.evaluate("JSON.parse(localStorage.zC).P.a3.masque"),False);dit('plus rien',gd(),'Plus rien à relire')
    # Panne, puis suppression par l'auteur
    pg.evaluate("localStorage.zMoi='u';localStorage.removeItem('zModo');localStorage.zPanne='1'");fiche();dit('panne',kl(),'n’ont pas pu être lus','Réessayer');ph('panne');pg.evaluate("localStorage.removeItem('zPanne')");pg.locator('#kl .rm',has_text='Réessayer').click();pg.wait_for_timeout(300);S=pg.locator('.pg button',has_text='Supprimer');S.click();dit('confirmation',kl(),'Confirmer ?');pg.locator('.pg button',has_text='Confirmer').click();pg.wait_for_timeout(400);egal('supprimé','Tout va bien' in kl(),False)
    pg.evaluate("localStorage.zC=JSON.stringify({...JSON.parse(localStorage.zC),P:{}})");fiche();dit('vide',kl(),'Personne n’a encore raconté');ph('vide');c.close()
  print('errors',er)
