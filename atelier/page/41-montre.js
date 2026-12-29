// ---------- Sorties de la montre, lues dans Santé Connect (appli Android, Android 14 et plus : app/…/Sante.java) ----------
// La montre dit l'activité, la durée, la distance et la montée ; jamais la descente ni le tracé. Rien ne s'ajoute seul : « ski » peut être de la piste ou de la rando, et c'est à toi de le dire.
// Une sortie ajoutée est rangée avec les séances d'escalade (« seances »), reconnue à mo : { act, t0, dur en secondes, d et u en mètres s'ils sont connus, src }. Elle ne compte pas dans les classements.
const MONTRE=(()=>{
 const S=window.Native?.sante,CHOIX={ski:['piste','ski'],raq:['raq'],rando:['rando'],course:['trail'],velo:['route','gravel','vtt'],autre:['ski','raq','rando','alpi','para']},NOM={ski:'Ski',raq:'Raquettes',rando:'Randonnée',course:'Course à pied',velo:'Vélo',autre:'Autre sortie'},JOURS=30;
 let etat='absent',L=[],lu=0,rate=false;
 // « Ski » seul suffit ailleurs ; ici il faut le distinguer de la rando
 const nomDe=a=>a==='piste'?'Ski de piste':nomAct(a);
 const relie=()=>store.get('montre')==='1',non=()=>{try{const a=JSON.parse(store.get('montre.non'));return Array.isArray(a)?a:[]}catch{return[]}},refuser=(...x)=>store.set('montre.non',JSON.stringify([...non(),x].slice(-300))); // [identifiant, début, fin]
 // La même sortie peut venir de deux applis à la fois : la moitié du temps en commun suffit à la reconnaître. Avec le GPS de l'appli, la moitié de la sortie de la montre : deux minutes enregistrées n'effacent pas une journée
 const meme=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>.5*Math.min(b-a,d-c);
 const parGps=()=>routes.map(gpsDe).filter(g=>g?.t0),dansGps=(a,b,G)=>G.some(g=>Math.min(b,g.t0+g.dur*1000)-Math.max(a,g.t0)>.5*(b-a));
 const gardees=()=>merged('seances').filter(s=>s.mo),sorties=()=>{const G=parGps();return gardees().filter(s=>!dansGps(s.mo.t0,s.mo.t0+s.mo.dur*1000,G)).sort((a,b)=>b.mo.t0-a.mo.t0)};
 const attente=()=>{if(!relie()||etat!=='granted')return[];const G=parGps(),K=gardees(),N=non(),R=[];
  for(const s of[...L].sort((a,b)=>(b.d||0)-(a.d||0)))if(CHOIX[s.genre]&&!s.rate&&s.t1-s.t0>=6e5&&(s.genre!=='autre'||s.u>=100)&&!N.some(n=>n[0]===s.id||meme(s.t0,s.t1,n[1],n[2]))&&!dansGps(s.t0,s.t1,G)&&!K.some(k=>k.id==='m-'+s.id||meme(s.t0,s.t1,k.mo.t0,k.mo.t0+k.mo.dur*1000))&&!R.some(r=>meme(s.t0,s.t1,r.t0,r.t1)))R.push(s);
  return R.sort((a,b)=>b.t0-a.t0)};
 const refaire=()=>{rows();if(!['carnet','sante','appareils'].includes(NOW?.[0])||$('gd').hidden)return;const h=$('gd').scrollTop;NOW[1]();$('gd').scrollTop=h};
 const relire=async(delai=3e4)=>{if(!S||Date.now()-lu<delai)return;lu=Date.now();const av=[etat,rate,JSON.stringify(L)].join();
  try{etat=await S.etat();if(relie()&&etat==='granted')L=await S.lire(Date.now()-JOURS*864e5);rate=relie()&&L.some(s=>s.rate)}catch(e){console.warn('montre',e);rate=true}
  if([etat,rate,JSON.stringify(L)].join()!==av)refaire()};
 const relier=async b=>{b.disabled=true;try{etat=await S.relier()}catch(e){console.warn('montre',e)}b.disabled=false;
  if(etat!=='granted')return refaire(),say('Sans ton accord dans Santé Connect, les sorties de ta montre ne peuvent pas être lues.',6000);store.set('montre','1');lu=0;await relire();refaire()};
 const bref=(m)=>[m.d>0?`${nk.format(m.d/1000)} km`:'',ENR.duree(m.dur),m.u!=null&&m.act!=='piste'?`D+ ${nf.format(m.u)} m`:''].filter(Boolean).join(' · ');
 const ajouter=(s,act)=>{const m={act,t0:s.t0,dur:Math.round((s.t1-s.t0)/1000),...(s.d>0?{d:s.d}:{}),...(s.u!=null?{u:s.u}:{}),src:(s.source||'').slice(0,40)};
  if(saveItem('seances',{id:'m-'+s.id,i:'',n:(s.nom||nomDe(act)).slice(0,80),d:new Date(s.t0).toLocaleDateString('sv'),a:'',t:'',v:[],mo:m,maj:Date.now()})){refaire();say(`Sortie ajoutée ${where()}.`,3000)}};
 const dateDe=t=>jour(new Date(t).toLocaleDateString('sv'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const propose=s=>el('section',{className:'jo'},el('h2',{},s.nom||NOM[s.genre]),el('p',{className:'so'},[dateDe(s.t0),s.source].filter(Boolean).join(' · ')),el('p',{className:'gs'},bref({d:s.d,dur:(s.t1-s.t0)/1000,u:s.u})),
  ...(CHOIX[s.genre].length>1?[el('p',{className:'so'},'Ajouter comme :')]:[]),el('div',{className:'row',style:'flex-wrap:wrap;white-space:nowrap'},...CHOIX[s.genre].map((a,i,T)=>el('button',{type:'button',onclick:()=>ajouter(s,a)},T.length>1?nomDe(a):'Ajouter à mes sorties'))),
  el('button',{type:'button',className:'lr',onclick:()=>{refuser(s.id,s.t0,s.t1);refaire()}},'Ne pas l’ajouter'));
 // En haut de « Mes sorties » (41-journal.js)
 const bloc=(k='b2')=>{relire();if(!S||etat==='absent')return[];
  if(!relie()||etat!=='granted')return[el('section',{},el('h2',{},'Ma montre'),el('p',{},'Ajoute ici les sorties de ta montre, lues dans Santé Connect sur ce téléphone. Avec une Garmin : la durée, la distance et la montée, sans la descente ni le tracé. Elles ne comptent pas dans les classements.'),
   etat==='denied'?el('button',{type:'button',className:k,onclick:()=>S.reglages().catch(()=>Native.reglages())},'Autoriser dans les réglages'):el('button',{type:'button',className:k,onclick:e=>relier(e.currentTarget)},'Relier ma montre'))];
  const A=attente();return[...A.map(propose),el('section',{className:'jo'},el('h2',{},'Ma montre'),el('p',{className:'so'},rate?'Santé Connect n’a pas tout donné. Réessaie plus tard.':A.length?'Reliée. Choisis plus haut ce que tu veux ajouter.':L.length?`Reliée. Rien de nouveau ces ${JOURS} derniers jours.`:'Reliée, mais Santé Connect n’a aucune sortie à nous donner. Avec une Garmin : dans les réglages de Garmin Connect, ouvre « Santé Connect » et autorise les activités. Les sorties faites avant peuvent manquer.'),
   el('div',{className:'row'},el('button',{type:'button',onclick:()=>{store.set('montre','');L=[];refaire()}},'Ne plus la lire'),el('button',{type:'button',onclick:()=>S.reglages().catch(()=>Native.reglages())},'Réglages')))]};
 const section=s=>el('section',{className:'jo'},el('h2',{},s.n),el('p',{className:'so'},[jour(s.d,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),nomDe(s.mo.act).toLowerCase(),s.mo.src||'montre'].join(' · ')),el('p',{className:'gs'},bref(s.mo)),
  el('div',{className:'row'},AVIS.deux('Supprimer',()=>{refuser(s.id.slice(2),s.mo.t0,s.mo.t0+s.mo.dur*1000);if(dropItem('seances',s.id))refaire()})));
 if(S)document.addEventListener('visibilitychange',()=>{if(!document.hidden)relire(6e5)});
 return{sorties,bloc,section,relire,get la(){return!!S&&etat!=='absent'},get reliee(){return relie()&&etat==='granted'},get aAjouter(){return attente().length}}})();
