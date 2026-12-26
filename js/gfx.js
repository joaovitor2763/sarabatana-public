'use strict';
/* Rendering: loading, shared uniforms, the soft clay materials, and the frame pipeline
   (opaque pass, half-size depth copy, contact shadows, water and effects, bloom, finish). There are no photo textures: colour comes
   from authored palettes, and every surface has a lit colour and a hue-shifted shadow colour. */

const U = {
  uTime: { value: 0 }, uSunDir: { value: V(0, .5, .8).normalize() }, uSunCol: { value: new T.Color(1, 1, 1) }, uShT: { value: new T.Color(1, 1, 1) }, uLP: { value: V() }, uLC: { value: new T.Color(0, 0, 0) }, uLamp: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -999, 0, 0)) },
  uFogCol: { value: new T.Color() }, uFogNear: { value: new T.Color() }, uFogSun: { value: new T.Color() }, uFogD: { value: .013 }, uFogH: { value: .03 }, uFogBase: { value: 0 },
  uNight: { value: 0 }, uGlow: { value: .3 }, uWind: { value: 1 }, uPlayer: { value: V(0, -99, 0) },
  uSkyTop: { value: new T.Color() }, uSkyMid: { value: new T.Color() }, uCloud: { value: new T.Color() }, uCloudSh: { value: new T.Color() }, uWaterY: { value: -.55 }, tN: { value: null },
  tScene: { value: null }, uFade: { value: new T.Vector2(.5, 1) }, uEdge: { value: new T.Vector4(0, 1, 106, 0) }, tSim: { value: null }, tBend: { value: null }, uMir: { value: 1 }, uSim: { value: V(0, 0, 1 / 36) }, uFall: { value: [V(0, -999, 1), V(0, -999, 1)] }, tSky: { value: null }, tH: { value: null }, uHM: { value: new T.Vector3(1, 1, 1) }
};
const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }; // a palette colour as GLSL
const FOG_PARS = `
uniform vec3 uSunDir,uSunCol,uShT,uLP,uLC,uFogCol,uFogNear,uFogSun;uniform float uFogD,uFogH,uFogBase,uNight,uTime,uGlow,uWaterY;uniform vec2 uFade;uniform sampler2D tN;
uniform vec4 uLamp[4];varying vec3 vWP;
float sight(vec3 w,vec3 p){vec3 b=p+vec3(0.,.9,0.)-cameraPosition,a=w-cameraPosition;float t=dot(a,b)/dot(b,b);return max(smoothstep(.35,.75,length(a-b*t)),step(.8,t));}
vec3 foggy(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float d=length(v);v/=max(d,.001);
  float hk=exp(-max(wp.y-uFogBase-2.,0.)*uFogH);
  float f=(1.-exp(-pow(max(d-20.,0.)*uFogD*.60,1.15)*(.62+.38*hk)))*mix(.76,.90,smoothstep(150.,700.,d));
  float s=pow(max(dot(v,uSunDir)*.5+.5,0.),6.);
  return mix(c,mix(mix(uFogNear,uFogCol,smoothstep(16.,90.,d)),uFogSun,s*.75),f);
}`;
/* the colours of the meadow, shared by the ground and the grass so that blades grow out of their own colour */
/* stone that swells in rounded lobes with cracks between them. xyz: how far the surface leans, w: 0 in a crack, 1 on a lobe */
const LOBES = `vec4 lobes(vec3 p){vec3 b=floor(p-.5),g=vec3(0.);float s=0.,m1=9.,m2=9.;for(int k=0;k<8;k++){vec3 c=b+vec3(k&1,(k>>1)&1,k>>2),h=fract(sin(vec3(dot(c,vec3(12.7,31.1,7.4)),dot(c,vec3(26.9,18.3,24.6)),dot(c,vec3(11.3,27.1,12.4))))*437.58);
  vec3 d=p-c-.5-(h-.5)*.66;float q=dot(d,d),w=exp(-7.*q);g+=d*w;s+=w;if(q<m1){m2=m1;m1=q;}else if(q<m2)m2=q;}return vec4(g/max(s,1e-5),smoothstep(-.02,.13,sqrt(m2)-sqrt(m1)));}\n`;
const LEAN = 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);';
const RIM = `const vec3 RIM=${lin('#8f7bff')};\n`;
const MEADOW = `vec3 meadow(vec2 w){float a=texture2D(tN,w*.0095).g,b=texture2D(tN,w*.037+.3).g;vec3 c=mix(${lin('#4d8a38')},${lin('#8fb040')},smoothstep(.36,.62,a));return mix(c,${lin('#3f7f42')},smoothstep(.50,.72,b)*.70)*mix(.80,1.,smoothstep(.40,.60,texture2D(tN,w*.017+.7).g))*vec3(.90,1.00,1.55);}
vec3 petals(vec2 w){return mix(${lin('#ff9dbd')},${lin('#ffd0de')},smoothstep(.35,.65,texture2D(tN,w*.09).g));}`;
/* Soft clay under a warm sun. Light rolls slowly round the form; where it runs out the colour turns warmer, then sinks into a
   shadow that keeps its hue (o.shade). A violet light from behind draws the outline, and a broad dim highlight gives the skin.
   o.wrap: how far light creeps round, o.warm: strength of the warm turn, o.rim: violet outline, o.spec: highlight. */
const TOON = o => `{vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(cameraPosition-vWP),base=diffuseColor.rgb;float lum=dot(base,vec3(.3,.6,.1)),up=wn.y*.5+.5;
  float nl=dot(wn,uSunDir),df=clamp((nl+${o.wrap || '.30'})/(1.+${o.wrap || '.30'}),0.,1.),sm=${o.noShadow ? (o.noShadow === 1 ? '1.' : o.noShadow) : 'getShadowMask()'};df=mix(df,df*df*(3.-2.*df),.6);float band=df*sm;
  vec3 dk=${o.shade || 'base*vec3(.40,.36,.60)+lum*vec3(.05,.05,.12)'};
  vec3 c=mix(dk*uShT*(.74+.40*up),base*uSunCol*(.90+.10*up),band);
  float te=band*(1.-band)*4.;c+=base*(base*.6+.4*lum)*vec3(1.,.26,.05)*uSunCol*te*${o.warm || '.34'};
  float fr=pow(clamp(1.-dot(vd,wn),0.,1.),${o.rimPow || '2.6'}),bk=smoothstep(-.45,.75,dot(wn,normalize(vec3(-uSunDir.x,.35,-uSunDir.z))));
  c+=RIM*mix(vec3(1.),uShT,.6)*fr*bk*${o.rim || '.30'};c+=(base*.55+.45*lum+.06)*vec3(1.5,1.02,.52)*uSunCol*fr*(1.-bk)*sm*(1.-uNight)*${o.rim || '.30'}*2.2;
  {vec3 h=normalize(uSunDir+vd);float a=max(dot(wn,h),0.);c+=uSunCol*(pow(a,14.)*.6+pow(a,60.)*.5)*sm*${o.spec || '.13'};}
  {vec3 q=uLP-vWP;float a=1./(1.+dot(q,q)*.22);c+=base*uLC*a*a;}if(uNight>.02)for(int i=0;i<4;i++){vec3 q=uLamp[i].xyz-vWP;float d=dot(q,q),a=1./(1.+d*.10);c+=(base+.05*lum)*vec3(1.9,.98,.36)*uNight*uLamp[i].w*a*a*(1.+.05*sin(uTime*7.+float(i)*2.))*(.45+.55*clamp(dot(wn,q)/sqrt(d+.01)+.35,0.,1.));}${o.extra || ''}
  outgoingLight=c+totalEmissiveRadiance;}`;
/* No two alike: each instance bends, twists and swells its shape by a number drawn from where it stands. y runs 0 to 1 up the shape.
   k: x bend, y twist, z swell of the upper part, w stretch of the middle. The shadow uses the same function, so both agree. */
const VARY = `vec3 seedOf(vec4 o){return fract(sin(vec3(dot(o.xz,vec2(12.989,78.233)),dot(o.xz,vec2(39.346,11.135)),dot(o.xz,vec2(73.156,52.235))))*4375.85);}
vec3 vary(vec3 p,vec3 h,float H,vec4 k){float y=clamp(p.y/H,0.,1.2),a=atan(p.z,p.x+1e-5);p.xz*=1.+k.z*(sin(a*2.+h.x*6.28)+.7*sin(a*3.+h.y*6.28)+(h.z-.5)*1.2)*smoothstep(.35,.7,y);p.y+=H*k.w*(h.y-.5)*smoothstep(.12,.55,y);
  float t=(h.x-.5)*k.y*y,c=cos(t),s=sin(t);p.xz=mat2(c,s,-s,c)*p.xz;p.xz+=(h.yz-.5)*2.*k.x*H*y*y;return p;}\n`;
const VARIES = { kapok: ['1.', '.06', '.7', '.07', '.10'], tree: ['1.', '.08', '.9', '.09', '.12'], fir: ['1.', '.055', '.6', '.09', '.10'], palm: ['1.', '.13', '.8', '.10', '.10'], plants: ['1.', '.12', '.6', '.14', '.18'], rock: ['.9', '.0', '.0', '.16', '.20'], hut: ['1.', '.025', '.0', '.05', '.07', '.6'], cliff: ['1.', '.0', '.0', '.07', '.12'], menhir: ['1.', '.05', '.0', '.05', '.16'], pillar: ['1.', '.0', '.0', '.0', '.0', '.5'], herb: ['.6', '.16', '.4', '.12', '.10'], flower: ['.6', '.24', '.6', '.20', '.24'] };
const INWAY = 'uniform vec3 uPlayer;float inWay(vec3 p){vec3 s=uPlayer+vec3(0.,.7,0.)-cameraPosition,q=p-cameraPosition;float l=length(s),t=dot(q,s)/l;return smoothstep(.5,1.1,l-t)*smoothstep(1.15,.55,length(q-s/l*t))*step(-50.,uPlayer.y);}'; // 1 for what stands between the camera and Paina
const varied = o => o.vary ? `\n#ifdef USE_INSTANCING\n{vec3 h=seedOf(instanceMatrix[3]);vVr=h;transformed=vary(transformed,h,${o.vary[0]},vec4(${o.vary.slice(1, 5).join(',')}));}\n#endif\n` : '';
/* the nap of felt and bark: fine clumps that catch the light, fixed to the shape so it travels with the sway. [pictures per height, strength] */
const FELT = k => `{vec3 a=pow(abs(normalize(vON)),vec3(3.));a/=a.x+a.y+a.z;vec3 p=vOP*${k[0]};p.y*=mix(.20,1.,${k[2] || 'smoothstep(.36,.43,vOP.y)'});vec4 q=texture2D(tN,p.zy)*a.x+texture2D(tN,p.xz)*a.y+texture2D(tN,p.xy)*a.z;gF=(q.arb-vec3(.5,.5,.58))*${k[1]};diffuseColor.rgb*=1.+(q.a-.5)*${k[1]}*.75+(q.r-.5)*${k[1]}*.45;}`;
/* leaves, blossom and bark painted as light and dark, laid on a tree from three sides, for what stands close to the camera.
   gL: how much of the point is leaf, blossom, bark. k: pictures per height of the tree, or per metre with a scale */
const RELIEF = (k, z = '.62') => ({ pars: 'uniform sampler2D tCro;vec3 gL=vec3(0.);',
  frag: `{float near=smoothstep(17.,7.,distance(vWP,cameraPosition));if(near>.01){vec3 a=pow(abs(normalize(vON)),vec3(4.));a/=a.x+a.y+a.z;vec3 p=vOP*${k};vec3 q=(texture2D(tCro,p.zy).rgb*a.x+texture2D(tCro,p.xz).rgb*a.y+texture2D(tCro,p.xy).rgb*a.z)*2.;
    q.b=1.+(q.b-1.)*1.7;float h=dot(q,gL),w=dot(gL,vec3(1.))*near;h=mix(1.,h,w);diffuseColor.rgb*=mix(1.,h,${z});diffuseColor.rgb+=diffuseColor.rgb*(1.-gL.z)*smoothstep(1.2,1.75,h)*${z}*.32;}}` }), LREL = RELIEF('5.2'), PREL = RELIEF('5.6');
