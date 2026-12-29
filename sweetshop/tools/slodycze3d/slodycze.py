from baza import *
def lizak(R=1.25,D=.36,n=4,k=1.35,a=ROZ,b=BIEL,kij=2.6):
    nu,nv=900,420; th=np.linspace(0,2*np.pi,nu,endpoint=False); ph=np.linspace(0.0005,np.pi-.0005,nv); T,F=np.meshgrid(th,ph)
    r=np.sin(F)**.62; s=n*T/(2*np.pi)+r*k*1.6; f=np.abs((s%1)-.5)*2 # 0..1 w obrębie zwoju
    rowek=1-smooth(np.minimum(np.abs((s*2)%1-.5)*2,1),.72,1)*.0
    g=np.abs(((s*2)%1)-.5)*2; ridge=(1-g**4)*.055*np.clip(r*1.4,0,1)
    x=R*r*np.cos(T); z=R*r*np.sin(T); y=-np.sign(np.cos(F))*np.abs(np.cos(F))**.8*(D+ridge)
    K=mix(np.broadcast_to(a,(*T.shape,3)),np.broadcast_to(b,(*T.shape,3)),smooth(f,.46,.54))
    o=siatka(np.stack([x,y,z],-1),K,zamU=True,m=mat(attr=True,rough=.12,sss=.25))
    zz=np.linspace(-R*.9,-R*.9-kij,60); t2=np.linspace(0,2*np.pi,48,endpoint=False); TT,ZZ=np.meshgrid(t2,zz); q=.085
    st=smooth(np.abs(((TT/(2*np.pi)+ZZ*1.1)%1)-.5)*2,.62,.70); KK=mix(np.broadcast_to(BIEL,(*TT.shape,3)),np.broadcast_to(JROZ,(*TT.shape,3)),st)
    p=siatka(np.stack([q*np.cos(TT),q*np.sin(TT),ZZ],-1),KK,zamU=True,m=mat(attr=True,rough=.35,coat=.3))
    return grupa([o,p],'lizak')
def cukierek(a=ROZ,b=BIEL,n=5):
    nu=720; t=np.linspace(0,2*np.pi,nu,endpoint=False)
    # środek
    F=np.linspace(.001,np.pi-.001,260); T,P=np.meshgrid(t,F); L=1.0; Rr=.78
    x=-L*np.cos(P); r=Rr*np.sin(P)**.72; s=n*T/(2*np.pi)+x*.55; st=smooth(np.abs((s%1)-.5)*2,.46,.54); K=mix(np.broadcast_to(a,(*T.shape,3)),np.broadcast_to(b,(*T.shape,3)),st)
    m=mat(attr=True,rough=.13,sss=.2); cz=[siatka(np.stack([x,r*np.cos(T),r*np.sin(T)],-1),K,zamU=True,m=m)]
    # skrzydełka papierka
    for zn in (-1,1):
        u=np.linspace(0,1,120); T,U=np.meshgrid(t,u); r0=.17+(.80-.17)*U**.8+.10*np.exp(-(U/.10)**2); pl=1+.16*np.cos(15*T)*smooth(U,.02,.5)
        x=zn*(L*.90+U*.86+.07*np.cos(15*T+1.2)*U); r=r0*pl; s=n*T/(2*np.pi)+zn*(.5+U*.35); st=smooth(np.abs((s%1)-.5)*2,.46,.54)
        K=mix(np.broadcast_to(a,(*T.shape,3)),np.broadcast_to(b,(*T.shape,3)),st)
        o=siatka(np.stack([x,r*np.cos(T),r*np.sin(T)],-1),K,zamU=True,m=m); so=o.modifiers.new('g','SOLIDIFY'); so.thickness=.025; cz.append(o)
    return grupa(cz,'cukierek')
