# felt.py in out : felt cone house: a smooth felt wall under the torn back, fitted to the real cone, painted from the felt around it (own strip at the foot of the paint sheet)
import sys,numpy as np,glbio as G
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
m=G.load(sys.argv[1]);v=m['v'].astype(float);T=G.texels(m);m2=dict(m);m2['v']=m['n'];N=G.texels(m2);ok=~np.isnan(T[...,0]);P=T[ok].astype(float);n=N[ok].astype(float);C=m['im'][ok].astype(float);r,g,b=C.T
lo,hi=v[:,1].min(),v[:,1].max();H=hi-lo;print('y',lo.round(3),hi.round(3),'z',v[:,2].min().round(3),v[:,2].max().round(3))
felt=(b>g*1.45)&(b>r*1.05)&(r>g*1.05);print('felt',felt.sum(),np.median(C[felt],0))
A,K=72,30;y0,y1=lo+.0*H,lo+.64*H;ys=np.linspace(y0,y1,K);a=-np.pi+2*np.pi*(np.arange(A)+.5)/A
# axis at each height from the felt's extent, straight line fit
q=P[felt];cx=[];cz=[]
for y in ys:
    k=np.abs(q[:,1]-y)<.02*H
    if k.sum()<200: cx.append(np.nan);cz.append(np.nan);continue
    e=q[k];x_=np.percentile(e[:,0],(2,98));z_=np.percentile(e[:,2],(2,98));cx.append(x_.mean());cz.append(z_.mean())
cx,cz=map(np.array,(cx,cz));o=~np.isnan(cx);ax=np.polyfit(ys[o],cx[o],1);az=np.polyfit(ys[o],cz[o],1);print('axis',ax.round(3),az.round(3));X=lambda y:np.polyval(ax,y);Z=lambda y:np.polyval(az,y)
dx,dz=q[:,0]-X(q[:,1]),q[:,2]-Z(q[:,1]);th=np.arctan2(dx,dz);rr=np.hypot(dx,dz);out=(n[felt][:,0]*np.sin(th)+n[felt][:,2]*np.cos(th))>.55
ia=np.clip(((th+np.pi)/(2*np.pi)*A).astype(int),0,A-1);iy=np.round((q[:,1]-y0)/(y1-y0)*(K-1)).astype(int);k=out&(iy>=0)&(iy<K);from collections import defaultdict
L=defaultdict(list)
idx=ia[k]*K+iy[k];od=np.argsort(idx);sr=rr[k][od];si=idx[od];u,s=np.unique(si,return_index=True);R=np.full(A*K,np.nan);B=np.r_[s,len(si)]
for j,uu in enumerate(u):
    if B[j+1]-B[j]>=12: R[uu]=np.percentile(sr[B[j]:B[j+1]],60)
R=R.reshape(A,K);print('measured',(~np.isnan(R)).mean().round(2))
# base cone per height, then smooth deviation
lin=np.nanmedian(R,0);lin=np.interp(ys,ys[~np.isnan(lin)],lin[~np.isnan(lin)]);D=R-lin;w=(~np.isnan(D)).astype(float);D0=np.nan_to_num(D)
D0=np.where(np.abs(D0)>.12,0,D0);F=np.zeros_like(D0);done=np.zeros_like(w)
for sg in (1.6,3,6,12): 
    a_=nd.gaussian_filter(D0*w,sg,mode=('wrap','nearest'));b_=nd.gaussian_filter(w,sg,mode=('wrap','nearest'));t=np.clip(b_/.35,0,1);F+=(1-done)*t*np.where(b_>1e-6,a_/np.maximum(b_,1e-6),0);done+=(1-done)*t
F=nd.gaussian_filter(F,1.2,mode=('wrap','nearest'));RR=lin+F-.0022;res=(R-RR)[~np.isnan(R)];print('gap to felt pct',np.percentile(res,(2,10,50,90,98)).round(4))
_,wd=np.unique(np.round(v,5),axis=0,return_inverse=True);wd=wd.ravel();FF=wd[m['f']];ed=np.sort(np.r_[FF[:,:2],FF[:,1:],FF[:,[2,0]]],1);ue,ct=np.unique(ed,axis=0,return_counts=True);pv=np.zeros((wd.max()+1,3));pv[wd]=v;be=ue[ct==1];mid=pv[be].mean(1)
def gap(p): # how far outside the new wall a point is, and its angle
    x_,z_=p[:,0]-X(p[:,1]),p[:,2]-Z(p[:,1]);t_=np.arctan2(x_,z_);i_=((t_+np.pi)/(2*np.pi)*A-.5);j_=(p[:,1]-y0)/(y1-y0)*(K-1);return np.hypot(x_,z_)-nd.map_coordinates(RR,[i_%A,np.clip(j_,0,K-1)],order=1,mode='grid-wrap'),t_
