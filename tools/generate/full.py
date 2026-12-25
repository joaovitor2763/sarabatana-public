# blender -b --factory-startup -P full.py -- model.glb out_prefix [size] [lo hi] : 8 angles, painted and in plain clay; lo hi = part of the height to see close
import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; src,out=a[0],a[1]; size=int(a[2]) if len(a)>2 else 900
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in s.objects if o.type=='MESH']; pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
lo=Vector(min(p[i] for p in pts) for i in range(3)); hi=Vector(max(p[i] for p in pts) for i in range(3)); c=(lo+hi)/2; r=max(hi-lo)
tris=sum(len(p.vertices)-2 for o in ms for p in o.data.polygons)
print('MODEL tris',tris,'size',[round(v,3) for v in hi-lo],'images',[(i.name,tuple(i.size)) for i in bpy.data.images])
p=bpy.context.preferences.addons['cycles'].preferences; gpu=sys.platform=='darwin'
if gpu:
    p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=d.type=='METAL'
s.render.engine='CYCLES'; s.cycles.device='GPU' if gpu else 'CPU'; s.cycles.samples=20; s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=size; s.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.42,.42,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
rig=bpy.data.objects.new('rig',None); s.collection.objects.link(rig); rig.location=c
def light(loc,e,sz,col):
    l=bpy.data.lights.new('l','AREA'); l.energy=e*r*r; l.size=sz*r; l.color=col; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=Vector(loc)*r; o.parent=rig; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light((-1.6,-2,1.8),70,1.4,(1,.95,.88)); light((2,-1.4,.6),22,2,(.88,.92,1)); light((.8,2,1.8),45,1,(1,1,1))
cam=bpy.data.cameras.new('c'); cam.lens=85; co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); co.parent=rig; s.camera=co
d=r*2.85; co.location=(0,-d*math.cos(.08),d*math.sin(.08)); co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler()

clay=bpy.data.materials.new('clay'); clay.use_nodes=True; clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.55,.55,.55,1); clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.6
# zoom box: optional fraction lo hi of the height, seen close
z=[float(v) for v in a[3:5]] if len(a)>4 else None
if z: rig.location=Vector((c.x,c.y,lo.z+(hi.z-lo.z)*(z[0]+z[1])/2)); cam.lens=85*r/((hi.z-lo.z)*(z[1]-z[0]))*.8
for k in ('tex','clay'):
    if k=='clay': s.view_layers[0].material_override=clay
    for j in range(8):
        rig.rotation_euler=(0,0,math.radians(-45*j)); s.render.filepath=f'{out}_{k}{j}.png'; bpy.ops.render.render(write_still=True)
