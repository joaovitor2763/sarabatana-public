'use strict';
/* Particles, rings, floating words, and all sound. Every sound and the music are synthesised here. */

const FX = {
  max: 1400, i: 0, rings: [], waves: [], words: [],
  init() {
    const n = this.max; this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 3); this.D = new Float32Array(n * 4); this.v = new Float32Array(n * 3); this.l = new Float32Array(n * 5); // life, max, gravity, size, drag
    const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('aC', new T.BufferAttribute(this.C, 3)); g.setAttribute('aD', new T.BufferAttribute(this.D, 4));
    this.mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: Object.assign({ uH: { value: 800 } }, U),
      vertexShader: 'attribute vec3 aC;attribute vec4 aD;varying vec3 vC,vWP;varying vec4 vD;uniform float uH;void main(){vC=aC;vD=aD;vWP=position;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=aD.y>0.?clamp(aD.x*uH/max(-p.z,.1),1.,420.)*smoothstep(.4,aD.z>.5&&aD.z<1.5?2.8:1.3,-p.z):0.;}',
      fragmentShader: FOG_PARS + `varying vec3 vC;varying vec4 vD;void main(){vec2 p=gl_PointCoord*2.-1.;float a;
        float hi=0.;if(vD.z<.5){a=smoothstep(1.,.62,length(p));hi=smoothstep(.75,-.55,p.y+p.x*.4);} else if(vD.z<1.5){float s=sin(vD.w),c=cos(vD.w);p=mat2(c,s,-s,c)*p;a=step(p.x*p.x+p.y*p.y*(5.+4.*p.x),.8);} else if(vD.z>3.5){/* a tuft of cotton: seven soft lobes lit from above */float s=sin(vD.w),c=cos(vD.w);float d=0.;a=0.;for(int i=0;i<7;i++){float t=float(i)*1.047+vD.w;vec2 o=i<6?vec2(cos(t),sin(t))*(.46+.08*sin(vD.w*3.+float(i)*2.)):vec2(0.);vec2 q=p-o;float R=i<6?.44:.56,l=length(q)/R,m=smoothstep(1.,.70,l),z=sqrt(max(0.,1.-l*l))*R+(i<6?0.:.16);if(z>d&&l<1.){d=z;hi=clamp(.62-.55*q.y/R+.10*q.x/R,0.,1.);}a=max(a,m);}} else if(vD.z<2.5){a=pow(max(1.-length(p),0.),2.5);} else {float q=length(p);a=smoothstep(1.,.78,q)*(.42+.58*smoothstep(.35,.95,q));hi=smoothstep(.42,.12,length(p-vec2(-.32,-.38)));a=max(a,hi);}
        a*=vD.y;if(a<.004)discard;vec3 c=vC;if(vD.z<.5)c*=mix(vec3(.80,.72,.90),vec3(1.06),hi);if(vD.z>3.5)c*=mix(vec3(.80,.66,.80),vec3(1.10,1.06,1.02),hi);else if(vD.z>2.5)c=mix(c*vec3(.72,.92,1.),vec3(1.5),hi);if(vD.z<1.5||vD.z>2.5)c=foggy(c*mix(vec3(1.),uSunCol,uNight*.8),vWP);gl_FragColor=vec4(c*a,vD.z>1.5&&vD.z<2.5?0.:a);}`
    });
    this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
    const rm = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 u;void main(){float r=length(u*2.-1.);float k=pow(smoothstep(.6,.97,r),2.5)*smoothstep(1.,.97,r);gl_FragColor=vec4(c*k*a,1.);}' });
    this.ringPool = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), rm()); m.visible = false; m.renderOrder = 4; return m; });
    this.flash = new T.PointLight(0xffffff, 0, 16, 1.6);
    { // drifting motes and fireflies, wrapped around the camera
      const n2 = XMAS ? 1500 : 420, p = new Float32Array(n2 * 3), s = new Float32Array(n2); for (let i = 0; i < n2; i++) { p[i * 3] = rnd(40); p[i * 3 + 1] = rnd(14); p[i * 3 + 2] = rnd(40); s[i] = Math.random(); } const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(p, 3)); mg.setAttribute('aR', new T.BufferAttribute(s, 1));
      /* snow: big flakes drop slowly and rock from side to side, small ones keep to the wind; now and then a gust leans on all of them. Close by one can tell their six arms */
      const flakes = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ uH: this.mat.uniforms.uH }, U), vertexShader: `attribute float aR;uniform float uTime,uH,uNight;varying float vR,vA,vP;varying vec2 vT;void main(){vec3 b=vec3(36.,14.,36.);float r2=fract(aR*57.31),big=step(.80,aR),t=uTime,g=t*.75+2.6*sin(t*.13+position.x*.02)+1.1*sin(t*.37+1.3);
        vec3 d=position+vec3(g*(1.25-.45*big)+sin(t*(.5+r2*.5)+aR*40.)*(.30+.45*big),-t*mix(1.25+r2*.75,.85+r2*.35,big),g*.35+cos(t*(.45+r2*.4)+aR*50.)*(.30+.45*big));vec3 w=mod(d-cameraPosition+b*.5,b)-b*.5+cameraPosition;vec4 p=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*p;vR=aR;float z=-p.z;vA=smoothstep(18.,12.,z)*smoothstep(.7,1.9,z)*mix(.80,.96,big);
        gl_PointSize=clamp(mix(.045+.055*r2,.13+.09*r2,big)*uH/max(z,.3),1.6,34.);vP=gl_PointSize;float a=t*(r2-.5)*1.8+aR*90.;vT=vec2(cos(a),sin(a));}`, fragmentShader: FOG_PARS + `varying float vR,vA,vP;varying vec2 vT;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a=smoothstep(1.,.25,r)*.92;
        if(vR>.88&&vP>9.&&vR<.985){vec2 k=mat2(vT.x,vT.y,-vT.y,vT.x)*q;float w=atan(k.y,k.x),s=mod(w,1.0472)-.5236;vec2 h=vec2(cos(s),abs(sin(s)))*r;float e=1.8/vP+.02,m=smoothstep(.055+e,.055-e*.5,h.y)*smoothstep(.98,.90,h.x);
        vec2 j=vec2(h.x-.46,h.y);m=max(m,smoothstep(.040+e,.040-e*.5,abs(j.y*.5-j.x*.866+.0))*step(0.,j.x+.02)*smoothstep(.34,.28,j.y));j.x-=.24;m=max(m,smoothstep(.035+e,.035-e*.5,abs(j.y*.5-j.x*.866))*step(0.,j.x+.02)*smoothstep(.22,.17,j.y));m=max(m,smoothstep(.24,.12,r));a=mix(a,max(m*.88,.30*smoothstep(1.,.2,r)),smoothstep(9.,16.,vP));}
        vec3 c=mix(vec3(1.),vec3(.84,.90,1.04),uNight);float fl=uNight*step(.985,vR);c=mix(c,vec3(1.7,1.5,.45),fl);a*=mix(1.,smoothstep(1.,0.,r)*pow(.5+.5*sin(uTime*(1.+vR*2.)+vR*90.),2.),fl);gl_FragColor=vec4(c,a*vA);}` });
      this.motes = new T.Points(mg, XMAS ? flakes() : new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ uH: this.mat.uniforms.uH }, U), vertexShader: `attribute float aR;uniform float uTime,uH,uNight;varying float vR,vA;void main(){vec3 b=vec3(40.,14.,40.);vec3 d=position+vec3(sin(uTime*.23+aR*40.)*1.5+uTime*.6,sin(uTime*.4+aR*70.)*.9-uTime*.16,cos(uTime*.19+aR*50.)*1.5);vec3 w=mod(d-cameraPosition+b*.5,b)-b*.5+cameraPosition;vec4 p=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*p;vR=aR;float z=-p.z;vA=smoothstep(20.,14.,z)*smoothstep(.8,2.2,z);gl_PointSize=clamp((.05+.09*aR*aR)*uH/max(z,.3),1.5,30.);}`, fragmentShader: FOG_PARS + `varying float vR,vA;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),w=atan(q.y,q.x);float a=smoothstep(1.,.2,r*(1.+.05*sin(w*3.+vR*30.)))*.85;vec3 c=mix(vec3(1.),mix(vec3(1.),vec3(.75,.85,1.),.6),uNight);
        float fl=uNight*step(.62,vR);c=mix(c,vec3(1.7,1.5,.45),fl);a*=mix(.85,smoothstep(1.,0.,r)*pow(.5+.5*sin(uTime*(1.+vR*2.)+vR*90.),2.),fl);gl_FragColor=vec4(c,a*vA);}` })); this.motes.frustumCulled = false; this.motes.renderOrder = 4;
    }
  },
  attach(s, f) { f.add(this.pts, this.motes, ...this.ringPool); },
  emit(x, y, z, vx, vy, vz, col, size, life, o = {}) { if (XMAS && (col = XMAS.tint(col)) !== undefined && o.sh === 1 && col >= 0xe60000 && (col & 255) > 0xe0) o = Object.assign({}, o, { sh: 4 }); /* where the forest throws up petals, the snow throws up clumps */ const i = this.i = (this.i + 1) % this.max, c = _c.set(col); this.P.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); const k = o.k || 1; this.C.set([c.r * k, c.g * k, c.b * k], i * 3); this.D.set([size, 1, o.sh || 0, rnd(TAU)], i * 4); this.l.set([life, life, o.g || 0, size, o.drag === undefined ? 2 : o.drag], i * 5); },
  puff(p, col, n, sp = 1) { for (let i = 0; i < n; i++) this.emit(p.x + rnd(-.1, .1), p.y + rnd(-.1, .2), p.z + rnd(-.1, .1), rnd(-1, 1) * sp, rnd(0, 1.2) * sp, rnd(-1, 1) * sp, col, rnd(.08, .22), rnd(.35, .8)); },
  spark(p, col, n, sp = 4, size = .12) { for (let i = 0; i < n; i++) this.emit(p.x, p.y, p.z, rnd(-1, 1) * sp, rnd(-.4, 1) * sp, rnd(-1, 1) * sp, col, size * rnd(.6, 1.3), rnd(.25, .6), { sh: 2, k: 2.4, g: 6 }); },
  dirt(p, s) { for (let i = 0; i < 14 * Math.min(2, s) + 4; i++) { const a = rnd(TAU), r = s * .3; this.emit(p.x + Math.cos(a) * r, p.y + .1, p.z + Math.sin(a) * r, Math.cos(a) * rnd(.5, 2.2), rnd(1.5, 4.2) * Math.sqrt(s), Math.sin(a) * rnd(.5, 2.2), i % 3 ? 0xd9a08c : 0x7fd35c, rnd(.07, .17) * Math.sqrt(s), rnd(.5, 1), { sh: 1, g: 10, drag: 1 }); } for (let i = 0; i < 6; i++) this.emit(p.x + rnd(-.4, .4) * s, p.y + .2, p.z + rnd(-.4, .4) * s, rnd(-.6, .6), rnd(.3, .9), rnd(-.6, .6), 0xf0cfa8, rnd(.16, .30) * s, rnd(.45, .8)); },
  leaves(p, n) { for (let i = 0; i < n; i++) this.emit(p.x + rnd(-1.6, 1.6), p.y + rnd(2, 6), p.z + rnd(-1.6, 1.6), rnd(-1, 1), rnd(-1, 0), rnd(-1, 1), pick([0xff8fb8, 0xffc2d8, 0x8fe08a]), rnd(.1, .2), rnd(1.4, 2.6), { sh: 1, g: 1.6, drag: 1.4 }); },
  poof(p, s) { for (let i = 0; i < 16; i++) this.emit(p.x + rnd(-.2, .2) * s, p.y + rnd(0, .4) * s, p.z + rnd(-.2, .2) * s, rnd(-1.6, 1.6), rnd(.5, 2.6), rnd(-1.6, 1.6), pick([0xffffff, 0xffc2dd, 0xc6f03c]), rnd(.09, .17) * Math.sqrt(s), rnd(.7, 1.4), { sh: 1, g: 2.4, drag: 2 }); for (let i = 0; i < 7; i++) this.emit(p.x, p.y + .2 * s, p.z, rnd(-.9, .9), rnd(.2, 1.1), rnd(-.9, .9), 0xffffff, rnd(.18, .34) * s, rnd(.4, .8)); },
  /* a blown breath: a ring of soft puffs that rolls outward from the tip, and a jet through its middle */
  breath(p, d, k) {
    const a = V(d.z, 0, -d.x).normalize(), b = V().crossVectors(d, a), n = Math.round(9 + k * 9);
    for (let i = 0; i < n; i++) { const t = i / n * TAU, x = Math.cos(t), y = Math.sin(t), o = .9 + k * 1.7, f = 1.6 + k * 2.6, r = .05; this.emit(p.x + (a.x * x + b.x * y) * r, p.y + (a.y * x + b.y * y) * r, p.z + (a.z * x + b.z * y) * r, (a.x * x + b.x * y) * o + d.x * f, (a.y * x + b.y * y) * o + d.y * f, (a.z * x + b.z * y) * o + d.z * f, 0xffffff, rnd(.05, .08) * (1 + k), rnd(.32, .48), { drag: 5 }); }
    for (let i = 0; i < 4 + k * 8; i++) { const s = rnd(2, 9) * (.5 + k); this.emit(p.x, p.y, p.z, d.x * s + rnd(-.25, .25), d.y * s + rnd(-.25, .25), d.z * s + rnd(-.25, .25), i % 3 ? 0xffffff : 0xffe9c8, rnd(.03, .08) * (1 + k), rnd(.18, .4), { drag: 6 }); }
  },
  /* air drawn in while she breathes: specks that fly to the lips and vanish there */
  inhale(p, d) { const a = V(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)).addScaledVector(d, .4).normalize(), r = rnd(.5, .9), t = rnd(.22, .34); this.emit(p.x + a.x * r, p.y + a.y * r, p.z + a.z * r, -a.x * r / t, -a.y * r / t, -a.z * r / t, 0xffffff, rnd(.02, .045), t, { drag: 0 }); },
  ring(p, r, col, life) { const m = this.ringPool.find(q => !q.visible) || this.ringPool[0]; m.visible = true; m.position.copy(p); m.position.y = W.height(p.x, p.z) + .35; m.material.uniforms.c.value.set(col); this.rings = this.rings.filter(q => q.m !== m); this.rings.push({ m, r, t: 0, life }); },
  wave(p, dmg, by) { this.waves.push({ p: p.clone(), r: .8, dmg, by, hit: false }); this.dirt(p, 3); this.ring(p, 13, 0xffc27a, 1.25); },
  light(p, col, i) { this.flash.position.copy(p); this.flash.color.set(col); this.flash.intensity = i; },
  word(p, txt, col, big) { txt = tr(txt); this.words.push({ p: p.clone(), txt, col, big, t: 0, vx: rnd(-.5, .5) }); if (this.words.length > 40) this.words.shift(); },
  /* leaves sway as they fall and come to rest on the ground or drift on the water; drops end in a ring where they meet the water */
  meet(i, j, k, sh, dt) {
    const { P: A, v, l } = this, y = A[j + 1], wet = W.depth(A[j], A[j + 2]) > .1, g = Math.max(W.height(A[j], A[j + 2]), wet ? W.waterY : -99) + (sh === 1 ? .04 : 0);
    if (sh === 1 && y > g + .1) { if (v[j + 1] < 0) { const f = this.D[i * 4 + 3]; v[j] += Math.cos(f * .9 + i) * 2.4 * dt; v[j + 2] += Math.sin(f * .7 + i * 2) * 2.4 * dt; v[j + 1] = Math.max(v[j + 1], -1.5); } return; }
    if (y > g || v[j + 1] > 0) return; A[j + 1] = g;
    if (sh === 3) { if (wet && this.i % 3 === 0) WAKE.press(A[j], A[j + 2], .35, 0, .10); l[k] = 0; this.D[i * 4 + 1] = 0; return; }
    v[j] *= wet ? .96 : 0; v[j + 1] = 0; v[j + 2] *= wet ? .96 : 0; l[k + 2] = 0; if (l[k] > (sh === 4 ? .35 : 2.5)) l[k] = sh === 4 ? .35 : 2.5;
  },
  /* a footfall in the meadow: a few blades and petals, a little dust on the path */
  tread(p, v, run) {
    if (XMAS && P.on && Math.hypot(v.x, v.z) > 1) { const y = P.face === undefined ? P.yaw : P.face, q = this.foot = -(this.foot || 1); XMAS.print(p.x + Math.cos(y) * .13 * q, p.z - Math.sin(y) * .13 * q, y, .24); }
    const m = W.cover(p.x, p.z), n = run ? 6 : 2; for (let i = 0; i < n; i++) { const g = m > .4; this.emit(p.x + rnd(-.3, .3), p.y + rnd(.05, .3), p.z + rnd(-.3, .3), v.x * .25 + rnd(-.9, .9), rnd(.8, 2.4), v.z * .25 + rnd(-.9, .9), XMAS ? pick([0xffffff, 0xe6ecff]) : g ? pick([0x9cc04a, 0x7fae3e, 0xb9cf5a, 0xffb3cf]) : pick([0xf0cfa8, 0xe8bd92]), g ? rnd(.06, .12) : rnd(.12, .26), g ? rnd(1.2, 2.2) : rnd(.4, .8), g ? { sh: 1, g: 5, drag: 1.6 } : { g: -.2, drag: 3 }); }
  },
  update(dt) {
    const { P: A, v, l, D } = this; for (let i = 0; i < this.max; i++) { const k = i * 5; if (l[k] <= 0) { D[i * 4 + 1] = 0; continue; } l[k] -= dt; const t = sat(l[k] / l[k + 1]), j = i * 3, dr = Math.exp(-l[k + 4] * dt); v[j] *= dr; v[j + 1] = v[j + 1] * dr - l[k + 2] * dt; v[j + 2] *= dr; const sh = D[i * 4 + 2]; A[j] += v[j] * dt; A[j + 1] += v[j + 1] * dt; A[j + 2] += v[j + 2] * dt; if (sh === 1 || sh === 3 || sh === 4 && XMAS && l[k + 2] > 0) this.meet(i, j, k, sh, dt); D[i * 4 + 1] = sh === 1 ? Math.min(1, t * 4) : sh === 3 ? Math.min(1, t * 3) : t * (sh ? 1 : .55); D[i * 4] = l[k + 3] * (sh ? 1 : 1.7 - .7 * t); if (!sh || v[j] || v[j + 2]) D[i * 4 + 3] += dt * 3; }
    for (const k of ['position', 'aC', 'aD']) this.geo.attributes[k].needsUpdate = true;
    this.rings = this.rings.filter(q => { q.t += dt / q.life; if (q.t >= 1) { q.m.visible = false; return false; } const s = q.r * (1 - (1 - q.t) ** 2); q.m.scale.set(s, 1, s); q.m.material.uniforms.a.value = 1.6 * (1 - q.t); return true; });
    this.waves = this.waves.filter(w => { w.r += 10.5 * dt; for (let i = 0; i < 5; i++) { const a = rnd(TAU), x = w.p.x + Math.cos(a) * w.r, z = w.p.z + Math.sin(a) * w.r; this.emit(x, W.height(x, z) + .1, z, Math.cos(a) * 2, rnd(1.5, 3.5), Math.sin(a) * 2, i % 2 ? 0xf3cb8e : 0xd9a08c, rnd(.12, .4), rnd(.3, .6), { g: 8, sh: i % 2 }); } const d = Math.hypot(P.pos.x - w.p.x, P.pos.z - w.p.z); if (!w.hit && Math.abs(d - w.r) < .75 && P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y) < .4) { w.hit = true; hurtPlayer(w.dmg * .8, w.p, 7, w.by); } return w.r < 13; });
    this.words = this.words.filter(w => (w.t += dt) < 1); this.flash.intensity = damp(this.flash.intensity, 0, 9, dt);
  },
  /* what drifts through the air wherever you are: falling leaves, spray by the falls, fluff in the rising air */
  ambient(dt, c) {
    if (Math.random() < dt * (XMAS ? 1.5 : 9)) { const a = rnd(TAU), r = rnd(2, 15); this.emit(c.x + Math.cos(a) * r, c.y + rnd(1, 7), c.z + Math.sin(a) * r, rnd(.2, 1.1), rnd(-.6, -.2), rnd(-.5, .5), pick([0xff8fb8, 0xffb3cf, 0xffd3e2, 0xffa27e]), rnd(.07, .13), rnd(4, 7), { sh: 1, g: .35, drag: .35 }); }
    for (const v of W.vents) { const d = Math.hypot(v.x - c.x, v.z - c.z); if (d < 45 && Math.random() < dt * 12) { const a = rnd(TAU), r = v.r * rnd(.2, .9); this.emit(v.x + Math.cos(a) * r, v.y + rnd(.1, 2), v.z + Math.sin(a) * r, -Math.sin(a) * 2.2, rnd(5, 9), Math.cos(a) * 2.2, Math.random() < .5 ? 0xffffff : 0xffb3cf, rnd(.05, .13), rnd(1.2, 2.2), { sh: Math.random() < .5 ? 1 : 0, g: -1, drag: .5 }); } }
    const f = W.fallAt; if (Math.hypot(f.x - c.x, f.z - c.z) < 50) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) this.emit(f.x + rnd(-4.5, 4.5), W.waterY + rnd(.1, .8), f.z + rnd(-1, 2.5), rnd(-1.4, 1.4), rnd(1.5, 4.5), rnd(.3, 2.6), 0xf0fffb, rnd(.10, .34), rnd(.6, 1.2), { g: 5, drag: .8 });
  },
  clear() { this.l.fill(0); this.waves = []; this.words = []; }
};

