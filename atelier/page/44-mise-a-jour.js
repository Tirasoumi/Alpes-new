// ---------- Mise à jour ----------
// Dans l'appli Android, la page est une copie : ce bouton reprend celle du site. Un fichier n'est installé que si son empreinte
// est celle annoncée par version.json, et l'essai puis le retour en arrière sont tenus par src/native.js.
const MAJ=(()=>{const SITE='https://tirasoumi.github.io/Alpes-new/',N=window.Native?.maj;let ici=null,occupe=false;
 const lire=async(u,ms,h)=>{const r=await fetch(u,{headers:h,cache:'no-store',signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error('réponse '+r.status);return r};
 const empreinte=async o=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',o))].map(x=>x.toString(16).padStart(2,'0')).join('');
 // Le site garde chaque fichier jusqu'à dix minutes : juste après une publication, il peut annoncer la nouvelle version et servir encore l'ancienne page.
 // GitHub donne alors le fichier exact, demandé par son identifiant. Rend rien si aucun des deux n'a le bon
 const prendre=async(n,e,b)=>{for(const f of[()=>lire(`${SITE}${n}`,180000),...(/^[0-9a-f]{40}$/.test(b)?[()=>lire('https://api.github.com/repos/Tirasoumi/Alpes-new/git/blobs/'+b,180000,{accept:'application/vnd.github.raw'})]:[])]){let r;try{r=await f()}catch(x){if(/^réponse/.test(x.message))continue;throw x}const o=await r.arrayBuffer();if(await empreinte(o)===e)return o}return null};
 const dire=t=>{$('mjt').textContent=$('mjq').textContent=t},bloque=v=>{occupe=$('mjb').disabled=$('mjo').disabled=$('mjn').disabled=v};
 // Nouvel APK sur le lien des amis, plus récent que celui du téléphone. La page ne peut pas l'installer : le navigateur le télécharge, Android l'installe
 const APK='https://github.com/Tirasoumi/Alpes-new/raw/apk/GrosseCarte.apk',nouvelAPK=la=>!!N&&Number.isInteger(la?.apk?.niveau)&&la.apk.niveau>(Native.niveau||0)&&la.apk.niveau>=(la.natif||0);
 const proposerAPK=la=>{const a=la.apk,T=(Array.isArray(a.t)?a.t:[]).filter(t=>typeof t==='string'),fin=t=>{store.set('maj.apk',JSON.stringify({n:a.niveau,t:Date.now()}));$('mjp').hidden=true;$('mjt').textContent=t};
  $('mjp').classList.remove('lu');$('mjh').textContent='Nouvelle APK à installer';
  $('mjq').textContent=`Elle met à jour la partie Android de l’appli${a.mo>0?` (${nd.format(a.mo)}\u00a0Mo)`:''}. Ouvre le fichier une fois téléchargé, puis accepte l’installation. Ne désinstalle pas l’appli\u00a0: tes itinéraires restent en place.`;
  $('mjl').lastChild.replaceChildren(...T.map(t=>el('li',{},t)));$('mjl').hidden=!T.length;$('mjl').scrollTop=0;
  $('mjo').hidden=false;$('mjo').onclick=()=>{window.open(APK,'_blank','noopener');fin('Le téléchargement s’ouvre dans ton navigateur. Ouvre ensuite le fichier pour installer la nouvelle APK.')};
  $('mjn').textContent='Plus tard';$('mjn').onclick=()=>fin(`Version ${ici.version}. Une nouvelle APK est à installer.`);
  $('mjp').hidden=false;$('mjp').focus({preventScroll:true})};
 // « Plus tard », ou un téléchargement resté sans installation : rappel au bout de trois jours
 const rappelAPK=la=>{let o=null;try{o=JSON.parse(store.get('maj.apk'))}catch{}return!(o?.n>=la.apk.niveau&&Date.now()-o.t<3*864e5)};
 const chercher=async()=>{if(occupe)return;
  if(!$('enr').hidden)return dire('Un enregistrement est en cours. Termine-le avant de mettre à jour.');
  bloque(true);dire('Recherche de la dernière version…');
  try{let la;try{la=await(await lire(SITE+'version.json',15000)).json()}catch{return dire('Impossible de joindre le site. Vérifie le réseau, puis réessaie.')}
   if(nouvelAPK(la)&&(la.natif>Native.niveau||!(la.version>ici.version))){dire(`Version ${ici.version}. Une nouvelle APK est à installer.`);return proposerAPK(la)}
   if(!(la.version>ici.version))return dire(`Version ${ici.version}. C’est la dernière.`);
   if(la.natif>Native.niveau)return dire(`La version ${la.version} change la partie Android. Pour l’avoir, installe le nouveau fichier APK par-dessus l’appli, sans la désinstaller.`);
   const L=Object.entries(la.fichiers),F={},neufs=L.filter(([n,e])=>ici.fichiers[n]!==e).length;let i=0;
   if(!L.every(([n])=>/^[\w-][\w.-]*$/.test(n))||!la.fichiers['index.html'])throw Error('liste inattendue');
   for(const[n,e]of L){let o=null;
    if(ici.fichiers[n]===e&&n!=='index.html')o=await lire(n,15000).then(r=>r.arrayBuffer()).catch(()=>null);
    if(!o||await empreinte(o)!==e){dire(`Téléchargement de la version ${la.version} : ${Math.min(++i,neufs)} sur ${neufs}…`);o=await prendre(n,e,la.blobs?.[n]);if(!o)return dire(`La version ${la.version} vient de sortir et le site finit de se mettre à jour. Réessaie dans dix minutes.`)}
    F[n]=o}
   if(!$('enr').hidden)return dire('Un enregistrement est en cours. Termine-le avant de mettre à jour.');
   dire(`Installation de la version ${la.version}…`);F['version.json']=new TextEncoder().encode(JSON.stringify(la));await N.installer(la.version,F)}
  catch(e){console.warn('mise à jour',e);dire(/^(TypeError|AbortError|TimeoutError)$/.test(e?.name)?`Le téléchargement s’est interrompu. Ta version ${ici.version} reste en place. Vérifie le réseau, puis réessaie.`:`La mise à jour n’a pas pu s’installer. Ta version ${ici.version} reste en place. Vérifie qu’il reste de la place sur ton téléphone, puis réessaie.`)}
  finally{bloque(false)}};
 $('mjb').onclick=chercher;
 const pret=lire('version.json',15000).then(r=>r.json()).then(v=>{if(!Number.isInteger(v.version)||!v.fichiers)return;ici=v;$('mj').hidden=false;$('mjb').hidden=!N;dire(`Version ${v.version}.${N?'':' Sur le site, la dernière version se charge à chaque ouverture.'}`)}).catch(()=>{});
 N?.verdict.then(async v=>{if(!v)return;await pret;if(v.echec)say(`La version ${v.echec} n’a pas démarré. La version d’avant a été remise.`,9000)});
 // À l'ouverture de l'appli : annonce une nouvelle version, une seule fois si on la passe. Rien sans réseau, ni par-dessus autre chose
 let vue=0,plus=0;const calme=()=>['pano','enr','gt','sec','wel','gd','ig','menu','prof','route','pin','sv','pil','mjp','vis'].every(i=>$(i).hidden)&&!GR.invite&&!SOR.invite&&!tracing&&!cur&&!document.hidden;
 // Tout ce qui est arrivé après la version « depuis », la plus récente d'abord. detail : avec les explications
 const lister=(o,depuis,detail)=>{const T=(Array.isArray(o.nouveautes)?o.nouveautes:[]).filter(n=>n?.v>depuis&&n.v<=o.version&&Array.isArray(n.t)).flatMap(n=>n.t.map((t,i)=>[t,n.d?.[i]])).filter(([t])=>typeof t==='string');
  $('mjl').lastChild.replaceChildren(...T.map(([t,d])=>detail&&typeof d==='string'?el('li',{},el('b',{},t),el('span',{},d)):el('li',{},t)));$('mjl').hidden=!T.length;$('mjl').scrollTop=0};
 // Juste après une installation, par le bouton ou par un APK : ce qui a changé. « maj.lu » est la dernière version dont les nouveautés ont été fermées
 let apres=0;const raconter=()=>{if(!apres)return false;if(!calme()){clearTimeout(plus);plus=setTimeout(suite,60000);return true}
  lister(ici,apres,true);$('mjh').textContent='Mise à jour installée !';dire(`Tu as maintenant la version ${ici.version}.`);$('mjp').classList.add('lu');$('mjo').hidden=true;$('mjn').textContent='Continuer';
  $('mjn').onclick=()=>{store.set('maj.lu',String(ici.version));apres=0;$('mjp').hidden=true;dire(`Version ${ici.version}.`);setTimeout(annoncer,800)}; // une nouvelle APK est proposée tout de suite après
  $('mjp').hidden=false;$('mjp').focus({preventScroll:true});return true},suite=()=>raconter()||annoncer();
 const annoncer=async()=>{if(!N||!ici||occupe||Date.now()-vue<36e5)return;let la;try{la=await(await lire(SITE+'version.json',15000)).json()}catch{return}
  // La page d'abord ; l'APK ensuite, ou tout de suite si la nouvelle page en a besoin
  const page=la.version>ici.version&&!(+store.get('maj.passe')>=la.version),neuf=nouvelAPK(la)&&(la.natif>Native.niveau||!page)&&rappelAPK(la);
  if(!neuf&&(!page||nouvelAPK(la)&&la.natif>Native.niveau)){vue=Date.now();return}
  if(occupe||!calme()){clearTimeout(plus);plus=setTimeout(annoncer,60000);return}
  vue=Date.now();if(neuf)return proposerAPK(la);
  const apk=la.natif>Native.niveau;$('mjh').textContent='Nouvelle version !';
  dire(apk?`La version ${la.version} change la partie Android. Pour l’avoir, installe le nouveau fichier APK par-dessus l’appli, sans la désinstaller.`:`La version ${la.version} est prête. Tes itinéraires et ton compte restent en place.`);
  lister(la,ici.version);$('mjp').classList.remove('lu');
  $('mjo').hidden=apk;$('mjo').onclick=chercher;$('mjn').textContent=apk?'Fermer':'Passer';$('mjn').onclick=()=>{store.set('maj.passe',String(la.version));$('mjp').hidden=true;dire(`Version ${ici.version}. La version ${la.version} est disponible.`)};
  $('mjp').hidden=false;$('mjp').focus({preventScroll:true})};
 // Les APK jusqu'au 82 rangent la nouvelle version à une adresse finie par « / », puis l'effacent faute de la reconnaître : l'appli revenait en arrière une fois fermée.
 // À l'essai d'une version, on rouvre donc le même dossier sans ce « / », avant de dire que la page a démarré. src/native.js le fait lui-même dans les APK suivants
 const demarre=async()=>{try{const W=window.Capacitor?.Plugins?.WebView,n=N&&W?JSON.parse(localStorage.getItem('alpes.maj')||'null'):null;
   if(n?.dossier?.endsWith('/')&&(await W.getServerBasePath()).path===n.dossier){const dossier=n.dossier.replace(/\/+$/,'');localStorage.setItem('alpes.maj',JSON.stringify({...n,dossier}));return void await W.setServerBasePath({path:dossier})}}catch(e){console.warn('mise à jour',e)}
  window.pret=true};
 // Une version qui n'a pas démarré n'est pas proposée à nouveau ; le bouton des réglages reste là pour réessayer
 if(N)Promise.all([pret,N.verdict]).then(([,v])=>{if(!ici)return;if(v?.echec)store.set('maj.passe',String(v.echec));
  const lu=+store.get('maj.lu');if(lu?ici.version>lu:v?.ok)apres=lu||ici.version-1;else store.set('maj.lu',String(ici.version));
  setTimeout(suite,apres?600:2500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)suite()})});
 return{chercher,demarre,version:async()=>{await pret;return ici?.version||0},empreinte,empreinteDe:async n=>{await pret;return ici?.fichiers[n]}}})();
