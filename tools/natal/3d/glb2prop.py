"""A model made by an image-to-3D generator (Tripo, Meshy, Seed3D, TRELLIS: a GLB with its picture) made into the three shapes and two pictures of a piece of the game.
    NAME=caverna REF=a/prop_caverna.json ZFIT=front SIZE=1.45 python3 tools/natal/3d/glb2prop.py model.glb OUTDIR drawing.png [near mid far tex]
The model is turned to face like its drawing (the turn whose outline fits best), its colours are graded against the drawing seen from the front,
it is thinned, unfolded and painted from its own picture. What the surroundings set:
    NAME   the piece, as in a/prop_NAME.json        REF    the piece it replaces: it stands on the same foot and middle
    ZFIT   front: the same front as REF (gates)      SIZE   times taller than REF it will stand; multiply h in js/natal.js by it
    DARK   0..1: an open arch gets a dark back at this depth, DARKPAD cells wider than the opening, DARKGLOW [r,g,b] the light deep inside
    CENTER 1: no REF, the piece is one high and stands on the middle of its foot
    MIRROR 1: the back is made the mirror of the front, for a piece that is seen from all round and was drawn from one side
    GRADE  0 keeps the generator's colours           SHINE  mask over the drawing: only there may a colour pass for light
    TURN, FLIP   by hand, when the outline cannot tell
Needs trimesh, xatlas, fast_simplification, scipy, scikit-image, pillow."""
import base64, json, os, sys, io
import numpy as np, trimesh, xatlas, fast_simplification as fs
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
src,OUT,draw=sys.argv[1:4]; near,mid,far,tex=(list(map(int,sys.argv[4:8]))+[16000,4600,1400,1280][len(sys.argv[4:8]):])
NAME=os.environ.get('NAME','lantern_neve'); BOX=json.loads(os.environ.get('BOX','[-0.5335,0.2092,-0.0268,1.0042]'))  # x from, x to, y from, y to of the piece in the game
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
sc=trimesh.load(src,force='scene'); P=[];F=[];C=[];at=0; rng=np.random.default_rng(1); SP=[];SC=[];SN=[]
for name,g in sc.geometry.items():
    T=sc.graph.get(sc.graph.geometry_nodes[name][0])[0]; v=trimesh.transform_points(g.vertices,T); f=np.asarray(g.faces); P.append(v); F.append(f+at); at+=len(v)
    mat=getattr(g.visual,'material',None); img=None
    if mat is not None: img=getattr(mat,'baseColorTexture',None) or getattr(mat,'image',None)
    uv=getattr(g.visual,'uv',None); a=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1); n=max(2000,int(float(os.environ.get('SAMPLES',5e6))*a.sum())) if False else None
    SP.append((v,f,uv,img,a,mat))
P=np.vstack(P);F=np.vstack(F); print('model',len(P),'vertices',len(F),'triangles, bounds',P.min(0).round(3),P.max(0).round(3))
tot=sum(s[4].sum() for s in SP); PTS=[];COL=[];NRM=[]
for v,f,uv,img,a,mat in SP:
    n=int(6e6*a.sum()/tot); t=rng.choice(len(f),n,p=a/a.sum()); r=rng.random((n,2)); s=np.sqrt(r[:,0]); b=np.stack([1-s,s*(1-r[:,1]),s*r[:,1]],1); PTS.append((v[f[t]]*b[...,None]).sum(1)); NRM.append(unit(np.cross(v[f[t,1]]-v[f[t,0]],v[f[t,2]]-v[f[t,0]])))
    if img is not None and uv is not None:
        im=np.asarray(img.convert('RGB')).astype(np.float32)/255; q=(uv[f[t]]*b[...,None]).sum(1); COL.append(np.stack([nd.map_coordinates(im[...,k],[(1-q[:,1])%1*(im.shape[0]-1),q[:,0]%1*(im.shape[1]-1)],order=1,mode='nearest') for k in range(3)],1))
    else:
        c=np.array(getattr(mat,'baseColorFactor',None) if mat is not None and getattr(mat,'baseColorFactor',None) is not None else [200,200,200,255])[:3]/255.; vc=getattr(g.visual,'vertex_colors',None); COL.append(np.tile(c,(n,1)))
