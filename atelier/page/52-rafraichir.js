// ---------- Tirer vers le bas, en haut d'une page, pour la relire ----------
// Seulement dans les pages qui lisent des données en ligne, jamais pendant qu'on écrit. Une page de plus : sa clé (celle de page()) va dans OUI.
const RAF=(()=>{const OUI=/^(suivi|avis|moderation|groupes|groupes-archives|bera|meteo)$|^groupe [^ ]+( sorties passees| sortie (?!activite$|ecrire$)[^ ]+| classement.*)?$/,z=$('gd'),r=el('div',{id:'raf',hidden:true});r.setAttribute('aria-hidden','true');
 r.innerHTML='<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4"/></svg></div>';z.after(r);
 const SEUIL=56;let D=null,en=false;
 // Le rond sort de dessous le titre de la page : la bande qui le contient coupe ce qui dépasse. t : sa course, en pixels
 const poser=t=>{r.hidden=false;r.style.top=z.querySelector('header').getBoundingClientRect().bottom+'px';const o=r.firstChild;o.style.transform=`translateY(${t-52}px)`;o.firstChild.style.transform=`rotate(${Math.round(t*4)}deg)`;r.classList.toggle('pret',t>=SEUIL)},ranger=()=>{r.hidden=true;r.classList.remove('pret','tourne')};
 // Une page en lecture montre « Lecture… » : la relecture est finie quand il n'y en a plus
 const lit=()=>[...$('gdb').querySelectorAll('.so')].some(e=>e.textContent.startsWith('Lecture'));
 const relire=async()=>{const k=NOW?.[0];if(!k||en)return;if(navigator.onLine===false){ranger();return say('Pas de réseau : la page reste comme elle était.',4000)}
  en=true;poser(SEUIL);r.classList.add('tourne');const t=Date.now();try{const g=/^groupe ([^ ]+)( classement)?/.exec(k);if(k==='suivi')SUI.oublier();else if(g?.[2])RES.oublier(g[1]);else if(g&&k==='groupe '+g[1])GR.fermer();
   const p=NOW[1]();await Promise.race([p,new Promise(f=>setTimeout(f,15e3))]);while(NOW?.[0]===k&&!z.hidden&&(Date.now()-t<600||lit()&&Date.now()-t<15e3))await new Promise(f=>setTimeout(f,100))}catch(e){console.warn('relire',e)}finally{en=false;ranger()}};
 z.addEventListener('touchstart',e=>{D=null;if(en||e.touches.length>1||z.scrollTop>0||!NOW||!OUI.test(NOW[0])||e.target.closest('textarea,input'))return;D={x:e.touches[0].clientX,y:e.touches[0].clientY,oui:null,t:0}},{passive:true});
 z.addEventListener('touchmove',e=>{if(!D)return;if(e.touches.length>1){D=null;return ranger()}const x=e.touches[0].clientX-D.x,y=e.touches[0].clientY-D.y;if(D.oui===null){if(Math.hypot(x,y)<6)return;D.oui=y>0&&y>Math.abs(x)&&z.scrollTop<=0}
  if(!D.oui)return void(D=null);if(e.cancelable)e.preventDefault();D.t=Math.max(0,Math.min(84,y*.5));poser(D.t)},{passive:false});
 z.addEventListener('touchend',()=>{const d=D;D=null;if(d?.oui)d.t>=SEUIL?relire():ranger()});z.addEventListener('touchcancel',()=>{if(D){D=null;ranger()}});
 return{relire,get en(){return en}}})();
