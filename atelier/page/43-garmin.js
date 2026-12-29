// ---------- Envoyer un tracé vers Garmin Connect ----------
// Sans accord de Garmin, le tracé passe par un fichier GPX que Garmin Connect sait ouvrir. Sur Android, Garmin Connect n'apparaît pas
// dans la liste de partage (retour d'utilisateurs, forum Garmin) mais dans « Ouvrir avec » : le fichier va donc dans les téléchargements.
const GARMIN=(()=>{const SITE='https://connect.garmin.com/modern/courses';
 const android=()=>!!window.Native||/Android/i.test(navigator.userAgent),pomme=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
 // Toutes les parties du tracé, comme « Télécharger » : jamais un morceau présenté comme l'itinéraire entier
 const parties=p=>[lineOf(p),...suites(p)].filter(l=>l.length>1),INC='Tracé peut-être incomplet : la source ne l’a pas donné en entier.';
 const fichier=p=>{const T=parties(p),src=[nfo(p)?.s,troue(p)&&INC].filter(Boolean).join('. ');return[nomGpx(p.name),texteGpx(p.name,[],T.map((pts,i)=>({...tk(p),name:p.name+(T.length>1?` (partie ${i+1} sur ${T.length})`:''),pts,src})))]};
 const partageable=p=>{if(!pomme())return null;const[n,g]=fichier(p),f=new File([g],n,{type:'application/gpx+xml'});try{return navigator.canShare?.({files:[f]})?f:null}catch{return null}};
 // « Ouvrir avec » d'Android, à partir du troisième APK (niveau 3) : Garmin Connect reçoit le tracé d'un seul geste
 const direct=()=>window.Native?.niveau>=3&&!!Native.ouvrirAvec;
 const envoyer=async p=>{const f=partageable(p);
  if(direct()){const[n,g]=fichier(p);try{return await Native.ouvrirAvec(n,g)}catch(e){console.warn('garmin',e)}}
  if(f)return navigator.share({files:[f]}).catch(e=>{if(e?.name!=='AbortError')say('Le partage du fichier a échoué.',5000)});
  const[n,g]=fichier(p),F=window.Native&&window.Capacitor?.Plugins?.Filesystem;
  // Android 10 et avant refusent d'écrire là : la liste de partage permet encore de ranger le fichier
  if(F)try{await F.writeFile({path:'Download/'+n,data:g,directory:'EXTERNAL_STORAGE',encoding:'utf8',recursive:true});return say(`« ${n} » est dans tes téléchargements.`,5000)}catch(e){console.warn('garmin',e)}
  save(p.name,g)};
 const ouvrir=p=>{if(lineOf(p).length<2)return say('Cet itinéraire est illisible.',5000);const n=parties(p).length;page('garmin',()=>ouvrir(p));const st=(n,t,...c)=>el('section',{className:'st'},el('span',{},String(n)),el('div',{},el('h2',{},t),...c.map(x=>x instanceof Node?x:el('p',{},...[].concat(x))))),B=t=>el('b',{},t),pom=!!partageable(p),dir=direct(),and=android();
  vue('Envoyer vers Garmin',
   el('section',{},el('h2',{},p.name),el('p',{},'Le tracé passe par un fichier, que Garmin Connect ouvre comme un parcours.'),...(n>1?[el('p',{className:'so'},`Ce tracé est interrompu : le fichier contient ses ${n} parties. Garmin Connect peut n’en garder qu’une. Vérifie le parcours avant de partir.`)]:[]),...(troue(p)?[el('p',{className:'so'},INC)]:[])),
   st(1,pom?'Partager le tracé':dir?'Ouvrir le tracé':'Récupérer le tracé',el('button',{type:'button',className:'bt',onclick:()=>envoyer(p)},pom?'Partager le fichier':dir?'Ouvrir avec Garmin Connect':'Enregistrer le fichier')),
   pom||dir?st(2,'Choisir Garmin Connect',['Touche ',B('Garmin Connect'),' dans la liste, choisis le type de parcours, puis enregistre.'])
   :and?st(2,'L’ouvrir avec Garmin Connect',['Ouvre l’application de fichiers de ton téléphone, puis ',B('Téléchargements'),', et touche le fichier.'],['Choisis ',B('Garmin Connect'),', puis le type de parcours, et enregistre.'])
   :st(2,'L’importer dans Garmin Connect',['Sur le site de Garmin, touche ',B('Importer'),' et choisis le fichier.'],out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')),
   st(3,'L’envoyer à ta montre',['Ouvre le parcours dans l’application Garmin Connect et touche ',B('Envoyer à l’appareil'),'. Certaines montres n’acceptent pas les parcours.']),
   ...(pom||and?[el('section',{},el('h2',{},'Garmin Connect n’est pas proposé ?'),el('p',{},dir?'Télécharge le tracé depuis sa fiche, puis importe le fichier depuis le site de Garmin.':pom?'Choisis « Enregistrer dans Fichiers », puis importe le fichier depuis le site de Garmin.':'Importe le même fichier depuis le site de Garmin.'),el('p',{},out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')))]:[]))};
 // Profil, « Appareils et applications ». Rien n'y promet un lien qui n'existe pas : le bouton « Connecter » viendra avec l'accord de Garmin
 const importe=()=>{close();panel('');$('mi').onclick()};
 const garmin=()=>{page('garmin relier',garmin);vue('Garmin',
  el('section',{},el('h2',{},'Lien direct'),el('p',{},'Pas encore possible : Garmin doit d’abord donner son accord à l’appli. D’ici là, les fichiers font le trajet dans les deux sens.')),
  el('section',{},el('h2',{},'Un tracé vers ta montre'),el('p',{},'Ouvre un itinéraire, puis touche « Envoyer vers Garmin » en bas de sa fiche.'),el('button',{type:'button',className:'bt',onclick:()=>{close();tab='i';$('fb').onclick();rub('sav')}},'Choisir un itinéraire')),
  el('section',{},el('h2',{},'Une sortie de ta montre'),el('p',{},'Sur le site Garmin Connect, ouvre ton activité et exporte-la en GPX. Importe ensuite le fichier ici.'),out('https://connect.garmin.com/modern/activities','Ouvrir mes activités Garmin ↗','bt b'),el('button',{type:'button',className:'bt b',onclick:importe},'Importer le fichier GPX')))};
 const sante=()=>{page('sante',sante);vue('Santé Connect',...MONTRE.bloc('bt'))};
 const autre=()=>{page('autre montre',autre);vue('Autre montre',el('section',{},el('h2',{},'Par fichier GPX'),el('p',{},'Suunto, Coros, Polar et les autres savent en général exporter une sortie en GPX, depuis leur appli ou leur site. Importe le fichier ici.'),el('button',{type:'button',className:'bt',onclick:importe},'Importer un fichier GPX')))};
 const liste=()=>{page('appareils',liste);const carte=(t,d,go)=>el('button',{type:'button',onclick:go},el('b',{},t),el('small',{},d));
  vue('Appareils et applications',el('p',{className:'so apa'},'Choisis ta montre ou ton application.'),el('div',{className:'ga apl'},carte('Garmin','Par fichier',garmin),...(MONTRE.la?[carte('Santé Connect',MONTRE.reliee?'Reliée':'À relier',sante)]:[]),carte('Autre montre','Par fichier',autre)))};
 $('sga').onclick=()=>ouvrir(look);
 return{ouvrir,liste}})();
