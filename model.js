// The buyout model, the mistakes that can be planted in it, and a small formula engine.
// Used by index.html in the browser and by test.js in Node.
(function (root) {
  const YEARS = ['C', 'D', 'E', 'F', 'G']; // years 1 to 5. Column B is the deal date.
  const prev = c => String.fromCharCode(c.charCodeAt(0) - 1);

  // [row, label, kind]. kind sets the number format; no kind means a section heading.
  const ROWS = [
    [1, 'The deal (£m)'],
    [2, 'EBITDA at purchase', 'n'], [3, 'Purchase multiple', 'x'], [4, 'Purchase price', 'n'],
    [5, 'Deal fees, 2% of price', 'n'], [6, 'Senior debt, as a multiple of EBITDA', 'x'], [7, 'Senior debt raised', 'n'],
    [8, 'Loan notes raised', 'n'], [9, 'Equity invested', 'n'], [10, 'Senior interest rate', 'p'],
    [11, 'Loan note interest rate', 'p'], [12, 'Tax rate', 'p'], [13, 'Exit multiple', 'x'],
    [14, 'Exit costs, share of sale price', 'p'], [15, 'Management share of equity', 'p'],
    [16, 'Profit (£m)'],
    [17, 'Revenue', 'n'], [18, 'Revenue growth', 'p'], [19, 'EBITDA margin', 'p'], [20, 'EBITDA', 'n'],
    [21, 'Depreciation, 4% of revenue', 'n'], [22, 'Operating profit', 'n'], [23, 'Senior interest, on opening debt', 'n'],
    [24, 'Loan note interest, added to the loan', 'n'], [25, 'Profit before tax', 'n'], [26, 'Tax', 'n'], [27, 'Net profit', 'n'],
    [28, 'Cash and debt (£m)'],
    [29, 'Add back depreciation', 'n'], [30, 'Add back loan note interest', 'n'],
    [31, 'Capital spending, 4.5% of revenue', 'n'], [32, 'Working capital, 10% of revenue growth', 'n'],
    [33, 'Cash available to repay debt', 'n'], [34, 'Senior debt repaid', 'n'], [35, 'Closing senior debt', 'n'],
    [36, 'Closing loan notes', 'n'],
    [37, 'Sale after five years (£m)'],
    [38, 'Sale price', 'n'], [39, 'Exit costs', 'n'], [40, 'Less senior debt', 'n'], [41, 'Less loan notes', 'n'],
    [42, 'Equity value', 'n'], [43, 'Management share', 'n'], [44, 'Investor proceeds', 'n'],
    [45, 'Money multiple', 'x'], [46, 'Annual return (IRR)', 'p']
  ];
  const HEADS = [16, 28]; // headings that carry the year labels

  function correct() {
    const s = {
      B2: 40, B3: 9, B4: '=B2*B3', B5: '=B4*2%', B6: 4, B7: '=B2*B6', B8: 40, B9: '=B4+B5-B7-B8',
      B10: 0.08, B11: 0.11, B12: 0.25, B13: 9, B14: 0.015, B15: 0.1,
      B17: 200, B19: 0.2, B20: '=B17*B19', B35: '=B7', B36: '=B8',
      B38: '=G20*B13', B39: '=-B38*B14', B40: '=-G35', B41: '=-G36', B42: '=B38+B39+B40+B41',
      B43: '=-B42*B15', B44: '=B42+B43', B45: '=B44/B9', B46: '=B45^(1/5)-1'
    };
    const growth = [0.08, 0.07, 0.06, 0.06, 0.05], margin = [0.205, 0.21, 0.215, 0.22, 0.22];
    YEARS.forEach((c, i) => {
      const p = prev(c);
      Object.assign(s, {
        [c + 17]: `=${p}17*(1+${c}18)`, [c + 18]: growth[i], [c + 19]: margin[i], [c + 20]: `=${c}17*${c}19`,
        [c + 21]: `=-${c}17*4%`, [c + 22]: `=${c}20+${c}21`, [c + 23]: `=-${p}35*$B$10`, [c + 24]: `=-${p}36*$B$11`,
        [c + 25]: `=${c}22+${c}23+${c}24`, [c + 26]: `=-${c}25*$B$12`, [c + 27]: `=${c}25+${c}26`,
        [c + 29]: `=-${c}21`, [c + 30]: `=-${c}24`, [c + 31]: `=-${c}17*4.5%`, [c + 32]: `=-(${c}17-${p}17)*10%`,
        [c + 33]: `=${c}27+${c}29+${c}30+${c}31+${c}32`, [c + 34]: `=-MIN(${p}35,MAX(0,${c}33))`,
        [c + 35]: `=${p}35+${c}34`, [c + 36]: `=${p}36-${c}24`
      });
    });
    return s;
  }

  const REASONS = {
    sign: 'Wrong sign (plus or minus)', year: 'Wrong year', line: 'Uses the wrong line',
    missing: 'Leaves something out', typed: 'Typed number, not a formula', twice: 'Counts something twice'
  };

  // Seconds allowed, and points for the right cell with the right reason.
  // The right cell with the wrong reason earns half. Flagging a correct cell costs half.
  const ROUNDS = [{ secs: 120, pts: 2 }, { secs: 180, pts: 4 }, { secs: 240, pts: 6 }];
  const PER_ROUND = 3, TO_PASS = 2, MAX = 36;

  // round, cell, broken content, accepted reasons, title, explanation, call question.
  // Result codes refer to positions in this list, so only add to the end.
  const MISTAKES = [
    // Round 1: the number itself looks odd.
    [1, 'F17', '=D17*(1+F18)', ['year'], 'Year 4 revenue grows from year 2', 'Year 4 should grow from year 3. Skipping a year loses a year of growth.', 'What is your first check on a revenue build someone else made?'],
    [1, 'C34', '=MIN(B35,MAX(0,C33))', ['sign'], 'Repayment increases the debt', 'A repayment has to bring the balance down. Here it pushes debt up.', 'How would you sense-check a debt schedule in ten seconds?'],
    [1, 'D22', '=D20-D21', ['sign'], 'Depreciation added instead of taken away', 'Depreciation is already negative in this model, so subtracting it adds it to profit.', 'How do you keep signs consistent across a model?'],
    [1, 'F33', '=F20+F27+F29+F30+F31+F32', ['twice'], 'EBITDA counted twice in cash flow', 'Net profit already starts from EBITDA, so adding EBITDA again double counts it.', 'How would you spot a double count from the outputs alone?'],
    [1, 'G32', '=(G17-F17)*10%', ['sign'], 'Working capital has the wrong sign', 'A growing company ties up more cash in stock and unpaid invoices, so this should reduce cash.', 'Why does a growing company often run short of cash?'],
    [1, 'E23', -5, ['typed'], 'Senior interest typed in by hand', 'A typed number does not move when the debt or the rate changes.', 'How do you find hard-coded numbers in a large model?'],
    [1, 'B38', '=G17*B13', ['line'], 'Sale price based on revenue', 'The exit multiple is a multiple of EBITDA, not of revenue.', 'When would you value a company on revenue instead of EBITDA?'],
    // Round 2: the number looks possible, so the formula has to be read.
    [2, 'B9', '=B4-B7-B8', ['missing'], 'Fees left out of the equity cheque', 'The buyer pays the price and the fees. Leaving fees out makes the equity look smaller and the return look better.', 'How do you check that sources and uses balance?'],
    [2, 'D26', '=-D20*$B$12', ['line'], 'Tax charged on EBITDA', 'Tax is charged on profit after depreciation and interest, not on EBITDA.', 'Walk me from EBITDA to net profit.'],
    [2, 'B40', '=-B7', ['line', 'year'], 'Exit uses the senior debt raised on day one', 'Five years of repayments are ignored. The sale should repay only the debt that is left.', 'What creates value in a buyout besides profit growth?'],
    [2, 'B46', '=B45^(1/4)-1', ['year'], 'Return worked out over four years', 'The money is invested for five years. Using four overstates the annual return.', 'Roughly what annual return is 2.5 times your money in five years?'],
    [2, 'E33', '=E27+E29+E30+E32', ['missing'], 'Capital spending left out of cash flow', 'The company has to pay for equipment before it can repay debt.', 'Which cash costs does EBITDA hide?'],
    [2, 'B38', '=F20*B13', ['year'], 'Sale price uses year 4 profit', 'The company is sold at the end of year 5, so the price should use year 5 EBITDA.', 'Would you value an exit on last year’s or next year’s profit, and why?'],
    [2, 'F31', -10, ['typed'], 'Capital spending typed in by hand', 'Every other year is 4.5% of revenue. This one will not move if revenue changes.', 'When is it acceptable to type over a formula?'],
    [2, 'B42', '=B38+B39+B40', ['missing'], 'Loan notes not repaid at exit', 'Loan notes and their built-up interest are repaid before equity holders get anything.', 'Who gets paid first when a buyout is sold?'],
    // Round 3: the number looks normal and the formula looks reasonable.
    [3, 'F26', '=-F22*$B$12', ['line', 'missing'], 'Tax ignores interest', 'This taxes operating profit. In this model tax is charged after interest, as every other year shows.', 'How does debt change a company’s tax bill, and what limits that?'],
    [3, 'E36', '=D36+$B$8*$B$11', ['line', 'year', 'missing'], 'Loan note interest stops compounding', 'Interest is worked out on the original loan. It should be charged on the opening balance, which already includes earlier interest.', 'What does interest that is added to the loan do to equity returns over a long hold?'],
    [3, 'E33', '=E27+E29+E31+E32', ['missing'], 'Non-cash interest not added back', 'Loan note interest cut net profit but no cash left the company, so it has to be added back.', 'Which items in net profit are not cash?'],
    [3, 'B43', '=-B38*B15', ['line'], 'Management paid a share of the sale price', 'Management owns part of the equity. Its share comes after debt, loan notes and costs.', 'How would you model management’s share if it only applied above a hurdle?'],
    [3, 'D23', '=-B35*$B$10', ['year'], 'Senior interest uses debt from a year too early', 'Year 2 interest should use debt at the end of year 1. This uses the deal date.', 'When would you use average debt for interest, and what problem does it cause?'],
    [3, 'F32', '=-(F17-D17)*10%', ['year'], 'Working capital covers two years of growth', 'Year 4 should only fund growth since year 3. This goes back to year 2.', 'How would you build working capital from days instead of a percentage?'],
    [3, 'B39', '=-B4*B14', ['line', 'year'], 'Exit costs based on the purchase price', 'Advisers on the sale are paid on the sale price, not on what was paid five years earlier.', 'Which costs come out between sale price and equity?'],
    [3, 'G31', -12.27, ['typed'], 'Typed number that matches the right answer', 'The value is right today, so it is easy to miss. It will be wrong as soon as a revenue assumption changes.', 'What would you do to a model before running different scenarios?'],
    [3, 'D24', '=-C36*$B$10', ['line'], 'Loan notes charged the senior rate', 'Loan notes are riskier and carry the higher rate. This uses the senior debt rate.', 'Why do loan notes cost more than senior debt?'],
    [3, 'B42', '=B38+B39+B40+B41-B5', ['twice'], 'Deal fees charged again at exit', 'The equity invested on day one already paid the deal fees. Taking them off again counts them twice.', 'Where do deal fees show up in the return?'],
    [3, 'D33', '=D27+D29+D30+D31+D32-D21', ['twice'], 'Depreciation added back twice', 'Depreciation is already added back above. Subtracting a negative adds it a second time.', 'How do you test that a cash flow ties to the balance sheet?']
  ].map(([round, cell, bad, why, t, x, ask]) => ({ round, cell, bad, why, t, x, ask }));

  // Correct cells that people often flag, with the reason they are fine.
  const FINE = {
    23: 'Charging interest on opening debt is a normal choice. It avoids a circular formula.',
    24: 'This interest is added to the loan instead of being paid in cash. It still reduces profit.',
    30: 'No cash was paid, so adding this back is right.',
    31: 'Capital spending can be higher than depreciation in a growing company.',
    34: 'MIN and MAX stop the company repaying more than it owes, or repaying with cash it does not have.',
    36: 'The interest is negative, so subtracting it makes the loan grow. That is right.',
    5: 'Fees are an estimate, but the formula does what the label says.'
  };

  // Deliberately tiny: cell references, + - * / ^ %, brackets, MIN and MAX.
  function evaluate(sheet) {
    const done = {}, busy = new Set();
    const cell = ref => {
      if (ref in done) return done[ref];
      if (busy.has(ref)) throw new Error('Circular formula at ' + ref);
      busy.add(ref);
      const v = sheet[ref];
      const n = typeof v === 'string' ? parse(v.slice(1)) : (v || 0);
      busy.delete(ref);
      return (done[ref] = n);
    };
    function parse(src) {
      const t = src.replace(/\$/g, '').match(/[A-Z]+\d+|MIN|MAX|\d+(?:\.\d+)?|[-+*/^%(),]/g);
      let i = 0;
      const take = x => { if (t[i++] !== x) throw new Error('Expected ' + x + ' in ' + src); };
      const sum = () => { let v = product(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + product() : v - product(); return v; };
      const product = () => { let v = signed(); while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * signed() : v / signed(); return v; };
      const signed = () => t[i] === '-' ? (i++, -signed()) : power();
      const power = () => { let v = atom(); if (t[i] === '^') { i++; v = v ** signed(); } return v; };
      const atom = () => {
        const x = t[i++];
        let v;
        if (x === '(') { v = sum(); take(')'); }
        else if (x === 'MIN' || x === 'MAX') { take('('); const a = [sum()]; while (t[i] === ',') { i++; a.push(sum()); } take(')'); v = Math[x.toLowerCase()](...a); }
        else if (/^[A-Z]/.test(x)) v = cell(x);
        else v = Number(x);
        while (t[i] === '%') { i++; v /= 100; }
        return v;
      };
      const v = sum();
      if (i !== t.length) throw new Error('Could not read ' + src);
      return v;
    }
    Object.keys(sheet).forEach(cell);
    return done;
  }

  const plant = ids => ids.reduce((s, i) => (s[MISTAKES[i].cell] = MISTAKES[i].bad, s), correct());

  // Three mistakes for one round (0, 1 or 2), each of a different kind and in a different row.
  function pick(round, random = Math.random) {
    const pool = MISTAKES.map((m, i) => i).filter(i => MISTAKES[i].round === round + 1);
    for (;;) {
      const ids = pool.map(i => [random(), i]).sort((a, b) => a[0] - b[0]).slice(0, PER_ROUND).map(a => a[1]);
      const distinct = f => new Set(ids.map(i => f(MISTAKES[i]))).size === PER_ROUND;
      if (distinct(m => m.why[0]) && distinct(m => m.cell.slice(1))) return ids.sort((a, b) => a - b);
    }
  }

  // flags: { cell: reason }
  function scoreRound(round, ids, flags) {
    const found = [], half = [], missed = [], wrong = [];
    ids.forEach(i => { const m = MISTAKES[i], r = flags[m.cell]; (r === undefined ? missed : m.why.includes(r) ? found : half).push(i); });
    Object.keys(flags).forEach(c => { if (!ids.some(i => MISTAKES[i].cell === c)) wrong.push(c); });
    const p = ROUNDS[round].pts;
    return { found, half, missed, wrong, hit: found.length + half.length, passed: found.length + half.length >= TO_PASS,
      points: Math.max(0, found.length * p + (half.length - wrong.length) * p / 2) };
  }

  // Rounds a person did not reach score nothing, so every total is out of the same 36.
  function score(rounds) {
    const each = rounds.map((r, i) => scoreRound(i, r.ids, r.flags)), all = k => each.flatMap(s => s[k]), sum = k => each.reduce((n, s) => n + s[k], 0);
    return { each, found: all('found'), half: all('half'), missed: all('missed'), wrong: all('wrong'), hit: sum('hit'), points: sum('points'),
      secs: rounds.reduce((n, r) => n + r.secs, 0), reached: rounds.length };
  }

  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const encode = r => 'BM2.' + b64(JSON.stringify([r.name, r.years, r.field, r.rounds.map(x => [x.ids, x.flags, x.secs]), r.timed ? 1 : 0, r.day]));
  function decode(code) {
    const m = String(code).match(/BM2\.([\w-]+)/);
    if (!m) throw new Error('Not a result code');
    const [name, years, field, rounds, timed, day] = JSON.parse(unb64(m[1]));
    const valid = Array.isArray(rounds) && rounds.length >= 1 && rounds.length <= ROUNDS.length && rounds.every(([ids, flags], n) =>
      Array.isArray(ids) && ids.length === PER_ROUND && new Set(ids).size === PER_ROUND && ids.every(i => MISTAKES[i] && MISTAKES[i].round === n + 1) &&
      flags && typeof flags === 'object' && Object.keys(flags).length <= PER_ROUND);
    if (!valid) throw new Error('Damaged code');
    const out = { name: String(name).slice(0, 80), years: String(years).slice(0, 20), field: String(field).slice(0, 40), timed: !!timed, day: String(day).slice(0, 10),
      rounds: rounds.map(([ids, flags, secs]) => ({ ids, flags, secs: Math.max(0, Number(secs) || 0) })) };
    // Nobody can be in a later round without passing the one before it.
    if (!out.rounds.slice(0, -1).every((r, i) => scoreRound(i, r.ids, r.flags).passed)) throw new Error('Damaged code');
    return out;
  }

  const api = { YEARS, ROWS, HEADS, REASONS, ROUNDS, PER_ROUND, TO_PASS, MAX, MISTAKES, FINE, correct, evaluate, plant, pick, scoreRound, score, encode, decode };
  if (typeof module !== 'undefined') module.exports = api; else root.Model = api;
})(typeof window === 'undefined' ? globalThis : window);
