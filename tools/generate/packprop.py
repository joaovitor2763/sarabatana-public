# packprop.py gameroot name... : run the game's own tools/blender/props.py where bpy cannot be installed with pip (load() and crease() run inside Blender, the rest here)
import sys,types,os,ast,subprocess,tempfile,runpy,pickle
root=os.path.abspath(sys.argv[1]);bl=root+'/tools/blender';sys.path.insert(0,bl);sys.modules['bpy']=types.ModuleType('bpy');keep=sys.argv[2:];sys.argv=['x']
src=open(bl+'/rig.py').read();S={n.name:ast.get_source_segment(src,n) for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)}
def inside(name,need):
    def run(*a,**k):
        d=tempfile.mkdtemp();pickle.dump((a,k),open(d+'/i.p','wb'),4);open(d+'/l.py','w').write('import bpy,pickle,numpy as np\n'+'\n'.join(S[q] for q in need+[name])+f'\na,k=pickle.load(open({d+"/i.p"!r},"rb"))\npickle.dump({name}(*a,**k),open({d+"/o.p"!r},"wb"),4)\n')
        q=subprocess.run([os.environ.get('BLENDER','/Applications/Blender.app/Contents/MacOS/Blender'),'-b','--factory-startup','-P',d+'/l.py'],capture_output=True,text=True)
        if not os.path.exists(d+'/o.p') or not os.path.getsize(d+'/o.p'): print(q.stdout[-800:],q.stderr[-1500:]);sys.exit(1)
        return pickle.load(open(d+'/o.p','rb'))
    return run
import rig
rig.load=inside('load',[]);rig.crease=inside('crease',['texels']);sys.argv=[bl+'/props.py']+keep;runpy.run_path(bl+'/props.py',run_name='__main__')
