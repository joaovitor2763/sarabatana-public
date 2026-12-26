'use strict';
/* The game: light and weather, the player, the sarabatana, waves, gifts, HUD, results and the main loop. */

let scene, fxScene, camera, renderer, post, WAKE, W, VM, beast, hud, hx, loopOn = true;
const G1 = { mode: 'load', wave: 0, shake: 0, extra: [], queue: [], prep: 0, score: 0, time: 0, slow: 1, sens: store.get('sens', 1), quality: 'medium', auto: store.get('qual2', 'auto') === 'auto', res: 1, freeLook: false, lockedOnce: false, seed: '' };
const P = { pos: V(), vel: V(), yaw: 0, pitch: 0 };
const I = { k: {}, dx: 0, dy: 0, fire: false, pressed: false, aim: false, mx: 0, mz: 0, jump: false, jb: 0, run: false };
let PK, ST; // gifts taken, run statistics

/* ---------- light and weather, by wave ---------- */
const PHASES = { // fog far and near, glow toward the sun, sky top and middle, cloud light and shade, light and shadow tint, az: where the sun stands seen from the overlook
  gold: { fog: 0xc9b6ec, fn: 0xd0aae2, fs: 0xffdca4, top: 0x4f98ea, mid: 0xa2d0f8, cloud: 0xfff0dc, csh: 0xb6a8e6, sun: [1.56, 1.14, .66], sh: [.94, .74, .84], az: 2.25, el: .54, D: .0110, night: 0, ex: 1, glow: .12 },
  green: { fog: 0xc6c0ee, fn: 0xc8b6e6, fs: 0xffe8bc, top: 0x4a9aec, mid: 0xa0d6f9, cloud: 0xfffaf0, csh: 0xb0bcee, sun: [1.46, 1.10, .64], sh: [.92, .80, .90], az: 1.8, el: .66, D: .0085, night: 0, ex: 1, glow: .15 },
  dusk: { fog: 0xdb9acb, fn: 0xf0a8c4, fs: 0xffb04a, top: 0x8468cc, mid: 0xff9f98, cloud: 0xffb8a4, csh: 0xb878c4, sun: [1.26, .72, .50], sh: [.84, .64, .80], az: .42, el: .46, D: .0066, night: .25, ex: 1, glow: .5 },
  night: { fog: 0x343a94, fn: 0x3b3488, fs: 0x8fb4ff, top: 0x15175c, mid: 0x413a9e, cloud: 0x5f5fb8, csh: 0x2c2670, sun: [.17, .25, .60], sh: [.10, .12, .38], az: -.45, el: .85, D: .0080, night: 1, ex: 1.06, glow: 1.5 },
  dawn: { fog: 0xffdcc8, fn: 0xffc6da, fs: 0xfff3b0, top: 0x7f86e6, mid: 0xf0b0d6, cloud: 0xfff0e0, csh: 0xd0a4dc, sun: [1.24, .84, .74], sh: [.72, .64, .98], az: 1.1, el: .62, D: .0080, night: 0, ex: 1, glow: .25 }
};
if (XMAS) for (const k in PHASES) Object.assign(PHASES[k], XMAS.looks[k]);
/* a whole day passes in DAY real seconds of play. Each stop: hour, look, where the light stands (it only ever turns one way) and how high. After dark the light is the moon */
const DAY = 600, HOURS = [[4.4, 'night', -1.75, .92], [5.6, 'dawn', -2.75, .36], [7.0, 'dawn', -3.15, .56], [9.0, 'green', -3.55, .92], [11.0, 'green', -3.80, 1.02], [13.0, 'gold', -4.03, .66], [16.0, 'gold', -4.60, .44], [17.8, 'dusk', -5.95, .22], [19.0, 'dusk', -6.20, .14], [20.6, 'night', -6.95, .66], [28.4, 'night', -8.03, .92]];
const PHASE_SAY = XMAS ? { gold: 'The light turns golden', green: 'The morning is up', dusk: 'The sun is going', night: 'The Christmas lights come on', dawn: 'A new day' } : { gold: 'The light turns golden', green: 'The morning is up', dusk: 'The sun is going', night: 'The mushrooms wake up', dawn: 'A new day' };
const ENV = {
  hemi: null, sun: null, cur: null, ex: 1,
  init() { this.hemi = new T.HemisphereLight(); this.sun = new T.DirectionalLight(); const s = this.sun.shadow; s.camera.near = 1; s.camera.far = 200; s.bias = -.0009; s.normalBias = .09; this.sun.castShadow = true; this.hemi.layers.enable(1); this.sun.layers.enable(1); scene.add(this.hemi, this.sun, this.sun.target); },
  read(n) { const p = PHASES[n], o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? new T.Color(...p[k]) : p[k] > 999 ? new T.Color(p[k]) : p[k]; return o; },
  hour: 14.5, set(h) { this.hour = h; this.name = null; this.lastEl = -9; this.at(h); },
  at(h) { // the light at hour h, mixed from the two stops around it
    this.hour = h = ((h % 24) + 24) % 24; const H = h < HOURS[0][0] ? h + 24 : h; let i = 0; while (i < HOURS.length - 2 && H >= HOURS[i + 1][0]) i++; const A = HOURS[i], B = HOURS[i + 1], x = sat((H - A[0]) / (B[0] - A[0])), k = x * x * (3 - 2 * x), p = this.looks || (this.looks = Object.fromEntries(Object.keys(PHASES).map(n => [n, this.read(n)]))), a = p[A[1]], b = p[B[1]], c = this.cur || (this.cur = this.read(A[1]));
    for (const q in c) if (c[q].isColor) c[q].copy(a[q]).lerp(b[q], k); else c[q] = lerp(a[q], b[q], k); c.az = lerp(A[2], B[2], x); c.el = lerp(A[3], B[3], k); const n = x < .5 ? A[1] : B[1], turned = this.name && n !== this.name; this.name = n; return turned;
  },
  update(dt) {
    const turned = this.at(this.hour + dt * 24 / DAY), a = this.cur; if (turned && dt && G1.mode === 'play') toast(PHASE_SAY[this.name]);
    { const q = Math.round(this.hour * 4); if (q !== this.shown) { this.shown = q; $('dial').style.setProperty('--h', q / 96 + 'turn'); $('dial').title = Math.floor(q / 4) % 24 + ':' + String(q % 4 * 15).padStart(2, '0'); } }
    U.uFogCol.value.copy(a.fog); U.uFogNear.value.copy(a.fn); U.uFogSun.value.copy(a.fs); U.uSkyTop.value.copy(a.top); U.uSkyMid.value.copy(a.mid); U.uCloud.value.copy(a.cloud); U.uCloudSh.value.copy(a.csh); U.uFogD.value = a.D * (XMAS ? XMAS.storm || 1 : 1); U.uNight.value = a.night; U.uGlow.value = a.glow; U.uSunCol.value.copy(a.sun); U.uShT.value.copy(a.sh); this.ex = a.ex;
    this.sun.color.copy(a.sun); this.sun.intensity = 3; this.hemi.color.copy(a.mid).lerp(_c.set(0xffffff), .5); this.hemi.groundColor.copy(a.fn).multiplyScalar(.7); this.hemi.intensity = 2.2 - a.night; // these two light only the first-person arms
    if (Math.abs(a.el + a.az - this.lastEl) > .0025) { this.lastEl = a.el + a.az; const e = a.el, z = W.sunAz + a.az; U.uSunDir.value.set(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e)); }
  },
  follow(p) { // keep the shadow window on the player, snapped to texels so it doesn't shimmer
    const s = this.sun.shadow, R = s.camera.right, tx = 2 * R / s.mapSize.x, d = U.uSunDir.value, rt = _a.crossVectors(V(0, 1, 0), d).normalize(), up = _b.crossVectors(d, rt); const f = camera.getWorldDirection(_d); const c = V(p.x + f.x * R * .45, p.y, p.z + f.z * R * .45); const u = Math.round(c.dot(rt) / tx) * tx, v = Math.round(c.dot(up) / tx) * tx, w = c.dot(d); c.set(0, 0, 0).addScaledVector(rt, u).addScaledVector(up, v).addScaledVector(d, w); this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(d, 105);
  }
};

/* ---------- gifts ---------- */
const ico = g => { if (g.mix) return `<span class="pk2">${g.mix.map(id => ico(GIFTS.find(q => q.id === id))).join('')}</span>`; const i = GIFTS.indexOf(g); return `<i class="pk" aria-hidden="true" style="--x:${i % 4};--y:${i >> 2}"></i>`; }; // the pictures stand in the order of the list
/* Each gift has a few steps and then it is full and no longer offered. A step: what the card says, what the pause screen says once you have it, what it does.
   Where more of the same would crowd the screen or spoil the control, the last step gives something else. */
const HEART = 25, WOOL = 15; // health in one heart, and what the wool over it takes
const wool = n => () => { P.woolMax = n * WOOL; P.wool = P.woolMax; }, heart = () => { P.max += HEART; heal(HEART); };
const GIFTS = [
  { id: 'lungs', n: 'Deep lungs', lv: [
    ['Draw a full breath in 22% less time', 'Full breath in 22% less time', k => { k.charge = .78; }],
    ['A full breath in 39% less time, up from 22%', 'Full breath in 39% less time', k => { k.charge = .61; }],
    ['The gold moment for a perfect breath lasts 60% longer', 'Full breath in 39% less time, and a longer gold moment', k => { k.sweet = 1.6; }]] },
  { id: 'fur', n: 'Thick fur', lv: [
    ['One more heart', 'One more heart', heart],
    ['One more heart, the last that fits', 'Two more hearts', heart],
    ['Wool covers 2 hearts. It takes blows first and grows back every wave', 'Two more hearts, wool over 2', wool(2)],
    ['Wool covers 4 hearts, up from 2', 'Two more hearts, wool over 4', wool(4)],
    ['Wool covers all 6 hearts', 'Two more hearts, wool over all 6', wool(6)]] },
  { id: 'thorn', n: 'Ironwood thorns', lv: [
    ['+22% dart damage', '+22% dart damage', k => { k.dmg = 1.22; }],
    ['+49% dart damage, up from 22%', '+49% dart damage', k => { k.dmg = 1.49; }],
    ['+82% dart damage, up from 49%', '+82% dart damage', k => { k.dmg = 1.82; }],
    ['+122% dart damage, up from 82%', '+122% dart damage', k => { k.dmg = 2.22; }],
    ['The wood turns to iron: +250% dart damage, up from 122%', '+250% dart damage', k => { k.dmg = 3.5; }]] },
  { id: 'split', n: 'Split reed', lv: [
    ['Every breath blows 2 darts', '2 darts in every breath', k => { k.shots = 2; }],
    ['Every breath blows 3 darts', '3 darts in every breath', k => { k.shots = 3; }]] },
  { id: 'quiver', n: 'Deep quiver', lv: [
    ['Carry 15 darts, up from 10, and reload 20% faster', '15 darts, reload 20% faster', k => { k.mag = P.mag = 15; k.reload = .8; }],
    ['Carry 20 darts, up from 15, and reload 36% faster', '20 darts, reload 36% faster', k => { k.mag = P.mag = 20; k.reload = .64; }],
    ['Every goblin felled puts 2 darts back in the quiver', '20 darts, reload 36% faster, 2 back for each goblin', k => { k.back = 2; }]] },
  { id: 'float', n: 'Seed-fluff', lv: [
    ['Jump higher, and glide almost twice as long', 'Higher jump, longer glide', k => { k.jump = 1.14; k.drift = .55; }],
    ['Jump higher still, and glide three times as long', 'Much higher jump, glide three times as long', k => { k.jump = 1.3; k.drift = .3; }]] },
  { id: 'legs', n: 'Stag legs', lv: [
    ['+11% speed, and dash returns 25% sooner', '+11% speed, dash 25% sooner', k => { k.speed = 1.11; k.dash = .75; }],
    ['+23% speed, and dash returns 44% sooner', '+23% speed, dash 44% sooner', k => { k.speed = 1.23; k.dash = .56; }],
    ['Dash returns 70% sooner, up from 44%', '+23% speed, dash 70% sooner', k => { k.dash = .3; }]] },
  { id: 'leech', n: 'Sweet sap', lv: [
    ['Heal 2 HP for each goblin felled', '2 HP for each goblin felled', k => { k.leech = 2; }],
    ['Heal 4 HP for each goblin felled, up from 2', '4 HP for each goblin felled', k => { k.leech = 4; }],
    ['Heal 6 HP for each goblin felled, up from 4', '6 HP for each goblin felled', k => { k.leech = 6; }]] },
  { id: 'pierce', n: 'Heron bone', lv: [
    ['Darts pass through 1 goblin', 'Darts pass through 1 goblin', k => { k.pierce = 1; }],
    ['Darts pass through 2 goblins, up from 1', 'Darts pass through 2 goblins', k => { k.pierce = 2; }],
    ['Darts pass through 3 goblins, up from 2', 'Darts pass through 3 goblins', k => { k.pierce = 3; }]] },
  { id: 'gland', n: 'Frog friend', lv: [
    ['Every 4th thorn is poisoned', 'Every 4th thorn is poisoned', k => { k.gland = 4; }],
    ['Every 2nd thorn is poisoned, not every 4th', 'Every 2nd thorn is poisoned', k => { k.gland = 2; }]] },
  { id: 'boom', n: 'Firebug kin', lv: [
    ['Felled goblins have a 20% chance to burst', '20% of felled goblins burst', k => { k.boom = .2; }],
    ['A 40% chance to burst, up from 20%', '40% of felled goblins burst', k => { k.boom = .4; }],
    ['A 60% chance to burst, up from 40%', '60% of felled goblins burst', k => { k.boom = .6; }]] },
  { id: 'throat', n: 'Old throat', lv: [
    ['Roar fills 35% faster and reaches 17 m, up from 13', 'Roar fills 35% faster, reaches 17 m', k => { k.roar = 1.35; k.roarR = 17; }],
    ['Roar fills 80% faster and reaches 21 m', 'Roar fills 80% faster, reaches 21 m', k => { k.roar = 1.8; k.roarR = 21; }],
    ['Roar fills 2.5 times as fast and reaches 25 m', 'Roar fills 2.5 times as fast, reaches 25 m', k => { k.roar = 2.5; k.roarR = 25; }]] },
  { id: 'eye', n: 'Owl eye', lv: [
    ['Head hits do 2.8 times the damage, up from 2', 'Head hits do 2.8 times the damage', k => { k.head = 2.8; }],
    ['Head hits do 3.6 times the damage, up from 2.8', 'Head hits do 3.6 times the damage', k => { k.head = 3.6; }],
    ['Head hits do 4.4 times the damage, up from 3.6', 'Head hits do 4.4 times the damage', k => { k.head = 4.4; }]] },
  { id: 'home', n: 'Whispered name', lv: [
    ['Darts bend toward goblins', 'Darts bend toward goblins', k => { k.home = 1; }],
    ['Darts bend harder, and from further off', 'Darts bend hard toward goblins', k => { k.home = 2; }]] },
  // never full: these fill the empty places once most gifts are
  { id: 'leaf', n: 'Leaf parcel', once: '6 frog poison and 6 firebug darts', f: () => { P.sp.frog += 6; P.sp.fire += 6; } },
  { id: 'berry', n: 'Big berry', once: 'Fills all your hearts', f: () => heal(P.max) }
];
const got = g => PK.got[g.id] || 0, held = () => GIFTS.concat(XMAS ? XMAS.mix : []).filter(got);
const steps = (g, next) => `<span class="lv" aria-hidden="true">${g.lv.map((_, i) => `<i class="${i < got(g) ? 'have' : next && i === got(g) ? 'next' : ''}"></i>`).join('')}</span>`;
const freshPerks = () => ({ charge: 1, sweet: 1, dmg: 1, shots: 1, mag: 10, back: 0, reload: 1, jump: 1, drift: 1, speed: 1, dash: 1, leech: 0, pierce: 0, gland: 0, boom: 0, roar: 1, roarR: 13, head: 2, home: 0, got: {} });
if (XMAS) XMAS.gifts(GIFTS);
const KIND = XMAS ? { thorn: { n: 'Snowball', c: 0xffffff }, frog: { n: 'Frostbite', c: 0x6fe6ff }, fire: { n: 'Icicle', c: 0x7f9cff } } : { thorn: { n: 'Thorn', c: 0xfff0cc }, frog: { n: 'Frog poison', c: 0x3dffa0 }, fire: { n: 'Firebug', c: 0xff9a2e } };

/* ---------- darts ---------- */
const darts = [], stuckPool = [];
const segHit = (p, d, len, c, r) => { const ox = c.x - p.x, oy = c.y - p.y, oz = c.z - p.z, t = clamp(ox * d.x + oy * d.y + oz * d.z, 0, len), x = ox - d.x * t, y = oy - d.y * t, z = oz - d.z * t; return x * x + y * y + z * z < r * r ? t : -1; };
const eye = (o = V()) => o.set(P.pos.x, P.pos.y + 1.82, P.pos.z);
const lookDir = (o = V()) => o.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
/* when the page cannot capture the cursor, the cursor is the sight: one thing on the screen, and the breath goes where it points. u, v: where it is, as parts of the picture.
   The view keeps still while it is about the middle and turns by degrees as it leaves; up and down it leans with the cursor and comes back with it */
