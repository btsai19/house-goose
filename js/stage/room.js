// The old cellar: baked light on the walls, live light on the table.
import * as T from 'three';
import { readMesh, lathe, lin, canvasTexture, bakedOnly, mergeGeo } from './util.js';
import text from '../text/zh-Hant.js';

export const FILES = ['geo.json', 'range.json', 'env.jpg', 'brick.jpg', 'floor.jpg', 'floor_r.jpg', 'floor_n.jpg', 'oak.jpg', 'oak_r.jpg', 'shell_l.jpg', 'floor_l.jpg', 'felt.jpg', 'fibre.jpg'];
export const TOP = .80;
const LAMPS = [[-.45, .05, 2.105, 1.35], [.75, .05, 2.105, 1.35], [-2.15, 3.35, 2.126, 1.05], [2.1, 4, 2.076, 1], [-.45, 6.3, 2.076, 1]];
const CANDLES = [[-2.33, -1.2, 1.057], [-2.17, -1.32, .997], [3, 1.1, 1.027], [-3.5, 1.1, 2.072], [3.5, 4.4, 2.072], [-3.5, 4.4, 2.072]];
const GREENS = [[1.65, 9, 1.73], [.5, 10.35, 1.73], [1.65, 11.7, 1.73]];

export function buildRoom(world, A, { propsMap, tier }) {
  const range = A['range.json'], mesh = (n, mat) => { const m = new T.Mesh(readMesh(A['geo.json'][n]), mat); world.add(m); return m; };
  const wrap = (t, s) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / s, 1 / s); t.anisotropy = tier.aniso; return t; };
  for (const k of ['shell_l', 'floor_l']) A[k].channel = 1;
  // beyond the open cask the tunnel glows: lift only what lies past the back wall
  const tunnel = (m, k = 1.45) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <opaque_fragment>', `outgoingLight=mix(vec3(dot(outgoingLight,vec3(.3,.6,.1))),outgoingLight,.86)*mix(1.,${k.toFixed(2)},smoothstep(8.,8.7,vDeep));\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'tunnel' + k + m.type; return m; };
  mesh('shell', tunnel(new T.MeshBasicMaterial({ map: wrap(A.brick, 2.6), lightMap: A.shell_l, lightMapIntensity: range.shell * Math.PI, color: lin(1.25, 1.2, 1.15), side: T.DoubleSide })));
  for (const k of ['floor', 'floor_r', 'floor_n']) wrap(A[k], 2.9);
  mesh('floor', tunnel(bakedOnly(new T.MeshStandardMaterial({ map: A.floor, roughnessMap: A.floor_r, roughness: .50, normalMap: A.floor_n, normalScale: new T.Vector2(.7, .7), lightMap: A.floor_l, lightMapIntensity: range.floor * Math.PI, envMapIntensity: .8, color: lin(.44, .42, .41) }))));
  // the atlas arrives as the main uv set
  const pm = readMesh(A['geo.json'].props); propsMap.anisotropy = tier.aniso;
  // baked light plus live reflections, so leather and iron still catch the lamps
  const props = new T.Mesh(pm, tunnel(tier.coat ? new T.MeshStandardMaterial({ color: 0, emissiveMap: propsMap, emissive: lin(range.props, range.props, range.props), roughness: .46, envMapIntensity: .75, side: T.DoubleSide }) : new T.MeshBasicMaterial({ map: propsMap, color: lin(range.props, range.props, range.props), side: T.DoubleSide }))); world.add(props);

  // the table, lit live so chips and hands throw real shadows
  for (const k of ['oak', 'oak_r']) wrap(A[k], 1.3);
  const oak = new T.MeshPhysicalMaterial({ map: A.oak, roughnessMap: A.oak_r, roughness: .7, color: lin(.95, .78, .66), clearcoat: tier.coat ? .35 : 0, clearcoatRoughness: .25, envMapIntensity: .6 });
  const body = mesh('body', oak); body.receiveShadow = body.castShadow = true;
  const rail = mesh('rail', new T.MeshPhysicalMaterial({ color: lin(.15, .054, .026), roughness: .36, clearcoat: tier.coat ? .25 : 0, clearcoatRoughness: .3, bumpMap: leatherBump(), bumpScale: .6, envMapIntensity: 1.1 })); rail.receiveShadow = rail.castShadow = true;
  const brass = new T.MeshStandardMaterial({ color: lin(.66, .42, .15), metalness: 1, roughness: .24, envMapIntensity: 1.35 });
  mesh('trim', brass);
  const felt = new T.Mesh(feltGeo(), feltMaterial(A, tier)); felt.position.z = TOP + .0005; felt.receiveShadow = felt.castShadow = true; world.add(felt);

  for (const x of [-.45, .75]) {
    const s = new T.SpotLight(lin(1, .77, .52), 14.5, 2.35, 62 * Math.PI / 180, .55, 2); s.position.set(x, .05, 2.09); s.target.position.set(x, .05, 0); s.castShadow = tier.shadow > 0;
    s.shadow.mapSize.setScalar(tier.shadow || 1); s.shadow.camera.near = .3; s.shadow.camera.far = 2.4; s.shadow.bias = -.0004; s.shadow.normalBias = .002; s.shadow.radius = 5; world.add(s, s.target);
  }
  // bulbs, candles, tunnel lamps
  const bulbs = mergeGeo(LAMPS.map(l => lathe([[0, -.045], [.02, -.04], [.034, -.018], [.035, 0], [.026, .026], [.016, .05]], 20).translate(...l.slice(0, 3)))); world.add(new T.Mesh(bulbs, new T.MeshBasicMaterial({ color: lin(16, 12, 7.6) })));
  const greens = mergeGeo(GREENS.map(g => lathe([[0, -.045], [.032, -.032], [.045, 0], [.032, .032], [0, .045]], 18).translate(...g))); world.add(new T.Mesh(greens, new T.MeshBasicMaterial({ color: lin(1.1, 4.2, 2.6) })));
  const soft = canvasTexture(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(.65, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); soft.redraw();
  const puff = (x, y, z, size, color) => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); world.add(s); }; // smoke lit by the lamps
  GREENS.forEach((g, i) => puff(...g, 1.5 + i * .5, lin(.02, .15, .085))); puff(1.05, 10.9, 1.1, 3.6, lin(.006, .040, .024)); CANDLES.forEach(c => puff(c[0], c[1], c[2] + .02, .62, lin(.24, .11, .035)));
  const flameMat = new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: `uniform float t;varying float h;void main(){vec3 p=position;h=p.z/.055;vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);float s=w.x*7.+w.y*13.;p.x+=h*h*.006*sin(t*5.3+s)+h*h*.004*sin(t*11.7+s*2.);p.y+=h*h*.005*sin(t*4.1+s*3.);p.z*=1.+.16*sin(t*7.+s)*sin(t*3.1+s);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`, fragmentShader: `varying float h;void main(){gl_FragColor=vec4(mix(vec3(2.,1.1,.55),vec3(13.,5.6,1.5),smoothstep(0.,.45,h)),1.);}` });
  const flames = new T.InstancedMesh(lathe([[0, 0], [.006, .008], [.0085, .02], [.006, .036], [0, .055]], 12), flameMat, CANDLES.length); CANDLES.forEach((c, i) => flames.setMatrixAt(i, new T.Matrix4().makeTranslation(c[0], c[1], c[2] - .02))); flames.frustumCulled = false; world.add(flames);

  const shafts = tier.haze ? lightShafts(world) : null, dust = tier.haze ? dustMotes(world) : null;
  const board = rankingBoard(world);
  return { felt, brass, oak, board, lamps: LAMPS, update(t) { flameMat.uniforms.t.value = t; if (shafts) shafts.uniforms.t.value = t; if (dust) dust.uniforms.t.value = t; } };
}

