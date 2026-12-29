#!/usr/bin/env python3
"""Vérifie que le robot des données et l'appli vont ensemble, et que robot/CONNAISSANCES.md est à jour.

  python3 outils/robot.py

À chaque publication, la fiche doit porter la version en cours : c'est ce qui oblige à se demander
si la nouveauté concerne le robot. Sortie 0 : tout va. Sortie 1 : un point par ligne."""
import hashlib, os, re, sys

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lire = lambda f: open(os.path.join(ICI, f), encoding='utf-8').read()


def main():
    page, partage, robot, fiche, sw = (lire(f) for f in ('index.html', 'src/partage.js', 'robot/collecte.mjs', 'robot/CONNAISSANCES.md', 'sw.js'))
    E = []
    v = re.search(r"alpes-topo-(v\d+)", sw)[1]
    m = re.search(r'Vérifié pour la version : (v\d+)', fiche)
    if not m or m[1] != v:
        E.append(f"fiche vérifiée pour {m and m[1]}, version publiée {v} : relis la fiche, adapte le robot si besoin, puis mets la version et une ligne au journal")
    if not re.search(rf'^- {v}\b', fiche, re.M):
        E.append(f'pas de ligne « - {v} … » dans le journal de la fiche')
    f = re.search(r'FORMAT=(\d+)', partage)[1]
    if f'Format des fichiers : {f}' not in fiche:
        E.append(f'format {f} absent de la fiche')
    h = hashlib.sha256(partage.encode()).hexdigest()[:12]
    if h not in fiche:
        E.append(f'src/partage.js a changé (empreinte {h}) : augmente FORMAT si la forme des fichiers change, puis note l’empreinte dans la fiche')
    # La page l'embarque sans commentaires ni retraits, comme « allege » dans atelier/assembler.py
    code = partage
    for m, r in ((r'^[ \t]*//.*\n', ''), (r'([;{},)\]])[ \t]+// [^`\n]*$', r'\1'), (r'^[ \t]+', '')):
        code = re.sub(m, r, code, flags=re.M)
    if code.strip() not in page:
        E.append("la page n'embarque pas le src/partage.js actuel : refais-la")
    # Tout serveur appelé par l'appli doit être classé dans la fiche : copié par le robot, ou lu en direct et pourquoi
    # Les bibliothèques (Leaflet) sont mises de côté : seuls comptent les blocs écrits pour l'appli
    blocs = [b for b in re.findall(r'<script[^>]*>(.*?)</script>', page, re.S) if '"object"==typeof exports' not in b[:600] and 'Leaflet 1.' not in b[:600]]
    for hote in sorted(set(re.findall(r'https://([a-z0-9-]+(?:\.[a-z0-9-]+)+)', '\n'.join(blocs)))):
        if f'`{hote}`' not in fiche:
            E.append(f'serveur `{hote}` utilisé par la page mais absent de la fiche')
    for motif in sorted(set(re.findall(r"COPIE\.lire\([`']([a-z0-9]+[/.])", page))):
        if motif not in robot:
            E.append(f'la page lit « {motif}… » que le robot n’écrit pas')
        if motif not in fiche:
            E.append(f'« {motif}… » absent de la fiche')
    print('Robot : ' + ('d’accord avec l’appli, fiche à jour.' if not E else f'{len(E)} point(s) à régler.'))
    for e in E:
        print('  -', e)
    return 1 if E else 0


if __name__ == '__main__':
    sys.exit(main())
