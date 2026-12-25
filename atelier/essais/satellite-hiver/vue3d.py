#!/usr/bin/env python3
"""Essai « satellite hiver » en 3D : l'image fabriquée par fabriquer.py, posée sur le relief.

  python3 atelier/essais/satellite-hiver/vue3d.py DOSSIER_2D SORTIE

DOSSIER_2D est la sortie de fabriquer.py. N'entre pas dans l'appli. Autour du massif, pour l'horizon :
l'image du 19 mars seule, à 20 m. Relief : IGN LiDAR HD et RGE ALTI en France, Copernicus GLO-30 ailleurs.
"""
import functools, http.client, io, json, math, shutil, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from PIL import Image, ImageChops
from rasterio.enums import Resampling
from rasterio.transform import from_bounds as grille
from rasterio.warp import reproject, transform_bounds
from rasterio.merge import merge
from scipy.ndimage import binary_dilation, binary_erosion, binary_opening, distance_transform_edt, gaussian_filter as flou, map_coordinates, minimum_filter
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
        except (OSError, http.client.HTTPException):
            if k == 2:
                raise
            time.sleep(5 * (k + 1))


@functools.lru_cache(maxsize=1)
def copernicus():
    """Copernicus GLO-30 sur toute la vue : le relief de base, un point tous les 30 m, seul disponible hors de France."""
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
        D = [rasterio.open(f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif")
             for n in (f"Copernicus_DSM_COG_10_N{b}_00_E{a:03d}_00_DEM" for a in (5, 6, 7, 8) for b in (45, 46))]
        a, t = merge(D, bounds=(5.7, 45.2, 8.3, 46.5))
    return a[0].astype("f4"), t


def base(b, n, m):
    """Relief de base sur le cadre b (Web Mercator), n x m pixels."""
    A, t = copernicus()
    H = np.zeros((m, n), "f4")
    reproject(A, H, src_transform=t, src_crs="EPSG:4326", dst_transform=grille(*b, n, m), dst_crs=MERC, resampling=Resampling.cubic, num_threads=4)
    return H


LIDAR, ALTI = "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES"
UNE = threading.Lock()  # une demande à la fois à l'IGN


def wms(c, n, marge, couche, suite):
    o, s, e, h = bornes(*c)
    m = (e - o) * marge / n
    n += 2 * marge
    with UNE:
        return lire("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&CRS=EPSG:3857"
                    f"&LAYERS={couche}&{suite}&BBOX={o - m},{s - m},{e + m},{h + m}&WIDTH={n}&HEIGHT={n}")


def altitudes(c, n, couche):
    return np.frombuffer(wms(c, n, 0, couche, "STYLES=normal&FORMAT=image/x-bil;bits=32"), "<f4").reshape(n, n)


def ecart_etendu(D, ok, p):
    """L'écart entre mesure fine et relief de base, connu sur `ok`, prolongé au-delà en s'effaçant sur 300 m :
    au bord des mesures il n'y a plus ni marche ni mur."""
    E = np.zeros(D.shape, "f4")
    for s in (32, 16, 8, 4, 2, 1):
        w = flou(ok.astype("f4"), s)
        E += (flou(D * ok, s) / np.maximum(w, 1e-3) - E) * np.clip(w * 3, 0, 1)
    return np.where(ok, D, E) * np.exp(-distance_transform_edt(~ok) * p / 300)


def ecrire_relief(V, f, **o):
    """Altitude au quart de mètre, codée comme Terrarium."""
    v = np.round((V + 32768) * 4).astype("u4")
    Image.fromarray(np.stack([v >> 10, (v >> 2) & 255, (v & 3) << 6], -1).astype("u1")).save(f, **o)


def relief(sortie):
    for c in cases(10, LARGE):
        ecrire_relief(base(bornes(*c), 512, 512), sortie / "r-{}-{}-{}.png".format(*c))
    q = cases(13, F.CADRE)
    x0, y0 = min(c[1] for c in q), min(c[2] for c in q)
    X, Y = max(c[1] for c in q) + 1 - x0, max(c[2] for c in q) + 1 - y0
    b, h = bornes(13, x0, y0 + Y - 1), bornes(13, x0 + X - 1, y0)
    H = base((b[0], b[1], h[2], h[3]), X * 512, Y * 512)
    V, ok = H.copy(), np.zeros(H.shape, bool)
    for c in q:
        s = np.s_[(c[2] - y0) * 512:(c[2] - y0 + 1) * 512, (c[1] - x0) * 512:(c[1] - x0 + 1) * 512]
        for couche in (LIDAR, ALTI):
            a = altitudes(c, 512, couche)
            bon = (a > 1) & (a < 4900) & (np.abs(a - H[s]) < 600) & ~ok[s]
            bon = binary_erosion(bon, iterations=2, border_value=1)
            if couche == ALTI:  # hors de France cette couche est remplie par de faux plans : on ne la croit que près du relief de base
                e = np.where(bon, a - H[s], 0)
                bon &= (np.abs(e) < 150) & (np.abs(flou(e, 10) / np.maximum(flou(bon.astype("f4"), 10), .01)) < 35)
                bon = binary_opening(bon, iterations=5)
            V[s] = np.where(bon, a, V[s])
            ok[s] |= bon
            if ok[s].mean() > .99:
                break
    E = ecart_etendu(V - H, ok, 13.3 / 2 * .7 * 2)
    V = H + E
    for _, x, y in q:
        ecrire_relief(V[(y - y0) * 512:(y - y0 + 1) * 512, (x - x0) * 512:(x - x0 + 1) * 512], sortie / f"r-13-{x}-{y}.png")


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
    C, t = copernicus()
    reproject(C, A, src_transform=t, src_crs="EPSG:4326", dst_transform=g, dst_crs=UTM, resampling=Resampling.cubic)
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


# Vu de très près : tuiles de niveau 15, image à 20 cm et relief à 1,7 m, partout où l'IGN a photographié les hauts sommets
RANGS = {61: (16, 23), 62: (16, 23), 63: (16, 23), 64: (15, 23), 65: (15, 23), 66: (15, 23), 67: (15, 23), 68: (12, 23), 69: (12, 23), 70: (12, 23),
         71: (8, 23), 72: (8, 23), 73: (8, 23), 74: (3, 21), 75: (2, 21), 76: (2, 19), 77: (2, 17), 78: (2, 16), 79: (2, 14), 80: (2, 9), 81: (6, 9)}
X0, Y0, NX, NY = 17001, 11660, 24, 23  # les tuiles ci-dessus et une rangée de marge
FACES = [(15, 17000 + x, 11600 + y) for y, (a, b) in RANGS.items() for x in range(a, b + 1)]


def mesures(f):
    """Tout le relief LiDAR de la zone d'un seul tenant, à 83 cm, prolongé sans marche par le relief de base."""
    K = 1024
    V = np.lib.format.open_memmap(f, "w+", "f4", (NY * K, NX * K))
    voisines = {(x + i, y + j) for _, x, y in FACES for i in (-1, 0, 1) for j in (-1, 0, 1)}

    def une(q):
        a = altitudes((15, *q), K, LIDAR)
        V[(q[1] - Y0) * K:(q[1] - Y0 + 1) * K, (q[0] - X0) * K:(q[0] - X0 + 1) * K] = np.where((a > 1) & (a < 4900), a, 0)

    with ThreadPoolExecutor(3) as e:
        list(e.map(une, sorted(voisines)))
    prolonger(V)


def prolonger(V):
    h, l = V.shape
    # le serveur mélange le bord des mesures avec du vide : ces 3 m donneraient des trous de plusieurs centaines de mètres
    V[~binary_erosion(V > 0, iterations=4, border_value=1)] = 0
    b, c = bornes(15, X0, Y0 + NY - 1), bornes(15, X0 + NX - 1, Y0)
    r = 8  # les écarts se calculent à 6,6 m
    H = base((b[0], b[1], c[2], c[3]), l // r, h // r)
    B = V.reshape(h // r, r, l // r, r)
    bon = (B > 0).all((1, 3))
    # les mesures s'effacent sur leurs 20 derniers mètres
    w = np.clip(flou((distance_transform_edt(bon) * 6.6 > 13).astype("f4"), 1), 0, 1) * bon
    E = ecart_etendu(np.where(bon, B.mean((1, 3)) - H, 0), bon, 6.6)
    A = H + E
    u = (np.arange(l) + .5) / r - .5
    for j in range(0, h, 1024):
        m = np.meshgrid((np.arange(j, j + 1024) + .5) / r - .5, u, indexing="ij")
        a, p = (map_coordinates(q, m, order=1, mode="nearest") for q in (A, w))
        z = V[j:j + 1024]
        V[j:j + 1024] = np.where(z > 0, a + (z - a) * p, a)
    V.flush()


def face(c, O, part, V, sortie):
    """De près, tout le dessin est celui de la photo IGN : rocher, neige et glace y restent à leur place.
    Le satellite donne la lumière d'ensemble et la quantité de neige. Quand il en voit plus que la photo, le complément est posé
    dans les creux et là où c'est moins raide, le rocher restant visible au travers : une règle, pas une mesure."""
    N, G = 4096, 448  # le serveur donne au plus 5000 pixels
    n, r = N + 2 * G, 4  # r : 20 cm pour l'image, 83 cm pour le relief et les flous larges
    p = 2 * M / 2**15 / N * .696  # mètres par pixel
    P = np.asarray(Image.open(io.BytesIO(wms(c, N, G, "ORTHOIMAGERY.ORTHOPHOTOS", "STYLES=&FORMAT=image/jpeg"))).convert("RGB")).astype("f4") / 255
    pt = lambda a: np.asarray(Image.fromarray(a.astype("f4")).resize((n // r, n // r), Image.BOX))
    gd = lambda a: np.asarray(Image.fromarray(a.astype("f4")).resize((n, n), Image.BICUBIC))
    fl = lambda a, m: flou(a, m / (r * p))  # flou de m mètres, sur une image réduite
    vide = minimum_filter(pt(P.min(-1)) > .995, 25)  # blanc parfait sur 20 m : pas de photo
    if vide.mean() > .97:
        return print(c, "pas de photo ici, tuile laissée de côté")
    g = G // r
    i, j = (c[1] - X0) * (N // r) - g, (c[2] - Y0) * (N // r) - g
    Z = flou(np.array(V[j:j + n // r, i:i + n // r]), .7)
    ecrire_relief(np.asarray(Image.fromarray(Z).resize((512, 512), Image.BOX, box=(g, g, n // r - g, n // r - g))), sortie / "r-{}-{}-{}.png".format(*c))
    gy, gx = np.gradient(Z, r * p)
    raide = np.degrees(np.arctan(np.hypot(flou(gx, 1.5), flou(gy, 1.5))))
    creux = np.clip((fl(Z, 12) - Z) / 5, -1, 1)
    az, el = math.radians(F.IMAGES["ombres"][1]), math.radians(50)
    gy, gx = np.gradient(fl(Z, 8), r * p)  # ombrage des grandes formes seulement : les glaciers ont bougé entre la mesure et la photo
    jour = np.maximum((math.sin(el) - gx * math.cos(el) * math.sin(az) + gy * math.cos(el) * math.cos(az)) / np.sqrt(1 + gx * gx + gy * gy), 0) + .45
    relief = np.clip(jour / fl(jour, 40), .6, 1.35)

    def sat(a):
        a = a.astype("f4").reshape(F.H, F.L, -1).transpose(2, 0, 1) / 255
        D = np.zeros((a.shape[0], n // r, n // r), "f4")
        o, s, e, h = bornes(*c)
        m = (e - o) * G / N
        reproject(a, D, src_transform=grille(*F.CADRE, F.L, F.H), src_crs=UTM, dst_transform=grille(o - m, s - m, e + m, h + m, n // r, n // r), dst_crs=MERC, resampling=Resampling.cubic)
        return np.squeeze(D.transpose(1, 2, 0))

    Y = F.clarte(P)
    # neige et glace de la photo : claires, ou bleutées quand elles sont à l'ombre
    neige = F.pente(.58, .78, Y + 1.5 * np.clip(P[..., 2] - P[..., 0], -.1, .25))
    y, s = pt(Y), pt(neige)
    q = np.clip(sat(part), .003, .997) * (1 - .6 * F.pente(48, 66, raide))
    manque = np.clip((q - fl(s, 20)) / (1.02 - fl(s, 20)), .003, .997)
    v = .9 * (y - fl(y, 25)) / .15 + (48 - np.clip(raide, 25, 75)) / 14 + 1.5 * creux
    d = v - fl(v, 35)
    d = d / np.sqrt(fl(d * d, 45) + .08) + .59 * np.log(manque / (1 - manque))
    fin = np.clip((Y - gd(flou(y, 2))) / .1, -1.5, 1.5)  # les bosses claires du rocher percent ou retiennent la neige comme sur la photo
    ajout = .88 / (1 + np.exp(-(gd(d) + .7 * fin) / .25)) * gd(F.pente(.02, .08, q) * (1 - .55 * F.pente(50, 66, raide)))
    al = 1 - (1 - neige) * (1 - ajout)
    grain = np.clip(Y / np.maximum(gd(fl(y * s, 12) / np.maximum(fl(s, 12), .02)), .15), .55, 1.2)  # le modelé de la neige sur la photo
    blanc = .9 * (1 + (grain - 1) * neige) * gd(relief ** .5)
    roche = (.05 + .5 * np.minimum(Y, .8)) * np.clip(Y / (gd(fl(y, 8)) + .02), .45, 1.5) * gd(relief ** .4)
    b = al * blanc + (1 - al) * roche
    lum = np.clip(sat(O), 0, 1)
    l = np.maximum(F.clarte(lum), .02)
    k = b / np.maximum(gd(fl(pt(b), 40)), .04)
    k = np.where(k > 1, 1 + np.tanh((k - 1) / .9) * .9, k) * gd(fl(l, 40))
    trou = gd(np.clip(fl((~binary_dilation(vide, iterations=20)).astype("f4"), 8), 0, 1)) if vide.any() else None
    T = np.zeros((N, N, 3), "u1")
    ici = np.s_[G:-G, G:-G]
    for i in range(3):
        teinte = 1 + (np.clip(P[..., i][ici] / np.maximum(Y[ici], .05), .75, 1.3) - 1) * .8 * (1 - al[ici])
        t = k[ici] * gd(fl(lum[..., i] / l, 12))[ici] * teinte
        if trou is not None:  # sans photo, l'image du satellite reste
            t = t * trou[ici] + gd(lum[..., i])[ici] * (1 - trou[ici])
        T[..., i] = np.clip(t, 0, 1) ** .8 * 255 + .5
    Image.fromarray(T).save(sortie / "i-{}-{}-{}.jpg".format(*c), quality=90)


def faces(neige, V, sortie):
    D = np.load(neige)
    O, part = D["O"], D["part"]

    def une(c):
        nom = "{}-{}-{}".format(*c)
        if not ((sortie / f"i-{nom}.jpg").exists() and (sortie / f"r-{nom}.png").exists()):
            face(c, O, part, V, sortie)

    with ThreadPoolExecutor(3) as f:
        list(f.map(une, FACES))


def sans_violet(im):
    """Les ombres profondes des photos tirent sur le violet : le vert y remonte à la moyenne du rouge et du bleu."""
    r, v, b = im.convert("RGB").split()
    return Image.merge("RGB", (r, ImageChops.lighter(v, Image.blend(r, b, .5)), b))


def emballer(t, sortie):
    """Range les tuiles par paquets : des images mises bout à bout dans un même fichier, car la page ne peut pas dépasser 512 fichiers ni 256 Mo.
    tuiles.json dit où se trouve chacune : fichier, début, longueur. Une tuile qui manque dans un groupe est remplie par la plus large qui la contient."""
    a = sortie / "b"
    shutil.rmtree(a, ignore_errors=True)
    a.mkdir(parents=True)
    P = {f.stem: f for f in t.iterdir()}

    @functools.lru_cache(maxsize=60)
    def ouvrir(nom):
        if nom[0] == "r":
            return Image.fromarray(lire_relief(P[nom]))
        im = Image.open(P[nom])
        im.draft("RGB", (1024, 1024))  # réduit dès la lecture
        return sans_violet(im) if nom.startswith("i-15") else im.convert("RGB")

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
    noms, L = {}, {}

    def octets(im, q=50):
        f = io.BytesIO()
        im.save(f, "AVIF", quality=q, speed=7, max_threads=1)
        return f.getvalue()

    def ajouter(cle, nom, o, ext):
        L.setdefault((cle, ext), []).append((nom, o))

    for q in sorted(I):
        z, x, y = map(int, q.split("-")[1:])
        k = z > 10  # vues larges : un fichier chacune ; ensuite par quatre
        ajouter((z, x >> k, y >> k), q, octets(I[q]), "avif")
    for q, H in raccorder(R).items():
        z, x, y = map(int, q.split("-")[1:])
        f = io.BytesIO()
        ecrire_relief(H, f, format="WEBP", lossless=True, quality=60)
        k = z == 12
        ajouter((z, x >> k, y >> k), q, f.getvalue(), "webp")

    def decouper(q):
        """Une tuile fine : quatre morceaux à 40 cm et seize à 20 cm."""
        im = sans_violet(Image.open(P[q]))
        x, y = map(int, q.split("-")[2:])
        d = im.resize((2048, 2048), Image.LANCZOS)
        S = []
        for z, m, f, qual in ((16, d, 2, 42), (17, im, 4, 36)):
            for j in range(f):
                for i in range(f):
                    S.append((z, x, y, f"i-{z}-{x * f + i}-{y * f + j}", octets(m.crop((i * 1024, j * 1024, i * 1024 + 1024, j * 1024 + 1024)), qual)))
        return S

    with ThreadPoolExecutor(4) as e:
        for S in e.map(decouper, sorted(q for q in P if q.startswith("i-15"))):
            for z, x, y, nom, o in S:
                ajouter((16, x >> 1, y >> 1) if z == 16 else (17, x, y), nom, o, "avif")
    for n, ((cle, ext), S) in enumerate(L.items()):
        f, d = f"b/{n:03d}.{ext}", 0
        with open(sortie / f, "wb") as g:
            for nom, o in S:
                g.write(o)
                noms[nom] = [f, d, len(o)]
                d += len(o)
    (sortie / "tuiles.json").write_text(json.dumps(noms, separators=(",", ":")))


def main(d, sortie):
    t = sortie / "tuiles"  # atelier : la page ne se sert que du dossier « b »
    t.mkdir(parents=True, exist_ok=True)
    relief(t)
    habiller(d / "img", t)
    if not (sortie / "lidar.npy").exists():
        mesures(sortie / "lidar.npy")
    faces(d / "neige.npz", np.load(sortie / "lidar.npy", mmap_mode="r"), t)
    emballer(t, sortie)
    shutil.copy(F.ICI / "vue3d.html", sortie / "index.html")
    for p in ("maplibre-gl.js", "maplibre-gl.css", "red-hat-display.woff2", "red-hat-text.woff2"):
        shutil.copy(F.RACINE / p, sortie)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
