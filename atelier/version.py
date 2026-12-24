#!/usr/bin/env python3
"""Fabrique version.json, que le bouton « Mise à jour » de l'appli Android compare à sa propre copie.

  python3 atelier/version.py              écrit version.json (fait par fabriquer.sh)
  python3 atelier/version.py --controle   refuse si version.json ne correspond plus aux fichiers

La version vient de sw.js : l'augmenter AVANT de fabriquer. L'empreinte de chaque fichier permet à l'appli
de refuser un téléchargement abîmé ou à moitié publié, et de ne reprendre que ce qui a changé."""
import hashlib, json, os, re, sys
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Tout ce que app/www.sh met dans l'APK, sauf native.js qui appartient à l'APK
FICHIERS = ['index.html', 'firebase.js', 'filtre-photos.js', 'maplibre-gl.js', 'maplibre-gl.css', 'confidentialite.html', 'icon-192.png',
            'icon-512.png', 'manifest.webmanifest', 'red-hat-text.woff2', 'red-hat-display.woff2']
# Partie Android minimale pour cette page : à mettre au « niveau » de src/native.js dès que la page a besoin d'une nouveauté Android
NATIF = 1

lire = lambda f: open(os.path.join(RACINE, f), 'rb').read()
v = int(re.search(rb"alpes-topo-v(\d+)'", lire('sw.js'))[1])
d = json.dumps({'version': v, 'natif': NATIF, 'fichiers': {f: hashlib.sha256(lire(f)).hexdigest() for f in FICHIERS}}, indent=1) + '\n'
sortie = os.path.join(RACINE, 'version.json')
if '--controle' in sys.argv:
    if not os.path.exists(sortie) or open(sortie, encoding='utf-8').read() != d:
        sys.exit('version.json ne correspond plus aux fichiers : relance atelier/fabriquer.sh')
else:
    open(sortie, 'w', encoding='utf-8').write(d)
print('version.json : version', v)
