// The private club: walnut panels, oxblood leather, green glass, and a bookcase that is not a bookcase.
import * as T from 'three';
import { lin, canvasTexture } from '../util.js';
import { baked, wrap, bigTable, feltMaterial, puff, bulbs, lightShafts, dustMotes, shades, frames } from '../parts.js';
import { board } from '../boards.js';
import text from '../../text/zh-Hant.js';

export const FILES = ['geo.json', 'range.json', 'env.jpg', 'walnut.jpg', 'floor.jpg', 'floor_r.jpg', 'rug.jpg', 'pics.jpg', 'shell_l.jpg', 'floor_l.jpg', 'rug_l.jpg', 'pics_l.jpg'];
const LAMPS = [[-.45, .05, 2.17, 'w'], [.75, .05, 2.17, 'w'], [-2.2, 3.4, 2.17, 'w'], [2.05, 4.6, 2.12, 'w'], [-.55, 6.0, 2.12, 'w'], [.85, 9.1, 2.25, 'r'], [.85, 10.5, 2.25, 'r']];

const WALL = 3.885;
export function build(g, A, C, { tier, brass, props }) {
  const b = baked(g, A, { tier, props });
  b.gloss('shell', wrap(A.walnut, 1.5, tier), { roughness: .62, envMapIntensity: .5 }); wrap(A.floor, 1.75, tier, Math.PI / 4); wrap(A.floor_r, 1.75, tier, Math.PI / 4); b.gloss('floor', A.floor, { roughnessMap: A.floor_r, roughness: .75, envMapIntensity: .8, side: T.FrontSide });
  A.rug.anisotropy = tier.aniso; b.matt('rug', A.rug); b.matt('pics', A.pics); b.atlas();
  const cloth = canvasTexture(2048, 1074, (x, w, h) => { x.fillStyle = '#175a5e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c99a48'; x.lineWidth = 6; const r = 250; for (const d of [150, 170]) { x.lineWidth = d === 150 ? 7 : 3; x.beginPath(); x.roundRect(d, d, w - 2 * d, h - 2 * d, r - d * .3); x.stroke(); } x.fillStyle = 'rgba(201,154,72,.9)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 130px "Noto Serif TC"'; x.fillText(text.title, w / 2, h - 330); }); cloth.redraw(text.title);
  bigTable(g, C, { tier, brass, wood: [.42, .24, .16], leather: [.13, .018, .018], felt: Object.assign(feltMaterial(cloth, C, tier, { sheen: [.03, .10, .10] }), { color: lin(.50, .46, .50) }) });
  const glass = new T.MeshPhysicalMaterial({ color: lin(.010, .13, .065), roughness: .10, envMapIntensity: 1.6, clearcoat: tier.coat ? 1 : 0, clearcoatRoughness: .05, emissive: lin(.003, .040, .018) });
  shades(g, tier, [['dome', .235, .17, -.45, .05, 2.10], ['dome', .235, .17, .75, .05, 2.10], ['dome', .24, .17, -2.2, 3.4, 2.1], ['dome', .24, .17, 2.05, 4.6, 2.05], ['dome', .24, .17, -.55, 6.0, 2.05]], glass);
  const gold = new T.MeshStandardMaterial({ color: lin(.62, .40, .14), metalness: 1, roughness: .34, envMapIntensity: 1.9, emissive: lin(.105, .062, .019) }); frames(g, [[-1, 1.62], [-1, 2.86], [-1, 4.10], [-1, 5.34], [1, 4.10], [1, 5.34]].map(([s, y]) => [s, y, 1.86, .62, .82, .088]), WALL, gold);
  bulbs(g, LAMPS); [[.85, 9.1], [.85, 10.5]].forEach(([x, y]) => puff(g, x, y, 2.1, 1.7, lin(.13, .022, .012))); puff(g, .85, 9.6, 1.0, 3, lin(.05, .008, .005));
  const air = tier.haze ? [lightShafts(g, LAMPS.slice(0, 5).map(([x, y, z], i) => [x, y, z, i < 2 ? 1.35 : 1.05]), { gain: .040 }), dustMotes(g, { gain: .45 })] : [];
  const gilt = board('gilt'); gilt.mesh.rotation.set(Math.PI / 2 - .05, 0, -.52); gilt.mesh.position.set(2.592, 2.386, 1.58); g.add(gilt.mesh);
  return {
    board: gilt, fog: [[.022, .014, .010], .030], goose: { p: [-.95, 1.16, .41], rz: -Math.PI / 2 + .15 }, key: { p: [-.55, .05, 2.05], l: [-.92, 1.05, 1.32], i: 5 },
    lights: [-.45, .75].map(x => ({ p: [x, .05, 2.13], l: [x, .05, 0], i: 14.5, c: [1, .76, .50], a: 62 })), update(t) { for (const u of air) u.t.value = t; },
  };
}