const CUR = { u: .5, v: .5, seen: false, armed: false, first: 0, out: 0, w: 0, base: 0 }, pointing = () => !!XMAS && CUR.seen && !TOUCH && !locked();
const aimRay = (o = V()) => pointing() ? o.set(CUR.u * 2 - 1, 1 - CUR.v * 2, .5).unproject(camera).sub(camera.position).normalize() : camera.getWorldDirection(o);
function cursorAt(e) { const r = $('view').getBoundingClientRect(); CUR.u = clamp((e.clientX - r.left) / r.width, 0, 1); CUR.v = clamp((e.clientY - r.top) / r.height, 0, 1); CUR.seen = true; CUR.out = 0; if (G1.mode === 'play' && !CUR.first) CUR.first = performance.now(); }
function steer(dt) {
  const x = CUR.u * 2 - 1, y = (P.aimY || .5) - CUR.v, tall = camera.aspect < 1, calm = tall ? .36 : .28, now = performance.now(); CUR.base = clamp(CUR.base - I.dy * .0021 * G1.sens, -.6, .6); I.dy = 0;
  if (!CUR.armed && (Math.abs(x) < calm && Math.abs(y) < .2 || CUR.first && now - CUR.first > 2500)) CUR.armed = true; // it comes from the button that started the game: no turning before it has been to the middle
  let turn = 0; if (CUR.armed && !(CUR.out && now - CUR.out > 700)) { turn = Math.sign(x) * Math.pow(sat((Math.abs(x) - calm) / (1 - calm)), 1.4) * 2.7 * G1.sens * (P.ads ? .5 : P.draw ? .65 : 1); if (turn) { const o = camera.position, f = aimRay(V()); for (const g of gobs) if (g.alive && g.bodyAt(_a).sub(o).lengthSq() < 1800 && _a.angleTo(f) < .05 + .3 / _a.length()) { turn *= .5; break; } } }
  CUR.w = damp(CUR.w, turn, 12, dt); P.yaw -= CUR.w * dt; const up = sat((y - .15) / Math.max(.1, (P.aimY || .5) - .15)), dn = sat((-y - .22) / (.78 - (P.aimY || .5))); P.pitch = damp(P.pitch, clamp(CUR.base + (CUR.armed ? up * .42 - dn * .5 : 0), -1.2, 1.1), 5, dt);
}
let TRAIL; const SWEET = COARSE ? .26 : .2; // seconds the gold moment lasts
function shoot(pow, perfect) {
  let sp = lerp(48, 112, pow) * (PK.rv || 1); const drop1 = lerp(7, 2.2, pow); let far = 90;
  let kind = P.kind; if (kind !== 'thorn') { if (P.sp[kind] <= 0) kind = P.kind = 'thorn'; else P.sp[kind]--; }
  const free = P.free > 0, big = !!(XMAS && PK.roll && pow >= 1 && kind === 'thorn'); if (!free) P.mag--; P.cool = free ? .10 : .16; P.nth++; if (kind === 'thorn' && PK.gland && P.nth % PK.gland === 0 || XMAS && XMAS.icy() && kind === 'thorn') kind = 'frog';
  if (big && kind === 'thorn') sp *= .42; const e = eye(), f = P.tp || !pointing() ? lookDir() : aimRay(); let dir = f.clone();
  if (P.tp) { const c = camera.position, cd = aimRay(V()), hit = castRay(c, cd, 90); dir.copy(c).addScaledVector(cd, Math.max(hit, 4)).sub(e); far = dir.length(); dir.normalize(); } else far = castRay(e, f, 90);
  if (TOUCH || FREE || pointing()) { let best = perfect ? .09 : .06, tg = null; for (const g of gobs) if (g.alive) { const h = g.bodyAt(_a).sub(e), l = h.length(); h.divideScalar(l); const a = h.angleTo(dir); if (a < best + .5 / l && l < 50 && clearWay(e, g.bodyAt(V()))) { best = a; tg = g; } } if (tg) { const q = aimDart(e, dir.clone(), far, sp, drop1, tg); aimDart(e, dir, far, sp, drop1); dir.lerp(q, .8).normalize(); } else aimDart(e, dir, far, sp, drop1); } else aimDart(e, dir, far, sp, drop1);
  const mz = P.tp ? beast.tip(V()) || _b.set(P.pos.x, P.pos.y + 1.12, P.pos.z).addScaledVector(dir, 1.7).clone() : VM.muzzle(V()), n = PK.shots + (PK.more || 0), volley = {}, dmg = lerp(11, 34, pow) * PK.dmg * (PK.rd || 1) * (perfect ? 1.5 * (PK.rp || 1) : 1);
  for (let i = 0; i < n; i++) {
    const d = dir.clone(), sq = (1 - pow) * .012 * (P.ads ? .4 : 1) + P.over * .012; d.x += rnd(-sq, sq); d.y += rnd(-sq, sq); d.z += rnd(-sq, sq); if (n > 1) d.applyAxisAngle(V(0, 1, 0), (i - (n - 1) / 2) * .035); d.normalize();
    const m = new T.Group(), q = new T.Mesh(DARTGEO[kind], M.vc); q.scale.setScalar(1.5); m.add(q); const tr = new T.Mesh(TRAIL.geo, TRAIL[perfect ? 'gold' : kind]); tr.scale.z = .01; m.add(tr); scene.add(m);
    darts.push({ p: e.clone().addScaledVector(d, .4), v: d.multiplyScalar(sp), off: mz.clone().sub(e), age: 0, kind, dmg, perfect, pierce: PK.pierce + (P.gold > 0 ? 9 : 0), big: big && kind === 'thorn' && i === n >> 1 ? .12 : 0, hit: new Set(), m, tr, tl: .5 + pow * 1.5, from: e.clone(), g: drop1, volley });
  }
  FX.breath(mz, dir, pow); Snd.play('blow', { k: pow }); buzz(perfect ? 18 : 8); if (perfect) { Snd.play('perfect'); ST.perfect++; FX.spark(mz, 0xffd27a, 8, 2.5, .07); }
  beast.blow(pow); VM.kick = .5 + pow * .6; ST.shots += 1; P.recoil = .012 + pow * .012; if (P.mag <= 0) reload();
}
function castRay(o, d, max) { let best = max; for (const g of gobs) if (g.alive) { const h = hitGob(g, o, d, best); if (h && h.t > 0) best = h.t; } const q = sweep(o, d, best); if (q) best = q.t; for (let t = 1; t < best; t += .6) if (o.y + d.y * t < W.height(o.x + d.x * t, o.z + d.z * t)) { if (!XMAS) return t; let a = t - .6, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (o.y + d.y * m < W.height(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return b; } return best; }
function updateDarts(dt) {
  for (let i = darts.length - 1; i >= 0; i--) {
    const a = darts[i]; if (!a) continue; /* the last blast can end the run and clear the list */ a.age += dt; let dead = a.age > 3.2;
    if (PK.home && a.age > .03) { let best = .1 + PK.home * .09, tg = null; const nd = a.v.clone().normalize(); for (const g of gobs) if (g.alive && !a.hit.has(g)) { const h = g.headAt(V()).sub(a.p), l = h.length(); if (l > 45 || l < 1) continue; h.divideScalar(l); const an = h.angleTo(nd); if (an < best) { best = an; tg = h; } } if (tg) { const s = a.v.length(); nd.lerp(tg, 1 - Math.exp(-(5 + 5 * PK.home) * dt)).normalize(); a.v.copy(nd).multiplyScalar(s); } }
    a.v.y -= a.g * dt; const len = a.v.length() * dt, d = a.v.clone().normalize(); let left = len; if (a.big) { a.big = Math.min(1, a.big + len / 8); a.pierce = 99; a.m.children[0].scale.setScalar(1.5 + 15 * a.big); XMAS.spray(a); a.m.children[0].rotation.x -= dt * 16; }
    while (left > 0 && !dead) {
      const L = Math.min(left, .8); let bt = 1e9, bg = null, head = false;
      for (const g of gobs) if (g.alive && !a.hit.has(g) && Math.abs(g.pos.x - a.p.x) < 6 && Math.abs(g.pos.z - a.p.z) < 6) { const h = hitGob(g, a.p, d, L) || a.big && XMAS.wide(a, g, d, L); if (h && h.t < bt) { bt = h.t; bg = g; head = h.head; } }
      const post = sweep(a.p, d, L), pt = post ? post.t : 1e9; if (bg && bt > pt) bg = null; if (dartOnThings(a, d, L) || dartOnGoods(a, d, L)) { dead = true; break; }
      if (bg) {
        const at = a.p.clone().addScaledVector(d, bt); a.hit.add(bg); const dist = at.distanceTo(a.from); const vo = a.volley; if (!vo.hit) { vo.hit = 1; ST.hits++; } if (head && !vo.head) { vo.head = 1; ST.heads++; } hurtGob(bg, a.dmg * (head ? PK.head : 1), { head, dir: d, pow: 3 + a.dmg * .05, type: a.kind, at, dist, perfect: a.perfect }); if (XMAS) { XMAS.starry(a, bg); if (a.big) XMAS.bowl(a, bg, d); }
        if (a.kind === 'frog' && bg.alive) { bg.poison = 5; bg.pdmg = 4.5 * PK.dmg * (1 + G1.wave * .08); } if (a.kind === 'fire') { blast(at, 3.7, a.dmg * 1.25 + 14, 'dart'); dead = true; break; }
        if (a.pierce-- <= 0) { if (XMAS && XMAS.hop(a, at)) break; if (bg.alive) stick(a, at, d, bg); dead = true; break; }
      }
      if (!post && d.y < 0 && dartOnWater(a, d, L)) { if (a.kind === 'fire') blast(a.p.clone(), 3.7, a.dmg + 14, 'dart'); dead = true; break; }
      let wall = false; if (post) { a.p.addScaledVector(d, pt); if (dartOnPost(a, post, d)) { d.copy(a.v).normalize(); left -= pt + .05; continue; } wall = true; } else { const nx = a.p.x + d.x * L, nz = a.p.z + d.z * L; if (a.p.y + d.y * L < W.height(nx, nz)) { a.p.addScaledVector(d, groundHit(a.p, d, L)); wall = true; } else a.p.addScaledVector(d, L); } left -= L;
      if (wall) { dead = true; if (post && post.s.goods && a.kind !== 'fire') hitGoods(post.s.goods, a, d); else if (a.kind === 'fire') blast(a.p.clone(), 3.7, a.dmg + 14, 'dart'); else if (XMAS) XMAS.splat(a.p, a.kind); else { stick(a, a.p.clone().addScaledVector(d, -.03), d, null); Snd.at('stick', a.p); FX.puff(a.p, post ? 0x8a6a4a : 0x6b4a2c, 4, .8); } }
    }
    if (dead) { scene.remove(a.m); darts.splice(i, 1); continue; }
    a.m.position.copy(a.p).addScaledVector(a.off, Math.exp(-a.age * 13)); a.m.lookAt(_a.copy(a.m.position).sub(a.v)); a.tr.scale.z = Math.min(a.tl, a.age * 9); // the trail grows out of the reed, never behind the eye
    if (a.kind !== 'thorn' && Math.random() < .7) FX.emit(a.p.x, a.p.y, a.p.z, 0, 0, 0, KIND[a.kind].c, .09, .3, { sh: 2, k: 1.6 });
  }
}
function stick(a, at, d, g) { if (XMAS) XMAS.splat(at, a.kind); const m = new T.Mesh(XMAS ? DARTGEO.splat : DARTGEO[a.kind], M.vc); m.scale.setScalar(XMAS ? (g ? Math.min(1.3, g.size) : 1) : 1.5); m.position.copy(at); m.lookAt(_a.copy(at).sub(d)); scene.add(m); if (g) { g.b.attach(m); g.stuck.push(m); } stuckPool.push(m); if (stuckPool.length > 70) { const o = stuckPool.shift(); o.parent && o.parent.remove(o); } }

/* ---------- damage, score ---------- */
function hurtGob(g, dmg, o = {}) {
  if (!g.alive) return; if (g.state === 'stun') dmg *= 1.6; g.hp -= dmg; g.flash = o.type === 'dot' ? .25 : 1; g.mark = 3; const at = o.at || g.headAt(V());
  if (XMAS && o.type !== 'dot') XMAS.anger(g); if (o.type !== 'dot') { FX.word(at, Math.round(dmg), o.head ? '#ffd76a' : '#fff6e0', o.head || dmg > 60); P.hm = 1; P.hmHead = !!o.head; Snd.play(o.head ? 'head' : 'hit', { vol: .8 }); FX.spark(at, o.head ? 0xffd76a : 0xd8e8a0, o.head ? 9 : 5, 3, .08); }
  if (g.hp <= 0) return kill(g, o);
  if (o.dir) g.jolt(o.dir, (o.pow || 3) + (o.head ? 1.5 : 0));
  if (o.dir && g.type !== 'ogre' && g.state !== 'charge') { const k = clamp(2 + dmg * .10, 3, 8) / g.size; g.kx = (g.kx || 0) + o.dir.x * k; g.kz = (g.kz || 0) + o.dir.z * k; } if (o.type !== 'dot' && g.type !== 'ogre' && g.type !== 'brute') { if (g.hp < g.maxHp * .4 && Math.random() < .5) g.scare(rnd(1.4, 2.8)); else if (g.state === 'wind' || g.state === 'cast') { g.said = g.done = 0; g.cd = .8; g.set('seek'); } } if (o.perfect && g.size < 1.9 && !g.thrown) throwGob(g, o.dir.x * 6 / g.size, 4.4 / g.size, o.dir.z * 6 / g.size); /* a perfect breath takes it off its feet */ if (Math.random() < .5) Snd.at('yelp', g.pos, g.size);
}
function kill(g, o) {
  const at = g.headAt(V()), d = o.dir || V(rnd(-1, 1), 0, rnd(-1, 1)); ST.kills++; if (XMAS) { XMAS.moment(g.type === 'ogre'); if (!REDUCED && !(G1.stop > 0)) G1.stop = .022; } ST.by[g.type] = (ST.by[g.type] || 0) + 1; ST.tall = Math.max(ST.tall, g.size); if (o.dist) ST.far = Math.max(ST.far, o.dist);
  P.combo++; P.comboT = 5; ST.combo = Math.max(ST.combo, P.combo); let pts = g.t.pts * (g.elite ? 2 : 1); const tags = []; if (o.head) { pts *= 1.5; tags.push('Head'); } if (o.perfect) { pts *= 1.25; tags.push('Perfect breath'); } if (o.tag) { pts *= 1.4; tags.push(o.tag); } if (g.thrown && !o.tag && o.type !== 'dot' && o.type !== 'blast') { pts *= 1.5; tags.push('Mid-air'); } if (o.dist > 32) { pts += 60; tags.push('Long breath'); } if (!P.on && !P.swim && o.type !== 'dot') { pts *= 1.5; tags.push('From the air'); P.sta = Math.min(100, P.sta + 35); P.sky = 1.5; } if (o.perfect) { G1.stop = REDUCED ? 0 : .07; goldRing(g.bodyAt(V())); } else if (o.head && !REDUCED) G1.stop = Math.max(G1.stop || 0, .035); addScore(pts, at, tags.join(' · '));
  P.rage = Math.min(100, P.rage + (g.type === 'ogre' ? 60 : 5 + g.t.cost * 2.2) * PK.roar); if (PK.leech) heal(PK.leech); if (PK.back && P.rel < 0) P.mag = Math.min(PK.mag, P.mag + PK.back); Snd.at('die', g.pos, g.size); Snd.play('kill');
  if (g.type === 'bomber') { g.die(d, 2); g.remove = true; if (g.lit) blast(g.bodyAt(V()), 4.2, g.dmg * 1.9 * PK.dmg, 'dart'); else blast(g.bodyAt(V()), 4.2, g.dmg, 'goblin'); } else { g.die(d, (o.pow || 3) + (o.head ? 1.5 : 0)); if (!(XMAS && XMAS.felled(g)) && Math.random() < PK.boom) blast(g.bodyAt(V()), 3, 22 * PK.dmg, 'dart'); }
  for (const q of gobs) if (q !== g && q.alive && (q.type === 'scamp' || q.type === 'slinger') && q.pos.distanceTo(g.pos) < 7 && Math.random() < .3 * q.nerve * (g.size > 1.6 ? 2.5 : 1)) q.scare(rnd(1.5, 3));
  if (g.type === 'ogre') { G1.slowT = .9; G1.shake = .7; for (let i = 0; i < 6; i++) drop(i % 3 === 0 ? 'berry' : i % 3 === 1 ? 'frog' : 'fire', g.pos); } else if (g.type === 'thief') { drop('berry', g.pos); drop('frog', g.pos); drop('fire', g.pos); } else { const r = Math.random(), need = 1 - P.hp / P.max; if (r < .09 + need * .14) drop('berry', g.pos); else if (r < .3) drop(Math.random() < .55 ? 'frog' : 'fire', g.pos); }
}
function addScore(n, at, tag) { const k = comboMul(); n = Math.round(n * k / 5) * 5; G1.score += n; P.pop = 1; if (at) FX.word(at.clone().setY(at.y + .55), '+' + n + (tag ? '  ' + tag : ''), '#ffe9b8', false); }
const comboMul = () => Math.min(5, 1 + Math.floor(P.combo / 4) * .5);
function blast(p, R, dmg, src) {
  if (XMAS && src === 'dart') XMAS.shatter(p, R); else { FX.light(p, 0xffa040, 90); FX.spark(p, 0xffb040, 26, 9, .2); FX.ring(p, R * 1.25, 0xffa860, .45); for (let i = 0; i < 9; i++) FX.emit(p.x, p.y, p.z, rnd(-3, 3), rnd(0, 3), rnd(-3, 3), i % 2 ? 0x5a4a3c : 0x8a7460, rnd(.8, 1.6), rnd(.5, 1)); for (let i = 0; i < 6; i++) FX.emit(p.x, p.y, p.z, rnd(-2, 2), rnd(0, 2), rnd(-2, 2), XMAS ? 0xffa45a : 0xff8a2a, rnd(1, 2), .28, { sh: 2, k: XMAS ? .3 : 1.6 }); Snd.at('boom', p); }
  if (XMAS && src === 'goblin') XMAS.blast(p, R, dmg); const pd = p.distanceTo(_a.copy(P.pos).setY(P.pos.y + 1)); G1.shake = Math.max(G1.shake, .6 * sat(1.2 - pd / 16)); if (src === 'goblin' && pd < R) hurtPlayer(dmg * (1.15 - pd / R), p, 8, 'bomber');
  for (const g of [...gobs]) if (g.alive) { const d = g.bodyAt(V()).distanceTo(p) - g.r; if (d < R) { const q = g.bodyAt(V()).sub(p).setY(0).normalize(); hurtGob(g, (src === 'goblin' ? dmg * 1.9 * PK.dmg : dmg) * (1.1 - .6 * sat(d / R)), { dir: q, pow: 7, type: 'blast' }); } } blastPush(p, R, src);
}
function say(g, txt) { FX.word(g.headAt(V()).setY(g.pos.y + g.size * 1.15), txt, '#ffd9a0', false); }
function hurtPlayer(d, from, knock = 0, by = null) {
  if (G1.mode !== 'play') return; if (P.inv > 0) { justInTime(from); return; } if (XMAS && !(d = XMAS.spare(d, from, by))) return; { const w = Math.min(P.wool, d); P.wool -= w; P.hp -= d - w; if (w) { cotton(P.pos.clone().setY(P.pos.y + 1), 8, 2.2); if (XMAS) XMAS.fleece(); } } P.kb = knock > 3 ? .28 : 0; P.inv = .3; beast.ouch(); ST.taken += d; P.hurt = Math.min(1, P.hurt + .35 + d / 60); G1.shake = Math.max(G1.shake, .16 + d * .012); Snd.play('hurt'); buzz(30); const dx = P.pos.x - from.x, dz = P.pos.z - from.z, l = Math.hypot(dx, dz) || 1; P.vel.x += dx / l * knock; P.vel.z += dz / l * knock; if (knock > 5) { P.vel.y = Math.max(P.vel.y, 3.5); P.on = false; } P.dirs.push({ a: Math.atan2(-(from.x - P.pos.x), -(from.z - P.pos.z)), t: .9 }); if (P.dirs.length > 4) P.dirs.shift(); if (XMAS) XMAS.pinch(); if (P.hp <= 0) { P.hp = 0; gameOver(); }
}
function heal(n) { const b = P.hp; P.hp = Math.min(P.max, P.hp + n); P.wool = Math.min(P.woolMax, P.wool + b + n - P.hp); /* what the hearts can't hold mends the wool */ ST && (ST.healed += P.hp - b); P.healed = 1; }

/* A goblin felled by a perfect breath leaves a gold ring. Pass through it before it fades. */
const rings = [];
function goldRing(p) { const m = new T.Mesh(ITEMGEO.ring, M.vc); m.position.copy(p).setY(Math.max(p.y, W.height(p.x, p.z) + 1)); scene.add(m); rings.push({ m, t: 0 }); if (rings.length > 6) { scene.remove(rings.shift().m); } if (!store.get('tipRing', 0)) { store.set('tipRing', 1); tip('Run through the gold ring: darts and roar. Three in a row and your darts pierce.'); } }
function updateRings(dt) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i], p = r.m.position; r.t += dt; r.m.rotation.y += dt * 2.4; r.m.scale.setScalar(smooth(0, .25, r.t) * (r.t > 4.2 ? (Math.sin(r.t * 30) > 0 ? 1 : .8) : 1)); if (Math.random() < dt * 14) { const a = rnd(TAU); FX.emit(p.x + Math.cos(a) * .7, p.y + Math.sin(a) * .7, p.z, 0, .5, 0, 0xffd24a, .07, .6, { sh: 2, k: 1.8 }); }
    const hit = G1.mode === 'play' && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 1.35 && Math.abs(p.y - P.pos.y - 1) < 1.9; if (!hit && r.t < 5) continue; scene.remove(r.m); rings.splice(i, 1); if (!hit) { P.chain = 0; continue; }
    P.mag = Math.min(PK.mag, P.mag + 2); if (P.rel >= 0 && P.mag > 0) P.rel = -1; P.rage = Math.min(100, P.rage + 25); P.chain = (P.chain || 0) + 1; FX.spark(p, 0xffd24a, 22, 5, .13); FX.ring(P.pos, 3, 0xffd24a, .5); Snd.play('ring', { k: P.chain % 3 }); buzz(12); if (P.chain % 3 === 0) { P.gold = 6; toast('Golden breath: darts pierce'); } else toast('+2 darts, +25 roar');
  }
}
const whole = () => P.hp >= P.max && P.wool >= P.woolMax;
const buzz = ms => { if (TOUCH && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not allowed here */ } };

