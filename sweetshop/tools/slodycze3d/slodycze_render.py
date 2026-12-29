import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
co=sys.argv[1]; R=int(sys.argv[2]) if len(sys.argv)>2 else 800; pr=int(sys.argv[3]) if len(sys.argv)>3 else 64
nowa(); lens=70; cam=(0,-9,1.4); cel=(0,0,0)
if co=='lizak': g=lizak(); g.rotation_euler=(math.radians(4),math.radians(16),math.radians(-14)); cel=(-.35,0,-1.0); cam=(-.35,-11,.2)
if co=='cukierek': g=cukierek(); g.rotation_euler=(math.radians(20),math.radians(-24),math.radians(14)); cam=(0,-9,1)
if co=='paczek': g=paczek(); g.rotation_euler=(math.radians(50),math.radians(-8),math.radians(20)); cam=(0,-9,1); lens=85
if co=='babeczka': g=babeczka(); cam=(0,-9,2.2); cel=(0,0,.12); lens=80
studio(cam,cel,lens,R,R,pr)
swiatlo((-4,-5,6),(0,0,0),3.2,620,(1,.97,.95)); swiatlo((5,-4,2),(0,0,0),3,170,(1,.75,.88)); swiatlo((2,5,4),(0,0,0),3,520,(1,.55,.78)); swiatlo((-5,3,-1),(0,0,0),2.5,200,(1,.8,.95))
render(os.path.join(WY,f'o_{co}.png'))
