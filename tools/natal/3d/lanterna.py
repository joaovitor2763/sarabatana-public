"""The snowy lantern, laid out over its drawing (tools/refs/s_lantern_neve.png), in its pixels.   python3 tools/natal/3d/lanterna.py FOLDER"""
import math,os,sys
P=os.path.join(sys.argv[1],'project','');S=8.0
f=lambda v:f'{v:.2f} mm'
def pt(p): x,py,y=p; return '['+', '.join(map(f,((x-360)/S,y/S,(975-py)/S)))+']'
def dd(d): return f(d/S) if not isinstance(d,(list,tuple)) else '['+', '.join(f(v/S) for v in d)+']'
def ball(p,d,**k): return f'ball({pt(p)}, d: {dd(d)}'+ex(k)+')'
def ex(k): return ''.join(f', {a}: {f(b/S)}' for a,b in k.items())
def limb(ps,d,**k):
    ds='['+', '.join(dd(x) for x in d)+']' if isinstance(d,list) else dd(d)
    return 'limb(['+', '.join(map(pt,ps))+f'], d: {ds}'+ex(k)+')'
def raise_(s,by,rough=None,blend=None): return f'raise({s}, by: {f(by/S)}'+(f', rough: {f(rough/S)}' if rough else '')+(f', blend: {f(blend/S)}' if blend else '')+')'
FILES={}
def part(name,title,color,shapes,blend=10,detail=.55,mat='Felt',comment=''):
    s=f'partdown 3\npart "{title}" {{\n  material "{mat}" (density: 300 kg/m3)\n  color "{color}"\n  made by print\n  // {comment}\n  body = sculpt([\n    '+',\n    '.join(shapes)+f'\n  ], blend: {f(blend/S)}, detail: {f(detail)})\n  frame base = place(origin: [0, 0, 0], z: [0, 0, 1])\n}}\n'
    open(P+name+'.part.txt','w').write(s);FILES[name]=1
def rope(path,R,r,pitch,n=2,step=9):
    # n strands wound round a path
    import numpy as np
    A=np.array(path,float);seg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(A,axis=0),axis=1))];L=seg[-1];N=int(L/step)
    t=np.linspace(0,L,N+1);C=np.stack([np.interp(t,seg,A[:,i]) for i in range(3)],1);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
    u=np.cross(T[0],[0,0,1.]);u=u if np.linalg.norm(u)>.2 else np.cross(T[0],[1.,0,0]);u/=np.linalg.norm(u);out=[]
    U=[]
    for q in T: u=u-q*np.dot(u,q);u/=np.linalg.norm(u);U.append(u)
    for k in range(n):
        Q=[]
        for i in range(N+1):
            a=2*math.pi*(t[i]/pitch+k/n);v=np.cross(T[i],U[i]);Q.append(tuple(C[i]+R*(math.cos(a)*U[i]+math.sin(a)*v)))
        out.append(limb(Q,2*r,blend=2))
    return out
def ring(cx,py,rx,ry,tilt=0,n=40,side=0):
    return [(cx+rx*math.cos(a),py+tilt*math.cos(a)+side*math.sin(a),ry*math.sin(a)) for a in [i/n*2*math.pi for i in range(n+1)]]
# trunk centre and radius at a height
TR=[(930,372,150),(880,372,118),(800,370,88),(700,366,74),(600,358,68),(480,346,66),(380,334,68),(280,322,72),(200,312,72)]
def trunk(py):
    for a,b in zip(TR,TR[1:]):
        if b[0]<=py<=a[0]: k=(a[0]-py)/(a[0]-b[0]);return a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k
    return TR[-1][1:] if py<200 else TR[0][1:]
