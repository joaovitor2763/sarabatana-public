'use strict';
/* The Christmas edition, what brings you back: gifts that join into something new.
   Two gifts that belong together, at any step, open a golden card at the next choice. What each pair does hangs on a few flags in PK, read here. */
if (XMAS) {
  const has = id => PK.got[id] > 0, one = (id, n, mix, card, now, f) => ({ id, n, mix, lv: [[card, now, f]] }), soon = [], stars = [];
  const MIX = XMAS.mix = [
    one('cold', 'Chain of frost', ['gland', 'boom'], 'A frozen goblin always bursts when it falls, and freezes whoever is near', 'Frozen goblins burst and freeze the next ones', k => { k.cold = 1; }),
    one('hop', 'Skipping snowball', ['split', 'home'], 'Snowballs leap from one goblin to the next, twice', 'Snowballs leap to two more goblins', k => { k.hop = 2; }),
    one('star', 'Shooting star', ['lungs', 'eye'], 'Hit with a perfect breath and a star falls on them', 'A star falls where a perfect breath hits', k => { k.star = 1; }),
    one('roll', 'Giant snowball', ['thorn', 'pierce'], 'A full breath blows a snowball that grows and bowls the whole row over', 'A full breath blows a giant snowball', k => { k.roll = 1; }),
    one('skate', 'Ice skates', ['legs', 'gland'], 'Your dash freezes everyone you pass', 'The dash freezes everyone you pass', k => { k.skate = 1; }),
    one('fleece', 'Winter blanket', ['fur', 'leech'], 'Every goblin felled grows your wool, and a blow to the wool freezes those around you', 'Goblins felled grow your wool, and it freezes those who hit it', k => { k.fleece = 1; P.woolMax = Math.max(P.woolMax, 2 * WOOL); P.wool = P.woolMax; }),
    one('song', 'Mountain song', ['throat', 'quiver'], 'A roar fills the basket, and for 6 seconds you blow fast and free', 'A roar gives 6 seconds of fast, free snowballs', k => { k.song = 1; }),
    one('meteor', 'Snow meteor', ['float', 'boom'], 'Your dive lands in a burst of ice and throws you back up', 'The dive bursts into ice and throws you back up', k => { k.meteor = 1; })
  ];
  const known = () => { const l = store.get('mix', []); return Array.isArray(l) ? l.filter(id => MIX.some(m => m.id === id)) : []; };
  const gift = id => GIFTS.find(g => g.id === id), ready = () => MIX.filter(m => !has(m.id) && m.mix.every(has));
  /* the pair this gift would complete, seen from the other half */
  const mate = g => { if (!g.lv || g.mix || got(g)) return null; const m = MIX.find(m => !has(m.id) && m.mix.includes(g.id) && has(m.mix.find(i => i !== g.id))); return m && gift(m.mix.find(i => i !== g.id)); };
  const freeze = g => { if (!g.alive) return; g.poison = 5; g.pdmg = 4.5 * PK.dmg * (1 + G1.wave * .08); }, frost = (p, R) => { for (const g of gobs) if (g.alive && g.bodyAt(_a).distanceTo(p) - g.r < R) freeze(g); };
  const later = (t, f) => soon.push({ t, f }), step0 = XMAS.step, begin0 = XMAS.begin;
  let starGeo = null;
  const starfall = g => { // it comes down on a slant, a gold point with a tail, and bursts on whoever it was sent to
    if (!starGeo) starGeo = merge([part(G.sph(.30, 10, 8), { c: 0xffd24a, e: 1.6 }), ...[0, 1, 2, 3, 4].map(i => part(G.sph(.22, 8, 6), { s: [.62, 1.9, .5], p: [-Math.sin(i * TAU / 5) * .34, Math.cos(i * TAU / 5) * .34, 0], r: [0, 0, i * TAU / 5], c: 0xffc02a, e: 1.5 }))]);
    let s = stars.find(q => !q.on); if (!s) { if (stars.length > 5) return; stars.push(s = { m: new T.Mesh(starGeo, M.vc) }); } s.on = true; s.t = 0; s.g = g; s.to = g.bodyAt(V()); s.from = s.to.clone().add(V(rnd(-7, 7), 17, rnd(-7, 7))); s.m.position.copy(s.from); scene.add(s.m);
  };
  Object.assign(XMAS, {
    /* the three cards: a pair that is ready comes first, and half the time one card fits a gift she already has */
    offer(pool) {
      const out = [], r = ready(); if (r.length) out.push(pick(r)); else if (Math.random() < .55) { const l = pool.filter(mate); if (l.length) out.push(pool.splice(pool.indexOf(pick(l)), 1)[0]); }
      while (out.length < 3 && pool.length) out.push(pool.splice(Math.random() * pool.length | 0, 1)[0]); if (!out[0] || !out[0].mix) out.sort(() => Math.random() - .5); return out;
    },
    note(g) { if (g.mix) { const k = known(), n = k.includes(g.id) ? k.length : k.length + 1; return k.includes(g.id) ? 'Combination' : `New combination! ${n} of ${MIX.length}`; } const m = mate(g); return m ? `</em><em class="fits">${ico(m)}<i>${'Combines with ' + m.n}</i>` : ''; },
    took(g) { if (g.mix) { const k = known(); if (!k.includes(g.id)) store.set('mix', k.concat(g.id)); Snd.play('ring', { k: 2 }); beast.kick(3); FX.spark(eye(V()), 0xffd24a, 30, 6, .16); } else if (g.lv && ready().some(m => m.mix.includes(g.id))) setTimeout(() => G1.mode === 'play' && toast('Two gifts joined! Look in the next present'), 4200); },
    known,
    /* a goblin falls. True when the cold took care of the bursting */
    felled(g) { if (PK.fleece) P.wool = Math.min(P.woolMax, P.wool + 3); if (!PK.cold || !(g.poison > 0) || g.type === 'bomber') return false; const p = g.bodyAt(V()); later(.13, () => { blast(p, 3.2, 26 * PK.dmg, 'dart'); frost(p, 3.6); }); return true; },
    /* a snowball that has hit looks for the next one near by */
    hop(a, at) {
      if (!PK.hop || (a.hops || 0) >= PK.hop || a.big || a.kind === 'fire') return false; let best = 11, tg = null; for (const g of gobs) if (g.alive && !a.hit.has(g)) { const d = g.bodyAt(_a).distanceTo(at); if (d < best && clearWay(at, g.bodyAt(_b))) { best = d; tg = g; } } if (!tg) return false;
      a.hops = (a.hops || 0) + 1; a.pierce = 0; a.dmg *= .75; a.p.copy(at); a.off.set(0, 0, 0); a.age = Math.min(a.age, 1.5); a.v.copy(tg.bodyAt(V())).sub(at).normalize().multiplyScalar(42); a.v.y += a.g * best / 84; FX.ring(at, .9, 0xdff4ff, .22); Snd.at('stick', at); return true;
    },
    starry(a, g) { if (PK.star && a.perfect && !a.volley.star) { a.volley.star = 1; starfall(g); } },
    /* the giant ball: as wide as it has grown */
    wide(a, g, d, L) { const t = segHit(a.p, d, L, g.bodyAt(_a), g.r + .25 + .75 * a.big); return t >= 0 ? { t, head: false } : null; },
    spray(a) { for (let i = 0; i < 2; i++) FX.emit(a.p.x + rnd(-.6, .6) * a.big, a.p.y + rnd(-.6, .4) * a.big, a.p.z + rnd(-.6, .6) * a.big, rnd(-1, 1), rnd(.2, 1.8), rnd(-1, 1), i ? 0xffffff : 0xbfe4ff, rnd(.10, .30), rnd(.35, .7), { sh: 1, g: 5 }); },
    bowl(a, g, d) { if (g.alive) throwGob(g, d.x * 9 / g.size, 5.5 / g.size, d.z * 9 / g.size); G1.shake = Math.max(G1.shake, .22); buzz(10); },
    fleece() { if (PK.fleece && G1.time - (P.puffT || -9) > 1.2) { P.puffT = G1.time; const p = eye(V()).setY(P.pos.y + 1); FX.ring(P.pos, 5.4, 0xbfe4ff, .5); cotton(P.pos, 26, 3); Snd.play('leaf'); frost(p, 5); } },
    sang() { if (PK.song) { P.free = 6; P.mag = PK.mag; P.rel = -1; } },
    landed(p) { if (!PK.meteor) return; const q = p.clone(); blast(q.setY(q.y + .3), 5, 34 * PK.dmg, 'dart'); frost(q, 5); P.vel.y = 13.5; P.on = false; P.air = .01; P.sky = 1.5; P.sta = Math.min(100, P.sta + 30); beast.kick(3.4); Snd.play('boing'); },
    begin() { begin0.call(this); soon.length = 0; for (const s of stars) { s.on = false; scene.remove(s.m); } },
    step(dt) {
      step0.call(this, dt); if (G1.mode !== 'play') return; for (let i = soon.length - 1; i >= 0; i--) if ((soon[i].t -= dt) <= 0) soon.splice(i, 1)[0].f();
      if (PK.skate && P.dashT > 0) { const p = _d.copy(P.pos).setY(P.pos.y + .8); for (const g of gobs) if (g.alive && !(g.poison > 4.8) && g.bodyAt(_a).distanceTo(p) - g.r < 2.4) { freeze(g); hurtGob(g, 8 * PK.dmg, { type: 'dash' }); } for (let i = 0; i < 3; i++) FX.emit(p.x + rnd(-.5, .5), P.pos.y + .1, p.z + rnd(-.5, .5), rnd(-1, 1), rnd(.3, 1.6), rnd(-1, 1), i ? 0xffffff : 0x8fe9ff, rnd(.06, .16), rnd(.4, .8), { sh: 2, k: 1.4 }); }
      for (const s of stars) if (s.on) {
        s.t += dt / .42; if (s.g.alive) s.g.bodyAt(s.to); const k = Math.min(1, s.t), p = s.m.position.lerpVectors(s.from, s.to, k * k); s.m.rotation.z += dt * 14; s.m.lookAt(camera.position); s.m.rotateZ(s.t * 6);
        for (let i = 0; i < 2; i++) FX.emit(p.x + rnd(-.2, .2), p.y + rnd(0, .4), p.z + rnd(-.2, .2), 0, .4, 0, i ? 0xffe9a0 : 0xffc02a, rnd(.10, .22), rnd(.3, .6), { sh: 2, k: 1.8 });
        if (k >= 1) { s.on = false; scene.remove(s.m); FX.ring(p, 4.2, 0xffd24a, .4); FX.spark(p, 0xffd24a, 26, 8, .16); FX.light(p, 0xffc84a, 90); Snd.at('boom', p); G1.shake = Math.max(G1.shake, .35); for (const g of [...gobs]) if (g.alive) { const d = g.bodyAt(V()).distanceTo(p) - g.r; if (d < 3.4) hurtGob(g, 46 * PK.dmg * (1.1 - .5 * sat(d / 3.4)), { dir: g.bodyAt(V()).sub(p).setY(0).normalize(), pow: 7, type: 'star', tag: 'Shooting star' }); } }
      }
    }
  });
}
