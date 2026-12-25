# backhair.py : (Blender) take the face, arms and body of A and the back hair of B; one new unwrap.  args: A.glb B.glb out.glb z0 ytop_of_scarf xmax
import bpy,sys,numpy as np,bmesh
A,B,O,z0=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); from mathutils import kdtree
K=np.load(z0); bpy.ops.import_scene.gltf(filepath=A); o=[x for x in bpy.context.selected_objects if x.type=='MESH'][0]
C=K['A2']; t=kdtree.KDTree(len(C)); [t.insert((c[0],-c[2],c[1]),n) for n,c in enumerate(C)]; t.balance()
me=o.data; me.materials.clear(); bm=bmesh.new(); bm.from_mesh(me); M=o.matrix_world; rm=[f for f in bm.faces if t.find(sum((M@v.co for v in f.verts),M@f.verts[0].co*0)/3)[2]>2e-5]
print('REMOVED',len(rm),'of',len(bm.faces)); bmesh.ops.delete(bm,geom=rm,context='FACES'); bm.to_mesh(me); bm.free()
V=K['V']; pm=bpy.data.meshes.new('p'); pm.from_pydata(np.c_[V[:,0],-V[:,2],V[:,1]].tolist(),[],K['F'].tolist()); pm.uv_layers.new(name=me.uv_layers[0].name); p=bpy.data.objects.new('p',pm); bpy.context.collection.objects.link(p)
bpy.ops.object.select_all(action='DESELECT'); p.select_set(True); bpy.context.view_layer.objects.active=p
m=p.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=2; bpy.ops.object.modifier_apply(modifier='s')
m=p.modifiers.new('d','DECIMATE'); m.ratio=11000/len(pm.polygons); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); print('PATCH FACES',len(p.data.polygons)); obs=[o,p]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.object
while len(o.data.uv_layers)>1: o.data.uv_layers.remove(o.data.uv_layers[-1])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.002,area_weight=0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('t',2048,2048); im.pack(); mt=bpy.data.materials.new('m'); mt.use_nodes=True; n=mt.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; mt.node_tree.links.new(n.outputs[0],mt.node_tree.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.append(mt)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.export_scene.gltf(filepath=O,export_format='GLB',use_selection=True,export_animations=False); print('FACES',len(o.data.polygons))
