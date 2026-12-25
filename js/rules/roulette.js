// Single-zero roulette. Pure rules: no drawing, no network.
import { randomInt } from './rng.js';

export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = n => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');

// spot id -> { pays, wins(n) }. "pays" is profit per chip; the stake comes back on top.
export const SPOTS = {};
for (let n = 0; n <= 36; n++) SPOTS['n' + n] = { pays: 35, wins: r => r === n };
for (let i = 1; i <= 3; i++) {
  SPOTS['dozen' + i] = { pays: 2, wins: r => r > (i - 1) * 12 && r <= i * 12 };
  SPOTS['col' + i] = { pays: 2, wins: r => r > 0 && (r - 1) % 3 === i - 1 }; // col1 = 1,4,7…
}
Object.assign(SPOTS, {
  red: { pays: 1, wins: r => RED.has(r) },
  black: { pays: 1, wins: r => r > 0 && !RED.has(r) },
  odd: { pays: 1, wins: r => r % 2 === 1 },
  even: { pays: 1, wins: r => r > 0 && r % 2 === 0 },
  low: { pays: 1, wins: r => r >= 1 && r <= 18 },
  high: { pays: 1, wins: r => r >= 19 && r <= 36 },
});

export const CHIPS = [10, 50, 100];
/** Most one player may leave on one spot. The ceiling rises as the night goes on, so nobody is out of reach late. */
export const LIMITS = [{ inside: 100, outside: 500 }, { inside: 200, outside: 800 }, { inside: 300, outside: 1200 }];
export const limitFor = (spot, level = 0) => LIMITS[Math.min(level, LIMITS.length - 1)][spot[0] === 'n' ? 'inside' : 'outside'];
export const spin = source => randomInt(37, source);

/** One player's betting move, applied in place. The host and the phone both use this, so a phone can show a chip before the host has answered. */
export function play(p, m, level = 0) {
  if (m.type === 'bet') {
    const { spot, value } = m, limit = limitFor(String(spot), level);
    if (!Object.hasOwn(SPOTS, spot) || !CHIPS.includes(value)) return { ok: false, why: 'what' };
    if (p.chips < value) return { ok: false, why: 'broke' };
    if ((p.bets[spot] ?? 0) + value > limit) return { ok: false, why: 'limit', limit };
    p.chips -= value; p.bets[spot] = (p.bets[spot] ?? 0) + value; p.order.push({ spot, value }); p.ready = false; return { ok: true, put: [{ spot, value }] };
  }
  if (m.type === 'undo') {
    const b = p.order.pop(); if (!b) return { ok: false, why: 'empty' };
    p.chips += b.value; if (!(p.bets[b.spot] -= b.value)) delete p.bets[b.spot]; p.ready = false; return { ok: true, back: b };
  }
  if (m.type === 'again') { const put = p.last.filter(b => play(p, { type: 'bet', ...b }, level).ok); return put.length ? { ok: true, put } : { ok: false, why: 'broke' }; }
  if (m.type === 'ready') { p.ready = true; return { ok: true }; }
  return { ok: false, why: 'what' };
}
/** Bets as short text for the wire: "n17:50 red:100". */
export const packBets = list => list.map(b => b.spot + ':' + b.value).join(' ');
export const readBets = s => s ? s.split(' ').map(q => { const [spot, v] = q.split(':'); return { spot, value: +v }; }) : [];

/** One player's bets { spot: amount } against a result. */
export function settle(bets, result) {
  let staked = 0, returned = 0;
  const wins = [];
  for (const [spot, amount] of Object.entries(bets)) {
    const s = SPOTS[spot];
    if (!s) throw new Error('unknown spot ' + spot);
    staked += amount;
    if (s.wins(result)) { returned += amount * (s.pays + 1); wins.push({ spot, amount, profit: amount * s.pays }); }
  }
  return { staked, returned, net: returned - staked, wins };
}