/* ---------- pickups ---------- */
const items = [], ITEMGEO = {};
function buildItems() { ITEMGEO.ring = merge([part(G.tor(.72, .055, 10, 44), { c: 0xffc02a, e: 1.5 }), part(G.tor(.60, .018, 8, 40), { c: 0xffe9a0, e: 1.2 })]); ITEMGEO.berry = merge([part(G.sph(.13, 10, 8), { p: [-.08, 0, 0], c: 0xff2d3a, e: .6 }), part(G.sph(.12, 10, 8), { p: [.09, .02, .04], c: 0xff2d3a, e: .6 }), part(G.sph(.11, 10, 8), { p: [0, .13, -.02], c: 0xff4a4a, e: .6 }), part(G.sph(1, 7, 5), { p: [.07, .26, 0], s: [.1, .02, .05], r: [0, 0, .5], c: 0x6a9a2a })]); for (const k of ['frog', 'fire']) ITEMGEO[k] = merge([-1, 0, 1].map(i => { const g = DARTGEO[k].clone(); g.scale(3.4, 3.4, 3.4); g.rotateX(Math.PI / 2); g.rotateZ(i * .3); g.translate(i * .07, 0, 0); return g; })); }
function drop(kind, p) { const m = new T.Mesh(ITEMGEO[kind], M.vc); m.position.copy(p).setY(p.y + .5); scene.add(m); items.push({ kind, m, v: V(rnd(-2, 2), rnd(3, 5), rnd(-2, 2)), t: 0 }); }
function updateItems(dt) {
  for (let i = items.length - 1; i >= 0; i--) {
    const q = items[i], p = q.m.position; q.t += dt; q.m.rotation.y += dt * 2; const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), X = XMAS && XMAS.things[q.kind], full = X ? X.full && X.full() : q.kind === 'berry' && whole(); if (X) XMAS.beckon(q, dt); q.v.y -= 14 * dt; const fl = W.ground(p.x, p.z, p.y), wet = W.depth(p.x, p.z) > 0 && fl < W.waterY, gy = (wet ? W.waterY - .12 : fl) + .45 + Math.sin(q.t * 3) * .07; if (d < 3.6 && q.t > .4 && !full) { p.lerp(_a.copy(P.pos).setY(P.pos.y + 1), 1 - Math.exp(-7 * dt)); } else { p.addScaledVector(q.v, dt); W.near(p.x, p.z, .3, s => { if (s.top <= p.y - .3) return; const ox = p.x - s.x, oz = p.z - s.z, d = Math.hypot(ox, oz) || .01, m = berth(s, ox, oz, p.y) + .2; if (d < m) { p.x += ox / d * Math.min(m - d, .2); p.z += oz / d * Math.min(m - d, .2); const n = (q.v.x * ox + q.v.z * oz) / d; if (n < 0) { q.v.x -= 1.5 * n * ox / d; q.v.z -= 1.5 * n * oz / d; } } }); if (p.y < gy) { if (wet && q.v.y < -3) splash(p, .1); p.y = gy; q.v.set(0, 0, 0); if (wet) current(p.x, p.z, q.v); } } if (Math.random() < dt * 5) FX.emit(p.x + rnd(-.2, .2), p.y, p.z + rnd(-.2, .2), 0, .6, 0, X ? X.c : q.kind === 'berry' ? 0xff6a5a : KIND[q.kind].c, .07, .7, { sh: 2, k: 1.4 });
    if (d < 1.15 && q.t > .4 && !full && G1.mode === 'play') { if (X) { X.take(); toast(X.say); } else if (q.kind === 'berry') { heal(16); beast.yum(); Snd.play('heal'); toast('+16 HP'); } else { P.sp[q.kind] += 3; Snd.play('pick'); toast('+3 ' + KIND[q.kind].n + ' darts'); if (!store.get('tipKind', 0)) { store.set('tipKind', 1); tip(TOUCH ? 'Tap a dart to load it' : 'Press 1, 2 or 3 to change darts'); } } scene.remove(q.m); items.splice(i, 1); } else if (q.t > (X ? 75 : 32)) { scene.remove(q.m); items.splice(i, 1); }
  }
  for (const b of W.bushes) if (b.full && !whole() && Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < 1.7 && G1.mode === 'play') { b.full = false; b.r.visible = false; heal(24); beast.yum(); Snd.play('heal'); toast('Berries: +24 HP'); FX.leaves(b.m.position, 5); }
}

/* ---------- player ---------- */
function resetPlayer() { Object.assign(P, { wake: 0, hp: 100, max: 100, wool: 0, woolMax: 0, sta: 100, staT: 0, on: true, coy: 0, dashT: 0, dashC: 0, inv: 0, ch: 0, draw: false, over: 0, cool: 0, mag: 10, rel: -1, face: undefined, aimT: 0, swim: false, kind: 'thorn', sp: { frog: 4, fire: 3 }, nth: 0, ads: false, combo: 0, comboT: 0, rage: 0, roarT: 0, hurt: 0, dirs: [], hm: 0, bob: 0, stepD: 0, dip: 0, eyeY: 0, recoil: 0, pop: 0, healed: 0, fov: 62, tilt: 0, shade: 1, glide: false, plunge: false, sky: 1.5, skyOn: false, gold: 0, free: 0, puffT: -9, chain: 0, air: 0, bank: 0, tp: store.get('view2', true), camD: 3.9 }); P.pos.set(0, W.height(0, 0), 0); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-W.camps[0].x, -W.camps[0].z); P.pitch = 0; if (XMAS) XMAS.stand0(G1.mode !== 'load'); } // she wakes looking down the path that runs by the lake
function reload() { if (P.rel >= 0 || P.mag >= PK.mag) return; P.rel = 0; P.draw = false; Snd.play('load'); }
function roar() {
  if (P.rage < 100 || P.roarT > 0) return; P.rage = 0; P.roarT = 1.15; P.draw = false; G1.shake = .75; Snd.play('roar'); ST.roars++; FX.ring(P.pos, PK.roarR * 1.1, 0xfff0c8, .7); FX.ring(P.pos, PK.roarR * .7, 0xffd08a, .5); FX.leaves(P.pos, 40);
  for (const g of [...gobs]) if (g.alive && g.pos.distanceTo(P.pos) < PK.roarR) { const d = g.pos.clone().sub(P.pos).setY(0).normalize(); hurtGob(g, 22 * PK.dmg, { dir: d, pow: 8, type: 'roar' }); if (!g.alive) continue; if (g.type === 'ogre') { g.said = g.done = 0; g.set('rest'); } else { g.vel.set(d.x * 11 / g.size, 5 / g.size, d.z * 11 / g.size); g.air = true; g.said = g.done = 0; if (g.state === 'charge' || g.state === 'fuse') g.state = 'seek'; g.scare(4.2); } } for (const s of shots) s.age = 99; if (XMAS) XMAS.sang();
}
function slam(p, fall, wet) { // the end of a dive
  const R1 = wet ? 8 : 4.6, k = sat(fall / 14); if (!wet) WAKE.press(p.x, p.z, 3.4, 1, .35); shockProps(p, R1, 6 + 6 * k); P.plunge = false; G1.shake = Math.max(G1.shake, .5 + k * .35); FX.ring(p, R1 * 1.3, wet ? 0xbff6ea : 0xffe0a8, .6); Snd.play('boom'); buzz(25); if (wet) splash(p, 1); else { FX.dirt(p, 2.4); FX.leaves(p, 16); } P.inv = Math.max(P.inv, .35);
  for (const g of [...gobs]) if (g.alive) { const d = g.pos.clone().sub(p).setY(0), l = d.length() - g.r; if (l > R1) continue; d.normalize(); hurtGob(g, (16 + 26 * k) * PK.dmg * (1.15 - .6 * sat(l / R1)), { dir: d, pow: 8, type: 'slam' }); if (!g.alive || g.type === 'ogre') continue; g.said = g.done = 0; g.vel.set(d.x * 7 / g.size, 4.5 / g.size, d.z * 7 / g.size); g.air = true; g.set('stun'); g.st = 1.7; } if (XMAS && !wet) XMAS.landed(p);
}
function dash() {
  if (!P.on && !P.swim && !P.plunge && P.roarT <= 0 && P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y) > 3) { P.plunge = true; P.topY = P.pos.y; P.draw = false; P.vel.multiplyScalar(.25); P.vel.y = -30; Snd.play('dash'); return; }
  if (P.dashC > 0 || P.roarT > 0) return; let x = I.mx, z = I.mz; if (!x && !z) z = -1; const l = Math.hypot(x, z), c = Math.cos(P.yaw), s = Math.sin(P.yaw); x /= l; z /= l; P.dx = x * c + z * s; P.dz = -x * s + z * c; P.dashT = .2; P.dodge = .3; P.dashHit = new Set(); P.dashC = 1.9 * PK.dash; P.inv = Math.max(P.inv, .3); P.dashSide = x; Snd.play('dash'); for (let i = 0; i < 10; i++) FX.emit(P.pos.x + rnd(-.4, .4), P.pos.y + rnd(.2, 1.6), P.pos.z + rnd(-.4, .4), -P.dx * 2, .3, -P.dz * 2, 0xf6f0e0, rnd(.05, .12), rnd(.3, .6)); }
