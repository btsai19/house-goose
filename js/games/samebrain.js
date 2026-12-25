// 同一個腦袋: everyone answers the same prompt at once; the more people think like you, the more buns you eat.
import { group, doubts, aliasMap, prizes } from '../rules/samebrain.js';
import { randomInt } from '../rules/rng.js';

export const TIME = { rules: 10, ask: 20, judge: 8, score: 3.6, end: 6 };
export const QUESTIONS = 5, LONGEST = 12;
export const parse = ([ask, words]) => ({ ask, sets: words.split(' ').map(w => w.split('/')) });
const fresh = { answer: '', buns: 0, got: 0, prize: 0, ready: false };

export class SameBrain {
  static id = 'samebrain'; static min = 2; static max = 14; static KEEP = ['answer', 'buns', 'got', 'prize'];
  constructor(players, emit = () => {}, { prompts, used = [], first = true, pick = randomInt, questions = QUESTIONS } = {}) {
    this.players = new Map(); players.forEach(p => this.join(p)); this.emit = emit; this.prompts = prompts; this.used = used; this.first = first; this.pick = pick; this.n = 0; this.questions = questions; this.phase = 'idle'; this.left = 0; this.streak = 0; this.step = -1; this.steps = []; this.pairs = []; this.gone = [];
  }
  join(p) { Object.assign(p, structuredClone(fresh)); this.players.set(p.id, p); }
  leave(id) { this.players.delete(id); this.#hurry(); }
  online() { this.#hurry(); }
  get duo() { return this.players.size === 2; }
  start() { this.#go('rules', { seconds: this.first ? TIME.rules : 4 }); }
  #go(phase, { seconds = TIME[phase], ...extra } = {}) { this.phase = phase; this.left = seconds; this.emit({ type: 'phase', phase, seconds, n: this.n, ...extra }); }
  #draw() { let left = this.prompts.map((_, i) => i).filter(i => !this.used.includes(i)); if (!left.length) { this.used.length = 0; left = this.prompts.map((_, i) => i); } this.q = left[this.pick(left.length)]; this.used.push(this.q); this.#read(); }
  #read() { this.prompt = parse(this.prompts[this.q]); this.alias = aliasMap(this.prompt.sets); }
  #ask(next = true) { if (next) this.n++; for (const p of this.players.values()) { p.answer = ''; p.got = 0; } this.same = []; this.pairs = []; this.steps = []; this.step = -1; this.gone = []; this.#draw(); this.#go('ask', { ask: this.prompt.ask }); }
  /** `boss` is true when the message comes from the person in charge. */
  action(id, m, boss = false) {
    const p = this.players.get(id); if (!p && !boss) return { ok: false, why: 'who' };
    if (m.type === 'answer') {
      if (this.phase !== 'ask') return { ok: false, why: 'closed' }; const s = [...String(m.text ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join(''); if (!s) return { ok: false, why: 'empty' };
      const again = !!p.answer; p.answer = s; this.emit({ type: 'answer', id, again }); this.#hurry(); return { ok: true };
    }
    if (m.type === 'ready' && this.phase === 'rules') { p.ready = true; if (this.#here().every(q => q.ready || q.bot)) this.left = Math.min(this.left, .4); return { ok: true }; }
    if (!boss) return { ok: false, why: 'what' };
    if (m.type === 'swap' && this.phase === 'ask') { this.#ask(false); return { ok: true }; }
    if (m.type === 'judge' && this.phase === 'judge') { const q = this.pairs[m.i]; if (!q) return { ok: false, why: 'what' }; q.yes = !!m.yes; if (this.pairs.every(d => d.yes !== undefined)) this.left = Math.min(this.left, .35); this.emit({ type: 'judged' }); return { ok: true }; }
    if (m.type === 'blot' && (this.phase === 'reveal' || this.phase === 'score')) return this.#blot(String(m.key));
    return { ok: false, why: 'what' };
  }
  #here() { return [...this.players.values()].filter(p => p.on !== false); }
  #hurry() { const h = this.#here(); if (this.phase === 'ask' && h.length && h.every(p => p.answer)) this.left = Math.min(this.left, 2.5); }
  tick(dt) {
    if (this.phase === 'idle' || this.phase === 'over') return; this.left -= dt; if (this.left > 0) return;
    if (this.phase === 'rules') this.#ask();
    else if (this.phase === 'ask') { this.pairs = doubts(this.#groups()); this.pairs.length ? this.#go('judge') : this.#reveal(); }
    else if (this.phase === 'judge') { this.same = this.pairs.filter(q => q.yes).map(q => q.keys); this.#reveal(); }
    else if (this.phase === 'reveal') this.#next();
    else if (this.phase === 'score') this.n >= this.questions ? this.#finish() : this.#ask();
    else if (this.phase === 'end') { this.phase = 'over'; this.left = 0; this.emit({ type: 'over' }); }
  }
  #groups() { return group(Object.fromEntries([...this.players.values()].map(p => [p.id, p.answer])), this.alias, this.same); }
  /** Lids come off from the smallest group to the biggest; the loners are shown together first. */
  #reveal() {
    const g = this.#groups(), lone = g.filter(q => q.ids.length === 1), many = g.filter(q => q.ids.length > 1), short = many.length > 4;
    this.steps = [...(lone.length ? [{ kind: 'lone', items: lone, time: 2.6 + .12 * lone.length }] : []), ...many.map((q, i) => ({ kind: 'group', items: [q], buns: q.ids.length - 1, time: i === many.length - 1 ? 3.4 : short ? 2.2 : 2.8 }))];
    if (!this.steps.length) this.steps = [{ kind: 'none', items: [], time: 2.6 }];
    for (const s of this.steps) if (s.kind === 'group') for (const id of s.items[0].ids) { const p = this.players.get(id); p.got = s.buns; p.buns += s.buns; }
    this.streak = many.length ? this.streak + 1 : 0; this.phase = 'reveal'; this.step = -1; this.emit({ type: 'phase', phase: 'reveal', n: this.n, steps: this.steps }); this.#next();
  }
  #next() { if (++this.step >= this.steps.length) return this.#go('score'); const s = this.steps[this.step]; this.left = s.time; this.emit({ type: 'step', i: this.step, step: s }); }
  /** The boss paints over an answer: it leaves the screen and its buns are taken back. */
  #blot(key) {
    if (this.gone.includes(key)) return { ok: false, why: 'what' }; const s = this.steps.find((q, i) => i <= this.step && q.items.some(t => t.key === key)); if (!s) return { ok: false, why: 'what' };
    this.gone.push(key); const it = s.items.find(t => t.key === key); it.text = '█'.repeat(Math.min(4, [...it.text].length)); if (s.buns) for (const id of it.ids) { const p = this.players.get(id); if (p) { p.buns -= s.buns; p.got = 0; } } this.emit({ type: 'blot', key }); return { ok: true };
  }
  #finish() { const list = [...this.players.values()], z = prizes(Object.fromEntries(list.map(p => [p.id, p.buns]))); for (const p of list) { p.prize = z[p.id]; p.chips += p.prize; } this.#go('end', { prizes: z }); }
  pub() {
    const seen = this.steps.slice(0, this.step + 1).map(({ kind, items, buns = 0 }) => ({ kind, buns, items: items.map(({ key, text, ids }) => ({ key: this.gone.includes(key) ? '' : key, text, ids })) })), out = this.phase === 'reveal' || this.phase === 'score';
    return { phase: this.phase, left: this.left, n: this.n, of: this.questions, duo: this.duo, streak: out ? undefined : this.streak, ask: this.n && this.phase !== 'end' ? this.prompt?.ask : null, done: this.phase === 'ask' ? [...this.players.values()].filter(p => p.answer).map(p => p.id) : [], steps: out ? seen : [], buns: this.phase === 'ask' || this.phase === 'score' || this.phase === 'end' ? Object.fromEntries([...this.players.values()].map(p => [p.id, p.buns])) : undefined };
  }
  mine(id, boss = false) {
    const p = this.players.get(id), told = this.phase === 'score' || this.phase === 'end' || (this.phase === 'reveal' && this.steps.slice(0, this.step + 1).some(s => s.items.some(t => t.ids.includes(id))));
    return { ...(p ? { answer: p.answer, got: told ? p.got : null, buns: told || this.phase === 'ask' ? p.buns : null, prize: this.phase === 'end' ? p.prize : 0 } : {}), ...(boss && this.phase === 'judge' ? { pairs: this.pairs.map(q => ({ t: q.texts, yes: q.yes ?? null })) } : {}) };
  }
  save() { return { n: this.n, q: this.q ?? null, questions: this.questions, first: this.first, phase: this.phase, left: this.left, streak: this.streak, same: this.same ?? [], before: this.phase === 'reveal' || this.phase === 'score' }; }
  /** After the big screen reloads: the same question comes back with the answers already given. */
  load(s, kept) {
    Object.assign(this, { n: s.n, q: s.q, questions: s.questions, first: s.first, streak: s.streak, same: s.same }); for (const p of this.players.values()) Object.assign(p, kept[p.id] ?? {}); if (s.q !== null) this.#read();
    if (s.phase === 'rules' || !s.n) return this.start(); if (s.phase === 'end') return this.#go('end', { prizes: Object.fromEntries([...this.players.values()].map(p => [p.id, p.prize])) });
    if (s.phase === 'ask' || s.phase === 'judge') { this.phase = 'ask'; this.left = Math.max(12, s.left); return this.emit({ type: 'phase', phase: 'ask', seconds: this.left, n: this.n, ask: this.prompt.ask, resumed: true }); }
    this.#go('score'); // the buns of this question are already counted
  }
}
