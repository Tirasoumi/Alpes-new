// ---------- Préparer sa sortie depuis la fiche d'un itinéraire : ce qu'il a d'incertain, météo, avalanche, horaire, sortie de groupe ----------
const PREP=(()=>{const lire=p=>{try{return JSON.parse(p.data)}catch{return{}}},
 // Remarques reçues avec un itinéraire partagé : du texte écrit ailleurs, donc borné
 recues=p=>{const a=p&&lire(p).av;return Array.isArray(a)&&a.length?{av:a.filter(t=>typeof t==='string').slice(0,6).map(t=>t.slice(0,300))}:{}},
 metres=m=>m<950?`${nf.format(Math.max(10,Math.round(m/10)*10))} m`:`${nk.format(m/1000)} km`;
 // Ce que le calcul du tracé a dit en le créant reste vrai une fois enregistré. Les itinéraires d'avant ont gardé leurs tronçons hors sentier
 const reserves=p=>{if(gpsDe(p))return[];const S=lire(p).segs||[],O=new Set(recues(p).av||[]);let hors=0,droit=0;for(const s of S){if(s.off)hors+=long(s.pts);else if(Array.isArray(s.hs))hors+=(+s.hs[0]||0)+(+s.hs[1]||0);if(s.miss)droit+=long(s.pts);if(s.av)O.add(s.av)}
  if(droit>20)O.add(`Environ ${metres(droit)} en ligne droite : aucun chemin trouvé. Vérifie sur place ou sur la carte que ça passe.`);
  if(hors>20)O.add(`Environ ${metres(hors)} hors sentier. ${CARE}`);
  if(p.act==='raq'&&S.some(s=>s.snap))O.add('Sentiers d’été : vérifie le risque d’avalanche.');return[...O]};
 const fiche=p=>{const R=reserves(p),G=gpsDe(p),w=p.known,A=$('sva'),Z=$('svp'),B=[],l=lineOf(p);A.hidden=!R.length;A.replaceChildren(...R.map(t=>el('p',{},t)));
  const bt=(i,t,d,f)=>B.push(CO.outils.ic(i,'t',t,d,f));
  if(!G&&l.length>1){bt('soleil','Météo au point haut','Prévision sur quatre jours',()=>{pointHaut(p).then(o=>meteo(o.ou,p.name),()=>say('Le point haut n’a pas pu être trouvé.',4000))});
   if(/^(ski|raq)$/.test(p.act)&&!nfo(p))bt('avalanche','Voir le risque d’avalanche ici','Bulletin du massif',()=>bera(()=>pointHaut(p)));
   if(!w){const c=['i-'+p.id,p.name],H=CO.outils.horaires()[c[0]];bt('horaire','Mon horaire',H?CO.outils.dit(H):'Départ, demi-tour, retour',()=>{let e=null;try{e=estim(lire(p).segs,p.act)}catch{}CO.outils.horaire(c,{m:l[0],s:true},()=>fiche(p),{dou:'Du début de l’itinéraire',note:`${e?`Temps estimé : ${clock(e.h).replace(/ /g,'\u00a0')}, sans les pauses. `:''}L’appli ne prévient personne à ta place.`})})}}
  if(!w&&user&&cloud?.mesGroupes&&l.length>1&&p.act!=='autre')bt('groupe','Proposer une sortie','À un de tes groupes, avec ce tracé',()=>SOR.depuis(p));
  Z.hidden=!B.length;Z.replaceChildren(...B)};
 // ----- Météo d'un point : un modèle, lu chez Open-Meteo. La dernière prévision lue reste sur l'appareil -----
 const TEMPS=[[95,'Orages'],[85,'Averses de neige'],[80,'Averses'],[71,'Neige'],[66,'Pluie verglaçante'],[61,'Pluie'],[56,'Bruine verglaçante'],[51,'Bruine'],[45,'Brouillard'],[3,'Couvert'],[2,'En partie nuageux'],[1,'Plutôt dégagé'],[0,'Dégagé']],mots=c=>(TEMPS.find(t=>c>=t[0])||[])[1]||'?',FRAIS=18e5;
 const garde=()=>{try{const o=JSON.parse(store.get('meteo'));return o&&typeof o==='object'?o:{}}catch{return{}}};
 const prevoir=async q=>{const la=q[0].toFixed(3),lo=q[1].toFixed(3),z=q[2]?Math.round(q[2]):null,k=[la,lo,z||''].join(),G=garde(),v=G[k];if(v&&Date.now()-v.t<FRAIS)return v;
  try{const d=await js(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}${z?'&elevation='+z:''}&hourly=temperature_2m,precipitation,snowfall,weather_code,wind_speed_10m,wind_gusts_10m,freezing_level_height&forecast_days=4&timezone=auto`),h=d.hourly;if(!h?.time?.length)throw new Error('vide');
   const n={t:Date.now(),h:['time','temperature_2m','precipitation','snowfall','weather_code','wind_speed_10m','wind_gusts_10m','freezing_level_height'].map(c=>h[c]||[])};store.set('meteo',JSON.stringify(Object.fromEntries([...Object.entries(G).filter(e=>e[0]!==k).slice(-5),[k,n]])));return n}
  catch(e){if(v)return{...v,vieux:true};throw e}};
 const demi=(H,j,a,b)=>{const I=H[0].flatMap((t,i)=>t.slice(0,10)===j&&+t.slice(11,13)>a&&+t.slice(11,13)<=b?[i]:[]),de=c=>I.map(i=>H[c][i]).filter(Number.isFinite),som=c=>de(c).reduce((x,y)=>x+y,0),T=de(1),V=de(5),F=de(6),Z=de(7),C=de(4);if(!T.length||!C.length)return null;
  const mn=Math.round(Math.min(...T)),mx=Math.round(Math.max(...T)),deg=v=>`${v<0?'−':''}${Math.abs(v)}`,ne=som(3),pl=Math.max(0,som(2)-ne/.7),z=Z.length&&Math.round(Math.min(...Z)/100)*100;
  return[mots(Math.max(...C)),lignes([['Température',mn===mx?`${deg(mn)} °C`:`${deg(mn)} à ${deg(mx)} °C`],['Vent',V.length?`${Math.round(Math.max(...V))} km/h${F.length?`, rafales ${Math.round(Math.max(...F))} km/h`:''}`:''],['Neige',ne>=.5?`${nk.format(ne)} cm`:''],['Pluie',pl>=.5?`${nk.format(pl)} mm`:''],['Limite du gel',z?`${nf.format(z)} m`:Z.length?'au niveau de la mer':'']])]};
 const meteo=async(q,nom)=>{page('meteo',()=>meteo(q,nom));const z=el('div',{},el('p',{className:'so'},'Lecture…'));vue('Météo',el('section',{className:'mto'},el('h2',{},nom),el('p',{className:'so'},q[2]?`À ${nf.format(Math.round(q[2]))} m, au point haut.`:'Le point haut n’a pas été trouvé : cette prévision est pour un endroit au milieu, sans doute plus bas.')),z);
  let v;try{v=await prevoir(q)}catch{if(z.isConnected)z.replaceChildren(el('section',{},el('p',{},'La météo n’a pas pu être lue. Vérifie le réseau.'),el('button',{type:'button',className:'b2',onclick:()=>meteo(q,nom)},'Réessayer')));return}
  if(!z.isConnected)return;const J=[...new Set(v.h[0].map(t=>t.slice(0,10)))],n=new Date(),auj=n.toLocaleDateString('sv');
  const jours=J.filter(j=>j>=auj).flatMap(j=>{const M=[['Matin',6,12],['Après-midi',12,18]].filter(m=>j>auj||n.getHours()<m[2]).flatMap(([t,a,b])=>{const d=demi(v.h,j,a,b);return d?[el('h3',{},`${t} : ${d[0].toLowerCase()}`),d[1]]:[]});return M.length?[el('section',{className:'mto'},el('h2',{},jour(j,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase())),...M)]:[]});
  z.replaceChildren(...(v.vieux?[el('section',{className:'wa'},el('p',{},`Pas de réseau : c’est la prévision lue le ${new Date(v.t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}.`))]:[]),...(jours.length?jours:[el('section',{},el('p',{},'Cette prévision est dépassée. Réessaie avec du réseau.'))]),
   el('section',{className:'wa'},el('p',{},'C’est un calcul automatique, pas l’avis d’un prévisionniste. Sur une crête, le vent peut être bien plus fort. Lis aussi le bulletin de montagne de Météo-France, de MétéoSuisse ou de ton pays.')),
   el('p',{className:'so mtl'},`Lu à ${new Date(v.t).toLocaleTimeString('fr-FR',{hour:'numeric',minute:'2-digit'})}. `,el('a',{className:'lk',href:'https://open-meteo.com/',target:'_blank',rel:'noopener'},'Données météo : Open-Meteo, CC BY 4.0 ↗')))};
 return{fiche,recues,reserves,meteo}})();
