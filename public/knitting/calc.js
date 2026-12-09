// Pure calculation functions. Used by the pages and by the node tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KnitCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function isPosInt(n) { return Number.isInteger(n) && n > 0; }

  // Split `total` stitches into `parts` groups as evenly as possible.
  // Returns sizes with the larger groups spread out, not bunched at one end.
  function spread(total, parts) {
    var base = Math.floor(total / parts), rem = total % parts, out = [], acc = 0;
    for (var i = 0; i < parts; i++) {
      acc += rem;
      if (acc >= parts) { acc -= parts; out.push(base + 1); } else out.push(base);
    }
    return out;
  }

  // Collapse [3,3,4,3,3,4] into [{size:3,count:2},{size:4,count:1},...]
  function runs(sizes) {
    var out = [];
    sizes.forEach(function (s) {
      var last = out[out.length - 1];
      if (last && last.size === s) last.count++; else out.push({ size: s, count: 1 });
    });
    return out;
  }

  // Increase evenly: from `current` to `target` stitches (target > current).
  // Each increase is a make-one worked after a group of knit stitches.
  // flat=true keeps half a group at each edge so increases are not on the selvedge.
  function increaseEvenly(current, target, flat) {
    if (!isPosInt(current) || !isPosInt(target)) return { error: 'Enter whole numbers greater than zero.' };
    if (target <= current) return { error: 'The target must be larger than the current count.' };
    var n = target - current;
    if (n > current) return { error: 'That is more than one increase per stitch. Split it over two rows.' };
    var groups = spread(current, n);
    var steps = groups.map(function (g) { return { knit: g, action: 'M1' }; });
    var lead = 0;
    if (flat) {
      lead = Math.floor(steps[0].knit / 2);
      if (lead > 0 && steps[0].knit - lead >= 0) {
        // move `lead` stitches' worth of knitting from the first group to the end of the row
        steps[0] = { knit: steps[0].knit - lead, action: 'M1' };
      } else lead = 0;
    }
    return { increases: n, total: target, steps: steps, tail: lead, groups: runs(groups), flat: !!flat };
  }

  // Decrease evenly: from `current` to `target` stitches (target < current).
  // Each decrease is a k2tog that ends a group, so a group needs at least 2 stitches.
  function decreaseEvenly(current, target, flat) {
    if (!isPosInt(current) || !isPosInt(target)) return { error: 'Enter whole numbers greater than zero.' };
    if (target >= current) return { error: 'The target must be smaller than the current count.' };
    var n = current - target;
    if (current < 2 * n) return { error: 'That is more than halving the stitches. Split it over two rows.' };
    var groups = spread(current, n);
    var steps = groups.map(function (g) { return { knit: g - 2, action: 'k2tog' }; });
    var lead = 0;
    if (flat) {
      lead = Math.floor(steps[0].knit / 2);
      if (lead > 0) steps[0] = { knit: steps[0].knit - lead, action: 'k2tog' }; else lead = 0;
    }
    return { decreases: n, total: target, steps: steps, tail: lead, groups: runs(groups), flat: !!flat };
  }

  // Count the stitches a set of steps consumes and produces (used by tests and as a self-check).
  function tally(result) {
    var used = result.tail, made = result.tail;
    result.steps.forEach(function (s) {
      if (s.action === 'M1') { used += s.knit; made += s.knit + 1; }
      else { used += s.knit + 2; made += s.knit + 1; }
    });
    return { used: used, made: made };
  }

  // Turn steps into a written row: "K5, M1, (K10, M1) 7 times, K5."
  // Repeating stretches of any length are folded: "(K7, M1, K8, M1) 6 times".
  function writeRow(result) {
    var steps = result.steps, parts = [], i = 0;
    function one(s) { return (s.knit > 0 ? 'K' + s.knit + ', ' : '') + s.action; }
    function same(x, y) { return steps[x].knit === steps[y].knit && steps[x].action === steps[y].action; }
    while (i < steps.length) {
      var best = { p: 1, k: 1 };
      for (var p = 1; p <= Math.floor((steps.length - i) / 2); p++) {
        var k = 1;
        outer: while (i + (k + 1) * p <= steps.length) {
          for (var q = 0; q < p; q++) if (!same(i + q, i + k * p + q)) break outer;
          k++;
        }
        if (k >= 2 && p * k > best.p * best.k) best = { p: p, k: k };
      }
      var unit = steps.slice(i, i + best.p).map(one).join(', ');
      parts.push(best.k > 1 ? '(' + unit + ') ' + best.k + ' times' : unit);
      i += best.p * best.k;
    }
    if (result.tail > 0) parts.push('K' + result.tail);
    return parts.join(', ') + '.';
  }

  // Gauge conversion. Gauges are stitches (or rows) over the same measure, usually 4 in / 10 cm.
  function convertGauge(patternCount, patternGauge, yourGauge) {
    if (!(patternCount > 0) || !(patternGauge > 0) || !(yourGauge > 0)) return { error: 'Enter numbers greater than zero.' };
    var exact = patternCount * yourGauge / patternGauge;
    var rounded = Math.round(exact);
    // size change if you followed the pattern count without adjusting
    var sizeChangePct = (patternGauge / yourGauge - 1) * 100;
    return { exact: exact, rounded: rounded, even: 2 * Math.round(exact / 2), sizeChangePct: sizeChangePct };
  }

  // Width a stitch count gives at a gauge measured over `span` units (4 in or 10 cm).
  function widthFor(count, gauge, span) {
    if (!(count > 0) || !(gauge > 0) || !(span > 0)) return NaN;
    return count / gauge * span;
  }

  var YARDS_PER_METER = 1.0936133;

  // How many skeins to buy. All lengths in the same unit.
  function skeinsNeeded(patternLength, skeinLength, extraPct) {
    if (!(patternLength > 0) || !(skeinLength > 0) || !(extraPct >= 0)) return { error: 'Enter numbers greater than zero.' };
    var needed = patternLength * (1 + extraPct / 100);
    var skeins = Math.ceil(needed / skeinLength - 1e-9);
    return { needed: needed, skeins: skeins, leftover: Math.max(0, skeins * skeinLength - needed) };
  }

  function toYards(value, unit) { return unit === 'm' ? value * YARDS_PER_METER : value; }
  function fromYards(value, unit) { return unit === 'm' ? value / YARDS_PER_METER : value; }

  return {
    spread: spread, runs: runs, increaseEvenly: increaseEvenly, decreaseEvenly: decreaseEvenly,
    tally: tally, writeRow: writeRow, convertGauge: convertGauge, widthFor: widthFor,
    skeinsNeeded: skeinsNeeded, toYards: toYards, fromYards: fromYards, YARDS_PER_METER: YARDS_PER_METER
  };
});
