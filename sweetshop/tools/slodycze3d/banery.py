# banery paneli: python banery.py [nazwa-pliku…]  (nowy baner = nowa linia w L; ikona = pralinka z pralinki_banery.py)
import numpy as np, math, sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter1d as g1, gaussian_filter as g2, distance_transform_edt as edt
from functools import lru_cache
from concurrent.futures import ProcessPoolExecutor
TU=os.path.dirname(os.path.abspath(__file__)); R1=TU+'/sprite/'; KAT=os.path.join(TU,'..','..'); WY=KAT+'/assets/banery/'
F=lambda n,s: ImageFont.truetype(f'{TU}/fonty/{n}.ttf',round(s))
W,H=1500,500; S=2
@lru_cache(None)
def surowy(n):
    im=Image.open(R1+n+'.webp').convert('RGBA'); return im.crop(im.getbbox())
def spr(n,s,ob=0,l=False):
    im=surowy(n); k=s/max(im.size); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    if l: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.rotate(ob,Image.BICUBIC,expand=True) if ob else im
def cien(b,im,poz,dy=16,r=18,al=.45,kol=(50,0,26)):
    m=Image.new('L',b.size); m.paste(im.split()[3],(poz[0],poz[1]+dy),im.split()[3]); m=m.filter(ImageFilter.GaussianBlur(r)).point(lambda v:int(v*al)); b.paste(Image.new('RGB',b.size,kol),(0,0),m)
def klej(b,im,cx,cy,**k): p=(round(cx-im.width/2),round(cy-im.height/2)); cien(b,im,p,**k); b.paste(im,p,im)
def grad(w,h,st,kat=0):
    yy,xx=np.mgrid[0:h,0:w]; t=np.clip((xx/w)*math.cos(kat)+(yy/h)*math.sin(kat),0,1); p=[s[0] for s in st]; return np.stack([np.interp(t,p,[s[1][k] for s in st]) for k in range(3)],-1)
# dział → tło, światło, polewa, posypka, obrys napisu
ST={
 'info':  ([(0,(74,8,46)),(.55,(136,18,80)),(1,(206,42,120))],(96,52,74),(255,95,162),((255,255,255),(255,210,62),(123,63,228),(95,211,198),(255,190,215)),(140,10,76)),
 'sklep': ([(0,(150,16,84)),(.5,(214,40,122)),(1,(255,104,168))],(60,60,60),(255,240,236),((255,79,154),(255,196,40),(123,63,228),(60,190,178),(214,27,104)),(168,14,90)),
 'zaufanie':([(0,(66,14,84)),(.55,(132,26,120)),(1,(214,58,150))],(84,52,84),(255,150,200),((255,255,255),(255,210,62),(123,63,228),(95,211,198),(214,27,104)),(110,14,96)),
 'uwaga': ([(0,(46,6,18)),(.55,(104,10,42)),(1,(172,22,70))],(80,34,44),(92,44,28),((255,255,255),(255,120,176),(255,210,62),(255,170,205),(255,95,162)),(92,6,36)),
 'ekipa': ([(0,(46,10,48)),(.55,(98,18,78)),(1,(172,36,112))],(80,44,70),(122,62,40),((255,255,255),(255,120,176),(255,210,62),(95,211,198),(255,95,162)),(88,8,62)),
}
def polewa(b,rng,kol,pos):
    xs=np.arange(W*S)/S; prof=np.full(W*S,24.); x=-30.
    while x<W+60:
        sz=rng.uniform(54,92); dl=rng.uniform(14,74); m=np.abs(xs-x)/(sz/2); prof=np.maximum(prof,np.where(m<1,22+dl*np.sqrt(np.clip(1-m**2.6,0,1)),0)); x+=sz*rng.uniform(.80,.95)
    HH=170; prof=g1(prof,6*S/2); Y=np.arange(HH*S)[:,None]/S; M=(Y<prof[None,:]); dist=np.minimum(edt(np.vstack([np.ones((60,M.shape[1]),bool),M]))[60:]/S,22); hgt=g2(np.sqrt(np.clip(1-(1-dist/22)**2,0,1))*22,2.2)
    gy,gx=np.gradient(hgt,1/S); nz=1/np.sqrt(gx**2+gy**2+1); nx,ny=-gx*nz,-gy*nz; dif=np.clip(nx*-.35+ny*-.62+nz*.70,0,1); sp=np.clip(nx*-.30+ny*-.52+nz*.80,0,1)**26
    j=sum(kol)>650; k=(np.array([232,150,178.])+(np.array(kol,float)-np.array([232,150,178.]))*np.clip(.30+.95*dif[...,None],0,1.05) if j else np.array(kol,float)*(.52+.62*dif[...,None]))+255*sp[...,None]*(.35 if j else .85)
    L=Image.fromarray(np.dstack([np.clip(k,0,255),M*255.]).astype(np.uint8),'RGBA').resize((W,HH),Image.LANCZOS); cien(b,L,(0,0),dy=9,r=8,al=.5); b.paste(L,(0,0),L)
    P=Image.new('RGBA',(W*2+80,200))
    for i in range(52):
        x=(i+rng.uniform(.1,.9))*W*2/52; y=rng.uniform(16,52); s=Image.new('RGBA',(80,80)); ImageDraw.Draw(s).rounded_rectangle((24,35,56,45),5,fill=(*pos[rng.integers(5)],255)); P.alpha_composite(s.rotate(rng.uniform(0,180),Image.BICUBIC),(int(x),int(max(0,y-40))))
    P=P.crop((40,0,W*2+40,200)).resize((W,100),Image.LANCZOS); cien(b,P,(0,0),dy=2,r=2,al=.35); b.paste(P,(0,0),P)