g_,t_=gap(mid);mid=mid[(np.abs(t_)>np.radians(70))&(np.abs(g_)<.05)&(mid[:,1]<y1)];bt=cKDTree(mid);fc=v[m['f']].mean(1);g_,t_=gap(fc);px=np.clip((m['uv']*[m['im'].shape[1],m['im'].shape[0]]).astype(int),0,m['im'].shape[0]-1);vc=m['im'][px[:,1],px[:,0]];fcC=vc[m['f']].mean(1);pur=(fcC[:,2]>fcC[:,1]*1.3)&(fcC[:,2]>fcC[:,0]*.98);dark=fcC.max(1)<95
back_=(np.abs(t_)>np.radians(70))&(fc[:,1]<y1-.03);near=bt.query(fc)[0]<.030;gray=(fcC.max(1)-fcC.min(1)<34)&(np.abs(t_)>np.radians(60))&(fc[:,1]<lo+.2*H)&(fc[:,2]<.2);mixed=(((vc[m['f']][...,2]>vc[m['f']][...,1]*1.25).sum(1))>=2);kill=(back_&(np.abs(t_)>np.radians(67))&(fc[:,1]<y1-.05*H)&(pur|mixed)&(g_<np.where(np.abs(t_)>np.radians(80),.034,.016))&(fc[:,1]>lo+.0))|back_&((pur&(g_<.012)&(near|(g_<-.012)))|(dark&(g_<.02))|((g_<-.03)&(np.abs(t_)>np.radians(80))));
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
kf=FF[~kill];nn=wd.max()+1;_,lb=CC(coo_matrix((np.ones(len(kf)*2),(np.r_[kf[:,0],kf[:,1]],np.r_[kf[:,1],kf[:,2]])),(nn,nn)),directed=False);sz=np.bincount(lb[kf[:,0]],minlength=lb.max()+1);idk=np.where(~kill)[0];tiny=(sz[lb[kf[:,0]]]<25)&(np.abs(t_[idk])>np.radians(62));kill[idk[tiny]]=True;kill|=gray;print('old stones',gray.sum(),'crumbs',tiny.sum());print('torn edges',len(mid),'faces removed',kill.sum());m['f']=m['f'][~kill]
# the open front (door) stays open
keep=np.abs(a)>np.radians(62);V=np.stack([X(ys)[None]+np.sin(a)[:,None]*RR,np.repeat(ys[None],A,0),Z(ys)[None]+np.cos(a)[:,None]*RR],2);du=np.roll(V,-1,0)-np.roll(V,1,0);dv=np.gradient(V,axis=1);n2=np.cross(du,dv);n2/=np.linalg.norm(n2,axis=2)[...,None];print('outward',(n2[:,20,0]*np.sin(a)+n2[:,20,2]*np.cos(a)).min().round(2))
lump=(np.abs(np.arctan2(P[:,0]-X(P[:,1]),P[:,2]-Z(P[:,1])))>np.radians(100))&(np.abs(np.degrees(np.arctan2(P[:,0]-X(P[:,1]),P[:,2]-Z(P[:,1])))+138)<24)&(r>g*1.12)&(g>b*1.25)&(r>150)&(g<r*.93)&(P[:,1]<lo+.5*H);print('lump',lump.sum(),P[lump].mean(0) if lump.any() else '');c0=np.median(P[lump],0);lump=(np.linalg.norm(P-c0,axis=1)<.05)&~felt;ms=(g>r*.98)&(b<g*.6);tt=(np.clip(n[:,1]*.5+.5,0,1))[:,None];mm=np.percentile(C[ms],30,axis=0)*(1-tt)+np.percentile(C[ms],70,axis=0)*tt;Cn=C.copy();Cn[lump]=mm[lump];m['im'][ok]=Cn;ii=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);m['im']=m['im'][ii[0],ii[1]]
# paint strip
Hh=m['im'].shape[0];S=int(Hh*.14);old=np.asarray(Image.fromarray(m['im'].astype('u1')).resize((Hh,Hh-S),Image.LANCZOS)).astype('f4');I=np.where(felt)[0][::11];tr=cKDTree(P[I])
gy,gx=np.mgrid[0:S:4,0:Hh:4];aa=(gx+.5)/Hh*A-.5;yy=(S-1-gy)/(S-1)*(K-1);Q=np.stack([nd.map_coordinates(V[...,c],[aa,yy],order=1,mode='nearest') for c in range(3)],-1);d,j=tr.query(Q.reshape(-1,3),k=40);w=1/(d+.01)**2;col=(C[I][j]*w[...,None]).sum(1)/w.sum(1)[:,None];col=np.stack([nd.gaussian_filter(col.reshape(gy.shape+(3,))[...,c],(5,5)) for c in range(3)],-1)
col=np.stack([nd.zoom(col[...,c],(S/col.shape[0],Hh/col.shape[1]),order=1) for c in range(3)],-1);rg=np.random.default_rng(2);z=nd.gaussian_filter(rg.normal(size=(S,Hh)),(1.0,1.4));z/=z.std();z2=nd.gaussian_filter(rg.normal(size=(S,Hh)),(4,6));z2/=z2.std();col*=(1+.022*z+.02*z2)[...,None]
sel_=(C.max(1)-C.min(1)<30)&(P[:,1]<lo+.15*H)&(C.mean(1)>90);st=np.median(C[sel_],0);print('stone tone',st);x0,x1=int(Hh*.36),int(Hh*.64);zz=nd.gaussian_filter(rg.normal(size=(S,x1-x0)),14);zz/=zz.std();zf=nd.gaussian_filter(rg.normal(size=(S,x1-x0)),1.2);zf/=zf.std();gr=(1.10-.30*((np.arange(S)/S*2)%1))[:,None];col[:,x0:x1]=(st*(gr*(1+.035*zz+.018*zf))[...,None])
im=np.vstack([old,col.astype('f4')]);m['im']=im;uv=m['uv'].copy();sc=(Hh-S)/Hh;uv[:,1]*=sc
nu=np.stack([np.repeat(((np.arange(A)+.5)/A)[:,None],K,1),np.repeat((sc+(1-sc)*(1-(np.arange(K)*(1-6/S)+3/S*(K-1))/(K-1)))[None],A,0)],2)
b0=len(v);f=[]
for i in range(A-1):
    if not(keep[i] and keep[i+1]): continue
    for h in range(0,K-1):
        p,q_=b0+i*K+h,b0+(i+1)*K+h;f+=[[p,q_,p+1],[q_,q_+1,p+1]]
