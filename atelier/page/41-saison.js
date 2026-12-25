// ---------- Accueil du profil : ce qui a été monté depuis le 1er septembre avance sur la crête de la Grande Casse, puis le profil glisse par-dessus ----------
// Image et crête : outils/grandecasse.py. Les remontées mécaniques ne comptent pas : en ski de piste, seule la descente est comptée.
const SAISON=(()=>{
 const HAUT=3855,W=390,H=844,PAS=3,VUE='data:image/webp;base64,/*GRANDE_CASSE*/',CRETE=/*CRETE*/,calme=matchMedia('(prefers-reduced-motion:reduce)');
 let part=null,tour=0;
 // ----- Les chiffres -----
 const compter=()=>{const j=new Date(),auj=j.toLocaleDateString('sv'),de=`${j.getFullYear()-(j.getMonth()<8?1:0)}-09-01`,S={n:0,up:0,dn:0,km:0};
  for(const p of routes)for(const e of logOf(p)){if(e.d<de||e.d>auj)continue;const g=e.g&&gpsDe(p),s=p.act==='piste';S.n++;if(s)S.dn+=g?ENR.skie(g):0;else S.up+=(g?g.u:p.up)||0;S.km+=(g?(s?g.ds||0:g.d)/1000:!s&&p.km)||0}
  S.n+=ESC.seances().filter(s=>s.d>=de&&s.d<=auj).length;S.up=Math.round(S.up);S.dn=Math.round(S.dn);S.desc=!S.up&&S.dn>0;S.m=S.up||S.dn;return S};
 const sorties=()=>{const auj=new Date().toLocaleDateString('sv');return routes.flatMap(p=>logOf(p).map(e=>[p,e])).filter(([,e])=>e.d<=auj).sort((a,b)=>b[1].d.localeCompare(a[1].d))};
 // ----- La crête : le trait avance jusqu'à la part f, le reste du chemin est en pointillé -----
 const LONG=CRETE.reduce((L,y,i)=>[...L,i?L[i-1]+Math.hypot(PAS,y-CRETE[i-1]):0],[]),FIN=CRETE.length-1,trace=P=>P.length>1?'M'+P.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'):'';
 const point=f=>{const but=LONG[FIN]*f,i=Math.max(1,LONG.findIndex(v=>v>=but)),t=(but-LONG[i-1])/(LONG[i]-LONG[i-1]);return[i,[(i-1+t)*PAS,CRETE[i-1]+(CRETE[i]-CRETE[i-1])*t]]};
 const tracer=f=>{const[i,q]=point(f),P=CRETE.map((y,k)=>[k*PAS,y]),fait=trace([...P.slice(0,i),q]),[a,b,c]=$('cos').querySelectorAll('path'),[r]=$('cos').querySelectorAll('g');a.setAttribute('d',trace([q,...P.slice(i)]));for(const x of[b,c])x.setAttribute('d',f?fait:'');r.setAttribute('transform',`translate(${q})`);r.style.display=f?'':'none';return q};
 const placer=anime=>{const n=++tour;if($('prof').hidden||$('cou').hidden||part===null)return;
  const k=$('cou').clientWidth/W,S=CRETE[FIN],haut=Math.max(-(S*k-124),Math.min(0,$('cob').offsetTop-.5*H*k)),t=$('cop'),L=$('cou').clientWidth;
  $('cof').style.top=haut+'px';const m=$('com');m.hidden=false;m.style.top=haut+S*k-46+'px';m.style.left=Math.min(L-m.offsetWidth-14,FIN*PAS*k-m.offsetWidth/2)+'px';
  const arrive=()=>{const q=tracer(part);if(t.hidden)return;t.style.visibility='';
   // L'étiquette se pose sous la crête, à droite du point : elle ne cache ni le trait, ni le chemin qui reste, ni le nom
   const x=Math.max(14,Math.min(L-t.offsetWidth-14,q[0]*k-24)),dessous=CRETE.filter((y,c)=>c*PAS*k>=x-6&&c*PAS*k<=x+t.offsetWidth+6);bas=Math.max(q[1]*k+18,Math.max(...dessous)*k+12)+haut;
   // Écran trop court pour la poser dessous sans toucher le titre : au-dessus de la crête, à la place du nom
   const place=bas+t.offsetHeight+6<=$('cob').offsetTop;m.hidden=!place;t.style.left=x+'px';t.style.top=(place?bas:Math.min(q[1],...dessous)*k+haut-t.offsetHeight-14)+'px'};
  if(!part||!anime||calme.matches)return arrive();t.style.visibility='hidden';
  const t0=performance.now(),pas=x=>{if(n!==tour)return;const f=Math.min(1,(x-t0)/1100);if(f===1)return arrive();tracer(Math.max(.001,part*(1-(1-f)**3)));requestAnimationFrame(pas)};requestAnimationFrame(pas)};
 // ----- Les mots -----
 const rang=n=>n===1?'1re':n+'e',b=t=>el('b',{},t);
 const couverture=S=>{const m=v=>nf.format(v)+' m',N=Math.floor(S.m/HAUT),r=S.m%HAUT,[fait,faire,nom]=S.desc?['descendu','descendre','descente']:['grimpé','monter','montée'];part=S.m?r/HAUT:0;
  $('cot').textContent=!S.n?'Ta saison commence ici':!S.m?'Ta saison en montagne':N?`Déjà ${N} Grande Casse ${fait}e${N>1?'s':''} cette saison`:`Ta ${nom} cette saison`;
  $('con').replaceChildren(nf.format(S.n&&!S.m?S.n:S.m),el('small',{},S.n&&!S.m?S.n>1?'sorties':'sortie':'m'));
  $('coe').replaceChildren(...(!S.n?['Enregistre ta première sortie : plus tu montes, plus le trait avance sur la crête de la Grande Casse.']:!S.m?['Enregistre une sortie au GPS : plus tu montes, plus le trait avance sur la crête de la Grande Casse.']:['Encore ',b(m(HAUT-r)),` à ${faire} pour finir ta ${rang(N+1)} Grande\u00a0Casse.`]));
  $('coz').hidden=!!S.m;$('cop').hidden=!S.m;$('cop').replaceChildren(b(m(r)),` ${fait}s sur ${nf.format(HAUT)}`)};
 const profil=S=>{const cle=[AVIS.pseudo,user?.uid,favs().join()].join('|');$('pmo').hidden=!user;if($('pmo').dataset.k!==cle){$('pmo').dataset.k=cle;$('pmt').textContent=AVIS.pseudo||'Mon profil';$('pmq').textContent=maj1(favs().map(k=>nomAct(k).toLowerCase()).join(', '))||'Choisis tes activités plus bas'}
  $('pst').replaceChildren(...[[nf.format(S.n),S.n>1?'sorties':'sortie'],[nf.format(S.m)+' m',S.desc?'de descente':'de montée'],[nf.format(S.km)+' km','parcourus']].map(([v,t])=>el('div',{},b(v),t)))};
 const lieu=(p,e)=>()=>{panel('');sheet(trajet(p.id),false,true)};
 const dernieres=()=>{const L=sorties().slice(0,7),cle=L.map(([p,e])=>p.id+p.maj+e.id).join()+innerWidth,z=$('pde');z.hidden=!L.length;if(z.dataset.k===cle)return;z.dataset.k=cle;if(!L.length)return z.replaceChildren();
  const [[p,e],...R]=L,g=e.g&&gpsDe(p),n=(...x)=>x.filter(Boolean).join(' · '),D=p.act==='piste'?g&&ENR.skie(g):g?g.u:p.up,K=g?(p.act==='piste'?g.ds||0:g.d)/1000:p.km;
  z.replaceChildren(el('h2',{},'Dernière sortie'),el('button',{type:'button',className:'der',onclick:lieu(p,e)},vignette(p,112,112,12),el('span',{},b(p.name),el('small',{},`${jour(e.d,{day:'numeric',month:'long'})}, ${nomAct(p.act).toLowerCase()}`),el('em',{},n(D&&nf.format(D)+' m',K&&nk.format(K)+' km',g&&ENR.duree(g.dur))))),
   ...(R.length?[el('h2',{},'Avant ça'),el('div',{className:'def'},...R.map(([p,e])=>el('button',{type:'button',onclick:lieu(p,e)},vignette(p,220,150,26),el('span',{},b(p.name),el('small',{},jour(e.d,{day:'numeric',month:'short'}))))))]:[]))};
 const rendre=()=>{const S=compter();couverture(S);profil(S);dernieres();placer()};
 // ----- Le défilement : la barre du haut devient pleine quand le profil a recouvert la montagne -----
 const defile=()=>{const p=$('prof'),h=$('cou').offsetHeight||1,t=Math.min(1,p.scrollTop/h);p.classList.toggle('plein',!here&&p.scrollTop>=h-$('prh').offsetHeight);if(!calme.matches)$('coi').style.transform=t?`scale(${1+t*.08})`:''};
 $('prof').addEventListener('scroll',defile,{passive:true});$('cod').onclick=()=>$('prof').scrollTo({top:$('cou').offsetHeight-$('prh').offsetHeight+22,behavior:calme.matches?'auto':'smooth'});$('coz').onclick=()=>{panel('');ENR.choisir()};$('pmo').onclick=()=>$('mo').click();
 new MutationObserver(()=>placer(true)).observe($('prof'),{attributes:true,attributeFilter:['hidden']});addEventListener('resize',()=>placer());
 $('cov').src=VUE;return{rendre,defile,compter,get part(){return part}}})();