PTS,COL,NRM=np.vstack(PTS),np.vstack(COL),np.vstack(NRM)
# --- which way is the front: y is up in a GLB; try the four turns and their mirror, keep the outline that fits the drawing
D=np.asarray(Image.open(draw).convert('RGBA'))[...,3]>128; ys,xs=np.where(D); D=D[ys.min():ys.max()+1,xs.min():xs.max()+1]; D=np.asarray(Image.fromarray(D).resize((128,128)))
def outline(q):
    lo,hi=q.min(0),q.max(0); u=((q[:,0]-lo[0])/(hi[0]-lo[0])*127).astype(int); v=((hi[1]-q[:,1])/(hi[1]-lo[1])*127).astype(int); m=np.zeros((128,128),bool); m[v,u]=True; return nd.binary_closing(m,iterations=2)
best=None
for k in range(4):
    a=k*np.pi/2; R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); q=PTS[::40]@R.T; m=outline(q); iou=(m&D).sum()/(m|D).sum()
    # the same outline is seen from the front and, mirrored, from behind: the front is the side whose colours fit
    print('turn',k*90,'outline fit',round(float(iou),3))
    if best is None or iou>best[0]: best=(iou,R)
R=best[1]
if os.environ.get('TURN'): a=np.radians(float(os.environ['TURN'])); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
P,PTS,NRM=P@R.T,PTS@R.T,NRM@R.T
# --- the colours are graded against the drawing: seen from the front the two show the same things in the same places
DR=np.asarray(Image.open(draw).convert('RGBA')).astype(np.float32)/255; ys,xs=np.where(DR[...,3]>.5); dx0,dx1,dy0,dy1=xs.min(),xs.max(),ys.min(),ys.max(); lo_,hi_=P.min(0),P.max(0)
PX=dx0+(PTS[:,0]-lo_[0])/(hi_[0]-lo_[0])*(dx1-dx0); PY=dy1-(PTS[:,1]-lo_[1])/(hi_[1]-lo_[1])*(dy1-dy0)
def grade(COL):
    from skimage import color
    N=384; k=N/DR.shape[0]; u=np.clip((PX*k).astype(int),0,N-1); v=np.clip((PY*k).astype(int),0,N-1); o=np.argsort(PTS[:,2]); zb=np.full((N,N),-1e9); zb[v[o],u[o]]=PTS[o,2]; front=PTS[:,2]>zb[v,u]-.012*(hi_[1]-lo_[1])
    M=np.zeros((N,N,3)); n=np.zeros((N,N)); np.add.at(n,(v[front],u[front]),1); [np.add.at(M[...,c],(v[front],u[front]),COL[front,c]) for c in range(3)]; ok=n>0; M[ok]/=n[ok][:,None]
    D=np.asarray(Image.fromarray((DR*255).astype(np.uint8)).resize((N,N),Image.LANCZOS)).astype(np.float32)/255; ok&=D[...,3]>.95; ok=nd.binary_erosion(ok,iterations=2)
    blur=lambda a,m: np.dstack([nd.gaussian_filter(a[...,c]*m,2.2) for c in range(3)])/np.maximum(nd.gaussian_filter(m.astype(np.float32),2.2),1e-3)[...,None]
    A,B=blur(M,ok)[ok],blur(D[...,:3],ok)[ok]; la,lb=color.rgb2lab(A[None])[0],color.rgb2lab(B[None])[0]; w=np.exp(-((la[:,1:]-lb[:,1:])**2).sum(1)/(2*20**2))*np.exp(-((la[:,0]-lb[:,0])**2)/(2*28**2))
    G=10; R_=np.zeros((G,G,G,3)); Wt=np.zeros((G,G,G)); g=A*(G-1); i0=np.clip(np.floor(g).astype(int),0,G-2); f=g-i0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                ww=w*np.abs(1-a-f[:,0])*np.abs(1-b-f[:,1])*np.abs(1-c-f[:,2]); np.add.at(Wt,(i0[:,0]+a,i0[:,1]+b,i0[:,2]+c),ww); [np.add.at(R_[...,q],(i0[:,0]+a,i0[:,1]+b,i0[:,2]+c),ww*(B-A)[:,q]) for q in range(3)]
    mean=(R_.sum((0,1,2))/max(Wt.sum(),1e-6)); out=np.zeros_like(R_); got=np.zeros_like(Wt)
    for sg in (.6,1.2,2.5,5):   # what a cell does not know it takes from its neighbours
        r=np.stack([nd.gaussian_filter(R_[...,q],sg) for q in range(3)],-1); ww=nd.gaussian_filter(Wt,sg); m=(ww>Wt.sum()*2e-5)&(got==0); out[m]=r[m]/ww[m][:,None]; got[m]=1
    out[got==0]=mean; out=np.stack([nd.gaussian_filter(out[...,q],.7) for q in range(3)],-1)
    res=np.stack([nd.map_coordinates(out[...,q],(COL*(G-1)).T,order=1,mode='nearest') for q in range(3)],1); print('graded: mean change',np.abs(res).mean(0).round(3),'pairs',int(ok.sum()),'trusted',round(float(w.mean()),2))
    return np.clip(COL+res*float(os.environ.get('GRADE','1')),0,1)
