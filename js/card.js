'use strict';
/* The Christmas edition, the end of a run: how long the factory stood, the record kept on this device, and a card with a name on it to pass round.
   XMAS.run holds the whole result in one place: name, time in seconds, wave, score, kills, rank, seed. */
if (XMAS) {
  const W1 = 1080, H1 = 1920, clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), clean = s => String(s || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, 20);
  const art = {}, picture = n => art[n] || (art[n] = new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = 'a/' + n + '.webp'; }));
  const link = () => window.GAME_LINK || location.origin + location.pathname, words = r => tr(r.day ? `Challenge of ${XMAS.short(r.day)} in Sarabatana: I reached wave ${r.wave} and held the factory for ${clock(r.time)}. How about you?` : `I kept Santa’s toy factory standing for ${clock(r.time)} and reached wave ${r.wave} in Sarabatana. Can you hold longer?`);
  let shot = null, want = 0, wait = 0, good = 0, lift = 0, blob = null, making = 0, timer = 0;
  /* one line of the round letters, as large as fits */
  const line = (c, t, x, y, size, max, fill, edge, w = .16, face = '"Bagel Fat One",Nunito,sans-serif') => { do c.font = `${size}px ${face}`; while (c.measureText(t).width > max && (size -= 2) > 20); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.strokeStyle = edge; c.lineWidth = size * w; c.strokeText(t, x, y + size * .045); c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); return size; };
  Object.assign(XMAS, {
    run: null, clock,
    /* a picture of the fight for the card, copied right after a frame is drawn. Several times a second the view is weighed: goblins in the frame, near
       and in the middle, a leader, ice bursting, the factory behind. A better one takes the place of the last; an empty field never does */
    moment(big) { want = big ? .35 : Math.max(want, .06); lift = big ? 3 : 1.2; },
    weigh() {
      let q = 0, n = 0; const h = camera.aspect < 1 ? camera.aspect : 1, w = Math.min(1, 1 / camera.aspect), look = p => { _a.copy(p).project(camera); const x = _a.x / w, y = _a.y / h; return _a.z < 1 && Math.abs(x) < .92 && Math.abs(y) < .92 ? 1 - .35 * Math.abs(x) : 0; };
      for (const g of gobs) if (g.alive || g.pos.distanceTo(P.pos) < 9) { const s = look(_b.copy(g.pos).setY(g.pos.y + g.size * .5)); if (s > 0 && !this.hidden(g)) { const d = camera.position.distanceTo(g.pos); q += s * sat(g.size * 9 / d) * (g.type === 'ogre' ? 4 : 1); n++; } }
      if (!n) return 0; for (const b of this.bursts) if (b.t < .5 && look(b.m.position) > 0) q += 1.6; if (look(_b.set(0, F1().y + 4, 0)) > 0) q += .8; return q;
    },
    snap(dt) {
      if (this.cine > 0) return; wait -= dt; let q = 0; if (want > 0 && (want -= dt) <= 0) { want = 0; q = this.weigh(); q = q ? q + lift : .01; } else if (wait <= 0) { wait = .4; q = this.weigh(); } if (!(q > good + .4 || q && !good)) return; good = q; const v = renderer.domElement, s = Math.min(v.width, v.height), N = 520; if (!shot) [shot] = mkCanvas(N, N);
      try { shot.getContext('2d').drawImage(v, (v.width - s) / 2, clamp(v.height * .5 - s / 2, 0, v.height - s), s, s, 0, 0, N, N); shot.used = true; } catch (e) { /* the card does without */ }
    },
    fresh() { if (shot) shot.used = false; want = wait = good = 0; this.run = null; this.view(false); },
    finish(rank) {
      const r = this.run = { name: clean(store.get('name', '')), time: Math.floor(G1.time), wave: G1.wave, score: G1.score, kills: ST.kills, rank, seed: G1.seed }, day = this.plain ? this.tried(r) : null, best = store.get('best', null), old = best && best.time || 0, top = r.time > old; if (top && !day) store.set('best', { time: r.time, wave: r.wave, score: r.score });
      $('r-score').textContent = clock(r.time); const [f1, f2] = XMAS.fate(); $('fate').innerHTML = ''; for (const [k, s] of [['b', f1], ['span', f2]]) { const e = document.createElement(k); e.textContent = s; $('fate').append(e); } $('r-why').textContent = (F1().fell ? f1 : f2) + '.'; $('r-best').textContent = day ? (day.top ? `Challenge of ${this.short(r.day)}: wave ${r.wave}, your best today` : `Challenge of ${this.short(r.day)}: wave ${r.wave}. Your best today is wave ${day.old.wave}`) : (!old ? 'A first record to beat.' : top ? `New record! The old one was ${clock(old)}.` : `${clock(old - r.time)} short of your record.`); $('r-name').value = r.name; blob = null; this.paint();
    },
    /* the name is settled: kept for next time, and the card painted again */
    named(n) { const r = this.run; if (!r) return; r.name = clean(n).trim(); store.set('name', r.name); this.paint(); },
    async paint() {
      const r = this.run, job = ++making; if (!r) return; try {
        const [bg, logo, rib, felt] = await Promise.all(['load_p_natal', 'ui_logo_natal', 'm_ribbon_natal', 'm_felt'].map(picture)); if (document.fonts) await Promise.all([document.fonts.load('60px "Bagel Fat One"'), document.fonts.load('900 40px Nunito')]).catch(() => {}); if (job !== making) return;
        const [cv, c] = mkCanvas(W1, H1), k = W1 / bg.width, up = 130, bark = '#3e2416', cream = '#fff4dd';
        c.drawImage(bg, 0, -up, W1, bg.height * k); { const g = c.createLinearGradient(0, 1420, 0, H1); g.addColorStop(0, 'rgba(64,34,58,0)'); g.addColorStop(.3, 'rgba(74,34,52,.86)'); g.addColorStop(1, '#4a1a26'); c.fillStyle = g; c.fillRect(0, 1420, W1, H1 - 1420); }
        for (let i = 0; i < 70; i++) { const x = (i * 397.7) % W1, y = (i * i * 53.3 + i * 211) % H1, s = 2 + (i * 7) % 6; c.globalAlpha = .35 + (i % 5) * .12; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } c.globalAlpha = 1;
        /* the ribbon with the name, or the rank if there is none */
        const rw = 960, rh = rw * rib.height / rib.width; c.drawImage(rib, (W1 - rw) / 2, 96, rw, rh); line(c, r.name || tr(r.rank), W1 / 2, 96 + rh * .545, 92, 600, cream, '#6e1a1c');
        /* a print of the fight, pinned on the left */
        if (shot && shot.used) { c.save(); c.translate(238, 606); c.rotate(-.075); c.scale(.93, .93); c.shadowColor = 'rgba(48,20,30,.5)'; c.shadowBlur = 34; c.shadowOffsetY = 14; c.fillStyle = '#fffaf0'; c.fillRect(-205, -215, 410, 480); c.shadowColor = 'transparent'; c.drawImage(shot, -183, -193, 366, 366); c.save(); line(c, tr('Wave ' + r.wave), 0, 220, 50, 340, '#a3222c'); c.restore(); c.fillStyle = '#d8303a'; c.strokeStyle = bark; c.lineWidth = 4; c.beginPath(); c.arc(0, -212, 15, 0, TAU); c.fill(); c.stroke(); c.restore(); }
        /* the felt with the time */
        const fx = 70, fw = W1 - 140, fy = 1232, fh = 400; c.save(); c.shadowColor = 'rgba(48,20,30,.5)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.drawImage(felt, fx, fy, fw, fh); c.restore();
        line(c, tr(r.day ? 'Challenge of ' + XMAS.short(r.day) : 'kept Santa’s toy factory standing for'), W1 / 2, fy + 66, 40, fw - 130, '#7a4326', null, 0, 'Nunito,sans-serif'); c.save(); line(c, r.day ? tr('Wave ' + r.wave) : clock(r.time), W1 / 2, fy + 172, r.day ? 150 : 172, fw - 200, '#c8262e', cream, .10); c.restore();
        [r.day ? ['Time', clock(r.time)] : ['Wave', r.wave], ['Goblins', r.kills], ['Points', r.score.toLocaleString('en-US')]].forEach(([a, b], i) => { const x = fx + fw * (.2 + i * .3); line(c, tr(String(b)), x, fy + 288, 58, 250, '#57301a'); line(c, tr(a), x, fy + 349, 30, 250, '#9a6240', null, 0, 'Nunito,sans-serif'); });
        /* the challenge, and a code that any phone's camera opens: a picture posted without its link still leads to the game */
        const code = window.GAME_CODE, mid = code ? 400 : W1 / 2, lw = 380; line(c, tr(r.day ? 'How about you?' : 'Can you hold longer?'), mid, 1686, 54, 600, cream, bark); c.drawImage(logo, mid - lw / 2, 1708, lw, lw * logo.height / logo.width);
        if (code) { const n = code.length, q = 5, S = n * q, x = 846 - (S >> 1), y = 1664; c.fillStyle = cream; c.strokeStyle = bark; c.lineWidth = 5; c.beginPath(); c.roundRect ? c.roundRect(x - 20, y - 4, S + 40, S + 58, 18) : c.rect(x - 20, y - 4, S + 40, S + 58); c.fill(); c.stroke(); c.fillStyle = '#3a1420'; code.forEach((v, j) => { for (let i = 0; i < n; i++) if (parseInt(v[i >> 2], 16) >> (3 - (i & 3)) & 1) c.fillRect(x + i * q, y + 16 + j * q, q, q); }); line(c, tr('Scan to play'), x + S / 2, y + S + 35, 27, S + 20, '#7a4326', null, 0, '"Bagel Fat One",Nunito,sans-serif'); }
        const url = cv.toDataURL('image/jpeg', .9); r.pic = $('cardpic').src = $('cardbig').src = url; cv.toBlob(b => { if (job === making) blob = b; }, 'image/jpeg', .9); $('r-card').classList.add('ok');
      } catch (e) { $('r-card').classList.remove('ok'); }
    },
    view(on) { show('cardview', on); if (on) { const r = this.run, t = words(r); $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + link()); $('tw').href = 'https://x.com/intent/post?text=' + encodeURIComponent(t) + '&url=' + encodeURIComponent(link()); $('cardsay').textContent = TOUCH ? 'Hold the picture to save it, then post it on Instagram or send it to a friend.' : 'Right-click the picture to save it, then post it anywhere.'; $('cardsave').hidden = window.top !== window; } },
    /* the phone's own share sheet takes the picture to any app. Where the page may not open it, the picture is shown large, to be saved by hand */
    async share() {
      const r = this.run; if (!r) return; clearTimeout(timer); try { const f = blob && new File([blob], 'sarabatana-christmas.jpg', { type: 'image/jpeg' }); if (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: words(r) + ' ' + link() }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } this.view(true);
    },
    record() { const b = store.get('best', null); return b && b.time ? `Your record: ${clock(b.time)}, wave ${b.wave}` : ''; }
  });
  const F1 = () => XMAS.fort, tap = (id, f) => $(id).addEventListener('click', () => { Snd.play('click'); f(); });
  if ($('r-card')) {
    const n = $('r-name'); n.addEventListener('input', () => { const v = clean(n.value); if (v !== n.value) n.value = v; clearTimeout(timer); timer = setTimeout(() => XMAS.named(n.value), 450); }); n.addEventListener('change', () => { clearTimeout(timer); XMAS.named(n.value); }); n.addEventListener('keydown', e => { if (e.key === 'Enter') n.blur(); });
    tap('share', () => XMAS.share()); tap('cardpicb', () => XMAS.view(true)); tap('cardx', () => XMAS.view(false)); tap('cardsave', () => { const a = document.createElement('a'); a.href = $('cardbig').src; a.download = 'sarabatana-christmas.jpg'; a.click(); }); $('cardbig').addEventListener('contextmenu', e => e.stopPropagation());
    $('cardcopy').addEventListener('click', () => { const b = $('cardcopy'), say = t => { b.textContent = t; setTimeout(() => { b.textContent = 'Copy text'; }, 1800); }; try { navigator.clipboard.writeText(words(XMAS.run) + ' ' + link()).then(() => say('Copied')).catch(() => say('Copy was blocked')); } catch (e) { say('Copy was blocked'); } });
  }
}
