// The roulette table: phases, bets, payouts. Knows nothing about drawing.
import { SPOTS, CHIPS, limitFor, settle, spin, colorOf } from '../rules/roulette.js';

export const PHASES = { open: 22, close: 1.8, spin: 10.4, result: 4.8, pay: 4.2 };
export const LOAN = 500;

export class RouletteTable {
  constructor(players, emit = () => {}, draw = spin) {
    this.players = new Map(players.map(p => [p.id, { chips: 1000, debt: 0, bets: {}, last: [], order: [], ready: false, net: 0, ...p }]));
    this.emit = emit; this.draw = draw; this.history = []; this.round = 0; this.phase = 'idle'; this.left = 0;
  }
  start() { this.#open(); }
  #go(phase, extra = {}) { this.phase = phase; this.left = PHASES[phase]; this.emit({ type: 'phase', phase, seconds: this.left, round: this.round, ...extra }); }
  #open() {
    this.round++;
    for (const p of this.players.values()) {
      p.bets = {}; p.order = []; p.ready = false; p.net = 0;
      if (p.chips < CHIPS[0]) { p.chips += LOAN; p.debt += LOAN; this.emit({ type: 'loan', id: p.id, amount: LOAN }); }
    }
    this.#go('open');
  }
  /** A message from one phone. Returns { ok } or { ok:false, why }. */
  action(id, m) {
    const p = this.players.get(id);
    if (!p) return { ok: false, why: 'who' };
    if (this.phase !== 'open') return { ok: false, why: 'closed' };
    if (m.type === 'bet') return this.#bet(p, m.spot, m.value);
    if (m.type === 'undo') {
      const b = p.order.pop(); if (!b) return { ok: false, why: 'empty' };
      p.chips += b.value; if (!(p.bets[b.spot] -= b.value)) delete p.bets[b.spot];
      p.ready = false; this.emit({ type: 'undo', id, ...b }); return { ok: true };
    }
    if (m.type === 'again') {
      let any = false;
      for (const b of p.last) any = this.#bet(p, b.spot, b.value).ok || any;
      return any ? { ok: true } : { ok: false, why: 'broke' };
    }
    if (m.type === 'ready') { p.ready = true; this.emit({ type: 'ready', id }); if ([...this.players.values()].every(q => q.ready)) this.left = Math.min(this.left, 1.2); return { ok: true }; }
    return { ok: false, why: 'what' };
  }
  #bet(p, spot, value) {
    if (!Object.hasOwn(SPOTS, spot) || !CHIPS.includes(value)) return { ok: false, why: 'what' };
    if (p.chips < value) return { ok: false, why: 'broke' };
    if ((p.bets[spot] ?? 0) + value > limitFor(spot)) return { ok: false, why: 'limit', limit: limitFor(spot) };
    p.chips -= value; p.bets[spot] = (p.bets[spot] ?? 0) + value; p.order.push({ spot, value }); p.ready = false;
    this.emit({ type: 'bet', id: p.id, spot, value }); return { ok: true };
  }
  tick(dt) {
    if (this.phase === 'idle') return;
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
      const s = settle(p.bets, this.result); p.chips += s.returned; p.net = s.net; if (p.order.length) p.last = p.order.slice();
      out[p.id] = { ...s, chips: p.chips };
    }
    return out;
  }
  ranking() { return [...this.players.values()].sort((a, b) => (b.chips - b.debt) - (a.chips - a.debt)); }
  privateState(id) { const { chips, debt, bets, ready, last, net } = this.players.get(id); return { chips, debt, bets, ready, canRepeat: last.length > 0, net, phase: this.phase, left: this.left, result: this.phase === 'result' || this.phase === 'pay' ? this.result : null }; }
}
