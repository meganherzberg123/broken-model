// Run with: node test.js
const assert = require('assert');
const M = require('./model.js');
const good = M.evaluate(M.correct());
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} should be ${b}`);

// The correct model, worked out again without the formula engine.
let rev = 200, debt = 160, notes = 40;
[[.08, .205], [.07, .21], [.06, .215], [.06, .22], [.05, .22]].forEach(([g, m], i) => {
  const next = rev * (1 + g), pik = notes * .11, profit = (next * (m - .04) - debt * .08 - pik) * .75;
  const cash = profit + next * .04 + pik - next * .045 - (next - rev) * .1;
  debt -= Math.min(debt, Math.max(0, cash)); notes += pik; rev = next;
  near(good[M.YEARS[i] + 35], debt); near(good[M.YEARS[i] + 36], notes); near(good[M.YEARS[i] + 17], rev);
});
const sale = rev * .22 * 9, multiple = (sale * .985 - debt - notes) * .9 / (360 + 7.2 - 160 - 40);
near(good.B45, multiple); near(good.B46, multiple ** .2 - 1);

// Every mistake changes its own cell. Every one except the deliberately matching typed number moves the return.
M.MISTAKES.forEach((m, i) => {
  const v = M.evaluate(M.plant([i]));
  assert(m.why.every(w => M.REASONS[w]));
  assert.notEqual(M.correct()[m.cell], m.bad);
  if (m.bad === -12.27) near(+good[m.cell].toFixed(2), m.bad);
  else {
    assert(Math.abs(v[m.cell] - good[m.cell]) > .05 || m.cell === 'B46', m.t + ' is too small to see');
    assert(Math.abs(v.B46 - good.B46) > 1e-5, m.t + ' does not change the return');
  }
  console.log(m.round, m.cell.padEnd(4), good[m.cell].toFixed(2).padStart(9), v[m.cell].toFixed(2).padStart(9), (v.B46 * 100).toFixed(1) + '%', m.t);
});

// Random versions are always valid, full marks are always 36, and codes survive a round trip.
const seen = [new Set(), new Set(), new Set()];
const perfect = ids => Object.fromEntries(ids.map(i => [M.MISTAKES[i].cell, M.MISTAKES[i].why[0]]));
for (let n = 0; n < 3000; n++) {
  const rounds = [0, 1, 2].map(r => {
    const ids = M.pick(r);
    ids.forEach(i => seen[r].add(i));
    assert(Object.values(M.evaluate(M.plant(ids))).every(Number.isFinite));
    return { ids, flags: perfect(ids), secs: 60 };
  });
  assert.equal(M.score(rounds).points, M.MAX);
}
assert.equal(seen.reduce((n, s) => n + s.size, 0), M.MISTAKES.length, 'some mistakes are never picked');
const ids = M.pick(0), r = { name: 'Zoë', years: '3 to 5', field: 'M&A', rounds: [{ ids, flags: perfect(ids), secs: 90 }, { ids: M.pick(1), flags: { B4: 'line' }, secs: 180 }], timed: true, day: '2026-12-23' };
assert.deepEqual(M.decode('hi ' + M.encode(r) + ' bye'), r);
assert.equal(M.score(r.rounds).points, 6);
assert.throws(() => M.decode('BM2.xxxx'));
assert.throws(() => M.decode(M.encode({ ...r, rounds: [{ ids, flags: {}, secs: 1 }, r.rounds[1]] })), 'skipping a round should fail');
console.log('Correct return', (good.B46 * 100).toFixed(1) + '%, multiple', good.B45.toFixed(2) + 'x. All tests passed.');