if os.environ.get('GRADE','1')!='0': COL=grade(COL)
if os.environ.get('SHINE'):   # only inside this part of the drawing may a colour pass for light in the game
    Z=np.asarray(Image.open(os.environ['SHINE']).convert('L'))>128; inz=Z[np.clip(PY.astype(int),0,Z.shape[0]-1),np.clip(PX.astype(int),0,Z.shape[1]-1)]
    LIN=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); SRGB=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055); l=LIN(COL); sm=lambda a,b,x: np.clip((x-a)/(b-a),0,1)
    lit=sm(.62,.80,l[:,0])*sm(.42,.56,l[:,1])*sm(.36,.22,l[:,2]); m=(lit>0)&~inz; y=m&(l[:,2]<.2); l[y,1]=np.minimum(l[y,1],.42); w_=m&~y; l[w_,2]=np.maximum(l[w_,2],.365); COL=SRGB(l); print('kept from shining',int(m.sum()),'of',len(m))
# viewed along -z here: x to the right of the drawing. The game looks at the front from -z with x to the left, so turn half round
lo,hi=P.min(0),P.max(0); s=(BOX[3]-BOX[2])/(hi[1]-lo[1]); mv=lambda q: np.stack([BOX[1]-(q[:,0]-lo[0])*s,(q[:,1]-lo[1])*s+BOX[2],-(q[:,2]-(lo[2]+hi[2])/2)*s],1)
if os.environ.get('CENTER'): s=1/(hi[1]-lo[1]); mv=lambda q: np.stack([-(q[:,0]-(lo[0]+hi[0])/2)*s,(q[:,1]-lo[1])*s,-(q[:,2]-(lo[2]+hi[2])/2)*s],1)   # one high, standing on the middle of its foot
if os.environ.get('REF'):   # stand where the piece it replaces stands: same height, same middle, and for a gate the same front
    j=json.load(open(os.environ['REF']))['near']; r=np.frombuffer(base64.b64decode(j['p']),'<i2').reshape(-1,3)/32767*j['s']; r0,r1=r.min(0),r.max(0); K=float(os.environ.get('SIZE','1')); r0,r1=r0/[K,1,K],r1/[K,1,K]; s=(r1[1]-max(r0[1],0))/(hi[1]-lo[1])   # SIZE: how many times taller it will stand in the game, see h in js/natal.js
    zf=(lambda q: r0[2]+(hi[2]-q[:,2])*s) if os.environ.get('ZFIT')=='front' else (lambda q: (r0[2]+r1[2])/2-(q[:,2]-(lo[2]+hi[2])/2)*s)
    mv=lambda q: np.stack([(r0[0]+r1[0])/2-(q[:,0]-(lo[0]+hi[0])/2)*s,(q[:,1]-lo[1])*s+max(r0[1],0),zf(q)],1); print('was',r0.round(3),r1.round(3))
