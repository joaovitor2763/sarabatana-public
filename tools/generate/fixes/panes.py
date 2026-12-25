# panes.py near.glb lod.glb : give the windows of a distant version what the near one shows from the front (panes sit deep behind the frame and get lost)
import sys,numpy as np,glbio as G
from scipy.ndimage import label
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
def get(p):
    m=G.load(p);T=G.texels(m);q=dict(m);q['v']=m['n'];N=G.texels(q);ok=~np.isnan(T[...,0]);return m,ok,T[ok].astype(float),N[ok].astype(float),m['im'][ok].astype(float)
a,oa,P,N,C=get(sys.argv[1]);b,ob,Q,M,D=get(sys.argv[2]);H=P[:,1].max()
y=(C[:,0]>190)&(C[:,1]>130)&(C[:,2]<110)&(P[:,1]>.36*H)&(P[:,1]<.62*H)&(P[:,2]>0);p=P[y];im=b['im'].copy();out=D.copy();done=0
for side in (-1,1):
    k=p[:,0]*side>.05;c=np.median(p[k],0);k2=k&(np.linalg.norm(p-c,axis=1)<.09);c=(np.percentile(p[k2],2,axis=0)+np.percentile(p[k2],98,axis=0))/2;ax=np.array([c[0],0,c[2]]);ax/=np.linalg.norm(ax);rr=np.percentile(np.hypot((p[k2]-c)@np.cross([0,1,0],ax),p[k2][:,1]-c[1]),97)*1.03;s=np.cross([0,1,0],ax)
    f=lambda X:((X-c)@s,X[:,1]-c[1],(X-c)@ax)
    u,v,d=f(P);g=.0022;k=(np.hypot(u,v)<rr*1.25)&(np.abs(d)<.09);u,v,d=u[k],v[k],d[k];cc=C[k];key=np.round(u/g).astype(int)*100000+np.round(v/g).astype(int);o=np.lexsort((-d,key));_,fi=np.unique(key[o],return_index=True);o=o[fi];front=d[o]>np.median(d[o])-.045;good=cc[o].max(1)>90;o=o[front&good];tr=cKDTree(np.c_[u[o],v[o]])
    u2,v2,d2=f(Q);k=(np.hypot(u2,v2)<rr)&(np.abs(d2)<.06)&(M@ax>.05);_,j=tr.query(np.c_[u2[k],v2[k]],k=4);out[k]=cc[o][j].mean(1);done+=k.sum();print('window',c.round(3),'radius',rr.round(3),'texels',k.sum())
from scipy import ndimage as nd
im[ob]=out;e=nd.distance_transform_edt(~ob,return_distances=False,return_indices=True);b['im']=im[e[0],e[1]];G.rebuild(b,sys.argv[2],93)
