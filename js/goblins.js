'use strict';
/* Goblins: looks, stats and behaviour. They hunt in small numbers, lose their nerve, regroup, and grow with every wave. */

const TYPES = {
  scamp:   { name: 'Scamp',   hint: 'Leaps at you. Loses its nerve when friends fall.', size: 1.15, hy: 0.87, hp: 20, sp: 4.7, dmg: 7, pts: 100, cost: 1, from: 1, skin: 0x9cbc3a },
  thief:   { name: 'Sneak',   hint: 'Runs, never fights. Drop it before it digs away.', size: 1.02, hy: 0.8, hp: 26, sp: 7.4, dmg: 0, pts: 350, cost: 1.5, from: 2, skin: 0xb5a13e },
  slinger: { name: 'Slinger', hint: 'Keeps its distance and throws stones.', size: 1.2, hy: 0.93, hp: 24, sp: 4, dmg: 9, pts: 160, cost: 1.7, from: 3, skin: 0x7fb35c },
  bomber:  { name: 'Gourdhead', hint: 'Runs in and bursts. Pop it near its friends.', size: 1.22, hy: 0.9, hp: 30, sp: 5.9, dmg: 26, pts: 180, cost: 2, from: 4, skin: 0xb06a3a },
  brute:   { name: 'Brute',   hint: 'Charges straight. Make it hit a tree to stun it.', size: 2.05, hy: 0.95, hp: 135, sp: 3.4, dmg: 18, pts: 450, cost: 4.5, from: 6, skin: 0x5d7f4a, tw: 1.45, hs: .82, aw: 1.6 },
  shaman:  { name: 'Shaman',  hint: 'Heals the others and sends hunting lights.', size: 1.42, hy: 0.86, hp: 62, sp: 3.2, dmg: 13, pts: 400, cost: 4, from: 7, skin: 0x6f8fa0 },
  ogre:    { name: 'Ogre',    hint: 'Jump when it slams. Run when it throws.', size: 3.5, hy: 0.86, hp: 440, sp: 2.9, dmg: 23, pts: 3000, cost: 0, from: 5, skin: 0x6b7a45, tw: 1.6, hs: .68, aw: 1.8 }
};
/* how each one stands: stoop, bent knees, bent elbows, how far the arms hang down */
const WIELD = { ogre: 1, brute: 1, shaman: 1, scamp: 1 }, _w = new T.Vector3(), _x = new T.Vector3(), _wq = new T.Quaternion(), _wv = new T.Vector3(), _wm = new T.Matrix4(), _wn = new T.Matrix4(), UP1 = new T.Vector3(0, 1, 0);
const STANCE = { scamp: [.34, .55, .75, .55], thief: [.42, .60, .95, .45], slinger: [.14, .25, .45, .60], bomber: [.20, .35, .70, .35], brute: [.26, .28, .40, .50], shaman: [.34, .22, .60, .40], ogre: [.24, .24, .35, .55] };
/* how each one runs. step: how far one stride carries it, for its height; bob: how high it bounces; roll: how much it sways from foot to foot;
   arm: how far the arms swing; lean: how far it leans into a run; heavy: how long a foot stays down, and how hard it lands */
const GAIT = { scamp: { step: .62, bob: .085, roll: .06, arm: .95, lean: .22, heavy: 0 }, thief: { step: .60, bob: .030, roll: .05, arm: .35, lean: .36, heavy: 0 }, slinger: { step: .68, bob: .055, roll: .12, arm: .60, lean: .12, heavy: 0 },
  bomber: { step: .56, bob: .045, roll: .26, arm: .30, lean: .06, heavy: .15 }, brute: { step: .60, bob: .050, roll: .17, arm: .75, lean: .18, heavy: .6 }, shaman: { step: .52, bob: .020, roll: .07, arm: .25, lean: .14, heavy: 0 }, ogre: { step: .58, bob: .060, roll: .20, arm: .70, lean: .12, heavy: 1 } };
/* how each one gets about. turn: how fast it can change direction (radians a second); go, stop: how hard it speeds up and brakes;
   dash, wait: how long it runs before it stops for a look around, and for how long */
const MOVE = { scamp: { turn: 9, go: 17, stop: 26, dash: [1.4, 3], wait: [.3, .75] }, thief: { turn: 10, go: 24, stop: 22, dash: [9, 9], wait: [.2, .3] }, slinger: { turn: 7, go: 12, stop: 18, dash: [2.4, 4], wait: [.5, 1] }, bomber: { turn: 4.6, go: 8, stop: 9, dash: [9, 9], wait: [.2, .3] },
  brute: { turn: 3.2, go: 5.5, stop: 7, dash: [2, 3.6], wait: [.8, 1.5] }, shaman: { turn: 4, go: 6, stop: 9, dash: [3, 5], wait: [.7, 1.2] }, ogre: { turn: 2.1, go: 3.6, stop: 5, dash: [9, 9], wait: [.2, .3] } };
/* a damped spring: whatever follows the body a moment late */
class Lag {
  constructor(k, c, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; }
  step(dt, to = 0) { const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (to - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; }
}
const GOBGEO = {};
/* Bodies come from Blender (tools/blender/clay.py) with their hats, clothes and clubs. Here they get eyes and whatever glows. */
function buildGoblinGeos() {
  const orb = (p, r, c, e) => part(G.sph(r, 12, 9), { p, c, e });
  for (const [k, t] of Object.entries(TYPES)) {
    const sc = n => SCULPT[k + '_' + n].clone(), big = (t.tw || 1) > 1, body = [sc('body')], head = [sc('head')], rA = [sc('armR')], iris = k === 'shaman' ? 0x7dffe6 : 0xffd83c;
    for (const s of [-1, 1]) { const a = { p: [s * .085, .172, -.166], r: [-.02, s * -.42, 0] }, on = (g, o, dz) => { const v = V(o.x || 0, o.y || 0, dz).applyEuler(new T.Euler(...a.r)); return part(g, { p: [a.p[0] + v.x, a.p[1] + v.y, a.p[2] + v.z], r: a.r, s: o.s, c: o.c, e: o.e }); };
      head.push(on(G.sph(1, 18, 12), { s: [.046, .054, .018], c: iris, e: .55 }, 0), on(G.sph(1, 14, 10), { x: s * -.008, s: [.017, .034, .010], c: 0x1c1030 }, -.014), on(G.sph(1, 8, 6), { x: .008, y: .020, s: [.009, .010, .005], c: 0xffffff, e: .8 }, -.023));
      if (k !== 'shaman') head.push(on(G.sph(1, 14, 8), { x: s * -.004, y: .054, s: [.056, .016, .024], c: { scamp: 0x5f48b4, thief: 0x3a2b62, slinger: 0x3560b0, bomber: 0x9c3f80, brute: 0x40509f, ogre: 0x4c3c96 }[k] }, -.004)); }
    if (k === 'thief') body.push(...[0, 1, 2].map(i => orb([(i - 1) * .045, .475 + (i & 1) * .02, .19], .036, 0xffc93a, .7))); if (k === 'bomber') head.push(orb([.036, .855, .01], .035, 0xffd27a, 4));
    if (k === 'shaman') { head.push(...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 2.4, q = .10 + i * .038, y = Math.sqrt(Math.max(0, 1 - (q / .375) ** 2)); return part(G.sph(1, 10, 7), { p: [Math.cos(a) * q, .255 + y * .235, Math.sin(a) * q + .01], s: [.040, .018, .040], r: [Math.sin(a) * q * 2.4, 0, -Math.cos(a) * q * 2.4], c: 0x8dffe6, e: .9 }); })); rA.push(orb([.012, .33, -.06], .052, 0x62ffe2, 2.4)); }
    if (k === 'ogre') for (let i = 0; i < 6; i++) body.push(part(G.sph(1, 10, 7), { p: [(i % 3 - 1) * .13, .27 - (i / 3 | 0) * .13, .155 + .02 * (i % 2)], r: [1.1, 0, 0], s: [.055, .035, .055], c: 0x3cf2d8, e: .8 }));
    GOBGEO[k] = { body: merge(body), head: merge(head), rA: merge(rA), lA: mirror(sc('arm')), rL: sc('leg'), lL: mirror(sc('leg')) };
  }
}

