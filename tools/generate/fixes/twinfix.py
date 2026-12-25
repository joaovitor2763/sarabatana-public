# twinfix.py in out : stone collar over the broken chimney, one stone colour, beige leaf scrap painted green, pinholes closed
import sys,numpy as np,glbio as G
from collections import defaultdict
m=G.load(sys.argv[1]);v,f=m['v'].astype(float),m['f'];H,W=m['im'].shape[:2];im=m['im']=m['im'].astype(float)
X=G.texels(m);K=np.isfinite(X[...,0]);P=X[K];c=im[K];sat=(c.max(1)-c.min(1))/np.maximum(c.max(1),1);r=np.hypot(P[:,0]-(.275+.07*np.clip(P[:,1]/.25,0,1)-.035+.035*(P[:,1]<.25)),P[:,2]+.203)
near=(P[:,0]>.2)&(P[:,0]<.38)&(P[:,2]<-.13)&(P[:,2]>-.265);stone=near&(sat<.36)&(P[:,1]<.56);up=stone&(P[:,1]>.40)&(P[:,1]<.55)&(c[:,2]>c[:,1]);tone=np.median(c[up],0);low=stone&(P[:,1]<.36);lm=np.array([190.,151,136]);print('stone tone',tone,up.sum(),low.sum())
beige=np.clip((c[:,1]-c[:,2]+4)/14,0,1)*low;lum=c.mean(1)/lm.mean();c=c*(1-beige[:,None])+beige[:,None]*tone*np.clip(lum,.6,1.15)[:,None]
o=im[K];axis=np.array([.306,-.203]);d=np.hypot(P[:,0]-axis[0],P[:,2]-axis[1]);flap=(d>.076)&(P[:,1]>.25)&(P[:,1]<.43)&(P[:,0]>.33)&(P[:,2]<-.13)&(o[:,0]-o[:,2]>18)&(o[:,0]>o[:,1]*1.08)&((o.max(1)-o.min(1))/np.maximum(o.max(1),1)<.5);print('flap texels',flap.sum());c[flap]=np.array([122.,132,48])*(o[flap].mean(1)/o[flap].mean())[:,None]
im[K]=c
px=np.clip((m['uv']*[W,H]).astype(int),0,[W-1,H-1]);vc=im[px[:,1],px[:,0]]
nv,nn,nu,nf=[],[],[],[];base=len(v)
# collar
j=np.argmin(np.linalg.norm(vc-tone*1.03,axis=1)+1e3*~((np.abs(v[:,0]-.3)<.08)&(v[:,2]<-.13)&(v[:,1]>.1)&(v[:,1]<.56)));A,Bn=28,8;ctr=np.array([.296,.139,-.204])
for a in range(A):
    th=2*np.pi*a/A;u=np.array([np.cos(th),0,np.sin(th)]);w=1+.02*np.sin(3*th+1)
    for b in range(Bn+1):
        ph=-np.pi/2+np.pi*b/Bn;cs,sn=np.cos(ph),np.sin(ph);R=(.046+.0225*np.sign(cs)*abs(cs)**.6)*w;nv.append(ctr+u*R+[0,.024*np.sign(sn)*abs(sn)**.75,0]);nn.append(u*cs+np.array([0,sn,0]));nu.append(m['uv'][j])
for a in range(A):
    for b in range(Bn):
        i=base+a*(Bn+1)+b;k=base+((a+1)%A)*(Bn+1)+b;nf+=[[i,i+1,k],[k,i+1,k+1]]
# pinholes
q,inv=np.unique(np.round(v,5),axis=0,return_inverse=True);inv=inv.ravel();F=inv[f];cnt=defaultdict(int)
for t in F:
    for a,b in ((0,1),(1,2),(2,0)): cnt[(t[a],t[b])]+=1
nxt=defaultdict(list)
for (a,b) in cnt:
    if (b,a) not in cnt: nxt[a].append(b)
rep=np.zeros(len(q),int);rep[inv]=np.arange(len(v));seen=set();closed=0
for s in list(nxt):
    if s in seen or len(nxt[s])!=1: continue
    L=[s];x=nxt[s][0]
    while x!=s and len(L)<=16 and len(nxt.get(x,[]))==1 and x not in L: L.append(x);x=nxt[x][0]
    if x!=s or not 3<=len(L)<=16: continue
    size=np.ptp(q[L],axis=0).max();cc=q[L].mean(0)
    if size>.04: continue
    seen|=set(L);closed+=1;N=m['n'][rep[L]].mean(0);N/=np.linalg.norm(N)+1e-9;near=np.argsort(np.linalg.norm(v-cc,axis=1))[:60];med=np.median(vc[near],0);uu=m['uv'][near[np.argmin(np.linalg.norm(vc[near]-med,axis=1))]];i0=base+len(nv)
    for w in [cc]+[q[l] for l in L]: nv.append(w);nn.append(N);nu.append(uu)
    for a in range(len(L)): nf.append([i0,i0+1+(a+1)%len(L),i0+1+a])
print('pinholes closed',closed)
m['v']=np.vstack([v,nv]).astype('f4');m['n']=np.vstack([m['n'],nn]).astype('f4');m['uv']=np.vstack([m['uv'],nu]).astype('f4');m['f']=np.vstack([f,nf]);m['v'][:,1]-=m['v'][:,1].min();G.rebuild(m,sys.argv[2])
