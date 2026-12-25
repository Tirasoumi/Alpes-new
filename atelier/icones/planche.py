# Fabrique charte/icones.svg : icônes pleines (dessins.py) et au trait (trait.json)
import os
ICI=os.path.dirname(os.path.abspath(__file__))
from dessins import *
import re
# Pleines : la montagne (activités, refuges, remontées, équipements) et les boutons de la carte
USAGE=[k for k in I if k not in('velo','ajouter','recherche','itineraires','enregistrer','importer','nouveau','carte','profil','auto','soleil','lune','activites','sauvegardes','vitesses','sorties','records','avalanche','livre','cotations','reglages')]
out=[]
for k in USAGE:
    d=I[k][1]('a-'+k)
    for a in 'LSONMG':d=d.replace('{'+a+'}',f'var(--i{a})')
    d=re.sub(r'(\d\.\d*?[1-9])0+(?=\D)',r'\1',d);d=re.sub(r'(?<=\d)\.0+(?=\D)','',d)
    out.append(f'<symbol id="i-{k}" viewBox="0 0 48 48">{d}</symbol>')
import json
T=json.load(open(os.path.join(ICI,'trait.json')))
# Au trait : les menus seulement. Tout le reste est plein
MENUS='recherche itineraires enregistrer importer nouveau carte profil auto soleil lune activites sauvegardes vitesses sorties horaire avalanche livre cotations reglages refuge groupe pentes telesiege repas ski avis suivi'.split()
for k in MENUS:
    d=T.get(k)
    if d:
        d=re.sub(r'(\d\.\d*?[1-9])0+(?=\D)',r'\1',d);d=re.sub(r'(?<=\d)\.0+(?=\D)','',d);out.append(f'<symbol id="t-{k}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{d}</g></symbol>')
    else:print('sans trait',k);out.append(f'<symbol id="t-{k}" viewBox="0 0 48 48"><use href="#i-{k}"/></symbol>')
s='<svg id="icones" width="0" height="0" aria-hidden="true">'+''.join(out)+'</svg>'
open(os.path.join(ICI,'..','..','charte','icones.svg'),'w').write(s);print(len(USAGE),'icônes',len(s),'octets')