/* what they carry, grip at the origin and pointing up: [shape, how far it leans to the front] */
const ARMS = {};
function buildArms() {
  const wood = [0x9a5b3a, 0x7a4430], rope = 0xe0bf88, moss = 0x86a03a, ring = (y, r, t, c = rope, s = 14) => part(G.tor(r, t, 7, s), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c }), stick = (x, y, z, l, a, t, c) => part(G.cyl(t, t, l, 6), { p: [x, y, z], r: [0, 0, a], c });
  const lump = (x, y, z, r, c = moss) => part(G.sph(r, 10, 7), { p: [x, y, z], s: [1, .7, 1], c }), toad = (x, y, z, k) => [part(G.cyl(.010 * k, .013 * k, .05 * k, 7), { p: [x, y + .02 * k, z], c: 0xf0d2ac }), part(G.sph(.030 * k, 12, 6, 0, TAU, 0, 1.7), { p: [x, y + .040 * k, z], s: [1, .8, 1], c: 0xf6d9b6 })];
  const cross = (y, z, l, t, c) => [stick(0, y, z, l, .7, t, c), stick(0, y, z, l, -.7, t, c)];
  ARMS.scamp = [mergePlain([turned([[-.10, 0], [-.10, .026], [-.07, .024], [.06, .024], [.20, .050], [.31, .062], [.35, .052], [.365, 0]], 28, wood, .10, 7), ring(-.035, .027, .010), ring(-.012, .027, .010), ring(.012, .027, .010), ring(.20, .053, .009), lump(.03, .33, .02, .034), lump(-.01, .35, -.02, .030)]), .5];
  ARMS.brute = [mergePlain([turned([[-.16, 0], [-.16, .044], [-.12, .046], [-.08, .034], [.44, .034], [.47, .052], [.52, .056], [.52, 0]], 32, wood, .10, 8), ring(-.075, .038, .014), part(G.cyl(.043, .043, .15, 14), { p: [0, .03, 0], c: 0xa8413c }), ...cross(.03, -.044, .06, .006, rope), ring(.175, .038, .015), ring(.205, .038, .015),
    ...[-1, 1].map(s => { const g = G.sph(.115, 16, 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .05 * Math.sin(p.getX(i) * 40 + s) * Math.cos(p.getY(i) * 34) - .10 * Math.max(0, Math.abs(p.getX(i)) / .115 - .75); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return part(g, { p: [s * .088, .345, 0], s: [1, 1, .92], c: 0xa79caa }); }),
    ...[-.62, .62].map(a => part(G.tor(.128, .016, 7, 26), { p: [0, .345, 0], r: [0, Math.PI / 2, a], ord: 'ZYX', c: rope })), lump(-.10, .445, .02, .045), lump(-.055, .455, -.02, .036), lump(-.13, .425, -.03, .034)]), .68];
  ARMS.ogre = [mergePlain([turned([[-.15, 0], [-.15, .050], [-.11, .054], [-.07, .040], [.08, .042], [.22, .070], [.38, .104], [.52, .122], [.57, .112], [.575, 0]], 40, wood, .09, 10), part(G.cyl(.105, .105, .012, 22), { p: [0, .575, 0], c: 0xd59a80 }), ...[.03, .06, .085].map(r => part(G.tor(r, .004, 5, 22), { p: [0, .582, 0], r: [Math.PI / 2, 0, 0], c: 0xa8654e })), part(G.cyl(.049, .046, .16, 16), { p: [0, .02, 0], c: 0xe8c896 }), ring(-.055, .046, .013, 0xf0d6a8), ring(.095, .050, .013, 0xf0d6a8), ...cross(.02, -.049, .07, .007, 0xb4473c),
    ...Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU; return lump(Math.cos(a) * .082, .285 + Math.sin(a * 2) * .012, Math.sin(a) * .082, .036 + (i % 3) * .006, i % 2 ? moss : 0x9ab146); }), ...Array.from({ length: 8 }, (_, i) => lump(-.05 - Math.cos(i * 1.2) * .055, .56 - (i % 3) * .035, Math.sin(i * 1.9) * .085, .046, i % 2 ? moss : 0x9ab146)), ...toad(-.05, .60, .01, 1.5), ...toad(-.10, .57, -.05, 1.1), ...toad(-.09, .57, .06, .9), ...toad(.075, .31, -.05, 1)]).scale(.9, .9, .9), .78];
  const path = new T.CatmullRomCurve3([[0, -.36, 0], [.012, -.1, .006], [-.010, .15, -.004], [.02, .38, 0], [.075, .50, 0], [.055, .60, 0], [-.03, .61, 0], [-.055, .54, 0], [-.02, .50, 0]].map(p => V(...p)));
  ARMS.shaman = [mergePlain([part(new T.TubeGeometry(path, 40, .021, 8), { c: 0x8a5638 }), ring(0, .026, .010), ring(.022, .026, .010), ring(-.022, .026, .010), ring(.36, .026, .009), part(G.sph(.040, 14, 10), { p: [.008, .55, 0], c: 0x7dffe6, e: 1.6 }), ...[0, 1, 2].map(i => part(G.sph(.016, 8, 6), { p: [.03 + i * .006, .33 - i * .036, -.02], c: [0xe0563f, 0xf6b24a, 0x7dcfc0][i] })), lump(.05, .57, .01, .024), ...toad(.075, .49, 0, .7)]), .34];
}

