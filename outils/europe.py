#!/usr/bin/env python3
"""Refait europe.json (lu à la demande par l'appli) et complète l'Italie et l'Espagne de frontieres.json.

Contours : Natural Earth (domaine public), par le paquet npm world-atlas.
    npm pack world-atlas && tar xf world-atlas-*.tgz
    python3 outils/europe.py package/countries-10m.json      (il faut shapely 2.1)
Les contours précis de frontieres.json (IGN, swisstopo) ne sont jamais déplacés.
"""
import json,os,sys,gzip,shapely
from shapely.geometry import Polygon,box
from shapely.geometry.polygon import orient,LinearRing
from shapely.ops import unary_union
from shapely.validation import make_valid
T=json.load(open(sys.argv[1]));s,t=T['transform']['scale'],T['transform']['translate'];A=[]
for a in T['arcs']:
  x=y=0;o=[]
  for p in a:x+=p[0];y+=p[1];o.append((x*s[0]+t[0],y*s[1]+t[1]))
  A.append(o)
def ring(I):
  o=[]
  for i in I:
    a=A[i] if i>=0 else A[~i][::-1];o+=a[1:] if o else a
  return o
W=box(-32,27,46,72);L={}
for g in T['objects']['countries']['geometries']:
  P=[g['arcs']] if g['type']=='Polygon' else g['arcs'] if g.get('arcs') else [];Q=[]
  for p in P:
    e=ring(p[0])
    if len(e)>3 and any(-32<x<46 and 27<y<72 for x,y in e):Q.append(make_valid(Polygon(e,[ring(h) for h in p[1:] if len(ring(h))>3])))
  if Q:
    u=unary_union(Q).intersection(W)
    if not u.is_empty:L[g['properties']['name']]=u
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','atelier','lib','')
old=json.load(open(D+'frontieres.json'))
O={k:make_valid(unary_union([make_valid(Polygon(r)) for r in v])) for k,v in old.items()}
llivia=O['es'].intersection(box(1.95,42.44,2.02,42.5));O['fr']=O['fr'].difference(llivia) # enclave espagnole
U=lambda *n:unary_union([L[x] for x in n])
crimee=L['Russia'].intersection(box(32,44.2,36.65,46.25)) # Crimée : ukrainienne pour l'ONU et la France
canaries,madere,acores=box(-19,27,-13,30),box(-18,31.5,-15,34),box(-32,36,-24,40.5)
P=dict(al=('Albanie',L['Albania']),de=('Allemagne',L['Germany']),at=('Autriche',L['Austria']),be=('Belgique',L['Belgium']),by=('Biélorussie',L['Belarus']),
 ba=('Bosnie-Herzégovine',L['Bosnia and Herz.']),bg=('Bulgarie',L['Bulgaria']),cy=('Chypre',U('Cyprus','N. Cyprus','Cyprus U.N. Buffer Zone','Akrotiri','Dhekelia')),hr=('Croatie',L['Croatia']),
 dk=('Danemark',L['Denmark']),ee=('Estonie',L['Estonia']),fi=('Finlande',U('Finland','Åland')),gr=('Grèce',L['Greece']),hu=('Hongrie',L['Hungary']),ie=('Irlande',L['Ireland']),is_=('Islande',L['Iceland']),
 xk=('Kosovo',L['Kosovo']),lv=('Lettonie',L['Latvia']),li=('Liechtenstein',L['Liechtenstein']),lt=('Lituanie',L['Lithuania']),lu=('Luxembourg',L['Luxembourg']),mk=('Macédoine du Nord',L['Macedonia']),mt=('Malte',L['Malta']),
 md=('Moldavie',L['Moldova']),me=('Monténégro',L['Montenegro']),no=('Norvège',L['Norway']),nl=('Pays-Bas',L['Netherlands']),pl=('Pologne',L['Poland']),pt=('Portugal',L['Portugal'].difference(madere).difference(acores)),
 ro=('Roumanie',L['Romania']),gb=('Royaume-Uni',U('United Kingdom','Isle of Man','Jersey','Guernsey')),rs=('Serbie',L['Serbia']),sk=('Slovaquie',L['Slovakia']),si=('Slovénie',L['Slovenia']),se=('Suède',L['Sweden']),cz=('Tchéquie',L['Czechia']),
 ua=('Ukraine',unary_union([L['Ukraine'],crimee])),fo=('Îles Féroé',L['Faeroe Is.']),ic=('Canaries',L['Spain'].intersection(canaries)),ma=('Madère',L['Portugal'].intersection(madere)),ac=('Açores',L['Portugal'].intersection(acores)))
