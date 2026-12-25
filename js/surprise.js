'use strict';
/* The Christmas edition, nights that are not alike: every third wave or so breaks the rhythm. The order is dealt from two shuffled hands, kind ones and hard ones in turn,
   so a run seldom repeats itself and never opens with the worst. Leaders' waves are left alone. Getting through one pays a few seeds more. */
if (XMAS) {
  const KIND1 = ['thief', 'gifts', 'fight', 'moon'], HARD = ['giants', 'gourd', 'blizzard', 'sides'];
  const SAY = {
    thief: ['The golden Sneak', 'It carries a prize. Catch it before it digs away'], gifts: ['It rains presents', 'Santa dropped a few in the square'], fight: ['Snowball fight', 'So many of them! Blow without counting snowballs'], moon: ['Light moon', 'Jump: tonight you weigh next to nothing'],
    giants: ['Night of the big ones', 'Few, but every one of them is golden and tough'], gourd: ['Gourd party', 'They burst. Pop one and watch the rest'], blizzard: ['Blizzard', 'You see little, but every snowball freezes'], sides: ['From two sides', 'Watch the map: both ways in are open']
  };
  let hand = [], gold = null, goldT = 0, rain = 0;
  const deal = (l, r = Math.random) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const turn = w => { let k = 3, i = 0; while (k < w) { k += 3; if (k % 5 === 0) k++; i++; } return k === w ? i : -1; }; // 3, 6, 9, 12, 16, 19, 22, 26...
  const was = { begin: XMAS.begin, mood: XMAS.mood, eve: XMAS.eve, wave: XMAS.wave, step: XMAS.step, felled: XMAS.felled, crowd: XMAS.beat.crowd, next: XMAS.beat.next, cleared: XMAS.cleared };
  Object.assign(XMAS, {
    sup: '',
    plan(w) { const i = turn(w); return i < 0 || !hand.length ? '' : hand[i % hand.length]; },
    shuffle(r) { const a = deal(KIND1, r), b = deal(HARD, r); if (b[0] === 'sides') b.push(b.shift()); /* only two ways in are open that early */ const c = deal(KIND1, r), d = deal(HARD, r); hand = a.flatMap((k, i) => [k, b[i]]).concat(c.flatMap((k, i) => [k, d[i]])); },
    begin() { was.begin.call(this); this.sup = ''; gold = null; goldT = rain = 0; P.light = 1; this.shuffle(this.dice); },
    mood(w) { const s = this.plan(w); return s ? (s === 'blizzard' || s === 'sides' ? s : '') : was.mood.call(this, w); },
    title(w) { const s = this.plan(w); return s ? SAY[s][0] : 'Wave ' + w; },
    eve(w) { const s = this.plan(w); return s ? SAY[s][1] : was.eve.call(this, w); },
    wave(w) { was.wave.call(this, w); const s = this.sup = this.plan(w); P.light = s === 'moon' ? .42 : 1; P.free = Math.min(P.free || 0, 6); goldT = s === 'thief' ? 5 : 0; gold = null; rain = s === 'gifts' ? 7 : 0; if (s) setTimeout(() => G1.mode === 'play' && Snd.play('jingle'), 500); },
    /* who comes tonight */
    muster(w, list) {
      const s = this.plan(w), n = list.length; if (s === 'fight') return Array(Math.min(32, 14 + w)).fill('scamp'); if (s === 'giants') { const l = list.filter(t => t !== 'thief').slice(0, Math.max(4, Math.round(n * .42))); if (w > 5 && !l.includes('brute')) l[l.length - 1] = 'brute'; return l; }
      if (s === 'gourd') return list.map((t, i) => (i % 2 ? 'bomber' : t === 'brute' ? 'scamp' : t)); return list;
    },
    giant(t) { return this.sup === 'giants' && t !== 'ogre' && t !== 'thief'; },
    born(g) { if (this.sup === 'fight') { g.hp = g.maxHp = Math.max(8, Math.round(g.maxHp * .4)); g.dmg *= .5; } },
    felled(g) {
      if (g.gold) { gold = null; XMAS.earn(25); toast('Golden Sneak caught: +25 seeds'); Snd.play('gift'); const p = g.bodyAt(V()); FX.spark(p, 0xffd24a, 40, 9, .18); FX.ring(p, 4, 0xffd24a, .6); for (const k of ['basket', 'pie', 'box']) XMAS.leave(k, p); } return was.felled.call(this, g);
    },
    cleared(w) { was.cleared.call(this, w); if (this.sup) { XMAS.earn(6); const s = this.sup; setTimeout(() => G1.mode === 'play' && this.sup === s && toast('Surprise beaten: +6 seeds'), 2600); } P.light = 1; this.now = ''; },
    icy() { return this.sup === 'blizzard' && G1.left > 0; },
    step(dt) {
      was.step.call(this, dt); if (G1.mode !== 'play' || !this.sup) return; const s = this.sup, on = G1.prep <= 0 && G1.left > 0;
      if (s === 'fight' && on) P.free = Math.max(P.free, .6);
      if (rain > 0 && G1.prep < 6 && Math.random() < dt * 2.2) { const a = F0.dir + rnd(-1.3, 1.3), r = rnd(9, 17), x = Math.sin(a) * r, z = Math.cos(a) * r; if (W.depth(x, z) <= 0) { rain--; const p = V(x, W.height(x, z) + 9, z); XMAS.leave(pick(['basket', 'pie', 'basket', 'box']), p); FX.spark(p, 0xffd24a, 8, 3, .12); Snd.at('bell', p); } }
      if (goldT > 0 && on && (goldT -= dt) <= 0) { const [x, z] = this.spot(); gold = new Gob('thief', x, z, { wave: G1.wave, elite: true }); gold.gold = 1; gold.un.uTint.value.setRGB(1, .62, .06); FX.spark(gold.pos.clone().setY(gold.pos.y + 1), 0xffd24a, 24, 6, .16); tip('The golden Sneak is out! The yellow dot on the map'); Snd.play('ring', { k: 1 }); }
      if (gold && gold.alive) { gold.mark = 3; const p = gold.bodyAt(_a); if (Math.random() < dt * 22) FX.emit(p.x + rnd(-.4, .4), p.y + rnd(-.3, .6), p.z + rnd(-.4, .4), 0, rnd(.4, 1.2), 0, 0xffd24a, rnd(.08, .16), rnd(.5, .9), { sh: 2, k: 1.8 }); }
      if (P.light < 1 && Math.random() < dt * 26) { const a = rnd(TAU), r = rnd(2, 11), x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r; FX.emit(x, W.height(x, z) + .1, z, 0, rnd(.6, 1.6), 0, 0xcfe0ff, rnd(.05, .12), rnd(1.6, 3), { sh: 2, g: -.2, k: 1.4 }); }
    }
  });
  const F0 = XMAS.fort;
  XMAS.beat.crowd = w => (XMAS.sup === 'fight' ? Math.min(13, was.crowd(w) + 5) : was.crowd(w)); XMAS.beat.next = (w, a, o) => was.next(w, a, o) * (XMAS.sup === 'fight' ? .4 : 1);
}