ARM=[(345,350),(420,285),(510,225),(610,188),(710,165),(785,160),(832,186),(836,224),(806,232)];AD=[120,118,104,92,84,80,72,60,46]
def sweepbox(): pass
part('trunk','Trunk and arm','#8a5a44',[
  limb([(c,h,0) for h,c,r in TR],[2*r for h,c,r in TR]),
  *[limb([(372+math.cos(a)*60,860,math.sin(a)*60),(372+math.cos(a)*175,935,math.sin(a)*150)],[90,44],blend=40) for a in [.3,1.5,2.7,3.9,5.2]],
  limb([(x,y,0) for x,y in ARM],AD,blend=30),
  *[limb([(trunk(h)[0]+math.cos(a+h*.0012)*trunk(h)[1]*1.02,h,math.sin(a+h*.0012)*trunk(h)[1]*1.02) for h in (850,740,620,500,380,260)],[4]*6,blend=8) for a in [k/11*6.283 for k in range(11)]],
  f'cut(ball({pt((500,1125,0))}, d: {dd((1400,1400,300))}), blend: {f(1)})',
  f'cut(ball({pt((306,118,0))}, d: {dd((230,230,130))}), blend: {f(1)})',
  *[limb(ring(687,338,34,34)[0:0] or [(687+36*math.cos(a),356+36*math.sin(a),0) for a in [i/16*6.283 for i in range(17)]],20,blend=3)],
 ],detail=.5,mat='Wood',comment='leaning trunk, roots and the arm that ends in a curl, with shallow grain ridges')
G0=(687,610);GX,GZ=150,112
gs=lambda lon,lat,k=1:(G0[0]+GX*k*math.cos(lat)*math.sin(lon),G0[1]-GZ*k*math.sin(lat),-GX*k*math.cos(lat)*math.cos(lon))
GR=lambda L,by,bl: 'raise('+L+f', by: {f(by/S)}, blend: {f(bl/S)})'
def band(P,h): return 'group(['+ball((G0[0],G0[1],0),(2*GX+2*h,2*GX+2*h,2*GZ+2*h))+', keep('+limb(P,27,blend=1)+f', blend: {f(.45)})], blend: {f(.35)})'
g=[]
for k in range(6):      # flat straps pressed out of the round body
    b=k/6*2*math.pi
    for s in (1,-1): g.append(band([gs(b+s*(.56*math.sin(u*1.5)),-1.22+2.1*(u+1)/2,1.0) for u in [i/9*2-1 for i in range(10)]],5 if s>0 else 1))
for la in (-.20,.80): g.append(band([gs(i/48*2*math.pi,la,1.0) for i in range(49)],3))
def lf(b,dx,dy,ang,L,w,k0=1.0): return [gs(b+dx+u*L*math.cos(ang),dy+u*L*math.sin(ang),k0) for u in (-1,-.75,-.4,0,.4,.75,1)],[2,w*.40,w*.80,w,w*.80,w*.40,2]
W=[(0,.45,math.pi/2,.21,38),(-.225,.23,2.5,.19,32),(.225,.23,.64,.19,32)];cu=[]
for k in range(6):
    b=k/6*2*math.pi
    for w in W: P0,D0=lf(b,*w); cu.append('cut('+limb(P0,D0,blend=1)+f', blend: {f(.25)})')
    for sd in (-1,1): P0,D0=lf(b+math.pi/6,sd*.13,-.36,math.pi/2-sd*.6,.2,32); cu.append('cut('+limb(P0,D0,blend=1)+f', blend: {f(.25)})')
part('gourd','Woven lantern body','#93592f',[ball((G0[0],G0[1],0),(2*GX-14,2*GX-14,2*GZ-14))]+cu,detail=.36,mat='Wood',comment='the round body, with leaf shaped windows cut through')
part('weave','Woven straps','#b87e48',g,detail=.33,mat='Wood',comment='round body, straps pressed out of it, leaf shaped windows cut through')
part('cage_gourd','Smooth outline of the lantern','#b27a49',[ball((G0[0],G0[1],0),(2*GX+6,2*GX+6,2*GZ+6))],detail=.8,mat='Wood',comment='only for the game: the light shape that carries the painted weave')
part('glow','Light inside','#ffd860',[ball((G0[0],G0[1],0),(2*GX-26,2*GX-26,2*GZ-26))],detail=.6,mat='Resin',comment='what shines behind the windows')
rp=[]
for t,s in ((26,1),(-26,-1)):
    c,r=trunk(318);rp+=rope(ring(c,312,r+12,r+12,t*s and t,side=0),7.5,10.5,46)
