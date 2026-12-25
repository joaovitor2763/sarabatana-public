'use strict';
/* How things meet: darts and posts, goblins thrown about, water, blasts, and the moves that use them. Goblins decide and walk in goblins.js;
   what is done to them by others happens here, after they have moved. */

/* ---------- questions about the world ---------- */
const wetAt = (x, z) => W.depth(x, z) > .1;
/* where something that floats comes to rest: the ground, or the water over it. draught: how deep it sits */
const floatY = (x, z, draught = 0) => { const h = W.height(x, z); return W.depth(x, z) > draught ? Math.max(h, W.waterY - draught) : h; };
/* what a goblin stands on. Out of its depth it swims, chin above the water */
function footing(g) {
  const p = g.pos, h = W.ground(p.x, p.z, p.y), y = W.waterY - .58 * g.size; g.swim = W.depth(p.x, p.z) > .62 * g.size && h < y; return g.swim ? y + Math.sin(g.age * 3 + g.ph) * .03 * g.size : h;
}
/* the river runs from the lake to the overlook and carries whatever floats */
function current(x, z, o) {
  const d = Math.abs(x - W.streamX(z)), k = smooth(6.5, 2, d) * smooth(1, 1.25, W.lakeD(x, z)) * 1.5, s = (W.streamX(z + 1) - W.streamX(z - 1)) / 2, l = Math.hypot(s, 1); return o.set(s / l * k, 0, k / l);
}
/* how thick a thing is at each height, measured on its model: shares of its collision radius, one every `step` (for a thing of size 1).
   A dart follows this shape; feet only need the plain radius */
const FORM = {
  paineira: { step: .5, r: [1, 1.05, 1.08, 1.06, 1.02, .93, .77, .69, .66] }, leafy: { step: .5, r: [1.2, 1.08, .88, .62, .42, .42] }, rock: { geo: () => PROP.rock.near }, menhir: { geo: () => PROP.menhir.near }, house: { geo: () => PROP.house.near }, hut: { geo: () => PROP.hut.near }, mushhouse: { geo: () => PROP.house_mushroom.near }, stumphouse: { geo: () => PROP.house_stump.near }, twinhouse: { geo: () => PROP.house_twin.near }, conehouse: { geo: () => PROP.house_cone.near }, spire: { geo: () => PROP.spire.mid }, burrow: { geo: () => PROP.burrow.mid }, stump: { geo: () => PROP.stump.mid }, totem: { geo: () => PROP.totem.mid }
};
/* stones lean and houses have corners, so theirs is read from the model itself: the reach from the middle in SIDES directions, one ring every `step` */
const SIDES = 24, _p1 = V(), _p2 = V(), _p3 = V();
function outline(f) {
  const g = f.geo(), a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count; let top = 0; for (let i = 0; i < a.count; i++) top = Math.max(top, a.getY(i)); f.rows = 16; f.step = top / f.rows; f.far = 0; const o = f.ring = new Float32Array((f.rows + 1) * SIDES), P3 = [V(), V(), V()];
  for (let i = 0; i < n; i += 3) {
    for (let j = 0; j < 3; j++) P3[j].fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j); const lo = Math.min(P3[0].y, P3[1].y, P3[2].y), hi = Math.max(P3[0].y, P3[1].y, P3[2].y);
    for (let k = Math.max(0, Math.ceil(lo / f.step - .5)); k < f.rows && (k + .5) * f.step <= hi; k++) { // this ring cuts the triangle along a line
      const y = (k + .5) * f.step, e = []; for (let j = 0; j < 3; j++) { const p = P3[j], q = P3[(j + 1) % 3]; if ((p.y <= y) !== (q.y <= y)) { const t = (y - p.y) / (q.y - p.y); e.push(lerp(p.x, q.x, t), lerp(p.z, q.z, t)); } } if (e.length < 4) continue;
      const m = 1 + Math.ceil(Math.hypot(e[2] - e[0], e[3] - e[1]) / f.step * 3); for (let u = 0; u <= m; u++) { const x = lerp(e[0], e[2], u / m), z = lerp(e[1], e[3], u / m), r = Math.hypot(x, z), c = k * SIDES + (Math.round(Math.atan2(z, x) / TAU * SIDES) + SIDES) % SIDES; if (r > o[c]) o[c] = r; if (r > f.far) f.far = r; }
    }
  }
}
function reach(f, s, y, x, z) {
  const h = (y - s.y) / (f.step * s.k) - .5; if (h > f.rows) return 0; const a = ((Math.atan2(z, x) + (s.ry || 0)) / TAU % 1 + 1) % 1 * SIDES, i = a | 0, u = a - i, k = Math.max(0, Math.floor(h)), at = q => lerp(f.ring[q * SIDES + i % SIDES], f.ring[q * SIDES + (i + 1) % SIDES], u); return (s.w || s.k) * lerp(at(k), at(Math.min(k + 1, f.rows)), clamp(h - k, 0, 1));
}
const girth = (s, y, x, z) => { const f = FORM[s.form]; if (!f) return y < s.top ? s.r * .95 : 0; if (f.geo) return reach(f, s, y, x, z); const k = Math.max(0, (y - s.y) / (f.step * s.k)), i = k | 0, n = f.r.length - 1; return s.r * (i >= n ? f.r[n] : lerp(f.r[i], f.r[i + 1], k - i)); };
/* how far a post keeps feet, bodies and the camera from its middle, on the side (x, z). A house is not round, so it holds its own walls:
   the widest it gets between shin and chest, a little smoothed so that nobody jerks along a corner */
