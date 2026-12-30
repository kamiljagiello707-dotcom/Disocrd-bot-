# 🐒 logo: ikona 1024×1024 (małpka na środku, pasuje do okrągłej ramki Discorda) i sama małpka bez tła. Użycie: python logo.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from scipy import ndimage as nd
TU = os.path.dirname(os.path.abspath(__file__)); KAT = os.path.join(TU, '..', '..')
m = Image.open(f'{TU}/malpka-glowa.png').convert('RGBA')
# źródło ma siatkę kropek po GIF-ie: mediana i wygładzenie, które omija krawędzie, a na końcu ostrość
a = np.asarray(m).astype(np.float32); rgb, al = a[..., :3], a[..., 3]
rgb = np.dstack([nd.median_filter(rgb[..., k], size=5) for k in range(3)])
def gladko(x, r=4, prog=26.0):  # filtr dwustronny
    suma = np.zeros_like(x); waga = np.zeros(x.shape[:2] + (1,), np.float32)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy > r * r: continue
            p = np.roll(x, (dy, dx), (0, 1)); d = ((p - x) ** 2).sum(-1, keepdims=True)
            w = np.exp(-d / (2 * prog * prog)) * np.exp(-(dx * dx + dy * dy) / (2 * 2.2 ** 2)); suma += p * w; waga += w
    return suma / waga
for _ in range(2): rgb = gladko(rgb)
m2 = Image.fromarray(np.dstack([rgb, nd.gaussian_filter(al, .8)]).clip(0, 255).astype(np.uint8), 'RGBA')
m2 = m2.crop(m2.getchannel('A').getbbox()); B = 1024
w = int(m2.width * 840 / m2.height); mm = m2.resize((w, 840), Image.LANCZOS)
o = mm.convert('RGB').filter(ImageFilter.UnsharpMask(2.2, 130, 2)); o = ImageEnhance.Color(o).enhance(1.08); o.putalpha(mm.getchannel('A')); mm = o
t = Image.open(f'{TU}/tlo.png').convert('RGB'); H = t.height
bg = t.crop((t.width - H - 260, 0, t.width - 260, H)).resize((B, B), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
yy, xx = np.mgrid[0:B, 0:B]; r = np.hypot(xx - B / 2, yy - B / 2) / (B / 2)
bg = Image.fromarray((np.asarray(bg) * (1.34 - .5 * np.clip(r, 0, 1.2) ** 2)[..., None]).clip(0, 255).astype(np.uint8))
swiatlo = Image.fromarray((150 * np.exp(-(r / .62) ** 2)).astype(np.uint8)); bg = Image.composite(Image.new('RGB', (B, B), (150, 235, 90)), bg, swiatlo.point(lambda v: int(v * .55)))
x, y = (B - w) // 2, (B - 840) // 2 - 6
A = Image.new('L', (B, B), 0); A.paste(mm.getchannel('A'), (x, y))
def obrys(n, kolor): bg.paste(Image.new('RGB', (B, B), kolor), (0, 0), Image.fromarray(nd.grey_dilation(np.asarray(A), footprint=np.hypot(*np.mgrid[-n:n + 1, -n:n + 1]) <= n)).filter(ImageFilter.GaussianBlur(.8)))
cien = Image.new('L', (B, B), 0); cien.paste(A, (0, 22)); bg.paste(Image.new('RGB', (B, B), (4, 24, 8)), (0, 0), cien.filter(ImageFilter.GaussianBlur(24)).point(lambda v: int(v * .7)))
obrys(9, (8, 30, 10)); bg.paste(mm, (x, y), mm)
bg.save(f'{KAT}/grafiki/ikona-serwera.png', optimize=True); bg.save(f'{KAT}/assets/avatar.png', optimize=True)
m2.convert('RGB'); c = m2.resize((m2.width * 1000 // m2.height, 1000), Image.LANCZOS); q = c.convert('RGB').filter(ImageFilter.UnsharpMask(2.2, 130, 2)); q.putalpha(c.getchannel('A'))
s = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); s.paste(q, ((1024 - q.width) // 2, 12), q); s.save(f'{KAT}/grafiki/logo-bez-tla.png', optimize=True)
