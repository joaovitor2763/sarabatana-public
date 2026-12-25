# cutout.py in.png out.png : transparent background for a drawing on a plain light backdrop
import sys,numpy as np; from PIL import Image; from scipy import ndimage as nd
a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]
e=np.zeros((h,w),bool); e[:24]=e[-24:]=1; e[:,:24]=e[:,-24:]=1; A=np.c_[np.ones(e.sum()),x[e]/w,y[e]/h,(x[e]/w)**2,(y[e]/h)**2]; k=np.linalg.lstsq(A,a[e],rcond=None)[0]; bg=np.stack([np.ones((h,w)),x/w,y/h,(x/w)**2,(y/h)**2],-1)@k
d=np.abs(a-bg).max(-1); print('edge difference',d[e].max().round(1)); near=d<14; l,n=nd.label(near); ids=np.unique(l[e&near]); out=np.isin(l,ids[ids>0])
s=np.bincount(l.ravel()); inner=[i for i in range(1,n+1) if i not in ids and s[i]>250 and d[l==i].mean()<6]; print('closed gaps opened',len(inner)); out|=np.isin(l,inner)
fg=nd.binary_opening(nd.binary_erosion(~out,iterations=1),iterations=1); al=np.clip(nd.gaussian_filter(fg.astype(float),.9)*1.0,0,1); solid=nd.binary_erosion(fg,iterations=2); i=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True); rgb=np.where((al>.98)[...,None],a,a[i[0],i[1]])
Image.fromarray(np.dstack([rgb,al*255]).round().astype('u1')).save(sys.argv[2])
