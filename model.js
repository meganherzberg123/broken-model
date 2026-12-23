// The buyout model, the mistakes that can be planted in it, and a small formula engine.
// Used by index.html in the browser and by test.js in Node.
(function (root) {
  const YEARS = ['C', 'D', 'E', 'F', 'G']; // years 1 to 5. Column B is the deal date.
  const prev = c => String.fromCharCode(c.charCodeAt(0) - 1);

  // [row, label, kind]. kind sets the number format; no kind means a section heading.
  const ROWS = [
    [1, 'The deal (£m)'],
    [2, 'EBITDA at purchase', 'n'], [3, 'Purchase multiple', 'x'], [4, 'Purchase price', 'n'],
    [5, 'Deal fees, 2% of price', 'n'], [6, 'Debt, as a multiple of EBITDA', 'x'], [7, 'Debt raised', 'n'],
    [8, 'Equity invested', 'n'], [9, 'Interest rate', 'p'], [10, 'Tax rate', 'p'], [11, 'Exit multiple', 'x'],
    [12, 'Profit (£m)'],
    [13, 'Revenue', 'n'], [14, 'Revenue growth', 'p'], [15, 'EBITDA margin', 'p'], [16, 'EBITDA', 'n'],
    [17, 'Depreciation, 4% of revenue', 'n'], [18, 'Operating profit', 'n'], [19, 'Interest on opening debt', 'n'],
    [20, 'Profit before tax', 'n'], [21, 'Tax', 'n'], [22, 'Net profit', 'n'],
    [23, 'Cash and debt (£m)'],
    [24, 'Add back depreciation', 'n'], [25, 'Capital spending, 4.5% of revenue', 'n'],
    [26, 'Working capital, 10% of revenue growth', 'n'], [27, 'Cash available to repay debt', 'n'],
    [28, 'Debt repaid', 'n'], [29, 'Closing debt', 'n'],
    [30, 'Sale after five years (£m)'],
    [31, 'Sale price', 'n'], [32, 'Less closing debt', 'n'], [33, 'Equity returned', 'n'],
    [34, 'Money multiple', 'x'], [35, 'Annual return (IRR)', 'p']
  ];

  function correct() {
    const s = {
      B2: 40, B3: 9, B4: '=B2*B3', B5: '=B4*2%', B6: 4.5, B7: '=B2*B6', B8: '=B4+B5-B7',
      B9: 0.08, B10: 0.25, B11: 9, B13: 200, B15: 0.2, B16: '=B13*B15', B29: '=B7',
      B31: '=G16*B11', B32: '=-G29', B33: '=B31+B32', B34: '=B33/B8', B35: '=B34^(1/5)-1'
    };
    const growth = [0.08, 0.07, 0.06, 0.06, 0.05], margin = [0.205, 0.21, 0.215, 0.22, 0.22];
    YEARS.forEach((c, i) => {
      const p = prev(c);
      Object.assign(s, {
        [c + 13]: `=${p}13*(1+${c}14)`, [c + 14]: growth[i], [c + 15]: margin[i], [c + 16]: `=${c}13*${c}15`,
        [c + 17]: `=-${c}13*4%`, [c + 18]: `=${c}16+${c}17`, [c + 19]: `=-${p}29*$B$9`,
        [c + 20]: `=${c}18+${c}19`, [c + 21]: `=-${c}20*$B$10`, [c + 22]: `=${c}20+${c}21`,
        [c + 24]: `=-${c}17`, [c + 25]: `=-${c}13*4.5%`, [c + 26]: `=-(${c}13-${p}13)*10%`,
        [c + 27]: `=${c}22+${c}24+${c}25+${c}26`, [c + 28]: `=-MIN(${p}29,MAX(0,${c}27))`, [c + 29]: `=${p}29+${c}28`
      });
    });
    return s;
  }

  const REASONS = {
    sign: 'Wrong sign (plus or minus)', year: 'Wrong year', line: 'Uses the wrong line',
    missing: 'Leaves something out', typed: 'Typed number, not a formula', twice: 'Counts something twice'
  };

  // Every mistake that can be planted. Order matters: result codes refer to positions in this list, so only add to the end.
  const MISTAKES = [
    { cell: 'B8', bad: '=B4-B7', why: 'missing', t: 'Fees left out of the equity cheque', x: 'The buyer pays the price and the fees. Leaving fees out makes the equity look smaller and the return look better.', ask: 'How do you check that sources and uses balance?' },
    { cell: 'F13', bad: '=D13*(1+F14)', why: 'year', t: 'Year 4 revenue grows from year 2', x: 'Year 4 should grow from year 3. Skipping a year loses a year of growth.', ask: 'What is your first check on a revenue build someone else made?' },
    { cell: 'D21', bad: '=-D16*$B$10', why: 'line', t: 'Tax charged on EBITDA', x: 'Tax is charged on profit after depreciation and interest, not on EBITDA.', ask: 'Walk me from EBITDA to net profit.' },
    { cell: 'E19', bad: -10, why: 'typed', t: 'Interest typed in by hand', x: 'A typed number does not move when the debt or the rate changes.', ask: 'How do you find hard-coded numbers in a large model?' },
    { cell: 'G26', bad: '=(G13-F13)*10%', why: 'sign', t: 'Working capital has the wrong sign', x: 'A growing company ties up more cash in stock and unpaid invoices, so this should reduce cash.', ask: 'Why does a growing company often run short of cash?' },
    { cell: 'B32', bad: '=-B7', why: 'line', t: 'Exit uses the debt raised on day one', x: 'Five years of repayments are ignored. The sale should repay only the debt that is left.', ask: 'What creates value in a buyout besides profit growth?' },
    { cell: 'B35', bad: '=B34^(1/4)-1', why: 'year', t: 'Return worked out over four years', x: 'The money is invested for five years. Using four overstates the annual return.', ask: 'Roughly what annual return is 2.5 times your money in five years?' },
    { cell: 'E27', bad: '=E22+E24+E26', why: 'missing', t: 'Capital spending left out of cash flow', x: 'The company has to pay for equipment before it can repay debt.', ask: 'Which cash costs does EBITDA hide?' },
    { cell: 'D18', bad: '=D16-D17', why: 'sign', t: 'Depreciation added instead of taken away', x: 'Depreciation is already negative in this model, so subtracting it adds it back to profit.', ask: 'How do you keep signs consistent across a model?' },
    { cell: 'B31', bad: '=F16*B11', why: 'year', t: 'Sale price uses year 4 profit', x: 'The company is sold at the end of year 5, so the price should use year 5 EBITDA.', ask: 'Would you value an exit on last year’s or next year’s profit, and why?' },
    { cell: 'F27', bad: '=F16+F22+F24+F25+F26', why: 'twice', t: 'EBITDA counted twice in cash flow', x: 'Net profit already starts from EBITDA, so adding EBITDA again double counts it.', ask: 'How would you spot a double count from the outputs alone?' },
    { cell: 'F25', bad: -10, why: 'typed', t: 'Capital spending typed in by hand', x: 'Every other year is 4.5% of revenue. This one will not move if revenue changes.', ask: 'When is it acceptable to type over a formula?' },
    { cell: 'C28', bad: '=MIN(B29,MAX(0,C27))', why: 'sign', t: 'Repayment increases the debt', x: 'A repayment has to bring the balance down. Here it pushes debt up.', ask: 'How would you sense-check a debt schedule in ten seconds?' },
    { cell: 'B33', bad: '=B31+B32-B7', why: 'twice', t: 'Debt taken off twice at exit', x: 'Closing debt has already been deducted. Taking off the original debt as well counts it twice.', ask: 'How do you get from sale price to equity?' }
  ];

  // Correct cells that people often flag, with the reason they are fine.
  const FINE = {
    19: 'Charging interest on opening debt is a normal choice. It avoids a circular formula.',
    28: 'MIN and MAX stop the company repaying more than it owes, or repaying with cash it does not have.',
    11: 'Selling at the same multiple you paid is a common cautious assumption.',
    25: 'Capital spending can be higher than depreciation in a growing company.',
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

  // Seven mistakes, at most two of a kind, and never two in the same row.
  function pick(random = Math.random) {
    for (;;) {
      const ids = MISTAKES.map((_, i) => [random(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      const out = [], kinds = {}, rows = new Set();
      for (const i of ids) {
        const m = MISTAKES[i], row = m.cell.slice(1);
        if ((kinds[m.why] || 0) < 2 && !rows.has(row)) { out.push(i); kinds[m.why] = (kinds[m.why] || 0) + 1; rows.add(row); }
        if (out.length === 7) return out.sort((a, b) => a - b);
      }
    }
  }

  // flags: { cell: reason }. Two points for the right cell and reason, one for the cell alone, minus one for a correct cell.
  function score(ids, flags) {
    const found = [], half = [], missed = [], wrong = [];
    ids.forEach(i => { const m = MISTAKES[i], r = flags[m.cell]; (r === undefined ? missed : r === m.why ? found : half).push(i); });
    Object.keys(flags).forEach(c => { if (!ids.some(i => MISTAKES[i].cell === c)) wrong.push(c); });
    return { found, half, missed, wrong, points: Math.max(0, found.length * 2 + half.length - wrong.length), max: ids.length * 2 };
  }

  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const encode = r => 'BM1.' + b64(JSON.stringify([r.name, r.years, r.field, r.ids, r.flags, r.secs, r.timed ? 1 : 0, r.day]));
  function decode(code) {
    const m = String(code).match(/BM1\.([\w-]+)/);
    if (!m) throw new Error('Not a result code');
    const [name, years, field, ids, flags, secs, timed, day] = JSON.parse(unb64(m[1]));
    if (!Array.isArray(ids) || ids.length !== 7 || new Set(ids).size !== 7 || !ids.every(i => MISTAKES[i]) || !flags || typeof flags !== 'object') throw new Error('Damaged code');
    return { name: String(name).slice(0, 80), years: String(years).slice(0, 20), field: String(field).slice(0, 40), ids, flags, secs: Math.max(0, Number(secs) || 0), timed: !!timed, day: String(day).slice(0, 10) };
  }

  const api = { YEARS, ROWS, REASONS, MISTAKES, FINE, correct, evaluate, plant, pick, score, encode, decode };
  if (typeof module !== 'undefined') module.exports = api; else root.Model = api;
})(typeof window === 'undefined' ? globalThis : window);
