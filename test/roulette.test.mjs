import test from 'node:test';
import assert from 'node:assert/strict';
import { SPOTS, WHEEL, RED, settle, spin, colorOf, limitFor } from '../js/rules/roulette.js';
import { randomInt } from '../js/rules/rng.js';

test('the wheel holds each number 0-36 once', () => assert.deepEqual([...WHEEL].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i)));
test('colours alternate around the wheel', () => { for (let i = 2; i < 37; i++) assert.notEqual(colorOf(WHEEL[i]), colorOf(WHEEL[i - 1])); assert.equal(RED.size, 18); });
test('each spot covers the right count of numbers', () => {
  for (const [id, s] of Object.entries(SPOTS)) { const n = WHEEL.filter(s.wins).length; assert.equal(n, s.pays === 35 ? 1 : s.pays === 2 ? 12 : 18, id); }
});
test('every bet has the same 1/37 house edge', () => {
  for (const id of Object.keys(SPOTS)) { let net = 0; for (let r = 0; r < 37; r++) net += settle({ [id]: 100 }, r).net; assert.equal(net, -100, id); }
});
test('zero beats every outside bet', () => { for (const id of Object.keys(SPOTS)) if (id !== 'n0') assert.equal(settle({ [id]: 10 }, 0).returned, 0, id); });
test('pairs and trios split the table without overlap', () => {
  for (const set of [['red', 'black'], ['odd', 'even'], ['low', 'high'], ['dozen1', 'dozen2', 'dozen3'], ['col1', 'col2', 'col3']])
    for (let r = 1; r <= 36; r++) assert.equal(set.filter(s => SPOTS[s].wins(r)).length, 1, set + ' ' + r);
});
test('known payouts', () => {
  assert.deepEqual(settle({ n17: 10 }, 17), { staked: 10, returned: 360, net: 350, wins: [{ spot: 'n17', amount: 10, profit: 350 }] });
  const s = settle({ n17: 10, black: 50, odd: 50, dozen2: 20, col2: 20, red: 100 }, 17);
  assert.equal(s.staked, 250); assert.equal(s.returned, 360 + 100 + 100 + 60 + 60); assert.equal(s.net, 430);
  assert.equal(settle({}, 5).net, 0);
});
test('unknown spots are refused, limits differ inside and out', () => { assert.throws(() => settle({ n37: 10 }, 1)); assert.equal(limitFor('n5'), 100); assert.equal(limitFor('red'), 500); });
test('spin is even across 370,000 spins', () => {
  const c = new Array(37).fill(0), N = 370000; for (let i = 0; i < N; i++) c[spin()]++;
  const chi = c.reduce((s, x) => s + (x - N / 37) ** 2 / (N / 37), 0); assert.ok(chi < 80, 'chi-square ' + chi); // p < 0.00005 above 80
});
test('randomInt rejects the uneven tail', () => {
  const feed = [0xffffffff, 5]; const src = { getRandomValues: b => { b[0] = feed.shift(); } };
  assert.equal(randomInt(37, src), 5); assert.throws(() => randomInt(0));
});
