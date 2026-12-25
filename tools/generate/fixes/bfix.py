import numpy as np,glbio
from scipy.ndimage import gaussian_filter
m=glbio.load('../out/s_burrow/s_burrow_v0.glb');T=glbio.texels(m);im=m['im'].astype(float);ok=~np.isnan(T[...,0]);Q=np.nan_to_num(T,nan=9)
def near(c,r): return ok&(np.linalg.norm(Q-np.array(c),axis=-1)<r)
for c in ((.228,.345,-.655),(.222,.44,-.592),(-.308,.39,-.48)):
    k=near(c,.13);p=im[k];g=p[(p[:,1]>p[:,0]*.98)];print(c,len(g),np.percentile(g,[25,50,75],axis=0).round())
k=near((.072,.27,-.76),.075);p=im[k];gr=k&(im[...,1]>im[...,0]*.93);b=p[p[:,1]<p[:,0]*.85];br=np.median(b,0);print('oval texels',gr.sum(),'earth',br)
w=np.clip(gaussian_filter(gr.astype(float),3)*2,0,1)[...,None];im=im*(1-w)+w*(br*(im.mean(-1,keepdims=True)/max(im[gr].mean(),1))**.5);m['im']=np.clip(im,0,255).astype(m['im'].dtype);glbio.save(m,'b0.glb')
