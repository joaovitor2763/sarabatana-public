# addmoss.py in.glb out.glb cx cy cz rx ry rz r g b : add a soft cushion (lumpy ellipsoid), coloured from a plain spot closest to r g b
import sys,json,struct,numpy as np,glbio,fast_simplification as fs; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
i,o=sys.argv[1:3]; L=float(sys.argv[12]) if len(sys.argv)>12 else 1.0; c=np.array(sys.argv[3:6],float); rr=np.array(sys.argv[6:9],float); want=np.array(sys.argv[9:12],float); m=glbio.load(i); b=[0,-9]
a_,b_=26,14; th=np.linspace(0,2*np.pi,a_,endpoint=False); ph=np.linspace(0,np.pi,b_+1); S=np.array([[np.sin(p)*np.cos(t),np.cos(p),np.sin(p)*np.sin(t)] for p in ph for t in th]); q=1+L*(.07*np.sin(5*S[:,0]*1.9+1)*np.cos(4*S[:,2]+2)+.05*np.sin(9*S[:,0])); X=(c+S*rr*q[:,None]).astype('f4'); F=np.array([t for y in range(b_) for x in range(a_) for t in ((y*a_+x,y*a_+(x+1)%a_,(y+1)*a_+x),(y*a_+(x+1)%a_,(y+1)*a_+(x+1)%a_,(y+1)*a_+x))],'i4')
g_=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); F=F[np.linalg.norm(g_,axis=1)>1e-9]; g_=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); 
if ((X[F].mean(1)-c)*g_).sum()<0: F=F[:,::-1].copy()
N=np.zeros_like(X); g=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); [np.add.at(N,F[:,q],g) for q in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
im=m['im']; T=glbio.texels(m); ok=~np.isnan(T[...,0]); from scipy.ndimage import uniform_filter,minimum_filter; mu=np.stack([uniform_filter(im[...,c],25) for c in range(3)],-1); var=np.stack([uniform_filter(im[...,c]**2,25) for c in range(3)],-1)-mu**2; tgt=want; sc=np.where(minimum_filter(ok,25),var.sum(-1)+((mu-tgt)**2).sum(-1),1e9); y,x=np.unravel_index(sc.argmin(),sc.shape); print('spot colour',mu[y,x].round(),'median',tgt.round()); uv=np.tile(((x+.5)/im.shape[1],(y+.5)/im.shape[0]),(len(X),1))
d=m['d']; B=m['B']; iv=d['bufferViews'][d['images'][0]['bufferView']]; img=bytes(B[iv['byteOffset']:iv['byteOffset']+iv['byteLength']])
V=[np.r_[m['v'],X].astype('<f4'),np.r_[m['n'],N].astype('<f4'),np.r_[m['uv'],uv].astype('<f4')]; FF=np.r_[m['f'],F+len(m['v'])].astype('<u4').reshape(-1); out=bytearray(); bv=[]; ac=[]
def add(x,t=None):
    out.extend(b'\0'*(-len(out)%4)); q=dict(buffer=0,byteOffset=len(out),byteLength=len(x)); t and q.update(target=t); out.extend(x); bv.append(q); return len(bv)-1
for x,t in zip(V,('VEC3','VEC3','VEC2')): ac.append(dict(bufferView=add(x.tobytes(),34962),componentType=5126,count=len(x),type=t))
ac[0].update(min=V[0].min(0).tolist(),max=V[0].max(0).tolist()); ac.append(dict(bufferView=add(FF.tobytes(),34963),componentType=5125,count=len(FF),type='SCALAR')); d['images'][0]['bufferView']=add(img); out.extend(b'\0'*(-len(out)%4))
d['accessors']=ac; d['bufferViews']=bv; d['buffers']=[dict(byteLength=len(out))]; d['meshes'][0]['primitives'][0].update(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2),indices=3); nm=o.split('/')[-1][:-4]
for x in (d['nodes'][0],d['meshes'][0],d['materials'][0]): x['name']=nm
j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(o,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out); print('added',len(F),'faces; total',len(FF)//3)