P,PTS=mv(P),mv(PTS); NRM=NRM*[-1,1,-1]; print('in the game',P.min(0).round(3),P.max(0).round(3))
if os.environ.get('DARK'):   # an arch one can see through gets the dark of a tunnel behind it, as the gates of the game have: DARK is how deep in it hangs, 0 front to 1 back
    N=72; lo,hi=P.min(0),P.max(0); gx=lambda x:(x-lo[0])/(hi[0]-lo[0])*(N-1); gy=lambda y:(y-lo[1])/(hi[1]-lo[1])*(N-1); occ=np.zeros((N,N),bool); occ[np.round(gy(PTS[:,1])).astype(int),np.round(gx(PTS[:,0])).astype(int)]=True
    occ=nd.binary_closing(occ,iterations=1); e=~occ; e[0]=False; lab,_=nd.label(e); sx,sy=int(round(gx((lo[0]+hi[0])/2))),int(N*.25); k=lab[sy,sx]; assert k>0,'no opening in the middle'; hole=lab==k; assert not(hole[-1].any() or hole[:,0].any() or hole[:,-1].any()),'the opening is not closed above'
    hole=nd.binary_dilation(hole,iterations=int(os.environ.get('DARKPAD','3'))); hole[:int(N*.12)]|=hole[int(N*.12)][None]; z=lo[2]+(hi[2]-lo[2])*float(os.environ['DARK']); cx=lambda i:lo[0]+(i-.5)/(N-1)*(hi[0]-lo[0]); cy=lambda j:max(lo[1]+(j-.5)/(N-1)*(hi[1]-lo[1]),lo[1])
    ys,xs=np.where(hole); v0=len(P); V_=[];F_=[]
    for j,i in zip(ys,xs): n0=v0+len(V_); V_+=[[cx(i),cy(j),z],[cx(i),cy(j+1),z],[cx(i+1),cy(j+1),z],[cx(i+1),cy(j),z]]; F_+=[[n0,n0+1,n0+2],[n0,n0+2,n0+3]]
    V_=np.array(V_); P=np.vstack([P,V_]); F=np.vstack([F,F_]); m=300000; t=rng.integers(0,len(ys),m); q=np.stack([cx(xs[t]+rng.random(m)),np.maximum(lo[1],lo[1]+(ys[t]-.5+rng.random(m))/(N-1)*(hi[1]-lo[1])),np.full(m,z)],1)
    PTS=np.vstack([PTS,q]); u_=(q[:,0]-cx(xs.mean()+.5))/max((cx(xs.max()+1)-cx(xs.min()))/2,1e-6); v_=(q[:,1]-lo[1])/max(cy(ys.max()+1)-lo[1],1e-6); r_=np.sqrt(u_**2+(v_*.92)**2); st=np.clip(1-np.floor(r_*4.2+.35)/4.2,0,1)**1.7   # arches one inside the other, lighter toward the middle: a way that goes in
    gc=np.array(json.loads(os.environ.get('DARKGLOW','[0,0,0]'))); COL=np.vstack([COL,np.array([.035,.03,.06])*(1+1.6*st[:,None])+gc*(st[:,None]**1.5)*.55]); NRM=np.vstack([NRM,np.tile([0,0,-1.],(m,1))]); print('dark behind the arch:',len(ys),'cells at z',round(z,3))
tree=cKDTree(PTS)
def thin(p,i,want):
    for g in (5,7,9):
        if len(i)>want*1.03: p,i=fs.simplify(p.astype(np.float32),i.astype(np.int32),target_count=want,agg=g)
    i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]; u,j=np.unique(i,return_inverse=True); return p[u].astype(float),j.reshape(-1,3)
