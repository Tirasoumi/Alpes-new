// ---------- Accueil du profil : ce qui a été monté depuis le 1er septembre remplit le mont Blanc, puis le profil glisse par-dessus ----------
// Images et altitudes : outils/montblanc.py. Les remontées mécaniques ne comptent pas : en ski de piste, seule la descente est comptée.
const SAISON=(()=>{
 const HAUT=4806,W=390,H=844,VUE='data:image/webp;base64,/*MONT_BLANC*/',ALT='data:image/webp;base64,/*MONT_BLANC_ALT*/',calme=matchMedia('(prefers-reduced-motion:reduce)');
 let alt=null,pente=null,part=null,dessine=null,tour=0;
 // ----- Les chiffres -----
 const compter=()=>{const j=new Date(),auj=j.toLocaleDateString('sv'),de=`${j.getFullYear()-(j.getMonth()<8?1:0)}-09-01`,S={n:0,up:0,dn:0,km:0};
  for(const p of routes)for(const e of logOf(p)){if(e.d<de||e.d>auj)continue;const g=e.g&&gpsDe(p),s=p.act==='piste';S.n++;if(s)S.dn+=g?.n||0;else S.up+=(g?g.u:p.up)||0;S.km+=(g?(s?g.ds||0:g.d)/1000:!s&&p.km)||0}
  S.n+=ESC.seances().filter(s=>s.d>=de&&s.d<=auj).length;S.up=Math.round(S.up);S.dn=Math.round(S.dn);S.desc=!S.up&&S.dn>0;S.m=S.up||S.dn;return S};
 const sorties=()=>{const auj=new Date().toLocaleDateString('sv');return routes.flatMap(p=>logOf(p).map(e=>[p,e])).filter(([,e])=>e.d<=auj).sort((a,b)=>b[1].d.localeCompare(a[1].d))};
 // ----- La montagne : altitude de chaque point de l'image, adoucie, et sa pente à l'écran pour garder un trait régulier -----
 // Sur la crête, l'image mêle montagne et ciel : ces points-là, bien plus bas que leurs voisins, ne comptent pas.
 const lire=async()=>{if(alt)return;const i=new Image();i.src=ALT;await i.decode();const c=el('canvas',{width:W,height:H}),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,W,H).data,a=new Float32Array(W*H),g=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let X=0;X<W;X++){const o=y*W+X;if(!d[o*4])continue;const V=[];let s=0,n=0;for(let v=-2;v<3;v++)for(let u=-2;u<3;u++){const p=y+v,q=X+u;if(p>=0&&p<H&&q>=0&&q<W)V.push(d[(p*W+q)*4])}const m=Math.max(...V)-25;for(const t of V)if(t&&t>=m){s+=t;n++}a[o]=800+(s/n-1)*4050/254}
  for(let y=0;y<H;y++)for(let X=0;X<W;X++){const o=y*W+X,b=y<H-1&&a[o+W]?a[o]-a[o+W]:0,r=X<W-1&&a[o+1]?a[o]-a[o+1]:0;g[o]=Math.max(3,Math.min(40,Math.hypot(b,r)))}
  pente=g;alt=a};
 const moyenne=y=>{let s=0,n=0;for(let X=0;X<W;X++){const v=alt[Math.max(0,Math.min(H-1,y))*W+X];if(v){s+=v;n++}}return n?s/n:HAUT};
 const T=[[0,0,190,245,200],[400,0,140,184,190],[1300,6,66,86,205],[4000,4,30,40,220]];
 // Colorie sous le niveau z. e : points par point d'image, 1 pendant l'animation, 2 à l'arrêt
 const peindre=(z,e)=>{const c=$('coc'),w=W*e,h=H*e;c.width=w;c.height=h;if(z<=0)return;const x=c.getContext('2d'),I=x.createImageData(w,h),D=I.data;
  for(let y=0;y<h;y++)for(let X=0;X<w;X++){const a=X/e|0,b=y/e|0,o=b*W+a;let v=alt[o],p=pente[o];if(!v)continue;if(e>1){const r=a<W-1&&alt[o+1]||v,s=b<H-1&&alt[o+W]||v;if(Math.abs(r-v)<120&&Math.abs(s-v)<120)v+=(r-v)*(X/e-a)+(s-v)*(y/e-b)}
   const k=(z-v)/p,t=Math.max(0,Math.min(1,2.1-Math.abs(k)));if(k<=0&&!t)continue;let r=255,g=255,l=255,q=255*t;if(k>0){let i=1;while(i<3&&z-v>T[i][0])i++;const A=T[i-1],B=T[i],f=Math.min(1,(z-v-A[0])/(B[0]-A[0])),m=n=>A[n]+(B[n]-A[n])*f;r=m(1)+(255-m(1))*t;g=m(2)+(255-m(2))*t;l=m(3)+(255-m(3))*t;q=m(4)+(255-m(4))*t}
   const O=(y*w+X)*4;D[O]=r;D[O+1]=g;D[O+2]=l;D[O+3]=q}
  x.putImageData(I,0,0)};
 // L'étiquette se pose sur la ligne, à gauche, ou plus à droite quand la montagne n'est plus assez haute à gauche
 const etiquette=(z,k,haut)=>{const t=$('cop');if(t.hidden)return;let X=30,y=-1;for(;X<300&&y<0;X+=6)for(let v=0;v<H;v++){const a=alt[v*W+X];if(a&&a<=z){if(v&&alt[(v-1)*W+X]||a>z-60)y=v;break}}if(y<0){X=290;y=160}
  const L=$('cou').clientWidth;t.style.left=Math.max(16,Math.min(L-t.offsetWidth-16,X*k-24))+'px';t.style.top=Math.max(76,Math.min($('cob').offsetTop-t.offsetHeight-6,y*k+haut-t.offsetHeight-8))+'px';$('com').hidden=X>200&&z>4200};
 const placer=async anime=>{const n=++tour;if($('prof').hidden||$('cou').hidden||part===null)return;try{await lire()}catch{return}if(n!==tour||$('prof').hidden||$('cou').hidden)return;
  const k=$('cou').clientWidth/W,texte=$('cob').offsetTop,haut=Math.max(-(156*k-92),Math.min(0,texte-.6*H*k)),bas=Math.max(900,Math.min(3400,moyenne(Math.round((texte-16-haut)/k)))),fin=part>0?bas+(HAUT-bas)*part:0,cle=[Math.round(fin),k,haut].join();
  $('cof').style.top=haut+'px';$('com').style.top=haut+156*k-44+'px';if(cle===dessine&&!anime)return;dessine=cle;$('cop').style.visibility='hidden';const arrive=()=>{peindre(fin,2);if(fin)etiquette(fin,k,haut);$('cop').style.visibility=''};if(!fin||!anime||calme.matches)return arrive();
  const t0=performance.now(),pas=t=>{if(n!==tour)return;const f=Math.min(1,(t-t0)/1100);if(f===1)return arrive();peindre(bas-300+(fin-bas+300)*(1-(1-f)**3),1);requestAnimationFrame(pas)};requestAnimationFrame(pas)};
 // ----- Les mots -----
 const rang=n=>n===1?'1er':n+'e',b=t=>el('b',{},t);
 const couverture=S=>{const m=v=>nf.format(v)+' m',N=Math.floor(S.m/HAUT),r=S.m%HAUT,[fait,faire,nom]=S.desc?['descendu','descendre','descente']:['grimpé','monter','montée'];part=S.m?r/HAUT:0;
  $('cot').textContent=!S.n?'Ta saison commence ici':!S.m?'Ta saison en montagne':N?`Déjà ${N} Mont Blanc ${fait}${N>1?'s':''} cette saison`:`Ta ${nom} cette saison`;
  $('con').replaceChildren(nf.format(S.n&&!S.m?S.n:S.m),el('small',{},S.n&&!S.m?S.n>1?'sorties':'sortie':'m'));
  $('coe').replaceChildren(...(!S.n?['Enregistre ta première sortie : ce que tu montes remplira le mont Blanc.']:!S.m?['Enregistre une sortie au GPS : ce que tu montes remplira le mont Blanc.']:['Encore ',b(m(HAUT-r)),` à ${faire} pour finir ton ${rang(N+1)} Mont\u00a0Blanc.`]));
  $('coz').hidden=!!S.m;$('cop').hidden=!S.m;$('cop').replaceChildren(b(m(r)),` ${fait}s sur ${nf.format(HAUT)}`)};
 const profil=S=>{const cle=[AVIS.pseudo,user?.uid,favs().join()].join('|');$('pmo').hidden=!user;if($('pmo').dataset.k!==cle){$('pmo').dataset.k=cle;$('pmt').textContent=AVIS.pseudo||'Mon profil';$('pmq').textContent=maj1(favs().map(k=>nomAct(k).toLowerCase()).join(', '))||'Choisis tes activités plus bas'}
  $('pst').replaceChildren(...[[nf.format(S.n),S.n>1?'sorties':'sortie'],[nf.format(S.m)+' m',S.desc?'de descente':'de montée'],[nf.format(S.km)+' km','parcourus']].map(([v,t])=>el('div',{},b(v),t)))};
 const lieu=(p,e)=>()=>{panel('');sheet(trajet(p.id),false,true)};
 const dernieres=()=>{const L=sorties().slice(0,7),cle=L.map(([p,e])=>p.id+p.maj+e.id).join()+innerWidth,z=$('pde');z.hidden=!L.length;if(z.dataset.k===cle)return;z.dataset.k=cle;if(!L.length)return z.replaceChildren();
  const [[p,e],...R]=L,g=e.g&&gpsDe(p),n=(...x)=>x.filter(Boolean).join(' · '),D=p.act==='piste'?g?.n:g?g.u:p.up,K=g?(p.act==='piste'?g.ds||0:g.d)/1000:p.km;
  z.replaceChildren(el('h2',{},'Dernière sortie'),el('button',{type:'button',className:'der',onclick:lieu(p,e)},vignette(p,112,112,12),el('span',{},b(p.name),el('small',{},`${jour(e.d,{day:'numeric',month:'long'})}, ${nomAct(p.act).toLowerCase()}`),el('em',{},n(D&&nf.format(D)+' m',K&&nk.format(K)+' km',g&&ENR.duree(g.dur))))),
   ...(R.length?[el('h2',{},'Avant ça'),el('div',{className:'def'},...R.map(([p,e])=>el('button',{type:'button',onclick:lieu(p,e)},vignette(p,220,150,26),el('span',{},b(p.name),el('small',{},jour(e.d,{day:'numeric',month:'short'}))))))]:[]))};
 const rendre=()=>{const S=compter();couverture(S);profil(S);dernieres();placer()};
 // ----- Le défilement : la barre du haut devient pleine quand le profil a recouvert la montagne -----
 const defile=()=>{const p=$('prof'),h=$('cou').offsetHeight||1,t=Math.min(1,p.scrollTop/h);p.classList.toggle('plein',!here&&p.scrollTop>=h-$('prh').offsetHeight);if(!calme.matches)$('coi').style.transform=t?`scale(${1+t*.08})`:''};
 $('prof').addEventListener('scroll',defile,{passive:true});$('cod').onclick=()=>$('prof').scrollTo({top:$('cou').offsetHeight-$('prh').offsetHeight+22,behavior:calme.matches?'auto':'smooth'});$('coz').onclick=()=>{panel('');ENR.choisir()};$('pmo').onclick=()=>$('mo').click();
 new MutationObserver(()=>placer(true)).observe($('prof'),{attributes:true,attributeFilter:['hidden']});addEventListener('resize',()=>placer());
 $('cov').src=VUE;return{rendre,defile,compter,get part(){return part}}})();