function splash(p, k) { WAKE.press(p.x, p.z, 1 + k, 0, .28 + k * .4); Snd.play('splash', { vol: .6 + k }); for (let i = 0; i < 14 + k * 26; i++) { const a = rnd(TAU), v = rnd(.6, 2.6) * (1 + k); FX.emit(p.x + Math.cos(a) * .4, W.waterY + .05, p.z + Math.sin(a) * .4, Math.cos(a) * v, rnd(1.4, 4.2) * (.7 + k), Math.sin(a) * v, 0xd9f6fb, rnd(.05, .15), rnd(.6, 1.1), { g: 10, drag: .5, sh: 3 }); } for (let i = 0; i < 6 + k * 12; i++) { const a = rnd(TAU), v = rnd(.4, 1.4) * (1 + k); FX.emit(p.x + Math.cos(a) * .3, W.waterY + .1, p.z + Math.sin(a) * .3, Math.cos(a) * v, rnd(1, 2.6) * (.6 + k), Math.sin(a) * v, 0xffffff, rnd(.16, .34), rnd(.4, .7), { g: 6, drag: 2 }); } }
const hsOf = v => Math.hypot(v.x, v.z);
function updatePlayer(dt) {
  let se = .0021 * G1.sens * (P.ads ? .58 : 1); if ((TOUCH || FREE) && (I.dx || I.dy)) { const o = eye(V()), f = lookDir(V()); for (const g of gobs) if (g.alive && g.bodyAt(_a).sub(o).lengthSq() < 1800 && _a.angleTo(f) < .07 + .3 / _a.length()) { se *= .6; break; } } /* the view slows down over a goblin, so a thumb can settle on it */
  if (FREE) { const k = I.k, x = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), y = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); I.ax = damp(I.ax || 0, x, 12, dt); I.ay = damp(I.ay || 0, y, 12, dt); I.dx += I.ax * dt * 950; I.dy += I.ay * dt * 560; }
  if (pointing()) steer(dt); else if (CUR.to) { const q = CUR.to, k = 1 - Math.exp(-20 * dt); P.yaw += angDiff(P.yaw, q.y) * k; P.pitch += (q.p - P.pitch) * k; if ((q.t -= dt) < 0) CUR.to = null; } // the cursor was just captured: what it pointed at comes to the middle
  P.lx = I.dx; P.ly = I.dy; P.yaw -= I.dx * se; P.pitch = clamp(P.pitch - I.dy * se, -1.45, 1.4); I.dx = I.dy = 0; if (!TOUCH && !locked() && (I.edge || I.edgeY)) { if (I.edgeEnd && performance.now() > I.edgeEnd) I.edge = I.edgeY = 0; P.yaw -= I.edge * Math.abs(I.edge) * dt * 3; P.pitch = clamp(P.pitch - I.edgeY * Math.abs(I.edgeY) * dt * 1.4, -1.3, 1.2); }
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw); let mx = I.mx, mz = I.mz; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  P.ads = I.aim && P.rel < 0 && P.roarT <= 0; const deep = W.depth(P.pos.x, P.pos.z), wade = P.pos.y < W.waterY + .05 && deep > 0, swim = P.swim = deep > 1.35 && P.pos.y < W.waterY - 1.05, run = I.run && mz < -.2 && P.sta > 1 && !P.ads && !P.draw; if (P.glide && l < .2) mz = -.55; const sp = (P.glide ? 10 : run ? 9 : P.ads ? 3.4 : P.draw ? 5 : 6.2) * PK.speed * (swim ? .66 : wade ? .74 : 1), wx = (mx * c + mz * s) * sp, wz = (-mx * s + mz * c) * sp;
  const V1 = P.vel, k = P.kb > 0 ? 2.2 : P.on ? 11 : P.glide ? 2.4 : P.plunge ? 0 : l || swim ? 3.2 : .7; /* in the air she keeps the speed she left the ground with */ P.kb = (P.kb || 0) - dt; P.dodge = (P.dodge || 0) - dt; if (P.dashT > 0) { P.dashT -= dt; V1.x = P.dx * 19; V1.z = P.dz * 19; if (P.dashT <= 0) { V1.x *= .45; V1.z *= .45; } } else { V1.x = damp(V1.x, wx, k, dt); V1.z = damp(V1.z, wz, k, dt); } P.dashC -= dt; P.inv -= dt; P.roarT -= dt;
  if (run && l) { P.sta -= 13 * dt; P.staT = .5; }
  P.coy = P.on || swim ? .13 : P.coy - dt; I.jb -= dt; if (I.jb > 0 && P.coy > 0) { V1.y = 8.3 * PK.jump; P.on = false; P.coy = 0; I.jb = 0; Snd.play('jump'); P.dip = -.4; beast.kick(3.2); }
  const vent = W.vents.find(v => Math.hypot(P.pos.x - v.x, P.pos.z - v.z) < v.r && P.pos.y < v.y + v.h); P.air = P.on || swim ? 0 : P.air + dt; if (P.on || swim) { P.sky = 1.5; P.plunge = false; }
  P.skyOn = P.draw && !P.on && !swim && !P.plunge && P.air > .12 && P.sky > 0; if (P.skyOn) P.sky -= dt / .6; P.gold = Math.max(0, P.gold - dt); P.free = Math.max(0, P.free - dt);
  const was = P.glide; P.glide = !P.on && !swim && !P.plunge && I.jump && (V1.y < -1.2 || was || (vent && P.air > .15)) && P.sta > 0; if (P.glide && !was) { Snd.play('leaf'); beast.kick(2); }
  if (vent && !P.on && !P.plunge) { V1.y = damp(V1.y, 11, P.glide ? 5 : 3.4, dt); P.sta = Math.min(100, P.sta + 40 * dt); if (!P.vented) { Snd.play('gust'); P.vented = true; if (!store.get('tipVent', 0)) { store.set('tipVent', 1); tip('Rising air. Hold jump to ride it on the leaf.'); } } }
  else if (P.skyOn && V1.y < 1) V1.y = damp(V1.y, -.6, 9, dt);
  else if (P.plunge) V1.y = -30;
  else if (P.glide) { P.vented = false; V1.y = Math.max(V1.y - 20 * (P.light || 1) * dt, damp(V1.y, -1.7, 7, dt)); P.sta -= 13 * PK.drift * dt; P.staT = .5; if (Math.random() < dt * 14) FX.emit(P.pos.x + rnd(-.6, .6), P.pos.y + 1.2, P.pos.z + rnd(-.6, .6), rnd(-.4, .4), .5, rnd(-.4, .4), 0xf8f3e4, .06, .9); } else if (!P.on) { P.vented = false; V1.y -= (V1.y > 0 && !I.jump ? 30 : 20) * (P.light || 1) * dt; }
  { const q = clamp(angDiff(P.pyaw === undefined ? P.yaw : P.pyaw, P.yaw) / Math.max(dt, .004), -4, 4); P.pyaw = P.yaw; P.bank = damp(P.bank, P.glide ? clamp(I.mx * .75 - q * .22, -1, 1) : 0, 5, dt); }
  P.staT -= dt; if (P.staT <= 0) P.sta = Math.min(100, P.sta + 30 * dt); P.sta = Math.max(0, P.sta);
  const p = P.pos, steps = Math.ceil(Math.hypot(V1.x, V1.z) * dt / .25) || 1;
  for (let i = 0; i < steps; i++) {
    const ox = p.x, oz = p.z; p.x += V1.x * dt / steps; p.z += V1.z * dt / steps; if (P.on || p.y < W.height(p.x, p.z)) climb(p, ox, oz); const go1 = Math.hypot(V1.x, V1.z) * dt / steps + .07;
    const R = Math.hypot(p.x, p.z), RM = XMAS ? XMAS.vale.edge(p.x, p.z) - 3.5 : 98; if (R > RM) { p.x *= RM / R; p.z *= RM / R; } W.near(p.x, p.z, .5, o => { if (o.top <= p.y + .5) return; const qx = p.x - o.x, qz = p.z - o.z, d = Math.hypot(qx, qz) || .01, m = Math.min(berth(o, qx, qz, p.y) + .4, d + go1); if (d < m) { if (!o.goods) meet(o, qx / d, qz / d); p.x = o.x + qx / d * m; p.z = o.z + qz / d * m; } });
    for (const g of gobs) if (g.alive && g.size > 1.5) { const qx = p.x - g.pos.x, qz = p.z - g.pos.z, d = Math.hypot(qx, qz) || .01, m = g.r + .4; if (d < m && p.y < g.pos.y + g.size) { p.x = g.pos.x + qx / d * m; p.z = g.pos.z + qz / d * m; } }
  }
  let gy = W.ground(p.x, p.z, p.y); const on = W.on, dw = W.depth(p.x, p.z); if (swim || (wade && dw > .7)) { current(p.x, p.z, _a); p.x += _a.x * dt * (swim ? 1 : .4); p.z += _a.z * dt * (swim ? 1 : .4); } if (dw > 1.35) { gy = Math.max(gy, W.waterY - 1.28 + Math.sin(U.uTime.value * 1.8) * .04); if (!P.on && V1.y < -3 && p.y < W.waterY - .2) { if (P.plunge) slam(p, P.topY - p.y, true); else splash(p, sat(-V1.y / 12)); V1.y *= .3; } } if (P.on) { if (gy < p.y - .55) P.on = false; else p.y = damp(p.y, gy, 22, dt); if (V1.y < 0) V1.y = 0; if (hsOf(V1) > 7 && Math.random() < dt * 9 && !wade) FX.emit(p.x + rnd(-.3, .3), p.y + .1, p.z + rnd(-.3, .3), -V1.x * .1, rnd(.4, 1.2), -V1.z * .1, pick([0x8a7550, 0x6f8a3a, 0xb59a5a]), rnd(.07, .18), rnd(.4, .8), { sh: Math.random() < .5 ? 1 : 0, g: 2 }); } if (!P.on) { p.y += V1.y * dt; if (p.y < gy && V1.y > 0) p.y = gy; if (p.y <= gy && V1.y <= 0) { const hard = -V1.y; p.y = gy; P.on = true; V1.y = 0; P.dip = sat(hard / 14); beast.kick(-2 - hard * .32); if (P.plunge) slam(p, P.topY - p.y, false); else if (hard > 7) { FX.puff(p, 0x9a8462, 7, 1.6); buzz(10); } Snd.play(wade ? 'splash' : 'land', { k: sat(hard / 12) }); if (on && on.pad) { V1.y = 15.5; P.on = false; on.pad.t = 0; Snd.play('boing'); if (!store.get('tipPad', 0)) { store.set('tipPad', 1); tip(TOUCH ? 'Hold jump in the air to drift' : 'Hold Space in the air to drift'); } } } }
  stomp(); shoulder(); const hs = Math.hypot(V1.x, V1.z); P.spd = P.on ? hs : 0; P.aimT = P.draw || P.ads ? .9 : (P.aimT || 0) - dt; if (P.swim && hs > 1 && Math.random() < dt * 16) FX.emit(p.x + rnd(-.5, .5), W.waterY + .04, p.z + rnd(-.5, .5), V1.x * .3 + rnd(-.6, .6), rnd(.4, 1.3), V1.z * .3 + rnd(-.6, .6), 0xdff1ee, rnd(.05, .11), .5, { g: 6 });
  { const mv = hs > .7 && (l || P.dashT > 0), f0 = P.face === undefined ? P.yaw : P.face, goal = P.aimT > 0 || !mv && pointing() ? (pointing() && CUR.yaw !== undefined ? CUR.yaw : P.yaw) : mv ? Math.atan2(-V1.x, -V1.z) : f0, d = angDiff(f0, goal); P.face = f0 + d * (1 - Math.exp(-(P.aimT > 0 ? 20 : 9.5) * dt)); P.leanV = damp(P.leanV || 0, clamp(d * 1.2, -1, 1) * sat(hs / 6), 6, dt); } if (P.on) { P.stepD += hs * dt; if (P.stepD > (run ? 2.7 : 2.1)) { P.stepD = 0; if (!wade) FX.tread(p, V1, run); Snd.play(wade ? 'splash' : 'step', { k: run ? 1 : .3, vol: .8 }); if (wade) for (let i = 0; i < (run ? 14 : 7); i++) FX.emit(p.x + rnd(-.3, .3), W.waterY + .05, p.z + rnd(-.3, .3), rnd(-1.3, 1.3), rnd(1.2, 3), rnd(-1.3, 1.3), 0xd9f6fb, rnd(.05, .11), .8, { g: 9, sh: 3, drag: .5 }); } }
  // breath and darts
  P.cool -= dt; if (P.rel >= 0) { P.rel += dt / (1.15 * PK.reload); if (P.rel >= 1) { P.rel = -1; P.mag = PK.mag; Snd.play('tick', { vol: .5 }); } }
  const ct = .62 * PK.charge * (PK.rc || 1) * (P.free > 0 ? .5 : 1), ok = P.rel < 0 && P.mag > 0 && P.roarT <= 0;
  if ((I.pressed || (I.fire && !P.draw)) && ok && P.cool <= 0) { P.draw = true; P.ch = 0; P.inh = false; I.pressed = false; } else if (I.pressed && P.mag <= 0 && P.rel < 0) { reload(); I.pressed = false; }
  if (I.tap > 0 && ((P.draw && P.ch >= TAP) || (I.tap -= dt) <= 0)) { I.tap = 0; I.fire = false; } // a tap: she takes a short breath and blows by herself
  if (P.draw) { P.ch += dt; if (!P.inh && P.ch > .1) { P.inh = true; Snd.play('inhale'); } P.over = smooth(ct + .9, ct + 2.4, P.ch); if (P.tp && P.ch > .08 && P.ch < ct && Math.random() < dt * 34) FX.inhale(beast.lips(V()), pointing() ? aimRay(V()) : lookDir(V())); if (!I.fire) { const pw = sat(P.ch / ct), pf = P.ch >= ct && P.ch <= ct + SWEET * PK.sweet * (PK.rs || 1); P.draw = false; I.pressed = false; shoot(Math.max(.12, pw), pf); P.ch = 0; P.over = 0; } } else { P.ch = 0; P.over = 0; }
  P.sweet = P.draw && P.ch >= ct && P.ch <= ct + SWEET * PK.sweet * (PK.rs || 1) ? 1 : 0; P.pow = P.draw ? sat(P.ch / ct) : 0;
  P.comboT -= dt; if (P.comboT <= 0) P.combo = 0;
}
let shadeN = 0;
/* slide the picture down so that the aim point, and with it the horizon, sits above the middle and Paina stands clear below it */
function aimFrame(k) { camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] = -k; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); P.aimY = (1 - k) / 2; }
function updateCamera(dt) {
  P.dip = damp(P.dip, 0, 8, dt); P.hurt = damp(P.hurt, 0, 2.6, dt); P.recoil = damp(P.recoil, 0, 12, dt); G1.shake = damp(G1.shake, 0, 5, dt); P.bob += dt * (P.spd || 0) * 1.55; const mot = REDUCED ? .25 : 1, sh = G1.shake * .05 * mot, bk = sat((P.spd || 0) / 8) * (P.ads ? .25 : 1) * mot; const portrait = camera.aspect < 1;
  P.tilt = damp(P.tilt, -I.mx * .012 * mot - (P.dashT > 0 ? P.dashSide * .05 : 0), 8, dt); const run = P.on && I.run && P.spd > 6.5, fv = (P.tp ? (P.ads ? 45 : 57) : P.ads ? 36 : 62) + (P.ads ? 0 : P.glide || P.plunge ? 11 : run ? 7 : 0) + (P.dashT > 0 ? 9 : 0) - (P.pow || 0) * (P.ads ? 3 : 4); P.fov = damp(P.fov, fv, 11, dt); camera.fov = P.fov * (portrait ? 1.32 : 1) + (P.tp ? sat((P.pitch - .12) / .7) * (portrait ? 13 : 8) * (1 - (P.ax || 0)) : 0); // looking up, a wider view keeps her in the picture
  camera.rotation.set(P.pitch + P.recoil + rnd(-sh, sh), P.yaw + rnd(-sh, sh), P.tilt - P.bank * .13 * mot + rnd(-sh, sh) * .6 + Math.sin(P.bob * .5) * .0035 * bk, 'YXZ'); eye(camera.position); P.eyeY = damp(P.eyeY || camera.position.y, camera.position.y, 26, dt); if (Math.abs(P.eyeY - camera.position.y) > .8) P.eyeY = camera.position.y; camera.position.y = P.eyeY - P.dip * .28 + Math.abs(Math.sin(P.bob * .5 + .8)) * .07 * bk;
  if (P.tp) {
    P.ax = damp(P.ax || 0, P.ads ? 1 : 0, 9, dt); const A = P.ax, e = camera.position, L = P.cl || (P.cl = e.clone()); if (L.distanceToSquared(e) > 36) L.copy(e); const kf = 1 - Math.exp(-(6.5 + A * 16) * dt), la = .10 * (1 - A); L.x += (e.x + P.vel.x * la - L.x) * kf; L.y += (e.y - L.y) * (1 - Math.exp(-((P.on ? 5 : 8) + A * 14) * dt)); L.z += (e.z + P.vel.z * la - L.z) * kf; P.boom = damp(P.boom || 0, P.glide || P.plunge ? 1 : 0, 2.6, dt); const fall = P.fallC = damp(P.fallC || 0, P.air > .35 && P.vel.y < -4 ? 1 : 0, 4, dt);
    P.near = damp(P.near || 0, P.aimT > .3 && P.rel < 0 ? 1 : 0, 5, dt); /* drawing breath brings the camera closer and to the side */ const rt = V(1, 0, 0).applyEuler(camera.rotation), b = V(0, lerp(portrait ? .15 : .14, .06, A), 1).applyEuler(ORB.copy(camera.rotation).set(P.pitch > .08 ? .08 + (P.pitch - .08) * .60 : camera.rotation.x, camera.rotation.y, camera.rotation.z)) /* looking up, the camera tilts more than it sinks, so she stays low in the picture instead of filling it */, want = lerp((4.5 + sat((P.spd - 6) / 4) * .8 + P.boom * 1.5) * (portrait ? 1.18 - P.near * .30 : 1.06 - P.near * .10), 3.2, A), side = lerp(1.3 - P.boom * .7, 1.8, A) * (portrait ? lerp(P.near * .56, .42, A) * (1 - .85 * sat((P.pitch - .12) / .45)) : 1), o = L.clone(); o.y -= lerp((portrait ? -.42 : .06) - fall * .7, portrait ? -.40 : .02, A);
    const bad = (p, r) => { if (p.y < Math.max(W.height(p.x, p.z) + .6, W.depth(p.x, p.z) > 0 ? W.waterY + .22 : -99)) return true; let q = false; W.near(p.x, p.z, .4, s => { if (!s.thin && p.y < s.top + .1 && Math.hypot(p.x - s.x, p.z - s.z) < (s.tree && p.y < W.height(s.x, s.z) + 2.4 ? s.r * 1.4 : berth(s, p.x - s.x, p.z - s.z, p.y)) + (s.tree ? r : .3)) { q = true; return true; } }); return q; };
    let S = side, D = want; for (let t = .3; t <= side + .15; t += .15) if (bad(_d.copy(o).addScaledVector(rt, t), .3)) { S = Math.max(0, t - .3); break; } P.camS = damp(P.camS === undefined ? S : P.camS, S, S < P.camS ? 14 : 4, dt); o.addScaledVector(rt, P.camS);
    for (let t = .3; t <= want + .2; t += .2) if (bad(_d.copy(o).addScaledVector(b, t), Math.min(.7, .3 + t * .14))) { D = Math.max(.6, t - .3); break; }
    P.camD = D < P.camD ? damp(P.camD, D, 22, dt) : damp(P.camD, D, 3.2, dt); camera.position.copy(o).addScaledVector(b, P.camD); const fl = Math.max(W.height(camera.position.x, camera.position.z) + .55, W.depth(camera.position.x, camera.position.z) > 0 ? W.waterY + .16 : -99); if (camera.position.y < fl) camera.position.y = fl;
  } else P.cl = null;
  aimFrame(portrait ? .24 : .06); camera.updateMatrixWorld(); if (pointing()) { const f = aimRay(_d).multiplyScalar(24).add(camera.position).sub(eye(_b)); CUR.yaw = Math.atan2(-f.x, -f.z); CUR.pitch = Math.atan2(f.y, Math.hypot(f.x, f.z)); }
  if (++shadeN % 5 === 0) { P.open = smooth(.4, .9, W.openAt(P.pos.x, P.pos.z)) * smooth(58, 88, Math.hypot(P.pos.x, P.pos.z)); let lit = 1; const d = U.uSunDir.value, o = eye(_b); for (let t = 1; t < 26 && lit; t += 1.3) W.near(o.x + d.x * t, o.z + d.z * t, .2, s => { if (s.tree && Math.hypot(o.x + d.x * t - s.x, o.z + d.z * t - s.z) < s.r) { lit = 0; return true; } }); P.shadeT = lit ? .85 : .1; } P.shade = damp(P.shade, P.shadeT === undefined ? .8 : P.shadeT, 6, dt);
  { const s = Math.max(0, camera.getWorldDirection(_d).dot(U.uSunDir.value)); P.adapt = damp(P.adapt || 1, 1 + .03 * (1 - P.shade) - .05 * s * s * P.shade, 1.5, dt); } // the eye adapts: darker toward the sun, brighter in deep shade
}