def picture(p,tri,w,h,pad):
    n=NRM[tree.query(p,workers=-1)[1]]; fn=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]); vn=np.zeros_like(p); [np.add.at(vn,tri[:,k],fn) for k in range(3)]; vn=unit(vn); n=unit(NRM[tree.query(p,12,workers=-1)[1]].mean(1)); n=np.where(((n*vn).sum(1)>.35)[:,None],unit(n*.7+vn*.3),vn)   # the light falls as on the full model where the thinned one still agrees with it
    co,po=xatlas.ChartOptions(),xatlas.PackOptions(); co.max_iterations=2; co.normal_deviation_weight=1.4; po.padding=pad; po.resolution=0
    area=np.linalg.norm(fn,axis=1).sum()/2; t=np.sqrt(w*h*.68/area)
    for _ in range(14):
        a=xatlas.Atlas(); a.add_mesh(p.astype(np.float32),tri.astype(np.uint32),n.astype(np.float32)); po.texels_per_unit=t; a.generate(co,po); k=max(a.width/w,a.height/h)
        if k<=1: break
        t*=min(.985,1/k)
    back,f,uv=a[0]; uv=uv*[a.width/w,a.height/h]; p,n=p[back],n[back]; im=np.zeros((h,w,3),np.float32); on=np.zeros((h,w),bool); X,Y,Q=[],[],[]; q=uv[f]*[w,h]-.5
    for t_ in range(len(f)):
        A,B,C=q[t_]; x0,y0=np.maximum(np.floor(q[t_].min(0)).astype(int),0); x1,y1=np.minimum(np.ceil(q[t_].max(0)).astype(int),[w-1,h-1]); Dd=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1])
        if abs(Dd)<1e-9: continue
        y,x=np.mgrid[y0:y1+1,x0:x1+1]; x=x.ravel(); y=y.ravel(); b=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/Dd; c=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/Dd; k=(b>-.03)&(c>-.03)&(b+c<1.03)
        e=p[f[t_]]; X.append(x[k]); Y.append(y[k]); Q.append(np.outer(1-b[k]-c[k],e[0])+np.outer(b[k],e[1])+np.outer(c[k],e[2]))
    X,Y,Q=np.concatenate(X),np.concatenate(Y),np.vstack(Q); d,j=tree.query(Q,3,workers=-1); g=1/(d+1e-5)**2; g/=g.sum(1)[:,None]; im[Y,X]=(COL[j]*g[...,None]).sum(1); on[Y,X]=True
    y,x=nd.distance_transform_edt(~on,return_distances=False,return_indices=True); return p,n,uv,f,im[y,x]
def pack(p,n,uv,tri):
    s=float(np.abs(p).max()); b=lambda a: base64.b64encode(a.tobytes()).decode(); assert len(p)<65536
    return dict(s=round(s,5),p=b(np.round(p/s*32767).astype('<i2')),n=b(np.round(np.clip(n,-1,1)*127).astype('i1')),uv=b(np.round(np.clip(uv,0,1)*65535).astype('<u2')),i=b(tri.astype('<u2')))
MIRROR=os.environ.get('MIRROR')
# weld what the file keeps apart at the seams of its picture, so that it can be thinned
_,first,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); P=P[first]; F=inv.ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
if os.environ.get('FLIP'): F=F[:,::-1]
out={}; im=np.zeros((tex,tex*3//2,3),np.float32); os.makedirs(OUT,exist_ok=True)
for lod,count,w,pad in (('near',near,tex,3),('mid',mid,tex//2,2),('far',far,512,2)):
    p,i=thin(P,F,count)
    if MIRROR:   # only the front half is kept and painted; the back is the same half seen in a mirror, and the picture has twice the room
        i=i[(p[i][:,:,2]<0).any(1)]; p=p.copy(); p[:,2]=np.minimum(p[:,2],0); i=i[np.linalg.norm(np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]),axis=1)>1e-9]; u,j=np.unique(i,return_inverse=True); p,i=p[u],j.reshape(-1,3)
    p,n,uv,f,pic=picture(p,i,w,w,pad)
    if MIRROR: k=len(p); p=np.vstack([p,p*[1,1,-1]]); n=np.vstack([n,n*[1,1,-1]]); uv=np.vstack([uv,uv]); f=np.vstack([f,f[:,::-1]+k])
    if lod=='near': im[:,:tex]=pic; uv=uv*[2/3,1]
    elif lod=='mid': im[:w,tex:]=pic; uv=uv*[1/3,.5]+[2/3,0]
    else: Image.fromarray((np.clip(pic,0,1)*255).astype(np.uint8)).save(os.path.join(OUT,f'prop_{NAME}_low.jpg'),quality=86)
    out[lod]=pack(p,n,uv,f); print(lod,len(p),'vertices',len(f),'triangles')
json.dump(out,open(os.path.join(OUT,f'prop_{NAME}.json'),'w'),separators=(',',':')); Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(os.path.join(OUT,f'prop_{NAME}.jpg'),quality=88)
