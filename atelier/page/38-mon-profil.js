// ---------- Mon pseudo et ma photo : les mêmes partout, choisis à la création du compte ----------
// Rangés dans Firestore (src/cloud.js) : « profils » pour le pseudo et le règlement accepté, « users/…/moi/photo » pour la photo.
const MOI=(()=>{
 const NU=$('av').innerHTML;
 // photo : undefined tant qu'elle n'est pas lue, null s'il n'y en a pas. B : ce qui est en train d'être rempli
 let photo,B=null,ensuite=null,apres=null,demande=false;
 const ouverte=()=>!$('gd').hidden&&!!B?.neuf,pret=()=>!!AVIS.pseudo;
 // ----- En haut du profil -----
 const tete=()=>{$('mo').hidden=!user||!cloud?.changerFiche;$('mo').textContent=pret()?'Modifier mon profil':'Choisir mon pseudo';if(photo&&user)$('av').replaceChildren(GR.portrait({u:'moi',p:photo}));else $('av').innerHTML=NU;for(const b of document.querySelectorAll('.mav'))b.replaceChildren(...[...$('av').childNodes].map(n=>n.cloneNode(true)));
  if(user)$('at').replaceChildren(...(pret()?[el('b',{className:'psd'},AVIS.pseudo)]:[]),'Connecté : ',el('b',{},user.email))};
 const compte=()=>{photo=undefined;B=ensuite=apres=null;demande=false;tete();const u=user;if(!u||!cloud?.profil)return;
  AVIS.lire().then(async m=>{if(user!==u)return;tete();if(!m||!cloud.maPhoto)return;const p=await cloud.maPhoto();if(user!==u||photo!==undefined)return;photo=p;tete()}).catch(()=>{})};
 // ----- Au premier passage, ou à l'ouverture tant qu'il n'y a pas de pseudo. suite : le choix des activités d'un nouveau compte -----
 const calme=()=>['enr','gt','sec','wel','gd','ig','menu','prof','route','pin','sv','pil','mjp','vis'].every(i=>$(i).hidden)&&!GR.invite&&!SOR.invite&&!tracing&&!cur&&!document.hidden;
 const debut=async suite=>{const u=user;if(demande||!cloud?.changerFiche||navigator.onLine===false){if(ouverte())apres=suite;else suite?.();return}
  let m;try{m=await AVIS.lire()}catch{if(user===u)suite?.();return}if(user!==u)return;if(ouverte()){apres=suite;return}if(demande||m||!suite&&!calme())return suite?.();apres=suite;creer()};
 // Partir sans pseudo alors qu'une suite attendait (une invitation, un avis à écrire) : on garde le chemin pour y revenir
 const quitte=()=>{const e=B?.neuf&&!pret()&&user&&ensuite;ensuite=B=null;const f=apres;apres=null;if(f&&user)setTimeout(f);if(e)setTimeout(()=>{if(user&&!pret())say('Il te manque un pseudo pour continuer.',20000,['Choisir mon pseudo',()=>creer(e)])})};
 // ----- La page, à la création (neuf) ou pour changer -----
 const creer=go=>{demande=true;if(go)ensuite=go;B=B?.neuf?B:{neuf:true,nom:AVIS.pseudo,p:photo||null};peindre('mon-profil')};
 const fiche=async(k='mon-profil')=>{if(!pret())return creer();page(k,()=>fiche(k));const t='Mon pseudo et ma photo',ici=()=>!$('gd').hidden&&NOW?.[0]===k;if(photo===undefined){vue(t,el('p',{className:'so'},'Lecture…'));try{photo=await cloud.maPhoto()}catch{if(ici())vue(t,el('section',{},el('p',{},'Ton profil n’a pas pu être lu. Vérifie le réseau.'),el('button',{type:'button',className:'bt',style:'margin:0',onclick:()=>fiche(k)},'Réessayer')));return}if(!ici())return}
  B={nom:AVIS.pseudo,p:photo};peindre(k)};
 const peindre=k=>{const{bouton,alerte,dire,faire}=GR.outils,b=B,neuf=b.neuf;if(neuf)page(k,()=>creer());
  const n=el('input',{type:'text',id:'ap',maxLength:24,value:b.nom,placeholder:'Ex. : Lea_randos',autocomplete:'off',oninput:()=>{b.nom=n.value;dire(r,'');juge()}}),r=alerte(),rp=alerte(),zone=el('div',{className:'moi2'}),coche=(id,c,t)=>el('label',{className:'cq'},el('input',{type:'checkbox',id,checked:!!b[c],onchange:e=>{b[c]=e.target.checked;juge()}}),t);
  const I=el('input',{type:'file',accept:'image/*',id:'gri',className:'cachee',onchange:async()=>{const f=I.files[0];I.value='';if(!f)return;b.occupe=true;dire(rp,'');dessine();let x='';try{const p=await reduire(f);if(p)b.p=p;else x='Photo refusée : elle semble contenir de la nudité. Choisis-en une autre.'}catch(e){x=FILTRE.panne(e)}b.occupe=false;if(zone.isConnected){dire(rp,x);dessine()}else if(B===b&&NOW?.[0]===k&&!$('gd').hidden)peindre(k)}});
  const juge=()=>{ok.disabled=!!b.occupe||!b.nom.trim()||neuf&&!(b.age&&b.regle)},dessine=()=>{zone.replaceChildren(GR.portrait({u:'moi',p:b.p}),el('div',{},el('label',{htmlFor:'gri',className:'chx'},b.occupe?'Examen…':b.p?'Changer la photo':'Choisir une photo',I),...(b.p&&!b.occupe?[bouton('Enlever la photo',()=>{b.p=null;dessine()},'chx')]:[])));I.disabled=!!b.occupe;juge()};
  const ok=bouton(neuf?'Créer mon profil':'Enregistrer',async()=>{const v=b.nom.trim().replace(/\s+/g,' '),u=user;if(v.length<2||FILTRE.texte(v))return dire(r,v.length<2?'Deux lettres au moins.':'Ce pseudo n’est pas permis. Choisis-en un autre.');dire(r,'');
   if(!await faire(ok,()=>cloud.changerFiche(v,AVIS.REGLE,b.p),AVIS.echec)||user!==u)return;if(neuf)MESURE.plus('cpt');AVIS.poser(v);photo=b.p;tete();if(B!==b)return;
   if(!neuf){reculer();return say('C’est enregistré.',3000)}const go=ensuite;if(!go)return close();quitte();retro=true;try{go()}finally{retro=false}});
  const P=el('section',{className:'fo'},el('label',{},'Ton pseudo',n),r,el('p',{className:'so'},'Le même partout : dans tes groupes et avec tes avis sur les refuges. Ton adresse Google n’est jamais montrée.')),F=el('section',{},el('h2',{},'Ta photo'),el('p',{className:'so'},'Facultative. Seuls les membres de tes groupes la voient. Elle est examinée et réduite sur ton téléphone.'),zone,rp);
  dessine();vue(neuf?'Ton profil':'Mon pseudo et ma photo',P,F,...(neuf?[el('section',{className:'fo'},coche('ag','age','J’ai 15 ans ou plus'),coche('ak','regle','J’accepte le règlement'),bouton('Lire le règlement',()=>AVIS.reglement(),'lr'))]:[]),ok,...(neuf?[el('p',{className:'so'},'Tu pourras changer ton pseudo et ta photo dans ton profil.')]:[]))};
 // Au centre de l'image, à la taille demandée (carré de 256 points pour un profil), redessiné : la position GPS et le reste de ce que l'appareil photo avait noté disparaissent
 const reduire=async(f,W=256,H=256,max=38e3)=>{const b=await createImageBitmap(f),pose=(w,h,x,y,l,k)=>{const c=el('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(b,x,y,l,k,0,0,w,h);return c},e=Math.min(1,448/Math.max(b.width,b.height)),k=Math.min(b.width/W,b.height/H);
  if(!await FILTRE.photo(pose(Math.max(1,Math.round(b.width*e)),Math.max(1,Math.round(b.height*e)),0,0,b.width,b.height)))return null;const c=pose(W,H,(b.width-W*k)/2,(b.height-H*k)/2,W*k,H*k);b.close?.();
  for(let q=.85;;q-=.1){const o=await new Promise(k=>c.toBlob(k,'image/jpeg',q));if(o.size<=max)return new Uint8Array(await o.arrayBuffer());if(q<.2)throw new Error('lourde')}};
 $('mo').onclick=()=>fiche();
 return{compte,debut,creer,fiche,quitte,reduire}})();
