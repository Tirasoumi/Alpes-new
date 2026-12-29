// ---------- Fiche qui coulisse, sur téléphone : réduite en bas, à moitié, ou en plein écran ----------
// Un doigt vers le haut agrandit la fiche, puis fait défiler le texte ; vers le bas, elle se réduit et rend la carte. La poignée fait la même chose en la touchant.
// k : la fiche ; tete : ce qui reste visible quand elle est réduite ; prise : ce qui se tire du doigt
const tiroir=(k,tete,prise)=>{
 const SUITE={mi:['plein','Agrandir la fiche'],plein:['bas','Réduire la fiche'],bas:['mi','Ouvrir la fiche']};let etat='',po=null,suivi=null,D=null,att=0;
 const haut=()=>k.getBoundingClientRect().bottom-Math.max(10,$('top').getBoundingClientRect().top),moitie=()=>Math.min(haut(),Math.round(innerHeight*.5));
 // Réduite : la poignée, le titre et la ligne de résumé
 const tetes=()=>{const L=[...k.querySelectorAll(tete)].filter(e=>e.offsetHeight&&(e.id!=='sgr'||!$('sgo').hidden));return L.length?Math.max(...L.map(e=>e.offsetTop+e.offsetHeight))+10:110};
 const va=(e,doux=true)=>{if(e==='plein'&&k.scrollHeight<=moitie()+4)e='mi';const change=e!==etat;etat=e;k.classList.remove('glisse');k.classList.toggle('bas',e==='bas');k.classList.toggle('plein',e==='plein');if(e==='bas')k.scrollTop=0;k.classList.toggle('doux',doux);k.style.maxHeight=Math.round(e==='bas'?tetes():e==='mi'?moitie():haut())+'px';po.setAttribute('aria-label',SUITE[e][1]);po.setAttribute('aria-expanded',String(e!=='bas'));clearTimeout(att);if(change&&doux)att=setTimeout(()=>suivi?.(etat),260)};
 const range=()=>{if(!etat)return;clearTimeout(att);etat='';po.remove();po=suivi=D=null;k.classList.remove('tir','bas','plein','doux','glisse');k.style.maxHeight=''},avant=auPanneau;auPanneau=()=>{avant?.();range()};
 const mettre=()=>{if(innerWidth>=800)return;po?.remove();po=el('button',{type:'button',className:'tpo',onclick:()=>va(SUITE[etat][0])});k.prepend(po);k.classList.add('tir');etat='mi';va('mi',false)};
 k.addEventListener('touchstart',e=>{D=null;if(!etat||e.touches.length>1||e.target.closest('#pr,input'))return;const t=e.touches[0];D={x:t.clientX,y:t.clientY,h:k.offsetHeight,s:k.scrollTop,tete:!!e.target.closest(prise),oui:null,V:[]}},{passive:true});
 k.addEventListener('touchmove',e=>{if(!D||!etat)return;if(e.touches.length>1){if(D.oui)fin();D=null;return}const t=e.touches[0],dy=t.clientY-D.y,dx=t.clientX-D.x;
  if(D.oui===null){if(Math.hypot(dx,dy)<4)return;D.oui=Math.abs(dy)>=Math.abs(dx)&&(D.tete||etat!=='plein'||dy>0&&D.s<=0);if(D.oui){k.classList.remove('doux','bas');k.classList.add('glisse')}}
  if(!D.oui)return;if(e.cancelable)e.preventDefault();const max=Math.min(haut(),k.scrollHeight),h=D.h-dy;k.style.maxHeight=Math.max(80,Math.min(max,h))+'px';if(!D.tete&&etat!=='plein')k.scrollTop=Math.max(0,h-max);D.V.push([e.timeStamp,t.clientY]);if(D.V.length>6)D.V.shift()},{passive:false});
 // Au lâcher : la position la plus proche, ou la suivante si le geste est vif
 const fin=()=>{const d=D;D=null;if(!d?.oui||!etat)return;const h=k.offsetHeight,a=d.V[0],b=d.V[d.V.length-1],v=b&&b[0]>a[0]?(a[1]-b[1])/(b[0]-a[0]):0,H=[['bas',tetes()],['mi',moitie()],['plein',haut()]];if(k.scrollTop>0)return va('plein');
  const L=Math.abs(v)>.4?v>0?H.filter(x=>x[1]>h+2):H.filter(x=>x[1]<h-2).reverse():[];va((L[0]||H.reduce((m,x)=>Math.abs(x[1]-h)<Math.abs(m[1]-h)?x:m))[0])};
 for(const t of['touchend','touchcancel'])k.addEventListener(t,fin);
 // Molette, clavier ou lecteur d'écran : lire plus bas agrandit aussi
 k.addEventListener('scroll',()=>{if(etat&&etat!=='plein'&&!D&&k.scrollTop>4)va('plein')},{passive:true});
 addEventListener('resize',()=>{if(!etat)return;if(innerWidth>=800)range();else va(etat,false)});
 return{mettre,range,va:e=>{if(etat){k.scrollTop=0;va(e)}},suivre:f=>{suivi=f},get etat(){return etat}}};
const TIR=tiroir($('kl'),':scope>.sd,:scope>.tbr,:scope>.vts','.tpo,.sd'),TIV=tiroir($('sv'),':scope>.row:first-of-type,#si,#sgr','.tpo,#si,#sj');
