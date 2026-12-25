# unknot.py in out x y r : melt a small lump on the back wall (z<0) back into the wall: verts within r of (x,y) relax to the smooth wall fitted from the ring outside
import sys,numpy as np,glbio as G
m=G.load(sys.argv[1]);X,Y,R=map(float,sys.argv[3:6]);v=m['v'].astype(float);f=m['f'].reshape(-1,3).astype(int)
_,w=np.unique(np.round(v,5),axis=0,return_inverse=True);w=w.ravel();n=w.max()+1;p=np.zeros((n,3));p[w]=v;F=w[f]
E=np.unique(np.sort(np.r_[F[:,:2],F[:,1:],F[:,[2,0]]],1),axis=0);E=E[E[:,0]!=E[:,1]]
d=np.hypot(p[:,0]-X,p[:,1]-Y);b=(p[:,2]<.0);S=b&(d<R*1.6);print('inside',(b&(d<R)).sum(),'z',p[b&(d<R),2].min().round(3),p[b&(d<R),2].max().round(3))
k=np.clip((R*1.35-d)/(R*.5),0,1)*b;q=p.copy()
for _ in range(400):
    s=np.zeros_like(q);c=np.zeros(n);np.add.at(s,E[:,0],q[E[:,1]]);np.add.at(s,E[:,1],q[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);q+=(s/np.maximum(c,1)[:,None]-q)*(k*.7)[:,None]
v2=q[w];t=v2[f];N=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.zeros((n,3));[np.add.at(A,w[f[:,j]],N) for j in range(3)];A/=np.maximum(np.linalg.norm(A,axis=1),1e-12)[:,None]
kk=np.clip(k[w]*3,0,1)[:,None];nn=m['n']*(1-kk)+A[w]*kk;m['v']=v2.astype('f4');m['n']=(nn/np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None]).astype('f4');G.save(m,sys.argv[2],94)
