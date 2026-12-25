"""Pose study for Paina: holding the blowgun and blowing it. Writes blow.glb and carry.glb (Y up, front +Z) into a folder.

  python3 tools/blender/hero_pose.py OUT_DIR        needs numpy, scipy, scikit-image, pillow, trimesh; no Blender

What it shows, for rig.py and the game:
  fix()     cleaner weights: arms no longer pull the scarf and belly, the face follows only the head
  grip()    fingers curled round a tube of radius r that lies across the palm
  sleeve()  the modelled sleeve is cut away and drawn as a smooth curve from shoulder to wrist, because the arms are
            far too short to reach the mouth by turning alone (they would stretch three to four times)
  patches() closes the two openings that this leaves under the arms
  blow, carry   the two poses, in the space of rig.py: faces -Z, y up, height 1
"""
import sys,types,json,numpy as np,trimesh
import os
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'; OUT=os.path.abspath(sys.argv[1]); os.makedirs(OUT,exist_ok=True); os.chdir(OUT)
sys.modules['bpy']=types.ModuleType('bpy')
src=open(R+'tools/blender/rig.py').read().rstrip(); assert src.endswith('main()'); ns={'__file__':R+'tools/blender/rig.py','__name__':'rig'}
exec(compile(src[:-len('main()')],'rig.py','exec'),ns)
f=json.load(open(R+'tools/blender/figures.json'))['hero']
m=trimesh.load(R+'tools/models3d/hero.glb',force='mesh',process=False); p=np.array(m.vertices)*[-1,1,-1]; n=np.array(m.vertex_normals)*[-1,1,-1]
lo,hi=p.min(0),p.max(0); s=hi[1]-lo[1]; p=(p-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])/s; tri=np.array(m.faces)
g,glo=ns['solid'](p,tri); bones=ns['place'](f,p,g,glo); o,w=ns['weights'](p,g,glo,bones,f.get('soft',4)); o,w=ns['smooth'](tri,p,o,w,len(bones),f.get('smooth',4))
np.savez('hero.npz',p=p,n=n,tri=tri,uv=np.array(m.visual.uv),o=o,w=w,names=[b[0] for b in bones],par=[b[1] for b in bones],a=np.array([b[2] for b in bones]),b=np.array([b[3] for b in bones]))
m.visual.material.baseColorTexture.save('hero.png')
for b in bones: print(b[0],b[1],np.round(b[2],3),np.round(b[3],3))
# mouth: front-most surface at the drawn mouth
from PIL import Image
A=np.array(Image.open(R+'tools/refs/hero_front.png'))[...,3]>128; ys,xs=np.where(A); H=ys.max()-ys.min(); cx=(xs.min()+xs.max())/2
mx,my=-(506-cx)/H,(ys.max()-391)/H; q=(np.hypot(p[:,0]-mx,p[:,1]-my)<.015); print('mouth',round(mx,3),round(my,3),'z',round(p[q,2].min(),3))
q=(abs(p[:,0])<.12)&(p[:,1]>.40)&(p[:,1]<.50); print('scarf front z',p[q,2].min(),'belly z',p[(abs(p[:,0])<.1)&(p[:,1]>.2)&(p[:,1]<.35),2].min())