/* ---------- waves ---------- */
function compose(w) {
  const boss = w % 5 === 0, list = []; let b = 5 + w * 2 + w * w * .07; if (boss) { b *= .5; for (let i = 0; i < 1 + Math.floor(w / 15); i++) list.push('ogre'); }
  const wt = { scamp: Math.max(.35, 1.1 - w * .05), slinger: .55, bomber: .45, brute: .34, shaman: .24, thief: .2 }; const cap = { thief: 1 + Math.floor(w / 7), shaman: 1 + Math.floor(w / 9), brute: 1 + Math.floor((w - 5) / 2.5) }, n = {};
  for (const k in TYPES) if (TYPES[k].from === w && k !== 'ogre') { list.push(k, ...(k === 'scamp' || k === 'thief' || k === 'shaman' ? [] : [k])); n[k] = 2; b -= TYPES[k].cost * 2; }
  while (b > 0 && list.length < 46) { const pool = Object.keys(wt).filter(k => TYPES[k].from <= w && (n[k] || 0) < (cap[k] === undefined ? 99 : cap[k])); let r = Math.random() * pool.reduce((s, k) => s + wt[k], 0), k = pool[0]; for (const q of pool) { r -= wt[q]; if (r <= 0) { k = q; break; } } n[k] = (n[k] || 0) + 1; list.push(k); b -= TYPES[k].cost; }
  const head = boss ? list.splice(0, 1 + Math.floor(w / 15)) : []; for (let i = list.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[list[i], list[j]] = [list[j], list[i]]; } list.splice(Math.min(3, list.length), 0, ...head); return list;
}
function startWave() {
  G1.wave++; const w = G1.wave; if (XMAS) XMAS.wave(w); G1.queue = XMAS ? XMAS.muster(w, XMAS.deal(w, () => compose(w))) : compose(w); G1.total = G1.queue.length; G1.spawnT = .2; G1.prep = XMAS ? XMAS.beat.rest(w) : w === 1 ? 2.4 : 3; G1.clearT = G1.stale = 0; Snd.play('wave'); const nw = Object.keys(TYPES).find(k => TYPES[k].from === w);
  banner(XMAS ? XMAS.title(w) : 'Wave ' + w, XMAS && XMAS.eve(w) || (w % 5 === 0 ? 'Something heavy is walking' : w === 1 ? (XMAS ? 'They are after the toy factory' : 'The goblins have found you') : { gold: 'The light is still warm', green: 'Mist comes down from the rim', dusk: 'They like the last light', night: 'Watch for lit eyes', dawn: 'You made it to morning' }[ENV.name]));
  if (nw && w > 1 && !(XMAS && nw === 'ogre')) setTimeout(() => G1.mode === 'play' && newcomer(nw), XMAS ? 3500 : 2600); if (w > 1) for (const b of W.bushes) if (!b.full && Math.random() < .5) { b.full = true; b.r.visible = true; }
  
}
function spawnSpot(type) { // in a goblin camp if one is near, otherwise out in the trees ahead or behind
  if (XMAS) return XMAS.spot();
  const cs = W.camps.filter(c => { const d = Math.hypot(c.bx - P.pos.x, c.bz - P.pos.z); return d > 14 && d < 52; }); if (cs.length && Math.random() < .4) { const c = pick(cs); return [c.bx + rnd(-1.5, 1.5), c.bz + rnd(-1.5, 1.5)]; }
  for (let t = 0; t < 40; t++) { const a = P.yaw + Math.PI + rnd(-2.2, 2.2) * (t < 20 ? 1 : 1.5), r = rnd(19, 33) + (type === 'ogre' ? 6 : 0), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (Math.hypot(x, z) > 90) continue; let ok = Math.abs(x - W.streamX(z)) > 5; W.near(x, z, 1.2, s => { if (Math.hypot(x - s.x, z - s.z) < berth(s, x - s.x, z - s.z) + (type === 'ogre' ? 1.4 : .7)) { ok = false; return true; } }); if (ok) return [x, z]; } return [P.pos.x * .6, P.pos.z * .6 + 14];
}
function updateWaves(dt) {
  if (G1.prep > 0) { G1.prep -= dt; return; } const w = G1.wave, alive = gobs.reduce((n, g) => n + (g.alive ? 1 : 0), 0), cap = XMAS ? XMAS.beat.crowd(w) : Math.min(24, 6 + w);
  for (const e of G1.extra.splice(0)) new Gob(e.type, clamp(e.x, -88, 88), clamp(e.z, -88, 88), { wave: w });
  G1.spawnT -= dt; if (G1.queue.length && alive < cap && G1.spawnT <= 0) { const t = G1.queue.shift(), [x, z] = spawnSpot(t), el = w > 5 && t !== 'ogre' && t !== 'thief' && (XMAS ? XMAS.chance() : Math.random()) < Math.min(.45, (w - 5) * .05); const g = new Gob(t, x, z, { wave: w, elite: el || XMAS && XMAS.giant(t) }); if (XMAS) XMAS.born(g); if (t === 'ogre') { Snd.play('horn'); if (XMAS) { const b = XMAS.BOSS[g.who]; banner(b.n, b.say); } else banner(w >= 10 ? 'The big ogre' : 'Ogre', 'Jump when it slams the ground'); } G1.spawnT = XMAS ? XMAS.beat.next(w, alive + 1, G1.total - G1.queue.length) : Math.max(.28, 1.25 - w * .06) * rnd(.5, 1.4) * (alive < 3 ? .4 : 1); }
  if (ST.kills !== G1.lastK || G1.queue.length || alive > 3) { G1.lastK = ST.kills; G1.stale = 0; } else if ((G1.stale += dt) > (XMAS ? 14 : 28)) { // the last few can't hide for ever: they dig in and come up close by
    G1.stale = 0; for (const g of gobs) if (g.alive && (XMAS ? Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z) > 22 : g.type !== 'thief')) { FX.dirt(g.pos, g.size); const [x, z] = XMAS ? XMAS.close() : spawnSpot(g.type); g.pos.set(x, W.height(x, z), z); g.vel.set(0, 0, 0); g.air = false; g.said = g.done = 0; g.cd = .6; g.set('emerge'); FX.dirt(g.pos, g.size); Snd.at('dig', g.pos); }
  }
  G1.left = G1.queue.length + alive; if (!G1.queue.length && !alive) { if (!G1.clearT) { if (XMAS) XMAS.cleared(w); const b = 200 * w; G1.score += b; if (XMAS && w === 10) { XMAS.fort.saved = true; banner('Ten waves held', 'The night goes on. How long can you hold?'); } else banner('Wave ' + w + ' cleared', '+' + b); Snd.play('gift'); } G1.clearT += dt; if (G1.clearT > 2.1) openGifts(); }
}

/* ---------- screens ---------- */
const show = (id, on) => { $(id).classList.toggle('on', on); if (id === 'loading') { const v = $(id).querySelector('video'); if (on) v.play().catch(() => {}); else v.pause(); } }; let banT, tipT, toaT;
const talking = () => $('newcomer').classList.contains('on') || performance.now() < (banner.until || 0) || $('banner').getAnimations().some(a => a.playState === 'running'); // a wave's name or a goblin's card is up: hints wait
function banner(a, b) { if (XMAS) { $('tip').classList.remove('on'); $('newcomer').classList.remove('on'); banner.until = performance.now() + 3300; } $('ban1').textContent = a; $('ban2').textContent = b || ''; const e = $('banner'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function tip(t, ms = 3600, tries = 12) { if (XMAS && talking()) { if (tries) setTimeout(() => G1.mode === 'play' && tip(t, ms, tries - 1), 500); return; } if (XMAS) t = XMAS.say(t); $('tip').textContent = t; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), ms); }
function toast(t) { if (XMAS) t = XMAS.say(t); $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toaT); toaT = setTimeout(() => $('toast').classList.remove('on'), 1500); }
function newcomer(k) { const t = TYPES[k]; $('nw-i').src = PORTRAIT[k]; $('nw-n').textContent = t.name; $('nw-h').textContent = t.hint; const e = $('newcomer'); e.classList.add('on'); if (XMAS) $('tip').classList.remove('on'); setTimeout(() => e.classList.remove('on'), 5600); }
/* Mouse capture can be refused by the window the game runs in. So the mouse always steers: captured, by raw movement;
   not captured, by cursor movement, and holding it near a side keeps turning. Capture is asked for again on later clicks. */
const FREE = !!XMAS && !Element.prototype.requestPointerLock; // an iPad never captures the cursor: two fingers on the trackpad and the arrow keys turn the view without an end
function hold() { if (document.activeElement && document.activeElement !== $('view')) document.activeElement.blur(); window.focus(); $('view').focus({ preventScroll: true }); } // the keyboard goes to the game, not to the button that was pressed last
/* what the player last used decides the controls on the screen, the hints and the layout */
function setInput(touch) {
  if (TOUCH === touch) return; TOUCH = touch; document.body.classList.toggle('touch', touch); dropTouches(); I.tap = 0; I.fire = I.pressed = I.aim = false; I.edge = I.edgeY = 0; readKeys(); $('t-aim').classList.remove('sel'); if (touch) unlock(); else if (FREE && document.fullscreenElement) document.exitFullscreen().catch(() => {}); // Safari on an iPad interrupts whoever types on a full screen page
  if (!touch && COARSE && G1.mode === 'play' && !store.get('kbTip', 0)) { store.set('kbTip', 1); tip('W A S D moves, Space jumps, hold the click to blow'); }
}
function lock() {
  if (TOUCH || locked() || G1.noLock >= 3 || performance.now() - (G1.askedAt || -1e4) < 350) return; G1.askedAt = performance.now(); const cv = $('view'); window.focus(); cv.focus({ preventScroll: true });
  if (!cv.requestPointerLock) { G1.noLock = 9; return; } try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(lockFailed); } catch (e) { lockFailed(); }
}
function lockFailed() { if (locked() || G1.failT === G1.askedAt) return; G1.failT = G1.askedAt; G1.noLock = (G1.noLock || 0) + 1; }
const locked = () => document.pointerLockElement === $('view');
function unlock() { if (locked()) { G1.selfUnlock = true; document.exitPointerLock(); } }
function setMode(m) { G1.mode = m; document.body.dataset.mode = m; show('menu', m === 'menu'); show('pause', m === 'pause'); show('gifts', m === 'gift'); show('result', false); if (XMAS) show('shop', false); show('hud', m === 'play'); if (XMAS && m === 'play') { hold(); CUR.armed = false; CUR.first = 0; CUR.w = 0; } if (m !== 'play') { I.tap = 0; I.fire = I.pressed = I.aim = I.run = I.jump = false; I.k = {}; I.mx = I.mz = 0; dropTouches(); } }
let giftPick = [];
function openGifts() {
  setMode('gift'); unlock(); const pool = GIFTS.filter(g => g.lv && got(g) < g.lv.length), spare = GIFTS.filter(g => g.once); giftPick = XMAS ? XMAS.offer(pool) : []; while (giftPick.length < 3 && pool.length) giftPick.push(pool.splice(Math.random() * pool.length | 0, 1)[0]); while (giftPick.length < 3 && spare.length) giftPick.push(spare.shift());
  $('giftrow').innerHTML = giftPick.map((g, i) => { const n = g.lv ? got(g) : 0; const say = XMAS ? XMAS.note(g) : ''; return `<button class="gift${g.mix ? ' gold' : ''}" id="gift${i}" type="button">${ico(g)}<b>${g.n}</b><span>${g.lv ? g.lv[n][0] : g.once}</span><em>${g.mix ? say : g.lv ? steps(g, true) + (n + 1 === g.lv.length ? 'Last step' : n ? `Step ${n + 1} of ${g.lv.length}` : 'New') + say : 'Just this once'}</em></button>`; }).join(''); giftPick.forEach((g, i) => $('gift' + i).addEventListener('click', () => takeGift(i))); G1.giftAt = performance.now();
}
function takeGift(i) { const g = giftPick[i]; if (G1.mode !== 'gift' || !g || performance.now() - G1.giftAt < 350) return; if (g.lv) { g.lv[got(g)][2](PK); PK.got[g.id] = got(g) + 1; if (XMAS) XMAS.took(g); } else g.f(PK); heal(Math.round((P.max - P.hp) * .3)); P.wool = P.woolMax; Snd.play('pick'); setMode('play'); lock(); startWave(); drawPips(); }
/* the gifts you carry, on the pause screen: tap one to read what it does now */
function listGifts() {
  const gs = held(), say = g => { $('p-say').textContent = g ? g.n + ': ' + g.lv[got(g) - 1][1] : TOUCH ? 'Tap a gift to read it' : 'Point at a gift to read it'; }; $('p-giftwrap').hidden = !gs.length; say();
  $('p-gifts').innerHTML = gs.map(g => `<li><button type="button" aria-label="${g.n}: ${g.lv[got(g) - 1][1]}">${ico(g)}${steps(g)}</button></li>`).join(''); [...$('p-gifts').querySelectorAll('button')].forEach((b, i) => { for (const e of ['click', 'pointerenter', 'focus']) b.addEventListener(e, () => say(gs[i])); });
}
function pause() { if (G1.mode !== 'play') return; listGifts(); setMode('pause'); unlock(); }
function resume() { if (G1.mode !== 'pause') return; Snd.start(); setMode('play'); G1.askedAt = -1e4; lock(); }

