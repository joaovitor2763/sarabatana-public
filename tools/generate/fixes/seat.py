# seat.py in out deg [stemradius] : tip a bush backwards by deg, drop its dangling stem below ground, rim of leaves on y=0
import sys,numpy as np,glbio as G
m=G.load(sys.argv[1]);v=m['v'].astype(float);d=float(sys.argv[3]);a=np.radians(d);c=v.mean(0)
R=np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]]);q=(v-c)@R.T
x=(q[:,[0,2]].min(0)+q[:,[0,2]].max(0))/2;q[:,[0,2]]-=x;h=np.hypot(q[:,0],q[:,2]);th=np.arctan2(q[:,0],q[:,2]);L=[]
for k in range(12):
    s=(np.abs((th-(-np.pi+(k+.5)*np.pi/6)+np.pi)%(2*np.pi)-np.pi)<np.pi/12)&(h>.45*h.max());L.append(q[s,1].min())
L=np.array(L);y0=np.median(L);print(d,'rim by angle',(L-y0).round(3),'spread',np.ptp(L).round(3),'below',((q[:,1]<y0).mean()).round(3))
q[:,1]-=y0;m['v']=q.astype('f4');m['n']=(m['n']@R.T).astype('f4')
if sys.argv[2]!='-':G.save(m,sys.argv[2])
