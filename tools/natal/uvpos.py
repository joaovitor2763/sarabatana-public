"""For each pixel of a figure's skin: where it lies on the body (3), which way it faces (3) and how much each bone holds it."""
import json,base64,numpy as np
import pathlib
from scipy.ndimage import distance_transform_edt as edt
R=str(pathlib.Path(__file__).resolve().parents[2]/'a')+'/'
def load(f):
    j=json.load(open(R+f'fig_{f}.json'));b=lambda k,t:np.frombuffer(base64.b64decode(j[k]),t)
    P=b('p','<i2').reshape(-1,3)/32767*j['s'];uv=b('uv','<u2').reshape(-1,2)/65535;J=b('j','u1').reshape(-1,4);W=b('w','u1').reshape(-1,4)/255;I=b('i','<u4' if j['wide'] else '<u2').reshape(-1,3)
    N=b('n','i1').reshape(-1,3)/127
    return j,P,uv,J,W,I,N
def raster(f,S=1024,pad=4):
    j,P,uv,J,W,I,N=load(f);names=[b[0] for b in j['bones']];nb=len(names)
    D=np.zeros((len(P),nb),'f4');
    for k in range(4): np.add.at(D,(np.arange(len(P)),J[:,k]),W[:,k])
    A=np.concatenate([P,N,D],1).astype('f4');out=np.zeros((S,S,A.shape[1]),'f4');m=np.zeros((S,S),bool);tid=np.zeros((S,S),'i4')
    U=uv*S-.5
    for t,(a,b,c) in enumerate(I):
        p=U[[a,b,c]];x0,y0=np.floor(p.min(0)-.6).astype(int);x1,y1=np.ceil(p.max(0)+.6).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9: continue
        u=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d;v=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d
        e=.08;q=(u>-e)&(v>-e)&(u+v<1+e)
        if not q.any(): continue
        u=u[q][:,None];v=v[q][:,None];out[Y[q],X[q]]=A[a]*(1-u-v)+A[b]*u+A[c]*v;m[Y[q],X[q]]=True;tid[Y[q],X[q]]=t
    ix=edt(~m,return_indices=True)[1];out=out[ix[0],ix[1]];tid=tid[ix[0],ix[1]]
    return out, names
