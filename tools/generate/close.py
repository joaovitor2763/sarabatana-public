# blender -b --factory-startup -P close.py -- model.glb out.png cx cy cz size "az,el" ... : near views in Blender axes (z up)
import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:];bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete();bpy.ops.import_scene.gltf(filepath=a[0])
import mathutils
bb=[o.matrix_world@Vector(c) for o in bpy.data.objects if o.type=='MESH' for c in o.bound_box];print('BOX',[round(min(v[i] for v in bb),3) for i in range(3)],[round(max(v[i] for v in bb),3) for i in range(3)])
c=Vector(map(float,a[2:5]));S=float(a[5]);sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH';sc.display.shading.light='STUDIO';sc.display.shading.color_type='TEXTURE';sc.render.resolution_x=sc.render.resolution_y=600
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);cam.data.type='ORTHO';cam.data.ortho_scale=S;sc.camera=cam
for i,v in enumerate(a[6:]):
    az,el=[math.radians(float(x)) for x in v.split(',')];d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)));cam.location=c+d*5;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.render.filepath=a[1]+f'{i}.png';bpy.ops.render.render(write_still=True)
