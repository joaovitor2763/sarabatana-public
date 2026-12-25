# totem.py : stand the goblin totem on its flat base (rigid turn), then finish the plain back: lighter rope, painted signs and moss carried through from the front
import numpy as np,glbio as G
from scipy.spatial import cKDTree
from scipy import ndimage as nd
m=G.load('../out/s_totem/s_totem_raw.glb');v=m['v'].astype(float);f=m['f'].reshape(-1,3).astype(int)
t=v[f];N=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.linalg.norm(N,axis=1);k=A>0;N=N[k]/A[k][:,None];A=A[k];cen=t[k].mean(1);low=(N[:,1]<-.7)&(cen[:,1]<v[:,1].min()+.35*np.ptp(v[:,1]))
w=(N[low]*A[low][:,None]).sum(0);w/=np.linalg.norm(w)
for _ in range(8): c=low&(N@w>.97);w=(N[c]*A[c][:,None]).sum(0);w/=np.linalg.norm(w)
w=-w;print('tilt',np.degrees(np.arccos(w[1])).round(1),'faces',c.sum(),'share',(A[c].sum()/A.sum()).round(3))
y=np.array([0,1.,0]);a=np.cross(w,y);s=np.linalg.norm(a);a/=s;K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);R=np.eye(3)+s*K+(1-w[1])*K@K
q=v@R.T;nn=m['n']@R.T;q[:,1]-=np.percentile((cen[c]@R.T)[:,1],50);lo=q[q[:,1]<.15];q[:,[0,2]]-=(lo[:,[0,2]].min(0)+lo[:,[0,2]].max(0))/2;print(q.min(0).round(3),q.max(0).round(3));m['v']=q.astype('f4');m['n']=nn.astype('f4')
im=m['im'].astype(float);T=G.texels(m);m2=dict(m);m2['v']=nn.astype('f4');NN=G.texels(m2);ok=~np.isnan(T[...,0]);P=T[ok];n=NN[ok];C=im[ok].copy();r,g,b=C.T;S=lambda e:np.clip(e,0,1)**2*(3-2*np.clip(e,0,1));top=q[:,1].max()

bk=S((-.12-n[:,2])/.25)*S((.03-P[:,2])/.06);x,yy=P[:,0],P[:,1];rb=r/np.maximum(b,1)
# rope on the back: redder-yellow than the wood; vote among neighbours in space
cand=(bk>.3)&(yy>.2)&(yy<.46);I=np.where(cand)[0];tr=cKDTree(P[I][::3]);val=rb[I][::3];wood=np.median(rb[(bk>.5)&(yy>.5)&(yy<.7)]);_,j=tr.query(P[I],k=24);vote=val[j].mean(1);print('wood r/b',wood.round(2),'vote',np.percentile(vote,(5,25,50,75,90,97)).round(2))
hi=np.percentile(vote,95);kr=np.zeros(len(P));kr[I]=S((vote-(wood+.42*(hi-wood)))/(.16*(hi-wood)));print('rope share',(kr[I]>.5).mean().round(2),'y',np.percentile(yy[I][kr[I]>.5],(3,97)).round(2))
rope=np.median(C[(P[:,2]>.05)&(yy>.25)&(yy<.42)&(r>185)&(g>120)&(g<175)&(b<115)],0);rc=np.median(C[kr>.8],0);print('rope front',rope,'back',rc)
D=C*(1-kr[:,None]*bk[:,None])+np.clip(C*(rope/rc)*.97,0,255)*(kr*bk)[:,None]
cream=np.array([238,205,160.])*.93
def poly(p,V): # signed distance-ish inside a convex polygon
    V=np.array(V,float);d=np.full(len(p),9.)
    for i in range(len(V)):
        a_,b_=V[i],V[(i+1)%len(V)];e_=b_-a_;nrm=np.array([-e_[1],e_[0]])/np.linalg.norm(e_);d=np.minimum(d,(p-a_)@nrm)
    return d
p2=np.c_[x,yy];cx,cy=0.,.575;d=p2-[cx,cy];rad=np.hypot(d[:,0],d[:,1]);th=np.arctan2(d[:,1],d[:,0]);turn=(rad/.034-th/(2*np.pi));dist=np.abs(turn-np.round(turn))*.034
sp=np.where((rad<.088)&(rad>.004),.0075-dist,-1.);sp=np.where(rad<.009,.004,sp)
sh=[sp]
for sx in (-1,1):
    c0=np.array([cx+sx*.135,cy]);tri=[c0+[-.026,-.024],c0+[.026,-.024],c0+[0,.03]];sh.append(poly(p2,tri))
    c0=np.array([cx+sx*.075,.475]);tri=[c0+[-.02,.018],c0+[0,-.024],c0+[.02,.018]];sh.append(poly(p2,tri))
c0=np.array([cx,.465]);o_=poly(p2,[c0+[-.036,.03],c0+[0,-.04],c0+[.036,.03]]);sh.append(np.minimum(o_,.012-o_))
sd=np.max(sh,0);kc=S(sd/.003+.5)*S((-.3-n[:,2])/.2)*(P[:,2]<0)*(1-kr);D=D*(1-.9*kc[:,None])+cream*(.9*kc[:,None])*(np.clip(C.mean(1)/np.median(C[bk>.5].mean(1)),.75,1.1))[:,None]
# moss on the roots
mo=C[(g>r*.95)&(b<g*.6)];gl,gd=np.percentile(mo,75,axis=0),np.percentile(mo,25,axis=0);print('moss',gd,gl)
bl=np.full(len(P),-1.)
for u,w_,R_ in ((-.17,.13,.034),(-.135,.115,.028),(-.20,.105,.026),(-.155,.095,.024),(.12,.10,.032),(.155,.118,.026),(.085,.088,.024),(.02,.05,.022),(.045,.06,.018)): bl=np.maximum(bl,R_-np.hypot(x-u,yy-w_))
km=S(bl/.004+.5)*(n[:,2]<.1)*(P[:,2]<-.02);t_=np.clip(bl/.03,0,1)[:,None];rg=np.random.default_rng(3);C3=nd.gaussian_filter(rg.normal(size=(64,)*3),1.2,mode='wrap');C3/=C3.std();f3=nd.map_coordinates(C3,(P*130).T%64,order=1,mode='grid-wrap')
edge=S((bl+.009)/.009)*(1-km)*(n[:,2]<.1)*(P[:,2]<-.02);D*=(1-.2*edge)[:,None];D=D*(1-km[:,None])+(gd*(1-t_)+gl*t_)*(1+.04*f3)[:,None]*km[:,None]
im[ok]=D;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=np.clip(im,0,255).astype(m['im'].dtype);G.save(m,'../out/s_totem/s_totem.glb',94)
