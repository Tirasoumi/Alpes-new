// ---------- Ma position, en direct ----------
// Le point bleu suit le téléphone tant que la page est à l'écran. L'enregistrement, le guidage et le partage ont leur propre écoute
// et passent leurs positions par ICI.poser : un seul point, toujours le plus récent.
let dot;
const ICI=(()=>{
 const VIEUX=30000;let id=null,cercle=null,vu=0,q=null,prec=0,suit=false,attend=false,flou=0,tic=0,relance=0,dit=false;
 const natif=()=>window.Native?.reglages?['Ouvrir les réglages',()=>Native.reglages()]:null;
 const poser=(p,acc)=>{q=p;prec=acc??50;vu=Date.now();if(dot)dot.setLatLng(p);else dot=L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'me',iconSize:[20,20]})}).addTo(map);
  // Le cercle dit jusqu'où la position peut se tromper ; en dessous de 25 m, le point suffit
  if(acc>25&&acc<3000){if(cercle)cercle.setLatLng(p).setRadius(acc);else cercle=L.circle(p,{radius:acc,interactive:false,className:'mec',weight:1}).addTo(map)}else{cercle?.remove();cercle=null}
  age();mirror()};
 // Sans nouvelle position depuis 30 secondes, le point devient creux : il montre où tu étais, pas où tu es
 const vieux=()=>!!q&&Date.now()-vu>VIEUX;let gris=false;const age=()=>{const v=vieux();dot?.getElement()?.classList.toggle('vieux',v);if(v!==gris){gris=v;mirror()}};
 const en3D=()=>gl.getSource('moi').setData(FC(q?[ft('Point',[q[1],q[0]],{vieux:vieux()})]:[]));
 const etat=()=>$('me').setAttribute('aria-pressed',String(suit));
 const suivre=on=>{suit=on;etat()};
 const recadrer=()=>{const p=map.latLngToContainerPoint(q),s=map.getSize();if(Math.abs(p.x-s.x/2)>s.x*.22||Math.abs(p.y-s.y/2)>s.y*.18)map.panTo(q)};
 const recu=(p,su)=>{relance=Date.now();const c=p.coords,n=[c.latitude,c.longitude];store.set('pos.ok','1');
  // Hors des pays choisis, ou en mer juste à côté ? Il faut les contours des autres pays pour le savoir
  if(attend&&su!==true&&!chezNous(n)&&ZONE.contains(n))return void lireContours().catch(()=>{}).then(()=>recu(p,true));
  if(!ZONE.contains(n)||nonChoisi(n)){if(attend){attend=false;suivre(false);say('Ta position est hors des pays que tu as choisis.',7000,['Choisir mes pays',()=>$('fcp').onclick()])}return}
  poser(n,c.accuracy);
  // Position « approximative » accordée au lieu de « précise » : à un ou deux kilomètres près, rien ne peut suivre
  if(c.accuracy>900){if(++flou>2&&!dit&&(attend||suit)){dit=true;attend=false;say('Le téléphone ne donne qu’une position approximative. Autorise la position précise dans ses réglages.',9000,natif());return}}else flou=0;
  if(attend){attend=false;say('');map.setView(n,Math.max(15,map.getZoom()))}else if(suit&&!ENR.actif&&!tracing&&!look&&!cur&&$('prof').hidden&&$('gd').hidden)recadrer()};
 const echec=e=>{if(e.code===1){arreter();store.set('pos.ok','');if(attend)say(window.Native?'Position refusée, ou localisation du téléphone éteinte.':'Position refusée. Autorise-la pour ce site dans les réglages du navigateur, puis touche à nouveau le bouton.',8000,natif());attend=false;suivre(false)}
  else if(attend){attend=false;say('Pas encore de signal GPS. Le point apparaîtra dès que le téléphone se situe.',6000)}};
 const ecouter=()=>{if(!navigator.geolocation||document.hidden)return;if(id!=null)navigator.geolocation.clearWatch(id);relance=Date.now();id=navigator.geolocation.watchPosition(recu,echec,{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
  // Certains téléphones cessent de donner la position sans le dire : on redemande
  clearInterval(tic);tic=setInterval(()=>{age();if(id!=null&&Date.now()-relance>45000)ecouter()},5000)};
 const arreter=()=>{if(id!=null)navigator.geolocation.clearWatch(id);id=null;if(!q){clearInterval(tic);tic=0}};
 // Page cachée : plus d'écoute. Au retour, on la relance, car beaucoup de téléphones l'ont coupée
 let reprendre=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){reprendre=id!=null;arreter()}else{age();if(reprendre)ecouter()}});
 const demander=()=>{attend=true;suivre(true);say('Recherche de ta position…');ecouter()};
 $('me').onclick=()=>{if(!navigator.geolocation)return say('Position indisponible dans ce navigateur.',5000);MESURE.vu('pos');ENR.suivre();if(id!=null&&q&&Date.now()-vu<15000){suivre(true);return map.setView(q,Math.max(15,map.getZoom()))}demander()};
 map.on('dragstart',()=>suivre(false));
 // À l'ouverture : position déjà permise, le point apparaît sans bouger la carte. Sinon l'appli demande, trois ouvertures au plus
 const debut=async()=>{if(!navigator.geolocation||id!=null)return;let s='';try{s=(await navigator.permissions.query({name:'geolocation'})).state}catch{}if(id!=null||s==='denied')return;if(s==='granted'||store.get('pos.ok'))return ecouter();
  const n=+store.get('pos.dem')||0;if(n>2)return;const calme=()=>!document.hidden&&['msg','sec','gt','wel','gd','pano','ig','menu','prof','route','pin','sv','mjp','vis','enr'].every(i=>$(i).hidden)&&!tracing;let essais=0;
  const poserQuestion=()=>{if(id!=null)return;if(!calme()){if(++essais<20)setTimeout(poserQuestion,3000);return}store.set('pos.dem',n+1);say('Pour voir ta position bouger en direct sur la carte, l’appli a besoin de la localisation.',20000,['Autoriser',demander])};poserQuestion()};
 // Une seule position, pour un départ : celle du point si elle est fraîche. En redemander une pendant l'écoute peut ne jamais répondre
 const une=(ok,ko,o)=>q&&prec<=100&&Date.now()-vu<15000?ok({coords:{latitude:q[0],longitude:q[1],accuracy:prec}}):navigator.geolocation.getCurrentPosition(ok,ko,o);
 return{poser,une,en3D,debut,suivre,get q(){return q},get prec(){return prec},get vieux(){return vieux()}}})();