const MOSS = RELIEF('vSc*.85', '.44');
function patch(m, o) { // one place where every lit material gets fog, wind, the two-tone light and its own colour code
  if (XMAS) o = XMAS.dress(o);
  m.fog = false;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = `uniform float uTime,uWind;uniform vec3 uPlayer,uSim;uniform sampler2D tSim,tBend;varying vec3 vWP;${o.vary ? 'varying vec3 vVr;' + VARY : ''}${o.felt ? 'varying vec3 vOP,vON;varying float vSc;' : ''}${o.vPars || ''}\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vNorm || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vary ? 'vVr=vec3(.5);' : ''}${o.felt ? 'vOP=position;vON=normal;vSc=length(modelMatrix[1].xyz);\n#ifdef USE_INSTANCING\nvSc*=length(instanceMatrix[1].xyz);\n#endif\n' : ''}${o.vert || ''}${varied(o)}`)
      .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition;
        #endif
        vec4 wPos=modelMatrix*mvPosition;${o.world || ''}
        vWP=wPos.xyz;mvPosition=viewMatrix*wPos;gl_Position=projectionMatrix*mvPosition;`);
    let f = s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.frag || ''}${o.felt ? FELT(o.felt) : ''}${o.moss ? '{vec3 t=diffuseColor.rgb;gL=vec3(0.,smoothstep(.36,.62,(t.g-t.b)/max(t.g,.02))*smoothstep(1.34,1.10,t.r/max(t.g,.02)),0.);' + (o.moss > 1 ? 'gL.z=(1.-gL.y)' + (o.moss > 2 ? '*smoothstep(.20,.32,t.g/max(t.r,.02))*smoothstep(.30,.50,(t.r-t.b)/max(t.r,.02))' : '') + ';' : '') + '}' + (o.moss > 3 ? MOSS.frag.replace(/vOP|vON/g, '$&.yxz') : MOSS.frag) : ''}${o.vary ? `diffuseColor.rgb*=mix(vec3(.88,.96,1.06),vec3(1.12,1.03,.92),vVr.x)*mix(1.,.86+.28*vVr.z,${o.vary[5] || '1.'});` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.norm || ''}${o.felt ? 'normal=normalize(normal+gF);' : ''}`)
      .replace(o.toon ? /#include <lights_fragment_(begin|maps|end)>/g : '#none', '') // the two-tone light replaces three's own
      .replace('#include <opaque_fragment>', `${o.light || ''}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', o.vm ? '' : 'gl_FragColor.rgb=foggy(gl_FragColor.rgb,vWP);');
    if (o.leaf) f = f.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    s.fragmentShader = FOG_PARS + RIM + (o.vary ? 'varying vec3 vVr;' : '') + (o.felt ? 'varying vec3 vOP,vON;varying float vSc;vec3 gF;' + (o.moss ? MOSS.pars : '') : '') + (o.fPars || '') + '\n' + f;
  };
  m.customProgramCacheKey = () => o.key + (o.felt ? 'n' : '') + (o.moss ? 'm' + o.moss : '');
  return m;
}

/* ---------- shapes from files ---------- */
const PROP = {}, LOWS = [...(XMAS ? XMAS.models.filter(n => n !== 'fir_natal' && (q => !q.alone || q.gate || q.paint)(XMAS.pieces[n] || {})) : []), 'house_cone', 'totem', 'arch', 'lily', 'spire', 'burrow', 'house', 'house_mushroom', 'house_stump', 'house_twin', 'fern', 'berry', 'shroomglow', 'flower', 'stump', 'paineira', 'tree', 'palm', 'rock', 'hut', 'cliff', 'menhir', 'mushroom', 'lantern', 'log'], IDLE = XMAS ? ['totem', 'lily', 'house_twin', 'fern', 'flower', 'tree', 'palm', 'plants', 'hut', 'cliff', 'menhir', 'arch', 'burrow'] : [], PROPS = ['house_cone', 'totem', 'arch', 'lily', 'spire', 'burrow', 'house_mushroom', 'house_stump', 'house_twin', 'fern', 'berry', 'shroomglow', 'flower', 'house', 'stump', 'paineira', 'tree', 'palm', 'plants', 'rock', 'hut', 'cliff', 'menhir', 'mushroom', 'lantern', 'log', ...(XMAS ? ['factory', ...XMAS.models] : [])].filter(n => !IDLE.includes(n)); // scenery with its own painted picture, made by tools/blender/props.py. IDLE: what the Christmas valley has no use for, an empty shape stands in
for (const n of IDLE) { const g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new T.Float32BufferAttribute(new Float32Array(3 * s), s)); PROP[n] = { near: g, mid: g, far: g, map: null, low: null }; }
const SCULPT = {}, KIT = {}; // SCULPT: goblins. KIT: shapes made in Blender, see tools/blender
/* painted ground: four small pictures that repeat over the forest floor */
const TILE = { tGra: { value: null }, tPet: { value: null }, tPat: { value: null }, tRoc: { value: null }, tSto: { value: null }, tMos: { value: null }, tCro: { value: null } }; // tCro holds light and dark only: red blossom, green leaves, blue bark
async function loadAssets(onStep) {
  const figs = Promise.all([loadFigures(FIGURES), loadHands(), ...[['tGra', 'grass'], ['tPet', 'petals'], ['tPat', 'path'], ['tRoc', 'rock'], ['tSto', 'stone'], ['tMos', 'moss'], ['tCro', 'crown']].map(([u, n]) => new T.TextureLoader().loadAsync('a/tile_' + n + '.webp').then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; if (u !== 'tCro') t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; TILE[u].value = slim(t, 512); }))]);
  let done = 0; const data = async n => { const r = await fetch('a/' + n + '.json').then(q => (q.ok ? q : null), () => null) || await fetch('a/' + n + '.json'); if (!r.ok) throw new Error(n); const j = await r.json(); onStep(++done / 2); return j; }; // one retry, phones drop requests
  const sculpt = data('sculpt'), kit = data('kit');
  const bin = (s, C) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new C(a.buffer); }, F = (a, f, n) => new T.BufferAttribute(Float32Array.from(a, f), n);
  const shape = m => { const g = new T.BufferGeometry(), P = bin(m.p, Int16Array); g.setAttribute('position', F(P, v => v / 32767 * m.s, 3)); g.setAttribute('normal', F(bin(m.n, Int8Array), v => v / 127, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('color', F(bin(m.c, Uint8Array), v => (v / 255) ** 2, 3)); g.setIndex(new T.BufferAttribute(bin(m.i, Uint16Array), 1)); return g; };
  const props = PROPS.map(async k => { const own = XMAS && XMAS.snowed.includes(k) ? k + '_neve' : k, get = async () => { const r = await fetch(`a/prop_${own}.json`); if (!r.ok) throw new Error(k); return r.json(); }, pic = n => new T.TextureLoader().loadAsync(`a/prop_${n}.jpg`).then(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return slim(t, n === 'factory' ? 1024 : n === 'arvore' ? 1536 : n.endsWith('_low') ? 384 : 768); }), [j, map, low] = await Promise.all([get().catch(get), pic(own), LOWS.includes(k) && pic(own + '_low')]);
    const palmy = g => { const a = g.attributes.position, N = 16, top = .42, lift = 1.05; /* first find the line the trunk follows, slice by slice, leaving out leaves and fruit that hang beside it */ const c = []; let cx = 0, cz = 0; for (let k = 0; k < N; k++) { const y0 = k / N * top, y1 = (k + 1) / N * top, lim = k < 3 ? .4 : .24 - .10 * k / N; let sx = 0, sz = 0, n = 0; for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i), z = a.getZ(i); if (y >= y0 && y < y1 && Math.hypot(x - cx, z - cz) < lim) { sx += x; sz += z; n++; } } if (n > 3) { cx = lerp(cx, sx / n, k ? .7 : 1); cz = lerp(cz, sz / n, k ? .7 : 1); } c.push([cx, cz]); }
      const at = y => { const f = clamp(y / top * N - .5, 0, N - 1.001), i = f | 0, u = f - i; return [lerp(c[i][0], c[i + 1][0], u), lerp(c[i][1], c[i + 1][1], u)]; }; for (let i = 0; i < a.count; i++) { const y = a.getY(i), m = at(Math.min(y, top)), x = a.getX(i) - m[0], z = a.getZ(i) - m[1], d = Math.hypot(x, z), out = Math.max(smooth(top - .06, top + .04, y), y > .32 ? smooth(.13, .18, d) : 0), k = lerp(.66, 1, out); a.setX(i, m[0] + x * k); a.setZ(i, m[1] + z * k); a.setY(i, lerp(y * (1 + lift), y + top * lift, out)); } g.computeVertexNormals(); return g; }; /* the palm of the drawings has a slim tall trunk under the same crown */ const geo = m => { const g = new T.BufferGeometry(); g.setAttribute('position', F(bin(m.p, Int16Array), v => v / 32767 * m.s, 3)); g.setAttribute('normal', F(bin(m.n, Int8Array), v => v / 127, 3)); g.setAttribute('uv', new T.BufferAttribute(bin(m.uv, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(bin(m.i, Uint16Array), 1)); return g; }; const geo0 = geo, geoP = k === 'palm' ? m => palmy(geo0(m)) : geo0; PROP[k] = { near: geoP(j.near), far: j.far && geoP(j.far), mid: j.mid && geoP(j.mid), map, low: low || map }; });
  for (const [k, m] of Object.entries(await sculpt)) SCULPT[k] = shape(m);
  for (const [k, m] of Object.entries(await kit)) {
    const g = KIT[k] = shape(m); if (k.startsWith('spire')) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), f = lerp(.85, 1.75, sat(y / 9.5)); a.setX(i, a.getX(i) * f); a.setZ(i, a.getZ(i) * f); } g.computeVertexNormals(); } // columns, not cones
  }
  await figs; await Promise.all(props);
}

/* ---------- textures drawn in code ---------- */
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function makeTextures() {
  const R = rngOf(77), tx = {};
  { // tiling noise: R fine, G broad, B billow, A grain
    const S = 256, d = new Uint8Array(S * S * 4), lat = {}; const L = (p, o) => lat[p + '_' + o] || (lat[p + '_' + o] = Float32Array.from({ length: p * p }, () => R()));
    const vn = (x, y, p, o) => { const a = L(p, o), X = Math.floor(x * p), Y = Math.floor(y * p); let fx = x * p - X, fy = y * p - Y; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const q = (i, j) => a[((j % p + p) % p) * p + (i % p + p) % p]; return lerp(lerp(q(X, Y), q(X + 1, Y), fx), lerp(q(X, Y + 1), q(X + 1, Y + 1), fx), fy); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, i = (y * S + x) * 4; let b = 0, a = .5; for (let o = 0; o < 5; o++) { b += a * (1 - Math.abs(vn(u, v, 4 << o, 20 + o) * 2 - 1)); a *= .5; }
      d[i] = 255 * (vn(u, v, 8, 0) * .4 + vn(u, v, 16, 1) * .28 + vn(u, v, 32, 2) * .18 + vn(u, v, 64, 3) * .14); d[i + 1] = 255 * (vn(u, v, 4, 4) * .5 + vn(u, v, 8, 5) * .3 + vn(u, v, 16, 6) * .2); d[i + 2] = 255 * b / .97; d[i + 3] = 255 * (vn(u, v, 32, 7) * .4 + vn(u, v, 64, 8) * .35 + vn(u, v, 128, 9) * .25); }
    const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; tx.noise = t; U.tN.value = t;
  }
  { const [c, g] = mkCanvas(128, 128); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 120; i++) { const a = i * .14, r = 5 + i * .4; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.stroke(); tx.rune = new T.CanvasTexture(c); }
  { // cumulus: heaps of round billows, each lit like a ball, dim where they press together. R light, B cover
    const Wd = 2048, Ht = 512, [c, g] = mkCanvas(Wd, Ht), zb = new Float32Array(Wd * Ht), li = new Float32Array(Wd * Ht), co = new Float32Array(Wd * Ht), LX = .50, LY = .82, LZ = .27;
    const ball = (x, y, r, z0) => { for (let v = Math.max(0, Math.ceil(y - r)); v <= Math.min(Ht - 1, y + r); v++) for (let u = Math.ceil(x - r); u <= x + r; u++) { const a = (u - x) / r, b = (v - y) / r, q = 1 - a * a - b * b; if (q <= 0) continue; const h = Math.sqrt(q), k = v * Wd + ((u % Wd) + Wd) % Wd, z = z0 + h * r; co[k] = Math.max(co[k], sat((1 - Math.sqrt(1 - q)) * r / 3)); if (z > zb[k]) { zb[k] = z; li[k] = .5 + .5 * (a * LX - b * LY + h * LZ); } } };
    const heap = (x, base, w, h, big) => { const top = t => Math.max(0, big.reduce((m, [c, s, k]) => Math.max(m, k * Math.sqrt(Math.max(0, 1 - ((t - c) / s) ** 2))), 0)), n = 34; for (let i = 0; i < n; i++) { const t = (i + R()) / n * 2 - 1, H = top(t); if (H < .14) continue; const up = Math.pow(R(), .7) * H, r = h * lerp(.20, .33, R()) * (.55 + .6 * H) * (1 - .25 * Math.abs(t)); ball(x + t * w, base - Math.max(0, up * h - r * .8), r, R() * h * .22 - up * h * .16); } };
    const shape = () => { const c = R() - .5; return [[c, .52, 1], [c + (R() < .5 ? -.45 : .45), .42, .62], [0, 1, .34]]; };
    for (let i = 0; i < 13; i++) heap((i + R() * .6) / 13 * Wd, 486 - R() * 10, 70 + R() * 70, 46 + R() * 44, shape()); for (let i = 0; i < 7; i++) heap((i + .15 + R() * .5) / 7 * Wd, 462 - R() * 18, 84 + R() * 50, 104 + R() * 62, shape());
    const w4 = Wd / 4, h4 = Ht / 4; let lo = new Float32Array(w4 * h4); for (let v = 0; v < h4; v++) for (let u = 0; u < w4; u++) lo[v * w4 + u] = zb[(v * 4 + 2) * Wd + u * 4 + 2]; // how far each spot lies behind its surroundings
    for (let p = 0; p < 4; p++) { const o = new Float32Array(w4 * h4), dx = p % 2; for (let v = 0; v < h4; v++) for (let u = 0; u < w4; u++) { let a = 0, m = 0; for (let k = -4; k <= 4; k++) { const U1 = dx ? (u + k + w4) % w4 : u, V1 = dx ? v : clamp(v + k, 0, h4 - 1); a += lo[V1 * w4 + U1]; m++; } o[v * w4 + u] = a / m; } lo = o; }
    const im = g.createImageData(Wd, Ht); for (let v = 0; v < Ht; v++) for (let u = 0; u < Wd; u++) { const k = v * Wd + u, x = u / 4 - .5, y = clamp(v / 4 - .5, 0, h4 - 1.01), X = Math.floor(x), Y = y | 0, fx = x - X, fy = y - Y, A = (X + w4) % w4, B = (X + 1) % w4, s = lerp(lerp(lo[Y * w4 + A], lo[Y * w4 + B], fx), lerp(lo[(Y + 1) * w4 + A], lo[(Y + 1) * w4 + B], fx), fy), l = sat(li[k] * 1.16 - .24 + clamp((zb[k] - s) / 30, -.45, .10)); im.data[k * 4] = 255 * l * co[k]; im.data[k * 4 + 2] = 255 * co[k]; im.data[k * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    { const [c2, g2] = mkCanvas(Wd / 4, Ht / 4); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, c2.width, c2.height); g.globalAlpha = .72; g.imageSmoothingQuality = 'high'; g.drawImage(c2, 0, 0, Wd, Ht); g.globalAlpha = 1; } // soft edges, soft seams
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; U.tSky.value = t;
  }
  return tx;
}

/* ---------- materials ---------- */
const M = {};
/* a vertex colour above 1 means that part glows: the excess is the light it gives off */
const GLOWVC = `{vec3 em=vec3(0.);float mx=max(vColor.r,max(vColor.g,vColor.b));if(mx>1.0005){em=max(vColor.rgb-1.,0.);diffuseColor.rgb=em/max(max(em.r,max(em.g,em.b)),.001)*.7;}totalEmissiveRadiance+=em;`;
/* 0 between the camera and Paina, 1 elsewhere: what stands in that line is thinned out so it never hides the player */
const CLEAR = '(uPlayer.y<-50.?1.:sight(vWP,uPlayer))';
const DITHER = '(.36+.28*fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))'; // what fades does so in a thin line: a wide one shows as dots
function makeMaterials() {
  /* orange wood grows calm: brown with a little violet in it, so that Paina and the goblins are the warm things in the picture. Red cloth and gold stay */
  const CALM = k => `{vec3 q=diffuseColor.rgb;float h=q.g/max(q.r,.02),o=smoothstep(.45,.80,1.-q.b/max(q.r,.02))*smoothstep(.14,.28,h)*smoothstep(.92,.72,h);diffuseColor.rgb=mix(q,mix(vec3(dot(q,vec3(.30,.55,.15))),q,.42)*vec3(1.,.95,1.05)*.90,o*${k});}`;
  const toon = (p, o) => o.calm ? toon(p, Object.assign({}, o, { calm: 0, key: o.key + 'c' + o.calm, frag: (o.frag || '') + CALM(o.calm) })) : patch(new T.MeshLambertMaterial(p), Object.assign({ light: TOON(o), toon: 1 }, o));
  const SWAY = k => `float ph=wPos.x*.21+wPos.z*.17;float hh=max(position.y,0.)*${k};wPos.x+=(sin(uTime*1.25+ph)*.6+sin(uTime*2.9+ph*2.3)*.3)*hh*uWind;wPos.z+=cos(uTime*1.05+ph*1.4)*.45*hh*uWind;`;
  /* what passes by lies in a small map around Paina (see Wake): b how far things are pressed down, r the ripple that runs outward from it */
  const LEAFLIT = 'c+=base*vec3(1.05,1.,.50)*uSunCol*max(dot(-wn,uSunDir),0.)*sm*(1.-uNight)*.32;'; // the sun comes through a leaf from behind
  /* what gives way to a passing body: the whole stem curves as one from its root, so petals keep their shape. at: the root, k: how supple, turn: also turn the light on it */
  const PUSH = (at, k, turn = 1) => `{vec3 pv=${at};vec2 su=(pv.xz-uSim.xy)*uSim.z+.5;float up=wPos.y-pv.y;if(max(abs(su.x-.5),abs(su.y-.5))<.49&&up>0.){wPos.xz+=vec2(.8,.6)*texture2D(tSim,su).r*min(up,1.)*1.2;vec2 bd=texture2D(tBend,su).xy;float m=length(bd);if(m>.004){vec2 d=bd/m,o=wPos.xz-pv.xz;float ka=min(m,1.2)*${k},s1=min(up,1.42/ka),an=ka*s1,ca=cos(an),sa=sin(an),od=dot(o,d);wPos.xz+=d*((1.-ca)/ka+sa*(up-s1)+(ca-1.)*od);wPos.y=pv.y+max(sa/ka+ca*(up-s1)-sa*od,.012+up*.04);${turn ? 'vec3 wn=vNormal*mat3(viewMatrix);float nd=dot(wn.xz,d),ny=wn.y;wn.xz+=d*(nd*(ca-1.)+ny*sa);wn.y=ny*ca-nd*sa;vNormal=mat3(viewMatrix)*wn;' : ''}}}}`;
  const ROOT = 'vec4(uv.x,0.,uv.y,1.)', AT = r => `(modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\n${r}).xyz`;
  /* painted stone from three sides, moss where the stone faces the sky. KK: pictures per metre */
  const TRI = `uniform sampler2D tSto,tMos;vec3 tri(sampler2D t,vec3 p,vec3 n){vec3 a=pow(abs(n),vec3(3.));a/=a.x+a.y+a.z;return texture2D(t,p.zy).rgb*a.x+texture2D(t,p.xz).rgb*a.y+texture2D(t,p.xy).rgb*a.z;}vec3 gN;` + LOBES;
  const ROCK = `{vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);float n=texture2D(tN,vWP.xz*KK+vWP.y*KK*.7).g;vec4 lb=lobes(vWP*KK*vec3(4.6,2.6,4.6)+n);wn=gN=normalize(wn+lb.xyz*1.1);
      vec3 r=mix(textureLod(tSto,vec2(.5),9.).rgb,tri(tSto,vWP*KK,wn),.5)*1.05*mix(vec3(1.10,1.02,1.04),vec3(1.32,1.10,.98),smoothstep(.40,.64,n));float g=smoothstep(.50,.62,wn.y+(n-.5)*.7);if(g>0.)r=mix(r,texture2D(tMos,vWP.xz*max(KK,.12)).rgb*vec3(.95,1.05,1.),g);diffuseColor.rgb=r*vc*mix(vec3(.82,.72,.70),vec3(1.10,1.03,.96),lb.w);}`;
  const rockShade = `mix(${lin('#d0aca0')}*(.42+.98*lum),${lin('#5a9446')},smoothstep(.12,.30,base.g-base.r))`;
  const GRASS_SH = `mix(${lin('#3f7638')},${lin('#6b9a42')},smoothstep(.3,.7,base.g))`;

  M.ground = toon({}, { key: 'ground8', uniforms: TILE, vPars: 'attribute float aPath;varying float vPath;varying vec3 vN2;', vert: 'vPath=aPath;vN2=normal;', fPars: 'varying float vPath;varying vec3 vN2;uniform sampler2D tH,tGra,tPet,tPat,tRoc,tSto;uniform vec3 uHM;float gK;vec3 gN;' + LOBES + 'vec3 tile(sampler2D t,vec2 w,float k){return mix(texture2D(t,w).rgb,texture2D(t,vec2(w.x*.60-w.y*.80,w.x*.80+w.y*.60)*.83+.37).rgb,k);}' + MEADOW,
    frag: `{vec2 w=vWP.xz;float n=texture2D(tN,w*.05).g,n2=texture2D(tN,w*.21).r;vec3 N=normalize(vN2);gN=N;float tk=smoothstep(.44,.56,texture2D(tN,w*.031+.6).r);vec3 c=meadow(w)*mix(vec3(1.),tile(tGra,w*.36,tk)/vec3(.304,.521,.045),.80);vec4 H=texture2D(tH,(w*uHM.x+uHM.y));
      vec3 pt=tile(tPet,w*.42,tk);float pk=smoothstep(.40,.56,H.b*.80+n2*.40-.10);c=mix(c,pt*vec3(1.02,1.04,1.06),pk*smoothstep(-.05,.12,pt.r-pt.g+pk*.22-.14));gK=1.;
      float path=smoothstep(.42,.56,vPath+(n2-.5)*.45);vec3 sand=mix(${lin('#e3a77c')},${lin('#f3cb9c')},smoothstep(.4,.6,n));sand*=mix(vec3(1.),tile(tPat,w*.30,tk)/vec3(.886,.342,.149),.72);sand=mix(vec3(dot(sand,vec3(.35,.5,.15))),sand,.80)*vec3(.96,.99,.80);path*=smoothstep(.62,.18,H.g);c=mix(c,sand,path);
      float wet=smoothstep(.62,.40,vWP.y-uWaterY+(n-.5)*.5);c=mix(c,mix(${lin('#f7dfb0')},${lin('#8fd8c0')},smoothstep(.1,-1.2,vWP.y-uWaterY))*mix(vec3(1.),tile(tRoc,w*.22,tk)/vec3(.50,.36,.40),.55),wet);
      float rk=smoothstep(.76,.70,N.y+(n2-.5)*.12);if(rk>0.){vec2 a=pow(abs(N.xz),vec2(3.));a/=a.x+a.y+.001;vec3 p=vWP*.085;vec3 s=texture2D(tSto,p.zy).rgb*a.x+texture2D(tSto,p.xy).rgb*a.y,sm=textureLod(tSto,vec2(.5),9.).rgb;s=mix(sm,s,.45)*1.06;c=mix(c,s*mix(vec3(1.12,1.04,1.04),vec3(1.38,1.12,.96),smoothstep(.40,.62,n)),rk);
        /* heaped lobes, large and small, cracks between them, and moss on every shoulder that faces the sky */
        vec3 wq=vWP+vec3(n,n2*.3,1.-n)*5.;vec4 l1=lobes(wq*vec3(.125,.058,.125)),l2=lobes(wq*vec3(.34,.17,.34)+7.);gN=normalize(N+(l1.xyz*2.6+l2.xyz*.9)*rk);
        c*=mix(vec3(1.),mix(vec3(.56,.48,.70),vec3(1.05,1.02,1.),l1.w)*mix(vec3(.84,.80,.90),vec3(1.),l2.w)*mix(vec3(.66,.62,.84),vec3(1.16,1.12,1.06),smoothstep(-.45,.62,gN.y-N.y*.6)),rk);
        float mo=gN.y+(n2-.5)*.20+(n-.5)*.6,ms=smoothstep(.84,.92,mo)*rk;c*=1.-.25*rk*smoothstep(.76,.84,mo)*(1.-ms);c=mix(c,mix(${lin('#6d9440')},${lin('#a9ba50')},smoothstep(.85,1.1,mo))*(.8+.4*n2),ms);}
      gK=1.-max(rk,max(path,wet));gK=mix(gK,.0,pk*.6);
      {float far=gK*smoothstep(10.,34.,distance(vWP,cameraPosition));if(far>.01){vec2 g=vWP.xz;float st=texture2D(tN,g*.31).r*.55+texture2D(tN,vec2(g.x*.6-g.y*.8,g.x*.8+g.y*.6)*.83+.4).g*.45;/* far off the blades are gone: the ground takes their lit tips */
        c=mix(c,mix(c*1.02,${lin('#c3d768')},.30+.26*smoothstep(.40,.62,st))*(.88+.26*smoothstep(.34,.66,st)),far*.80);}}
      c*=mix(vec3(1.),vec3(.60,.62,.55),H.a);diffuseColor.rgb=c;}`,
    shade: `mix(base*vec3(.62,.48,.62)+lum*vec3(.03,.03,.07),${GRASS_SH},gK)`, norm: LEAN, rim: '.0', spec: '.0', warm: '.12', wrap: '.15' });
  /* grass is combed: neighbours lie the same way, and the way turns slowly across the land */
  const FLOW = 'float flow(vec2 w){return .55+(texture2D(tN,w*.011+.37).g-.5)*3.4+(texture2D(tN,w*.05).r-.5)*.9;}';
  /* the meadow: one patch of grass that travels with the camera; each blade finds its place, height and colour on the graphics chip */
  M.grass = toon({ side: T.DoubleSide }, {
    key: 'grass16p', leaf: 1, uniforms: M.gU = { uGS: { value: .5 }, uGN: { value: 64 }, uGC: { value: V() } },
    vPars: 'attribute vec3 aG;varying float vCl,vT,vGu,vK,vX,vS,vR;varying vec2 vW;uniform sampler2D tH,tN;uniform vec3 uHM,uGC;uniform float uGS,uGN;float hgt;vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}' + FLOW,
    vNorm: 'objectNormal=vec3(0.,1.,0.);',
    vert: `{float span=uGN*uGS;vec2 c=(aG.xy+.5)*uGS;c+=floor((uGC.xz-c)/span+.5)*span;vec2 id=floor(c/uGS+.01),r=h2(id+17.);vec2 w=c+(r-.5)*uGS*1.5;vec4 H=texture2D(tH,w*uHM.x+uHM.y);
      float edge=smoothstep(span*.5,span*.36,length(w-uGC.xz));float patchy=.62+.85*texture2D(tN,w*.03).g;float cl=smoothstep(.50,.58,texture2D(tN,w*.052+.21).g+(r.y-.5)*.05);patchy*=mix(.78,1.34,cl);vCl=cl;float k=smoothstep(.25,.75,H.g)*edge*(.80+.42*r.y+.14*r.x)*patchy;float nr=mix(.06,1.,smoothstep(1.1,3.6,length(vec3(w.x,H.r+.2,w.y)-cameraPosition)));k*=nr;
      float a=flow(w)+(r.x-.5)*1.1,ca=cos(a),sa=sin(a);vec3 p=position;mat2 ro=mat2(ca,sa,-sa,ca);p.xz=ro*p.xz;{vec2 rt=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+1e-4);p.xz+=rt*(dot(ro*normal.xz,rt)<0.?-1.:1.)*(uv.x*2.-1.)*.014;}float gu=texture2D(tN,w*.016-vec2(uTime*.040,uTime*.022)).g;gu=smoothstep(.38,.66,gu);
      hgt=p.y*k;float bend=hgt*hgt*(.12+.42*gu)*uWind;p.xz*=min(mix(.70,1.,k/nr),1.15)*nr;transformed=vec3(w.x+p.x+bend*.85,H.r+hgt-bend*.32-.03,w.y+p.z+bend*.5);transformed.xz+=vec2(.8,.6)*hgt*hgt*.22*cl;transformed.xz+=vec2(sin(uTime*3.+w.x*2.+r.x*6.),cos(uTime*2.6+w.y*2.))*.05*hgt;vT=uv.y*step(.05,k);vX=uv.x*2.-1.;vGu=gu;vK=smoothstep(.2,.7,k)*smoothstep(.45,1.,nr);vS=H.a;vR=r.x;vW=w;if(k<.04||nr<.38)transformed.y-=5.;}`,
    world: PUSH('vec3(vW.x,texture2D(tH,vW*uHM.x+uHM.y).r-.03,vW.y)', '3.6', 0), fPars: 'varying float vCl,vT,vGu,vK,vX,vS,vR;varying vec2 vW;' + MEADOW,
    frag: `{vec3 c=meadow(vW),g0=c;float gx=clamp(vX,-1.,1.),t=vT;vec3 tip=mix(c*1.25,${lin('#d2e274')},.55);c=mix(c*mix(vec3(1.),vec3(.50,.68,.64),vK),c*1.08,smoothstep(0.,.42,t));/* low tufts by the camera have no dark root */c*=mix(.74,1.10,smoothstep(.05,.75,t));c=mix(c,tip,smoothstep(.40,1.,t)*(.62+.33*vGu));{float l=abs(gx);c*=.90+.20*pow(max(sin(3.1416*pow(l,.75)),0.),.7)*smoothstep(0.,.3,t)+.05*sign(gx)*smoothstep(0.,.2,l);c*=1.-.22*exp(-gx*gx*90.)*smoothstep(1.,.55,t);}c=mix(c,${lin('#e2ec84')},smoothstep(.78,1.,abs(gx))*smoothstep(.15,.6,t)*.38);c*=mix(vec3(1.),vec3(.60,.62,.55),vS);c*=mix(vec3(.92,.97,.95),vec3(1.06,1.03,.95),vR);/* blades run together into one soft sheet further off */c=mix(c,mix(g0*1.06,tip,.10+.34*t),smoothstep(9.,30.,distance(vWP,cameraPosition))*.62);diffuseColor.rgb=mix(g0*1.05,c,mix(.35,1.,vK));}`, shade: `mix(${GRASS_SH},${lin('#aac85e')},vT*vT*.5)`, rim: '.0', spec: '.0', warm: '.12', wrap: '.15',
    extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),3.)*vT*.30*band;'
  });
  /* the short grass between the long blades: small and close together, only near the camera */
  M.lawn = toon({ side: T.DoubleSide, }, {
    key: 'lawn6p', leaf: 1, uniforms: M.lU = { uGS: { value: .16 }, uGN: { value: 96 }, uGC: { value: V() } },
    vPars: 'attribute vec3 aG;varying float vT,vX,vS,vR,vE;varying vec2 vW;uniform sampler2D tH,tN;uniform vec3 uHM,uGC;uniform float uGS,uGN;float hgt;vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}' + FLOW,
    vNorm: 'objectNormal=vec3(0.,1.,0.);',
    vert: `{float span=uGN*uGS;vec2 c=(aG.xy+.5)*uGS;c+=floor((uGC.xz-c)/span+.5)*span;vec2 id=floor(c/uGS+.01),r=h2(id+7.);vec2 w=c+(r-.5)*uGS*1.3;vec4 H=texture2D(tH,w*uHM.x+uHM.y);
      float e=smoothstep(span*.5,span*.26,length(w-uGC.xz)),n=texture2D(tN,w*.09).g;float k=smoothstep(.10,.45,H.g)*e*(.55+.55*r.x+.75*smoothstep(.45,.62,n))*mix(.05,1.,smoothstep(.7,2.,length(vec3(w.x,H.r,w.y)-cameraPosition)));
      float a=flow(w)+(r.y-.5)*1.5,ca=cos(a),sa=sin(a);vec3 p=position*k;p.xz=mat2(ca,sa,-sa,ca)*p.xz;float gu=smoothstep(.38,.66,texture2D(tN,w*.016-vec2(uTime*.040,uTime*.022)).g);
      hgt=p.y;transformed=vec3(w.x+p.x+hgt*.22*gu,H.r+hgt-.012,w.y+p.z+hgt*.14*gu);vT=uv.y;vX=uv.x*2.-1.;vE=e*smoothstep(.10,.8,length(position)>0.?k:0.);{float cu=smoothstep(.34,.66,texture2D(tN,w*.31).g);transformed.y+=(cu-.35)*.075*e*smoothstep(.2,.6,k);vR=cu*.72+r.x*.28;}vS=H.a;vW=w;if(k<.05)transformed.y-=5.;}`,
    world: PUSH('vec3(vW.x,texture2D(tH,vW*uHM.x+uHM.y).r-.012,vW.y)', '7.', 0), fPars: 'varying float vT,vX,vS,vR,vE;varying vec2 vW;' + MEADOW,
    frag: `{vec3 c=meadow(vW),g0=c;c=mix(c*vec3(.34,.50,.50),c*.98,smoothstep(0.,.62,vT));c=mix(c,mix(g0*1.30,${lin('#dce672')},.50),smoothstep(.55,1.,vT)*.75*(.35+.65*vR));c*=mix(.90,1.08,smoothstep(-.3,.3,vX));c*=mix(vec3(1.),vec3(.60,.62,.55),vS);c*=mix(vec3(.66,.80,.84),vec3(1.14,1.07,.92),vR);diffuseColor.rgb=mix(g0,c,smoothstep(0.,.5,vE));}`, shade: `mix(${GRASS_SH},${lin('#aac85e')},vT*vT*.4)`, rim: '.0', spec: '.0', warm: '.12', wrap: '.15',
    extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),3.)*vT*.22*band;'
  });
  /* blossom: heaps of soft lobes, a little light coming through where the sun stands behind them */
  const CAN = far => ({ key: 'canopy5' + (far ? 'f' : ''), uniforms: TILE, vPars: 'float hgt;',
    world: far ? '' : `float ph=wPos.x*.13+wPos.z*.11;wPos.xyz+=vec3(sin(uTime*.9+ph),sin(uTime*1.3+ph*2.)*.6,cos(uTime*.8+ph))*.10*uWind*smoothstep(.4,3.,position.y);`,
    frag: (far ? '' : `if(${DITHER}>min(smoothstep(uFade.x,uFade.y,length(vWP-cameraPosition)),${CLEAR}))discard;`) + `{vec3 a=pow(abs(inverseTransformDirection(normalize(vNormal),viewMatrix)),vec3(3.));a/=a.x+a.y+a.z;vec3 p=vWP*${far ? '.16' : '.30'};vec2 d=texture2D(tCro,p.zy).rg*a.x+texture2D(tCro,p.xz).rg*a.y+texture2D(tCro,p.xy).rg*a.z;float k=mix(d.x,d.y,smoothstep(-.04,.10,diffuseColor.g-diffuseColor.r))*2.;diffuseColor.rgb*=mix(1.,k,.62);diffuseColor.rgb+=diffuseColor.rgb*smoothstep(1.25,1.7,k)*.25;}`, fPars: 'uniform vec3 uPlayer;uniform sampler2D tCro;',
    shade: 'base*vec3(.52,.32,.66)+lum*vec3(.01,.03,.07)', wrap: '.45', warm: '.30', rim: '.34', spec: '.07', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.22+base*uNight*.10;' });
  M.canopy = toon({ vertexColors: true }, CAN(0)); M.canopyFar = toon({ vertexColors: true }, CAN(1));
  /* a painted tree: the pink of its blossom takes the colour of the grove, everything else keeps its own */
  /* bark: long soft folds that climb the trunk and lean round it, pressed in where they meet */
  const BARK = `if(gB>.01){float an=atan(vO.z,vO.x)/6.2832,wv=texture2D(tN,vec2(an*2.+vO.y*.35,vO.y*.9)).g-.5,q=an*9.+vO.y*2.6+wv*2.4,w=fwidth(q);if(w<.16){float f=abs(fract(q)-.5)*2.,z=gB*smoothstep(.16,.05,w)*smoothstep(.05,.40,abs(normal.z)),h=(.5+.5*cos(f*3.14159))*.030*z;
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(h),dFdy(h))*1.5;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));diffuseColor.rgb*=mix(1.,mix(1.06,.76,smoothstep(.55,1.,f)),z);}}`;
  M.blossomTree = far => toon({ map: far ? PROP.paineira.low : PROP.paineira.map }, { key: 'ptree10' + (far ? 'f' : ''), vary: VARIES.kapok, felt: ['4.2', '.62'], uniforms: TILE, ...(far ? {} : { vPars: 'varying vec3 vO;', vert: 'vO=position;', norm: BARK }), fPars: (far ? '' : PREL.pars + 'varying vec3 vO;float gB=0.;') + 'uniform vec3 uPlayer;vec3 ramp(vec3 c,float l,float p){vec3 d=c*mix(c,vec3(1.),.38)*mix(vec3(.50,.60,.46),vec3(.80,.56,.88),p);return l<.55?mix(d,c*.94,smoothstep(0.,.55,l)):mix(c*.94,mix(c,vec3(1.,.93,.86),.34)*1.08,smoothstep(.55,1.,l));}',
    world: far ? '' : `float ph=wPos.x*.13+wPos.z*.11;wPos.xyz+=vec3(sin(uTime*.9+ph),sin(uTime*1.3+ph*2.)*.6,cos(uTime*.8+ph))*.10*uWind*smoothstep(.45,.8,position.y);`,
    frag: (far ? '' : `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;`) + `{vec3 t=texture2D(map,vMapUv).rgb;float k=smoothstep(.40,.58,(t.r-t.g)/max(t.r,.02))*smoothstep(.0,.05,t.b-t.g);${far ? '' : 'gB=(1.-k)*smoothstep(.42,.28,t.g)*smoothstep(.50,.40,vO.y);'}\n#ifdef USE_COLOR\ndiffuseColor.rgb=mix(t*mix(vec3(1.36,1.38,1.95),vec3(1.),smoothstep(.10,.40,t.g)),ramp(vColor,clamp((sqrt(t.g)-.11)/.53,0.,1.),step(vColor.g,vColor.r*.86)),k);\n#endif\n${far ? '' : 'float gr=smoothstep(.0,.12,(t.g-t.r)/max(t.g,.02)+.06);gL=vec3(k,(1.-k)*gr*.8,(1.-k)*(1.-gr)*.7);'}}` + (far ? '' : PREL.frag),
    shade: 'base*vec3(.86,.74,.74)+lum*vec3(.05,.04,.06)', wrap: '.48', warm: '.30', rim: '.34', spec: '.07', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.18+base*uNight*.10;' });
  /* the common tree: its leaves lean toward the colour of the instance, bark, paint and flowers keep their own */
  M.leafTree = far => toon({ map: far ? PROP.tree.low : PROP.tree.map }, { key: 'ltree5' + (far ? 'f' : ''), vary: VARIES.tree, felt: ['2.6', '.50'], uniforms: TILE, fPars: 'uniform vec3 uPlayer;' + (far ? '' : LREL.pars),
    world: far ? '' : `float ph=wPos.x*.13+wPos.z*.11;wPos.xyz+=vec3(sin(uTime*1.1+ph),sin(uTime*1.5+ph*2.)*.5,cos(uTime+ph))*.09*uWind*smoothstep(.5,.85,position.y);`,
    frag: (far ? '' : `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;`) + `{vec3 t=texture2D(map,vMapUv).rgb;float k=smoothstep(-.34,-.18,(t.g-t.r)/max(t.g,.02));\n#ifdef USE_COLOR\nfloat L=dot(t,vec3(.3,.6,.1));float te=smoothstep(.16,.48,t.b/max(t.g,.02));vec3 lf=mix(mix(${lin('#4f8a34')},${lin('#a4c65e')},smoothstep(.04,.34,L)),mix(${lin('#14665c')},${lin('#62bd92')},smoothstep(.02,.26,L)),te)*(.78+.9*L);diffuseColor.rgb=mix(t*1.4,mix((t+vec3(.05,.10,.0)*dot(t,vec3(.4)))*vec3(1.72,1.80,1.75),lf,.72)*vColor,k);\n#endif\n${far ? '' : 'float fl=smoothstep(.24,.40,(t.r-t.g)/max(t.r,.02))*smoothstep(.55,.8,t.r);gL=vec3(0.,k*max(smoothstep(.47,.52,vOP.y),smoothstep(.34,.14,t.b/max(t.g,.02))),(1.-k)*(1.-fl));'}}` + (far ? '' : LREL.frag),
    shade: 'base*vec3(.74,.72,.62)+lum*vec3(.04,.06,.04)', wrap: '.50', warm: '.24', rim: '.32', spec: '.06', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.16+base*uNight*.10;' });
  /* the palm: broad soft leaves on a leaning ringed trunk, with fruit */
  M.palm = far => toon({ map: far ? PROP.palm.low : PROP.palm.map }, { key: 'palm' + (far ? 'f' : ''), calm: '.8', vary: VARIES.palm, fPars: 'uniform vec3 uPlayer;',
    world: far ? '' : `float ph=wPos.x*.21+wPos.z*.17,sy=smoothstep(.55,1.,position.y)*(.4+length(position.xz));wPos.xyz+=vec3(sin(uTime*1.15+ph),sin(uTime*1.9+ph*2.+position.x*5.)*.7,cos(uTime+ph))*.20*uWind*sy;`,
    frag: (far ? '' : `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;`) + `{vec3 t=diffuseColor.rgb;float k=smoothstep(.58,.76,t.g/max(t.r,.02))*smoothstep(.62,.40,t.b/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.22,1.48,1.50),t*vec3(.70,1.50,1.30),k);}`,
    shade: 'base*vec3(.60,.60,.64)+lum*vec3(.02,.04,.05)', wrap: '.45', warm: '.24', rim: '.30', spec: '.07', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.22+base*uNight*.08;' });
  /* thick smooth leaves that shine a little: the strap plants by the paths, the slim palm */
  M.strap = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'strap4', vary: VARIES.herb, leaf: 1, vPars: 'attribute vec2 aLeaf;varying vec2 vLeaf;', vert: 'vLeaf=aLeaf;', fPars: 'varying vec2 vLeaf;',
    frag: `if(vLeaf.x>.5){float t=vLeaf.x-1.,e=abs(vLeaf.y),s=(t*1.05-e*.17)*8.5,w=fwidth(s),v=abs(fract(s)-.5)*2.,near=1.-smoothstep(.12,.45,w);/* a pale rib, side veins that sweep to the tip, and a soft cushion between each two */
      float side=smoothstep(.05,.22,e)*smoothstep(1.,.80,e)*smoothstep(.10,.24,t)*smoothstep(1.,.86,t)*near,rib=smoothstep(.085,.045,e)*smoothstep(1.,.8,t);
      diffuseColor.rgb*=1.+side*(.13-.30*smoothstep(.62,.98,v));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.28,1.12)+vec3(.03,.045,.01),rib*.75);}`, world: SWAY('.05') + PUSH(AT(ROOT), '1.05'),
    shade: 'base*vec3(.60,.76,.62)+lum*vec3(.02,.06,.06)', wrap: '.62', warm: '.08', rim: '.20', spec: '.10', extra: LEAFLIT + 'c+=base*pow(max(dot(-vd,uSunDir),0.),3.)*.30;' });
  M.palmS = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'palmS3', calm: '1.', vary: VARIES.herb, leaf: 1, fPars: 'uniform vec3 uPlayer;', world: `float ph=wPos.x*.21+wPos.z*.17,sy=smoothstep(4.4,6.6,position.y)*(.2+length(position.xz)*.22);wPos.xyz+=vec3(sin(uTime*1.15+ph),sin(uTime*1.9+ph*2.+position.x)*.7,cos(uTime+ph))*.22*uWind*sy;`,
    frag: `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;`, shade: 'base*vec3(.60,.68,.62)+lum*vec3(.02,.05,.05)', wrap: '.58', warm: '.24', rim: '.28', spec: '.14', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.30+base*uNight*.08;' });
  /* flowering plants: the same for their leaves; the flowers are coral, or violet or golden where the instance colour goes past 1.2 */
  M.plants = (far, P = PROP.plants, bare) => toon({ map: far ? P.low : P.map }, { key: (P === PROP.shroomglow ? 'shroom2' : P === PROP.flower ? 'bloomS1' : P === PROP.fern ? 'fern1' : bare ? 'plantsB' : 'plants3') + (far ? 'f' : ''), vary: VARIES.plants, fPars: 'uniform vec3 uPlayer;',
    world: far ? '' : `float ph=wPos.x*.7+wPos.z*.6;wPos.xyz+=vec3(sin(uTime*1.7+ph),0.,cos(uTime*1.4+ph))*.07*uWind*position.y*position.y;` + PUSH(AT('vec4(0.,0.,0.,1.)'), '.60'),
    frag: (far ? '' : `if(${DITHER}>min(smoothstep(.30,.95,length(vWP-cameraPosition)),${CLEAR}))discard;`) + (P === PROP.shroomglow ? `{vec3 t=texture2D(map,vMapUv).rgb;float r=max(t.r,.02),k=smoothstep(1.5,2.3,t.b/r)*smoothstep(1.4,2.1,t.g/r),L=max(t.g,t.b);diffuseColor.rgb=t*1.25;/* the caps glow, their rims and gills most of all */totalEmissiveRadiance+=t*vec3(.7,1.15,1.1)*k*uGlow*(.10+1.1*smoothstep(.34,.80,L))*(.85+.15*sin(uTime*1.4+vWP.x));}` : (P === PROP.flower ? `{vec3 t=texture2D(map,vMapUv).rgb;float k=smoothstep(.12,.30,(t.g-max(t.b,t.r*.72))/max(t.g,.02))*step(t.r,t.g*1.25),L=dot(t,vec3(.3,.6,.1));vec3 lf=mix(${lin('#2f7a3e')},${lin('#a8cc50')},smoothstep(.03,.34,L))*(.85+.8*L);diffuseColor.rgb=mix(t*vec3(1.20,1.17,1.18),lf*1.12,k);}` : P === PROP.fern ? `{float L=max(dot(texture2D(map,vMapUv).rgb,vec3(.3,.6,.1)),.09);/* teal at the heart, fresh green at the tips */diffuseColor.rgb=mix(mix(${lin('#1f6a4c')},${lin('#5a9c3c')},smoothstep(.06,.22,L)),${lin('#a9cc4c')},smoothstep(.20,.52,L))*(.86+.30*L);}` : `{vec3 t=texture2D(map,vMapUv).rgb;float k=smoothstep(-.34,-.14,(t.g-t.r)/max(t.g,.02));vec3 f=t*1.35;vec3 tint=vec3(1.);\n#ifdef USE_COLOR\ntint=min(vColor,vec3(1.12));float red=smoothstep(.45,.62,1.-t.g/max(t.r,.02));f=mix(f,vColor.b>1.2?vec3(t.r*.80,t.g*1.1,t.r*1.12)*1.35:vColor.r>1.2?vec3(t.r,t.r*.62+t.g*.2,t.b*.5)*1.45:f,red);\n#endif\nfloat L=dot(t,vec3(.3,.6,.1));vec3 lf=mix(${lin('#2f7a3e')},${lin('#aace55')},smoothstep(.02,.30,L))*(.80+1.1*L);${bare ? `f=${lin('#4d8a3a')}*(.7+t.r*.5);` : ''}diffuseColor.rgb=mix(f,mix((t+vec3(.02,.09,.02)*dot(t,vec3(.4)))*vec3(1.45,1.85,1.6),lf,.62)*tint,k);}`)),
    shade: 'base*vec3(.78,.82,.68)+lum*vec3(.05,.08,.06)', wrap: '.58', warm: '.16', rim: '.28', spec: '.07', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),4.)*.20;' });
  [M.propRock, M.propRockFar] = [PROP.rock.map, PROP.rock.low].map(map => toon({ map }, { key: 'prock3', moss: 1, uniforms: TILE, felt: ['1.7', '.55', '1.'], vary: VARIES.rock, frag: '{vec3 t=diffuseColor.rgb;float g=smoothstep(.0,.2,(t.g-t.b)/max(t.g,.02)-.5);float o=dot(t,vec3(.33));diffuseColor.rgb=mix(mix(mix(t,o*vec3(1.22,1.00,.92),.80)*1.72,t*vec3(.92,1.62,1.35),g*step(t.r,t.g*1.6)),t*1.25,smoothstep(1.9,2.6,t.r/max(t.g,.02)));}', shade: 'base*vec3(.82,.68,.74)+lum*vec3(.05,.04,.06)', wrap: '.55', warm: '.16', rim: '.26', spec: '.04' }));
  /* the mossy blocks of the wall: clay turns to the violet of the cliffs, moss and flowers keep their own colours */
  [M.propSpire, M.propSpireFar, M.spireHaze] = [PROP.spire.map, PROP.spire.low, PROP.spire.low].map((map, q) => toon({ map }, { key: 'pspire3' + (q > 1 ? 'h' : ''), moss: 1, uniforms: TILE, felt: ['1.9', '.50', '1.'], frag: '{vec3 t=diffuseColor.rgb;float k=smoothstep(.10,.30,(t.r-t.g)/max(t.r,.02))*smoothstep(.45,.75,t.b/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.75,2.25,1.45),mix(t*vec3(1.45,1.50,1.40)+vec3(.035,.025,.03),t*vec3(1.55,1.75,1.60)+vec3(.03,.02,.03),smoothstep(1.25,1.7,t.r/max(t.b,.02))),k);' + (q > 1 ? '/* the ones in the mist keep their violet */diffuseColor.rgb*=mix(vec3(.92,.90,.95),vec3(.40,.29,.66),k*smoothstep(1.7,1.25,t.r/max(t.b,.02)));' : '') + '}', shade: 'base*vec3(.64,.56,.72)+lum*vec3(.02,.03,.06)', wrap: '.45', warm: '.22', rim: '.30', spec: '.05' }));
  [M.propTotem, M.propTotemFar] = [PROP.totem.map, PROP.totem.low].map(map => toon({ map }, { key: 'ptotem5', calm: '.55', moss: 1, uniforms: TILE, felt: ['2.2', '.45', '1.'], vPars: 'varying vec3 vO;', vert: 'vO=position;', fPars: 'varying vec3 vO;', frag: '{vec3 t=diffuseColor.rgb;float g=smoothstep(.30,.55,(t.g-t.b)/max(t.g,.02))*smoothstep(1.35,1.1,t.r/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.55,1.72,1.62),t*vec3(1.55,2.05,1.4),g);float e=step(vO.z,-.10)*smoothstep(.17,.32,min(t.r,t.g))*smoothstep(2.6,2.1,t.r/max(t.g,.02))*smoothstep(.05,.035,abs(vO.y-.685))*smoothstep(.22,.18,abs(vO.x+.03)),p=step(vO.z,-.2)*smoothstep(.10,.03,distance(vO.xy,vec2(.05,.245)));totalEmissiveRadiance+=uNight*(vec3(1.5,.86,.22)*e*(.8+.2*sin(uTime*2.+vWP.x))+vec3(1.,.42,.08)*t*p*.45);}', shade: 'base*vec3(.66,.56,.68)+lum*vec3(.03,.02,.05)', wrap: '.48', warm: '.22', rim: '.30', spec: '.08' }));
  [M.propArch, M.propArchFar] = [PROP.arch.map, PROP.arch.low].map((map, q) => toon({ map }, { key: 'parch3' + q, moss: 1, uniforms: TILE, felt: ['1.9', '.50', '1.'], fPars: q ? '' : INWAY, frag: (q ? '' : `if(${DITHER}>smoothstep(.5,2.2,length(vWP-cameraPosition))*(1.-.85*inWay(vWP)))discard;`) + '{vec3 t=diffuseColor.rgb;float g=smoothstep(.22,.45,(t.g-t.b)/max(t.g,.02))*smoothstep(1.65,1.35,t.r/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.42,1.80,1.72)+vec3(.05,.04,.055),t*vec3(1.35,2.05,1.4)+vec3(.0,.02,.0),g);}', shade: 'base*vec3(.66,.58,.74)+lum*vec3(.03,.03,.06)', wrap: '.48', warm: '.20', rim: '.30', spec: '.05' }));
  [M.propCliff, M.propCliffFar] = [PROP.cliff.map, PROP.cliff.low].map(map => toon({ map }, { key: 'pcliff', moss: 1, uniforms: TILE, felt: ['1.9', '.50', '1.'], vary: VARIES.cliff, frag: '{vec3 t=diffuseColor.rgb;float k=smoothstep(.10,.30,(t.r-t.g)/max(t.r,.02))*smoothstep(.45,.75,t.b/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.05,1.42,1.25),t*vec3(1.38,1.72,2.35),k);}', shade: 'base*vec3(.64,.56,.72)+lum*vec3(.02,.03,.06)', wrap: '.45', warm: '.22', rim: '.30', spec: '.05' }));
  /* standing stones: lilac, with a painted spiral that wakes after dark */
  [M.propMenhir, M.propMenhirFar] = [PROP.menhir.map, PROP.menhir.low].map(map => toon({ map }, { key: 'pmenhir', moss: 1, uniforms: TILE, felt: ['2.2', '.62', '1.'], vary: VARIES.menhir, frag: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4))),.16)*mix(vec3(1.30,1.20,1.16),vec3(.98,1.72,1.0),smoothstep(.62,.42,diffuseColor.b/max(diffuseColor.g,.02))*smoothstep(1.5,1.2,diffuseColor.r/max(diffuseColor.g,.02)));', shade: 'base*vec3(.62,.55,.80)+lum*vec3(.02,.03,.07)', wrap: '.42', warm: '.22', rim: '.32', spec: '.06', extra: 'float gl=smoothstep(.10,.26,base.r-base.b)*smoothstep(.50,.72,base.r)*smoothstep(.45,.60,base.g/max(base.r,.02))*smoothstep(.95,.85,base.g/max(base.r,.02));c+=gl*vec3(1.25,.66,.24)*(.06+.34*uNight);' }));
  /* the bouncing mushroom */
  [M.propMush, M.propMushFar] = [PROP.mushroom.map, PROP.mushroom.low].map(map => toon({ map }, { key: 'pmush4', felt: ['2.4', '.34', '1.'], frag: '{vec3 t=diffuseColor.rgb;diffuseColor.rgb=t*mix(vec3(1.36,1.30,1.30),vec3(1.0,1.70,1.15),smoothstep(.95,1.12,t.g/max(t.r,.02)));}', shade: 'base*vec3(.66,.52,.66)+lum*vec3(.03,.03,.06)', wrap: '.45', warm: '.24', rim: '.34', spec: '.12' }));
  /* the hollow log */
  [M.propLog, M.propLogFar] = [PROP.log.map, PROP.log.low].map(map => toon({ map }, { key: 'plog', moss: 4, uniforms: TILE, felt: ['2.8', '.50', '1.'], frag: 'diffuseColor.rgb*=1.24;', shade: 'base*vec3(.62,.50,.68)+lum*vec3(.02,.02,.06)', wrap: '.42', warm: '.24', rim: '.32', spec: '.06' }));
  /* the lantern of root and gourd: its windows shine by themselves after dark */
  [M.propLamp, M.propLampFar] = [PROP.lantern.map, PROP.lantern.low].map(map => toon({ map }, { key: 'plamp3', felt: ['2.6', '.40', '1.'], fPars: 'uniform vec3 uPlayer;', frag: `if(${DITHER}>min(smoothstep(.6,2.4,length(vWP-cameraPosition)),${CLEAR}))discard;` + 'vec3 tx=diffuseColor.rgb;float lit=smoothstep(.72,.86,tx.r)*smoothstep(.46,.60,tx.g)*smoothstep(.52,.38,tx.b);float og=smoothstep(.30,.75,(tx.r-tx.b)/max(tx.r,.02))*step(tx.g,tx.r)*(1.-lit);diffuseColor.rgb=mix(tx*1.22,mix(tx,vec3(dot(tx,vec3(.4,.5,.1))),.30)*vec3(1.10,1.10,1.20),og);', shade: 'base*vec3(.60,.52,.66)+lum*vec3(.02,.02,.05)', wrap: '.42', warm: '.24', rim: '.32', spec: '.09', extra: 'c=mix(c+lit*vec3(.30,.18,.05),vec3(1.55,1.02,.36),lit*uNight);c+=base*vec3(1.1,.5,.12)*uNight*.35;' }));
  M.halo = new T.ShaderMaterial({ // the air that glows round a lantern
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 vU;varying vec3 vWP;varying float vZ;void main(){vU=position.xy*2.;vec4 v=viewMatrix*instanceMatrix[3];v.xy+=position.xy*4.4;vZ=-v.z;vWP=instanceMatrix[3].xyz;gl_Position=projectionMatrix*v;}',
    fragmentShader: FOG_PARS + 'varying vec2 vU;varying float vZ;void main(){float r=length(vU),a=pow(max(1.-r,0.),2.6);gl_FragColor=vec4(vec3(1.,.55,.18)*a*.62*uNight*smoothstep(1.,4.,vZ)*smoothstep(90.,40.,vZ),1.);}'
  });
  M.teal = new T.ShaderMaterial({ // and round the lit mushrooms, on moss and grass alike
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 vU;varying float vZ;varying vec4 vC;void main(){vU=position.xy*2.;vec4 v=viewMatrix*instanceMatrix[3];v.xy+=position.xy*length(instanceMatrix[0].xyz);v.z+=.5;vZ=-v.z;vC=gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform float uNight;uniform sampler2D tScene;varying vec4 vC;varying vec2 vU;varying float vZ;void main(){float a=pow(max(1.-length(vU),0.),1.7)*smoothstep(0.,1.5,texture2D(tScene,vC.xy/vC.w*.5+.5).a-vZ+.15);gl_FragColor=vec4(vec3(.05,.62,.56)*a*.33*uNight*smoothstep(1.,3.5,vZ)*smoothstep(60.,30.,vZ),1.);}'
  });
  /* the columns of the wall: rose stone with bands painted by hand, and a heavy cap of moss. The colour's red says how much is moss, its green how deep the crease is */
  M.pillar = toon({ vertexColors: true }, { key: 'pillar2', vary: VARIES.pillar, felt: ['.42', '.55', 'smoothstep(.35,.65,vColor.r)'],
    frag: `{float mo=smoothstep(.35,.65,diffuseColor.r),cr=diffuseColor.g,n=texture2D(tN,vWP.xz*.045+vWP.y*.03).g,n2=texture2D(tN,vOP.xz*.31+vOP.y*.17).r,dn=clamp(-vOP.y/4.,0.,1.);
      vec3 st=mix(${lin('#a58aa6')},${lin('#d3aaa6')},smoothstep(.36,.64,n))*mix(1.02,.78,dn);float a=atan(vOP.z,vOP.x),w=.07*sin(a*3.+vVr.x*6.3)+.04*sin(a*5.+vVr.y*6.3),y=vOP.y+w,b=0.;
      b=max(smoothstep(.045,.025,abs(y+1.05+vVr.z*.5)),smoothstep(.03,.015,abs(y+1.24+vVr.z*.5)));b*=smoothstep(.30,.52,n2+.12)*step(.35,vVr.y);{float ce=a*.9549+vVr.x*6.,ci=floor(ce);vec2 q=vec2((fract(ce)-.5)*1.047,y+1.78+vVr.z*.5);if(fract(sin(ci*12.99+vVr.y*78.)*437.5)>.30&&abs(q.y)<.45){float sd=fract(ci*.5)<.5?1.:-1.;q=mat2(.92,.39*sd,-.39*sd,.92)*q;float m=smoothstep(.016,.004,abs(q.x))*step(abs(q.y+.04),.22);
        for(int i=0;i<3;i++){vec2 e=vec2(abs(q.x),q.y-.12+float(i)*.115);e=mat2(.77,-.64,.64,.77)*e;e.x-=.10;m=max(m,smoothstep(1.15,.85,length(e/vec2(.092,.040))));}m=max(m,smoothstep(1.15,.85,length((q-vec2(0.,.25))/vec2(.040,.085))));b=max(b,m*smoothstep(.22,.42,n2+.12));}}st=mix(st,${lin('#f2cdb4')},b*.62);
      vec3 ms=mix(${lin('#7fa83c')},${lin('#c6d25a')},smoothstep(.34,.66,n2*.6+n*.4))*mix(vec3(.62,.74,.66),vec3(1.10,1.08,1.),smoothstep(.4,1.,cr));diffuseColor.rgb=mix(st*mix(.62,1.,cr),ms,mo);}`,
    shade: 'base*vec3(.60,.52,.78)+lum*vec3(.02,.03,.07)', wrap: '.45', warm: '.26', rim: '.30', spec: '.05' });
  [M.propStump, M.propStumpFar] = [PROP.stump.map, PROP.stump.low].map(map => toon({ map }, { key: 'pstump', moss: 3, uniforms: TILE, felt: ['3.2', '.40', '1.'], frag: 'diffuseColor.rgb*=1.36;', shade: 'base*vec3(.76,.66,.72)+lum*vec3(.03,.03,.06)', wrap: '.50', warm: '.22', rim: '.30', spec: '.05' }));
  [M.propBurrow, M.propBurrowFar] = [PROP.burrow.map, PROP.burrow.low].map(map => toon({ map }, { key: 'pburrow', calm: '.85', moss: 3, uniforms: TILE, felt: ['3.2', '.40', '1.'], frag: 'diffuseColor.rgb*=1.36*mix(vec3(.80,.62,.58),vec3(1.),smoothstep(.02,.07,vOP.y));', shade: 'base*vec3(.76,.66,.72)+lum*vec3(.03,.03,.06)', wrap: '.50', warm: '.22', rim: '.30', spec: '.05' }));
  /* the leaf-roofed house: its round window and the ring on the door are gold, the window is lit after dark */
  [M.propHouse, M.propHouseFar] = [PROP.house.map, PROP.house.low].map(map => toon({ map }, { key: XMAS ? 'xmhouse1' : 'phouse7', calm: '.6', moss: XMAS ? 0 : 1, uniforms: TILE, vPars: 'varying vec3 vO;', vert: 'vO=position;', fPars: 'varying vec3 vO;', felt: ['2.6', '.30', '1.'], vary: VARIES.hut, frag: '{vec3 t=diffuseColor.rgb;vec2 pn=vO.xy-' + (XMAS ? 'vec2(-.198,.408)' : 'vec2(-.252,.362)') + ';float w=smoothstep(' + (XMAS ? '.074,.064' : '.066,.054') + ',length(pn*vec2(1.12,1.)))*step(vO.z,0.)*.42*smoothstep(.005,.011,min(abs(pn.x),abs(pn.y)));diffuseColor.rgb=t*1.34;totalEmissiveRadiance+=vec3(1.25,.56,.10)*w*(.14+uNight*2.4);}', shade: 'base*vec3(.76,.64,.76)+lum*vec3(.04,.03,.07)', wrap: '.50', warm: '.24', rim: '.32', spec: '.06', extra: 'c+=base*uNight*.10;' }));
  for (const [n, p] of [['MushHouse', PROP.house_mushroom], ['StumpHouse', PROP.house_stump], ['TwinHouse', PROP.house_twin]]) [M['prop' + n], M['prop' + n + 'Far']] = [p.map, p.low || p.map].map(map => toon({ map }, { key: XMAS && n === 'MushHouse' ? 'xmmush1' : 'pmushh4', calm: '.7', moss: XMAS && n === 'MushHouse' ? 0 : 1, uniforms: TILE, felt: ['2.6', '.30', '1.'], frag: (XMAS && n === 'MushHouse' ? /* the odd crack in the model is filled with wall colour */ `{float d=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(${lin('#c99a72')},diffuseColor.rgb,smoothstep(.012,.05,d));}` : '') + '{vec3 t=diffuseColor.rgb;float w=smoothstep(.52,.70,t.r)*smoothstep(.38,.48,t.g/max(t.r,.02))*smoothstep(.86,.74,t.g/max(t.r,.02))*smoothstep(' + (XMAS && n === 'MushHouse' ? '.10,.05' : '.22,.10') + ',t.b/max(t.r,.02));diffuseColor.rgb=t*1.34;totalEmissiveRadiance+=vec3(1.25,.56,.10)*w*(.14+uNight*2.4);}', shade: 'base*vec3(.76,.64,.76)+lum*vec3(.04,.03,.07)', wrap: '.50', warm: '.24', rim: '.32', spec: '.06', extra: 'c+=base*uNight*.10;' }));
  [M.propConeHouse, M.propConeHouseFar] = [PROP.house_cone.map, PROP.house_cone.low].map(map => toon({ map }, { key: XMAS ? 'xmcone2' : 'pcone2', moss: XMAS ? 0 : 1, uniforms: TILE, vPars: 'varying vec3 vO;', vert: 'vO=position;', fPars: 'varying vec3 vO;', felt: ['2.6', '.30', '1.'], frag: XMAS ? '{vec3 t=diffuseColor.rgb;vec2 pn=vec2(abs(vO.x)-.192,vO.y-.408);float w=smoothstep(.064,.052,length(pn*vec2(1.1,1.)))*step(vO.z,-.05)*smoothstep(.42,.22,t.b)*(.2+.8*smoothstep(.35,.7,t.r));diffuseColor.rgb=t*1.3;totalEmissiveRadiance+=vec3(1.25,.56,.10)*w*(.14+uNight*1.5);}' : '{vec3 t=diffuseColor.rgb;vec2 pn=vec2(abs(vO.x)-.206,vO.y-.437);float w=smoothstep(.066,.052,length(pn*vec2(1.2,1.)))*step(vO.z,-.05)*(.25+.75*smoothstep(.12,.45,t.r));float g=smoothstep(.45,.7,(t.g-t.b)/max(t.g,.02))*smoothstep(1.35,1.1,t.r/max(t.g,.02));diffuseColor.rgb=mix(t*vec3(1.30,1.36,1.24),t*vec3(1.05,1.55,1.2),g);totalEmissiveRadiance+=vec3(1.25,.56,.10)*w*(.14+uNight*1.3);}', shade: 'base*vec3(.76,.64,.76)+lum*vec3(.04,.03,.07)', wrap: '.50', warm: '.20', rim: '.32', spec: '.06', extra: 'c+=base*uNight*.10;' }));
  /* the pumpkin hut: what is painted bright yellow is lit from inside, more so after dark */
  [M.propHut, M.propHutFar] = [PROP.hut.map, PROP.hut.low].map(map => toon({ map }, { key: 'phut', calm: '.7', felt: ['2.6', '.34', '1.'], vary: VARIES.hut, frag: `
    #ifdef USE_COLOR
    diffuseColor.rgb/=vColor;float kd=floor(vColor.b*8.+.5);if(kd<7.5){ // the same house in other colours: only the wall and the cloth change
      vec3 q=pow(diffuseColor.rgb,vec3(.4545));float mx=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b)),sa=(mx-mn)/max(mx,.01),hu=(q.g-q.b)/max(q.r-q.b,.02),L=dot(q,vec3(.3,.59,.11));
      float wa=smoothstep(.55,.66,sa)*smoothstep(.28,.36,hu)*(1.-smoothstep(.68,.78,hu))*smoothstep(.65,.76,q.r)*step(q.g,q.r),cl=smoothstep(.42,.52,sa)*(1.-smoothstep(.16,.26,hu))*smoothstep(.37,.47,q.r)*(1.-smoothstep(.07,.13,q.b-q.g))*step(q.g,q.r);
      vec3 cw=kd<5.5?vec3(.808,.471,.502):kd<6.5?vec3(.478,.627,.361):vec3(.886,.745,.502),cc=kd<5.5?vec3(.235,.518,.518):kd<6.5?vec3(.839,.549,.227):vec3(.471,.361,.627);
      q=mix(q,cw*L/.64,wa);q=mix(q,cc*L/.44,cl*(1.-wa));diffuseColor.rgb=pow(q,vec3(2.2));}
    #endif
    diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.80)*.98;`, shade: 'base*vec3(.58,.46,.70)+lum*vec3(.02,.02,.06)', wrap: '.40', warm: '.24', rim: '.32', spec: '.08', extra: 'float gr=base.g/max(base.r,.02),lit=smoothstep(.62,.76,base.r)*smoothstep(.64,.74,gr)*smoothstep(1.06,.96,gr)*smoothstep(.50,.36,base.b/max(base.r,.02));c+=lit*vec3(1.6,.95,.28)*(.25+1.8*uNight);' }));
  /* shadows of the scenery: they take the same variations; under a crown sunlight falls through in soft patches, fixed to the world as the sun sees it */
  M.depth = {}; for (const [k, v] of Object.entries(VARIES)) { if (k === 'herb' || k === 'flower') continue; const m = M.depth[k] = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), holes = k === 'kapok' || k === 'tree', o = { vary: v }; m.customProgramCacheKey = () => 'depth_' + k; m.onBeforeCompile = s => {
    s.uniforms.uSunDir = U.uSunDir; s.uniforms.tN = U.tN; s.vertexShader = 'varying vec3 vWP,vVr;\n' + VARY + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + varied(o)).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvWP=(modelMatrix*w).xyz;}');
    if (holes) s.fragmentShader = 'varying vec3 vWP;uniform vec3 uSunDir;uniform sampler2D tN;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n{vec3 r=normalize(cross(vec3(0.,1.,0.),uSunDir)),u=cross(uSunDir,r);if(texture2D(tN,vec2(dot(vWP,r),dot(vWP,u))*.040).g>.50)discard;}');
  }; }
  M.trunk = toon({ vertexColors: true }, { key: 'trunk4', uniforms: TILE, frag: `{vec2 a=abs(inverseTransformDirection(normalize(vNormal),viewMatrix)).xz;a=pow(a,vec2(2.));a/=a.x+a.y+.001;float n=(texture2D(tCro,vWP.zy*.34).b*a.x+texture2D(tCro,vWP.xy*.34).b*a.y)*2.;diffuseColor.rgb*=mix(1.,n,.70);if(${DITHER}>min(smoothstep(.12,.55,length(vWP-cameraPosition)),${CLEAR}))discard;}`, fPars: 'uniform vec3 uPlayer;uniform sampler2D tCro;', shade: `base*vec3(.56,.46,.54)+lum*vec3(.05,.04,.06)` });
  M.rock = toon({ vertexColors: true }, { key: 'rock5', uniforms: TILE, fPars: TRI, frag: 'vec3 vc=vec3(1.);' + ROCK.replace(/KK/g, '.24'), norm: LEAN, shade: rockShade });
  M.spire = toon({ vertexColors: true }, { key: 'spire4', uniforms: TILE, fPars: TRI, frag: 'vec3 vc=mix(vec3(1.),vColor.rgb,.35);' + ROCK.replace(/KK/g, '.07'), norm: LEAN, shade: rockShade });
  M.stone = toon({}, { key: 'stone4', uniforms: TILE, fPars: TRI, frag: 'vec3 vc=vec3(1.);' + ROCK.replace(/KK/g, '.3'), norm: LEAN, shade: `mix(${lin('#8f7cb0')},${lin('#5a9446')},smoothstep(.1,.25,base.g-base.r))` });
  M.vc = toon({ vertexColors: true }, { key: 'vc3', frag: GLOWVC + '}' });
  M.arm = toon({ vertexColors: true }, { key: 'arm2', fPars: INWAY, frag: `if(${DITHER}>smoothstep(.7,2.1,length(vWP-cameraPosition))*(1.-.82*inWay(vWP)))discard;` + GLOWVC + '}' }); // what a goblin holds thins out before it can cover the view
  M.toy = toon({ vertexColors: true }, { key: 'toy1', frag: GLOWVC + '}', shade: 'base*vec3(.92,.86,.82)+vec3(.010,.008,.010)', warm: '.16', spec: '.20' }); // what Paina carries keeps its own colours in the shade
  M.plant = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'plant5', vary: VARIES.herb, leaf: 1, world: SWAY('.10') + PUSH(AT(ROOT), '1.3'), frag: GLOWVC + '}', shade: 'base*vec3(.44,.52,.46)+lum*vec3(.03,.07,.05)' });
  /* what stands about a village: barrels, baskets, sacks, flags on a line */
  M.goods = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'goods1', felt: ['7.', '.40', '1.'], shade: 'base*vec3(.74,.62,.74)+lum*vec3(.04,.03,.06)', wrap: '.50', warm: '.22', rim: '.30', spec: '.05', extra: 'c+=base*uNight*.10;' });
  M.roots = toon({ vertexColors: true }, { key: 'roots1', moss: 2, uniforms: TILE, felt: ['1.2', '.40', '1.'], shade: 'base*vec3(.64,.54,.62)+lum*vec3(.03,.03,.05)', wrap: '.42', warm: '.24', rim: '.30', spec: '.05' });
  M.flags = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'flags1', leaf: 1, felt: ['5.', '.34', '1.'], vPars: 'attribute float aF;', world: 'wPos.xyz+=vec3(sin(uTime*1.7+wPos.x*1.3+wPos.z),0.,cos(uTime*1.4+wPos.z*1.1))*aF*.16*uWind;', shade: 'base*vec3(.78,.64,.76)', wrap: '.60', warm: '.20', rim: '.20', spec: '.0', extra: 'c+=base*pow(max(dot(-vd,uSunDir),0.),3.)*.35+base*uNight*.10;' });
  /* a chimney's smoke: soft balls that rise, swell and thin out; the red of each says how far along it is */
  M.smoke = toon({ vertexColors: true }, { key: 'smoke5', world: `{float q=fract(uTime*.07+color.r),z=smoothstep(0.,.10,q)*(.16+.46*q);vec3 o=(modelMatrix*instanceMatrix[3]).xyz;float w=uTime*.5+o.x+q*5.;wPos.xyz=o+position*z*mix(1.,.55,q)+position*vec3(z*.45,0.,z*.45)*q+vec3(q*q*1.7+sin(w)*.18*q,q*2.7,q*q*.8+cos(w*.8)*.18*q);}`, frag: `{float q=fract(uTime*.07+vColor.r),e=dot(normalize(vNormal),normalize(vViewPosition));diffuseColor=vec4(${lin('#f8eef4')},pow(clamp(e,0.,1.),1.7)*(1.-smoothstep(.30,1.,q))*.66);}`, shade: 'base*vec3(.94,.86,1.)', wrap: '1.1', warm: '.16', rim: '.0', spec: '.0' }); M.smoke.transparent = true; M.smoke.depthWrite = false;
  M.petal = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'petal7', vary: VARIES.flower, leaf: 1, frag: 'diffuseColor.rgb*=1.-.20*smoothstep(.55,.95,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));', world: SWAY('.12') + PUSH(AT(ROOT), '1.75'), shade: 'base*vec3(.80,.68,.86)', wrap: '.55', spec: '.05', extra: LEAFLIT });
  /* what floats rides the swell and the ripples */
  M.lily = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'lily1', leaf: 1, world: `{vec2 su=(wPos.xz-uSim.xy)*uSim.z+.5;float rp=max(abs(su.x-.5),abs(su.y-.5))<.49?texture2D(tSim,su).r:0.;wPos.y+=clamp(rp,-.6,.6)*.35+.025*sin(uTime*1.3+wPos.x*.8+wPos.z*.6);wPos.xz+=.05*sin(uTime*.5+instanceMatrix[3].xz);}`, shade: 'base*vec3(.56,.60,.72)+lum*vec3(.02,.05,.07)', wrap: '.4', warm: '.20', spec: '.12' });
  M.lilyS = far => toon({ map: far ? PROP.lily.low : PROP.lily.map }, { key: 'lilyS3', world: `{vec2 su=(wPos.xz-uSim.xy)*uSim.z+.5;float rp=max(abs(su.x-.5),abs(su.y-.5))<.49?texture2D(tSim,su).r:0.;wPos.y+=clamp(rp,-.6,.6)*.35+.025*sin(uTime*1.3+wPos.x*.8+wPos.z*.6);wPos.xz+=.05*sin(uTime*.5+instanceMatrix[3].xz);}`, frag: `{vec3 t=diffuseColor.rgb;float k=smoothstep(.0,.16,(t.g-t.r)/max(t.g,.02)+.10),L=dot(t,vec3(.3,.6,.1));diffuseColor.rgb=mix(t*vec3(1.20,1.32,1.38)+vec3(.02,.03,.05),mix(t*vec3(1.35,1.45,1.3),mix(${lin('#2f8a6c')},${lin('#a6cc52')},smoothstep(.10,.38,L))*(.88+.6*L),.74),k);}`, shade: 'base*vec3(.76,.64,.66)+lum*vec3(.03,.05,.07)', wrap: '.5', warm: '.18', rim: '.28', spec: '.16' });
  M.wing = toon({ vertexColors: true, side: T.DoubleSide }, { key: 'wing4', leaf: 1, extra: 'c=mix(c,base*vec3(1.35,1.30,.60)*uSunCol,.62*step(dot(wn,vec3(0.,1.,0.)),0.));' });
  M.glow = toon({ vertexColors: true }, { key: 'glow4', frag: `totalEmissiveRadiance+=vColor.rgb*vColor.rgb*uGlow*(.22+.9*pow(1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),1.6))*(.8+.2*sin(uTime*1.4+vWP.x+vWP.z*1.3));` });
  M.plush = toon({ vertexColors: true }, { key: 'plush3', rim: '.55', spec: '.05', warm: '.30', uniforms: PLUSH, fPars: 'uniform float uWet;', frag: 'diffuseColor.rgb*=.95-.22*uWet;', shade: `base*mix(${lin('#e6dcf8')},vec3(.5,.42,.72),step(lum,.35))`, extra: `c*=mix(${lin('#e0d2f8')},vec3(1.),smoothstep(-.7,.35,wn.y));` });
  /* painted figures: the colour comes from the figure's own skin; the drawing already holds soft shading, so the light adds shape without crushing it */
  const SKIN = { shade: 'base*mix(vec3(.60,.50,.80),vec3(.50,.42,.72),step(lum,.35))+vec3(.010,.006,.030)', wrap: '.40', rim: '.42', spec: '.07', warm: '.28' };
  /* Paina's own skin. The face is moved here: the cheeks swell with breath (uPuff) and a drawn expression goes over the painted face (uFace). vRP is the point on the resting figure. */
  M.plushSkin = (map, blow) => toon({ map }, Object.assign({}, SKIN, { key: blow ? 'plushblow' : 'plushskin', uniforms: PLUSH, shade: '(base*vec3(1.24,1.26,1.04)+vec3(.014,.012,.012))*mix(vec3(1.),vec3(2.45,2.20,2.05),uNight)', rim: '(.30+.95*uNight)', warm: '.12', spec: '.05', // rosy white: the warm sun must not turn her yellow
    vPars: 'uniform float uPuff;varying vec3 vRP;varying float vPf;',
    vert: `vRP=position;float uPuffK=${blow ? 'uPuff-1.' : '0.'};{vec3 q=vec3(abs(position.x)-.112,position.y-.596,(position.z+.190)*.7);float k=exp(-dot(q,q)/.0044)*step(position.z,.0)*${blow ? '(1.-smoothstep(.618,.642,position.y))' : '1.'};vPf=k*uPuffK;transformed+=normalize(vec3(sign(position.x)*.70,-.05,-.70))*vPf*.078;}`,
    fPars: 'uniform float uWet,uFace;uniform sampler2D tFace;varying vec3 vRP;varying float vPf;',
    /* the face drawings (tools/refs/hero_shut, _roar, _happy, _hurt) are laid over the front of the head */
    frag: `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.,.72,.66),clamp(vPf,0.,1.)*.35);
      ${blow ? 'if(vRP.z<-.10){vec2 e=vec2(abs(vRP.x+.007)-.087,vRP.y-.672);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.70,.64),1.-smoothstep(.55,1.,length(e/vec2(.034,.050))));if(uFace<.5){float o=length(e/vec2(.0150,.0262));vec3 b=mix(vec3(.060,.016,.007),vec3(.200,.062,.026),smoothstep(.010,-.022,e.y));b+=vec3(.35,.27,.22)*(1.-smoothstep(.4,1.,length((vec2(vRP.x,e.y)-vec2(sign(vRP.x)*.087-.003,.013))/vec2(.0040,.0062))));diffuseColor.rgb=mix(diffuseColor.rgb,b,1.-smoothstep(.93,1.04,o));}}' : 'if(vRP.z<-.05){float r=length(vec2(abs(vRP.x+.0015)-.1275,vRP.y-.6165)/vec2(.0235,.0150));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.70,.64),1.-smoothstep(1.3,1.7,r));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.31,.27),.9*(1.-smoothstep(.82,1.1,r)));}'}if(uFace>.5&&vRP.z<-.10){vec2 q=vec2((176.5-(vRP.x+.0032)*1047.)/344.,(47.-(vRP.y-${blow ? '.675' : '.654'})*1080.)/172.);if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99){float k=uFace-1.;vec4 d=texture2D(tFace,vec2((q.x+mod(k,2.))*.5,(q.y+floor(k*.5))*.5));diffuseColor.rgb=mix(diffuseColor.rgb,d.rgb,d.a);}}
      diffuseColor.rgb*=vec3(1.,1.03,1.20)*(1.-.25*uWet);` }));
  M.cloth = map => toon({ map, side: T.DoubleSide }, Object.assign({}, SKIN, { key: 'cloth2', extra: 'c+=base*uNight*.16;' }));
  M.gobSkin = map => patch(new T.MeshLambertMaterial({ map }), { key: 'gobskin3', toon: 1, frag: `if(${DITHER}>1.-.5*inWay(vWP))discard;` + '{vec3 t=pow(diffuseColor.rgb,vec3(.80))*vec3(1.16,1.18,1.08);float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b)),cl=smoothstep(.66,.77,(hi-lo)/max(hi,.02))*smoothstep(.0,.08,t.r-max(t.g,t.b)*1.15),sk=smoothstep(.0,.10,(t.g-t.r)/max(t.g,.02)+.05)*(1.-cl);t=mix(t,uCloth.rgb*dot(t,vec3(.5,.35,.15))*2.6,cl*uCloth.a);t*=mix(vec3(1.),uSkin,sk);' + (XMAS ? 'if(uCloth.a>1.5)t=uCloth.rgb*(.25+2.4*pow(dot(diffuseColor.rgb,vec3(.4,.45,.15)),.6));' + XMAS.FROST : '') + 'diffuseColor.rgb=t;}', uniforms: { uCloth: { value: new T.Vector4(1, 1, 1, 0) }, uSkin: { value: new T.Vector3(1, 1, 1) }, uFlash: { value: 0 }, uTint: { value: new T.Color(0, 0, 0) }, uFrost: { value: 0 } }, fPars: INWAY + 'uniform float uFlash,uFrost;uniform vec3 uTint,uSkin;uniform vec4 uCloth;', light: TOON(Object.assign({}, SKIN, { shade: 'base*vec3(.74,.70,.84)+vec3(.012,.010,.028)', warm: '.16', extra: 'fr*=smoothstep(-.30,-.02,dot(vd,wn));/* a fold turned right away from the eye is no outline */c+=uNight*(vec3(.42,.60,.98)*fr*fr*(.35+.65*up)*.62+base*vec3(.13,.13,.15));c+=uTint*(fr+.22);c=mix(c,vec3(1.6,1.35,1.1),uFlash);' })) });
  M.gobKey = () => patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    key: 'gob3', toon: 1, uniforms: { uFlash: { value: 0 }, uTint: { value: new T.Color(0, 0, 0) } }, fPars: 'uniform float uFlash;uniform vec3 uTint;', frag: GLOWVC + '}',
    light: TOON({ shade: 'base*vec3(.55,.50,.80)+vec3(.012,.008,.035)', extra: 'c+=uTint*(fr+.22);c=mix(c,vec3(1.6,1.35,1.1),uFlash);' })
  });
  if (XMAS) XMAS.materials(toon);
  M.sky = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vWP;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    fragmentShader: FOG_PARS + `uniform vec3 uSkyTop,uSkyMid,uCloud,uCloudSh;uniform sampler2D tSky;
    void main(){vec3 v=normalize(vWP-cameraPosition);float y=v.y,sd=dot(v,uSunDir),s=max(sd,0.);
      vec3 hor=mix(uFogCol,uFogSun,pow(sd*.5+.5,6.)*.75);vec3 col=mix(hor,uSkyMid,smoothstep(-.02,.16,y));col=mix(col,uSkyTop,smoothstep(.06,.75,y));
      vec2 st=v.xz/(1.+max(y,0.))*70.,si=floor(st);float sh=fract(sin(dot(si,vec2(12.98,78.23)))*43758.5);col+=uNight*step(.975,sh)*smoothstep(.32,.0,length(fract(st)-.5))*(.6+.4*sin(uTime*2.+sh*90.))*smoothstep(.05,.3,y)*vec3(1.,.95,.85);
      col+=uFogSun*(pow(s,14.)*.22+pow(s,60.)*.25);col=mix(col,mix(mix(uFogSun,vec3(1.),.34)*1.25,vec3(.92,.97,1.),smoothstep(.5,1.,uNight)),smoothstep(mix(.9982,.9968,uFogSun.r*(1.-uFogSun.b)*1.4),mix(.9987,.9974,uFogSun.r*(1.-uFogSun.b)*1.4),sd));
      float az=atan(v.x,v.z)/6.28318+uTime*.0004;vec3 k=textureLod(tSky,vec2(az,clamp(1.-asin(clamp(y,0.,1.))/1.15,.002,.995)),0.).rgb;
      float cv=smoothstep(.35,.65,k.b)*smoothstep(.985,.93,1.-asin(clamp(y,0.,1.))/1.15);float cl=k.r/max(k.b,.01);vec3 cc=mix(uCloudSh*.96,mix(uCloudSh,uCloud,.62),smoothstep(.12,.62,cl));cc=mix(cc,uCloud*.97,smoothstep(.50,.98,cl));cc=mix(hor,cc,smoothstep(-.04,.16,y)*.55+.45)+uFogSun*pow(s,10.)*.18;col=mix(col,cc,cv);
      float a=atan(v.x,v.z)/6.28318;float r0=.055+.085*texture2D(tN,vec2(a*3.,.21)).g+.02*texture2D(tN,vec2(a*9.,.83)).g,r1=.015+.075*texture2D(tN,vec2(a*4.,.51)).g+.012*texture2D(tN,vec2(a*18.,.3)).g;
      col=mix(col,mix(uSkyMid,uCloudSh,.45),smoothstep(.0015,-.0015,y-r0));col=mix(col,mix(uSkyMid,uCloudSh,.8)*.94,smoothstep(.0015,-.0015,y-r1));
      col=mix(col,hor,smoothstep(.05,-.03,y));gl_FragColor=vec4(col,1.);}`
  });
  /* the sea of mist below the overlook: plump two-tone billows */
  M.sea = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vWP;varying vec4 vC;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;vC=projectionMatrix*viewMatrix*vec4(vWP,1.);gl_Position=vC;}',
    fragmentShader: FOG_PARS + `uniform sampler2D tScene;uniform vec3 uCloud,uCloudSh;varying vec4 vC;
    float bil(vec2 p){vec2 w=vec2(uTime*.0011,uTime*.0006);return texture2D(tN,p*.0021+w).g*.6+texture2D(tN,p*.0068-w*1.7).b*.4;}
    void main(){vec3 V=vWP-cameraPosition;float dist=length(V);V/=dist;vec2 uv=vC.xy/vC.w*.5+.5;float sd=texture2D(tScene,uv).a;
      vec3 q=vWP;float h=bil(q.xz);for(int i=0;i<3;i++){q=vWP-V*(h-.55)*26./max(-V.y,.16);h=mix(h,bil(q.xz),.6);}
      vec2 l=normalize(uSunDir.xz)*16.;float lit=smoothstep(.30,.62,.5+(h-bil(q.xz+l))*4.2);vec3 c=mix(uCloudSh,uCloud,lit);float s=pow(max(dot(V,uSunDir)*.5+.5,0.),6.);c=mix(c,mix(uFogCol,uFogSun,s*.75),smoothstep(120.,760.,dist)*.75);
      gl_FragColor=vec4(c,clamp((sd-vC.w)*.05*(.5+h),0.,1.));}`
  });
  /* water: turquoise by depth, drawn foam lines at the shore, and sparkles */
  /* water: clear over the sand, deep turquoise further out, long soft swells, the world mirrored in it, foam that laps the shore,
     boils under the falls and runs out in rings from whoever wades through */
  M.water = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vWP;varying vec4 vC;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;vC=projectionMatrix*viewMatrix*vec4(vWP,1.);gl_Position=vC;}',
    fragmentShader: FOG_PARS + (XMAS ? LOBES : '') + `uniform float uMir;uniform vec3 uSkyMid,uSkyTop,uCloud,uSim,uFall[2];uniform vec4 uEdge;uniform sampler2D tScene,tSim;uniform mat4 projectionMatrix;varying vec4 vC;
    void main(){{float er=length(vWP.xz);if(er>90.&&dot(vWP.xz/er,uEdge.xy)>.5&&(dot(vWP.xz,uEdge.xy)>uEdge.z||abs(dot(vWP.xz,vec2(uEdge.y,-uEdge.x))-uEdge.w)>7.6))discard;} // past the cliff there is no river
      vec3 V=vWP-cameraPosition;float dist=length(V);V/=dist;vec2 uv=vC.xy/vC.w*.5+.5;float ld=vC.w;vec2 p=vWP.xz;float t=uTime,calm=smoothstep(70.,12.,dist);
      vec4 a=texture2D(tN,p*.055+vec2(t*.010,-t*.018)),b=texture2D(tN,p*.13+vec2(-t*.017,-t*.024)+.37),f=texture2D(tN,p*.36+vec2(t*.03,-t*.05)+a.g*.12);
      vec2 w=(vec2(a.g,b.g)-.5)*.75+(vec2(b.r,a.r)-.5)*.10+(vec2(f.g,f.r)-.5)*.16*calm;
      vec2 su=(p-uSim.xy)*uSim.z+.5;float rp=0.;if(max(abs(su.x-.5),abs(su.y-.5))<.49){float e=.0079;rp=texture2D(tSim,su).r;float q0=texture2D(tSim,su+e).r,q1=texture2D(tSim,su-e).r,q2=texture2D(tSim,su+vec2(e,-e)).r,q3=texture2D(tSim,su+vec2(-e,e)).r;w+=vec2(q0+q2-q1-q3,q0+q3-q1-q2)*1.2;}
      vec3 N=normalize(vec3(-w.x*.42,1.,-w.y*.42));
      vec2 off=N.xz*.11/(1.+ld*.07);off*=min(1.,.016/(length(off)+1e-4));vec4 sc=texture2D(tScene,uv+off);if(sc.a<ld)sc=texture2D(tScene,uv);
      float dd=max(sc.a-ld,0.)*max(-V.y,.10);float dk=smoothstep(.10,2.6,dd+(a.g-.5)*.4);
      vec3 body=mix(${lin('#62dccb')},mix(${lin('#23a3b4')},${lin('#1c7fa6')},smoothstep(.4,1.,dk)),smoothstep(0.,.6,dk))*mix(vec3(1.),uSunCol,.7)*mix(vec3(1.),uShT,uNight*.55);
      float ca=1.-abs(texture2D(tN,p*.21+N.xz*.12+vec2(t*.016,t*.012)).g+texture2D(tN,p*.25-vec2(t*.018,t*.010)+.5).g-1.)*7.;vec3 bed=sc.rgb*vec3(.70,.98,.94)+max(ca,0.)*max(ca,0.)*uSunCol*.20*smoothstep(1.6,.2,dd)*calm; // light dancing on the sand
      vec3 c=mix(bed,body,clamp(.18+dd*.95,0.,.94));
      /* the mirror: a short march along the reflected ray through the picture already drawn */
      float fr=.05+.95*pow(1.-max(dot(-V,N),0.),4.);vec3 R=reflect(V,normalize(vec3(N.x*.55,1.,N.z*.55)));R.y=abs(R.y)+.02;vec3 sky=mix(mix(uSkyMid,uCloud,.30),uSkyTop,smoothstep(.08,.65,R.y));float s=1.+dist*.05,hit=0.;vec3 mir=sky;
      if(uMir>.5)for(int i=0;i<9;i++){vec4 q=projectionMatrix*viewMatrix*vec4(vWP+R*s,1.);vec2 k=q.xy/q.w*.5+.5;if(k.x<0.||k.x>1.||k.y>1.)break;vec4 g=texture2D(tScene,k);if(g.a<q.w&&g.a>ld*.9){hit=smoothstep(.2,.8,R.y*s)*smoothstep(0.,.08,k.x)*smoothstep(1.,.92,k.x)*smoothstep(1.,.86,k.y);mir=mix(sky,min(g.rgb,vec3(1.6)),hit);break;}s*=1.62;}
      c=mix(c,mir,clamp(fr*1.15+.06,0.,.72));{vec3 G=reflect(V,normalize(vec3(N.x*1.5,1.,N.z*1.5)));float g=max(dot(normalize(G*vec3(1.,.55,1.)),normalize(uSunDir*vec3(1.,.55,1.))),0.);c+=uFogSun*uSunCol*min(pow(g,40.)*.16+pow(g,260.)*1.4*smoothstep(.46,.66,f.r),.75);} // the path of the sun on the water
      float cr=smoothstep(.10,.30,w.x*N.z*4.+a.r*b.r-.18+rp*.9);c+=mix(uSkyMid,vec3(1.),.6)*mix(vec3(1.),uSunCol,.5)*cr*.10*calm*(1.-.7*uNight);
      /* foam: a soft edge that breathes on the shore, a second thin line behind it, bubbles where the falls land, crests of the rings */
      float bub=f.r*.55+b.r*.45,sh=dd+(bub-.5)*.34-.05*sin(t*.9+a.g*14.),foam=smoothstep(.17,.07,sh)*.95+smoothstep(.06,.0,abs(sh-.36-.07*sin(t*.7+b.g*11.)))*.16*smoothstep(.38,.55,bub);{vec2 e=vec2(dFdx(uv.x),dFdy(uv.y))*1.6;float m=min(min(texture2D(tScene,uv+e).a,texture2D(tScene,uv-e).a),min(texture2D(tScene,uv+vec2(e.x,-e.y)).a,texture2D(tScene,uv+vec2(-e.x,e.y)).a));foam*=smoothstep(.45,.15,ld-m);} // no foam along the outline of what stands in front
      for(int i=0;i<2;i++){vec2 q=p-uFall[i].xy;float d=length(q*vec2(1.,1.15))/uFall[i].z;float rg=texture2D(tN,vec2(atan(q.y,q.x)*.8,d*.32-t*.16)).r;foam+=smoothstep(1.35,.35,d+(bub-.5)*1.1)+smoothstep(.52,.66,rg+bub*.25)*smoothstep(3.2,.9,d)*.38;}
      foam+=smoothstep(.09,.26,rp+(bub-.5)*.14)*.60;foam=clamp(foam,0.,1.);
      c=mix(c,mix(vec3(.80,.93,.98),vec3(1.,1.,.98),smoothstep(.35,.62,bub))*mix(vec3(1.),uSunCol,.55)*mix(1.,.5,uNight),foam*.94);
      float rs=max(dot(reflect(V,normalize(vec3(N.x*.8,1.,N.z*.8))),uSunDir),0.);c+=uFogSun*(smoothstep(.988,.998,rs)*1.1+pow(rs,24.)*.16)*(1.-foam*.7);
      ${XMAS ? XMAS.ICE : ''}gl_FragColor=vec4(foggy(c,vWP),smoothstep(.0,.05,dd));}`
  });
  M.fall = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 vU;varying vec3 vWP;varying float vC2;uniform float uWaterY;void main(){vU=uv;vWP=(modelMatrix*vec4(position,1.)).xyz;vC2=clamp(1.-(vWP.y-uWaterY)*.25,0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    fragmentShader: FOG_PARS + `varying float vC2;varying vec2 vU;void main(){float t=uTime,x=vU.x+.010*sin(vU.y*.45+t*1.1),q=sqrt(max(vU.y,0.));float a=texture2D(tN,vec2(x*.75,q*.055-t*.085)).g,b=texture2D(tN,vec2(x*1.9+.4,q*.075-t*.15)).g,f=texture2D(tN,vec2(x*4.6,q*.13-t*.27)).r;
      float hr=texture2D(tN,vec2(x*13.,q*.20-t*.36)).r,k=a*.36+b*.32+f*.18+hr*.14,e=smoothstep(.0,.09,vU.x+(b-.62)*.16)*smoothstep(1.,.91,vU.x+(a-.62)*.16),rn=1.-pow(abs(vU.x*2.-1.),3.); // long strands, blue in the folds, white where they ride forward
      vec3 c=mix(${lin('#74c6e6')},${lin('#c9edfa')},smoothstep(.38,.50,k));c=mix(c,vec3(.97,1.,1.),smoothstep(.52,.62,k)*.85);c=mix(c,vec3(.55,.80,.92),smoothstep(.44,.36,hr)*.35);c*=.80+.24*rn;c=mix(c,vec3(1.),smoothstep(1.2,.0,vU.y+(b-.5)*1.5)*.8+smoothstep(.62,1.,vC2)*(.45+f*.6)*.75);
      gl_FragColor=vec4(foggy(c*mix(vec3(1.),uSunCol,.55)*mix(1.,.5,uNight),vWP),e*.96);}`
  });
  M.foam = new T.ShaderMaterial({ // spray that boils up where a fall lands: each card is a heap of five round lobes that rises, swells and thins out
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'uniform float uTime;varying vec2 vU;varying vec3 vWP;varying vec4 vC;varying vec2 vI;void main(){vec4 o=instanceMatrix[3];float q=fract(sin(dot(o.xz,vec2(12.989,78.233)))*4375.85),t=fract(uTime*.16+q),s=instanceMatrix[0].x*(.55+.75*t);o.y+=s*.25+t*2.1;o.z+=t*1.3;o.x+=(q-.5)*1.4*t;vI=vec2(q,t);vU=position.xy;vWP=o.xyz;vec4 v=viewMatrix*o;v.xy+=position.xy*s;vWP.y+=position.y*s;vC=projectionMatrix*v;gl_Position=vC;}',
    fragmentShader: FOG_PARS + `uniform sampler2D tScene;varying vec2 vU,vI;varying vec4 vC;void main(){float sd=texture2D(tScene,vC.xy/vC.w*.5+.5).a,h=0.,cv=0.,w=0.;vec3 n=vec3(0.);vec2 jt=(texture2D(tN,vU*.16+vI*vec2(1.,.12)).rg-.5)*.42+(texture2D(tN,vU*.42-vI*vec2(1.,.2)).rg-.5)*.20,vu=vU+jt;
      for(int i=0;i<5;i++){float a=float(i)*2.4+vI.x*20.,r=.40+.16*fract(vI.x*7.+float(i)*.37);vec2 d=vu-vec2(cos(a),sin(a)*.8)*(i==0?.0:.42);float z=r*r-dot(d,d);if(z>0.){z=sqrt(z);cv=max(cv,z/r);float e=exp(z*9.);n+=vec3(d,z)/r*e;w+=e;}}
      if(cv<=0.)discard;n/=w;cv*=smoothstep(1.,.72,length(vU));float l=smoothstep(-.6,.6,n.y*.75+n.z*.35);vec3 c=mix(vec3(.80,.84,.97)*mix(vec3(1.),uShT,.4),mix(vec3(1.),uSunCol,.45)*1.02,l)*mix(1.,.5,uNight);
      gl_FragColor=vec4(foggy(c,vWP),smoothstep(.05,.95,cv)*smoothstep(0.,.18,vI.y)*smoothstep(1.,.45,vI.y)*.80*clamp((sd-vC.w)*.9,0.,1.)*smoothstep(1.,4.,vC.w));}`
  });
  M.bow = new T.ShaderMaterial({ // a faint rainbow in the spray, by day
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, uniforms: U, vertexShader: 'varying vec3 vP;varying vec3 vWP;void main(){vP=position;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    fragmentShader: FOG_PARS + 'varying vec3 vP;void main(){float k=(length(vP.xy)-5.2)/1.4;vec3 c=clamp(abs(fract(vec3(0.,.667,.333)+.80-k*.80)*6.-3.)-1.,0.,1.);gl_FragColor=vec4(c*sin(k*3.1416)*.30*smoothstep(0.,2.5,vP.y)*(.8+.2*sin(uTime*.6))*(1.-uNight)*smoothstep(4.,14.,length(vWP-cameraPosition)),1.);}'
  });
  M.air = new T.ShaderMaterial({ // rising warm air: a few drawn swirls
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 vU;varying vec3 vWP,vN;void main(){vU=uv;vN=normal;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',
    fragmentShader: FOG_PARS + `varying vec2 vU;varying vec3 vN;void main(){float x=vU.x+vU.y*.8-uTime*.10;float l=abs(fract(x*3.)-.5);float a=pow(smoothstep(.16,.0,l),1.6)*smoothstep(.35,.95,texture2D(tN,vec2(vU.x*2.,vU.y*.8-uTime*.35)).r*1.25);
      vec3 v=normalize(vWP-cameraPosition);float e=abs(dot(normalize(v.xz),normalize(vN.xz)));gl_FragColor=vec4(vec3(1.),a*smoothstep(0.,.08,vU.y)*smoothstep(1.,.4,vU.y)*smoothstep(.05,.4,e)*smoothstep(1.,5.,length(vWP-cameraPosition))*mix(.42,.10,smoothstep(26.,55.,length(vWP-cameraPosition))));}`
  });
  M.shaft = new T.ShaderMaterial({ // sunbeams falling past the crowns; each card lies along the light and turns to face the eye
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, uniforms: U,
    vertexShader: 'uniform vec3 uSunDir;varying vec2 vU;varying vec3 vWP;varying vec4 vC;varying float vI;void main(){vU=uv;vec3 o=instanceMatrix[3].xyz;vec3 r=normalize(cross(uSunDir,cameraPosition-o));vI=fract(o.x*.37+o.z*.21);vWP=o+r*position.x*instanceMatrix[0].x+uSunDir*(position.y+.5)*instanceMatrix[1].y;vC=projectionMatrix*viewMatrix*vec4(vWP,1.);gl_Position=vC;}',
    fragmentShader: FOG_PARS + `uniform sampler2D tScene;varying vec2 vU;varying vec4 vC;varying float vI;void main(){vec2 uv=vC.xy/vC.w*.5+.5;float sd=texture2D(tScene,uv).a,x=vU.x*2.-1.;
      float a=exp(-x*x*5.)*(1.-x*x)*(.55+.45*sin(vU.x*17.+vI*40.+uTime*.15))*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y)*clamp((sd-vC.w)*.5,0.,1.)*smoothstep(2.,9.,vC.w)*smoothstep(70.,40.,vC.w)*(.8+.2*sin(uTime*.4+vI*30.));
      gl_FragColor=vec4(mix(uFogSun,uSunCol,.3)*a*.34*(1.-.65*uNight),1.);}`
  });
  M.mist = new T.ShaderMaterial({ // soft drifting mist cards that never cut into the ground
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec2 vU;varying vec3 vWP;varying vec4 vC;varying float vI;void main(){vU=uv;vec3 o=instanceMatrix[3].xyz;vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vWP=o+r*position.x*s.x+vec3(0.,1.,0.)*position.y*s.y;vI=o.x*.37+o.z*.21;vC=projectionMatrix*viewMatrix*vec4(vWP,1.);gl_Position=vC;}',
    fragmentShader: FOG_PARS + `uniform sampler2D tScene;varying vec2 vU;varying vec4 vC;varying float vI;void main(){vec2 q=vU*2.-1.;float r=1.-smoothstep(.1,1.,length(q));
      float n=texture2D(tN,vU*vec2(.55,.3)+vec2(uTime*.012+vI,uTime*.004)).g*.6+texture2D(tN,vU*vec2(1.3,.8)+vec2(-uTime*.02,vI)).r*.5;vec2 uv=vC.xy/vC.w*.5+.5;float sd=texture2D(tScene,uv).a;
      float a=r*smoothstep(.36,.8,n)*clamp((sd-vC.w)*.35,0.,1.)*smoothstep(3.,14.,vC.w)*.27;gl_FragColor=vec4(mix(uFogNear,vec3(1.),.35*(1.-uNight)),a);}`
  });
}
const PLUSH = { uWet: { value: 0 }, uPuff: { value: 0 }, uFace: { value: 0 }, tFace: { value: null } };