import numpy as np
from scipy.sparse import coo_matrix
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fix(p,tri,o,w,names,A,B):
    n=len(names)+2; ix={k:i for i,k in enumerate(names)}; W=np.zeros((len(p),n)); np.put_along_axis(W,o,w,1); x,y,z=p.T
    limbs=[ix[k+s] for k in('arm','hand') for s in 'RL']; body=W.copy(); body[:,limbs]=0
    ears=body[:,[ix['earR'],ix['earL']]].copy()
    # head above the scarf, chest from the scarf to the waist, hips and legs below
    up=ss(.515,.55,y); side=ss(.17,.20,abs(x))*ss(.46,.50,y); up=np.maximum(up,side)   # hanging ears are head, not scarf
    low=body[:,[ix[k] for k in('hips','legR','legL','footR','footL')]]; low=low/(low.sum(1,keepdims=True)+1e-9)
    tail=ss(.10,.14,z)*(y<.42); low=low*(1-tail[:,None]); low[:,0]+=tail+(low.sum(1)+tail<.5)
    leg=ss(.20,.13,y)[:,None] if False else 1-ss(.10,.17,y)[:,None]; low=np.concatenate([low[:,:1]+low[:,1:].sum(1,keepdims=True)*(1-leg),low[:,1:]*leg],1)
    ch=ss(.27,.40,y); N=np.zeros_like(W); N[:,ix['chest']]=ch*(1-up)
    for j,k in enumerate(('hips','legR','legL','footR','footL')): N[:,ix[k]]=low[:,j]*(1-ch)*(1-up)
    e=np.zeros_like(ears)
    for j,s in enumerate((1,-1)): e[:,j]=ss(.17,.23,s*x)*ss(.80,.70,y) if False else ss(.17,.23,s*x)*(1-ss(.68,.77,y))
    N[:,ix['earR']]=up*e[:,0]; N[:,ix['earL']]=up*e[:,1]; N[:,ix['head']]=up*(1-e.sum(1))
    for s in 'RL':
        a,h=A[ix['arm'+s]],A[ix['hand'+s]]; tip=B[ix['hand'+s]]; u=(tip-a)/np.linalg.norm(tip-a); q=p-a; t=q@u; r=np.linalg.norm(q-np.outer(t,u),axis=1); th=(h-a)@u
        rl=np.where(t<th-.01,.060,.078); k=ss(-.005,.06,t)*(1-ss(rl,rl*1.28,r))*(1-side); hk=ss(th-.02,th+.012,t); N*=(1-k)[:,None]; fk=ss(th*.5-.022,th*.5+.022,t); N[:,ix['arm'+s]]+=k*(1-hk)*(1-fk); N[:,n-2+'RL'.index(s)]+=k*(1-hk)*fk; N[:,ix['hand'+s]]+=k*hk
    # average neighbours a little, joined across texture seams
    _,sm=np.unique(np.round(p*20000).astype(int),axis=0,return_inverse=True); sm=sm.ravel(); m=sm.max()+1; V=np.zeros((m,n)); np.add.at(V,sm,N); V/=np.bincount(sm,minlength=m)[:,None]
    f=sm[tri]; E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); G=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(m,m)).tocsr(); d=np.asarray(G.sum(1))+1e-9
    for _ in range(3): V=V*.5+(G@V)/d*.5
    N=V[sm]; o=np.argsort(-N,1)[:,:4]; w=np.take_along_axis(N,o,1); return o,w/w.sum(1,keepdims=True)
import numpy as np, trimesh, sys, json
from PIL import Image
D=dict(np.load('hero.npz',allow_pickle=True)); p,n,tri,uv,o,w=[D[k] for k in ('p','n','tri','uv','o','w')]; names=list(D['names']); par=list(D['par']); A,Bt=D['a'],D['b']; ix={k:i for i,k in enumerate(names)}
o,w=fix(p,tri,o,w,names,A,Bt)
for sd in 'RL':  # forearm bones: from the middle of the arm to the wrist
    a,h=A[ix['arm'+sd]],A[ix['hand'+sd]]; A=np.r_[A,[(a+h)/2]]; Bt=np.r_[Bt,[h]]; ix['fore'+sd]=len(names); names.append('fore'+sd); par.append('arm'+sd)
# the modelled sleeve is cut away; hand and body stay rigid at the cut
arm_i=[ix[k+sd] for k in('arm','fore') for sd in 'RL']; full=np.zeros((len(p),len(names))); np.put_along_axis(full,o,w,1); aw=full[:,arm_i].sum(1); hwt=full[:,[ix['handR'],ix['handL']]].sum(1)
drop=(aw>.12)&(aw>=hwt*.55); tri=tri[~drop[tri].any(1)]
tx=np.array(Image.open('hero.png').convert('RGB')); core=aw>.6; puv=uv[core]; h_,w_=tx.shape[:2]; skin=np.median(tx[np.clip(((1-puv[:,1])*h_).astype(int),0,h_-1),np.clip((puv[:,0]*w_).astype(int),0,w_-1)],0)
for sd in 'RL':
    u=Bt[ix['hand'+sd]]-A[ix['arm'+sd]]; u/=np.linalg.norm(u); q=p[core&(np.sign(p[:,0])==np.sign(u[0]))]-A[ix['arm'+sd]]; t=q@u; print('sleeve',sd,'radius p50/p90',np.round(np.percentile(np.linalg.norm(q-np.outer(t,u),axis=1),[50,90]),3),'colour',skin)
