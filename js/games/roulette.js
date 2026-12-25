// The roulette table: phases, bets, payouts. Knows nothing about drawing or networks.
// Every game offers the same handles: start, action, tick, join, leave, pub, mine, save, load; it calls emit({type:'over'}) when the sitting ends.
import { CHIPS, settle, spin, colorOf, play, packBets, LIMITS } from '../rules/roulette.js';

export const PHASES = { open: 22, close: 1.8, spin: 10.4, result: 4.8, pay: 4.2 };
export const LOAN = 500, ROUNDS = 5;
const fresh = { bets: {}, order: [], last: [], ready: false, net: 0, won: 0 };

export class RouletteTable {
  static id = 'roulette'; static min = 1; static max = 14;
  /** `players` are shared objects: chips and debt live on them and stay correct when the sitting ends. */
  constructor(players, emit = () => {}, { draw = spin, rounds = Infinity, level = 0 } = {}) {
    this.players = new Map(); players.forEach(p => this.join(p));
    this.emit = emit; this.draw = draw; this.rounds = rounds; this.level = level; this.history = []; this.round = 0; this.phase = 'idle'; this.left = 0;
  }
  start() { this.#open(); }
  join(p) { Object.assign(p, { chips: p.chips ?? 1000, debt: p.debt ?? 0 }, structuredClone(fresh)); this.players.set(p.id, p); if (this.phase === 'open') this.#lend(p); }
  leave(id) { const p = this.players.get(id); if (!p) return; if (this.phase === 'open') while (p.order.length) this.action(id, { type: 'undo' }); this.players.delete(id); this.#hurry(); }
  #go(phase, extra = {}) { this.phase = phase; this.left = PHASES[phase]; this.emit({ type: 'phase', phase, seconds: this.left, round: this.round, ...extra }); }
  #lend(p) { if (p.chips >= CHIPS[0]) return; p.chips += LOAN; p.debt += LOAN; this.emit({ type: 'loan', id: p.id, amount: LOAN }); }
  #open() {
    if (this.round >= this.rounds) { this.phase = 'over'; this.left = 0; return this.emit({ type: 'over' }); }
    this.round++;
    for (const p of this.players.values()) { Object.assign(p, { bets: {}, order: [], ready: false, net: 0 }); this.#lend(p); }
    this.#go('open');
  }
  /** A message from one phone. Returns { ok } or { ok:false, why }. */
  action(id, m) {
    const p = this.players.get(id);
    if (!p) return { ok: false, why: 'who' };
    if (this.phase !== 'open') return { ok: false, why: 'closed' };
    const r = play(p, m, this.level); if (!r.ok) return r;
    for (const b of r.put ?? []) this.emit({ type: 'bet', id, ...b });
    if (r.back) this.emit({ type: 'undo', id, ...r.back });
    if (m.type === 'ready') { this.emit({ type: 'ready', id }); this.#hurry(); }
    return { ok: true };
  }
  #hurry() { const here = [...this.players.values()].filter(p => p.on !== false); if (this.phase === 'open' && here.length && here.every(p => p.ready)) this.left = Math.min(this.left, 1.2); } // nobody waits for someone who dropped out
  online() { this.#hurry(); }
  tick(dt) {
    if (this.phase === 'idle' || this.phase === 'over') return;
    this.left -= dt;
    if (this.left > 0) return;
    if (this.phase === 'open') this.#go('close');
    else if (this.phase === 'close') { this.result = this.draw(); this.#go('spin', { result: this.result }); } // decided before the wheel moves
    else if (this.phase === 'spin') { this.history.unshift(this.result); this.history.length = Math.min(this.history.length, 12); this.#go('result', { result: this.result, color: colorOf(this.result) }); }
    else if (this.phase === 'result') this.#go('pay', { result: this.result, outcomes: this.#settle() });
    else this.#open();
  }
  #settle() {
    const out = {};
    for (const p of this.players.values()) {
      const s = settle(p.bets, this.result); p.chips += s.returned; p.net = s.net; p.won += s.net; if (p.order.length) p.last = p.order.slice();
      out[p.id] = { ...s, chips: p.chips };
    }
    return out;
  }
  ranking() { return [...this.players.values()].sort((a, b) => (b.chips - b.debt) - (a.chips - a.debt)); }
  /** What every phone may know. */
  pub() { return { phase: this.phase, left: this.left, round: this.round, rounds: this.rounds === Infinity ? 0 : this.rounds, level: Math.min(this.level, LIMITS.length - 1), result: this.phase === 'result' || this.phase === 'pay' ? this.result : null, history: this.history.slice(0, 8) }; }
  /** What only this player and the host know. */
  mine(id) { const p = this.players.get(id); if (!p) return null; return { order: packBets(p.order), last: packBets(p.last), ready: p.ready, net: p.net }; }
  /** Everything one phone needs, unpacked (used when phone and table are in the same page). */
  privateState(id) { const { chips, debt, bets, ready, last, net } = this.players.get(id); return { chips, debt, bets, ready, canRepeat: last.length > 0, net, ...this.pub() }; }
  save() { return { round: this.round, rounds: this.rounds, level: this.level, history: this.history, phase: this.phase, left: this.left, result: this.result ?? null }; }
  /** After the big screen reloads: bets still stand, and a number already drawn stays drawn. */
  load(s, kept) {
    Object.assign(this, { round: s.round, rounds: s.rounds ?? Infinity, level: s.level, history: s.history, result: s.result }); for (const p of this.players.values()) Object.assign(p, kept[p.id] ?? {});
    if (s.phase === 'open') { this.phase = 'open'; this.left = Math.max(12, s.left); this.emit({ type: 'phase', phase: 'open', seconds: this.left, round: this.round, resumed: true }); }
    else if (s.phase === 'close') this.#go('close'); else if (s.phase === 'spin') this.#go('spin', { result: this.result });
    else if (s.phase === 'result') this.#go('result', { result: this.result, color: colorOf(this.result) }); else this.#open();
  }
  static KEEP = ['bets', 'order', 'last', 'ready', 'net', 'won'];
}
