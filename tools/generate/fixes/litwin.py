# litwin.py in out "cx cy cz nx nz r" ... : paint lit windows with a thin cross on a distant version
import sys,glbio,numpy as np
m=glbio.load(sys.argv[1]);X=np.nan_to_num(glbio.texels(m),nan=9.);a=m['im']
for q in sys.argv[3:]:
    cx,cy,cz,nx,nz,r=map(float,q.split());n=np.array([nx,0,nz]);n/=np.linalg.norm(n);D=X-np.array([cx,cy,cz]);s=D@np.array([n[2],0,-n[0]]);t=D[...,1];w=D@n;R=np.hypot(s,t);k=(R<r)&(abs(w)<.06);f=np.clip((r-R)/(.2*r),0,1)*np.clip((np.minimum(abs(s),abs(t))-.10*r)/(.12*r),0,1)
    f=(f*k)[...,None];a[:]=a*(1-f)+f*np.array([255,190,66.]);print('texels',int(k.sum()))
m['im']=a;glbio.save(m,sys.argv[2])