c,r=trunk(600);rp+=rope(ring(c,602,r+9,r+9,-20),7.5,10.5,46)
rp+=rope(ring(684,432,60,60),7.5,10,42)+rope(ring(684,404,54,54),7.5,10,42)
rp+=rope([(684,356,-6),(684,310,-14),(682,250,-30),(684,212,-46),(690,160,-40),(693,122,0),(690,160,40),(684,214,40),(684,250,14),(684,310,4),(684,356,0)],7,10,40)
part('rope','Orange rope','#e8872e',rp,detail=.4,mat='Rope',comment='two strands twisted: round the trunk, over the arm and on the neck of the lantern')
cr=[]
for h,t in ((388,24),(672,-26),(768,-26)):
    c,r=trunk(h);cr.append(limb([(c+(r+1)*math.cos(a),h-t*math.cos(a)-10*math.cos(a)**2,(r+1)*math.sin(a)) for a in [i/40*6.2832 for i in range(41)]],16,blend=1))
def leaf(cx,cy,y,ang,L,w,t=9): return limb([(cx+math.cos(ang)*L*u,cy-math.sin(ang)*L*u,y) for u in (0,.28,.55,.8,1)],[(3,t*.6,3),(w*.8,t,w*.8),(w,t,w),(w*.62,t,w*.62),(3,t*.5,3)],blend=1)
c,r=trunk(716)
for a in (math.pi/2,2.62,.52): cr.append(leaf(c-8+7*math.cos(a),728-7*math.sin(a),-r+6,a,42,23,34))
for a in (1.95,2.85,.95): cr.append(leaf(552+8*math.cos(a),234-6*math.sin(a),-40,a,42,23,40))
BY=-100
st=[]
def lobe(s):
    X=335;x=lambda v:X+s*v
    # a full loop: front face, folds that run to the knot, and the hollow of the loop below it
    L=['group(['+',\n      '.join([
      limb([(x(14),466,BY),(x(60),446,BY-2),(x(104),434,BY-2),(x(130),438,BY+2)],[(50,56,50),(86,78,96),(92,84,128),(56,76,118)],blend=16),
      f'cut({limb([(x(44),486,BY-34),(x(88),486,BY-44),(x(128),474,BY-42),(x(160),462,BY-36)],[(24,30,9),(50,86,26),(52,90,34),(40,80,34)])}, blend: {f(.9)})',
      *[raise_(limb([(x(26),462+q*.3,BY-34),(x(60),446+q*.7,BY-44),(x(92),436+q,BY-44)],[7,9,4]),-6,None,9) for q in (-18,8)],
      ])+f'], blend: {f(1.2)})',
      slabp([(x(6),488),(x(26),486),(x(66),540),(x(122),596),(x(142),628),(x(100),622),(x(62),660),(x(48),648),(x(26),580)],22,BY+6)]
    st.append(limb([(x(20),430,BY-26),(x(56),402,BY-30),(x(96),386,BY-30),(x(140),392,BY-18)],[11,14,15,13],blend=1))
    st.append(limb([(x(14),508,BY-4),(x(33),575,BY-4),(x(56),652,BY-4)],[8,12,13],blend=1))
    return L