function walls(s) {
  const l = []; for (let i = 0; i < SIDES; i++) { const a = i / SIDES * TAU; let m = 0; for (let y = .3; y < 1.5; y += .3) m = Math.max(m, girth(s, s.y + y, Math.cos(a), Math.sin(a))); l.push(m); }
  s.wall = l.map((v, i) => Math.max(s.fit ? .16 : 1, (v * 2 + l[(i + 1) % SIDES] + l[(i + SIDES - 1) % SIDES]) / 4 - .1));
}
/* the same for anything else that stands on the ground, read from the thing itself as it stands there: its roots, its foot, what leans out of it.
   Only what is too high to step over and not above her head counts, and `lim` keeps two feet of one arch apart */
const SKIN = { fir: () => GEO.fir[0], firB: () => GEO.firB[0], firC: () => GEO.fir[0], fir0: () => GEO.fir0, great: () => GEO.great, pillar0: () => GEO.pillar[0], pillar1: () => GEO.pillar[1], palm: () => PROP.palm.mid, roots: () => GEO.roots[1], leafy: () => PROP.tree.mid, arch: () => PROP.arch.mid, burrow: () => PROP.burrow.mid, lantern: () => PROP.lantern.mid, stump: () => PROP.stump.mid, totem: () => PROP.totem.mid, stone: () => PROP.rock.mid, menhir: () => PROP.menhir.mid };
function skin(s) {
  const it = s.skin || s.it, geo = SKIN[it.n]; if (!geo) return; const g = geo(), a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, o = new T.Object3D(), l = new Float32Array(SIDES), y0 = s.base + .38, y1 = y0 + 1, lim = s.lim || 1e9;
  o.position.set(it.x, it.y, it.z); o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ'); o.scale.set(it.sx || it.s, it.sy || it.s, it.sz || it.s); o.updateMatrix(); const p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { _p1.fromBufferAttribute(a, i).applyMatrix4(o.matrix); p[i * 3] = _p1.x - s.x; p[i * 3 + 1] = _p1.y; p[i * 3 + 2] = _p1.z - s.z; }
  for (let i = 0; i < n; i += 3) for (let j = 0; j < 3; j++) { // along each edge
    const u = (ix ? ix.getX(i + j) : i + j) * 3, v = (ix ? ix.getX(i + (j + 1) % 3) : i + (j + 1) % 3) * 3, ya = p[u + 1], yb = p[v + 1]; if (Math.max(ya, yb) < y0 || Math.min(ya, yb) > y1) continue; const m = 1 + Math.ceil(Math.hypot(p[v] - p[u], p[v + 2] - p[u + 2], yb - ya) / .15);
    for (let k = 0; k <= m; k++) { const t = k / m, y = lerp(ya, yb, t); if (y < y0 || y > y1) continue; const x = lerp(p[u], p[v], t), z = lerp(p[u + 2], p[v + 2], t), r = Math.hypot(x, z), c = (Math.round(Math.atan2(z, x) / TAU * SIDES) + SIDES) % SIDES; if (r < lim && r > l[c]) l[c] = r; } }
  s.over = y1 + .1; s.wall = Array.from(l, (v, i) => Math.min(s.cap || 1e9, Math.max(s.r * .9, (v * 2 + l[(i + 1) % SIDES] + l[(i + SIDES - 1) % SIDES]) / 4 - .06))); // `cap`: never so wide that it closes the path beside it
}
const berth = (s, x, z, y) => { if (!s.wall || y > s.over) return s.r; const a = (Math.atan2(z, x) / TAU + 1) % 1 * SIDES, i = a | 0; return lerp(s.wall[i % SIDES], s.wall[(i + 1) % SIDES], a - i); };
/* the first post a straight flight of length L meets, or null. Posts have a round side; the plain ones have a flat top */
const HIT = { t: 0, s: null, nx: 0, ny: 0, nz: 0 };
function sweep(p, d, L, pad = 0) {
  let best = L; HIT.s = null; const hx = d.x * L / 2, hz = d.z * L / 2, a = d.x * d.x + d.z * d.z;
  W.near(p.x + hx, p.z + hz, Math.hypot(hx, hz) + pad + .1, s => {
    const form = FORM[s.form]; if (form && form.geo && !form.ring) outline(form); const r = (form ? form.geo ? form.far * (s.w || s.k) : s.r * 1.5 : s.r * .95) + pad, top = s.top + pad, ox = p.x - s.x, oz = p.z - s.z, c = ox * ox + oz * oz - r * r, b = ox * d.x + oz * d.z, q = b * b - a * c; let t = 0;
    if (c > 0) { if (b >= 0 || q < 0 || a < 1e-9) return; t = (-b - Math.sqrt(q)) / a; if (t > best) return; }
    const out = a > 1e-9 && q > 0 ? Math.min(best, (-b + Math.sqrt(q)) / a) : best;
    if (form) { // walk through the space around it until the shape itself is met
      const inside = u => { const x = ox + d.x * u, z = oz + d.z * u, g = girth(s, p.y + d.y * u, x, z) + pad; return g > pad && Math.hypot(x, z) < g; };
      let hit = inside(t); for (; !hit && t < out;) { t = Math.min(out, t + .09); if (inside(t)) { hit = true; let lo = t - .09; for (let i = 0; i < 4; i++) { const m = (lo + t) / 2; if (inside(m)) t = m; else lo = m; } } } if (!hit) return;
      const x = ox + d.x * t, z = oz + d.z * t, l = Math.hypot(x, z) || 1, up = s.stone ? .45 : 0, n = Math.hypot(1, up); HIT.nx = x / l / n; HIT.nz = z / l / n; HIT.ny = up / n;
    } else if (p.y + d.y * t < top) { if (c <= 0 && p.y > top - .3 && d.y < 0) { HIT.nx = HIT.nz = 0; HIT.ny = 1; } else { const x = ox + d.x * t, z = oz + d.z * t, l = Math.hypot(x, z) || 1; HIT.nx = x / l; HIT.nz = z / l; HIT.ny = 0; } }
    else { if (d.y >= 0) return; t = (top - p.y) / d.y; if (t > out) return; HIT.nx = HIT.nz = 0; HIT.ny = 1; }
    best = t; HIT.t = t; HIT.s = s;
  });
  return HIT.s ? HIT : null;
}
/* the distance at which a flight that ends under the ground went into it */
function groundHit(p, d, L) { let a = 0, b = L; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (p.y + d.y * m < W.height(p.x + d.x * m, p.z + d.z * m)) b = m; else a = m; } return b; }
/* nothing solid between two points */
function clearWay(a, b) {
  const L = _p2.subVectors(b, a).length(); if (L < .5) return true; _p2.divideScalar(L); if (sweep(a, _p2, L - .3)) return false;
  for (let t = 1; t < L - .5; t += 1.2) if (a.y + _p2.y * t < W.height(a.x + _p2.x * t, a.z + _p2.z * t)) return false; return true;
}
const sees = g => clearWay(g.headAt(V()), _p3.set(P.pos.x, P.pos.y + 1.3, P.pos.z));
/* outside the picture, so she can't know that it is about to strike */
const unseen = g => { const dx = g.pos.x - camera.position.x, dz = g.pos.z - camera.position.z, a = Math.abs(angDiff(P.yaw, Math.atan2(-dx, -dz))); return a > Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + .06; };

