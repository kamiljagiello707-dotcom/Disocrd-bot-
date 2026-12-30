# 🐒 Jungle Exchange︲zielone emotki (128×128) na ciemnym liściastym kafelku i ikonki rang
# Kształty: beachshop/ (nasz wcześniejszy bot) + ksztalty/ (dorobione), logo i małpka z grafiki właściciela. Użycie: python emotki.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

TU = os.path.dirname(os.path.abspath(__file__))
BOT = os.path.join(TU, '..', '..')
B = os.path.join(BOT, '..', 'beachshop')
os.makedirs(BOT + '/emotki', exist_ok=True)
os.makedirs(BOT + '/ikony-rang', exist_ok=True)
Z_BEACH = 'strzalki powrot dalej tak nie info pytajnik uwaga plus minus osoba osoby usun_osobe konto korona medal tarcza support serce kciuk kciuk_dol kadra gwiazda wspolpraca pieniadze portfel procent zwrot karta blik psc mypsc ltc krypto paypal revolut skrill zen bank ticket folder hashtag czat opinie olowek kopiuj link klodka otwarta weryfikacja legit ustawienia odswiez kosz dzwonek zegar kalendarz statystyki zaproszenie wyjscie topka regulamin pinezka megafon lupa klucz obraz zarowka prezent konfetti ogien zakaz mlotek awans degradacja zmiana dowod oszust nr1 nr2 nr3'.split()
INNE = {'partner': 'wspolpraca', 'boost': 'p_boost'}
MOJE = 'strzalka wymiana kalkulator wplata wyplata kodblik wplatomat pscbez vinted'.split()
S = 512

def z_beach(n):
    a = np.asarray(Image.open(f'{B}/emotki/{n}.png').convert('RGBA')).astype(float)[..., 3]
    c = np.clip((a - 34) / 221, 0, 1)
    im = Image.fromarray((c * 255).astype('uint8')).resize((S, S), Image.BICUBIC)
    return np.clip((np.asarray(im).astype(float) / 255 - .5) * 2.2 + .5, 0, 1)

def moje(n):
    return np.asarray(Image.open(f'{TU}/ksztalty/{n}.png').convert('L').resize((S, S), Image.LANCZOS)).astype(float) / 255

def ramp(t, st):
    p = [s[0] for s in st]
    return np.stack([np.interp(t, p, [s[1][k] for s in st]) for k in range(3)], -1)

yy, xx = np.mgrid[0:S, 0:S] / (S - 1.0)

def kafelek():
    """ciemna zieleń, w rogach liście, cienka jasna obwódka"""
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).rounded_rectangle([6, 6, S - 7, S - 7], 122, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1.2))
    k = ramp(yy * .8 + xx * .2, [(0, (26, 78, 34)), (1, (8, 36, 18))])
    im = Image.fromarray(k.astype('uint8'))
    def lisc(x, y, dl, kat, kolor):
        l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(l)
        t = np.linspace(0, 1, 40); sz = np.sin(np.pi * t ** .8) * dl * .24
        pts = [(x + a * dl, y - b) for a, b in zip(t, sz)] + [(x + a * dl, y + b) for a, b in zip(t[::-1], sz[::-1])]
        d.polygon(pts, fill=kolor); d.line([(x, y), (x + dl * .92, y)], fill=(10, 44, 20, 255), width=6)
        for q in (.25, .42, .59, .75):
            for zn in (-1, 1): d.line([(x + q * dl, y), (x + (q + .13) * dl, y + zn * dl * .17)], fill=(10, 44, 20, 255), width=4)
        l = l.rotate(kat, center=(x, y), resample=Image.BICUBIC)
        im.paste(l, (0, 0), l)
    for a in ((-10, 520, 250, 62, (30, 92, 36, 255)), (-20, 505, 270, 24, (40, 112, 42, 255)), (522, -8, 250, 242, (30, 92, 36, 255)), (532, 7, 270, 204, (40, 112, 42, 255))):
        lisc(*a)
    e = Image.new('L', (S, S), 0)
    ImageDraw.Draw(e).rounded_rectangle([10, 10, S - 11, S - 11], 118, outline=255, width=13)
    o = im.convert('RGBA'); r = Image.new('RGBA', (S, S), (110, 200, 52, 255)); r.putalpha(e.point(lambda v: int(v * .62))); o.alpha_composite(r)
    o.putalpha(m)
    return o

def malo(im, s=128):
    a = np.asarray(im).astype(float); al = a[..., 3:] / 255
    p = np.concatenate([a[..., :3] * al, a[..., 3:]], -1)
    f = S // s
    p = p.reshape(s, f, s, f, 4).mean((1, 3))
    rgb = p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-6)
    return Image.fromarray(np.clip(np.concatenate([rgb, p[..., 3:]], -1), 0, 255).round().astype('uint8'), 'RGBA')