const gobs = [];
const _a = V(), _b = V(), _d = V();
/* what a goblin wears and the shade of its skin; the last number is how much of the painted cloth is dyed */
const GOBWEAR = [[1, 1, 1, 0], [.16, .50, .52, .9], [.95, .58, .12, .9], [.52, .26, .62, .9], [.36, .50, .16, .9], [.92, .44, .52, .85]].map(c => new T.Vector4(...c)), GOBSKIN = [[1, 1, 1], [1.02, 1.12, .72], [.86, .98, 1.16], [1.22, .98, .84], [.92, 1.08, .90]].map(c => new T.Vector3(...c));
/* bends hip and knee so that the ankle lands on a point (in the figure's own space), knee to the front, sole at the given pitch */
const _hj = V(), _k1 = V(), _k2 = V(), _k3 = V(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion(), _qh = new T.Quaternion(), _eu = new T.Euler(0, 0, 0, 'YXZ');
function bendLeg(F, n, at, yaw, pitch, k) {
  const a = F.home['shin' + n], b = F.home['foot' + n], la = a.length(), lb = b.length(), hq = F.B.hips.quaternion, D = _k1.copy(at).sub(_hj.copy(F.home['leg' + n]).applyQuaternion(hq).add(F.B.hips.position)), d = clamp(D.length(), Math.abs(la - lb) + .02, (la + lb) * .995); D.normalize();
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)), side = n === 'R' ? .22 : -.22, pole = _k2.set(-Math.sin(yaw - side), 0, -Math.cos(yaw - side)); pole.addScaledVector(D, -pole.dot(D)).normalize();
  const knee = pole.multiplyScalar(h).addScaledVector(D, x); D.multiplyScalar(d).sub(knee).normalize(); _q1.setFromUnitVectors(_k3.copy(a).normalize(), knee.normalize()); _q2.setFromUnitVectors(_k3.copy(b).normalize(), D); _q3.setFromEuler(_eu.set(pitch, yaw, 0));
  _q3.premultiply(_qh.copy(_q2).invert()); _q2.premultiply(_qh.copy(_q1).invert()); _q1.premultiply(_qh.copy(hq).invert()); F.B['leg' + n].quaternion.slerp(_q1, k); F.B['shin' + n].quaternion.slerp(_q2, k); F.B['foot' + n].quaternion.slerp(_q3, k);
}
class Gob {
  constructor(type, x, z, o = {}) {
    const t = this.t = TYPES[type]; this.type = type; if (XMAS && type === 'ogre') this.who = o.who || XMAS.boss(G1.wave || 5); const w = o.wave || 1;
    this.elite = !!o.elite; const grow = 1 + Math.min(.75, .035 * (w - 1)) * rnd(.35, 1); this.size = t.size * (type === 'ogre' ? 1 + Math.min(.6, .035 * (w - 5)) : grow) * (this.elite ? 1.3 : 1);
    this.maxHp = this.hp = Math.round(t.hp * (1 + .13 * (w - 1) + .012 * (w - 1) ** 2) * (this.elite ? 2.1 : 1) * (this.size / t.size) ** .6); this.dmg = t.dmg * (1 + .06 * (w - 1)) * (this.elite ? 1.25 : 1); this.sp = t.sp * (1 + Math.min(.35, .018 * (w - 1))) * rnd(.92, 1.1) * (XMAS ? XMAS.pace(w) : 1);
    if (this.who === 'krampus') this.size *= 1.14; // the biggest of the three
    this.r = .24 * this.size * Math.sqrt(t.tw || 1); this.pos = V(x, W.height(x, z), z); this.vel = V(); this.yaw = rnd(TAU); this.state = 'emerge'; this.st = 0; this.age = 0; this.cd = rnd(.5, 2); this.ph = rnd(TAU); this.side = Math.random() < .5 ? -1 : 1; this.flash = 0; this.poison = 0; this.slow = 0; this.nerve = rnd(.2, 1); this.stuck = []; this.air = false; this.say = rnd(2, 7); this.mark = 0; this.phase = 0;
    const g = this.g = new T.Group(), G0 = GOBGEO[type], fk = this.fk = XMAS ? XMAS.figOf(this) : type, m = this.mat = FIG[fk] ? M.gobSkin(FIG[fk].map) : M.gobKey(); this.un = { uFlash: { value: 0 }, uTint: { value: new T.Color(0, 0, 0) }, uFrost: { value: 0 }, uCloth: { value: pick(GOBWEAR) }, uSkin: { value: pick(GOBSKIN) } };
    const obc = m.onBeforeCompile; m.onBeforeCompile = s => { obc(s); s.uniforms.uFlash = this.un.uFlash; s.uniforms.uTint = this.un.uTint; s.uniforms.uFrost = this.un.uFrost; s.uniforms.uCloth = this.un.uCloth; s.uniforms.uSkin = this.un.uSkin; };
    if (this.elite) this.un.uTint.value.setRGB(.55, .3, .04);
    const mk = (geo, x0, y0, z0, par) => { const q = new T.Mesh(geo, m); q.position.set(x0, y0, z0); q.castShadow = true; q.receiveShadow = true; par.add(q); return q; }, tw = t.tw || 1;
    if (FIG[type]) { for (const k of ['b', 'head', 'rA', 'lA', 'rL', 'lL']) this[k] = new T.Object3D(); this.fig = makeFigure(fk, m); this.fig.mesh.scale.setScalar(1.14); g.add(this.fig.mesh); this.grown(this.fig.B); if (ARMS[type]) { const [geo, lean] = ARMS[type], h = this.fig.rest.find(b => b.name === 'handR'), a = this.fig.rest.find(b => b.name === 'armR'), q = this.arm = new T.Mesh(geo, M.arm); q.castShadow = true; q.quaternion.setFromUnitVectors(a.dir, V(0, -1, 0)).invert().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2 * lean)); q.position.copy(h.dir).multiplyScalar(type === 'ogre' ? .075 : .05); if (this.fist = FIG[fk].fist) { q.position.copy(this.fist.at); q.quaternion.setFromUnitVectors(UP1, this.fist.axis); } this.fig.B.handR.add(q); } if (XMAS) XMAS.costume(this); } else { this.b = new T.Group(); g.add(this.b); this.body = mk(G0.body, 0, .26, 0, this.b); this.head = mk(G0.head, 0, tw > 1 ? .58 : .56, tw > 1 ? -.07 : 0, this.b); this.head.scale.setScalar(t.hs || 1); this.rA = mk(G0.rA, .19 * tw, .5, 0, this.b); this.lA = mk(G0.lA, -.19 * tw, .5, 0, this.b); this.rL = mk(G0.rL, .08 * tw, .27, 0, g); this.lL = mk(G0.lL, -.08 * tw, .27, 0, g); }
    g.scale.multiplyScalar(this.size); this.base = g.scale.clone(); this.gp = rnd(TAU); this.foot = 0; this.lv = V(); this.ly = this.yaw; this.beat = rnd(-.12, .12); this.lgR = this.lgL = this.ez = 0; // the springs: squash, lean forward, lean aside, head, twist, both arms, both legs, bend, height
    this.A = { sq: new Lag(210, 11), lx: new Lag(75, 8), lz: new Lag(75, 7), hx: new Lag(130, 8), hz: new Lag(110, 7), tw: new Lag(95, 9), ra: new Lag(330, 24), la: new Lag(300, 22), rl: new Lag(260, 22), ll: new Lag(260, 22), bx: new Lag(230, 20), by: new Lag(240, 20) };
    g.position.copy(this.pos); g.position.y -= this.size; scene.add(g); gobs.push(this);
    FX.dirt(this.pos, this.size); Snd.at('dig', this.pos);
  }
  /* no two goblins are built alike: a big or a small head, a pot belly or a string bean, long arms, short legs */
  grown(B) {
    const w = rnd(.86, 1.22), h = 2 - w + rnd(-.10, .06), hd = rnd(.88, 1.2), arm = rnd(.92, 1.16); B.chest.scale.set(w, h, w); for (const k of ['armR', 'armL']) B[k].scale.set(arm / w, arm / h, arm / w); B.head.scale.set(hd / w, hd * rnd(.94, 1.12) / h, hd / w);
    const hand = rnd(.95, 1.25); B.handR.scale.setScalar(hand); B.handL.scale.setScalar(hand); this.g.scale.y *= rnd(.94, 1.08);
  }
  set(s) { this.state = s; this.st = 0; }
  headAt(o) { const q = this.g; return o.set(Math.sin(this.yaw) * -.06, this.t.hy * this.size, Math.cos(this.yaw) * -.06).add(q.position); }
  bodyAt(o) { return o.copy(this.g.position).setY(this.g.position.y + .5 * this.size); }
  get alive() { return this.state !== 'dead'; }
  /* a blow: the body bends the way it was pushed, the head whips after it */
  jolt(dir, pow = 3) {
    const f = dir.x * -Math.sin(this.yaw) + dir.z * -Math.cos(this.yaw), q = dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw), k = Math.min(9, pow * 1.9) / Math.sqrt(this.size), A = this.A;
    A.lx.v -= f * k * .75; A.lz.v -= q * k * .75; A.hx.v -= f * k * 1.7; A.hz.v -= q * k * 1.5; A.tw.v += rnd(-1, 1) * k * .6; A.sq.v -= k * .32; A.ra.v += k * 2.2; A.la.v += k * 1.8; this.hurt = this.type === 'ogre' ? 0 : .2;
  }
  scare(t) { if (!this.alive || this.type === 'ogre' || this.state === 'stun' || this.state === 'charge' || this.state === 'fuse') return; this.fear = t; this.set('flee'); if (Math.random() < .7) Snd.at('yelp', this.pos, this.size); }
  update(dt) {
    this.age += dt; this.st += dt; this.flash = Math.max(0, this.flash - dt * 7); this.un.uFlash.value = this.flash * .8; const p = this.pos, st = this.st, s = this.state;
    const raid = XMAS && s !== 'dead' && XMAS.raids(this); if (raid) XMAS.vale.ahead(this) || _d.set(-p.x, 0, -p.z); else _d.set(P.pos.x - p.x, 0, P.pos.z - p.z); const far0 = _d.length() || .01, dist = raid ? XMAS.gap(p) : far0, dx = _d.x / far0, dz = _d.z / far0;
    if (XMAS) { this.un.uFrost.value = damp(this.un.uFrost.value, this.poison > 0 ? 1 : 0, 5, dt); XMAS.crust(this, dt); }
    if (this.poison > 0 && s !== 'dead') { this.poison -= dt; this.pt = (this.pt || 0) + dt; if (this.pt > .5) { this.pt = 0; hurtGob(this, this.pdmg, { type: 'dot' }); XMAS ? XMAS.chill(this) : FX.puff(this.bodyAt(_a), 0x39e08c, 3, .5); if (!this.alive) return; } this.slow = XMAS ? .55 : .38; } else this.slow = damp(this.slow, 0, 4, dt);
    let want = 0, mx = 0, mz = 0, face = Math.atan2(-dx, -dz); const T0 = this.type, canHit = G1.mode === 'play';
    const go = (x, z, sp) => { mx = x; mz = z; want = sp; };
    const toward = sp => { const w = dist > 7 ? Math.sin(this.age * 1.4 + this.ph) * .55 : 0, c = Math.cos(w), q = Math.sin(w); go(dx * c - dz * q, dx * q + dz * c, sp); };
    const run = dist > 26 ? 1.55 : 1, Q = MOVE[T0];
    const rest = () => { this.pause = rnd(...Q.wait); this.dash = rnd(...Q.dash); this.mood = Math.random() * 3 | 0; this.spot = null; };
    /* it picks a place around the beast, runs there, stops, looks, and picks another */
    const prowl = (lo, hi, swing, sp) => {
      if (this.pause > 0) return; if (!this.spot) { if (Math.random() < .3) this.side *= -1; const a = Math.atan2(-dz, -dx) + this.side * rnd(...swing), r = rnd(lo, hi); this.spot = { x: P.pos.x + Math.cos(a) * r, z: P.pos.z + Math.sin(a) * r, t: 2.2 }; }
      const o = this.spot, x = o.x - p.x, z = o.z - p.z, l = Math.hypot(x, z) || 1; o.t -= dt; if (l < .5 + this.r || o.t < 0) return rest(); go(x / l, z / l, Math.min(sp, .8 + l * 3.2));
    };
    this.pause = Math.max(0, (this.pause || 0) - dt);
    if (!canHit && s !== 'dead' && s !== 'emerge' && G1.mode === 'over' && G1.overT < 3 + this.beat * 2) { if (dist < 3) go(-dx, -dz, this.sp * .3); } // they stare first, then they understand
    else if (!canHit && s !== 'dead' && s !== 'emerge') { // the goblins have won: ring around the beast and dance
      if (this.seat === undefined) this.seat = Math.random(); const a = Math.PI / 2 - (P.camA || 0) + 1 + sat(this.seat + Math.sin(this.age * .5 + this.beat * 9) * .1) * (TAU - 2), r = 3.2 + (this.r * 2) + this.seat * .9 /* they leave a gap where the camera stands */, tx = P.pos.x + Math.cos(a) * r - p.x, tz = P.pos.z + Math.sin(a) * r - p.z, l = Math.hypot(tx, tz) || 1; go(tx / l, tz / l, Math.min(this.sp, l * 2)); if (l < 2 && !this.air && Math.random() < dt * 1.5) { this.vel.y = 3.4; this.air = true; }
    } else switch (s) {
      case 'emerge': if (st > .75) this.set(T0 === 'thief' ? 'dodge' : 'seek'); break;
      case 'seek': {
        this.cd -= dt; if (T0 === 'thief') { this.set('dodge'); break; } if (raid) { XMAS.seek(this, dist, go, toward, dt); break; }
        const far = sp => { this.spot = null; if (this.pause > 0) return; this.dash = (this.dash === undefined ? rnd(...Q.dash) : this.dash) - dt; if (this.dash < 0 && dist < 24) return rest(); toward(sp); }; // on the way in it stops now and then to look and listen
        if (T0 === 'scamp') { const tok = attackers() < 2 + Math.floor(G1.wave / 3), ready = tok && this.cd <= 0; if (dist < 3.9 && ready) this.set('wind'); else if (ready && dist < 9) { this.spot = null; toward(this.sp * 1.1); } else if (dist < 7) prowl(4.2, 6.2, [.5, 1.3], this.sp); else far(this.sp * run * 1.12); }
        else if (T0 === 'slinger' || T0 === 'shaman') { const lo = T0 === 'slinger' ? 9 : 13, hi = T0 === 'slinger' ? 19 : 21; if (dist > hi) far(this.sp * run * 1.1); else if (dist < lo || (this.away && dist < lo + 2.5)) { this.away = true; this.spot = null; go(-dx - dz * this.side * .5, -dz + dx * this.side * .5, this.sp * 1.15); } else { this.away = false; if (this.cd <= 0 && (T0 === 'shaman' || sees(this))) { if (this.vel.length() < .8) this.set('cast'); } else prowl(lo + 2, hi - 3, [.18, .45], this.sp * (T0 === 'shaman' ? .7 : .85)); } }
        else if (T0 === 'bomber') { toward(this.sp * run); if (dist > 5 && this.spd > 3 && Math.random() < dt * .3) { this.spd *= .25; this.A.lx.v -= 7; this.A.hx.v -= 5; FX.puff(_a.copy(p), 0xb9a878, 3, .8); } /* top-heavy: it trips over its own feet */ if (dist < 2.7) { this.set('fuse'); Snd.at('fuse', p); } }
        else if (T0 === 'brute') { if (dist < 2.6 && this.cd <= 0) this.set('wind'); else if (dist > 5 && dist < 15 && this.cd <= 0) this.set('aim'); else if (dist > 9) far(this.sp * run * 1.08); else if (dist > 2.1) toward(this.sp * run); }
        else if (T0 === 'ogre') { if (this.phase < 2 && this.hp < this.maxHp * (this.phase ? .33 : .66)) { this.phase++; this.set('call'); } else if (dist < 6.5 && this.cd <= 0) this.set('slam'); else if (dist > 11 && this.cd <= 0 && sees(this)) this.set('hurl'); else if (dist > 3) toward(this.sp * run); }
        break;
      }
      case 'wind': { want = 0; if (raid) { XMAS.bash(this, st); break; } if (st < .05) this.late = unseen(this) ? .3 : 0; /* more warning from behind */ const L = (T0 === 'brute' ? .55 : .42) + (this.late || 0); if (!this.said) { this.said = 1; Snd.at('snarl', p, this.size); } if (st > L) { this.said = 0; if (T0 === 'brute') { if (dist < 3.4) hurtPlayer(this.dmg, p, 7, this); FX.ring(p, 2.4, 0xe8c894, .3); Snd.at('thud', p); this.cd = 1.4; this.set('rest'); } else { const h = clamp(P.pos.y - p.y, -1, 2.6), tt = clamp(dist / 9.5, .28, .5); this.vel.set(dx * Math.min(dist / tt, 11), h / tt + 9 * tt, dz * Math.min(dist / tt, 11)); this.air = true; this.bit = false; this.set('leap'); } } break; }
      case 'leap': if (!this.bit && dist < .85 + this.r && Math.abs(p.y - P.pos.y - .5) < 1.5) { this.bit = true; hurtPlayer(this.dmg, p, 3, this); this.vel.x *= -.35; this.vel.z *= -.35; } if (!this.air && st > .1) { this.cd = rnd(1.1, 2.4); this.set(!this.bit && Math.random() < .55 ? 'sprawl' : 'rest'); } break;
      case 'sprawl': if (st < .4 && Math.random() < dt * 30) FX.puff(_a.copy(p), 0x9a8a5c, 1, .7); face = this.yaw; if (st > 1.15) this.set('seek'); break; // it missed and slides on its belly
      case 'rest': if (T0 === 'scamp') go(-dx * .8 - dz * this.side, -dz * .8 + dx * this.side, this.sp * .55); if (st > (T0 === 'ogre' ? 1.1 : .7)) this.set('seek'); break;
      case 'cast': {
        const heal = T0 === 'shaman' && gobs.some(o => o !== this && o.alive && o.hp < o.maxHp * .75 && o.pos.distanceTo(p) < 13); if (st < .05) this.late = XMAS && !raid && unseen(this) ? .35 : 0; if (st > .75 + (this.late || 0) && !this.done) {
          this.done = 1; if (T0 === 'slinger') { throwShot('stone', this.headAt(_a), this.dmg, .9 + G1.wave * .02, this); Snd.at('sling', p); } else if (heal) { for (const o of gobs) if (o.alive && o !== this && o.pos.distanceTo(p) < 13) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .35); FX.puff(o.bodyAt(_b), 0x62ffe2, 10, 1.2); o.mark = 2; } FX.ring(p, 13, 0x62ffe2, .8); Snd.at('heal', p); } else { for (let i = 0; i < (G1.wave > 11 ? 2 : 1); i++) throwShot('wisp', this.headAt(_a).setY(_a.y + .5 + i * .6), this.dmg, 1, this); Snd.at('wisp', p); }
        } if (st > 1.15 + (this.late || 0)) { this.done = 0; this.cd = T0 === 'slinger' ? rnd(1.7, 3.1) : rnd(3.4, 5); this.side = Math.random() < .5 ? -1 : 1; this.set('seek'); } break;
      }
      case 'fuse': this.flash = Math.max(this.flash, .5 + .5 * Math.sin(st * 45)); if (st > .62) { this.hp = 0; blast(this.bodyAt(_a).clone(), 4, this.dmg, 'goblin'); this.gone(false); return; } break;
      case 'aim': face = Math.atan2(-dx, -dz); if (st < .1 && !this.said) { this.said = 1; Snd.at('snarl', p, this.size); } if (st > .85) { this.said = 0; this.cx = dx; this.cz = dz; this.bit = false; this.set('charge'); } break;
      case 'charge': go(this.cx, this.cz, 11.5); face = Math.atan2(-this.cx, -this.cz); if (Math.random() < dt * 30) FX.puff(_a.copy(p), 0x8a7452, 1, 1); if (!this.bit && dist < 1 + this.r * 1.5 && Math.abs(p.y - P.pos.y) < 1.7) { this.bit = true; hurtPlayer(this.dmg * 1.25, p, 12, this); } if (this.bump) { Snd.at('crash', p); if (this.into) struck(this.into, this.cx, this.cz, 14); G1.shake = Math.max(G1.shake, .35 * sat(1.4 - dist / 30)); FX.leaves(p, 22); this.set('stun'); say(this, 'Stunned'); } else if (st > 1.45) { this.cd = rnd(1.6, 3); this.set('rest'); } break;
      case 'stun': if (Math.random() < dt * 7) FX.puff(this.headAt(_a).setY(_a.y + .3), 0xffe08a, 1, .4); if (st > 2.6) { this.cd = 1; this.set('seek'); } break;
      case 'flee': { const e = this.ph * 6 + this.age * 2.3, j = Math.sin(e) * .7; go(-dx - dz * j, -dz + dx * j, this.sp * 1.3); face = null; if (st > this.fear || dist > 38) { this.cd = rnd(.3, 1); this.set('seek'); } break; }
      case 'dodge': { // the sneak: circles just out of reach, then digs away
        const j = Math.sin(this.age * 1.1 + this.ph) * 1.1 + this.side * .55; if (dist < 17) go(-dx - dz * j, -dz + dx * j, this.sp * (dist < 9 ? 1.12 : 1)); else if (dist > 26) go(dx, dz, this.sp * .9); else if (Math.sin(this.age * .9 + this.ph) > .45) { want = 0; } else go(-dz * this.side, dx * this.side, this.sp * .8); if (want) face = null; if (Math.random() < dt * .3) this.side *= -1; if (this.age > 34) this.set('dig'); break;
      }
      case 'dig': if (Math.random() < dt * 20) FX.dirt(p, .6); if (st > 1.6) { say(this, 'Got away'); this.gone(true); return; } break;
      case 'slam': if (!this.said) { this.said = 1; Snd.at('growl', p, this.size); } if (st > .95 && !this.done) { this.done = 1; FX.wave(p.clone().addScaledVector(_d.set(dx, 0, dz), 1.4), this.dmg, this); shockProps(p, 5, 13); Snd.at('slam', p); G1.shake = Math.max(G1.shake, .8 * sat(1.3 - dist / 25)); if (dist < (this.who === 'krampus' ? 3.8 : 3.3)) raid ? XMAS.harm(this.dmg * 2.2, _a.set(p.x + dx * 2, p.y + 1.5, p.z + dz * 2)) : hurtPlayer(this.dmg, p, 9, this); } if (st > 1.5) { this.said = this.done = 0; this.cd = rnd(1.4, 2.4) - Math.min(.7, G1.wave * .03); this.set('rest'); } break;
      case 'hurl': if (st > .9 && !this.done) { this.done = 1; throwShot('boulder', this.load ? _a.copy(this.load.position) : this.headAt(_a).setY(_a.y + .6), this.dmg * .85, 1, this); Snd.at('growl', p, this.size); } if (st > 1.4) { this.done = 0; this.cd = rnd(1.6, 2.8); this.set('seek'); } break;
      case 'call': if (!this.done) { this.done = 1; Snd.at('horn', p); say(this, 'Calls for help'); for (let i = 0; i < 4 + Math.floor(G1.wave / 5); i++) { const a = rnd(TAU); G1.extra.push({ type: pick(G1.wave > 9 ? ['scamp', 'slinger', 'bomber'] : ['scamp', 'scamp', 'slinger']), x: p.x + Math.cos(a) * rnd(3, 7), z: p.z + Math.sin(a) * rnd(3, 7) }); } } if (st > 1.6) { this.done = 0; this.set('seek'); } break;
      case 'dead': return this.fall(dt);
    }
    /* steering: slide around trunks and keep a little space from each other */
    const V1 = this.vel; this.bump = false;
    if (want) {
      let ax = 0, az = 0; const look = 1.4 + this.r; if (s !== 'charge') W.near(p.x, p.z, look + 1, o => { if (o.top <= p.y + .5) return; const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz), g = d - berth(o, ox, oz, p.y) - this.r; if (g < look && (ox * mx + oz * mz) < 0) { const k = 1 - Math.max(g, 0) / look, sg = (ox * mz - oz * mx) > 0 ? 1 : -1; ax += (-oz * sg + ox * .4) / d * k; az += (ox * sg + oz * .4) / d * k; } });
      for (const o of gobs) if (o !== this && o.alive) { const ox = p.x - o.pos.x, oz = p.z - o.pos.z, d = Math.hypot(ox, oz), m = (this.r + o.r) * 1.7; if (d < m && d > .001) { ax += ox / d * (1 - d / m) * .9; az += oz / d * (1 - d / m) * .9; } }
      const rr = Math.hypot(p.x, p.z); const lim = XMAS ? 68 : 90; if (rr > lim) { ax -= p.x / rr * (rr - lim) * .3; az -= p.z / rr * (rr - lim) * .3; }
      /* going nowhere: it tries round one side, then round the other */
      if (s !== 'charge' && !this.thrown) { this.jamT = (this.jamT || 0) + dt; if (this.jamT > .7) { const gone = this.jamAt ? Math.hypot(p.x - this.jamAt[0], p.z - this.jamAt[1]) : 9; if (gone < want * .7 * .28 && want > 1.2) { this.way = -(this.way || this.side); this.round = Math.min(2.6, (this.lastRound || .8) * 1.5); this.lastRound = this.round; } else if (gone > want * .4) this.lastRound = 0; this.jamT = 0; this.jamAt = [p.x, p.z]; } if (this.round > 0) { this.round -= dt; const c = Math.cos(1.45), q = Math.sin(1.45) * this.way, x = mx * c - mz * q; mz = mx * q + mz * c; mx = x; } }
      mx += ax * 1.3; mz += az * 1.3; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    }
    this.hurt = Math.max(0, (this.hurt || 0) - dt); const wade = this.swim ? .5 : W.inWater(p.x, p.z, p.y) ? .62 : 1, sp = want * (1 - this.slow) * wade * (this.hurt > 0 ? .3 : 1); if (!this.air) {
      if (s === 'charge' || s === 'sprawl') { const k = s === 'charge' ? 12 : 2.6; V1.x = damp(V1.x, mx * sp, k, dt); V1.z = damp(V1.z, mz * sp, k, dt); this.spd = Math.hypot(V1.x, V1.z); this.hd = this.yaw; }
      else { // it runs the way it faces: it has to turn, slows down for a sharp bend, takes time to speed up and to brake
        if (this.hd === undefined || (this.spd || 0) < .25) { this.hd = this.yaw; this.spd = this.spd || 0; } const off = sp > .05 ? angDiff(this.hd, Math.atan2(-mx, -mz)) : 0, ab = Math.abs(off); this.hd += clamp(off, -Q.turn * dt, Q.turn * dt);
        const aim = sp * (ab > .5 ? Math.max(.12, Math.cos(Math.min(ab, 1.57))) : 1) * (1 + .22 * GAIT[T0].heavy * Math.cos(2 * (this.gp - Math.PI * (this.duty || .6)))), d = aim - this.spd; this.spd += clamp(d, -Q.stop * dt, Q.go * dt);
        if (d < -2.5 && this.spd > 3 && Math.random() < dt * 40) FX.puff(_a.copy(p), 0xb9a878, 1, .7); // it skids
        V1.x = damp(V1.x, -Math.sin(this.hd) * this.spd, 16, dt); V1.z = damp(V1.z, -Math.cos(this.hd) * this.spd, 16, dt); if (sp > .6 || this.spd > 1.2) face = this.hd;
      } }
    p.x += V1.x * dt; p.z += V1.z * dt;
    W.near(p.x, p.z, this.r + .2, o => { if (o.top <= p.y + .5) return; const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz) || .01, m = berth(o, ox, oz, p.y) + this.r * .8; if (d < m) { p.x = o.x + ox / d * m; p.z = o.z + oz / d * m; if ((ox * V1.x + oz * V1.z) < 0 && (!o.thin || (s === 'charge' && !o.goods && !o.lamp))) { this.bump = true; this.into = o; } } });
    const gy = footing(this); if (this.air) { V1.y -= 18 * dt; p.y += V1.y * dt; if (p.y <= gy && V1.y < 0) { const hit = -V1.y; this.A.sq.v -= Math.min(6, hit * .55); this.A.hx.v -= hit * .5; if (hit > 5) for (let i = 0; i < 4; i++) FX.puff(_a.copy(p), 0xb9a878, 1, .9); p.y = gy; V1.y = 0; this.air = false; } } else if (gy < p.y - .7) { this.air = true; V1.y = 0; } else p.y = damp(p.y, gy, 18, dt);
    if (W.on && W.on.pad && !this.air && this.type !== 'ogre') { V1.y = 11; this.air = true; W.on.pad.t = 0; Snd.at('boing', p); }
    if (face === null) face = Math.hypot(V1.x, V1.z) > .3 ? Math.atan2(-V1.x, -V1.z) : this.yaw; this.yaw += clamp(angDiff(this.yaw, face) * (1 - Math.exp(-14 * dt)), -Q.turn * 1.5 * dt, Q.turn * 1.5 * dt);
    { const l = (s === 'seek' || s === 'rest' || s === 'dodge') && dist < 20 ? angDiff(this.yaw, Math.atan2(-dx, -dz)) : 0; this.look = damp(this.look || 0, Math.abs(l) > 2.2 ? 0 : clamp(l, -1.05, 1.05), 8, dt); } // the eyes stay on the beast while the legs go elsewhere
    this.say -= dt; if (this.say < 0) { this.say = rnd(4, 11); if (dist < 30) Snd.at(Math.random() < .5 ? 'chatter' : 'giggle', p, this.size); }
    this.anim(dt, Math.hypot(V1.x, V1.z), dist); this.mark = Math.max(0, this.mark - dt);
  }
  anim(dt, sp, dist) {
    const s = this.state, st = this.st, g = this.g, A = this.A, G = GAIT[this.type], S = this.size, big = (this.t.tw || 1) > 1, B = this.b, t = this.age, inv = 1 / Math.max(dt, .004), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    this.ph += dt * (2.2 + sp * 2.3 / Math.sqrt(S)); const run = sat(sp / (3.4 * S)), w = sat(sp / 1.6) * (this.air || s === 'sprawl' ? 0 : 1);
    this.walk(dt, !(this.air || this.swim || s === 'leap' || s === 'sprawl' || s === 'emerge' || s === 'dig'));
    const [fR, fL] = this.feet, sw = clamp((fR.f - fL.f) / (1.2 * this.leg), -1, 1) * w, beat = this.gp - Math.PI * this.duty; // the arms answer the legs; beat is 0 when a foot is right under the body
    /* it leans into speeding up, sits back to brake, and tips into a bend */
    const ax = (this.vel.x - this.lv.x) * inv, az = (this.vel.z - this.lv.z) * inv; this.lv.copy(this.vel); const af = clamp(ax * fx + az * fz, -26, 26), as = clamp(ax * -fz + az * fx, -26, 26), turn = clamp(angDiff(this.ly, this.yaw) * inv, -7, 7); this.ly = this.yaw; const free = this.air ? 0 : 1;
    const lx = A.lx.step(dt, (-af * .016 - G.lean * run) * free), lz = A.lz.step(dt, (-as * .011 + turn * run * .035) * free), tw = A.tw.step(dt, turn * .05);
    let ra = 0, la = 0, rl = 0, ll = 0, bx = 0, bz = 0, by = 0, hx = 0, hy = 0, hz = 0, rz = .2, lz2 = -.2, sq = 0, gait = 1, down = 0, rise = 0, ty = 0;
    switch (s) {
      case 'emerge': { const k = sat(st / .75); rise = -1.1 * (1 - smooth(0, .42, st)) + .22 * Math.sin(Math.PI * sat((st - .26) / .44)); ra = la = 2.8 - 2 * smooth(.45, .75, st); rl = .5 * (1 - k); sq = st < .55 ? .06 : 0; break; }
      case 'wind': { const k = smooth(0, .24, st); if (big) { ra = 3 * k - 3.4 * smooth(.40, .5, st); la = .4 * k; bx = .30 * k - .85 * smooth(.40, .5, st); ty = .5 * k; } else { ra = la = -1.25 * k; bx = -.42 * k; hx = .55 * k; by = -.10 * k; sq = -.16 * k; bz = Math.sin(st * 34) * .07 * k; } gait = .2; break; } // it crouches and wriggles before the jump
      case 'leap': { const f = this.vel.y < 0 ? sat(-this.vel.y / 6) : 0; ra = la = 2.7 - f * .9; bx = -.85 + f * .65; hx = .4; rl = lerp(-1.0, 1.1, f); ll = lerp(-.7, .8, f); sq = .16 * (1 - f); gait = 0; break; }
      case 'sprawl': { const k = smooth(0, .12, st) * (1 - smooth(.78, 1.1, st)); down = k; ra = la = 2.9 * k; hx = .55 * k; rl = .15 * Math.sin(st * 20) * k; ll = -rl; gait = 0; if (st > .8) hz = Math.sin(st * 34) * .3; break; }
      case 'rest': if (big) { by = -.05; hx = -.25; } break;
      case 'cast': if (this.type === 'slinger') { const k = smooth(0, .15, st), u = smooth(.70, .80, st); ra = 2.7 * k * (1 - u) - .5 * u * (1 - smooth(.95, 1.15, st)); rz = .2 + Math.sin(st * 27) * .55 * k * (1 - u); la = 1.3 * k * (1 - u); ty = .55 * k - 1.2 * u * (1 - smooth(.9, 1.15, st)); bx = .16 * k - .45 * u * (1 - smooth(.9, 1.15, st)); ll = .5 * k * (1 - u); sq = .05 * k * (1 - u) - .08 * u; } // the sling whirls overhead, then the whole body follows the stone
        else { const k = smooth(0, .55, st), u = smooth(.72, .84, st); ra = la = 2.9 * k - 1.5 * u; bx = .22 * k - .42 * u; rise = .16 * Math.sin(Math.PI * sat((st - .55) / .3)); sq = .10 * k - .22 * u * (1 - smooth(.9, 1.1, st)); hx = .25 * k; } gait = .4; break;
      case 'hurl': { const c = smooth(0, .22, st) * (1 - smooth(.36, .62, st)), k = smooth(.36, .68, st), h = smooth(.70, .86, st), u = smooth(.86, .97, st), o = smooth(1.12, 1.4, st); bx = -.75 * c + .22 * k + .16 * h - 1.05 * u + .67 * o; ra = la = .7 * c + 2.7 * k + .35 * h - 2.0 * u - 1.05 * o; hx = .25 * c - .1 * k + .25 * u * (1 - o); by = -.10 * c; sq = -.10 * c + .08 * k - .05 * h - .10 * u * (1 - o); gait = 0; break; } // stoops for the stone, heaves it up, sinks back under it, throws
      case 'slam': { // sinks, rears up with both arms wide overhead, leans back a last bit, and comes down with all its weight, eyes on the beast
        const c = smooth(0, .12, st) * (1 - smooth(.14, .34, st)), at = d => smooth(.12 + d, .46 + d, st), k = at(0), h = smooth(.52, .84, st), u = smooth(.84, .95, st), o = smooth(1.15, 1.5, st), air = k * (1 - u), arm = q => -.45 * c + 2.6 * q + .55 * h - 2.25 * u * (1 - o) - 3.15 * o; ra = arm(k); la = arm(at(.06)); bx = -.30 * c + .24 * k + .20 * h - 1.28 * u * (1 - o) - .44 * o; ty = this.side * (.16 * air + .10 * h * (1 - u)); bz = Math.sin(st * 36) * .022 * h * (1 - u);
        by = -.06 * c + .05 * air - .10 * u * (1 - o); sq = -.10 * c + .12 * air - .19 * u * (1 - o); hx = .20 * c - .16 * k + .52 * u * (1 - o) + .16 * o; gait = 0; break; }
      case 'aim': bx = -.40; ra = la = -.95; hx = .35; rl = Math.sin(st * 15) * .65; by = -.05; bz = Math.sin(st * 41) * .025; gait = 0; if (Math.random() < dt * 14) FX.puff(_a.copy(this.pos), 0x8a7452, 1, .8); break; // paws the ground
      case 'charge': bx = -.62; ra = la = -1.15; hx = .30; gait = .55; break;
      case 'stun': { const k = Math.exp(-st * .55); bz = Math.sin(st * 5.2) * .30 * k; bx = Math.cos(st * 5.2) * .22 * k + .10; hx = Math.cos(st * 6.3) * .35; hz = Math.sin(st * 6.3) * .35; ra = .25 + Math.sin(st * 5) * .25; la = .25 - Math.sin(st * 5) * .25; by = -.05; break; }
      case 'flee': ra = 2.7 + Math.sin(t * 19) * .55; la = 2.7 + Math.cos(t * 17) * .55; hx = .15; hy = Math.sin(t * 3.1 + this.ph * .1) > .2 ? 1.0 * this.side : 0; gait = .15; break; // looks back over its shoulder
      case 'call': { const k = smooth(0, .3, st) * (1 - smooth(1.3, 1.6, st)), b = st * 11; ra = (2.55 + .5 * Math.sin(b)) * k; la = (2.55 + .5 * Math.sin(b - 1)) * k; hx = .34 * k; hz = .16 * Math.sin(b * .5) * k; bx = .10 * k; bz = .06 * Math.sin(b * .5) * k; sq = .06 * Math.sin(b) * k; gait = 0; break; } // shakes both arms at the sky
      case 'dig': ra = Math.sin(st * 26) * .9 + .9; la = Math.cos(st * 26) * .9 + .9; bx = -.8; rise = -1.1 * smooth(.2, 1.6, st); gait = 0; break;
      case 'fuse': ra = la = 2.9; hx = .2; sq = .10 * Math.sin(st * 38) + st * .22; bz = Math.sin(st * 47) * .08; gait = .3; break;
      default: if (G1.mode === 'over' && G1.overT > 3 + this.beat * 2) { const b = (U.uTime.value + this.beat) * 7.4, h = Math.abs(Math.sin(b)); rise = h * .16 / Math.sqrt(S); sq = (h - .5) * .20; ra = 2.5 + Math.sin(b) * .6; la = 2.5 - Math.sin(b) * .6; bz = Math.sin(b) * .20; ty = Math.sin(b * .5) * .5; rl = Math.max(0, Math.sin(b)) * .7; ll = Math.max(0, -Math.sin(b)) * .7; hz = Math.sin(b) * .2; gait = .4; } // the dance: all on one beat
        else if (G1.mode === 'over') { hx = -.1; hz = .35 * this.side * smooth(.3, .8, G1.overT); }
        else { const k = 1 - w, a = t * 1.3 + this.side + this.beat * 20; bz = Math.sin(a) * .055 * k; by = -.02 * k * Math.abs(Math.sin(a)); hz = Math.sin(a * .7) * .10 * k; if (Math.sin(a * .43) > .93) { ra = 1.5 * k; hx = -.15 * k; } } // waiting: from one foot to the other, now and then a look at the club
        if (G1.mode !== 'over' && this.pause > 0 && s === 'seek') { const k = 1 - w, a = t * 9; if (this.mood === 0) { by = .05 * k; sq = .09 * k; hy = Math.sin(t * 5) * .7 * k; hx = .2 * k; } /* on its toes, looking round */ else if (this.mood === 1 && !big) { ra = (2.3 + Math.sin(a * 1.7) * .5) * k; bz = Math.sin(a) * .14 * k; sq = Math.sin(a * 2) * .07 * k; hx = .25 * k; } /* shakes its fist */ else { bx = -.32 * k; sq = -.10 * k; ra = la = -.5 * k; hx = .4 * k; } } // ducks, ready to dart
        if (G1.mode !== 'over' && this.type === 'thief') { ra = la = .75; } else if (G1.mode !== 'over' && this.type === 'shaman') ra = .5;
    }
    if (this.swim && !this.air && s !== 'cast') { const a = t * 9 + this.ph; bx -= .55; hx += .6; ra = 1.5 + Math.sin(a) * .8; la = 1.5 - Math.sin(a) * .8; rl = Math.sin(a) * .5; ll = -rl; } // it can't swim well, but it can swim
    if (this.air && s === 'seek') { ra = la = 2.2; rl = .5; ll = -.4; }
    const arm = G.arm * gait, hop = lerp(Math.abs(Math.cos(beat)), Math.abs(Math.sin(beat)), run), kr = A.ra.step(dt, ra), kl = A.la.step(dt, la);
    this.rA.rotation.set(kr - sw * arm, 0, rz); this.lA.rotation.set(kl + sw * arm, 0, lz2); this.rL.rotation.x = A.rl.step(dt, rl) + sw * .95; this.lL.rotation.x = A.ll.step(dt, ll) - sw * .95;
    B.position.y = hop * G.bob * w * (1 + run) + Math.sin(t * 3) * .004 + A.by.step(dt, by); B.rotation.set(A.bx.step(dt, bx) + lx, tw + ty, bz + lz - Math.sin(this.gp) * G.roll * w * (1 - .4 * run));
    this.head.rotation.set(A.hx.step(dt, hx - lx * .7) + Math.sin(t * 2.1 + this.ph * .1) * .05 + (big ? .12 : 0), clamp(turn * .09, -.5, .5) + hy + (this.look || 0) + Math.sin(t * .8 + this.side) * .25 * (dist > 8 && w < .3 ? 1 : 0), A.hz.step(dt, hz) - (lz + bz) * .5);
    g.position.copy(this.pos); g.position.y += rise * S; const dn = A.dn = damp(A.dn || 0, down, 16, dt); g.rotation.set(-1.42 * dn, this.yaw, 0, 'YXZ'); g.position.y += .13 * S * dn; if (s === 'leap') { g.rotation.x = clamp(-this.vel.y * -.05 - .12, -.5, .4); }
    const q = 1 + clamp(A.sq.step(dt, sq) + (this.air ? clamp(this.vel.y * .010, -.06, .09) : 0), -.34, .30), qq = 1 / Math.sqrt(q); g.scale.set(this.base.x * qq, this.base.y * q, this.base.z * qq);
    if (this.fig) { const F = FIG[this.fk]; this.fig.mesh.geometry = dist > 5 * Math.sqrt(S) ? F.far : F.g; }
    this.fdt = dt; if (this.fig) { this.figPose(w, sw, 0, Math.max(0, rise) * S); if (this.type === 'ogre') this.lug(); } else [this.rL, this.lL].forEach((q2, i) => { // a stiff leg points at its foot
      const o = this.footAt(i, _a, Math.max(0, rise) * S, 1), k = this.pl, fx2 = clamp(-o.z / .27, -.8, .8), sx = clamp((o.x - q2.position.x) / .27, -.4, .4), a = Math.asin(fx2); q2.rotation.x = lerp(q2.rotation.x, a, k); q2.rotation.z = Math.asin(sx) * k; q2.position.y = lerp(.27, .27 * Math.cos(a) + clamp(o.y, -.1, .2), k);
    });
  }
  /* Steps: a foot on the ground stays exactly where it was put, whichever way the body goes. It lifts when its turn comes and lands
     ahead of where the body will be, so walking backwards, sideways and turning on the spot all get their own steps. */
  walk(dt, on) {
    const p = this.pos, S = this.size, G = GAIT[this.type], F = this.fig, q = Math.sqrt(S);
    if (!this.feet) { const at = n => { let x = 0, z = 0; for (const b of ['hips', 'leg', 'shin', 'foot']) { const h = F.home[b === 'hips' ? b : b + n]; x += h.x; z += h.z; } return [x * 1.14 * this.base.x * .86, z * 1.14 * this.base.z]; }, tw = this.t.tw || 1; this.leg = (F ? (F.home.footR.length() + F.home.shinR.length()) * 1.14 : .27) * this.base.y;
      this.feet = ['R', 'L'].map((n, i) => { const [x, z] = F ? at(n) : [(i ? -.08 : .08) * tw * S, 0]; return { hx: x, hz: z, x: p.x, z: p.z, y: p.y, k: -1, f: 0 }; }); this.lp = p.clone(); this.mv = V(); this.pl = 0; this.hip = 0; this.duty = .6; this.drop = 0; }
    const mv = this.mv, k = 1 - Math.exp(-22 * dt), i = 1 / Math.max(dt, .004), jump = Math.hypot(p.x - this.lp.x, p.z - this.lp.z) > 1.5; if (!jump) { mv.x += ((p.x - this.lp.x) * i - mv.x) * k; mv.z += ((p.z - this.lp.z) * i - mv.z) * k; } this.lp.copy(p); // how it really moves, pushed and blocked included
    const v = Math.hypot(mv.x, mv.z), go = v > .3, reach = this.leg * 1.9 * G.step, T1 = go ? clamp(reach / (v * .62), .33 * q, .62 * q) : .44 * q, was = this.pl; this.pl = damp(was, on ? 1 : 0, on ? 16 : 24, dt); this.duty = damp(this.duty, go ? clamp(reach / (v * T1), .13, .62) : .6, 14, dt); const D = this.duty;
    let turn = go ? angDiff(this.yaw, Math.atan2(-mv.x, -mv.z)) : 0; if (Math.abs(turn) > 1.75) turn -= Math.sign(turn) * Math.PI; this.hip = damp(this.hip, clamp(turn * .6, -.75, .75), 9, dt); // the hips turn towards the way it goes, forwards or backwards
    const a = this.yaw + this.hip, c = Math.cos(a), n = Math.sin(a), far = f => Math.hypot(f.x - f.wx, f.z - f.wz); for (const f of this.feet) { f.wx = p.x + f.hx * c + f.hz * n; f.wz = p.z - f.hx * n + f.hz * c; }
    if (!on || jump) { for (const f of this.feet) { f.x = f.wx; f.z = f.wz; f.y = p.y; f.k = -1; f.f = 0; } return; }
    if (go || this.feet.some(f => f.k >= 0 || far(f) > .28 * this.leg)) this.gp += dt * TAU / T1;
    this.feet.forEach((f, j) => {
      const u = (this.gp / TAU + j * .5) % 1;
      if (u >= D && (f.k >= 0 || go || far(f) > .1 * this.leg)) {
        if (f.k < 0) { f.k = 0; f.x0 = f.x; f.z0 = f.z; f.y0 = f.y; } f.k = Math.max(f.k, (u - D) / (1 - D)); const t = go ? (1 - u) * T1 + D * T1 * .5 : 0, x = f.wx + mv.x * t, z = f.wz + mv.z * t, e = f.k * f.k * (3 - 2 * f.k);
        f.x = lerp(f.x0, x, e); f.z = lerp(f.z0, z, e); f.y = lerp(f.y0, W.ground(x, z, p.y), e) + Math.sin(Math.PI * f.k) * this.leg * (.20 + .26 * sat(v / (3.4 * S)));
      } else if (f.k >= 0) { f.k = -1; f.y = W.ground(f.x, f.z, p.y); this.stomp(v); }
      const m = far(f), lim = this.leg * 1.02; if (f.k < 0 && m > lim) { f.x = f.wx + (f.x - f.wx) * lim / m; f.z = f.wz + (f.z - f.wz) * lim / m; f.y = W.ground(f.x, f.z, p.y); } // knocked away: the foot is dragged along
      f.f = -(f.x - f.wx) * Math.sin(this.yaw) - (f.z - f.wz) * Math.cos(this.yaw);
    });
  }
  stomp(v) {
    const S = this.size, G = GAIT[this.type], A = this.A; if (G.heavy && v > .8) { A.sq.v -= G.heavy * 1.5; A.hx.v -= G.heavy * 1.2; FX.puff(_a.copy(this.pos), 0xb9a878, 1 + 2 * G.heavy, .5 * S); const d = this.pos.distanceTo(P.pos); if (S > 2.5 && d < 26) G1.shake = Math.max(G1.shake, .10 * sat(1.3 - d / 22)); } else if (v > 2.5 * S && Math.random() < .35) FX.puff(_a.copy(this.pos), 0xb9a878, 1, .5);
  }
  footAt(i, o, up, sc) { // where a foot is, seen from the body; the pose may still lift it or paw with it
    const f = this.feet[i], g = this.g, x = f.x - g.position.x, z = f.z - g.position.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw), r = (i ? this.A.ll : this.A.rl).x, L = this.leg; return o.set((x * c - z * s) / (g.scale.x * sc), (f.y + up - g.position.y + (1 - Math.cos(r)) * L) / (g.scale.y * sc), (x * s + z * c - Math.sin(r) * L) / (g.scale.z * sc));
  }
  gone(quiet) { // leaves the field without a body
    this.state = 'dead'; this.remove = true; if (!quiet) return; }
  /* A fall: thrown the way the dart flew, turning about the hips, limp in the air. On the ground it tips over like a felled post, bounces, and follows the slope. */
  die(dir, power) {
    this.set('dead'); if (this.load) { scene.remove(this.load); this.load = null; } const z = Math.sqrt(this.size), big = this.size > 1.9, d = Math.hypot(dir.x, dir.z) || 1; this.dx = dir.x / d; this.dz = dir.z / d; if (d < .05) this.dx = 1;
    this.fv = big ? V(dir.x * power * .25, 0, dir.z * power * .25) : V(dir.x * power, rnd(2.8, 4.2), dir.z * power).multiplyScalar(1 / z); this.th = 0; this.om = big ? .25 : (Math.random() < .3 ? 9.5 : rnd(2.6, 4.2)) / z; this.qy = new T.Quaternion().setFromEuler(new T.Euler(0, this.yaw, 0)); this.pc = this.pos.clone(); this.pc.y += .36 * this.size; this.laid = 0; this.kick = rnd(TAU); this.jolt(dir, power * 1.4);
    const f = this.dx * -Math.sin(this.yaw) + this.dz * -Math.cos(this.yaw); this.fwd = f; // thrown on its face or on its back
  }
  fall(dt) {
    const S = this.size, pc = this.pc, st = this.st, big = S > 1.9, A = this.A, g = this.g; this.fv.y -= 16 * dt; pc.addScaledVector(this.fv, dt); const lie = Math.abs(Math.sin(this.th)), n = floatY(pc.x, pc.z, .12 * S), low = n + S * lerp(.36, .15, lie), down = pc.y <= low, flat = Math.PI / 2 + Math.max(0, Math.ceil((this.th - Math.PI / 2 - .05) / Math.PI)) * Math.PI;
    if (down) {
      const wet = n > W.height(pc.x, pc.z) + .05; if (wet) { if (!this.sunk) { this.sunk = 1; splash(pc, sat(-this.fv.y / 9)); } current(pc.x, pc.z, _a); this.fv.x = damp(this.fv.x, _a.x, 2, dt); this.fv.z = damp(this.fv.z, _a.z, 2, dt); }
      const v = -this.fv.y; pc.y = low; if (v > 1.2) { this.fv.y = v * (big ? .12 : .34); A.sq.v -= Math.min(5, v * .5); FX.puff(_a.set(pc.x, n, pc.z), 0xb9a878, big ? 5 : 2, 1); } else this.fv.y = 0; const k = Math.exp(-(big ? 7 : 3.4) * dt); this.fv.x *= k; this.fv.z *= k;
      if (!wet) { const e = .8, sx = (W.height(pc.x - e, pc.z) - W.height(pc.x + e, pc.z)) / (2 * e), sz = (W.height(pc.x, pc.z - e) - W.height(pc.x, pc.z + e)) / (2 * e); this.fv.x += sx * 7 * dt; this.fv.z += sz * 7 * dt; } // downhill
      this.om += (big ? 1.4 + 5 * lie : 20) / Math.sqrt(S) * dt;
    }
    this.th += this.om * dt; if (down && this.th >= flat && !(this.om > 7 && this.th < flat + .2 && flat < 2)) { this.th = flat; if (this.om > .5) { if (!this.laid) { FX.dirt(_a.set(pc.x + this.dx * S * .3, n, pc.z + this.dz * S * .3), S * (big ? 1 : .45)); if (big) { G1.shake = Math.max(G1.shake, .16 * S * sat(1.3 - pc.distanceTo(P.pos) / 22)); Snd.at('thud', pc, S); } } A.sq.v -= Math.min(3, this.om * .5); } this.om *= -.26; this.laid = this.laid || st; }
    const loose = this.laid ? Math.exp(-(st - this.laid) * 6) : 1, t = st * 13 + this.kick, up = this.fwd > 0 ? 1 : -1; this.gp += 9 * dt * loose;
    this.rL.rotation.x = A.rl.step(dt, loose * (Math.sin(t) * .8) + (1 - loose) * (up > 0 ? -.10 : .30)); this.lL.rotation.x = A.ll.step(dt, loose * (Math.cos(t) * .8) + (1 - loose) * .05); this.b.position.y = 0; this.b.rotation.set(A.lx.step(dt, loose * -.25 * up), 0, A.lz.step(dt, 0));
    this.rA.rotation.set(A.ra.step(dt, loose * (2.3 + Math.sin(t * 1.2) * .5) + (1 - loose) * 1.9), 0, .2 + .7 * (1 - loose)); this.lA.rotation.set(A.la.step(dt, loose * (2.0 + Math.cos(t) * .6) + (1 - loose) * .7), 0, -.2 - .8 * (1 - loose)); this.head.rotation.set(A.hx.step(dt, .12 * up), A.tw.step(dt, .5), A.hz.step(dt, .25)); this.pl = (this.pl || 0) * Math.exp(-18 * dt); if (this.fig) this.figPose(0, 0, .15, 0);
    const q = 1 + clamp(A.sq.step(dt), -.3, .25), end = this.laid ? this.laid + (big ? 1.1 : .55) : 1.6 + big, k = sat((st - end) / .2), z = (1 + k * .22) * (1 - k * k); g.scale.set(this.base.x / Math.sqrt(q) * z, this.base.y * q * z, this.base.z / Math.sqrt(q) * z);
    _a.set(this.dz, 0, -this.dx); g.quaternion.setFromAxisAngle(_a, this.th).multiply(this.qy); _b.set(0, .36 * S, 0).applyQuaternion(g.quaternion); g.position.copy(pc).sub(_b); this.pos.set(pc.x, n, pc.z); if (k >= 1) { FX.poof(pc, S); this.remove = true; }
  }
  /* the same movement on a figure with knees, elbows and a back: every goblin stoops and creeps in its own way */
  figPose(w, sw, limp, up2) {
    const F = this.fig, [hunch, crouch, elbow, hang] = STANCE[this.type], s = this.state, B = this.b, br = Math.sin(this.age * 2.3 + this.side), up = s === 'fuse' || s === 'flee' || s === 'stun' || s === 'dead', c = crouch * (up ? .3 : 1) * (1 + .12 * br * (1 - w)) + (s === 'wind' ? .55 * smooth(0, .24, this.st) : 0) + Math.max(0, -this.A.sq.x) * 2.2, hu = hunch * (up ? .2 : 1);
    const len = F.legLen || (F.legLen = F.home.footR.length() + F.home.shinR.length()); F.B.hips.position.y = F.home.hips.y - len * (1 - Math.cos(c)) + B.position.y;
    const pl = this.pl || 0, hip = (this.hip || 0) * pl, legs = pl > .01 && this.feet, drop = []; F.turn('hips', B.rotation.x * .4, sw * .16 + B.rotation.y * .3 + hip, B.rotation.z * .5); F.turn('chest', B.rotation.x * .6 - hu + br * .02, -sw * .30 + B.rotation.y * .7 - hip, B.rotation.z * .5); const h = this.head.rotation; F.turn('head', h.x + hu * .85, h.y, h.z + Math.sin(this.age * 1.1 + this.ph * .05) * .05);
    if (legs) { let low = 0; ['R', 'L'].forEach((n, i) => { const o = this.footAt(i, new T.Vector3(), up2, 1.14), H = F.home, f = this.feet[i], j = _hj.copy(H['leg' + n]).applyQuaternion(F.B.hips.quaternion).add(F.B.hips.position), back = f.k < 0 ? sat((o.z - j.z) / len - .15) : 0; f.heel = back; o.y += H.hips.y + H['leg' + n].y + H['shin' + n].y + H['foot' + n].y + back * len * .30; drop[i] = o; if (f.k < 0) low = Math.max(low, j.y - o.y - Math.sqrt(Math.max(.1, .97 - ((o.x - j.x) ** 2 + (o.z - j.z) ** 2) / (len * len))) * len); });
      this.drop = lerp(this.drop, Math.min(low, len * .5), .45); F.B.hips.position.y -= this.drop * pl; }
    [['R', this.rL, this.rA, 1], ['L', this.lL, this.lA, -1]].forEach(([n, l, a, d], i) => {
      const th = l.rotation.x * .85 + c * 1.1; F.turn('leg' + n, th, 0, d * .06); F.turn('shin' + n, -c * 2.1 - (limp ? .5 : 0), 0, 0); F.turn('foot' + n, c - l.rotation.x * .3, 0, 0);
      if (legs) { const f = this.feet[i]; bendLeg(F, n, drop[i], hip, f.k < 0 ? -f.heel * 1.1 : lerp(-.75, .28, smooth(.1, .9, f.k)) * w, pl); }
      const ra = a.rotation.x, over = smooth(1.0, 2.5, ra), low = Math.min(ra, 1.6), raise = sat(Math.abs(low) / 2.4), wag = a.rotation.z - d * .2; F.hang('arm' + n, low + hu * .6, 0, d * (.10 + br * .03) + wag, hang * (1 - raise * .5)); F.turn('fore' + n, elbow + raise * .35 + br * .05, 0, 0); F.turn('hand' + n, .15 + .2 * br * (1 - w) - over * .25, 0, 0);
      if (over) { const back = (ra - 2.8) * .55, j = Math.sin(this.age * 9 + i * 2) * .03, hug = s === 'hurl' ? .5 : 0; const wide = (s === 'slam' || s === 'call' || s === 'flee') && this.fk !== 'ogre' ? .22 : 0; /* the ogre's coat is too tight for it */ F.raise(n, over, d * (.78 + wide - hug * .3) + wag * .5, .62 - wide * .7 + hug * .5, back * .6 - .12, d * (.10 + wide * .5 - hug * .6) + wag + j, 1, back - .22 + j); } // up past the shoulder the arm opens to the side, and the elbow stays bent
    });
    if (this.arm && WIELD[this.type]) this.wield(sw); if (F.B.tongue1) this.loll(w);
  }
  /* what it holds points where the blow needs it, not wherever the wrist happens to turn: this is where, seen from its feet */
  wield(sw) {
    const F = this.fig, s = this.state; if (s === 'dead') return; const staff = this.type === 'shaman' || this.who === 'breu', ra = this.rA.rotation.x, over = smooth(1.2, 2.5, ra), hit = s === 'slam' ? smooth(.85, .95, this.st) * (1 - smooth(1.15, 1.45, this.st)) : s === 'wind' ? smooth(.42, .5, this.st) : 0;
    if (staff) _w.set(.10, 1, -.12 - sw * .10); else if (this.who === 'krampus') _w.set(.42, -.34 + sw * .18, -.80); else _w.set(.58, .40 + sw * .16, -.72); // a staff is walked with, a club is carried low and out, clear of the chest
    if (over) _w.lerp(s === 'hurl' ? _x.set(.8, .35, .5) : this.type === 'shaman' ? _x.set(0, 1, -.15) : _x.set(.22, .80, .45 + (ra - 2.6) * .8), over); if (hit) _w.lerp(_x.set(.05, staff ? -.05 : -.3, -1), hit); _w.normalize();
    if (!this.wd) this.wd = _w.clone(); this.wd.lerp(_w, 1 - Math.exp(-(hit ? 30 : 13) * (this.fdt || .016))).normalize(); this.grip(this.wd);
  }
  /* the closed hand turns with what it holds: the handle lies across the palm, the knuckles go on from the forearm, and the wrist gives only so far */
  grip(d) {
    const F = this.fig, f = this.fist; _wq.identity(); for (const b of ['hips', 'chest', 'armR', 'foreR']) _wq.multiply(F.B[b].quaternion);
    const k = _x.copy(f.dir).applyQuaternion(_wq), a = _w.copy(d), c = a.dot(k); a.addScaledVector(k, clamp(c, -.72, .72) - c).normalize(); k.addScaledVector(a, -k.dot(a)).normalize();
    F.B.handR.quaternion.setFromRotationMatrix(_wm.makeBasis(k, _wv.crossVectors(a, k), a).multiply(_wn.makeBasis(f.dir, _wv.crossVectors(f.axis, f.dir), f.axis).transpose())).premultiply(_wq.invert());
  }
  /* the tongue hangs from the beak: it wants to point at the ground whatever the head does, arrives late, and the tip later still */
  loll(w) {
    const F = this.fig, B = F.B, s = this.state, t = this.age + this.beat * 9, dt = this.fdt || .016, T3 = this.tg || (this.tg = [0, 1, 2].map(i => [new Lag(150 - i * 35, 9 - i * 1.6), new Lag(120 - i * 30, 7.5 - i * 1.4)])), pitch = B.hips.rotation.x + B.chest.rotation.x + B.head.rotation.x, roll = B.hips.rotation.z + B.chest.rotation.z + B.head.rotation.z, yaw = B.head.rotation.y;
    const wild = s === 'call' || (s === 'slam' && this.st > .3 && this.st < .95) ? 1 : 0, l = (t % 5.2) / 1.1, lick = l < 1 && !wild ? Math.sin(Math.PI * l) : 0, gust = -this.vel.length() * .045;
    let x = clamp(-pitch * .8, -.9, .7) * .5 + gust + Math.sin(this.gp * 2) * .20 * w + Math.sin(t * 1.9) * .06 - lick * .34, z = clamp(-roll * .6 - yaw * .25, -.5, .5) + Math.sin(this.gp) * .16 * w + Math.sin(t * 1.3) * .09 + lick * Math.sin(l * 9) * .34 + wild * Math.sin(t * 17) * .30;
    T3.forEach(([a, b], i) => { x = a.step(dt, x); z = b.step(dt, z); F.turn('tongue' + (i + 1), clamp(x, -.75, .6), 0, clamp(z, -.7, .7)); x = x * .95 - lick * .2; z *= 1.05; });
  }
  /* the stone of the 'hurl': dug out of the ground between its hands, and in them until it flies */
  lug() {
    const F = this.fig, on = this.state === 'hurl' && !this.done && this.st > .30; if (!on) { if (this.load) { scene.remove(this.load); this.load = null; } return; }
    if (!this.load) { const m = this.load = new T.Mesh(SHOTGEO.boulder, XMAS ? XMAS.rock() : M.stone); m.castShadow = true; m.rotation.set(rnd(3), rnd(3), 0); scene.add(m); FX.dirt(_a.copy(this.pos).addScaledVector(_x.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), this.size * .5), 1.2); }
    this.g.updateMatrixWorld(true); const at = (n, o) => o.setFromMatrixPosition(F.B[n].matrixWorld); at('handR', _a).add(at('handL', _x)).multiplyScalar(.5); at('foreR', _w).add(at('foreL', _x)).multiplyScalar(.5); _w.subVectors(_a, _w).normalize(); this.load.position.copy(_a).addScaledVector(_w, .24 * this.size); this.load.scale.setScalar(smooth(.28, .42, this.st)); this.load.position.y = Math.max(this.load.position.y, this.pos.y + .2);
  }
  free() { if (this.load) scene.remove(this.load); for (const d of this.stuck) d.parent && d.parent.remove(d); scene.remove(this.g); this.mat.dispose(); }
}
function attackers() { let n = 0; for (const g of gobs) if (g.state === 'wind' || g.state === 'leap') n++; return n; }

