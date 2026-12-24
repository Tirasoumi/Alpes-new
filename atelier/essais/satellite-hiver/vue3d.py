#!/usr/bin/env python3
"""Essai « satellite hiver » en 3D : l'image fabriquée par fabriquer.py, posée sur le relief.

  python3 atelier/essais/satellite-hiver/vue3d.py DOSSIER_2D SORTIE

DOSSIER_2D est la sortie de fabriquer.py. N'entre pas dans l'appli. Autour du massif, pour l'horizon :
l'image du 19 mars seule, à 20 m. Relief : IGN LiDAR HD et RGE ALTI en France, Terrain Tiles ailleurs.
"""
import functools, io, json, math, shutil, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_bounds as grille
from rasterio.warp import reproject, transform_bounds
from scipy.ndimage import binary_dilation, binary_erosion, gaussian_filter as flou, map_coordinates, minimum_filter
import fabriquer as F

LARGE = (284000, 5028000, 384000, 5128000)  # UTM 32 nord : 100 km de côté, à 20 m
NL = 5000
M = 20037508.342789244
HORIZON = [f"{d}/2026/3/S2B_{d.replace('/', '')}_20260319_0_L2A" for d in ("32/T/LR", "32/T/LS", "31/T/GL", "31/T/GM", "31/T/GK", "32/T/LQ")]
UTM, MERC = "EPSG:32632", "EPSG:3857"


def bornes(z, x, y):
    t = 2 * M / 2**z
    return x * t - M, M - (y + 1) * t, (x + 1) * t - M, M - y * t


