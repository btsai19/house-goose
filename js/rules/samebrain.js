// Same brain: pure rules. Turning answers into groups, spotting look-alikes, sharing out the prize.
const LEAD = /^(一|兩|幾)?(個|隻|碗|瓶|杯|包|張|條|顆|台|盒|罐|片|件|雙|把|本|支|枝|塊|串|根|頂|輛|間|家|份|盤|雙)(?=.)/u, TAIL = /(吧|啊|呀|喔|哦|囉|啦|了|的|耶|欸|呢|兒)+$/u;
const VARIANT = { 臺: '台', 裏: '裡', 着: '著', 喫: '吃', 麪: '麵', 爲: '為', 衆: '眾', 妳: '你', 牠: '它', 祂: '他', 她: '他', 烟: '煙', 鷄: '雞', 滷: '魯', 卤: '魯', 鸡: '雞', 面: '麵', 猫: '貓', 妈: '媽', 钱: '錢', 机: '機', 电: '電', 车: '車', 饭: '飯', 鱼: '魚', 鸟: '鳥', 书: '書', 纸: '紙' };
/** The part of an answer that counts: no spaces, marks, measure words or sentence endings. */
export function normal(s) {
  let t = String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\p{Cf}]/gu, '').replace(/./gu, c => VARIANT[c] ?? c);
  if (!t) return String(s).trim(); // an answer made only of symbols still counts as itself
  const cut = t.replace(LEAD, ''); if (/^(一|兩|幾)/u.test(t) && cut.length >= 1) t = cut; const end = t.replace(TAIL, ''); if ([...end].length >= 2) t = end; return t;
}
/** Which answers on the prompt's own list mean the same thing: { normalised word -> first word }. */
export function aliasMap(sets) { const m = new Map(); for (const set of sets) for (const w of set) m.set(normal(w), normal(set[0])); return m; }
export const keyOf = (s, alias) => { const n = normal(s); return alias?.get(n) ?? n; };

function near(a, b) { // one hides inside the other in order, or they differ by a single character
  const [s, l] = [...a].length <= [...b].length ? [[...a], [...b]] : [[...b], [...a]]; if (s.length < 2) return s.length === 1 && l.length === 2 && l[1] === s[0];
  let i = 0; for (const c of l) if (c === s[i]) i++; if (i === s.length) return true;
  if (l.length - s.length > 1 || l.length < 3) return false; let d = 0; if (s.length === l.length) { for (let k = 0; k < l.length; k++) d += s[k] !== l[k]; return d === 1; }
  return false;
}
/** answers: { id: text }. Returns groups, biggest last, each { key, text, ids }. `same` lists pairs of keys the boss has ruled equal. */
export function group(answers, alias, same = []) {
  const root = new Map(), find = k => { while (root.get(k) !== undefined && root.get(k) !== k) k = root.get(k); return k; };
  const by = new Map(); for (const [id, text] of Object.entries(answers)) { if (!String(text ?? '').trim()) continue; const k = keyOf(text, alias); if (!by.has(k)) by.set(k, []); by.get(k).push({ id, text: String(text).trim() }); root.set(k, k); }
  for (const [a, b] of same) if (root.has(a) && root.has(b)) root.set(find(a), find(b));
  const out = new Map(); for (const [k, list] of by) { const r = find(k); out.set(r, [...(out.get(r) ?? []), ...list]); }
  return [...out].map(([key, list]) => { const n = {}; for (const q of list) n[q.text] = (n[q.text] ?? 0) + 1; return { key, text: Object.keys(n).sort((a, b) => n[b] - n[a] || a.length - b.length)[0], ids: list.map(q => q.id) }; }).sort((a, b) => a.ids.length - b.ids.length);
}
/** Pairs worth asking the boss about, the ones that would change most first. */
export function doubts(groups, max = 3) {
  const o = []; for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) if (near(groups[i].key, groups[j].key)) o.push({ a: groups[i], b: groups[j], n: groups[i].ids.length * groups[j].ids.length });
  return o.sort((p, q) => q.n - p.n).slice(0, max).map(({ a, b }) => ({ keys: [a.key, b.key], texts: [a.text, b.text] }));
}
/** Fixed prizes by place; people who tie share the places they cover. */
export const PRIZES = [300, 200, 120, 60], DUO = [40, 80, 120, 180, 240, 300];
export function prizes(scores) {
  const e = Object.entries(scores).sort((a, b) => b[1] - a[1]), out = {}; if (e.length === 2) { for (const [id, s] of e) out[id] = DUO[Math.min(s, DUO.length - 1)]; return out; }
  for (let i = 0; i < e.length;) { let j = i, sum = 0; while (j < e.length && e[j][1] === e[i][1]) sum += PRIZES[Math.min(j++, PRIZES.length - 1)]; for (let k = i; k < j; k++) out[e[k][0]] = Math.round(sum / (j - i) / 10) * 10; i = j; }
  return out;
}
