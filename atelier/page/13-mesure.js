// ---------- Compter l'utilisation ----------
// Un seul message par jour d'utilisation, à la première ouverture : ce qui a servi la fois d'avant. Ni compte, ni lieu, ni heure, ni numéro d'appareil.
// « e » est le nombre de jours depuis le message d'avant : l'administrateur compte ainsi des appareils différents sans pouvoir en suivre un (46-suivi.js).
// Rien n'est noté ni envoyé tant que le message d'annonce n'a pas été affiché, ou si la personne a refusé.
// Une fonction de plus : son nom court va ici (MESURE.vu), dans la liste F de 46-suivi.js et dans regles/firestore.rules.
const MESURE=(()=>{const vide=()=>({f:[],a:[],c:{}}),jour=()=>new Date().toLocaleDateString('sv');
 // d : jour du dernier message. p : à envoyer. n : aujourd'hui (j)
 let S=null;try{S=JSON.parse(store.get('mes')||'null')}catch{}if(!S?.p||!S.n)S={d:'',p:vide(),n:{j:jour(),...vide()}};
 const ok=()=>store.get('mes.ok')==='1',refus=()=>store.get('mes.ok')==='non',garder=()=>store.set('mes',JSON.stringify(S)),joindre=(A,B)=>[...new Set([...A,...B])];
 const tourner=()=>{const j=jour();if(S.n.j===j)return;S.p={f:joindre(S.p.f,S.n.f),a:joindre(S.p.a,S.n.a),c:{...S.p.c}};for(const k in S.n.c)S.p.c[k]=(S.p.c[k]||0)+S.n.c[k];S.n={j,...vide()};garder()};
 const noter=(k,L)=>{if(!ok())return;tourner();const N=L.filter(x=>!S.n[k].includes(x));if(N.length){S.n[k].push(...N);garder()}};
 // Compter ne doit jamais gêner la fonction comptée
 const sur=f=>(...x)=>{try{f(...x)}catch(e){console.warn('mesure',e)}},vu=sur(x=>noter('f',[x])),actives=sur(L=>noter('a',L)),plus=sur(k=>{if(!ok())return;tourner();S.n.c[k]=(S.n.c[k]||0)+1;garder()});
 const page=k=>{const x=k==='bera'?'ava':/^guide /.test(k)?'gui':/^groupe .* sorties? /.test(k)?'sor':/^groupe/.test(k)?'gro':'';if(x)vu(x)};
 document.addEventListener('click',e=>{if(e.target.closest?.('.tps a'))vu('top')},true);
 // La réponse vaut pour cet appareil. Refuser efface aussi ce qui attendait
 const choisir=oui=>{store.set('mes.ok',oui?'1':'non');if(!oui){S={d:'',p:vide(),n:{j:jour(),...vide()}};garder()}};
 let envoi=false;const envoyer=async()=>{if(envoi||!ok()||document.hidden||navigator.onLine===false||!cloud?.poserMesure)return;tourner();const j=jour();if(S.d===j)return;
  const e=S.d?Math.round((Date.parse(j)-Date.parse(S.d))/864e5):-1;if(e<-1)return void(S.d=j,garder());envoi=true;
  try{const c={};for(const k in S.p.c)c[k]=Math.min(200,S.p.c[k]);const m={p:window.Native?'a':'w',v:await MAJ.version(),e:Math.min(400,e),f:S.p.f,a:S.p.a,c};if(!ok())return;await cloud.poserMesure(j,m);if(ok()){S.d=j;S.p=vide();garder()}}catch(x){console.warn('mesure',x)}finally{envoi=false}};
 // L'annonce, une fois, quand rien d'autre n'est ouvert. Elle compte comme lue si elle est restée affichée
 const DIT='GROSSECARTE compte les fonctions utilisées, sans nom ni position, pour savoir quoi améliorer. Tu peux refuser.';
 const calme=()=>['msg','enr','gt','sec','wel','gd','ig','menu','prof','route','pin','sv','pil','mjp','vis','kl','set','mas'].every(i=>$(i).hidden)&&!tracing&&!cur&&!three&&!document.hidden&&!document.body.classList.contains('seek');
 const annoncer=()=>{if(ok()||refus()||!cloud?.poserMesure||!calme())return;say(DIT,20000,['Voir ou refuser',()=>SUI.reglage()]);setTimeout(()=>{if(!$('msg').hidden&&$('msg').textContent.startsWith(DIT)&&!refus())choisir(true)},4000)};
 const passer=()=>ok()?envoyer():annoncer();setTimeout(passer,9000);setInterval(passer,6e4);
 return{vu,actives,plus,page,choisir,get oui(){return!refus()}}})();