const RANKS = [[1, 'Lost ball of fluff'], [3, 'Twig snapper'], [5, 'Thicket prowler'], [7, 'Goblin bane'], [10, 'Night whistler'], [14, 'Old one of the woods'], [19, 'The forest itself']];
/* what happens on the way down: the reed drops, she lands on her seat, then on her side in a cloud of cotton */
let fallen = null;
const COTTON = [0xffffff, 0xfff3ea, 0xffe3ee];
function cotton(p, n, v) { for (let i = 0; i < n; i++) { const a = rnd(TAU), k = rnd(.3, 1); FX.emit(p.x + Math.cos(a) * .25 * k, p.y + rnd(.02, .25), p.z + Math.sin(a) * .25 * k, Math.cos(a) * v * k, rnd(.3, 1.5) * v * .7, Math.sin(a) * v * k, pick(COTTON), rnd(.07, .20), rnd(1.3, 3.2), { sh: 4, g: rnd(.15, .5), drag: 2.6 }); } }
function cottonBed(yaw) { // she comes down on a drift of it, longer than wide, deepest at the back
  const c = Math.cos(yaw), q = Math.sin(yaw); for (let i = 0; i < 64; i++) { const a = rnd(TAU), k = Math.sqrt(Math.random()), u = Math.cos(a) * k * 1.05 + .42, w = Math.sin(a) * k * .62, x = P.pos.x - c * u - q * w, z = P.pos.z + q * u - c * w; FX.emit(x, Math.max(W.height(x, z), P.pos.y - .1) + rnd(.08, .20) + (1 - k) * .16, z, 0, rnd(0, .2), 0, pick(COTTON), rnd(.20, .36), rnd(9, 14), { sh: 4, g: 0, drag: 3 }); }
}
function dropReed() { if (fallen) scene.remove(fallen.m); const m = beast.dropReed(), a = P.face === undefined ? P.yaw : P.face; scene.add(m); fallen = { m, v: V(Math.cos(a) * 1.1, 1.6, -Math.sin(a) * 1.1), t: 0, q: new T.Quaternion().setFromEuler(new T.Euler(0, a + 1.1, 0)) }; }
function updateLoss(dt) {
  if (XMAS && XMAS.fort.fell) return; const t = G1.overT, at = k => P.cueD < k && t >= k; if (at(.5)) { dropReed(); } if (at(1.05)) { beast.flop(3.4); cotton(P.pos, 12, .8); Snd.play('hit', { vol: .4 }); }
  if (at(2.36)) { beast.flop(2.6); const c = Math.cos(beast.rotation.y), q = Math.sin(beast.rotation.y); cottonBed(beast.rotation.y); cotton(_a.set(P.pos.x - c * .5, P.pos.y, P.pos.z + q * .5), 70, 2); Snd.play('leaf', { vol: .6 }); WAKE.press(P.pos.x, P.pos.z, 1.6, 1, .1); } P.cueD = t;
  if (t > 2.36 && Math.random() < dt * 7) FX.emit(P.pos.x + rnd(-.6, .6), P.pos.y + rnd(.1, .5), P.pos.z + rnd(-.6, .6), rnd(-.2, .2), rnd(.2, .5), rnd(-.2, .2), pick(COTTON), rnd(.04, .08), rnd(2, 4), { sh: 4, g: -.05, drag: .5 });
  if (fallen) { const m = fallen.m, v = fallen.v; v.y -= 14 * dt; m.position.addScaledVector(v, dt); const g = W.ground(m.position.x, m.position.z, m.position.y) + .035; if (m.position.y < g) { m.position.y = g; v.y = v.y < -1.4 ? -v.y * .32 : 0; v.x *= .5; v.z *= .5; } fallen.t += dt; m.quaternion.slerp(fallen.q, 1 - Math.exp(-6 * dt)); }
}
function gameOver() {
  setMode('over'); show('hud', false); unlock(); Snd.play('over'); G1.overT = 0; G1.slowT = .35; G1.skip = false; P.cueD = 0; P.lostY = Math.atan2(camera.position.x - P.pos.x, camera.position.z - P.pos.z); P.lostR = Math.hypot(camera.position.x - P.pos.x, camera.position.z - P.pos.z); P.lostH = camera.position.y - P.pos.y; P.vel.set(0, 0, 0); for (const g of gobs) if (g.alive) { g.said = g.done = 0; g.cd = 1; g.set('seek'); g.air = false; } for (const d of darts) scene.remove(d.m); darts.length = 0;
  const s = ST, best = store.get('best', { score: 0, wave: 0 }), isBest = G1.score > best.score || !store.get('best', null); if (isBest && !XMAS) store.set('best', { score: G1.score, wave: G1.wave }); const rank = (XMAS ? XMAS.RANKS : RANKS).filter(r => G1.wave >= r[0]).pop()[1], mm = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), pc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
  $('r-rank').textContent = rank; $('r-rank').style.setProperty('--n', tr(rank).length); $('r-score').textContent = G1.score.toLocaleString('en-US'); $('r-best').textContent = isBest ? (best.score ? 'New best. The old one was ' + best.score.toLocaleString('en-US') : 'Your first score to beat') : 'Your best is ' + best.score.toLocaleString('en-US') + ', on wave ' + best.wave;
  if (XMAS) XMAS.finish(rank);
  $('r-stats').innerHTML = [['Wave', G1.wave, 0], ['Goblins', s.kills, 1], ['Hits', pc + '%', 2], XMAS ? ['Points', G1.score.toLocaleString('en-US')] : ['Time', mm(G1.time), 3], ['Head hits', s.heads], ['Perfect breaths', s.perfect], ['Longest streak', s.combo], ['Longest shot', Math.round(s.far) + ' m'], ['Tallest felled', s.tall ? s.tall.toFixed(1) + ' m' : 'None'], ['Damage taken', Math.round(s.taken)]].map(([a, b, i]) => `<div${i >= 0 ? ' class="k"' : ''}>${i >= 0 ? `<i class="ic" style="--x:${i};--y:0"></i>` : ''}<dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('r-gobs').innerHTML = Object.keys(TYPES).filter(k => s.by[k]).map(k => `<li><img src="${PORTRAIT[k]}" alt=""><b>${s.by[k]}</b><span>${TYPES[k].name}${s.by[k] > 1 ? 's' : ''}</span></li>`).join('') || '<li class="none">No goblins felled this time</li>';
  const gs = held(); $('r-gifts').innerHTML = gs.map(g => `<li title="${g.n}" aria-label="${g.n}, step ${got(g)} of ${g.lv.length}">${ico(g)}${steps(g)}</li>`).join(''); $('r-giftwrap').hidden = !gs.length; $('r-seed').textContent = G1.seed;
  G1.text = `Sarabatana${XMAS ? ', Christmas edition' : ''}: ${G1.score.toLocaleString('en-US')} points\n${rank}, wave ${G1.wave}, ${s.kills} goblins in ${mm(G1.time)}, ${pc}% accuracy\n${XMAS ? 'Valley' : 'Forest'}: ${G1.seed}`; $('copy').textContent = 'Copy result';
}
const WORDS = [['mossy', 'amber', 'hollow', 'quiet', 'crooked', 'silver', 'foggy', 'old', 'hungry', 'golden', 'deep', 'thorny'], ['ipe', 'jatoba', 'heron', 'fern', 'toad', 'antler', 'owl', 'root', 'ember', 'river', 'jaguar', 'paina']];
const newSeed = () => pick(WORDS[0]) + '-' + pick(WORDS[1]) + '-' + (10 + Math.random() * 90 | 0);
async function setForest(seed) { // builds (or rebuilds) the world for a seed
  seed = (seed || '').trim().toLowerCase().slice(0, 32) || newSeed(); if (W && W.seed === seed && W) { for (const b of W.bushes) { b.full = true; b.r.visible = true; } return; } show('loading', true); const lab = $('loadtxt'); lab.textContent = XMAS ? 'Letting it snow' : 'Growing the forest'; await new Promise(r => setTimeout(r, 30));
  if (W) { W.dispose(); } W = await buildWorld(seed, COARSE ? DETAIL.phone : DETAIL.desk, async f => { $('loadbar').style.width = 68 + f * 30 + '%'; await new Promise(r => setTimeout(r, 0)); }); scene.add(W.group); fxScene.add(W.fx); U.uWaterY.value = W.waterY; G1.seed = seed; $('seed').value = seed; ENV.lastEl = -9; show('loading', false);
}
function clearField() { resetProps(); if (fallen) { scene.remove(fallen.m); fallen = null; } for (const g of gobs) g.free(); gobs.length = 0; for (const s of shots) scene.remove(s.m); shots.length = 0; for (const d of darts) scene.remove(d.m); darts.length = 0; for (const i of items) scene.remove(i.m); items.length = 0; for (const r of rings) scene.remove(r.m); rings.length = 0; for (const s of stuckPool) s.parent && s.parent.remove(s); stuckPool.length = 0; FX.clear(); G1.extra.length = 0; }
function fullscreen() { // phones: use the whole screen when the page is allowed to
  const e = document.documentElement; if (!TOUCH || document.fullscreenElement || !e.requestFullscreen) return; try { const r = e.requestFullscreen({ navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (x) { /* not allowed here */ }
}
/* shader programs are built the first time something is drawn, which would freeze a frame mid-fight: one speck of goblin far below ground
   keeps theirs alive between waves, and the hidden effects are compiled up front */
function warm() {
  if (XMAS) XMAS.cold();
  const m = FIG.scamp ? makeFigure('scamp', M.gobSkin(FIG.scamp.map)).mesh : new T.Mesh(GOBGEO.scamp.body, M.gobKey()); m.position.set(0, -300, 0); m.scale.setScalar(.001); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); if (FIG.scamp) { const o = new T.Mesh(GOBGEO.brute.body, M.gobKey()); o.position.copy(m.position); o.scale.copy(m.scale); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; scene.add(o); } // and one of the goblins that are still built from plain shapes
  renderer.setRenderTarget(post.main); renderer.compile(scene, camera); renderer.compile(fxScene, camera); renderer.setRenderTarget(null);
  // then one whole frame with everything in it, seen or not, so that no shape or picture has to travel to the graphics chip during play
  const dart = new T.Mesh(TRAIL.geo, TRAIL.thorn); scene.add(dart); const n = gobs.length, cast = Object.keys(TYPES).map(k => new Gob(k, 0, 0)), was = []; for (const s of [scene, fxScene]) s.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.isInstancedMesh ? o.count : -1]); if (o.count === 0) o.count = 1; o.visible = true; o.frustumCulled = false; });
  renderer.shadowMap.needsUpdate = true; post.render(scene, fxScene, camera, null, null, { hurt: 0, low: 0, roar: 0, exposure: 1 }); for (const [o, v, f, c] of was) { o.visible = v; o.frustumCulled = f; if (c >= 0) o.count = c; } for (const g of cast) g.free(); gobs.length = n; scene.remove(dart); renderer.shadowMap.needsUpdate = true;
}
async function play(seed) {
  const lost = G1.mode === 'over';
  Snd.start(); lock(); fullscreen(); setMode('load'); clearField(); const old = W; await setForest(seed); PK = freshPerks(); if (W !== old) warm(); ST = { shots: 0, hits: 0, heads: 0, perfect: 0, kills: 0, by: {}, combo: 0, far: 0, tall: 0, taken: 0, healed: 0, roars: 0 }; Object.assign(G1, { wave: 0, score: 0, time: 0, shake: 0, slowT: 0, queue: [], left: 0 }); resetPlayer(); if (XMAS) { XMAS.begin(); XMAS.fresh(); } P.wake = lost ? 1 : 0; if (lost) { beast.rotation.y = P.yaw; cottonBed(P.yaw); } ENV.set(9.5); setMode('play'); if (!locked()) lock(); drawPips(); startWave(); if (XMAS) XMAS.arrive(); G1.tips = 0;
}
function toMenu() { clearField(); resetPlayer(); if (XMAS) XMAS.begin(); ENV.set(14.5); G1.menuT = 0; setMode('menu'); bestLine(); }
function bestLine() { if (XMAS) { $('best').textContent = XMAS.record(); return; } const b = store.get('best', null); $('best').textContent = b ? 'Your best: ' + b.score.toLocaleString('en-US') + ' on wave ' + b.wave : ''; }
const ORB = new T.Euler(0, 0, 0, 'YXZ'), TAP = .30; // seconds of breath in a tap
const TIPS = [[3.4, () => TOUCH ? 'Left thumb moves, right thumb looks' : 'Move with W A S D, look with the mouse'], [7, () => TOUCH ? 'Tap the right side to blow. Hold it for a full breath, aim, let go.' : 'Hold the left button to draw breath, let go to blow'], [14, () => 'Let go just as the ring turns gold for a perfect breath'], [23, () => TOUCH ? 'Dash into goblins to send them flying' : 'Q dashes. Dash into goblins to send them flying.'], [31, () => 'Berry bushes, red on the map, heal you'], [40, () => TOUCH ? 'Hold Jump in the air to glide on your leaf' : 'Hold Space in the air to glide on your leaf'], [50, () => 'Draw breath in the air to slow time. Kills from the air keep you flying.'], [60, () => 'Dash while high up to dive onto goblins'], [70, () => 'Land on a goblin’s head to bounce off it'], [80, () => 'Dash just before a blow lands to slow the world']];

/* ---------- HUD ---------- */
let hudN = {};
const setT = (id, v) => { if (hudN[id] !== v) { hudN[id] = v; $(id).textContent = v; } }, setS = (id, p, v) => { const k = id + p; if (hudN[k] !== v) { hudN[k] = v; $(id).style.setProperty(p, v); } };
function drawPips() { $('pips').innerHTML = Array.from({ length: PK.mag }, () => '<i></i>').join(''); hudN.mag = -1; }
function updateHud(dt) {
  if (XMAS && TOUCH) XMAS.thumbs(dt);
  const nh = Math.ceil(P.max / HEART); if (hudN.nh !== nh) { hudN.nh = nh; hudN.hp = -1; $('hearts').innerHTML = '<i><b></b></i>'.repeat(nh); }
  const hp = Math.ceil(P.hp), wl = Math.ceil(P.wool); if (hudN.hp !== hp || hudN.wl !== wl) { hudN.hp = hp; hudN.wl = wl; $('hearts').setAttribute('aria-label', hp + ' of ' + P.max + ' health' + (P.woolMax ? ', ' + wl + ' of ' + P.woolMax + ' wool' : '')); [...$('hearts').children].forEach((e, i) => { e.style.setProperty('--v', sat(P.hp / HEART - i).toFixed(2)); e.style.setProperty('--w', sat(P.wool / WOOL - i).toFixed(2)); }); }
  setS('stbar', '--v', (P.sta / 100).toFixed(2)); setT('score', XMAS ? XMAS.clock(G1.time) : G1.score ? G1.score.toLocaleString('en-US') : ''); setT('wave', 'Wave ' + G1.wave); setT('left', G1.prep > 0 ? 'Get ready' : XMAS && !G1.left ? '' : (G1.left || 0) + (G1.left === 1 ? ' goblin left' : ' goblins left')); const m = comboMul(); setT('combo', P.combo > 1 ? P.combo + ' in a row' + (m > 1 ? ', ×' + m : '') : ''); setS('combo', '--v', sat(P.comboT / 5).toFixed(2)); setS('rage', '--v', (P.rage / 100).toFixed(2)); $('rage').classList.toggle('full', P.rage >= 100); if (TOUCH) { setS('t-roar', '--v', (P.rage / 100).toFixed(2)); $('t-roar').classList.toggle('full', P.rage >= 100); $('t-dash').classList.toggle('wait', P.dashC > 0 && P.on); $('t-dash').classList.toggle('dive', !P.on && !P.swim && P.air > .3 && P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y) > 3); } setT('ragel', P.rage >= 100 ? (TOUCH ? 'Roar' : 'E to roar') : 'Roar');
  if (hudN.mag !== P.mag) { hudN.mag = P.mag; [...$('pips').children].forEach((e, i) => e.classList.toggle('off', i >= P.mag)); } for (const k of ['frog', 'fire']) setT('n-' + k, P.sp[k]); if (hudN.kind !== P.kind) { hudN.kind = P.kind; for (const k in KIND) $('k-' + k).classList.toggle('sel', k === P.kind); } $('hpwrap').classList.toggle('low', P.hp < P.max * .3); if (XMAS) XMAS.teach(); else if (G1.tips < TIPS.length && G1.wave === 1 && G1.time > TIPS[G1.tips][0]) tip(TIPS[G1.tips++][1]());
}
const prj = V(); let insetTop = 0, insetR = 0;
function overlay(dt) {
  const w = hud.clientWidth, h = hud.clientHeight, c = hx, d = hud.width / w; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); if (G1.mode !== 'play' || XMAS && XMAS.cine > .5) return; const cx = w / 2, cy = h * (P.aimY || .5), small = w < 700 && h > w, font = 'Nunito,system-ui,sans-serif'; const proj = p => { prj.copy(p).project(camera); return prj.z < 1 && prj.z > -1 ? [(prj.x * .5 + .5) * w, (-prj.y * .5 + .5) * h, prj.x, prj.y] : null; };
  c.textAlign = 'center'; c.textBaseline = 'middle'; let boss = null;
  for (const g of gobs) if (g.alive) { if (g.type === 'ogre') { boss = g; continue; } if (g.mark <= 0 && !g.elite) continue; if (XMAS) { XMAS.gauge(c, proj, g, dt); continue; } const q = proj(g.headAt(_a).setY(g.pos.y + g.size * 1.08)); if (!q) continue; const ds = camera.position.distanceTo(g.pos); if (ds > 50) continue; const bw = clamp(420 * g.size / ds, 20, 90), a = Math.min(1, g.elite ? 1 : g.mark); c.globalAlpha = a; c.fillStyle = 'rgba(62,36,22,.75)'; c.fillRect(q[0] - bw / 2 - 1, q[1] - 3, bw + 2, 6); c.fillStyle = g.poison > 0 ? '#4fe39a' : g.elite ? '#ffb43a' : '#e8603f'; c.fillRect(q[0] - bw / 2, q[1] - 2, bw * sat(g.hp / g.maxHp), 4); c.globalAlpha = 1; }
  for (const o of FX.words) { const q = proj(_a.copy(o.p).setY(o.p.y + o.t * 1.1)); if (!q) continue; const t = o.t; c.globalAlpha = t < .6 ? 1 : 1 - (t - .6) / .4; const sz = (typeof o.txt === 'number' ? (o.big ? 28 : 20) : 16) * (t < .1 ? .6 + t * 5 : 1.1 - Math.min(.1, t)); c.font = `800 ${sz}px ${font}`; c.lineWidth = 4; c.strokeStyle = 'rgba(62,36,22,.65)'; c.lineJoin = 'round'; const x = q[0] + o.vx * t * 60; c.strokeText(o.txt, x, q[1]); c.fillStyle = o.col; c.fillText(o.txt, x, q[1]); } c.globalAlpha = 1;
  // crosshair: the ring closes as the breath fills
  const ax = pointing() ? CUR.u * w : cx, ay = pointing() ? CUR.v * h : cy;
  const pw = P.pow, r = lerp(P.ads ? 20 : 26, 8, pw); c.lineCap = 'round'; c.strokeStyle = XMAS ? 'rgba(52,26,30,.9)' : 'rgba(62,36,22,.45)'; c.lineWidth = XMAS ? 6 : 4; /* on snow a pale sight needs a dark edge */ const col = P.sweet ? '#ffcf4d' : pw >= 1 ? '#fff' : 'rgba(255,248,230,.92)'; const ring = () => { if (pw > 0) { c.beginPath(); c.arc(ax, ay, r, 0, TAU); c.stroke(); } else for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3, q = r * .55; c.beginPath(); c.moveTo(ax + Math.cos(a) * q, ay + Math.sin(a) * q); c.lineTo(ax + Math.cos(a) * (q + 6), ay + Math.sin(a) * (q + 6)); c.stroke(); } }; ring(); if (pw > 0) { c.strokeStyle = 'rgba(255,210,74,.75)'; c.lineWidth = 1.5; c.beginPath(); c.arc(ax, ay, 8, 0, TAU); c.stroke(); } if (P.skyOn) { c.strokeStyle = '#8ff3ff'; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 33, -Math.PI / 2, -Math.PI / 2 + TAU * sat(P.sky / 1.5)); c.stroke(); } if (P.gold > 0) { c.strokeStyle = '#ffd24a'; c.lineWidth = 2.5; c.beginPath(); c.arc(ax, ay, 39, -Math.PI / 2, -Math.PI / 2 + TAU * P.gold / 6); c.stroke(); } if (P.free > 0) { c.strokeStyle = '#dff4ff'; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 45, -Math.PI / 2, -Math.PI / 2 + TAU * P.free / 6); c.stroke(); } c.strokeStyle = col; c.lineWidth = (P.sweet ? 3.5 : 2) + (XMAS ? .8 : 0); ring(); if (XMAS) { c.fillStyle = 'rgba(52,26,30,.9)'; c.beginPath(); c.arc(ax, ay, 4.2, 0, TAU); c.fill(); } c.fillStyle = col; c.beginPath(); c.arc(ax, ay, XMAS ? 2.4 : 1.8, 0, TAU); c.fill();
  if (P.rel >= 0) { c.strokeStyle = 'rgba(62,36,22,.45)'; c.lineWidth = 5; c.beginPath(); c.arc(ax, ay, 17, 0, TAU); c.stroke(); c.strokeStyle = '#fffaf2'; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 17, -Math.PI / 2, -Math.PI / 2 + TAU * P.rel); c.stroke(); }
  if (P.hm > 0) { P.hm -= dt * 5; c.strokeStyle = P.hmHead ? '#ffd24d' : '#fff'; c.globalAlpha = sat(P.hm); c.lineWidth = 2.5; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(ax + x * 9, ay + y * 9); c.lineTo(ax + x * 16, ay + y * 16); c.stroke(); } c.globalAlpha = 1; }
  drawThreats(c, cx, cy, w, h); P.dirs = P.dirs.filter(q => (q.t -= dt) > 0); for (const q of P.dirs) { const a = -angDiff(P.yaw, q.a) - Math.PI / 2, R = Math.min(w, h) * .2; for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(236,84,48,${sat(q.t) * .38})`; c.lineWidth = 9 - k * 2.4; c.beginPath(); c.arc(cx, cy, R, a - .24 + k * .06, a + .24 - k * .06); c.stroke(); } }
  // minimap: the way you look is up, and the N badge walks around the ring
  const R = TOUCH || XMAS && w < 560 ? 46 : 66, mx = w - insetR - (TOUCH ? 14 : 22) - R, my = insetTop + (TOUCH ? 14 : 20) + R, k = R / 40, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), dot = (px, pz, rim, f) => { const dx = (px - P.pos.x) * k, dz = (pz - P.pos.z) * k; let x = dx * cs - dz * sn, y = dx * sn + dz * cs; const l = Math.hypot(x, y), m = R - 7; if (l > m) { if (!rim) return; x *= m / l; y *= m / l; } c.beginPath(); f(mx + x, my + y, l > m); };
  c.save(); c.beginPath(); c.arc(mx, my, R, 0, TAU); c.fillStyle = '#6f8f63'; c.fill(); c.clip(); c.translate(mx, my); c.rotate(P.yaw); c.scale(k, k); c.drawImage(W.chart, -P.pos.x - CHART / 2, -P.pos.z - CHART / 2, CHART, CHART); c.restore();
  c.lineWidth = 7; c.strokeStyle = 'rgba(62,36,22,.8)'; c.beginPath(); c.arc(mx, my, R, 0, TAU); c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#fff4dd'; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = '#3e2416';
  for (const v of W.vents) dot(v.x, v.z, false, (x, y) => { c.arc(x, y, 3.4, 0, TAU); c.fillStyle = '#a8fff2'; c.fill(); c.stroke(); }); for (const b of W.bushes) if (b.full) dot(b.x, b.z, false, (x, y) => { c.arc(x, y, 2.6, 0, TAU); c.fillStyle = '#ff5f7d'; c.fill(); }); for (const it of items) dot(it.m.position.x, it.m.position.z, true, (x, y) => { c.arc(x, y, 3.4, 0, TAU); c.fillStyle = '#ffe08a'; c.fill(); c.stroke(); if (XMAS && XMAS.things[it.kind]) { c.fillStyle = '#d8303a'; c.fillRect(x - 1, y - 3.4, 2, 6.8); c.fillRect(x - 3.4, y - 1, 6.8, 2); } });
  let al = 0; for (const g of gobs) if (g.alive) { al++; dot(g.pos.x, g.pos.z, true, (x, y, far) => { c.arc(x, y, g.type === 'ogre' ? 6.5 : far ? 3.4 : 4.4, 0, TAU); c.fillStyle = g.type === 'thief' ? '#ffd23a' : '#ff5a38'; c.fill(); c.stroke(); }); }
  if (XMAS) { XMAS.chart(c, dot); XMAS.warn(c, proj, cx, cy, w, h); c.lineWidth = 1.5; c.strokeStyle = '#3e2416'; }
  c.beginPath(); c.moveTo(mx, my - 9); c.lineTo(mx + 6.5, my + 7); c.lineTo(mx, my + 3.5); c.lineTo(mx - 6.5, my + 7); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#3e2416'; c.stroke(); c.fillStyle = '#fff4dd'; c.fill();
  { const x = mx + sn * R, y = my - cs * R; c.beginPath(); c.arc(x, y, 9.5, 0, TAU); c.fillStyle = '#fff4dd'; c.fill(); c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#3e2416'; c.font = `900 12px ${font}`; c.fillText('N', x, y + .5); }
  if (al && al <= 3 && !G1.queue.length) for (const g of gobs) if (g.alive && !(XMAS && g.type === 'ogre')) { const p = g.headAt(_a), q = proj(p); if (q && Math.abs(q[2]) < .92 && Math.abs(q[3]) < .85) { const y = q[1] - clamp(260 * g.size / camera.position.distanceTo(g.pos), 10, 60); c.fillStyle = '#ffb43a'; c.beginPath(); c.moveTo(q[0], y); c.lineTo(q[0] - 6, y - 9); c.lineTo(q[0] + 6, y - 9); c.fill(); } else { const a = angDiff(P.yaw, Math.atan2(-(g.pos.x - P.pos.x), -(g.pos.z - P.pos.z))), s = a > 0 ? -1 : 1, x = cx + s * Math.min(w * .4, 420); if (XMAS) { /* where the last ones are, and how far: big enough to be found in the corner of an eye */ const b = 1 + .12 * Math.sin(U.uTime.value * 7), yy = cy + 34 * (gobs.filter(q => q.alive).indexOf(g)); c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + s * 20 * b, yy); c.lineTo(x - s * 4, yy - 16 * b); c.lineTo(x - s * 4, yy + 16 * b); c.closePath(); c.lineWidth = 7; c.strokeStyle = '#3e2416'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff4dd'; c.stroke(); c.fillStyle = '#ff7a3a'; c.fill(); c.font = `900 14px ${font}`; c.lineWidth = 4; c.strokeStyle = '#3e2416'; const t = Math.round(Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z)) + ' m'; c.strokeText(t, x - s * 24, yy); c.fillStyle = '#fff4dd'; c.fillText(t, x - s * 24, yy); continue; } c.fillStyle = '#ffb43a'; c.beginPath(); c.moveTo(x + s * 13, cy); c.lineTo(x, cy - 10); c.lineTo(x, cy + 10); c.fill(); } }
  if (XMAS) XMAS.duel(c, proj, boss, cx, cy, w, h); else if (boss) { const bw = Math.min(460, w * .7), y = (small ? 158 : TOUCH ? 122 : 40) + insetTop; c.fillStyle = 'rgba(62,36,22,.72)'; c.fillRect(cx - bw / 2 - 2, y - 2, bw + 4, 12); c.fillStyle = boss.poison > 0 ? '#4fe39a' : '#e0532f'; c.fillRect(cx - bw / 2, y, bw * sat(boss.hp / boss.maxHp), 8); c.font = `800 17px ${font}`; c.lineWidth = 4; c.strokeStyle = 'rgba(62,36,22,.7)'; const nm = 'Ogre'; c.strokeText(nm, cx, y + 23); c.fillStyle = '#fff0d2'; c.fillText(nm, cx, y + 23); }
}

/* ---------- input ---------- */
let stick0 = null; const touches = {}, HOME = 60; // stick radius in px
function dropTouches() { stick0 = null; for (const k in touches) delete touches[k]; $('stick').classList.remove('on'); $('knob').style.transform = ''; document.querySelectorAll('.tbtn.dn').forEach(b => b.classList.remove('dn')); $('t-aim').classList.remove('sel'); }
function readKeys() { if (TOUCH && stick0) return; const k = I.k, a = !FREE; I.mx = (k.KeyD || a && k.ArrowRight ? 1 : 0) - (k.KeyA || a && k.ArrowLeft ? 1 : 0); I.mz = (k.KeyS || a && k.ArrowDown ? 1 : 0) - (k.KeyW || a && k.ArrowUp ? 1 : 0); I.run = !!(k.ShiftLeft || k.ShiftRight); I.jump = !!k.Space; }
const setKind = k => { if (k === 'thorn' || P.sp[k] > 0) { if (P.kind !== k) Snd.play('click'); P.kind = k; } else toast('No ' + KIND[k].n.toLowerCase() + (XMAS && k === 'fire' ? 's left' : ' darts left')); };
const toggleView = () => { P.tp = !P.tp; store.set('view2', P.tp); };
function bindInput() {
  const cv = $('view'); addEventListener('pointerdown', () => { if (G1.mode === 'over' && G1.overT > .8) G1.skip = true; }); // a tap goes straight to the result
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') { if (e.key === 'Enter' && e.target.id === 'seed') play($('seed').value); return; }
    if (G1.mode === 'gift') { const n = '123'.indexOf(e.key); if (n >= 0 && e.key) takeGift(n); return; } if (G1.mode === 'pause' && (e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { resume(); return; } if (G1.mode !== 'play') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) || (e.ctrlKey && 'WASDQE'.includes(e.code.slice(3)))) e.preventDefault(); if (e.repeat) return; I.k[e.code] = true; readKeys();
    switch (e.code) { case 'Space': I.jb = .14; break; case 'Enter': if (FREE) { e.preventDefault(); I.fire = I.pressed = true; } break; case 'KeyR': reload(); break; case 'KeyQ': dash(); break; case 'KeyF': if (XMAS && !TOUCH) { I.fire = I.pressed = true; I.keyAt = performance.now(); break; } /* the hand that walks can blow too, and the finger on the trackpad only aims */ // falls through
      case 'KeyE': roar(); break; case 'KeyV': toggleView(); break; case 'Digit1': setKind('thorn'); break; case 'Digit2': setKind('frog'); break; case 'Digit3': setKind('fire'); break; case 'KeyP': case 'Escape': pause(); break; case 'KeyM': Snd.setVol(Snd.vol > 0 ? 0 : .8); $('vol').value = Snd.vol; toast(Snd.vol ? 'Sound on' : 'Sound off'); break; }
  });
  addEventListener('keyup', e => { I.k[e.code] = false; if (XMAS && G1.mode === 'play' && e.code === 'Space') e.preventDefault(); if (XMAS && !TOUCH && e.code === 'KeyF') { if (I.fire && performance.now() - I.keyAt < 170) I.tap = TAP + .5; else I.fire = false; } if (FREE && e.code === 'Enter') I.fire = false; readKeys(); }); addEventListener('blur', () => { setTimeout(() => { if (G1.mode === 'play' && !TOUCH && !document.hasFocus() && !locked()) pause(); }, 400); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (Snd.c) Snd.c.suspend().catch(() => {}); } else if (Snd.c) Snd.c.resume().catch(() => {}); });
  document.addEventListener('pointerlockchange', () => { if (locked()) { if (XMAS && CUR.seen && CUR.yaw !== undefined && G1.mode === 'play') CUR.to = { y: CUR.yaw, p: clamp(CUR.pitch, -1.2, 1.1), t: .25 }; CUR.seen = false; CUR.yaw = undefined; G1.lockedOnce = G1.held = true; G1.noLock = 0; I.edge = I.edgeY = 0; if (G1.mode !== 'play' && G1.mode !== 'load') unlock(); return; } const lost = G1.held && !G1.selfUnlock; G1.held = G1.selfUnlock = false; if (lost && G1.mode === 'play') pause(); }); document.addEventListener('pointerlockerror', lockFailed);
  if (FREE) {
    const keys = document.querySelector('.keys.kb'); document.body.classList.add('pad'); [...keys.children].find(l => l.textContent.includes('1 2 3')).innerHTML = '<b>1 2 3</b> change snowballs';
    keys.insertAdjacentHTML('beforeend', '<li><b>Two fingers or arrows</b> turn the view</li>');
  }
  if (XMAS) {
    document.querySelector('.keys.kb').insertAdjacentHTML('beforeend', '<li><b>F</b> draws breath too</li>');
    let glass = -1e9, mx = 0, my = 0, far = 0; const by = e => { if (e.pointerType === 'mouse') return false; glass = performance.now(); setInput(true); };
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') setInput(false); else by(e); }, true);
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') { glass = performance.now(); return; } if (e.pointerType !== 'mouse' || !TOUCH) return; far = performance.now() - glass < 700 ? 0 : far + Math.min(20, Math.hypot(e.clientX - mx, e.clientY - my)); mx = e.clientX; my = e.clientY; if (far > 24) { far = 0; setInput(false); } }, true);
    addEventListener('keydown', e => { if (TOUCH && !e.repeat && performance.now() - glass > 4000 && !Object.keys(touches).length && /^(Key[WASDQERV]|Space|Arrow|Digit[123])/.test(e.code) && e.target.tagName !== 'INPUT') setInput(false); }, true); // keys along with a thumb that aims leave the thumb its buttons
  }
  if (!TOUCH || XMAS) {
    const last = { x: 0, y: 0, t: -1e9 }; const zone = v => (v > .86 ? (v - .86) / .14 : v < .14 ? (v - .14) / .14 : 0);
    addEventListener('mousemove', e => {
      if (TOUCH) return; if (XMAS && !locked()) { cursorAt(e); return; } if (G1.mode !== 'play') { last.t = -1e9; return; }
      if (locked()) { if (Math.abs(e.movementX) < 500 && Math.abs(e.movementY) < 500) { I.dx += e.movementX; I.dy += e.movementY; } last.t = -1e9; return; }
      const now = performance.now(); if (now - last.t < 400) { I.dx += (e.clientX - last.x) * 1.5; I.dy += (e.clientY - last.y) * 1.5; } last.x = e.clientX; last.y = e.clientY; last.t = now; I.edge = zone(e.clientX / innerWidth); I.edgeY = zone(e.clientY / innerHeight); I.edgeEnd = 0;
    });
    document.documentElement.addEventListener('mouseleave', () => { last.t = -1e9; CUR.out = performance.now(); I.edgeEnd = performance.now() + 1500; });
    cv.addEventListener('pointerdown', e => { if (TOUCH || G1.mode !== 'play' || e.pointerType === 'touch') return; if (!locked()) { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } } });
    let downAt = 0; addEventListener('mousedown', e => { if (TOUCH || G1.mode !== 'play' || e.target.closest('button')) return; e.preventDefault(); if (XMAS && document.activeElement !== cv) hold(); if (XMAS && !locked()) cursorAt(e); if (!locked()) lock(); downAt = performance.now(); if (e.button === 0) I.fire = I.pressed = true; if (e.button === 2) I.aim = true; });
    addEventListener('mouseup', e => { if (TOUCH) return; if (e.button === 0) { if (pointing() && I.fire && performance.now() - downAt < 170) I.tap = TAP + .5; /* a light tap on the trackpad is a quick puff, as on the glass */ else I.fire = false; } if (e.button === 2) I.aim = false; }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { if (G1.mode !== 'play') return; if (FREE) { e.preventDefault(); if (!e.ctrlKey) { I.dx -= e.deltaX * 1.5; I.dy -= e.deltaY * 1.2; } return; } const ks = ['thorn', 'frog', 'fire'].filter(k => k === 'thorn' || P.sp[k] > 0), i = ks.indexOf(P.kind); setKind(ks[(i + (e.deltaY > 0 ? 1 : ks.length - 1)) % ks.length]); }, { passive: !FREE });
  }
  if (TOUCH || XMAS) {
    document.body.classList.toggle('touch', TOUCH); const look = (id, e) => { const t = touches[id]; if (t) { const k = 2.6 * (t.k || 1); I.dx += (e.clientX - t.x) * k; I.dy += (e.clientY - t.y) * k * .85; t.x = e.clientX; t.y = e.clientY; if (Math.hypot(t.x - t.x0, t.y - t.y0) > 12) t.far = true; } };
    cv.addEventListener('pointerdown', e => { if (!TOUCH || G1.mode !== 'play') return; e.preventDefault(); if (e.clientX < innerWidth * .45 && e.clientY > innerHeight * .2 && !stick0) { stick0 = { id: e.pointerId, x: e.clientX, y: e.clientY }; const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); } else { // the aiming thumb shoots too: a tap is a quick puff, resting it draws a full breath that leaves when it lifts, dragging at once only looks
      const id = e.pointerId, t = touches[id] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), far: false, hold: false }; setTimeout(() => { if (touches[id] === t && !t.far && !I.fire && G1.mode === 'play') { t.hold = true; I.tap = 0; I.fire = I.pressed = true; if (XMAS) XMAS.blew('tap'); } }, 170); } });
    addEventListener('pointermove', e => { if (stick0 && e.pointerId === stick0.id) { let x = (e.clientX - stick0.x) / HOME, y = (e.clientY - stick0.y) / HOME, l = Math.hypot(x, y); const s = $('stick');
      if (l > 1.5) { const f = (l - 1.5) / l * HOME; stick0.x += x * f; stick0.y += y * f; s.style.left = stick0.x + 'px'; s.style.top = stick0.y + 'px'; x *= 1.5 / l; y *= 1.5 / l; l = 1.5; } // the base follows a thumb that wanders off
      const m = sat((l - .12) / .8), k = l > .001 ? m / l : 0; I.mx = x * k; I.mz = y * k; I.run = l > 1; s.classList.toggle('run', I.run && I.mz < -.2); $('knob').style.transform = `translate(${x / Math.max(1, l) * 38}px,${y / Math.max(1, l) * 38}px)`; } else look(e.pointerId, e); });
    const up = e => { if (stick0 && e.pointerId === stick0.id) { stick0 = null; I.mx = I.mz = 0; I.run = false; $('stick').classList.remove('on'); $('knob').style.transform = ''; } const t = touches[e.pointerId]; delete touches[e.pointerId]; if (!t || G1.mode !== 'play') return; if (t.hold) I.fire = false; else if (!t.far && !I.fire && e.type === 'pointerup' && performance.now() - t.at < 260) { I.fire = I.pressed = true; I.tap = TAP + .5; if (XMAS) XMAS.blew('tap'); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const btn = (id, dn, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } touches[e.pointerId] = { x: e.clientX, y: e.clientY, k: id === 't-fire' ? .55 : .8 }; b.classList.add('dn'); dn(); }); const u = () => { b.classList.remove('dn'); upf && upf(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); };
    btn('t-fire', () => { I.fire = I.pressed = true; if (XMAS) XMAS.blew('btn'); }, () => { I.fire = false; }); btn('t-jump', () => { I.jump = true; I.jb = .14; }, () => { I.jump = false; }); btn('t-dash', dash); btn('t-aim', () => { I.aim = !I.aim; $('t-aim').classList.toggle('sel', I.aim); }); btn('t-rel', reload); btn('t-roar', roar); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (TOUCH && G1.mode === 'play') e.preventDefault(); }, { passive: false });
  }
  for (const k in KIND) $('k-' + k).addEventListener('pointerdown', e => { e.preventDefault(); if (G1.mode === 'play') setKind(k); }); $('pips').addEventListener('pointerdown', e => { e.preventDefault(); if (G1.mode === 'play') reload(); }); $('rage').addEventListener('pointerdown', e => { e.preventDefault(); if (G1.mode === 'play') roar(); }); $('t-pause').addEventListener('click', pause);
  const c = (id, f) => $(id).addEventListener('click', () => { Snd.start(); Snd.play('click'); f(); }); c('start', () => play($('seed').value)); c('reroll', () => { $('seed').value = newSeed(); }); c('resume', resume); c('quit', toMenu); c('again', () => play(G1.seed)); c('fresh', () => play(newSeed())); c('menu2', toMenu); c('setbtn', () => { $('settings').hidden = !$('settings').hidden; }); c('viewbtn', () => { toggleView(); labelView(); }); c('copy', () => { const done = () => { $('copy').textContent = 'Copied'; }; try { navigator.clipboard.writeText(G1.text).then(done).catch(() => { $('copy').textContent = 'Copy was blocked'; }); } catch (e) { $('copy').textContent = 'Copy was blocked'; } });
  $('sens').value = G1.sens; $('sens').addEventListener('input', e => { G1.sens = +e.target.value; store.set('sens', G1.sens); }); $('vol').value = Snd.vol; $('vol').addEventListener('input', e => Snd.setVol(+e.target.value)); $('mus').value = Snd.mus; $('mus').addEventListener('input', e => Snd.setMus(+e.target.value));
  $('qual').value = G1.auto ? 'auto' : G1.quality; $('qual').addEventListener('change', e => { const v = e.target.value; store.set('qual2', v); G1.auto = v === 'auto'; if (!G1.auto) G1.quality = v; applyQuality(); });
}
const labelView = () => { $('viewbtn').innerHTML = '<i class="ic" style="--x:0;--y:1"></i>' + (P.tp ? 'Camera: behind' : 'Camera: eyes'); };
function applyQuality() { const q = QUAL[G1.quality]; U.uMir.value = G1.quality === 'low' ? 0 : 1; post.samples = q.samples; ENV.sun.shadow.mapSize.set(q.shadow, q.shadow); if (ENV.sun.shadow.map) { ENV.sun.shadow.map.dispose(); ENV.sun.shadow.map = null; } const R = q.sr, s = ENV.sun.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.updateProjectionMatrix(); resize(); }
function resize() { const w = innerWidth || 1, h = innerHeight || 1, r = Math.min(devicePixelRatio || 1, QUAL[G1.quality].dpr) * G1.res; const c = renderer.domElement, D = Math.min(devicePixelRatio || 1, 2.5), cw = Math.max(2, w * D | 0), ch = Math.max(2, h * D | 0); renderer.setPixelRatio(1); if (c.width !== cw || c.height !== ch) renderer.setSize(cw, ch, false); /* the canvas keeps the size of the screen, only the picture drawn for it shrinks: a canvas that changes size goes blank */ post.size(Math.max(2, w * r | 0), Math.max(2, h * r | 0)); camera.aspect = w / h; camera.updateProjectionMatrix(); insetR = Math.max(0, parseFloat(getComputedStyle($('menu')).paddingRight) - 20 || 0); insetTop = Math.max(0, parseFloat(getComputedStyle($('pause')).paddingTop) - 18 || 0); FX.mat.uniforms.uH.value = h * r / (2 * Math.tan(camera.fov * Math.PI / 360)) * 1; hud.width = w * Math.min(devicePixelRatio || 1, 2.5); hud.height = h * Math.min(devicePixelRatio || 1, 2.5); }

