// Pieces shared by the rooms: baked surfaces, the big table, lamps, smoke and dust.
import * as T from 'three';
import { readMesh, lathe, lin, canvasTexture, bakedOnly, mergeGeo } from './util.js';

export const TOP = .80, Z = TOP + .001;
export const wrap = (t, s, tier, turn = 0) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / s, 1 / s); t.rotation = turn; t.anisotropy = tier.aniso; return t; };

/** Adds the baked surfaces of a room. `A` holds its files, `g` its group. */
export function baked(g, A, { tier, props }) {
  const range = A['range.json'], geo = A['geo.json'], add = (n, mat) => { const m = new T.Mesh(readMesh(geo[n]), mat); m.matrixAutoUpdate = false; g.add(m); return m; };
  const lit = n => { A[n + '_l'].channel = 1; return { lightMap: A[n + '_l'], lightMapIntensity: range[n] * Math.PI }; };
  return {
    add, range,
    /** Dull surface: picture times baked light. */
    matt: (n, map, o = {}) => add(n, new T.MeshBasicMaterial({ map, ...lit(n), side: T.DoubleSide, ...o })),
    /** Glossy surface: the same, plus reflections of the room. */
    gloss: (n, map, o = {}) => add(n, bakedOnly(new T.MeshStandardMaterial({ map, ...lit(n), side: T.DoubleSide, ...o }))),
    /** Everything that owns one picture holding colour and light together. */
    atlas(n = 'props', map = A[props], { flat = false, ...o } = {}) { map.anisotropy = tier.aniso; const e = lin(range[n], range[n], range[n]); return add(n, tier.coat && !flat ? new T.MeshStandardMaterial({ color: 0, emissiveMap: map, emissive: e, roughness: .46, envMapIntensity: .75, side: T.DoubleSide, ...o }) : new T.MeshBasicMaterial({ map, color: e, side: T.DoubleSide })); },
  };
}

// ---- the big table
export function feltGeo(w = 2.86, h = 1.5, r = .3) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).absarc(x - r, y - r, r, 0, Math.PI / 2).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ShapeGeometry(s, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g;
}
/** Wool under a lamp: fibres, a darker rim, and (in the cellar) shade under the wheel. */
export function feltMaterial(map, C, tier, { sheen = [.10, .20, .08], wheel = false, square = false } = {}) {
  map.anisotropy = tier.aniso; C.fibre.wrapS = C.fibre.wrapT = T.RepeatWrapping; C.fibre.anisotropy = tier.aniso;
  const m = new T.MeshPhysicalMaterial({ map, roughness: .97, sheen: tier.coat ? .5 : 0, sheenRoughness: .5, sheenColor: lin(...sheen), specularIntensity: .2, envMapIntensity: .55 });
  m.onBeforeCompile = s => { s.uniforms.fibre = { value: C.fibre }; s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D fibre;').replace('#include <map_fragment>', `#include <map_fragment>\n{vec2 q=vMapUv*vec2(2.86,1.5);float f=texture2D(fibre,q*6.1).r*.55+texture2D(fibre,q.yx*17.+.31).r*.45;diffuseColor.rgb*=.62+.62*f;vec2 c=(vMapUv-.5)*vec2(2.86,1.5);${square ? '' : 'vec2 k=abs(c)-vec2(1.13,.45);float e=.3-length(max(k,0.))-min(max(k.x,k.y),0.);diffuseColor.rgb*=mix(.34,1.,smoothstep(-.01,.17,e));'}${wheel ? 'diffuseColor.rgb*=mix(.42,1.,smoothstep(.43,.60,length(c-vec2(-.92,.03))));' : ''}}`); };
  m.customProgramCacheKey = () => 'felt' + wheel + square; return m;
}
function leatherBump() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const a = Math.random() * 256, b = Math.random() * 256, r = 2 + Math.random() * 3.5; for (const dx of [0, -256, 256]) { const g = x.createRadialGradient(a + dx, b, 0, a + dx, b, r); g.addColorStop(0, 'rgba(190,190,190,.5)'); g.addColorStop(1, 'rgba(90,90,90,0)'); x.fillStyle = g; x.fillRect(a + dx - r, b - r, r * 2, r * 2); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); return t;
}
/** Wooden table with a padded leather rail, lit live so chips and hands throw real shadows. */
export function bigTable(g, C, { tier, brass, wood = [.95, .78, .66], leather = [.15, .054, .026], felt }) {
  C.bump ??= leatherBump(); for (const k of ['oak', 'oak_r']) wrap(C[k], 1.3, tier);
  const add = (n, m) => { const o = new T.Mesh(readMesh(C['geo.json'][n]), m); o.receiveShadow = o.castShadow = n !== 'trim'; g.add(o); return o; };
  const oak = new T.MeshPhysicalMaterial({ map: C.oak, roughnessMap: C.oak_r, roughness: .7, color: lin(...wood), clearcoat: tier.coat ? .35 : 0, clearcoatRoughness: .25, envMapIntensity: .6 });
  add('body', oak); add('rail', new T.MeshPhysicalMaterial({ color: lin(...leather), roughness: .36, clearcoat: tier.coat ? .25 : 0, clearcoatRoughness: .3, bumpMap: C.bump, bumpScale: .6, envMapIntensity: 1.1 })); add('trim', brass);
  const top = new T.Mesh(feltGeo(), felt); top.position.z = TOP + .0005; top.receiveShadow = top.castShadow = true; g.add(top); return { oak, top };
}

