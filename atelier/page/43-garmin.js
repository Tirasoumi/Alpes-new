// ---------- Envoyer un tracé vers Garmin Connect ----------
// Sans accord de Garmin, le tracé passe par un fichier GPX que Garmin Connect sait ouvrir. Sur Android, Garmin Connect n'apparaît pas
// dans la liste de partage (retour d'utilisateurs, forum Garmin) mais dans « Ouvrir avec » : le fichier va donc dans les téléchargements.
const GARMIN=(()=>{const SITE='https://connect.garmin.com/modern/courses';
 const android=()=>!!window.Native||/Android/i.test(navigator.userAgent),pomme=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
 const fichier=p=>[nomGpx(p.name),texteGpx(p.name,[],[tk(p)])];
 const partageable=p=>{if(!pomme())return null;const[n,g]=fichier(p),f=new File([g],n,{type:'application/gpx+xml'});try{return navigator.canShare?.({files:[f]})?f:null}catch{return null}};
 const envoyer=async p=>{const f=partageable(p);
  if(f)return navigator.share({files:[f]}).catch(e=>{if(e?.name!=='AbortError')say('Le partage du fichier a échoué.',5000)});
  const[n,g]=fichier(p),F=window.Native&&window.Capacitor?.Plugins?.Filesystem;
  // Android 10 et avant refusent d'écrire là : la liste de partage permet encore de ranger le fichier
  if(F)try{await F.writeFile({path:'Download/'+n,data:g,directory:'EXTERNAL_STORAGE',encoding:'utf8',recursive:true});return say(`« ${n} » est dans tes téléchargements.`,5000)}catch(e){console.warn('garmin',e)}
  save(p.name,g)};
 const ouvrir=p=>{page('garmin',()=>ouvrir(p));const st=(n,t,...c)=>el('section',{className:'st'},el('span',{},String(n)),el('div',{},el('h2',{},t),...c.map(x=>x instanceof Node?x:el('p',{},...[].concat(x))))),B=t=>el('b',{},t),pom=!!partageable(p),and=android();
  vue('Envoyer vers Garmin',
   el('section',{},el('h2',{},p.name),el('p',{},'GROSSECARTE n’est pas encore reliée à Garmin. Le tracé passe par un fichier, que Garmin Connect ouvre comme un parcours.')),
   st(1,pom?'Partager le fichier':'Enregistrer le fichier',el('button',{type:'button',className:'bt',onclick:()=>envoyer(p)},pom?'Partager le tracé':'Enregistrer le tracé')),
   pom?st(2,'Choisir Garmin Connect',['Touche ',B('Garmin Connect'),' dans la liste, choisis le type de parcours, puis enregistre.'])
   :and?st(2,'L’ouvrir avec Garmin Connect',['Ouvre l’application de fichiers de ton téléphone, puis ',B('Téléchargements'),', et touche le fichier.'],['Choisis ',B('Garmin Connect'),', puis le type de parcours, et enregistre.'])
   :st(2,'L’importer dans Garmin Connect',['Sur le site de Garmin, touche ',B('Importer'),' et choisis le fichier.'],out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')),
   st(3,'L’envoyer à ta montre',['Ouvre le parcours dans l’application Garmin Connect et touche ',B('Envoyer à l’appareil'),'. Certaines montres n’acceptent pas les parcours.']),
   ...(pom||and?[el('section',{},el('h2',{},'Garmin Connect n’est pas proposé ?'),el('p',{},pom?'Choisis « Enregistrer dans Fichiers », puis importe le fichier depuis le site de Garmin.':'Importe le même fichier depuis le site de Garmin.'),el('p',{},out(SITE,'Ouvrir mes parcours Garmin ↗','bt b')))]:[]),
   el('section',{},el('h2',{},'Dans l’autre sens'),el('p',{},'Sur le site Garmin Connect, ouvre ton activité et exporte-la en GPX. Ici, touche ',B('Tracer'),', puis ',B('Importer un tracé (GPX)'),'.')))};
 $('sga').onclick=()=>ouvrir(look);
 return{ouvrir}})();
