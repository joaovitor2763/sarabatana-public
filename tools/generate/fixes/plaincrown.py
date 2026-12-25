# plaincrown.py in.glb out.glb : distant kapok: leaves and flower hearts in the crown take the pink around them, so tinting does not make spots
import sys,numpy as np,glbio; from scipy.spatial import cKDTree
m=glbio.load(sys.argv[1]); X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok].astype(float); H=m['v'][:,1].max(); r,g,b=C.T
pink=(r-g>70)&(b-g>12); T=cKDTree(P[pink][::3]); d,j=T.query(P,k=40,workers=6); near=d[:,25]<.045*H
cream=(C.min(1)>150)&(C.max(1)-C.min(1)<60); brown=(C.mean(1)<105)&(r>=g-4)&(g-b<45)
spot=~pink&near&~cream&~brown&(P[:,1]>.5*H)&((g-b>38)|(b<g)); green=(g>=r-14)&(g-b>45)&(P[:,1]>.42*H)&(d[:,5]<.12*H); orange=(r-b>70)&(r-g>30)&(b<g+6)&(P[:,1]>.5*H)&(d[:,5]<.05*H); spot|=green|orange; print('texels repainted',spot.sum(),'of',len(C)); C[spot]=np.median(C[pink][::3][j[spot]],1); 
from scipy.ndimage import distance_transform_edt
im=np.zeros_like(m['im']); im[ok]=C; n=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=im[n[0],n[1]].astype('f4'); glbio.save(m,sys.argv[2])
