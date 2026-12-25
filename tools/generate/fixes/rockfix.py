# rockfix.py in.glb out.glb : lay the sloping base flat; bring the back of the rock to the colour of the front
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
i,o=sys.argv[1:3]; m=glbio.load(i); v=m['v'].astype(float); f=m['f']; g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); ar=np.linalg.norm(g,axis=1); n=g/(ar[:,None]+1e-12); c=v[f].mean(1)
d=(n[:,1]<-.85)&(c[:,1]<.35); up=-(n[d]*ar[d,None]).sum(0); 
for _ in range(20): k=(n@(up/np.linalg.norm(up)))<-.985; k&=c[:,1]<.35; up=-(n[k]*ar[k,None]).sum(0)
up/=np.linalg.norm(up); print('base normal',up.round(3),'tilt',np.degrees(np.arccos(up[1])).round(1),'base area',ar[k].sum().round(3))
a=np.cross(up,[0,1,0]); s=np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); R=np.eye(3)+K+K@K*((1-up[1])/s**2); v=v@R.T; m['n']=(m['n']@R.T).astype('f4'); u=np.unique(f); q=v[u]; lo,hi=q.min(0),q.max(0); v-=[(lo[0]+hi[0])/2,np.percentile(q[:,1],.3),(lo[2]+hi[2])/2]; m['v']=v.astype('f4')
X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok].astype(float); rock=(C[:,0]>C[:,1]+16)&(C[:,2]>C[:,1]-.42*C[:,1])&(C[:,0]-C[:,1]<100)&((C.max(1)-C.min(1))>28)&(C.min(1)<182); q=np.where(rock)[0]; r=np.random.default_rng(0).permutation(q)[:60000]; sub=q[::15]
low=C[r][cKDTree(P[r]).query(P[sub],k=700,workers=6)[1]].mean(1); d2,j=cKDTree(P[sub]).query(P[q],k=6,workers=6); w=1/(d2+1e-4); L=(low[j]*w[...,None]).sum(1)/w.sum(1)[:,None]; fr=P[q,2]>np.percentile(P[q,2],70); T=np.median(L[fr],0); print('front',T.round(),'back',np.median(L[~fr],0).round()); C[q]*=1-.8*np.clip((182-C[q].min(1))/22,0,1)[:,None]*(1-T/L)
im=np.zeros_like(m['im']); im[ok]=C; z=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=np.clip(im[z[0],z[1]],0,255).astype('f4'); glbio.save(m,o)
