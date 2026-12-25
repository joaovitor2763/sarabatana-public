# glbio.py : read and write the simple one-mesh, one-JPEG .glb files that light.py makes; texel -> 3D position map
import json,struct,io,os,sys,numpy as np; from PIL import Image
TY={5121:'u1',5123:'<u2',5125:'<u4'}
def blender(script): # the command that runs a script with bpy: $BLENDER, or this Python when bpy was installed with pip
    b=os.environ.get('BLENDER'); return [b,'-b','--factory-startup','-P',script] if b else [sys.executable,script]
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); B=bytearray(b[28+n:]); bv=lambda i:(d['bufferViews'][i]['byteOffset'],d['bufferViews'][i]['byteLength'])
    assert len(d['meshes'][0]['primitives'])==1; q=d['meshes'][0]['primitives'][0]; a=lambda i:d['accessors'][i]
    def arr(i,t,k): o,l=bv(a(i)['bufferView']); return np.frombuffer(bytes(B[o:o+a(i)['count']*k*np.dtype(t).itemsize]),t).reshape(-1,k).copy()
    v,nr,uv=(arr(q['attributes'][k],'<f4',m) for k,m in (('POSITION',3),('NORMAL',3),('TEXCOORD_0',2))); f=arr(q['indices'],TY[a(q['indices'])['componentType']],1).reshape(-1,3).astype(int)
    o,l=bv(d['images'][0]['bufferView']); return dict(d=d,B=B,v=v,n=nr,uv=uv,f=f,im=np.asarray(Image.open(io.BytesIO(bytes(B[o:o+l]))).convert('RGB')).astype('f4'))
def save(m,p,quality=93):
    d=m['d']; B=m['B']; q=d['meshes'][0]['primitives'][0]
    for k,x in (('POSITION',m['v']),('NORMAL',m['n'])):
        a=d['accessors'][q['attributes'][k]]; o=d['bufferViews'][a['bufferView']]['byteOffset']; x=x.astype('<f4'); B[o:o+x.nbytes]=x.tobytes()
        if 'min' in a: a['min']=x.min(0).tolist(); a['max']=x.max(0).tolist()
    a=d['accessors'][q['indices']]; o=d['bufferViews'][a['bufferView']]['byteOffset']; x=m['f'].reshape(-1).astype(TY[a['componentType']]); assert x.size==a['count']; B[o:o+x.nbytes]=x.tobytes()
    w=io.BytesIO(); Image.fromarray(np.clip(m['im'],0,255).round().astype('u1')).save(w,'JPEG',quality=quality,subsampling=0); w=w.getvalue(); iv=d['bufferViews'][d['images'][0]['bufferView']]; assert iv['byteOffset']+iv['byteLength']+3>=len(B)
    B=B[:iv['byteOffset']]+w; B+=b'\0'*(-len(B)%4); iv['byteLength']=len(w); d['buffers'][0]['byteLength']=len(B); n=p.split('/')[-1][:-4]
    for x in (d['nodes'][0],d['meshes'][0],d['materials'][0]): x['name']=n
    j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B)
def texels(m):
    H,W=m['im'].shape[:2]; X=np.full((H,W,3),np.nan,'f4'); T=m['uv']*[W,H]-.5; V=m['v']
    for t in m['f']:
        a,b,c=T[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1; x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
        D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        yy,xx=np.mgrid[y0:y1,x0:x1]; s=((xx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(yy-a[1]))/D; u=((b[0]-a[0])*(yy-a[1])-(xx-a[0])*(b[1]-a[1]))/D; k=(s>-.02)&(u>-.02)&(s+u<1.02); X[yy[k],xx[k]]=V[t[0]]+s[k,None]*(V[t[1]]-V[t[0]])+u[k,None]*(V[t[2]]-V[t[0]])
    return X
def rebuild(m,p,quality=93): # like save, but the number of points and triangles may have changed
    d=json.loads(json.dumps(m['d'])); q=d['meshes'][0]['primitives'][0]; assert set(q['attributes'])=={'POSITION','NORMAL','TEXCOORD_0'} and len(d['images'])==1; n=len(m['v']); big=n>65535; w=io.BytesIO(); Image.fromarray(np.clip(m['im'],0,255).round().astype('u1')).save(w,'JPEG',quality=quality,subsampling=0)
    B=bytearray(); d['bufferViews']=[]; ac=[]
    for i,(k,x,t) in enumerate((('POSITION',m['v'],'<f4'),('NORMAL',m['n'],'<f4'),('TEXCOORD_0',m['uv'],'<f4'),(None,m['f'].reshape(-1),'<u4' if big else '<u2'),('img',None,None))):
        b=w.getvalue() if k=='img' else x.astype(t).tobytes(); o=len(B); B+=b+b'\0'*(-len(b)%4); d['bufferViews'].append(dict(buffer=0,byteOffset=o,byteLength=len(b),**({} if k=='img' else {'target':34963 if k is None else 34962})))
        if k!='img': ac.append(dict(bufferView=i,byteOffset=0,componentType={'<f4':5126,'<u4':5125,'<u2':5123}[t],count=len(x),type={'POSITION':'VEC3','NORMAL':'VEC3','TEXCOORD_0':'VEC2',None:'SCALAR'}[k],**({'min':x.min(0).astype(float).tolist(),'max':x.max(0).astype(float).tolist()} if k=='POSITION' else {})))
    d['accessors']=ac; q['attributes']={'POSITION':0,'NORMAL':1,'TEXCOORD_0':2}; q['indices']=3; d['images'][0]['bufferView']=4; d['images'][0]['mimeType']='image/jpeg'; d['buffers']=[{'byteLength':len(B)}]; j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B))
