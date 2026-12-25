# cutfaces.py in.glb out.glb faces tex : fewer triangles picked by shape, same picture layout, no torn seams
import sys,numpy as np,glbio as G,fast_simplification as fs
from PIL import Image; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
m=G.load(sys.argv[1]);p,I=m['v'].astype(float),m['f'].astype(int);n=len(p);q,w=np.unique(np.round(p,5),axis=0,return_inverse=True);w=w.ravel();F=w[I];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);I,F=I[ok],F[ok]
_,uw=np.unique(np.c_[w,np.round(m['uv'],5)],axis=0,return_inverse=True);uw=uw.ravel();ch=connected_components(coo_matrix((np.ones(2*len(I)),(uw[I[:,[0,1]].ravel()],uw[I[:,[1,2]].ravel()])),(uw.max()+1,)*2),False)[1][uw]
_,_,col=fs.simplify(q.astype('f4'),F.astype('i4'),target_count=int(sys.argv[3]),agg=int((sys.argv+[3])[5]) if len(sys.argv)>5 else 3,return_collapses=True);V,g_,mp=fs.replay_simplification(q.astype('f4'),F.astype('i4'),col);grp=mp[w]
d=np.linalg.norm(p-V[np.clip(grp,0,None)],axis=1);key={}
for i in np.argsort(-d): key[(grp[i],ch[i])]=i
M=mp[F];k=(M[:,0]!=M[:,1])&(M[:,1]!=M[:,2])&(M[:,0]!=M[:,2]);src,T=I[k],M[k];_,u=np.unique(np.sort(T,1),axis=0,return_index=True);src,T=src[u],T[u];out=np.array([[key[(T[r,c],ch[src[r,c]])] for c in range(3)] for r in range(len(T))])
used,inv=np.unique(out,return_inverse=True);X=V[grp[used]];f=inv.reshape(-1,3);tr=V[T];fn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);N=np.zeros((len(V),3));[np.add.at(N,T[:,i],fn) for i in range(3)];N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
nn=m['n'][used]*.5+N[grp[used]];nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-12;ts=int(sys.argv[4]);im=np.asarray(Image.fromarray(np.clip(m['im'],0,255).astype('u1')).resize((ts,ts),Image.LANCZOS)).astype(float)
m.update(v=X.astype('f4'),n=nn.astype('f4'),uv=m['uv'][used],f=f,im=im);G.rebuild(m,sys.argv[2]);import os;print(os.path.basename(sys.argv[2]),len(f),'faces',len(used),'points',os.path.getsize(sys.argv[2])//1024,'kB')
