# 🐒 Jungle Exchange︲banery paneli w stylu banera właściciela (baner-wlasciciela.png)
# Tło, logo i małpka na linie są wycięte z jego grafiki, a napis to ta sama czcionka (Slackey) z dorobionymi polskimi znakami.
# Użycie: python banery.py [nazwa…]  → assets/banery/<nazwa>.jpg (1500×450). Nowy baner = nowy wpis w BANERY.
import os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

TU = os.path.dirname(os.path.abspath(__file__))
WY = os.path.join(TU, '..', '..', 'assets', 'banery')
BANERY = {
    'weryfikacja': ('SZYBKA', 'WERYFIKACJA'), 'nowe-osoby': ('NOWE', 'OSOBY'), 'regulamin': ('NASZ', 'REGULAMIN'), 'zaproszenia': ('NOWE', 'ZAPROSZENIE'), 'topka-zaproszen': ('TOPKA', 'ZAPROSZEŃ'),
    'ogloszenia': ('WAŻNE', 'OGŁOSZENIE'), 'konkursy': ('NOWY', 'KONKURS'), 'promocje': ('GORĄCA', 'PROMOCJA'), 'boosty': ('NOWY', 'BOOST'), 'wybierz-pingi': ('WYBIERZ', 'PINGI'), 'nasza-kadra': ('NASZA', 'KADRA'),
    'rekrutacja': ('NASZA', 'REKRUTACJA'), 'partnerstwa': ('NASZE', 'PARTNERSTWA'), 'serwer-zapasowy': ('SERWER', 'ZAPASOWY'),
    'oszusci': ('LISTA', 'OSZUSTÓW'), 'blacklista': ('NASZA', 'BLACKLISTA'),
    'stworz-ticketa': ('STWÓRZ', 'TICKETA'), 'prowizje': ('LISTA', 'PROWIZJI'), 'oblicz-prowizje': ('OBLICZ', 'PROWIZJĘ'), 'middleman': ('UTWÓRZ', 'MIDDLEMANA'),
    'ticket-wymiana': ('TICKET', 'WYMIANA'), 'ticket-pomoc': ('TICKET', 'POMOC'), 'ticket-nagroda': ('ODBIÓR', 'NAGRODY'), 'ticket-odwolanie': ('TICKET', 'ODWOŁANIE'), 'transkrypt': ('ZAPIS', 'TICKETA'),
    'legit-check': ('LEGIT', 'CHECK'), 'opinie': ('WYSTAW', 'OPINIĘ'), 'zaznacz-reakcje': ('ZAZNACZ', 'REAKCJE'), 'dzienne-lc': ('DZIENNE', 'LEGITKI'),
    'panel-klienta': ('PANEL', 'KLIENTA'), 'wylosuj-znizke': ('WYLOSUJ', 'ZNIŻKĘ'), 'propozycje': ('TWOJE', 'PROPOZYCJE'),
    'panel-exchangera': ('PANEL', 'EXCHANGERA'), 'rozliczenia': ('NASZE', 'ROZLICZENIA'), 'panel-rozliczen': ('PANEL', 'ROZLICZEŃ'), 'panel-ownera': ('PANEL', 'OWNERA'), 'zmiany': ('NOWE', 'ZMIANY'), 'awanse': ('NOWY', 'AWANS'),
}
ORYGINAL = 'zglos-oszusta'  # ten baner jest od właściciela – idzie bez zmian
SS = 2  # rysujemy dwa razy większe, potem w dół
LEWA, PRAWA = 925, 1888  # miejsce na napis (w skali banera 2000×600)
MALE = {'A': 'a'}  # jak na oryginale: „EXCHaNGE”
BAZA = {'Ą': ('a', 'o'), 'Ł': ('ł', None), 'Ę': ('E', 'o'), 'Ć': ('C', 'k'), 'Ń': ('N', 'k'), 'Ó': ('O', 'k'), 'Ś': ('S', 'k'), 'Ź': ('Z', 'k'), 'Ż': ('Z', 't')}

def czcionka(px):
    return ImageFont.truetype(os.path.join(TU, 'Slackey-Regular.ttf'), px)

