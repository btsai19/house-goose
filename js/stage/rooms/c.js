// Behind the stir-fry shop: green tiles, red stools, a folding table on beer crates, and a fridge that is not a fridge.
import * as T from 'three';
import { lin, canvasTexture, mergeGeo } from '../util.js';
import { baked, wrap, feltGeo, feltMaterial, puff, bulbs, lightShafts, dustMotes, shades, TOP } from '../parts.js';
import { board } from '../boards.js';
import text from '../../text/zh-Hant.js';

export const FILES = ['geo.json', 'range.json', 'env.jpg', 'wall.jpg', 'tile.jpg', 'tile_r.jpg', 'floor.jpg', 'floor_r.jpg', 'pics.jpg', 'wall_l.jpg', 'tile_l.jpg', 'floor_l.jpg', 'pics_l.jpg'];
const LAMPS = [[-.45, .05, 2.06, 'w'], [.75, .05, 2.06, 'w'], [-1.95, 3.55, 2.026, 'w'], [1.85, 4.1, 2.026, 'w'], [.75, 2.55, 2.545, 't'], [.75, 5.35, 2.545, 't'], [1.175, 6.95, 1.99, 'k'], [1.175, 7.95, 1.99, 'k']];

export function build(g, A, C, { tier, props }) {
  const b = baked(g, A, { tier, props });
  b.matt('wall', wrap(A.wall, 2.6, tier)); wrap(A.tile, 1.08, tier); wrap(A.tile_r, 1.08, tier); wrap(A.floor, 1.2, tier); wrap(A.floor_r, 1.2, tier); A.pics.anisotropy = tier.aniso;
  b.gloss('tile', A.tile, { roughnessMap: A.tile_r, roughness: .55, envMapIntensity: .40, color: lin(.44, .50, .52) }); b.gloss('floor', A.floor, { roughnessMap: A.floor_r, roughness: .8, envMapIntensity: .55, color: lin(.44, .42, .44), side: T.FrontSide }); b.matt('pics', A.pics); b.atlas();
  // the folding table: green felt, yellow tape, an aluminium edge
  const alu = new T.MeshStandardMaterial({ color: lin(.42, .43, .42), metalness: 1, roughness: .38, envMapIntensity: 1.1 }), W = 2.9, D = 1.52;
  const edge = mergeGeo([[W + .02, .02, 0, D / 2 + .004], [W + .02, .02, 0, -D / 2 - .004], [.02, D + .02, W / 2 + .004, 0], [.02, D + .02, -W / 2 - .004, 0]].map(([w, d, x, y]) => new T.BoxGeometry(w, d, .045).translate(x, y, TOP - .021)));
  const rim = new T.Mesh(edge, alu), under = new T.Mesh(new T.BoxGeometry(W, D, .02).translate(0, 0, TOP - .03), new T.MeshStandardMaterial({ color: lin(.06, .055, .05), roughness: .8 })); rim.castShadow = rim.receiveShadow = under.castShadow = true;
  const cloth = canvasTexture(2048, 1074, (x, w, h) => {
    x.fillStyle = '#21693b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9ac35'; x.lineWidth = 34; x.strokeRect(44, 44, w - 88, h - 88); x.fillStyle = '#17120e'; for (const [a, c] of [[27, 27], [w - 61, 27], [27, h - 61], [w - 61, h - 61]]) x.fillRect(a, c, 34, 34);
    x.fillStyle = 'rgba(217,172,53,.85)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 150px "Noto Serif TC"'; x.fillText(text.title, w / 2, h - 330);
  }); cloth.redraw(text.title);
  const top = new T.Mesh(feltGeo(W - .01, D - .01, .015), feltMaterial(cloth, C, tier, { sheen: [.04, .12, .06], square: true })); top.material.color = lin(.66, .60, .74); top.position.z = TOP + .0005; top.receiveShadow = top.castShadow = true; g.add(rim, under, top);
  // green enamel on the outside of the lamps, live so that it catches the strip lights
  shades(g, tier, [['flat', .27, .17, -.45, .05, 1.98], ['flat', .27, .17, .75, .05, 1.98], ['flat', .24, .16, -1.95, 3.55, 1.95], ['flat', .24, .16, 1.85, 4.1, 1.95]], new T.MeshStandardMaterial({ color: lin(.020, .085, .050), roughness: .34, envMapIntensity: 1.5 }));
  bulbs(g, LAMPS); puff(g, 1.1, 6.35, 1.0, 1.7, lin(.035, .055, .062)); puff(g, 1.1, 6.2, .3, 1.3, lin(.03, .045, .05)); // cold air spilling from the fridge
  const air = tier.haze ? [lightShafts(g, LAMPS.slice(0, 4).map(([x, y, z], i) => [x, y, z, i < 2 ? 1.3 : 1.05]), { gain: .020, top: .24 }), dustMotes(g, { gain: .35 })] : [];
  const white = board('marker'); white.mesh.rotation.set(Math.PI / 2 - .03, 0, -.42); white.mesh.position.set(2.394, 2.487, 1.62); g.add(white.mesh);
  return {
    board: white, fog: [[.012, .015, .014], .024], goose: { p: [-.95, 1.14, .30], rz: -Math.PI / 2 + .12 }, key: { p: [-.55, .05, 1.95], l: [-.92, 1.05, 1.22], i: 5 },
    lights: [-.45, .75].map(x => ({ p: [x, .05, 2.02], l: [x, .05, 0], i: 13.5, c: [1, .77, .50], a: 63 })), update(t) { for (const u of air) u.t.value = t; },
  };
}
