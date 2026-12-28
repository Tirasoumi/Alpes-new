// ---------- Copie mensuelle faite par le robot (robot/CONNAISSANCES.md) : pistes, refuges et courses. Absente ou d'un autre format, l'appli lit les sources en direct ----------
const COPIE=(()=>{let I=null;const boite=()=>window.caches?caches.open('grossecarte-copie-1').catch(()=>null):null,K=f=>'https://tuiles.local/copie/'+f;
 const SOURCE='/*DONNEES*/'||PARTAGE.DONNEES; // rempli seulement pour un essai, voir atelier/assembler.py
 const brut=async(f,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(SOURCE+f,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.text()}finally{clearTimeout(t)}};
 const pris=async(b,f)=>await b?.match(K(f)).catch(()=>null)||null,pose=(b,f,t,d)=>b?.put(K(f),new Response(t,{headers:{'x-copie':d||''}})).catch(()=>{});
 // Le sommaire est relu à chaque ouverture de l'appli. Sans réseau, celui de la fois d'avant
 const sommaire=()=>I||=(async()=>{const b=await boite();let v=null;try{const t=await brut('index.json',6000);v=JSON.parse(t);pose(b,'index.json',t)}catch{v=await(await pris(b,'index.json'))?.json().catch(()=>null)}return v?.format===PARTAGE.FORMAT?v:null})().catch(()=>null).then(v=>{if(!v)setTimeout(()=>{I=null},6e4);return v});
 // Un fichier : celui de l'appareil s'il est de la même copie, sinon le réseau, sinon l'ancien
 const lire=async(f,d)=>{const b=await boite(),m=await pris(b,f);if(m&&m.headers.get('x-copie')===d)return m.json();try{const t=await brut(f,15000),v=JSON.parse(t);pose(b,f,t,d);return v}catch(e){if(m)return m.json();throw e}};
 return{sommaire,lire}})();
