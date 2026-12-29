# makaronik, lizak-serce, lód: python slodycze2.py <co>
import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as G
def makaronik(kol=lin('#ff8fbf'),krem=BIEL):
    t=np.linspace(0,2*np.pi,720,endpoint=False); cz=[]
    for zn in (1,-1):
        F=np.linspace(.001,np.pi/2,120); T,P=np.meshgrid(t,F); r=1.12*np.sin(P)**.8; z=zn*(.22+.44*np.cos(P)**.75); cz.append(siatka(np.stack([r*np.cos(T),r*np.sin(T),z],-1),None,zamU=True,m=mat(kol,rough=.38,coat=.25,sss=.2)))
        # „stopka” ciasteczka
        u=np.linspace(0,2*np.pi,40,endpoint=False); T,U=np.meshgrid(t,u); RN=np.random.default_rng(5); fa=sum(RN.uniform(.3,1)*np.sin(k*t+RN.uniform(0,6)) for k in range(24,70,3))/9; nr=1.10+.030*fa; q=.095+.012*fa
        cz.append(siatka(np.stack([(nr+q*np.cos(U))*np.cos(T),(nr+q*np.cos(U))*np.sin(T),zn*.20+q*np.sin(U)*.95],-1),None,zamU=True,zamV=True,m=mat(kol*.86,rough=.6,coat=0,sss=.2)))
    F=np.linspace(.001,np.pi-.001,90); T,P=np.meshgrid(t,F); s=np.sign(np.cos(P))*np.abs(np.cos(P))**.6; cz.append(siatka(np.stack([1.13*np.sin(P)**.30*np.cos(T),1.13*np.sin(P)**.30*np.sin(T),.21*s],-1),None,zamU=True,m=mat(krem,rough=.35,coat=.3,sss=.35)))
    return grupa(cz,'makaronik')
def serce(kol=ROZ,N=900):
    g=np.linspace(-1.35,1.35,N); X,Y=np.meshgrid(g,g); y=Y+.12; W=(X**2+y**2-1)**3-X**2*y**3 # serce
    M=W<0; d=np.minimum(edt(M)*(g[1]-g[0]),.46); h=.46*np.sqrt(np.clip(1-(1-d/.46)**2,0,1)); h=G(h,3)
    w=np.clip(np.sin((X*.8+Y)*7.0)*3+.5,0,1); K=mix(np.broadcast_to(kol,(N,N,3)),np.broadcast_to(BIEL,(N,N,3)),w); cz=[]
    for zn in (1,-1):
        o=siatka(np.stack([X,-zn*(h-.012)*1.0,Y],-1),K,m=mat(attr=True,rough=.10,sss=.25)); me=o.data; import bmesh; b=bmesh.new(); b.from_mesh(me); H=h.ravel(); b.verts.ensure_lookup_table(); bmesh.ops.delete(b,geom=[v for v in b.verts if H[v.index]<.012],context='VERTS'); b.to_mesh(me); b.free(); cz.append(o)
    t2=np.linspace(0,2*np.pi,48,endpoint=False); zz=np.linspace(-.85,-3.5,60); TT,ZZ=np.meshgrid(t2,zz); q=.085; st=smooth(np.abs(((TT/(2*np.pi)+ZZ*1.1)%1)-.5)*2,.62,.70); KK=mix(np.broadcast_to(BIEL,(*TT.shape,3)),np.broadcast_to(JROZ,(*TT.shape,3)),st)
    cz.append(siatka(np.stack([q*np.cos(TT),q*np.sin(TT),ZZ],-1),KK,zamU=True,m=mat(attr=True,rough=.35,coat=.3)))
    return grupa(cz,'serce')