def tlo(rng,st):
    a=grad(W,H,ST[st][0],.35); yy,xx=np.mgrid[0:H,0:W]; a+=np.exp(-(((xx-1130)/460)**2+((yy-290)/290)**2))[...,None]*np.array(ST[st][1],float); b=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    o=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(o)
    for _ in range(24): x,y,r=rng.uniform(0,W),rng.uniform(90,H),rng.uniform(12,54); d.ellipse((x-r,y-r,x+r,y+r),fill=(255,180,215,int(rng.uniform(12,36))))
    o=o.filter(ImageFilter.GaussianBlur(5)); b.paste(o,(0,0),o); return b
def napis(b,linie,x,cy,mw,maxs,ob,pod=True,mh=270):
    s=maxs
    while True:
        f=F('titan-one',s); w=max(f.getbbox(l,stroke_width=0)[2] for l in linie); lh=s*1.02
        if (w<=mw and lh*len(linie)<=mh) or s<50: break
        s-=2
    h=lh*len(linie); y0=cy-h/2-(16 if pod else 0); O=Image.new('L',(W*S,H*S)); do=ImageDraw.Draw(O); f2=F('titan-one',s*S); G=Image.new('RGBA',(W,H))
    for i,l in enumerate(linie):
        y=(y0+lh*(i+.5))*S; do.text((x*S,y),l,font=f2,anchor='lm',fill=255,stroke_width=round(s*.082*S)); M=Image.new('L',(W*S,H*S)); ImageDraw.Draw(M).text((x*S,y),l,font=f2,anchor='lm',fill=255); M=M.resize((W,H),Image.LANCZOS)
        yy=np.clip((np.arange(H)-(y0+lh*i))/lh,0,1); kol=np.stack([np.interp(yy,[0,.5,.8,1],c) for c in ((255,255,255,255),(255,255,196,172),(255,255,222,210))],-1); g=Image.fromarray(np.broadcast_to(kol[:,None,:],(H,W,3)).astype(np.uint8)).convert('RGBA'); g.putalpha(M); G.alpha_composite(g)
    O=O.resize((W,H),Image.LANCZOS); q=Image.new('RGBA',(W,H),(*ob,255)); q.putalpha(O); cien(b,q,(0,0),dy=11,r=10,al=.6); q2=Image.new('RGBA',(W,H),(*[int(v*.72) for v in ob],255)); q2.putalpha(O); b.paste(q2,(0,7),q2); b.paste(q,(0,0),q); b.paste(G,(0,0),G)
    if pod: ImageDraw.Draw(b).text((x+4,y0+h+34),'SWEET SHOP',font=F('figtree',33),anchor='lm',fill=(255,196,220))
