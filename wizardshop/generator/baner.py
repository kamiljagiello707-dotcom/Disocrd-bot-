import cv2,numpy as np
from uklad import napis,CAP,LIN,WYS
T=cv2.imread('tlo.png').astype(np.float32); TR=cv2.GaussianBlur(T,(0,0),3); H,W=T.shape[:2]
SX,BAZA=1619,380
def rysuj(linie,cap=108,odstep=38):
    linie=[linie] if isinstance(linie,str) else linie; n=len(linie); mx=[1150] if n==1 else [1040]*(n-1)+[1110]
    N=[napis(t) for t in linie]; cap=min([cap if n==1 else min(cap,96)]+[m*CAP/x.shape[1] for m,x in zip(mx,N)]); k=cap/CAP
    o=T.copy(); A=np.zeros((H,W),np.float32); G=np.zeros((H,W),np.float32)
    for i,m in enumerate(N):
        b=BAZA-(n-1-i)*(cap+max(odstep,cap*.42)); w,h=round(m.shape[1]*k),round(WYS*k); a=cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
        x,y=round(SX-w/2),round(b-LIN*k); A[y:y+h,x:x+w]=np.maximum(A[y:y+h,x:x+w],a); q=int(b-cap-cap*.2); G[q:int(b+cap*.2)]=((np.arange(q,int(b+cap*.2))-(b-cap))/cap).clip(-.1,1.05)[:,None]
    c=cv2.GaussianBlur(cv2.warpAffine(A,np.float32([[1,0,-8*cap/108],[0,1,11*cap/108]]),(W,H)),(0,0),1.6)*.57
    o*=1-c[...,None]
    kol=np.stack([TR[...,0]*.163+198.4+11*G,TR[...,1]*.389+50.4+47.9*G,TR[...,2]*-.098+196.2+17*G],2)
    o=o*(1-A[...,None])+kol*A[...,None]; return o.clip(0,255).round().astype(np.uint8),round(cap)
