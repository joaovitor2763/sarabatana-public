# lighter.py in.json out.json ratio : adds "low" to a goblin body: fewer triangles chosen by shape, on the same points, so nothing tears.
# low.i = triangles over the body's own points; low.m = pairs (point, takes its place and bones from point), which closes the seams of the picture
import sys,json,base64,numpy as np,fast_simplification as fs
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
d=json.load(open(sys.argv[1]));b=lambda k,t:np.frombuffer(base64.b64decode(d[k]),t);p=b('p','<i2').reshape(-1,3)/32767*d['s'];uv=b('uv','<u2').reshape(-1,2)/65535;I=b('i','<u4' if d.get('wide') else '<u2').reshape(-1,3).astype(int);n=len(p)
q,w=np.unique(np.round(p,5),axis=0,return_inverse=True);w=w.ravel();F=w[I];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);I,F=I[ok],F[ok]
ch=connected_components(coo_matrix((np.ones(2*len(I)),(I[:,[0,1]].ravel(),I[:,[1,2]].ravel())),(n,n)),False)[1]
V,G,col=fs.simplify(q.astype('f4'),F.astype('i4'),target_count=int(len(F)*float(sys.argv[3])),agg=3,return_collapses=True);V,G,mp=fs.replay_simplification(q.astype('f4'),F.astype('i4'),col)
grp=mp[w]; lead=np.full(len(V),-1); dist=np.linalg.norm(p-V[np.clip(grp,0,None)],axis=1); order=np.argsort(-dist); lead[grp[order]]=order          # each new corner: its nearest old point
key={}                                                                                                                                                    # and, per picture island, the point there that lies nearest
for i in order: key[(grp[i],ch[i])]=i
M=mp[F]; keep=(M[:,0]!=M[:,1])&(M[:,1]!=M[:,2])&(M[:,0]!=M[:,2]); src=I[keep]; T=M[keep]; _,u=np.unique(np.sort(T,1),axis=0,return_index=True); src,T=src[u],T[u]
out=np.array([[key[(T[r,c],ch[src[r,c]])] for c in range(3)] for r in range(len(T))]); L=p[lead]
used=np.unique(out); mv=[(i,lead[grp[i]]) for i in used if lead[grp[i]]!=i]
a=p[src];c=L[T];na=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);nc=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);flip=((na*nc).sum(1)<0)&(np.linalg.norm(nc,axis=1)>1e-6)
e=np.sort(np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);_,ec=np.unique(e,axis=0,return_counts=True);e0=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);_,e0c=np.unique(e0,axis=0,return_counts=True)
s=lambda x:base64.b64encode(np.asarray(x).astype('<u2').tobytes()).decode(); d['low']={'i':s(out),'m':s(mv)}; json.dump(d,open(sys.argv[2],'w'),separators=(',',':'))
print(sys.argv[1].split('_')[-1],'faces',len(F),'->',len(out),'decimator',len(G),'moved',len(mv),'flipped',flip.sum(),'open edges',(e0c==1).sum(),'->',(ec==1).sum(),'+kB',len(d['low']['i']+d['low']['m'])//1024)
