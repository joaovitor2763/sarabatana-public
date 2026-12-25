# cutpart.py raw.glb side.npy in.post.bin out.post.bin : drop the faces marked in side.npy (faces of raw.glb) from the dense dump, and close the small openings
import sys,numpy as np,trimesh
from scipy.spatial import cKDTree
m=trimesh.load(sys.argv[1],force='mesh',process=False);rv=np.asarray(m.vertices);rf=np.asarray(m.faces);rc=rv[rf].mean(1);side=np.load(sys.argv[2])
b=np.fromfile(sys.argv[3],np.uint8);V,F,M,res=np.frombuffer(b[:16],'<i4');o=16;v=np.frombuffer(b[o:o+12*V],'<f4').reshape(-1,3);o+=12*V;f=np.frombuffer(b[o:o+12*F],'<i4').reshape(-1,3);o+=12*F;tail=b[o:]
c=v[f].mean(1);best=None
for nm,A in (('same',c),('zup',np.c_[c[:,0],c[:,2],-c[:,1]]),('zup2',np.c_[c[:,0],-c[:,2],c[:,1]]),('flip',np.c_[-c[:,0],c[:,1],-c[:,2]])):
    d=cKDTree(rc).query(A[::50])[0];print(nm,np.median(d).round(5),np.percentile(d,99).round(5))
    if best is None or np.median(d)<best[0]: best=(np.median(d),A)
d,i=cKDTree(rc).query(best[1],workers=6);keep=~side[i]; g=f[keep]
def loops(g):
    e=np.r_[g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]].astype(np.int64);k=e[:,0]*V+e[:,1];r=e[:,1]*V+e[:,0];return e[~np.isin(k,r)]
old=set(map(tuple,loops(f)));e=[t for t in map(tuple,loops(g)) if t not in old];nx={}
for a,b_ in e: nx.setdefault(b_,[]).append(a)   # walk against the skin's direction, so the lid faces outward
add=[];newv=[]
while nx:
    s=next(iter(nx));L=[s];cur=s
    while cur in nx:
        n=nx[cur].pop(); 
        if not nx[cur]: del nx[cur]
        if n==s: break
        L.append(n);cur=n
    if len(L)<3: continue
    p=v[L].mean(0);j=V+len(newv);newv.append(p);add+=[(L[q],L[(q+1)%len(L)],j) for q in range(len(L))];print('lid',len(L),p.round(3))
v=np.r_[v,np.array(newv,'f4').reshape(-1,3)];g=np.r_[g,np.array(add,'i4').reshape(-1,3)];print('dropped',(~keep).sum(),'of',F)
with open(sys.argv[4],'wb') as w: np.array([len(v),len(g),M,res],'<i4').tofile(w);v.astype('<f4').tofile(w);g.astype('<i4').tofile(w);tail.tofile(w)
