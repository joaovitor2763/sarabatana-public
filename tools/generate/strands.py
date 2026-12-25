# strands.py model.glb out_prefix : wool threads that run along each lock. Writes <prefix>.png, a grey multiplier (128 = no change) in the model's own picture layout
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter,distance_transform_edt; from PIL import Image
m=glbio.load(sys.argv[1]); H=m['v'][:,1].max(); 
m['im']=np.asarray(Image.fromarray(m['im'].astype('u1')).resize((1536,1536),Image.LANCZOS)).astype('f4'); X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok]
# one vertex per place, with its area-weighted normal
u,inv=np.unique(np.round(m['v'],5),axis=0,return_inverse=True); inv=inv.ravel(); f=inv[m['f']]; fn=np.cross(u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]); N=np.zeros_like(u)
for k in range(3): np.add.at(N,f[:,k],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; N[np.linalg.norm(N,axis=1)<.5]=[0,0,1]; T=cKDTree(u)
# along a lock the normal barely turns; across it, it turns a lot
d,j=T.query(u,k=28,workers=6); dp=u[j]-u[:,None]; dn=N[j]-N[:,None]; dp-=(dp*N[:,None]).sum(2,keepdims=True)*N[:,None]; same=((N[j]*N[:,None]).sum(2)>.0)[...,None]
a=np.where(np.abs(N[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); e1=np.cross(a,N); e1/=np.linalg.norm(e1,axis=1,keepdims=True)+1e-9; e2=np.cross(N,e1)
A=np.stack([(dp*e1[:,None]).sum(2),(dp*e2[:,None]).sum(2)],2)*same; B=np.stack([(dn*e1[:,None]).sum(2),(dn*e2[:,None]).sum(2)],2)*same
G=np.einsum('nki,nkj->nij',A,A)+np.eye(2)*1e-9; S=np.linalg.solve(G,np.einsum('nki,nkj->nij',A,B)); S=(S+S.transpose(0,2,1))/2; w,V=np.linalg.eigh(S@S); an=np.sqrt(np.maximum(w[:,1],0))-np.sqrt(np.maximum(w[:,0],0))
t=V[:,0,:1]*e1+V[:,1,:1]*e2; Q=np.minimum(an,60)[:,None,None]*np.einsum('ni,nj->nij',t,t)
down=np.array([0,-1.,0])-N*(-N[:,1:2]); down/=np.linalg.norm(down,axis=1,keepdims=True)+1e-6; Q+=2.*np.einsum('ni,nj->nij',down,down)
for _ in range(5): Q=(Q[j]*(same*np.maximum((N[j]*N[:,None]).sum(2),0)[...,None])[...,None]).mean(1)
D=np.linalg.eigh(Q)[1][:,:,2]; D-=(D*N).sum(1,keepdims=True)*N; D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-9; D*=np.where((D*down).sum(1,keepdims=True)<0,-1,1)
# drag fine 3D noise along the lock
rng=np.random.default_rng(4); vol=rng.random((96,96,96),'f4')
def noise(p,c):
    q=p/c; i=np.floor(q).astype(int); r=q-i; r=r*r*(3-2*r); o=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1): o=o+vol[(i[:,0]+dx)%96,(i[:,1]+dy)%96,(i[:,2]+dz)%96]*np.where(dx,r[:,0],1-r[:,0])*np.where(dy,r[:,1],1-r[:,1])*np.where(dz,r[:,2],1-r[:,2])
    return o
def drag(cell,L,n):
    acc=np.zeros(len(P))
    for sg in (1,-1):
        p=P.astype(float).copy(); last=None
        for k in range(n):
            _,ii=T.query(p,k=3,workers=6); dr=D[ii[:,0]].copy()
            for q in (1,2): dq=D[ii[:,q]]; dr+=dq*np.sign((dq*dr).sum(1,keepdims=True))
            dr/=np.linalg.norm(dr,axis=1,keepdims=True)+1e-9
            if last is not None: dr*=np.where((dr*last).sum(1,keepdims=True)<0,-1,1)
            else: dr*=sg
            last=dr; p+=dr*L/n; nn=N[ii[:,0]]; p-=nn*((p-u[ii[:,0]])*nn).sum(1,keepdims=True)*.6; acc+=noise(p,cell)
    s=(acc-acc.mean())/acc.std(); return s
s=.95*drag(.0046*H/.878,.050,9)+.28*drag(.011*H/.878,.075,8)
# only the white wool: not the face, the pink ears and paws, the scarf or the antlers
r,g,b=C.T; mx,mn=C.max(1),C.min(1); wool=(mn>88)&((r-g)<58)&(np.abs(g-b)<34)
dark=(mx<95)&(P[:,1]>.45*H)&(P[:,2]>.03)&(r>=b-4); 
from scipy.cluster.vq import kmeans2
M=np.zeros(X.shape[:2]); M[ok]=wool; M=np.clip(gaussian_filter(M,3)*1.6-.55,0,1)
k=M[ok]*(1-np.clip((np.abs(P[:,0])-.165)/.03,0,1)*(P[:,1]>.36*H/.878))
if len(sys.argv)>3:
    for q in sys.argv[3].split(';'): x,y,z,rad=map(float,q.split(',')); dd=np.linalg.norm(P-[x,y,z],axis=1); k=k*np.clip((dd-rad)/(.35*rad),0,1)
out=np.full(X.shape[:2],1.); out[ok]=1+np.clip(s,-2.,2.)*.05*k; e=distance_transform_edt(~ok,return_distances=False,return_indices=True); out=out[e[0],e[1]]
Image.fromarray(np.clip(out*128,0,255).round().astype('u1')).resize((1024,1024),Image.LANCZOS).save(sys.argv[2]+'.png'); ey=P[dark]; print('wool share',k.mean().round(3),'dark spots',len(ey),np.percentile(ey,[5,50,95],axis=0).round(3).tolist() if len(ey) else '')