h2=hwt>.5; full[:,arm_i]=0; full[h2]=0
for sd in 'RL': full[h2&(np.sign(p[:,0])==(1 if sd=='R' else -1)),ix['hand'+sd]]=1
rim=~h2; full[np.ix_(rim,[ix['handR'],ix['handL']])]=0; bad=full.sum(1)<1e-6; full[bad,ix['chest']]=1; full/=full.sum(1,keepdims=True); o=np.argsort(-full,1)[:,:4]; w=np.take_along_axis(full,o,1)
nz=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def ax(a,t):
    a=nz(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def frame(u,nr): u=nz(u); nr=nz(np.asarray(nr,float)-u*np.dot(nr,u)); return np.stack([u,np.cross(nr,u),nr],1)
def rot2(a,b):
    a,b=nz(a),nz(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-8 else ax(c,np.arctan2(s,a@b))
def T(R,t): M=np.eye(4); M[:3,:3]=R; M[:3,3]=t; return M
r=.019
def grip(P,side,k):
    """wrap the fingers round a tube lying across the palm, on the +z face of the resting hand"""
    i=ix['hand'+side]; u=nz(Bt[i]-A[i]); hw=np.zeros(len(P))
    for c in range(4): hw+=np.where(o[:,c]==i,w[:,c],0)
    s=hw>.5; q=P[s]-A[i]; t=q@u; t0=.030; zc=np.median(q[t>t0,2]); half=np.percentile(q[t>t0,2]-zc,95); rho=(r+half)*1.02
    e=np.maximum(t-t0,0); a=np.minimum(e/rho,3.9)*k; h=q[:,2]-zc; f=t>t0
    v=q-np.outer(t,u); v[:,2]=0
    cen=t0; nt=cen+(rho-h)*np.sin(a)+(e-a*rho)*np.cos(a)*(k<1); nzv=zc+rho-(rho-h)*np.cos(a)
    q2=q.copy(); q2[f]=np.outer(nt[f],u)+v[f]+np.outer(nzv[f],[0,0,1]); P=P.copy(); P[s]=A[i]+q2
    return P, dict(u=u,palm=A[i]+u*t0+np.array([0,0,zc+rho]))  # palm = where the tube axis passes
def solve(cfg):
    P=p; g={}
    for sd in 'RL': P,g[sd]=grip(P,sd,cfg.get('grip'+sd,0))
    G={}
    def put(k,R,at=None,S=np.eye(3)):
        i=ix[k]; pr=par[i]; at=A[i] if at is None else np.asarray(at,float); base=G[pr] if pr else np.eye(4); wat=(base@np.r_[at,1])[:3]
        M=np.eye(4); M[:3,:3]=(base[:3,:3] if False else np.eye(3))@R@S; M[:3,3]=wat-M[:3,:3]@A[i]; G[k]=M
    put('hips',cfg.get('hips',np.eye(3))); put('chest',cfg.get('chest',np.eye(3))); put('head',cfg.get('head',np.eye(3)))
    for sd in 'RL':
        put('ear'+sd,cfg.get('ear'+sd,cfg.get('head',np.eye(3)))); put('leg'+sd,np.eye(3)); put('foot'+sd,np.eye(3))
        c=cfg['arm'+sd]; ia,ih=ix['arm'+sd],ix['hand'+sd]; sh=(G['chest']@np.r_[A[ia]+np.array(c.get('shift',(0,0,0))),1])[:3]
        F=frame(c['hand'],c['normal'])@frame(g[sd]['u'],(0,0,1)).T; wrist=np.array(c['tube'])-F@(g[sd]['palm']-A[ih])
        out=np.sign(A[ia][0]); fw=F@g[sd]['u']; root=(G['chest']@np.r_[A[ia]-np.array([out*.012,0,0]),1])[:3]; P1=np.array(c['b1']) if 'b1' in c else root+np.array([out*.05,-.03,0]); end=wrist+fw*.030; P2=end-fw*c.get('lead',.05)
        cfg.setdefault('sleeves',[]).append(sleeve(root,P1,P2,end)); G['arm'+sd]=G['fore'+sd]=G['chest']; print('  ',sd,'shoulder',np.round(root,3),'bend',np.round(P1,3),np.round(P2,3),'wrist',np.round(wrist,3))
        M=np.eye(4); M[:3,:3]=F; M[:3,3]=wrist-F@A[ih]; G['hand'+sd]=M
    out=np.zeros_like(p); Ph=np.c_[P,np.ones(len(P))]
    for c in range(4):
        for i,nm in enumerate(names):
            s=o[:,c]==i; out[s]+=w[s,c,None]*(Ph[s]@G[nm].T)[:,:3]
    return out,G
def tube(m,d,L,back=0):
    d=nz(d); parts=[]; Z=rot2([0,0,1],d)
    for a,b,rr,col in ((-back,L-back,r,(224,168,80)),(-back,-back+.03,r*1.35,(244,99,143)),(L*.33-back,L*.33+.02-back,r*1.25,(184,122,53)),(L*.66-back,L*.66+.02-back,r*1.25,(184,122,53)),(L-.03-back,L-back,r*1.35,(244,99,143))):
        c=trimesh.creation.cylinder(rr,b-a,sections=28); c.vertices=(c.vertices+[0,0,(a+b)/2])@Z.T+m; c.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=(*((np.array(col)/255)**2.2*255).astype(int),255),metallicFactor=0.,roughnessFactor=.6)); parts.append(c)
    return parts
