// Lawn fertilizer arithmetic. No dependencies; works in the browser and in Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LawnTools = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function num(v) { return typeof v === 'number' && isFinite(v); }
  function round(v, d) { var m = Math.pow(10, d); return Math.round(v * m) / m; }
  // Text for a number: up to d decimals, no trailing zeros.
  function fmt(v, d) { return String(round(v, d === undefined ? 2 : d)); }

  // Pounds of product per 1,000 sq ft that carry targetN pounds of nitrogen.
  function productRate(nPct, targetN) { return targetN / (nPct / 100); }

  // o: { n, p, k (percent on the bag), targetN (lb N per 1,000 sq ft), area (sq ft), bagLb, slowPct (optional, 0-100) }
  function fertilizerPlan(o) {
    if (!num(o.n) || o.n <= 0 || o.n > 82) return { error: 'Enter the first number on the bag (nitrogen), more than 0 and at most 82.' };
    var p = o.p || 0, k = o.k || 0;
    if (!num(p) || !num(k) || p < 0 || k < 0 || o.n + p + k > 100) return { error: 'The three numbers on the bag are percentages: none below 0, and together no more than 100.' };
    if (!num(o.targetN) || o.targetN <= 0 || o.targetN > 3) return { error: 'Enter the nitrogen you want to put down, in pounds per 1,000 sq ft (more than 0, at most 3).' };
    if (!num(o.area) || o.area < 50 || o.area > 2000000) return { error: 'Enter the lawn area in square feet (50 to 2,000,000).' };
    if (!num(o.bagLb) || o.bagLb <= 0 || o.bagLb > 100) return { error: 'Enter the weight of one bag in pounds (up to 100).' };
    var slow = num(o.slowPct) ? o.slowPct : 0;
    if (slow < 0 || slow > 100) return { error: 'Slow-release nitrogen is a share of the nitrogen: 0 to 100 percent.' };
    var perK = productRate(o.n, o.targetN);
    var total = perK * o.area / 1000;
    var bags = Math.ceil(total / o.bagLb - 1e-9);
    var bagCovers = o.bagLb * (o.n / 100) / o.targetN * 1000;
    var warnings = [];
    if (slow > 50) { if (o.targetN > 2 + 1e-9) warnings.push('over-2'); }
    else if (o.targetN > 1 + 1e-9) warnings.push('over-1');
    return {
      perK: perK, total: total, bags: bags, leftover: bags * o.bagLb - total, bagCovers: bagCovers,
      halfPerK: perK / 2, p2o5PerK: perK * p / 100, k2oPerK: perK * k / 100,
      nTotal: o.targetN * o.area / 1000, warnings: warnings
    };
  }

  // Spreader calibration. Weight that should leave the hopper over a test strip.
  function stripTarget(rate, swath, length) { return rate * swath * length / 1000; }
  // Rate that a test pass really put down: 1,000 x pounds / (width x distance).
  function measuredRate(applied, swath, length) { return 1000 * applied / (swath * length); }

  // o: { rate (lb product per 1,000 sq ft wanted on this pass), swath (ft), length (ft), tolerance (percent, default 5),
  //      trials: [{ setting (number or null), applied (lb) }] }
  function calibration(o) {
    if (!num(o.rate) || o.rate <= 0 || o.rate > 100) return { error: 'Enter the rate you want for this pass in pounds of product per 1,000 sq ft (up to 100).' };
    if (!num(o.swath) || o.swath < 1 || o.swath > 40) return { error: 'Enter the width one pass covers, in feet (1 to 40).' };
    if (!num(o.length) || o.length < 10 || o.length > 500) return { error: 'Enter the length of the test strip in feet (10 to 500).' };
    var tol = num(o.tolerance) ? o.tolerance : 5;
    if (tol < 1 || tol > 20) return { error: 'Tolerance is 1 to 20 percent.' };
    var area = o.swath * o.length, target = stripTarget(o.rate, o.swath, o.length);
    var trials = [];
    var list = o.trials || [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (!num(t.applied) || t.applied <= 0) return { error: 'Trial ' + (i + 1) + ': enter the pounds that left the hopper (start weight minus what is left).' };
      if (t.setting !== null && t.setting !== undefined && (!num(t.setting) || t.setting < 0)) return { error: 'Trial ' + (i + 1) + ': the setting must be a number, or leave it empty.' };
      var m = measuredRate(t.applied, o.swath, o.length), off = (m - o.rate) / o.rate * 100;
      trials.push({ setting: num(t.setting) ? t.setting : null, applied: t.applied, measured: m, offPct: off, ok: Math.abs(off) <= tol + 1e-9, verdict: Math.abs(off) <= tol + 1e-9 ? 'ok' : off > 0 ? 'high' : 'low' });
    }
    var last = trials.length ? trials[trials.length - 1] : null;
    var res = { area: area, target: target, low: target * (1 - tol / 100), high: target * (1 + tol / 100), tolerance: tol, trials: trials, last: last, done: !!(last && last.ok), suggestion: null };
    if (last && !last.ok) res.suggestion = suggestSetting(trials, o.rate);
    return res;
  }

  // A straight line through two trials at different settings, read at the wanted rate. An estimate, not a promise:
  // spreader openings are not linear. Prefers the two trials that bracket the target; otherwise the two nearest to it.
  function suggestSetting(trials, rate) {
    var pts = [], seen = {};
    for (var i = trials.length - 1; i >= 0; i--) { // the latest trial at a setting wins
      var t = trials[i];
      if (t.setting === null || seen[t.setting]) continue;
      seen[t.setting] = true; pts.push({ s: t.setting, m: t.measured });
    }
    if (pts.length < 2) return null;
    var below = pts.filter(function (p) { return p.m < rate; }).sort(function (a, b) { return b.m - a.m; });
    var above = pts.filter(function (p) { return p.m >= rate; }).sort(function (a, b) { return a.m - b.m; });
    var a, b, kind;
    if (below.length && above.length) { a = below[0]; b = above[0]; kind = 'between'; }
    else { var near = pts.slice().sort(function (x, y) { return Math.abs(x.m - rate) - Math.abs(y.m - rate); }); a = near[0]; b = near[1]; kind = 'beyond'; }
    if (a.m === b.m || a.s === b.s) return null;
    if ((b.m - a.m) / (b.s - a.s) <= 0) return null; // more opening gave less product: the trials disagree, do not guess
    var s = a.s + (rate - a.m) * (b.s - a.s) / (b.m - a.m);
    if (!(s > 0)) return null;
    return { setting: round(s, 1), kind: kind, from: [Math.min(a.s, b.s), Math.max(a.s, b.s)] };
  }

  // Working width of a rotary spreader from its full throw (University of Kentucky AGR-211: 75 percent of the throw).
  function widthFromThrow(feet) {
    if (!num(feet) || feet < 2 || feet > 50) return { error: 'Enter the full throw in feet, edge to edge (2 to 50).' };
    return { width: feet * 0.75 };
  }

  // Working width from a row of catch pans. o: { weights: [left ... centre ... right], spacing: feet between pan centres }
  // Each side: the distance from the centre pan to where the catch first falls to half the centre pan, read on a
  // straight line between neighbouring pans. The width is the two distances added together.
  function widthFromPans(o) {
    var w = o.weights || [], c = (w.length - 1) / 2, i;
    if (!num(o.spacing) || o.spacing < 0.5 || o.spacing > 5) return { error: 'Enter the distance between pan centres in feet (0.5 to 5).' };
    for (i = 0; i < w.length; i++) if (!num(w[i]) || w[i] < 0) return { error: 'Pan weights are numbers, 0 or more, with a comma or a space between them.' };
    if (w.length < 5 || w.length > 41 || w.length % 2 === 0) return { error: 'Enter an odd number of pans, 5 to 41, so that one sits in the centre.' };
    var half = w[c] / 2;
    if (!(half > 0)) return { error: 'The centre pan is empty. Check the order: left end first, centre pan in the middle.' };
    function side(step) {
      for (var k = 1; k <= c; k++) {
        var here = w[c + step * k], before = w[c + step * (k - 1)];
        if (here <= half) return (k - 1 + (before - half) / (before - here)) * o.spacing;
      }
      return null;
    }
    var left = side(-1), right = side(1);
    if (left === null || right === null) return { error: 'The ' + (left === null ? 'left' : 'right') + ' side never falls to half of the centre pan. Set pans farther out and repeat.' };
    return { width: left + right, left: left, right: right, half: half, lopsided: Math.abs(left - right) > o.spacing + 1e-9 };
  }

  // Lawn area from simple shapes. shapes: [{ kind: 'rect'|'tri'|'circle', a, b, minus: bool, label }]
  // rect: a x b. tri: base a, height b, half of a x b. circle: a is the distance across (diameter).
  function shapeArea(s) {
    if (s.kind === 'rect') return s.a * s.b;
    if (s.kind === 'tri') return s.a * s.b / 2;
    if (s.kind === 'circle') return Math.PI * s.a * s.a / 4;
    return NaN;
  }
  function areaTotal(shapes) {
    if (!shapes || !shapes.length) return { error: 'Add at least one shape.' };
    var rows = [], plus = 0, minus = 0;
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      if (['rect', 'tri', 'circle'].indexOf(s.kind) < 0) return { error: 'Shape ' + (i + 1) + ': unknown shape.' };
      if (!num(s.a) || s.a <= 0 || (s.kind !== 'circle' && (!num(s.b) || s.b <= 0))) return { error: 'Shape ' + (i + 1) + ': enter its measurements in feet, more than 0.' };
      var ar = shapeArea(s);
      rows.push({ label: s.label || '', kind: s.kind, a: s.a, b: s.kind === 'circle' ? null : s.b, minus: !!s.minus, area: ar });
      if (s.minus) minus += ar; else plus += ar;
    }
    if (plus - minus <= 0) return { error: 'The parts taken away are as large as the parts added. Check which shapes are marked "take away".' };
    return { rows: rows, plus: plus, minus: minus, total: plus - minus, thousands: (plus - minus) / 1000 };
  }

  // Yearly nitrogen, pounds of actual N per 1,000 sq ft, as published. Each range is what that one publication says,
  // for its own state. Nothing here is averaged or merged.
  var SOURCES = {
    purdue: { name: 'Purdue Extension AY-22-W (Indiana)', url: 'https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ay-22-w.html' },
    psu: { name: 'Penn State Extension, Turfgrass Fertilization: A Basic Guide (Pennsylvania)', url: 'https://extension.psu.edu/turfgrass-fertilization-a-basic-guide-for-professional-turfgrass-managers' },
    clemson: { name: 'Clemson HGIC 1201 (South Carolina)', url: 'https://hgic.clemson.edu/fertilizing-lawns/' },
    msu: { name: 'Mississippi State Extension P1322 (Mississippi)', url: 'https://extension.msstate.edu/publications/establish-and-manage-your-home-lawn' },
    aces: { name: 'Alabama Extension ANR-0239 (Alabama)', url: 'https://www.aces.edu/blog/topics/lawn-garden/home-lawn-maintenance/' },
    tamu: { name: 'Texas A&M E-436 (Texas)', url: 'https://agrilifeextension.tamu.edu/wp-content/uploads/2025/06/Fertilizing-Texas-Lawns.pdf' }
  };
  var GRASSES = [
    { id: 'kbg', name: 'Kentucky bluegrass', season: 'cool', ranges: [['purdue', 1, 5], ['psu', 2, 4], ['clemson', 1, 3]] },
    { id: 'tf', name: 'Tall fescue', season: 'cool', ranges: [['purdue', 1, 5], ['psu', 2, 3], ['clemson', 1, 3]] },
    { id: 'pr', name: 'Perennial ryegrass', season: 'cool', ranges: [['purdue', 1, 5], ['psu', 2, 4]] },
    { id: 'ff', name: 'Fine fescue', season: 'cool', ranges: [['purdue', 1, 5], ['psu', 1, 2]] },
    { id: 'bermuda', name: 'Bermudagrass', season: 'warm', ranges: [['clemson', 3, 5], ['msu', 3, 6], ['aces', 3, 5], ['tamu', 2, 6]] },
    { id: 'zoysia', name: 'Zoysiagrass', season: 'warm', ranges: [['clemson', 3, 5], ['msu', 3, 6], ['aces', 2, 3], ['tamu', 1, 4]] },
    { id: 'staug', name: 'St. Augustinegrass', season: 'warm', ranges: [['clemson', 1, 4], ['msu', 2, 3], ['aces', 2, 4], ['tamu', 1, 4]] },
    { id: 'centipede', name: 'Centipedegrass', season: 'warm', ranges: [['clemson', 0.5, 2], ['msu', 1, 2], ['aces', 1, 2], ['tamu', 0, 2]] },
    // Bahiagrass: Clemson only. The Mississippi, Alabama and Texas tables have no bahiagrass row. The page says so.
    { id: 'bahia', name: 'Bahiagrass', season: 'warm', ranges: [['clemson', 1, 4]] }
  ];
  function grass(id) { for (var i = 0; i < GRASSES.length; i++) if (GRASSES[i].id === id) return GRASSES[i]; return null; }

  function validDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) return false;
    var t = new Date(d + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === d;
  }

  // One application as typed. Returns { error } or a clean record.
  function cleanApplication(a) {
    if (!validDate(a.date)) return { error: 'Enter the date of the application.' };
    if (!num(a.n) || a.n <= 0 || a.n > 82) return { error: 'Enter the nitrogen number from the bag (more than 0, at most 82).' };
    if (!num(a.lb) || a.lb <= 0 || a.lb > 5000) return { error: 'Enter the pounds of product you put down.' };
    return { date: a.date, product: String(a.product || '').trim().slice(0, 60), n: a.n, lb: a.lb };
  }

  // apps: [{ date, product, n, lb }], area in sq ft, year (number). grassId optional, goal optional (lb N per 1,000 a year).
  function seasonLog(apps, area, year, grassId, goal) {
    if (!num(area) || area < 50 || area > 2000000) return { error: 'Enter the lawn area in square feet (50 to 2,000,000).' };
    var rows = (apps || []).filter(function (a) { return String(a.date).slice(0, 4) === String(year); })
      .slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var run = 0;
    rows = rows.map(function (a) {
      var nLb = a.lb * a.n / 100, perK = nLb / area * 1000; run += perK;
      return { date: a.date, product: a.product || '', n: a.n, lb: a.lb, nLb: nLb, nPerK: perK, productPerK: a.lb / area * 1000, running: run, heavy: perK > 1 + 1e-9 };
    });
    var g = grass(grassId), compare = [];
    if (g) compare = g.ranges.map(function (r) {
      return { source: SOURCES[r[0]].name, url: SOURCES[r[0]].url, low: r[1], high: r[2], where: run < r[1] - 1e-9 ? 'below' : run > r[2] + 1e-9 ? 'above' : 'inside' };
    });
    var res = { rows: rows, total: run, year: year, compare: compare, grass: g ? g.name : null, goal: null };
    if (num(goal) && goal > 0) {
      var left = goal - run;
      res.goal = { goal: goal, left: left, leftLbN: left * area / 1000, over: left < -1e-9 };
    }
    return res;
  }

  function csvCell(v) {
    var s = String(v);
    if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s; // never a formula in a spreadsheet
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function logCsv(log) {
    var out = [['Date', 'Product', 'Nitrogen %', 'Product lb', 'Nitrogen lb', 'N lb per 1000 sq ft', 'Year to date N lb per 1000 sq ft']];
    log.rows.forEach(function (r) { out.push([r.date, r.product, r.n, round(r.lb, 2), round(r.nLb, 2), round(r.nPerK, 2), round(r.running, 2)]); });
    return out.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  return { fmt: fmt, round: round, productRate: productRate, fertilizerPlan: fertilizerPlan, stripTarget: stripTarget, measuredRate: measuredRate, calibration: calibration, suggestSetting: suggestSetting, widthFromThrow: widthFromThrow, widthFromPans: widthFromPans, shapeArea: shapeArea, areaTotal: areaTotal, GRASSES: GRASSES, SOURCES: SOURCES, grass: grass, cleanApplication: cleanApplication, seasonLog: seasonLog, logCsv: logCsv, validDate: validDate };
});
