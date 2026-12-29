# pralinki z ikoną panelu na banery: python pralinki_banery.py od do
import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from slodycze import *
RUB=lin('#ff5fa2'); MLE=lin('#8f4a2c'); BCZ=lin('#ffe6cf'); JAS=lin('#ffb3d3')
L='weryfikacja osoby zaproszenie topka regulamin megafon konfetti dzwonek kadra olowek wspolpraca oszust zakaz ticket koszyk lupa karta pudelko procent support uwaga link prezent mlotek folder legit gwiazda serce kalendarz osoba kostka zarowka portfel pieniadze bank korona zmiana awans klodka'.split()
STYL=[(RUB,BIEL),(BCZ,ROZ),(MLE,JAS)]
if __name__=='__main__':
    for i in range(int(sys.argv[1]),min(int(sys.argv[2]),len(L))):
        n=L[i]; b,z=STYL[i%3]; nowa(); g=pralinka(n,b,z,i%2==1,N=560); g.rotation_euler=(math.radians(-30),math.radians(16),math.radians(10))
        studio((0,-.4,9.2),(0,.0,.05),104,520,520,30,watki=1,sila=.6); swiatlo((-4,2,6),(0,0,0),3,360,(1,.97,.95)); swiatlo((4,-3,4),(0,0,0),3,130,(1,.8,.9))
        render(os.path.join(WY,f'b_{n}.png'))
