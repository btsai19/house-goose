// Everything in the room uses metres with z pointing up, inside one rotated group.
import * as T from 'three';

export const V = (x, y, z) => new T.Vector3(x, z, -y);            // room coordinates -> camera space
export const lin = (r, g, b) => new T.Color().setRGB(r, g, b);
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

/** Spin a [r,z] profile. Walk it so that "outside" stays on the right-hand side. */
export function lathe(profile, seg = 48, { crease = 38, u = 1, v = 1, z = 0 } = {}) {
  const k = profile.length, cos = Math.cos(crease * Math.PI / 180), N = [], pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j < k - 1; j++) { const dr = profile[j + 1][0] - profile[j][0], dz = profile[j + 1][1] - profile[j][1], l = Math.hypot(dr, dz) || 1; N.push([dz / l, -dr / l]); }
  const at = (j, seg0) => { const o = N[seg0 + (j === seg0 ? -1 : 1)], n = N[seg0]; if (!o || o[0] * n[0] + o[1] * n[1] < cos) return n; const x = n[0] + o[0], y = n[1] + o[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  let run = 0;
  for (let j = 0; j < k - 1; j++) {
    const len = Math.hypot(profile[j + 1][0] - profile[j][0], profile[j + 1][1] - profile[j][1]), base = pos.length / 3;
    for (const [p, q] of [[j, run], [j + 1, run + len]]) { const [nr, nz] = at(p, j); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = profile[p][0]; pos.push(r * c, r * s, profile[p][1] + z); nor.push(nr * c, nr * s, nz); uv.push(i / seg * u, q * v); } }
    for (let i = 0; i < seg; i++) { const a = base + i, b = a + 1, c = a + seg + 1, d = c + 1; if (profile[j][0] > 1e-6) idx.push(a, b, d); if (profile[j + 1][0] > 1e-6) idx.push(a, d, c); }
    run += len;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export function mergeGeo(list) {
  const out = new T.BufferGeometry(), idx = []; let n = 0; const names = Object.keys(list[0].attributes);
  for (const a of names) { const s = list[0].attributes[a].itemSize, arr = new Float32Array(list.reduce((t, g) => t + g.attributes[a].count * s, 0)); let o = 0; for (const g of list) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new T.BufferAttribute(arr, s)); }
  for (const g of list) { for (const i of g.index.array) idx.push(i + n); n += g.attributes.position.count; }
  out.setIndex(idx); return out;
}
/** One mesh from geo.json (see build/pack_geo.py), turned back to z-up. */
export function readMesh(m) {
  const raw = atob(m.data), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
  const g = new T.BufferGeometry(), n = m.v, buf = u8.buffer, idx = new (m.wide ? Uint32Array : Uint16Array)(buf, 0, m.i); let o = Math.ceil(idx.byteLength / 4) * 4;
  const q = new Int16Array(buf, o, n * 3), p = new Float32Array(n * 3), nor = new Float32Array(n * 3); o += n * 6;
  for (let i = 0; i < n * 3; i += 3) { p[i] = q[i] * m.s + m.c[0]; p[i + 1] = -(q[i + 2] * m.s + m.c[2]); p[i + 2] = q[i + 1] * m.s + m.c[1]; }
  const uvs = []; for (const f of [m.uv0, m.uv1]) if (f) { const w = new Uint16Array(buf, o, n * 2), u = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) u[i] = w[i] / 65535 * f[2 + i % 2] + f[i % 2]; uvs.push(u); o += n * 4; }
  if (m.extra) { g.setAttribute('side', new T.BufferAttribute(Float32Array.from(new Int8Array(buf, o, n)), 1)); o += n; }
  const k = new Int8Array(buf, o, n * 3); for (let i = 0; i < n * 3; i += 3) { nor[i] = k[i] / 127; nor[i + 1] = -k[i + 2] / 127; nor[i + 2] = k[i + 1] / 127; }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uvs[0]) g.setAttribute('uv', new T.BufferAttribute(uvs[0], 2)); if (uvs[1]) g.setAttribute('uv1', new T.BufferAttribute(uvs[1], 2));
  g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}
