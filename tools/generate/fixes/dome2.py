# dome2.py in out : like dome.py, but the wall follows the house's real outline, comes out just in front of the torn rim, and climbs straight up to the leaves
import sys,numpy as np,glbio as G
m=G.load(sys.argv[1]);v,f=m['v'],m['f'];H,W=m['im'].shape[:2];px=np.clip((m['uv']*[W,H]).astype(int),0,[W-1,H-1]);c=m['im'][px[:,1],px[:,0]].astype(float)
red=(c[:,0]>c[:,1]*1.25)&(c[:,0]>120);wall=red&(c[:,0]>150)&(v[:,2]<-.15)&(v[:,1]>.28)&(v[:,1]<.42);rim=wall&(v[:,1]>.27)&(v[:,1]<.32);med=np.mean(c[rim],0);i=np.where(wall)[0];j=i[np.argmin(np.abs(c[i]-med).sum(1))];print('tone',c[j])
C=np.array([0,-.02]);r=np.hypot(v[:,0],v[:,2]+.02);th=np.arctan2(v[:,2]+.02,v[:,0]);A=72;a=2*np.pi*np.arange(A)/A
ys=np.r_[.27,np.linspace(.295,.70,22)];P=np.interp(ys,[.27,.295,.31,.33,.36,.40,.45,.48,.505,.53,.57,.62,.70],[-.025,-.012,-.004,.0015,-.002,-.010,-.022,-.031,-.044,-.068,-.115,-.18,-.375]) # against the wall at .32
o=np.zeros(A)
for k in range(A):
    s=wall&(np.abs((th-a[k]+np.pi)%(2*np.pi)-np.pi)<.14)&(v[:,1]>.29)&(v[:,1]<.35); o[k]=np.percentile(r[s],80) if s.sum()>2 else np.nan
ok=~np.isnan(o);print('angles measured',ok.sum());o=np.interp(a,a[ok],o[ok],period=2*np.pi);F=np.fft.rfft(o);F[7:]=0;o=np.fft.irfft(F,A);print('wall',o.min().round(3),o.max().round(3))
tr=(v[f][:,:,1].min(1)>.332)&red[f].all(1)&(v[f][:,:,2].max(1)<-.02)&(r[f].max(1)<np.interp(th[f[:,0]]%(2*np.pi),a,o,period=2*np.pi)+.012);print('torn rim faces out',tr.sum());f=f[~tr]
b=len(v);nv=np.zeros((A,len(ys),3))
# how far out the wall may stand before it would come through a leaf
from scipy import ndimage as nd
gr=c[:,1]>c[:,0]*.98; F=f[gr[f].mean(1)>.6]; rng=np.random.default_rng(0); X=v[F]; ar=np.linalg.norm(np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]),axis=1); t=rng.choice(len(F),400000,p=ar/ar.sum()); q=rng.random((400000,2)); q[q.sum(1)>1]=1-q[q.sum(1)>1]; Q=X[t,0]+q[:,:1]*(X[t,1]-X[t,0])+q[:,1:]*(X[t,2]-X[t,0]); rq=np.hypot(Q[:,0],Q[:,2]+.02); k_=(rq>np.interp(Q[:,1],[.36,.5,.58,.64,.7],[.335,.315,.27,.2,.1]))&(Q[:,1]>.36); Q=Q[k_]; rq=rq[k_]
ia=np.round((np.arctan2(Q[:,2]+.02,Q[:,0])%(2*np.pi))/(2*np.pi)*A).astype(int)%A; iy=np.clip(np.searchsorted((ys[1:]+ys[:-1])/2,Q[:,1]),0,len(ys)-1); LM=np.full((A,len(ys)),9.); np.minimum.at(LM,(ia,iy),rq); LM=nd.minimum_filter(LM,size=3,mode=('wrap','nearest'))-.006
RR=o[:,None]+P[None]
for k in range(A):
    e=np.clip((np.sin(a[k])+.1)/.45,0,1);w=1-.5*e*e*(3-2*e);rr=np.maximum(RR[k],0)*w;rr[-1]=0;nv[k]=np.c_[np.cos(a[k])*rr,ys,np.sin(a[k])*rr-.02]
du=np.roll(nv,-1,0)-np.roll(nv,1,0);dv=np.gradient(nv,axis=1);n=np.cross(dv,du);n[:,-1]=[0,1,0];n[np.linalg.norm(n,axis=2)<1e-9]=[0,1,0];n/=np.linalg.norm(n,axis=2)[...,None];print('outward',(n[:,8,0]*np.cos(a)+n[:,8,2]*np.sin(a)).min().round(2));K=len(ys);nf=[]
for k in range(A):
    for h in range(K-1): p=b+k*K+h;q=b+((k+1)%A)*K+h;nf+=[[p,p+1,q],[q,p+1,q+1]]
# one light and one paint across the joint: both sides get the round gourd's normal, and the old paint melts into the new tone
def gourd(x): q=np.c_[x[:,0],(x[:,1]-.21)*.95,x[:,2]+.02]; return q/np.linalg.norm(q,axis=1)[:,None]
S=lambda e:np.clip(e,0,1)**2*(3-2*np.clip(e,0,1)); fl=nv.reshape(-1,3); N=n.reshape(-1,3); w=S((.44-fl[:,1])/.09)[:,None]; g=gourd(fl); N=N*(1-w)+g*w; n=N/np.linalg.norm(N,axis=1)[:,None]
near=red&(r<np.interp(th%(2*np.pi),a,o,period=2*np.pi)+.012)&(r>.3)&(v[:,1]>.2)&(v[:,1]<.4)&(v[:,2]<.1); w=(S((v[:,1]-.22)/.08)*S((.1-v[:,2])/.1)*near)[:,None]; q=m['n']*(1-w)+gourd(v)*w; z=np.linalg.norm(q,axis=1); q[z<1e-6]=[0,1,0]; m['n']=(q/np.maximum(z,1e-6)[:,None]).astype('f4') if (z>1e-6).all() else (q/np.where(z<1e-6,1,z)[:,None]).astype('f4')
T=G.texels(m); ok=~np.isnan(T[...,0]); t=T[ok]; im=m['im'].astype('f4'); I=im[ok]; rt=np.hypot(t[:,0],t[:,2]+.02); at=np.arctan2(t[:,2]+.02,t[:,0])%(2*np.pi); lim=np.interp(at,a,o,period=2*np.pi)
w=(S((t[:,1]-.21)/.10)*S((.1-t[:,2])/.1)*(np.abs(rt-lim)<.03)*(I[:,0]>I[:,1]*1.2)*(I[:,0]>120)*(t[:,1]<.42))[:,None]; im[ok]=I*(1-w)+c[j]*w; m['im']=im.astype(m['im'].dtype); print('texels blended',(w>.05).sum())
m['v']=np.vstack([v,nv.reshape(-1,3)]).astype('f4');m['n']=np.vstack([m['n'],n.reshape(-1,3)]).astype('f4');m['uv']=np.vstack([m['uv'],np.repeat(m['uv'][j][None],A*K,0)]).astype('f4');m['f']=np.vstack([f,nf]);G.rebuild(m,sys.argv[2]);print(len(nf),'faces added')
