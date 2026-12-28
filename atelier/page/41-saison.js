// ---------- Accueil du profil : un sport à la fois, son grand chiffre depuis le 1er septembre, un trait qui avance sur la crête de la Grande Casse, puis le profil glisse par-dessus ----------
// Image et crête : outils/grandecasse.py. Les remontées mécaniques ne comptent pas : en ski de piste, seule la descente est comptée.
const SAISON=(()=>{
 const HAUT=3855,W=390,H=844,PAS=3,VUE='data:image/webp;base64,/*GRANDE_CASSE*/',CRETE=/*CRETE*/,calme=matchMedia('(prefers-reduced-motion:reduce)');
 let part=null,tour=0;
 // ----- Les chiffres, sport par sport -----
 // Pour chaque sport : comment on le dit, puis les chiffres qui ont un sens, le premier étant le grand chiffre par défaut
 const SPORT={ski:['en ski de rando','up km n h'],piste:['à ski','dn km n h'],raq:['en raquettes','up km n h'],rando:['à pied','up km n h'],trail:['en trail','km up n h'],alpi:['en alpinisme','up n km h'],glace:['en cascade de glace','n up h'],para:['en hike & fly','up n h'],escalade:['en escalade','g v n'],route:['à vélo','km up n h'],gravel:['en gravel','km up n h'],vtt:['en VTT','km up n h'],autre:['dans tes autres sorties','n up km h']};
 const DIT={up:['Montée','Ta montée','m'],dn:['Descente','Ta descente','m'],km:['Distance','Ta distance','km'],n:['Sorties','Tes sorties','sortie'],h:['Temps dehors','Ton temps dehors','h'],g:['Mètres grimpés','Tes mètres grimpés','m'],v:['Voies enchaînées','Tes voies enchaînées','voie']};
 // Longueurs : routedesgrandesalpes.com (720 km de Thonon à Nice) ; environ 165 km pour le tour du Mont-Blanc à pied (Wikipédia) ; 1 000 m pour la Directe américaine, face ouest du Petit Dru (camptocamp.org, itinéraire 53802)
 const VELO=['route','gravel','vtt'],PIED=['raq','rando','trail'],but=(k,m)=>m==='up'?[HAUT,'grimpés','à monter','Grande\u00a0Casse','m']:m==='dn'?[HAUT,'descendus','à descendre','Grande\u00a0Casse','m']:m==='g'?[1000,'grimpés','à grimper','Directe américaine aux\u00a0Drus','m']:m==='km'&&VELO.includes(k)?[720,'roulés','','route des Grandes\u00a0Alpes','km']:m==='km'&&PIED.includes(k)?[165,'parcourus','','','km']:null;
 let sport='',touche=false,voulu={};try{const o=JSON.parse(store.get('chiffres'));if(o&&typeof o==='object')voulu=o}catch{}
 const chiffres=k=>SPORT[k][1].split(' '),grand=(k,S)=>Object.hasOwn(voulu,k)&&chiffres(k).includes(voulu[k])?voulu[k]:S.v&&!S.g?'v':chiffres(k)[0]; // sans aucune hauteur connue, les voies plutôt que 0 m
 const compter=()=>{const j=new Date(),auj=j.toLocaleDateString('sv'),de=`${j.getFullYear()-(j.getMonth()<8?1:0)}-09-01`,r=new Date(j);r.setDate(r.getDate()-30);const pres=r.toLocaleDateString('sv'),T={},de1=k=>T[k]||={n:0,up:0,dn:0,km:0,h:0,v:0,g:0,sh:0,gps:0,mo:0,pres:0};
  for(const p of routes)for(const e of logOf(p)){if(e.d<de||e.d>auj)continue;const g=e.g&&gpsDe(p),s=p.act==='piste',S=de1(SPORT[p.act]?p.act:'autre');S.n++;if(e.d>=pres)S.pres++;if(s)S.dn+=g?ENR.skie(g):0;else S.up+=(g?g.u:p.up)||0;S.km+=(g?(s?g.ds||0:g.d)/1000:!s&&p.km)||0;if(g){S.gps++;S.h+=(g.dur||0)/3600}}
  for(const s of ESC.seances())if(s.d>=de&&s.d<=auj){const S=de1('escalade');S.n++;if(s.d>=pres)S.pres++;for(const v of s.v)if(v.r<2){S.v++;if(v.h>0)S.g+=v.h;else if(v.h!==0)S.sh++}}
  for(const s of MONTRE.sorties())if(s.d>=de&&s.d<=auj){const m=s.mo,S=de1(SPORT[m.act]?m.act:'autre');S.n++;S.mo++;S.h+=m.dur/3600;if(s.d>=pres)S.pres++;if(m.act!=='piste'){S.up+=m.u||0;S.km+=(m.d||0)/1000}} // au ski de piste, la montre compte les remontées
  for(const S of Object.values(T))for(const m of['up','dn','km','h'])S[m]=Math.round(S[m]);return T};
 // Les sports qui ont une sortie cette saison, le plus pratiqué des 30 derniers jours d'abord, puis ses autres activités
 const liste=T=>[...Object.keys(T).sort((a,b)=>T[b].pres-T[a].pres||T[b].n-T[a].n),...favs().filter(k=>!T[k]&&SPORT[k])];
 const sorties=()=>{const auj=new Date().toLocaleDateString('sv');return routes.flatMap(p=>logOf(p).map(e=>[p,e])).filter(([,e])=>e.d<=auj).sort((a,b)=>b[1].d.localeCompare(a[1].d))};
 // ----- La crête : le trait avance jusqu'à la part f, le reste du chemin est en pointillé -----
 const LONG=CRETE.reduce((L,y,i)=>[...L,i?L[i-1]+Math.hypot(PAS,y-CRETE[i-1]):0],[]),FIN=CRETE.length-1,trace=P=>P.length>1?'M'+P.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'):'';
 const point=f=>{const but=LONG[FIN]*f,i=Math.max(1,LONG.findIndex(v=>v>=but)),t=(but-LONG[i-1])/(LONG[i]-LONG[i-1]);return[i,[(i-1+t)*PAS,CRETE[i-1]+(CRETE[i]-CRETE[i-1])*t]]};
 const tracer=f=>{const[i,q]=point(f),P=CRETE.map((y,k)=>[k*PAS,y]),fait=trace([...P.slice(0,i),q]),[a,b,c]=$('cos').querySelectorAll('path'),[r]=$('cos').querySelectorAll('g');a.setAttribute('d',trace([q,...P.slice(i)]));for(const x of[b,c])x.setAttribute('d',f?fait:'');r.setAttribute('transform',`translate(${q})`);r.style.display=f?'':'none';return q};
 const placer=anime=>{const n=++tour;if($('prof').hidden||$('cou').hidden||part===null)return;
  const k=$('cou').clientWidth/W,S=CRETE[FIN],haut=Math.max(-(S*k-($('csp').hidden?124:$('csp').offsetTop+$('csp').offsetHeight+62)),Math.min(0,$('cob').offsetTop-.5*H*k)),t=$('cop'),L=$('cou').clientWidth;
  $('cof').style.top=haut+'px';const m=$('com'),nomme=!!m.textContent;m.hidden=!nomme;m.style.top=haut+S*k-46+'px';m.style.left=Math.min(L-m.offsetWidth-14,FIN*PAS*k-m.offsetWidth/2)+'px';
  const arrive=()=>{const q=tracer(part);if(t.hidden)return;t.style.visibility='';
   // L'étiquette se pose sous la crête, à droite du point : elle ne cache ni le trait, ni le chemin qui reste, ni le nom
   const x=Math.max(14,Math.min(L-t.offsetWidth-14,q[0]*k-24)),dessous=CRETE.filter((y,c)=>c*PAS*k>=x-6&&c*PAS*k<=x+t.offsetWidth+6);bas=Math.max(q[1]*k+18,Math.max(...dessous)*k+12)+haut;
   // Écran trop court pour la poser dessous sans toucher le titre : au-dessus de la crête, à la place du nom
   const place=bas+t.offsetHeight+6<=$('cob').offsetTop;y=place?bas:Math.min(q[1],...dessous)*k+haut-t.offsetHeight-14;m.hidden=!place||!nomme;t.style.left=x+'px';t.style.top=y+'px';
   // Téléphone couché : si elle toucherait le titre ou les sports, elle s'efface, la phrase dessous dit déjà où tu en es
   if(y+t.offsetHeight>$('cob').offsetTop||!$('csp').hidden&&y<$('csp').offsetTop+$('csp').offsetHeight)t.style.visibility='hidden'};
  if(!part||!anime||calme.matches)return arrive();t.style.visibility='hidden';
  const t0=performance.now(),pas=x=>{if(n!==tour)return;const f=Math.min(1,(x-t0)/1100);if(f===1)return arrive();tracer(Math.max(.001,part*(1-(1-f)**3)));requestAnimationFrame(pas)};requestAnimationFrame(pas)};
 // ----- Les mots -----
 const rang=n=>n===1?'1re':n+'e',b=t=>el('b',{},t),unite=(m,v)=>DIT[m][2]+(m==='n'||m==='v'?v>1?'s':'':''),dit=(m,v)=>nf.format(v)+'\u00a0'+unite(m,v);
 const RIEN={n:0,up:0,dn:0,km:0,h:0,v:0,g:0,sh:0,gps:0,mo:0};
 const couverture=(T,K)=>{const S=T[sport]||RIEN,m=sport?grand(sport,S):'n',v=S[m],B=v?but(sport,m):null,N=B?Math.floor(v/B[0]):0,r=B?v%B[0]:0;part=B?r/B[0]:0;
  $('cos').style.display=B?'':'none';$('com').textContent=B&&B[0]===HAUT?'Grande Casse, 3 855 m':'';
  $('cot').textContent=!sport||!Object.keys(T).length?'Ta saison commence ici':`${DIT[m][1]} ${SPORT[sport][0]}`;
  $('con').replaceChildren(nf.format(v),el('small',{},unite(m,v)));$('con').disabled=!sport;$('con').setAttribute('aria-label',`${dit(m,v)}. Changer ce chiffre`);if(sport)$('con').insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
  const sans=!S.gps&&(m==='dn'||m==='h'&&!S.mo);
  $('coe').replaceChildren(...(!S.n?[sport?`Rien encore cette saison ${SPORT[sport][0]}. Note ou enregistre une sortie, elle comptera ici.`:'Enregistre ta première sortie : elle comptera ici.']:!v?[sans?'Ce chiffre vient du GPS : enregistre une sortie pour le voir avancer.':m==='v'||m==='g'&&!S.v?'Aucune voie enchaînée pour l’instant.':m==='g'?'Ajoute la hauteur de tes voies dans « Mes sorties » pour compter tes mètres.':'Tes sorties de cette saison n’ont pas ce chiffre.']:B?['Encore ',b(nf.format(B[0]-r)+' '+B[4]),` ${B[2]?B[2]+' ':''}pour finir `,B[3]?`ta ${rang(N+1)} ${B[3]}.`:`ton ${N+1}${N?'e':'er'} tour du Mont\u2011Blanc.`]:m==='v'?['En ',b(dit('n',S.n).replace('sortie','séance')),' cette saison.']:m==='n'?['Depuis le 1er septembre.']:m==='h'?[`Avec tes sorties enregistrées au GPS${S.mo?' ou à la montre':''}, depuis le 1er septembre.`]:['En ',b(dit('n',S.n)),', depuis le 1er septembre.']));
  $('coz').hidden=!!S.n;$('cop').hidden=!B;if(B)$('cop').replaceChildren(b(nf.format(r)+' '+B[4]),` ${B[1]} sur ${nf.format(B[0])}`);
  // Un seul sport : rien à choisir
  const z=$('csp'),cle=K.join();z.hidden=K.length<2;if(z.dataset.k!==cle){z.dataset.k=cle;z.replaceChildren(...K.map(k=>{const x=el('button',{type:'button',onclick:()=>{sport=k;touche=true;rendre(true);x.scrollIntoView({block:'nearest',inline:'center',behavior:calme.matches?'auto':'smooth'})}},k==='autre'?'Autres':nomAct(k));x.dataset.s=k;if(k!=='autre')x.prepend(ICO(k));return x}));z.scrollLeft=0}
  for(const x of z.children)x.setAttribute('aria-pressed',x.dataset.s===sport)};
 // ----- Remplacer le grand chiffre : un choix par sport, gardé sur l'appareil -----
 const choisir=()=>{const S=compter()[sport]||RIEN,m=grand(sport,S);const croix=el('button',{type:'button',className:'cx',ariaLabel:'Fermer',innerHTML:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M19 5 5 19"/></svg>',onclick:fermer});$('cch').replaceChildren(croix,el('h2',{id:'cct',tabIndex:-1},'Mon grand chiffre'),el('p',{},`Celui que tu vois en premier ${SPORT[sport][0]}.${S.sh?` Les mètres ne comptent pas ${S.sh>1?`${S.sh} voies dont la hauteur manque`:'une voie dont la hauteur manque'}.`:''}`),...chiffres(sport).map(c=>{const x=el('button',{type:'button',onclick:()=>{voulu={...voulu,[sport]:c};store.set('chiffres',JSON.stringify(voulu));fermer();rendre(true)}},DIT[c][0],el('b',{},c==='h'&&!S.gps&&!S.mo?'avec le GPS':c==='n'||c==='v'?nf.format(S[c]):dit(c,S[c])));x.setAttribute('aria-pressed',c===m);return x}));
  $('ccv').hidden=$('cch').hidden=false;$('cct').focus({preventScroll:true})};
 const fermer=()=>{if($('cch').hidden)return false;$('ccv').hidden=$('cch').hidden=true;$('con').focus({preventScroll:true});return true};
 const profil=T=>{const cle=[AVIS.pseudo,user?.uid,favs().join()].join('|');$('pmo').hidden=!user;if($('pmo').dataset.k!==cle){$('pmo').dataset.k=cle;$('pmt').textContent=AVIS.pseudo||'Mon profil';$('pmq').textContent=maj1(favs().map(k=>nomAct(k).toLowerCase()).join(', '))||'Choisis tes activités plus bas'}
  // Les autres chiffres du sport choisi
  const S=T[sport]||RIEN,m=sport&&grand(sport,S),L=sport?chiffres(sport).filter(c=>c!==m&&(c!=='h'||S.gps||S.mo)).slice(0,3):['n'],MOT={up:'de montée',dn:'de descente',km:'parcourus',g:'grimpés',h:'dehors'};
  $('pst').replaceChildren(...(sport?[el('p',{},maj1(SPORT[sport][0])+', cette saison')]:[]),...L.map(c=>el('div',{},b(MOT[c]?dit(c,S[c]):nf.format(S[c])),MOT[c]||unite(c,S[c]))))};
 const lieu=(p,e)=>()=>{panel('');sheet(trajet(p.id),false,true)};
 const dernieres=()=>{const L=sorties().slice(0,7),cle=L.map(([p,e])=>p.id+p.maj+e.id).join()+innerWidth,z=$('pde');z.hidden=!L.length;if(z.dataset.k===cle)return;z.dataset.k=cle;if(!L.length)return z.replaceChildren();
  const [[p,e],...R]=L,g=e.g&&gpsDe(p),n=(...x)=>x.filter(Boolean).join(' · '),D=p.act==='piste'?g&&ENR.skie(g):g?g.u:p.up,K=g?(p.act==='piste'?g.ds||0:g.d)/1000:p.km;
  z.replaceChildren(el('h2',{},'Dernière sortie'),el('button',{type:'button',className:'der',onclick:lieu(p,e)},vignette(p,112,112,12),el('span',{},b(p.name),el('small',{},`${jour(e.d,{day:'numeric',month:'long'})}, ${nomAct(p.act).toLowerCase()}`),el('em',{},n(D&&nf.format(D)+' m',K&&nk.format(K)+' km',g&&ENR.duree(g.dur))))),
   ...(R.length?[el('h2',{},'Avant ça'),el('div',{className:'def'},...R.map(([p,e])=>el('button',{type:'button',onclick:lieu(p,e)},vignette(p,220,150,26),el('span',{},b(p.name),el('small',{},jour(e.d,{day:'numeric',month:'short'}))))))]:[]))};
 const rendre=anime=>{const T=compter(),K=liste(T);if(!touche||!K.includes(sport))sport=K[0]||'';couverture(T,K);profil(T);dernieres();placer(anime===true)};
 // ----- Le défilement : la barre du haut devient pleine quand le profil a recouvert la montagne -----
 const defile=()=>{const p=$('prof'),h=$('cou').offsetHeight||1,t=Math.min(1,p.scrollTop/h);p.classList.toggle('plein',!here&&p.scrollTop>=h-$('prh').offsetHeight);if(!calme.matches)$('coi').style.transform=t?`scale(${1+t*.08})`:''};
 $('prof').addEventListener('scroll',defile,{passive:true});$('cod').onclick=()=>$('prof').scrollTo({top:$('cou').offsetHeight-$('prh').offsetHeight+22,behavior:calme.matches?'auto':'smooth'});$('coz').onclick=()=>{panel('');ENR.choisir()};$('pmo').onclick=()=>$('mo').click();$('con').onclick=choisir;$('ccv').onclick=fermer;$('cch').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();fermer()}};
 new MutationObserver(()=>{if($('prof').hidden)$('ccv').hidden=$('cch').hidden=true;placer(true)}).observe($('prof'),{attributes:true,attributeFilter:['hidden']});addEventListener('resize',()=>placer());
 $('cov').src=VUE;return{rendre,defile,compter,fermer,get part(){return part}}})();
