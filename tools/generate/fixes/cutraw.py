# cutraw.py raw.glb side.npy out.glb : the same file without the marked faces
import sys,json,struct,numpy as np
b=bytearray(open(sys.argv[1],'rb').read());n=struct.unpack('<I',b[12:16])[0];d=json.loads(b[20:20+n]);B=bytearray(b[28+n:]);q=d['meshes'][0]['primitives'];assert len(q)==1
a=d['accessors'][q[0]['indices']];bv=d['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0)+a.get('byteOffset',0);t={5125:'<u4',5123:'<u2'}[a['componentType']]
f=np.frombuffer(bytes(B[o:o+a['count']*np.dtype(t).itemsize]),t).reshape(-1,3);g=f[~np.load(sys.argv[2])].reshape(-1);B[o:o+g.nbytes]=g.tobytes();a['count']=int(g.size)
j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(sys.argv[3],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B);print('faces',len(f),'->',g.size//3)
