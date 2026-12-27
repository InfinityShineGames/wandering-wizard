# 돌려도 안 보이는 면(뒤, 바닥)을 덜어 낸다
import struct,sys,gzip,base64,json,numpy as np
J=json.load(open('site/models.json'))
for k in('blockA','blockB','snowA','snowB'):
    b=gzip.decompress(base64.b64decode(J[k]));nv,ni=struct.unpack('<ii',b[:8]);V=np.frombuffer(b,np.uint8,nv*16,8).reshape(-1,16);I=np.frombuffer(b,np.uint32,ni,8+nv*16).reshape(-1,3)
    P=V[:,:6].copy().view('<i2').reshape(-1,3)/4000;c=P[I];d=(c[...,2].max(1)<-2.43)|(c[...,1].max(1)<-.52)|((c[...,0].min(1)>3.13)&False)
    I=I[~d];u,inv=np.unique(I,return_inverse=True);o=struct.pack('<ii',len(u),I.size)+V[u].tobytes()+inv.astype('<u4').tobytes();J[k]=base64.b64encode(gzip.compress(o,9)).decode();print(k,ni//3,len(I),P.min(0),P.max(0))
json.dump(J,open('site/models.json','w'));print(sum(map(len,J.values()))/1e6,'MB')