def slabp(P,t,y): return 'slab(polygon(['+', '.join(f'[{f((a-360)/S)}, {f((975-b)/S)}]' for a,b in P)+f'], corner: {f(.8)}), {f(t/S)}, on: xz, round: {f(1.2)}, at: [0 mm, {f(y/S)}, 0 mm], blend: {f(.6)})'
part('bow','Red bow','#c9343a',[*lobe(-1),*lobe(1),slabp([(306,432),(364,432),(366,506),(304,506)],52,BY-22),raise_(limb([(335,440,BY-50),(335,500,BY-50)],8),-3,None,8)],blend=5,detail=.36,comment='two full loops, two tails and the knot')
part('paint_cream','Painted marks','#f6d9a4',cr+st,detail=.33,comment='bands, leaf marks and the stripes of the bow: they only colour what they touch')
sn=[ball((380,962,0),(440,360,92)),*[ball((380+math.cos(a)*165,952,math.sin(a)*125),(130,120,62+18*math.sin(a*3)),blend=40) for a in [i/9*6.283 for i in range(9)]],
  ball((302,124,0),(182,172,92),blend=4),ball((252,150,-24),(84,90,76),blend=26),ball((350,140,-20),(84,96,84),blend=26),ball((300,150,50),(120,90,76),blend=26),ball((306,104,0),(130,120,66),blend=30),
  limb([(640,146,0),(700,122,0),(765,100,0),(822,122,0),(846,158,0)],[(56,80,42),(74,92,60),(96,100,78),(80,92,72),(34,60,40)],blend=20),
  ball((686,480,0),(262,262,78),blend=6),*[ball((686+math.cos(a)*108,496+7*math.sin(a*5),math.sin(a)*108),(76,76,58),blend=20) for a in [i/11*6.283 for i in range(11)]],
  f'cut(ball({pt((500,1125,0))}, d: {dd((1400,1400,300))}), blend: {f(1)})',f'cut({ball((G0[0],G0[1],0),(2*GX-14,2*GX-14,2*GZ-14))}, blend: {f(.5)})']
part('snow','Snow','#f2f4fb',sn+[raise_(ball((380,540,0),(1100,700,1100)),1.1,22)],blend=14,detail=.6,comment='mound at the foot, caps on trunk, arm and lantern')
mo=[]
import random;rn=random.Random(4)
for k in range(13): a=k/13*6.283;mo.append(ball((686+math.cos(a)*122,520+5*rn.random(),math.sin(a)*122),(58,58,40),blend=8))
for x,y,z,d in [(345,250,-62,70),(385,232,-66,72),(425,250,-60,66),(462,222,-52,60),(400,214,-50,70),(440,205,-40,60),(330,235,-40,60)]: mo.append(ball((x,y,z),(d,50,d*.85),blend=10))
for x,y,z,d in [(250,880,-90,64),(285,850,-92,70),(322,826,-92,70),(345,846,-100,60),(300,880,-108,66),(268,905,-104,60)]: mo.append(ball((x,y,z),(d,56,d*.9),blend=10))
for x,y,z,d in [(400,300,70,70),(350,280,74,74),(430,880,110,80),(360,870,104,84),(310,890,96,70)]: mo.append(ball((x,y,z),(d,56,d*.9),blend=10))
part('moss','Moss','#8a9c2e',mo+[raise_(ball((500,540,0),(1200,800,1200)),1.7,10)],blend=8,detail=.5,comment='soft lumps with a rough skin')
def big(cx,cy,y,ang,L,w,t=16,curl=0):
    pts=[(cx+math.cos(ang+curl*u)*L*u,cy-math.sin(ang+curl*u)*L*u,y+ (-14*math.sin(u*3.1))) for u in (0,.25,.5,.75,1)]
    d=[(8,8,8),(w*.78,t,w*.78),(w,t,w),(w*.70,t,w*.70),(8,t*.6,8)]
    return ['group(['+', '.join([limb(pts,d,blend=2),raise_(limb([(p[0],p[1],p[2]-t*.5) for p in pts],[5,6,6,5,3]),-3.2,None,5)])+f'], blend: {f(.4)})']
