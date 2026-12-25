# blender -b --factory-startup -P seeholes.py -- in.glb out.npy : from 160 directions, which rays see the inside (a back face) and where they went in
import bpy,sys,numpy as np
from mathutils import Vector; from mathutils.bvhtree import BVHTree
p,o=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=p); ob=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]
M=ob.matrix_world; V=[M@v.co for v in ob.data.vertices]; T=BVHTree.FromPolygons(V,[tuple(f.vertices) for f in ob.data.polygons]); A=np.array(V); c=(A.min(0)+A.max(0))/2; R=np.linalg.norm(np.ptp(A,axis=0))/2
N=160; k=np.arange(N)+.5; z=1-2*k/N; D=np.c_[np.sqrt(1-z*z)*np.cos(k*2.399963),np.sqrt(1-z*z)*np.sin(k*2.399963),z]; out=[]; hits=0; G=130
for d in D:
    a=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a)
    for u in np.linspace(-R,R,G):
        for w in np.linspace(-R,R,G):
            s=c-d*2*R+a*u+b*w; h=T.ray_cast(Vector(s),Vector(d))
            if h[0] is None: continue
            hits+=1
            if h[1].dot(Vector(d))>.05:
                best=None
                for t in np.arange(h[3]-.01,max(h[3]-.30,0),-.008):
                    q=s+d*t; n=T.find_nearest(Vector(q)); 
                    if best is None or n[3]<best[0]: best=(n[3],t)
                    if (Vector(q)-n[0]).dot(n[1])>.004 and n[3]>.02 and best[1]>t+.03: break   # already outside again
                e=s+d*best[1]; out.append([e[0],e[2],-e[1],d[0],d[2],-d[1],h[3]-best[1]])
out=np.array(out).reshape(-1,7); np.save(o,out); print('SEEN inside: %d of %d rays = %.3f%%'%(len(out),hits,100*len(out)/hits))
from collections import defaultdict
