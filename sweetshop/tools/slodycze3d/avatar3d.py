# kręcący się cukierek (pętla bez przeskoku: 72° = jeden pasek): python avatar3d.py <od> <do>
import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
KL=20; nowa(); g=cukierek(); g.rotation_euler=(math.radians(20),math.radians(-24),math.radians(14))
studio((0,-9,1),(0,0,0),70,440,440,28,watki=1); swiatlo((-4,-5,6),(0,0,0),3.2,620,(1,.97,.95)); swiatlo((5,-4,2),(0,0,0),3,170,(1,.75,.88)); swiatlo((2,5,4),(0,0,0),3,520,(1,.55,.78)); swiatlo((-5,3,-1),(0,0,0),2.5,200,(1,.8,.95))
for i in range(int(sys.argv[1]),int(sys.argv[2])):
    for o in g.children: o.rotation_euler=(math.radians(72*i/KL),0,0)
    render(os.path.join(WY,f'k_{i:02d}.png'))
