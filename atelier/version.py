#!/usr/bin/env python3
"""Fabrique version.json, que le bouton « Mise à jour » de l'appli Android compare à sa propre copie.

  python3 atelier/version.py              écrit version.json (fait par fabriquer.sh)
  python3 atelier/version.py --controle   refuse si version.json ne correspond plus aux fichiers

La version vient de sw.js : l'augmenter AVANT de fabriquer. L'empreinte de chaque fichier permet à l'appli
de refuser un téléchargement abîmé ou à moitié publié, et de ne reprendre que ce qui a changé.
Les nouveautés montrées avant et après une mise à jour viennent de atelier/nouveautes.json : une version sans texte est refusée."""
import hashlib, json, os, re, sys
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Tout ce que app/www.sh met dans l'APK, sauf native.js qui appartient à l'APK
FICHIERS = ['index.html', 'firebase.js', 'filtre-photos.js', 'europe.json', 'grande-casse.webp', 'maplibre-gl.js', 'maplibre-gl.css', 'confidentialite.html', 'mentions.html', 'icon-192.png',
            'icon-512.png', 'manifest.webmanifest', 'red-hat-text.woff2', 'red-hat-display.woff2']
# Partie Android minimale pour cette page : à mettre au « niveau » de src/native.js dès que la page a besoin d'une nouveauté Android
NATIF = 1

lire = lambda f: open(os.path.join(RACINE, f), 'rb').read()
v = int(re.search(rb"alpes-topo-v(\d+)'", lire('sw.js'))[1])
d = {'version': v, 'natif': NATIF, 'fichiers': {f: hashlib.sha256(lire(f)).hexdigest() for f in FICHIERS}}
sortie = os.path.join(RACINE, 'version.json')
if '--controle' in sys.argv:
    vu = json.load(open(sortie, encoding='utf-8')) if os.path.exists(sortie) else {}
    if {k: vu.get(k) for k in d} != d:
        sys.exit('version.json ne correspond plus aux fichiers : relance atelier/fabriquer.sh')
else:
    N = {int(k): t for k, t in json.loads(lire('atelier/nouveautes.json')).items()}
    for k, t in N.items():
        if not 1 <= len(t) <= 4 or any(not (isinstance(x, list) and len(x) == 2 and all(isinstance(y, str) and y for y in x) and len(x[0]) <= 80 and len(x[1]) <= 180) for x in t):
            sys.exit(f'nouveautes.json, version {k} : de une à quatre nouveautés ["titre", "explication"], 80 et 180 caractères au plus')
    if v not in N:
        sys.exit(f'nouveautes.json : écris ce que la version {v} apporte')
    # t : titres, montrés avant l'installation (la v71 ne lit qu'eux) ; d : explications, montrées après
    # Les dix dernières : quelqu'un qui en a sauté plusieurs voit tout ce qu'il a manqué
    d['nouveautes'] = [{'v': k, 't': [x[0] for x in N[k]], 'd': [x[1] for x in N[k]]} for k in sorted(N, reverse=True) if k <= v][:10]
    # L'APK du lien des amis (branche apk). Son « niveau » est celui de src/native.js au moment où il a été fabriqué : l'appli le propose à ceux qui ont moins
    A = json.loads(lire('atelier/apk.json'))
    n = int(re.search(rb'^\s*niveau: (\d+),', lire('src/native.js'), re.M)[1])
    if not isinstance(A.get('niveau'), int) or not NATIF <= A['niveau'] <= n:
        sys.exit(f"apk.json : le niveau va de {NATIF} (NATIF) à {n} (src/native.js). Un APK plus récent doit être sur le lien des amis avant une page qui en a besoin")
    if not isinstance(A.get('mo'), (int, float)) or len(A.get('nouveautes', [])) > 4 or any(not isinstance(x, str) or not 0 < len(x) <= 80 for x in A['nouveautes']):
        sys.exit('apk.json : « mo » est la taille du fichier, « nouveautes » de zéro à quatre lignes de 80 caractères au plus')
    d['apk'] = {'niveau': A['niveau'], 'mo': A['mo'], 't': A['nouveautes']}
    # Identifiant de chaque fichier chez GitHub : l'appli s'en sert quand le site sert encore l'ancienne page
    d['blobs'] = {f: hashlib.sha1(b'blob %d\0' % len(lire(f)) + lire(f)).hexdigest() for f in FICHIERS}
    open(sortie, 'w', encoding='utf-8').write(json.dumps(d, indent=1, ensure_ascii=False) + '\n')
print('version.json : version', v)