/* ---------- sound ---------- */
const LOUD = { jump: 5, splash: 3, sling: 4.5, step: 2, hit: 2.4, head: 2, snarl: 3.2, dash: 2.4, blow: 1.5, chatter: 1.6, giggle: 1.4, stick: 1.5, dig: 2.5, load: 2, click: 2, inhale: 1.7, land: 1.4, growl: 1.6, hurt: 1.4, wave: .6, wisp: .8 }; // measured, so nothing important is drowned out
const Snd = {
  vol: store.get('vol', .8), mus: store.get('mus', .6), heat: 0, next: 0, step: 0, last: {},
  start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    try {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = this.vol; this.out.connect(this.master).connect(c.destination);
      this.fx = c.createGain(); this.fx.connect(this.out); this.music = c.createGain(); this.music.gain.value = this.mus * .55; this.music.connect(this.out);
      const len = c.sampleRate * 2, b = this.nb = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } const rv = this.rv = c.createConvolver(); rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .32; rv.connect(rg).connect(this.out); this.music.connect(rv);
      // wind bed, water bed
      const bed = (f, q, g) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const gn = c.createGain(); gn.gain.value = g; s.connect(fl).connect(gn).connect(this.out); s.start(); return [fl, gn]; }; this.wind = bed(320, .5, .05); this.river = bed(950, .6, 0);
    } catch (e) { this.c = null; }
  },
  setVol(v) { this.vol = v; store.set('vol', v); if (this.c) this.master.gain.value = v; }, setMus(v) { this.mus = v; store.set('mus', v); if (this.c) this.music.gain.value = v * .55; },
  chan(vol, pan, wet) { const c = this.c, g = c.createGain(); g.gain.value = vol; let o = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); o = p; } o.connect(this.fx); if (wet) { const w = c.createGain(); w.gain.value = wet; o.connect(w).connect(this.rv); } return g; },
  tone(o, type, f0, f1, dur, vol, at = 0, atk = .004) { const c = this.c, t = c.currentTime + at, s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(Math.max(20, f0), t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(g).connect(o); s.start(t); s.stop(t + dur + .02); return s; },
  hiss(o, type, f0, f1, q, dur, vol, at = 0, atk = .003) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(o); s.start(t, Math.random()); s.stop(t + dur + .02); },
  voice(o, f, pat, vol, sz) { const c = this.c; let at = 0; for (const [r0, r1, d] of pat) { const t = c.currentTime + at, s = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), k = c.createOscillator(), kg = c.createGain(); s.type = 'sawtooth'; const j = rnd(.93, 1.08); s.frequency.setValueAtTime(f * r0 * j, t); s.frequency.exponentialRampToValueAtTime(f * r1 * j, t + d); k.frequency.value = rnd(22, 40); kg.gain.value = f * .09; k.connect(kg).connect(s.frequency); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(1100 / sz * rnd(.8, 1.3), t); b.frequency.linearRampToValueAtTime(2300 / sz * rnd(.7, 1.2), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(o); s.start(t); k.start(t); s.stop(t + d + .02); k.stop(t + d + .02); at += d * rnd(.75, 1.05); } },
  at(name, pos, size = 1) { if (!this.c) return; const dx = pos.x - P.pos.x, dz = pos.z - P.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - P.yaw; this.play(name, { vol: 1 / (1 + (d / 9) ** 1.5), pan: -Math.sin(a) * sat(d / 4) * .8, size, wet: sat(d / 30) * .6 }); },
  play(name, { vol = 1, pan = 0, size = 1, k = 0, wet = 0 } = {}) {
    if (!this.c || vol < .02) return; const now = this.c.currentTime; if (now - (this.last[name] || -1) < .035) return; this.last[name] = now;
    const o = this.chan(vol * (LOUD[name] || 1), pan, wet), sz = Math.sqrt(size), f = 360 / sz;
    if (XMAS && XMAS.sound(this, o, name, k, f, rnd)) return;
    switch (name) {
      case 'blow': this.hiss(o, 'bandpass', 900 + k * 700, 260, .9, .16 + k * .1, .8 + k * .4); this.hiss(o, 'highpass', 3800, 1800, .5, .06, .3); this.tone(o, 'sine', 210 + k * 60, 62, .12, .6); this.tone(o, 'triangle', 480, 190, .07, .22); break;
      case 'ring': [0, 1, 2].forEach(i => this.tone(o, 'sine', 660 * [1, 1.25, 1.5, 2][i + (k > 0 ? 0 : 1)], 660 * [1, 1.25, 1.5, 2][i + (k > 0 ? 0 : 1)], .3, .15, i * .06)); break;
      case 'leaf': this.hiss(o, 'bandpass', 500, 1700, .8, .32, .4, 0, .05); this.hiss(o, 'highpass', 2600, 1800, .5, .14, .2); break;
      case 'gust': this.hiss(o, 'bandpass', 260, 1100, .7, 1, .5, 0, .25); break;
      case 'perfect': this.tone(o, 'sine', 1320, 1318, .35, .16); this.tone(o, 'sine', 1980, 1976, .28, .1, .03); break;
      case 'inhale': this.hiss(o, 'bandpass', 380, 1500, 1.4, .55, .13, 0, .3); break;
      case 'hit': this.hiss(o, 'bandpass', 1500, 500, 1.2, .07, .75); this.tone(o, 'triangle', 330, 120, .09, .5); break;
      case 'head': this.hiss(o, 'bandpass', 2600, 900, 1.2, .07, .7); this.tone(o, 'square', 880, 440, .06, .15); this.tone(o, 'sine', 1560, 1540, .22, .24, .015); break;
      case 'kill': this.tone(o, 'sine', 392, 392, .16, .16); this.tone(o, 'sine', 587, 587, .22, .16, .06); break;
      case 'yelp': this.voice(o, f * 1.5, [[1, 1.9, .09], [1.8, .8, .18]], .55, sz); break;
      case 'die': this.voice(o, f * 1.3, [[1.7, 1.2, .1], [1.3, .45, .35]], .6, sz); break;
      case 'chatter': this.voice(o, f, Array.from({ length: 3 + rnd(4) | 0 }, () => [rnd(.8, 1.3), rnd(.8, 1.4), rnd(.05, .11)]), .3, sz); break;
      case 'giggle': this.voice(o, f * 1.35, Array.from({ length: 4 }, (_, i) => [1.35 - i * .1, 1.05 - i * .1, .075]), .32, sz); break;
      case 'snarl': this.voice(o, f * .8, [[.8, 1.5, .28]], .55, sz); break;
      case 'growl': this.voice(o, 130 / sz * 1.6, [[1, 1.25, .35], [1.2, .7, .5]], 1.1, sz); break;
      case 'horn': for (const [q, w] of [[1, 0], [1.5, .28]]) { this.tone(o, 'sawtooth', 147 * q, 145 * q, .7, .25, w, .08); this.tone(o, 'triangle', 294 * q, 290 * q, .7, .2, w, .08); } break;
      case 'roar': this.voice(o, 82, [[.8, 1.7, .35], [1.7, .75, .95]], 1.5, 1.7); this.voice(o, 61, [[1, 1.5, .4], [1.5, .8, .9]], 1.3, 2.1); this.hiss(o, 'bandpass', 420, 180, .7, 1.1, 1, 0, .1); break;
      case 'hurt': this.tone(o, 'sine', 130, 48, .22, .9); this.hiss(o, 'lowpass', 900, 200, .7, .14, .6); this.voice(o, 125, [[1.3, .8, .2]], .5, 1.8); break;
      case 'boom': this.tone(o, 'sine', 130, 28, .6, 1.2); this.hiss(o, 'lowpass', 2600, 120, .6, .65, 1.2); this.hiss(o, 'bandpass', 900, 300, .8, .2, .6); break;
      case 'slam': this.tone(o, 'sine', 92, 26, .7, 1.5); this.hiss(o, 'lowpass', 700, 80, .7, .5, 1.2); break;
      case 'thud': case 'crash': this.tone(o, 'sine', 140, 45, .22, 1); this.hiss(o, 'lowpass', 1400, 200, .8, .25, .8); break;
      case 'land': this.tone(o, 'sine', 95, 45, .1, .4 * k); this.hiss(o, 'lowpass', 700, 200, .7, .12, .35 * k); break;
      case 'step': this.hiss(o, 'bandpass', rnd(900, 1500), 420, .9, .075, .12 + k * .06); this.tone(o, 'sine', 80, 50, .05, .14); break;
      case 'splash': this.hiss(o, 'bandpass', rnd(900, 1600), 500, 1.1, .2, .32); break;
      case 'jump': this.hiss(o, 'bandpass', 500, 1100, .9, .12, .22); break;
      case 'boing': this.tone(o, 'sine', 150, 520, .26, .7); this.tone(o, 'triangle', 300, 1040, .22, .14); break;
      case 'dash': this.hiss(o, 'bandpass', 500, 1900, .8, .22, .55, 0, .05); break;
      case 'load': this.hiss(o, 'bandpass', 2600, 1700, 3, .05, .3); this.tone(o, 'triangle', 620, 420, .05, .18, .02); break;
      case 'empty': this.hiss(o, 'bandpass', 1200, 700, 2, .06, .3); break;
      case 'pick': [659, 880, 1175].forEach((q, i) => this.tone(o, 'sine', q, q, .2, .2, i * .055)); break;
      case 'heal': [523, 659, 784, 1047].forEach((q, i) => this.tone(o, 'sine', q, q * 1.01, .35, .13, i * .07, .02)); break;
      case 'wisp': this.tone(o, 'sine', 420, 980, .5, .3, 0, .1); this.tone(o, 'sine', 633, 1470, .5, .14, 0, .1); break;
      case 'pop': this.tone(o, 'sine', 900, 200, .12, .4); this.hiss(o, 'highpass', 2000, 3000, .6, .08, .25); break;
      case 'sling': this.hiss(o, 'bandpass', 700, 2000, 1.4, .14, .5); break;
      case 'tick': this.hiss(o, 'bandpass', 2100, 1300, 3, .04, .5); break;
      case 'stick': this.tone(o, 'triangle', 260, 140, .06, .5); this.hiss(o, 'bandpass', 1800, 900, 2, .04, .45); break;
      case 'dig': this.hiss(o, 'lowpass', 900, 300, .8, .28, .5); break;
      case 'fuse': this.hiss(o, 'highpass', 3000, 6500, .7, .6, .45); this.voice(o, 520, [[1, 1.3, .1], [1.2, 1.6, .1], [1.5, 2.1, .3]], .4, 1); break;
      case 'gift': [392, 494, 587, 784, 988].forEach((q, i) => this.tone(o, 'triangle', q, q, .5, .13, i * .08, .01)); break;
      case 'wave': this.tone(o, 'sine', 73, 70, 1, .8, 0, .01); this.tone(o, 'sine', 73, 70, 1, .7, .34, .01); [220, 330].forEach(q => this.tone(o, 'triangle', q, q, 1.4, .12, .34, .05)); break;
      case 'over': [392, 349, 311, 262].forEach((q, i) => this.tone(o, 'triangle', q, q * .99, .7, .2, i * .24, .02)); break;
      case 'click': this.tone(o, 'triangle', 520, 380, .05, .25); break;
      case 'chirp': { const b = rnd(2100, 3600); for (let i = 0; i < 2 + rnd(3); i++) this.tone(o, 'sine', b * rnd(.95, 1.15), b * rnd(.85, 1.3), .08, .05, i * .12, .01); break; }
      case 'cricket': for (let i = 0; i < 4; i++) this.tone(o, 'sine', 4300, 4250, .035, .025, i * .055); break;
    }
  },
  /* music: a thumb-piano line over a drone; drums join when goblins are about */
  tick(dt, danger, nearRiver) {
    const c = this.c; if (!c || c.state !== 'running') return; this.heat = damp(this.heat, danger, .8, dt); this.wind[1].gain.value = .035 + .025 * Math.sin(U.uTime.value * .31) + sat(P.vel.length() / 20) * .05; this.river[1].gain.value = damp(this.river[1].gain.value, nearRiver * .07, 2, dt);
    if (Math.random() < dt * .35) this.play(U.uNight.value > .5 ? 'cricket' : 'chirp', { pan: rnd(-1, 1), vol: rnd(.4, 1), wet: .5 });
    if (XMAS && XMAS.band && XMAS.band.tick(this, dt)) return;
    const bpm = 92 + this.heat * 22, s16 = 60 / bpm / 4; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .18) { this.note(this.step++, this.next - c.currentTime, s16); this.next += s16; }
  },
  note(n, at, s16) {
    if (XMAS) return XMAS.tune(this, n, Math.max(at, 0), s16); const bar = Math.floor(n / 16), k = n % 16, h = this.heat, o = this.music, root = [110, 98, 82.4, 98][Math.floor(bar / 2) % 4], sc = [1, 1.189, 1.335, 1.498, 1.782, 2, 2.378, 2.67, 3]; at = Math.max(at, 0);
    const pat = [0, , , 4, , , 5, , 3, , , 6, , 4, , 2], r = rngOf(bar % 4 * 100 + k + 7)();
    if (pat[k] !== undefined && (h > .25 || k % 8 === 0 || r > .55)) { const f = root * 2 * sc[(pat[k] + [0, 0, 2, 1][bar % 4]) % 9]; this.tone(o, 'sine', f, f, .7, .26, at, .003); this.tone(o, 'sine', f * 5.4, f * 5.4, .06, .05, at, .001); }
    if (k === 0 && bar % 2 === 0) { this.tone(o, 'triangle', root, root, s16 * 30, .16, at, .5); this.tone(o, 'triangle', root * 1.498, root * 1.498, s16 * 30, .09, at, .7); }
    if (h > .3) { const d = [1, 0, 0, .5, 0, 0, .8, 0, 0, .4, 1, 0, .6, 0, .3, .3][k]; if (d) this.tone(o, 'sine', k % 8 ? 118 : 88, 46, .2, d * .75 * h, at, .002); if (k % 2 === 0) this.hiss(o, 'highpass', 6500, 5200, .8, .045, .1 * h * (k % 4 ? 1 : .6), at); if (h > .7 && (k === 4 || k === 12)) this.hiss(o, 'bandpass', 1700, 900, 1.2, .1, .3 * h, at); }
  }
};
