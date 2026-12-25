# level.py in out [show] : stand the model on its own feet: lowest point per direction round the foot, robust plane, turned flat, lowest at y=0
import sys,numpy as np,glbio
m=glbio.load(sys.argv[1]); v=m['v'].astype(float); u=np.unique(m['f']); q=v[u]; H=np.ptp(q[:,1]); q0=q[:,1].min(); R=np.eye(3)
for it in range(4):
    p=q@R.T; y0=p[:,1].min(); low=p[p[:,1]<y0+.3*H]; c=(low.min(0)+low.max(0))/2; th=np.arctan2(low[:,0]-c[0],low[:,2]-c[2]); r=np.hypot(low[:,0]-c[0],low[:,2]-c[2]); L=[]
    for a in np.linspace(-np.pi,np.pi,16,endpoint=False): k=(np.abs((th-a+np.pi)%(2*np.pi)-np.pi)<np.pi/16)&(r>.35*r.max()); k.any() and L.append(low[k][low[k][:,1].argmin()])
    L=np.array(L); A=np.c_[L[:,0],L[:,2],np.ones(len(L))]; w=np.ones(len(L))
    for _ in range(20): K=np.linalg.lstsq(A*w[:,None],L[:,1]*w,rcond=None)[0]; e=L[:,1]-A@K; w=1/(1+(np.maximum(e,0)/.02)**2)
    if it==0: print('foot heights by angle',(L[:,1]-y0).round(3))
    n=np.array([-K[0],1,-K[1]]); n/=np.linalg.norm(n); a=np.cross(n,[0,1,0]); s=np.linalg.norm(a)
    if s<1e-5: break
    M=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); R=(np.eye(3)+M+M@M*((1-n[1])/s**2))@R
print('turned by',np.degrees(np.arccos(R[1,1])).round(1),'degrees; left over',(L[:,1]-L[:,1].min()).round(3))
v=v@R.T; m['n']=(m['n']@R.T).astype('f4'); p=v[u]; lo,hi=p.min(0),p.max(0); v-=[(lo[0]+hi[0])/2,np.percentile(p[:,1],.3),(lo[2]+hi[2])/2]; m['v']=v.astype('f4'); glbio.save(m,sys.argv[2])
