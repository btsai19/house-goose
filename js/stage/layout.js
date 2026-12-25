// Where every bet sits on the big table, and where every player sits around it.
const x0 = .37 - .88 + 1.76 * 330 / 3400, cw = 1.76 * 220 / 3400, y1 = .47 - .98 * 130 / 1900, rh = .98 * 330 / 1900, u = .98 / 1900;
export function spotXY(id) {
  if (id === 'n0') return [x0 - 1.76 * 115 / 3400, y1 - 1.5 * rh];
  if (id[0] === 'n') { const n = +id.slice(1) - 1; return [x0 + (Math.floor(n / 3) + .5) * cw, y1 - (2.5 - n % 3) * rh]; }
  if (id.startsWith('col')) return [x0 + 12 * cw + 1.76 * 105 / 3400, y1 - (3.5 - +id[3]) * rh];
  if (id.startsWith('dozen')) return [x0 + (+id[5] - .5) * 4 * cw, y1 - 3 * rh - 125 * u];
  return [x0 + (['low', 'even', 'red', 'black', 'odd', 'high'].indexOf(id) + .5) * 2 * cw, y1 - 3 * rh - 385 * u];
}
export const cell = { cw, rh };
// plate x,y then where that player's own chips stand
const FEW = [
  { plate: [.42, -.665], bank: [.42, -.565], from: [.42, -1.5] }, { plate: [-.12, -.665], bank: [-.12, -.565], from: [-.12, -1.5] }, { plate: [.96, -.665], bank: [.96, -.565], from: [.96, -1.5] },
  { plate: [1.27, -.30], bank: [1.27, -.195], from: [2.2, -.25] }, { plate: [1.27, .17], bank: [1.27, .275], from: [2.2, .25] },
  { plate: [1.0, .475], bank: [1.0, .585], from: [1.0, 1.5] }, { plate: [.42, .475], bank: [.42, .585], from: [.42, 1.5] }, { plate: [-.16, .475], bank: [-.16, .585], from: [-.16, 1.5] },
];
export const DEALER = [-.62, .60];
// nine to fourteen people: six along each side, two at the end
const MANY = [...[0, 2, 4, 1, 3, 5].map(i => { const x = -.29 + i * .272; return { plate: [x, -.665], bank: [x, -.565], from: [x, -1.5] }; }), { plate: [1.285, -.32], bank: [1.285, -.215], from: [2.2, -.3] }, { plate: [1.285, .15], bank: [1.285, .255], from: [2.2, .2] }, ...[4, 2, 0, 5, 3, 1].map(i => { const x = -.29 + i * .272; return { plate: [x, .475], bank: [x, .585], from: [x, 1.5] }; })];
export const seatsFor = top => top > 8 ? MANY : FEW;
/** Light-true colours, one per seat colour name. */
export const COLORS = { red: [.42, .04, .03], mustard: [.62, .34, .05], teal: [.02, .20, .21], cream: [.60, .52, .40], navy: [.025, .05, .19], olive: [.15, .18, .04], pink: [.62, .19, .21], black: [.02, .02, .022], orange: [.68, .15, .015], purple: [.16, .035, .23], sky: [.20, .46, .62], brown: [.20, .085, .03], mint: [.26, .58, .34], grey: [.24, .25, .245] };
