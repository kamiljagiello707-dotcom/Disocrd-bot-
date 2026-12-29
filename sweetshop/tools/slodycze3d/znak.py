# avatar (gif + png), ikona i baner serwera, tło zaproszenia, logo
import sys; sys.argv=['x']; from banery import *
import banery as _b; B_KAT=_b.KAT
SW=B_KAT+'/'; os.makedirs(SW+'grafiki',exist_ok=True)
import banery as B
def kwadrat(n):
    yy,xx=np.mgrid[0:n,0:n]/n; r=np.hypot(xx-.5,yy-.46); a=np.stack([np.interp(r,[0,.35,.72],c) for c in ((255,214,92),(150,34,10),(200,108,52))],-1)
    b=Image.fromarray(a.clip(0,255).astype(np.uint8)); o=Image.new('RGBA',(n,n)); d=ImageDraw.Draw(o) # promyki
    for k in range(12):
        t=k*30-8; d.pieslice((-n,-n+.46*n*0,2*n,2*n),t,t+15,fill=(255,255,255,16))
    b.paste(o,(0,0),o); return b
def z_polewa(b,n,seed=4):
    w,h=B.W,B.H; B.W,B.H=n,n; polewa2(b,n,seed); B.W,B.H=w,h
def polewa2(b,n,seed):
    m=Image.new('RGB',(520,520)); m.paste(b.resize((520,520),Image.LANCZOS)); B.W=520; polewa(m,np.random.default_rng(seed),(255,240,236),ST['sklep'][3]); m=m.crop((0,0,520,170)); k=n/520; q=m.resize((n,round(170*k)),Image.LANCZOS); b.paste(q,(0,0))
def cuk(im,n,s):
    im=im.crop(im.getbbox()) if s is None else im; return im
def avatar(n,sprajt,skala):
    b=kwadrat(n); z_polewa(b,n); s=sprajt.resize((round(sprajt.width*skala),round(sprajt.height*skala)),Image.LANCZOS); p=((n-s.width)//2,round(n*.555-s.height/2)); cien(b,s,p,dy=round(n*.035),r=n*.03,al=.55); b.paste(s,p,s); return b
duzy=surowy('o_cukierek'); avatar(1024,duzy,1024*.80/max(duzy.size)).save(SW+'assets/avatar.png',optimize=True); Image.open(SW+'assets/avatar.png').save(SW+'grafiki/ikona-serwera.png',optimize=True)
kl=[Image.open(R1+f'k_{i:02d}.webp').convert('RGBA') for i in range(20)]; bb=[k.getbbox() for k in kl]; bx=(min(x[0] for x in bb),min(x[1] for x in bb),max(x[2] for x in bb),max(x[3] for x in bb)); N=320
fr=[avatar(N*2,k.crop(bx),N*2*.80/max(bx[2]-bx[0],bx[3]-bx[1])).resize((N,N),Image.LANCZOS) for k in kl]
pal=Image.new('RGB',(N*3,N)); [pal.paste(fr[i],(j*N,0)) for j,i in enumerate((0,7,13))]; pal=pal.quantize(200,method=Image.Quantize.MEDIANCUT)
fq=[f.quantize(palette=pal,dither=Image.Dither.FLOYDSTEINBERG) for f in fr]; fq[0].save(SW+'assets/avatar.gif',save_all=True,append_images=fq[1:],duration=70,loop=0,optimize=False,disposal=1)
# logo bez tła: cukierek + napis
def tekst_logo(w,linie,s,ob,odst=.92,sr=True):
    f=F('titan-one',s); h=round(s*odst*len(linie)+s*.8); T=Image.new('RGBA',(w,h)); M=Image.new('L',(w,h)); O=Image.new('L',(w,h)); dm,do=ImageDraw.Draw(M),ImageDraw.Draw(O)
    for i,l in enumerate(linie): y=s*.75+i*s*odst; dm.text((w/2 if sr else s*.12,y),l,font=f,anchor='mm' if sr else 'lm',fill=255); do.text((w/2 if sr else s*.12,y),l,font=f,anchor='mm' if sr else 'lm',fill=255,stroke_width=round(s*.09))
    d=Image.new('RGBA',(w,h),(int(ob[0]*.7),int(ob[1]*.7),int(ob[2]*.7),255)); d.putalpha(ImageChops.offset(O,0,round(s*.05))); T.alpha_composite(d); d=Image.new('RGBA',(w,h),(*ob,255)); d.putalpha(O); T.alpha_composite(d)
    yy=np.arange(h); fz=np.clip((yy-s*.25)/(s*odst*len(linie)),0,1); g=np.stack([np.interp(fz,[0,.45,1],c) for c in ((255,255,255),(255,255,176),(255,255,212))],-1); g=np.broadcast_to(g[:,None,:],(h,w,3)).astype(np.uint8); d=Image.fromarray(g).convert('RGBA'); d.putalpha(M); T.alpha_composite(d); return T
from PIL import ImageChops
L=Image.new('RGBA',(1400,1400)); c=spr('o_cukierek',900); L.alpha_composite(c,((1400-c.width)//2,90)); t=tekst_logo(1400,['Sweet','Shop'],300,(168,14,90)); L.alpha_composite(t,(0,690)); L=L.crop(L.getbbox()); L.thumbnail((1200,1200),Image.LANCZOS); L.save(SW+'grafiki/logo-bez-tla.png',optimize=True)
# baner serwera 960x540 i tło zaproszenia 1920x1080
def szeroki(w,h,plik,logo):
    k=w/1920; W0,H0=1920,round(h/k); B.W,B.H=W0,H0; rng=np.random.default_rng(9); b=tlo(rng,'sklep'); yy,xx=np.mgrid[0:H0,0:W0]
    rz=[('o_lizak',720,190,760,8,False),('o_babeczka',400,520,930,0,False),('o_serce',700,1735,750,-10,False),('o_lod',560,1400,860,-9,False),('o_paczek',430,150,930,-10,True),('o_makaronik',330,1770,960,8,False),('o_cukierek',330,1160,955,0,False),('o_makaronik2',290,850,985,0,False)]
    for n,s,x,y,ob,l in rz: klej(b,spr(n,s,ob,l),x,y,dy=22,r=24,al=.5)
    B.W=960; m=b.resize((960,H0//2),Image.LANCZOS).crop((0,0,960,200)); polewa(m,np.random.default_rng(3),(255,240,236),ST['sklep'][3]); b.paste(m.resize((1920,400),Image.LANCZOS),(0,0))
    if logo: t=tekst_logo(1500,['Sweet Shop'],230,(168,14,90)); cien(b,t,(210,215),dy=14,r=14,al=.5); b.paste(t,(210,215),t); d=ImageDraw.Draw(b); d.text((960,560),'Najsłodsze Ceny Na Discordzie',font=F('figtree',52),anchor='mm',fill=(255,255,255),stroke_width=0)
    b.resize((w,h),Image.LANCZOS).save(SW+'grafiki/'+plik,quality=90,optimize=True)
szeroki(1920,1080,'baner-zaproszenia.jpg',False); szeroki(1920,1080,'baner-serwera.jpg',True)