# słodycze za pralinką: (co, rozmiar, x, y, obrót, lustro)
TYL=[[('o_lizak',400,985,318,6,False),('o_makaronik',210,1390,384,8,False)],[('o_paczek',300,1350,220,0,False),('o_cukierek',220,985,372,-6,False)],[('o_lod',400,1372,300,-8,False),('o_cukierek',210,968,360,12,True)],[('o_serce',390,985,322,14,True),('o_makaronik2',210,1392,372,0,False)],
     [('o_babeczka',330,1352,300,4,False),('o_makaronik',200,975,372,-10,True)],[('o_lizak',400,1392,322,-10,True),('o_makaronik2',200,975,366,0,False)],[('o_serce',390,1386,326,-8,False),('o_cukierek',210,972,366,0,False)],[('o_paczek',270,975,300,20,True),('o_lod',390,1392,306,-10,False)]]
L=[('weryfikacja','Weryfikacja','weryfikacja','info'),('powitania','Witamy!','osoby','info'),('zaproszenia','Zaproszenia','zaproszenie','info'),('topka-zaproszen','Topka|Zaproszeń','topka','info'),('regulamin','Regulamin','regulamin','info'),('ogloszenia','Ogłoszenia','megafon','info'),('konkursy','Konkurs','konfetti','sklep'),('wybierz-pingi','Wybierz|Pingi','dzwonek','info'),('nasza-kadra','Nasza|Kadra','kadra','ekipa'),('rekrutacja','Rekrutacja','olowek','ekipa'),('partnerstwa','Partnerstwa','wspolpraca','info'),('oszusci','Oszuści','oszust','uwaga'),('blacklista','Blacklista','zakaz','uwaga'),
 ('stworz-ticket','Stwórz|Ticket','ticket','sklep'),('nasze-produkty','Nasze|Produkty','koszyk','sklep'),('wyszukaj-produkt','Wyszukaj|Produkt','lupa','sklep'),('metody-platnosci','Metody|Płatności','karta','sklep'),('restock','Restock','pudelko','sklep'),('promocje','Promocja','procent','sklep'),
 ('ticket-zamowienie','Zamówienie','koszyk','sklep'),('ticket-pomoc','Pomoc','support','info'),('ticket-reklamacja','Reklamacja','uwaga','uwaga'),('ticket-wspolpraca','Współpraca','link','info'),('ticket-nagroda','Odbierz|Nagrodę','prezent','sklep'),('ticket-oszust','Zgłoś|Oszusta','oszust','uwaga'),('ticket-odwolanie','Odwołanie','mlotek','uwaga'),('ticket-podanie','Twoje|Podanie','olowek','ekipa'),('transkrypt','Transkrypt','folder','ekipa'),
 ('legit-check','Legit Check','legit','zaufanie'),('opinie','Opinie','gwiazda','zaufanie'),('zaznacz-reakcje','Czy Jesteśmy|Legit?','serce','zaufanie'),('dzienne-lc','Dzienne|Legitki','kalendarz','zaufanie'),('panel-klienta','Panel|Klienta','osoba','sklep'),('wylosuj-znizke','Wylosuj|Zniżkę','kostka','sklep'),('propozycje','Propozycje','zarowka','info'),
 ('panel-sprzedawcy','Panel|Sprzedawcy','portfel','ekipa'),('rozliczenia','Rozliczenia','pieniadze','ekipa'),('panel-rozliczen','Panel|Rozliczeń','bank','ekipa'),('panel-ownera','Panel|Ownera','korona','ekipa'),('zmiany','Zmiany|W Ekipie','zmiana','ekipa'),('awanse','Awans','awans','ekipa'),('serwer-zapasowy','Serwer|Zapasowy','klodka','info')]
def rob(i):
    plik,tyt,ik,st=L[i]; rng=np.random.default_rng(100+i); b=tlo(rng,st)
    for n,s,x,y,ob,l in TYL[(i*3+i//8)%8]: klej(b,spr(n,s,ob,l),x,y)
    klej(b,spr('b_'+ik,318),1182,312,dy=20,r=20,al=.55); polewa(b,rng,ST[st][2],ST[st][3]); napis(b,tyt.split('|'),70,292,760,150,ST[st][4]); b.save(WY+plik+'.jpg',quality=88,optimize=True,progressive=True); return plik
if __name__=='__main__':
    os.makedirs(WY,exist_ok=True); w=[i for i,x in enumerate(L) if not sys.argv[1:] or x[0] in sys.argv[1:]]
    with ProcessPoolExecutor(3) as p: print(len(list(p.map(rob,w))))

