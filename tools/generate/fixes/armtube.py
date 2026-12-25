# armtube.py : thief: a smooth left arm over the thin one, a bandage, sack and ear repainted; ../out/thief/thief_v1.glb -> thief.glb
import numpy as np,glbio,json,struct
from scipy.ndimage import gaussian_filter,uniform_filter,minimum_filter
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
m=glbio.load('../out/thief/thief_v1.glb');P=glbio.texels(m);ok=~np.isnan(P[...,0]);Q=np.nan_to_num(P,nan=9);im=m['im'].astype(float);x,y,z=Q.transpose(2,0,1);R,G,B=im.transpose(2,0,1)
C=np.array([[.078,.520,.083],[.096,.495,.095],[.120,.464,.075],[.143,.440,.053],[.166,.420,.029],[.190,.404,.007],[.214,.388,-.004],[.238,.368,-.008]]);rad=np.array([.014,.0190,.0195,.0195,.0205,.0200,.0185,.012])
s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))];cs=CubicSpline(s,C);rs=CubicSpline(s,rad)
def tube(t,r,cap,n=16):
    c=cs(t);d=cs(t,1);d/=np.linalg.norm(d,axis=1)[:,None];a=np.cross(d,[0,0,1.]);a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(d,a);th=np.linspace(0,2*np.pi,n,endpoint=False)
    X=(c[:,None]+r[:,None,None]*(np.cos(th)[None,:,None]*a[:,None]+np.sin(th)[None,:,None]*b[:,None]));N=X-c[:,None];N=N/np.linalg.norm(N,axis=-1,keepdims=True);sl=np.gradient(r,t);N=N-sl[:,None,None]*d[:,None];N/=np.linalg.norm(N,axis=-1,keepdims=True)
    X=X.reshape(-1,3);N=N.reshape(-1,3);F=[]
    for i in range(len(t)-1):
        for j in range(n): p,q=i*n+j,i*n+(j+1)%n; F+=[(p,q,p+n),(q,q+n,p+n)]
    for i,e in ((0,-1),(len(t)-1,1)):
        k=len(X);X=np.r_[X,[c[i]]];N=np.r_[N,[d[i]*e]]
        for j in range(n): p,q=i*n+j,i*n+(j+1)%n; F.append((k,q,p) if e<0 else (k,p,q))
    F=np.array(F);g=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);bad=(g*N[F].sum(1)).sum(1)<0;F[bad]=F[bad][:,::-1];return X,N,F
t=np.linspace(0,s[-1]*.985,20);A=tube(t,rs(t),0)
L=np.linspace(-1,1,9);tc=s[3]+.006+L*.015;K=tube(tc,rs(tc)-.003+.0095*np.sqrt(np.clip(1-L**4,0,1)),0)
def spot(box):
    k=ok&(x>box[0])&(x<box[1])&(y>box[2])&(y<box[3])&(B>G*.95);c=np.median(im[k],0);mu=np.stack([uniform_filter(im[...,q],15) for q in range(3)],-1);var=np.stack([uniform_filter(im[...,q]**2,15) for q in range(3)],-1)-mu**2;sc=np.where(minimum_filter(ok,15),var.sum(-1)+((mu-c)**2).sum(-1),1e9);i=np.unravel_index(sc.argmin(),sc.shape);print('colour wanted',c.round(),'found',mu[i].round());return ((i[1]+.5)/im.shape[1],(i[0]+.5)/im.shape[0])
u1=spot((-.135,-.10,.44,.49));u2=spot((-.175,-.15,.40,.45))
# the pale cuff painted on the sack becomes sack
tt=np.linspace(0,s[-1],200);dd=cKDTree(cs(tt)).query(Q.reshape(-1,3),workers=6)[0].reshape(ok.shape);sack=ok&(x>.12)&(x<.215)&(z<.035)&(z>-.10)&(y>.40)&(y<.50);pale=sack&(B>G*.93)&(dd>.021)
br=np.median(im[ok&(x>.12)&(x<.2)&(z<-.02)&(z>-.08)&(y>.45)&(y<.52)&(R>G*1.2)&(R<G*1.6)],0);a=np.clip(gaussian_filter(pale.astype(float),4)*3.5,0,1)[...,None]*(sack&(dd>.019))[...,None];im=im*(1-a)+br*a;print('cuff on sack',pale.sum(),'brown',br.round())
old=ok&(dd<.026)&(x>.092)&(x<.20)&(z>.004)&(y<.505);a=np.clip(gaussian_filter(old.astype(float),3)*2.5,0,1)[...,None]*old[...,None];im=im*(1-a)+np.array([193,154,160.])*a;R,G,B=im.transpose(2,0,1)
# orange on the left ear becomes the pink of the right one
box=ok&(abs(x)>.07)&(y>.6)&(y<.76)&(z>-.05);pink=box&(R>G*1.35)&(B>G*.9);org=box&(x>0)&(R>B*2.0);tr=cKDTree(Q[pink&(x>0)]);d_,_=tr.query(Q[org]);o2=np.zeros_like(org);o2[org]=d_<.022
src=pink&(x<0);w=np.clip(gaussian_filter(o2.astype(float),3)*3.5,0,1)*(box&(x>0)&(R>B*1.35));k=w>0;_,j=cKDTree(Q[src]*[-1,1,1]).query(Q[k],k=6,workers=6);im[k]=im[k]*(1-w[k][:,None])+im[src][j].mean(1)*w[k][:,None];print('ear orange',o2.sum(),'of',org.sum())
m['im']=im;glbio.save(m,'e.glb');m=glbio.load('e.glb');d=m['d'];Bf=m['B'];iv=d['bufferViews'][d['images'][0]['bufferView']];img=bytes(Bf[iv['byteOffset']:iv['byteOffset']+iv['byteLength']])
X=np.r_[A[0],K[0]];N=np.r_[A[1],K[1]];F=np.r_[A[2],K[2]+len(A[0])];uv=np.r_[np.tile(u1,(len(A[0]),1)),np.tile(u2,(len(K[0]),1))]
V=[np.r_[m['v'],X].astype('<f4'),np.r_[m['n'],N].astype('<f4'),np.r_[m['uv'],uv].astype('<f4')];FF=np.r_[m['f'],F+len(m['v'])].astype('<u4').reshape(-1);o='../out/thief/thief.glb';out=bytearray();bv=[];ac=[]
exec(open(__file__.rsplit('/',1)[0]+'/addmoss.py').read().split("out=bytearray(); bv=[]; ac=[]")[1])