function feltGeo() {
  const w = 2.86, h = 1.5, r = .3, s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).absarc(x - r, y - r, r, 0, Math.PI / 2).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ShapeGeometry(s, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g;
}
function feltMaterial(A, tier) {
  A.felt.anisotropy = tier.aniso; A.fibre.wrapS = A.fibre.wrapT = T.RepeatWrapping; A.fibre.anisotropy = tier.aniso;
  const m = new T.MeshPhysicalMaterial({ map: A.felt, roughness: .97, sheen: tier.coat ? .5 : 0, sheenRoughness: .5, sheenColor: lin(.10, .20, .08), specularIntensity: .2, envMapIntensity: .55 });
  m.onBeforeCompile = s => { s.uniforms.fibre = { value: A.fibre }; s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D fibre;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 q=vMapUv*vec2(2.86,1.5);float f=texture2D(fibre,q*6.1).r*.55+texture2D(fibre,q.yx*17.+.31).r*.45;diffuseColor.rgb*=.62+.62*f;vec2 c=(vMapUv-.5)*vec2(2.86,1.5),k=abs(c)-vec2(1.13,.45);float e=.3-length(max(k,0.))-min(max(k.x,k.y),0.);float o=mix(.34,1.,smoothstep(-.01,.17,e))*mix(.42,1.,smoothstep(.43,.60,length(c-vec2(-.92,.03))));diffuseColor.rgb*=o;}'); };
  return m;
}
function leatherBump() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const a = Math.random() * 256, b = Math.random() * 256, r = 2 + Math.random() * 3.5; for (const dx of [0, -256, 256]) { const g = x.createRadialGradient(a + dx, b, 0, a + dx, b, r); g.addColorStop(0, 'rgba(190,190,190,.5)'); g.addColorStop(1, 'rgba(90,90,90,0)'); x.fillStyle = g; x.fillRect(a + dx - r, b - r, r * 2, r * 2); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); return t;
}
/** Fake volumetric cones: thicker near the bulb, soft at the silhouette, slow drifting smoke inside. */
function lightShafts(world) {
  const g = mergeGeo(LAMPS.map(([x, y, z, s]) => { const c = lathe([[1.05 * s, -1.28 * s], [.22, -.085]], 40).translate(x, y, z); c.setAttribute('k', new T.Float32BufferAttribute(new Array(c.attributes.position.count).fill(s > 1.2 ? 1 : .8), 1)); return c; }));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: `attribute float k;varying vec3 n,e,w;varying vec2 q;varying float s;void main(){q=uv;s=k;w=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float t;varying vec3 n,e,w;varying vec2 q;varying float s;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float N(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float edge=pow(abs(dot(normalize(n),normalize(e))),2.2);float v=clamp(q.y/1.45,0.,1.);float fall=v*v*.85+.03;float d=N(w*3.+vec3(t*.05,-t*.03,-t*.11))*.6+N(w*7.+vec3(-t*.08,t*.05,-t*.2))*.4;float near=smoothstep(1.2,3.2,length(e));gl_FragColor=vec4(vec3(1.,.74,.46)*edge*fall*(.45+1.1*d)*.055*s*near,1.);}` });
  const mesh = new T.Mesh(g, m); mesh.renderOrder = 5; world.add(mesh); return m;
}
function dustMotes(world) {
  const n = 420, p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = -2.2 + Math.random() * 4.4; p[i * 3 + 1] = -1.6 + Math.random() * 3.2; p[i * 3 + 2] = .85 + Math.random() * 1.3; r[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('r', new T.BufferAttribute(r, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute float r;uniform float t,px;varying float a;void main(){vec3 p=position+vec3(sin(t*.13+r*60.),cos(t*.11+r*90.),sin(t*.17+r*30.))*.16;float l=0.;for(int i=0;i<2;i++){vec2 d=p.xy-vec2(i==0?-.45:.75,.05);float R=.2+(2.05-p.z)*.82;l=max(l,(1.-smoothstep(R*.5,R,length(d)))*smoothstep(.6,2.,p.z));}vec4 q=modelViewMatrix*vec4(p,1.);a=l*(.35+.65*r)*smoothstep(.3,1.,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=px*(1.6+2.4*r)*2.2/-q.z;}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.55)*a*smoothstep(.5,.1,d)*.55,1.);}` });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.onBeforeRender = r => { m.uniforms.px.value = r.getDrawingBufferSize(new T.Vector2()).y / 1080; }; world.add(pts); return m;
}
function rankingBoard(world) {
  const chalk = ['#ece6d6', '#f2c95c', '#eb8d76'];
  const tex = canvasTexture(860, 1190, (x, w, h, rows = [], recent = []) => {
    x.fillStyle = '#171b1a'; x.fillRect(0, 0, w, h); // slate with old wiped chalk
    for (let i = 0; i < 26; i++) { const g = x.createLinearGradient(0, 0, w, 0), y = (i * 173) % h, a = .02 + (i % 5) * .008; g.addColorStop(0, 'rgba(220,225,215,0)'); g.addColorStop(.5, `rgba(220,225,215,${a})`); g.addColorStop(1, 'rgba(220,225,215,0)'); x.fillStyle = g; x.save(); x.translate(w / 2, y); x.rotate(-.12 + (i % 7) * .04); x.fillRect(-w / 2, -40, w, 90); x.restore(); }
    x.font = '112px Iansui'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = chalk[0]; x.fillText(text.ranking, w / 2, 122);
    x.strokeStyle = chalk[0]; x.lineWidth = 6; x.beginPath(); x.moveTo(64, 156); x.bezierCurveTo(250, 146, 600, 164, w - 64, 152); x.stroke();
    rows.slice(0, 8).forEach((r, i) => { const y = 246 + i * 91; x.font = (i ? 80 : 92) + 'px Iansui'; x.fillStyle = r.debt ? chalk[2] : i ? chalk[0] : chalk[1]; x.textAlign = 'left'; x.fillText(r.name, 70, y, 380); x.textAlign = 'right'; x.fillText(r.chips.toLocaleString('en-US'), w - 70, y); if (r.debt) { x.font = '44px Iansui'; x.textAlign = 'center'; x.fillText(`${text.owes} ${r.debt}`, 480, y - 8); } });
    if (recent.length) { x.textAlign = 'left'; x.font = '48px Iansui'; x.fillStyle = 'rgba(236,230,214,.7)'; x.fillText(text.recent, 70, 1012); recent.slice(0, 7).forEach((n, i) => { x.textAlign = 'center'; x.font = (i ? 68 : 84) + 'px Iansui'; const c = n.color; x.fillStyle = c === 'red' ? chalk[2] : c === 'green' ? '#8fd6a0' : chalk[0]; x.fillText(n.n, 116 + i * 105, 1102); if (c === 'red') { x.strokeStyle = chalk[2]; x.lineWidth = 4; x.beginPath(); x.ellipse(116 + i * 105, 1077, 46, 44, .1, 0, 7); x.stroke(); } }); }
    x.globalCompositeOperation = 'destination-over'; x.globalCompositeOperation = 'source-over'; // chalk grain
    x.fillStyle = 'rgba(23,27,26,.5)'; for (let i = 0; i < 5200; i++) x.fillRect((i * 97.3) % w, (i * 53.7 + (i % 13) * 71) % h, 1.6, 1.6);
  });
  const m = new T.Mesh(new T.PlaneGeometry(.86, 1.19), new T.MeshBasicMaterial({ map: tex, color: lin(.62, .52, .40) })); m.rotation.order = 'ZYX'; m.rotation.set(Math.PI / 2 - .10, 0, -.5); m.position.set(2.531, 2.314, 1.465); world.add(m); return tex;
}
