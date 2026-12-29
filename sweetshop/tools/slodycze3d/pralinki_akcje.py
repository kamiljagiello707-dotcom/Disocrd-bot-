import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
RUB=lin('#ff5fa2'); MLE=lin('#8f4a2c'); BCZ=lin('#ffe6cf'); JAS=lin('#ffb3d3')
L=[('tak',RUB,BIEL,1),('serce',BCZ,ROZ,0),('pusta',None,None,1),('koszyk',RUB,BIEL,0),('karta',BCZ,ROZ,0),('ustawienia',MLE,JAS,1),('pudelko',RUB,BIEL,0),('ticket',RUB,BIEL,0),('osoba',BCZ,ROZ,1),('strzalki',BCZ,ROZ,1)]
for n,b,z,k in L[int(sys.argv[1]):int(sys.argv[2])]:
    nowa()
    if n=='pusta':
        p=papilotka(True,lin('#6b3a2a'),r=.86,h=.36)
        t=np.linspace(0,2*np.pi,200,endpoint=False); u=np.linspace(0,1,20); T,U=np.meshgrid(t,u); siatka(np.stack([U*.9*np.cos(T),U*.9*np.sin(T),-.34+0*T],-1),None,zamU=True,m=mat(lin('#4a2318'),rough=.7,coat=0,sss=0))
    else: g=pralinka(n,b,z,bool(k),N=420)
    studio((0,-2.6,8.6),(0,.02,.1),118,256,256,48,watki=2,sila=.6); swiatlo((-4,1,6),(0,0,0),3,330,(1,.97,.95)); swiatlo((4,-3,4),(0,0,0),3,120,(1,.8,.9))
    render(os.path.join(WY,f'e_{n}.png'))