def save(name,V,parts):
    # smooth normals over uv seams
    _,sm=np.unique(np.round(p*20000).astype(int),axis=0,return_inverse=True); sm=sm.ravel(); fn=np.cross(V[tri[:,1]]-V[tri[:,0]],V[tri[:,2]]-V[tri[:,0]]); vn=np.zeros((sm.max()+1,3))
    for c in range(3): np.add.at(vn,sm[tri[:,c]],fn)
    vn=vn[sm]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12; F=np.array([-1,1,-1])
    m=trimesh.Trimesh(V*F,tri,vertex_normals=vn*F,process=False); m.visual=trimesh.visual.TextureVisuals(uv=uv,material=trimesh.visual.material.PBRMaterial(baseColorTexture=Image.open('hero.png'),metallicFactor=0.,roughnessFactor=.8))
    s=trimesh.Scene(); s.add_geometry(m)
    for q in parts: q.vertices=q.vertices*F; s.add_geometry(q)
    s.export(name+'.glb')
def sleeve(P0,P1,P2,P3,r0=.050,r1=.040):
    """a smooth sleeve along a curve: shoulder, two bends, wrist; ends in a soft rolled cuff"""
    t=np.linspace(0,1,40)[:,None]; C=(1-t)**3*P0+3*(1-t)**2*t*P1+3*(1-t)*t*t*P2+t**3*P3; Tn=np.gradient(C,axis=0); Tn/=np.linalg.norm(Tn,axis=1,keepdims=True)
    a=np.cross(Tn[0],[0,1,0]); a=nz(a); V=[]; F=[]; tt=t[:,0]; R=r0+(r1-r0)*tt; R=R+.010*np.exp(-((tt-.95)/.05)**2); R[-1]*=.80; R[0]*=.55; R[1]*=.85; M=28; th=np.linspace(0,2*np.pi,M,endpoint=False)
    for i in range(40):
        a=nz(a-Tn[i]*(a@Tn[i])); b=np.cross(Tn[i],a); V.append(C[i]+R[i]*(np.cos(th)[:,None]*a+np.sin(th)[:,None]*b))
    V=np.concatenate(V+[C[:1],C[-1:]]); n0=40*M
    for i in range(39):
        for j in range(M): q=(j+1)%M; F+=[[i*M+j,i*M+q,(i+1)*M+j],[i*M+q,(i+1)*M+q,(i+1)*M+j]]
    for j in range(M): q=(j+1)%M; F+=[[n0,q,j],[n0+1,39*M+j,39*M+q]]
    m=trimesh.Trimesh(V,F,process=False); trimesh.repair.fix_normals(m); m.vertex_normals; m.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=(*((skin/255)**2.2*255).astype(int),255),metallicFactor=0.,roughnessFactor=.8)); return m
