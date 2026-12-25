'use strict';
/* Things that give way: stores that roll, float and burst, thin palms and totems that come down, trees and lanterns that shake.
   Everything stands in the instanced scenery until something hits it. Then it is lifted out of there and gets a body of its own */

const SWAY = { // how each kind answers a knock. a: how far it leans for a knock of 10, f: how fast it swings, d: how soon it is still, fall: the knock that brings it down
  paineira0: { a: .012, f: 15, d: 4 }, paineira1: { a: .014, f: 15, d: 4 }, paineira2: { a: .014, f: 15, d: 4 }, leafy: { a: .035, f: 13, d: 3.2 }, palm: { a: .06, f: 10, d: 2.6 }, palmS: { a: .10, f: 11, d: 2.6, fall: 9 },
  lantern: { a: .13, f: 14, d: 2.8 }, totem: { a: .06, f: 19, d: 4, fall: 14 }, burrow: { a: .012, f: 24, d: 6 }, stump: { a: .012, f: 26, d: 7 }
};
const GOODS = [ // h: height, r: radius, drag: how fast it stops, hp: how many knocks it stands
  { h: .95, r: .40, drag: .55, hp: 3, c: [0xb9774a, 0x8a5733, 0xe0bf88], loot: ['frog', 'fire'], odds: .45 },
  { h: .42, r: .36, drag: 2.4, hp: 2, c: [0xd8a765, 0xe0563f, 0xf6b24a], loot: ['berry'], odds: .6 },
  { h: .62, r: .33, drag: 4.5, hp: 3, c: [0xe9d8b4, 0xcdb58a, 0xfff4da], loot: ['berry', 'frog'], odds: .3 }];
const swings = [], loose = [], falling = [], _up = V(0, 1, 0), _ax = V(), _pv = V(), _qd = new T.Quaternion(), _m0 = new T.Matrix4(), _m1 = new T.Matrix4(), NIL = new T.Matrix4().makeScale(0, 0, 0);

const setAt = (it, m) => { it.m.setMatrixAt(it.i, m); it.m.instanceMatrix.needsUpdate = true; };
const home = it => { if (!it.m0) { it.m0 = new T.Matrix4(); it.m.getMatrixAt(it.i, it.m0); } return it.m0; };
/* out of the scenery: a copy that can go anywhere */
function lift(it) {
  if (it.own) return it.own; const M0 = home(it), src = it.m, m = it.own = new T.InstancedMesh(src.geometry, src.material, 1); m.setMatrixAt(0, M0); if (src.instanceColor) { const c = new T.Color(); src.getColorAt(it.i, c); m.setColorAt(0, c); }
  if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); setAt(it, NIL); return m;
}
const place = (it, m) => { it.own.setMatrixAt(0, m); it.own.instanceMatrix.needsUpdate = true; };

/* a knock of strength k against whatever stands there, going (dx, dz) */
function struck(s, dx, dz, k, by) {
  if (s.goods) { knock(s.goods, dx * k, 1 + k * .22, dz * k, k); return; }
  const it = s.it || s.lamp, w = it && SWAY[it.n]; if (!w || !it.m || it.down) return; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  if (w.fall && k >= w.fall) { topple(s, it, dx, dz); return; }
  let q = swings.find(q => q.it === it); if (!q) { q = { it, w }; swings.push(q); } q.t = 0; q.k = Math.min(1.6, k / 10); q.x = dz; q.z = -dx; if (k > 3) { if (s.tree) FX.leaves(it, Math.min(16, 2 + k)); else if (s.thin) FX.leaves(it, Math.min(8, 1 + k * .5)); }
}
/* the lean of a thing about its own foot */
function leaned(it, x, z, a, sink = 0) { _qd.setFromAxisAngle(_ax.set(x, 0, z), a); _m0.makeRotationFromQuaternion(_qd); _pv.set(it.x, it.y, it.z); _m0.setPosition(_pv.x, _pv.y - sink, _pv.z); return _m0.multiply(_m1.makeTranslation(-_pv.x, -_pv.y, -_pv.z)).multiply(home(it)); }

