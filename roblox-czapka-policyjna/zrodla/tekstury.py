"""Liczy tekstury czapki: kolor, normal (OpenGL) i roughness. python tekstury.py <warstwy> <wyjscie> [ao.png]"""
import sys, os, math
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uklad as U

WAR, WYJ = sys.argv[1:3]
AO = sys.argv[3] if len(sys.argv) > 3 else None
rng = np.random.default_rng(11)
T = U.T
kolor = np.zeros((T, T, 3)); szor = np.full((T, T), .95)
norm = np.zeros((T, T, 3)); norm[..., 2] = 1


def lin(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


def szum(h, w, s):
    n = nd.gaussian_filter(rng.standard_normal((h, w)), s, mode='wrap'); return n / n.std()


def wstaw(pole, k, hgt, r, sila):
    x, y, w, h = U.POLA[pole]
    dy, dx = np.gradient(hgt * sila)
    n = np.dstack([-dx, dy, np.ones_like(dx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    kolor[y:y + h, x:x + w] = np.clip(k, 0, 1); norm[y:y + h, x:x + w] = n; szor[y:y + h, x:x + w] = r


# ── dzianina w prążki ──────────────────────────────────────────────────────
CIEMNY, BAZA, JASNY = lin('#121826'), lin('#2b3448'), lin('#5c6579')
SZ = 1024
wlos = nd.gaussian_filter(rng.standard_normal((SZ, SZ)), (15, .75), mode='wrap'); wlos /= wlos.std()       # włókna wzdłuż prążka
wlos2 = nd.gaussian_filter(rng.standard_normal((SZ, SZ)), (46, 1.6), mode='wrap'); wlos2 /= wlos2.std()
mech = nd.gaussian_filter(rng.standard_normal((SZ, SZ)), .9, mode='wrap'); mech /= mech.std()
plamy = nd.gaussian_filter(rng.standard_normal((SZ, SZ)), 34, mode='wrap'); plamy /= plamy.std()
LOS = rng.random((3, 4096))


def dzianina(f, s, px):
    """f – numer prążka (część ułamkowa = miejsce w prążku), s – położenie wzdłuż prążka [stud], px – px na prążek"""
    i = np.floor(f).astype(int); p = f - i
    rowek_nr = np.round(f).astype(int)
    d = np.abs(f - rowek_nr)                                   # 0 = rowek, 0.5 = środek prążka
    glab = .62 + .38 * LOS[0][rowek_nr % 4096]                   # jedne rowki ciut głębsze od innych
    rowek = np.exp(-(d / .115) ** 2) * glab; boki = np.exp(-(d / .27) ** 2)
    garb = np.sqrt(np.clip(1 - (p * 2 - 1) ** 2, 0, 1))
    pr = lambda n, sx, sy: nd.map_coordinates(n, [(s * sy) % SZ, (f * sx) % SZ], order=1, mode='wrap')
    w1, w2, m, pl = pr(wlos, 21, 520), pr(wlos2, 15, 420), pr(mech, 24, 640), pr(plamy, 8, 210)
    linie = np.cos(2 * np.pi * p * 3 + LOS[2][i % 4096]) * .5      # w każdym prążku trzy cienkie nitki
    oczka = np.cos(2 * np.pi * (s / .0135 + np.abs(p - .5) * 1.7))         # drobne oczka „v”
    j = .56 + .075 * w1 + .045 * w2 + .075 * m + .055 * pl + .05 * (LOS[1][i % 4096] - .5) + .045 * linie + .030 * oczka * garb
    j = np.clip(j - .10 * boki - .33 * rowek, 0, 1)[..., None]
    k = np.where(j < .5, CIEMNY + (BAZA - CIEMNY) * j * 2, BAZA + (JASNY - BAZA) * (j - .5) * 2)
    hgt = px * (.15 * garb - .16 * rowek) + .7 * w1 + .4 * w2 + .8 * m + .6 * oczka * garb + .8 * linie + 1.0 * pl
    return k, hgt


def cwiartki(t):
    """numer kawałka i kąt od jego środka"""
    g = np.round(t / U.CWIARTKA).astype(int); return g % 4, t - g * U.CWIARTKA


def szew(k, hgt, d):
    """d – odległość od szwu w px"""
    r = np.exp(-(d / 1.7) ** 2); sz = np.exp(-(d / 9) ** 2)
    return k * (1 - .16 * r - .05 * sz)[..., None], hgt - 1.6 * r - 3.0 * sz


NA_KAT = U.PRAZKI / (2 * math.pi)
for n, (pole, start) in enumerate((('sciagacz_p', -math.pi / 2), ('sciagacz_t', math.pi / 2))):
    x, y, w, h = U.POLA[pole]
    Y, X = np.mgrid[0:h, 0:w].astype(float); t = start + (X + .5) / w * math.pi; up = 1 - (Y + .5) / h
    g, d = cwiartki(t); do = math.pi / 4 - np.abs(d)
    prz = .055 * up * np.exp(-do / .15)                         # przy szwie prążki lekko się schodzą (jodełka)
    fald = .010 * np.sin(t * 7 + up * 2.2) + .006 * np.sin(t * 17 - up * 3)
    f = np.sign(d) * (np.abs(d) + prz) * NA_KAT + fald * NA_KAT * .35 + g * 500 + 700
    k, hgt = dzianina(f, up * .52 + n * .9, w / (U.PRAZKI / 2))
    k, hgt = szew(k, hgt, do * w / math.pi)
    wstaw(pole, k, hgt, .96, .50)

x, y, w, h = U.POLA['sciagacz_w']; Y, X = np.mgrid[0:h, 0:w].astype(float)
k, hgt = dzianina(X / w * 14 + 90, Y / h * .4, w / 14); wstaw('sciagacz_w', k * .8, hgt, .96, .4)

# góra: widok z góry, promień = odległość od czubka po powierzchni
x, y, w, h = U.POLA['kopula']
Y, X = np.mgrid[0:h, 0:w].astype(float); X = X + .5 - w / 2; Y = h / 2 - Y - .5
luk = U.luk_profilu(); SK = (w / 2 - 3) / luk[0]                    # px na stud
s = np.hypot(X, Y) / SK; t = np.arctan2(X, -Y); g, d = cwiartki(t)
rs = np.interp(s, luk[::-1], [0] + [r for _, r in U.PROFIL[::-1]])
szer = 2 * math.pi * .626 / U.PRAZKI
# prążki biegną równolegle do środka kawałka, więc przy szwach robi się jodełka – jak w prawdziwej czapce
fald = .16 * np.sin(s * 6 + g * 2 + d * 3) + .05 * np.sin(s * 23 + d * 5)
f = rs * d / szer + fald + g * 500 + 700
k, hgt = dzianina(f, s + g * .37, szer * SK)
k, hgt = szew(k, hgt, rs * (math.pi / 4 - np.abs(d)) * SK)
wstaw('kopula', k, hgt, .96, .50)

x, y, w, h = U.POLA['podszewka']; Y, X = np.mgrid[0:h, 0:w].astype(float)
k, hgt = dzianina(X / w * 24 + 40, Y / h * .6, w / 24); wstaw('podszewka', k * .62, hgt, .97, .3)

# ── naszywka: haft ─────────────────────────────────────────────────────────
x, y, w, h = U.POLA['naszywka']; H2, W2 = h * 2, w * 2
def war(n): 
    a = np.asarray(Image.open(os.path.join(WAR, n + '.png')).convert('RGBA').resize((W2, H2), 3)).astype(float) / 255
    return a[..., :3], a[..., 3]


Y, X = np.mgrid[0:H2, 0:W2].astype(float)


def nitki(maska, kierunek=None, dl=26):
    """nitki haftu: rozmycie szumu wzdłuż kierunku ściegu. Domyślnie w poprzek kształtu."""
    if kierunek is None:
        g = nd.gaussian_filter(maska, 9) + .6 * nd.gaussian_filter(maska, 24)
        gy, gx = np.gradient(g); a = np.arctan2(gy, gx); m = np.hypot(gx, gy)
        kierunek = np.arctan2(nd.gaussian_filter(np.sin(2 * a) * m, 10), nd.gaussian_filter(np.cos(2 * a) * m, 10)) / 2
    n = nd.gaussian_filter(rng.standard_normal((H2, W2)), .9); vx, vy = np.cos(kierunek), np.sin(kierunek)
    suma = np.zeros_like(n)
    for q in range(-dl // 2, dl // 2 + 1, 2): suma += nd.map_coordinates(n, [Y + vy * q, X + vx * q], order=1, mode='reflect')
    suma = suma - nd.gaussian_filter(suma, 6); return np.clip(suma / suma.std() / 2.2, -1, 1)


def bryla(maska, r): return np.clip(nd.distance_transform_edt(maska > .5) / r, 0, 1) ** .5


a, b = (X + .5) / W2 * 2 - 1, 1 - (Y + .5) / H2 * 2
ob = np.array(U.obrys_naszywki()); ka = np.arctan2(ob[:, 1], ob[:, 0]); o = np.argsort(ka)
rad = np.hypot(a, b) / np.interp(np.arctan2(b, a), ka[o], np.hypot(ob[:, 0], ob[:, 1])[o], period=2 * math.pi)
diag = np.sin((X + Y) * 2 * np.pi / 11)
k = lin('#161c30')[None, None] * (1 + .15 * diag + .05 * szum(H2, W2, 1))[..., None]; hgt = 1.1 * diag


def naloz(k, hgt, alfa, kol, wypuk, n, moc, moch, baza_h=5):
    kk = kol * (1 + moc * n)[..., None]; hh = baza_h + 9 * wypuk + moch * n
    cien = nd.gaussian_filter(alfa, 7); cien = np.clip(np.roll(cien, (5, 2), (0, 1)) - alfa, 0, 1)
    k = k * (1 - .5 * cien)[..., None]
    return k * (1 - alfa[..., None]) + kk * alfa[..., None], hgt * (1 - alfa) + hh * alfa


NIEB, BIEL, JNIEB = lin('#2650c4'), lin('#eef0f4'), lin('#a9bdec'); P5 = np.full((H2, W2), .5)
_, m = war('ogony'); k, hgt = naloz(k, hgt, m, np.broadcast_to(NIEB * .95, k.shape), bryla(m, 14), nitki(m, P5), .15, 2.2)
_, m = war('sciegogony'); k, hgt = naloz(k, hgt, m, np.broadcast_to(JNIEB, k.shape), bryla(m, 6), nitki(m, None, 10), .08, 1.2, 8)
c, m = war('orzel'); szary = c.mean(2, keepdims=True); zloto = (c[..., 0] - c[..., 2] > .25)[..., None]
kol = np.where(zloto, np.clip(c * [1.0, .95, .75], 0, 1), np.clip(1 - (1 - szary) * 2.1, .3, 1) * np.array([.95, .96, .985]))
k, hgt = naloz(k, hgt, m, kol, bryla(m, 18), nitki(m * szary[..., 0]), .15, 3.0, 5); hgt = hgt + nd.gaussian_filter(szary[..., 0], 2) * 14 * m
_, m = war('wstega'); k, hgt = naloz(k, hgt, m, np.broadcast_to(NIEB, k.shape), bryla(m, 16), nitki(m, P5), .15, 2.2, 8)
_, m = war('scieg'); k, hgt = naloz(k, hgt, m, np.broadcast_to(JNIEB, k.shape), bryla(m, 6), nitki(m, None, 10), .08, 1.2, 12)
_, m = war('napis'); k, hgt = naloz(k, hgt, m, np.broadcast_to(BIEL, k.shape), bryla(m, 10), nitki(m, np.full((H2, W2), .15), 18), .11, 2.0, 13)
# obszycie: ciemne, z cienką granatową nitką od środka
gy, gx = np.gradient(nd.gaussian_filter(rad, 3)); OD = .915; obr = np.clip((rad - OD) / .010, 0, 1)
n = nitki(obr, np.arctan2(gy, gx), 30); pas = np.clip((rad - OD) / (1 - OD), 0, 1); wal = np.sqrt(np.clip(1 - (pas * 2 - 1) ** 2, 0, 1))
k = k * (1 - .4 * np.clip(1 - np.abs(rad - OD + .012) / .02, 0, 1) * (1 - obr))[..., None]
kk = lin('#1d253d')[None, None] * ((.72 + .42 * wal) * (1 + .20 * n))[..., None]
k = k * (1 - obr[..., None]) + kk * obr[..., None]; hgt = hgt * (1 - obr) + (6 + 14 * wal + 2.5 * n) * obr
nit = np.exp(-((rad - OD) / .0055) ** 2)[..., None]; k = k * (1 - nit * .8) + lin('#34448a') * nit * .8
zm = lambda z: np.asarray(Image.fromarray(z.astype(np.float32)).resize((w, h), Image.LANCZOS)).astype(float)
wstaw('naszywka', np.dstack([zm(k[..., q]) for q in range(3)]), zm(hgt) / 2, .66, .42)

if AO:
    ao = np.asarray(Image.open(AO).convert('L').resize((T, T), Image.BICUBIC)).astype(float) / 255
    kolor *= (.45 + .55 * np.clip(nd.gaussian_filter(ao, 2.5), 0, 1) ** .9)[..., None]

maska = np.zeros((T, T), bool)
for (x, y, w, h) in U.POLA.values(): maska[y:y + h, x:x + w] = True
idx = nd.distance_transform_edt(~maska, return_distances=False, return_indices=True)
kolor, norm, szor = kolor[idx[0], idx[1]], norm[idx[0], idx[1]], szor[idx[0], idx[1]]
zap = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(WYJ, n), optimize=True)
zap(kolor, 'czapka_kolor.png'); zap(norm * .5 + .5, 'czapka_normal.png'); zap(szor, 'czapka_roughness.png')
print('tekstury ok')
