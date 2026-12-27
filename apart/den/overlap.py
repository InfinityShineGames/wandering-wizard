import json,gzip,base64,struct,re,subprocess,numpy as np
from scipy.spatial import cKDTree
J=json.load(open('site/models.json'));C={}
def M(k):
    if k not in C:
        b=gzip.decompress(base64.b64decode(J[k]));nv,ni=struct.unpack('<ii',b[:8]);V=np.frombuffer(b,np.uint8,nv*16,8).reshape(-1,16);C[k]=(V[:,:6].copy().view('<i2').reshape(-1,3)/4000.,V[:,6:9].copy().view('i1')/127.)
    return C[k]
def W(m,x,y,z,d=0,s=1):
    P,N=M(m);c,q=np.cos(d),np.sin(d);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);return P@R.T*s+[x,y,z],N@R.T
L0=[('bear',-.35,.042,-.425,0,.86),('cub',-.446,.064,-.118,3.02),('cub',-.34,.066,-.103,3.42),('volen',.325,.004,-.03,.55),('bed',-.35,.002,-.42),('block',0,0,0),('snow',0,0,0),('trunk',0,0,0)]
for name,L in(('굴',L0),):
    X=[(q[0]+str(round(q[1],2)),)+W(*q) for q in L];T=[cKDTree(x[1]) for x in X]
    for i in range(len(X)):
        for j in range(len(X)):
            if i==j:continue
            d,n=T[j].query(X[i][1],distance_upper_bound=.12);ok=n<len(X[j][1]);p=X[i][1][ok];v=X[j][1][n[ok]];e=((p-v)*X[j][2][n[ok]]).sum(1);bad=e<-.006
            if bad.sum()>12:print(name,X[i][0],'in',X[j][0],int(bad.sum()),'깊이cm',round(-e.min()*100,1),p[bad].mean(0).round(2))
