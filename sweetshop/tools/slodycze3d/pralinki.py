import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
RUB=lin('#ff5fa2'); MLE=lin('#8f4a2c'); BCZ=lin('#ffe6cf')
KAT=[('p_nitro',RUB,BIEL,0),('p_monety',MLE,lin('#ffb3d3'),1),('p_vpn',BCZ,ROZ,0),('p_discord',RUB,BIEL,1),('p_stream',MLE,lin('#ffb3d3'),0),('p_konta',BCZ,ROZ,1),('p_gry',RUB,BIEL,0),('p_social',MLE,lin('#ffb3d3'),1),('p_klucze',BCZ,ROZ,0),('p_ai',RUB,BIEL,1)]
tryb=sys.argv[1]; nowa()
if tryb=='box':
    W,H,pr=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); dx,dy=2.72,2.72
    for i,(n,b,z,k) in enumerate(KAT):
        x=(i%5-2)*dx; y=(.5-(i//5))*dy; g=pralinka(n,b,z,bool(k),N=520); p=papilotka(bool(k)); 
        for o in (g,p): o.location=(x,y,0)
    # dno i ścianki pudełka
    def plyta(sx,sy,sz,poz,kol,rad=.12,**kw):
        bpy.ops.mesh.primitive_cube_add(size=1,location=poz); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=rad; b.segments=5; o.data.materials.append(mat(kol,**kw)); 
        for f in o.data.polygons: f.use_smooth=True
        return o
    d=dict(rough=.42,coat=.35,sss=0); BX=lin('#ff7db4'); WN=lin('#5c1035')
    plyta(15.0,6.2,.2,(0,0,-.55),WN,.02,rough=.6,coat=0,sss=0)
    for y in (3.05,-3.05): plyta(15.6,.30,1.5,(0,y,.05),BX,**d)
    for x in (7.35,-7.35): plyta(.30,6.34,1.46,(x,0,.03),BX,**d)
    for i in range(4): plyta(.07,5.8,.62,((i-1.5)*dx,0,-.18),lin('#ff9fca'),.02,rough=.6,coat=0,sss=0)
    plyta(14.4,.07,.62,(0,0,-.18),lin('#ff9fca'),.02,rough=.6,coat=0,sss=0)
    plyta(90,70,.2,(0,0,-.82),lin('#ffb8d6'),.02,rough=.5,coat=.2,sss=0)
    studio((0,-8.6,24.5),(0,-.10,0),56,W,H,pr,przez=False,watki=4,sila=.45)
    swiatlo((-9,-3,12),(0,0,0),6,1500,(1,.96,.94)); swiatlo((10,6,8),(0,0,0),5,700,(1,.75,.88)); swiatlo((0,-12,7),(0,0,0),5,260,(1,.85,.92))
    render(os.path.join(WY,'o_box.png'))
else:
    for i,(n,b,z,k) in enumerate(KAT[int(sys.argv[2]):int(sys.argv[3])]):
        nowa(); g=pralinka(n,b,z,bool(k),N=420); g.rotation_euler=(math.radians(0),0,math.radians(0))
        studio((0,-2.6,8.6),(0,.02,.1),118,256,256,48,watki=2,sila=.6); swiatlo((-4,1,6),(0,0,0),3,330,(1,.97,.95)); swiatlo((4,-3,4),(0,0,0),3,120,(1,.8,.9))
        render(os.path.join(WY,f'e_{n}.png'))
