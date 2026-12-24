#!/usr/bin/env python3
"""Contrôle automatique de la charte graphique de GROSSECARTE.

  python3 outils/charte.py                 contrôle index.html
  python3 outils/charte.py chemin.html     contrôle une autre page
  python3 outils/charte.py --activer topo  adopte une charte (charte/topo.json)
  python3 outils/charte.py --photo         refait l'état des lieux (sans charte adoptée)

Tant qu'aucune charte n'est adoptée, le contrôle compare à l'état des lieux : ce qui existe passe,
toute valeur nouvelle est refusée. Une fois la charte adoptée, seules ses valeurs passent.
Sortie 0 : conforme. Sortie 1 : écarts, un par ligne."""
import json, os, re, sys

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ICI, 'charte')
MOTIFS = {
    'couleurs': r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])',
    'arrondis': r'border-radius:\s*([^;}"\'!]+)',
    'textes': r'font-size:\s*([\d.]+px)',
    'graisses': r'font-weight:\s*(\d+)',
    'traits': r'stroke-width(?:=\\?["\']|:)\s*([\d.]+)',
    'ombres': r'box-shadow:\s*([^;}"\'!]+)',
    'polices': r'font-family:\s*([^;}!]+)',
}


def blocs(s):
    """Les blocs écrits pour l'appli : styles, page et script, sans les bibliothèques."""
    for m in re.finditer(r'<(style|script)([^>]*)>(.*?)</\1>', s, re.S):
        c = m[3]
        if m[1] == 'script' and ('"object"==typeof exports' in c[:600] or 'Leaflet 1.' in c[:600]):
            continue
        if m[1] == 'style' and '.leaflet-pane,' in c[:200]:
            continue
        yield m.start(3), c
    for m in re.finditer(r'<svg\b[^>]*>', re.sub(r'<(style|script)[^>]*>.*?</\1>', lambda x: ' ' * len(x[0]), s, flags=re.S)):
        yield m.start(), m[0]


def plein(c):
    c = c.lower()
    if len(c) in (4, 5):
        c = '#' + ''.join(x * 2 for x in c[1:])
    return c[:7], c[7:]


def releve(chemin):
    s = open(chemin, encoding='utf-8').read()
    vus = {k: {} for k in MOTIFS}
    for pos, bloc in blocs(s):
        for k, motif in MOTIFS.items():
            for m in re.finditer(motif, bloc):
                v = (m[1] if m.groups() else m[0]).strip()
                if k == 'couleurs':
                    v = plein(v)[0]
                    if re.match(r'\s*[\w-]*\{', bloc[m.end():m.end() + 12]):
                        continue  # sélecteur #abc{…}
                if k == 'traits':
                    v = '%g' % float(v)
                i = pos + m.start()
                vus[k].setdefault(v, (s.count('\n', 0, i) + 1, re.sub(r'\s+', ' ', s[max(0, i - 50):i + 40])))
    return vus


def lire(nom):
    p = os.path.join(D, nom + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


def main(a):
    if '--activer' in a:
        n = a[a.index('--activer') + 1]
        c = lire(n)
        if not c:
            sys.exit(f'Charte inconnue : {n}')
        json.dump({'charte': n}, open(os.path.join(D, 'active.json'), 'w'))
        print('Charte adoptée :', c['nom'])
        return 0
    page = next((x for x in a if not x.startswith('-')), os.path.join(ICI, 'index.html'))
    vus = releve(page)
    if '--photo' in a:
        json.dump({'nom': 'état des lieux', **{k: sorted(v) for k, v in vus.items()}}, open(os.path.join(D, 'etat.json'), 'w'), ensure_ascii=False, indent=1)
        print('État des lieux :', ', '.join(f'{len(v)} {k}' for k, v in vus.items()))
        return 0
    active = (lire('active') or {}).get('charte')
    regle, impose = lire(active or 'etat'), lire('imposees')
    if not regle:
        sys.exit("Ni charte ni état des lieux : lance d'abord --photo")
    ecarts = []
    for k, v in vus.items():
        permis = set(regle.get(k, [])) | set(impose.get(k, []) if impose else [])
        ecarts += [(k, val, ligne, ext) for val, (ligne, ext) in v.items() if val not in permis]
    nom = regle['nom'] if active else 'état des lieux (aucune charte adoptée)'
    if not ecarts:
        print(f'Charte : conforme à « {nom} ».')
        return 0
    print(f'Charte : {len(ecarts)} écart(s) avec « {nom} ».')
    for k, val, ligne, ext in sorted(ecarts):
        print(f'  {k:9} {val:28} ligne {ligne} : …{ext}…')
    return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