/* ---------- main loop ---------- */
let last = 0, frameN = 0; const perf = { t: 0, n: 0, wait: 2, lite: 1, good: 0 }, TIERS = ['low', 'medium', 'high'];
function measure() { // draw a few real frames and see how long this machine takes
  const g = renderer.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); draw(.016); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; }; one(); one(); const ms = [one(), one(), one()].sort((a, b) => a - b)[1]; perf.first = ms; return ms;
}
/* keep it smooth, and as fine as the phone can draw. One ladder of settings, judged by the middle frame of a second of play, so that a single hitch counts for nothing.
   A step down that does not make the frames faster is taken back: then it is the screen or the browser that sets the pace, not the picture. When all is well it climbs again, and waits
   longer before each new try after one that failed */
const LADDER = [['low', .62, .7], ['low', .8, .85], ['low', 1, 1], ['medium', .86, 1], ['medium', 1, 1], ['high', 1, 1]], pace = { at: 4, w: [], skip: 2, slow: 0, good: 0, hold: 7, floor: 0, test: null };
function setPace(k) { const [t, r, l] = LADDER[pace.at = k], q = t !== G1.quality; G1.quality = t; G1.res = r; perf.lite = l; perf.fit = q ? 2 : 1; pace.w.length = 0; pace.skip = 1; pace.slow = pace.good = 0; }
function autoRes(ms) {
  if (!G1.auto || ms > 250) return; const w = pace.w; w.push(ms); if (w.length < 50) return; w.sort((a, b) => a - b); const m = w[25], tail = w[42]; w.length = 0; if (pace.skip-- > 0) return; pace.skip = 0;
  const t = pace.test, bad = m > Math.max(19.5, pace.floor * 1.2) || (tail > 27 && tail > pace.floor * 1.6);
  if (t) { pace.test = null; if (t.up) { if (bad) { pace.hold = Math.min(90, pace.hold * 3); setPace(t.from); return; } } else if (bad && m > t.m * .93) { pace.floor = Math.max(m, pace.floor); pace.hold = 60; setPace(t.from); return; } }
  if (bad) { pace.good = 0; if (++pace.slow > 1 && pace.at > 0) { pace.test = { from: pace.at, m }; setPace(pace.at - 1); } return; }
  pace.slow = 0; if (++pace.good >= pace.hold && pace.at < LADDER.length - 1) { pace.test = { from: pace.at, m, up: 1 }; setPace(pace.at + 1); }
}
function step(raw) {
  const M1 = G1.mode; let dt = raw; if (G1.stop > 0) { G1.stop -= raw; dt *= .06; } else if (G1.slowT > 0) { G1.slowT -= raw; dt *= .3; } else { G1.air = damp(G1.air || 0, M1 === 'play' && P.skyOn ? 1 : 0, 14, raw); dt *= 1 - .4 * G1.air; } U.uTime.value += M1 === 'pause' ? 0 : dt; ENV.update(M1 === 'play' ? raw : 0);
  if (M1 === 'play') { G1.time += dt; updatePlayer(dt); updateWaves(dt); }
  if (M1 === 'play' || M1 === 'over') { updateDarts(dt); for (const g of [...gobs]) g.update(dt); for (let i = gobs.length - 1; i >= 0; i--) if (gobs[i].remove) { gobs[i].free(); gobs.splice(i, 1); } updateBodies(dt); updateProps(dt); updateShots(dt); updateItems(dt); updateRings(dt); } if (M1 !== 'pause') { FX.ambient(dt, camera.position); if (XMAS) XMAS.step(dt); }
  if (M1 !== 'pause') FX.update(dt); for (const p of W.pads) { p.t += dt; const q = Math.exp(-p.t * 4) * Math.sin(p.t * 22) * .28; p.cap.scale.set(1 - q * .5, 1 + q, 1 - q * .5); } 
  U.uLP.value.copy(FX.flash.position); U.uLC.value.copy(FX.flash.color).multiplyScalar(FX.flash.intensity * .05);
  if (W.halo && (W.halo.visible = U.uNight.value > .02)) { // the four nearest lanterns light what stands round them; one fades out before another takes its place
    const c = M1 === 'menu' ? camera.position : P.pos; for (const l of W.lamps) l.d = Math.hypot(l.x - c.x, l.z - c.z); W.lamps.sort((a, b) => a.d - b.d); const far = Math.min(W.lamps[4] ? W.lamps[4].d : 60, 60); for (let i = 0; i < 4; i++) { const l = W.lamps[i]; if (l) U.uLamp.value[i].set(l.x, l.y, l.z, clamp((far - l.d) / 6, 0, 1)); }
  }
  { const f = M1 === 'play' && P.tp ? P.camD : 1.2; U.uFade.value.set(f * .98, f * 1.08); }
  U.uFogBase.value = damp(U.uFogBase.value, P.pos.y - 1, 1, raw); U.uPlayer.value.copy(M1 === 'menu' ? V(0, -99, 0) : P.pos);
  if (M1 === 'play' || M1 === 'over') { // everyone presses the grass and stirs the water where they pass
    const mark = (p, vx, vz, r) => { const h = W.height(p.x, p.z), wet = W.waterY - h > .15 && p.y < W.waterY + .3, v = Math.hypot(vx, vz); if (p.y - h > .8 && !wet) return; WAKE.press(p.x, p.z, wet ? r * 1.15 : r * 1.7, wet ? 0 : .95, wet ? Math.min(.34, v * .055) : Math.min(.10, v * .012), vx, vz); };
    mark(P.pos, P.vel.x, P.vel.z, .5); if (P.glide && P.pos.y - W.height(P.pos.x, P.pos.z) < 4) WAKE.press(P.pos.x, P.pos.z, 2.6, .35, .02);
    for (const g of gobs) if (g.alive && Math.abs(g.pos.x - P.pos.x) < 18 && Math.abs(g.pos.z - P.pos.z) < 18) mark(g.pos, g.vel.x, g.vel.z, g.r * 1.3);
  }
  if (M1 === 'play') { updateCamera(dt); if (XMAS) XMAS.film(raw); }
  else if (M1 === 'menu' || M1 === 'load') {
    G1.menuT = (G1.menuT || 0) + raw; const t = G1.menuT, port = camera.aspect < 1, a = W.sunAz + Math.PI - .62 + Math.sin(t * .11) * .16, r = port ? 6.6 : 4.5; const h = P.pos.y; camera.fov = 40; camera.position.set(P.pos.x + Math.sin(a) * r, h + 1.15 + Math.sin(t * .17) * .12, P.pos.z + Math.cos(a) * r); const sx = Math.cos(a), sz = -Math.sin(a), off = port ? 0 : -1.02 * Math.min(1, camera.aspect / 1.7); const lo = XMAS && XMAS.bow || 0; camera.lookAt(P.pos.x + sx * off, h + (port ? 1.08 - lo * .95 : 1.32), P.pos.z + sz * off); camera.updateProjectionMatrix(); beast.position.copy(P.pos); beast.rotation.y = a + Math.PI + Math.sin(t * .3) * .22 + .3; P.adapt = 1; FX.light(_a.set(camera.position.x + sx * -1.6, h + 2.3, camera.position.z + sz * -1.6), 0xffd9a8, 46); beast.pose(raw, { speed: 0, grounded: true, pitch: .02 + Math.sin(t * .5) * .05, charge: 0, roar: false, sit: false, hold: 0, staff: true });
  } else if (M1 === 'over') {
    /* the camera swings round in front of her and comes close while she goes down, then draws back for the result */
    if (G1.skip && G1.overT < 3.5) G1.overT = 3.5; G1.overT += raw; updateLoss(dt); const t = G1.overT, tipd = smooth(2.0, 2.5, t), port = camera.aspect < 1, turn = clamp(angDiff(P.lostY, beast.rotation.y + Math.PI + .6), -1.5, 1.5), goal = P.lostY + turn, back = smooth(3.0, 4.8, t), near = smooth(0, 1.3, t), a = P.lostY + turn * near + back * .25 + t * .03; P.camA = goal + .25;
    beast.rotation.y += angDiff(beast.rotation.y, goal - Math.PI - .5) * (1 - Math.exp(-2.6 * raw)); const close = port ? 3.7 : 2.9, r = lerp(lerp(P.lostR, close, near), port ? 6.4 : 5.4, back), side = (camera.aspect > 1.2 ? 1.9 * clamp(camera.aspect / 1.78, .75, 1.35) : 0) * back;
    camera.fov = damp(camera.fov, 44, 3, raw); let y = P.pos.y + lerp(lerp(P.lostH, .85, near), 2.3, back); const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; y = Math.max(y, W.height(x, z) + .45); camera.position.set(x, y, z);
    const lx = -Math.cos(beast.rotation.y) * .58 * tipd * (1 - back), lz = Math.sin(beast.rotation.y) * .58 * tipd * (1 - back); camera.lookAt(P.pos.x + lx - Math.cos(a) * side, P.pos.y + lerp(lerp(.62, .42, smooth(.9, 1.4, t)) - .12 * tipd, port ? -1.5 : .55, back), P.pos.z + lz + Math.sin(a) * side); camera.updateProjectionMatrix(); P.pos.y = damp(P.pos.y, Math.max(W.ground(P.pos.x, P.pos.z, P.pos.y), W.waterY - .12), 9, raw);
    if (t > 3.6 && !$('result').classList.contains('on')) { show('result', true); $('again').focus({ preventScroll: true }); } P.hurt = damp(P.hurt, 0, 1.2, raw);
  }
  if (XMAS && M1 === 'over') XMAS.ruin(raw);
  camera.updateMatrixWorld();
  const tp = M1 === 'over' || M1 === 'menu' || M1 === 'load' || P.tp; beast.visible = tp && !(M1 === 'play' && P.tp && P.camD < 1.25);
  if (tp && M1 !== 'menu' && M1 !== 'load') { beast.position.copy(P.pos); if (P.wake > 0) { P.wake -= dt / (I.mx || I.mz || P.draw || !P.on ? .45 : 1.7); if (P.wake <= 0) P.wake = 0; else if (P.wake < .55 && Math.random() < dt * 40) cotton(P.pos, 1, 1.6); } if (M1 === 'play') beast.rotation.y = P.face === undefined ? P.yaw : P.face; if (P.swim && M1 === 'play') beast.position.y += .12; beast.pose(M1 === 'pause' || M1 === 'gift' ? 0 : dt, { speed: M1 === 'over' ? 0 : Math.hypot(P.vel.x, P.vel.z), grounded: P.on || M1 === 'over', pitch: XMAS && XMAS.fort.fell ? lerp(.35, -.55, smooth(1.4, 2.6, G1.overT)) : P.aimT > 0 ? (pointing() ? CUR.pitch || 0 : P.pitch) : 0, charge: P.pow || 0, roar: P.roarT > .2, sit: false, down: M1 === 'over' && !(XMAS && XMAS.fort.fell) ? G1.overT : -1, wake: P.wake, hold: P.aimT > 0 && P.rel < 0 ? 1 : 0, load: P.rel, swim: P.swim, glide: P.glide, lean: P.leanV, vel: P.vel, bank: P.bank || 0, plunge: P.plunge, kind: P.kind }); }
  if (!tp) VM.update(M1 === 'pause' || M1 === 'gift' ? 0 : dt, { camera, ads: P.ads, charge: P.pow || 0, over: P.over, reload: P.rel, speed: P.spd || 0, grounded: P.on, lookX: (P.lx || 0) / Math.max(dt, .008) * .016, lookY: (P.ly || 0) / Math.max(dt, .008) * .016, roar: P.roarT > .15, dash: P.dashT > 0 ? -P.dashSide : 0, shade: P.shade, kind: P.kind, tipCol: new T.Color(KIND[P.kind].c), sweet: P.sweet || 0 });
  const danger = M1 === 'play' ? sat(gobs.filter(g => g.alive).length / 7 + (gobs.some(g => g.type === 'ogre' && g.alive) ? .5 : 0)) : 0; Snd.tick(raw, danger, sat(1 - Math.abs(P.pos.x - W.streamX(P.pos.z)) / 20));
  for (const l of W.lod) { const d = Math.max(0, Math.hypot(l.c.x - camera.position.x, l.c.z - camera.position.z) - l.r * .7); const k = perf.lite * QUAL[G1.quality].far; l.m.visible = d < l.far * k && d >= l.near * k; } W.flora.update(camera, QUAL[G1.quality].far * perf.lite); ENV.follow(M1 === 'menu' ? _a.copy(P.pos) : P.pos.clone());
  if (M1 === 'play') { updateHud(raw); }
}
function draw(raw) { WAKE.update(raw, P.pos); { const g = W.lawn.geometry, n = g.index.count; g.setDrawRange(0, G1.quality === 'low' ? Math.floor(n * 5 / 7 / 3) * 3 : n); } /* on a slow phone the lawn is thinner, never bare */ { const d = camera.getWorldDirection(_d), l = Math.hypot(d.x, d.z) || 1, k = M.gU.uGN.value * M.gU.uGS.value * .34; M.gU.uGC.value.set(camera.position.x + d.x / l * k, 0, camera.position.z + d.z / l * k); M.lU.uGC.value.set(camera.position.x + d.x / l * k * .52, 0, camera.position.z + d.z / l * k * .52); } renderer.shadowMap.needsUpdate = G1.quality === 'high' || frameN % 2 === 0; frameN++; SKY.position.copy(camera.position); const fp = !beast.visible && !(P.tp && G1.mode !== 'menu'); post.render(scene, fxScene, camera, fp ? VM.scene : null, VM.cam, { exposure: ENV.ex * (P.adapt || 1), hurt: P.hurt + (P.hp < P.max * .3 && G1.mode === 'play' ? .28 + .12 * Math.sin(U.uTime.value * 5) : 0), low: G1.mode === 'over' ? .45 : 0, roar: REDUCED ? 0 : smooth(.3, 1.15, P.roarT) }); if (XMAS && G1.mode === 'play') XMAS.snap(raw); overlay(raw); }
function frame(t) { requestAnimationFrame(frame); if (!loopOn) return; const ms = t - last; last = t; const dt = clamp(ms / 1000, .001, .05); if (perf.fit) { const k = perf.fit; perf.fit = 0; k > 1 ? applyQuality() : resize(); } /* sizes change just before a drawing, never after it, so no empty picture is shown */ step(dt); draw(dt); if (ms < 400 && G1.mode === 'play') autoRes(ms); }