D=math.radians
lt=big(405,190,-70,D(222),0,0)[0:0]
for a in [(462,132,-66,D(200),120,64),(480,120,-40,D(168),76,44),(556,150,-52,D(-28),78,44),(370,895,-128,D(215),76,66),(485,870,-60,D(18),112,56),(420,880,-70,D(150),0.1,1)][:5]: lt+=big(*a)
# fern
for s,x0,y0,z0 in ((1,468,828,-20),(1,440,840,90)):
    P0=[(x0+u*46,y0-u*122,z0) for u in (0,.33,.66,1)];lt.append(limb(P0,[9,8,7,5],blend=2))
    for i in range(6):
        u=.12+i*.15;x,y=x0+u*46,y0-u*122
        for q in (-1,1): lt+= [leaf(x,y,z0-4,D(69+q*52),50-i*4,27-i*1.5,13)]
# vine
V=[(655,262,-36),(628,246,-50),(642,214,-54),(675,190,-56),(705,162,-46)];lt.append(limb(V,[8,18,20,19,12],blend=2))
V=[(752,186,-40),(764,226,-46),(790,276,-44),(806,324,-40),(796,366,-38),(812,388,-38),(828,372,-38),(818,362,-38)];lt.append(limb(V,[14,17,16,15,15,13,10,7],blend=2))
for x,y,a in ((752,240,215),(788,284,-10),(790,330,205)): lt+=big(x,y,-48,D(a),52,38,12)
part('leaves','Light leaves','#7fa334',lt,blend=3,detail=.45,comment='broad leaves, a fern and the vine')
dk=[]
for a in [(505,110,-30,D(118),0,0),(505,125,-34,D(72),95,56),(530,126,-26,D(20),118,52),(470,120,20,D(110),90,54),(295,812,-20,D(140),110,56),(285,835,-40,D(172),118,54),(290,860,-60,D(205),84,48),(440,920,-150,D(-35),70,50),(520,880,-40,D(-8),70,40),(300,850,80,D(150),110,54),(430,850,100,D(40),110,54)][1:]: dk+=big(*a)
part('leaves_dark','Dark leaves','#2f7f64',dk,blend=3,detail=.45,comment='the darker leaves behind')
def flower(cx,cy,y,R,w,n=5,rot=90):
    o=[]
    for k in range(n): a=D(rot+k*360/n);o.append(limb([(cx+math.cos(a)*R*.25,cy-math.sin(a)*R*.25,y),(cx+math.cos(a)*R*.72,cy-math.sin(a)*R*.72,y-7),(cx+math.cos(a)*R*.95,cy-math.sin(a)*R*.95,y-3)],[(w*.5,14,w*.5),(w,15,w),(w*.8,12,w*.8)],blend=2))
    return o
F=[(505,144,-92),(422,858,-158)]
part('pink','Hibiscus','#f0717c',flower(*F[0],58,46)+flower(*F[1],60,48),blend=2,detail=.4,comment='five petals each')
part('white','Small flower','#fbf7ee',flower(490,905,-168,28,21,6),blend=1,detail=.4,comment='the white one')
ye=[ball((490,905,-178),(15,14,15))]
for x,y,z in F: ye+=[limb([(x+2,y,z-8),(x+12,y-34,z-26)],[13,10],blend=1)]+[ball((x+12+dx,y-40+dy,z-30),12,blend=1) for dx,dy in ((0,-9),(-10,0),(10,-2),(3,5))]
part('gold','Flower hearts','#fbb91c',ye,blend=1,detail=.35,comment='pistils')
asm='partdown 3\nassembly "Snowy lantern" {\n'+''.join(f'  use {n} = part("{n}.part")\n' for n in FILES)+''.join(f'  joint on_{n} = fixed(world, {n}.base, same_way: true)\n' for n in FILES)+'}\n'
open(P+'main.asm.txt','w').write(asm)
import json
json.dump({"v":1,"createdOnFiles":{"v":1,"at":"2026-12-25T15:25:00Z"},"title":"Snowy lantern","units":"metric","couldInjure":False,"hideNote":True,"risks":[],"suggest":[{"title":"Try it","about":"See the lantern lit at night"}]},open(P+'design.json','w'))