# close the back seam (angle -180/180)
extra=np.concatenate([V[0]]);e0=b0+A*K;eu=np.stack([np.full(K,1-.5/Hh),nu[0,:,1]],1)
for h in range(K-1): p,q_=b0+(A-1)*K+h,e0+h;f+=[[p,q_,p+1],[q_,q_+1,p+1]]
# round stones along the back foot
SV,SN,SU=[],[],[];ns=0;sb=e0+K;ST=[(-172,.060,.050,.052),(-150,.085,.060,.060),(-124,.066,.046,.052),(-104,.050,.036,.042),(-83,.074,.056,.055),(-66,.058,.066,.048),(168,.072,.066,.056),(146,.056,.042,.046),(126,.084,.064,.060),(104,.052,.038,.044),(85,.078,.058,.056),(66,.060,.074,.048)]
for k_,(dg,wd_,ht,dp) in enumerate(ST):
    A_=np.radians(dg);rw=RR[int(((A_+np.pi)/(2*np.pi)*A))%A,2];cn=np.array([X(ys[2])+np.sin(A_)*(rw+.012),lo+ht*.55,Z(ys[2])+np.cos(A_)*(rw+.012)]);ot=np.array([np.sin(A_),0,np.cos(A_)]);sd=np.array([np.cos(A_),0,-np.sin(A_)]);ph=rg.random(3)*6
    na,nb=16,9
    for bb in range(nb):
        el=np.pi/2-(np.pi/2+.62)*bb/(nb-1)
        for aa_ in range(na+1):
            az_=2*np.pi*aa_/na;d_=np.array([np.cos(el)*np.cos(az_),np.sin(el),np.cos(el)*np.sin(az_)]);k1=1+.055*np.sin(2*az_+ph[0])*np.cos(el)+.045*np.sin(3*az_+ph[1])*np.cos(el)
            q_=np.sign(d_)*np.abs(d_)**.86;SV.append(cn+k1*(sd*q_[0]*wd_+np.array([0,1,0])*q_[1]*ht+ot*q_[2]*dp));w_=sd*d_[0]/wd_+np.array([0,1,0])*d_[1]/ht+ot*d_[2]/dp;SN.append(w_/np.linalg.norm(w_));SU.append((.365+(.27/6)*(k_%6+.06+.88*aa_/na),sc+(1-sc)*.5*(k_//6+.06+.88*bb/(nb-1))))
    for bb in range(nb-1):
        for aa_ in range(na):
            p=sb+ns+bb*(na+1)+aa_;q_=p+na+1;f+=[[p,p+1,q_],[p+1,q_+1,q_]]
    ns+=nb*(na+1)
SV,SN,SU=map(np.array,(SV,SN,SU));SV[:,1]=np.maximum(SV[:,1],lo);f_=np.array(f);g3=f_[f_[:,0]>=sb]-sb;tn=np.cross(SV[g3[:,1]]-SV[g3[:,0]],SV[g3[:,2]]-SV[g3[:,0]]);print('stone faces outward',((tn*SN[g3[:,0]]).sum(1)>=0).mean().round(2))
f=np.array(f)
# thin the wall: every 3rd column and 4th row is plenty
m['v']=np.vstack([v,V.reshape(-1,3),V[0],SV]).astype('f4');m['n']=np.vstack([m['n'],n2.reshape(-1,3),n2[0],SN]).astype('f4');m['uv']=np.vstack([uv,nu.reshape(-1,2),eu,SU]).astype('f4');F0=np.vstack([m['f'],f]);us=np.unique(F0);mp=np.full(len(m['v']),-1);mp[us]=np.arange(len(us));m['v'],m['n'],m['uv']=m['v'][us],m['n'][us],m['uv'][us];m['f']=mp[F0]
t=m['v'][m['f'][-1]];print('wall faces',len(f),'total',len(m['f']));G.rebuild(m,sys.argv[2],94)
