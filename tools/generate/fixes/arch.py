# arch.py : stone arch: level feet; on the plain back, moss dripping over the top stones, front's mauve tone, and the leaf motif repeated
import numpy as np,glbio as G
from scipy.spatial import cKDTree
from scipy import ndimage as nd
m=G.load('../out/s_arch/s_arch_raw.glb');v=m['v'].astype(float);H=np.ptp(v[:,1])
def feet(q):
    L=[];lo=q[q[:,1]<q[:,1].min()+.2*H]
    for i in np.unique((lo[:,0]/.06).round()):
        for j in (0,1):
            k=((lo[:,0]/.06).round()==i)&((lo[:,2]>np.median(lo[:,2]))==j)
            if k.sum()>8: L.append(lo[k][lo[k][:,1].argmin()])
    return np.array(L)
M=np.eye(3)
for _ in range(3):
    q=v@M.T;L=feet(q);K=np.linalg.lstsq(np.c_[L[:,0],L[:,2],np.ones(len(L))],L[:,1],rcond=None)[0];B=np.eye(3);B[1,0]=-K[0];B[1,2]=-K[1];M=B@M;print('slope',K[:2].round(3))
q=v@M.T;L=feet(q);q[:,1]-=np.percentile(L[:,1],40);q[:,[0,2]]-=(q[:,[0,2]].min(0)+q[:,[0,2]].max(0))/2;print(q.min(0).round(3),q.max(0).round(3))
nn=m['n']@np.linalg.inv(M);nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];m['v']=q.astype('f4');m['n']=nn.astype('f4')
im=m['im'].astype(float);T=G.texels(m);m2=dict(m);m2['v']=nn.astype('f4');N=G.texels(m2);ok=~np.isnan(T[...,0]);P=T[ok];n=N[ok];C=im[ok].copy();r,g,b=C.T
S=lambda e:np.clip(e,0,1)**2*(3-2*np.clip(e,0,1));top=q[:,1].max()
stone=(r>g*1.12)&(b>g*.62)&~((P[:,2]>.05)&(r>g*1.7));moss=(g>r*.9)&(b<g*.72);zm=0.
print('stone',stone.sum(),'moss',moss.sum())
Fs=stone&(n[:,2]>.35)&(P[:,2]>.02);Bs=stone&(n[:,2]<-.35);cF,cB=np.median(C[Fs],0),np.median(C[Bs],0);print('front',cF,'back',cB)
back=S((.25-n[:,2])/.5)*S((.07-P[:,2])/.12)*stone
D=C*(1-.7*back[:,None])+C*(cF/cB)*.7*back[:,None]
# leaf motif: cream texels of the front of the painted leg, looked up through the leg
cream=stone&(g>g[Fs].mean()+38)&(P[:,2]>0)&(P[:,0]>.12)&(P[:,1]>.2*top)&(P[:,1]<.72*top);print('cream',cream.sum(),P[cream].min(0).round(2) if cream.any() else '',P[cream].max(0).round(2) if cream.any() else '')
if cream.any():
    cc=np.median(C[cream],0);Q=P[cream][:,:2];cnt=np.array([len(z) for z in cKDTree(Q).query_ball_point(Q,.016)]);good=cnt>.35*np.median(cnt);print('kept',good.mean().round(2));Q=Q[good];Hh,ex,ey=np.histogram2d(Q[:,0],Q[:,1],bins=90);lb,nl=nd.label(nd.binary_dilation(Hh>0),np.ones((3,3)));sz=nd.sum(Hh,lb,range(1,nl+1));print('groups',sz);keep=np.isin(lb,1+np.where(sz>600)[0]);Q=Q[keep[np.clip(np.digitize(Q[:,0],ex)-1,0,89),np.clip(np.digitize(Q[:,1],ey)-1,0,89)]];t=cKDTree(Q);dd=t.query(P[:,:2],distance_upper_bound=.02)[0];x0=np.percentile(P[cream][:,0],3)
    k=S((.0055-np.minimum(dd,.02))/.003)*S((-.30-n[:,2])/.25)*back*S((P[:,0]-x0)/.02);D=D*(1-.9*k[:,None])+cc*.9*k[:,None]
# moss: hangs from the top of the arch in rounded drips
gm=C[moss&(n[:,1]>.3)];gl,gd=np.percentile(gm,70,axis=0),np.percentile(gm,25,axis=0)
x=P[:,0];drip=.045*np.abs(np.sin(x*17+.8))**.6+.03*np.abs(np.sin(x*31+2.1))**.7+.02*np.sin(x*7)
ang=np.clip(1-np.abs(x)/.55,0,1);edge=top*.60-.0+.10*np.sqrt(ang)*0+0*x
yy=P[:,1]
arc=np.array([np.percentile(P[Bs&(np.abs(P[:,0]-c)<.03),1],99) if (Bs&(np.abs(P[:,0]-c)<.03)).sum()>50 else np.nan for c in np.linspace(-.5,.5,41)]);cx=np.linspace(-.5,.5,41);o=~np.isnan(arc);arc=nd.gaussian_filter1d(np.interp(cx,cx[o],arc[o]),1.5);A=np.interp(x,cx,arc)
hang=yy-(A-.035-drip);k=S(hang/.006+.5)*back*(yy>.5*top)
hard=S((back-.25)/.12);k=S(hang/.006+.5)*hard*(yy>.5*top);low=S(((n[:,1]-.62)+.10*np.sin(x*19+1)*np.sin(P[:,2]*17+yy*9))/.07)*hard*(yy<.5*top)
k=np.maximum(k,low);t=np.clip(.35+.55*n[:,1]+hang*1.5,0,1)[:,None];gc=gd*(1-t)+gl*t;rg=np.random.default_rng(3);C3=rg.normal(size=(64,64,64));C3=sum(nd.gaussian_filter(C3,g,mode='wrap')/nd.gaussian_filter(C3,g,mode='wrap').std() for g in (.8,2.2));f3=nd.map_coordinates(C3,(P*110).T%64,order=1,mode='grid-wrap');gc=gc*(1+.035*f3)[:,None]
sh=S((.012-np.abs(hang+.006))/.012)*back*(yy>.5*top)*(1-k);D*=(1-.22*sh)[:,None];D=D*(1-k[:,None])+gc*k[:,None]
im[ok]=D;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=np.clip(im,0,255).astype(m['im'].dtype);G.save(m,'../out/s_arch/s_arch.glb',94)
