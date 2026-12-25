# housefix.py in out : leaf house: warm lit window panes; wall seen between the leaves at the sides and back becomes leaf shadow green
import sys,glbio,numpy as np
from scipy.ndimage import gaussian_filter,binary_dilation
m=glbio.load(sys.argv[1]);X=glbio.texels(m);x,y,z=np.moveaxis(X,-1,0);a=m['im'];ok=~np.isnan(x);r,g,b=np.moveaxis(a,-1,0)
s=x*.88-z*.47;w=x*.47+z*.88;R=np.hypot(s-.06,y-.3106)
pane=ok&(R<.068)&(w>.1)&(w<.5)&((g>.6*r)|(a.min(-1)>150))
pane=binary_dilation(pane,iterations=2)&(~ok|((R<.068)&(w>.1)))
print('pane texels',pane.sum(),'depth',np.percentile(w[pane&ok],[1,50,99]).round(3))
q=np.clip(1-R/.07,0,1);q=np.nan_to_num(q)[...,None];lit=np.array([255,176,46.])*(1-q)+np.array([255,222,110.])*q
a[pane]=lit[pane]
ang=np.degrees(np.arctan2(x,z+.06));wall=ok&(y>.445)&(np.abs(ang)>62)&(r>g*1.25)&(r-b>60)&(np.hypot(x,z+.06)<.36)&(y<.6)
# keep orange leaf veins: only wide areas count
W=gaussian_filter(wall.astype(float),6);wall&=W>.7;f=np.clip(gaussian_filter(wall.astype(float),3)*np.clip((np.nan_to_num(y)-.445)/.025,0,1),0,1)[...,None];L=(a@np.array([.3,.59,.11]))[...,None]
print('wall texels',wall.sum());a[:]=a*(1-f)+f*np.array([78,110,34.])*np.clip(L/150,.6,1.15)
m['im']=a;glbio.save(m,sys.argv[2])
