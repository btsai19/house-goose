// The way in, on paper: a QR code made on this machine, the four letters, and the address.
import qrcode from '../../vendor/qrcode/qrcode.mjs';
import text from '../text/zh-Hant.js';

export function drawQR(x, url, x0, y0, size, dark = '#1a1009', light = '#fffaf0') {
  const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), u = size / (n + 4); x.fillStyle = light; x.fillRect(x0, y0, size, size); x.fillStyle = dark;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(x0 + (c + 2) * u, y0 + (r + 2) * u, u + .6, u + .6);
}
const SERIF = '"Noto Serif TC"', HAND = 'Iansui, "Noto Serif TC"';
/** Poster in the alley, 1000 x 1340. */
export function poster(x, w, h, { url = '', code = '', site = '' } = {}) {
  x.fillStyle = '#e9d9b2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${i % 3 ? '120,84,40' : '255,250,235'},${.02 + (i % 7) * .008})`; x.fillRect((i * 193.7) % w, (i * 89.3) % h, 3 + (i % 23) * 3, 2); }
  x.fillStyle = '#8d2316'; x.fillRect(0, 0, w, 172); x.fillStyle = '#f7e6be'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 108px ${SERIF}`; x.fillText(url ? text.tv.scan : text.title, w / 2, 92);
  if (url) drawQR(x, url, w / 2 - 330, 208, 660); else { x.fillStyle = '#23150a'; x.font = `190px ${HAND}`; text.tv.walkIn.forEach((l, i) => x.fillText(l, w / 2, 470 + i * 250)); x.fillStyle = '#8d2316'; x.font = `64px ${HAND}`; x.fillText(text.tv.walkNote, w / 2, 1150, w - 120); }
  x.fillStyle = '#23150a'; if (code) { x.font = `900 60px ${SERIF}`; x.fillText(text.tv.code, w / 2, 926); x.font = `900 236px ${SERIF}`; const L = [...code]; L.forEach((c, i) => x.fillText(c, w / 2 + (i - (L.length - 1) / 2) * 212, 1074)); } if (site) { x.font = `600 40px ${SERIF}`; x.fillText(site, w / 2, 1250, w - 60); }
}
/** Laminated menu card standing on the hall table, 900 x 640. */
export function standCard(x, w, h, { url = '', code = '' } = {}) {
  x.fillStyle = '#f3e6c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#8d2316'; x.fillRect(0, 0, w, 26); x.fillRect(0, h - 26, w, 26); x.textBaseline = 'middle'; x.fillStyle = '#23150a'; if (!url) { x.textAlign = 'center'; x.font = `900 150px ${SERIF}`; x.fillText(text.title, w / 2, h / 2); return; }
  drawQR(x, url, 40, 70, 500, '#1a1009', '#fffaf0'); x.textAlign = 'center'; x.font = `900 58px ${SERIF}`; x.fillText(text.tv.scan, 715, 140); x.font = `900 50px ${SERIF}`; x.fillStyle = '#8d2316'; x.fillText(text.tv.code, 715, 268); x.fillStyle = '#23150a'; x.font = `900 128px ${SERIF}`; x.fillText(code.slice(0, 2), 715, 376); x.fillText(code.slice(2), 715, 506);
}
