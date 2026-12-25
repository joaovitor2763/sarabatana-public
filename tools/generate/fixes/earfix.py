# earfix.py in out : brute, melts the invented second pair of ears into the cape (membrane between the cape and the skull), paints it cape red
import sys,numpy as np,glbio as G
from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import spsolve; from scipy.ndimage import gaussian_filter
m=G.load(sys.argv[1]); v,f=m['v'],m['f']; q,inv=np.unique(np.round(v,5),axis=0,return_inverse=True); inv=inv.ravel(); n=len(q)
x,y,z=q[:,0],q[:,2]*-1,q[:,1]; H,W=m['im'].shape[:2]; px=np.clip((m['uv']*[W,H]).astype(int),0,[W-1,H-1]); c=m['im'][px[:,1],px[:,0]]; col=np.zeros((n,3)); np.add.at(col,inv,c); col/=np.bincount(inv,minlength=n)[:,None]
red=(col[:,0]-col[:,1]>45); box=(abs(x)>.092)&(abs(x)<.19)&(y>-.098)&(y<.05)&(z>.655)&(z<.76); s=box&red
F=inv[f]; e=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); e=e[e[:,0]!=e[:,1]]; I=np.r_[e[:,0],e[:,1]]; J=np.r_[e[:,1],e[:,0]]
A=coo_matrix((np.ones(len(I)),(I,J)),(n,n)).tocsr(); deg=np.asarray(A.sum(1)).ravel(); L=diags(deg)-A; k=np.where(s)[0]; o=np.where(~s)[0]; print('verts melted',len(k),'colour',col[s].mean(0))
nb=np.unique(J[np.isin(I,k)&~np.isin(J,k)]); print('rim',len(nb),'red rim',red[nb].sum())
Q=q.copy(); Q[k]=np.stack([spsolve(L[k][:,k].tocsc(),-(L[k][:,o]@q[o,i])) for i in range(3)],1); moved=np.linalg.norm(Q-q,axis=1); print('largest move',moved.max())
m['v']=Q[inv].astype('f4'); N=np.zeros((n,3)); t=Q[F]; fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); [np.add.at(N,F[:,i],fn) for i in range(3)]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; ch=np.zeros(n,bool); ch[k]=1; ch[nb]=1; m['n'][ch[inv]]=N[inv][ch[inv]]
# paint: texels of the melted faces, colour from the clean cape just behind
base=dict(m); base['v']=v; fs=s[F].sum(1)>=2; cp=(~s)&red&(y>.05)&(y<.11)&(z>.60)&(abs(x)<.2); tone=np.median(col[cp],0); print('cape tone',tone,cp.sum()); m2=dict(m); m2['f']=f[fs]; X=G.texels(m2); K=np.isfinite(X[...,0]); g=np.random.default_rng(3).normal(0,1,(H,W)); g=gaussian_filter(g,1.2); g/=g.std(); m['im'][K]=tone+g[K,None]*[3,1.6,1.6]
G.save(m,sys.argv[2])
