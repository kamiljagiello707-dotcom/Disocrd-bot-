import numpy as np,cv2
Z=np.load('litery.npz'); L={chr(int(k)):Z[k] for k in Z.files}; WYS,LIN,CAP=760,560,430
_p={}
def profil(z):
    if z not in _p:
        m=cv2.dilate(L[z],np.ones((61,1),np.uint8)); w=m.shape[1]; a=m.any(1)
        _p[z]=(np.where(a,m.argmax(1),10**6),np.where(a,w-m[:,::-1].argmax(1),-10**6))
    return _p[z]
def napis(t,odst=20,spacja=190):
    kawalki=[]
    for s in t.split(' '):
        s=s[:1]+s[1:].replace('S','s').replace('Ś','ś')
        x=0; pop=None; c=np.zeros((WYS,sum(L[z].shape[1]+60 for z in s)+10),np.uint8); kon=0
        for z in s:
            l,p=profil(z); w=L[z].shape[1]
            if pop: x=max(x+int((pop[0]-l).max())+odst,x+pop[1]-int(.34*min(pop[1],w)))
            c[:,x:x+w]|=L[z]; pop=(p,w); kon=max(kon,x+w)
        kawalki.append(c[:,:kon])
    r=[kawalki[0]]
    for k in kawalki[1:]: r+=[np.zeros((WYS,spacja),np.uint8),k]
    return np.hstack(r)
