# paint.py own.glb match.glb out.glb scarfcx scarfcz trees [lipx lipy] : clean paint of `own`, colours fitted to the drawings (`match`), scarf pattern redrawn, eyes from the drawing, lips opened
import sys,numpy as np; sys.path.insert(0,__file__.rsplit('/',1)[0]); import glbio
from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
a=sys.argv; m=glbio.load(a[1]); M=glbio.load(a[2]); cx,cz,N=float(a[4]),float(a[5]),int(a[6]); lip=[float(x) for x in a[7:9]]
BL=[]
if not lip:  # 0. blush spots: unfold and flatten the raised discs first (the edge of the patch stays, the inside relaxes), so that no face is folded or cut
    v=m['v']; f=m['f']; X=glbio.texels(m); o0=~np.isnan(X[...,0]); P=X[o0]; A=m['im'][o0]; y=P[:,1]/v[:,1].max()
    eyeP=P[(A.max(1)<120)&(y>.6)&(y<.75)&(P[:,2]>.05)]; eT=cKDTree(eyeP[::3]); q=(P[:,2]>.05)&(y>.58)&(y<.68)&(np.abs(P[:,0])<.14)&(A[:,0]-A[:,1]>62)
    U,key=np.unique(np.round(v*1e5).astype(int),axis=0,return_inverse=True); key=key.ravel(); V=np.zeros((len(U),3)); V[key]=v; F0=key[f]; E=np.unique(np.sort(np.r_[F0[:,[0,1]],F0[:,[1,2]],F0[:,[2,0]]],1),axis=0); E=E[E[:,0]!=E[:,1]]
    from scipy.sparse import coo_matrix; from scipy.sparse.linalg import spsolve; W_=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(V),)*2).tocsr()
    for side in (-1,1):
        Q=P[q&(P[:,0]*side>.03)]; c=np.median(Q,0); e=np.percentile(np.abs(Q-c),95,axis=0); BL.append((c,e)); d=np.hypot((V[:,0]-c[0])/(e[0]+.006),(V[:,1]-c[1])/(e[1]+.006)); fr=np.abs(V[:,2]-c[2])<.045
        ff=lambda x,yy:np.stack([np.ones_like(x),x,yy,x*x,yy*yy,x*yy],1); rg=fr&(d>1.15)&(d<2.1)&(np.abs(V[:,1]-c[1])<.05); z_=np.linalg.lstsq(ff(V[rg,0]-c[0],V[rg,1]-c[1]),V[rg,2],rcond=None)[0]
        k=np.where(fr&(d<1.3)&(eT.query(V)[0]>.006))[0]; rest=np.setdiff1d(np.arange(len(V)),k); L_=W_[k]; deg=np.asarray(L_.sum(1)).ravel(); M_=coo_matrix((deg,(range(len(k)),range(len(k))))).tocsr()-L_[:,k]; xy=np.stack([spsolve(M_.tocsc(),L_[:,rest]@V[rest,i]) for i in (0,1)],1)
        n0=np.cross(V[F0[:,1]]-V[F0[:,0]],V[F0[:,2]]-V[F0[:,0]])[:,2]; V[k,:2]=xy; V[k,2]=ff(xy[:,0]-c[0],xy[:,1]-c[1])@z_; t=np.isin(F0,k).any(1); n1=np.cross(V[F0[:,1]]-V[F0[:,0]],V[F0[:,2]]-V[F0[:,0]])[:,2]; print('  blush',c.round(3),'moved',len(k),'points; faces turned away before',(n0[t]<=0).sum(),'after',(n1[t]<=0).sum(),'of',t.sum())
    m['v']=v=V[key].astype('f4'); fn=np.cross(V[F0[:,1]]-V[F0[:,0]],V[F0[:,2]]-V[F0[:,0]]); S_=np.zeros_like(V)
    for i in range(3): np.add.at(S_,F0[:,i],fn)
    S_/=np.linalg.norm(S_,axis=1,keepdims=True)+1e-12; ch=np.zeros(len(V),bool)
    for c,e in BL: ch|=(np.hypot((V[:,0]-c[0])/(e[0]+.006),(V[:,1]-c[1])/(e[1]+.006))<1.5)&(np.abs(V[:,2]-c[2])<.045)
    m['n'][ch[key]]=S_[key[ch[key]]]
X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; A=m['im'][ok]; same=m['uv'].shape==M['uv'].shape and np.abs(m['uv']-M['uv']).max()==0
if same: B=M['im'][ok]
else:  # the two finishes may cut the mesh a little differently: take the colour of the same place in space
    X2=glbio.texels(M); o2=~np.isnan(X2[...,0]); B=M['im'][o2][cKDTree(X2[o2]).query(P,workers=6)[1]]
