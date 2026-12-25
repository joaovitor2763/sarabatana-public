# hairw.py : weight() of hairblend.py on its own, for refill2.py : A's head slowly becomes B's back hair (blend of the two distance fields), so there is no cut. Writes A's kept face centres and the new patch
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
R=__file__.rsplit('/',1)[0]+'/../../models3d/'; a,b=R+'before/aim3.glb',R+'hero_body.glb'; rng=np.random.default_rng(0); S=[]
ss=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
for p in (a,b):
    m=glbio.load(p); v,f,n=m['v'],m['f'],m['n']; g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); ar=np.linalg.norm(g,axis=1); k=rng.choice(len(f),900000,p=ar/ar.sum()); r=rng.random((len(k),2)); r[r.sum(1)>1]=1-r[r.sum(1)>1]; w=np.c_[1-r.sum(1),r][...,None]
    P=(v[f[k]]*w).sum(1); N=(n[f[k]]*w).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; uv=(m['uv'][f[k]]*w).sum(1); H,W=m['im'].shape[:2]; c=m['im'][np.clip((uv[:,1]*H).astype(int),0,H-1),np.clip((uv[:,0]*W).astype(int),0,W-1)]; S.append((P,N,c,v,f))
horn=np.concatenate([P[(P[:,1]>.70)&(c[:,0]-c[:,2]>105)&(c[:,1]<190)] for P,N,c,_,_ in S]); hT=cKDTree(horn[::20]); T=[cKDTree(s[0]) for s in S]
def weight(q):
    front=np.interp(q[:,1],[.5,.66,.74,.80],[-.01,-.01,.03,.06]); w=ss((front-q[:,2])/.045)*ss((q[:,1]-.503)/.03); ear=1-(1-ss((.175-np.abs(q[:,0]))/.04))*ss((.765-q[:,1])/.07); return w*ear*ss((hT.query(q,workers=6)[0]-.012)/.03)
