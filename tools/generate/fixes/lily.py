# lily.py : lay the water lily flat: plane fitted to the green pad faces, rigid turn, pads' underside on y=0
import numpy as np,glbio as G
m=G.load('../out/s_lily/s_lily_raw.glb');T=G.texels(m);ok=~np.isnan(T[...,0]);P=T[ok];r,g,b=m['im'][ok].astype(float).T;v0=m['v'].astype(float)
f=m[[k for k in ('f','i','idx','faces') if k in m][0]].reshape(-1,3).astype(int);t=v0[f];N=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.linalg.norm(N,axis=1);k=A>0;N=N[k]/A[k][:,None];A=A[k]
N=N*np.sign(N[:,1])[:,None];s_=[(A*((N@d)>.94)).sum() for d in N[::9]];w=N[::9][int(np.argmax(s_))]
for _ in range(8): c=(N@w)>.94;w=(N[c]*A[c][:,None]).sum(0);w/=np.linalg.norm(w)
print('tilt',np.degrees(np.arccos(w[1])).round(1),'share of surface',(A[c].sum()/A.sum()).round(2))
y=np.array([0,1.,0]);a=np.cross(w,y);s=np.linalg.norm(a);a/=s;K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);R=np.eye(3)+s*K+(1-w[1])*K@K
v=m['v']@R.T;q=(P@R.T)
# every pad's underside down to one level
from scipy.spatial import cKDTree
t=v[f];nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(nn,axis=1);ny=nn[:,1]/np.maximum(ar,1e-12);cen=t.mean(1);fl=np.median(P[(r>g*1.4)&(b>g*1.05)]@R.T,0);rad=np.hypot(cen[:,0]-fl[0],cen[:,2]-fl[2]);k=(ny<-.9)&(rad>.16);U_=cen[k];w_=ar[k];print('flower',fl.round(2),'under faces',k.sum(),'heights',np.percentile(U_[:,1],(5,50,95)).round(3))
def H(p,s=.07):
    d2=((p[:,None,[0,2]]-U_[None][:,:,[0,2]])**2).sum(2);d2-=d2.min(1,keepdims=True);W=np.exp(-d2/(2*s*s))*w_;return (W*U_[:,1]).sum(1)/W.sum(1)
h=H(v);e=.01;gx=(H(v+[e,0,0])-H(v-[e,0,0]))/(2*e);gz=(H(v+[0,0,e])-H(v-[0,0,e]))/(2*e);v=v.copy();v[:,1]-=h;NN=m['n']@R.T;NN[:,0]+=gx*NN[:,1];NN[:,2]+=gz*NN[:,1];NN/=np.maximum(np.linalg.norm(NN,axis=1),1e-9)[:,None]
v[:,[0,2]]-=(v[:,[0,2]].min(0)+v[:,[0,2]].max(0))/2;m['v']=v.astype('f4');m['n']=NN.astype('f4');print(v.min(0).round(3),v.max(0).round(3));G.save(m,'../out/s_lily/s_lily.glb',94)
