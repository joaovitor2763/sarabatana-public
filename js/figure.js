'use strict';
/* Figures: characters with a skeleton and a painted skin. They are made by tools/blender/rig.py from the models in tools/models3d.
   Every bone rests with its axes along the world's, so turning a bone turns the limb about its joint. */

const FIG = {}, FIGURES = ['hero', 'hero_aim', 'scamp', 'slinger', 'thief', 'bomber', 'brute', 'shaman', 'ogre', ...(XMAS ? ['krampus', 'breu', 'papai_noel', 'capivara'] : [])];
/* the same skin with fewer triangles, for a figure some steps away: the triangles are picked by shape beforehand (tools/proposals/goblin_light/lighter.py), over the same points; pairs in m close the seams */
function lighter(g, I, m) {
  const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, k === 'uv' || k === 'normal' ? g.attributes[k] : g.attributes[k].clone());
  for (const k of ['position', 'skinIndex', 'skinWeight']) { const A = o.attributes[k], B = g.attributes[k], s = A.itemSize; for (let i = 0; i < m.length; i += 2) for (let j = 0; j < s; j++) A.array[m[i] * s + j] = B.array[m[i + 1] * s + j]; }
  o.setIndex(new T.BufferAttribute(I, 1)); return o;
}
async function loadFigures(names) {
  const bin = (s, C) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new C(a.buffer); };
  const held = a => { const g = new T.BufferGeometry(), c = new T.Color(), C = bin(a.c, Uint8Array), L = new Float32Array(C.length); for (let i = 0; i < C.length; i += 3) c.setRGB(C[i] / 255, C[i + 1] / 255, C[i + 2] / 255, T.SRGBColorSpace).toArray(L, i); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(bin(a.p, Int16Array), v => v / 32767 * a.s), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(bin(a.n, Int8Array), v => v / 127), 3)); g.setAttribute('color', new T.BufferAttribute(L, 3)); g.setIndex(new T.BufferAttribute(bin(a.i, Uint16Array), 1)); return g; }; // what it carries, coloured at its corners
  const get = async f => { for (let k = 0; ; k++) { const r = await fetch('a/' + f).catch(() => null); if (r && r.ok) return r; if (k) throw new Error(f); } }; // one retry, phones drop requests
  const skin = f => new Promise((ok, no) => new T.TextureLoader().load('a/' + f, t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; ok(/^face/.test(f) ? t : slim(t, /hero/.test(f) ? 1024 : /krampus|breu/.test(f) ? 768 : 512)); }, undefined, no));
  await Promise.all([...names.map(async k => {
    const f = XMAS && XMAS.dressed.includes(k) ? k + '_natal' : k, [m, map] = await Promise.all([get(`fig_${f}.json`).then(r => r.json()), skin(`fig_${f}${XMAS && XMAS.skins.test(k) ? '_natal' : ''}.jpg`)]), g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(bin(m.p, Int16Array), v => v / 32767 * m.s), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(bin(m.n, Int8Array), v => v / 127), 3));
    g.setAttribute('uv', new T.BufferAttribute(bin(m.uv, Uint16Array), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(bin(m.j, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(bin(m.w, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(bin(m.i, m.wide ? Uint32Array : Uint16Array), 1));
    const rest = m.bones.map(b => ({ name: b[0], par: b[1], at: V(b[2], b[3], b[4]), dir: V(b[5] - b[2], b[6] - b[3], b[7] - b[4]).normalize() }));
    FIG[k] = { g, dressed: f !== k, far: m.low ? lighter(g, bin(m.low.i, Uint16Array), bin(m.low.m, Uint16Array)) : g, map, arm: m.arm && held(m.arm), sleeve: m.sleeve, fist: m.fist && { at: V(...m.fist.slice(0, 3)), axis: V(...m.fist.slice(3, 6)), dir: V(...m.fist.slice(6)) }, ring: m.ring || 0, rest, inv: rest.map(b => new T.Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z)) };
  }), skin('face_hero.webp').then(t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; PLUSH.tFace.value = t; })]);
}
/* one character: { mesh, bones by name, turn(name, x, y, z), hang(name), raise(side) } */
function makeFigure(k, mat) {
  const F = FIG[k], bones = F.rest.map(b => { const q = new T.Bone(); q.name = b.name; q.position.copy(b.at); if (b.par >= 0) q.position.sub(F.rest[b.par].at); return q; }); F.rest.forEach((b, i) => { if (b.par >= 0) bones[b.par].add(bones[i]); });
  const mesh = new T.SkinnedMesh(F.g, mat), B = {}, home = {}; mesh.add(bones[0]); mesh.bind(new T.Skeleton(bones, F.inv), new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  F.rest.forEach((b, i) => { B[b.name] = bones[i]; home[b.name] = bones[i].position.clone(); });
  const e = new T.Euler(), q = new T.Quaternion(), p = new T.Quaternion(), o = new T.Quaternion(), d = V(), down = {}, dir = {}; for (const b of F.rest) dir[b.name] = b.dir, down[b.name] = new T.Quaternion().setFromUnitVectors(b.dir, V(0, -1, 0));
  return { mesh, B, home, rest: F.rest, turn(n, x, y = 0, z = 0) { if (B[n]) B[n].quaternion.setFromEuler(e.set(x, y, z)); }, // hang(): a limb modelled held out, brought down to the side by k, then turned
    hang(n, x, y, z, k = 1) { const b = B[n]; if (b) b.quaternion.identity().slerp(down[n], k).premultiply(q.setFromEuler(e.set(x, y, z))); }, // raise(): from the pose they have, by k, the upper arm towards (x, y, z) and the forearm towards (u, v, w), seen from the chest
    raise(s, k, x, y, z, u, v, w) { const a = B['arm' + s], f = B['fore' + s]; q.setFromUnitVectors(dir['arm' + s], d.set(x, y, z).normalize()); p.setFromUnitVectors(dir['fore' + s], d.set(u, v, w).normalize()).premultiply(o.copy(q).invert()); a.quaternion.slerp(q, k); f.quaternion.slerp(p, k); } };
}