/* ---------- where a goblin can be hit ---------- */
/* Three egg shapes: the head with its hat, the trunk with the shoulders, and the legs. The first two are read from the model
   and ride on its bones, so they stoop, lean and swell with it */
function eggs(F) {
  const a = F.g.attributes, n = a.position.count, B = F.rest.map(b => b.name), egg = (at, own) => {
    const o = F.rest[B.indexOf(at)].at, q = [[], [], []]; for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let j = 0; j < 4; j++) { const k = a.skinWeight.getComponent(i, j); if (k > w) { w = k; b = a.skinIndex.getComponent(i, j); } } if (own.includes(B[b])) { q[0].push(a.position.getX(i) - o.x); q[1].push(a.position.getY(i) - o.y); q[2].push(a.position.getZ(i) - o.z); } }
    const e = q.map(l => { l.sort((x, y) => x - y); return [l[l.length * .02 | 0], l[l.length * .98 | 0]]; }); return { at, c: e.map(x => (x[0] + x[1]) / 2), r: e.map(x => (x[1] - x[0]) / 2 * 1.1) }; };
  return F.eggs = [egg('head', ['head']), egg('chest', ['hips', 'chest', 'armR', 'armL'])];
}
const _hm = new T.Matrix4(), _hp = V(), _hd = V(), HITG = { t: 0, head: false };
/* the first place where a straight flight of length L goes into this goblin, or null */
function hitGob(g, p, d, L) {
  const S = g.size, q = g.g.position, m = _hp.set(q.x - p.x, q.y + .55 * S - p.y, q.z - p.z), k = clamp(m.dot(d), 0, L); if (m.addScaledVector(d, -k).lengthSq() > S * S) return null;
  g.g.updateWorldMatrix(true, true); const F = FIG[g.fk], pad = .08 / S; let best = L, hit = null;
  const test = (mat, c, r, head) => { // in the space of the bone the egg becomes a ball
    _hm.copy(mat).invert(); _hp.copy(p).applyMatrix4(_hm); _hd.copy(p).add(d).applyMatrix4(_hm).sub(_hp); const rx = r[0] + pad, ry = r[1] + pad, rz = r[2] + pad, x = (_hp.x - c[0]) / rx, y = (_hp.y - c[1]) / ry, z = (_hp.z - c[2]) / rz, u = _hd.x / rx, v = _hd.y / ry, w = _hd.z / rz, A = u * u + v * v + w * w, b = x * u + y * v + z * w, e = x * x + y * y + z * z - 1, D = b * b - A * e;
    if (D < 0) return; const t = e < 0 ? 0 : (-b - Math.sqrt(D)) / A; if (t < 0 || t > best) return; best = t; hit = HITG; HITG.t = t; HITG.head = head; };
  for (const e of F.eggs || eggs(F)) test(g.fig.B[e.at].matrixWorld, e.c, e.r, e.at === 'head'); const w = .17 * Math.sqrt(g.t.tw || 1); test(g.g.matrixWorld, [0, .16, 0], [w, .2, w], false); return hit;
}