def paczek(pol=ROZ,R=.98,r=.52,ile=90,posy=(BIEL,JROZ,lin('#7b3fe4'),lin('#ffd23e'),lin('#5fd3c6'))):
    nu,nv=360,180; t=np.linspace(0,2*np.pi,nu,endpoint=False); p=np.linspace(0,2*np.pi,nv,endpoint=False); T,P=np.meshgrid(t,p)
    def tor(rr,P,T,nier=0): q=rr*(1+nier); return np.stack([(R+q*np.cos(P))*np.cos(T),(R+q*np.cos(P))*np.sin(T),q*np.sin(P)*.86],-1)
    jasny=np.exp(-((P-np.pi*0)/.42)**2)+np.exp(-((P-2*np.pi)/.42)**2); K=mix(np.broadcast_to(CIASTO,(*T.shape,3)),np.broadcast_to(lin('#f6d9a4'),(*T.shape,3)),np.clip(jasny,0,1)*.8)
    c=siatka(tor(r,P,T,.012*np.sin(5*T+2*P)),K,zamU=True,zamV=True,m=mat(attr=True,rough=.55,coat=.05,sss=.2))
    v=np.linspace(0,1,150); T2,V=np.meshgrid(t,v)
    faOut=.16+.17*np.sin(6*T2)+.10*np.sin(11*T2+1)+.05*np.sin(17*T2); faIn=np.pi+.05+.10*np.sin(5*T2+2)+.06*np.sin(9*T2)
    P2=faOut+(faIn-faOut)*V; brzeg=np.minimum(V,1-V); g=.075*np.clip(brzeg/.05,0,1)**.5
    q=r+g-.012; s=np.stack([(R+q*np.cos(P2))*np.cos(T2),(R+q*np.cos(P2))*np.sin(T2),q*np.sin(P2)*.86],-1)
    pl=siatka(s,None,zamU=True,m=mat(pol,rough=.10,sss=.22)); cz=[c,pl]
    ms=[mat(k,rough=.25,coat=.6,sss=.05) for k in posy]; a=RNG.uniform(0,2*np.pi,ile*4); b=RNG.uniform(.72,2.6,ile*4); wz=[]
    for A,B in zip(a,b):
        q=r+.078; pt=np.array([(R+q*np.cos(B))*np.cos(A),(R+q*np.cos(B))*np.sin(A),q*np.sin(B)*.86])
        if all(np.linalg.norm(pt-w)>.17 for w in wz): wz.append(pt); n=np.array([np.cos(B)*np.cos(A),np.cos(B)*np.sin(A),np.sin(B)]); cz.append(posypka(pt,n,ms[len(wz)%len(ms)]))
        if len(wz)>=ile: break
    return grupa(cz,'paczek')
def posypka(pt,n,m,dl=.075,gr=.030):
    n=Vector(n).normalized(); los=Vector(RNG.normal(size=3)); k=(los-n*los.dot(n)).normalized(); t=np.linspace(0,2*np.pi,14,endpoint=False); f=np.linspace(0.01,np.pi-.01,14); T,F=np.meshgrid(t,f)
    x=gr*np.sin(F)*np.cos(T); y=gr*np.sin(F)*np.sin(T); z=-gr*np.cos(F)+np.sign(-np.cos(F))*dl; o=siatka(np.stack([x,y,z],-1),None,zamU=True,m=m); o.location=pt; o.rotation_euler=k.to_track_quat('Z','Y').to_euler(); return o
def babeczka():
    nu=720; t=np.linspace(0,2*np.pi,nu,endpoint=False); u=np.linspace(0,1,60); T,U=np.meshgrid(t,u); pl=1+.035*np.sign(np.cos(22*T))*np.abs(np.cos(22*T))**.5; r=(.72+.26*U)*pl; z=-1.25+U*.95
    st=smooth(np.cos(22*T),-.25,.25); K=mix(np.broadcast_to(MALINA,(*T.shape,3)),np.broadcast_to(ROZ,(*T.shape,3)),st); cz=[siatka(np.stack([r*np.cos(T),r*np.sin(T),z],-1),K,zamU=True,m=mat(attr=True,rough=.45,coat=.1))]
    F=np.linspace(.001,np.pi/2,60); T,P=np.meshgrid(t,F); cz.append(siatka(np.stack([1.02*np.sin(P)*np.cos(T),1.02*np.sin(P)*np.sin(T),-.36+.35*np.cos(P)],-1),None,zamU=True,m=mat(CIASTO,rough=.6,coat=0)))
    # krem: ślimak z karbami
    obr=3.35; s=np.linspace(0,1,900); a=np.linspace(0,2*np.pi,72,endpoint=False); A,S=np.meshgrid(a,s); fi=S*obr*2*np.pi; Rs=.80*(1-S)**.85-.22*(1-smooth(S,0,.09)); rr=(.34*(1-S)**.55+.02)*np.clip(S/.035,0.02,1)**.5*(1+.13*np.cos(6*A+fi*1.5)); zz=-.18+1.42*S**.92
    x=(Rs+rr*np.cos(A))*np.cos(fi); y=(Rs+rr*np.cos(A))*np.sin(fi); zz=zz+rr*np.sin(A)*.92
    K=mix(np.broadcast_to(lin('#ff8fc0'),(*A.shape,3)),np.broadcast_to(BIEL,(*A.shape,3)),smooth(np.cos(6*A+fi*1.5),.1,.9)*.55); cz.append(siatka(np.stack([x,y,zz],-1),K,zamU=True,m=mat(attr=True,rough=.38,coat=.25,sss=.35)))
    F=np.linspace(.001,np.pi-.001,60); T,P=np.meshgrid(t[::6],F); d=1-.16*np.exp(-(P/.35)**2); q=.27; w=siatka(np.stack([q*d*np.sin(P)*np.cos(T),q*d*np.sin(P)*np.sin(T),1.42+q*d*np.cos(P)],-1),None,zamU=True,m=mat(lin('#c40d3c'),rough=.06,sss=.2)); cz.append(w)
    return grupa(cz,'babeczka')