function topple(s, it, dx, dz) {
  it.down = true; it.ds = s; (W.fell = W.fell || []).push(it); lift(it); W.unsolid(s); for (const m of stuckPool) if (m.parent === scene && Math.hypot(m.position.x - s.x, m.position.z - s.z) < s.r + .45) scene.remove(m); it.m.geometry.boundingBox || it.m.geometry.computeBoundingBox(); const L = it.m.geometry.boundingBox.max.y * (it.sy || it.s) * (it.n === 'palmS' ? .8 : 1);
  let end = Math.PI / 2; for (let k = .3; k <= 1; k += .1) end = Math.min(end, Math.PI / 2 - Math.atan2(W.height(it.x + dx * L * k, it.z + dz * L * k) - it.y - (it.n === 'totem' ? .5 : .15), L * k)); // it comes to rest on the ground where that is
  falling.push({ it, s, dx, dz, L, end: clamp(end, .5, 2.2), a: 0, v: .75, t: 0, hit: 0 }); Snd.at('crash', it); FX.leaves(it, 8); FX.dirt(it, .8);
  if (it.n === 'totem') { addScore(200, _pv.set(it.x, it.y + 1.8, it.z), 'Idol down'); for (const g of gobs) if (g.alive && Math.hypot(g.pos.x - it.x, g.pos.z - it.z) < 18) g.scare(3.5); }
}
function updateFalling(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i], it = f.it; f.t += dt; if (f.a < f.end || f.v < 0) { f.v += (1.2 + 7.5 * Math.sin(Math.min(f.a, 1.57))) * dt; f.a += f.v * dt; }
    if (f.a >= f.end && f.v > 0) { f.a = f.end; if (!f.hit) {
      f.hit = 1; Snd.at('slam', it); G1.shake = Math.max(G1.shake, .4 * sat(1.3 - Math.hypot(it.x - P.pos.x, it.z - P.pos.z) / 22)); for (let k = .25; k <= 1; k += .25) { const x = it.x + f.dx * f.L * k, z = it.z + f.dz * f.L * k; _pv.set(x, W.height(x, z), z); FX.dirt(_pv, .9); if (it.n === 'palmS') FX.leaves(_pv.setY(_pv.y - 2), 4); WAKE.press(x, z, 1.2, 1, .2); }
      for (const g of [...gobs]) if (g.alive && !busy(g)) { const ox = g.pos.x - it.x, oz = g.pos.z - it.z, u = ox * f.dx + oz * f.dz, w = Math.abs(ox * f.dz - oz * f.dx); if (u < .2 || u > f.L + .4 || w > .55 + g.r) continue; if (g.size < 1.9) { g.vel.set(0, 0, 0); g.set('sprawl'); } bonk(g, 9, it.n === 'totem' ? 'Idol down' : 'Timber'); } }
      f.v = f.v > .9 ? f.v * -.22 : 0; if (!f.v) f.v = -1e-9; if (f.v > -.05) f.a = f.end, f.done = 1; }
    if (f.done) f.v = 0, f.a = f.end; const sink = f.t > 16 ? (f.t - 16) * .35 : 0; place(it, leaned(it, f.dz, -f.dx, f.a, sink)); if (sink > 1.4) { scene.remove(it.own); it.own.visible = false; falling.splice(i, 1); }
  }
}
function updateSwings(dt) { for (let i = swings.length - 1; i >= 0; i--) { const q = swings[i], w = q.w; q.t += dt; if (q.it.down) { swings.splice(i, 1); continue; } const e = Math.exp(-q.t * w.d), a = REDUCED ? 0 : w.a * q.k * e * Math.sin(q.t * w.f); setAt(q.it, e < .02 ? home(q.it) : leaned(q.it, q.x, q.z, a)); if (e < .02) swings.splice(i, 1); } }