/* ---------- darts ---------- */
/* aim for where the target will be, and high enough to allow for the fall of the dart */
function aimDart(e, dir, dist, sp, g, target) {
  const o = _p1.copy(e).addScaledVector(dir, dist); if (target) { o.copy(target.bodyAt(_p2)); const t = o.distanceTo(e) / sp; if (!target.air) o.addScaledVector(target.vel, t); }
  const t = o.distanceTo(e) / sp; if (dist < 80 || target) o.y += .5 * g * t * t; return dir.copy(o).sub(e).normalize();
}
/* a dart meets a post. Returns true if it flies on */
function dartOnPost(a, h, d) {
  const s = h.s, dot = d.x * h.nx + d.y * h.ny + d.z * h.nz, pad = s.pad, graze = s.stone && dot > -.38 && a.kind !== 'fire';
  if ((pad || graze) && (a.skips = (a.skips || 0) + 1) <= 3) {
    const v = a.v, k = (pad ? 2 : 1.7) * (v.x * h.nx + v.y * h.ny + v.z * h.nz); v.x -= k * h.nx; v.y -= k * h.ny; v.z -= k * h.nz; if (pad) { a.dmg *= 1.3; pad.t = 0; Snd.at('boing', a.p); } else { v.multiplyScalar(.8); FX.spark(a.p, 0xffe2a8, 5, 3, .06); Snd.at('tick', a.p); }
    a.p.x += h.nx * .05; a.p.y += h.ny * .05; a.p.z += h.nz * .05; a.age = Math.min(a.age, 1); a.hit.clear(); return true;
  }
  struck(s, d.x, d.z, 1.5); if (s.tree || s.thin) FX.leaves(_p1.set(a.p.x, W.height(a.p.x, a.p.z), a.p.z), s.tree ? 3 : 2); return false;
}
function dartOnWater(a, d, L) {
  const t = (W.waterY - a.p.y) / d.y; if (t < 0 || t > L) return false; const x = a.p.x + d.x * t, z = a.p.z + d.z * t; if (!(W.depth(x, z) > .06)) return false; a.p.set(x, W.waterY, z);
  WAKE.press(x, z, .7, 0, .3); for (let i = 0; i < 9; i++) { const q = rnd(TAU), v = rnd(.3, 1.1); FX.emit(x, W.waterY + .04, z, Math.cos(q) * v + d.x, rnd(1.6, 3.6), Math.sin(q) * v + d.z, 0xd9f6fb, rnd(.05, .11), rnd(.4, .7), { g: 10, drag: .5, sh: 3 }); } Snd.at('splash', a.p); return true;
}
/* what else a dart can touch on its way: things in the air, and bushes heavy with berries */
function dartOnThings(a, d, L) {
  for (const s of shots) if (s.age < 90) { const r = s.kind === 'wisp' ? .5 : s.kind === 'boulder' ? .95 : .34; if (segHit(a.p, d, L, s.m.position, r) < 0) continue; s.age = 99; s.shot = 1; const big = s.kind === 'boulder'; addScore(big ? 120 : 40, s.m.position, big ? 'Shattered' : s.kind === 'stone' ? 'Swatted' : ''); FX.spark(s.m.position, 0xffe2a8, big ? 14 : 5, 4, .1); if (big) { P.rage = Math.min(100, P.rage + 10); return true; } if (s.kind === 'stone') return true; }
  for (const b of W.bushes) if (b.full && Math.abs(b.x - a.p.x) < 3 && Math.abs(b.z - a.p.z) < 3 && segHit(a.p, d, L, _p1.set(b.x, b.y + .6, b.z), .75) >= 0) { b.full = false; b.r.visible = false; FX.leaves(b.m.position, 8); Snd.at('leaf', b.m.position); drop('berry', _p1.set(b.x, b.y + .4, b.z)); drop('berry', _p1); }
  return false;
}