// ---- lamps and air
const soft = () => { if (!soft.t) { soft.t = canvasTexture(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(.65, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); soft.t.redraw(); } return soft.t; };
export const softTexture = soft;
/** Smoke or steam lit by something nearby. */
export function puff(g, x, y, z, size, color, { over = false } = {}) { const s = new T.Sprite(new T.SpriteMaterial({ map: soft(), color, blending: over ? T.NormalBlending : T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); g.add(s); return s; }
const BULB = [[0, -.045], [.02, -.04], [.034, -.018], [.035, 0], [.026, .026], [.016, .05]], BALL = [[0, -.045], [.032, -.032], [.045, 0], [.032, .032], [0, .045]];
/** Glowing things: 'w' warm bulb, 'g' green, 'r' red, 's' small warm, 't' strip light, 'k' cold cupboard light, 'o' window. */
export function bulbs(g, list) {
  const kinds = { w: [16, 12, 7.6], g: [1.1, 4.2, 2.6], r: [7, 1.7, .8], s: [12, 9, 5.6], t: [3.0, 3.8, 3.4], k: [3.6, 5.2, 5.9], o: [1.15, .68, .30] };
  for (const k of Object.keys(kinds)) {
    const l = list.filter(b => b[3] === k); if (!l.length) continue;
    const geo = mergeGeo(l.map(([x, y, z]) => (k === 't' ? strip(1.16, .035, .03) : k === 'k' ? strip(.52, .10, .02) : k === 'o' ? pane(.98, .74) : k === 's' ? lathe(BULB, 16).scale(.6, .6, .6) : lathe(k === 'w' ? BULB : BALL, 20)).translate(x, y, z)));
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: lin(...kinds[k]), side: T.DoubleSide })); g.add(m);
  }
}
const strip = (w, d, h) => { const b = new T.BoxGeometry(w, d, h); return b; }, pane = (w, h) => { const p = new T.PlaneGeometry(w, h); p.rotateX(Math.PI / 2).rotateZ(Math.PI / 2); return p; };
/** Fake volumetric cones: thicker near the bulb, soft at the silhouette, slow drifting smoke inside. Each lamp: [x, y, z, size]. */
export function lightShafts(g, lamps, { gain = .055, top = .22 } = {}) {
  const geo = mergeGeo(lamps.map(([x, y, z, s]) => { const c = lathe([[1.05 * s, -1.28 * s], [top, -.085]], 40).translate(x, y, z); c.setAttribute('k', new T.Float32BufferAttribute(new Array(c.attributes.position.count).fill(s > 1.2 ? 1 : .8), 1)); return c; }));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 }, gain: { value: gain } },
    vertexShader: `attribute float k;varying vec3 n,e,w;varying vec2 q;varying float s;void main(){q=uv;s=k;w=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float t,gain;varying vec3 n,e,w;varying vec2 q;varying float s;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float N(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float edge=pow(abs(dot(normalize(n),normalize(e))),2.2);float v=clamp(q.y/1.45,0.,1.);float fall=v*v*.85+.03;float d=N(w*3.+vec3(t*.05,-t*.03,-t*.11))*.6+N(w*7.+vec3(-t*.08,t*.05,-t*.2))*.4;float near=smoothstep(1.2,3.2,length(e));gl_FragColor=vec4(vec3(1.,.74,.46)*edge*fall*(.45+1.1*d)*gain*s*near,1.);}` });
  const mesh = new T.Mesh(geo, m); mesh.renderOrder = 5; g.add(mesh); return m.uniforms;
}
export function dustMotes(g, { n = 420, gain = .55 } = {}) {
  const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = -2.2 + Math.random() * 4.4; p[i * 3 + 1] = -1.6 + Math.random() * 3.2; p[i * 3 + 2] = .85 + Math.random() * 1.3; r[i] = Math.random(); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('r', new T.BufferAttribute(r, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, gain: { value: gain } },
    vertexShader: `attribute float r;uniform float t,px;varying float a;void main(){vec3 p=position+vec3(sin(t*.13+r*60.),cos(t*.11+r*90.),sin(t*.17+r*30.))*.16;float l=0.;for(int i=0;i<2;i++){vec2 d=p.xy-vec2(i==0?-.45:.75,.05);float R=.2+(2.05-p.z)*.82;l=max(l,(1.-smoothstep(R*.5,R,length(d)))*smoothstep(.6,2.,p.z));}vec4 q=modelViewMatrix*vec4(p,1.);a=l*(.35+.65*r)*smoothstep(.3,1.,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=px*(1.6+2.4*r)*2.2/-q.z;}`,
    fragmentShader: `uniform float gain;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.55)*a*smoothstep(.5,.1,d)*gain,1.);}` });
  const pts = new T.Points(geo, m), size = new T.Vector2(); pts.frustumCulled = false; pts.renderOrder = 6; pts.onBeforeRender = r => { m.uniforms.px.value = r.getDrawingBufferSize(size).y / 1080; }; g.add(pts); return m.uniforms;
}

