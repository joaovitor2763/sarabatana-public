'use strict';
/* The Christmas edition, the challenge of the day: the date fixes the valley, who comes, the surprises and the presents, and one present to start with. Nothing from the workshop
   counts here, so everyone plays the same night. As many tries as you like, the best one is kept, and a missed day costs nothing. */
if (XMAS) {
  const two = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }, short = d => d.slice(8) + '/' + d.slice(5, 7);
  let date = today(), luck = null; const dice = key => rngOf(hashStr('desafio ' + date + ' ' + key));
  /* runs f with its chances fixed by the date */
  const fixed = (key, f) => { if (!XMAS.plain) return f(); const own = Math.random; Math.random = dice(key); try { return f(); } finally { Math.random = own; } };
  const valley = () => { const r = dice('vale'); return pick(WORDS[0], r) + '-' + pick(WORDS[1], r) + '-' + (10 + r() * 90 | 0); }, first = () => pick(GIFTS.filter(g => g.lv), dice('primeiro'));
  const best = () => { const b = store.get('daily', null); return b && b.d === date ? b : { d: date, wave: 0, time: 0, tries: 0, days: b && b.days || 0 }; }, better = (r, b) => r.wave > b.wave || r.wave === b.wave && r.time > b.time;
  const was = { begin: XMAS.begin, fresh: XMAS.fresh, offer: XMAS.offer, muster: XMAS.muster, title: XMAS.title, eve: XMAS.eve, record: XMAS.record, attire: XMAS.attire };
  const label = () => { if (!$('day')) return; if (!XMAS.plain) date = today(); const b = best(); $('day-n').textContent = b.wave ? 'Today: wave ' + b.wave : short(date); };
  Object.assign(XMAS, {
    plain: false, day(on) { this.plain = on; this.dice = on ? dice('surpresas') : undefined; this.attire(); }, short,
    begin() { if (this.plain) this.dice = dice('surpresas'); was.begin.call(this); if (this.plain) { this.side = dice('lado')() * 4 | 0; luck = dice('sorte'); } },
    fresh() { was.fresh.call(this); if (!this.plain) return; const g = first(); g.lv[0][2](PK); PK.got[g.id] = 1; const b = best(); b.tries++; store.set('daily', b); },
    chance() { return this.plain && luck ? luck() : Math.random(); }, deal(w, f) { return fixed('onda ' + w, f); }, offer(pool) { return fixed('presente ' + G1.wave, () => was.offer.call(this, pool)); }, muster(w, l) { return fixed('gente ' + w, () => was.muster.call(this, w, l)); },
    title(w) { return this.plain && w === 1 ? 'Challenge of ' + short(date) : was.title.call(this, w); }, eve(w) { return this.plain && w === 1 ? 'You start with: ' + first().n : was.eve.call(this, w); },
    /* the end of a try: the wave counts first, then the time. The first one of a day that gets past wave 3 pays a few seeds */
    tried(r) { r.day = date; const b = best(), old = { wave: b.wave, time: b.time }, top = better(r, b); if (top) { b.wave = r.wave; b.time = r.time; } if (!b.paid && r.wave >= 3) { b.paid = 1; b.days++; this.earn(20); } store.set('daily', b); return { old, top, b }; },
    record() { label(); return was.record.call(this); }
  });
  for (const id of ['start', 'fresh', 'menu2', 'quit', 'r-den']) if ($(id)) $(id).addEventListener('click', () => XMAS.day(false), true); // everything but trying again leaves the challenge
  if ($('day')) $('day').addEventListener('click', () => { Snd.start(); Snd.play('click'); date = today(); XMAS.day(true); play(valley()); }); label();
}