/* ---------- goblins thrown about ---------- */
const heavy = g => g.type === 'ogre', busy = g => g.state === 'emerge' || g.state === 'dig' || g.state === 'dead';
function throwGob(g, vx, vy, vz) {
  if (heavy(g) || busy(g)) return; g.said = g.done = 0; g.vel.set(vx, vy, vz); g.air = true; g.thrown = g.thrown || 1; g.fell = 0; const l = Math.hypot(vx, vz) || 1; g.ax = vz / l; g.az = -vx / l; if (!g.turn) g.turn = 0; g.spin = (g.size > 1.9 ? 1.6 : rnd(4.5, 8)) * sat(l / 5); if (g.state !== 'flee') g.set('stun');
}
/* a knock against something hard. The harm is a share of its strength, so it counts for as much in late waves */
function bonk(g, v, tag, at) {
  if (v < 4.2 || !g.alive) return; Snd.at('crash', g.pos); const q = at || g.bodyAt(V()); FX.spark(q, 0xffe2a8, 7, 3, .09); if (g.type === 'bomber' && v > 5) { g.hp = 0; kill(g, { tag, type: 'bonk' }); return; }
  hurtGob(g, g.maxHp * Math.min(.55, (v - 2) * .055) * (g.size > 1.9 ? .5 : 1), { type: 'bonk', tag, at: q });
}
function flyGob(g, dt) {
  const p = g.pos, v = g.vel; g.fell = Math.min(g.fell || 0, v.y);
  if (g.air) {
    g.turn += g.spin * dt;
    W.near(p.x, p.z, g.r + .5, s => { if (s.top <= p.y + .2) return; const ox = p.x - s.x, oz = p.z - s.z, d = Math.hypot(ox, oz) || .01, n = (v.x * ox + v.z * oz) / d; if (d > berth(s, ox, oz, p.y) + g.r * .8 + .12 || n > -1) return; v.x -= 1.45 * n * ox / d; v.z -= 1.45 * n * oz / d; g.spin *= -.6; if (s.pad) { s.pad.t = 0; v.y = Math.max(v.y, 6); Snd.at('boing', p); return; } struck(s, -ox / d, -oz / d, -n * Math.min(1.4, g.size) * .8); bonk(g, -n, 'Bonk'); });
    if (g.alive) for (const o of gobs) if (o !== g && o.alive && !busy(o) && !o.thrown) { const ox = o.pos.x - p.x, oz = o.pos.z - p.z, d = Math.hypot(ox, oz) || .01; if (d > g.r + o.r + .15 || Math.abs(o.pos.y - p.y) > Math.max(g.size, o.size) * .8) continue; const n = (v.x * ox + v.z * oz) / d; if (n < 2.5) continue; const m = g.size ** 2 / (g.size ** 2 + o.size ** 2), u = n * 1.5 * m; v.x -= ox / d * n * 1.4 * (1 - m); v.z -= oz / d * n * 1.4 * (1 - m); o.jolt(_p1.set(ox / d, 0, oz / d), n); throwGob(o, ox / d * u, 2 + u * .35, oz / d * u); bonk(o, n * .9 * Math.min(1, g.size / o.size), 'Bowled over'); bonk(g, n * .6, 'Bowled over'); if (!g.alive) break; }
    return;
  }
  const hit = -g.fell, wet = g.swim; g.thrown = 0; g.fell = 0; g.turn %= TAU; if (g.turn > Math.PI) g.turn -= TAU; if (g.turn < -Math.PI) g.turn += TAU;
  if (wet) { splash(p, sat(hit / 14)); if (g.state === 'stun') { g.cd = 1; g.set('seek'); } return; } if (hit > 5) FX.dirt(p, g.size * .7); if (hit > 9.5) bonk(g, (hit - 5) * .9, 'Long way down'); else if (g.type === 'bomber' && (g.lit || hit > 6)) bonk(g, 6); if (g.alive && g.state !== 'flee') g.set(g.size > 1.9 ? 'stun' : 'sprawl'), g.st = g.size > 1.9 ? 1.4 : 0;
}
/* the tumble itself, over whatever the body is doing */
function spinGob(g, dt) {
  if (!g.turn) return; if (!g.thrown) { g.turn *= Math.exp(-13 * dt); if (Math.abs(g.turn) < .02) { g.turn = 0; return; } }
  const q = g.g, h = .36 * g.size; _spinQ.setFromAxisAngle(_p1.set(g.ax, 0, g.az), g.turn); _p2.set(0, -h, 0).applyQuaternion(_spinQ); q.position.x += _p2.x; q.position.y += _p2.y + h; q.position.z += _p2.z; q.quaternion.premultiply(_spinQ);
}
const _spinQ = new T.Quaternion();
function updateBodies(dt) {
  if (G1.mode !== 'play') { for (const g of gobs) if (g.alive && g.turn) { g.thrown = 0; spinGob(g, dt); } return; }
  for (const g of [...gobs]) {
    if (!g.alive || g.remove) continue; const p = g.pos; if (g.kx || g.kz) { p.x += g.kx * dt; p.z += g.kz * dt; const k = Math.exp(-8 * dt); g.kx *= k; g.kz *= k; if (Math.abs(g.kx) + Math.abs(g.kz) < .05) g.kx = g.kz = 0; } // pushed by a blow
    if (g.swim && !g.air) { current(p.x, p.z, _p1); p.x += _p1.x * dt; p.z += _p1.z * dt; if (!g.wet) splash(p, .15); } g.wet = g.swim;
    for (const v of W.vents) { const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz) || .01; if (d > v.r * .8 || p.y > v.y + 8 || g.size > 1.9 || busy(g) || g.state === 'leap') continue; if (!g.air) throwGob(g, dx / d * 1.5 + g.vel.x * .5, 7, dz / d * 1.5 + g.vel.z * .5); else if (g.thrown) { g.vel.y = damp(g.vel.y, 9, 4, dt); g.vel.x += dx / d * 5 * dt; g.vel.z += dz / d * 5 * dt; } }
    if (g.thrown) flyGob(g, dt); if (!g.alive) continue;
    if (g.state === 'charge') for (const o of gobs) if (o !== g && o.alive && !heavy(o) && o.size < g.size && !o.thrown && !busy(o)) { const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < g.r + o.r + .2 && dx * g.vel.x + dz * g.vel.z > 0) { throwGob(o, g.vel.x * .7 + dx / d * 3, 5, g.vel.z * .7 + dz / d * 3); bonk(o, 5.5, 'Trampled'); } }
    /* bodies take up room */
    if (!g.air && !busy(g)) for (const o of gobs) { if (o === g || !o.alive || o.air || busy(o)) continue; const dx = p.x - o.pos.x, dz = p.z - o.pos.z, m = (g.r + o.r) * .95; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz) || .01; if (d < m) { const k = (m - d) * o.size ** 2 / (g.size ** 2 + o.size ** 2) * Math.min(1, 14 * dt); p.x += dx / d * k; p.z += dz / d * k; } }
    if (!g.air && !busy(g) && g.size <= 1.5) { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz) || .01, m = g.r + .38; if (d < m && Math.abs(p.y - P.pos.y) < 1.2) { const k = (m - d) * Math.min(1, 18 * dt); p.x += dx / d * k; p.z += dz / d * k; } }
    spinGob(g, dt);
  }
  for (const w of FX.waves) { w.g = w.g || new Set(); for (const g of gobs) if (g.alive && !heavy(g) && !g.air && !w.g.has(g) && Math.abs(Math.hypot(g.pos.x - w.p.x, g.pos.z - w.p.z) - w.r) < .8) { w.g.add(g); if (g.size < 1.9) { const dx = g.pos.x - w.p.x, dz = g.pos.z - w.p.z, d = Math.hypot(dx, dz) || 1; throwGob(g, dx / d * 3, 4.5, dz / d * 3); } } }
}

