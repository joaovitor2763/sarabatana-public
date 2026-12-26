'use strict';
/* The Christmas edition, the thing to protect: Santa's toy factory in the middle of the valley, the four quarters of the village round it,
   what the goblins do to both, and how the player is told. Everything hangs on XMAS, so the usual game never runs a line of it. */
if (XMAS) {
  const F = XMAS.fort = { hp: 0, max: 900, quiet: 9, hurt: 0, reach: 5, solid: null, saved: false, fell: false }, BULBS = [0xff4a3a, 0xffc23a, 0x4fd06a, 0x4aa8ff, 0xff7ac0];
  let bulbs = null, dim = 0;
  /* a cane of red and white sugar, 1 m to the top of its bend: a tube along a path, its stripes wind round it */
  const cane = (R = .042) => {
    const g = new GB(), S = 40, N = 10, at = t => { const l = t * 1.52; if (l < .82) return [0, l, 0, 0, 1]; const a = Math.min((l - .82) / .18, 3.6); return [.18 - Math.cos(a) * .18, .82 + Math.sin(a) * .18, a, Math.sin(a), Math.cos(a)]; }; let p = null;
    for (let i = 0; i <= S; i++) { const t = i / S, [x, y, , dx, dy] = at(t), end = i === 0 || i === S ? .55 : 1, q = []; for (let j = 0; j <= N; j++) { const a = j / N * TAU, c = Math.cos(a), s = Math.sin(a), nx = dy * c, ny = -dx * c, k = (t * 8.5 + a / TAU) / 10; /* how far round the stripe: M.candy draws it, sharp at any distance */ q.push(g.v(x + nx * R * end, y + ny * R * end, s * R * end, nx, ny, s, 0, 0, k, 0, 0)); } if (p) for (let j = 0; j < N; j++) g.q(p[j], q[j], q[j + 1], p[j + 1]); p = q; }
    return g.geo();
  };
  const star = R => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? R * .48 : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return part(new T.ExtrudeGeometry(s, { depth: R * .18, bevelEnabled: true, bevelSize: R * .10, bevelThickness: R * .12, bevelSegments: 2 }), { p: [0, 0, -R * .09], c: 0xffc84a }); };
  const bulb = (p, i, s = 1) => part(G.sph(.075 * s, 7, 6), { p, s: [1, 1.25, 1], c: BULBS[(i % 5 + 5) % 5] });
  /* a cord with bulbs hung from a to b */
  const cord = (out, wire, a, b, n, sag, k0) => { let q = a; for (let i = 1; i <= n + 1; i++) { const t = i / (n + 1), p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; { const d = V(p[0] - q[0], p[1] - q[1], p[2] - q[2]), l = d.length(), g = G.cyl(.013, .013, l, 4); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); wire.push(part(g, { p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], c: 0x2c5a3a })); } if (i <= n) out.push(bulb([p[0], p[1] - .10, p[2]], i + k0)); q = p; } };

  const FACES = { krampus: new Image(), breu: new Image(), ogre: new Image() }, ready = p => p && p.complete && p.naturalWidth > 0;
  /* does a trunk, a rock or a house stand between the camera and the goblin's head */
  const hidden = g => { const a = camera.position, x = g.pos.x - a.x, z = g.pos.z - a.z, y = g.pos.y + g.size * .8 - a.y, l = x * x + z * z; for (const s of W.solids) { const t = ((s.x - a.x) * x + (s.z - a.z) * z) / l; if (t < .06 || t > .97) continue; const dx = a.x + x * t - s.x, dz = a.z + z * t - s.z, r = s.r * .85; if (dx * dx + dz * dz < r * r && a.y + y * t < Math.min(s.top, s.y !== undefined ? s.y + 11 : s.top)) return true; } return false; };
  /* the belt of the sculpted factory is a smear up close: it is cut out and a modelled one stands in its place (in the units of the sculpture, 12.5 m) */
  const BELT = { at: [-.264, .040, -.289], ry: Math.atan2(.46, -.888) }, NOBELT = g => {
    const a = g.attributes.position, ix = g.index, out = [], s = Math.sin(BELT.ry), c = Math.cos(BELT.ry), on = t => { const m = f => (f.call(a, t[0]) + f.call(a, t[1]) + f.call(a, t[2])) / 3, x = m(a.getX) - BELT.at[0], y = m(a.getY), z = m(a.getZ) - BELT.at[2], v = Math.abs(x * c - z * s), u = x * s + z * c; return u > -.085 && v < (y < .11 ? .10 : .085) && y < .23 || u > -.14 && v < .05 && y > .1 && y < .235 || u > -.165 && v < .063 && y > .03 && y < .178; };
    for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!on(t)) out.push(...t); } const q = g.clone(); q.setIndex(out); return q;
  };
  Object.assign(XMAS, {
    hidden, lights(still) { return toonOf({ vertexColors: true }, { key: 'xmbulb' + (still || ''), uniforms: { uLit: { value: 1 } }, fPars: 'uniform float uLit;', shade: 'base*vec3(.6,.6,.8)', rim: '.5', spec: '.9', extra: 'c=mix(c*.45,base*base*(1.15+uNight*1.5)+vec3(.10)*uLit,uLit*' + (still === 2 ? '(.80+.20*sin(uTime*1.9+floor(base.r*3.+base.g*7.+.5)*2.1))' : still ? '(.62+.38*uNight)' : '(.72+.28*sin(uTime*2.3+floor(vWP.x*2.)*2.1+floor(vWP.z*2.)*1.3))') + ');' }); },
    /* called while the world is laid out, before the woods: whatever grows later keeps clear of it */
    plant(w, o) {
      const { height, trail, solid, put, group } = o, dir = w.sunAz + Math.PI - .62, S = PROP.factory ? 12.5 : 1, y = height(0, 0) - (PROP.factory ? .5 : .05), ry = Math.atan2(-Math.sin(dir), -Math.cos(dir)), B = PROP.factory ? null : this.built || (this.built = FACTORY()), geo = B ? B.paint : NOBELT(PROP.factory.near);
      F.dir = dir; F.keep = [Math.sin(dir), Math.cos(dir)]; F.y = y; F.h = S; F.tall = 11; FORM.factory = { geo: () => geo };
      const m = F.mesh = new T.Mesh(geo, B ? M.fort : M.factory); m.position.set(0, y, 0); m.rotation.y = ry; m.scale.setScalar(S); m.castShadow = m.receiveShadow = true; group.add(m); F.mats = B ? [] : [M.factory]; const vent = (vx, vy, vz) => put('smoke', { x: vx * Math.cos(ry) + vz * Math.sin(ry), y: y + vy, z: -vx * Math.sin(ry) + vz * Math.cos(ry), ry: 0, s: 1.5, sx: 1.5, sy: 1.5, sz: 1.5 }); if (!B) for (const [vx, vy, vz] of [[-.315, .75, .155], [-.41, .71, .16], [-.475, .68, .17]]) vent(vx * S, vy * S, vz * S);
      if (!B) { const drift = (x, z, r, h, k) => part(G.sph(1, 40, 20), { p: [x * S, .5, z * S], s: [r * S, h * S, r * S * k], c: 0xf3f4fb }), d = new T.Mesh(merge([drift(-.33, -.43, .125, .045, .8), drift(-.20, -.36, .10, .042, 1), drift(-.43, -.33, .10, .04, 1)]), M.fort); d.scale.setScalar(1 / S); d.receiveShadow = true; m.add(d); const K = this.trims || (this.trims = TRIMS()); if (PROP.esteira) { const b = new T.Group(); b.position.set(...BELT.at); b.rotation.y = BELT.ry; b.scale.setScalar(1 / S); m.add(b); for (const z of [1.02, -1.62]) { const q = new T.Mesh(PROP.esteira.near, M.model.esteira[0]); q.position.set(0, -.02, z); q.rotation.y = Math.PI / 2; q.scale.setScalar(1.8); q.castShadow = q.receiveShadow = true; b.add(q); } } else for (const [g, mat] of [[K.belt.bare, M.folk], [K.belt.gold, M.gold]]) { const q = new T.Mesh(g, mat); q.position.set(...BELT.at); q.rotation.y = BELT.ry; q.scale.setScalar(1 / S); q.castShadow = q.receiveShadow = true; m.add(q); } }
      if (B) { const g = new T.Mesh(B.gold, M.gold), l = new T.Mesh(B.bulbs, this.lights()), p = new T.Mesh(B.panes, this.lights(1)), n = new T.Mesh(B.bare, M.cane); g.castShadow = n.castShadow = n.receiveShadow = true; m.add(g, l, p, n); F.mats = [l.material, p.material]; for (const v of B.vents) vent(...v); }
      F.solid = solid(0, 0, 5, 1e9, { form: 'factory', y, k: S, ry, fort: 1 });
      /* candy canes stand round the square with strings of lights between them, open where a path comes in */
      const canes = [], lit = [], wire = [], at = [], n = 14, R = 13; for (let i = 0; i < n; i++) { const a = dir + (i + .5) / n * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R, h = height(x, z); at.push(trail(x, z) > 1.5 && Math.abs(angDiff(a, dir)) > .3 ? { x, z, y: h, a } : null); }
      at.forEach((p, i) => { if (!p) return; if (PROP.bengala) put('bengala', { x: p.x, y: p.y - .1, z: p.z, ry: p.a, s: 3.3 }); else { const g = cane(); g.applyMatrix4(new T.Matrix4().compose(V(p.x, p.y - .15, p.z), new T.Quaternion().setFromEuler(new T.Euler(0, p.a + Math.PI / 2, 0)), V(3.3, 3.3, 3.3))); canes.push(g); } solid(p.x, p.z, PROP.bengala ? .32 : .22, p.y + 3, {}); const q = at[(i + 1) % n]; if (q) cord(lit, wire, [p.x, p.y + 2.72, p.z], [q.x, q.y + 2.72, q.z], 8, .55, i); });
      if (canes.length) { const c = new T.Mesh(merge(canes), M.candy); c.castShadow = c.receiveShadow = true; group.add(c); }
      if (lit.length) { const mat = this.lights(); bulbs = { mat }; group.add(new T.Mesh(merge(lit), mat), new T.Mesh(merge(wire), M.toy)); }
    },
    /* each quarter of the village has its tree: bulbs wound round it and a star. The goblins put it out, Paina lights it again */
    trees(w, o) {
      const { height, trail, solid, put, group, camps, free } = o; w.firs = camps.map((c, ci) => {
        let best = null; for (let k = 0; k < 70 && !best; k++) { const a = c.a + Math.PI + (k % 2 ? 1 : -1) * k * .05, r = 4.6 + k % 5 * .8, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (free(x, z, 1.5, .3) && o.dry(x, z, 1) && trail(x, z) > 1.7) best = [x, z]; } if (!best) return null;
        const [x, z] = best, h = 7.2, yy = height(x, z) - .1, L = [], top = []; { const t = new T.Mesh(GEO.fir0, M.fir); t.position.set(x, yy, z); t.rotation.y = ci * 1.7; t.scale.setScalar(h); t.castShadow = t.receiveShadow = true; group.add(t); } solid(x, z, .9, yy + h, { tree: 0 });
        for (let i = 0; i < 74; i++) { const t = Math.pow(i / 74, .9), a = i * .62, r = (lerp(.335, .035, t) + .012) * h, yb = yy + lerp(.13, .95, t) * h; L.push(bulb([x + Math.cos(a) * r, yb, z + Math.sin(a) * r], i, 1.35)); }
        for (let i = 0; i < 30; i++) { const t = (i + .5) / 30, a = i * 2.4, r = lerp(.33, .06, t) * h; top.push(part(G.sph(.15, 12, 9), { p: [x + Math.cos(a) * r, yy + lerp(.16, .88, t) * h - .1, z + Math.sin(a) * r], c: [0xd8303a, 0xf2b02e, 0xf6ecdf][i % 3] })); } const st = star(.55); st.applyMatrix4(new T.Matrix4().compose(V(x, yy + h * 1.03, z), new T.Quaternion().setFromEuler(new T.Euler(0, c.a + Math.PI, 0)), V(1, 1, 1))); top.push(st);
        const mat = this.lights(), b = new T.Mesh(merge(L), mat), g = new T.Mesh(mergePlain(top), M.gold); g.castShadow = true; group.add(b, g); return { x, z, y: yy, h, mat, lit: 1, on: true, camp: c };
      }).filter(Boolean);
    },
    /* snowmen, parcels and Santa's sleigh stand about: some round the square, the rest by the houses */
    trim(w, o) {
      const { height, solid, group, camps, free, dry, trail } = o, K = this.trims || (this.trims = TRIMS()), out = { snowy: [], bare: [], gold: [] }, stand = (n, x, z, ry, s, r) => { const y = height(x, z) - .05, m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(s, s, s)); for (const k in out) if (K[n][k]) out[k].push(K[n][k].clone().applyMatrix4(m)); solid(x, z, r * s, y + (n === 'pile' ? 1.3 : 2.4) * s, {}); };
      const near = (cx, cz, n, r0, r1, r, s, face) => { for (let k = 0; k < 60; k++) { const a = rnd(TAU), d = lerp(r0, r1, k / 60), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!free(x, z, r, .3) || !dry(x, z, 1) || trail(x, z) < 1.6 + r) continue; stand(n, x, z, face ? Math.atan2(cx - x, cz - z) + rnd(-.4, .4) : rnd(TAU), s, r); return; } };
      const D = F.dir, put = (n, a, d, ry, s, r) => { const x = Math.sin(a) * d, z = Math.cos(a) * d; if (free(x, z, r * .6, 0)) stand(n, x, z, ry, s, r); }; put('sleigh', D - .72, 8.6, D + 1.05, 1.15, 1.25); put('snowman', D + 1.25, 9.6, D + .7, 1, .6); put('snowman', D - 1.5, 10, D - 1.2, .85, .6); put('pile', D - .62, 7.4, D, 1, 1); put('pile', D + 2.4, 7.2, D + 2.2, 1.1, 1); put('pile', D - 2.1, 7.4, D - 2, 1, 1);
      for (const c of camps) { near(c.x, c.z, 'snowman', 4, 12, .6, rnd(.8, 1.05), 1); near(c.x, c.z, 'pile', 3, 10, 1, .9, 1); near(c.x, c.z, 'pile', 5, 12, 1, .8, 1); } for (const f of [.45, .7]) for (const c of camps.slice(1)) near(c.x * f, c.z * f, 'snowman', 2, 7, .6, rnd(.8, 1), 1);
      for (const [k, mat] of [['snowy', M.fort], ['bare', M.cane], ['gold', M.gold]]) if (out[k].length) { const m = new T.Mesh(merge(out[k]), mat); m.castShadow = m.receiveShadow = true; group.add(m); }
    },
    /* cords of bulbs in place of the flags from roof to roof */
    strings(list, group) { const lit = [], wire = []; list.forEach(([a, b, sag], i) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l > .5) cord(lit, wire, a, b, Math.max(3, Math.round(l / .62)), sag, i); }); if (!lit.length) return; const mat = this.lights(); F.mats.push(mat); group.add(new T.Mesh(merge(lit), mat), new T.Mesh(merge(wire), M.toy)); },
    /* the two who lead them wear their own things over a goblin's bones, until their own models are ready */
    guise(who) {
      const G0 = this.guises || (this.guises = {}); if (G0[who]) return G0[who]; const head = [], chest = [], shine = [];
      if (who === 'krampus') {
        for (const s of [-1, 1]) { const pts = Array.from({ length: 22 }, (_, i) => { const t = i / 21; return V(s * (.07 + .30 * Math.sin(t * 2.1)), .10 + .30 * Math.sin(t * 2.5), .05 + .20 * t * t - .05 * t); }), g = tube(pts, .062, .010, 10), p = g.attributes.position; head.push(part(g, { c: 0xc8ab92 })); for (let i = 3; i < 19; i += 2) { const q = G.tor(lerp(.060, .020, i / 21), .008, 5, 14), d = pts[i + 1].clone().sub(pts[i - 1]).normalize(); q.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d)); head.push(part(q, { p: pts[i].toArray(), c: 0x9a7a66 })); } }
        for (const s of [-1, 1]) head.push(part(G.sph(.021, 12, 9), { p: [s * .042, .040, -.186], s: [1.35, .75, .6], c: 0xffa020, e: 1.8 }));
        { const g = tube(new T.CatmullRomCurve3([V(0, -.05, -.17), V(0, -.13, -.23), V(.01, -.23, -.245), V(.03, -.32, -.23), V(.075, -.355, -.225), V(.105, -.32, -.225), V(.085, -.285, -.225)]).getPoints(26), .034, .013, 12); g.scale(1.3, 1, 1); head.push(part(g, { c: 0xd84a5c })); }
        for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, g = G.cone(.075, .22, 6); g.scale(1, 1, .5); g.rotateX(-2.55 + (i % 2) * .22); g.translate(0, .02, -.17); g.rotateY(a); chest.push(part(g, { p: [0, .20 + (i % 2) * .04, 0], c: i % 2 ? 0x3c313c : 0x4b3e4a })); }
        for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.5, g = G.tor(.026, .009, 6, 10); g.rotateY(i % 2 ? 1.4 : .2); shine.push(part(g, { p: [Math.sin(a) * .235, .10 - .15 * Math.cos(a * .9), -Math.cos(a) * .22 - .03], c: 0xc88430 })); } for (const a of [-.62, 0, .62]) { shine.push(part(G.sph(.062, 16, 12), { p: [Math.sin(a) * .25, -.11 - .03 * Math.cos(a), -Math.cos(a) * .23 - .05], c: 0xf2b02e })); shine.push(part(G.tor(.062, .008, 6, 20), { p: [Math.sin(a) * .25, -.11 - .03 * Math.cos(a), -Math.cos(a) * .23 - .05], r: [Math.PI / 2, 0, 0], c: 0xc07a1c })); }
      }
      return G0[who] = { head: head.length ? mergePlain(head) : null, chest: chest.length ? mergePlain(chest) : null, shine: mergePlain(shine) };
    },
    LOOK: { krampus: { fig: 'ogre', skin: [1, 1, 1], cloth: [.15, .10, .14, 2], wide: 1, tall: 1 } },
    figOf(g) { if (!FIG.breu) FIG.breu = BREU(); return g.who ? (FIG[g.who] ? g.who : this.LOOK[g.who].fig) : g.type; },
    costume(g) {
      const w = g.who; if (!w) { if (FIG[g.type] && FIG[g.type].dressed) g.un.uCloth.value = new T.Vector4(1, 1, 1, 0); return; } if (FIG[w]) { if (FIG[w].painted) { g.mat.vertexColors = true; g.un.uCloth.value = new T.Vector4(1, 1, 1, 0); g.un.uSkin.value = new T.Vector3(1, 1, 1); g.fig.mesh.scale.setScalar(1.22); } else { g.un.uCloth.value = new T.Vector4(1, 1, 1, 0); g.un.uSkin.value = new T.Vector3(1, 1, 1); g.fig.mesh.scale.setScalar(1.34); } if (g.arm) { if (w === 'breu') g.arm.geometry = this.pole || (this.pole = SNUFFER()); else if (FIG[w].arm) g.arm.geometry = FIG[w].arm; } return; } const L = this.LOOK[w], q = this.guise(w); g.un.uSkin.value = new T.Vector3(...L.skin); g.un.uCloth.value = new T.Vector4(...L.cloth); g.fig.mesh.scale.set(1.14 * L.wide, 1.14 * L.tall, 1.14 * L.wide);
      const on = (geo, mat, b) => { if (!geo) return; const m = new T.Mesh(geo, mat); m.castShadow = true; g.fig.B[b].add(m); }; on(q.head, M.vc, 'head'); on(q.chest, M.vc, 'chest'); on(q.shine, M.gold, w === 'krampus' ? 'chest' : 'head');
    },
    /* where she stands: before the door, the factory behind her */
    stand0(menu) { const d = F.dir + (menu ? 0 : .22), r = 9.8; P.pos.set(Math.sin(d) * r, W.height(Math.sin(d) * r, Math.cos(d) * r), Math.cos(d) * r); if (!menu) P.yaw = d + Math.PI; },
    begin() { this.scatterFolk(); this.now = ''; this.storm = 1; this.dark = 0; this.hush = 0; Object.assign(F, { hp: F.max, quiet: 9, hurt: 0, saved: false, fell: false }); P.safe = 0; this.low = this.saved = false; this.foe = ''; $('fate').classList.remove('on'); this.side = Math.random() * 4 | 0; for (const f of W.firs) { f.lit = 1; f.on = true; } },
    /* each wave comes through one quarter of the village */
    /* after the tenth wave the night has moods: a blizzard, then an attack from two sides, and from the fifteenth on both leaders come together */
    storm: 1, mood(w) { return w < 11 ? '' : w % 5 === 2 ? 'blizzard' : w % 5 === 4 ? 'sides' : ''; }, eve(w) { return { blizzard: 'A blizzard. Watch the map', sides: 'They come from two sides' }[this.mood(w)] || (w >= 15 && w % 5 === 0 ? 'Krampus and Breu together' : ''); },
    wave(w) { if (w > 1) this.dart(w); this.now = this.mood(w); this.camp2 = this.now === 'sides' ? W.camps[(w + (this.side || 0) + 2) % W.camps.length] : null; this.led = 0; this.camp = W.camps[(w + (this.side || 0)) % W.camps.length]; if (w > 1) F.hp = Math.min(F.max, F.hp + F.max * .06 * W.firs.filter(f => f.on).length); },
    spot() { const c = this.camp2 && Math.random() < .5 ? this.camp2 : this.camp || W.camps[0]; for (let t = 0; t < 40; t++) { const a = rnd(TAU), r = rnd(3, 10), x = c.bx + Math.cos(a) * r, z = c.bz + Math.sin(a) * r; let ok = Math.abs(x - W.streamX(z)) > 5; W.near(x, z, 1.4, s => { if (Math.hypot(x - s.x, z - s.z) < berth(s, x - s.x, z - s.z) + 1) { ok = false; return true; } }); if (ok) return [x, z]; } return [c.bx, c.bz]; },
    /* the last few, when nobody finds them, come up before her eyes */
    close() { for (let t = 0; t < 60; t++) { const a = P.yaw + Math.PI + rnd(-.5, .5) * (1 + t * .06), r = rnd(12, 18), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (Math.hypot(x, z) > 62) continue; let ok = Math.abs(x - W.streamX(z)) > 5; W.near(x, z, 1.4, s => { if (Math.hypot(x - s.x, z - s.z) < berth(s, x - s.x, z - s.z) + 1) { ok = false; return true; } }); if (ok) return [x, z]; } return [Math.sin(F.dir) * 14, Math.cos(F.dir) * 14]; },
    /* most of them are here for the toys. One that is hit, or meets her on the way, may turn on her instead */
    RAID: { scamp: .7, slinger: .5, bomber: .8, brute: .75, ogre: .85 },
    raids(g) {
      if (G1.mode !== 'play' || !F.solid) return g.raid = false; if (g.plan === undefined) g.plan = Math.random() < (this.RAID[g.type] || 0); if (!g.plan) return g.raid = false;
      if (g.state !== 'seek' && g.state !== 'emerge') return g.raid; const d = Math.hypot(P.pos.x - g.pos.x, P.pos.z - g.pos.z); g.cross = Math.max(0, (g.cross || 0) - .016); return g.raid = !(g.cross > 0 && d < 20) && d > 2.6;
    },
    anger(g) { if (g.type !== 'ogre' && Math.random() < .55) g.cross = rnd(3, 6); },
    gap(p) { return Math.max(.05, Math.hypot(p.x, p.z) - berth(F.solid, p.x, p.z, p.y)); },
    /* a goblin at the wall: what it does there. Returns true when the usual hunt for Paina must not run */
    seek(g, dist, go, toward, dt) {
      const k = g.type, near = k === 'slinger' ? 13 : k === 'ogre' ? 3 : k === 'bomber' ? 1.5 : .9 + g.r; if (dist > near) { if (k === 'ogre' && dist > 12 && dist < 26 && g.cd <= 0) { g.set('hurl'); return; } toward(g.sp * (dist > 20 ? 1.35 : 1.05)); return; }
      if (g.cd > 0) return; if (k === 'slinger') g.set('cast'); else if (k === 'bomber') { g.set('fuse'); Snd.at('fuse', g.pos); } else g.set(k === 'ogre' ? 'slam' : 'wind');
    },
    bash(g, st) { const L = g.type === 'brute' ? .55 : .42; if (!g.said) { g.said = 1; Snd.at('snarl', g.pos, g.size); } if (st > L) { g.said = 0; const l = Math.hypot(g.pos.x, g.pos.z) || 1; this.harm(g.dmg, _b.set(g.pos.x - g.pos.x / l * (g.r + .5), g.pos.y + g.size * .5, g.pos.z - g.pos.z / l * (g.r + .5))); g.A.lx.v -= 5; g.A.hx.v -= 6; g.cd = rnd(1.0, 1.9); g.set('rest'); } },
    harm(d, at) {
      if (G1.mode !== 'play' || F.hp <= 0) return; const was = F.hp / F.max; F.hp = Math.max(0, F.hp - d); F.hurt = 1; const now = F.hp / F.max, low = was >= .25 && now < .25 || was >= .1 && now < .1, half = was >= .5 && now < .5; if (low || half || F.quiet > 7) { Snd.play('bell'); now < .1 ? banner('Save the factory!', 'It is falling') : low ? banner('The factory is falling!', 'Run back and defend it') : half ? banner('Half the factory is gone', 'Drive them off the walls') : toast('The factory is under attack'); buzz(40); } F.quiet = 0;
      for (let i = 0; i < 10; i++) FX.emit(at.x, at.y, at.z, rnd(-3, 3), rnd(1, 4.5), rnd(-3, 3), pick([0xffffff, 0xffffff, 0xd8242f, 0x9a6a4a]), rnd(.07, .18), rnd(.5, .9), { sh: 1, g: 11, drag: .8 }); FX.puff(at, 0xffffff, 4, 1); Snd.at('crash', at);
      if (F.hp <= 0) { F.fell = true; for (let i = 0; i < 50; i++) { const a = rnd(TAU); FX.puff(_a.set(Math.sin(a) * 5, F.y + rnd(0, 7), Math.cos(a) * 5), 0xffffff, 2, 3); } Snd.play('slam'); /* she is seen before the door she could not hold */ const q = F.dir; this.stand0(true); camera.position.set(P.pos.x + Math.sin(q) * 5, P.pos.y + 2, P.pos.z + Math.cos(q) * 5); P.face = q; beast.rotation.y = q; gameOver(); }
    },
    /* A hit on her: one at a time with a breath between, never more than two hearts' worth, softer from where she cannot see. The hit that would finish her from health to spare leaves her on her last heart instead. 0 is no hit at all. */
    spare(d, from, by) {
      if (P.safe > 0) return 0; const t = by && by.type || by, out = by && by.pos && unseen(by); d = Math.min(out ? d * .7 : d, 30); this.foe = by && by.who && this.BOSS[by.who] ? this.BOSS[by.who].n : TYPES[t] ? 'A ' + TYPES[t].name : ''; this.foeOut = out; P.safe = .9;
      this.saved = P.hp > 20 && P.hp - Math.max(0, d - P.wool) <= 5; return this.saved ? Math.max(.1, P.hp + P.wool - 5) : d;
    },
    /* the moment she is down to the last of it: everything slows, and the words say so */
    pinch() { P.dirs.length && (P.dirs[P.dirs.length - 1].t = 1.5); const low = P.hp > 0 && P.hp <= 25; if (low && !this.low || this.saved) { banner('Last heart!', 'Get away and find a berry'); if (this.saved) P.safe = 1.8; if (!REDUCED) G1.slowT = Math.max(G1.slowT || 0, .5); this.beatT = 0; buzz(60); } this.low = low; this.saved = false; },
    /* why the night ended, in two lines */
    fate() { return F.fell ? ['The factory has fallen', 'The goblins tore it down. Paina still stands'] : ['Paina is down', this.foe ? this.foe + (this.foeOut ? ' got her from behind' : ' knocked her down') : 'The goblins got her']; },
    /* the factory is lost and she is not: seen from behind her, it sinks into its own snow with the lights out */
    ruin(raw) {
      const t = G1.overT, e = $('fate'); e.classList.toggle('on', t > .35 && t < 3.6); if (!F.fell) return; const q = F.dir, port = camera.aspect < 1, back = smooth(3.0, 4.8, t), r = lerp(port ? 6.2 : 5.0, port ? 8.5 : 7, smooth(0, 3, t)), a = q + .34 - t * .02;
      P.camA = q + .3; camera.fov = port ? 62 : 48; camera.position.set(P.pos.x + Math.sin(a) * r, P.pos.y + 2.1, P.pos.z + Math.cos(a) * r); camera.position.y = Math.max(camera.position.y, W.height(camera.position.x, camera.position.z) + .6); camera.lookAt(P.pos.x * .3, P.pos.y + lerp(3.6, port ? -.5 : 2.6, back), P.pos.z * .3); camera.updateProjectionMatrix(); beast.rotation.y = q; beast.visible = true;
      if (t < 2.6 && Math.random() < raw * 26) { const b = q + rnd(-1.5, 1.5); FX.puff(_a.set(Math.sin(b) * 5, F.y + rnd(0, 6.5), Math.cos(b) * 5), 0xffffff, 3, 2.4); }
    },
    blast(p, R, dmg) { if (F.solid && this.gap(p) < R && p.y < F.y + 8) this.harm(dmg * 1.6, p); },
    dimmed: 0,
    /* once a frame: lights, smoke, and what the goblins do to the village trees */
    siege(dt) {
      this.storm = damp(this.storm, this.now === 'blizzard' && G1.mode === 'play' ? 2.6 : 1, .5, dt); if (this.storm > 1.2) for (let i = 0; i < 2; i++) { const a = rnd(TAU), d = rnd(2, 13); FX.emit(camera.position.x + Math.sin(a) * d + 4, camera.position.y + rnd(-1, 5), camera.position.z + Math.cos(a) * d, rnd(-10, -6), rnd(-2, 0), rnd(-3, 1), 0xffffff, rnd(.03, .08), rnd(.7, 1.3), { sh: 4, g: 1, drag: .1 }); }
      if (!F.solid) return; const play = G1.mode === 'play', T1 = F.mesh; F.quiet += dt; F.hurt = Math.max(0, F.hurt - dt * 3); const q = F.hurt * F.hurt; const sunk = F.fell ? smooth(.2, 2.4, G1.overT) ** 2 : 0; T1.rotation.z = Math.sin(U.uTime.value * 41) * (.006 * q + .010 * sunk * (1 - sunk) * 4) - .17 * sunk; T1.rotation.x = -.07 * sunk; T1.position.y = (T1.userData.y0 ??= T1.position.y) - 2.0 * sunk; T1.scale.set(F.h * (1 + .012 * q + .05 * sunk), F.h * (1 - .018 * q - .16 * sunk), F.h * (1 + .012 * q + .05 * sunk));
      P.safe = Math.max(0, (P.safe || 0) - dt); if (play && P.hp > 25) this.low = false; if (play && P.hp <= 25 && !(this.cine > 0)) { P.hurt = Math.max(P.hurt, .30 + .16 * Math.sin(U.uTime.value * 6.5)); if ((this.beatT = (this.beatT || 0) - dt) < 0) { this.beatT = .95; Snd.play('heart'); } }
      dim = damp(dim, F.fell || gobs.some(g => g.alive && g.who === 'breu') ? 1 : 0, F.fell ? 5 : 1.4, dt); this.dimmed = dim; for (const b of [...(bulbs ? [bulbs.mat] : []), ...F.mats]) b.uniformsLit.value = sat(1 - dim) * (F.hp < F.max * .35 && play ? .4 + .6 * (Math.sin(U.uTime.value * 9) > 0) : 1);
      for (const f of W.firs) {
        if (play) { const foe = gobs.some(g => g.alive && g.type !== 'thief' && g.age > 1.2 && Math.hypot(g.pos.x - f.x, g.pos.z - f.z) < (f.big ? 8 : 6.5)), me = Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < (f.big ? 8 : 6.5);
          if (foe) f.lit = Math.max(0, f.lit - dt * .22); else if (me) f.lit = Math.min(1, f.lit + dt * .6);
          if (f.on && f.lit <= 0) { f.on = false; Snd.at('pop', _a.set(f.x, f.y + 4, f.z)); toast('A village tree went dark'); this.dark = 1; } else if (!f.on && f.lit >= 1) { f.on = true; F.hp = Math.min(F.max, F.hp + F.max * .10); G1.score += 250; Snd.play('jingle'); toast('Tree lit. The factory is mended a little'); FX.spark(_a.set(f.x, f.y + f.h, f.z), 0xffd24a, 26, 6, .16); } }
        f.mat.uniformsLit.value = f.lit * sat(1 - dim);
      }
      if (play && F.hp < F.max * .5 && Math.random() < dt * (F.hp < F.max * .25 ? 14 : 6)) { const a = rnd(TAU); FX.emit(Math.sin(a) * 2.6, F.y + rnd(4, 7), Math.cos(a) * 2.6, rnd(-.2, .2), rnd(.8, 1.6), rnd(-.2, .2), 0x4a4450, rnd(.5, 1.1), rnd(1.4, 2.6), { g: -.3, drag: .5 }); }
      const e = $('fort'); if (e) { const v = (F.hp / F.max).toFixed(3); if (e.v !== v) { e.v = v; e.style.setProperty('--v', v); e.setAttribute('aria-label', 'Factory ' + Math.ceil(F.hp / F.max * 100) + '%'); } const c = (F.quiet < 1.6 ? 'hit ' : '') + (F.hp < F.max * .35 ? 'low' : F.hp < F.max * .65 ? 'mid' : ''); if (e.c !== c) { e.c = c; e.className = c; } }
    },
    /* on the map: the factory always, the trees when they are near or dark. On the screen: an arrow to the factory while it is being hit */
    chart(c, dot, icon) { for (const f of W.firs) dot(f.x, f.z, !f.on, (x, y) => { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 4.6, y + 4); c.lineTo(x - 4.6, y + 4); c.closePath(); c.fillStyle = f.on ? '#2f9a5a' : '#6a6478'; c.fill(); c.stroke(); }); dot(0, 0, true, (x, y) => { const s = F.quiet < 2 ? 22 + 3 * Math.sin(U.uTime.value * 12) : 20; if (this.pic && this.pic.complete && this.pic.naturalWidth) c.drawImage(this.pic, x - s / 2, y - s / 2, s, s); else { c.arc(x, y, 5, 0, TAU); c.fillStyle = '#d8242f'; c.fill(); } }); for (const g of gobs) if (g.alive && g.type === 'ogre' && ready(FACES[g.who])) dot(g.pos.x, g.pos.z, true, (x, y) => c.drawImage(FACES[g.who], x - 11.5, y - 11.5, 23, 23)); },
    warn(c, proj, cx, cy, w, h) { const bad = F.hp < F.max * .25 && F.quiet < 12; if (bad || F.quiet < 2.4) this.point(c, proj, _a.set(0, F.y + 5, 0), this.pic, cx, cy, w, h, bad ? 1 : sat((2.4 - F.quiet) * 2), 1 + .07 * Math.sin(U.uTime.value * 11), '#a3222c'); },
    /* a badge at the edge of the view with an arrow, for what is out of sight */
    point(c, proj, at, pic, cx, cy, w, h, alpha, k, fill) {
      const dx = at.x, dz = at.z, q = proj(at); if (!ready(pic) || q && Math.abs(q[2]) < .8 && Math.abs(q[3]) < .8) return;
      const a = -angDiff(P.yaw, Math.atan2(P.pos.x - dx, P.pos.z - dz)) - Math.PI / 2, rx = Math.min(w * .5 - 40, 300), ry = Math.min(h * .31, 300), x = Math.min(cx + Math.cos(a) * rx, h > w && TOUCH ? w - 112 : w), y = Math.min(cy + Math.sin(a) * ry, h < w && TOUCH ? h * .5 : h); c.save(); c.globalAlpha = alpha; c.translate(x, y); c.save(); c.rotate(a); c.fillStyle = '#e8402f'; c.strokeStyle = '#fff4dd'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(36, 0); c.lineTo(22, -11); c.lineTo(22, 11); c.closePath(); c.fill(); c.stroke(); c.restore(); c.scale(k, k);
      if (fill) { c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fillStyle = fill; c.fill(); c.stroke(); c.drawImage(pic, -18, -18, 36, 36); } else c.drawImage(pic, -22, -22, 44, 44); c.restore();
    },
    /* the leader's bar on the page: face, name, health, and a pale trail that shows what the last hits took. His face on the map, too, and at the edge of the view when he is out of it */
    duel(c, proj, g, cx, cy, w, h) {
      const e = $('boss'), D = this.D || (this.D = {}); if (D.g && D.g.alive && gobs.includes(D.g)) g = D.g; if (!e) return; if (!g) { if (D.g) { e.hidden = true; D.g = null; } return; }
      const n = gobs.filter(q => q.alive && q.type === 'ogre' && q.who === g.who).length, B = this.BOSS[g.who], v = sat(g.hp / g.maxHp).toFixed(3), name = B.n + (n > 1 ? ' \u00d7' + n : '');
      if (D.g !== g) { D.g = g; D.v = v; e.firstChild.src = 'a/ui_' + g.who + '.webp'; e.style.setProperty('--v', v); e.hidden = false; D.hit = 0; }
      if (D.v !== v) { if (+v < +D.v - .004) D.hit = .3; D.v = v; e.style.setProperty('--v', v); } if (D.name !== name) { D.name = name; e.children[1].textContent = name; }
      const t = U.uTime.value; D.hit -= Math.min(.1, Math.max(0, t - (D.t || t))); D.t = t; const k = g.who + (g.poison > 0 ? ' cold' : '') + (D.hit > 0 ? ' hit' : ''); if (D.k !== k) { D.k = k; e.className = k; } const l = name + ', ' + Math.ceil(v * 100) + '%'; if (D.l !== l) { D.l = l; e.setAttribute('aria-label', l); }
      if (F.quiet > 2.4) this.point(c, proj, _a.copy(g.pos).setY(g.pos.y + g.size * .6), FACES[g.who], cx, cy, w, h, .95, .86);
    },
    /* the phone's screen. With a thumb on the stick and another aiming, what is not urgent steps back until both have rested a while. The aiming
       thumb shoots by tapping, so the big blow button leaves once that is how somebody plays; Settings can pin it or put it away for good */
    thumbs(dt) {
      const Q = this.Q || (this.Q = { pref: store.get('blow', 'auto'), taps: store.get('taps', 0), btn: 0, two: 0 }), b = document.body.classList; let look = false; for (const k in touches) if (!touches[k].k) look = true;
      if (stick0 && look) Q.two = 1.8; else Q.two -= dt; const clean = Q.two > 0, off = Q.pref === 'off' || Q.pref === 'auto' && (Q.taps >= 5 || (clean || look && Q.noblow) && !Q.btn), set = (n, v) => { if (Q[n] !== v) { Q[n] = v; b.toggle(n, v); } };
      set('clean', clean); set('noblow', off); set('lowmag', P.mag <= 3 || P.rel >= 0); set('few', G1.left > 0 && G1.left <= 3); for (const k of ['frog', 'fire']) { const n = 'no' + k, v = !P.sp[k]; if (Q[n] !== v) { Q[n] = v; $('k-' + k).classList.toggle('none', v); } }
    },
    /* hints: a few words, each when it first matters, and never again on this device once read */
    teach() {
      if (talking()) return; const L = this.told || (this.told = store.get('told', {})), t = G1.time; if (t < (this.hush || 0) && t > (this.hush || 0) - 6 || G1.wave > 6) return; const say = (k, on, txt) => { if (L[k] || !on) return false; L[k] = 1; store.set('told', L); this.hush = t + 5.5; tip(txt, 4600); return true; }, foe = gobs.some(g => g.alive && g.state !== 'emerge');
      say('move', t > 3.2, TOUCH ? 'Left thumb moves, right thumb looks' : pointing() ? 'W A S D moves. The cursor is your aim: take it to the side to turn.' : 'Move with W A S D, look with the mouse') || say('tree', this.dark, 'A tree went dark. Stand by it to light it and mend the factory.') || say('blow', foe && ST.kills < 3, TOUCH ? 'Tap the right side to blow. Hold for a full breath.' : 'Hold the click or F to draw breath, let go to blow') || say('hurt', P.hp < P.max * .6, 'Red berry bushes on the map heal you') || say('gold', ST.kills >= 5, 'Let go as the ring turns gold') || say('dash', ST.kills >= 9, TOUCH ? 'Dash into goblins to knock them flying' : 'Press Q to dash into goblins') || say('glide', G1.wave > 1, TOUCH ? 'Hold jump in the air to glide' : 'Hold Space in the air to glide') || say('ammo', G1.wave > 1 && t > 60, TOUCH ? 'Tap frostbite or icicles to switch' : 'Keys 1, 2 and 3 change what you blow') || say('dive', G1.wave > 2, 'Dash while high up to dive');
    },
    /* how the last breath was let go: by a tap of the aiming thumb or on the button */
    blew(how) { const Q = this.Q; if (!Q) return; if (how === 'tap' && stick0) Q.two = 1.8; if (Q.pref !== 'auto') return; if (how === 'btn') { Q.btn = 1; Q.taps = 0; } else if (Q.taps < 5) { Q.taps += Q.btn ? .34 : 1; if (Q.taps >= 5) tip('Tapping blows, so the button is gone. Settings brings it back.'); } store.set('taps', Q.taps); },
    /* a goblin's own bar: small and rounded, right over the head, and only while nothing stands before the goblin */
    gauge(c, proj, g, dt) {
      if (g.mark <= 0) { g.bar = 0; return; } const ds = camera.position.distanceTo(g.pos), far = 36; g.seenT = (g.seenT || 0) - dt; if (g.seenT <= 0) { g.seenT = .15; g.seen = ds < far + 2 && !hidden(g); } g.bar = damp(g.bar || 0, g.seen && ds < far ? 1 : 0, 12, dt); if (g.bar < .03) return;
      const q = proj(g.headAt(_a).setY(g.pos.y + g.size * 1.06)); if (!q) return; const bw = clamp(330 * g.size / ds, 16, 58), bh = clamp(bw * .13, 3.5, 6), x = q[0] - bw / 2, y = q[1] - bh, v = sat(g.hp / g.maxHp), box = (x, y, w, h) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, h / 2) : c.rect(x, y, w, h); c.fill(); };
      c.globalAlpha = g.bar * Math.min(1, g.mark); c.fillStyle = '#3e2416'; box(x - 2.6, y - 2.6, bw + 5.2, bh + 5.2); c.fillStyle = '#fff4dd'; box(x - 1.5, y - 1.5, bw + 3, bh + 3); c.fillStyle = '#3e2416'; box(x, y, bw, bh); c.fillStyle = g.poison > 0 ? '#6fd0f2' : g.elite ? '#ffb43a' : '#e8503f'; if (v > 0) box(x, y, Math.max(bh, bw * v), bh); c.globalAlpha = 1;
    },
    /* the two who lead them, turn about: Krampus every fifth wave, Breu, who puts out lights, every tenth */
    BOSS: { krampus: { n: 'Krampus', say: 'Jump when he stamps', back: 'Krampus is back' }, breu: { n: 'Breu', say: 'He puts out every light', back: 'Breu is back' }, ogre: { n: 'Ogre', say: 'Watch out for the rocks he throws', back: 'Ogre is back' } },
    boss(w) { return ['krampus', 'breu', 'ogre'][(w / 5 - 1 + (w >= 15 ? this.led++ : 0)) % 3 | 0]; }, // one after the other, and from wave 15 the next one comes along
    /* two old carols, long in the public domain, on a music box: Jingle Bells and Deck the Halls, then a few quiet bars. Letters are notes, numbers how many sixteenths each lasts */
    SONG: (() => {
      const parse = (t, ch) => { const on = {}; let k = 0; for (const w of t.split(' ')) { const [, q, len] = /^([a-gA-G]#?|-)(\d+)$/.exec(w); if (q !== '-') on[k] = { c: 0, d: 2, e: 4, f: 5, 'f#': 6, g: 7, a: 9, b: 11, C: 12, D: 14, B: -1 }[q]; k += +len; } return { on, len: k, ch: ch.split(' ') }; };
      const jb = 'e4 e4 e8 e4 e4 e8 e4 g4 c6 d2 e16 f4 f4 f6 f2 f4 e4 e4 e2 e2 ', dh = 'g6 f2 e4 d4 c4 d4 e4 c4 d2 e2 f2 d2 e6 d2 c4 B4 c8 ';
      return [parse(jb + 'e4 d4 d4 e4 d8 g8 ' + jb + 'g4 g4 f4 d4 c16', 'C C C C F C G G C C C C F C G C'), parse('-64', 'C a F G'), parse(dh + dh + 'd6 e2 f4 d4 e6 f2 g4 d4 e2 f#2 g4 a2 b2 C4 b4 a4 g8 g6 f2 e4 d4 c4 d4 e4 c4 a2 a2 a2 a2 g6 f2 e4 d4 c8', 'C C G C C C G C G C G G C C F C'), parse('-64', 'F C G C')];
    })(),
    tune(S, n, at, s16) {
      const all = this.SONG, total = all.reduce((q, s) => q + s.len, 0), o = S.music, h = S.heat; let k = n % total, s = all[0]; for (const q of all) { s = q; if (k < q.len) break; k -= q.len; }
      const hz = m => 261.63 * Math.pow(2, m / 12), root = { C: 0, F: 5, G: 7, a: 9 }[s.ch[(k >> 4) % s.ch.length]] - 12, third = s.ch[(k >> 4) % s.ch.length] === 'a' ? 3 : 4, b = k % 16;
      if (s.on[k] !== undefined) { const f = hz(s.on[k] + 12); S.tone(o, 'sine', f, f, .9, .24, at, .003); S.tone(o, 'sine', f * 3.01, f * 3.01, .22, .05, at, .001); S.tone(o, 'sine', f * 5.4, f * 5.4, .06, .04, at, .001); }
      if (b % 4 === 0) { const f = hz(root + [0, 7, 12, 12 + third][b >> 2]); S.tone(o, 'triangle', f, f, .5, .085, at, .004); } if (b === 0) S.tone(o, 'triangle', hz(root) / 2, hz(root) / 2, s16 * 15, .13, at, .3);
      if (b % 4 === 2 || (h > .5 && b % 2 === 0)) S.hiss(o, 'highpass', 8200, 7400, 1.2, .05, .045 + .05 * h, at); // sleigh bells
      if (h > .3) { const d = [1, 0, 0, .5, 0, 0, .8, 0, 0, .4, 1, 0, .6, 0, .3, .3][b]; if (d) S.tone(o, 'sine', b % 8 ? 118 : 88, 46, .2, d * .7 * h, at, .002); if (h > .7 && (b === 4 || b === 12)) S.hiss(o, 'bandpass', 1700, 900, 1.2, .1, .28 * h, at); }
    },
    RANKS: [[1, 'Little snowflake'], [3, 'Snowball thrower'], [5, 'Friend of the elves'], [7, 'Goblin bane'], [10, 'Keeper of Christmas'], [14, 'Star of the valley'], [19, 'Christmas itself']]
  });
  Object.assign(TYPES.ogre, { name: 'Krampus', hint: 'Jump when he stamps. Run when he throws.' });
  { const e = $('blowset'); if (e) { e.value = store.get('blow', 'auto'); e.addEventListener('change', () => { store.set('blow', e.value); store.set('taps', 0); XMAS.Q = null; document.body.classList.remove('noblow', 'clean'); }); } }
  XMAS.pic = new Image(); XMAS.pic.src = 'a/ui_fort_natal.webp'; for (const k in FACES) FACES[k].src = 'a/ui_' + k + '.webp';
}
