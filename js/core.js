'use strict';
/* Small maths helpers, seeded random numbers and noise. Everything else builds on these. */
const T = THREE;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sat = v => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngOf(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
class Noise2 {
  constructor(r) {
    const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }
  g(h, x, y) { const a = h * 0.0245436926; return Math.cos(a) * x + Math.sin(a) * y; }
  n(x, y) {
    const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, p = this.p;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p[X & 255] + (Y & 255), b = p[(X + 1) & 255] + (Y & 255);
    return 1.45 * lerp(lerp(this.g(p[a & 511], fx, fy), this.g(p[b & 511], fx - 1, fy), u),
      lerp(this.g(p[(a + 1) & 511], fx, fy - 1), this.g(p[(b + 1) & 511], fx - 1, fy - 1), u), v);
  }
  fbm(x, y, o = 3) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * this.n(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; }
}
/* One viewer's settings and best run. Storage can be missing, so every call is guarded. */
const store = {
  get(k, d) { try { const v = localStorage.getItem((window.NATAL ? 'sarabatana.natal.' : 'sarabatana.') + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem((window.NATAL ? 'sarabatana.natal.' : 'sarabatana.') + k, JSON.stringify(v)); } catch (e) { /* not stored */ } }
};
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches; // the machine: a phone or a tablet
/* Phones have little memory for pictures, and when it runs out Safari draws them black. So on a phone or tablet every picture is made
   smaller, together with its own shrunken copies (the graphics chip is not asked to make them), sent off at once, and let go here.
   cap: the longest side on a phone, twice that on a tablet */
const SLIMMED = [], HAND = Math.min(screen.width, screen.height) < 600;
function slim(t, cap) {
  if (!XMAS || !COARSE || !renderer) return t; const im = t.image, w0 = im.width, h0 = im.height;
  const send = () => {
    const k = Math.min(1, cap * (HAND ? 1 : 2) / Math.max(w0, h0)), L = []; let from = im, fw = w0, fh = h0, w = Math.round(w0 * k), h = Math.round(h0 * k);
    const step = (a, b) => { const c = document.createElement('canvas'), x = (c.width = a, c.height = b, c.getContext('2d')); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, fw, fh, 0, 0, a, b); from = c; fw = a; fh = b; return c; }, spare = [];
    while (fw > w * 2) spare.push(step(Math.max(w, fw >> 1), Math.max(h, fh >> 1))); L.push(step(w, h)); while (w > 1 || h > 1) L.push(step(w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)));
    t.image = L[0]; t.mipmaps = L; t.generateMipmaps = false; t.needsUpdate = true; renderer.initTexture(t);
    t.mipmaps = []; t.image = { width: L[0].width, height: L[0].height }; for (const c of L.concat(spare)) c.width = c.height = 0;
  };
  send(); SLIMMED.push(send); return t;
}
let TOUCH = COARSE; // the hands: thumbs on the glass, or a keyboard with a mouse or trackpad. A tablet can have both, see setInput
const KIND_COL = window.NATAL ? { thorn: 0xffffff, frog: 0x6fe6ff, fire: 0x7f9cff } : { thorn: 0xfff0cc, frog: 0x3dffa0, fire: 0xff9a2e };
