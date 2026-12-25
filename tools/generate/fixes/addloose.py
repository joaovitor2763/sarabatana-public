# addloose.py dump.post.bin raw.glb out.glb minfaces : puts big loose pieces (legs that do not touch the robe) back into the raw .glb, coloured from the dump's voxels
import sys,json,struct,io,numpy as np; from PIL import Image; from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
Image.MAX_IMAGE_PIXELS=None
b=np.memmap(sys.argv[1],np.uint8,'r');V,F,M,res=np.frombuffer(b[:16],'<i4');o=16;v=np.frombuffer(b[o:o+12*V],'<f4').reshape(-1,3);o+=12*V;f=np.frombuffer(b[o:o+12*F],'<i4').reshape(-1,3);o+=12*F
k,l=connected_components(coo_matrix((np.ones(2*F,np.uint8),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(V,V)),False);l=l[f[:,0]];c=np.bincount(l,minlength=k);big=[i for i in np.argsort(-c)[1:] if c[i]>=int(sys.argv[4])];g=f[np.isin(l,big)];print('pieces',[int(c[i]) for i in big])
R=b[o:o+36*M]; I=np.frombuffer(R[:12*M],'<i4').reshape(-1,3); A=np.frombuffer(R[12*M:],'<f4').reshape(-1,6); print('voxel ids',I.min(0),I.max(0),'attr',A[::999].min(0).round(2),A[::999].max(0).round(2))
lo,hi=v[f[::50]].reshape(-1,3).min(0),v[f[::50]].reshape(-1,3).max(0); C=(I+.5)/res-.5
best=None
for name,D in (('xyz',C),('xz-y',np.stack([C[:,0],C[:,2],-C[:,1]],1)),('x-zy',np.stack([C[:,0],-C[:,2],C[:,1]],1))):
    e=abs(D.min(0)-lo).max()+abs(D.max(0)-hi).max(); print(name,e.round(3))
    if best is None or e<best[0]: best=(e,name,D)
D=best[2]; near=(D[:,1]<v[g].reshape(-1,3)[:,1].max()+.01); T=cKDTree(D[near]); ce=v[g].mean(1); d,i=T.query(ce,k=4,workers=6); rgb=A[near][i][...,:3].mean(1); print('gap',np.median(d[:,0]),'colour',rgb.mean(0))
G=bytearray(open(sys.argv[2],'rb').read());n=struct.unpack('<I',G[12:16])[0];d=json.loads(G[20:20+n]);B=bytearray(G[28+n:]);q=d['meshes'][0]['primitives'];assert len(q)==1;q=q[0]
def rd(i,t,m): a=d['accessors'][i];w=d['bufferViews'][a['bufferView']];s=w.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bytes(B[s:s+a['count']*m*np.dtype(t).itemsize]),t).reshape(-1,m)
P=rd(q['attributes']['POSITION'],'<f4',3);N=rd(q['attributes']['NORMAL'],'<f4',3);U=rd(q['attributes']['TEXCOORD_0'],'<f4',2).copy();Fi=rd(q['indices'],{5125:'<u4',5123:'<u2'}[d['accessors'][q['indices']]['componentType']],1).reshape(-1,3).astype('<u4')
mat=d['materials'][q['material']]['pbrMetallicRoughness'];print({k:v for k,v in mat.items()});
def vol(p,t): a,b_,c_=p[t[:,0]],p[t[:,1]],p[t[:,2]];return np.einsum('ij,ij->i',a-p[t[0,0]],np.cross(b_-p[t[0,0]],c_-p[t[0,0]])).sum()
flip=vol(P,Fi)*vol(v,g)<0;print('flip',flip); g=g[:,::-1] if flip else g
K=len(g);W=4096;per=W//3;rows=(K+per-1)//per;extra=int(np.ceil(rows*3/512)*512)
p2=v[g].reshape(-1,3);fn=np.cross(p2[1::3]-p2[::3],p2[2::3]-p2[::3]);vn=np.zeros((V,3));[np.add.at(vn,g[:,j],fn) for j in range(3)];n2=vn[g].reshape(-1,3);n2/=np.linalg.norm(n2,axis=1)[:,None]+1e-12
ids=np.arange(K);ux=(ids%per)*3+1.5;uy=W+(ids//per)*3+1.5;H=W+extra;U[:,1]*=W/H;u2=np.repeat(np.stack([ux/W,uy/H],1),3,0)
idx=np.r_[Fi.ravel(),len(P)+np.arange(3*K)].astype('<u4')
used=set();
def put(x,target=None):
    while len(B)%4:B.append(0)
    s=len(B);B.extend(x);d['bufferViews'].append(dict(buffer=0,byteOffset=s,byteLength=len(x),**({'target':target} if target else {})));return len(d['bufferViews'])-1
def acc(i,x,t): a=d['accessors'][i];a['bufferView']=put(x.astype(t).tobytes());a['byteOffset']=0;a['count']=len(x) if x.ndim>1 else x.size;a['componentType']={'<f4':5126,'<u4':5125}[t]; ('min' in a) and a.update(min=x.min(0).tolist() if x.ndim>1 else [int(x.min())],max=x.max(0).tolist() if x.ndim>1 else [int(x.max())])
acc(q['attributes']['POSITION'],np.vstack([P,p2]),'<f4');acc(q['attributes']['NORMAL'],np.vstack([N,n2]),'<f4');acc(q['attributes']['TEXCOORD_0'],np.vstack([U,u2]),'<f4');acc(q['indices'],idx,'<u4')
for key,fill in (('baseColorTexture',rgb),('metallicRoughnessTexture',None)):
    if key not in mat: continue
    im=d['images'][d['textures'][mat[key]['index']].get('source',d['textures'][mat[key]['index']].get('extensions',{}).get('EXT_texture_webp',{}).get('source'))];w=d['bufferViews'][im['bufferView']];s=w.get('byteOffset',0);pic=np.asarray(Image.open(io.BytesIO(bytes(B[s:s+w['byteLength']]))));print(key,pic.shape)
    s_=pic.shape[0]//W if pic.shape[0]>=W else 1; new=np.zeros((extra*pic.shape[0]//W,)+pic.shape[1:],pic.dtype)
    if fill is not None and pic.shape[0]==W:
        blk=np.zeros((rows*per,3),'u1');blk[:K]=np.clip(rgb*255,0,255);blk=np.repeat(np.repeat(blk.reshape(rows,per,3),3,0),3,1);new[:rows*3,:per*3,:3]=blk; 
        if pic.shape[2]==4:new[...,3]=255
    else: new[:]=np.median(pic.reshape(-1,pic.shape[2]),0)
    z=io.BytesIO();Image.fromarray(np.vstack([pic,new])).save(z,'PNG',compress_level=1);im['bufferView']=put(z.getvalue());im['mimeType']='image/png'; 
    tx=d['textures'][mat[key]['index']]; ex=tx.pop('extensions',None); 
    if ex: tx['source']=ex['EXT_texture_webp']['source']
while len(B)%4:B.append(0)
d['buffers'][0]['byteLength']=len(B);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(sys.argv[3],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B);print('written',K,'faces added')