/* ---------- barrels, baskets and sacks ---------- */
function wakeGoods(g) {
  if (g.live || g.gone) return; const it = g.it, D = GOODS[g.k]; g.live = 1; W.unsolid(g.s); lift(it); g.h = D.h * it.s; g.r = D.r * it.s; if (!g.q) { g.q = new T.Quaternion().setFromAxisAngle(_up, it.ry); g.p = V(it.x, it.y + g.h / 2, it.z); g.v = V(); g.hp = D.hp; } g.still = 0; g.hit = new Set(); if (!loose.includes(g)) loose.push(g);
}
function knock(g, vx, vy, vz, harm = 0) { if (g.gone) return; wakeGoods(g); g.v.x += vx; g.v.y = Math.max(g.v.y, vy); g.v.z += vz; const h = Math.hypot(g.v.x, g.v.z), m = 14; if (h > m) { g.v.x *= m / h; g.v.z *= m / h; } g.still = 0; g.hit.clear(); if (harm > 2) { g.hp -= harm > 9 ? 3 : 1; Snd.at('thud', g.p); if (g.hp <= 0) smash(g); } }
function smash(g) {
  if (g.gone) return; wakeGoods(g); g.gone = 1; const D = GOODS[g.k], p = g.p; scene.remove(g.it.own); loose.splice(loose.indexOf(g), 1); Snd.at('crash', p); FX.puff(p, D.c[1], 6, 1.4);
  for (let i = 0; i < 18; i++) FX.emit(p.x + rnd(-.3, .3), p.y + rnd(-.2, .3), p.z + rnd(-.3, .3), g.v.x * .3 + rnd(-3, 3), rnd(1.5, 5), g.v.z * .3 + rnd(-3, 3), D.c[i % 3], rnd(.08, .22), rnd(.5, 1), { g: 11, drag: .6 }); if (g.k === 2) for (let i = 0; i < 12; i++) FX.emit(p.x, p.y, p.z, rnd(-1.6, 1.6), rnd(.2, 1.6), rnd(-1.6, 1.6), 0xfff4da, rnd(.3, .6), rnd(.6, 1.1), { drag: 2 });
  if (Math.random() < D.odds) drop(pick(D.loot), p);
}
/* how high its middle lies above the ground, for the way it is turned */
const rideOf = g => { const u = Math.abs(_ax.copy(_up).applyQuaternion(g.q).y); return u * g.h / 2 + Math.sqrt(Math.max(0, 1 - u * u)) * g.r; };
function updateGoods(dt) {
  if (G1.mode === 'play') for (const g of W.goods) if (!g.gone) shove(g, dt);
  for (let i = loose.length - 1; i >= 0; i--) {
    const g = loose[i], D = GOODS[g.k], p = g.p, v = g.v; if (!g.live) continue; const wet = W.waterY - W.height(p.x, p.z) > g.r * .8; v.y -= 18 * dt; p.addScaledVector(v, dt); let h = Math.hypot(v.x, v.z);
    if (p.y < -30 || Math.hypot(p.x, p.z) > 104) { g.gone = 1; scene.remove(g.it.own); loose.splice(i, 1); continue; }
    /* what it runs into */
    let out = false; W.near(p.x, p.z, g.r + .2, s => {
      if (s.top <= p.y - g.r * .4) return; const ox = p.x - s.x, oz = p.z - s.z, d = Math.hypot(ox, oz) || .01, m = berth(s, ox, oz, p.y) + g.r; if (d > m) return; p.x = s.x + ox / d * m; p.z = s.z + oz / d * m; const n = -(v.x * ox + v.z * oz) / d; if (n <= 0) return; v.x += 1.4 * n * ox / d; v.z += 1.4 * n * oz / d;
      if (s.pad) { s.pad.t = 0; v.y = 7; Snd.at('boing', p); } else if (n > 2.5) { struck(s, -ox / d, -oz / d, n * .7); if (n > 6) { g.hp--; Snd.at('thud', p); if (n > 10 || g.hp <= 0) out = true; } } });
    if (out) { smash(g); continue; }
    if (h > 3.2 && G1.mode === 'play') for (const o of gobs) if (o.alive && !busy(o) && !g.hit.has(o) && !o.thrown) { const ox = o.pos.x - p.x, oz = o.pos.z - p.z, d = Math.hypot(ox, oz) || .01; if (d > o.r + g.r + .1 || Math.abs(o.pos.y - p.y) > o.size || ox * v.x + oz * v.z < 0) continue; g.hit.add(o); if (o.size < 1.9) throwGob(o, v.x * .6 + ox / d * 2, 3.5 + h * .2, v.z * .6 + oz / d * 2); bonk(o, (4 + h * .4) * (g.k ? .8 : 1), g.k ? 'Bowled over' : 'Barrel'); v.multiplyScalar(.7); if (o.size > 1.9 || --g.hp <= 0) { out = true; break; } }
    if (out) { smash(g); continue; }
    /* the way it lies: on its side while it rolls, or upright again once it has all but stopped */
    h = Math.hypot(v.x, v.z); const u = _ax.copy(_up).applyQuaternion(g.q), flat = g.k < 2 && (h > 1.6 || Math.abs(u.y) < .75), tx = flat ? (h > .3 ? v.z / h : u.x) : 0, tz = flat ? (h > .3 ? -v.x / h : u.z) : 0, ty = flat ? 0 : Math.sign(u.y) || 1, tl = Math.hypot(tx, ty, tz) || 1, sg = tx * u.x + ty * u.y + tz * u.z < 0 ? -1 : 1; _pv.set(tx / tl * sg, ty / tl * sg, tz / tl * sg);
    const an = u.angleTo(_pv); if (an > .002) { _p1.crossVectors(u, _pv); if (_p1.lengthSq() > 1e-8) g.q.premultiply(_qd.setFromAxisAngle(_p1.normalize(), Math.min(an, 9 * dt))); } if (flat && h > .05) g.q.premultiply(_qd.setFromAxisAngle(_p1.set(v.z / h, 0, -v.x / h), h / g.r * dt)); g.q.normalize();
    if (wet && p.y < W.waterY + g.r * .3) { if (v.y < -4) splash(p, .3); v.y = 0; p.y = damp(p.y, W.waterY + g.r * .25 + Math.sin(U.uTime.value * 2 + p.x) * .04, 6, dt); current(p.x, p.z, _p1); v.x = damp(v.x, _p1.x, 1.6, dt); v.z = damp(v.z, _p1.z, 1.6, dt); if (_p1.lengthSq() < .02 && h < .1) g.still += dt; }
    else { const gy = W.ground(p.x, p.z, p.y) + rideOf(g); if (p.y <= gy) { if (v.y < -5) FX.dirt(_pv.set(p.x, gy - g.r, p.z), .4); p.y = Math.max(p.y, gy - .25); p.y = damp(p.y, gy, 30, dt); v.y = v.y < -3 ? v.y * -.3 : 0; slopeAt(p.x, p.z, _p1); const roll = flat && g.k === 0 ? 9 : flat ? 5 : 0; v.x -= _p1.x * roll * dt; v.z -= _p1.z * roll * dt; const k = Math.exp(-D.drag * dt), c = Math.max(0, 1 - .5 * dt / Math.max(h, .01)); v.x *= k * c; v.z *= k * c; if (h > 3 && Math.random() < dt * 14) FX.puff(_pv.set(p.x, p.y - g.r, p.z), 0xb9a878, 1, .6); if (h > 1) WAKE.press(p.x, p.z, g.r * 1.8, .9, .04); if (h < .35 && _p1.length() * roll < 1.4) g.still += dt; else g.still = 0; } }
    /* its shape as it is now, about its middle */
    _m0.makeRotationFromQuaternion(g.q).setPosition(p); _m0.multiply(_m1.makeTranslation(0, -g.h / 2, 0)).multiply(_m1.makeScale(g.it.s, g.it.s, g.it.s)); place(g.it, _m0);
    if (g.still > .4) { g.live = 0; v.set(0, 0, 0); loose.splice(i, 1); const s = g.s; s.x = p.x; s.z = p.z; s.r = g.r * 1.05; s.top = p.y + rideOf(g); W.resolid(s); }
  }
}
/* walking into one pushes it along, a dash or a charge sends it off */
function shove(g, dt) {
  const s = g.s, x = g.p ? g.p.x : s.x, z = g.p ? g.p.z : s.z, r = s.r, y = g.p ? g.p.y : g.it.y + .4; let dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz) || .01;
  if (d < r + .56 && Math.abs(y - P.pos.y - .4) < .8) { const n = (P.vel.x * dx + P.vel.z * dz) / d, now = g.live ? (g.v.x * dx + g.v.z * dz) / d : 0; if (P.dashT > 0 && n > 4) { knock(g, P.dx * 12, 2.6, P.dz * 12, g.kicked === P.dashHit ? 0 : 3); g.kicked = P.dashHit; } else if (l0() && n > -.5 && now < 2.6) { wakeGoods(g); const k = Math.min(1, 9 * dt) * (g.k === 2 ? .6 : 1); g.v.x += dx / d * (2.8 - now) * k; g.v.z += dz / d * (2.8 - now) * k; g.still = 0; } }
  for (const o of gobs) if (o.alive && !busy(o) && !o.air) { dx = x - o.pos.x; dz = z - o.pos.z; if (Math.abs(dx) > 2.2 || Math.abs(dz) > 2.2) continue; d = Math.hypot(dx, dz) || .01; if (d > r + o.r + .14 || Math.abs(y - o.pos.y - .4) > 1) continue; const n = (o.vel.x * dx + o.vel.z * dz) / d; if (o.state === 'charge') { smash(g); return; } if (o.spd > .8 && (!g.live || (g.v.x * dx + g.v.z * dz) / d < 2)) { wakeGoods(g); const k = o.size > 1.9 ? 5 : 2.2; g.hit.add(o); g.v.x += dx / d * k * Math.min(1, 10 * dt); g.v.z += dz / d * k * Math.min(1, 10 * dt); g.still = 0; } }
}
const l0 = () => Math.hypot(I.mx, I.mz) > .2;
/* a dart against one that is on the move (one at rest is met like any post) */
function dartOnGoods(a, d, L) { for (const g of loose) if (g.live && segHit(a.p, d, L, g.p, g.r + .1) >= 0) { hitGoods(g, a, d); return true; } return false; }
function hitGoods(g, a, d) { FX.puff(a.p, GOODS[g.k].c[0], 4, .8); const k = 3 + a.dmg * .09; knock(g, d.x * k, 1.6, d.z * k, a.dmg > 40 ? 10 : 3); }