def maska(txt, px):
    """napis → maska L (z marginesem) i wysokość wielkiej litery; brakujące polskie znaki składamy sami"""
    f = czcionka(px)
    cap = -f.getbbox('E', anchor='ls')[1]
    mar = int(cap * .55)
    x, znaki = 0, []
    for k, z in enumerate(txt):
        baza, znak = BAZA.get(z, (MALE.get(z, z), None))
        b = f.getbbox(baza, anchor='ls')
        znaki.append((baza, znak, x - b[0], b))
        x += b[2] - b[0] + cap * .055
    im = Image.new('L', (int(x + 2 * mar), int(cap * 1.25 + 2 * mar)), 0)
    d = ImageDraw.Draw(im)
    dol = mar + cap * 1.08
    for n, (baza, znak, zx, b) in enumerate(znaki):
        d.text((mar + zx, dol), baza, font=f, fill=255, anchor='ls')
        sr, gora = mar + zx + (b[0] + b[2]) / 2, dol + b[1]
        u = cap / 100
        if znak == 'k':  # kreska: pękata, lekko w prawo
            d.polygon([(sr - 13 * u, gora - 9 * u), (sr + 1 * u, gora - 38 * u), (sr + 27 * u, gora - 33 * u), (sr + 7 * u, gora - 7 * u)], fill=255)
        elif znak == 't':
            d.polygon([(sr - 13 * u, gora - 32 * u), (sr + 11 * u, gora - 35 * u), (sr + 14 * u, gora - 11 * u), (sr - 11 * u, gora - 9 * u)], fill=255)
        elif znak == 'o':  # ogonek pod prawą nóżką
            px0, py0 = mar + zx + b[2] - 17 * u, dol - 7 * u
            d.polygon([(px0 - 12 * u, py0), (px0 + 11 * u, py0), (px0 + 3 * u, py0 + 15 * u), (px0 + 17 * u, py0 + 17 * u), (px0 + 15 * u, py0 + 31 * u), (px0 - 8 * u, py0 + 32 * u), (px0 - 19 * u, py0 + 21 * u)], fill=255)
    # zaokrąglone rogi dorobionych znaków
    im = im.filter(ImageFilter.GaussianBlur(cap / 45)).point(lambda v: max(0, min(255, int((v - 96) * 4))))
    return im.crop((0, 0, im.width, im.height)), cap, mar

