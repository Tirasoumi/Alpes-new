// ---------- Exporter un GPX : choisir où va le fichier ----------
// Un seul chemin pour tous les GPX de l'appli : F={nom, g : le texte, n : nombre de parties d'un seul itinéraire, ou 0, dit : ce que contient un dossier, inc : tracé incomplet, plat : altitudes manquantes, h : heures comprises}.
// Sans accord de Garmin, le tracé passe par un fichier que Garmin Connect sait ouvrir. Sur Android, Garmin Connect n'apparaît pas
// dans la liste de partage (retour d'utilisateurs, forum Garmin) mais dans « Ouvrir avec ».
const EXPORT=(()=>{const SITE='https://connect.garmin.com/modern/courses';
 const android=()=>!!window.Native||/Android/i.test(navigator.userAgent),pomme=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
 const rate=e=>{if(e?.name!=='AbortError'&&!/cancel/i.test(e?.message||''))say('Le partage du fichier a échoué.',5000)};
 const partageable=F=>{if(window.Native||!pomme())return null;const f=new File([F.g],nomGpx(F.nom),{type:'application/gpx+xml'});try{return navigator.canShare?.({files:[f]})?f:null}catch{return null}};
 // « Ouvrir avec » d'Android, à partir du troisième APK (niveau 3) : l'application reçoit le tracé d'un seul geste
 const direct=()=>window.Native?.niveau>=3&&!!Native.ouvrirAvec;
 const partager=F=>{const f=partageable(F);return(f?navigator.share({files:[f]}):Native.share(nomGpx(F.nom),F.g)).catch(rate)};
 const garder=async F=>{const D=window.Native&&window.Capacitor?.Plugins?.Filesystem;let n=nomGpx(F.nom);
  // Un fichier du même nom est déjà là : jamais remplacé
  if(D?.stat)for(let i=2,b=n.slice(0,-4);i<100;i++)try{await D.stat({path:'Download/'+n,directory:'EXTERNAL_STORAGE'});n=`${b} (${i}).gpx`}catch{break}
  // Android 10 et avant refusent d'écrire là : la liste de partage permet encore de ranger le fichier
  if(D)try{await D.writeFile({path:'Download/'+n,data:F.g,directory:'EXTERNAL_STORAGE',encoding:'utf8',recursive:true});return say(`« ${n} » est dans tes téléchargements.`,5000)}catch(e){console.warn('export',e)}
  if(window.Native)return partager(F);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([F.g],{type:'application/gpx+xml'}));a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('Fichier GPX enregistré dans les téléchargements.',4000)};
 const ouvrirAvec=async F=>{try{await Native.ouvrirAvec(nomGpx(F.nom),F.g)}catch(e){console.warn('export',e);await garder(F)}};
 // Un double toucher ne fait pas deux fichiers, ni un faux échec du partage
 let der=0;const une=f=>F=>{const t=Date.now();if(t-der<800)return;der=t;return f(F)};
 const carte=(t,d,go)=>el('button',{type:'button',onclick:go},el('b',{},t),el('small',{},d));
 const mots=F=>[...(F.n>1?[el('p',{className:'so'},`Ce tracé est interrompu : le fichier contient ses ${F.n} parties. Certaines applications n’en gardent qu’une. Vérifie le parcours avant de partir.`)]:[]),...(F.inc?[el('p',{className:'so'},INC)]:[]),...(F.plat?[el('p',{className:'so'},'Des points de ce fichier n’ont pas d’altitude.')]:[])];
 const ouvrir=F=>{const pom=partageable(F);
  // Un seul choix possible (ordinateur, navigateur Android) : le fichier part tout de suite dans les téléchargements
  if(!window.Native&&!pom&&!F.n)return une(garder)(F);
  page('export',()=>ouvrir(F));vue('Exporter',
   el('div',{className:'exn'},el('h2',{},F.nom),el('p',{},['Fichier GPX',F.dit,F.h&&'avec la date et les heures des sorties enregistrées'].filter(Boolean).join(', ')+'.'),...mots(F)),
   el('div',{className:'ga apl exp'},
    ...(direct()?[carte('Ouvrir dans une application','Parmi celles de ton téléphone qui lisent les GPX',()=>une(ouvrirAvec)(F))]:[]),
    ...(pom?[carte('Choisir une application','Ou un message, un mail, « Enregistrer dans Fichiers »',()=>une(partager)(F))]:window.Native?[carte('Envoyer le fichier','Par message, par mail, vers un espace en ligne',()=>une(partager)(F))]:[]),
    ...(pom?[]:[carte('Enregistrer le fichier','Dans tes téléchargements',()=>une(garder)(F))]),
    ...(F.n?[carte('Envoyer vers Garmin','Les étapes, une par une',()=>montre(F))]:[])))};
 const montre=F=>{page('garmin',()=>montre(F));const st=(n,t,...c)=>el('section',{className:'st'},el('span',{},String(n)),el('div',{},el('h2',{},t),...c.map(x=>x instanceof Node?x:el('p',{},...[].concat(x))))),B=t=>el('b',{},t),pom=!!partageable(F),dir=direct(),and=android();
  vue('Envoyer vers Garmin',
   el('section',{},el('h2',{},F.nom),el('p',{},'Le tracé passe par un fichier, que Garmin Connect ouvre comme un parcours.'),...mots(F)),
   st(1,pom?'Partager le tracé':dir?'Ouvrir le tracé':'Récupérer le tracé',el('button',{type:'button',className:'bt',onclick:()=>une(pom?partager:dir?ouvrirAvec:garder)(F)},pom?'Partager le fichier':dir?'Ouvrir avec Garmin Connect':'Enregistrer le fichier')),
   pom||dir?st(2,'Choisir Garmin Connect',['Touche ',B('Garmin Connect'),' dans la liste, choisis le type de parcours, puis enregistre.'])
   :and?st(2,'L’ouvrir avec Garmin Connect',['Ouvre l’application de fichiers de ton téléphone, puis ',B('Téléchargements'),', et touche le fichier.'],['Choisis ',B('Garmin Connect'),', puis le type de parcours, et enregistre.'])
   :st(2,'L’importer dans Garmin Connect',['Sur le site de Garmin, touche ',B('Importer'),' et choisis le fichier.'],out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')),
   st(3,'L’envoyer à ta montre',['Ouvre le parcours dans l’application Garmin Connect et touche ',B('Envoyer à l’appareil'),'. Certaines montres n’acceptent pas les parcours.']),
   ...(pom||and?[el('section',{},el('h2',{},'Garmin Connect n’est pas proposé ?'),el('p',{},dir?'Reviens en arrière, choisis « Enregistrer le fichier », puis importe-le depuis le site de Garmin.':pom?'Choisis « Enregistrer dans Fichiers », puis importe le fichier depuis le site de Garmin.':'Importe le même fichier depuis le site de Garmin.'),el('p',{},out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')))]:[]))};
 // Profil, « Appareils et applications ». Rien n'y promet un lien qui n'existe pas : le bouton « Connecter » viendra avec l'accord de Garmin
 const importe=()=>{close();panel('');$('mi').onclick()};
 const garmin=()=>{page('garmin relier',garmin);vue('Garmin',
  el('section',{},el('h2',{},'Lien direct'),el('p',{},'Pas encore possible : Garmin doit d’abord donner son accord à l’appli. D’ici là, les fichiers font le trajet dans les deux sens.')),
  el('section',{},el('h2',{},'Un tracé vers ta montre'),el('p',{},'Ouvre un itinéraire, puis touche « Exporter » et « Envoyer vers Garmin ».'),el('button',{type:'button',className:'bt',onclick:()=>{close();tab='i';$('fb').onclick();rub('sav')}},'Choisir un itinéraire')),
  el('section',{},el('h2',{},'Une sortie de ta montre'),el('p',{},'Sur le site Garmin Connect, ouvre ton activité et exporte-la en GPX. Importe ensuite le fichier ici.'),out('https://connect.garmin.com/modern/activities','Ouvrir mes activités Garmin ↗','bt b'),el('button',{type:'button',className:'bt b',onclick:importe},'Importer le fichier GPX')))};
 const sante=()=>{page('sante',sante);vue('Santé Connect',...MONTRE.bloc('bt'))};
 const autre=()=>{page('autre montre',autre);vue('Autre montre',el('section',{},el('h2',{},'Par fichier GPX'),el('p',{},'Suunto, Coros, Polar et les autres savent en général exporter une sortie en GPX, depuis leur appli ou leur site. Importe le fichier ici.'),el('button',{type:'button',className:'bt',onclick:importe},'Importer un fichier GPX')))};
 const liste=()=>{page('appareils',liste);
  vue('Appareils et applications',el('p',{className:'so apa'},'Choisis ta montre ou ton application.'),el('div',{className:'ga apl'},carte('Garmin','Par fichier',garmin),...(MONTRE.la?[carte('Santé Connect',MONTRE.reliee?'Reliée':'À relier',sante)]:[]),carte('Autre montre','Par fichier',autre)))};
 return{ouvrir,liste}})();