italie=U('Italy','San Marino');espagne=unary_union([L['Spain'].difference(canaries),L['Andorra'],L['Gibraltar']])
if 'Vatican' in L:italie=italie.union(L['Vatican'])
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>1e-4]
base={k:v[1] for k,v in P.items()};base['it']=italie;base['es']=espagne;base['fr']=L['France'];base['ch']=L['Switzerland']
autres=unary_union([v.difference(crimee) if k=='Russia' else v for k,v in L.items() if k in('Russia','Turkey','Morocco','Algeria','Tunisia','Libya','Syria','Lebanon','Georgia','W. Sahara','Egypt','Israel')])
terres=unary_union([*base.values(),autres])
def rings(g,n):
  R=[]
  for p in polys(g):
    p=orient(p) # contour dans un sens, trous dans l'autre
    for r in[p.exterior,*p.interiors]:
      if Polygon(r).area<1e-4:continue
      R.append([[round(x,n),round(y,n)] for x,y in r.coords])
  return R
# Les autres pays débordent de 4 km environ : une crête frontière reste entière, et les chevauchements ne gênent pas (voir « clip » dans src/calc.js)
eu={k.strip('_'):[n,rings(g.simplify(.004).buffer(.05,quad_segs=2).simplify(.008),3)] for k,(n,g) in P.items()}
# Pays dont on montre les cartes ou les photos nationales : tracé rentré d'un kilomètre côté terre, pour ne jamais montrer le blanc que ces cartes laissent au-delà de leur frontière
dedans={}
for k in('no','cz','at','pl','nl','lu'):
  g=P[k][1];voisins=unary_union([v for q,v in L.items() if not v.intersection(g).area>.5*min(v.area,g.area)]).intersection(g.buffer(.3))
  dedans[k]=rings(g.simplify(.004).buffer(.05,quad_segs=2).difference(voisins.buffer(.01,quad_segs=2)).simplify(.003),3)
# Italie et Espagne entières : le tracé précis des Alpes et des Pyrénées ne bouge pas
entier={}
for k in('it','es'): # débord en mer seulement
  g=base[k];entier[k]=unary_union([g,g.simplify(.01).buffer(.06,quad_segs=2).difference(terres.difference(g).buffer(.001))]).simplify(.008)
sud=lambda k:unary_union([O[k],entier[k].difference(O['fr']).difference(O['ch'])])
it=sud('it').difference(unary_union([base[q] for q in('at','si')]).difference(O['it']))
it=unary_union([it,O['it']]);es=unary_union([sud('es'),O['es']])
for n,g in(('it',it),('es',es)):
  print(n,'reste ancien',O[n].difference(g).area,'sur fr',g.intersection(O['fr']).area,'sur ch',g.intersection(O['ch']).area,'manque',round((italie if n=='it' else espagne).difference(unary_union([g,O['fr'],O['ch']])).area,4))
def lisse(g,n):
  g=unary_union([g.buffer(.002,join_style=2).buffer(-.002,join_style=2),O[n]]).difference(O['fr']).difference(O['ch']) # rebouche les cheveux entre les deux tracés
  return g
def sens(R): # France et Suisse : mêmes points, contours dans un sens et trous dans l'autre
  F=[Polygon(r) for r in R]
  return [r if LinearRing(r).is_ccw!=any(i!=j and G.contains(F[i].representative_point()) for j,G in enumerate(F)) else r[::-1] for i,r in enumerate(R)]
new={k:sens(v) for k,v in old.items()};new['it']=rings(lisse(it,'it'),4);new['es']=rings(lisse(es,'es'),4)
S=lambda d:json.dumps(d,separators=(',',':'),ensure_ascii=False)
def serre(R): # chaque point en écart avec le précédent, en millièmes de degré
  o=[]
  for r in R:
    a=b=0;l=[]
    for x,y in r:x,y=round(x*1000),round(y*1000);l+=[x-a,y-b];a,b=x,y
    o.append(l)
  return o
eu={k:[v[0],serre(v[1]),*([serre(dedans[k])] if k in dedans else [])] for k,v in eu.items()}
for n,d in(('frontieres',new),('europe',eu)):
  open(('' if n=='europe' else D)+n+'.json','w').write(S(d));print(n,len(S(d)),len(gzip.compress(S(d).encode())),{k:sum(map(len,v[1] if n=='europe' else v)) for k,v in d.items()})