def szum(w, h, ziarno, skala):
    r = np.random.default_rng(ziarno)
    a = Image.fromarray((r.random((max(2, int(h / skala)), max(2, int(w / skala)))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
    return np.asarray(a).astype(float) / 255 - .5

def przesun(m, dx, dy):
    o = Image.new('L', m.size, 0)
    o.paste(m, (dx, dy))
    return o

STYLE = {
    'zielony': dict(jasny=(46, 212, 34), ciemny=(33, 158, 6), brzeg=(4, 108, 46), bok=(17, 66, 22), bok2=(6, 34, 10), kreska=None),
    'brazowy': dict(jasny=(122, 80, 13), ciemny=(92, 57, 9), brzeg=(139, 93, 28), bok=(60, 49, 36), bok2=(32, 24, 18), kreska=(34, 15, 2)),
}

def napis(txt, px, styl, ziarno):
    s = STYLE[styl]
    m, cap, mar = maska(txt, px)
    w, h = m.size
    u = cap / 165
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    def warstwa(kolor, mm):
        l = Image.new('RGBA', (w, h), tuple(kolor) + (0,)) if isinstance(kolor, tuple) else kolor
        l.putalpha(mm)
        out.alpha_composite(l)
    # miękki cień dookoła
    gl = 15 * u
    bok = m
    for k in range(1, int(gl) + 1):
        bok = ImageChops.lighter(bok, przesun(m, k, int(k * .45)))
    cien = bok.filter(ImageFilter.GaussianBlur(15 * u)).point(lambda v: int(v * .78))
    warstwa((0, 18, 8), cien)
    # bok liter (grubość w prawo i w dół)
    warstwa(s['bok2'], bok)
    pol = m
    for k in range(1, int(gl * .6) + 1):
        pol = ImageChops.lighter(pol, przesun(m, k, int(k * .45)))
    warstwa(s['bok'], pol)
    # brzeg i środek z plamkami jak na oryginale
    warstwa(s['brzeg'], m)
    we = m.filter(ImageFilter.GaussianBlur(3.2 * u)).point(lambda v: max(0, min(255, int((v - 176) * 6))))
    we = ImageChops.multiply(we, m)
    if s['kreska']:
        kr = ImageChops.subtract(we, przesun(we, -int(6 * u), -int(3 * u)))
        warstwa(s['kreska'], ImageChops.multiply(kr.filter(ImageFilter.GaussianBlur(.8 * u)), m))
        we = ImageChops.multiply(we, przesun(we, -int(6 * u), -int(3 * u)))
    t = np.clip(.5 + szum(w, h, ziarno, 70 * u) * 1.1 + szum(w, h, ziarno + 9, 26 * u) * .35 + np.linspace(.12, -.18, h)[:, None], 0, 1)[..., None]
    kol = (np.array(s['jasny']) * t + np.array(s['ciemny']) * (1 - t)).astype('uint8')
    warstwa(Image.fromarray(kol).convert('RGBA'), we)
    return out, cap, mar

def rozmiar(txt, px, maxw):
    m, cap, mar = maska(txt, px)
    sz = m.width - 2 * mar
    return int(px * min(1, maxw / sz))

TLO = MALPKA = None
def baner(nazwa, gora, dol):
    global TLO, MALPKA
    if TLO is None:
        t = Image.open(os.path.join(TU, 'tlo.png')).convert('RGBA')
        TLO = t.resize((t.width * SS, t.height * SS), Image.LANCZOS)
        MALPKA = Image.open(os.path.join(TU, 'malpka-na-linie.png')).convert('RGBA')
    im = TLO.copy()
    z = sum(map(ord, nazwa))
    p1 = rozmiar(gora, 212 * SS, 690 * SS)
    p2 = rozmiar(dol, 178 * SS, (PRAWA - LEWA - 60) * SS)
    g, cg, mg = napis(gora, p1, 'zielony', z)
    b, cb, mb = napis(dol, p2, 'brazowy', z + 5)
    wg, wb = g.width - 2 * mg, b.width - 2 * mb
    # zielona linia z lewej, brązowa niżej i przesunięta w prawo; całość na środku wolnego miejsca
    odst = 34 * SS
    wys = cg + cb + odst
    y1 = int((312 * SS) - wys / 2)
    y2 = y1 + cg + odst
    szer = max(wg + 190 * SS, min((PRAWA - LEWA) * SS, wg * .38 + wb))
    x1 = int(LEWA * SS + ((PRAWA - LEWA) * SS - szer) / 2)
    x2 = int(min(x1 + szer - wb, PRAWA * SS - wb))
    im.alpha_composite(g, (x1 - mg, int(y1 - mg - cg * .08)))
    im.alpha_composite(b, (x2 - mb, int(y2 - mb - cb * .08)))
    # małpka wisi zaraz za zieloną linią, nogami nad brązową
    skala = SS / 2 * .93
    mm = MALPKA.resize((int(MALPKA.width * skala), int(MALPKA.height * skala)), Image.LANCZOS)
    mx = int(min(x1 + wg - 8 * SS, 1735 * SS))
    my = int(y2 + cb * .30 - mm.height)
    lina = mm.crop((0, 0, mm.width, 46 * SS))
    for y in range(my - lina.height + 14 * SS, -lina.height, -lina.height + 2):  # lina aż do góry
        if my > 0:
            l = lina.copy(); a = np.asarray(l).copy(); sr = int(mm.width * .42); a[:, :int(mm.width * .30), 3] = 0; a[:, int(mm.width * .52):, 3] = 0
            naklej(im, Image.fromarray(a), mx, y)
    cien = Image.new('RGBA', mm.size, (0, 0, 0, 0)); cien.putalpha(mm.getchannel('A').filter(ImageFilter.GaussianBlur(7 * SS)).point(lambda v: int(v * .45)))
    naklej(im, cien, mx + 6 * SS, my + 5 * SS)
    naklej(im, mm, mx, my)
    return im.convert('RGB').resize((1500, 450), Image.LANCZOS)

def naklej(im, co, x, y):
    dx, dy = max(0, -x), max(0, -y)
    if dx or dy:
        co = co.crop((dx, dy, co.width, co.height))
    if co.width > 0 and co.height > 0:
        im.alpha_composite(co, (max(0, x), max(0, y)))

if __name__ == '__main__':
    os.makedirs(WY, exist_ok=True)
    ktore = sys.argv[1:] or [*BANERY, ORYGINAL]
    for n in ktore:
        o = Image.open(os.path.join(TU, 'baner-wlasciciela.png')).convert('RGB').resize((1500, 450), Image.LANCZOS) if n == ORYGINAL else baner(n, *BANERY[n])
        o.save(os.path.join(WY, f'{n}.jpg'), quality=90, optimize=True, subsampling=0)