/* ---------- blasts ---------- */
function blastPush(p, R, src) {
  WAKE.press(p.x, p.z, R * .9, 1, .4); shockProps(p, R, 12); if (wetAt(p.x, p.z) && p.y < W.waterY + 1.2) splash(p, 1);
  for (const g of gobs) if (g.alive) { g.bodyAt(_p1).sub(p); const l = Math.max(.3, _p1.length() - g.r); if (l > R) continue; const k = 1.15 - .75 * l / R, z = Math.sqrt(g.size), h = Math.hypot(_p1.x, _p1.z) || 1; if (g.size > 1.9) { g.kx = (g.kx || 0) + _p1.x / h * 10 * k / z; g.kz = (g.kz || 0) + _p1.z / h * 10 * k / z; } else throwGob(g, _p1.x / h * 8 * k / z, 9.2 * k / z, _p1.z / h * 8 * k / z); }
  for (const q of items) { _p1.copy(q.m.position).sub(p); const l = _p1.length(); if (l < R) { q.v.x += _p1.x / (l + .3) * 4; q.v.z += _p1.z / (l + .3) * 4; q.v.y = 4; q.m.position.y += .1; } }
  if (src === 'dart' && G1.mode === 'play') { _p1.copy(P.pos).setY(P.pos.y + .6).sub(p); const l = _p1.length(); if (l < R) { const k = 1 - .6 * l / R; P.vel.x += _p1.x / (l + .4) * 7 * k; P.vel.z += _p1.z / (l + .4) * 7 * k; P.vel.y = Math.max(P.vel.y, 0) + 10.5 * k; P.on = false; P.kb = .3; beast.kick(4); } } // her own fire does no harm, but it lifts her
}