/* ---------- wake: how the ground cover and the water answer to whoever passes ---------- */
/* A square of 36 m that follows Paina. r: height of a ripple, g: its speed, b: how far grass and plants are pressed down.
   Ripples spread by the wave equation; what is pressed down springs back within a few seconds. */
class Wake {
  constructor(post) {
    this.post = post; const n = this.n = 192, o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.a = new T.WebGLRenderTarget(n, n, o); this.b = new T.WebGLRenderTarget(n, n, o); this.d = new T.WebGLRenderTarget(n, n, o); this.e = new T.WebGLRenderTarget(n, n, o); this.c = V(); this.q = []; this.t = 0; this.L = 36;
    this.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, sh: { value: new T.Vector2() }, dt: { value: .016 }, st: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, fo: { value: Array.from({ length: 16 }, () => new T.Vector2()) }, n: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D t;uniform vec2 sh;uniform float dt;uniform vec4 st[16];uniform vec2 fo[16];uniform int n;void main(){vec2 u=vUv+sh;const float e=1./${n}.;vec4 s=texture2D(t,u);float av=(texture2D(t,u+vec2(e,0.)).r+texture2D(t,u-vec2(e,0.)).r+texture2D(t,u+vec2(0.,e)).r+texture2D(t,u-vec2(0.,e)).r)*.25;
        float v=(s.g+(av-s.r)*.62-s.r*.012)*.982,h=(s.r+v)*.992,b=s.b*exp(-dt*(.45+1.1*(1.-s.b)));vec2 p=vUv-.5;
        for(int i=0;i<16;i++){if(i>=n)break;vec2 d=(p-st[i].xy)*${this.L}.;float r=length(d)/st[i].z,k=smoothstep(1.,.25,r);b=max(b,k*st[i].w);float g=r*r*4.;v-=(1.-g)*exp(-g)*fo[i].x;}
        float ed=smoothstep(.5,.46,max(abs(p.x),abs(p.y)));if(max(abs(u.x-.5),abs(u.y-.5))>.5){v=0.;h=0.;b=0.;}gl_FragColor=vec4(clamp(h,-1.,1.)*ed,clamp(v,-1.,1.)*ed,min(b,1.)*ed,1.);}` });
  }
  /* the plants: how far, and to which side, each spot is bent (xy), and how fast that changes (zw). A passing body drags them along and aside; let go, they spring back and sway out */
  bender() {
    const u = this.m.uniforms; return new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, sh: u.sh, st: u.st, fo: u.fo, n: u.n, ve: { value: Array.from({ length: 16 }, () => new T.Vector2()) } }, vertexShader: this.m.vertexShader,
      fragmentShader: `varying vec2 vUv;uniform sampler2D t;uniform vec2 sh,fo[16],ve[16];uniform vec4 st[16];uniform int n;void main(){vec2 u=vUv+sh;vec4 s=texture2D(t,u);if(max(abs(u.x-.5),abs(u.y-.5))>.5)s=vec4(0.);vec2 p=vUv-.5,to=vec2(0.);float K=0.;
        for(int i=0;i<16;i++){if(i>=n)break;vec2 d=(p-st[i].xy)*${this.L}.;float l=length(d),r=l/st[i].z,k=smoothstep(1.,.30,r)*st[i].w;vec2 rd=d/(l+.06);s.zw+=rd*exp(-r*r*2.)*fo[i].x*st[i].w*14.;if(k>K){float q=length(ve[i]);vec2 vh=ve[i]/max(q,.001),sd=rd-vh*dot(rd,vh);K=k;to=mix(rd,normalize(vh*.8+sd+1e-4),min(q*.6,1.))*k;}}
        const float h=1./60.;s.zw+=((to-s.xy)*mix(46.,230.,K)-s.zw*mix(3.4,25.,K))*h;s.xy+=s.zw*h;float m=length(s.xy);if(m>1.2)s.xy*=1.2/m;float ed=smoothstep(.5,.46,max(abs(p.x),abs(p.y)));gl_FragColor=clamp(s,-9.,9.)*ed;}` });
  }
  /* press(): something of radius r stands or passes at x, z. down: how flat it presses the grass, kick: the ripple it raises */
  press(x, z, r, down, kick, vx = 0, vz = 0) { if (this.q.length < 16) this.q.push([x, z, r, down, kick, vx, vz]); }
  update(dt, at) {
    const B = this.B || (this.B = this.bender());
    this.t = Math.min(this.t + dt, .05); const px = this.L / this.n, m = this.m.uniforms; if (this.t < 1 / 75) return; let first = true;
    while (this.t >= 1 / 75) { this.t -= 1 / 60; const x = Math.round(at.x / px) * px, z = Math.round(at.z / px) * px; m.sh.value.set((x - this.c.x) / this.L, (z - this.c.z) / this.L); this.c.set(x, 0, z); m.dt.value = 1 / 60; m.t.value = this.a.texture; m.n.value = this.q.length;
      this.q.forEach((s, i) => { m.st.value[i].set((s[0] - x) / this.L, (s[1] - z) / this.L, s[2], s[3]); m.fo.value[i].set(first ? s[4] : 0, 0); B.uniforms.ve.value[i].set(s[5], s[6]); }); this.post.pass(this.m, this.b); [this.a, this.b] = [this.b, this.a]; B.uniforms.t.value = this.d.texture; this.post.pass(B, this.e); [this.d, this.e] = [this.e, this.d]; first = false; }
    this.t = Math.max(0, this.t); this.q.length = 0; U.tSim.value = this.a.texture; U.tBend.value = this.d.texture; U.uSim.value.set(this.c.x, this.c.z, 1 / this.L);
  }
}

/* ---------- frame pipeline ---------- */
class Post {
  constructor(r, samples) {
    this.r = r; this.samples = samples; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new T.Mesh(g); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const vs = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false });
    this.copy = mk({ t: { value: null }, d: { value: null }, nf: { value: new T.Vector2(.1, 400) } }, `uniform sampler2D t,d;uniform vec2 nf;void main(){float z=texture2D(d,vUv).x*2.-1.;float l=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(20.)),l);}`);
    /* soft contact shadows: how much of the space just above each pixel is taken by something else */
    this.ao = mk({ d: { value: null }, px: { value: new T.Vector2() }, k: { value: new T.Vector2(1, 1) }, nf: this.copy.uniforms.nf }, `uniform highp sampler2D d;uniform vec2 px,k,nf;
      vec3 P(vec2 u){float z=texture2D(d,u).x*2.-1.;z=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));return vec3((u*2.-1.)*k*z,-z);}
      void main(){vec3 p=P(vUv);float z=-p.z;if(z>70.){gl_FragColor=vec4(1.);return;}
        vec2 h=max(px,vec2(k.y/k.x,1.)*mix(.014,.0,smoothstep(2.,14.,z))); /* near the eye one pixel is so small a step that the coarse depth of some phones tilts flat snow and draws bands */ vec3 a=P(vUv+vec2(h.x,0.))-p,b=p-P(vUv-vec2(h.x,0.)),e=P(vUv+vec2(0.,h.y))-p,f=p-P(vUv-vec2(0.,h.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f));
        float r=mix(.55,1.6,smoothstep(6.,40.,z)),s=min(r/(z*k.y*2.),.16),g=fract(52.983*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))*6.283,o=0.;
        for(int i=0;i<11;i++){float t=(float(i)+.5)/11.,q=g+float(i)*2.39996;vec2 w=vec2(cos(q),sin(q))*s*sqrt(t);w.x*=k.y/k.x;vec3 v=P(vUv+w)-p;float l=dot(v,v);o+=max(dot(v,n)/sqrt(l+.0001)-.12,0.)*smoothstep(r*r*2.2,r*r*.3,l);}
        gl_FragColor=vec4(clamp(1.-o/11.*3.8,0.,1.),z/70.,0.,1.);}`);
    this.aoB = mk({ t: { value: null }, d: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,vUv).rg;float s=c.r,w=1.;for(int i=1;i<4;i++)for(int j=-1;j<2;j+=2){vec2 q=texture2D(t,vUv+d*float(i*j)).rg;float k=exp(-abs(q.g-c.g)*70./(.12+c.g*2.))*(1.-float(i)*.2);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.aoMul = mk({ t: { value: null } }, `uniform sampler2D t;void main(){vec2 a=texture2D(t,vUv).rg;float o=mix(a.r,1.,smoothstep(.45,1.,a.g));gl_FragColor=vec4(mix(${lin('#8f709a')}*.62,vec3(1.),o),1.);}`); // the shadow is a warm violet, never grey
    Object.assign(this.aoMul, { transparent: true, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    this.bright = mk({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*px;vec3 s=texture2D(t,vUv+o).rgb;if(s.r+s.g+s.b<1e4)c+=clamp(s,0.,4.);}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.86,1.5,l),1.);}`);
    this.blur = mk({ t: { value: null }, d: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,vUv)*.227;c+=(texture2D(t,vUv+d*1.38)+texture2D(t,vUv-d*1.38))*.316;c+=(texture2D(t,vUv+d*3.23)+texture2D(t,vUv-d*3.23))*.0703;gl_FragColor=c;}`);
    this.comp = mk({ t: { value: null }, b1: { value: null }, b2: { value: null }, hurt: { value: 0 }, low: { value: 0 }, time: { value: 0 }, roar: { value: 0 }, ex: { value: 1 } },
      `uniform sampler2D t,b1,b2;uniform float hurt,low,time,roar,ex;
      void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec2 uv=vUv+q*roar*.013*sin(r2*70.-time*42.);vec3 c=texture2D(t,uv).rgb;c+=texture2D(b1,uv).rgb*.10+texture2D(b2,uv).rgb*.22;c*=ex;
        c=c*(1.+c*.10)/(1.+c*.24); // highlights settle instead of clipping
        float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.08-low*.58),0.);c*=mix(vec3(1.02,.95,1.0),vec3(1.06,1.0,.92),smoothstep(.02,.55,l));float ed=smoothstep(.06,.42,r2);c=mix(c,vec3(.75,.06,.12)*(.4+l),ed*hurt*.8);c*=1.-smoothstep(.2,.62,r2)*.22;
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.38);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.009;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h) {
    for (const k of ['main', 'half', 'q1', 'q2', 'a1', 'a2', 'e1', 'e2']) if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); }
    const q = (d, o = {}) => new T.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), Object.assign({ type: T.HalfFloatType, depthBuffer: false }, o));
    this.main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: this.samples }); this.main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    this.half = q(2, { minFilter: T.NearestFilter, magFilter: T.LinearFilter }); { const o = { type: T.UnsignedByteType }; this.a1 = q(2, o); this.a2 = q(2, o); } this.q1 = q(4); this.q2 = q(4); this.e1 = q(12); this.e2 = q(12); this.w = w; this.h = h; U.tScene.value = this.half.texture;
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, fxScene, cam, vmScene, vmCam, st) {
    const r = this.r; r.setRenderTarget(this.main); r.autoClear = false; r.clear(); r.render(scene, cam);
    const c = this.copy.uniforms; c.t.value = this.main.texture; c.d.value = this.main.depthTexture; c.nf.value.set(cam.near, cam.far); this.pass(this.copy, this.half);
    { const a = this.ao.uniforms, b = this.aoB.uniforms, ty = Math.tan(cam.fov * Math.PI / 360); a.d.value = this.main.depthTexture; a.px.value.set(2 / this.w, 2 / this.h); a.k.value.set(ty * cam.aspect, ty); this.pass(this.ao, this.a1); b.t.value = this.a1.texture; b.d.value.set(1 / this.a1.width, 0); this.pass(this.aoB, this.a2); b.t.value = this.a2.texture; b.d.value.set(0, 1 / this.a1.height); this.pass(this.aoB, this.a1); this.aoMul.uniforms.t.value = this.a1.texture; }
    /* the grass comes after the contact shadows, on layer 1: blades this small would only turn into blots */
    const sm = r.shadowMap; sm.needsUpdate = false; r.setRenderTarget(this.main); const smp = this.main.samples; this.main.samples = 0; /* three smooths the edges into the picture after every render call; between these it is wasted work, so only the last one does it */ this.quad.material = this.aoMul; r.render(this.scene, this.cam); { const u = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; cam.layers.set(1); r.render(scene, cam); cam.layers.set(0); scene.matrixWorldAutoUpdate = u; } if (!vmScene) this.main.samples = smp; r.render(fxScene, cam); this.main.samples = smp; if (vmScene) { r.clearDepth(); r.render(vmScene, vmCam); } sm.needsUpdate = false;
    const { bright, blur, comp } = this; bright.uniforms.t.value = this.main.texture; bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(bright, this.q1);
    const g = (from, to, x, y) => { blur.uniforms.t.value = from.texture; blur.uniforms.d.value.set(x / to.width, y / to.height); this.pass(blur, to); };
    g(this.q1, this.q2, 1, 0); g(this.q2, this.q1, 0, 1); g(this.q1, this.e1, 1, 0); g(this.e1, this.e2, 0, 1); g(this.e2, this.e1, 1.8, 0); g(this.e1, this.e2, 0, 1.8);
    const u = comp.uniforms; u.t.value = this.main.texture; u.b1.value = this.q1.texture; u.b2.value = this.e2.texture; u.time.value = U.uTime.value % 50; u.hurt.value = st.hurt; u.low.value = st.low; u.roar.value = st.roar; u.ex.value = st.exposure; this.pass(comp, null);
  }
}

