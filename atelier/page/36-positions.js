// ---------- Position partagée avec un groupe, et groupe sur la carte ----------
// Une seule position par membre, remplacée à chaque envoi, illisible passé l'heure de fin (regles/firestore.rules).
// Appli Android : PartageService.java envoie s'il est dans l'APK ; sinon la page, tenue éveillée par le service de l'enregistrement. Navigateur : la page ouverte.
const POS=(()=>{
 const GRAND=G=>G.membres.length>20,ARRET=[17,30],MINUTE=6e4,PALE=15*MINUTE;
 let S=null,K=null,X=new Map(),PR=new Map(),VUS=new Map(),PH=new Map(),sel='',moi=null,verrou=null,stopP=null,suivis='',cadre0=false,capteur=null,encours=null;
 const heure=t=>{const d=new Date(t);return`${d.getHours()} h ${String(d.getMinutes()).padStart(2,'0')}`},loin=m=>m<950?`${nf.format(Math.round(m/10)*10)} m`:`${nk.format(m/1000)} km`,natif=()=>window.Native?.partage,C=()=>cloud||window.Cloud;
 // Fin de la journée de ski ; plus tard dans la soirée, deux heures
 const finDe=()=>{const d=new Date();d.setHours(...ARRET,0,0);return d-Date.now()>=18e5?+d:Date.now()+2*36e5};
 const garder=()=>S?store.set('partage',JSON.stringify({g:S.g,nom:S.nom,fin:S.fin,u:S.u})):store.set('partage','');
 const garde=k=>{try{return JSON.parse(store.get(k)||'null')}catch{return null}};
 // ----- Partager -----
 const envoyer=async()=>{const f=capteur?.fixe;if(!S||!f||natif()||navigator.onLine===false)return;const t=Date.now();if(encours&&t-encours.t<45000)return;if(t-f.t>2*MINUTE||f.p>500)return;
  // Sans bouger, une position toutes les cinq minutes suffit
  if(S.envoi&&(t-S.envoi<MINUTE-5000||t-S.envoi<5*MINUTE-5000&&dist([f.la,f.lo],S.ou)<Math.max(40,f.p)))return;const s=S;
  // Un envoi resté sans réponse (réseau perdu en route) ne doit pas bloquer les suivants
  const e=encours={t};e.p=C().poserPosition(s.g,{la:f.la,lo:f.lo,p:Math.round(f.p)},s.fin).then(()=>{s.envoi=t;s.ou=[f.la,f.lo];s.refus=0;pilule()},e=>{if(e?.code==='permission-denied'&&++s.refus>1&&S===s)couper('Le partage s’est arrêté : tu ne fais plus partie du groupe, il est archivé ou il a dépassé 20 personnes.')}).finally(()=>{if(encours===e)encours=null})};
 const service=()=>window.Native&&window.Capacitor?.Plugins?.BackgroundGeolocation;
 const lacher=()=>{const c=capteur;capteur=null;c?.stop?.();verrou?.release?.().catch?.(()=>{});verrou=null};
 // Dans un navigateur, l'envoi s'arrête si l'écran s'éteint : on le garde allumé tant que la page est devant
 const veiller=async()=>{if(window.Native||!S||document.hidden)return;let w=null;try{w=await navigator.wakeLock?.request('screen')}catch{}if(!w)return;if(!S||verrou&&!verrou.released)return void w.release().catch(()=>{});verrou=w};
 // Relancée à chaque retour sur la page : après un écran verrouillé, certains téléphones ne donnent plus la position
 const capter=()=>{const av=capteur?.fixe||null;lacher();const c=capteur={fixe:av},recu=(la,lo,p)=>{if(capteur!==c)return;c.fixe={la,lo,p:p??99,t:Date.now()};moi=[la,lo];if(S&&Date.now()>=S.fin)return void battre();envoyer();if(!document.hidden)peindre()},
   refus=()=>{if(capteur===c)couper(window.Native?'La position n’est pas autorisée pour GROSSECARTE. Le partage est coupé.':'La position n’est pas autorisée pour cette page. Le partage est coupé.')},arret=f=>{if(capteur===c)c.stop=f;else f()};
  const B=service();if(B)return void B.addWatcher({backgroundTitle:`Position partagée avec « ${S.nom} »`,backgroundMessage:`Jusqu’à ${heure(S.fin)}. Touche pour ouvrir l’appli et couper.`,requestPermissions:true,stale:false,distanceFilter:0},(l,e)=>{if(e){if(e.code==='NOT_AUTHORIZED')refus()}else if(l)recu(l.latitude,l.longitude,l.accuracy)}).then(id=>arret(()=>B.removeWatcher({id}).catch(()=>{}))).catch(refus);
  const id=navigator.geolocation.watchPosition(p=>recu(p.coords.latitude,p.coords.longitude,p.coords.accuracy),e=>{if(e.code===1)refus()},{enableHighAccuracy:true,maximumAge:2e4,timeout:6e4});c.stop=()=>navigator.geolocation.clearWatch(id);veiller()};
 const demarrer=async(g,nom)=>{if(navigator.onLine===false){say('Il faut du réseau pour commencer le partage. Réessaie quand tu en as.',6000);return false}if(S&&S.g!==g)await couper('');const fin=finDe();
  if(natif()){try{await Native.partage.demarrer({...C().passe(),g,nom,fin})}catch(e){const c=e?.code;say(c==='REFUSE'?'GROSSECARTE n’a pas accès à la localisation.':c==='COUPEE'?'La localisation du téléphone est coupée. Allume-la puis réessaie.':'Le partage n’a pas pu commencer. Réessaie dans un instant.',8000,c==='REFUSE'&&Native.reglages?['Ouvrir les réglages',()=>Native.reglages()]:null);return false}setTimeout(()=>Native.notifications?.(),1500)}
  else if(!navigator.geolocation&&!service()){say('Position indisponible dans ce navigateur.',5000);return false}
  S={g,nom,fin,u:user.uid,debut:Date.now(),envoi:0,ou:null,refus:0};garder();if(!natif())capter();dire();return true};
 // Un geste coupe tout : plus d'envoi, et la position est effacée du groupe
 const couper=async m=>{const s=S;if(!s)return;S=null;garder();lacher();natif()&&Native.partage.couper().catch(()=>{});dire();
  const reseau=navigator.onLine!==false;if(m!=='')say(m||(reseau?'Partage coupé. Ta position est effacée du groupe.':'Partage coupé. Ta position sera effacée du groupe au retour du réseau.'),5000);
  await Promise.race([encours?.p,new Promise(f=>setTimeout(f,4000))]).catch(()=>{});const p=C()?.effacerPosition(s.g).catch(()=>{});await Promise.race([p,new Promise(f=>setTimeout(f,4000))])};
 const phrase=()=>natif()?'Tu peux verrouiller ton téléphone : une notification reste affichée tant que tu partages.':service()?'Tu peux verrouiller ton téléphone. Le GPS reste allumé : pense à la batterie.':'Garde cette page ouverte : téléphone verrouillé, le groupe ne te voit plus bouger.';
 const lancer=async(g,nom)=>{if(await demarrer(g,nom))MESURE.vu('par'),say(phrase(),7000);return!!S};
 // La première fois, on dit d'abord ce que le groupe verra. fait : ce qu'on montre ensuite
 const partager=(g,nom,fait)=>{if(store.get('partage.lu')==='1')return lancer(g,nom).then(fait);
  const ouvert=!$('gd').hidden;page(`groupe ${g} partager`,()=>partager(g,nom,fait));GR.taire();const p=t=>el('li',{},t),b=el('button',{type:'button',className:'bt',onclick:async()=>{b.disabled=true;const ok=await demarrer(g,nom);b.disabled=false;if(!ok)return;store.set('partage.lu','1');ouvert?reculer():close();fait?.()}},`Partager jusqu’à ${heure(finDe())}`);
  vue('Partager ma position',el('section',{className:'pex'},el('h2',{},nom),el('ul',{},p('Les membres du groupe voient ta dernière position et son heure. Jamais ton trajet.'),p(`Ça s’arrête tout seul à ${heure(finDe())}. Ensuite, plus personne ne peut la lire.`),p('Tu peux couper d’un geste, sur la carte ou dans la page du groupe.'),p(phrase()),p('Ce n’est pas un outil de secours : en cas d’accident, appelle le 112.'))),b,el('button',{type:'button',className:'b2',onclick:()=>ouvert?reculer():close()},'Pas maintenant'))};
 // Interrupteur de la page du groupe
 const reglage=G=>{if(GRAND(G)&&S?.g!==G.id)return el('section',{},el('h2',{},'Pas de position partagée ici'),el('p',{className:'so'},'Elle ne se partage que dans un groupe de 20 personnes au plus : entre gens qui se connaissent.'));const on=S?.g===G.id,b=el('button',{type:'button',className:'it',role:'switch','aria-checked':String(on),'aria-label':'Partager ma position',onclick:async()=>{b.disabled=true;if(S?.g===G.id)await couper();else await partager(G.id,G.nom);b.disabled=false}},el('i',{}));
  return el('section',{className:'prt'},el('div',{},el('h2',{},'Partager ma position'),el('p',{className:'so'},on?`${rien()||'Le groupe te voit'}. Ça s’arrête tout seul à ${heure(S.fin)}.`:S?`Tu partages avec « ${S.nom} ». Un seul groupe à la fois.`:'Éteint. Personne ne voit où tu es.')),b)};
 const dire=()=>{pilule();peindre();lists();GR.redire()};
 // Partager sans que rien ne parte se dit partout : sinon chacun croit que les autres le voient
 const rien=()=>{const d=S&&!natif()?Math.max(S.envoi,S.debut):0;return d&&Date.now()-d>7*MINUTE?`Rien d’envoyé depuis ${heure(d)}`:''};
 const pilule=()=>{const p=$('pil');p.hidden=!S&&!K;p.classList.toggle('on',!!S);if(p.hidden)return;const t=S?rien()?rien().replace(/(\d+) h (\d+)/,'$1\u00a0h\u00a0$2'):`Position partagée jusqu’à ${heure(S.fin).replace(/ /g,'\u00a0')}`:'Position non partagée';if(p.children[1].textContent!==t)p.children[1].textContent=t;$('pib').textContent=S?'Couper':'Partager'};
 $('pib').onclick=()=>{if(S)couper();else if(K)partager(K.id,K.nom)};
 // ----- Le groupe sur la carte -----
 // Les positions ne sont lues que carte du groupe à l'écran
 const devant=()=>K&&!document.hidden&&$('gd').hidden&&$('prof').hidden;
 const regler=()=>{const U=devant()&&K.G?K.G.membres.map(m=>m.u).filter(u=>u!==K.G.moi).sort():[],k=U.join();if(k===suivis)return;suivis=k;stopP?.();stopP=null;if(!K||K.G)for(const u of X.keys())if(!K||!K.G.membres.some(m=>m.u===u))X.delete(u);if(!U.length)return;
  stopP=C().suivrePositions(K.id,U,(u,v)=>{if(!K)return;if(v){X.set(u,v);pres(u,v)}else X.delete(u);peindre();if(v&&!cadre0){cadre0=true;setTimeout(()=>K&&cadrer(),900)}})};
 for(const i of['gd','prof'])new MutationObserver(regler).observe($(i),{attributes:true,attributeFilter:['hidden']});
 const pres=async(u,v)=>{const k=v.la.toFixed(4)+v.lo.toFixed(4);if(PR.get(u)?.k===k)return;const o={k,t:''};PR.set(u,o);if(v.p>100)return;o.t=await STA.proche([v.la,v.lo]).catch(()=>'')||'';if(PR.get(u)===o)peindre()};
 const portrait=m=>{const s=el('span',{className:'av'});if(!m.p){s.innerHTML=AD('profil','t');return s}const k=m.u+m.p.length+'/'+m.p[m.p.length>>1]+m.p[m.p.length>>2];if(!PH.has(k))PH.set(k,URL.createObjectURL(new Blob([m.p],{type:'image/jpeg'})));s.append(el('img',{src:PH.get(k),alt:''}));return s};
 const membres=()=>K?.G?K.G.membres.flatMap(m=>{const soi=m.u===K.G.moi,v=soi?S?.g===K.id&&moi&&{la:moi[0],lo:moi[1],t:Date.now()}:X.get(m.u);return v&&(soi||v.fin>Date.now())?[{m,soi,v,vieux:Date.now()-v.t>PALE,d:!soi&&moi?dist(moi,[v.la,v.lo]):null}]:[]}):[];
 const attente=v=>{const n=Math.round((Date.now()-v.t)/MINUTE);return n<60?`${n} min`:`${Math.floor(n/60)} h ${String(n%60).padStart(2,'0')}`};
 let du=0;const peindre=()=>{if(du)return;du=requestAnimationFrame(()=>{du=0;dessiner()})};
 const dessiner=()=>{const L0=membres(),vus=new Set();
  for(const{m,soi,v,vieux}of L0){const k=m.u+(three?'/3':'/2')+m.a+(m.p?.length||0);vus.add(k);let o=VUS.get(k);
   if(!o){const e=el('button',{type:'button',className:'gmb'},portrait(m),el('b',{}));e.onclick=x=>{x.stopPropagation();choisir(m.u,false)};L.DomEvent.disableClickPropagation(e);o={e,m:three?new maplibregl.Marker({element:e}).setLngLat([v.lo,v.la]).addTo(gl):L.marker([v.la,v.lo],{keyboard:false,zIndexOffset:700,icon:L.divIcon({className:'gmk',html:e,iconSize:[0,0]})}).addTo(map)};VUS.set(k,o)}
   three?o.m.setLngLat([v.lo,v.la]):o.m.setLatLng([v.la,v.lo]);if(!three)o.m.setZIndexOffset(sel===m.u?1500:vieux?600:700);o.e.classList.toggle('vieux',vieux);o.e.classList.toggle('on',sel===m.u);const n=(soi?'Toi':m.a)+(vieux?`, ${attente(v)}`:'');if(o.e.lastChild.textContent!==n)o.e.lastChild.textContent=n;o.e.setAttribute('aria-label',`${soi?'Toi':m.a}, position de ${heure(v.t)}`)}
  for(const[k,o]of VUS)if(!vus.has(k)){o.m.remove();VUS.delete(k)}
  bande(L0)};
 // Première case de la bande : retire le groupe de la carte. Pour le revoir, on passe par la page du groupe
 const masquer=()=>{const b=el('button',{type:'button',className:'cm mq','aria-label':'Masquer le groupe de la carte',onclick:()=>{cacher();say('Groupe masqué. Pour le revoir : Profil, Mes groupes, puis « Voir le groupe sur la carte ».',6000)}});b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg><span>Masquer</span>';return b};
 let sigB='';const bande=L0=>{const on=!!K;$('gca').hidden=!on;$('gcd').hidden=!on;document.body.classList.toggle('grc',on);if(!on){sigB='';return}
  const A=L0.filter(x=>!x.soi).sort((a,b)=>a.vieux-b.vieux||(a.d??0)-(b.d??0)||a.m.a.localeCompare(b.m.a)),sans=K.G?K.G.membres.filter(m=>m.u!==K.G.moi&&!A.some(x=>x.m===m)):[];
  const D=A.map(x=>[x.m.u,x.m.a,PR.get(x.m.u)?.t||'',(x.d==null?'':loin(x.d)+', ')+(x.vieux?'il y a '+attente(x.v):'à '+heure(x.v.t)),x.vieux,x.m]),q=!K.G?'Lecture du groupe…':K.G.membres.length<2?'Tu es seul dans ce groupe.':!A.length?'Personne ne partage sa position pour l’instant.':'',g=JSON.stringify([D.map(d=>d.slice(0,5)),sans.map(m=>m.a),q,sel]);
  $('gcd').disabled=!L0.length;if(g===sigB)return;sigB=g;const x0=$('gcl').scrollLeft;
  $('gcl').replaceChildren(masquer(),...D.map(([u,n,p,h,v,m])=>el('button',{type:'button',className:'cm'+(v?' vx':''),'aria-pressed':String(sel===u),onclick:()=>choisir(u,true)},portrait(m),el('span',{},el('b',{},n),el('small',{},h),...(p?[el('small',{},p)]:[])))),...(q?[el('p',{className:'cm'},q)]:sans.length?[el('p',{className:'cm'},sans.length>1?`${sans.map(m=>m.a).join(', ')} ne partagent pas leur position.`:`${sans[0].a} ne partage pas sa position.`)]:[]));$('gcl').scrollLeft=x0};
 // La place libre est entre les messages du haut et la bande du bas : on y centre la personne choisie
 const choisir=(u,aller)=>{sel=sel===u&&!aller?'':u;const v=u===K?.G?.moi?moi&&{la:moi[0],lo:moi[1]}:X.get(u);if(aller&&v){const z=Math.max(map.getZoom(),14),y=innerWidth<800?45+(document.body.classList.contains('enr')?46:0):0;three?gl.easeTo({center:[v.lo,v.la],offset:[0,-y],duration:600}):map.setView(map.unproject(map.project([v.la,v.lo],z).add([0,y]),z),z)}dessiner();$('gcl').querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'})};
 const cadrer=()=>{const P=membres().map(x=>[x.v.la,x.v.lo]);if(!P.length)return;const B=L.latLngBounds(P),bas=300+(document.body.classList.contains('enr')?92:0);if(three)gl.fitBounds([[B.getWest(),B.getSouth()],[B.getEast(),B.getNorth()]],{padding:{top:210,bottom:bas,left:50,right:80},maxZoom:15.5,duration:700});else map.fitBounds(B,{paddingTopLeft:[40,210],paddingBottomRight:[80,bas],maxZoom:16})};
 $('gcd').onclick=cadrer;map.on('click',()=>{if(sel){sel='';peindre()}});
 // Ma position sert à dire les distances : on ne la demande pas si elle n'est pas déjà permise
 const situer=()=>{if(dot&&!moi)moi=(p=>[p.lat,p.lng])(dot.getLatLng());navigator.permissions?.query({name:'geolocation'}).then(p=>{if(p.state==='granted')navigator.geolocation.getCurrentPosition(p=>{moi=[p.coords.latitude,p.coords.longitude];peindre()},()=>{},{maximumAge:6e4,timeout:15000})}).catch(()=>{})};
 const montrer=(g,nom)=>{cacher();K={id:g,nom,G:null};cadre0=false;sel='';partirVers();close();panel('');situer();dire();
  K.stop=C().suivreGroupe(g,v=>{if(K?.id!==g)return;if(GR.clos(v)){oublie(g);return say('Ce groupe est archivé : les positions ne s’y partagent plus.',6000)}if(GRAND(v)){oublie(g);return say('Ce groupe a dépassé 20 personnes : les positions ne s’y partagent plus.',6000)}K.G=v;K.nom=v.nom;regler();peindre()},()=>{if(K?.id!==g)return;oublie(g);say('Tu ne fais plus partie de ce groupe, ou il a été supprimé.',6000)},()=>{if(K?.id===g&&!K.G)say('Le groupe n’a pas pu être lu. Vérifie le réseau.',5000)})};
 const cacher=()=>{if(!K)return;K.stop?.();K=null;regler();X.clear();PR.clear();sel='';pilule();dessiner()};
 const oublie=g=>{if(S?.g===g){S=null;garder();lacher();natif()&&Native.partage.couper().catch(()=>{})}if(K?.id===g)cacher();dire()};
 // ----- Reprises : compte, retour à l'écran, fin de journée -----
 const compte=()=>{if(!user){if(S){S=null;lacher();natif()&&Native.partage.couper().catch(()=>{})}cacher();pilule();return}
  const o=garde('partage');if(S||!o||o.u!==user.uid)return;
  if(o.fin<=Date.now()){store.set('partage','');setTimeout(()=>C()?.effacerPosition?.(o.g).catch(()=>{}),1500);return}
  S={...o,debut:Date.now(),envoi:0,ou:null,refus:0};if(natif())battre();else capter();dire()};
 // Android peut avoir coupé de son côté : bouton de la notification, heure de fin, groupe quitté
 const battre=async()=>{if(S&&Date.now()>=S.fin)await couper('Partage de position terminé pour aujourd’hui.');
  if(S&&natif()){const s=S,e=await Native.partage.etat().catch(()=>null);if(e&&S===s){if(e.dernier){s.envoi=e.dernier;moi=[e.la,e.lo]}if((!e.actif||e.g!==s.g)&&Date.now()-s.debut>12000){S=null;garder();dire();say('Le partage de position est coupé.',4000)}}}
  else{envoyer();pilule();if(!S&&devant())situer()}if(K&&!document.hidden)peindre()};
 setInterval(battre,20000);document.addEventListener('visibilitychange',()=>{regler();if(document.hidden)return;if(S&&!natif()&&!service())capter();battre()});
 return{reglage,GRAND,montrer,cacher,oublie,compte,couper,partager,refaire:()=>{for(const[k,o]of VUS){o.m.remove();VUS.delete(k)}peindre()},get S(){return S},get K(){return K},dit:()=>S?rien()||`Position partagée jusqu’à ${heure(S.fin)}`:''}})();
