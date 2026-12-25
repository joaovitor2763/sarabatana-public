# light.py in.glb out.glb texsize  -> geometry + one JPEG colour map, matte
import sys,json,struct,io; from PIL import Image
src,dst,ts=sys.argv[1],sys.argv[2],int(sys.argv[3]); b=open(src,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); B=b[28+n:]
bv=lambda i:(lambda v:B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])(d['bufferViews'][i])
out=bytearray(); views=[]; accs=[]
def add(data,target=None):
    while len(out)%4: out.append(0)
    v={'buffer':0,'byteOffset':len(out),'byteLength':len(data)}; out.extend(data)
    if target: v['target']=target
    views.append(v); return len(views)-1
def acc(i,t):
    a=dict(d['accessors'][i]); assert not a.get('byteOffset') and 'byteStride' not in d['bufferViews'][a['bufferView']]
    a['bufferView']=add(bv(a['bufferView']),t); accs.append(a); return len(accs)-1
prims=[]; tris=0
for m in d['meshes']:
    for p in m['primitives']:
        prims.append({'attributes':{k:acc(p['attributes'][k],34962) for k in ('POSITION','NORMAL','TEXCOORD_0')},'indices':acc(p['indices'],34963),'material':0}); tris+=accs[prims[-1]['indices']]['count']//3
t=d['textures'][d['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]; s=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
im=Image.open(io.BytesIO(bv(d['images'][s]['bufferView']))).convert('RGB').resize((ts,ts),Image.LANCZOS); f=io.BytesIO(); im.save(f,'JPEG',quality=92,subsampling=0); iv=add(f.getvalue())
while len(out)%4: out.append(0)
name=dst.split('/')[-1][:-4]
g={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':name,'mesh':0}],'meshes':[{'name':name,'primitives':prims}],'materials':[{'name':name,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.8}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987}],'images':[{'mimeType':'image/jpeg','bufferView':iv}],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(out)}]}
for x in d.get('nodes',[]): assert not any(k in x for k in ('matrix','rotation','scale','translation')),x
# loose pieces: a flat floor the generator made up under the figure, and crumbs of a few triangles
import numpy as np
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
for p in prims:
    a=accs[p['attributes']['POSITION']]; i=accs[p['indices']]; o=views[i['bufferView']]['byteOffset']; ty={5121:'u1',5123:'<u2',5125:'<u4'}[i['componentType']]
    v=np.frombuffer(bytes(out[views[a['bufferView']]['byteOffset']:][:a['count']*12]),'<f4').reshape(-1,3); f=np.frombuffer(bytes(out[o:][:i['count']*np.dtype(ty).itemsize]),ty).reshape(-1,3).astype(int)
    q=np.unique(np.round(v*1e4).astype(int),axis=0,return_inverse=True)[1].ravel(); t=q[f]; g_=coo_matrix((np.ones(2*len(t)),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(q.max()+1,)*2); L=connected_components(g_,False)[1][t[:,0]]; H=np.ptp(v[:,1]); keep=np.ones(len(f),bool)
    for c in np.unique(L):
        m=L==c; w=v[f[m]].reshape(-1,3)
        if m.sum()<4: keep[m]=False
        elif m.sum()<.15*len(f) and w[:,1].max()<v[:,1].min()+.09*H and max(np.ptp(w[:,0]),np.ptp(w[:,2]))>.35*H: keep[m]=False; print('  removed a made-up floor,',m.sum(),'triangles')
    f=f[keep]; b_=f.astype(ty).tobytes(); out[o:o+len(b_)]=b_; views[i['bufferView']]['byteLength']=len(b_); i['count']=f.size; tris+=int(f.shape[0]-len(keep))
# pivot: bottom centre, the middle of the lowest part (feet, trunk, handle)
import numpy as np
P=[(accs[p['attributes']['POSITION']]) for p in prims]; A=[np.frombuffer(bytes(out[views[a['bufferView']]['byteOffset']:][:a['count']*12]),'<f4').reshape(-1,3) for a in P]; q=np.concatenate([x[np.unique(np.frombuffer(bytes(out[views[accs[p['indices']]['bufferView']]['byteOffset']:][:views[accs[p['indices']]['bufferView']]['byteLength']]),{5121:'u1',5123:'<u2',5125:'<u4'}[accs[p['indices']]['componentType']]))] for x,p in zip(A,prims)]); y0,y1=q[:,1].min(),q[:,1].max(); low=q[q[:,1]<y0+.05*(y1-y0)]; c=(low.min(0)+low.max(0))/2; c[1]=y0
for a,v in zip(P,A): v=(v-c).astype('<f4'); o=views[a['bufferView']]['byteOffset']; out[o:o+v.nbytes]=v.tobytes(); a['min']=v.min(0).tolist(); a['max']=v.max(0).tolist()
j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open(dst,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out)
print(name,'tris',tris,'MB %.2f'%((28+len(j)+len(out))/1e6))
