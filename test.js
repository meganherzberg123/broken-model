// Run with: node test.js
const assert = require('assert');
const M = require('./model.js');
const good = M.evaluate(M.correct());
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} should be ${b}`);

// The correct model, worked out again without the formula engine.
let rev = 200, debt = 180;
[[.08, .205], [.07, .21], [.06, .215], [.06, .22], [.05, .22]].forEach(([g, m], i) => {
  const next = rev * (1 + g), profit = (next * (m - .04) - debt * .08) * .75;
  const cash = profit + next * .04 - next * .045 - (next - rev) * .1;
  debt -= Math.min(debt, Math.max(0, cash)); rev = next;
  near(good[M.YEARS[i] + 29], debt); near(good[M.YEARS[i] + 13], rev);
});
const multiple = (rev * .22 * 9 - debt) / (360 + 7.2 - 180);
near(good.B34, multiple); near(good.B35, multiple ** .2 - 1);

// Every mistake changes its own cell and the final return.
M.MISTAKES.forEach((m, i) => {
  const v = M.evaluate(M.plant([i]));
  assert(Math.abs(v[m.cell] - good[m.cell]) > .05 || m.cell === 'B35', m.t + ' is too small to see');
  assert(Math.abs(v.B35 - good.B35) > 1e-5, m.t + ' does not change the return');
  assert(M.REASONS[m.why]);
  console.log(m.cell.padEnd(4), String(good[m.cell].toFixed(3)).padStart(9), v[m.cell].toFixed(3).padStart(9), (v.B35 * 100).toFixed(1) + '%', m.t);
});

// Random versions are always valid, and codes survive a round trip.
let lo = 9, hi = -9;
for (let n = 0; n < 5000; n++) {
  const ids = M.pick(), v = M.evaluate(M.plant(ids));
  assert(ids.length === 7 && Object.values(v).every(Number.isFinite));
  lo = Math.min(lo, v.B35); hi = Math.max(hi, v.B35);
  const all = Object.fromEntries(ids.map(i => [M.MISTAKES[i].cell, M.MISTAKES[i].why]));
  assert.equal(M.score(ids, all).points, 14);
}
const r = { name: 'Zoë', years: '3 to 5', field: 'M&A', ids: M.pick(), flags: { B8: 'missing', C13: 'year' }, secs: 90, timed: true, day: '2026-12-23' };
assert.deepEqual(M.decode('hi ' + M.encode(r) + ' bye'), r);
assert.throws(() => M.decode('BM1.xxxx'));
console.log('Correct return', (good.B35 * 100).toFixed(1) + '%, multiple', good.B34.toFixed(2) + 'x. Broken returns from', (lo * 100).toFixed(1) + '% to', (hi * 100).toFixed(1) + '%. All tests passed.');