KAF = kafelek()
def emotka(c, goly=False):
    if goly:  # strzałki przy szarych linijkach: bez kafelka i większe
        im = Image.fromarray((c * 255).astype('uint8')); bb = im.point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(bb)
        k = (S - 70) / max(im.size); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        o = Image.new('L', (S, S)); o.paste(im, ((S - im.width) // 2, (S - im.height) // 2)); c = np.asarray(o).astype(float) / 255
    ys = np.where(c.max(1) > .3)[0]
    t = np.clip((yy * (S - 1) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1) * .85 + xx * .15
    k = ramp(t, [(0, (236, 255, 190)), (.35, (168, 240, 74)), (1, (74, 190, 34))])
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0)) if goly else KAF.copy()
    m = Image.fromarray((c * 255).astype('uint8'))
    cien = Image.new('RGBA', (S, S), (2, 20, 8, 255)); cm = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9)); q = Image.new('L', (S, S)); q.paste(cm, (0, 9)); cien.putalpha(q.point(lambda v: int(v * (.35 if goly else .8))))
    out.alpha_composite(cien)
    g = Image.fromarray(k.astype('uint8')).convert('RGBA'); g.putalpha(m); out.alpha_composite(g)
    return malo(out)

for n in Z_BEACH: emotka(z_beach(n), goly=n == 'strzalki').save(f'{BOT}/emotki/{n}.png', optimize=True)
for n, z in INNE.items(): emotka(z_beach(z)).save(f'{BOT}/emotki/{n}.png', optimize=True)
for n in MOJE: emotka(moje(n)).save(f'{BOT}/emotki/{n}.png', optimize=True)

# ── ikonki rang ──
def rgb2hsv(a):
    mx = a.max(-1); mn = a.min(-1); d = mx - mn + 1e-9; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60, np.where(mx > 0, d / np.maximum(mx, 1e-9), 0)
ZIEL = [(0, (6, 34, 12)), (.22, (12, 62, 20)), (.55, (58, 170, 32)), (.72, (110, 208, 48)), (.86, (182, 240, 96)), (1, (250, 255, 240))]
BRAZ = [(0, (40, 18, 4)), (.22, (72, 36, 8)), (.55, (160, 92, 26)), (.72, (206, 134, 52)), (.86, (240, 190, 110)), (1, (255, 250, 240))]
for n in ('admin', 'helper', 'legend', 'mod', 'regular', 'support', 'vip'):
    im = Image.open(f'{B}/ikony-rang/{n}.png').convert('RGBA'); a = np.asarray(im).astype(float); h, s = rgb2hsv(a[..., :3] / 255)
    w = (np.abs(h - 42) < 26) & (s > .12); L = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    a[..., :3] = np.where(w[..., None], ramp(L, BRAZ if n in ('legend', 'mod') else ZIEL), a[..., :3])
    Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA').save(f'{BOT}/ikony-rang/{n}.png', optimize=True)
for n in ('owner', 'trial', 'booster', 'blacklisted', 'scammer'):
    Image.open(f'{B}/ikony-rang/{n}.png').save(f'{BOT}/ikony-rang/{n}.png', optimize=True)

def ranga(n, c, st):
    im = Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')); im = im.crop(im.point(lambda v: 255 if v > 40 else 0).getbbox())
    k = (S - 56) / max(im.size); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    m = Image.new('L', (S, S)); m.paste(im, ((S - im.width) // 2, (S - im.height) // 2))
    d = nd.distance_transform_edt(np.asarray(m) < 128); ob = Image.fromarray((np.clip(24 - d, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', (S, S), tuple(int(v) for v in st[0][1]) + (255,)); out.putalpha(ob)
    g = Image.fromarray(ramp(.86 - (yy * .7 + xx * .3) * .34, st).astype('uint8')).convert('RGBA'); g.putalpha(m); out.alpha_composite(g)
    malo(out).save(f'{BOT}/ikony-rang/{n}.png', optimize=True)
ranga('seller', moje('r_seller'), ZIEL); ranga('client', moje('r_client'), BRAZ); ranga('member', moje('r_member'), ZIEL); ranga('middleman', z_beach('wspolpraca'), ZIEL)

# ── małpka właściciela: emotka logo i ranga współwłaściciela ──
def zmiesc(im, s, m):
    im = im.crop(im.getbbox()); k = (s - 2 * m) / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    o = Image.new('RGBA', (s, s)); o.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); return o
g = f'{TU}/malpka-glowa.png'
if os.path.exists(g):
    im = Image.open(g).convert('RGBA'); zmiesc(im, 128, 1).save(f'{BOT}/emotki/logo.png', optimize=True); zmiesc(im, 128, 2).save(f'{BOT}/ikony-rang/coowner.png', optimize=True)
print(len(os.listdir(BOT + '/emotki')), len(os.listdir(BOT + '/ikony-rang')))
