// The old cellar: brick vault, casks, one cask that is not a cask.
import * as T from 'three';
import { lathe, lin } from '../util.js';
import { baked, wrap, bigTable, feltMaterial, puff, bulbs, lightShafts, dustMotes } from '../parts.js';
import { board } from '../boards.js';

export const FILES = ['geo.json', 'range.json', 'env.jpg', 'brick.jpg', 'floor.jpg', 'floor_r.jpg', 'floor_n.jpg', 'shell_l.jpg', 'floor_l.jpg', 'felt.jpg', 'wheel.png'];
const LAMPS = [[-.45, .05, 2.105, 1.35], [.75, .05, 2.105, 1.35], [-2.15, 3.35, 2.126, 1.05], [2.1, 4, 2.076, 1], [-.45, 6.3, 2.076, 1]];
const CANDLES = [[-2.33, -1.2, 1.057], [-2.17, -1.32, .997], [3, 1.1, 1.027], [-3.5, 1.1, 2.072], [3.5, 4.4, 2.072], [-3.5, 4.4, 2.072]];
const GREENS = [[1.65, 9, 1.73], [.5, 10.35, 1.73], [1.65, 11.7, 1.73]];

export function build(g, A, C, { tier, brass, props }) {
  const b = baked(g, A, { tier, props });
  // beyond the open cask the tunnel glows: lift only what lies past the back wall
  const tunnel = (m, k = 1.45) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <opaque_fragment>', `outgoingLight=mix(vec3(dot(outgoingLight,vec3(.3,.6,.1))),outgoingLight,.86)*mix(1.,${k.toFixed(2)},smoothstep(8.,8.7,vDeep));\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'tunnel' + k + m.type; return m; };
  b.add('shell', tunnel(new T.MeshBasicMaterial({ map: wrap(A.brick, 2.6, tier), lightMap: A.shell_l, lightMapIntensity: b.range.shell * Math.PI, color: lin(1.25, 1.2, 1.15), side: T.DoubleSide })));
  for (const k of ['floor', 'floor_r', 'floor_n']) wrap(A[k], 2.9, tier);
  A.shell_l.channel = 1; tunnel(b.gloss('floor', A.floor, { roughnessMap: A.floor_r, roughness: .50, normalMap: A.floor_n, normalScale: new T.Vector2(.7, .7), envMapIntensity: .8, color: lin(.44, .42, .41), side: T.FrontSide }).material); tunnel(b.atlas().material);
  bigTable(g, C, { tier, brass, felt: feltMaterial(A.felt, C, tier, { wheel: true }) });
  bulbs(g, [...LAMPS.map(l => [...l.slice(0, 3), 'w']), ...GREENS.map(l => [...l, 'g'])]);
  GREENS.forEach((q, i) => puff(g, ...q, 1.5 + i * .5, lin(.02, .15, .085))); puff(g, 1.05, 10.9, 1.1, 3.6, lin(.006, .040, .024)); CANDLES.forEach(c => puff(g, c[0], c[1], c[2] + .02, .62, lin(.24, .11, .035)));
  const flameMat = new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: `uniform float t;varying float h;void main(){vec3 p=position;h=p.z/.055;vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);float s=w.x*7.+w.y*13.;p.x+=h*h*.006*sin(t*5.3+s)+h*h*.004*sin(t*11.7+s*2.);p.y+=h*h*.005*sin(t*4.1+s*3.);p.z*=1.+.16*sin(t*7.+s)*sin(t*3.1+s);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`, fragmentShader: `varying float h;void main(){gl_FragColor=vec4(mix(vec3(2.,1.1,.55),vec3(13.,5.6,1.5),smoothstep(0.,.45,h)),1.);}` });
  const flames = new T.InstancedMesh(lathe([[0, 0], [.006, .008], [.0085, .02], [.006, .036], [0, .055]], 12), flameMat, CANDLES.length); CANDLES.forEach((c, i) => flames.setMatrixAt(i, new T.Matrix4().makeTranslation(c[0], c[1], c[2] - .02))); flames.frustumCulled = false; g.add(flames);

  const air = tier.haze ? [lightShafts(g, LAMPS), dustMotes(g)] : [];
  const slate = board('chalk'); slate.mesh.rotation.set(Math.PI / 2 - .10, 0, -.5); slate.mesh.position.set(2.531, 2.314, 1.465); g.add(slate.mesh);
  return {
    board: slate, fog: [[.030, .024, .017], .035], goose: { p: [-.93, 1.12, .42], rz: -Math.PI / 2 + .18 }, key: { p: [-.55, .05, 2.0], l: [-.90, 1.05, 1.32], i: 5 },
    lights: [-.45, .75].map(x => ({ p: [x, .05, 2.09], l: [x, .05, 0], i: 14.5, c: [1, .77, .52], a: 62 })),
    update(t) { flameMat.uniforms.t.value = t; for (const u of air) u.t.value = t; },
  };
}
