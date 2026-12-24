// ---------- Mise à jour ----------
// Dans l'appli Android, la page est une copie : ce bouton reprend celle du site. Un fichier n'est installé que si son empreinte
// est celle annoncée par version.json, et l'essai puis le retour en arrière sont tenus par src/native.js.
const MAJ=(()=>{const SITE='https://tirasoumi.github.io/Alpes-new/',N=window.Native?.maj;let ici=null,occupe=false;
 const lire=async(u,ms)=>{const r=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error('réponse '+r.status);return r};
 const empreinte=async o=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',o))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const dire=t=>{$('mjt').textContent=t};
 const chercher=async()=>{if(occupe)return;
  if(!$('enr').hidden)return dire('Un enregistrement est en cours. Termine-le avant de mettre à jour.');
  occupe=$('mjb').disabled=true;dire('Recherche de la dernière version…');
  try{let la;try{la=await(await lire(SITE+'version.json',15000)).json()}catch{return dire('Impossible de joindre le site. Vérifie le réseau, puis réessaie.')}
   if(!(la.version>ici.version))return dire(`Version ${ici.version}. C’est la dernière.`);
   if(la.natif>Native.niveau)return dire(`La version ${la.version} change la partie Android. Pour l’avoir, installe le nouveau fichier APK par-dessus l’appli, sans la désinstaller.`);
   const L=Object.entries(la.fichiers),F={},neufs=L.filter(([n,e])=>ici.fichiers[n]!==e).length;let i=0;
   if(!L.every(([n])=>/^[\w-][\w.-]*$/.test(n))||!la.fichiers['index.html'])throw Error('liste inattendue');
   for(const[n,e]of L){let o=null;
    if(ici.fichiers[n]===e&&n!=='index.html')o=await lire(n,15000).then(r=>r.arrayBuffer()).catch(()=>null);
    if(!o||await empreinte(o)!==e){dire(`Téléchargement de la version ${la.version} : ${Math.min(++i,neufs)} sur ${neufs}…`);o=await(await lire(`${SITE}${n}?v=${e.slice(0,12)}`,180000)).arrayBuffer();if(await empreinte(o)!==e)throw Error('empreinte de '+n)}
    F[n]=o}
   if(!$('enr').hidden)return dire('Un enregistrement est en cours. Termine-le avant de mettre à jour.');
   dire(`Installation de la version ${la.version}…`);F['version.json']=new TextEncoder().encode(JSON.stringify(la));await N.installer(la.version,F)}
  catch(e){console.warn('mise à jour',e);dire(`La mise à jour n’a pas pu se faire. Ta version ${ici.version} reste en place. Réessaie dans quelques minutes.`)}
  finally{occupe=$('mjb').disabled=false}};
 $('mjb').onclick=chercher;
 const pret=lire('version.json',15000).then(r=>r.json()).then(v=>{if(!Number.isInteger(v.version)||!v.fichiers)return;ici=v;$('mj').hidden=false;$('mjb').hidden=!N;dire(`Version ${v.version}.${N?'':' Sur le site, la dernière version se charge à chaque ouverture.'}`)}).catch(()=>{});
 N?.verdict.then(async v=>{if(!v)return;await pret;if(v.ok)say(`GROSSECARTE est à jour : version ${v.ok}.`,6000);else say(`La version ${v.echec} n’a pas démarré. La version d’avant a été remise.`,9000)});
 return{chercher}})();