// ---- things the baked picture cannot do justice: glass and gilt need live reflections
const DOME = (r, h) => [[.03, h + .05], [.035, h], [.06, h * .99], ...[2, 3, 4, 5, 6, 7, 8, 9].map(i => [r * Math.sin(Math.PI / 2 * i / 9), h * Math.cos(Math.PI / 2 * i / 9)])], FLAT = (r, h) => [[.03, h + .09], [.04, h + .02], [.075, h], [.09, h * .75], [r * .6, h * .42], [r * .96, h * .08], [r, 0], [r, -.012]];
/** Lamp shades: [kind, radius, height, x, y, z]. */
export function shades(g, tier, list, mat) { for (const [kind, r, h, x, y, z] of list) { const m = new T.Mesh(new T.LatheGeometry((kind === 'dome' ? DOME : FLAT)(r, h).reverse().map(([q, v]) => new T.Vector2(q + .003, v + .001)), Math.max(24, tier.seg)), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); } }
/** Picture frames on the side walls: [side, y, z, width, height, border]. */
export function frames(g, list, wall, mat) {
  const geo = []; for (const [side, y, z, w, h, b] of list) {
    const o = new T.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new T.Vector2(i * (w / 2 + b), j * (h / 2 + b)))); o.holes.push(new T.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([i, j]) => new T.Vector2(i * w / 2, j * h / 2))));
    const e = new T.ExtrudeGeometry(o, { depth: .022, bevelEnabled: true, bevelThickness: .026, bevelSize: -b * .30, bevelOffset: 0, bevelSegments: 2, steps: 1 }); e.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, -side, 0), new T.Vector3(0, 0, 1), new T.Vector3(-side, 0, 0)).setPosition(side * wall, y, z)); geo.push(e); }
  const m = new T.Mesh(join(geo), mat); g.add(m); return m;
}
function join(list) { const n = list.reduce((a, q) => a + q.attributes.position.count, 0), p = new Float32Array(n * 3), r = new Float32Array(n * 3); let o = 0; for (const q of list) { p.set(q.attributes.position.array, o * 3); r.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(r, 3)); return g; }
