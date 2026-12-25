# stand.py in out [sink] : a rosette drawn leaning at the viewer: turn it until the ring of leaf tips is level, stem down on y=0
import sys,numpy as np,glbio as G
m=G.load(sys.argv[1]);v,f=m['v'].astype(float),m['f'];c=v.mean(0);r=np.linalg.norm(v-c,axis=1);T=np.eye(3)
best=None
for a in np.radians(np.arange(0,75,1)):
    R=np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]]);q=(v-c)@R.T;h=np.hypot(q[:,0],q[:,2]);th=np.arctan2(q[:,2],q[:,0]);tip=[]
    for k in range(10):
        s=(th>-np.pi+k*np.pi/5)&(th<=-np.pi+(k+1)*np.pi/5)
        if s.any(): i=np.where(s)[0];i=i[h[i]>.88*h[i].max()];tip.append((q[i,0].mean(),q[i,1].mean(),q[i,2].mean()))
    t=np.array(tip);A=np.c_[t[:,2],np.ones(len(t))];s=np.linalg.lstsq(A,t[:,1],rcond=None)[0][0]
    if best is None or abs(s)<best[0]: best=(abs(s),a,R)
_,a,R=best;print('leaned',np.degrees(a).round(1),'slope left',best[0].round(3));q=(v-c)@R.T
h=np.hypot(q[:,0],q[:,2]);foot=h<.16*h.max();y0=q[foot,1].min();x0=q[(q[:,1]<y0+.05)&foot].mean(0);q-=[x0[0],y0,x0[2]];print('below ground',(q[:,1]<0).mean().round(3),'size',np.ptp(q,axis=0).round(3),'min',q.min(0).round(3))
m['v']=q.astype('f4');m['n']=(m['n']@R.T).astype('f4');G.save(m,sys.argv[2])
