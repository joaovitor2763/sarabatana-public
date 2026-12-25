# ogrefix.py in out : melts the invented second ears into the moss, closes the hole inside the belt buckle
import sys,numpy as np,glbio as G
from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import spsolve; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree
m=G.load(sys.argv[1]);v,f=m['v'],m['f'];q,inv=np.unique(np.round(v,5),axis=0,return_inverse=True);inv=inv.ravel();n=len(q);H,W=m['im'].shape[:2]
px=np.clip((m['uv']*[W,H]).astype(int),0,[W-1,H-1]);c=m['im'][px[:,1],px[:,0]];col=np.zeros((n,3));np.add.at(col,inv,c);col/=np.bincount(inv,minlength=n)[:,None]
x,y,z=q.T;notmoss=col[:,0]-col[:,1]>14;box=(abs(x)>.135)&(abs(x)<.215)&(z>-.07)&(z<.008)&(y>.645)&(y<.725);s=box&notmoss
F=inv[f];e=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0);e=e[e[:,0]!=e[:,1]];I=np.r_[e[:,0],e[:,1]];J=np.r_[e[:,1],e[:,0]];A=coo_matrix((np.ones(len(I)),(I,J)),(n,n)).tocsr()
s=((A@s.astype(float))>0)&box|s;L=diags(np.asarray(A.sum(1)).ravel())-A;k=np.where(s)[0];o=np.where(~s)[0];print('melted',len(k),'left',(s&(x<0)).sum())
Q=q.copy();Q[k]=np.stack([spsolve(L[k][:,k].tocsc(),-(L[k][:,o]@q[o,i])) for i in range(3)],1);out=np.sign(Q[k]*[1,0,0]);
cz,cy=np.array([[-.052,.700],[-.022,.706],[-.004,.682],[-.036,.676],[-.062,.668],[-.016,.655],[-.046,.648]]).T;d2=np.min(np.hypot(Q[k][:,2:3]-cz,Q[k][:,1:2]-cy),1);edge=np.asarray((L[k][:,o]!=0).sum(1)).ravel()>0;Q[k]+=out*(.003+.019*np.sqrt(np.clip(1-(d2/.021)**2,0,1)))[:,None]*np.where(edge,.35,1)[:,None];print('move',np.linalg.norm(Q-q,axis=1).max())
t=Q[F];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);N=np.zeros((n,3));[np.add.at(N,F[:,i],fn) for i in range(3)];N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;ch=np.zeros(n,bool);ch[k]=1;ch|=(A@ch.astype(float))>0;m['v']=Q[inv].astype('f4');m['n'][ch[inv]]=N[inv][ch[inv]]
fs=s[F].any(1)&(np.minimum.reduce(notmoss[F],axis=1)|s[F].all(1));fs=s[F].sum(1)>=1;m2=dict(m);m2['f']=f[fs];X=G.texels(m2);K=np.isfinite(X[...,0]);moss=(~s)&(col[:,1]>col[:,0]*.86)&(col[:,2]<col[:,1]*.6)&(y>.55);T=cKDTree(Q[moss]);d,i=T.query(X[K],k=24);w=1/(d+.012)**2;w/=w.sum(1)[:,None];mc=(col[moss][i]*w[...,None]).sum(1);g=gaussian_filter(np.random.default_rng(5).normal(0,1,(H,W)),2);g/=g.std();dt=np.min(np.hypot(X[K][:,2:3]-cz,X[K][:,1:2]-cy),1);m['im'][K]=mc*(1+.05*g[K,None])*(1.03-.22*np.clip(1-abs(dt-.019)/.009,0,1))[:,None];print('texels',K.sum(),mc.mean(0))
# a leather plate behind the buckle
bx=(-.032,.030);by=(.352,.408);near=v[(v[:,0]>-.12)&(v[:,0]<-.07)&(v[:,1]>.355)&(v[:,1]<.41)&(v[:,2]>0)];leather=(abs(v[:,0]+.09)<.02)&(abs(v[:,1]-.382)<.012)&(v[:,2]>.08);j=np.where(leather)[0];j=j[np.argsort(-v[j,2])][:1];print('belt front',near[:,2].max(),'uv from',v[j],m['im'][px[j,1],px[j,0]])
zb=near[:,2].max()+.004;p=np.array([[bx[0],by[0],zb],[bx[1],by[0],zb],[bx[1],by[1],zb],[bx[0],by[1],zb]],'f4');b=len(v);m['v']=np.vstack([m['v'],p]);m['n']=np.vstack([m['n'],np.tile([0,0,1],(4,1))]).astype('f4');m['uv']=np.vstack([m['uv'],np.repeat(m['uv'][j],4,0)]);m['f']=np.vstack([f,[[b,b+1,b+2],[b,b+2,b+3]]])
G.rebuild(m,sys.argv[2])
