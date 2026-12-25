# hairblend.py A.glb B.glb out.npz : A's head slowly becomes B's back hair (blend of the two distance fields), so there is no cut. Writes A's kept face centres and the new patch
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
a,b,o=sys.argv[1:]; rng=np.random.default_rng(0); S=[]
ss=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
for p in (a,b):
    m=glbio.load(p); v,f,n=m['v'],m['f'],m['n']; g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); ar=np.linalg.norm(g,axis=1); k=rng.choice(len(f),900000,p=ar/ar.sum()); r=rng.random((len(k),2)); r[r.sum(1)>1]=1-r[r.sum(1)>1]; w=np.c_[1-r.sum(1),r][...,None]
    P=(v[f[k]]*w).sum(1); N=(n[f[k]]*w).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; uv=(m['uv'][f[k]]*w).sum(1); H,W=m['im'].shape[:2]; c=m['im'][np.clip((uv[:,1]*H).astype(int),0,H-1),np.clip((uv[:,0]*W).astype(int),0,W-1)]; S.append((P,N,c,v,f))
horn=np.concatenate([P[(P[:,1]>.70)&(c[:,0]-c[:,2]>105)&(c[:,1]<190)] for P,N,c,_,_ in S]); hT=cKDTree(horn[::20]); T=[cKDTree(s[0]) for s in S]
def weight(q):
    front=np.interp(q[:,1],[.5,.66,.74,.80],[-.01,-.01,.03,.06]); w=ss((front-q[:,2])/.045)*ss((q[:,1]-.503)/.03); ear=1-(1-ss((.175-np.abs(q[:,0]))/.04))*ss((.765-q[:,1])/.07); return w*ear*ss((hT.query(q,workers=6)[0]-.012)/.03)
def sd(i,q):
    d,j=T[i].query(q,k=6,workers=6); e=((q[:,None]-S[i][0][j])*S[i][1][j]).sum(2); s=np.where((e*np.exp(-(d/(d[:,:1]+.0015))**2)).sum(1)>=0,1,-1); near=np.abs((e/np.maximum(d,1e-9))[:,0])>.3; x=s*d[:,0]; m=d[:,0]<.004; x[m]=(e.mean(1))[m]; return x
h=.0025; lo,hi=np.array([-.23,.47,-.28]),np.array([.25,.87,.12]); ax=[np.arange(lo[i],hi[i],h) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); sh=G.shape[:3]; q=G.reshape(-1,3); w=weight(q); use=w>0; u=np.where(use)[0]; near=np.minimum(T[0].query(q[u],workers=8,distance_upper_bound=.045)[0],T[1].query(q[u],workers=8,distance_upper_bound=.045)[0])<.045; u=u[near]
F=np.full(len(q),np.nan); F[u]=(1-w[u])*sd(0,q[u])+w[u]*sd(1,q[u]); F=F.reshape(sh); vv,ff,_,_=marching_cubes(np.nan_to_num(F,nan=1),0,mask=~np.isnan(F)); 
V=vv*h+lo; wV=weight(V); t=wV[ff].min(1)>.0005; ff=ff[t]; g=np.cross(V[ff[:,1]]-V[ff[:,0]],V[ff[:,2]]-V[ff[:,0]]); j=T[1].query(V[ff].mean(1))[1]
if (g*S[1][1][j]).sum()<0: ff=ff[:,::-1]
L=connected_components(coo_matrix((np.ones(2*len(ff)),(np.r_[ff[:,0],ff[:,1]],np.r_[ff[:,1],ff[:,2]])),(len(V),)*2),False)[1][ff[:,0]]; c=np.bincount(L); ff=ff[c[L]>1500]; print('patch',len(ff),'faces, pieces',(c>1500).sum(),'dropped bits',((c>0)&(c<=1500)).sum())
C=S[0][3][S[0][4]].mean(1); wa=weight(C); on=cKDTree(V[np.unique(ff)]).query(C)[0]; keep=(wa<.07); print('A keeps',keep.sum(),'of',len(keep))
i=np.unique(ff,return_inverse=True); np.savez(o,A=C[keep],V=V[i[0]],F=i[1].reshape(-1,3))
