# spire.py : stone spire: flat foot, upright column (sheared, so ledges keep their shape), strata bands carried round the plain back
import numpy as np,glbio as G
from scipy.spatial import cKDTree
from scipy import ndimage as nd
m=G.load('../out/s_spire/s_spire_raw.glb');v=m['v'].astype(float);H=np.ptp(v[:,1])
def foot(q):
    c=(q.min(0)+q.max(0))/2;low=q[q[:,1]<q[:,1].min()+.3*H];c=(low.min(0)+low.max(0))/2;th=np.arctan2(low[:,0]-c[0],low[:,2]-c[2]);r=np.hypot(low[:,0]-c[0],low[:,2]-c[2]);L=[]
    for a in np.linspace(-np.pi,np.pi,20,endpoint=False):
        k=(np.abs((th-a+np.pi)%(2*np.pi)-np.pi)<np.pi/20)&(r>.6*r.max())
        if k.any(): L.append(low[k][low[k][:,1].argmin()])
    return np.array(L)
M=np.eye(3)
for _ in range(2):
    q=v@M.T;L=foot(q);K=np.linalg.lstsq(np.c_[L[:,0],L[:,2],np.ones(len(L))],L[:,1],rcond=None)[0];B=np.eye(3);B[1,0]=-K[0];B[1,2]=-K[1];M=B@M;print('foot slope',K[:2].round(3))
q=v@M.T;h=(q[:,1]-q[:,1].min())/H;mid=lambda a,b:(np.percentile(q[(h>a)&(h<b)],3,axis=0)+np.percentile(q[(h>a)&(h<b)],97,axis=0))/2
d=mid(.7,.78)-mid(.05,.15);print('lean',(d/d[1]).round(3));B=np.eye(3);B[0,1]=-d[0]/d[1]*.7;B[2,1]=-d[2]/d[1]*.8;M=B@M
q=v@M.T;L=foot(q);q[:,1]-=np.percentile(L[:,1],60);q[:,[0,2]]-=(L[:,[0,2]].min(0)+L[:,[0,2]].max(0))/2;print('rim',np.ptp(L[:,1]).round(3),q.min(0).round(3),q.max(0).round(3))
nn=m['n']@np.linalg.inv(M);m['v']=q.astype('f4');m['n']=(nn/np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None]).astype('f4')
im=m['im'].astype(float);T=G.texels(m);ok=~np.isnan(T[...,0]);P=T[ok];C=im[ok];r,g,b=C.T;hh=P[:,1]/q[:,1].max()
stone=(b>g*1.12)&(b>r*1.0)&(hh<.82);pink=(r>g*1.08)&(b>g*1.0)&(r>b*1.0)&(b>g*1.08)&(r>158)&(r<235)&(hh<.72)&(P[:,2]>0);front=stone&(P[:,2]>.05)
S=lambda e:np.clip(e,0,1)**2*(3-2*np.clip(e,0,1))
tr=cKDTree(P[pink][::3]);print('stone',stone.sum(),'pink',pink.sum(),'tones',np.median(C[pink],0),np.median(C[front&(r<150)],0),np.median(C[stone&(P[:,2]<-.05)],0))
dst=tr.query(P,distance_upper_bound=.3)[0];back=S((np.minimum(dst,.3)-.03)/.04)*S((.08-P[:,2])/.1)*stone
F=np.median(C[front&(r<150)],0);Bk=np.median(C[stone&(P[:,2]<-.05)],0);cream=np.percentile(C[pink],65,axis=0);print('cream',cream)
D=C*(1-.6*back[:,None])+(C*(F/Bk))*.6*back[:,None]
a=np.arctan2(P[:,0],P[:,2]);y=P[:,1]+.018*np.sin(a*2+.6)+.010*np.sin(a*5+P[:,1]*9)-.06*np.sin(a-.4)*.6
for c0,w in ((.13,.012),(.20,.007),(.31,.014),(.36,.006),(.47,.012),(.56,.008),(.60,.012),(.70,.010)):
    k=np.clip((w*(1+.5*np.sin(a*3+c0*20))-np.abs(y-c0*q[:,1].max()))/.004+.5,0,1)*back*.9;D=D*(1-k[:,None])+cream*k[:,None]
im[ok]=D;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=np.clip(im,0,255).astype(m['im'].dtype);G.save(m,'../out/s_spire/s_spire.glb',94)
