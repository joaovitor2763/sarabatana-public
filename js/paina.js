'use strict';
/* Paina from the outside: a small white creature with antlers, long ears and a scarf, and the animation that moves it. */

const INK = 0x2e1a3e;
/* the sarabatana: a length of bamboo wrapped in cloth, mouth end at z = 0, pointing down -Z */
function cane(k = {}) { // k: other colours, a second tube or sugar stripes, for the reeds of the workshop (js/den.js)
  const G0 = k.g0 || 0x9aa544, G1 = k.g1 || 0xb9bd62, RED = k.red || (XMAS ? 0xb41c32 : 0xc85a34), CR = 0xf4dcb8, ring = (z, r, w, c) => part(tube([V(0, 0, z), V(0, 0, z - w * .25), V(0, 0, z - w * .75), V(0, 0, z - w)], r, r, 16), { c }), l = [];
  for (const [a, b] of [[-.10, -.40], [-.40, -.72], [-.72, -1.0]]) l.push(part(tube([V(0, 0, a), V(0, 0, (a + b) / 2), V(0, 0, b)], .033, .033, 14), { c: G0 })); for (const z of [-.40, -.72]) l.push(part(G.tor(.034, .0065, 8, 18), { p: [0, 0, z], c: G1 }));
  l.push(part(tube([V(0, 0, 0), V(0, 0, -.03), V(0, 0, -.12)], .052, .036, 16), { c: RED }), part(G.tor(.046, .010, 8, 18), { p: [0, 0, -.004], c: CR }), part(G.sph(.040, 14, 6), { p: [0, 0, 0], s: [1, 1, .12], c: INK }));
  for (let i = 0; i < 4; i++) l.push(part(G.tor(.037, .010, 8, 18), { p: [0, 0, -.135 - i * .017], r: [.06 * (i % 2 ? 1 : -1), 0, 0], c: i === 3 ? CR : RED })); // cord
  l.push(ring(-.47, .0385, .17, RED), part(G.tor(.0385, .005, 6, 18), { p: [0, 0, -.485], c: CR }), part(G.tor(.0385, .005, 6, 18), { p: [0, 0, -.625], c: CR })); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const a = k / 3 * TAU + .5, b = i / 4 * TAU + .785, q = new T.Euler(0, 0, a); const v = V(.0385, Math.cos(b) * .014, Math.sin(b) * .014).applyEuler(q); l.push(part(G.sph(.010, 8, 6), { p: [v.x, v.y, v.z - .555], s: [.35, 1, 1], r: [0, 0, a], c: CR })); } // the four-petal mark on the cloth
  for (let i = 0; i < 3; i++) l.push(part(G.tor(.036, .009, 8, 18), { p: [0, 0, -.93 - i * .017], c: RED })); l.push(part(G.tor(.031, .008, 8, 18), { p: [0, 0, -1.0], c: G1 }), part(G.sph(.027, 12, 6), { p: [0, 0, -1.003], s: [1, 1, .1], c: INK }));
  for (const [x, z] of [[-.012, -.21], [.012, -.225]]) l.push(part(tube([V(x, -.03, z), V(x * 1.8, -.085, z)], .004, .004, 5), { c: RED }), part(G.sph(.012, 8, 6), { p: [x * 1.8, -.085, z], c: CR }), part(G.sph(1, 10, 8), { p: [x * 2.4, -.125, z], s: [.010, .036, .024], c: 0x7d9a3c })); // leaf charms
  if (k.twin) { l.push(part(tube([V(.066, 0, -.10), V(.066, 0, -.5), V(.066, 0, -.86)], .026, .026, 12), { c: G1 }), part(tube([V(.03, 0, -.03), V(.055, 0, -.07), V(.066, 0, -.13)], .03, .026, 12), { c: RED }), part(G.tor(.026, .008, 8, 16), { p: [.066, 0, -.86], c: G0 }), part(G.sph(.022, 10, 6), { p: [.066, 0, -.862], s: [1, 1, .1], c: INK })); for (const z of [-.3, -.72]) l.push(part(G.tor(.050, .010, 8, 20), { p: [.034, 0, z], s: [1.42, .95, 1], c: RED })); }
  if (k.candy) for (let i = 0; i < 11; i++) { const z = -.17 - i * .072; if (z < -.42 && z > -.66) continue; l.push(part(G.tor(.0335, .0095, 6, 18), { p: [0, 0, z], r: [.55, 0, 0], c: RED })); }
  return merge(l);
}

const mirror = g => { g = g.clone().scale(-1, 1, 1); const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } return g; };

