import json,gzip,base64,struct,re,subprocess,numpy as np
from scipy.spatial import cKDTree
J=json.load(open('site/models.json'));C={}
def M(k):
    if k not in C:
        b=gzip.decompress(base64.b64decode(J[k]));nv,ni=struct.unpack('<ii',b[:8]);V=np.frombuffer(b,np.uint8,nv*16,8).reshape(-1,16);C[k]=(V[:,:6].copy().view('<i2').reshape(-1,3)/4000.,V[:,6:9].copy().view('i1')/127.)
    return C[k]
def W(m,x,y,z,d=0,s=1):
    P,N=M(m);c,q=np.cos(d),np.sin(d);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);return P@R.T*s+[x,y,z],N@R.T
src=open('scene.js').read()
def by(x,z):
    y=1.72-.72*x;y=1.98+(y-1.98)*.18 if y>1.98 else y;return .1+(y-.1)*.35 if y<.1 else y
A=[('bear',-.43,.07,-.43),('bones',.56,.004,-.15,.5,1.05),('skull',.98,.003,-.18,.35),('fish',1.2,.003,-.02,.15,1.3),('honey',-1.0,.004,.09,.4),('mush',.27,0,-.84,0,1.15),('bedA',-.45,.002,-.45),('blockA',0,0,0),('snowA',0,0,0),('trunk',0,0,0),('saplA',2.02,by(2.02,-1.62),-1.62)]
B=[('bear',-.43,.046,-.43),('blockB',0,0,0),('snowB',0,0,0),('trunk',0,0,0),('saplB',2.02,by(2.02,-1.62),-1.62),('bedB',-.45,.002,-.45)]
for name,L in(('A',A),('B',B)):
    X=[(q[0],)+W(*q) for q in L];T=[cKDTree(x[1]) for x in X]
    for i in range(len(X)):
        for j in range(len(X)):
            if i==j:continue
            d,n=T[j].query(X[i][1],distance_upper_bound=.12);ok=n<len(X[j][1]);p=X[i][1][ok];v=X[j][1][n[ok]];e=((p-v)*X[j][2][n[ok]]).sum(1);bad=e<-.008
            if bad.sum()>12:print(name,X[i][0],'in',X[j][0],int(bad.sum()),'깊이cm',round(-e.min()*100,1),p[bad].mean(0).round(2))
