// ---------- Neige estimée ----------
// Les bulletins de Météo-France disent en toutes lettres à partir de quelle altitude la neige se skie. Une phrase non comprise ne donne aucune estimation : jamais de valeur devinée.
const limiteNeige=texte=>{const t=String(texte||'').replace(/<[^>]*>/g,' ').replace(/[’]/g,"'").replace(/\s+/g,' '),N="(?:\\d{3,4}\\s*(?:m\\s*)?(?:\\/|à|-)\\s*)?(\\d{3,4})(?!\\d)"; // d'une fourchette, on garde le haut
 const lire1=(t,...R)=>{for(const r of R){const m=t.match(new RegExp(r.replace(/#/g,N),'i')),v=m&&+m[1];if(v>=500&&v<=3200)return v}return null},lire=(...R)=>lire1(t,...R);
 const nord=lire("chausser[^.;:]{0,45}?(?:vers|dès|de|partir de|sous) #","en nord,? dès #","# ?m pour trouver un enneigement faible mais continu","dès # ?m pour trouver un enneigement","limites? (?:d'enneigement )?skiables?[^.\\d]{0,60}#","skiables?[^.\\d]{0,40}au plus bas #","au plus bas #","# ?m en ubacs?","en ubacs?,? (?:la pratique du ski est envisageable )?(?:vers|dès|à partir de) #");
 if(!nord)return null;
 // le versant sud ne se cherche que dans la phrase sur les limites, pas dans celles sur la qualité de la neige
 const i=t.search(/chausser|limites? (?:d'enneigement |de l'enneigement )?skiables?/i),fin=t.slice(i).search(/(?:qualité|état) de la neige/i),zone=t.slice(i<0?0:i,fin<0?undefined:i+fin);
 const S="(?:sud|adrets?)",sud=lire1(zone,"# ?m (?:environ )?en (?:versants? )?"+S,"en (?:versants? )?"+S+",? (?:vers|dès|plutôt|à partir de)? ?#");
 return{nord,sud:sud?Math.max(nord,sud):/\ben (?:versants? )?(?:sud|adrets?)\b/i.test(zone)?9999:nord}}; // sud cité sans altitude : aucune neige ajoutée au soleil
const dateCourte=j=>j.slice(8)+'/'+j.slice(5,7);
let NEIL=[],limP=null,limT=0;
// Une limite par massif des Alpes françaises, relue au plus toutes les 30 minutes, puis donnée aux calculs en arrière-plan
const limites=()=>{if(limP&&Date.now()-limT<18e5)return limP;limT=Date.now();return limP=(async()=>{let L=[];try{
  const g=await fetched(`${RG}/FR_micro-regions.geojson.json`),t=day(0),vus=new Map();
  for(const n of[1,0,-1]){const d=day(n),j=await fetched(`${EA}${d}/${d}-FR.json`,true).catch(()=>null);for(const b of j?.bulletins||j||[]){const l=limiteNeige(b.snowpackStructure?.comment),de=String(b.publicationTime||'').slice(0,10)||d;if(l)for(const r of b.regions||[])if(!vus.has(r.regionID))vus.set(r.regionID,{...l,jour:de})}}
  for(const{properties:p,geometry:s}of g?.features||[]){const l=vus.get(p.id);if(!l||+p.id.slice(3)>23||p.start_date>t||p.end_date&&p.end_date<=t)continue;const P=(s.type==='Polygon'?[s.coordinates]:s.coordinates).flatMap(P=>P.map(R=>R.map(norm))),X=P.flat().map(v=>v[0]),Y=P.flat().map(v=>v[1]),m=(f,A)=>A.reduce((a,b)=>f(a,b));L.push({...l,P,b:[m(Math.min,X),m(Math.min,Y),m(Math.max,X),m(Math.max,Y)]})}
 }catch{}if(!L.length)limT-=168e4; // rien lu : nouvel essai dans deux minutes
 NEIL=L;const W=pool();if(W.length)for(const w of W)w.postMessage({kind:'limites',L});else MASSIFS=L;return L})()};
const limiteEn=p=>{const[x,y]=norm([p.lng,p.lat]);return NEIL.find(l=>x>=l.b[0]&&x<=l.b[2]&&y>=l.b[1]&&y<=l.b[3]&&hit({type:'Polygon',coordinates:l.P},x,y))};
if(EST&&hiverDe('fr'))limites();