/** The room's panorama: a picture whose brightness is stored as a fourth root. The green of the felt below is toned down so it does not tint everything. */
export function readPanorama(img, range) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data, out = new Uint16Array(w * h * 4), lut = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 4 * range), half = T.DataUtils.toHalfFloat, one = half(1);
  for (let y = 0; y < h; y++) { const k = clamp((y / h - .47) / .08) * .8; for (let i = 0; i < w; i++) { const a = (y * w + i) * 4, b = ((h - 1 - y) * w + i) * 4, r = lut[d[a]], g = lut[d[a + 1]], l = lut[d[a + 2]], m = (r + g + l) / 3 * .8; out[b] = half(r + (m * 1.15 - r) * k); out[b + 1] = half(g + (m * .95 - g) * k); out[b + 2] = half(l + (m * .72 - l) * k); out[b + 3] = one; } }
  const t = new T.DataTexture(out, w, h, T.RGBAFormat, T.HalfFloatType); t.colorSpace = T.LinearSRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.mapping = T.EquirectangularReflectionMapping; t.needsUpdate = true; return t;
}
export async function loadAll(base, list, onProgress) {
  let done = 0; const out = {}; const tick = () => onProgress?.(++done / list.length);
  const tl = new T.TextureLoader();
  await Promise.all(list.map(async f => {
    const url = base + f, key = f.replace(/\.\w+$/, '');
    if (/\.(jpg|png|webp)$/.test(f)) { const t = await tl.loadAsync(url); t.colorSpace = /_(r|n)$/.test(key) || key === 'fibre' ? T.NoColorSpace : T.SRGBColorSpace; out[key] = t; }
    else { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); out[f] = await r.json(); }
    tick();
  }));
  return out;
}
const seen = new Set(), waits = new Map();
/** The web fonts arrive in small pieces by character; this fetches whatever a text still needs. */
export function glyphs(str) {
  const fresh = [...new Set(str)].filter(c => !seen.has(c) && c > ' '); if (!fresh.length || !globalThis.document?.fonts) return null; const t = fresh.join(''); if (waits.has(t)) return waits.get(t);
  const w = Promise.allSettled([document.fonts.load('900 40px "Noto Serif TC"', t), document.fonts.load('40px Iansui', t)]).then(() => { fresh.forEach(c => seen.add(c)); waits.delete(t); }); waits.set(t, w); return w;
}
/** A picture drawn by hand. It draws at once, and again when missing letters have arrived. */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; let turn = 0;
  const paint = a => { x.clearRect(0, 0, w, h); draw(x, w, h, ...a); t.needsUpdate = true; };
  t.redraw = (...a) => { const me = ++turn; paint(a); glyphs(JSON.stringify(a) ?? '')?.then(() => { if (me === turn) paint(a); }); }; return t;
}
/** Breaks a line so it fits, at any character for Chinese. Returns the lines at the biggest size that fits the box. */
export function fitText(x, str, font, w, h, { max = 300, min = 24, lead = 1.16, lines = 3 } = {}) {
  for (let s = max; ; s = Math.floor(s * .94)) {
    x.font = font(s); const out = ['']; for (const c of str) { if (c === '\n') { out.push(''); continue; } const l = out.at(-1) + c; if (x.measureText(l).width > w && out.at(-1) && !'，。、！？：）」'.includes(c)) out.push(c); else out[out.length - 1] = l; }
    if ((out.length <= lines && out.length * s * lead <= h && out.every(l => x.measureText(l).width <= w)) || s <= min) { if (out.length === 2 && !str.includes('\n') && [...out[1]].length < 3) { const all = [...str], k = Math.ceil(all.length / 2); return { size: s, lines: [all.slice(0, k).join(''), all.slice(k).join('')] }; } return { size: s, lines: out }; }
  }
}
/** Keep environment reflections but drop its diffuse part, for surfaces whose light is baked. */
export const bakedOnly = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, '')); }; return m; };
