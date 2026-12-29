// ---------- Topos papier : commun à l'alpinisme, l'escalade et la cascade de glace ----------
// TOPO.bloc(numéro Camptocamp de la course ou du site, 'Cette course' ou autre sujet au féminin) rend tout de suite un élément à poser dans une fiche, après les chiffres et avant la description ; il reste caché si aucun topo n'est connu.
// Les topos viennent de la copie du robot (topos/N.json). L'appli dit qu'un livre existe : elle ne recopie ni son contenu ni sa couverture, et ne touche rien sur les ventes.
const TOPO=(()=>{
 const LANGUES={fr:'français',en:'anglais',it:'italien',de:'allemand',es:'espagnol',ca:'catalan',sl:'slovène'};
 // Un livre français avec ISBN va au portail des librairies indépendantes, les autres à une recherche. Le site du topo vient de Camptocamp
 const cherche=b=>'https://www.google.com/search?q='+encodeURIComponent((b.i||[b.t,b.a].filter(Boolean).join(' '))+(b.x?' occasion':'')),achat=b=>b.x?['Chercher d’occasion',cherche(b)]:/^(9782|97910)/.test(b.i||'')?['Voir en librairie','https://www.librairiesindependantes.com/product/'+b.i]:['Chercher où l’acheter',cherche(b)];
 // Épuisés, puis anciens, puis en langue étrangère : après les autres, du plus récent au plus vieux
 const vieux=b=>!!b.y&&b.y<new Date().getFullYear()-20,rang=b=>(b.x?4:0)+(vieux(b)?2:0)+(b.l&&!b.l.includes('fr')?1:0);
 const lire=async id=>{const S=(await COPIE.sommaire())?.topos;if(!S)return[];const f=await COPIE.lire(`topos/${PARTAGE.LOT(id)}.json`,S.date);return(f.r[id]||[]).filter(i=>f.l[i]).map(i=>({...f.l[i],k:i})).sort((a,b)=>rang(a)-rang(b)||(b.y||0)-(a.y||0))};
 const lien=(cl,t,h,nom)=>el('a',{className:cl,href:h,target:'_blank',rel:'noopener','aria-label':`${t} : ${nom}`},t+' ↗');
 const carte=(b,i)=>{const[t,h]=achat(b),L=[[b.a,b.e===b.a?'':b.e].filter(Boolean).join(', '),[b.y?`Édition ${b.y}`:'',b.n?`${b.n} pages`:'',b.l?`en ${b.l.split(',').map(l=>LANGUES[l]||l).join(', ')}`:''].filter(Boolean).join(' · '),b.x?'Épuisé d’après Camptocamp.':vieux(b)?'Livre ancien, peut-être épuisé.':''];
  const d=el('div',{className:'tp'},el('div',{},el('b',{},b.t),...L.filter(Boolean).map(x=>el('small',{},x))),el('div',{className:'tpl'},lien(i?'tpa':'tpa un',t,h,b.t),...(b.u?[lien('lk','Site du topo',b.u,b.t)]:[]),lien('lk','Fiche du livre','https://www.camptocamp.org/books/'+b.k,b.t)));d.insertAdjacentHTML('afterbegin',AD('livre','t'));return d};
 // Le bloc est en haut de la fiche (choix de Thibault) et arrive après elle : si on a déjà fait défiler, ce qu'on lit ne bouge pas
 const montrer=z=>{const k=z.closest('#kl'),n=z.nextElementSibling,h=()=>n?n.getBoundingClientRect().top:0,a=h(),lu=k&&k.scrollTop>0&&a<k.getBoundingClientRect().top+60;z.hidden=false;if(lu)k.scrollTop+=h()-a};
 const bloc=(id,quoi='Cette course')=>{const z=el('section',{className:'tps',hidden:true,'aria-label':'Topo papier'});lire(id).then(L=>{if(!L.length)return;const R=L.slice(1);
   z.append(el('h3',{},'Topo papier'),el('p',{},`${quoi} est dans ${L.length>1?`${L.length} topos`:'un topo'}, d’après Camptocamp. Un livre s’emporte sans réseau ni batterie, et l’acheter fait vivre ceux qui l’écrivent.`),carte(L[0],0));
   if(R.length)z.append(el('button',{type:'button',className:'rm',onclick:e=>e.currentTarget.replaceWith(...R.map(b=>carte(b,1)))},R.length>1?`Voir les ${R.length} autres topos`:'Voir l’autre topo'));
   z.append(el('small',{},'L’appli ne sait pas si un livre est en stock et ne gagne rien sur les ventes. Références : contributeurs de Camptocamp.org (CC BY-SA).'));montrer(z)},()=>{});return z};
 return{bloc,lire}})();
