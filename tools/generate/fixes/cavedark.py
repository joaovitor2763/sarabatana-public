# cavedark.py in out : darken the inside of the burrow on distant versions, deeper in = darker (front +z, base y=0)
import sys,numpy as np,glbio
m=glbio.load(sys.argv[1]);T=glbio.texels(m);ok=~np.isnan(T[...,0]);x,y,z=np.nan_to_num(T,nan=9).transpose(2,0,1)
r=np.hypot(x/.125,(y-.11)/.155);d=np.clip((.15-z)/.11,0,1)*np.clip((1.35-r)/.25,0,1)*(z>-.25)*ok
print('darkened',(d>.1).sum());m['im']=m['im']*(1-.8*d[...,None]);glbio.save(m,sys.argv[2])
