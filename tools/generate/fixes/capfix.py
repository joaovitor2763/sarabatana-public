# capfix.py in out : shaman's mushroom hat: lifts the drooping sides so that the rim is level, and makes the hat rounder front to back
import sys,numpy as np,glbio as G
m=G.load(sys.argv[1]);v,f=m['v'].astype(float),m['f'];sm=lambda a,b,t:(lambda k:k*k*(3-2*k))(np.clip((t-a)/(b-a),0,1))
def nrm(p):
    q,i=np.unique(np.round(v,5),axis=0,return_inverse=True);i=i.ravel();t=p[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n=np.zeros((len(q),3));[np.add.at(n,i[f[:,j]],fn) for j in range(3)];n/=np.linalg.norm(n,axis=1)[:,None]+1e-12;return n[i]
x,y,z=v.T;t=y+.9*x*x;w=sm(.55,.60,t);k=sm(.60,.66,t);p=v.copy();p[:,1]+=w*(1.0*x*x);p[:,2]+=k*.24*(z-.024)
a,b=nrm(v),nrm(p);n=m['n']+(b-a);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12;ch=w>0;m['n'][ch]=n[ch];m['v']=p.astype('f4');G.save(m,sys.argv[2])
