# refill.py joined_light.glb A.glb B.glb out.glb : colour every texel of the joined mesh from the nearest texel of A or B (whichever surface it lies on)
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
j,a,b,o=sys.argv[1:5]; import hairw; m=glbio.load(j);
w=hairw.weight(m['v']); PA,NA=hairw.S[0][0],hairw.S[0][1]; ed=(w>0)&(w<.3); q=m['v'][ed]; d_,i_=hairw.T[0].query(q,k=8,workers=6); ww=np.exp(-(d_/(d_[:,:1]+.001))**2)[...,None]
nn=(NA[i_]*ww).sum(1)/ww.sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; off=(((q[:,None]-PA[i_])*nn[:,None]).sum(2)*ww[...,0]).sum(1)/ww[...,0].sum(1); ok_=(np.abs(off)<.006)&((m['n'][ed]*nn).sum(1)>.2); print('edge points',ed.sum(),'snapped',ok_.sum(),'offset p95',np.percentile(np.abs(off),95).round(4))
t=np.where(ok_,hairw.ss((w[ed]-.10)/.18),1)[:,None]; m['v'][ed]=q-nn*off[:,None]*(1-t); n2=nn*(1-t)+m['n'][ed]*t; m['n'][ed]=n2/np.linalg.norm(n2,axis=1,keepdims=True)
X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; best=None
for p in (a,b):
    s=glbio.load(p); Y=glbio.texels(s); k=~np.isnan(Y[...,0]); d,i=cKDTree(Y[k]).query(P,k=3,workers=6); w=1/(d+1e-5); c=(s['im'][k][i]*w[...,None]).sum(1)/w.sum(1)[:,None]
    best=(d[:,0],c,None) if best is None else (np.minimum(d[:,0],best[0]),best[1]*(1-hairw.ss(hairw.weight(P)*2.2))[:,None]+c*hairw.ss(hairw.weight(P)*2.2)[:,None])
print('texels',ok.sum(),'distance p99',np.percentile(best[0],99).round(5),'max',best[0].max().round(5)); im=np.zeros_like(m['im']); im[ok]=best[1]; i=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=im[i[0],i[1]]; glbio.save(m,o); print('saved',o.split('/')[-1])
