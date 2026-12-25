# the round mossy boulder and moss on the arch's back: calmer green, felt mottling, light top and shaded foot; hides the flat dull disc
import numpy as np,glbio as G
from scipy import ndimage as nd
p='../out/s_arch/s_arch.glb';m=G.load(p);T=G.texels(m);m2=dict(m);m2['v']=m['n'];N=G.texels(m2);ok=~np.isnan(T[...,0]);P=T[ok];n=N[ok];im=m['im'].astype(float);C=im[ok];r,g,b=C.T;top=m['v'][:,1].max()
S=lambda e:np.clip(e,0,1)**2*(3-2*np.clip(e,0,1))
v=m['v'];f=m['f'].reshape(-1,3).astype(int);_,w=np.unique(np.round(v,5),axis=0,return_inverse=True);w=w.ravel()
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
F=w[f];E=np.r_[F[:,:2],F[:,1:]];k,l=cc(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(w.max()+1,)*2),directed=False);print('pieces',k)
moss=(g>r*.93)&(b<g*.72);back=S((.03-P[:,2])/.05);sel=moss*back*(P[:,1]>.45*top);k0=(sel>.5)&(P[:,1]>.8*top*.95)&(n[:,2]<-.6);print('boulder tone',np.median(C[k0],0),'front moss',np.median(C[moss&(P[:,2]>.05)&(n[:,2]>.3)],0),'leaves share',(sel>.5).sum())
leaf=moss&(b>g*.42)&(g>r*1.12);sel=sel*(1-nd.gaussian_filter(leaf.astype(float),0))
from scipy.spatial import cKDTree
I=np.where((P[:,2]<.05)&(P[:,1]>.45*top))[0];tr=cKDTree(P[I][::7]);j=tr.query(P[I],k=60)[1];mv=((moss|((g>r*.80)&(b<g*.80)))&~leaf)[I][::7][j].mean(1);rock=((r>g*1.3)&(b>g*.85))[I];sel=np.zeros(len(P));sel[I]=S((mv-.45)/.3)*S((.03-P[I,2])/.05)*~rock*~leaf[I]
fm=C[moss&(P[:,2]>.05)&(n[:,2]>.1)&(P[:,1]>.6*top)];gd,gl=np.percentile(fm,18,axis=0),np.percentile(fm,62,axis=0);rg=np.random.default_rng(5)
C3=sum(nd.gaussian_filter(rg.normal(size=(64,)*3),s_,mode='wrap')/nd.gaussian_filter(rg.normal(size=(64,)*3),s_,mode='wrap').std() for s_ in (.8,2.4));f3=nd.map_coordinates(C3,(P*150).T%64,order=1,mode='grid-wrap')
t=np.clip(.38+.5*n[:,1]+.07*f3,0,1)[:,None];D=(gd*(1-t)+gl*t)*(1+.03*f3)[:,None]*.95
chip=(P[:,1]>.8*top)&(P[:,2]<-.03)&(r>g*1.15)&(np.abs(P[:,0])<.2);print('chips',chip.sum());sel=np.maximum(sel,chip*1.)
im[ok]=C*(1-sel[:,None])+D*sel[:,None];ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=np.clip(im,0,255).astype(m['im'].dtype);G.save(m,p,94)