/* a loose end of the scarf: a strip of cloth hanging from the top edge, with the leaf pattern of the ring */
function clothTex() { // knitted wool: a warm red orange, the wheat of the ring in plump grains, two stripes
  if (XMAS) return XMAS.cloth();
  const [c, g] = mkCanvas(256, 512), r = rngOf(77); g.fillStyle = '#cf4f22'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#f6dcc4';
  for (const y of [120, 285]) { g.fillRect(125, y - 58, 6, 128); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) { g.save(); g.translate(128 + d * 19, y - 36 + k * 27); g.rotate(d * .85); g.beginPath(); g.ellipse(0, 0, 8.5, 21 - Math.abs(k - 1.5) * 2, 0, 0, TAU); g.fill(); g.restore(); } g.beginPath(); g.ellipse(128, y - 66, 8.5, 19, 0, 0, TAU); g.fill(); }
  g.fillRect(0, 404, 256, 15); g.fillRect(0, 440, 256, 15);
  g.lineCap = 'round'; for (let y = 0; y < 512; y += 8) for (let x = 0; x < 256; x += 10) { const k = r(); g.strokeStyle = k < .5 ? `rgba(110,24,10,${.10 + k * .16})` : `rgba(255,214,170,${(k - .5) * .26})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 6); g.lineTo(x + 10, y); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t;
}
/* a loose end of the scarf: a thick band with a round hem, gathered where it leaves the ring, soft folds along it and a fringe. set() lays it along a path:
   P(u, out) gives the point at u (0 at the ring, 1 at the hem, a little more for the fringe) as [y, z], x(u) the drift to the side */
function makeEnd(mat, w, side) {
  const R = 20, C = 20, TH = .0145, FR = 6, v = [], uv = [], ix = [], ring = (n, m, u, x, z, U) => { for (let i = 0; i < m; i++) { const [px, pz] = z(i / m * TAU); v.push([u, x + px, pz]); uv.push(...U(px, u)); } };
  for (let j = 0; j <= R; j++) { const u = j / R, k = lerp(.60, 1, smooth(0, .4, u)), end = j === R ? .72 : 1, th = TH * (1 + .35 * (1 - smooth(0, .3, u))) * (j === R ? .45 : j === R - 1 ? 1.12 : 1); ring(j, C, j === R ? 1.004 : u, 0, a => { const c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), .55) * w / 2 * k * (j === R ? .97 : 1); return [x, Math.sign(s) * Math.pow(Math.abs(s), .6) * th * end + .0075 * Math.sin(x / w * 11 + side * 1.1 + u * 1.6) * (1 - .55 * u)]; }, (x, q) => [x / (w * k) + .5, Math.min(1, q)]); }
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = j * C + i, b = j * C + (i + 1) % C; ix.push(a, a + C, b, b, a + C, b + C); } { const o = R * C; for (let i = 1; i < C - 1; i++) ix.push(o, o + i + 1, o + i); }
  for (let f = 0; f < FR; f++) { const x = ((f + .5) / FR - .5) * w * .92, o = v.length; [[.985, .0088], [1.06, .0108], [1.13, .0098], [1.165, .003]].forEach(([u, r], j) => ring(j, 7, u, x, a => [Math.cos(a) * r, Math.sin(a) * r], () => [.03, .55])); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const a = o + j * 7 + i, b = o + j * 7 + (i + 1) % 7; ix.push(a, a + 7, b, b, a + 7, b + 7); } }
  const g = new T.BufferGeometry(), A = new Float32Array(v.length * 3), T0 = 28, tb = new Float32Array(T0 * 5); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return { g, set(P, X) { const st = 1.2 / (T0 - 1); for (let i = 0; i < T0; i++) { const u = i * st, a = P(Math.max(0, u - .02)), b = P(u + .02), c = P(u), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; tb.set([c[0], c[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l, X(u)], i * 5); }
    for (let i = 0; i < v.length; i++) { const [u, x, z] = v[i], f = Math.min(T0 - 1.001, u / st), k = (f | 0) * 5, e = f - (f | 0), q = n => tb[k + n] * (1 - e) + tb[k + 5 + n] * e; A[i * 3] = x + q(4); A[i * 3 + 1] = q(0) - q(2) * z; A[i * 3 + 2] = q(1) - q(3) * z; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); } };
}

/* a sleeve for the raised arms: a soft tube from the shoulder over the elbow to the fist, with a rolled cuff; laid anew every frame */
const _s = V(), _s2 = V();
function makeSleeve(mat, par) {
  const R = 38, C = 22, g = new T.BufferGeometry(), P = new Float32Array(R * C * 3), N = new Float32Array(R * C * 3), I = [], prof = [], a = V(), b = V(), u = V(), v = V(), t = V(), n = V();
  const CUFF = [.044, .051, .055, .056, .054, .048, .038, .018], K = R - 8; for (let j = 0; j < R; j++) { const s = j < K ? j / K * .86 : .86 + (j - K) / 7 * .14; prof.push([s, j < K ? lerp(.062, .043, smooth(0, .8, s)) * Math.sqrt(sat(.25 + s * 9)) : CUFF[j - K]]); }
  /* the wool lies in long locks that wind round the arm, like the fur of the body: a narrow crease between two full rolls */
  const lock = (s, q) => (1 - Math.pow(Math.abs(Math.sin(q + s * 5.2 + Math.sin(q * 2 + s * 7) * .35)), .85)) * smooth(.10, .26, s) * (1 - smooth(.72, .85, s)), DEEP = .0085, UV = new Float32Array(R * C * 2), LK = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const s = prof[j][0], q = i / C * TAU; LK.push([lock(s, q) * DEEP, (lock(s, q + .14) - lock(s, q - .14)) / .28 * DEEP, (lock(s + .02, q) - lock(s - .02, q)) / .04 * DEEP]); UV[(j * C + i) * 2] = .06 + .88 * lock(s, q); UV[(j * C + i) * 2 + 1] = .5 + .48 * Math.cos(q + s * 2.6 + Math.sin(s * 9) * .15); }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C; i++) { const q = j * C + i, w = j * C + (i + 1) % C; I.push(q, w, q + C, w, w + C, q + C); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2)); g.setIndex(I);
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; par.add(m);
  return { m, set(S, E, W, up) { // S shoulder, E the point the elbow leans to, W wrist
    for (let j = 0; j < R; j++) { const [s, r] = prof[j], k = 1 - s; a.copy(S).multiplyScalar(k * k).addScaledVector(E, 2 * k * s).addScaledVector(W, s * s); t.copy(E).sub(S).multiplyScalar(k).addScaledVector(b.copy(W).sub(E), s).normalize(); u.copy(up).addScaledVector(t, -up.dot(t)).normalize(); v.crossVectors(t, u); const dr = (prof[Math.min(R - 1, j + 1)][1] - prof[Math.max(0, j - 1)][1]) / Math.max(.01, (prof[Math.min(R - 1, j + 1)][0] - prof[Math.max(0, j - 1)][0]) * .26);
      for (let i = 0; i < C; i++) { const q = i / C * TAU, x = (j * C + i) * 3, L = LK[j * C + i], rr = r - L[0], cq = Math.cos(q), sq = Math.sin(q); n.copy(u).multiplyScalar(cq).addScaledVector(v, sq); P[x] = a.x + n.x * rr; P[x + 1] = a.y + n.y * rr; P[x + 2] = a.z + n.z * rr; n.addScaledVector(t, clamp(L[2] / .22 - dr, -4, 4)).addScaledVector(b.copy(v).multiplyScalar(cq).addScaledVector(u, -sq), L[1] / r).normalize(); N[x] = n.x; N[x + 1] = n.y; N[x + 2] = n.z; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}

/* The body is one skinned figure (js/figure.js); the reed, the wing, the scarf ends and all movement are made here. */
function makeBeast() {
  const g = new T.Group(), all = new T.Group(), root = new T.Group(), SZ = 2; g.add(all); all.add(root); root.scale.setScalar(SZ);
  const joint = (par, x, y, z) => { const q = new T.Group(); q.position.set(x, y, z); par.add(q); return q; };
  const mesh = (geo, mat, par, cast = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; };
  const dye = (m, body) => (XMAS ? XMAS.dye(m, body) : m), F = makeFigure('hero', dye(M.plushSkin(FIG.hero.map), 1)), { B, home } = F; root.add(F.mesh); /* the same Paina modelled with full cheeks, pursed lips and both fists up; she takes over while the reed is at the lips */ const Fa = FIG.hero_aim ? makeFigure('hero_aim', dye(M.plushSkin(FIG.hero_aim.map, 1), 1)) : null; if (Fa) { root.add(Fa.mesh); Fa.mesh.visible = false; } const at = n => F.rest.find(b => b.name === n).at;
  const fur = M.plushSkin((() => { const [c, x] = mkCanvas(64, 256), rw = rngOf(5), l = x.createLinearGradient(0, 0, 64, 0); l.addColorStop(0, '#f6dad2'); l.addColorStop(.45, '#f0ccc5'); l.addColorStop(1, '#e2b3ad'); x.fillStyle = l; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 90; i++) { const y = rw() * 256, k = rw(); x.fillStyle = k < .5 ? `rgba(190,128,128,${.06 + k * .22})` : `rgba(255,250,244,${k * .30})`; x.fillRect(0, y, 64, 1 + rw() * 2.2); } /* the strands of the wool, along the arm */ const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })()), sleeves = [1, -1].map(() => makeSleeve(fur, B.chest)), chin = mesh(G.sph(1, 20, 14).translate(0, -3, 0), fur, B.head, false); chin.scale.set(.152, .062, .136); chin.position.set(0, .580 - at('head').y + .186, -.030 - at('head').z); /* closes the head from below when she looks up */ const inBone = (n, x, y, z) => joint(B[n], x - at(n).x, y - at(n).y, z - at(n).z);

  const reedPar = joint(B.chest, 0, 0, 0), chest0 = at('chest'), reed = joint(reedPar, 0, 0, 0); reed.scale.set(.58, .58, .70); const rod = mesh(cane(), M.toy, reed); if (XMAS) g.reed = id => { const k = XMAS.reedLook(id), w = .58 * (k.wide || 1); rod.geometry = XMAS.caneOf(id); reed.scale.set(w, w, k.len || .70); };
  const poms = ['thorn', 'frog', 'fire'].map(k => mesh(merge([0, 1, 2, 3, 4].map(i => part(G.sph(.034, 10, 8), { p: [Math.cos(i * 1.257) * .042, Math.sin(i * 1.257) * .042, -.86], c: k === 'thorn' ? 0xffffff : KIND_COL[k], e: k === 'thorn' ? 0 : .5 }))), M.toy, reed, false)); // the ruff on the reed shows which dart is loaded
  const spring = (k, c) => ({ x: 0, v: 0, step(dt, to, kick = 0) { const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += (k * (to - this.x) - c * this.v) * h; this.x += this.v * h; } this.v += kick; return this.x; } });
  const cloth = dye(M.cloth(clothTex())), ends = [0, 1].map(i => { // the scarf ends: heavy wool that hangs, lags and swings
    const L = i ? .25 : .29, side = i ? -1 : 1, e = makeEnd(cloth, .112, side), h = inBone('chest', .030 - i * .075, .528, .166 - i * .012); return { h, e, m: mesh(e.g, cloth, h), L, side, lift: spring(38, 6.5), sway: spring(30, 5) };
  }); { const k = mesh(G.sph(1, 20, 14), cloth, inBone('chest', -.006, .533, .168)); k.scale.set(.060, .042, .034); const u = k.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .02 + u.getX(i) * .12, .42 + u.getY(i) * .06); } // the knot
  const stalks = [0, 1].map(() => { const m = mesh(merge([part(tube([V(0, -.06, 0), V(.01, .16, 0), V(0, .44, .02)], .017, .014, 8), { c: 0xa4b848 }), part(G.sph(.034, 10, 8), { p: [0, .43, .02], s: [1, .8, 1], c: 0xd9b878 })]), M.toy, B.chest); m.visible = false; return m; });
  const seed = mesh(merge([part(tube([V(0, -.05, 0), V(0, 0, 0), V(0, .03, 0)], .008, .008, 6), { c: 0xb9813f }), ...[0, 1, 2, 3].map(i => part(G.sph(.022, 10, 8), { p: [Math.cos(i * TAU / 3) * (i < 3 ? .015 : 0), i < 3 ? .035 : .055, Math.sin(i * TAU / 3) * (i < 3 ? .015 : 0)], c: 0xfff6ea }))]), M.toy, B.chest); seed.visible = false; // the dart she loads
  const berry = mesh(merge([part(G.sph(.040, 14, 10), { c: 0xe0342f }), part(G.sph(.012, 8, 6), { p: [0, .038, 0], s: [1.4, .5, 1.4], c: 0x7d9a3c })]), M.toy, B.chest); berry.visible = false;
  const wing = inBone('head', 0, 1.02, 0); mesh((() => { // one big arched banana leaf, as in the drawing: a fold along the middle, ribs, and a few notches in the rim
    const NX = 44, NZ = 5, p = [], c = [], ix = [], dark = new T.Color(0x3f8f2e), mid = new T.Color(0x6fbf3e), rim = new T.Color(0xc6dc62), rib = new T.Color(0xd8e08a), q = new T.Color();
    for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, w = .40 * Math.pow(1 - Math.pow(Math.abs(u), 2.4), .62) * (1 - .14 * (i % 11 === 5 ? 1 : 0)), arch = .20 - u * u * .36 - Math.abs(u * u * u) * .08; for (let j = -NZ; j <= NZ; j++) { const v = j / NZ, a = Math.abs(v); p.push(u * 1.12, arch - a * a * .13 + a * .05 + (i % 2 ? .006 : 0) * a, v * w + .05 * u * u); q.copy(i % 2 ? dark : mid).lerp(rim, smooth(.72, 1, a)); if (!j) q.copy(rib); c.push(q.r, q.g, q.b); } }
    const S = NZ * 2 + 1; for (let i = 0; i < NX; i++) for (let j = 0; j < S - 1; j++) { const k = i * S + j; ix.push(k, k + 1, k + S, k + 1, k + S + 1, k + S); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return merge([g, part(tube([V(-1.2, -.27, .05), V(-.6, .09, .02), V(0, .195, 0), V(.6, .09, .02), V(1.16, -.24, .05)], .020, .012, 8), { c: 0xa9b84a })]); })(), M.wing, wing); wing.visible = false;

  const wear = XMAS && XMAS.wear(mesh, inBone, B);
  /* a hand goes to a point in the chest's space and the soft arm stretches after it. A fist has its own direction: f is where the fingers
     point, n is where the palm faces; with k = 1 the fingers close round whatever lies in the palm */
  const X0 = V(), Y0 = V(), Z0 = V(), M0 = new T.Matrix4(), frame = (f, n, q) => { X0.copy(f).normalize(); Z0.crossVectors(X0, n).normalize(); Y0.crossVectors(Z0, X0); return q.setFromRotationMatrix(M0.makeBasis(X0, Y0, Z0)); };
  const skinMat = dye(M.plushSkin(FIG.hero.map), 2);
  const fistGeo = (() => { // a hand closed round a tube that runs along z: three fingers over the top, a thumb underneath, the palm at the side
    const R0 = .0290, l = [], arc = (z, r, a0, a1, tilt) => { const p = []; for (let i = 0; i <= 6; i++) { const a = lerp(a0, a1, i / 6); p.push(V(Math.cos(a) * R0, Math.sin(a) * R0, z + tilt * i / 6)); } l.push(part(tube(p, r, r * .96, 10), {}), part(G.sph(r * .97, 12, 8), { p: p[6].toArray() }), part(G.sph(r, 10, 8), { p: p[0].toArray() })); };
    for (const [z, r] of [[-.0215, .0150], [0, .0162], [.0215, .0152]]) arc(z, r, -.45, 2.30, .0); arc(.004, .0150, -1.3, -2.55, -.004); l.push(part(G.sph(1, 18, 14), { p: [.026, -.016, 0], s: [.0255, .034, .038] }), part(G.sph(1, 14, 10), { p: [.016, -.036, 0], s: [.027, .026, .030] }));
    const g = merge(l), n = g.attributes.position.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = FIG.hero.sleeve[2]; u[i * 2 + 1] = FIG.hero.sleeve[3]; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); return g;
  })();
  /* an arm: shoulder, elbow and wrist of the modelled arm, each set in the chest's space. It keeps its length but for a little give, the shoulder
     leans toward what the hand wants, and a hand that cannot get there stops short, so the arm never turns into a hose */
  const S0 = V(), E0 = V(), Dn = V(), Pl = V(), arm = s => {
    const a = 'arm' + s, e = 'fore' + s, h = 'hand' + s, gr = 'grip' + s, sd = s === 'R' ? 1 : -1, bone = n => F.rest.find(b => b.name === n), f0 = bone(h).dir, inv = frame(f0, V(0, 0, -1), new T.Quaternion()).invert(), axis = V().crossVectors(f0, V(0, 0, -1)).normalize(), qn = new T.Quaternion(), qo = new T.Quaternion(), pos = home[h].clone(), want = pos.clone(), f = f0.clone(), n = V(0, 0, -1); let fist = 0;
    const l1 = home[a].distanceTo(home[e]), l2 = home[e].distanceTo(home[h]), root = home[a], fm = mesh(fistGeo, skinMat, B.chest); fm.visible = false;
    const bend = () => {
      S0.copy(root); Dn.subVectors(pos, S0); let D = Dn.length(); S0.addScaledVector(Dn, Math.min(.030, Math.max(0, D - l1 - l2)) / (D || 1)); Dn.subVectors(pos, S0); D = Dn.length(); const k = clamp(D / (l1 + l2) / .97, 1, 1.22), L1 = l1 * k, L2 = l2 * k, m = Math.min(D, (L1 + L2) * .995); Dn.multiplyScalar(1 / (D || 1)); pos.copy(S0).addScaledVector(Dn, m);
      const c = clamp((L1 * L1 + m * m - L2 * L2) / (2 * L1 * m || 1), -.2, 1); Pl.set(sd * .55, -1, .25); Pl.addScaledVector(Dn, -Pl.dot(Dn)).normalize(); E0.copy(S0).addScaledVector(Dn, L1 * c).addScaledVector(Pl, L1 * Math.sqrt(1 - c * c));
      B[a].position.copy(S0); B[a].scale.setScalar(k); B[a].quaternion.setFromUnitVectors(bone(a).dir, _b.subVectors(E0, S0).normalize()); B[e].position.copy(E0); B[e].scale.setScalar(k); B[e].quaternion.setFromUnitVectors(bone(e).dir, _b.subVectors(pos, E0).normalize()); B[h].position.copy(pos);
    };
    return { pos, f, n, hide() { fm.visible = false; B[h].scale.setScalar(.001); }, palm(out, r) { return out.copy(pos).addScaledVector(f, .038).addScaledVector(n, r); }, to(target, F1, N1, grip, k) {
      want.lerp(target, k); pos.copy(want); fist = lerp(fist, grip, k); if (grip < .01) { F1.copy(target).sub(root).normalize(); F1.y += .1; F1.normalize(); } f.lerp(F1, k).normalize(); n.lerp(N1, k); bend();
      qo.setFromUnitVectors(f0, f); frame(f, n, qn).multiply(inv); B[h].quaternion.copy(qo).slerp(qn, sat(fist * 1.4)); B[gr].quaternion.setFromAxisAngle(axis, fist * 1.9); fm.visible = fist > .5;
      B[gr].scale.setScalar(fm.visible ? .001 : 1); B[h].scale.setScalar(fm.visible ? .001 : 1.04);
    }, /* the closed hand goes round the reed wherever the reed is */ close(at0, ax) {
      if (!fm.visible) return; _b.copy(pos).addScaledVector(f, .038).addScaledVector(n, .030).sub(at0); const u = _b.dot(ax); fm.position.copy(at0).addScaledVector(ax, u); Y0.copy(f).addScaledVector(ax, -f.dot(ax)).normalize(); X0.crossVectors(Y0, ax); fm.quaternion.setFromRotationMatrix(M0.makeBasis(X0, Y0, ax)); fm.scale.set(X0.dot(n) < 0 ? 1 : -1, 1, 1);
    } };
  }, aR = arm('R'), aL = arm('L'), fr = V(), nr = V(), fl = V(), nl = V(), ur = V(), ul = V();
  const WR = [V(), V(), V(), V()]; // while she aims: where her wrists are and which way they point
  const S = { puff: spring(300, 15), sq: spring(230, 13), ear: spring(130, 8), wag: spring(90, 6), bob: spring(150, 8), tip: spring(46, 7.5), wingR: spring(90, 9), swing: spring(55, 6) }, st = { ph: 0, yaw: 0, rate: 0, vy: 0, wet: 0, roll: 0 };
  const tl = V(), tr = V(), dv = V(), rd = V(), rq = new T.Quaternion(), re = new T.Euler(), ease = (k, to, r, dt) => (st[k] = damp(st[k] || 0, to, r, dt));
  const DROOP = [.35, -1.0]; // how the ears hang when she has lost: forward, and out to the sides
  const SIDE = 1.02; // to blow she stands side on, so that the player behind her sees the reed, the cheek and the breath
  const HY = .46, GRIP = V(.016, -.024, 0), _e = V(), LIPS = V(-.008, .602, -.204).sub(chest0), mouth0 = V(0, .612, -.262).sub(chest0), mouth = mouth0.clone(), neck = home.head.clone(), X1 = V(1, 0, 0), Y1 = V(0, 1, 0); let hx = 0;
  g.kick = v => { S.sq.v += v * 1.3; S.ear.v += v * 2.2; S.bob.v += v; };
  g.blow = pow => { st.bl = .45 + pow * .55;  S.ear.v -= 3 + pow * 5; S.sq.v += .5 + pow; }; // the breath leaves
  g.ouch = () => { st.ow = 1; S.sq.v -= 2.4; S.ear.v += 5; };
  g.yum = () => { st.yum = 1; S.sq.v -= 1.6; S.ear.v += 2; };
  g.tip = out => (st.H > .6 && g.visible ? reed.localToWorld(out.set(0, 0, -1.02)) : null);
  g.lips = out => reed.localToWorld(out.set(0, 0, .02));
  g.wet = () => { st.wet = 1; };
  g.dropReed = () => { reed.updateWorldMatrix(true, true); const m = reed.clone(); m.visible = true; reed.matrixWorld.decompose(m.position, m.quaternion, m.scale); return m; }; // a copy that falls by itself
  g.flop = v => { S.sq.v -= v; S.ear.v += v * 1.4; S.puff.v += v * 2; };
  g.pose = (dt, s) => { // s: speed, grounded, pitch, charge, roar, sit, hold(0..1), swim, dive, glide, lean, staff, vel, bank, plunge, kind
    const t = U.uTime.value, v = s.vel || V(); if (dt > 0) { const r = clamp(angDiff(st.yaw, g.rotation.y) / dt, -9, 9); st.rate = damp(st.rate, r, 12, dt); st.yaw = g.rotation.y; }
    st.ph += dt * (4 + s.speed * 1.5);
    const w = ease('w', sat(s.speed / 6), 8, dt), air = ease('air', s.grounded || s.swim ? 0 : 1, 10, dt), X = ease('sw', s.swim ? 1 : 0, 6, dt), gl = ease('gl', s.glide ? 1 : 0, 13, dt), lean = ease('lean', s.lean || 0, 6, dt), Q = ease('roar', s.roar ? 1 : 0, 12, dt), dn = s.down >= 0 ? s.down : -1, wk = s.wake > 0 ? s.wake : 0, lose = dn >= 0 || wk > 0, Z = ease('sit', (dn < 0 ? s.sit || wk > .45 : dn > .95) ? 1 : 0, dn >= 0 || wk ? 9 : 3, dt), H = ease('hold', s.sit || lose || s.roar || s.swim || s.plunge ? 0 : s.hold, 20, dt), PL = ease('pl', s.plunge ? 1 : 0, 16, dt), ch = ease('ch', s.charge || 0, 14, dt), LD = ease('ld', s.load >= 0 && !s.swim && !s.glide && !s.plunge && !s.roar ? 1 : 0, 12, dt), bl = st.bl = Math.max(0, (st.bl || 0) - dt * 3.4), hit = Math.sin(Math.min(1, bl) * Math.PI) * .5 + bl * .5, yum = st.yum = Math.max(0, (st.yum || 0) - dt * 1.6); st.H = H; const ld0 = LD * (1 - H);
    const sn = Math.sin(st.ph), cs = Math.cos(st.ph), hop = Math.abs(sn), amp = w * (1 - air) * (1 - X), bank = S.wingR.step(dt, (s.bank || 0) * gl), swing = S.swing.step(dt, bank), vy = v.y || 0, br = Math.sin(t * 2.1);

    /* squash and stretch, and a chest that fills with breath */
    const q = 1 + clamp(S.sq.step(dt, 0), -.28, .28) + clamp(vy * .012, -.07, .11) * air + (hop - .5) * amp * .08; root.scale.set(SZ / Math.sqrt(q), SZ * q, SZ / Math.sqrt(q));
    st.roll = s.plunge ? st.roll + dt * 15 : damp(angDiff(0, st.roll), 0, 12, dt); // it dives as a rolling cannonball
    root.position.y = hop * amp * .10 - X * .55 - Z * .16 + PL * .2; all.rotation.set(-X * .75 - gl * .12, -H * SIDE, cs * amp * .06 - lean * .18 - swing * .9 * gl); all.position.y = PL * .9; root.position.y -= PL * .9; if (st.roll) all.rotation.x -= st.roll;
    const k1 = 1 + ch * .11 - hit * .05 + Q * .08 + br * .008; B.chest.scale.setScalar(k1); B.head.scale.setScalar(1 / k1);
    const hipX = -w * .16 * (1 - X) - H * .05, chX = -w * .10 * (1 - X) + clamp(s.pitch, -1, 1) * .32 * H + Q * .22 - Z * .10 + ch * H * .16 - hit * .26; F.turn('hips', hipX, cs * amp * .16, cs * amp * .05); F.turn('chest', chX, -cs * amp * .26, -cs * amp * .06);
    F.turn('head', hx = clamp(s.pitch, -1, 1) * .20 * (.4 + .6 * H) * (1 - PL) + w * .20 * (1 - X) + Q * .18 - ld0 * .22 + X * .55 + br * .012 + ch * H * .05 - hit * .10 + Math.sin(yum * 26) * .05 * yum + PL * -.5, cs * amp * .10 + Math.sin(t * .37) * .12 * (1 - w) * (1 - H), Math.sin(t * .53) * .04 * (1 - w) - cs * amp * .04);
    mouth.copy(mouth0).sub(neck).applyAxisAngle(X1, hx).add(neck);
    for (const [n, d] of [['R', 1], ['L', -1]]) { const up = Math.max(0, cs * d) * amp, sw = sn * d * amp; F.turn('leg' + n, sw * (.40 - H * .10) + H * (1 - w) * d * .20 * (1 + hit) + air * (1 - gl) * (d > 0 ? .7 : -.3) + X * Math.sin(t * 8) * d * .5 + Z * 1.35 + PL * 1.5 + gl * Math.sin(t * 5 + d) * .15, 0, d * (Z * .25 + PL * .1)); B['leg' + n].position.y = home['leg' + n].y + up * .045; F.turn('foot' + n, sw * .45 - up * .5 + air * .3 - X * .8, 0, 0); { const f = B['foot' + n], o = home['foot' + n]; f.position.set(o.x, o.y + up * .02, o.z - sw * .062); } /* the trouser leg swings a little, the foot strides out from under it, so the hem is never dragged along */ }

    /* Losing: she reels on her feet, her ears sink, she drops onto her seat like a cushion, nods, and rolls over on her side. wake runs it backward: from 1, lying, to 0,
       on her feet, with a shake that starts at the head and runs down to the tail */
    const reel = dn >= 0 ? smooth(0, .15, dn) * (1 - smooth(.85, 1.1, dn)) : 0, tipTo = dn >= 0 ? (dn > 2.0 ? 1 : .10 * Math.sin((dn - 1.1) * 4.2) * smooth(1.1, 1.4, dn)) : wk > .62 ? 1 : 0, tip = S.tip.step(dt, tipTo), droop = ease('droop', dn >= 0 ? smooth(.1, 1.1, dn) : wk > .5 ? 1 : 0, 7, dt), nod = dn >= 0 ? smooth(1.2, 1.9, dn) : smooth(.5, .7, wk), shk = wk > 0 ? Math.sin(Math.PI * sat((.62 - wk) / .5)) : 0;
    if (lose || Math.abs(tip) > .002) {
      const a = dn * 6.4, sh = Math.sin(t * 34) * shk; all.rotation.z += Math.sin(a) * .26 * reel + tip * 1.32 + sh * .10; all.rotation.x += Math.cos(a * .5) * .16 * reel; all.position.x = Math.sin(a) * .07 * reel + tip * .16; all.position.y += Math.max(0, Math.sin(tip * 1.32)) * .22;
      for (const [n, d] of [['R', 1], ['L', -1]]) { const u = Math.max(0, Math.sin(a) * d) * reel; B['leg' + n].position.y += u * .06; B['leg' + n].rotation.x += u * .7; B['leg' + n].rotation.x -= tip * (d > 0 ? .55 : .25); }
      B.head.rotation.x -= nod * .30 - tip * .10; B.head.rotation.z += -Math.sin(a - .8) * .30 * reel - tip * .28; B.head.rotation.y += Math.sin(t * 34 + .9) * .42 * shk + Math.sin(a * .7) * .2 * reel; B.chest.rotation.y += Math.sin(t * 34) * .22 * shk;
    } else all.position.x = 0;

    /* hands, in the chest's space. These arms carry, load, glide and roar; the raised arms of the other figure hold the reed to the lips */
    const A = cs * amp; tr.set(.235, .015 + hop * amp * .03, -.05 + A * .15); tl.set(-.235, .015 + hop * amp * .03, -.05 - A * .15); const mix = (k, x, y, z, x2, y2, z2) => { if (k > .001) { tr.lerp(dv.set(x, y, z), k); tl.lerp(dv.set(x2, y2, z2), k); } };
    mix(air * (1 - gl), .30, .22 - vy * .008, -.04, -.30, .22 - vy * .008, -.04); { const a = Math.sin(t * 6); mix(X, .22, .24 + a * .06, -.16, -.22, .24 - a * .06, -.16); }
    mix(gl, .265, .27, -.10, -.265, .27, -.10); mix(Q, .30, .20, -.05, -.30, .20, -.05); mix(PL, .16, .10, -.17, -.16, .10, -.17);
    if (lose) { mix(reel, .34, .14 + Math.sin(dn * 6.4) * .10, -.06, -.34, .14 - Math.sin(dn * 6.4) * .10, -.06); mix(nod * (1 - sat(tip)), .19, -.05, -.15, -.19, -.05, -.15); mix(sat(tip), .17, .06, -.20, -.13, .02, -.19); }
    const ld = ld0, take = ld * Math.sin(Math.PI * sat(((s.load || 0) - .15) / .7)); if (ld > .001) tl.lerp(dv.set(-.20, .02, -.10), ld); // loading: the left hand fetches a dart and drops it in at the mouth end
    const free = Math.max(gl, PL, Z, dn > .5 || wk > .3 ? 1 : 0), RR = .030, gripR = Math.max(1 - free, gl), gripL = gl; // RR: from the middle of the reed to the middle of the hand
    /* carried: the fist hangs with the palm turned in; as a staff: the fist points forward; */
    fr.set(.10, -1, -.10); nr.set(-1, -.1, 0); if (s.staff) { fr.set(-.25, 0, -1); nr.set(-1, 0, .25); tr.set(.245, .10, -.13); } else if (!free) { tr.lerp(dv.set(.225, .005 + hop * amp * .03, -.02 + A * .10), 1); if (ld > .001) { tr.lerp(dv.set(.20, .06, -.24), ld); fr.lerp(dv.set(-.68, -.70, -.20), ld); nr.lerp(dv.set(-.1, .3, .95), ld); tl.lerp(dv.copy(reed.position).add(_b.set(-.075, .02, -.02)), take); } }
    fl.set(-.1, -1, -.1); nl.set(1, -.1, 0); fr.normalize(); nr.normalize(); fl.normalize(); nl.normalize();
    if (Q > .001 && !free) { tr.lerp(dv.set(.33, .27, -.04), Q); fr.lerp(dv.set(.35, 1, 0), Q); nr.lerp(dv.set(-1, .35, 0), Q); fr.normalize(); nr.normalize(); } // a roar lifts the reed high
    const mun = Math.min(1, yum * 3) * (1 - H) * (1 - ld); if (mun > .01) { tl.lerp(dv.copy(mouth).add(_b.set(-.060, -.105 + Math.sin(yum * 26) * .010, -.075)), mun); fl.lerp(_b.set(.45, .88, .1).normalize(), mun).normalize(); } berry.visible = mun > .5; if (berry.visible) { berry.position.copy(mouth).add(_b.set(-.010, -.045, -.045)); berry.scale.setScalar(.45 + yum * .55); }
    if (gl > .5 && !Q) { fr.set(-.75, .3, -.6); nr.set(-.6, 0, .75); fl.set(.75, .3, -.6); nl.set(.6, 0, .75); fr.normalize(); nr.normalize(); fl.normalize(); nl.normalize(); }
    const off = s.staff ? .34 : lerp(.25, .20, ld); /* how far the mouth end lies behind the right hand */ if (ld > .5) rq.setFromUnitVectors(_a.set(0, 0, 1), _b.set(-.90, .34, .12).normalize()); else rq.setFromEuler(re.set(s.staff ? Math.PI / 2 - .06 : .05 - (hipX + chX) * .7 + X * .5, .04, 0));
    const k = dt > 0 ? 1 - Math.exp(-24 * dt) : 1; aR.to(tr, fr, nr, gripR, k); aL.to(tl, fl, nl, gripL, k);

    /* the reed: at the lips to blow; otherwise it runs through the right fist, level when carried, upright as a staff */
    reed.quaternion.slerp(rq, dt > 0 && !(st.aimed && H <= .3) /* let go of the lips, it is at her side at once instead of sweeping through her leg */ ? 1 - Math.exp(-18 * dt) : 1); _d.set(0, 0, 1).applyQuaternion(reed.quaternion); aR.palm(rd, RR); rd.addScaledVector(_d, off); reed.position.copy(rd); // the reed never leaves the right hand
    if (gl > .5) { aR.close(aR.palm(rd, RR), _d.set(.28, 1, .05).normalize()); aL.close(aL.palm(rd, RR), _d.set(-.28, 1, .05).normalize()); } else { aR.close(reed.position, _d); aL.close(reed.position, _d); } // under the leaf the hands hold its two stalks
    stalks.forEach((m, i) => { m.visible = gl > .5 && H < .5; if (m.visible) { (i ? aL : aR).palm(m.position, RR); m.rotation.z = i ? .28 : -.28; } }); seed.visible = ld > .5 && s.load > .12 && s.load < .52; if (seed.visible) seed.position.copy(aL.pos).addScaledVector(aL.f, .06);
    reed.visible = gl * (1 - H) < .5 && Z < .4 && !(dn > .5) && !(wk > .3) && PL < .5; poms.forEach((m, i) => (m.visible = ['thorn', 'frog', 'fire'][i] === (s.kind || 'thorn')));

    /* while the reed is at her lips the other figure stands in: same bones, her own raised arms turned a little toward the reed */
    const eat = mun > .35 && H < .3 && !gl && !s.swim, on = !!Fa && (H > .3 || eat); if (Fa && Fa.mesh.visible !== on) { Fa.mesh.visible = sleeves[0].m.visible = sleeves[1].m.visible = on; chin.visible = !on; F.mesh.geometry.setDrawRange(0, on ? FIG.hero.ring : Infinity) /* body and scarf stay, head and arms are the other figure's */; } st.aimed = on;
    const wrist = on ? WR : null; if (on) {
      const e = eat ? 1 : smooth(.24, .40, H), rel = eat ? 0 : clamp(s.pitch, -1, 1) * .9 - hipX - chX + hit * .10, yaw = eat ? 0 : SIDE * .84; if (!eat) B.head.quaternion.premultiply(rq.setFromEuler(re.set(rel * .6, HY * e, 0))); mouth.copy(LIPS).sub(neck).multiplyScalar(B.head.scale.x).applyQuaternion(B.head.quaternion).add(neck);
      rq.setFromEuler(re.set(rel, yaw, 0)); if (eat) { reed.visible = false; berry.position.copy(mouth).add(_b.set(0, -.014, -.052)); } reed.quaternion.slerp(rq, e); reed.position.lerp(mouth, e); _d.set(0, 0, 1).applyQuaternion(reed.quaternion); // the reed travels from her side to her lips
      for (const [n, d] of [['R', 1], ['L', -1]]) { // each forearm turns with the reed, and its fist is set round the reed: the near one by the lips, the other farther out
        const b = Fa.B['fore' + n], h = Fa.home['fore' + n]; b.quaternion.setFromEuler(re.set(rel * .7, yaw * .5, 0)); _a.set(d * -.073, .118, -.125).applyQuaternion(b.quaternion); if (eat) _b.copy(mouth).add(_e.set(d * .044, -.034, -.036)); else _b.copy(mouth).addScaledVector(_d, d > 0 ? -.078 : -.165).add(_e.set(d * GRIP.x, GRIP.y, 0));
        b.position.copy(h).add(_b.sub(h).sub(_a).multiplyScalar(e)); _b.copy(b.position).addScaledVector(_a, .86); /* the wrist */ WR[d > 0 ? 0 : 1].copy(_b); WR[d > 0 ? 2 : 3].copy(_a).normalize(); sleeves[d > 0 ? 0 : 1].set(_s.set(d * .125, .395, -.030).sub(chest0), _e.copy(b.position).addScaledVector(_a, -.25).add(_s2.set(d * .050, -.050, -.075)), _b, Y1); }
      aR.hide(); aL.hide(); }

    if (wear) wear(dt, aR, aL, on, wrist, st.rate, vy);
    /* what follows late */
    const dvy = clamp(vy - st.vy, -4, 4); st.vy = vy; const ear = S.ear.step(dt, clamp(-vy * .07, -.35, 1.1) * air + w * .22 + Q * 1.15 + (st.ow || 0) * .9 + hop * amp * .25 + gl * .5 + ch * H * .55, -dvy * .5); for (const [n, d] of [['R', 1], ['L', -1]]) F.turn('ear' + n, -w * .55 - gl * .75 - hit * (d > 0 ? .3 : .8) - (d > 0 ? H * .55 : 0) + droop * DROOP[0], 0, d * (droop * DROOP[1] + Math.sin(t * 34 + 1.4) * .5 * shk + ear * (d > 0 ? .8 - H * .75 : .8) + Math.sin(t * 1.3 + d) * .04 + Math.max(0, Math.sin(t * .9 + d) - .96) * 5));
    const wag = S.wag.step(dt, clamp(st.rate * .16, -.8, .8)); F.turn('tail', S.bob.step(dt, clamp(-vy * .05, -.5, .5) * air + hop * amp * .25, -dvy * .3) - gl * .2, wag + sn * amp * .28 + Math.sin(t * 5) * .10 * (1 - w), 0);
    const lift = clamp(.16 + w * .62 + gl * .75 + clamp(-vy * .09, -.3, 1.5) * air + X * .8, 0, lerp(1.6, .95, Math.max(gl, w))); for (const e of ends) { // thick wool: it follows late, overshoots and settles; the wave that runs down it is slow and grows toward the hem
      const mv = Math.max(w, gl, air), lf = e.lift.step(dt, lift + e.side * .05), sw = e.sway.step(dt, e.side * (.10 + .16 * mv) + wag * .45 - clamp(st.rate, -5, 5) * .05), wave = .025 + .11 * mv, L = e.L;
      e.e.set(u => { const q = Math.min(u, 1.2), an = .08 + lf * Math.sqrt(q) + Math.sin(t * 4.6 - q * 3.4 + e.side) * wave * q; return [-Math.cos(an) * q * L, Math.sin(an) * q * L + .030 * Math.sin(Math.min(1, q) * Math.PI)]; }, u => sw * u * L + Math.sin(t * 2.6 - u * 2.6 + e.side) * .014 * u); }
    PLUSH.uPuff.value = clamp(S.puff.step(dt,  eat ? .85 + .2 * Math.sin(yum * 26) : on ? .78 + .30 * ch - hit * .15 : .78), 0, 1.25);
    if (on) for (const b of Fa.rest) if (b.name.slice(0, 4) !== 'fore' && B[b.name]) { const q = B[b.name], z = Fa.B[b.name]; z.quaternion.copy(q.quaternion); z.scale.copy(q.scale); z.position.copy(Fa.home[b.name]).add(q.position).sub(home[b.name]); }
    st.bk = (st.bk === undefined ? 2 : st.bk) - dt; if (st.bk < -.16) st.bk = rnd(1.6, 4.5); st.ow = Math.max(0, (st.ow || 0) - dt * 2.2); const face = Q > .5 ? 2 : dn >= 0 && dn < 1.35 || st.ow > .1 ? 4 : bl > .12 || yum > .1 || s.sit || dn >= 0 || wk > .5 ? 1 : wk > .02 && wk < .16 ? 3 : (air > .5 && !PL && vy > .5) || (gl > .5 && H < .5) ? 3 : st.bk < 0 ? 1 : 0; PLUSH.uFace.value = face; // 1 eyes shut, 2 roaring, 3 happy, 4 hurt
    st.wet = s.swim ? 1 : Math.max(0, st.wet - dt * .28); PLUSH.uWet.value = smooth(0, .8, st.wet);
    wing.visible = gl > .04; wing.scale.set(Math.max(.02, gl ** .7), .6 + .4 * gl, Math.max(.02, gl)); wing.rotation.set(.34 + Math.sin(t * 2.3) * .04 - clamp(vy, -4, 6) * .02, 0, -(bank - swing * .6) * .7 + Math.sin(t * 1.7) * .03);
  };
  return g;
}
