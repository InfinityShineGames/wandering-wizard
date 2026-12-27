import json,gzip,base64,struct,re,subprocess,numpy as np
from scipy.spatial import cKDTree
J=json.load(open('site/models.json'));C={}
def M(k):
    if k not in C:
        b=gzip.decompress(base64.b64decode(J[k]));nv,ni=struct.unpack('<ii',b[:8]);V=np.frombuffer(b,np.uint8,nv*16,8).reshape(-1,16);C[k]=(V[:,:6].copy().view('<i2').reshape(-1,3)/4000.,V[:,6:9].copy().view('i1')/127.)
    return C[k]
def W(m,x,y,z,d=0,s=1):
    P,N=M(m);c,q=np.cos(d),np.sin(d);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);return P@R.T*s+[x,y,z],N@R.T
L0=[('beast',-1.1,-.012,-.85),('tail',-1.1,-.012,-.85),('cubA',.28,.002,.02,.30),('cubB',.74,.002,-.34,-.45),('shed',-1.36,0,.22,.06),('stoneB',3.12,0,-.42,.7),('rope',0,0,0),('fig',0,0,0),('block',0,0,0)]+[('pellet2' if i%2 else 'pellet',x,0,z,i*1.9+.4,1.3-.1*i) for i,(x,z) in enumerate([[-2.62,-.10],[-2.42,.10],[-2.36,-.28],[-2.78,-.42],[-2.12,-.10]])]+[('chalk',x,.004,z,d,1.15) for x,z,d in [[3.55,.02,0],[3.78,-.16,2.1],[3.40,-.20,4.0],[3.66,.20,1.1]]]
for name,L in(('굴',L0),):
    X=[(q[0]+str(round(q[1],2)),)+W(*q) for q in L];T=[cKDTree(x[1]) for x in X]
    for i in range(len(X)):
        for j in range(len(X)):
            if i==j:continue
            d,n=T[j].query(X[i][1],distance_upper_bound=.12);ok=n<len(X[j][1]);p=X[i][1][ok];v=X[j][1][n[ok]];e=((p-v)*X[j][2][n[ok]]).sum(1);bad=e<-.006
            if bad.sum()>12:print(name,X[i][0],'in',X[j][0],int(bad.sum()),'깊이cm',round(-e.min()*100,1),p[bad].mean(0).round(2))
