# mushfix.py in out : mushroom house: two windows with swapped colours, stray red mark and diamond, white leftovers behind the balcony
import sys,glbio,numpy as np
from scipy.ndimage import binary_dilation as dil,gaussian_filter as gf
m=glbio.load(sys.argv[1]);X=np.nan_to_num(glbio.texels(m),nan=9.);a=m['im'];x,y,z=np.moveaxis(X,-1,0);ok=x<8
L=a@np.array([.3,.59,.11])
for cx,cy,cz,nx,nz,ds,dt,sl,th in((.21,.29,-.145,.68,-.72,-.003,-.005,.1,-.012),(-.18,.457,.017,-.67,.73,-.003,-.0015,.27,-.018)):
    n=np.array([nx,0,nz]);n/=np.linalg.norm(n);u=np.array([n[2],0,-n[0]]);D=X-np.array([cx,cy,cz]);s=D@u-ds;t=y-cy-dt;w=D@n-sl*s;R=np.hypot(s,t);near=ok&(abs(w)<.055)
    pane=near&(R<.052)&(w<th);ring=near&(R<.076)&~pane&(a[...,2]<105)&(a[...,0]-a[...,2]>45)
    print('pane',pane.sum(),'ring',ring.sum());q=np.clip(1-R/.055,0,1)[...,None];lit=np.array([255,172,44.])*(1-q)+np.array([255,218,100.])*q
    br=np.array([150,86,52.])*np.clip(L/np.median(L[ring]),.6,1.3)[...,None]
    for k,c in((dil(ring,iterations=2)&(ring|~ok),br),(dil(pane,iterations=2)&(pane|~ok),lit)): a[k]=c[k] if k is not None else 0
d=np.linalg.norm(X-np.array([.183,.381,-.176]),axis=-1);e=np.linalg.norm(X-np.array([.167,.337,-.2]),axis=-1)
wall=np.median(a[(d>.055)&(d<.09)&(a[...,2]>110)],0);fr=np.linalg.norm(X-np.array([.21,.285,-.145]),axis=-1)<.079;k=((d<.05)|(e<.025))&~fr&(a[...,2]<118)&ok;k=dil(k,iterations=5)&((d<.055)|(e<.03)|~ok)&~fr;print('mark',k.sum(),wall);a[k]=wall
k=ok&(y>.27)&(y<.54)&(z>.03)&(z<.215)&(a[...,2]>.90*a[...,0])&(a.min(-1)>140);print('white',k.sum(),np.percentile(X[k],[5,50,95],axis=0).round(2).tolist() if k.any() else '');a[dil(k,iterations=2)]=np.array([214,160,108.])
m['im']=a;glbio.save(m,sys.argv[2])