H=m['v'][:,1].max(); y=P[:,1]/H
org=lambda C:(C[:,0]>150)&(C[:,0]-C[:,2]>75)&((C[:,1]-C[:,2]>10)|((C[:,1]-C[:,2]>-12)&(C[:,0]-C[:,1]>95)))
# 1. colour fit, own -> drawing: a smooth curve that ignores the places where the projection slipped
def feat(C): r,g,b=(C/255).T; return np.stack([np.ones_like(r),r,g,b,r*r,g*g,b*b,r*g,r*b,g*b],1)
band=(y>.40)&(y<.54); s=np.random.default_rng(1).choice(np.where(~band|org(A))[0],200000,replace=False); F,G=feat(A[s]),B[s]
# every colour family weighs the same, so that the cream does not drown antlers and pinks
sat=A[s].max(1)-A[s].min(1); fam=np.where(org(A[s])&(sat>90),0,np.where(sat>45,1,np.where(A[s].max(1)<110,2,3))); w0=1/np.bincount(fam,minlength=4)[fam]; w=w0.copy()
for _ in range(12):
    K=np.linalg.solve((F*w[:,None]).T@F+1e-9*np.eye(10),(F*w[:,None]).T@G); e=np.linalg.norm(F@K-G,axis=1); w=w0/(1+(e/12)**2)
C=np.clip(feat(A)@K,0,255); print('colour error, median',np.median(np.linalg.norm(A[s]-G,axis=1)).round(1),'->',np.median(e).round(1))
# 2. eyes straight from the drawing: they are flat, and the front projection is square there
dk=(A.max(1)<120)&(y>.6)&(y<.75)&(P[:,2]>.08); t=cKDTree(P[dk][::3]); d=t.query(P,distance_upper_bound=.02)[0]; d_eye=d; k=np.clip((.009-d)/.004,0,1)*(P[:,2]>.05); k=np.nan_to_num(k)[:,None]; C=C*(1-k)+B*k; print('eye texels',int((k>0).sum()))
# 3. scarf: a ring round (cx,cz); trees by angle and height
dx,dz=P[:,0]-cx,P[:,2]-cz; th=np.arctan2(dx,dz); R=np.hypot(dx,dz); o=band&org(A)&(R<.21); print('  ring middle by the outline: x %.3f z %.3f'%(np.percentile(P[o,0],[1,99]).mean(),np.percentile(P[o,2],[1,99]).mean())); bins=np.linspace(-np.pi,np.pi,73); q=np.digitize(th,bins)-1; mid=(bins[1:]+bins[:-1])/2
def ring(val,p):  # percentile per angle, then a smooth closed curve that ignores what the hands hide
    v=np.array([np.percentile(val[o&(q==i)],p) if (o&(q==i)).sum()>40 else np.nan for i in range(72)]); g=~np.isnan(v); fe=lambda t:np.stack([np.ones_like(t),np.cos(t),np.sin(t),np.cos(2*t),np.sin(2*t),np.cos(3*t),np.sin(3*t)],1); u=g*1.; v[~g]=0
    for _ in range(15): z=np.linalg.solve((fe(mid)*u[:,None]).T@fe(mid),(fe(mid)*u[:,None]).T@v); u=g/(1+(np.abs(fe(mid)@z-v)/(.014*H))**2)
    print('  ring fit, front/right/back/left', (fe(np.array([0,np.pi/2,np.pi,-np.pi/2]))@z).round(3), 'worst miss', np.abs(fe(mid)@z-v)[g].max().round(3)); return fe(th)@z
y0,y1,r0=ring(P[:,1],2),ring(P[:,1],98),ring(R,60); h=(P[:,1]-y0)/(y1-y0); print('scarf height',np.median(y1-y0).round(4),'radius',np.median(r0).round(4))
near=cKDTree(P[o][::4]).query(P,distance_upper_bound=.012)[0]<.012
pinkish=(A[:,0]-A[:,1]>60)&(np.abs(A[:,1]-A[:,2])<28)&~org(A)
sc=band&near&(h>-.12)&(h<1.12)&(np.abs(R-r0)<.028*H/.88)&~pinkish
# cream only counts as scarf when it sits on the ring, not on a sleeve in front of it or fur below it
sc&=(org(A)&(h>-.012))|((h>.0)&(h<1.08)&(R<r0+.012)&(R>r0-.03))
if not lip: sc|=(h>0)&(h<1)&(np.abs(R-r0)<.010)  # nothing stands in front of this ring: all of it is scarf
w=2*np.pi/N; u=(np.mod(th+w/2,w)-w/2)*np.median(r0)/np.median(y1-y0); v=h  # both in scarf heights
def seg(x0,y_0,x1,y_1,r):
    ex,ey=x1-x0,y_1-y_0; t=np.clip(((u_-x0)*ex+(v-y_0)*ey)/(ex*ex+ey*ey),0,1); return np.hypot(u_-x0-t*ex,v-y_0-t*ey)-r
