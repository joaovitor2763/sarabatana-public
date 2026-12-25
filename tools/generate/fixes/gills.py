# gills.py in out : paints the underside of the shaman's hat at the sides like the glowing gills at the front
import sys,numpy as np,glbio as G
from scipy.ndimage import gaussian_filter1d
m=G.load(sys.argv[1]);v,f=m['v'].astype(float),m['f'];t=v[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;c=t.mean(1)
r=np.hypot(c[:,0],c[:,2]-.024);under=(fn[:,1]<-.12)&(c[:,1]>.575)&(c[:,1]<.70)&(r>.085)&(r<.215)
sd=abs(np.sin(np.arctan2(c[:,0],c[:,2]-.024)));b0=np.linspace(.085,.215,8);yy=[np.median(c[under&(sd<.6)&(r>=a)&(r<b),1]) for a,b in zip(b0[:-1],b0[1:])];print('underside height',np.round(yy,3));yu=np.interp(r,(b0[:-1]+b0[1:])/2,yy)
under&=(r>.108)&((c[:,1]>yu-.017)|(c[:,2]<.043))
o=c+fn*0;ear=np.zeros(len(f),bool)
for i in np.where(under&(sd>.55)&(abs(c[:,0])<.185)&(c[:,2]>.0)&(c[:,2]<.13))[0]: # an ear hangs under the hat: something of the hat is just above it
    d=t-c[i];a_,b_,c_=d[:,0],d[:,1],d[:,2];h=[(p[:,0]*q[:,2]-p[:,2]*q[:,0]) for p,q in((a_,b_),(b_,c_),(c_,a_))];hit=((h[0]>0)&(h[1]>0)&(h[2]>0))|((h[0]<0)&(h[1]<0)&(h[2]<0));hit[i]=0
    if hit.any():
        k=np.where(hit)[0];u=(c[k,1]-c[i,1]);k=k[u>.002];ear[i]=((fn[k,1]<-.1).any())
print('ear faces left alone',ear.sum());under&=~ear
H,W=m['im'].shape[:2]
def tex(k): q=dict(m);q['f']=f[k];X=G.texels(q);K=np.isfinite(X[...,0]);return X,K
X,K=tex(under);im=m['im'];R=np.hypot(X[...,0],X[...,2]-.024);A=np.arctan2(X[...,0],X[...,2]-.024);side=abs(np.sin(A))
C=im[K];good=(C[:,0]>120)&(C[:,2]<C[:,0]*.62)&(C[:,1]>C[:,0]*.35)&(side[K]<.75);print('under faces',under.sum(),'texels',K.sum(),'gill-coloured at front/back',good.sum())
bins=np.linspace(.085,.215,14);tab=[]
rk=R[K]
for a,b in zip(bins[:-1],bins[1:]):
    s=C[(rk>=a)&(rk<b)&(side[K]<.6)];s=s[(s[:,2]<s[:,0]*.75)|(s[:,1]>s[:,0])];tab.append(np.median(s,0) if len(s)>20 else [np.nan]*3)
tab=np.array(tab);x=(bins[:-1]+bins[1:])/2;ok=np.isfinite(tab[:,0]);tab=np.stack([np.interp(x,x[ok],tab[ok,i]) for i in range(3)],1);print(tab.round())
col=np.stack([np.interp(R,x,tab[:,i]) for i in range(3)],-1);l=abs(((A*46/(2*np.pi))%1)-.5)*2;col*=(1-.30*np.clip((l-.72)/.28,0,1))[...,None]
w=np.clip((side-.80)/.12,0,1)*np.clip((.212-R)/.012,0,1);w=np.where(K,w,0)[...,None];m['im']=im*(1-w)+np.nan_to_num(col)*w;G.save(m,sys.argv[2])
