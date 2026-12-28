// ---------- Compte ----------
const FIREBASE={apiKey:'AIzaSyCtzILpnTS-CPbhWSSNfotZo5FKuZL-UKI',authDomain:'alpes-topo.firebaseapp.com',projectId:'alpes-topo',storageBucket:'alpes-topo.firebasestorage.app',messagingSenderId:'241111335372',appId:'1:241111335372:web:8a34b3687856581fb89d69'};
let stops=[],connu;const compteConnu=new Promise(f=>connu=f);
const pour=async k=>{for(const p of[...local[k]]){if(!local[k].includes(p))continue;const q=remote[k].find(x=>x.id===p.id);if(!q||(p.maj||0)>(q.maj||0))await cloud.put(k,p);writeLocal(k,local[k].filter(x=>x.id!==p.id))}};
const onUser=u=>{stops.forEach(f=>f());stops=[];user=u;AVIS.compte();GR.compte();POS.compte();RES.compte();MOI.compte();SOR.compte();NOTIF.compte();SUI.compte();connu();remote.points=[];remote.routes=[];remote.folders=[];remote.prefs=[];remote.seances=[];
 $('in').disabled=false;$('ao').hidden=!!u;$('ai').hidden=!u;
 if(!u){$('at').textContent='Pour choisir tes activités et retrouver tes points et itinéraires sur tous tes appareils.';$('wel').hidden=true;return lists()}
 const n=local.points.length+local.routes.length+local.seances.length;
 for(const k of['prefs','folders','points','routes','seances']){let first=true;stops.push(cloud.watch(k,(v,cache)=>{remote[k]=v.filter(okItem[k]);lists();if(k==='routes'&&!cache){RES.pret();RES.maj()}if(k==='prefs'){if(remote.prefs.length)$('wel').hidden=true;if(!cache)MOI.debut(remote.prefs.length?null:welcome)}if(first){first=false;pour(k).then(lists,cloudFail)}},cloudFail))}
 if(n)say(`${n} élément${n>1?'s':''} de cet appareil ajouté${n>1?'s':''} à ton compte.`,5000);
 if(!$('gt').hidden){$('gt').hidden=true;const go=after;after=null;lists();go?.()}};
const authSay=e=>{const t=authText(e);if(t)say(t,7000)};
const authText=e=>{const c=e?.code||'';if(/popup-closed|cancelled-popup|user-cancelled/.test(c))return'';
 return(c==='auth/popup-blocked'?'Le navigateur a bloqué la fenêtre de connexion. Autorise-la puis réessaie.':c==='auth/network-request-failed'?'Pas de réseau : connexion impossible.':c==='auth/user-mismatch'?'Ce n’est pas le même compte Google.':'La connexion a échoué. ('+(c||'erreur')+')')};
$('in').onclick=()=>cloud.login().catch(authSay);
$('ou').onclick=async()=>{$('ou').disabled=true;try{await POS.couper('');if(await cloud.logout(NOTIF.appareil))location.reload();else say('Des changements n’ont pas encore été envoyés. Retrouve du réseau avant de te déconnecter.',7000)}catch(e){authSay(e)}$('ou').disabled=false};
let sureA=0;$('rm').onclick=async()=>{if(Date.now()-sureA>6000){sureA=Date.now();$('rm').textContent='Tout effacer ?';say('Ton compte, tes points, tes itinéraires, tes séances, tes passages publiés et ta place dans tes groupes seront effacés définitivement. Appuie encore pour confirmer.',6000);setTimeout(()=>$('rm').textContent='Supprimer le compte',6000);return}
 sureA=0;$('rm').disabled=true;try{await POS.couper('');await cloud.remove();location.reload()}catch(e){authSay(e)}$('rm').disabled=false};
lists();
if(location.protocol!=='file:'||window.Cloud){const go=()=>{try{Cloud.init(FIREBASE,onUser);cloud=Cloud}catch(e){$('at').textContent='Compte indisponible dans ce navigateur.'}};
 if(window.Cloud)go();else{const f=document.createElement('script');f.src='firebase.js';f.onload=go;f.onerror=()=>$('at').textContent='Compte indisponible : pas de réseau.';document.head.append(f)}}
else $('at').textContent='Le compte n’est disponible que sur la version en ligne.';

