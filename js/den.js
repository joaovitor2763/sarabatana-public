'use strict';
/* The Christmas edition, what stays between runs. Seeds are earned by playing (waves held, leaders felled, small tasks) and spent in the workshop on reeds, scarves and
   small help for the village. It all lives on this device under one key. Nothing runs out, nothing waits, and nothing is lost by staying away. */
if (XMAS) {
  const SEED = '<i class="sd" aria-hidden="true"></i>', num = n => n.toLocaleString('en-US');
  /* rc: how long a full breath takes, rd: what a snowball does, more: snowballs beside the first, rs: the gold moment, rp: a perfect breath, rv: how fast it flies */
  const REEDS = [
    { id: 'bambu', n: 'Bamboo', say: 'The one she grew up with. Good at everything', cost: 0, sw: ['#9aa544', '#b41c32'] },
    { id: 'curta', n: 'Piccolo', say: 'A full breath in 35% less time. Snowballs do 20% less damage', cost: 60, sw: ['#e8b04a', '#1f6f8f'], look: { g0: 0xd9a03c, g1: 0xf2cf7a, red: 0x1f6f8f, len: .54 }, kit: { rc: .65, rd: .8 } },
    { id: 'longa', n: 'Alpine horn', say: '50% more damage and a faster snowball. A full breath takes 30% longer', cost: 90, sw: ['#7a4a2c', '#2f7a4a'], look: { g0: 0x7a4526, g1: 0xb07a48, red: 0x2f7a4a, len: .90, wide: 1.22 }, kit: { rc: 1.3, rd: 1.5, rv: 1.2 } },
    { id: 'dupla', n: 'Twin flute', say: 'One more snowball in every breath. Each does 35% less damage', cost: 140, sw: ['#c98a5a', '#7a3fa0'], look: { g0: 0xc9905a, g1: 0xe8c090, red: 0x7a3fa0, len: .66, twin: 1 }, kit: { more: 1, rd: .65 } },
    { id: 'bengala', n: 'Candy cane', say: 'The gold moment lasts 70% longer and perfect breaths hit 40% harder. The others do 15% less', cost: 180, sw: ['#fff4ea', '#e0283a'], look: { g0: 0xfff2ea, g1: 0xff9aa8, red: 0xe0283a, len: .72, candy: 1 }, kit: { rs: 1.7, rp: 1.4, rd: .85 } }
  ];
  const SCARVES = [
    { id: 'natal', n: 'Christmas red', cost: 0, c: null, sw: ['#b41c32'] }, { id: 'pinho', n: 'Pine green', cost: 30, c: 0x1f7a48, sw: ['#1f7a48'] }, { id: 'noite', n: 'Night blue', cost: 30, c: 0x2a4fb0, sw: ['#2a4fb0'] },
    { id: 'uva', n: 'Grape', cost: 45, c: 0x7a35a8, sw: ['#7a35a8'] }, { id: 'mel', n: 'Honey', cost: 45, c: 0xd98a14, sw: ['#d98a14'] }, { id: 'carvao', n: 'Coal', cost: 70, c: 0x33303c, sw: ['#33303c'] }, { id: 'aurora', n: 'Northern lights', say: 'The colour never stands still', cost: 200, c: 'aurora', sw: ['#36c98a', '#7a5cf0'] }
  ];
  const VILLAGE = [
    { id: 'muro', n: 'Thicker doors', say: 'The factory holds 10% more with each step', cost: [40, 90, 160] },
    { id: 'gelo', n: 'Ice cellar', say: 'Start with 2 more frostbite snowballs and 1 more icicle with each step', cost: [30, 70, 120] },
    { id: 'troca', n: 'Second thoughts', say: 'Swap the three presents for others, once a night with each step', cost: [60, 150] }
  ];
  /* a task counts through as many nights as it needs. at: read as the best of one night; the others add up */
  const TASKS = [
    { id: 'kills', t: n => `Fell ${n} goblins`, need: 50, up: 30, now: () => ST.kills }, { id: 'perfect', t: n => `Blow ${n} perfect breaths`, need: 12, up: 8, now: () => ST.perfect }, { id: 'wave', at: 1, t: n => `Reach wave ${n}`, need: 6, up: 2, now: () => G1.wave },
    { id: 'heads', t: n => `Hit ${n} heads`, need: 25, up: 15, now: () => ST.heads }, { id: 'combo', at: 1, t: n => `Fell ${n} goblins in a row`, need: 10, up: 5, now: () => ST.combo }, { id: 'boss', t: n => (n === 1 ? 'Bring down a leader' : `Bring down ${n} leaders`), need: 1, up: 1, now: () => ST.by.ogre || 0 },
    { id: 'roars', t: n => `Roar ${n} times`, need: 6, up: 3, now: () => ST.roars }, { id: 'thief', t: n => `Catch ${n} Sneaks`, need: 3, up: 2, now: () => ST.by.thief || 0 }, { id: 'mix', t: n => `Join ${n} pairs of gifts`, need: 2, up: 1, now: () => ST.mixed || 0 }
  ];
  const D = Object.assign({ n: 0, all: 0, own: ['bambu', 'natal'], reed: 'bambu', scarf: 'natal', up: {}, todo: [], step: {} }, store.get('den', {})), keep = () => store.set('den', D);
  if (!Array.isArray(D.own)) D.own = ['bambu', 'natal']; if (!Array.isArray(D.todo)) D.todo = []; const lv = id => D.up[id] || 0, task = id => TASKS.find(t => t.id === id);
  const next = () => { while (D.todo.length < 3) { const l = TASKS.filter(t => !D.todo.some(q => q.id === t.id) && t.id !== D.lastT), low = Math.min(...l.map(t => D.step[t.id] || 0)), t = l.find(t => (D.step[t.id] || 0) === low), k = D.step[t.id] || 0; D.todo.push({ id: t.id, need: t.need + t.up * Math.min(k, 8), has: 0, pay: 20 + 5 * Math.min(k, 6) }); } };
  D.todo = D.todo.filter(q => q && task(q.id)); next();
  let base = {}, night = 0, told = [], clockT = 0; const DYE = { value: new T.Vector4(1, 1, 1, 0) }, lin = c => new T.Color(c), CANES = {};
  const wear = () => { const s = SCARVES.find(q => q.id === D.scarf) || SCARVES[0]; if (!s.c) DYE.value.w = 0; else if (s.c !== 'aurora') { const c = lin(s.c); DYE.value.set(c.r, c.g, c.b, 1); } if (typeof beast === 'object' && beast && beast.reed) beast.reed(XMAS.plain ? 'bambu' : D.reed); };
  const earn = (n, why) => { D.n += n; D.all += n; night += n; keep(); if (why) told.push(why); };
  /* tasks are read once a second from the numbers of the run */
  const count = quiet => {
    if (!ST) return; let any = false;
    for (const q of [...D.todo]) { const t = task(q.id), v = t.now() || 0; if (t.at) { if (v > q.has) { q.has = v; any = true; } } else { const d = v - (base[t.id] || 0); if (d > 0) { q.has += d; base[t.id] = v; any = true; } } if (q.has >= q.need) { D.todo.splice(D.todo.indexOf(q), 1); D.step[q.id] = (D.step[q.id] || 0) + 1; D.lastT = q.id; earn(q.pay); for (const w of TASKS) if (!w.at) if (!D.todo.some(z => z.id === w.id)) base[w.id] = w.now() || 0; next(); XMAS.done = (XMAS.done || []).concat([[t.t(q.need), q.pay]]); if (!quiet) { toast(`Task done: +${q.pay} seeds`); Snd.play('jingle'); } } } if (any) keep();
  };
  const was = { begin: XMAS.begin, fresh: XMAS.fresh, step: XMAS.step, offer: XMAS.offer, took: XMAS.took, finish: XMAS.finish };
  const row = q => { const t = task(q.id), k = Math.min(1, q.has / q.need); return `<li><b>${t.t(q.need)}</b><span class="pay">+${q.pay} ${SEED}</span><span class="bar" style="--v:${k.toFixed(3)}"><i></i></span><small>${Math.min(q.has, q.need)} / ${q.need}</small></li>`; };
  const tasks = () => `<ul class="todo">${D.todo.map(row).join('')}</ul>`;
  let tab = 'reed';
  const ware = (kind, w) => { const has = D.own.includes(w.id), on = D[kind] === w.id, sw = w.sw.length > 1 ? `linear-gradient(120deg,${w.sw[0]} 50%,${w.sw[1]} 50%)` : w.sw[0]; return `<button type="button" class="ware${on ? ' on' : ''}" data-k="${kind}" data-id="${w.id}"${!has && D.n < w.cost ? ' data-short' : ''}><i class="sw ${kind}" style="background:${sw}"></i><b>${w.n}</b>${w.say ? `<span>${w.say}</span>` : ''}<em>${on ? 'In use' : has ? 'Use' : num(w.cost) + ' ' + SEED}</em></button>`; };
  const works = w => { const k = lv(w.id), full = k >= w.cost.length; return `<button type="button" class="ware${full ? ' on' : ''}" data-k="up" data-id="${w.id}"${!full && D.n < w.cost[k] ? ' data-short' : ''}><i class="sw up">${k}</i><b>${w.n}</b><span>${w.say}</span><em>${full ? 'Complete' : num(w.cost[k]) + ' ' + SEED}</em></button>`; };
  const book = () => { const k = XMAS.known(); return `<p class="hint">Take both presents of a pair in one night and a golden card appears</p>` + XMAS.mix.map(m => { const y = k.includes(m.id); return `<div class="ware${y ? '' : ' dim'}">${ico(m)}<div><b>${y ? m.n : m.mix.map(id => GIFTS.find(g => g.id === id).n).join('</b><b>')}</b><span>${y ? m.lv[0][0] : 'Not found yet'}</span></div></div>`; }).join(''); };
  const draw = () => {
    $('shop-n').innerHTML = num(D.n) + ' ' + SEED; for (const b of document.querySelectorAll('#shop-tabs button')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    $('shop-list').innerHTML = tab === 'reed' ? REEDS.map(w => ware('reed', w)).join('') : tab === 'scarf' ? SCARVES.map(w => ware('scarf', w)).join('') : tab === 'up' ? VILLAGE.map(works).join('') : tab === 'mix' ? book() : tasks();
  };
  const badge = () => { if ($('den')) $('den-n').innerHTML = num(D.n) + ' ' + SEED; };
  Object.assign(XMAS, {
    den: D, earn, bow: 0,
    /* the red of her clothes takes another colour: only the deep reds, never her cheeks, her eyes or her horns */
    dye(m, body) { const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + 'dye' + (body || 0); m.onBeforeCompile = s => { f(s); s.uniforms.uDye = DYE; s.fragmentShader = 'uniform vec4 uDye;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif(uDye.w>.5){vec3 q=diffuseColor.rgb;float lo=${body === 2 ? '.36' : '.16'};${body === 1 ? 'if(vRP.y<.592&&vRP.y>.45&&abs(vRP.x)<.19)lo=.36;' : ''}float k=(1.-smoothstep(lo*.55,lo,max(q.g,q.b*.75)/max(q.r,.004)))*smoothstep(.02,.06,q.r);diffuseColor.rgb=mix(q,uDye.rgb*(.12+q.r*2.1),k);}`); }; return m; },
    reedLook: id => (REEDS.find(r => r.id === id) || REEDS[0]).look || {}, caneOf(id) { return CANES[id] || (CANES[id] = cane(this.reedLook(id))); },
    attire: wear,
    fresh() { was.fresh.call(this); base = {}; night = 0; told = []; this.done = []; this.swaps = 0; if (!this.plain) { Object.assign(PK, (REEDS.find(r => r.id === D.reed) || REEDS[0]).kit); P.sp.frog += 2 * lv('gelo'); P.sp.fire += lv('gelo'); this.swaps = lv('troca'); } wear(); },
    begin() { this.fort.max = Math.round(900 * (this.plain ? 1 : 1 + .1 * lv('muro'))); was.begin.call(this); },
    cleared(w) { const n = 2 + w + (w % 5 ? 0 : 8); earn(n); count(); setTimeout(() => G1.mode === 'play' && toast(`+${n} seeds`), 900); },
    step(dt) { was.step.call(this, dt); this.bow = damp(this.bow || 0, $('shop').classList.contains('on') ? 1 : 0, 6, dt); if (D.scarf === 'aurora') { const t = U.uTime.value * .7; DYE.value.set(.10 + .30 * (.5 + .5 * Math.sin(t)), .16 + .34 * (.5 + .5 * Math.sin(t + 2.2)), .30 + .40 * (.5 + .5 * Math.sin(t + 4)), 1); } if (G1.mode === 'play' && (clockT -= dt) < 0) { clockT = 1; count(); } },
    offer(pool) { const b = $('swap'); if (b) { b.hidden = !(this.swaps > 0); b.textContent = this.swaps > 1 ? `Swap the presents (${this.swaps})` : 'Swap the presents'; } return was.offer.call(this, pool); },
    took(g) { const fresh = g.mix && !this.known().includes(g.id); was.took.call(this, g); if (g.mix) { ST.mixed = (ST.mixed || 0) + 1; if (fresh) { earn(15); setTimeout(() => G1.mode === 'play' && toast('New combination: +15 seeds'), 3600); } } },
    finish(rank) { count(true); was.finish.call(this, rank); $('r-seeds').innerHTML = `<div class="got">${`<b>+${num(night)} ${SEED}</b>`}<span>${`You have ${num(D.n)} seeds`}</span></div>${this.done.length ? `<p class="did"><span>${this.done.length > 1 ? `${this.done.length} tasks done` : this.done[0][0]}</span><b>+${num(this.done.reduce((n, d) => n + d[1], 0))} ${SEED}</b></p>` : ''}<h3>Next tasks</h3>${tasks()}`; badge(); },
    shop(on, t) { if (t) tab = t; show('shop', on); show('menu', !on); if (on) { $('shop-list').scrollTop = 0; draw(); } else badge(); }
  });
  const tap = (id, f) => $(id) && $(id).addEventListener('click', () => { Snd.start(); Snd.play('click'); f(); });
  tap('den', () => XMAS.shop(true)); tap('shop-x', () => XMAS.shop(false)); tap('r-den', () => { toMenu(); XMAS.shop(true); }); tap('swap', () => { if (G1.mode !== 'gift' || !(XMAS.swaps > 0)) return; XMAS.swaps--; openGifts(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && $('shop').classList.contains('on')) XMAS.shop(false); });
  $('shop-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; Snd.play('click'); $('shop-list').scrollTop = 0; draw(); });
  $('shop-list').addEventListener('click', e => {
    const b = e.target.closest('button.ware'); if (!b) return; const { k, id } = b.dataset, no = () => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); Snd.play('tick'); };
    if (k === 'up') { const w = VILLAGE.find(q => q.id === id), c = w.cost[lv(id)]; if (c === undefined) return; if (D.n < c) return no(); D.n -= c; D.up[id] = lv(id) + 1; Snd.play('gift'); }
    else { const w = (k === 'reed' ? REEDS : SCARVES).find(q => q.id === id); if (!D.own.includes(id)) { if (D.n < w.cost) return no(); D.n -= w.cost; D.own.push(id); Snd.play('gift'); } else Snd.play('pick'); D[k] = id; beast.kick(3); }
    keep(); wear(); const y = $('shop-list').scrollTop; draw(); $('shop-list').scrollTop = y;
  });
  badge();
}
