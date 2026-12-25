// ---------- Mes pays ----------
// Choix dans Profil, Mes pays. Aucune limite de nombre pour l'instant.
const PRES=['fr','ch','it','at','de','li','si'];
const listePays=()=>{const ligne=c=>{const i=el('input',{type:'checkbox',checked:mesPays.includes(c),onchange:()=>choisirPays(c,i)});i.dataset.p=c;return el('label',{className:'ck'},i,el('span',{},NOMS[c]))},reste=Object.keys(NOMS).filter(c=>!PRES.includes(c)).sort((a,b)=>NOMS[a].localeCompare(NOMS[b],'fr'));
 $('pyl').replaceChildren(...[['Les Alpes',PRES],['Le reste de l’Europe',reste]].flatMap(([t,C])=>[el('h3',{},t),el('div',{},...C.map(ligne))]),
  el('p',{className:'so'},'Cartes officielles : France, Suisse, Espagne, Norvège, Tchéquie, Islande. Ailleurs, la carte est OpenTopoMap. Photos aériennes : France, Suisse, Espagne, Autriche, Tchéquie, Pologne, Pays-Bas, Luxembourg. Ailleurs, le satellite est moins net. Hors de France et de Suisse, les pentes raides sont calculées sur un relief peu précis : des passages raides peuvent manquer.'))};
const choisirPays=(c,i)=>{const on=i.checked;if(!on&&mesPays.length<2){i.checked=true;return say('Garde au moins un pays.',4000)}
 mesPays=on?[...mesPays,c]:mesPays.filter(p=>p!==c);store.set('pays',JSON.stringify(mesPays));contourEu();ZONE=autour(mesPays);
 for(const k in NETS)if(k!=='ski')for(const l of NETS[k])l.options.bounds=ZONE.pad(.02);
 map.setMinZoom(zoomMin());map.setMaxBounds(ZONE.pad(.08));if(gl){gl.setMinZoom(zoomMin());gl.setMaxBounds(bornes3())}
 slopes.pose();fond();redo();if(gl)gl.getSource('pentes')?.setTiles([tile3('pentes')]);rows();
 if(on)say(`Pays ajouté : ${NOMS[c]}.`,5000,['Y aller',()=>{panel('');map.fitBounds(autour([c]))}]);else say('')};
listePays();
