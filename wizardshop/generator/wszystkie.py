# WizardShop: wszystkie banery (dopisz „nazwa-pliku|NAPIS”, „/” = nowa linia) → cd generator && python3 wszystkie.py  (potrzebne: numpy, opencv-python-headless)
import cv2
from concurrent.futures import ProcessPoolExecutor
SKLEP='''regulamin|REGULAMIN
powitalnia|POWITALNIA
weryfikacja|WERYFIKACJA
ogloszenia|OGŁOSZENIA
cennik|CENNIK
nasze-produkty|NASZE/PRODUKTY
stworz-ticket|STWÓRZ/TICKET
jak-kupic|JAK KUPIĆ
metody-platnosci|METODY/PŁATNOŚCI
panel-klienta|PANEL/KLIENTA
kalkulator|KALKULATOR
opinie|OPINIE
wystaw-opinie|WYSTAW/OPINIĘ
legit-check|LEGIT/CHECK
jestesmy-legit|JESTEŚMY/LEGIT
statystyki|STATYSTYKI
dzienne-statystyki|DZIENNE/STATYSTYKI
nasza-kadra|NASZA/KADRA
konkursy|KONKURSY
promocje|PROMOCJE
restock|RESTOCK
wylosuj-znizke|WYLOSUJ/ZNIŻKĘ
zaproszenia|ZAPROSZENIA
topka-zaproszen|TOPKA/ZAPROSZEŃ
topka-klientow|TOPKA/KLIENTÓW
wybierz-pingi|WYBIERZ/PINGI
zaznacz-reakcje|ZAZNACZ/REAKCJE
nagrody-za-boost|NAGRODY/ZA BOOST
propozycje|PROPOZYCJE
pomoc|POMOC
reklamacje|REKLAMACJE
gwarancja|GWARANCJA
blacklista|BLACKLISTA
oszusci|OSZUŚCI
partnerstwa|PARTNERSTWA
rekrutacja|REKRUTACJA
awanse|AWANSE
zmiany|ZMIANY
rozliczenia|ROZLICZENIA
zamowienie|ZAMÓWIENIE
transkrypt|TRANSKRYPT
panel-sprzedawcy|PANEL/SPRZEDAWCY
panel-realizatora|PANEL/REALIZATORA
panel-ownera|PANEL/OWNERA'''
PROD='''spotify|SPOTIFY
steam|STEAM
netflix|NETFLIX
discord-nitro|DISCORD/NITRO
server-boosty|SERVER/BOOSTY
v-bucks|V-BUCKS
robux|ROBUX
youtube-premium|YOUTUBE/PREMIUM
disney|DISNEY+
klucze-do-gier|KLUCZE/DO GIER
konta-premium|KONTA/PREMIUM'''
Z=[('banery',*l.split('|')) for l in SKLEP.split('\n')]+[('banery-produkty',*l.split('|')) for l in PROD.split('\n')]
def rob(z):
    from baner import rysuj,T
    import numpy as np
    k,n,t=z
    if t: o,c=rysuj(t.split('/') if '/' in t else t)
    else: o,c=T.clip(0,255).round().astype(np.uint8),0
    if n=='regulamin': o=cv2.imread('baner.png')   # oryginał właściciela bez zmian
    m=cv2.resize(o,(1600,467),interpolation=cv2.INTER_AREA); cv2.imwrite(f'../{k}/{n}.jpg',m,[cv2.IMWRITE_JPEG_QUALITY,93,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); return n,c,m
if __name__=='__main__':
    import numpy as np
    with ProcessPoolExecutor(4) as e: w=list(e.map(rob,Z+[('banery','pusty','')]))
    print(len(w),{n:c for n,c,_ in w})
