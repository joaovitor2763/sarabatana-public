# lod.py in.glb out.glb faces voxel close smooth tex : a round distant version. Fill the volume, smooth it, simplify, new UVs, colours from the original
import sys,json,struct,io,subprocess,os,numpy as np,glbio,fast_simplification as fs
from scipy import ndimage as nd; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes; from PIL import Image
i,o=sys.argv[1:3]; nf=int(sys.argv[3]); h,cl,sm=map(float,sys.argv[4:7]); ts=int(sys.argv[7]); m=glbio.load(i); v,f=m['v'],m['f']
rng=np.random.default_rng(1); a=v[f]; ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1); n=int(ar.sum()/2/(h*h)*14); t=rng.choice(len(f),n,p=ar/ar.sum()); r=rng.random((n,2)); r[r.sum(1)>1]=1-r[r.sum(1)>1]; P=a[t,0]+r[:,:1]*(a[t,1]-a[t,0])+r[:,1:]*(a[t,2]-a[t,0])
pad=int(cl/h)+6; lo=P.min(0)-pad*h; sh=np.ceil((P.max(0)-lo)/h).astype(int)+pad+1; occ=np.zeros(sh,bool); occ[tuple(((P-lo)/h).astype(int).T)]=True
low=int((P[:,1].min()-lo[1])/h); base=nd.binary_closing(np.pad(occ[:,low:low+int(.05/h)+1].any(1),30),iterations=25)[30:-30,30:-30]; occ[:,low+1]|=nd.binary_fill_holes(base)   # close the open foot
hit=np.zeros(sh,np.uint8); N=int(float(os.environ.get('LODREACH','.42'))/h)   # inside = the shell is met in nearly every one of 26 directions
for d in [(x,y,z) for x in (-1,0,1) for y in (-1,0,1) for z in (-1,0,1) if (x,y,z)!=(0,0,0)]:
    A=np.zeros(sh,bool); q=occ.copy()
    for _ in range(int(N/np.linalg.norm(d))): q=np.roll(q,d,(0,1,2)); A|=q
    hit+=A
ins=nd.binary_opening(nd.median_filter((hit>=25).astype('u1'),3)>0,iterations=1)
free=nd.distance_transform_edt(~occ)>cl/h; L,_=nd.label(free); out=L==L[0,0,0]; solid=nd.distance_transform_edt(~out)>cl/h; solid|=occ|ins; solid=nd.binary_closing(solid,iterations=2)|solid   # what a ball of radius cl cannot reach is inside
sd=nd.distance_transform_edt(solid)-nd.distance_transform_edt(~solid); sd=nd.gaussian_filter(np.clip(sd,-4,4).astype('f4'),sm)
V,F,_,_=marching_cubes(sd,.35); V=(V*h+lo+h/2).astype('f4'); X=V[F]; 
if (X[:,0]*np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0])).sum()<0: F=F[:,::-1]
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
c=connected_components(coo_matrix((np.ones(3*len(F)),(F[:,[0,1,2]].ravel(),F[:,[1,2,0]].ravel())),(len(V),)*2),False)[1][F[:,0]]; q=np.bincount(c); F=F[q[c]>.004*len(F)]; u,k=np.unique(F,return_inverse=True); V=V[u]; F=k.reshape(-1,3)
V,F=fs.simplify(V,F.astype('i4'),target_count=nf,agg=float(os.environ.get('LODAGG','3'))); V=V*1.; b0=v[np.unique(f)]; V=(V-V.min(0))/np.ptp(V,axis=0)*np.ptp(b0,axis=0)+b0.min(0)
np.savez(('/tmp/lod_in_%d.npz'%os.getpid()),V=V,F=F); s='''
import bpy,numpy as np
d=np.load('/tmp/lod_in_PID.npz'); bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('m'); me.from_pydata(d['V'].tolist(),[],d['F'].tolist()); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); me.shade_smooth()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT')
n=np.array([c.vector[:] for c in me.corner_normals]); uv=np.array([l.uv[:] for l in me.uv_layers[0].data]); np.savez('/tmp/lod_out_PID.npz',f=np.array([l.vertex_index for l in me.loops]),n=n,uv=uv)
'''; bp='/tmp/lod_b_%d.py'%os.getpid(); open(bp,'w').write(s.replace('PID',str(os.getpid()))); subprocess.run(glbio.blender(bp),check=True,capture_output=True)
B=np.load(('/tmp/lod_out_%d.npz'%os.getpid())); uv=B['uv'].copy(); uv[:,1]=1-uv[:,1]; K=np.c_[B['f'],np.round(uv*65535),np.round(B['n']*127)].astype(int); _,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True); vv=V[B['f'][first]].astype('<f4'); nn=B['n'][first].astype('<f4'); uu=uv[first].astype('<f4'); ff=inv.ravel().reshape(-1,3)
g=dict(v=vv,uv=uu,f=ff,im=np.zeros((ts,ts,3),'f4')); T=glbio.texels(g); ok=~np.isnan(T[...,0]); S=glbio.texels(m); so=~np.isnan(S[...,0]); sp=S[so]; sc=m['im'][so]
q=m['uv'][f]; e1,e2=q[:,1]-q[:,0],q[:,2]-q[:,0]; z=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])<1e-12; hh,ww=m['im'].shape[:2]; k=z[t]   # added cushions share one picture point, so texels() cannot see them
if k.any(): c_=q[t[k]].mean(1); sp=np.r_[sp,P[k]]; sc=np.r_[sc,m['im'][np.clip((c_[:,1]*hh).astype(int),0,hh-1),np.clip((c_[:,0]*ww).astype(int),0,ww-1)]]; print('cushion samples',k.sum())
d,j=cKDTree(sp).query(T[ok],k=24,workers=6); w=np.exp(-(d/(d[:,:1]+.006))**2*1.); col=(sc[j]*w[...,None]).sum(1)/w.sum(1)[:,None]; im=np.zeros((ts,ts,3)); im[ok]=col; e=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); im=im[e[0],e[1]]
bio=io.BytesIO(); Image.fromarray(np.clip(im,0,255).round().astype('u1')).save(bio,'JPEG',quality=93,subsampling=0)
bb=bytearray(); bv=[]; 
def add(x,t=None):
    bb.extend(b'\0'*(-len(bb)%4)); q=dict(buffer=0,byteOffset=len(bb),byteLength=len(x)); t and q.update(target=t); bb.extend(x); bv.append(q); return len(bv)-1
ac=[dict(bufferView=add(x.tobytes(),34962),componentType=5126,count=len(x),type=t) for x,t in ((vv,'VEC3'),(nn,'VEC3'),(uu,'VEC2'))]; ac[0].update(min=vv.min(0).tolist(),max=vv.max(0).tolist()); I=ff.astype('<u4').reshape(-1); ac.append(dict(bufferView=add(I.tobytes(),34963),componentType=5125,count=len(I),type='SCALAR')); iv=add(bio.getvalue()); bb.extend(b'\0'*(-len(bb)%4)); nm=os.path.basename(o)[:-4]
J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=nm,mesh=0)],meshes=[dict(name=nm,primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2),indices=3,material=0)])],materials=[dict(name=nm,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.8))],textures=[dict(source=0,sampler=0)],samplers=[dict(magFilter=9729,minFilter=9987)],images=[dict(mimeType='image/jpeg',bufferView=iv)],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(bb))])
j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(o,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(bb))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bb),b'BIN\0')+bb); print(nm,'faces',len(ff),'vertices',len(vv),'size',np.ptp(vv,axis=0).round(3),'kB',len(bb)//1000)