/* things goblins throw */
const shots = [];
function throwShot(kind, from, dmg, sp = 1, by = null) {
  const m = new T.Mesh(SHOTGEO[kind], kind === 'wisp' ? M.vc : XMAS ? XMAS.rock() : kind === 'boulder' ? M.stone : M.vc); m.castShadow = kind !== 'wisp'; m.position.copy(from); scene.add(m); const s = { kind, m, dmg, age: 0, v: V(), r: kind === 'boulder' ? .75 : kind === 'wisp' ? .3 : .14, by, hit: new Set() };
  if (XMAS && by && by.raid && kind !== 'wisp') s.fort = 1; const aim = s.fort ? _b.set(0, XMAS.fort.y + rnd(2, 4), 0) : _b.copy(P.pos).setY(P.pos.y + 1).addScaledVector(P.vel, kind === 'wisp' ? 0 : .35), d = Math.hypot(aim.x - from.x, aim.z - from.z);
  if (kind === 'wisp') s.v.set(rnd(-2, 2), 3, rnd(-2, 2)); else { const v = (kind === 'boulder' ? 15 : 17) * sp, t = Math.max(d / v, .25); s.v.set((aim.x - from.x) / t, (aim.y - from.y) / t + .5 * 11 * t, (aim.z - from.z) / t); }
  shots.push(s);
}
const SHOTGEO = {};
function buildShots() { buildArms(); if (XMAS) XMAS.shots(SHOTGEO); else { SHOTGEO.stone = part(G.sph(.12, 7, 5), { c: 0x9a958a }); SHOTGEO.boulder = GEO.rocks[0].clone().scale(.6, .75, .65); } SHOTGEO.wisp = merge([part(G.sph(.16, 12, 9), { c: 0x8dffe6, e: 4 }), part(G.sph(.24, 10, 7), { c: 0x2fae9c, e: .4 })]); }
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], p = s.m.position, rock = s.kind === 'boulder', play = G1.mode === 'play'; s.age += dt; let end = s.age > 9;
    if (s.kind === 'wisp') { _a.copy(P.pos).setY(P.pos.y + 1.1).sub(p).normalize().multiplyScalar(6.4 + Math.min(3, G1.wave * .12)); s.v.lerp(_a, 1 - Math.exp(-1.7 * dt)); if (Math.random() < dt * 40) FX.puff(p, 0x62ffe2, 1, .3); if (s.age > 7) end = true; }
    else { s.v.y -= (s.roll ? 16 : 11) * dt; if (s.roll) { const h = hsOf(s.v); s.m.rotateOnWorldAxis(_a.set(s.v.z, 0, -s.v.x).divideScalar(h || 1), h / s.r * dt); } else { s.m.rotation.x += dt * 8; s.m.rotation.z += dt * 5; } if (XMAS) XMAS.shed(s, dt); }
    const L = s.v.length() * dt; if (!end && s.age > .15) { _d.copy(s.v).normalize(); const q = sweep(p, _d, L, s.r * .6); if (q) { p.addScaledVector(_d, q.t); if (q.s.pad && s.kind !== 'wisp') { const k = 1.8 * (s.v.x * q.nx + s.v.y * q.ny + s.v.z * q.nz); s.v.x -= k * q.nx; s.v.y -= k * q.ny; s.v.z -= k * q.nz; q.s.pad.t = 0; Snd.at('boing', p); } else if (rock && q.s.goods) { smash(q.s.goods); } else if (q.ny && rock) s.v.y *= -.3; else { end = true; if (q.s.fort) XMAS.harm(s.dmg, p); struck(q.s, s.v.x, s.v.z, rock ? 15 : s.kind === 'stone' ? 3 : 1); } } else p.addScaledVector(s.v, dt); } else p.addScaledVector(s.v, dt);
    const dy = p.y - P.pos.y, hd = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), fast = !s.roll || hsOf(s.v) > 3;
    if (play && !end && fast && !s.hit.has(P) && hd < .5 + s.r && dy > -.2 - (rock ? .5 : 0) && dy < 2.2) { s.hit.add(P); hurtPlayer(s.dmg * (s.roll ? .7 : 1), _a.copy(p).addScaledVector(s.v, -.2), rock ? 9 : 2, s.by); end = true; }
    if (rock && !end && fast) for (const g of gobs) if (g !== s.by && g.alive && !s.hit.has(g) && g.type !== 'ogre' && g.bodyAt(_a).distanceTo(p) < s.r + g.r + .2) { s.hit.add(g); throwGob(g, s.v.x * .8, 5, s.v.z * .8); bonk(g, 8, 'Friendly rock'); } // it does not ask whose side they are on
    if (W.waterY > p.y - s.r * .5 && s.kind !== 'wisp' && W.depth(p.x, p.z) > s.r * .8) { splash(p, rock ? 1 : .1); scene.remove(s.m); shots.splice(i, 1); continue; }
    const gy = W.height(p.x, p.z) + s.r * .5; if (!end && p.y < gy) { if (!rock) end = true; else { // a boulder lands hard, then rolls the way the ground falls
      p.y = gy; if (!s.roll) { s.roll = true; FX.dirt(p, 2.4); WAKE.press(p.x, p.z, 2.4, 1, .3); Snd.at('slam', p); G1.shake = Math.max(G1.shake, .5 * sat(1 - hd / 22)); if (hd < 3.2 && P.pos.y - p.y < 1.2 && play && !s.hit.has(P)) { s.hit.add(P); hurtPlayer(s.dmg * .6, p, 6, s.by); } }
      s.v.y = s.v.y < -2.5 ? s.v.y * -.32 : 0; slopeAt(p.x, p.z, _a); const k = Math.exp(-.55 * dt); s.v.x = s.v.x * k - _a.x * 11 * dt; s.v.z = s.v.z * k - _a.z * 11 * dt; WAKE.press(p.x, p.z, 1.1, 1, .05); if (Math.random() < dt * 24) { if (XMAS) XMAS.plough(s); else FX.puff(_a.copy(p), 0xb9a878, 1, .8); } if (hsOf(s.v) < 1.2 || s.age > 5.5) end = true; } }
    if (end) { if (XMAS && s.kind !== 'wisp') { XMAS.crumble(s); Snd.at(rock ? 'crash' : 'tick', p); } else if (rock) { FX.dirt(p, 1.6); for (let j = 0; j < 9; j++) FX.emit(p.x, p.y, p.z, rnd(-4, 4), rnd(1, 5), rnd(-4, 4), j % 2 ? 0x9a958a : 0x7f7a86, rnd(.12, .3), rnd(.5, .9), { g: 11, drag: .6 }); Snd.at('crash', p); } else if (s.kind === 'wisp') { FX.puff(p, 0x62ffe2, 16, 2); Snd.at('pop', p); } else { FX.puff(p, 0x9a958a, 5, 1); Snd.at('tick', p); } scene.remove(s.m); shots.splice(i, 1); }
  }
}
