'use strict';
/* First person: the arms and hands round the sarabatana, and its darts. Paina's whole body is in paina.js. */

/* Three drawings hold the sarabatana: at rest, at the mouth, loading. Each is laid on a sheet that lies in depth (the near end by the eye, the tip a
   long way out), so it turns and sways like a thing with a volume. m, t: where the mouth end and the tip of the reed are in the picture, from which one
   drawing passes into the next; pom: the fluff that tells which dart is loaded, [x, y, radius]. Pixels of a 1536 x 1024 picture, y down */
const HANDS = {
  idle: { m: [1003, 829], t: [637, 193], pom: [917, 542, 84] },
  aim: { m: [771, 926], t: [770, 358], pom: [777, 660, 76] },
  load: { m: [863, 691], t: [1160, 276], pom: [991, 591, 62] },
  dart: { m: [863, 691], t: [1160, 276], pom: [650, 668, 56] }
};
const loadHands = () => Promise.all(Object.keys(HANDS).map(n => new T.TextureLoader().loadAsync('a/fp_' + n + (XMAS ? '_natal' : '') + '.webp').then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; HANDS[n].map = slim(t, 1024); })));

class ViewModel {
  constructor() {
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(52, 1, .02, 12); this.lit = { uLit: { value: new T.Vector3(1, 1, 1) }, uShade: { value: 0 }, uKind: { value: new T.Vector4(1, 1, 1, 0) }, uTip: { value: new T.Vector4() }, uA: { value: new T.Vector2() }, uB: { value: new T.Vector2() }, uTan: { value: 1 }, uOff: { value: new T.Vector3() }, uRot: { value: new T.Matrix3() }, uTime: U.uTime };
    const g = new T.PlaneGeometry(1, 1, 12, 16), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 1.6 - .6); // the sleeves go on below the picture
    const px = a => new T.Vector2(a[0] / 1024, 1 - a[1] / 1024); this.card = {};
    ['dart', 'load', 'aim', 'idle'].forEach((n, i) => { const h = HANDS[n], m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...this.lit, map: { value: h.map }, uM: { value: px(h.m) }, uT: { value: px(h.t) }, uP: { value: new T.Vector3(...px(h.pom), h.pom[2] / 1024) }, uFade: { value: 1 }, uSlip: { value: new T.Vector2() }, uCut: { value: n === 'dart' ? .846 : 9 } },
      vertexShader: `uniform vec2 uM,uT,uA,uB,uSlip;uniform float uTan;uniform vec3 uOff;uniform mat3 uRot;varying vec2 vUv,vI;
        vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
        void main(){vUv=uv;vI=vec2(uv.x*1.5,uv.y);vec2 k=uT-uM,z=mul(vI+uSlip-uM,vec2(k.x,-k.y))/dot(k,k),s=mul(z,uB-uA)+uA;/* the same place along the reed, wherever the reed is now */
          float d=max(.46+.80*max(z.x,0.)+.10*min(z.x,0.),.30);vec3 p=vec3(s*uTan*d,-d),o=vec3(uA*uTan*.46,-.46);p=uRot*(p-o)+o+uOff;gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform vec3 uLit,uP;uniform float uFade,uShade,uCut;uniform vec2 uT,uSlip;uniform vec4 uKind,uTip;varying vec2 vUv,vI;
        void main(){vec4 t=texture2D(map,vec2(vUv.x,abs(vUv.y)));if(vUv.y<.004)t.a=textureLod(map,vec2(vUv.x,.004),0.).a;if(t.a<.004)discard;vec3 c=t.rgb;float l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)),sa=(mx-min(c.r,min(c.g,c.b)))/max(mx,.01);
          float pm=smoothstep(1.,.80,distance(vI,uP.xy)/uP.z)*smoothstep(.62,.40,sa)*uKind.a;c=mix(c,l*1.5*uKind.rgb,pm);
          c=mix(c,mix(vec3(l),c,.90)*vec3(.60,.56,.74),uShade); // under the trees
          c=min(c,.97);vec3 b=1.-.24*c;c=(sqrt(b*b+.4*c)-b)*5./vec3(1.05,1.,.93); // what the last pass does to a picture is undone beforehand, so the drawing arrives as it was drawn
          c*=uLit;float d=distance(vI,uT);c+=uTip.rgb*uTip.a*exp(-d*d*2600.)*1.6;float a=t.a*uFade*smoothstep(uCut,uCut-.006,vI.x+uSlip.x);gl_FragColor=vec4(c,a);}` })); m.frustumCulled = false; m.renderOrder = i; this.scene.add(m); this.card[n] = m; });
    this.sway = new T.Vector2(); this.A = new T.Vector2(); this.B = new T.Vector2(); this.bob = this.kick = this.dip = this.roar = this.re = this.up = this.hold = this.tilt = this.run = 0;
  }
  /* where a drawing lies on the screen (1 = half its height): how tall it is, how far right, how far down */
  lay(n, s, x, y, a, b) { const h = HANDS[n]; a.set((h.m[0] / 1024 - .75) * s + x, (1 - h.m[1] / 1024) * s - 1 + y); b.set((h.t[0] / 1024 - .75) * s + x, (1 - h.t[1] / 1024) * s - 1 + y); }
  update(dt, s) { // s: camera, ads, charge, over, reload(0..1 or -1), speed, grounded, lookX, lookY, roar, dash, shade
    const c = s.camera, u = this.lit, asp = c.aspect, time = U.uTime.value, cs = s.charge, tan = u.uTan.value = Math.tan(c.fov * Math.PI / 360);
    this.cam.position.copy(c.position); this.cam.quaternion.copy(c.quaternion); this.cam.aspect = asp; this.cam.fov = c.fov; this.cam.updateProjectionMatrix();
    this.hold = s.reload >= 0 ? 0 : cs > 0 || s.ads ? .45 : Math.max(0, this.hold - dt); /* after a puff it stays at the mouth for a moment */ this.up = damp(this.up, this.hold > 0 ? 1 : 0, 13, dt); this.re = damp(this.re, s.reload >= 0 && s.reload < .86 ? 1 : 0, 13, dt);
    this.kick = damp(this.kick, 0, 9, dt); this.dip = damp(this.dip, 0, 7, dt); this.roar = damp(this.roar, s.roar ? 1 : 0, 9, dt); this.tilt = damp(this.tilt, s.dash, 9, dt); const k = this.up, re = this.re, still = REDUCED ? .3 : 1;
    this.sway.x = damp(this.sway.x, clamp(-s.lookX * .0011, -.05, .05), 10, dt); this.sway.y = damp(this.sway.y, clamp(s.lookY * .0011, -.04, .04), 10, dt); this.run = damp(this.run, s.grounded ? sat(s.speed / 8) : 0, 8, dt);
    this.bob += dt * (s.grounded ? 1.55 * s.speed + .9 : 1.2); const bk = this.run * (1 - k * .75) * still, bx = Math.cos(this.bob) * .012 * bk, by = -Math.abs(Math.sin(this.bob)) * .016 * bk + Math.sin(time * 1.5) * .0022;
    const A = this.A, B = this.B, a = _hA, b = _hB, wide = sat((asp - .6) / .9), size = Math.min(lerp(1.16, 1.30, wide), asp * 2.7), right = lerp(.05, .46, wide), breath = sat(cs);
    this.lay('idle', size, right, -.03, A, B); this.lay('aim', Math.max(size, 1.45) * (1 + breath * .04), 0, -.15 - breath * .10, a, b); A.lerp(a, k); B.lerp(b, k); this.lay('load', size, right - .04, .02, a, b); A.lerp(a, re); B.lerp(b, re); u.uA.value.copy(A); u.uB.value.copy(B);
    const tr = (s.over * .0022 + (cs > 0 ? .0005 : 0)) * still; u.uOff.value.set(bx + this.sway.x * .55 + (Math.random() - .5) * tr, by + this.sway.y * .55 - this.dip * .05 - this.roar * .42 + (Math.random() - .5) * tr, this.kick * .085 - breath * .012);
    _e.set(this.sway.y * 1.3 + this.kick * .075 - this.roar * .35, this.sway.x * 1.5 + bx * 1.1, this.tilt * .16 - bx * 1.3 + this.sway.x * .5); u.uRot.value.setFromMatrix4(_m4.makeRotationFromEuler(_e));
    /* the new drawing comes in over the old one, and only then does the old one go: nothing shows through */
    const F = (n, f) => { const m = this.card[n]; m.visible = f > .004; m.material.uniforms.uFade.value = f; }, over = t => [sat(2.6 - 2.6 * t), sat(t * 2.6 - .5)], [i0, a1] = over(k), [x0, r1] = over(re); F('idle', i0 * x0); F('aim', a1 * x0); F('load', r1); F('dart', r1);
    { const r = s.reload < 0 ? 1 : s.reload, far = 1 - smooth(.12, .40, r) + smooth(.68, .86, r), push = smooth(.44, .60, r) - smooth(.62, .70, r) * .6; this.card.dart.material.uniforms.uSlip.value.set(-.16 * far + push * .085 - .01, -.50 * far - push * .004); } // the dart comes up from below, slides into the reed, and the hand goes back for the reed
    const H = ENV.hemi, S = ENV.sun, q = H.intensity * .115, w = S.intensity * .098; u.uLit.value.set((H.color.r * q + S.color.r * w) / .633, (H.color.g * q + S.color.g * w) / .540, (H.color.b * q + S.color.b * w) / .441); u.uShade.value = (1 - s.shade) * .55 * (1 - U.uNight.value);
    const pl = s.kind === 'thorn'; u.uKind.value.set(s.tipCol.r, s.tipCol.g, s.tipCol.b, pl ? 0 : .85); u.uTip.value.set(s.tipCol.r, s.tipCol.g, s.tipCol.b, cs * .35 + s.sweet * 1.1);
  }
  muzzle(out) { const B = this.B, d = 1.26, t = this.lit.uTan.value; return out.set(B.x * t * d, B.y * t * d, -d).applyQuaternion(this.cam.quaternion).add(this.cam.position); }
}
const _hA = new T.Vector2(), _hB = new T.Vector2();

/* darts: a thorn with a fluff tuft; the tuft shows which kind it is */
const DARTGEO = {};
function buildDarts() {
  const mk = (tuft, tip, glow) => merge([part(G.cone(.007, .17, 6), { p: [0, 0, -.1], r: [-Math.PI / 2, 0, 0], c: tip }), part(G.cyl(.004, .004, .1, 5), { p: [0, 0, .02], r: [Math.PI / 2, 0, 0], c: 0x5a3a20 }), ...[0, 1, 2, 3, 4].map(i => part(G.sph(.017 - i * .0018, 7, 5), { p: [0, 0, .035 + i * .013], c: tuft, e: glow }))]);
  DARTGEO.thorn = mk(0xf5f0e2, 0x2b1a10, .15); DARTGEO.frog = mk(0x39e08c, 0x0f8a5a, 1.2); DARTGEO.fire = mk(0xffa02e, 0xc2401a, 2); if (XMAS) XMAS.ammo(DARTGEO);
}
