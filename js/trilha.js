'use strict';
/* The Christmas score, a baião: recorded loops that follow the night, all at 120 beats a minute.
   Between two loops there is a short passage (v_luta, v_chefao, v_calma) that starts on a beat, prepares the key of what comes and rings over its first bar.
   Each loop file holds half a second of its own loop before and after, so the silence an mp3 adds at its ends never reaches the seam: beat one is at .5 s, and it runs round from .25 s to .25 s + its length.
   Until the files arrive, or if they never do, the music box in siege.js plays. */
if (XMAS) XMAS.band = {
  LEN: { calma: 64, luta: 64, chefao: 48, perigo: 16 }, LOUD: { calma: .48, luta: .67, chefao: .70, perigo: .34, fim: .64, v_luta: .52, v_chefao: .62, v_calma: .54 }, DOORS: { calma: [0, 32, 16, 48], luta: [0, 16, 48] }, LEAD: .06,
  PASS: { luta: ['v_luta', 1], chefao: ['v_chefao', 2], calma: ['v_calma', 2] }, // the passage into each loop, and how long before it lands
  buf: {}, asked: {}, on: {}, main: null, t0: 0, busy: 0, held: 0, quiet: 0, over: 0, turn: { calma: 0, luta: 0 }, bad: false, badT: 0,
  load(S, k, again) { if (this.asked[k] && !again) return; this.asked[k] = 1; fetch('a/mus_' + k + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => S.c.decodeAudioData(b, ok, no))).then(b => { this.buf[k] = b; }).catch(e => (again ? console.warn('music', k, e) : setTimeout(() => this.load(S, k, 1), 2500))); }, // one retry, phones drop requests
  /* the next beat-one that is at least `lead` away, on a grid of g seconds */
  grid(now, g, lead = .08) { return this.t0 + Math.ceil((now + lead - this.t0) / g) * g; },
  /* starts k so that its beat one, plus `from` seconds, falls at t */
  play(S, k, t, from = 0, rise = 0) {
    const c = S.c, s = c.createBufferSource(), g = c.createGain(), w = c.createGain(), L = this.LEN[k], b = s.buffer = this.buf[k], late = L && b.duration > L + 1.012 ? .025 : 0, lead = L ? this.LEAD : 0; // a browser that keeps the mp3's own delay has a longer buffer
    if (L) { s.loop = true; s.loopStart = .25; s.loopEnd = .25 + L; } const at = Math.max(c.currentTime, t - lead), up = Math.max(.03, rise);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(this.LOUD[k], at + up); w.gain.value = 0; s.connect(g).connect(this.bus); g.connect(w).connect(this.wet); s.start(at, L ? .5 + late + from - (t - at) : 0); s.onended = () => { s.disconnect(); g.disconnect(); w.disconnect(); };
    const o = { k, s, g, w, t, at, up, from }; if (!k.startsWith('v_')) this.on[k] = o; return o;
  },
  /* fades k out over `fall` from t; its last moment goes to the reverb, so it rings on instead of being cut */
  stop(k, t, fall = .3, slow) {
    const o = this.on[k]; if (!o) return; delete this.on[k]; const g = o.g.gain, v = this.LOUD[k] * sat((t - o.at) / o.up); g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(0, t + fall);
    o.w.gain.setValueAtTime(0, Math.max(0, t - .3)); o.w.gain.linearRampToValueAtTime(1, t); if (slow) { o.s.playbackRate.setValueAtTime(1, t); o.s.playbackRate.linearRampToValueAtTime(.55, t + fall); } o.s.stop(t + fall + .05);
  },
  /* what the night asks for. A fight lasts until the whole wave is down, not until the first quiet moment */
  want(dt) {
    if (G1.mode === 'over') return 'fim'; if (G1.mode !== 'play' && G1.mode !== 'pause') return 'calma';
    let n = 0, boss = false; for (const g of gobs) if (g.alive) { n++; if (g.type === 'ogre') boss = true; } if (G1.mode === 'play') this.quiet = n ? 0 : this.quiet + dt;
    if (boss && this.buf.chefao && this.buf.v_chefao) return 'chefao'; if (n) return 'luta'; return this.main === 'calma' || !this.main || (this.quiet > .6 && (!G1.queue.length || this.quiet > 6)) ? 'calma' : 'luta';
  },
  /* the music steps back for a moment when something warns the player */
  CUES: { horn: 1.2, roar: 1.2, growl: .6, snarl: .5, fuse: .9, bell: .9, hurt: .4, heart: .5 },
  duck(S, d) { if (!this.dip) return; const g = this.dip.gain, t = S.c.currentTime; if (t + d < this.low) return; this.low = t + d; g.cancelScheduledValues(t); g.setTargetAtTime(.42, t, .05); g.setTargetAtTime(1, t + d, .4); },
  /* a loop comes back at another of its doors, the starts of its fuller sections, so a long night does not always open on the same tune */
  next(k) { const D = this.DOORS[k]; return D ? D[this.turn[k]++ % D.length] : 0; },
  go(S, k, now) {
    const m = this.main, [v, len] = this.PASS[k];
    if (!m || !this.buf[v]) { const t = m ? this.grid(now, 2) : now + .1; if (m) this.stop(m, t, .5); this.t0 = t; this.play(S, k, t, this.next(k), m ? .3 : 1.2); this.busy = t + .5; }
    else { const g = this.on.perigo ? 2 : 1, land = this.grid(now, g, len + .08), t = land - len; this.stop(m, t, m === 'calma' ? len * .9 : .35); if (k === 'calma') { this.stop('perigo', t, 1); this.bad = false; this.badT = 0; } this.play(S, v, t); this.play(S, k, land, this.next(k)); this.t0 = land; this.busy = land + .3; }
    this.main = k; this.held = 0;
  },
  tick(S, dt) {
    const c = S.c, now = c.currentTime, mode = G1.mode;
    if (!this.bus) { const g = () => c.createGain(); this.bus = g(); this.dip = g(); this.vol = g(); this.wet = g(); this.wetVol = g(); this.vol.gain.value = this.wetVol.gain.value = 0; this.low = 0; const f = this.lid = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = 18000; this.bus.connect(f).connect(this.dip).connect(this.vol).connect(S.out); this.wet.connect(this.wetVol).connect(S.rv); }
    this.load(S, 'calma'); if (this.buf.calma) for (const k of ['luta', 'v_luta', 'v_calma', 'fim']) this.load(S, k); if (this.buf.luta && mode === 'play' && G1.wave >= 2) { this.load(S, 'perigo'); if (G1.wave >= 4) { this.load(S, 'v_chefao'); this.load(S, 'chefao'); } }
    if (!this.buf.calma || !this.buf.luta) return false;
    const vol = S.mus * (mode === 'pause' ? .55 : mode === 'gift' ? .8 : 1); this.vol.gain.setTargetAtTime(vol, now, .15); this.wetVol.gain.setTargetAtTime(vol * .8, now, .15); this.lid.frequency.setTargetAtTime(mode === 'pause' ? 750 : 18000, now, .12); this.held += dt;
    let k = this.want(dt); if (k === 'fim' && !this.buf.fim) k = 'calma';
    if (k === 'fim') { // the music winds down, the last tune plays once, then the calm one comes back
      if (this.main !== 'fim') { const t = Math.max(now + .02, this.busy - .3); for (const q in this.on) this.stop(q, t, .9, true); this.play(S, 'fim', t + 1); this.main = 'fim'; this.over = 0; this.turn.calma = this.turn.luta = 0; this.bad = false; return true; }
      if ((this.over += dt) > 9 && !this.on.calma) { this.t0 = now + .1; this.play(S, 'calma', this.t0, this.next('calma'), 1.5); } return true;
    }
    if (this.main === 'fim') { this.stop('fim', now + .02, .6); this.main = this.on.calma ? 'calma' : null; this.busy = now + (this.main ? 0 : .5); }
    if (k !== this.main && now > this.busy && (!this.main || k === 'chefao' || mode !== 'play' || this.held > (k === 'calma' ? 6 : this.main === 'chefao' ? 4 : 1))) this.go(S, k, now);
    /* the factory about to fall: a bell and a drum come up under the fight, and stay until it is clearly safer */
    const F = XMAS.fort, h = F && F.max ? F.hp / F.max : 1; this.badT += dt; const bad = mode !== 'menu' && this.main !== 'calma' && (this.bad ? h < .45 || this.badT < 8 : h < .35 && this.badT > 4); if (bad !== this.bad) { this.bad = bad; this.badT = 0; }
    if (bad !== !!this.on.perigo && this.buf.perigo && now > this.busy) { if (bad) this.play(S, 'perigo', this.grid(now, 2), 0, 2.5); else this.stop('perigo', now + .02, 2.5); }
    return true;
  }
};
if (XMAS) { const was = XMAS.sound; XMAS.sound = function (S, o, name, ...q) { const B = XMAS.band; if (B.CUES[name] && o.gain.value > .3) B.duck(S, B.CUES[name]); if (name === 'over' && B.buf.fim && B.main) return true; return was.call(this, S, o, name, ...q); }; }