def cases(z, cadre):
    o, s, e, n = transform_bounds(UTM, MERC, *cadre)
    t = 2 * M / 2**z
    return [(z, x, y) for x in range(int((o + M) // t), int((e + M) // t) + 1) for y in range(int((M - n) // t), int((M - s) // t) + 1)]


def lire(u):
    """Télécharge, en réessayant deux fois si le serveur est débordé."""
    for k in range(3):
        try:
            return urllib.request.urlopen(u, timeout=90).read()
        except OSError:
            if k == 2:
                raise
            time.sleep(5 * (k + 1))


def terrain_tiles(z, x, y):
    u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    a = np.asarray(Image.open(io.BytesIO(lire(u))).convert("RGB")).astype("f4")
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def assembler(z, X, Y, n):
    """n x n tuiles d'altitude à partir de (X, Y), avec une tuile de marge."""
    G = np.zeros(((n + 2) * 256,) * 2, "f4")
    with ThreadPoolExecutor(4) as f:
        q = [(i, j) for i in range(n + 2) for j in range(n + 2)]
        for (i, j), a in zip(q, f.map(lambda p: terrain_tiles(z, X - 1 + p[0], Y - 1 + p[1]), q)):
            G[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a
    return G


def agrandir(G, m, n):
    """Partie centrale de G (marge m) portée à n pixels."""
    k = (G.shape[0] - 2 * m)
    im = Image.fromarray(G)
    return np.asarray(im.resize((n, n), Image.BICUBIC, box=(m, m, m + k, m + k)))


def ign(z, x, y, H):
    """Altitudes de l'IGN là où elles existent, raccordées en douceur au reste."""
    n, bon, V = H.shape[0], np.zeros(H.shape, bool), H.copy()
    b = ",".join(map(str, bornes(z, x, y)))
    for couche in ("IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES"):
        u = ("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=normal&FORMAT=image/x-bil;bits=32"
             f"&LAYERS={couche}&CRS=EPSG:3857&BBOX={b}&WIDTH={n}&HEIGHT={n}")
        a = np.frombuffer(lire(u), "<f4").reshape(n, n)
        ok = (a > 1) & (a < 4900) & (np.abs(a - H) < 600) & ~bon
        V[ok] = a[ok]
        bon |= ok
        if bon.mean() > .99:
            break
    if bon.all():
        return V
    p = np.clip(flou(binary_erosion(bon, iterations=10, border_value=1).astype("f4"), 5), 0, 1) * bon
    return H + (V - H) * p


def ecrire_relief(V, f):
    """Altitude au quart de mètre, codée comme Terrarium."""
    v = np.round((V + 32768) * 4).astype("u4")
    Image.fromarray(np.stack([v >> 10, (v >> 2) & 255, (v & 3) << 6], -1).astype("u1")).save(f)


def relief(sortie):
    for z, x, y in cases(10, LARGE):
        ecrire_relief(agrandir(assembler(11, 2 * x, 2 * y, 2), 256, 512), sortie / f"r-{z}-{x}-{y}.png")
    for z, x, y in cases(13, F.CADRE):
        f = sortie / f"r-{z}-{x}-{y}.png"
        if not f.exists():
            ecrire_relief(ign(z, x, y, agrandir(assembler(13, x, y, 1), 256, 512)), f)


def lire_relief(f):
    a = np.asarray(Image.open(f)).astype("f4")
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def raccorder(V):
    """Refait chaque carré de relief pour que ses bords tombent pile sur la limite avec le voisin :
    sans cela, une marche apparaît entre deux carrés dans les pentes raides."""
    pris = {-1: (slice(0, 1), slice(-1, None)), 0: (slice(1, -1), slice(None)), 1: (slice(-1, None), slice(0, 1))}
    S = {}
    for nom, H in V.items():
        _, z, x, y = nom.split("-")
        B = np.pad(H, 1, "edge")
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                W = V.get(f"r-{z}-{int(x) + dx}-{int(y) + dy}")
                if W is not None and (dx or dy):
                    B[pris[dy][0], pris[dx][0]] = W[pris[dy][1], pris[dx][1]]
        p = np.linspace(.5, H.shape[0] + .5, H.shape[0])
        S[nom] = map_coordinates(B, np.meshgrid(p, p, indexing="ij"), order=1)
    return S


def horizon():
    """L'image du 19 mars à 20 m sur 100 km, même traitement que le massif."""
    g = grille(*LARGE, NL, NL)
    B = np.zeros((3, NL, NL), "f4")
    for im in HORIZON:
        for k, b in enumerate(("B04", "B03", "B02")):
            with rasterio.open(f"/vsicurl/{F.ARCHIVE}{im}/{b}.tif") as d:
                a = d.read(1, out_shape=(5490, 5490))
                t = np.zeros((NL, NL), "f4")
                reproject(a.astype("f4"), t, src_transform=grille(*d.bounds, 5490, 5490), src_crs=d.crs, src_nodata=0,
                          dst_transform=g, dst_crs=UTM, resampling=Resampling.bilinear)
            B[k] = np.where(B[k] > 0, B[k], t)
    R = B.transpose(1, 2, 0) * 1e-4
    A = np.zeros((NL, NL), "f4")
    q = cases(11, LARGE)
    x0, y0 = min(c[1] for c in q), min(c[2] for c in q)
    n = max(max(c[1] for c in q) - x0, max(c[2] for c in q) - y0) + 1
    t = 2 * M / 2**11
    reproject(assembler(11, x0, y0, n), A, src_transform=rasterio.transform.from_origin((x0 - 1) * t - M, M - (y0 - 1) * t, t / 256, t / 256),
              src_crs=MERC, dst_transform=g, dst_crs=UTM, resampling=Resampling.cubic)
    _, az, el, garde = F.IMAGES["ombres"]
    O = np.clip(F.ombres(R * F.lumiere(A / 2, az, el), garde), 0, 1)  # A / 2 : les pentes sont comptées pour des pixels de 10 m
    return (O * 255 + .5).astype("u1"), R.max(-1) > 0


def image(d):
    """Recolle les tuiles de la page 2D."""
    I = np.zeros((F.H, F.L, 3), "u1")
    for y in range(0, F.H, 1024):
        for x in range(0, F.L, 1024):
            t = np.asarray(Image.open(d / f"mix-0-{x // 1024}-{y // 1024}.jpg"))[:F.H - y, :F.L - x]
            I[y:y + 1024, x:x + 1024] = t
    return I


def poser(T, src, cadre, c, plume):
    """Pose une image UTM sur la tuile T, bord adouci sur `plume` pixels de la source."""
    n = T.shape[0]
    b = bornes(*c)
    o, s, e, h = transform_bounds(MERC, UTM, *b)
    p = (cadre[2] - cadre[0]) / src.shape[1]
    m = 8 + plume
    i0, i1 = max(0, int((o - cadre[0]) / p) - m), min(src.shape[1], int((e - cadre[0]) / p) + m)
    j0, j1 = max(0, int((cadre[3] - h) / p) - m), min(src.shape[0], int((cadre[3] - s) / p) + m)
    if i1 - i0 < 2 or j1 - j0 < 2:
        return False
    a = src[j0:j1, i0:i1].astype("f4")
    X, Y = np.arange(i0, i1) + .5, np.arange(j0, j1) + .5
    bord = np.minimum(np.minimum(X, src.shape[1] - X)[None], np.minimum(Y, src.shape[0] - Y)[:, None])
    a = np.dstack([a[..., :3], np.clip(bord / max(plume, .5), 0, 1) * 255 * (a[..., 3] / 255 if a.shape[2] > 3 else 1)])
    fin = p > (b[2] - b[0]) * .696 / n
    D = np.zeros((4, n, n), "f4")
    reproject(a.transpose(2, 0, 1), D, src_transform=rasterio.transform.from_origin(cadre[0] + i0 * p, cadre[3] - j0 * p, p, p), src_crs=UTM,
              dst_transform=grille(*b, n, n), dst_crs=MERC, resampling=Resampling.cubic if fin else Resampling.average)
    w = np.clip(D[3:] / 255, 0, 1).transpose(1, 2, 0)
    T[:] = T * (1 - w) + np.clip(D[:3].transpose(1, 2, 0), 0, 255) * w
    return w.any()


def habiller(d, sortie):
    loin, ok = horizon()
    loin = np.dstack([loin, (ok * 255).astype("u1")])
    pres = image(d)
    S = {}
    for i, j in F.SECTEURS.values():
        a = np.zeros((4096, 4096, 3), "u1")
        for y in range(4):
            for x in range(4):
                a[y * 1024:(y + 1) * 1024, x * 1024:(x + 1) * 1024] = np.asarray(Image.open(d / f"mixnet-3-{i * 4 + x}-{j * 4 + y}.jpg"))
        o, h = F.CADRE[0] + i * 5120, F.CADRE[3] - j * 5120
        S[o, h - 5120, o + 5120, h] = a

    def une(c):
        T = np.full((1024, 1024, 3), (219, 231, 239), "f4")
        poser(T, loin, LARGE, c, 60)
        poser(T, pres, F.CADRE, c, 40)
        for q, a in S.items():
            poser(T, a, q, c, 0)
        T = 255 * np.clip(T / 255, 0, 1) ** .8  # en 3D on regarde surtout des versants à l'ombre : un peu plus de clarté
        Image.fromarray(np.clip(T + .5, 0, 255).astype("u1")).save(sortie / f"i-{c[0]}-{c[1]}-{c[2]}.jpg", quality=84)

    q = {c for z in (8, 9, 10, 11) for c in cases(z, LARGE)} | set(cases(12, F.CADRE))
    for s in S:  # marge de 5 m : pas de tuile pour un simple bord
        q |= {c for z in (13, 14) for c in cases(z, (s[0] + 5, s[1] + 5, s[2] - 5, s[3] - 5))}
    with ThreadPoolExecutor(4) as f:
        list(f.map(une, sorted(q)))


# Vu de très près : tuiles de niveau 15, image à 40 cm et relief à 1,7 m, sur tout le versant français du massif
RANGS = {61: (16, 23), 62: (16, 23), 63: (16, 23), 64: (15, 23), 65: (15, 23), 66: (15, 23), 67: (15, 23), 68: (12, 22), 69: (12, 22), 70: (12, 22),
         71: (8, 21), 72: (8, 21), 73: (8, 21), 74: (3, 20), 75: (2, 19), 76: (2, 17), 77: (2, 16), 78: (2, 15), 79: (2, 9), 80: (2, 9)}
FACES = [(15, 17000 + x, 11600 + y) for y, (a, b) in RANGS.items() for x in range(a, b + 1)]


UNE = threading.Lock()  # une demande à la fois à l'IGN


def wms(c, n, marge, couche, suite):
    o, s, e, h = bornes(*c)
    m = (e - o) * marge / n
    n += 2 * marge
    with UNE:
        return lire("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&CRS=EPSG:3857"
                    f"&LAYERS={couche}&{suite}&BBOX={o - m},{s - m},{e + m},{h + m}&WIDTH={n}&HEIGHT={n}")


def face(c, O, part, sortie):
    """De près, le dessin vient de la photo et du relief de l'IGN ; le satellite garde la quantité de neige et la lumière d'ensemble.
    La neige est rangée d'abord où la photo en montre, dans les creux et là où c'est moins raide : une règle, pas une mesure."""
    N, G = 2048, 256
    n = N + 2 * G
    p = 2 * M / 2**15 / N * .696  # mètres par pixel
    P = np.asarray(Image.open(io.BytesIO(wms(c, N, G, "ORTHOIMAGERY.ORTHOPHOTOS", "STYLES=&FORMAT=image/jpeg"))).convert("RGB")).astype("f4") / 255
    Z = np.frombuffer(wms(c, N // 2, G // 2, "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", "STYLES=normal&FORMAT=image/x-bil;bits=32"), "<f4").reshape(n // 2, n // 2)
    trou = (Z < 1) | (Z > 4900)
    vide = np.asarray(Image.fromarray(P.min(-1)).resize((n // 2, n // 2), Image.BOX)) > .995
    vide = minimum_filter(vide, 41)  # blanc parfait sur 30 m : pas de photo
    if trou.mean() > .9 or vide.mean() > .9:
        return print(c, "pas de mesure fine ici, tuile laissée de côté")
    if trou.any():  # au-delà de la frontière : relief moins fin, raccordé en douceur
        A = assembler(13, c[1] >> 2, c[2] >> 2, 1)
        u, w = ((c[k] % 4 + (np.arange(n // 2) + .5 - G // 2) / (N // 2)) * 64 + 256 - .5 for k in (1, 2))
        A = map_coordinates(A, np.meshgrid(w, u, indexing="ij"), order=1)
        f = np.clip(flou(binary_erosion(~trou, iterations=40, border_value=1).astype("f4"), 15), 0, 1) * ~trou
        Z = np.where(trou, A, A + (Z - A) * f).astype("f4")
    Z = flou(Z, .7)
    ecrire_relief(np.asarray(Image.fromarray(Z).resize((512, 512), Image.BOX, box=(G // 2, G // 2, G // 2 + N // 2, G // 2 + N // 2))), sortie / "r-{}-{}-{}.png".format(*c))
    gd = lambda a: np.asarray(Image.fromarray(a.astype("f4")).resize((n, n), Image.BICUBIC))
    lg = lambda a, r: F.large(a.astype("f4"), r / p)  # flou de r mètres
    gy, gx = np.gradient(Z, 2 * p)
    raide = gd(np.degrees(np.arctan(np.hypot(flou(gx, 1.5), flou(gy, 1.5)))))
    creux = gd(np.clip((flou(Z, 12 / (2 * p)) - Z) / 5, -1, 1))
    az, el = math.radians(F.IMAGES["ombres"][1]), math.radians(50)
    jour = gd(np.maximum((math.sin(el) - gx * math.cos(el) * math.sin(az) + gy * math.cos(el) * math.cos(az)) / np.sqrt(1 + gx * gx + gy * gy), 0) + .45)

    def sat(a):
        a = a.astype("f4").reshape(F.H, F.L, -1).transpose(2, 0, 1) / 255
        D = np.zeros((a.shape[0], n, n), "f4")
        o, s, e, h = bornes(*c)
        m = (e - o) * G / N
        reproject(a, D, src_transform=grille(*F.CADRE, F.L, F.H), src_crs=UTM, dst_transform=grille(o - m, s - m, e + m, h + m, n, n), dst_crs=MERC, resampling=Resampling.cubic)
        return np.squeeze(D.transpose(1, 2, 0))

    q = np.clip(sat(part), .003, .997) * (1 - .6 * F.pente(48, 66, raide))  # le très raide garde peu de neige : règle générale, pas une mesure
    Y = F.clarte(P)
    gris = P.max(-1) - P.min(-1)
    neige = F.pente(.72, .92, Y) * (1 - F.pente(.08, .16, gris))
    v = 1.6 * neige + .9 * (Y - lg(Y, 25)) / .15 + (48 - np.clip(raide, 25, 75)) / 14 + 1.5 * creux
    d = v - lg(v, 35)
    al = 1 / (1 + np.exp(-(d / np.sqrt(lg(d * d, 45) + .08) + .59 * np.log(q / (1 - q))) / .28)) * F.pente(.02, .08, q)
    plein = F.pente(.8, .97, q) * (1 - F.pente(45, 58, raide))  # neige continue, sauf dans le très raide
    al = flou(al + (1 - al) * plein, .8)
    dessin = np.clip(jour / lg(jour, 40), .5, 1.4)
    roche = (.03 + .5 * np.minimum(Y, .8)) * np.clip(Y / (lg(Y, 8) + .02), .5, 1.3)
    b = al * .9 * dessin ** .7 + (1 - al) * roche * dessin ** .4
    lum = sat(O)
    l = np.maximum(F.clarte(lum), .02)
    bas = lg(b, 30)
    k = b / np.maximum(bas, .04)
    k = np.where(k > 1, 1 + np.tanh((k - 1) / .9) * .9, k)
    coul = np.dstack([lg(lum[..., i] / l, 12) for i in range(3)])
    teinte = 1 + (np.clip(P / np.maximum(Y, .05)[..., None], .75, 1.3) - 1) * (.6 * (1 - al))[..., None]
    T = np.clip((lg(l, 18) * k)[..., None] * coul * teinte, 0, 1)
    if vide.any() or trou.any():  # là où il manque la photo ou le relief fin, l'image du satellite reste
        g = np.clip(lg(gd(~binary_dilation(vide | trou, iterations=30)), 12), 0, 1)[..., None]
        T = T * g + np.clip(lum, 0, 1) * (1 - g)
    T = T[G:-G, G:-G] ** .8
    im = Image.fromarray((T * 255 + .5).astype("u1"))
    im.save(sortie / "i-{}-{}-{}.jpg".format(*c), quality=84)
    return im


def faces(neige, sortie):
    D = np.load(neige)
    O, part = D["O"], D["part"]

    def une(c):
        nom = "{}-{}-{}".format(*c)
        if not ((sortie / f"i-{nom}.jpg").exists() and (sortie / f"r-{nom}.png").exists()):
            face(c, O, part, sortie)

    with ThreadPoolExecutor(3) as f:
        list(f.map(une, FACES))


def emballer(t, sortie):
    """Regroupe les tuiles par quatre et leur donne un nom court : la page ne peut pas dépasser 512 fichiers.
    Une tuile qui manque dans un groupe est remplie par la tuile plus large qui la contient."""
    a = sortie / "a"
    shutil.rmtree(a, ignore_errors=True)
    a.mkdir(parents=True)
    P = {f.stem: f for f in t.iterdir()}

    @functools.lru_cache(maxsize=60)
    def ouvrir(nom):
        return Image.fromarray(lire_relief(P[nom])) if nom[0] == "r" else Image.open(P[nom]).convert("RGB")

    def morceau(k, z, x, y, n):
        f = 1
        while f"{k}-{z}-{x // f}-{y // f}" not in P:
            z, f = z - 1, f * 2
        im = ouvrir(f"{k}-{z}-{x // f}-{y // f}")
        s = im.width / f
        o = (x % f * s, y % f * s)
        return im.resize((n, n), Image.LANCZOS if s > n else Image.BICUBIC, box=(*o, o[0] + s, o[1] + s))

    def groupe(k, z, x, y, n):
        """La tuile z/x/y en 2n pixels, faite des quatre tuiles du niveau suivant."""
        G = Image.new("F" if k == "r" else "RGB", (2 * n, 2 * n))
        for i in (0, 1):
            for j in (0, 1):
                e = [f"i-15-{4 * x + 2 * i + u}-{4 * y + 2 * j + w}" for w in (0, 1) for u in (0, 1)] if (k, z) == ("i", 13) else []
                m = morceau(k, z + 1, 2 * x + i, 2 * y + j, n)
                for q, nom in enumerate(e):  # le dessin le plus fin l'emporte
                    if nom in P:
                        m.paste(ouvrir(nom).resize((n // 2, n // 2), Image.LANCZOS), (q % 2 * n // 2, q // 2 * n // 2))
                G.paste(m, (i * n, j * n))
        return G

    parents = lambda k, z: {tuple(int(v) >> 1 for v in q.split("-")[2:]) for q in P if q.startswith(f"{k}-{z}-")}
    I = {q: ouvrir(q) for q in P if q[:4] in ("i-8-", "i-9-", "i-12")} | {f"i-10-{x}-{y}": groupe("i", 10, x, y, 1024) for x, y in parents("i", 11)}
    I |= {f"i-13-{x}-{y}": groupe("i", 13, x, y, 1024) for x, y in parents("i", 14) | {(x >> 1, y >> 1) for x, y in parents("i", 15)}}
    R = {q: lire_relief(P[q]) for q in P if q.startswith("r-10")}
    R |= {f"r-{z}-{x}-{y}": np.asarray(groupe("r", z, x, y, 512)) for z in (12, 14) for x, y in parents("r", z + 1)}
    noms = {}
    for q in sorted(I) + sorted(q for q in P if q.startswith("i-15")) + sorted(R):
        noms[q] = f"a/{len(noms):03d}." + ("png" if q[0] == "r" else "jpg")
        if q in I:
            I[q].save(sortie / noms[q], quality=84)
        elif q in P and q[0] == "i":
            shutil.copy(P[q], sortie / noms[q])
    for q, H in raccorder(R).items():
        ecrire_relief(H, sortie / noms[q])
    (sortie / "tuiles.json").write_text(json.dumps(noms))


def main(d, sortie):
    t = sortie / "tuiles"  # atelier : la page ne se sert que du dossier « a »
    t.mkdir(parents=True, exist_ok=True)
    relief(t)
    habiller(d / "img", t)
    faces(d / "neige.npz", t)
    emballer(t, sortie)
    shutil.copy(F.ICI / "vue3d.html", sortie / "index.html")
    for p in ("maplibre-gl.js", "maplibre-gl.css", "red-hat-display.woff2", "red-hat-text.woff2"):
        shutil.copy(F.RACINE / p, sortie)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