/* ---------- geometry helpers ---------- */
class GB { // tiny indexed-geometry builder
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.l = []; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, r = 1, g = 1, b = 1) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(r, g, b); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  t(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); g.setIndex(this.i); if (this.l.length * 3 === this.p.length * 2) g.setAttribute('aLeaf', F(this.l, 2)); return g;
  }
}
const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _c = new T.Color();
/* part(): place a primitive, paint it (c), and make it glow (e > 0 pushes the colour above 1). */
function part(g, o = {}) {
  const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
  g.applyMatrix4(_m4.compose(V(...p), _q.setFromEuler(_e.set(r[0], r[1], r[2], o.ord || 'XYZ')), V(...s)));
  _c.set(o.c === undefined ? 0xffffff : o.c); const n = g.attributes.position.count, a = new Float32Array(n * 3), N = g.attributes.normal;
  for (let i = 0; i < n; i++) { const k = o.e ? 1 : .72 + .28 * (N.getY(i) * .5 + .5); a[i * 3] = o.e ? 1.001 + _c.r * o.e : _c.r * k; a[i * 3 + 1] = o.e ? 1.001 + _c.g * o.e : _c.g * k; a[i * 3 + 2] = o.e ? 1.001 + _c.b * o.e : _c.b * k; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
function merge(list) {
  const names = ['position', 'normal', 'uv', 'color'], out = new T.BufferGeometry(), idx = []; let base = 0;
  for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < n; i++) idx.push(i + base); base += n; }
  for (const k of names) {
    if (!list[0].attributes[k]) continue; const sz = list[0].attributes[k].itemSize, a = new Float32Array(base * sz); let o = 0;
    for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * sz; }
    out.setAttribute(k, new T.BufferAttribute(a, sz));
  }
  out.setIndex(idx); return out;
}
const G = { // short names for primitives
  sph: (r = 1, w = 18, h = 12, ...a) => new T.SphereGeometry(r, w, h, ...a), cyl: (a, b, h, n = 8, ...r) => new T.CylinderGeometry(a, b, h, n, ...r),
  cone: (r, h, n = 8) => new T.ConeGeometry(r, h, n), box: (x, y, z) => new T.BoxGeometry(x, y, z), tor: (r, t, a = 6, b = 14, arc = TAU) => new T.TorusGeometry(r, t, a, b, arc)
};
/* tube(): tapered tube through points, for branches, antlers, arms */
function tube(pts, r0, r1, seg = 6, vr = 1) {
  const g = new GB(), up = V(), t = V(), a = V(), b = V(), n = V(); let prev = null, len = 0;
  pts.forEach((p, i) => {
    t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); up.set(0, 1, 0); if (Math.abs(t.y) > .9) up.set(1, 0, 0);
    a.crossVectors(up, t).normalize(); b.crossVectors(t, a); if (i) len += p.distanceTo(pts[i - 1]); const r = lerp(r0, r1, i / (pts.length - 1)), row = [];
    for (let k = 0; k <= seg; k++) { const an = k / seg * TAU; n.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)); row.push(g.v(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r, n.x, n.y, n.z, k / seg * 2, len / 4 * vr)); }
    if (prev) for (let k = 0; k < seg; k++) g.q(prev[k], prev[k + 1], row[k + 1], row[k]); prev = row;
  });
  return g.geo();
}
