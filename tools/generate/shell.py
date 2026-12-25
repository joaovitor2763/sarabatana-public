# shell.py in.post.bin out.post.bin : keep only the surface that can be seen from outside, so that decimation spends its triangles on it
import sys,time,numpy as np; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
t0=time.time(); b=np.memmap(sys.argv[1],np.uint8,'r'); V,F,M,res=np.frombuffer(b[:16],'<i4'); o=16
v=np.frombuffer(b[o:o+12*V],'<f4').reshape(-1,3); o+=12*V; f=np.frombuffer(b[o:o+12*F],'<i4').reshape(-1,3); o+=12*F; tail=b[o:]
c=(v[f[:,0]]+v[f[:,1]]+v[f[:,2]])/3; ND=200; k=np.arange(ND)+.5; ph=np.arccos(1-2*k/ND); th=np.pi*(1+5**.5)*k; dirs=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1).astype('f4')
from concurrent.futures import ThreadPoolExecutor
P=900 # a little coarser than the voxels, so that the outer wall has no pinholes
def look(d):
    a=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); a/=np.linalg.norm(a); e=np.cross(d,a); x=((c@a.astype('f4')+.9)*P).astype(np.int32); y=((c@e.astype('f4')+.9)*P).astype(np.int32); z=c@d; W=int(1.8*P)+2; q=x.astype(np.int64)*W+y
    B=np.full(W*W,9,'f4'); np.minimum.at(B,q,z); return z<B[q]+1.3/P
cnt=np.zeros(F,np.uint8)
with ThreadPoolExecutor(5) as ex:
    for r in ex.map(look,dirs): cnt+=r
s=np.zeros(V,bool); s[f[cnt>=2].ravel()]=True
for _ in range(5): m=s[f].any(1); s[f[m].ravel()]=True   # crevices next to seen skin stay
keep=s[f].all(1); g=f[keep]
L=connected_components(coo_matrix((np.ones(2*len(g),np.uint8),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(V,V)),False)[1][g[:,0]]; n=np.bincount(L); g=g[n[L]>400]  # crumbs seen through a hole
print('  faces %d, hidden %.0f%%, %.0f s'%(F,100*(1-len(g)/F),time.time()-t0))
with open(sys.argv[2],'wb') as w: np.array([V,len(g),M,res],'<i4').tofile(w); v.tofile(w); g.astype('<i4').tofile(w); np.asarray(tail).tofile(w)
