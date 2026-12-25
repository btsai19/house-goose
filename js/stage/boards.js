// Tonight's ranking, written the way each room would write it: chalk, marker pen, or gilt letters.
import * as T from 'three';
import { lin, canvasTexture } from './util.js';
import text from '../text/zh-Hant.js';

const n3 = n => n.toLocaleString('en-US'), HAND = 'Iansui, "Noto Serif TC"', SERIF = '"Noto Serif TC"';
const chalk = ['#ece6d6', '#f2c95c', '#eb8d76'];

const DRAW = {
  chalk: [860, 1190, .86, 1.19, (x, w, h, { rows = [], recent = [], code = '' } = {}) => {
    x.fillStyle = '#171b1a'; x.fillRect(0, 0, w, h); // slate with old wiped chalk
    for (let i = 0; i < 26; i++) { const g = x.createLinearGradient(0, 0, w, 0), y = (i * 173) % h, a = .02 + (i % 5) * .008; g.addColorStop(0, 'rgba(220,225,215,0)'); g.addColorStop(.5, `rgba(220,225,215,${a})`); g.addColorStop(1, 'rgba(220,225,215,0)'); x.fillStyle = g; x.save(); x.translate(w / 2, y); x.rotate(-.12 + (i % 7) * .04); x.fillRect(-w / 2, -40, w, 90); x.restore(); }
    x.font = `112px ${HAND}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = chalk[0]; x.fillText(text.ranking, w / 2, 122);
    x.strokeStyle = chalk[0]; x.lineWidth = 6; x.beginPath(); x.moveTo(64, 156); x.bezierCurveTo(250, 146, 600, 164, w - 64, 152); x.stroke();
    const many = rows.length > 8 && !recent.length, step = many ? 65 : 91, k = many ? .71 : 1; rows.slice(0, many ? 14 : 8).forEach((r, i) => { const y = 246 + i * step; x.font = `${(i ? 80 : 92) * k}px ${HAND}`; x.fillStyle = r.debt ? chalk[2] : i ? chalk[0] : chalk[1]; x.textAlign = 'left'; x.fillText(r.name, 70, y, 380); x.textAlign = 'right'; x.fillText(n3(r.chips), w - 70, y); if (r.debt) { x.font = `${44 * k}px ${HAND}`; x.textAlign = 'center'; x.fillText(`${text.owes} ${r.debt}`, 480, y - 8); } });
    if (recent.length) { x.textAlign = 'left'; x.font = `48px ${HAND}`; x.fillStyle = 'rgba(236,230,214,.7)'; x.fillText(text.recent, 70, 1012); recent.slice(0, 7).forEach((n, i) => { x.textAlign = 'center'; x.font = `${i ? 68 : 84}px ${HAND}`; const c = n.color; x.fillStyle = c === 'red' ? chalk[2] : c === 'green' ? '#8fd6a0' : chalk[0]; x.fillText(n.n, 116 + i * 105, 1102); if (c === 'red') { x.strokeStyle = chalk[2]; x.lineWidth = 4; x.beginPath(); x.ellipse(116 + i * 105, 1077, 46, 44, .1, 0, 7); x.stroke(); } }); }
    if (code) { x.textAlign = 'right'; x.font = `46px ${HAND}`; x.fillStyle = 'rgba(236,230,214,.75)'; x.fillText(`${text.tv.code} ${code}`, w - 66, recent.length ? 1014 : 1168); }
    x.fillStyle = 'rgba(23,27,26,.5)'; for (let i = 0; i < 5200; i++) x.fillRect((i * 97.3) % w, (i * 53.7 + (i % 13) * 71) % h, 1.6, 1.6); // chalk grain
  }, [.62, .52, .40]],
  marker: [1488, 1051, 1.24, .876, (x, w, h, { rows = [], code = '' } = {}) => {
    x.fillStyle = '#e9e9e2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(${i % 2 ? '60,70,110' : '120,60,50'},${.012 + (i % 4) * .006})`; x.save(); x.translate((i * 331) % w, (i * 197) % h); x.rotate(-.2 + (i % 5) * .1); x.fillRect(-260, -26, 520, 60); x.restore(); } // half-wiped writing
    x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#b3261c'; x.font = `132px ${HAND}`; x.fillText(text.ranking, 74, 150); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#b3261c'; x.beginPath(); x.moveTo(78, 188); x.bezierCurveTo(300, 176, 480, 200, 640, 184); x.stroke();
    if (code) { x.textAlign = 'right'; x.fillStyle = '#23408e'; x.font = `78px ${HAND}`; x.fillText(`${text.tv.code} ${code}`, w - 74, 146); }
    const two = rows.length > 6, per = two ? Math.max(4, Math.ceil(rows.length / 2)) : 6, step = Math.min(196, 800 / per), s = Math.min(118, step * .84), cw = two ? (w - 148 - 90) / 2 : w - 148;
    rows.slice(0, per * (two ? 2 : 1)).forEach((r, i) => { const x0 = 74 + Math.floor(i / per) * (cw + 90), y = 210 + step * (i % per + .78); x.font = `${s}px ${HAND}`; x.fillStyle = r.debt ? '#b3261c' : i ? '#1d2f66' : '#0f6a4d'; x.textAlign = 'left'; x.fillText(r.name, x0, y, cw * .52); x.textAlign = 'right'; x.fillText(r.debt ? `${text.owes} ${n3(r.debt)}` : n3(r.chips), x0 + cw, y, cw * .46); });
  }, [.60, .54, .45]],
  gilt: [900, 1246, .90, 1.246, (x, w, h, { rows = [], code = '' } = {}) => {
    x.fillStyle = '#23110a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${i % 2 ? '90,44,20' : '10,4,2'},${.05 + (i % 6) * .02})`; x.fillRect((i * 83.7) % w, 0, 2 + (i % 5) * 3, h); }
    x.strokeStyle = '#c99a48'; x.lineWidth = 5; x.strokeRect(34, 34, w - 68, h - 68); x.lineWidth = 2; x.strokeRect(48, 48, w - 96, h - 96); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = '#e9bd68'; x.font = `900 104px ${SERIF}`; x.fillText(text.ranking, w / 2, 186); x.fillRect(w / 2 - 150, 222, 300, 4);
    const k = Math.min(1, 9 / Math.max(rows.length, 9)); rows.slice(0, 12).forEach((r, i) => { const y = 326 + i * 96 * k; x.font = `900 ${68 * Math.max(k, .8)}px ${SERIF}`; x.fillStyle = r.debt ? '#e08a6c' : i ? '#d8b06a' : '#ffe2a0'; x.textAlign = 'left'; x.fillText(r.name, 96, y, 380); x.textAlign = 'right'; x.fillText(r.debt ? `${text.owes} ${n3(r.debt)}` : n3(r.chips), w - 96, y); });
    if (code) { x.textAlign = 'center'; x.font = `600 40px ${SERIF}`; x.fillStyle = '#c99a48'; x.fillText(`${text.tv.code}　${code}`, w / 2, h - 76); }
  }, [.80, .70, .56]],
};
export function board(kind) {
  const [w, h, mw, mh, draw, tint] = DRAW[kind], tex = canvasTexture(w, h, draw); tex.redraw({});
  const mesh = new T.Mesh(new T.PlaneGeometry(mw, mh), new T.MeshBasicMaterial({ map: tex, color: lin(...tint) })); mesh.rotation.order = 'ZYX'; return { mesh, draw: o => tex.redraw(o) };
}
