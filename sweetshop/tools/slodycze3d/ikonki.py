# różowe emotki i ikony rang z kształtów BeachShopu: python ikonki.py
import numpy as np, os
from PIL import Image, ImageFilter
TU=os.path.dirname(os.path.abspath(__file__)); W=os.path.join(TU,'..','..',''); B=os.path.join(TU,'..','..','..','beachshop',''); os.makedirs(W+'emotki',exist_ok=True); os.makedirs(W+'ikony-rang',exist_ok=True)
yy,xx=np.mgrid[0:128,0:128]/127.
def ramp(t,st): p=[s[0] for s in st]; return np.stack([np.interp(t,p,[s[1][k] for s in st]) for k in range(3)],-1)
def cov(n): a=np.asarray(Image.open(B+'emotki/'+n).convert('RGBA')).astype(float)[...,3]; return np.clip((a-34)/221,0,1),np.clip(a/34,0,1)
for n in sorted(os.listdir(B+'emotki')):
    if n in ('film.png','logo.png'): continue
    c,tl=cov(n); ys=np.where(c.max(1)>.3)[0]; t=np.clip((yy*127-ys[0])/max(1,ys[-1]-ys[0]),0,1)*.8+xx*.2
    k=ramp(t,[(0,(255,232,243)),(.4,(255,176,211)),(1,(255,104,168))]); s=np.exp(-((xx*.55+yy-.55)/.055)**2)*.28; k=k+(255-k)*s[...,None]
    ta=tl*(1-c)*.36; A=c+ta; rgb=(k*c[...,None]+np.array([255,95,162.])*ta[...,None])/np.maximum(A,1e-6)[...,None]
    Image.fromarray(np.clip(np.dstack([rgb,A*255]),0,255).round().astype(np.uint8),'RGBA').save(W+'emotki/'+n,optimize=True)
def zmiesc(im,s,m): im=im.crop(im.getbbox()); k=(s-2*m)/max(im.size); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); o=Image.new('RGBA',(s,s)); o.paste(im,((s-im.width)//2,(s-im.height)//2)); return o
ik=Image.open(TU+'/sprite/ikona.webp').convert('RGBA'); zmiesc(ik,128,2).save(W+'emotki/logo.png',optimize=True)
# ikony rang: złoto → róż (jasność zostaje), biel i ciemny obrys bez zmian
import colorsys
for n in sorted(os.listdir(B+'ikony-rang')):
    im=Image.open(B+'ikony-rang/'+n).convert('RGBA'); print(n,im.size)
from PIL import ImageDraw
def rgb2hsv(a): 
    mx=a.max(-1); mn=a.min(-1); d=mx-mn+1e-9; r,g,b=a[...,0],a[...,1],a[...,2]; h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60; return h,np.where(mx>0,d/np.maximum(mx,1e-9),0),mx
for n in sorted(os.listdir(B+'ikony-rang')):
    if n in ('donor.png','media.png'): continue
    if n=='scammer.png': Image.open(B+'ikony-rang/'+n).save(W+'ikony-rang/'+n); continue
    im=Image.open(B+'ikony-rang/'+n).convert('RGBA')
    if n=='coowner.png': # cukierek z obrysem
        s=zmiesc(Image.open(TU+'/sprite/o_cukierek.webp').convert('RGBA'),128,8); m=s.split()[3].filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8)); o=Image.new('RGBA',(128,128),(120,10,66,255)); o.putalpha(m); o.alpha_composite(s); o.save(W+'ikony-rang/'+n,optimize=True); continue
    a=np.asarray(im).astype(float); h,s,v=rgb2hsv(a[...,:3]/255); w=np.clip(1-np.abs(h-42)/26,0,1)>0; w=w&(s>.12)
    # jasność w skali złota: ciemny pomarańcz → malina, jasny żółty → jasny róż
    L=(a[...,0]*.3+a[...,1]*.59+a[...,2]*.11)/255; k=ramp(L,[(0,(48,4,28)),(.22,(110,10,62)),(.55,(232,44,124)),(.72,(255,95,162)),(.86,(255,160,203)),(1,(255,246,250))]); a[...,:3]=np.where(w[...,None],k,a[...,:3])
    if n=='trial.png': # listek w miętowym
        pass
    Image.fromarray(np.clip(a,0,255).round().astype(np.uint8),'RGBA').save(W+'ikony-rang/'+n,optimize=True)