/* a wide blow: a blast, a slam, the ogre's fists */
function shockProps(p, R, k) {
  W.near(p.x, p.z, R, s => { if (s.goods || !(s.it || s.lamp)) return; const dx = s.x - p.x, dz = s.z - p.z, l = Math.max(0, Math.hypot(dx, dz) - s.r); if (l < R) HITS.push([s, dx, dz, k * (1.1 - .8 * l / R)]); }); for (const h of HITS.splice(0)) struck(...h);
  for (const g of W.goods) if (!g.gone) { const x = g.p ? g.p.x : g.it.x, z = g.p ? g.p.z : g.it.z, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || .01; if (l < R) { const q = k * (1.1 - .7 * l / R); knock(g, dx / l * q * .8, 2 + q * .4, dz / l * q * .8, l < R * .55 ? 10 : 3); } }
}
const HITS = [];
function updateProps(dt) { updateSwings(dt); updateFalling(dt); updateGoods(dt); }
/* everything back where it stood */
function resetProps() {
  if (!W) { swings.length = loose.length = falling.length = 0; return; } for (const q of swings) if (!q.it.down) setAt(q.it, home(q.it)); const back = it => { if (it.own) { scene.remove(it.own); it.own.dispose(); it.own = null; setAt(it, home(it)); } };
  for (const f of W.fell || []) { f.down = false; back(f); W.resolid(f.ds); } W.fell = []; swings.length = loose.length = falling.length = 0;
  for (const g of W.goods) if (g.p || g.gone) { W.unsolid(g.s); const s = g.s, D = GOODS[g.k], it = g.it; s.x = it.x; s.z = it.z; s.r = [.42, .40, .36][g.k] * it.s; s.top = it.y + .03 + [.95, .62, .7][g.k] * it.s; W.resolid(s); back(it); g.live = g.gone = 0; g.q = g.p = null; }
}
