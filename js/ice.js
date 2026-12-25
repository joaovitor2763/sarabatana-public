'use strict';
/* The Christmas edition, what cold does: the icicle that bursts into a crown of crystals, and the ice that grows on a goblin with frostbite. Drawn in tools/refs/natal/gelo.jpg.
   A burst is three draws whatever its size: the crystals, the splinters they break into, and the frost they leave on the snow. */
if (XMAS) {
  const N = 15, BITS = 42, POOL = 6, GROW = .13, CRACK = .40, END = 1.7, pool = [], m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = V(), v2 = V(), v3 = V(), UP = V(0, 1, 0), NONE = new T.Matrix4().makeScale(0, 0, 0);
  /* a crystal one high and about one wide: six sides that swell a little, and a point set off its middle. Pale at the tip and on two sides, deep blue at the foot */
  const crystal = () => {
    const P = [], C = [], ring = (y, r) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return V(Math.cos(a) * r * (i % 3 ? 1 : 1.16), y, Math.sin(a) * r); }), a = ring(0, .40), b = ring(.70, .52), tip = V(.10, 1, -.06), foot = new T.Color(0x1f5fd8), mid = new T.Color(0x4f9cf4), top = new T.Color(0xc4e8ff), at = (p, k) => { P.push(p.x, p.y, p.z); const c = (p.y < .1 ? foot : p.y < .9 ? mid : top).clone().lerp(top, k); C.push(c.r, c.g, c.b); };
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, k = [.05, .55, .12, 0, .38, .02][i]; for (const p of [a[i], b[i], b[j], a[i], b[j], a[j]]) at(p, k); for (const p of [b[i], tip, b[j]]) at(p, k * .8 + .15); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  };
  const splinter = () => { const p = [V(0, .9, 0), V(.42, -.3, .1), V(-.35, -.4, .22), V(0, -.2, -.34)], P = [], C = []; [[0, 2, 1], [0, 3, 2], [0, 1, 3], [1, 2, 3]].forEach((f, i) => f.forEach(k => { P.push(...p[k].toArray()); const c = new T.Color([0xc4e8ff, 0x7dbcfa, 0x3f86ea, 0x5aa4f6][i]); C.push(c.r, c.g, c.b); })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  /* frost on the ground: feathers of ice running out from the middle */
  const frost = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rngOf(31), g = x.createRadialGradient(128, 128, 8, 128, 128, 104); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.55, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.lineCap = 'round'; const twig = (px, py, a, l, w) => { if (l < 7) return; const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; x.strokeStyle = `rgba(255,255,255,${Math.min(.95, .35 + w * .16)})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); for (const k of [.35, .65, .9]) for (const s of [1, -1]) twig(lerp(px, ex, k), lerp(py, ey, k), a + s * .95, l * .36 * (1.1 - k * .5), w * .6); }; for (let i = 0; i < 13; i++) twig(128, 128, i / 13 * TAU + r() * .25, 78 + r() * 40, 4.5); return new T.CanvasTexture(c); };
  let geo = null; const kit = () => geo || (geo = { a: crystal(), b: splinter(), f: new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), t: frost() });
  const make = () => { const K = kit(), a = new T.InstancedMesh(K.a, M.rime, N), b = new T.InstancedMesh(K.b, M.rime, BITS), f = new T.Mesh(K.f, new T.MeshBasicMaterial({ map: K.t, color: 0xaed8ff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); a.castShadow = true; for (const m of [a, b, f]) { m.frustumCulled = false; m.visible = false; } f.renderOrder = 1; return { a, b, f, on: false, L: [], S: [], m: { position: V() } }; };
  const back = k => { const c = 1.9, x = k - 1; return 1 + (c + 1) * x * x * x + c * x * x; }; // runs a little past its size and comes back

  Object.assign(XMAS, {
    /* p: where it struck. Near the ground the crown stands on it; high up the crystals grow out to every side */
    shatter(p, R) {
      if (!pool.length) for (let i = 0; i < POOL; i++) pool.push(make()); const o = pool.find(q => !q.on) || pool.reduce((a, b) => (a.t > b.t ? a : b)), y0 = Math.max(W.ground(p.x, p.z, p.y), W.waterY), air = p.y - y0 > 1.7, at = o.m.position.set(p.x, air ? p.y : y0 - .06, p.z);
      for (const m of [o.a, o.b, o.f]) if (m.parent !== scene) scene.add(m); Object.assign(o, { on: true, t: 0, R, air, y0, broke: 0, cracked: 0 }); if (!this.bursts.includes(o)) this.bursts.push(o); o.L.length = o.S.length = 0; const turn = rnd(TAU);
      for (let i = 0; i < N; i++) { // from the middle outward: tall and upright first, then shorter and leaning
        const u = i / (N - 1), a = turn + i * 2.39996 + rnd(-.25, .25), lean = air ? Math.acos(1 - 2 * (i + .5) / N) : .06 + 1.12 * Math.pow(u, .75) + rnd(-.10, .10), d = V(Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)), h = R * (air ? rnd(.34, .56) : lerp(.74, .32, Math.pow(u, .7)) * rnd(.82, 1.18)), r = air ? .1 : R * .26 * Math.sqrt(u);
        o.L.push({ p: V(at.x + Math.cos(a) * r, at.y, at.z + Math.sin(a) * r), d, h, w: h * rnd(.155, .215) + R * .010, q: new T.Quaternion().setFromUnitVectors(UP, d).multiply(q1.setFromAxisAngle(UP, rnd(TAU))), t0: air ? rnd(0, .03) : u * .075 + rnd(0, .012), t1: CRACK + .05 + u * .09 + rnd(0, .05) });
      }
      o.f.visible = !air; if (!air) { const e = .4, n = v1.set(W.height(at.x - e, at.z) - W.height(at.x + e, at.z), 2 * e, W.height(at.x, at.z - e) - W.height(at.x, at.z + e)).normalize(); o.f.position.set(at.x, y0 + .035, at.z); o.f.quaternion.setFromUnitVectors(UP, n).multiply(q1.setFromAxisAngle(UP, turn)); }
      FX.light(_a.copy(p).setY(p.y + .4), 0x9fd0ff, 75); FX.ring(p, R * 1.15, 0xbfe4ff, .35); FX.spark(p, 0xdff4ff, 12, 9, .12); for (let i = 0; i < 9; i++) { const a = rnd(TAU); FX.emit(p.x, p.y + .1, p.z, Math.cos(a) * rnd(2, 5), rnd(.2, 1.2), Math.sin(a) * rnd(2, 5), 0xf4f9ff, rnd(.45, .9), rnd(.35, .7), { drag: 3 }); } Snd.at('ice', p);
    },
    thaw(dt) {
      for (const o of this.bursts) {
        o.t += dt; const t = o.t, G2 = 14;
        if (!o.cracked && t > CRACK) { o.cracked = 1; Snd.at('crack', o.m.position); }
        o.L.forEach((c, i) => {
          if (t >= c.t1) { if (!c.gone) { c.gone = 1; o.a.setMatrixAt(i, NONE); if (!o.broke) { o.broke = 1; Snd.at('shards', o.m.position); if (!o.air) for (let j = 0; j < 8; j++) { const a = rnd(TAU), r = rnd(0, o.R * .5); FX.emit(o.m.position.x + Math.cos(a) * r, o.y0 + rnd(.1, .7), o.m.position.z + Math.sin(a) * r, Math.cos(a) * 1.4, rnd(.1, .7), Math.sin(a) * 1.4, 0xeef6ff, rnd(.6, 1.2), rnd(.5, 1), { drag: 2 }); } }
            for (let j = 0; j < 3 && o.S.length < BITS; j++) { const k = rnd(.25, .95), s = c.w * rnd(.45, .95); o.S.push({ p: V().copy(c.p).addScaledVector(c.d, c.h * k), v: V(c.d.x * rnd(1.5, 4.5) + rnd(-1.4, 1.4), c.d.y * rnd(1, 3.4) + rnd(.6, 2.4), c.d.z * rnd(1.5, 4.5) + rnd(-1.4, 1.4)), q: new T.Quaternion().random(), w: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), sp: rnd(6, 15), s, l: s * rnd(1, 2.1), t: 0, life: rnd(.75, 1.1), hop: 0 }); } } return; }
          const k = sat((t - c.t0) / GROW); if (k <= 0) { o.a.setMatrixAt(i, NONE); return; } const g = back(k), sh = t > CRACK ? Math.sin(t * 95 + i * 2) * .022 * c.h : 0, w = c.w * Math.min(1, .35 + k * .75) * 2; v1.copy(c.p); v1.x += sh; v1.z -= sh; o.a.setMatrixAt(i, m4.compose(v1, c.q, v2.set(w, c.h * g, w)));
        });
        for (let i = 0; i < BITS; i++) { const s = o.S[i]; if (!s || s.t > s.life) { o.b.setMatrixAt(i, NONE); continue; } s.t += dt; s.v.y -= G2 * dt; s.p.addScaledVector(s.v, dt); const y = Math.max(W.height(s.p.x, s.p.z), W.waterY) + s.s * .25; if (s.p.y < y && s.v.y < 0) { s.p.y = y; if (!s.hop && s.v.y < -2) { s.hop = 1; s.v.multiplyScalar(.42); s.v.y *= -.75; s.sp *= .5; } else { s.v.set(0, 0, 0); s.sp = 0; } } s.q.premultiply(q2.setFromAxisAngle(s.w, s.sp * dt)); const k = smooth(s.life, s.life * .62, s.t); o.b.setMatrixAt(i, m4.compose(s.p, s.q, v3.set(s.s * k, s.l * k, s.s * k))); }
        o.a.visible = t < CRACK + .25; o.b.visible = o.S.length > 0; o.a.instanceMatrix.needsUpdate = o.b.instanceMatrix.needsUpdate = true; if (o.f.visible) { o.f.scale.setScalar(o.R * .92 * (1 - (1 - sat(t / .22)) ** 3)); o.f.material.opacity = .85 * smooth(END, .8, t); } if (t > END) { o.on = false; o.a.visible = o.b.visible = o.f.visible = false; }
      }
      this.bursts = this.bursts.filter(o => o.on);
    },
    /* frostbite: ice grows on the shoulders and the back, trembles while it bites and breaks off when it lets go or the goblin falls */
    crust(g, dt) {
      const k = g.un.uFrost.value, on = g.poison > 0 && g.alive; if (!g.rime) { if (!on || !g.fig) return; if (!this.rimeGeo) { const r = rngOf(12), L = []; for (const [x, y, z, h] of [[.16, .17, .03, .20], [-.17, .16, .04, .23], [.09, .20, .13, .17], [-.07, .19, .15, .21], [.21, .10, .02, .12], [-.22, .09, .05, .13], [.01, .12, .19, .16]]) { const d = V(x * 1.6, .16 + r() * .10, z * 1.5).normalize(), c = kit().a.clone().scale(h * .52, h, h * .52); c.applyQuaternion(q1.setFromUnitVectors(UP, d)); c.translate(x, y, z); L.push(c); } this.rimeGeo = mergePlain(L); } const m = g.rime = new T.Mesh(this.rimeGeo, M.rime), b = g.fig.B.chest || g.fig.B.hips; b.add(m); }
      const m = g.rime; if (on) { g.rimeT = Math.min(1, (g.rimeT || 0) + dt / .28); m.visible = true; m.scale.setScalar(Math.max(.01, back(g.rimeT)) * (1 + .03 * Math.sin(g.age * 31))); } else if (m.visible) { m.visible = false; g.rimeT = 0; const p = g.bodyAt(V()), z = g.size; for (let i = 0; i < 12; i++) FX.emit(p.x + rnd(-.3, .3) * z, p.y + rnd(0, .4) * z, p.z + rnd(-.3, .3) * z, rnd(-3, 3), rnd(1, 3.6), rnd(-3, 3), i % 3 ? 0x9fd4ff : 0xffffff, rnd(.05, .12) * z, rnd(.4, .8), { sh: 2, g: 12, drag: .8 }); Snd.at('crack', p); }
    }
  });
}
