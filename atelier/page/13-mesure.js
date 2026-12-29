// ---------- Compter l'utilisation ----------
// Un seul message par jour d'utilisation, à la première ouverture : ce qui a servi la fois d'avant. Ni compte, ni lieu, ni heure, ni numéro d'appareil.
// « e » est le nombre de jours depuis le message d'avant : l'administrateur compte ainsi des appareils différents sans pouvoir en suivre un (46-suivi.js).
// Rien n'est noté ni envoyé tant que le message d'annonce n'a pas été affiché, ou si la personne a refusé.
// Pour préparer la sortie : « x », la version où une erreur est survenue (0 sinon) ; « s », le signe d'un nouveau : « s7 » à « s13 » s'il revient 7 à 13 jours après sa première fois, « pas » s'il a agi dès le premier jour. Ce dernier part seul, avec e = 0.
// Avec le pseudo, seulement pour qui l'accepte : les mêmes choses s'ajoutent à des totaux par compte. Sans réponse, c'est non.
// Une fonction de plus : son nom court va ici (MESURE.vu), dans la liste F de 46-suivi.js et dans regles/firestore.rules.
const MESURE=(()=>{const vide=()=>({f:[],a:[],c:{},x:0}),jour=()=>new Date().toLocaleDateString('sv');
 // d : jour du dernier message. o : jour du premier. r, z : retour et premier pas déjà dits. p : à envoyer. n : aujourd'hui (j)
 let S=null;try{S=JSON.parse(store.get('mes')||'null')}catch{}if(!S?.p||!S.n)S={d:'',p:vide(),n:{j:jour(),...vide()}};
 // moi : compte connecté, inconnu tant que la connexion n'a pas répondu. u : à qui sont les fonctions notées ; « * » si plusieurs personnes ont utilisé l'appareil, et rien ne va alors sous un pseudo
 let moi;const melange=(a,b)=>a===undefined?b:b===undefined||a===b?a:'*',signer=()=>{S.n.u=melange(S.n.u,moi)},avec=()=>!!moi&&store.get('mes.ps')===moi;
 const ok=()=>store.get('mes.ok')==='1',refus=()=>store.get('mes.ok')==='non',garder=()=>store.set('mes',JSON.stringify(S)),joindre=(A,B)=>[...new Set([...A,...B])];
 const tourner=()=>{const j=jour();if(S.n.j===j)return;S.p={f:joindre(S.p.f,S.n.f),a:joindre(S.p.a,S.n.a),c:{...S.p.c},x:S.n.x||S.p.x||0,u:melange(S.p.u,S.n.u)};for(const k in S.n.c)S.p.c[k]=(S.p.c[k]||0)+S.n.c[k];S.n={j,...vide()};garder()};
 const noter=(k,L)=>{if(!ok())return;tourner();const N=L.filter(x=>!S.n[k].includes(x));if(N.length){S.n[k].push(...N);signer();garder();if(k==='f')agir()}};
 const PAS=['tra','con','gpx','ski','ref','cou','voi','cas','sta','gps','dir'],aAgi=()=>S.n.f.some(x=>PAS.includes(x))||Object.keys(S.n.c).length>0,agir=()=>{if(S.o===S.n.j&&!S.z&&aAgi())setTimeout(envoyer,3000)};
 // Compter ne doit jamais gêner la fonction comptée
 const sur=f=>(...x)=>{try{f(...x)}catch(e){console.warn('mesure',e)}},vu=sur(x=>noter('f',[x])),actives=sur(L=>noter('a',L)),plus=sur(k=>{if(!ok())return;tourner();S.n.c[k]=(S.n.c[k]||0)+1;signer();garder();agir()});
 // Une erreur de l'appli, jamais une panne de réseau ni une extension du navigateur. Seule la version est notée, pas le texte
 const PANNE=/fetch|network|load failed|import|abort|timeout|ResizeObserver|unavailable|offline/i,erreur=e=>{try{if(!ok()||navigator.onLine===false||e?.name==='AbortError'||e?.name==='NotAllowedError'||e?.code!==undefined||PANNE.test(String(e?.message??e)))return;MAJ.version().then(v=>{if(!ok())return;tourner();if(S.n.x!==v){S.n.x=v;garder()}},()=>{})}catch{}};
 addEventListener('error',e=>{if(e.error&&(!e.filename||e.filename.startsWith(location.origin)))erreur(e.error)});addEventListener('unhandledrejection',e=>{if(e.reason instanceof Error)erreur(e.reason)});
 const page=k=>{const x=k==='bera'?'ava':/^guide /.test(k)?'gui':/^groupe .* sorties? /.test(k)?'sor':/^groupe/.test(k)?'gro':'';if(x)vu(x)};
 document.addEventListener('click',e=>{if(e.target.closest?.('.tps a'))vu('top')},true);
 // La réponse vaut pour cet appareil. Refuser efface aussi ce qui attendait
 const choisir=oui=>{store.set('mes.ok',oui?'1':'non');if(!oui){S={d:'',p:vide(),n:{j:jour(),...vide()}};garder()}};
 let envoi=false;const envoyer=async()=>{if(envoi||!ok()||document.hidden||navigator.onLine===false||!cloud?.poserMesure)return;tourner();const j=jour(),pas=S.d===j;if(pas&&(S.o!==j||S.z||!aAgi()))return;
  const e=pas?0:S.d?Math.round((Date.parse(j)-Date.parse(S.d))/864e5):-1;if(e<-1)return void(S.d=j,garder());const k=S.o?Math.round((Date.parse(j)-Date.parse(S.o))/864e5):0,s=pas?'pas':!S.r&&k>6&&k<14?'s'+k:'';envoi=true;
  try{const c={};if(!pas)for(const k in S.p.c)c[k]=Math.min(200,S.p.c[k]);const m={p:window.Native?'a':'w',v:await MAJ.version(),e:Math.min(400,e),f:pas?[]:S.p.f,a:pas?[]:S.p.a,c,s,x:pas?0:S.p.x||0};if(!ok())return;await cloud.poserMesure(j,m);if(ok()){if(pas)S.z=1;else{if(e<0)S.o=j;if(s)S.r=1;S.d=j;ranger();S.p=vide()}garder();if(e<0)agir()}}catch(x){console.warn('mesure',x)}finally{envoi=false}};
 // q : ce qui attend de rejoindre les totaux du compte. l : le lot en cours d'envoi, numéroté et figé, pour qu'une réponse perdue ne le fasse pas compter deux fois
 const ranger=()=>{if(!avec())return;if(S.q?.u!==moi)S.q={u:moi,n:0,f:{},a:null,c:{}};S.q.n++;S.q.d=S.d;if(S.p.u!==moi)return;for(const x of S.p.f)S.q.f[x]=(S.q.f[x]||0)+1;for(const x in S.p.c)S.q.c[x]=(S.q.c[x]||0)+S.p.c[x];S.q.a=[...S.p.a]};
 let part=false;const versCompte=async()=>{const u=moi;if(S.l&&S.l.u!==u)S.l=null;if(part||!avec()||!S.l&&S.q?.u!==u||document.hidden||navigator.onLine===false||!cloud?.ajouterSuivi)return;part=true;
  try{if(!S.l){S.l={...S.q,k:uid()};S.q=null;garder()}const q=S.l,j=jour(),la=await cloud.ajouterSuivi(q.d>j?{...q,d:j}:q,window.Native?'a':'w',await MAJ.version());if(moi!==u||S.l!==q)return;S.l=null;if(!la)oublier();garder()}catch(x){console.warn('mesure',x)}finally{part=false}};
 const oublier=()=>{store.set('mes.ps','');S.q=S.l=null};
 // Accepter ou retirer son accord. Ce qui a été fait avant l'accord ne part pas. Le retrait vaut tout de suite sur l'appareil ; sans réseau, l'effacement dans la base est refait plus tard (mes.ret)
 const effacer=async()=>{const u=moi;if(!u||store.get('mes.ret')!==u||!cloud?.refuserSuivi)return;await cloud.refuserSuivi();if(store.get('mes.ret')===u)store.set('mes.ret','')};
 const pseudo=async oui=>{const u=moi;store.set('mes.dem',u);if(!oui){oublier();garder();store.set('mes.ret',u);try{await effacer();return true}catch(x){console.warn('mesure',x);return false}}
  await effacer();await cloud.accepterSuivi(jour(),window.Native?'a':'w',await MAJ.version());if(moi!==u)return;S.p.u=S.n.u='*';S.q=S.l=null;garder();store.set('mes.ps',u);return true};
 // L'accord vaut pour le compte : un autre appareil a pu le donner ou le retirer
 const relire=async()=>{const u=moi;await effacer();const la=await cloud.monSuivi();if(moi===u&&la!==avec()){if(la){store.set('mes.ps',u);S.p.u=S.n.u='*'}else oublier();garder()}return la};
 // Relu une fois par jour et par ouverture
 let luC='';const aJour=async()=>{const k=moi+jour();if(!moi||luC===k||!cloud?.monSuivi||navigator.onLine===false)return;await relire();luC=k};
 // La question, une seule fois par compte sur cet appareil, pas le premier jour. Jamais tant que l'accord n'a pas pu être lu
 const DEM='Montrer à l’administrateur ce que tu utilises, avec ton pseudo ?';
 const demander=()=>{const u=moi;if(!u||luC!==u+jour()||S.d!==jour()||S.o===S.d||store.get('mes.dem')===u||!AVIS.pseudo||avec()||!calme())return;
  say(DEM,20000,['Choisir',()=>{store.set('mes.dem',u);SUI.reglage('pseudo')}]);setTimeout(()=>{if(moi===u&&!$('msg').hidden&&$('msg').textContent.startsWith(DEM))store.set('mes.dem',u)},4000)};
 // L'annonce, une fois, quand rien d'autre n'est ouvert. Elle compte comme lue si elle est restée affichée
 const DIT='L’appli compte les fonctions utilisées et les erreurs, sans nom ni position.';
 const calme=()=>['msg','enr','gt','sec','wel','gd','pano','ig','menu','prof','route','pin','sv','pil','mjp','vis','kl','set','mas'].every(i=>$(i).hidden)&&!tracing&&!cur&&!three&&!document.hidden&&!document.body.classList.contains('seek');
 const annoncer=()=>{if(ok()||refus()||!cloud?.poserMesure||!calme())return;say(DIT,20000,['Voir ou refuser',()=>SUI.reglage()]);setTimeout(()=>{if(!$('msg').hidden&&$('msg').textContent.startsWith(DIT)&&!refus())choisir(true)},4000)};
 const passer=()=>{if(!ok()&&navigator.onLine!==false)effacer().catch(x=>console.warn('mesure',x));return ok()?envoyer().then(aJour).then(versCompte).then(demander).catch(x=>console.warn('mesure',x)):annoncer()};setTimeout(passer,9000);setInterval(passer,6e4);
 return{vu,actives,plus,page,choisir,pseudo,relire,compte:()=>{moi=user?.uid||''},get avec(){return avec()},get oui(){return!refus()}}})();
