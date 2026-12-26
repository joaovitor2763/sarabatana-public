'use strict';
/* The Christmas edition. natal.html sets window.NATAL before the scripts load; without it XMAS is null and the game is the usual one.
   Snow is not modelled: every lit material passes through patch() in gfx.js, and here it gets a layer of snow on whatever faces the sky. */
const SWAYFIR = '\n#ifdef USE_INSTANCING\n{float ph=wPos.x*.13+wPos.z*.11;wPos.xyz+=vec3(sin(uTime*1.05+ph),sin(uTime*1.7+ph*2.+position.x*6.)*.35,cos(uTime*.9+ph))*.13*uWind*position.y*position.y;}\n#endif\n'; // a fir in the wind: the tip moves, the trunk stands. The decorated ones hold still, for their bulbs are apart
const XMAS = window.NATAL ? {
  /* what never catches snow: Paina, goblins, what they hold, smoke, flames and things that hang free */
  bare: /^(plush|gob|vc|arm|toy|smoke|flags|petal|lily|cloth|wing|glow|ground|grass|lawn|xm)/,
  /* how much of a surface turns white. lo, hi: how steep it may be, puff: how thick the snow lies, in metres */
  lie(key) {
    if (/^(canopy|ptree|ltree|palm|xfir)/.test(key)) return [.18, .46, .16];
    if (/^(phouse|pmushh|pcone|phut|xhouse)/.test(key)) return [.30, .55, .16];
    if (/^(pillar|pcliff|pspire|parch|spire|stone)/.test(key)) return [.34, .60, .16];
    if (/^xfort/.test(key)) return [.36, .62, .012];
    if (/^rock/.test(key)) return [.34, .60, .02];
    if (/^(prock|plog|pstump|pburrow|pmenhir|ptotem|roots)/.test(key)) return [.26, .52, .09];
    if (/^(plamp|goods)/.test(key)) return [.52, .78, .03];
    return [.34, .80, .015];
  },
  /* the winter day: a low sun, rose and lavender in the air, and long shadows that are blue on the snow */
  looks: {
    gold: { fog: 0xdcc4ee, fn: 0xe2bfe6, fs: 0xffd9b0, top: 0x6f9fe8, mid: 0xc4cdf6, cloud: 0xfff0e6, csh: 0xc2b0e6, sun: [1.30, 1.04, .84], sh: [.86, .80, 1.0], D: .0120 },
    green: { fog: 0xcfd2f4, fn: 0xd2d0f0, fs: 0xffecd2, top: 0x5b9dea, mid: 0xb2d6f8, cloud: 0xffffff, csh: 0xbcc8ee, sun: [1.24, 1.08, .94], sh: [.84, .84, 1.02], D: .0100 },
    dusk: { fog: 0xdca0cc, fn: 0xecb0cc, fs: 0xffb060, top: 0x7a6ccc, mid: 0xffa8a8, sun: [1.18, .76, .60], sh: [.80, .68, .92], D: .0080, night: .4, glow: .8 },
    night: { fog: 0x3c4aa0, fn: 0x454698, fs: 0x9fc0ff, sun: [.20, .28, .58], sh: [.13, .16, .42] },
    dawn: { fog: 0xffd8dc, fn: 0xffcbe0, sun: [1.18, .88, .82], sh: [.76, .72, 1.0] }
  },
  dress(o) {
    if (o.key === 'ground8') { const g = Object.assign({}, o, { key: 'xmground', frag: o.frag + this.FLOOR, shade: `mix(${o.shade},base*vec3(.56,.60,.92),gSn)`, extra: GLINT, fPars: o.fPars + 'float gSn=0.;uniform vec3 uSim;uniform sampler2D tBend;' }); g.light = TOON(g); return g; }
    if (this.bare.test(o.key) || !o.toon) return o;
    const [lo, hi, puff] = this.lie(o.key), leaf = /^(plant|strap|palmS|bloom|fern)/.test(o.key);
    return Object.assign({}, o, {
      key: 'xm' + o.key, fPars: (o.fPars || '') + 'float gSn=0.;',
      world: (o.world || '') + `{vec3 sn=(vec4(vNormal,0.)*viewMatrix).xyz;wPos.y+=${puff.toFixed(3)}*smoothstep(${lo},${(hi + .25).toFixed(2)},sn.y);}`,
      norm: (o.norm || '') + SNOWFALL(lo, hi),
      light: o.light.replace('vec3 c=mix(dk*uShT', `dk=mix(dk,base*vec3(.56,.60,.92),gSn);vec3 c=mix(dk*uShT`).replace('outgoingLight=c', GLINT + 'outgoingLight=c')
    });
  },
  /* the ground: deep snow with soft drifts, trodden and warmer on the paths, thin over the steep rock */
  FLOOR: `{vec2 w=vWP.xz;vec3 N=normalize(vN2);float n=texture2D(tN,w*.05).g,n2=texture2D(tN,w*.21).r,e=.35;
    float path=smoothstep(.40,.60,vPath+(n2-.5)*.45);
    #define DRIFT(q) (texture2D(tN,(q)*.055).g*1.5+texture2D(tN,(q)*.17+.3).g*.42)
    #define STEPS(q) (texture2D(tN,(q)*.46).g*.34+texture2D(tN,(q)*1.05+.2).r*.15)
    vec2 g=vec2(DRIFT(w+vec2(e,0.))-DRIFT(w-vec2(e,0.)),DRIFT(w+vec2(0.,e))-DRIFT(w-vec2(0.,e)))/(2.*e),t=vec2(STEPS(w+vec2(.1,0.))-STEPS(w-vec2(.1,0.)),STEPS(w+vec2(0.,.1))-STEPS(w-vec2(0.,.1)))/.2;
    float ed=(n2-.5)*.16*smoothstep(.55,.85,N.y);gSn=smoothstep(.46,.66,N.y+ed);vec3 s=mix(${'vec3(.90,.92,.97)'},vec3(.74,.68,.78),path*(.55+.45*n2));s*=mix(.93,1.03,smoothstep(.35,.65,n));{vec4 fz=texture2D(tN,w*1.7);s*=1.+(fz.a-.5)*.10+(fz.r-.5)*.06;g+=(fz.rg-.5)*.22;} /* the nap of the felt */
    vec2 su=(w-uSim.xy)*uSim.z+.5;if(max(abs(su.x-.5),abs(su.y-.5))<.49){float h=.006;vec2 b=texture2D(tBend,su).xy;float m=length(b);s=mix(s,s*vec3(.70,.76,.95),smoothstep(.04,.5,m));g+=b*1.1; /* where someone trod the snow lies lower and bluer, until it fills again */}
    float lie=smoothstep(.62,.90,N.y); /* the drifts are drawn from above: on a steep bank they would smear into streaks */
    gN=normalize(mix(gN,N+vec3(-g.x,0.,-g.y)*mix(1.7,.6,path)*lie+vec3(-t.x,0.,-t.y)*path*.55*lie,gSn));
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*smoothstep(.30,.46,N.y+ed)),s,gSn);gK=0.;}`
  ,dressed: ['scamp', 'thief', 'slinger', 'bomber', 'brute', 'shaman', 'ogre'] // figures with a Christmas model of their own
  /* modelled pieces scattered about. h: metres tall in place of a clay one of scale 1, lod: where the lighter shapes take over, turn: which way it was modelled, alone: put down one by one, not scattered, o: how it takes light, crack: what fills a black seam */
  ,pieces: { bengala: { lod: [9, 20], o: { spec: '.45', rim: '.4' } }, snowman: { h: 2.25, lod: [8, 18] }, moita: { h: .86, lod: [7, 18], cell: 22 }, esteira: { alone: 1 }, caverna: { alone: 1, gate: 'cave', h: 10.54 }, portao: { alone: 1, gate: 'thorn', h: 10.98 }, tunel: { alone: 1, gate: 'ice', h: 9.24 }, ruina: { alone: 1, gate: 'ruin', h: 8.93 }, barraca: { alone: 1, paint: 1, h: 4.6, lod: [24, 52] }, carrossel: { alone: 1, paint: 1, h: 7.2, lod: [30, 70], deck: .17, r: .42 }, rampa: { alone: 1, paint: 1, h: 1, lod: [30, 70] }, arvore: { alone: 1, paint: 1, h: 14.8, lod: [46, 110] }, azevinho: { h: 1.5, sink: .1, lod: [6, 16], cell: 22 }, presents: { h: 1.75, turn: Math.PI, sink: .07, lod: [8, 18] }, sleigh: { h: 2.3, turn: -2.07, sink: .14, lod: [10, 22], o: { crack: 'mix(vec3(.45,.02,.02),vec3(.8,.82,.9),step(.6,vOP.y))' } } }
  ,models: ['fir', 'fir_natal', 'bengala', 'snowman', 'sleigh', 'presents', 'moita', 'azevinho', 'esteira', 'caverna', 'portao', 'tunel', 'ruina', 'barraca', 'carrossel', 'rampa', 'arvore'] // scenery made for this edition alone
  ,snowed: ['house', 'house_cone', 'house_mushroom', 'house_stump', 'rock', 'lantern', 'berry'] // scenery with a winter model of its own: its snow is painted, so none is added
  ,skins: /^hero/, // skins with a winter version, painted by tools/natal
  /* the loose ends of her scarf: berry red wool with snowflakes and fir sprigs, stitch by stitch */
  cloth() {
    const [c, g] = mkCanvas(256, 512), r = rngOf(77); g.fillStyle = '#a81a2c'; g.fillRect(0, 0, 256, 512); g.strokeStyle = g.fillStyle = '#fae8d4'; g.lineCap = 'round';
    const line = (x0, y0, x1, y1, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, flake = (y, R) => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12, X = Math.cos(a), Y = Math.sin(a) * 1.05; line(128, y, 128 + X * R, y + Y * R, 9); for (const d of [-.75, .75]) { const b = a + d; line(128 + X * R * .52, y + Y * R * .52, 128 + X * R * .52 + Math.cos(b) * R * .36, y + Y * R * .52 + Math.sin(b) * R * .36, 8); } } }, sprig = y => { line(128, y - 58, 128, y + 58, 7); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) line(128, y + 44 - k * 28, 128 + d * (44 - k * 6), y + 18 - k * 28, 9); };
    sprig(96); flake(238, 62); sprig(352); g.fillRect(0, 432, 256, 13); g.fillRect(0, 462, 256, 13);
    for (let y = 0; y < 512; y += 8) for (let x = 0; x < 256; x += 10) { const k = r(); g.strokeStyle = k < .6 ? `rgba(60,0,10,${.14 + k * .22})` : `rgba(255,190,180,${(k - .6) * .30})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 6); g.lineTo(x + 10, y); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t;
  },
  /* what she wears on top: woolly cuffs on her boots and mittens, holly on one antler, a gold bell on the other. Returns what moves them each frame */
  wear(mesh, inBone, B) {
    const wool = (rx, rz, h, n, rows) => { const l = [], R = rngOf(31); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = (i + j % 2 * .5) / n * TAU, s = h * (.92 + R() * .22), k = 1 + (j === 1 ? .10 : 0); l.push(part(G.sph(s, 9, 7), { p: [Math.cos(a) * rx * k, (j - (rows - 1) / 2) * h * 1.05, Math.sin(a) * rz * k], c: R() < .5 ? 0xf6e8dc : 0xfff4ea })); } return merge(l); };
    for (const d of [1, -1]) mesh(wool(.060, .068, .0155, 17, 3), M.toy, inBone(d > 0 ? 'legR' : 'legL', d * .094, .092, -.026), false);
    const cuffs = [0, 1].map(() => mesh(wool(.040, .040, .0135, 13, 3), M.toy, B.chest, false)), up = V(0, 1, 0);
    { const leaf = (L, w) => { const S = 9, g = new GB(), dk = rgbOf(0x2a6a34), lt = rgbOf(0x5aa24a); let p = null; for (let i = 0; i <= S; i++) { const t = i / S, sp = i % 3 === 1 ? 1.25 : i % 3 === 2 ? .82 : 1, e = w * Math.sin(Math.PI * Math.min(1, .08 + t * .92)) * sp + .0008, q = [-1, -.5, 0, .5, 1].map(k => g.v(k * e, .020 * Math.sin(t * 3) + .012 * Math.abs(k) + (Math.abs(k) === .5 ? .006 : 0), -t * L, k * .3, 1, 0, 0, 0, ...dk.map((v, m) => lerp(v, lt[m], Math.abs(k) === .5 ? .9 : .25)))); if (p) for (let j = 0; j < 4; j++) { g.q(p[j], p[j + 1], q[j + 1], q[j]); g.q(p[j], q[j], q[j + 1], p[j + 1]); } p = q; } const o = g.geo(); o.computeVertexNormals(); return o; };
      const h = inBone('head', .118, .895, -.062), l = []; for (const [a, t, L] of [[.75, .30,   .135], [2.2, .15, .120], [-.55, .35, .125]]) l.push(part(leaf(L, .040), { p: [0, 0, 0], r: [t, -a, 0], ord: 'YXZ', c: 0x2f8040 })); for (const [x, y, z] of [[.006, .020, -.012], [-.022, .022, .006], [.016, .024, .018]]) l.push(part(G.sph(.0205, 14, 10), { p: [x, y, z], c: 0xd8202c }), part(G.sph(.005, 6, 5), { p: [x - .006, y + .018, z - .006], c: 0xffc8c0 })); const m = mesh(mergePlain(l), M.toy, h, false); m.rotation.set(-.75, 0, -.35); }
    const bell = inBone('head', -.226, .925, .008), gold = 0xf2b02e, body = turned([[-.118, 0], [-.118, .040], [-.112, .047], [-.104, .043], [-.092, .034], [-.070, .029], [-.050, .025], [-.040, .016], [-.036, .001]], 24, [gold, gold]);
    mesh(mergePlain([body, part(G.tor(.0105, .0036, 6, 14), { p: [0, -.030, 0], c: gold }), part(G.tor(.030, .0032, 6, 20), { p: [0, .004, 0], r: [0, .3, 0], c: 0x8a4a2a }), part(G.sph(.0125, 10, 8), { p: [0, -.122, 0], c: 0xc07a1c }), part(G.tor(.0445, .0042, 6, 24), { p: [0, -.110, 0], r: [Math.PI / 2, 0, 0], c: 0xffd878 })]), M.gold, bell, false);
    let a = 0, v = 0, b = 0, w = 0;
    return (dt, R, L, on, wr, rate, vy) => {
      [R, L].forEach((h, i) => { const c = cuffs[i], p = wr ? wr[i] : h.pos, f = wr ? wr[i + 2] : h.f; c.position.copy(p).addScaledVector(f, wr ? .004 : -.004); c.quaternion.setFromUnitVectors(up, f); });
      const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n; i++) { v += (-120 * a - 4.5 * v + clamp(rate, -6, 6) * 9 + rnd(-1, 1)) * h; a += v * h; w += (-120 * b - 4.5 * w + clamp(vy, -9, 9) * 5) * h; b += w * h; } bell.rotation.set(clamp(b, -.9, .9) - B.head.rotation.x, 0, clamp(a, -.9, .9) - B.head.rotation.z);
    };
  },
  /* what grows here in winter: no flowers or water plants, and firs where the palms stood */
  gone: /^(clover|daisy|hibis|flower|lily|fluff|strap|brom|fern$|broad|vine|reed)/,
  /* the way to the factory's door stays clear: she stands there on the first screen */
  atDoor(x, z) { const K = XMAS.fort && XMAS.fort.keep; if (!K) return false; const u = x * K[0] + z * K[1]; return u > 5 && u < 21 && Math.abs(x * K[1] - z * K[0]) < 3.6; },
  pine(it) { const k = Math.abs(Math.sin(it.x * 12.9 + it.z * 78.2) * 43758.5) % 1; if (k < .5) { it.sx *= .86; it.sz *= .86; } return (it.n = k < .5 ? 'firC' : k < .78 ? 'fir' : 'firB'); }, // firC: the modelled one
  place(name, it) { if (name === 'fir') return this.pine(it); if (/^(plants|pebble|toad|shroomS|berry)/.test(name) && this.atDoor(it.x, it.z)) return null;
    if (name === 'palm' || name === 'palmS' || (name === 'leafy' && Math.sin(it.x * 7.7 + it.z * 3.1) > -.1)) { const s = name === 'palmS' ? it.sy * 5.4 : it.sy * .95; it.sx = it.sz = s * .92; it.sy = s; it.c = undefined; it.y += .08; return this.pine(it); }
    return this.gone.test(name) ? null : name;
  },
  /* a fir, one metre tall, after tools/refs/s_fir.png: tiers of plump felt boughs, thick snow lying on each and hanging over in soft drops, a bare trunk.
     n: tiers, L: lobes of the lowest tier, m: slices per lobe, rg: rings of the round edge, r0: width at the foot, wild: how far tiers and lobes differ. uv.x: 1 at the lip of the snow, 0 at its top, -1 where there is none */
  bough({ n, L, m, rg, r0 = .35, seed = 1, wild = 1, fat = 1, foot = .17, drape = 0 }) {
    let tiers; const g = new GB(), R = rngOf(seed), dk = rgbOf(0x2f7350), lt = rgbOf(0x7fc06a), bk = rgbOf(0x80543a), sn = [.90, .92, .98], sh = [.66, .70, .90];
    { let p = null; const K = m > 2 ? 10 : 6; for (const [y, r] of [[-.08, .072], [.03, .052], [.24, .040]]) { const q = []; for (let i = 0; i < K; i++) { const a = i / K * TAU, w = m > 2 && i % 2 ? .90 : 1; q.push(g.v(Math.cos(a) * r * w, y, Math.sin(a) * r * w, 0, 1, 0, -1, 0, ...bk.map(c => c * (w < 1 ? .7 : 1)))); } if (p) for (let i = 0; i < K; i++) g.q(p[i], q[i], q[(i + 1) % K], p[(i + 1) % K]); p = q; } }
    /* one skirt: rings from the top, over the round edge and in below. at(lobe, w) gives the edge there: how far out, how low, how thick */
    const skirt = (N, top, at, cx, cz, arc, tone, end) => {
      const A = N * m, rows = [], ph = R() * TAU, lob = Array.from({ length: N }, () => [1 + (R() - .5) * .26 * wild, R(), (R() - .5) * .5 * wild]);
      for (let i = 0; i < A; i++) { const k = i / m | 0, f = (1 - Math.cos((i % m) / m * Math.PI)) / 2, nx = lob[(k + 1) % N], me = lob[k], a0 = (k + me[2] * .5) / N * TAU, a1 = (k + 1 + nx[2] * .5) / N * TAU, a = lerp(a0, a1, f) + ph, w = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), s = w > 0 ? me[0] : (me[0] + lob[(k + N - 1) % N][0]) / 2, E = at(s, w, me[1]), c = Math.cos(a), z = Math.sin(a), col = [];
        for (const u of top.u) { const r = lerp(top.r, E.r, u), y = lerp(top.y, E.y, Math.pow(u, 1.45)) + E.t * u; col.push([r, y, 0, w, 0]); }
        for (let j = 0; j <= rg; j++) { const t = lerp(arc[0], arc[1], j / rg); col.push([E.r + Math.cos(t) * E.t, E.y + Math.sin(t) * E.t, j / rg, w, 1]); }
        if (end) col.push([end.r, end.y, 1, 0, 2]);
        rows.push(col.map(([r, y, e, w1, z1], j) => g.v(cx + c * r, y, cz + z * r, 0, 1, 0, ...tone(e, w1, z1, j / (col.length - 1)))));
      }
      for (let i = 0; i < A; i++) { const p = rows[i], q = rows[(i + 1) % A]; for (let j = 0; j + 1 < p.length; j++) g.q(p[j], q[j], q[j + 1], p[j + 1]); }
    };
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), f = 1 - t, rr = r0 * (.24 + .76 * Math.pow(f, .92)) * (1 + (R() - .5) * .16 * wild), y0 = lerp(foot, .80, Math.pow(t, .94)), last = k === n - 1, y1 = last ? 1 : drape ? y0 + (.80 - foot) / (n - 1) * 1.45 : Math.min(.97, y0 + .86 / n + .12 + .05 * f), T0 = (.030 + .030 * f) * fat * (n > 6 ? .72 : 1), N = Math.max(5, Math.round(lerp(L, L * .55, t))), q = .022 * wild * (.4 + f), cx = (R() - .5) * q, cz = (R() - .5) * q;
      const green = c => (e, w, z) => { const b = z === 2 ? .30 : (.62 + .38 * w) * (1 - .6 * Math.max(0, e - .55)); return [-1, w, ...dk.map((v, i) => lerp(v, lt[i], z ? .15 + .85 * w * (1 - e * .8) : .2) * b * c)]; };
      skirt(N, { u: rg > 2 ? [.55, .8] : [.6], r: .02, y: y1 - .04 }, (s, w) => ({ t: T0 * (.45 + .55 * w), r: rr * s * (.78 + .22 * w) - T0 * .8, y: y0 - .022 * w * s + T0 * (1 - .35 * w) }), cx, cz, [.7, -2.1], green(.92 + R() * .2), { r: rr * .35, y: y0 + .03 });
      /* a second row of boughs hanging below the first: green enough for baubles and bows */
      if (drape) { const d = drape * (k ? .78 + .22 * f : .62), r1 = rr * (k ? 1.05 : 1.0); (tiers ||= []).push({ y: y0, d, r: rr, T: T0 }); skirt(N, { u: [.6, .85], r: rr * .3, y: y0 + T0 }, (s, w) => ({ t: T0 * (.5 + .5 * w), r: r1 * s * (.84 + .16 * w) - T0 * .8, y: y0 - d - .018 * w * s }), cx, cz, [.9, -2.1], green(.80 + R() * .16), { r: rr * .3, y: y0 - d + .03 }); }
      /* its snow: other lobes than the boughs below it, now short, now hanging over the edge */
      const T1 = T0 * .86; skirt(N, { u: rg > 2 ? last ? [0, .10, .30, .75] : [.2, .5, .8] : m > 2 ? [0, .5] : [0, .6], r: last ? .004 : .02, y: y1 + (last ? .012 : 0) }, (s, w, h) => ({ t: T1 * (.50 + .50 * w), r: rr * s * (.82 + .15 * w) - T1 * .62, y: y0 + T0 * 1.75 - (.010 + .044 * h * h) * w + .008 * (1 - w) }), cx, cz, [1.1, -1.9], (e, w, z, v) => [z ? .55 + .45 * e : v * .8, w, ...sn.map((c, i) => lerp(sh[i], c, z === 2 ? 0 : (z ? 1 - .45 * e : 1) * (.62 + .38 * w)))], { r: rr * .55, y: y0 + T0 * 1.6 });
    }
    const o = g.geo(); o.computeVertexNormals(); if (tiers) o.userData.tiers = tiers; return o;
  },
  /* how far out a tree reaches at an angle and a height: where its bulbs and baubles hang */
  reach(geo) { const N = 64, H = 80, o = Array(N * H).fill(0), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z), u = Math.round((Math.atan2(z, x) / TAU + 1) * N) % N, v = clamp(Math.round(a.getY(i) * H), 0, H - 1); for (const du of [0, 1, N - 1]) for (const dv of [-1, 0, 1]) { const q = (u + du) % N + clamp(v + dv, 0, H - 1) * N; o[q] = Math.max(o[q], r); } } return (a, y) => o[Math.round(((a / TAU) % 1 + 1) * N) % N + clamp(Math.round(y * H), 0, H - 1) * N]; },
  geos() { // fir: tall and slim. firB: short, broad and shaggy. fir0: the great one of each village, which wears the bulbs
    const A = { n: 5, L: 8, seed: 808, wild: 1.5 }, B = { n: 4, L: 7, seed: 4114, r0: .43, wild: 2, fat: 1.25 }, far = q => [{ m: 7, rg: 5 }, { m: 4, rg: 3 }, { m: 2, rg: 1 }].map(l => this.bough({ ...q, ...l }));
    GEO.fir = far(A); GEO.firB = far(B); GEO.fir0 = this.bough({ n: 7, L: 13, m: 8, rg: 5, seed: 77, wild: .8 });
    this.firAt = this.reach(GEO.fir0);
  },
  materials(toon) {
    /* lights keep hold of their own switch: uLit, 0 to 1 */
    toonOf = (p, o) => { const m = toon(p, o); m.uniformsLit = o.uniforms.uLit; return m; };
    /* the modelled factory carries its own painted snow: whiter here, and what is painted bright yellow is a lit window or a bulb */
    if (PROP.factory) M.factory = toonOf({ map: PROP.factory.map }, { key: 'xmfactory', felt: ['2.6', '.22', '1.'], uniforms: { uLit: { value: 1 } }, fPars: 'uniform float uLit;', frag: '{vec3 t=diffuseColor.rgb;float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b)),sn=smoothstep(.30,.12,(hi-lo)/max(hi,.02))*smoothstep(.45,.70,lo),w=smoothstep(.44,.60,t.g/max(t.r,.02))*smoothstep(.34,.16,t.b/max(t.r,.02))*smoothstep(.34,.60,t.r);diffuseColor.rgb=mix(t*1.22,vec3(.93,.95,1.02)*mix(.80,1.06,smoothstep(.5,.9,lo)),sn*.85);totalEmissiveRadiance+=t*vec3(1.1,.72,.35)*w*uLit*(.22+uNight*1.25);}', shade: 'base*vec3(.62,.56,.84)+lum*vec3(.02,.02,.05)', wrap: '.45', warm: '.24', rim: '.34', spec: '.10' });
    M.fort = toon({ vertexColors: true }, { key: 'xfort2', fPars: 'uniform vec3 uPlayer;', frag: `if(${DITHER}>min(smoothstep(.7,2.0,length(vWP-cameraPosition)),${CLEAR}))discard;`, felt: ['2.6', '.35', '1.'], shade: 'base*vec3(.60,.56,.86)', warm: '.24', rim: '.34', wrap: '.4' });
    M.cane = toon({ vertexColors: true }, { key: 'xmcane2', fPars: 'uniform vec3 uPlayer;', frag: `if(${DITHER}>min(smoothstep(.7,2.0,length(vWP-cameraPosition)),${CLEAR}))discard;`, shade: 'base*vec3(.62,.60,.88)', warm: '.2', rim: '.4', spec: '.8' });
    M.candy = toon({ vertexColors: true }, { key: 'xmcandy2', fPars: 'uniform vec3 uPlayer;', shade: 'base*vec3(.62,.60,.88)', warm: '.2', rim: '.4', spec: '.8', frag: `if(${DITHER}>min(smoothstep(.7,2.0,length(vWP-cameraPosition)),${CLEAR}))discard;{float q=vColor.r*10.,w=fwidth(q)*.7+.004,f=fract(q),k=smoothstep(-w,w,.21-abs(f-.25)),l=smoothstep(-w,w,.035-abs(f-.72));diffuseColor.rgb=mix(vec3(1.,.92,.85),${lin('#d8242f')},max(k,l));}` });
    M.rime = toon({ vertexColors: true }, { key: 'xmrime', shade: 'base*vec3(.42,.58,1.0)', warm: '.04', wrap: '.45', rim: '.75', spec: '1.1', extra: 'c+=vec3(.10,.28,.80)*(.10+.40*uNight);' });
    M.ice = toon({ vertexColors: true }, { key: 'xmice', shade: 'base*vec3(.60,.72,1.05)', warm: '.05', wrap: '.7', rim: '.9', spec: '.9', extra: 'c+=vec3(.25,.45,.95)*(.18+.35*uNight);' });
    M.gold = toon({ vertexColors: true }, { key: 'xmgold', shade: 'base*vec3(.62,.40,.34)', warm: '.40', rim: '.55', spec: '1.1', extra: 'c+=vec3(1.,.82,.42)*pow(clamp(1.-abs(dot(vd,wn)-.62)*2.4,0.,1.),3.)*.35*(1.-.6*uNight);' });
    /* a modelled piece of the village: its painted snow is whitened, the rest brightened a little. M.model[name] = [near, far] */
    M.model = {}; for (const [n, { o = {} }] of Object.entries(this.pieces)) M.model[n] = [PROP[n].map, PROP[n].low || PROP[n].map].map(map => toon({ map }, Object.assign({ key: 'xmmodel_' + n, felt: ['2.6', '.16', '1.'], fPars: 'uniform vec3 uPlayer;',
      frag: `if(${DITHER}>min(smoothstep(.7,2.0,length(vWP-cameraPosition)),${CLEAR}))discard;{vec3 t=diffuseColor.rgb;${o.crack ? `t=mix(${o.crack},t,smoothstep(.010,.045,max(t.r,max(t.g,t.b))));` : ''}float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b)),sn=smoothstep(.34,.18,(hi-lo)/max(hi,.02))*smoothstep(.30,.50,lo);diffuseColor.rgb=mix(t*1.25,vec3(.93,.95,1.02)*mix(.76,1.05,smoothstep(.40,.80,lo)),sn);${o.glow || ''}}`,
      shade: 'base*vec3(.62,.60,.88)', wrap: '.45', warm: '.2', rim: '.34', spec: '.10' }, o)));
    /* sculpted pieces whose snow is painted, see tools/natal/bake.py. The lantern's windows shine after dark.
       The nap of the felt is as fine on a gate as on a lantern, the painted snow takes the white of the ground, and the ground's snow lies a little way up the foot */
    const painted = (k, glow = '', extra = '', more) => [PROP[k].map, PROP[k].low].map(map => toon({ map }, { key: 'xmpaint_' + k, felt: ['(1.15*vSc)', '.55', '1.'], fPars: 'uniform vec3 uPlayer;', frag: `if(${DITHER}>min(smoothstep(.6,2.4,length(vWP-cameraPosition)),${CLEAR}))discard;vec3 tx=diffuseColor.rgb;${glow}{float hi=max(tx.r,max(tx.g,tx.b)),lo=min(tx.r,min(tx.g,tx.b)),sn=smoothstep(.40,.22,(hi-lo)/max(hi,.02))*smoothstep(.34,.52,lo);float fn=texture2D(tN,vWP.xz*.31).g,ft=smoothstep(.62,.12,vOP.y*vSc*${(more && more.foot) || '1.'}+(fn-.5)*.7);diffuseColor.rgb=mix(mix(tx*1.12,vec3(.90,.92,.97)*mix(.80,1.03,smoothstep(.40,.80,lo)),sn),vec3(.90,.92,.97)*mix(.93,1.03,fn),ft);}`, shade: 'base*vec3(.62,.58,.84)+lum*vec3(.02,.02,.05)', wrap: '.45', warm: '.22', rim: '.34', spec: '.08', ...(extra && { extra }), ...more }));
    [M.propLamp, M.propLampFar] = painted('lantern', 'float lit=smoothstep(.62,.80,tx.r)*smoothstep(.42,.56,tx.g)*smoothstep(.36,.22,tx.b);', 'c=mix(c+lit*vec3(.42,.26,.06),vec3(1.55,1.02,.36),lit*uNight);c+=base*vec3(1.1,.5,.12)*uNight*.35;');
    [M.propStumpHouse, M.propStumpHouseFar] = painted('house_stump', 'float lit=smoothstep(.80,.95,tx.r)*smoothstep(.14,.24,tx.g)*smoothstep(.34,.20,tx.b)*smoothstep(.10,.16,tx.g-tx.b);', 'c+=lit*tx*vec3(1.,.55,.25)*(.45+uNight*.9);'); [M.propRock, M.propRockFar] = painted('rock');
    /* the houses of the village: what is painted window yellow is lit from inside, more so after dark */
    for (const [m, k] of [['House', 'house'], ['ConeHouse', 'house_cone'], ['MushHouse', 'house_mushroom']]) [M['prop' + m], M['prop' + m + 'Far']] = painted(k, 'float lit=smoothstep(.62,.80,tx.r)*smoothstep(.42,.56,tx.g)*smoothstep(.36,.22,tx.b);', 'c+=lit*tx*vec3(1.25,.70,.20)*(.25+uNight*1.6);');
    for (const [n, p] of Object.entries(this.pieces)) if (p.gate || p.paint) M.model[n] = painted(n, 'float lit=smoothstep(.75,.95,tx.r)*smoothstep(.12,.24,tx.g)*smoothstep(.22,.10,tx.b);', 'c+=lit*tx*vec3(1.1,.65,.25)*(.5+uNight*.9);');
    /* the great tree: its lamps shine by their colour, and by night they warm the snow and the boughs round them */
    { const uLit = XMAS.greatLit = { value: 1 }; M.model.arvore = painted('arvore', 'float h1=max(tx.r,max(tx.g,tx.b)),l1=min(tx.r,min(tx.g,tx.b)),s1=(h1-l1)/max(h1,.02),sw=smoothstep(.58,.46,s1)*smoothstep(.15,.27,l1)*smoothstep(.10,.16,vOP.y),ol=smoothstep(.45,.62,(tx.g-tx.b)/max(tx.g,.02))*smoothstep(.95,.75,(tx.r-tx.g)/max(tx.g,.02))*smoothstep(.46,.30,h1)*(1.-sw);tx=mix(tx,vec3(.91,.93,.98)*mix(.70,1.04,smoothstep(.20,.36,l1)),sw);tx=mix(tx,tx.g*vec3(.50,1.22,.44),ol);float lit=smoothstep(.45,.75,s1)*smoothstep(.45,.8,h1)*(1.-ol);', 'c+=(tx*vec3(1.,.88,.72)*.26+lit*tx*.55)*uNight*uLit+tx*vec3(1.,.86,.6)*smoothstep(.885,.905,vOP.y)*(1.-sw)*uLit*(.22+.85*uNight);', { uniforms: { uLit }, fPars: 'uniform vec3 uPlayer;uniform float uLit;' }); }
    /* the berry bush brings its own snow, so it is painted like the other pieces of this edition. Its fruit is the fruit of its picture, which turns to leaf once eaten; the loose berries of the summer bush are put away in js/vale.js */
    { const look = e => `float rd=${e}*smoothstep(.31,.21,tx.g/max(tx.r,.02))*smoothstep(.37,.25,tx.b/max(tx.r,.02))*smoothstep(.10,.22,tx.r),lm=dot(tx,vec3(.3,.5,.2));tx=mix(tx,tx.r*vec3(.26,.62,.24),rd);tx=clamp(lm+(tx-lm)*1.75,0.,1.);float gm=smoothstep(.03,.16,(tx.g-max(tx.r,tx.b))/max(tx.g,.02));tx=mix(tx*1.1,tx*vec3(.82,1.35,.82),gm);`, B = [painted('berry', look('0.'), '', { foot: '3.6' }), painted('berry', look('1.'), '', { foot: '3.6', key: 'xmpaint_berryB' })], plants = M.plants; M.plants = (far, P, bare) => P === PROP.berry ? B[bare ? 1 : 0][far ? 1 : 0] : plants(far, P, bare); }
    [M.propFir, M.propFirFar, M.propFirNatal] = [PROP.fir.map, PROP.fir.low, PROP.fir_natal.map].map(map => toon({ map }, { key: 'xmfirp2', vary: VARIES.fir, felt: ['3.4', '.40', '1.'], fPars: 'uniform vec3 uPlayer;', world: SWAYFIR,
      frag: `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;{vec3 t=diffuseColor.rgb;float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b)),sn=smoothstep(.40,.22,(hi-lo)/max(hi,.02))*smoothstep(.22,.42,lo),g=smoothstep(.02,.14,(t.g-t.r)/max(t.g,.02));diffuseColor.rgb=mix(mix(t*1.25,t*vec3(1.30,2.0,2.1),g),vec3(.92,.94,1.)*mix(.72,1.04,smoothstep(.35,.75,lo)),sn);}`,
      shade: 'base*vec3(.58,.64,.90)+lum*vec3(.02,.03,.08)', wrap: '.45', warm: '.20', rim: '.34', spec: '.06' }));
    M.fir = toon({ vertexColors: true }, { key: 'xmfir3', vary: VARIES.fir, felt: ['3.4', '.60', '1.'], fPars: 'uniform vec3 uPlayer;varying float vE;', vPars: 'varying float vE;', vert: 'vE=uv.x;', world: SWAYFIR,
      /* no two carry the same snow: where little fell its lip draws back from the tips and the green comes through; and a dusting on boughs that look up */
      frag: `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;{float n=texture2D(tN,vOP.xz*1.7+vOP.y*.9+vVr.xy).g,lim=mix(.62,1.6,smoothstep(.0,.45,vVr.y))+(n-.5)*.5,s=step(-.5,vE)*smoothstep(.05,-.05,vE-lim);float gr=step(-.5,vE)*(1.-s);diffuseColor.rgb=mix(diffuseColor.rgb,${lin('#5fa95c')}*(.55+.45*n),gr);gSw=max(s,0.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.98),gSw*(1.-s));}`.replace('{float n=', '{float gSw=0.;float n='),
      shade: 'base*vec3(.58,.64,.90)+lum*vec3(.02,.03,.08)', wrap: '.45', warm: '.20', rim: '.34', spec: '.06' });
  },
  scatter(scatter) { for (const k of ['fir', 'firB']) scatter(k, GEO[k][0], M.fir, { cast: 1, depth: M.depth.fir, mid: GEO[k][1], lo: GEO[k][2], sw: 15, sw2: 34, cell: 14 }); scatter('firC', PROP.fir.near, M.propFir, { cast: 1, depth: M.depth.fir, mid: PROP.fir.mid, lo: PROP.fir.far, loMat: M.propFirFar, sw: 12, sw2: 30, cell: 14 }); for (const [n, { lod, cell = 14 }] of Object.entries(this.pieces).filter(q => !q[1].alone)) scatter(n, PROP[n].near, M.model[n][0], { cast: 1, mid: PROP[n].mid, lo: PROP[n].far, loMat: M.model[n][1], sw: lod[0], sw2: lod[1], cell }); },
  /* the frozen lake: clear blue ice with pale cracks deep in it, and snow blown over it in patches. Under the falls the water stays open */
  ICE: `{float fd=distance(p,uFall[0].xy),op=smoothstep(8.2,7.2,fd+(a.g-.5)*0.+(texture2D(tN,p*.12).g-.5)*2.4);vec4 l1=lobes(vec3(p*.30,1.)),l2=lobes(vec3(p*.95,4.)+l1.x);float n1=texture2D(tN,p*.045).g,n3=texture2D(tN,p*.31).r,sn=smoothstep(.47,.60,n1*.8+n3*.2+smoothstep(.55,.0,dd)*.25);
      vec3 ic=mix(vec3(.50,.76,.90),vec3(.30,.58,.80),smoothstep(.2,2.4,dd));ic=mix(ic,vec3(.86,.96,1.),(1.-l1.w)*.75+(1.-l2.w)*.22);ic+=.10*(n3-.5);ic*=mix(vec3(1.),uSunCol,.65)*mix(vec3(1.),uShT,uNight*.6);
      ic=mix(ic,mir,clamp(fr*.9+.10,0.,.55));{vec3 G=reflect(V,normalize(vec3((n3-.5)*.12,1.,(n1-.5)*.12)));float g=max(dot(G,uSunDir),0.);ic+=uFogSun*uSunCol*(pow(g,60.)*.35+pow(g,400.)*.9);}
      vec3 so=mix(vec3(.56,.60,.92)*uShT,vec3(.90,.92,.97)*uSunCol,.62+.3*(n3-.5));ic=mix(ic,so*mix(1.,.55,0.),sn*.9);ic=mix(ic,vec3(.95,.98,1.)*mix(vec3(1.),uSunCol,.5),smoothstep(.9,.0,abs(fd-7.8+(texture2D(tN,p*.12).g-.5)*2.4))*.5*(1.-uNight*.6));c=mix(ic,c,op);}
      `
  ,/* ---------- what she blows: snowballs, frostbite and icicles ---------- */
  say: t => t.replace(/Icicle darts/g, 'icicles').replace(/(Frostbite|Snowball) darts/g, (m, k) => (k === 'Frostbite' ? 'Frostbite snowballs' : 'snowballs')).replace(/darts/g, 'snowballs').replace(/Darts/g, 'Snowballs').replace(/dart/g, 'snowball').replace(/quiver/g, 'basket').replace(/thorn is poisoned/g, 'snowball carries frostbite').replace(/leaf/g, 'leaf'),
  gifts(list) {
    const N = { thorn: 'Packed snow', quiver: 'Deep basket', legs: 'Warm boots', leech: 'Hot honey', pierce: 'Icicle point', gland: 'Frostbite', boom: 'Ice burst', leaf: 'Little parcel', float: 'Snowflake' };
    for (const g of list) { g.n = N[g.id] || g.n; if (g.once) g.once = g.id === 'leaf' ? '6 frostbite snowballs and 6 icicles' : g.once; else for (const l of g.lv) for (const i of [0, 1]) l[i] = this.say(l[i]).replace('The wood turns to iron', 'The snow packs to ice').replace('chance to burst', 'chance to burst into ice').replace(/goblins burst/, 'goblins burst into ice'); }
  },
  ammo(D) {
    const lump = (R, col, e, n, seed) => { const r = rngOf(seed), l = [part(G.sph(R, 16, 12), { c: col, e })]; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y); l.push(part(G.sph(R * (.26 + r() * .16), 8, 6), { p: [Math.cos(a) * q * R * .84, y * R * .84, Math.sin(a) * q * R * .84], c: col, e })); } return l; }, spike = (p, d, L, w, c, e) => { const g = G.cone(w, L, 5).translate(0, L / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize())); return part(g, { p, c, e }); };
    D.thorn = merge(lump(.056, 0xf4f7ff, 0, 11, 1)); D.frog = merge([...lump(.050, 0x9fe8ff, 0, 9, 2), ...Array.from({ length: 12 }, (_, i) => { const y = 1 - 2 * (i + .5) / 12, a = i * 2.4, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q]; return spike(d.map(v => v * .045), d, .045, .011, 0x7fe9ff, .75); })]);
    D.fire = merge([[0, 0, .030, .30], [.030, .012, .022, .20], [-.026, .018, .020, .18], [.004, -.030, .020, .16]].map(([x, y, w, L]) => spike([x, y, .06], [x * .4, y * .4, -1], L, w, 0x86a8ff, .55)).concat([part(G.tor(.034, .012, 6, 14), { p: [0, 0, .035], c: 0xb41c32 })]));
    { const r = rngOf(5), l = [part(G.sph(.10, 14, 8), { s: [1, 1, .34], c: 0xffffff })]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * .4, d = .085 + r() * .035; l.push(part(G.sph(.030 + r() * .022, 8, 6), { p: [Math.cos(a) * d, Math.sin(a) * d, 0], s: [1, 1, .45], c: 0xffffff })); } D.splat = merge(l); }
  },
  bursts: [],
  splat(p, kind) { const c = kind === 'thorn' ? 0xffffff : KIND[kind].c; for (let i = 0; i < 9; i++) FX.emit(p.x, p.y, p.z, rnd(-2.4, 2.4), rnd(.4, 3), rnd(-2.4, 2.4), i % 3 ? 0xffffff : c, rnd(.06, .13), rnd(.3, .6), { g: 9, drag: 1.2 }); FX.puff(p, 0xffffff, 3, .8); Snd.at('snow', p); },
  chill(g) { const p = g.bodyAt(V()); for (let i = 0; i < 4; i++) FX.emit(p.x + rnd(-.4, .4) * g.size, p.y + rnd(-.2, .5) * g.size, p.z + rnd(-.4, .4) * g.size, rnd(-.3, .3), rnd(.1, .7), rnd(-.3, .3), i % 2 ? 0xffffff : 0x8fe9ff, rnd(.05, .10), rnd(.5, 1), { sh: 2, k: 1.5 }); },
  /* frost creeps over a bitten goblin: the skin turns blue and whitens where it faces the sky */
  FROST: `if(uFrost>.01){float fl=dot(t,vec3(.3,.6,.1)),up=(vec4(normalize(vNormal),0.)*viewMatrix).y,fn=texture2D(tN,vWP.xz*.55).g;t=mix(t,vec3(.24,.56,.96)*(.30+1.5*fl),uFrost*.80);t=mix(t,vec3(.88,.96,1.),uFrost*smoothstep(.25,.75,up+(fn-.5)*.9)*.85);}`,
  /* leaves, dust and earth that fly up are snow here */
  tint: c => (c === 0xd9a08c || c === 0xf0cfa8 || c === 0x7fd35c || c === 0xf3cb8e || c === 0x8fe08a || c === 0xe8bd92 || c === 0x6b4a2c || c === 0x8a6a4a ? 0xf2f5ff : c),
  sound(S, o, name, k, f, rnd) {
    switch (name) {
      case 'snow': S.hiss(o, 'lowpass', 1800, 300, .7, .12, 1.1); S.hiss(o, 'bandpass', 700, 260, 1, .08, .8); return true;
/* it grows with a rising crackle, gives two dry snaps, and falls as glass */
      case 'ice': S.hiss(o, 'bandpass', 900, 5200, 1.1, .16, .9); S.tone(o, 'sine', 150, 52, .22, .85); for (let i = 0; i < 6; i++) S.tone(o, 'triangle', 900 + i * 420 + rnd(-90, 90), 1100 + i * 480, .10, .16, .012 + i * .020); return true;
      case 'crack': for (const d of [0, .055]) { S.hiss(o, 'highpass', 3600, 1500, .8, .035, 1.2, d); S.tone(o, 'square', rnd(420, 620), 190, .03, .14, d); } return true;
      case 'shards': S.hiss(o, 'highpass', 6200, 3000, .6, .22, .7); for (let i = 0; i < 11; i++) S.tone(o, 'sine', rnd(2300, 5200), rnd(2100, 4600), rnd(.08, .30), .15, .01 + i * i * .0045 + rnd(0, .02)); return true;
      case 'step': S.hiss(o, 'bandpass', rnd(1500, 2300), 800, 1.4, .10, .16 + k * .07); S.hiss(o, 'lowpass', 500, 200, 1, .07, .3); return true;
      case 'heart': S.tone(o, 'sine', 74, 44, .16, .8); S.tone(o, 'sine', 62, 38, .20, .6, .20); return true;
      case 'bell': for (const [q, g, d] of [[1, .5, 1.8], [2.0, .3, 1.2], [2.98, .2, .8], [4.2, .1, .5]]) S.tone(o, 'sine', 523 * q, 521 * q, d, g); return true;
      case 'jingle': for (let i = 0; i < 4; i++) S.tone(o, 'sine', rnd(3100, 4600), rnd(3000, 4400), .10, .10, i * .05); return true;
    }
    return false;
  },
  step(dt) {
    this.siege(dt); this.folk(dt);
this.thaw(dt);
  }
} : null;
let toonOf = null;
/* tiny crystals that catch the sun as the eye moves */
const GLINT = `{vec3 gp=vWP*22.;vec3 gi=floor(gp);float gh=fract(sin(dot(gi,vec3(12.99,78.23,37.72)))*43758.5),gd=distance(vWP,cameraPosition);float gt=smoothstep(.975,1.,gh)*smoothstep(.45,.1,length(fract(gp)-.5))*pow(.5+.5*sin(gh*900.+dot(vd,vec3(31.,17.,23.))*3.),6.)*smoothstep(16.,4.,gd);c+=gSn*gt*mix(vec3(.5,.6,1.),uSunCol,band)*1.3;}`;
const SNOWFALL = (lo, hi) => `{vec3 sw=inverseTransformDirection(normal,viewMatrix);float sn=texture2D(tN,vWP.xz*.34+vWP.y*.21).g,s2=texture2D(tN,vWP.zx*1.3+vWP.y*.6).r,k=sw.y+(sn-.5)*.55+(s2-.5)*.18;
  diffuseColor.rgb*=1.-.34*smoothstep(${(lo - .30).toFixed(2)},${lo.toFixed(2)},k);/* the lip of the snow throws a little shade on what is under it */
  gSn=smoothstep(${lo.toFixed(2)},${((lo + hi) / 2).toFixed(2)},k);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.92,.97),gSn);totalEmissiveRadiance*=1.-gSn;
  normal=normalize(mix(normal,normalize(normal+(viewMatrix*vec4(0.,.55,0.,0.)).xyz),gSn));}`;
