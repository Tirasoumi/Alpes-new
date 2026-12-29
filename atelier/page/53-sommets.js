// ---------- Reconnaître les sommets : leurs noms posés sur l'image de l'appareil photo, ou sur l'horizon dessiné ----------
// Le relief dit ce qui se voit d'ici (src/calc.js), la boussole dit où l'on regarde. Une boussole de téléphone se trompe souvent de plusieurs degrés :
// le trait de l'horizon et le doigt servent à caler les noms. L'image n'est ni gardée ni envoyée.
const CIM=(()=>{const D=Math.PI/180,LARGE=67*D,PORTEE=12e4; // LARGE : angle supposé du grand côté de l'image (26 mm), tant qu'il n'est pas mesuré : certains téléphones ouvrent leur grand-angle, 96° sur un S23 Ultra
 const NOMS=['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'],COURT=['N','NE','E','SE','S','SO','O','NO'],vers=a=>NOMS[Math.round(a/(45*D))%8],au=n=>/^[eo]/.test(n)?'à l’'+n:'au '+n,tour=a=>(a%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
 const loin=m=>m<950?`${nf.format(Math.round(m/50)*50)} m`:m<9950?`${nk.format(m/1000)} km`:`${nf.format(m/1000)} km`;
 // Écart entre le nord de la boussole et celui de la carte, en degrés. Tiré du modèle mondial WMM 2025 (NOAA) sur la zone de l'appli, à 0,15° près jusqu'en 2030
 const declin=([la,lo])=>{const x=la-46,y=lo-6,d=new Date(),t=d.getFullYear()+d.getMonth()/12-2027;return 3.053+.02683*x+.23394*y-.00199*x*x+.00872*x*y-.00329*y*y+.12917*t-.0032*t*y};
 let vu=false,jeton=0,q=null,centre=false,H=null,P=[],film=null,photo=false,noir='',zoom=1,cap=0,site=0,boussole='',sens=null,decal=null,choisi=null,aide=true,flou=0,sale=false,dernier=0,place=new Map(),verrou=null,garde=0,bas=0,suite=0,trous=false,vague=0,dessous=false,vise=null,ref=null,avantV=null,rel=null,rate=false,doute=false,opt={large:LARGE,site:0,rol:0,connu:false,doute:false},auto=false,doigt=false,vues=[],brut=null,pose0=null,rates=0,occupe=false,promis=null,mesure0=0,serie=0,avantD=0,pince=false,refus=false,images=[],mesures=[];
 const dessin=()=>store.get('cim.vue')==='dessin';
 // ----- Où regarde le téléphone : trois vecteurs (droite, haut, devant), chacun en est, nord, ciel -----
 const tourne=([e,n,z],a)=>[e*Math.cos(a)+n*Math.sin(a),n*Math.cos(a)-e*Math.sin(a),z],scal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},croix=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // Un sommet verrouillé : la boussole ne rattrape la dérive qu'en dix minutes, et pas du tout si elle s'écarte trop
 const tenu=()=>auto||doigt||ref||vise&&avantV[2],visable=()=>photo&&sens&&!centre,rattrape=(o,t)=>{const e=ecartA(o,decal);if(Math.abs(e)<15*D)decal+=e*Math.min(1,(t-vieille)/6e5);vieille=t};let vieille=0;
 const azimut=v=>Math.atan2(v[0],v[1]),ecartA=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 // Position brute du téléphone, et depuis quand il ne bouge presque plus
 const noter=(f,h,t)=>{brut={f,h,t};if(!pose0||scal(f,pose0.f)<Math.cos(.6*D))pose0={f,t}};
 const capter=e=>{if(!vu||e.alpha==null||e.beta==null||e.gamma==null)return;const iphone=e.webkitCompassHeading!=null,sur=iphone||e.type==='deviceorientationabsolute'||e.absolute===true;if((ref||doigt)&&boussole==='relative'&&sur)return;
  const a=e.alpha*D,b=e.beta*D,g=e.gamma*D,A=Math.cos(a),B=Math.cos(b),C=Math.cos(g),sa=Math.sin(a),sb=Math.sin(b),sg=Math.sin(g);
  const X=[A*C-sa*sb*sg,sa*C+A*sb*sg,-B*sg],Y=[-B*sa,A*B,sb],Z=[C*sa*sb+A*sg,sa*sg-A*C*sb,B*C],w=(screen.orientation?.angle??window.orientation??0)*D,cw=Math.cos(w),sw=Math.sin(w);
  let h=X.map((v,i)=>sw*v+cw*Y[i]),f=Z.map(v=>-v);
  if(iphone)noter(f,h,performance.now());
  // iPhone : l'angle « alpha » part de n'importe où, la boussole est donnée à côté. On rapproche doucement l'un de l'autre
  if(iphone){if(e.webkitCompassAccuracy>=0){const v=Math.hypot(Y[0],Y[1])>.5?Y:f,o=e.webkitCompassHeading*D-azimut(v);const t=performance.now();if(decal!=null&&tenu())rattrape(o,t);else{decal=decal==null?o:decal+ecartA(o,decal)*.05;vieille=t}}if(decal==null)return;h=tourne(h,decal);f=tourne(f,decal)}else if(!sur&&boussole!=='oui')noter(f,h,performance.now());
  // Android donne deux mesures : la boussole, que le métal et l'électronique dévient, et les seuls mouvements du téléphone.
  // Une fois un sommet verrouillé, on suit les mouvements ; la boussole ne rattrape plus que leur lente dérive
  let suivi=false;const t=performance.now();if(!iphone&&boussole==='oui'){if(!sur){rel={Y,f,t};noter(f,h,t);if(!tenu()||decal==null)return;h=tourne(h,decal);f=tourne(f,decal);suivi=true}
   else if(tenu()&&decal!=null&&(!rel||t-rel.t>500))return;else if(rel&&t-rel.t<500){const k=Math.hypot(Y[0],Y[1])>.5,o=azimut(k?Y:f)-azimut(k?rel.Y:rel.f);if(tenu()&&decal!=null)return rattrape(o,t);decal=o;vieille=t;if(tenu())return}else{decal=null;noter(f,h,t)}}
  const neuf=sur||suivi?'oui':'relative';if(sens&&boussole===neuf){const k=Math.min(1,.1+4*Math.acos(Math.min(1,Math.max(-1,scal(f,sens.f)))));f=unit(sens.f.map((v,i)=>v+(f[i]-v)*k));h=sens.h.map((v,i)=>v+(h[i]-v)*k)}
  h=unit(h.map((v,i)=>v-scal(h,f)*f[i]));sens={f,h};if(boussole!==neuf){boussole=neuf;images=[];cap=site=0;bouge=false;if(neuf==='relative')cap=depart()-Math.atan2(f[0],f[1]);dire()}peindre()};
 // Sans boussole : la direction de la vue 3D, sinon celle du sommet le plus marquant
 const depart=()=>three&&gl?gl.getBearing()*D:P[0]?.a??0;
 const oeil=()=>{if(!sens)return{f:[Math.sin(cap)*Math.cos(site),Math.cos(cap)*Math.cos(site),Math.sin(site)],h:[-Math.sin(cap)*Math.sin(site),-Math.cos(cap)*Math.sin(site),Math.cos(site)]};
  return pose(sens.f,sens.h,cap+nord(),site+(photo?opt.site:0),photo?opt.rol:0)},nord=()=>boussole==='oui'&&q?declin(q)*D:0;
 // ----- Un sommet reconnu sert de repère : pendant la visée, l'horizon reste posé avec ce sommet au milieu de l'image ; verrouiller garde ce calage -----
 const caler=p=>{for(let i=0;i<4;i++){const f=oeil().f;cap+=ecartA(p.a,azimut(f));site=Math.max(-50*D,Math.min(50*D,site+p.e-Math.asin(Math.max(-1,Math.min(1,f[2])))))}};
 const viser=p=>{avantV=[cap,site,ref];ref=null;vise=choisi=p;rate=false;dire()},lacher=()=>{if(!vise)return;[cap,site,ref]=avantV;vise=null;dire()};
 // La hauteur donnée par le téléphone est fiable : un grand écart veut dire qu'il ne vise pas ce sommet
 const verrouiller=()=>{caler(vise);if(Math.abs(site)>12*D){rate=true;return dire()}
  if(rel&&!avantV[2]&&!auto&&performance.now()-rel.t<500)decal=azimut(sens.f)-azimut(rel.f);ref=vise;doute=false;vise=choisi=null;bouge=true;aide=false;dire()};
 // ----- Appareil photo -----
 const fermerFilm=()=>{film?.getTracks().forEach(t=>t.stop());film=null;photo=false;$('pvi').srcObject=null;$('pvi').hidden=true;oublier();lacher()};
 const filmer=async()=>{noir='';if(window.Native&&!Native.photo){noir='appli';return}if(!navigator.mediaDevices?.getUserMedia){noir='absent';return}const moi=jeton;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(moi!==jeton||!vu||dessin()||film||document.hidden){s.getTracks().forEach(t=>t.stop());return}
   film=s;const v=$('pvi');v.srcObject=s;v.hidden=false;s.getVideoTracks()[0]?.addEventListener('ended',()=>{if(film===s){fermerFilm();noir='perdu';dire();peindre()}});await v.play().catch(()=>{});if(film===s){photo=true;objectif()}}
  catch(e){if(moi===jeton)noir=e?.name==='NotAllowedError'?'refus':'absent'}if(moi===jeton&&vu){dire();peindre()}};
 // ----- Se caler tout seul : les crêtes de l'image sont comparées à l'horizon calculé (src/calc.js), sur l'appareil. Rien n'est gardé ni envoyé -----
 // On apprend aussi ce que le téléphone ne dit pas : l'angle de vue de son objectif, et de combien il est penché par rapport aux capteurs
 const cleFilm=()=>`${film?.getVideoTracks()[0]?.label||''} ${$('pvi').videoWidth+'x'+$('pvi').videoHeight}`,toile=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 // L'image s'arrête, change de forme ou les capteurs repartent d'ailleurs : ce qui était en cours ne vaut plus rien
 const oublier=()=>{serie++;auto=false;promis=null;vues=images=[];mesures=[];rates=0},objectif=()=>{oublier();let o=null;try{o=JSON.parse(store.get('cim.optique'))}catch{}opt=o?.[0]===cleFilm()?{large:o[1],site:o[2],rol:o[3],connu:true,doute:!!o[4]}:{large:LARGE,site:0,rol:0,connu:false,doute:false}};
 const retenir=()=>store.set('cim.optique',JSON.stringify([cleFilm(),opt.large,opt.site,opt.rol,opt.doute?1:0]));
 const calable=()=>visable()&&!vague&&boussole==='oui'&&pool().length>0;
 const sur=(r,note,part,net)=>r&&r.note<=note&&r.part>=part&&r.gauche>=.4&&r.droite>=.4&&r.relief>=.3&&r.net>=net;
 const PERDU=8,manque=()=>{if(++rates===PERDU&&auto)dire()},regler=(r,k)=>{const c=r.cap-(decal??0)-nord();cap+=ecartA(c,cap)*k;site=0;opt.site+=(r.site-opt.site)*k;opt.rol+=(r.rol-opt.rol)*k;opt.large+=(r.large-opt.large)*k;const neuf=!auto;auto=bouge=true;if(doigt)aide=true;doigt=false;if(neuf||rates>=PERDU){rates=0;dire()}rates=0;peindre()};
 // Angle de vue mesuré en tournant : le décor glisse dans l'image d'autant que le téléphone a tourné. Marche partout, même crêtes cachées ou noms calés au doigt
 const glisser=async(D0,w,h,f,u,ok)=>{const vue={...gris({D:D0,w,h,k:Math.max(1,Math.round(Math.max(w,h)/320))}),f,u},tourne=o=>Math.acos(Math.max(-1,Math.min(1,scal(o.f,f)))),avec=images.filter(o=>o.w===vue.w&&tourne(o)>6*D&&tourne(o)<30*D).sort((a,b)=>tourne(b)-tourne(a))[0];if(images.every(o=>tourne(o)>3*D))images=[...images.slice(-5),vue];
  if(!avec)return;const m=await travail('angle',{a:avec,b:vue});if(!ok()||!m||m.net<.45||m.net-m.autre<.12)return;
  // Un angle déjà vérifié sur les crêtes ne cède que devant un écart franc : l'appareil photo a changé d'objectif. Une mesure n'en confirme une autre que si elle vient d'une autre paire d'images
  const acquis=opt.connu&&!opt.doute;if(acquis&&Math.abs(m.large/opt.large-1)<.08)return;const ecart=(p,q)=>scal(p,q)<Math.cos(3*D),pareil=mesures.find(o=>Math.abs(o.large/m.large-1)<.04&&(ecart(o.a,avec.f)||ecart(o.b,f)));mesures=[...mesures.slice(-4),{...m,a:avec.f,b:f}];if(!pareil&&(m.net<.6||tourne(avec)<9*D))return;
  const n=k=>pareil?(m[k]+pareil[k])/2:m[k],s=n('site');if(site)site-=s-opt.site;opt={large:n('large'),site:s,rol:n('rol'),connu:true,doute:true};promis=null;if(rates>=PERDU){rates=0;dire()}rates=0;if(!acquis)retenir();peindre()};
 const observer=async()=>{const t=performance.now(),v=$('pvi'),crete=calable()&&H&&!ref&&!vise&&!refus&&!B.size,mesurer=!vise&&(!opt.connu||rates>=PERDU);if(!visable()||!pool().length||!crete&&!mesurer||occupe||!brut||t-brut.t>300||t-pose0.t<250||t-mesure0<(auto?1500:500)||!v.videoWidth||document.hidden)return;
  occupe=true;mesure0=t;const moi=serie,horizon=H;try{const k=Math.min(1,960/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*k),h=Math.round(v.videoHeight*k),f=brut.f,u=brut.h;toile.canvas.width=w;toile.canvas.height=h;toile.drawImage(v,0,0,w,h);const D0=toile.getImageData(0,0,w,h).data;
   if(mesurer)await glisser(D0,w,h,f,u,()=>moi===serie&&vu&&photo&&!vise);if(!crete||H!==horizon||moi!==serie)return;
   if(H.ciel===undefined){H.ciel=new Float32Array(H.N);for(let a=0;a<H.N;a++){let e=-.2;for(let j=0;j<H.K&&H.cretes[(a*H.K+j)*2+1];j++)e=H.cretes[(a*H.K+j)*2];H.ciel[a]=e}}
   const total=()=>cap+(decal??0)+nord(),lance=(vues,plus)=>travail('caler',{vues,w,h,ciel:horizon.ciel,cap:total(),site:opt.site,rol:opt.rol,large:opt.large,doute:opt.doute,...plus}),ok=()=>moi===serie&&vu&&H===horizon&&photo&&!ref&&!vise&&!refus&&!B.size;
   // Rien ne correspond depuis longtemps : l'angle retenu est peut-être celui d'un autre objectif, on essaie aussi sans lui
   const connu=opt.connu&&(auto||rates<PERDU||rates%3>0),suivi=auto&&connu&&rates<4,r=await lance([{D:D0,f,u}],{connu,suivi});if(!ok())return;
   if(connu){if(sur(r,.3,.65,suivi?0:1.2)){if(suivi||promis!==null&&Math.abs(ecartA(r.cap,promis))<1.2*D){promis=null;regler(r,suivi?.4:1);if(opt.doute&&Math.abs(r.site-opt.site)<.5*D){opt.doute=false;retenir()}}else promis=r.cap}else{promis=null;manque()}return}
   if(!r||r.note>.32||r.part<.6){promis=null;manque();return}
   // Angle de vue inconnu : une image très nette suffit pour se caler, il en faut deux, prises en tournant, pour le retenir
   const vue={B:r.B,f,u};vues=vues.filter(o=>scal(o.f,f)<Math.cos(5*D)).slice(-2);let bon=null;
   if(vues.length){const R=await lance([...vues,vue],{connu:false});if(!ok())return;if(sur(R,.25,.7,1.2))bon=R}
   vues.push(vue);if(bon){regler(bon,1);opt.connu=true;opt.doute=false;retenir()}else if(sur(r,.22,.8,1.3)){if(promis!==null&&Math.abs(ecartA(r.cap,promis))<1.5*D){regler(r,1);opt.connu=false}promis=r.cap}else{promis=null;manque()}}
  catch{}finally{occupe=false}};
 setInterval(()=>{if(vu)observer()},120);
 // ----- Projection -----
 let L=0,T=0,F=1;const taille=()=>{const c=$('pac'),r=devicePixelRatio>2?2:devicePixelRatio||1;L=c.clientWidth;T=c.clientHeight;if(c.width!==Math.round(L*r)||c.height!==Math.round(T*r)){c.width=Math.round(L*r);c.height=Math.round(T*r)}const v=$('pvi'),w=v.videoWidth,h=v.videoHeight;F=zoom*(photo&&w&&h?Math.max(L/w,T/h)*Math.max(w,h):Math.max(L,T))/2/Math.tan((photo?opt.large:LARGE)/2);return r};
 const plan=o=>{const r=croix(o.f,o.h);return(a,e)=>{const c=Math.cos(e),v=[Math.sin(a)*c,Math.cos(a)*c,Math.sin(e)],z=scal(v,o.f);return z<.15?null:[L/2+F*scal(v,r)/z,T/2-F*scal(v,o.h)/z]}};
 const melange=(a,b,t)=>{const k=[a,b].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));return`rgb(${k[0].map((v,i)=>Math.round(v+(k[1][i]-v)*t)).join()})`};
 const peindre=()=>{if(sale||!vu)return;sale=true;requestAnimationFrame(()=>{sale=false;if(vu)image()})};
 const image=()=>{if(vise)caler(vise);const r=taille(),g=$('pac').getContext('2d'),o=oeil(),pr=plan(o),A=tour(Math.atan2(o.f[0],o.f[1])),nuit=Theme.nuit;g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,L,T);$('pvi').style.transform=zoom>1?`scale(${zoom})`:'';
  $('pah').textContent=H||sens?`${COURT[Math.round(A/(45*D))%8]} ${Math.round(A/D)%360}°`:'';
  if(!photo){const f=g.createLinearGradient(0,0,0,T);f.addColorStop(0,teint(nuit?'--fond':'--teinte'));f.addColorStop(1,teint('--bg'));g.fillStyle=f;g.fillRect(0,0,L,T)}
  if(!H)return void $('pan').replaceChildren();
  const pas=2*Math.PI/H.N,demi=Math.min(Math.PI*.45,Math.atan(Math.hypot(L,T)/2/F)+.06),i0=Math.floor((A-demi)/pas),i1=Math.ceil((A+demi)/pas),N=H.N,ix=i=>(i%N+N)%N;
  // Dessin : une nappe par tranche de distance, de la plus lointaine à la plus proche
  if(!photo){const pale=teint(nuit?'--line':'--ban3'),fort=teint(nuit?'--bg':'--ban2');for(let b=H.B-1;b>=0;b--){g.beginPath();let n=0;for(let i=i0;i<=i1;i++){const p=pr(i*pas,H.plans[ix(i)*H.B+b]>-1?H.plans[ix(i)*H.B+b]:-1);if(p){n++?g.lineTo(...p):g.moveTo(...p)}}for(let i=i1;i>=i0;i-=20){const p=pr(i*pas,-1.1);if(p)g.lineTo(...p)}if(n>1){g.closePath();g.fillStyle=melange(pale,fort,(1-b/(H.B-1))**1.2);g.fill()}}}
  // Crêtes : là où le relief en cache un autre. La plus haute de chaque direction est la ligne d'horizon
  const trait=(ciel)=>{g.beginPath();for(let i=i0;i<i1;i++){const a=ix(i),b=ix(i+1);for(let k=0;k<H.K;k++){const o=(a*H.K+k)*2,d=H.cretes[o+1];if(!d)break;const haut=k===H.K-1||!H.cretes[o+3];if(haut!==ciel||!ciel&&d<400)continue;
    let m=-1,e=.12;for(let j=0;j<H.K;j++){const w=H.cretes[(b*H.K+j)*2+1];if(!w)break;const v=Math.abs(Math.log(w/d));if(v<e){e=v;m=j}}if(m<0&&!ciel)continue;if(m<0)for(m=0;m<H.K-1&&H.cretes[(b*H.K+m)*2+3];)m++;
    if(!ciel&&Math.abs(H.cretes[(b*H.K+m)*2]-H.cretes[o])>.012)continue;const p=pr(i*pas,H.cretes[o]),s=pr((i+1)*pas,H.cretes[(b*H.K+m)*2]);if(p&&s){g.moveTo(...p);g.lineTo(...s)}}}};
  g.lineCap=g.lineJoin='round';const fil=(c,w,a)=>{g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=a;g.stroke();g.globalAlpha=1},clair=teint('--surban'),bord=teint('--bord');
  trait(false);photo?(fil(bord,3,.35),fil(clair,1,.7)):fil(teint(nuit?'--soft':'--surban'),1,.55);trait(true);photo?(fil(bord,5,.5),fil(clair,2.4,1)):fil(teint('--lien'),2,1);
  // Points cardinaux, posés en bas de l'image
  g.font="700 14px 'Red Hat Text',Roboto,Arial,sans-serif";g.textAlign='center';g.lineWidth=4;g.strokeStyle=bord;g.fillStyle=clair;for(let k=vise?8:0;k<8;k++){const p=pr(k*45*D,0);if(p&&p[0]>14&&p[0]<L-14){const y=T-bas-16;g.strokeText(COURT[k],p[0],y);g.fillText(COURT[k],p[0],y)}}
  etiquettes(g,pr,clair,bord)};
 // ----- Noms : les plus marquants d'abord, sans chevauchement. Chacun garde sa rangée tant qu'il peut, sinon tout danse -----
 const mesure=document.createElement('canvas').getContext('2d'),largeur=p=>{if(!p.w){mesure.font="700 14px 'Red Hat Text',Roboto,Arial,sans-serif";const n=mesure.measureText(p.n).width;mesure.font="500 13px 'Red Hat Text',Roboto,Arial,sans-serif";const a=p.z?mesure.measureText(alt(p)).width+5:0;p.long=n+a>200;p.w=Math.min(240,Math.ceil(n+(p.long?0:a)+27))}return p.w};
 const alt=p=>p.z?`${nf.format(p.z)} m`:'';
 const etiquettes=(g,pr,clair,bord)=>{const HAUT=$('pab').parentNode.querySelector('header').offsetHeight+4,fin=T-bas-30,V=[];for(const p of vise?[vise]:P){const s=pr(p.a,p.e);if(s&&s[0]>24&&s[0]<L-24&&(vise||s[1]>HAUT&&s[1]<fin))V.push([p,s])}
  const t=performance.now();if(t-dernier>180||choisi&&!place.has(choisi)){dernier=t;const avant=place,R=[],mis=[];place=new Map();
   // Les rangées partent de l'horizon affiché : vers le haut, ou vers le bas s'il n'y a pas la place au-dessus
   const Y=V.slice(0,12).map(v=>v[1][1]),haut=Math.min(...Y)-(vise?30:14)-HAUT;if(V.length)dessous=haut<(dessous?120:88);const base=!V.length?0:dessous?Math.min(fin-88,Math.max(...Y)+(vise?30:18)):haut+HAUT;flou=flou&&Math.abs(base-flou)<90?flou+(base-flou)*.4:base;const n=Math.max(1,Math.min(7,Math.floor((dessous?fin-flou:flou-HAUT)/44)));
   for(const v of V)v[2]=v[0].s+(avant.has(v[0])?.35:0)+(v[0]===choisi||v[0]===ref?99:0);V.sort((a,b)=>b[2]-a[2]);
   for(const[p,[x]]of V){if(mis.length>=16)break;const w=largeur(p),g=Math.max(6,Math.min(L-w-6,x-w/2)),pris=avant.get(p)?.k,O=[...Array(n).keys()];if(pris<n)O.unshift(pris);
    const k=O.find(k=>mis.every(m=>(m.k!==k||g+w+6<m.g||m.g+m.w+6<g)&&(m.k>=k||x<m.g-3||x>m.g+m.w+3)&&(m.k<=k||m.x<g-3||m.x>g+w+3)));if(k===undefined)continue;const m={k,g,w,x};mis.push(m);place.set(p,m)}}else suite||=setTimeout(()=>{suite=0;peindre()},200);
  const Z=$('pan'),reste=new Set(Z.children);for(const[p,s]of V){const m=place.get(p);if(!m)continue;const w=m.w,x=Math.max(6,Math.min(L-w-6,s[0]-w/2)),y=dessous?flou+m.k*44:flou-(m.k+1)*44,b=p.b||=el('button',{type:'button',onclick:()=>choisir(p)},el('span',{},el('b',{},p.n),...(p.z&&!p.long?[' '+alt(p)]:[])));
   if(s[1]>y+42||s[1]<y+2){g.beginPath();g.moveTo(s[0],s[1]<y?y+4:y+40);g.lineTo(s[0],s[1]);if(photo){g.strokeStyle=bord;g.globalAlpha=.55;g.lineWidth=3;g.stroke();g.globalAlpha=1}g.strokeStyle=photo?clair:teint('--ink');g.lineWidth=1.5;g.stroke()}g.beginPath();g.arc(s[0],s[1],p===choisi?6:4,0,7);g.fillStyle=teint('--repere');g.fill();g.lineWidth=2;g.strokeStyle=clair;g.stroke();
   if(p===vise||p===ref)for(const[c,l]of[[bord,6],[clair,3]]){g.beginPath();g.arc(s[0],s[1],p===vise?26:12,0,7);g.lineWidth=l;g.strokeStyle=c;g.stroke()}
   b.classList.toggle('ref',p===ref);
   b.style.width=w+'px';b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;b.setAttribute('aria-pressed',p===choisi);b.setAttribute('aria-label',`${p===ref?'Repère : ':''}${p.n}${p.z?', '+alt(p):''}, à ${loin(p.d)}`);if(b.parentNode!==Z)Z.append(b);reste.delete(b)}
  for(const b of reste)b.remove()};
 // ----- Le bas de l'écran : attente, aide, sommet choisi -----
 const bloc=(...c)=>{$('pab').replaceChildren(...c.length?[el('div',{},...c)]:[]);bas=$('pab').offsetHeight;peindre()},bt=(t,f,c='')=>el('button',{type:'button',className:c,onclick:f},t),croixB=f=>{const b=el('button',{type:'button',className:'cx','aria-label':'Fermer',onclick:f});b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M19 5 5 19"/></svg>';return b};
 const SANS={appli:'L’appareil photo demandera une nouvelle version de l’appli Android. En attendant, voici l’horizon dessiné.',refus:'L’appareil photo n’est pas autorisé : voici l’horizon dessiné. Tu peux l’autoriser dans les réglages du navigateur ou du téléphone.',absent:'Pas d’appareil photo ici : voici l’horizon dessiné.',perdu:'L’appareil photo s’est arrêté : voici l’horizon dessiné.'};
 let etat='';const dire=()=>{if(!vu)return;const f=$('paf');f.hidden=!H||['appli','absent'].includes(noir);f.textContent=photo?'Voir le dessin':'Voir la photo';
  if(etat==='attente')return bloc(el('p',{},'Calcul de l’horizon autour de toi…'));
  if(etat==='relief')return bloc(el('p',{},'Le relief n’a pas pu se charger. Vérifie le réseau.'),bt('Réessayer',()=>calculer(),'k'));
  if(etat==='position')return bloc(el('p',{},'Ta position est introuvable, ou hors de la zone couverte. Tu peux regarder l’horizon depuis le milieu de la carte.'),el('div',{className:'row'},bt('Réessayer',()=>situer()),bt('Utiliser la carte',()=>{const c=map.getCenter();centre=true;q=[c.lat,c.lng];calculer()},'k')));
  if(vise)return bloc(el('h2',{},vise.n),el('p',{},(rate?'Le téléphone ne vise pas à la bonne hauteur. ':'')+'Amène ce sommet dans le rond, la ligne posée sur les crêtes, puis verrouille.'),el('div',{className:'row'},bt('Annuler',lacher),bt('Verrouiller',verrouiller,'k')));
  if(choisi){const p=choisi;return bloc(croixB(()=>choisir(null)),el('h2',{},p.n),el('p',{},`${p.z?alt(p):'Altitude inconnue'}, à ${loin(p.d)} ${au(vers(p.a))}`),el('div',{className:'row'},...(p===ref?[bt('Déverrouiller',()=>{ref=null;doigt=refus=false;dire()})]:visable()?[bt('Viser',()=>viser(p))]:[]),bt('Voir sur la carte',()=>{const s=[p.la,p.lo];partirVers();fermer();panel('');ICI.suivre(false);map.setView(s,Math.max(14,map.getZoom()));say(p.n+(p.z?`, ${alt(p)}`:''),5000)},'k')))}
  if(ref&&!aide)return bloc(el('p',{},'Calé sur ',el('b',{},ref.n),doute?'. Après la pause, vérifie les noms et recale si besoin.':' : les autres noms suivent.',!photo&&SANS[noir]?' '+SANS[noir]:''),el('div',{className:'row'},bt('Déverrouiller',()=>{ref=null;doigt=refus=false;dire()}),...(visable()&&P.includes(ref)?[bt('Recaler',()=>viser(ref))]:[])));
  if(aide)return bloc(croixB(()=>{aide=false;dire()}),el('p',{},(centre?'Vu depuis le milieu de la carte. ':'')+(!photo&&noir?SANS[noir]+' ':'')+(etat==='noms'?'Les noms des sommets n’ont pas pu se charger. ':trous?'Une partie des noms n’a pas pu se charger. ':P.length?'':'Aucun sommet nommé en vue d’ici. ')+(vague?`Position approximative, à ${loin(vague)} près : les noms peuvent être faux. `:'')+(auto?rates>=PERDU?'Les crêtes ne se reconnaissent plus dans l’image : les noms suivent les mouvements du téléphone.':'Les noms sont calés sur les crêtes que voit l’appareil photo.':boussole==='oui'?calable()?'Vise l’horizon sans bouger : les noms se calent sur les crêtes. Sinon, touche un sommet que tu reconnais, puis verrouille-le.':'La boussole peut se tromper : fais glisser l’image pour caler le trait sur l’horizon.':boussole?'Pas de boussole sur cet appareil : fais glisser l’image pour caler le trait sur l’horizon.':'Fais glisser l’image pour regarder autour.')),
   el('small',{},(H?.manque>.05?'Une partie du relief manque. ':'')+'D’après le relief seul, sans les arbres ni les nuages. Sommets © OpenStreetMap, relief Terrain Tiles.'));
  if(doigt&&calable()&&!refus)return bloc(el('p',{},'Calé au doigt. Garde l’horizon dans l’image sans bouger : les noms finiront de se caler sur les crêtes.'),bt('Annuler mon réglage',()=>{doigt=false;aide=true;promis=null;cap=avantD;site=0;dire();peindre()}));
  if(doigt&&calable())return bloc(el('p',{},'Calé au doigt.'),bt('Caler sur les crêtes',()=>{doigt=refus=false;aide=true;promis=null;cap=avantD;site=0;dire();peindre()}));
  bloc()};
 const choisir=p=>{choisi=p;dire();peindre()};
 // ----- Sommets nommés : la copie du robot, OpenFreeMap pour l'Espagne (hors de la copie) ou si elle manque -----
 const nommes=async()=>{const I=(await COPIE.sommaire())?.cimes,oui=new Set(I?.cases),[la,lo]=q,dl=PORTEE/111195,dn=dl/Math.cos(la*D),C=[],E=new Map();
  for(let x=Math.floor((lo-dn)*2);x<=Math.floor((lo+dn)*2);x++)for(let y=Math.floor((la-dl)*2);y<=Math.floor((la+dl)*2);y++){const k=x+'/'+y;if(oui.has(k)&&dist(q,[Math.max(y/2,Math.min(y/2+.5,la)),Math.max(x/2,Math.min(x/2+.5,lo))])<=PORTEE)C.push(k)}
  const[u0,v1]=norm([lo-dn,la-dl]).map(t=>Math.floor(t*512)),[u1,v0]=norm([lo+dn,la+dl]).map(t=>Math.floor(t*512));for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++)if(!I||SHAPES.es&&cover(SHAPES.es,{z:9,x:u,y:v})!=='none')E.set(u+'/'+v,[9,u,v]);
  if(!I){const[u,v]=norm([lo,la]).map(t=>t*2048);for(const a of[-.9,0,.9])for(const b of[-.9,0,.9])E.set('p'+Math.floor(u+a)+'/'+Math.floor(v+b),[11,Math.floor(u+a),Math.floor(v+b)])}
  let rate=0;const lus=[],file=[...C.map(k=>async()=>lus.push(...await COPIE.lire(`cimes/${k.replace('/','-')}.json`,I.date))),...[...E.values()].map(t=>async()=>lus.push(...(await lieuxT(...t)).filter(f=>f.g==='sommet').map(f=>[f.n,...f.q,f.e])))],n=file.length;
  await Promise.all([0,1,2,3].map(async()=>{for(let f;f=file.shift();)await f().catch(()=>{rate++})}));if(n&&rate>=n)throw new Error('sommets');
  // Le même sommet peut venir des deux sources
  const G=new Map(),O=[];for(const s of lus){const k=flat(s[0]),L=G.get(k)||[];if(L.some(o=>dist([o[1],o[2]],[s[1],s[2]])<400))continue;L.push(s);G.set(k,L);O.push(s)}return{O,trous:rate>0}};
 const calculer=async()=>{const moi=++garde,ouvert=jeton,ici=q,ok=()=>vu&&moi===garde&&ouvert===jeton;if(!H){etat='attente';dire()}
  const S=nommes().catch(()=>null);let h;try{h=await travail('horizon',{q:ici})}catch{if(ok()&&!H){etat='relief';dire()}return}if(!ok())return;H=h;etat='';if(!P.length)peindre();
  const r=await S,s=r?.O;let V=[];if(s)try{V=await travail('enVue',{q:ici,L:s.map(o=>[o[1],o[2],o[3]])})}catch{}if(!ok())return;etat=s?'':'noms';trous=!!r?.trous;
  P=V.map(([i,a,e,d])=>{const o=s[i],k=Math.round(a/(2*Math.PI)*H.N)%H.N;let ciel=-2;for(let j=0;j<H.K&&H.cretes[(k*H.K+j)*2+1];j++)ciel=H.cretes[(k*H.K+j)*2];
   return{n:o[0],la:o[1],lo:o[2],z:o[3],a,e,d,s:(o[3]||H.z)/1000-Math.log2(Math.max(1,d/4000))*.55+(e>ciel-.004?.6:0)}}).sort((a,b)=>b.s-a.s);place=new Map();dernier=0;const meme=o=>o&&P.find(p=>p.n===o.n&&p.la===o.la);ref=meme(ref)||ref;if(vise){avantV[2]=meme(avantV[2])||avantV[2];if(!meme(vise))lacher()}choisi=meme(choisi)||null;if(vise)vise=choisi;if(!bouge&&boussole!=='oui'){cap=depart()-(sens?Math.atan2(sens.f[0],sens.f[1]):0);if(!sens)site=P[0]?P[0].e-6*D:0}dire()};
 let bouge=false;const situer=()=>{etat='attente';centre=false;vague=0;dire();const moi=jeton,ok=p=>{if(moi!==jeton||!vu)return;const n=[p.coords.latitude,p.coords.longitude];if(!ZONE.contains(n))return ko();q=n;vague=p.coords.accuracy>500?p.coords.accuracy:0;store.set('pos.ok','1');ICI.debut();calculer()},ko=()=>{if(moi===jeton&&vu){etat='position';dire()}};navigator.geolocation?ICI.une(ok,ko,{enableHighAccuracy:true,maximumAge:60000,timeout:15000}):ko()};
 // On avance : l'horizon se recalcule tous les 200 m
 setInterval(()=>{if(vu&&H&&!centre&&q&&ICI.q&&!ICI.vieux&&!document.hidden&&ICI.prec<=500&&dist(q,ICI.q)>200){q=ICI.q;vague=0;calculer()}},4000);
 const veiller=async()=>{try{const w=await navigator.wakeLock?.request('screen');if(!vu)w?.release();else verrou=w}catch{}};
 const ecouter=on=>{for(const t of['deviceorientationabsolute','deviceorientation'])window[on?'addEventListener':'removeEventListener'](t,capter)};
 const ouvrir=()=>{MESURE.vu('cim');jeton++;vu=true;H=null;P=[];q=null;choisi=null;aide=true;zoom=1;cap=site=0;boussole='';sens=decal=vise=ref=rel=brut=null;doigt=refus=false;oublier();bouge=false;flou=0;place=new Map();noir='';say('');panel('');$('pano').hidden=false;$('pax').focus({preventScroll:true});
  // L'iPhone n'accepte ces deux demandes que pendant le toucher
  ecouter(true);try{window.DeviceOrientationEvent?.requestPermission?.()?.then(r=>{if(r==='granted'&&vu){ecouter(false);ecouter(true)}},()=>{})}catch{}if(!dessin())filmer();veiller();situer()};
 const fermer=()=>{if(!vu)return;vu=false;jeton++;garde++;ecouter(false);fermerFilm();verrou?.release().catch(()=>{});verrou=null;$('pano').hidden=true;$('pan').replaceChildren();P=[];H=choisi=vise=ref=null;$('cim').focus({preventScroll:true})};
 $('cim').onclick=ouvrir;$('pax').onclick=fermer;$('paf').onclick=()=>{aide=!ref;if(photo){store.set('cim.vue','dessin');fermerFilm();noir=''}else{store.set('cim.vue','');filmer()}dire()};
 document.addEventListener('visibilitychange',()=>{if(!vu)return;// En veille, les capteurs repartent de n'importe où : la boussole remet le repère en place, sans elle il est perdu
  if(document.hidden){fermerFilm();decal=null;doute=true;if(boussole==='relative'){ref=null;doigt=refus=false}dire()}else{if(!dessin()&&!film)filmer();veiller()}});
 for(const t of['resize','theme'])addEventListener(t,()=>{if(vu){bas=$('pab').offsetHeight;peindre()}});$('pvi').addEventListener('resize',()=>{if(photo)objectif();peindre()});
 // ----- Le doigt : glisser cale l'image ou la fait tourner, écarter deux doigts agrandit -----
 const c=$('pac'),B=new Map();let ecart=0,chemin=0;const bouger=(x,y)=>{if(vise||ref)return;bouge=true;if(photo&&!doigt){avantD=cap;refus=auto;doigt=true;auto=aide=false;dire()}cap-=x/F;site=Math.max(-50*D,Math.min(50*D,site+y/F));peindre()},grossir=k=>{zoom=Math.max(1,Math.min(6,zoom*k));peindre()};
 c.addEventListener('pointerdown',e=>{try{c.setPointerCapture(e.pointerId)}catch{}B.set(e.pointerId,[e.clientX,e.clientY]);ecart=0;if(B.size===1){chemin=0;pince=false}});
 c.addEventListener('pointermove',e=>{const p=B.get(e.pointerId);if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];B.set(e.pointerId,[e.clientX,e.clientY]);chemin+=Math.abs(x)+Math.abs(y);if(B.size===1)return chemin<10||pince?0:bouger(x,y);pince=true;const[a,b]=[...B.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ecart)grossir(d/ecart);ecart=d});
 const lache=e=>{if(B.delete(e.pointerId)&&!B.size&&chemin<8&&e.type==='pointerup'&&choisi&&!vise)choisir(null);ecart=0};for(const t of['pointerup','pointercancel'])c.addEventListener(t,lache);
 c.addEventListener('wheel',e=>{e.preventDefault();grossir(Math.exp(-e.deltaY*.0015))},{passive:false});
 $('pano').addEventListener('keydown',e=>{const k={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(k){e.preventDefault();bouger(...k)}else if(e.key==='Escape')CIM.reculer()});
 return{fermer,reculer:()=>vise?lacher():choisi?choisir(null):fermer(),get couches(){return vise?3:choisi?2:1}}})();