/* ---------- what Paina's body does ---------- */
/* coming down on a head: it goes flat and she goes up again */
function stomp() {
  if (P.on || P.swim || P.plunge || P.vel.y > -2.5) return; const p = P.pos;
  for (const g of gobs) if (g.alive && !busy(g) && g.stompT !== undefined ? G1.time - g.stompT > .4 : g.alive && !busy(g)) {
    const d = Math.hypot(p.x - g.pos.x, p.z - g.pos.z), y = p.y - g.pos.y; if (d > g.r + .42 || y > g.size * 1.1 || y < g.size * .55) continue; const v = -P.vel.y; g.stompT = G1.time;
    P.vel.y = I.jump ? 12 : 8.5; P.glide = false; P.air = .01; P.sky = 1.5; P.sta = Math.min(100, P.sta + 25); P.inv = Math.max(P.inv, .25); beast.kick(3.4); buzz(15); Snd.play('boing'); FX.ring(g.headAt(V()), 2.2, 0xffe0a8, .3); G1.stop = REDUCED ? 0 : .04; g.A.sq.v -= 9;
    if (!heavy(g)) { g.vel.x *= .2; g.vel.z *= .2; g.said = g.done = 0; if (g.state !== 'charge') { g.set(g.size > 1.9 ? 'stun' : 'sprawl'); g.st = g.size > 1.9 ? 1.6 : 0; } } hurtGob(g, (15 + v * 1.4) * PK.dmg, { type: 'stomp', tag: 'Stomp', at: g.headAt(V()) }); return;
  }
}
/* a dash goes through a crowd like a ball through skittles */
function shoulder() {
  if (P.dashT <= 0) return; for (const g of gobs) if (g.alive && !busy(g) && g.size < 1.9 && !g.thrown && !P.dashHit.has(g)) { const dx = g.pos.x - P.pos.x, dz = g.pos.z - P.pos.z, d = Math.hypot(dx, dz) || .01; if (d > g.r + .75 || Math.abs(g.pos.y - P.pos.y) > 1.3) continue; P.dashHit.add(g); const z = Math.sqrt(g.size); g.jolt(_p1.set(P.dx, 0, P.dz), 6); throwGob(g, (P.dx * 8.5 + dx / d * 2.5) / z, 4.2 / z, (P.dz * 8.5 + dz / d * 2.5) / z); if (g.type === 'bomber') g.lit = 1; /* sent back, it bursts among its own */ G1.shake = Math.max(G1.shake, .2); buzz(12); hurtGob(g, 9 * PK.dmg, { type: 'dash', tag: 'Shoulder' }); }
}
/* a blow that lands on a dash begun just before it */
function justInTime(from) {
  if (!(P.dodge > 0)) return; P.dodge = 0; P.dashC = Math.min(P.dashC, .25); P.rage = Math.min(100, P.rage + 12 * PK.roar); P.sta = Math.min(100, P.sta + 30); if (!REDUCED) G1.slowT = Math.max(G1.slowT || 0, .32); Snd.play('perfect'); buzz(12); FX.word(eye(V()).setY(P.pos.y + 2.2), 'Just in time', '#8ff3ff', false); G1.score += 50;
}
/* she runs into something. A dash straight at it ends there, with a bump; a jump at something not much too high carries her up */
function meet(o, nx, nz) {
  const v = P.vel, n = -(v.x * nx + v.z * nz); if (n < 1) return;
  if (P.dashT > 0 && n > 15 && !o.pad) { P.dashT = 0; v.x = nx * 5.5; v.z = nz * 5.5; v.y = 3.2; P.on = false; P.kb = .22; G1.shake = Math.max(G1.shake, .28); buzz(18); beast.kick(-3); Snd.play('crash', { vol: .6 }); _p1.set(P.pos.x - nx * .4, P.pos.y + .9, P.pos.z - nz * .4); FX.spark(_p1, 0xffe2a8, 6, 3, .08); FX.puff(_p1, 0xb9a878, 5, 1); struck(o, -nx, -nz, 8); return; }
  const up = o.top - P.pos.y; if (!P.on && !P.swim && !P.plunge && P.dashT <= 0 && up > .4 && up < 1.15 && v.y < 4 && v.y > -5 && !o.lamp) { v.y = Math.sqrt(2 * 20 * (up + .15)); if (P.vaultT === undefined || G1.time - P.vaultT > .5) { P.vaultT = G1.time; beast.kick(2.4); Snd.play('step', { k: 1 }); } }
}
/* slides along what is too steep to climb instead of stopping dead */
function slopeAt(x, z, o) { const e = .35; return o.set((W.height(x + e, z) - W.height(x - e, z)) / (2 * e), 0, (W.height(x, z + e) - W.height(x, z - e)) / (2 * e)); }
const STEEP = 1.35;
function climb(p, ox, oz) {
  const oh = W.height(ox, oz), dx = p.x - ox, dz = p.z - oz, run = Math.hypot(dx, dz); if (run < 1e-5 || (W.height(p.x, p.z) - oh) / run <= STEEP) return; const n = slopeAt(ox, oz, _p1), l = Math.hypot(n.x, n.z) || 1; n.x /= l; n.z /= l; const k = dx * n.x + dz * n.z; p.x = ox + dx - k * n.x; p.z = oz + dz - k * n.z;
  const r2 = Math.hypot(p.x - ox, p.z - oz); if (r2 > 1e-5 && (W.height(p.x, p.z) - oh) / r2 > STEEP) { p.x = ox; p.z = oz; }
}