from PIL import Image, ImageFilter
EM=os.path.join(TU,'..','..','..','beachshop','emotki','')
def znak(n,R=512):
    a=np.asarray(Image.open(EM+n+'.png').convert('RGBA')).astype(float)[...,3]; c=Image.fromarray((np.clip((a-60)/160,0,1)*255).astype(np.uint8)).resize((R,R),Image.LANCZOS).filter(ImageFilter.GaussianBlur(R/170)); return np.clip((np.asarray(c).astype(float)/255-.5)*3.2+.5,0,1)
def pralinka(n,baza=ROZ,zn=BIEL,kolo=False,N=420,H=.52,skala=.80):
    g=np.linspace(-1,1,N); X,Y=np.meshgrid(g,g); e=2.0 if kolo else 4.6
    # siatka kwadratowa rozciągnięta na superelipsę
    m=np.maximum(np.abs(X),np.abs(Y)); d=(np.abs(X)**e+np.abs(Y)**e)**(1/e); k=np.where(d>0,m/np.maximum(d,1e-9),1); PX,PY=X*k,Y*k; r=m
    gora=H*(1-np.clip((r-.80)/.20,0,1)**2.6)*1.0; bok=np.where(r>.985,-.12,0)
    wgl=-.05*smooth(r,.70,.74)*(1-smooth(r,.76,.80)) # rowek dookoła
    A=znak(n); u=((PX/skala+1)/2*511); v=((1-PY/skala)/2*511); ins=(u>=0)&(u<=510)&(v>=0)&(v<=510); ui=np.clip(u,0,510); vi=np.clip(v,0,510); a0=ui.astype(int); b0=vi.astype(int); fu,fv=ui-a0,vi-b0
    a=(A[b0,a0]*(1-fu)*(1-fv)+A[b0,a0+1]*fu*(1-fv)+A[b0+1,a0]*(1-fu)*fv+A[b0+1,a0+1]*fu*fv)*ins
    from scipy.ndimage import gaussian_filter as G
    h=G(a,1.6)**.8; z=gora+wgl+.075*h; K=mix(np.broadcast_to(baza,(N,N,3)),np.broadcast_to(zn,(N,N,3)),smooth(a,.35,.65))
    wierzch=siatka(np.stack([PX,PY,z],-1),K,m=mat(attr=True,rough=.20,coat=.7,sss=.12))
    t=np.linspace(0,2*np.pi,400,endpoint=False); q=(np.abs(np.cos(t))**e+np.abs(np.sin(t))**e)**(-1/e); zz=np.linspace(0,-.35,6); T,Z=np.meshgrid(t,zz); Q=np.broadcast_to(q,T.shape)*(1+0*Z)
    b=siatka(np.stack([Q*np.cos(T),Q*np.sin(T),Z],-1),np.broadcast_to(baza,(*T.shape,3)).copy(),zamU=True,m=mat(attr=True,rough=.25,coat=.5,sss=.1))
    return grupa([wierzch,b],'pralinka')
def papilotka(kolo=False,kol=lin('#3a1a12'),r=1.10,h=.42):
    e=2.0 if kolo else 4.6; t=np.linspace(0,2*np.pi,960,endpoint=False); q=(np.abs(np.cos(t))**e+np.abs(np.sin(t))**e)**(-1/e); u=np.linspace(0,1,14); T,U=np.meshgrid(t,u); f=(r+.16*U)*(1+.022*np.cos(46*T))*np.broadcast_to(q,T.shape)
    return siatka(np.stack([f*np.cos(T),f*np.sin(T),-.35+h*U*1.5],-1),None,zamU=True,m=mat(kol,rough=.55,coat=.1,sss=0))