// Bouton « retour » d'Android : ferme ce qui est ouvert, du plus récent au plus ancien. Renvoie faux s'il n'y a rien à fermer.
// « Retour » annule le dernier clic : la première couche ouverte se ferme. Rend l'action à faire, ou rien
const recul=()=>{const vu=i=>!$(i).hidden,hit=i=>()=>$(i).click();if(vu('sec'))return null;if(vu('pano'))return CIM.reculer;if(vu('vis'))return hit('via');if(vu('acl'))return()=>actes(false);
 if(vu('mjp'))return hit('mjn');if(bub)return()=>bubble(null);if(vu('gt'))return hit('gtl');if(vu('gd'))return SUI.oter||reculer;if(vu('wel'))return hit('wl');if(vu('ig'))return()=>importer(false);if(vu('menu'))return()=>menu(false);
 if(vu('cch'))return()=>SAISON.fermer();if(vu('prof'))return vu('prb')?hit('prb'):()=>panel('');if(vu('kl'))return()=>{panel('');document.body.classList.remove('pin')};if(vu('set')||vu('mas'))return()=>{panel('');sheet(null,true)};
 if(document.body.classList.contains('seek')||$('res').textContent)return()=>seek(false);if(cur)return()=>card(null);if(look)return()=>{const H=look.known&&depuis;sheet(null,true);if(H)liste(H)};
 if(tracing)return hit(step===2?'rb':step?'rq':'rx');if(three)return()=>view3D(false);if(vu('rdb')){const o=document.querySelector('.gmb.lieu .ote:not([hidden])');return o?()=>o.previousSibling.click():hit('rdr')}return null};
window.retour=()=>{const f=recul();if(!f)return false;f();return true};
// Dans un navigateur, le bouton retour du téléphone suit l'historique de la page : on y tient une entrée par couche ouverte.
// Elles sont posées au moment d'un toucher, sinon Chrome les ignore.
if(!window.Native&&!window.Capacitor?.isNativePlatform?.()){let hn=history.state?.n||0,sors=false;
 const couches=()=>{const vu=i=>!$(i).hidden;return(bub?1:0)+(vu('pano')?CIM.couches:0)+(vu('vis')?GH.length+2:0)+(vu('gd')?GH.length+1+(SUI.oter?1:0):0)+['gt','wel','ig','menu','prof','cch','set','mas','kl'].filter(vu).length+(vu('prof')&&vu('prb')?1:0)+(document.body.classList.contains('seek')?1:0)+(cur?1:0)+(look?look.known&&depuis?2:1:0)+(tracing?step+1:0)+(three?1:0)+(vu('rdb')?1:0)};
 const garde=()=>setTimeout(()=>{for(const but=couches()+2;hn<but;)history.pushState({n:++hn},'')},60);for(const t of['click','pointerup'])addEventListener(t,garde,true);
 addEventListener('popstate',e=>{const n=e.state?.n||0,arriere=n<hn;hn=n;if(sors){sors=false;return}if(!arriere||window.retour())return;say('Appuie encore sur retour pour quitter.',3500);if(hn){sors=true;history.go(-hn)}})}
if(GOALS[store.get('priorite')])goal=store.get('priorite');
try{const o=JSON.parse(store.get('route'));if(o?.wps?.length&&o.segs.length===o.wps.length-1&&o.on){wps=o.wps;segs=o.segs;rid=o.rid||null;act=ACTS[o.act]?o.act:'rando';goal=GOALS[o.but]?o.but:'temps';$('gn').value=o.name||'';dos=o.dos||'';chg=o.chg!==false;tracing=true}}catch{}
// Appli fermée ou rechargée en plein tracé : on le retrouve ouvert
if(tracing){trace(true);say('Tracé en cours retrouvé.',4000)}else draw();ENR.retrouver();if(segs.length)run();
// Une fois par appareil : ce que l'appli ne sait pas, avant de s'en servir. L'augmenter si le texte change vraiment
if(store.get('averti')!=='1'){$('sec').hidden=false;$('sek').focus({preventScroll:true})}$('sek').onclick=()=>{store.set('averti','1');$('sec').hidden=true};
setTimeout(ICI.debut,3500);setTimeout(MONTRE.relire,5000);
// Appli Android ouverte par l'annonce d'une sortie ou par un fichier GPX. La sortie attend de savoir qui est connecté
window.Native?.arrivee?.(o=>o.sortie?compteConnu.then(()=>{location.hash='#sortie='+o.sortie}):gpxRecu(o.fichier));
MAJ.demarre(); // la page a démarré jusqu'au bout : une mise à jour à l'essai peut être gardée (src/native.js)
}</script></body></html>