def lod():
    t=np.linspace(0,2*np.pi,900,endpoint=False); u=np.linspace(0,1,500); T,U=np.meshgrid(t,u); r=.05+.78*U
    k=np.maximum(np.abs(np.sin(9*T+U*11)),np.abs(np.sin(9*T-U*11)))**14; rr=r*(1+.045*k*np.clip(U*3,0,1)); z=-2.55+2.05*U; wf=lin('#e8a458'); K=mix(np.broadcast_to(wf*.78,(*T.shape,3)),np.broadcast_to(lin('#f4bd74'),(*T.shape,3)),k)
    cz=[siatka(np.stack([rr*np.cos(T),rr*np.sin(T),z],-1),K,zamU=True,m=mat(attr=True,rough=.55,coat=.08,sss=.1))]
    def kula(R,x,y,zc,kol,seed):
        F=np.linspace(.001,np.pi-.001,260); T,P=np.meshgrid(np.linspace(0,2*np.pi,520,endpoint=False),F); S=np.random.default_rng(seed); n=sum(S.uniform(.3,1)*np.sin(a*T+b*P*2+S.uniform(0,6)) for a,b in S.integers(2,14,(16,2)))/16; fb=np.exp(-((P-2.0)/.22)**2)*(.10+.05*np.sin(7*T+seed)+.035*np.sin(13*T)); q=R*(1+.018*n+fb); return siatka(np.stack([x+q*np.sin(P)*np.cos(T),y+q*np.sin(P)*np.sin(T),zc+q*.93*np.cos(P)],-1),None,zamU=True,m=mat(kol,rough=.42,coat=.18,sss=.35))
    cz+= [kula(.92,0,0,.0,lin('#ff7db5'),3),kula(.72,.02,0,1.02,lin('#fff0e6'),8)]
    ms=[mat(k,rough=.25,coat=.6,sss=.05) for k in (ROZ,lin('#7b3fe4'),lin('#ffd23e'),lin('#5fd3c6'),MALINA)]
    for i in range(46):
        a=RNG.uniform(0,2*np.pi); b=RNG.uniform(.25,1.5); q=.735; n=np.array([np.sin(b)*np.cos(a),np.sin(b)*np.sin(a),np.cos(b)*.93]); cz.append(posypka(np.array([.02,0,1.02])+q*n,n,ms[i%5]))
    F=np.linspace(.001,np.pi-.001,60); T,P=np.meshgrid(t[::8],F); w=.24; d=1-.16*np.exp(-(P/.35)**2); cz.append(siatka(np.stack([w*d*np.sin(P)*np.cos(T),w*d*np.sin(P)*np.sin(T),1.86+w*d*np.cos(P)],-1),None,zamU=True,m=mat(lin('#c40d3c'),rough=.06,sss=.2)))
    return grupa(cz,'lod')
if __name__=='__main__':
    co=sys.argv[1]; R=int(sys.argv[2]) if len(sys.argv)>2 else 760; nowa(); lens=70; cam=(0,-9,1.4); cel=(0,0,0)
    if co=='makaronik': g=makaronik(); g.rotation_euler=(math.radians(28),math.radians(-16),0); cam=(0,-9,2.2); lens=88
    if co=='makaronik2': g=makaronik(lin('#fff0dc'),ROZ); g.rotation_euler=(math.radians(30),math.radians(18),0); cam=(0,-9,1.2); lens=88
    if co=='serce': g=serce(); g.rotation_euler=(0,math.radians(-14),math.radians(12)); cel=(.35,0,-1.0); cam=(.35,-11,.2)
    if co=='lod': g=lod(); g.rotation_euler=(0,math.radians(12),0); cel=(0,0,-.2); cam=(0,-11,1.2); lens=74
    studio(cam,cel,lens,R,R,56,watki=1); swiatlo((-4,-5,6),(0,0,0),3.2,620,(1,.97,.95)); swiatlo((5,-4,2),(0,0,0),3,170,(1,.75,.88)); swiatlo((2,5,4),(0,0,0),3,520,(1,.55,.78)); swiatlo((-5,3,-1),(0,0,0),2.5,200,(1,.8,.95))
    render(os.path.join(WY,f'o_{co}.png'))