/* ---------- a warning for what is about to strike from outside the picture ---------- */
function drawThreats(c, cx, cy, w, h) {
  const R = Math.min(w, h) * .27, arrow = (p, k, t) => {
    const a = -angDiff(P.yaw, Math.atan2(-(p.x - P.pos.x), -(p.z - P.pos.z))) - Math.PI / 2, z = (XMAS ? 18 : 13) + 2.5 * Math.sin(t * 16); c.save(); c.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.rotate(a); c.globalAlpha = k; c.beginPath(); c.moveTo(z, 0); c.lineTo(-z * .55, z * .95); c.lineTo(-z * .15, 0); c.lineTo(-z * .55, -z * .95); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#3e2416'; c.stroke(); c.lineWidth = 2; c.strokeStyle = c.fillStyle = '#ff6a2e'; c.fill(); c.stroke(); c.restore();
  };
  if (XMAS) for (const s of shots) if (!s.fort && !s.hit.has(P)) { const p = s.m.position; if (p.distanceToSquared(P.pos) < 900 && unseen({ pos: p }) && (P.pos.x - p.x) * s.v.x + (P.pos.z - p.z) * s.v.z > 0) arrow(p, 1, s.age); } /* a stone in the air, thrown from behind */
  for (const g of gobs) { if (!g.alive || g.raid) continue; /* the factory has an arrow of its own */ const s = g.state, k = s === 'wind' || s === 'aim' || s === 'fuse' ? sat(g.st / .3) : s === 'leap' || s === 'charge' ? 1 : (s === 'cast' && g.type === 'slinger') || s === 'hurl' ? sat(g.st / .5) * .7 : 0; if (!k || !unseen(g) || g.pos.distanceToSquared(P.pos) > 900) continue;
    arrow(g.pos, k, g.st); }
}
