// The alley: a poster with the way in, and an iron door with a slot at eye height.
import * as T from 'three';
import { readMesh, lin, canvasTexture, smoother, lerp } from '../util.js';
import { baked, wrap, puff, bulbs } from '../parts.js';
import { poster } from '../paper.js';

export const FILES = ['geo.json', 'range.json', 'env.jpg', 'wall.jpg', 'floor.jpg', 'floor_r.jpg', 'pics.jpg', 'wall_l.jpg', 'floor_l.jpg', 'pics_l.jpg', 'props.jpg', 'door.jpg', 'slot.jpg'], ONE_ATLAS = true;
const HINGE = [-1.07, 1.6, 0];

export function build(g, A, C, { tier }) {
  const b = baked(g, A, { tier, props: 'props' });
  b.matt('wall', wrap(A.wall, 2.6, tier)); wrap(A.floor, 2.4, tier); wrap(A.floor_r, 2.4, tier); b.gloss('floor', A.floor, { roughnessMap: A.floor_r, roughness: .62, envMapIntensity: 1.3, side: T.FrontSide }); // wet asphalt
  b.matt('pics', A.pics); b.atlas('props');
  // the door turns on its left edge; the slot cover slides
  const hinge = new T.Group(), door = b.atlas('door', A.door, { flat: true }), slot = b.atlas('slot', A.slot, { flat: true }); hinge.position.set(...HINGE); for (const m of [door, slot]) { m.matrixAutoUpdate = true; m.position.set(-HINGE[0], -HINGE[1], 0); hinge.add(m); } g.add(hinge);
  const paper = canvasTexture(1000, 1340, poster), sheet = new T.Mesh(new T.PlaneGeometry(1.0, 1.34, 12, 16), new T.MeshBasicMaterial({ map: paper, color: lin(.70, .60, .47) })); { const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .003 + .010 * Math.pow(Math.abs(x) * 2, 6) * Math.pow(Math.abs(y) / .67, 6) + .0016 * Math.sin(y * 9 + x * 3)); } } // corners lift a little
  sheet.rotation.x = Math.PI / 2; sheet.position.set(.80, 1.5655, 1.50); g.add(sheet); paper.redraw({});
  bulbs(g, [[-.55, 1.40, 2.33, 'w'], [.8, 1.148, 2.485, 's'], [-2.0, -.35, 1.72, 'o'], [-.35, 3.1, 2.2, 'r']]); puff(g, -.55, 1.36, 2.33, .95, lin(.20, .11, .045)); puff(g, .8, 1.1, 2.45, .5, lin(.12, .085, .05));
  const mist = [[-1.2, .4, .35, 2.6], [.9, -.8, .3, 3], [-.2, -2.4, .4, 3.4]].map(([x, y, z, s], i) => ({ s: puff(g, x, y, z, s, lin(.011, .013, .018)), x, i }));
  let open = 0, openTo = 0, peek = 0, peekTo = 0, speed = 1;
  return {
    paper, fog: [[.010, .013, .020], .030], goose: { p: [-.55, 2.20, .43], rz: -Math.PI / 2 }, key: { p: [-.42, .55, 1.72], l: [-.55, 1.9, 1.45], i: 5.5, a: 18 },
    lights: [{ p: [-.55, .9, 2.4], l: [-.55, 2.4, .7], i: 9, c: [1, .66, .38], a: 30 }, { p: [-.35, 3.1, 2.2], l: [-.55, 2.1, .7], i: 16, c: [1, .45, .20], a: 60 }],
    /** 0 shut, 1 open. */
    door(v, s = 1.2) { openTo = v; speed = 1 / s; }, slot(v) { peekTo = v; }, shut() { open = openTo = peek = peekTo = 0; }, get opened() { return open; },
    update(t, dt) {
      open += Math.sign(openTo - open) * Math.min(Math.abs(openTo - open), dt * speed); peek += Math.sign(peekTo - peek) * Math.min(Math.abs(peekTo - peek), dt * 5); hinge.rotation.z = -1.72 * smoother(open); slot.position.x = -HINGE[0] + .36 * peek;
      for (const m of mist) m.s.position.x = m.x + .35 * Math.sin(t * .11 + m.i * 2);
    },
  };
}