/* ---------- start-up ---------- */
let SKY; const PORTRAIT = {};
function portraits() { // photograph each goblin once for the cards and the result screen
  const s = new T.Scene(), h = new T.HemisphereLight(0xdfe8ff, 0x6b5a3a, 3.4), d = new T.DirectionalLight(0xffe2b0, 5); d.position.set(-2, 3, -4); s.add(h, d); const cam = new T.PerspectiveCamera(26, 1, .1, 30), N = 144, rt = new T.WebGLRenderTarget(N, N, { samples: 4 }), px = new Uint8Array(N * N * 4), old = scene; scene = s; G1.wave = 1; const fd = U.uFogD.value, sd = U.uSunDir.value.clone(); U.uFogD.value = 0; U.uSunDir.value.set(-.5, .55, -.7).normalize();
  for (const k in TYPES) { const g = new Gob(k, 0, 0); g.state = 'seek'; g.pos.set(0, 0, 0); g.anim(0, 0, 0); g.g.position.set(0, 0, 0); g.g.rotation.y = .42; g.rA.rotation.x = .5; const S = g.size, top = { bomber: .3, shaman: .12, slinger: .06, brute: .06 }[k] || 0; cam.position.set(0, S * .72, -S * (2.75 + top * 1.6)); cam.lookAt(0, S * (.58 + top * .45), 0); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); const [c, x] = mkCanvas(N, N), im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (j * N + i) * 4, b = ((N - 1 - j) * N + i) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = 255 * Math.pow(px[a + q] / 255, .4545); im.data[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); PORTRAIT[k] = c.toDataURL(); g.free(); }
  gobs.length = 0; FX.clear(); scene = old; U.uFogD.value = fd; U.uSunDir.value.copy(sd); renderer.setRenderTarget(null); rt.dispose(); G1.wave = 0;
}
async function boot() {
  const bar = v => { $('loadbar').style.width = v + '%'; return new Promise(r => setTimeout(r, 0)); };
  try {
    renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', alpha: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; { const sm = renderer.shadowMap, was = sm.render; sm.render = (...q) => { if (!sm.needsUpdate) return was.apply(sm, q); const l = W && W.light || [], g = l.map(m => m.geometry); for (const m of l) m.geometry = m.userData.cast; was.apply(sm, q); l.forEach((m, i) => { m.geometry = g[i]; }); }; } renderer.toneMapping = T.NoToneMapping;
    if (!renderer.capabilities.isWebGL2) throw new Error('webgl2'); $('view').addEventListener('webglcontextrestored', () => { for (const f of SLIMMED) f(); });
  } catch (e) { $('loadtxt').textContent = 'This browser can’t draw 3D (WebGL 2 is off). Try another browser, or turn on hardware acceleration.'; $('loadbar').parentElement.hidden = true; return; }
  hud = $('over2d'); hx = hud.getContext('2d'); scene = new T.Scene(); fxScene = new T.Scene(); camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .1, 1300); await bar(3); TX = makeTextures(); $('loadtxt').textContent = 'Shaking the fluff out of the trees'; await loadAssets(f => { $('loadbar').style.width = 3 + f * 60 + '%'; }); await bar(64); { const v = store.get('qual2', 'auto'); G1.quality = TIERS.includes(v) ? v : 'medium'; } const q = QUAL[G1.quality]; makeMaterials(TX, true); buildGeos(); buildDarts(); buildItems(); buildGoblinGeos(); buildShots(); await bar(68);
  const tg = new GB(); for (const [ax, ay] of [[1, 0], [0, 1]]) { const w = .014, a = tg.v(-w * ax, -w * ay, 0, 0, 0, 1, 0, 0, 1, 1, 1), b = tg.v(w * ax, w * ay, 0, 0, 0, 1, 0, 0, 1, 1, 1), c = tg.v(0, 0, 2.6, 0, 0, 1, 0, 0, 0, 0, 0); tg.t(a, b, c); } TRAIL = { geo: tg.geo() }; for (const [k, c, s] of [['thorn', 0xfff2d8, .55], ['frog', KIND.frog.c, 1.3], ['fire', XMAS ? 0x7f9cff : 0xff8a2a, 1.8], ['gold', 0xffc84a, 2.2]]) TRAIL[k] = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(s), vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide });
  FX.init(); FX.attach(scene, fxScene); post = new Post(renderer, q.samples); WAKE = new Wake(post); SKY = new T.Mesh(new T.SphereGeometry(1000, 32, 20), M.sky); SKY.frustumCulled = false; SKY.renderOrder = 10; scene.add(SKY); ENV.init(); beast = makeBeast(); scene.add(beast); VM = new ViewModel(); applyQuality(); W = null;
  await setForest(newSeed()); PK = freshPerks(); ST = { by: {}, healed: 0 }; resetPlayer(); ENV.set(14.5); ENV.update(0); portraits(); applyQuality(); warm(); setMode('menu'); step(.016); if (G1.auto) { const ms = measure(); setPace(ms < 8.5 ? 5 : ms < 21 ? 4 : ms < 34 ? 2 : 1); perf.fit = 0; applyQuality(); } addEventListener('resize', () => { perf.fit = perf.fit || 1; }); bindInput(); if (XMAS) XMAS.attire(); labelView(); bestLine(); setMode('menu'); await bar(100); show('loading', false); requestAnimationFrame(t => { last = t; frame(t); });
}
