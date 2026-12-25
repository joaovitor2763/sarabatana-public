# core.py in.post.bin out.post.bin : put a smaller solid body inside hollow parts, so that a leftover opening shows a surface and not the dark inside
import sys,time,numpy as np; from scipy import ndimage as nd; from skimage.measure import marching_cubes
t0=time.time(); b=np.memmap(sys.argv[1],np.uint8,'r'); V,F,M,res=np.frombuffer(b[:16],'<i4'); o=16
v=np.frombuffer(b[o:o+12*V],'<f4').reshape(-1,3); o+=12*V; f=np.frombuffer(b[o:o+12*F],'<i4').reshape(-1,3); o+=12*F; tail=b[o:]
P=v[np.unique(f)]; h=.004; pad=12; lo=P.min(0)-pad*h; sh=np.ceil((P.max(0)-lo)/h).astype(int)+pad; occ=np.zeros(sh,bool); occ[tuple(((P-lo)/h).astype(int).T)]=True
hit=np.zeros(sh,np.uint8); dirs=[(i,j,k) for i in (-1,0,1) for j in (-1,0,1) for k in (-1,0,1) if (i,j,k)!=(0,0,0)]; N=44   # how many of 26 directions meet the shell within N steps
for d in dirs:
    a=np.zeros(sh,bool); s=occ.copy(); n=int(N/np.linalg.norm(d))
    for _ in range(n): s=np.roll(s,d,(0,1,2)); a|=s
    hit+=a
D=nd.distance_transform_edt(~occ); ins=(hit>=24)&(D>1); ins=nd.binary_opening(ins,iterations=2); dd=np.where(ins,D,0); G=nd.gaussian_filter((dd>3.2).astype('f4'),1.2); L,k=nd.label(G>.5); sz=np.bincount(L.ravel()); G[np.isin(L,np.where(sz<150)[0])]=0; print('  bodies',(sz[1:]>=150).sum(),'%.0fs'%(time.time()-t0))
vv,ff,_,_=marching_cubes(G,.5); X=(vv*h+lo+h/2).astype('f4'); n=np.cross(X[ff[:,1]]-X[ff[:,0]],X[ff[:,2]]-X[ff[:,0]]); vol=(X[ff[:,0]]*n).sum(); 
if vol<0: ff=ff[:,::-1]
np.savez(sys.argv[2]+'.core.npz',X=X,F=ff,lo=v[np.unique(f)].min(0),hi=v[np.unique(f)].max(0)); H=ff.astype('<i4')+V
with open(sys.argv[2],'wb') as w: np.array([V+len(X),F+len(H),M,res],'<i4').tofile(w); v.tofile(w); X.tofile(w); f.tofile(w); H.astype('<i4').tofile(w); np.asarray(tail).tofile(w)