def patches(V):
    """close the openings left where the sleeves were"""
    _,sm=np.unique(np.round(p*20000).astype(int),axis=0,return_inverse=True); sm=sm.ravel(); rep=np.zeros(sm.max()+1,int); rep[sm]=np.arange(len(p)); t=sm[tri]
    E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); k=set(map(tuple,E)); nx={}
    for a,b in k:
        if (b,a) not in k: nx.setdefault(b,[]).append(a)
    hand=full[rep][:,[ix['handR'],ix['handL']]].sum(1)>.5; X=V[rep]; out=[]; seen=set()
    for s0 in list(nx):
        if s0 in seen or hand[s0]: continue
        L=[s0]; seen.add(s0)
        while True:
            c=[q for q in nx.get(L[-1],[]) if q not in seen]
            if not c: break
            L.append(c[0]); seen.add(c[0])
        if len(L)<12: continue
        P=X[L]; c=P.mean(0); K=len(L); rings=[P]; ch=ix['chest']; o_=np.array([np.sign(c[0]),0,0]); size=np.linalg.norm(P-c,axis=1).mean()
        for f in (.8,.6,.4,.2): Q=c+(P-c)*f; Q=(Q+np.roll(Q,1,0)+np.roll(Q,-1,0))/3; rings.append(Q+o_*size*.25*(1-f*f))
        VV=np.concatenate(rings+[[c+o_*size*.27]]); F=[]
        for i in range(4):
            for j in range(K): q=(j+1)%K; F+=[[i*K+j,i*K+q,(i+1)*K+j],[i*K+q,(i+1)*K+q,(i+1)*K+j]]
        for j in range(K): F.append([4*K+j,4*K+(j+1)%K,5*K])
        m=trimesh.Trimesh(VV,F,process=False); print('   patch',K,np.round(c,2),round(size,3)); m.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=(*((skin/255)**2.2*255).astype(int),255),metallicFactor=0.,roughnessFactor=.8,doubleSided=True)); out.append(m)
    return out
mouth0=np.array([-.004,.618,-.252])
# ---- blow: head nods, hands under the tube, fingers closing over it
nod=ax([1,0,0],-.18); hd=ix['head']; mouth=A[hd]+nod@(mouth0-A[hd]); d=nz([0,-.02,-1]); at=lambda z:mouth+d*z
blow=dict(head=nod,chest=np.eye(3),gripR=1,gripL=1,armR=dict(b1=(.27,.33,-.20),lead=.10,hand=(-1,.75,-.25),normal=(.75,1,0),tube=at(.075)),armL=dict(b1=(-.27,.33,-.22),lead=.10,hand=(1,.75,-.25),normal=(-.75,1,0),tube=at(.15)))
print('blow mouth',np.round(mouth,3)); V,_=solve(blow); save('blow',V,tube(mouth+d*.004,d,.78)+blow['sleeves']+patches(V))
# ---- carry: in the right hand at her side, pointing forward and a little up
dc=nz([-.10,.30,-1]); h=np.array([.292,.292,-.075])
carry=dict(gripR=1,gripL=.35,armR=dict(hand=(.25,-1,-.25),normal=(-1,-.2,0),tube=h),armL=dict(hand=(-.45,-.9,0),normal=(0,0,1),tube=(-.275,.30,-.0)))
print('carry'); V,_=solve(carry); save('carry',V,tube(h,dc,.78,back=.24)+carry['sleeves']+patches(V))