u_=np.abs(u); D=np.minimum.reduce([seg(0,.30,0,.84,.034),seg(0,.42,.15,.56,.032),seg(0,.55,.16,.70,.032),seg(0,.68,.12,.81,.030)]); D=np.minimum(D,np.abs(v-.17)-.026)
aa=.012; ink=np.clip(.5-D/aa,0,1)[:,None]; oc=np.percentile(B[o&org(B)],70,axis=0); cream=np.array([250,214,190.]); shade=np.clip(.86+.2*v,.8,1.02)[:,None]; S=(oc*(1-ink)+cream*ink)*shade; C[sc]=S[sc]; sp=band&~sc&org(A)&(h<0)&(h>-.6); fur=np.median(C[(h<-.1)&(h>-.8)&~org(A)&~pinkish&(y>.3)],0); C[sp]=fur; print('scarf texels',int(sc.sum()),'orange',oc)
# 4. lips: the knob in the middle goes in and becomes a dark hole
if lip:
    v_,n_=m['v'],m['n']; f=m['f']; rho=np.hypot(v_[:,0]-lip[0],v_[:,1]-lip[1]); fr=v_[:,2]>.12
    for r in np.arange(0,.04,.004): k=fr&(rho>=r)&(rho<r+.004); print('  lip r %.3f'%r,k.sum(),'z',np.percentile(v_[k,2],[0,50,100]).round(4) if k.any() else '')
    rh=float(a[9]); zr=np.percentile(v_[fr&(rho>rh)&(rho<rh*1.7),2],70); k=fr&(rho<rh*1.35); T=zr-.016*np.clip(1-(rho/rh)**2,0,1); v_[k,2]=np.minimum(v_[k,2],T[k])
    k2=fr&(rho<rh*2.4); key=np.unique(np.round(v_*1e5).astype(int),axis=0,return_inverse=True)[1].ravel(); fn=np.cross(v_[f[:,1]]-v_[f[:,0]],v_[f[:,2]]-v_[f[:,0]]); s=np.zeros((key.max()+1,3))
    for i in range(3): np.add.at(s,key[f[:,i]],fn)
    s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-12; n_[k2]=s[key[k2]]
    rt=np.hypot(P[:,0]-lip[0],P[:,1]-lip[1]); k=((P[:,2]>.12)*np.clip((rh*.85-rt)/(rh*.35),0,1))[:,None]; C=C*(1-k)+np.array([96,38,36.])*k
if not lip:  # 4b. the blush spots, painted flat on the cheeks; a small smile
    for c,e in BL:
        t=np.hypot((P[:,0]-c[0])/e[0],(P[:,1]-c[1])/e[1]); fr=np.abs(P[:,2]-c[2])<.05; u=fr&(t<1.9)&(d_eye>.009); near_=fr&(t>2.0)&(t<2.6)&(d_eye>.014); skin=np.median(C[near_],0); f1=np.clip((1.9-t[u])/.3,0,1)[:,None]*np.clip((d_eye[u]-.009)/.004,0,1)[:,None]; ink_=np.clip((1.02-t[u])/.10,0,1)[:,None]; C[u]=(C[u]*(1-f1)+skin*f1)*(1-ink_)+np.array([246,152,140.])*ink_
        w=fr&(d_eye>.004)&(t>1.05)&(t<2.4)&(C.min(1)>105)&((C[:,0]-C[:,1])>(skin[0]-skin[1]+9)); C[w]=skin; print('  pink leftovers cleaned',w.sum())
    sx,sy=(P[:,0]-.005)/.0115,P[:,1]-.619*H; D=np.abs(sy-.0030*(sx*sx)+.0015)-.0013; k=((P[:,2]>.05)*np.clip(.5-D/.0009,0,1)*np.clip((1.05-np.abs(sx))/.12,0,1))[:,None]; C=C*(1-k)+np.array([196,124,108.])*k; print('smile texels',int((k>0).sum()))
im=np.zeros_like(m['im']); im[ok]=C; i=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=im[i[0],i[1]]
glbio.save(m,a[3]); print('saved',a[3].split('/')[-1])
