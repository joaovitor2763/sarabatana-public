# blender ... -P pick.py -- model.glb "view px py [r]" ... : 3D place (glTF axes) of a pixel in the 520 px picture of full.py: rim = nearest surface around it, floor = what lies at the pixel
import bpy,sys,math,numpy as np
from mathutils import Vector,Matrix; from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]
V=[o.matrix_world@v.co for v in o.data.vertices]; T=BVHTree.FromPolygons(V,[tuple(f.vertices) for f in o.data.polygons]); A=np.array(V); used=np.unique([i for f in o.data.polygons for i in f.vertices]); lo,hi=A.min(0),A.max(0); c=Vector((lo+hi)/2); r=max(hi-lo); d=r*2.85; L=Vector((0,-d*math.cos(.08),d*math.sin(.08))); Q=(-L).to_track_quat('-Z','Y').to_matrix()
g=lambda p:np.array([p[0],p[2],-p[1]]).round(3)
for s in a[1:]:
    w=[float(x) for x in s.split()]; j,px,py=w[:3]; R=w[3] if len(w)>3 else 12; Z=Matrix.Rotation(math.radians(-45*j),3,'Z'); org=c+Z@L; H=[]
    for dx in np.linspace(-R,R,13):
        for dy in np.linspace(-R,R,13):
            q=Vector((((px+dx)/520-.5)*36/85,(.5-(py+dy)/520)*36/85,-1)).normalized(); u=Z@Q@q; h=T.ray_cast(org,u)
            if h[0] is not None: H.append((h[3],*h[0],h[1].dot(u)>0))
    H=np.array(H); m=np.median(H[:,0]); q=Vector(((px/520-.5)*36/85,(.5-py/520)*36/85,-1)).normalized(); u=Z@Q@q; h=T.ray_cast(org,u); k=H[:,0]<m
    print('PICK',s,'| rim',g(H[k,1:4].mean(0)),'floor',g(h[0]) if h[0] else None,'depth %.3f'%((h[3] if h[0] else 0)-H[k,0].mean()),'toward viewer',g(-u),'back faces',int(H[:,4].sum()),'px=%.4f'%(m*36/85/520))
