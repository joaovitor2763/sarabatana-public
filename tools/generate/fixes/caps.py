# caps.py : where each cap of the glowing mushrooms is; bands.py uses it. Input: s_shroomglow_raw.glb after level.py
import numpy as np,glbio as G
from scipy.spatial import cKDTree
m=G.load('../out/s_shroomglow/s_shroomglow_level.glb');T=G.texels(m);ok=~np.isnan(T[...,0]);P=T[ok];C=m['im'][ok].astype(float)
teal=(C[:,2]>C[:,0]*1.25)&(C[:,1]>C[:,0]*1.2)
box=[([-.36,.34,-.14],[-.02,.62,.16]),([-.18,.5,-.42],[.26,.86,-.02]),([-.14,.26,.0],[.09,.46,.2]),([.06,.32,-.18],[.36,.58,.14]),([.06,.16,.1],[.26,.33,.28])]
caps=[]
for lo,hi in box:
    k=teal&(P>lo).all(1)&(P<hi).all(1);Q=P[k];c=(Q.min(0)+Q.max(0))/2;caps.append((k,c,np.ptp(Q,axis=0)));
if __name__=='__main__':
  for i,(k,c,s) in enumerate(caps):
    t=cKDTree(P[k][::3]);lo,hi=box[i];b=(P>lo).all(1)&(P<hi).all(1)&~teal;I=np.where(b)[0];d=t.query(P[I],distance_upper_bound=.03)[0];I=I[d<.03];cr=(C[I,0]>140)&(C[I,2]>95);I=I[cr];r=np.hypot(P[I,0]-c[0],P[I,2]-c[2]);I=I[r>.25*s[0]/2]
    th=np.degrees(np.arctan2(P[I,0]-c[0],P[I,2]-c[2]));print(i,'c',c.round(3),'size',s.round(3))
    for a in range(-180,180,20):
        q=(th>=a)&(th<a+20);y=P[I[q],1]
        if q.sum(): h,e=np.histogram(y,bins=np.arange(c[1]-s[1]/2,c[1]+s[1]/2+.01,.01));print('  ',a,q.sum(),' '.join('%d'%min(9,x//6) for x in h))
