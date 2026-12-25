import test from 'node:test';
import assert from 'node:assert/strict';
import { RouletteTable, LOAN } from '../js/games/roulette.js';
const mk = (n, log = []) => { const t = new RouletteTable([{ id: 'a' }, { id: 'b' }], e => log.push(e), { draw: () => n }); t.start(); return t; };
const run = (t, phase) => { for (let i = 0; i < 5000 && t.phase !== phase; i++) t.tick(.05); assert.equal(t.phase, phase); };
test('a winning straight pays 35 to 1 and returns the stake', () => { const t = mk(17); t.action('a', { type: 'bet', spot: 'n17', value: 10 }); run(t, 'pay'); assert.equal(t.players.get('a').chips, 1350); assert.equal(t.players.get('b').chips, 1000); });
test('chips can never go below zero and limits hold', () => {
  const t = mk(0); for (let i = 0; i < 40; i++) for (const s of ['red', 'black', 'odd']) t.action('a', { type: 'bet', spot: s, value: 100 });
  const p = t.players.get('a'); assert.equal(p.chips, 0); assert.ok(Object.values(p.bets).every(v => v <= 500)); assert.equal(t.action('a', { type: 'bet', spot: 'n1', value: 10 }).why, 'broke');
  assert.equal(t.action('b', { type: 'bet', spot: 'n1', value: 100 }).ok, true); assert.equal(t.action('b', { type: 'bet', spot: 'n1', value: 10 }).why, 'limit');
});
test('bets after the call are refused', () => { const t = mk(3); run(t, 'close'); assert.equal(t.action('a', { type: 'bet', spot: 'red', value: 10 }).why, 'closed'); });
test('bad messages change nothing', () => { const t = mk(3); for (const m of [{ type: 'bet', spot: 'n99', value: 10 }, { type: 'bet', spot: 'constructor', value: 10 }, { type: 'bet', spot: 'red', value: -50 }, { type: 'bet', spot: 'red', value: 7 }, { type: 'x' }]) assert.equal(t.action('a', m).ok, false); assert.equal(t.players.get('a').chips, 1000); });
test('undo gives the chip back, repeat places the last round again', () => {
  const t = mk(0); t.action('a', { type: 'bet', spot: 'red', value: 50 }); t.action('a', { type: 'bet', spot: 'n5', value: 10 }); t.action('a', { type: 'undo' }); assert.deepEqual(t.players.get('a').bets, { red: 50 });
  run(t, 'pay'); run(t, 'open'); assert.equal(t.players.get('a').chips, 950); t.action('a', { type: 'again' }); assert.deepEqual(t.players.get('a').bets, { red: 50 });
});
test('going broke brings a loan, not an exit', () => { const t = mk(0); for (let i = 0; i < 5; i++) { t.action('a', { type: 'bet', spot: 'red', value: 100 }); t.action('a', { type: 'bet', spot: 'odd', value: 100 }); } run(t, 'pay'); run(t, 'open'); const p = t.players.get('a'); assert.equal(p.chips, LOAN); assert.equal(p.debt, LOAN); });
test('the result is fixed and sent when the wheel starts', () => { const log = []; const t = mk(29, log); run(t, 'spin'); assert.equal(log.at(-1).result, 29); assert.equal(t.privateState('a').result, null); });
test('everyone ready closes betting early', () => { const t = mk(1); t.action('a', { type: 'ready' }); t.action('b', { type: 'ready' }); assert.ok(t.left <= 1.2); });
test('no chips appear or vanish over 300 random rounds', () => {
  let paid = 0; const t = new RouletteTable([{ id: 'a' }, { id: 'b' }], e => { if (e.outcomes) for (const o of Object.values(e.outcomes)) paid += o.net; if (e.type === 'loan') paid += e.amount; }); t.start();
  for (let r = 0; r < 300; r++) { for (const id of ['a', 'b']) for (let k = 0; k < 6; k++) t.action(id, { type: 'bet', spot: 'n' + Math.floor(Math.random() * 37), value: 10 }); run(t, 'pay'); run(t, 'open'); }
  assert.equal([...t.players.values()].reduce((s, p) => s + p.chips, 0), 2000 + paid);
});
