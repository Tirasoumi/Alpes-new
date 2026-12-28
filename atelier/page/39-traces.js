// ---------- Itinéraires d'un groupe : le créateur et les administrateurs les publient, chaque membre les ouvre, les garde ou les télécharge ----------
// Rangés dans Firestore (src/cloud.js, « traces »), trente au plus par groupe. Le tracé n'est lu que si on l'ouvre.
const TRA=(()=>{
 const{bouton,alerte,dire,faire}=GR.outils,MAX=30,peut=G=>GR.peut()&&!GR.clos(G);
 // L : itinéraires du groupe ouvert, du plus récent au plus ancien. envois : ceux qui partent encore, pour qu'un second appui n'en publie pas deux
 let g='',L=null,rate=false,stop=null;const envois=new Map(),lus=new Map();
 const lacher=()=>{stop?.();stop=null;g='';L=null;rate=false};
 const suivre=id=>{lacher();if(!cloud?.suivreTraces)return;g=id;stop=cloud.suivreTraces(id,v=>{if(g!==id)return;L=v;rate=false;GR.redire()},()=>{if(g===id&&!L){rate=true;GR.redire()}})};
 const chiffres=t=>`${nk.format(t.km||0)}\u00a0km`+(t.up!=null?`, D+\u00a0${nf.format(t.up)}\u00a0m`:''),de=(G,t)=>t.u===G.moi?'toi':G.membres.find(m=>m.u===t.u)?.a||'un ancien membre';
 const ligne=(G,t)=>el('button',{type:'button',className:'so1',onclick:()=>voir(t.id,t)},el('i',{className:'tu'},ICO(t.act)),el('span',{},el('b',{},t.nom),el('small',{},RES.nomA(t.act)+' · '+chiffres(t)),el('small',{},'Partagé par '+de(G,t))));
 // Sur la page du groupe : les trois derniers. Rien à montrer à un membre tant qu'il n'y en a pas
 const bloc=G=>{if(!cloud?.suivreTraces)return'';const A=L||[],p=peut(G);if(!A.length&&!p&&!rate)return'';
  return el('section',{className:'sor'},el('h2',{},'Itinéraires du groupe'),...(A.length?A.slice(0,3).map(t=>ligne(G,t)):[el('p',{className:'so'},rate?'Les itinéraires n’ont pas pu être lus. Vérifie le réseau.':L?'Partage un itinéraire : chaque membre pourra le voir et le télécharger.':'Lecture…')]),
   ...(A.length>3?[bouton(`Voir les ${A.length} itinéraires`,()=>tous(),'b2')]:[]),...(p?[bouton('Partager un itinéraire',()=>publier(''),'b2')]:[]))};
 const tous=(gr=GR.G?.id)=>{if(GR.G?.id!==gr)return GR.puis(gr,()=>tous());page(`groupe ${gr} itineraires`,()=>tous(gr));$('gd').scrollTop=0;const peins=()=>{const G=GR.G,h=$('gd').scrollTop;if(!G)return;GR.montre('Itinéraires du groupe',el('section',{className:'sor'},...(L?.length?L.map(t=>ligne(G,t)):[el('p',{className:'so'},L?'Aucun itinéraire partagé.':'Lecture…')])));$('gd').scrollTop=h};GR.maj=peins;peins()};
 // ----- Publier -----
 const publier=choix=>{const G=GR.G,R=SOR.choisir();page(`groupe ${G.id} itineraire publier`,()=>publier(s.value));GR.maj=null;const r=alerte(),s=el('select',{id:'trir',onchange:()=>dire(r,'')},new Option('Choisir…',''),...R.map(p=>new Option(p.name,p.id)));s.value=choix||'';if(s.selectedIndex<0)s.value='';
  const ok=bouton('Partager avec le groupe',async()=>{const p=R.find(q=>q.id===s.value);if(!p)return dire(r,'Choisis un itinéraire.');if((L||[]).length>=MAX)return dire(r,`Ce groupe a déjà ${MAX} itinéraires. Retires-en un pour en ajouter un autre.`);
   const nom=p.name.trim().slice(0,80)||'Itinéraire',gros=FILTRE.gros(nom);if(gros)return dire(r,`« ${gros} » n’est pas permis dans un nom d’itinéraire. Renomme-le d’abord.`);const m=v=>Number.isFinite(v)&&v>=0?v:null,tr=SOR.texteTrace(p);if(tr.length>2e5)return dire(r,'Cet itinéraire est trop long pour être partagé.');dire(r,'');
   const k=G.id+'|'+p.id+'|'+p.maj;if(!envois.has(k)){const e=cloud.publierTrace(G.id,{nom,act:p.act==='piste'||ACTS[p.act]?p.act:'autre',km:m(p.km)||0,up:m(p.up),dn:m(p.dn)},tr);envois.set(k,e);const fin=()=>envois.delete(k);e.then(fin,fin)}
   const o=await faire(ok,()=>envois.get(k),e=>e==='plein'?dire(r,`Ce groupe a déjà ${MAX} itinéraires. Retires-en un pour en ajouter un autre.`):e?.code==='permission-denied'?dire(r,GR.G?.id===G.id&&GR.peut()?'L’itinéraire n’a pas été accepté. Réessaie. Si ça recommence, le partage n’est pas encore ouvert sur le serveur.':'Refusé : tu n’es plus administrateur de ce groupe.'):GR.outils.echec(e));
   if(!o)return;if(ok.isConnected&&NOW?.[0]===`groupe ${G.id} itineraire publier`)reculer();say('Itinéraire partagé. Préviens le groupe par message.',6000)});
  vue('Partager un itinéraire',R.length?el('section',{className:'fo'},el('label',{},'Un de tes itinéraires',s),el('p',{className:'so'},`Tous les membres de « ${G.nom} » verront ce tracé, son nom et ton pseudo. Vérifie qu’il ne part pas de chez toi. Tes notes et ton journal restent privés.`),el('p',{className:'so'},'Si tu changes ton itinéraire plus tard, celui du groupe ne change pas.')):el('section',{},el('p',{},'Tu n’as pas encore d’itinéraire enregistré. Trace ou importe un itinéraire, puis reviens ici.')),r,...(R.length?[ok]:[]))};
 // Depuis la fiche d'un de mes itinéraires : choisir le groupe, puis confirmer
 const partager=p=>{const id=p.id;page('partager-itineraire',()=>partager(p));const z=el('div',{},el('p',{className:'so'},'Lecture…'));vue('Partager avec un groupe',z);
  cloud.mesGroupesGeres().then(L=>{if(!z.isConnected)return;const M=L.filter(m=>!GR.clos(m));z.replaceChildren(M.length?GR.menu(...M.map(m=>['groupe',m.nom,'Partager « '+p.name+' »',()=>aller(m.id,id)])):el('section',{},el('p',{},'Seuls le créateur et les administrateurs d’un groupe y partagent un itinéraire. Tu ne l’es dans aucun groupe en cours.'),bouton('Mes groupes',()=>GR.liste(),'b2')))},
   ()=>{if(z.isConnected)z.replaceChildren(el('section',{},el('p',{},'Tes groupes n’ont pas pu être lus. Vérifie le réseau.'),bouton('Réessayer',()=>partager(p),'b2')))})};
 const aller=(id,p)=>GR.puis(id,()=>peut(GR.G)?publier(p):say('Tu ne peux plus partager d’itinéraire dans ce groupe.',5000));
 // ----- La page d'un itinéraire partagé -----
 const lire=async(G,t)=>{const k=G.id+'|'+t.id+'|'+t.le;if(!lus.has(k)){const d=await cloud.lireDessin(G.id,t.id);if(!d)return'rien';lus.set(k,d)}return lus.get(k)};
 const ouvrir=async(b,G,t,f)=>{const k=NOW?.[0],d=await faire(b,()=>lire(G,t),()=>say('Le tracé n’a pas pu être lu. Réessaie dans un instant.',5000));if(!d||NOW?.[0]!==k||$('gd').hidden)return;const p=SOR.lireTrace(d,`groupe-${G.id}-${t.id}`,t.le,t);p?await f(p):say('Le tracé n’a pas pu être lu.',4000)};
 // En revenant du bulletin d'avalanche, le groupe est à relire : gr garde lequel
 const voir=(id,t0,gr=GR.G?.id)=>{if(GR.G?.id!==gr)return GR.puis(gr,()=>voir(id,t0));const cle=`groupe ${gr} itineraire ${id}`;page(cle,()=>voir(id,t0,gr));$('gd').scrollTop=0;let premier=true;
  const peins=()=>{const G=GR.G,t=L?L.find(x=>x.id===id&&x.le===t0.le)||L.find(x=>x.id===id&&x.nom===t0.nom&&x.u===t0.u):t0,h=premier?0:$('gd').scrollTop;premier=false;if(!G)return;if(!t)return GR.montre('Itinéraire',el('section',{},el('p',{},'Cet itinéraire a été retiré du groupe.')));
   GR.montre(t.nom,el('section',{},el('div',{className:'qd'},el('i',{className:'tu'},ICO(t.act)),el('div',{},el('h2',{},RES.nomA(t.act)),el('p',{className:'so'},`Partagé par ${de(G,t)}, le ${jour(new Date(t.le).toLocaleDateString('sv'),{day:'numeric',month:'long',year:'numeric'})}`))),
     lignes([['Distance',nk.format(t.km||0)+'\u00a0km'],['Montée',t.up!=null&&nf.format(t.up)+'\u00a0m'],['Descente',t.dn!=null&&nf.format(t.dn)+'\u00a0m']])),
    bouton('Voir sur la carte',e=>ouvrir(e.currentTarget,G,t,p=>{SOR.surTrace(`Itinéraire de «\u00a0${G.nom}\u00a0»`,()=>GR.puis(G.id,()=>voir(id,t)));depuis=null;sheet(p,false,true)})),bouton('Télécharger (GPX)',e=>ouvrir(e.currentTarget,G,t,p=>telecharger(p)),'b2'),
    el('p',{className:'so'},'Sur la carte, tu peux aussi l’ajouter à tes itinéraires. C’est le tracé d’un membre : l’appli ne l’a pas vérifié.'),...SOR.avant(t.act,async()=>pointHaut(SOR.lireTrace(await lire(G,t),`groupe-${G.id}-${t.id}`,t.le,t))),
    ...(t.u===G.moi||GR.peut()?[AVIS.deux('Retirer du groupe',b=>faire(b,()=>cloud.effacerTrace(G.id,t.id)).then(o=>{if(o){if(NOW?.[0]===cle)reculer();say('Itinéraire retiré du groupe.',3000)}}),'b2 w')]:[]));$('gd').scrollTop=h};
  GR.maj=peins;peins()};
 // Dit d'avance que les itinéraires d'une personne partent avec elle. moi : c'est l'utilisateur
 const perte=(u,moi)=>{const n=(L||[]).filter(t=>t.u===u).length;return n?[el('p',moi?{}:{className:'so'},(n>1?`${moi?'Tes':'Ses'} ${n} itinéraires partagés disparaissent aussi`:`${moi?'Ton':'Son'} itinéraire partagé disparaît aussi`)+' du groupe, pour tout le monde.')]:[]};
 return{bloc,suivre,lacher,partager,perte}})();
