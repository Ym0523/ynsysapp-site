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

  // Stitches to cast on for a width. Rounds to a multiple of `multiple` plus `extra` edge stitches.
  function castOn(width, gauge, span, multiple, extra) {
    multiple = multiple || 1; extra = extra || 0;
    if (!(width > 0) || !(gauge > 0) || !(span > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!isPosInt(multiple) || !Number.isInteger(extra) || extra < 0) return { error: 'The repeat must be a whole number of 1 or more, and the extra stitches 0 or more.' };
    var exact = width * gauge / span;
    var repeats = Math.max(1, Math.round((exact - extra) / multiple));
    var stitches = repeats * multiple + extra;
    return { exact: exact, stitches: stitches, repeats: repeats, actualWidth: stitches / gauge * span };
  }

  // Spread `times` shaping rows over `rows` rows. With `step` 2 every interval is an even number,
  // so shaping always lands on the same side of the work.
  function shapeEvery(rows, times, step) {
    step = step || 1;
    if (!isPosInt(rows) || !isPosInt(times)) return { error: 'Enter whole numbers greater than zero.' };
    var units = Math.floor(rows / step);
    if (times > units) return { error: step === 2 ? 'There are not enough rows to shape on every other row. Shape on every row, or use more rows.' : 'There are more shaping rows than rows. Use more rows or shape twice in a row.' };
    var a = Math.floor(units / times), longer = units - a * times, parts = [];
    if (longer) parts.push({ every: (a + 1) * step, times: longer });
    if (times - longer) parts.push({ every: a * step, times: times - longer });
    var used = parts.reduce(function (t, p) { return t + p.every * p.times; }, 0);
    return { parts: parts, used: used, plain: rows - used };
  }

  // Pick up stitches along a row edge: the simplest "pick up p for every q rows" that matches the gauge.
  function pickUp(stitchGauge, rowGauge, edgeRows) {
    if (!(stitchGauge > 0) || !(rowGauge > 0)) return { error: 'Enter numbers greater than zero.' };
    if (edgeRows !== undefined && !isPosInt(edgeRows)) return { error: 'Enter the rows along the edge as a whole number.' };
    var ratio = stitchGauge / rowGauge, best = null;
    for (var q = 1; q <= 8; q++) for (var p = 1; p <= q; p++) {
      var err = Math.abs(p / q - ratio);
      if (!best || err < best.err - 1e-9) best = { pick: p, outOf: q, err: err };
    }
    return { ratio: ratio, pick: best.pick, outOf: best.outOf, total: edgeRows ? Math.round(edgeRows * ratio) : null };
  }

  // Space buttonholes evenly along a band of `stitches`, with `edge` stitches before the first and after the last.
  function buttonholes(stitches, holes, holeWidth, edge) {
    if (!isPosInt(stitches) || !isPosInt(holes) || !isPosInt(holeWidth) || !Number.isInteger(edge) || edge < 0) return { error: 'Enter whole numbers. The edge can be 0.' };
    var between = stitches - 2 * edge - holes * holeWidth;
    if (holes === 1) {
      if (between < 0) return { error: 'The band is too short for that buttonhole and edge.' };
      var before = edge + Math.floor(between / 2);
      return { gaps: [], before: before, after: stitches - before - holeWidth };
    }
    if (between < holes - 1) return { error: 'The band is too short. Use fewer buttonholes, a smaller edge, or more stitches.' };
    return { gaps: spread(between, holes - 1), before: edge, after: edge };
  }

  function writeButtonholeRow(r, holeWidth) {
    var hole = 'buttonhole over ' + holeWidth + (holeWidth === 1 ? ' st' : ' sts'), out = [];
    if (r.before) out.push('K' + r.before);
    out.push(hole);
    runs(r.gaps).forEach(function (g) {
      out.push(g.count === 1 ? 'K' + g.size + ', ' + hole : '(K' + g.size + ', ' + hole + ') ' + g.count + ' times');
    });
    if (r.after) out.push('K' + r.after);
    return out.join(', ') + '.';
  }

  // ---- Crochet ----
  // Increase (2 sc in one stitch) or decrease (sc2tog) evenly. Returns the written row.
  function crochetEvenly(current, target) {
    if (!isPosInt(current) || !isPosInt(target)) return { error: 'Enter whole numbers greater than zero.' };
    if (target === current) return { error: 'The two counts are the same, so there is nothing to change.' };
    var inc = target > current, n = Math.abs(target - current);
    if (inc && n > current) return { error: 'That is more than one increase in every stitch. Split it over two rounds.' };
    if (!inc && current < 2 * n) return { error: 'That is more than halving the stitches. Split it over two rounds.' };
    var steps = spread(current, n).map(function (g) { return inc ? { knit: g - 1, action: 'inc' } : { knit: g - 2, action: 'sc2tog' }; });
    var row = writeRow({ steps: steps, tail: 0 }).replace(/K([0-9]+)/g, function (m, d) { return 'sc ' + d; });
    return { changes: n, increase: inc, total: target, steps: steps, row: row };
  }

  // Flat circle: `start` stitches in round 1, then `start` more in every round.
  function circleRounds(start, rounds) {
    if (!isPosInt(start) || !isPosInt(rounds)) return { error: 'Enter whole numbers greater than zero.' };
    if (rounds > 60) return { error: 'Enter 60 rounds or fewer.' };
    var out = [];
    for (var r = 1; r <= rounds; r++) {
      var text = r === 1 ? start + ' stitches into the ring' : r === 2 ? 'inc in every stitch' :
        (r % 2 ? '(' + (r - 2) + ' st, inc) ' + start + ' times' :
          Math.floor((r - 2) / 2) + ' st, inc, (' + (r - 2) + ' st, inc) ' + (start - 1) + ' times, ' + Math.ceil((r - 2) / 2) + ' st');
      out.push({ round: r, text: text, total: start * r });
    }
    return { rounds: out };
  }

  // Height of the turning chain in chains (US terms). The first stitch of row 1 goes into chain HEIGHT + 1 from the hook.
  var HEIGHT = { sc: 1, hdc: 2, dc: 3, tr: 4 };
  // Chains to make for a width: stitches (rounded to the repeat) plus the extra chains the first row needs.
  // When the skipped chains count as the first stitch (the default for hdc, dc and tr) one of them is already
  // a stitch, so the extra is HEIGHT - 1. Single crochet never counts its chain. Pass notCounted = true for
  // patterns whose turning chain is not a stitch: then the extra is the full HEIGHT.
  function foundationChain(width, gauge, span, stitch, multiple, extra, notCounted) {
    if (!(stitch in HEIGHT)) return { error: 'Choose a stitch.' };
    var r = castOn(width, gauge, span, multiple, extra);
    if (r.error) return r;
    var counts = stitch !== 'sc' && !notCounted;
    var turning = counts ? HEIGHT[stitch] - 1 : HEIGHT[stitch];
    return { stitches: r.stitches, chain: r.stitches + turning, turning: turning, counts: counts, firstInto: HEIGHT[stitch] + 1, actualWidth: r.actualWidth, exact: r.exact };
  }

  // Yarn for a blanket from a weighed swatch. Sizes in one unit, weights in one unit.
  function yarnFromSwatch(swatchW, swatchH, swatchWeight, width, height, skeinWeight, extraPct) {
    var v = [swatchW, swatchH, swatchWeight, width, height, skeinWeight];
    for (var i = 0; i < v.length; i++) if (!(v[i] > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!(extraPct >= 0)) return { error: 'The extra must be 0 or more.' };
    var weight = (width * height) / (swatchW * swatchH) * swatchWeight * (1 + extraPct / 100);
    return { weight: weight, skeins: Math.ceil(weight / skeinWeight - 1e-9) };
  }

  // Squares needed for a blanket of about width x height.
  function motifCount(width, height, size, perMotif) {
    if (!(width > 0) || !(height > 0) || !(size > 0)) return { error: 'Enter numbers greater than zero.' };
    var across = Math.max(1, Math.round(width / size)), down = Math.max(1, Math.round(height / size));
    return { across: across, down: down, total: across * down, width: across * size, height: down * size, yarn: perMotif > 0 ? across * down * perMotif : null };
  }

  // ---- Weaving ----
  // Warp plan. Lengths in one unit (in or cm); sett per that unit; yarnUnit is 36 (in -> yd) or 100 (cm -> m).
  function warpPlan(o) {
    var need = ['length', 'width', 'items', 'sett', 'yarnUnit'];
    for (var i = 0; i < need.length; i++) if (!(o[need[i]] > 0)) return { error: 'Enter numbers greater than zero.' };
    var opt = ['waste', 'takeup', 'drawin', 'fringe', 'extraEnds'];
    for (var j = 0; j < opt.length; j++) if (!(o[opt[j]] >= 0)) return { error: 'Allowances must be 0 or more.' };
    if (!isPosInt(o.items) || !Number.isInteger(o.extraEnds)) return { error: 'Items and extra ends must be whole numbers.' };
    var perItem = o.length * (1 + o.takeup / 100) + o.fringe;
    var warpLength = perItem * o.items + o.waste;
    var widthInReed = o.width * (1 + o.drawin / 100);
    var ends = Math.round(widthInReed * o.sett) + o.extraEnds;
    return { perItem: perItem, warpLength: warpLength, widthInReed: widthInReed, ends: ends, yarn: ends * warpLength / o.yarnUnit };
  }

  function weftNeed(widthInReed, picks, wovenLength, takeup, yarnUnit) {
    if (!(widthInReed > 0) || !(picks > 0) || !(wovenLength > 0) || !(yarnUnit > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!(takeup >= 0)) return { error: 'The allowance must be 0 or more.' };
    var perPick = widthInReed * (1 + takeup / 100), count = picks * wovenLength;
    return { perPick: perPick, picks: count, yarn: perPick * count / yarnUnit };
  }

  function settFromWraps(wraps) {
    if (!(wraps > 0)) return { error: 'Enter a number greater than zero.' };
    function band(x) { return { low: Math.round(x * 0.9), mid: Math.round(x), high: Math.round(x * 1.1) }; }
    return { plain: band(wraps / 2), twill: band(wraps * 2 / 3) };
  }

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // How to thread a reed of \`dent\` dents per unit to get \`sett\` ends per unit: ends in each dent of one repeat.
  function sleyPattern(sett, dent) {
    if (!isPosInt(sett) || !isPosInt(dent)) return { error: 'Enter whole numbers greater than zero.' };
    var g = gcd(sett, dent), ends = sett / g, dents = dent / g;
    if (dents > 24) return { error: 'That repeat would be longer than 24 dents. Choose a different reed.' };
    var pattern = ends >= dents ? spread(ends, dents) : spread(dents, ends).reduce(function (a, gap) {
      a.push(1); for (var k = 1; k < gap; k++) a.push(0); return a;
    }, []);
    return { pattern: pattern, dents: dents, ends: ends };
  }

  // The same for a metric reed, which is numbered in dents per 10 cm, with the sett in ends per cm (one decimal at most).
  function sleyMetric(endsPerCm, dentsPer10) {
    var s10 = Math.round(endsPerCm * 10);
    if (!(endsPerCm > 0) || Math.abs(endsPerCm * 10 - s10) > 1e-6) return { error: 'Enter the sett in ends per cm, with one decimal place at most.' };
    if (!isPosInt(dentsPer10)) return { error: 'Enter the reed as a whole number of dents per 10 cm, such as 40.' };
    return sleyPattern(s10, dentsPer10);
  }

  // Ends for each stripe so the total matches the sett exactly (largest remainder).
  function stripeEnds(widths, sett) {
    if (!widths.length || !(sett > 0) || widths.some(function (w) { return !(w > 0); })) return { error: 'Enter stripe widths greater than zero, separated by commas.' };
    var sum = widths.reduce(function (a, b) { return a + b; }, 0), total = Math.round(sum * sett);
    var raw = widths.map(function (w) { return w * sett; }), ends = raw.map(Math.floor);
    var left = total - ends.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, i) { return { i: i, f: r - Math.floor(r) }; }).sort(function (a, b) { return b.f - a.f || a.i - b.i; })
      .slice(0, Math.max(0, left)).forEach(function (x) { ends[x.i]++; });
    return { ends: ends, total: total, width: sum };
  }

  // Positions (1-based) of the stripes with an odd number of ends. On a warping board these finish at the far peg,
  // and in direct warping they cannot be made of whole loops.
  function oddStripes(ends) {
    var out = [];
    ends.forEach(function (e, i) { if (e % 2 === 1) out.push(i + 1); });
    return out;
  }

  // Shared by the pages: show an error in the result box. Returns true when there was one.
  function showError(out, r) {
    if (!r.error) return false;
    out.className = 'result error'; out.innerHTML = '<p></p>'; out.firstChild.textContent = r.error; return true;
  }

  // ---- Dyeing ----
  var GRAMS_PER_OZ = 28.3495;
  // Dye powder for a depth of shade (percent of the weight of fiber). Weight in grams.
  function dyeAmount(fiberGrams, depthPct, stockPct) {
    if (!(fiberGrams > 0) || !(depthPct > 0)) return { error: 'Enter numbers greater than zero.' };
    if (stockPct !== undefined && stockPct !== 0 && !(stockPct > 0)) return { error: 'The stock strength must be greater than zero.' };
    var powder = fiberGrams * depthPct / 100;
    return { powder: powder, stockMl: stockPct ? powder / stockPct * 100 : null };
  }
  // Powder to dissolve for a stock solution: 1% means 1 g in 100 ml.
  function stockSolution(volumeMl, strengthPct) {
    if (!(volumeMl > 0) || !(strengthPct > 0)) return { error: 'Enter numbers greater than zero.' };
    if (strengthPct > 10) return { error: 'Very few dye powders dissolve above 10% (100 g per liter). Use a weaker stock.' };
    var powder = volumeMl * strengthPct / 100;
    // Published solubilities for one brand of acid dye run from 1% to 15%, most between 2% and 5%.
    return { powder: powder, dyesGramsAt1Pct: powder * 100, checkSolubility: strengthPct > 2 };
  }
  // Several additions as a percentage of the weight of fiber.
  function percentOfFiber(fiberGrams, parts) {
    if (!(fiberGrams > 0)) return { error: 'Enter a fiber weight greater than zero.' };
    if (parts.some(function (p) { return !(p.pct >= 0); })) return { error: 'Percentages must be 0 or more.' };
    return { amounts: parts.map(function (p) { return { name: p.name, grams: fiberGrams * p.pct / 100 }; }) };
  }
  // Water for a dye bath at a liquor ratio such as 30:1 (30 ml of water per gram of fiber).
  function dyeBath(fiberGrams, ratio) {
    if (!(fiberGrams > 0) || !(ratio > 0)) return { error: 'Enter numbers greater than zero.' };
    var ml = fiberGrams * ratio;
    return { ml: ml, liters: ml / 1000, usGallons: ml / 3785.41 };
  }

  // ---- Dyeing: steps to follow, written from the amounts ----
  function fmtGrams(g) { return g >= 100 ? Math.round(g) + ' g' : g >= 10 ? g.toFixed(1) + ' g' : g.toFixed(2) + ' g'; }
  function fmtLiters(ml) { return ml >= 1000 ? (ml / 1000).toFixed(1) + ' liters' : Math.round(ml) + ' ml'; }
  // Published acid amounts: 1/4 cup of vinegar or 1 tablespoon of citric acid per pound of dry fiber.
  function acidFor(fiberGrams) {
    var lb = fiberGrams / 453.592;
    return { vinegarMl: lb * 59.147, citricTsp: lb * 3 };
  }
  function spoon(q, unit) { var w = Math.floor(q), f = { 0: '', 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }[q - w]; return (w ? w + (f ? ' ' + f : '') : f) + ' ' + unit + (q > 1 ? 's' : ''); }
  function tsp(x) { return x >= 2.75 ? spoon(Math.round(x / 3 * 2) / 2, 'tablespoon') : x >= 0.2 ? spoon(Math.max(0.25, Math.round(x * 4) / 4), 'teaspoon') : 'a pinch'; }
  // Immersion dyeing with acid dye, from the amounts dyeAmount gives.
  function dyeSteps(fiberGrams, depthPct, stockPct) {
    var r = dyeAmount(fiberGrams, depthPct, stockPct);
    if (r.error) return r;
    var acid = acidFor(fiberGrams), water = fiberGrams * 30 - (r.stockMl || 0), steps = [];
    steps.push('Weigh the fiber dry (' + fmtGrams(fiberGrams) + '), then wet it through in warm water. Do not let it dry again.');
    steps.push('Fill a stainless steel or enamel pot with hot tap water, enough for the fiber to move freely' + (water > 0 ? ': about ' + fmtLiters(water) + ' at 30:1' + (r.stockMl ? ', with the stock counted as part of the liquid' : '') : '') + '.');
    steps.push(r.stockMl
      ? 'Measure ' + (r.stockMl >= 10 ? Math.round(r.stockMl) : r.stockMl.toFixed(1)) + ' ml of ' + stockPct + '% stock and stir it into the pot.'
      : 'Wearing a dust mask, weigh ' + fmtGrams(r.powder) + ' of dye powder. Stir it into about a cup of hot water until no specks remain, then stir that into the pot.');
    steps.push('Add the wet fiber and stir gently so the dye spreads.');
    steps.push('Heat slowly to 180 to 200 \u00b0F (82 to 93 \u00b0C), just below boiling. For silk stop at about 185 °F (85 °C). Do not let it boil.');
    steps.push('Push the fiber to one side and pour in about ' + Math.max(1, Math.round(acid.vinegarMl)) + ' ml of white vinegar, or ' + tsp(acid.citricTsp) + ' of citric acid. Do not pour it onto the fiber. Stir.');
    steps.push('Hold that temperature for 30 minutes, stirring often; up to an hour for very dark shades. You can stop early once the water is nearly clear.');
    steps.push('Turn off the heat and let the pot cool with the fiber in it; wool felts if it is shocked. Then wash in warm water with a little mild detergent.');
    r.steps = steps; r.acid = acid; r.waterMl = water > 0 ? water : null;
    return r;
  }
  function stockSteps(volumeMl, strengthPct) {
    var r = stockSolution(volumeMl, strengthPct);
    if (r.error) return r;
    var p = r.powder >= 10 ? r.powder.toFixed(1) : r.powder.toFixed(2), v = Math.round(volumeMl * 10) / 10;
    r.steps = [
      'Mark a heat-safe jar or jug at ' + v + ' ml. Use one kept for dyeing, not for food.',
      'Wearing a dust mask and gloves, weigh ' + p + ' g of dye powder into it.',
      'Add a spoonful or two of water and stir to a smooth paste with no dry lumps.',
      'Add hot water while stirring until the liquid reaches the ' + v + ' ml mark. The mark is the total, not ' + v + ' ml on top of the paste.',
      'Stir until no specks remain.' + (r.checkSolubility ? ' At ' + strengthPct + '% some colors will not all dissolve: if grains stay on the bottom, make a weaker stock.' : ''),
      'Label the jar with the color, ' + strengthPct + '% and the date. Shake or stir before each use, and warm it if dye has settled out.'
    ];
    return r;
  }
  // Alum mordant bath for wool or silk, with the dyestuff weighed for later.
  function mordantSteps(fiberGrams, alumPct, tartarPct, dyestuffPct) {
    var r = percentOfFiber(fiberGrams, [{ name: 'Alum', pct: alumPct }, { name: 'Cream of tartar', pct: tartarPct }, { name: 'Dyestuff', pct: dyestuffPct }]);
    if (r.error) return r;
    var a = r.amounts[0].grams, c = r.amounts[1].grams, d = r.amounts[2].grams, steps = [];
    if (a > 0) {
      steps.push('Weigh the fiber dry (' + fmtGrams(fiberGrams) + '), then scour it and leave it wet.');
      steps.push('Weigh ' + fmtGrams(a) + ' of alum' + (c > 0 ? ' and ' + fmtGrams(c) + ' of cream of tartar' : '') + '.');
      steps.push('Dissolve ' + (c > 0 ? 'both' : 'it') + ' in very hot water in a stainless steel, glass or plastic container.');
      steps.push('Pour that into a pot holding about ' + fmtLiters(fiberGrams * 30) + ' of warm water (30:1), around 45 \u00b0C (110 \u00b0F). Stir well.');
      steps.push('Add the wet fiber. Over 30 to 45 minutes bring it to just under a simmer: 90 to 93 \u00b0C (195 to 200 \u00b0F) for wool, about 85 \u00b0C (185 \u00b0F) for silk.');
      steps.push('Hold it there for 45 minutes to an hour, turning the fiber gently now and then.');
      steps.push('Let it cool in the bath for at least 20 minutes. Then either hang it until it stops dripping and keep it damp for a day or two before dyeing, or rinse it gently once cool and go on to dye.');
    } else if (c > 0) {
      steps.push('Weigh ' + fmtGrams(c) + ' of cream of tartar for ' + fmtGrams(fiberGrams) + ' of dry fiber.');
    }
    if (d > 0) steps.push('For the dye bath, weigh ' + fmtGrams(d) + ' of dyestuff and follow the recipe for that dye.');
    r.steps = steps;
    return r;
  }
  function bathSteps(fiberGrams, ratio) {
    var r = dyeBath(fiberGrams, ratio);
    if (r.error) return r;
    r.potLiters = Math.ceil(r.liters * 1.3);
    r.steps = [
      'Weigh the fiber dry: ' + fmtGrams(fiberGrams) + '.',
      'Take a stainless steel or enamel pot that holds at least ' + r.potLiters + ' liters.',
      'Measure ' + fmtLiters(r.ml) + ' of water into it (' + r.usGallons.toFixed(2) + ' US gallons). If the dye goes in as a stock solution, take that volume off the water.',
      'Wet the fiber through in a separate bowl of warm water before it goes in.',
      'Add the fiber and stir once. It should move freely; if it packs down, add water by the measured cup and write down the new total so you can repeat it.'
    ];
    return r;
  }

  // ---- Quilting (all lengths in inches) ----
  function ceilTo(x, step) { return Math.ceil(x / step - 1e-9) * step; }
  // Nearest 1/8 written the way a ruler reads: 9.375 -> "9 3/8".
  function inchFraction(x) {
    var e = Math.round(x * 8), whole = Math.floor(e / 8), r = e % 8, d = 8;
    if (!r) return String(whole);
    while (r % 2 === 0) { r /= 2; d /= 2; }
    return (whole ? whole + ' ' : '') + r + '/' + d;
  }
  // Fabric to buy in meters for a length worked out in inches: the exact length, rounded up to the next 10 cm, as "4.5".
  function metersToBuy(inches) { return ceilTo(inches * 0.0254, 0.1).toFixed(1); }
  // Smallest number of pieces, each `usable` long, that reach `need` when every join loses `loss`.
  function piecesFor(need, usable, loss) {
    var n = 1;
    while (n * usable - (n - 1) * loss < need - 1e-9) n++;
    return n;
  }
  // Backing: the quilt plus `extra` on every side, pieced from fabric `usable` wide with seams of `seam`.
  // "vertical" has seams running top to bottom; "horizontal" has them running side to side.
  function quiltBacking(width, length, extra, usable, seam) {
    if (!(width > 0) || !(length > 0) || !(usable > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!(extra >= 0) || !(seam >= 0)) return { error: 'Allowances must be 0 or more.' };
    if (usable <= 2 * seam + 1) return { error: 'The fabric is too narrow for that seam allowance.' };
    var needW = width + 2 * extra, needL = length + 2 * extra;
    function layout(across, along) {
      var n = piecesFor(across, usable, 2 * seam);
      return { panels: n, cut: along, total: n * along, yards: ceilTo(n * along / 36, 0.125), pieced: n * usable - (n - 1) * 2 * seam };
    }
    var v = layout(needW, needL), h = layout(needL, needW);
    return { needWidth: needW, needLength: needL, vertical: v, horizontal: h, best: h.total <= v.total ? 'horizontal' : 'vertical' };
  }
  // Binding: perimeter plus `extra`. Straight strips cut across the fabric lose one strip width at each diagonal join.
  // The bias square uses the area rule: side = square root of (length x strip width), rounded up to a whole inch.
  function quiltBinding(width, length, stripWidth, usable, extra) {
    if (!(width > 0) || !(length > 0) || !(stripWidth > 0) || !(usable > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!(extra >= 0)) return { error: 'The extra length must be 0 or more.' };
    if (usable <= stripWidth * 2) return { error: 'The fabric must be more than twice as wide as the strip.' };
    var perimeter = 2 * (width + length), need = perimeter + extra, strips = piecesFor(need, usable, stripWidth);
    var side = Math.ceil(Math.sqrt(need * stripWidth) - 1e-9);
    return { perimeter: perimeter, need: need, strips: strips, made: strips * usable - (strips - 1) * stripWidth,
      fabric: strips * stripWidth, yards: ceilTo(strips * stripWidth / 36, 0.125), biasSquare: side, biasYield: side * side / stripWidth };
  }
  // On-point setting: `across` blocks in each full row and `down` full rows, with one fewer in the rows between.
  function settingTriangles(block, across, down) {
    if (!(block > 0)) return { error: 'Enter a block size greater than zero.' };
    if (!isPosInt(across) || !isPosInt(down)) return { error: 'Blocks across and down must be whole numbers.' };
    if (across > 30 || down > 30) return { error: 'Enter 30 blocks or fewer each way.' };
    var side = 2 * (across - 1) + 2 * (down - 1), rows = [];
    for (var k = 1; k <= across + down - 1; k++) rows.push(2 * Math.min(k, across + down - k, across, down) - 1);
    return { blocks: across * down + (across - 1) * (down - 1), sideTriangles: side, sideSquares: Math.ceil(side / 4),
      sideSquare: ceilTo(block * 1.414 + 1.25, 0.125), cornerSquares: 2, cornerSquare: ceilTo(block / 1.414 + 0.875, 0.125),
      width: across * block * 1.414, height: down * block * 1.414, rows: rows };
  }
  // Half-square triangles made 2, 4 or 8 at a time from pairs of squares. `trim` cuts oversize so each unit can be squared up.
  function hstCut(finished, count, method, trim) {
    if (!(finished > 0)) return { error: 'Enter a finished size greater than zero.' };
    if (!isPosInt(count)) return { error: 'Enter how many units you need as a whole number.' };
    if (method !== 2 && method !== 4 && method !== 8) return { error: 'Choose 2, 4 or 8 at a time.' };
    var unfinished = finished + 0.5, cut;
    if (method === 2) cut = ceilTo(finished + (trim ? 1 : 0.875), 0.125);
    else if (method === 8) cut = ceilTo(2 * finished + (trim ? 2 : 1.75), 0.125);
    else {
      // Geometry: the unit comes out at cut / 1.414 - 0.354. Charts use unfinished / 0.64 (+ 1/4) and trim down.
      var exact = ceilTo(unfinished * Math.SQRT2 + 0.5, 0.125);
      cut = trim ? Math.max(ceilTo(unfinished / 0.64 + 0.25, 0.25), exact) : exact;
    }
    var pairs = Math.ceil(count / method);
    return { unfinished: unfinished, cut: cut, pairs: pairs, made: pairs * method, spare: pairs * method - count };
  }
  // Butted borders, sides first. Width and length are the quilt top measured through the center, raw edge to raw edge.
  // `cut` is the cut width of the border strip; seams are 1/4 in.
  function quiltBorders(width, length, cut, usable) {
    if (!(width > 0) || !(length > 0) || !(usable > 0)) return { error: 'Enter numbers greater than zero.' };
    if (!(cut > 0.5)) return { error: 'The cut width must be more than 1/2 in, or nothing shows after the seams.' };
    if (usable <= 1) return { error: 'The fabric is too narrow.' };
    var newW = width + 2 * cut - 1, newL = length + 2 * cut - 1, total = 2 * length + 2 * newW;
    var pieced = length > usable || newW > usable, strips = pieced ? piecesFor(total, usable, 0.5) : 4;
    return { side: length, topBottom: newW, width: newW, length: newL, total: total, pieced: pieced, strips: strips,
      fabric: strips * cut, yards: ceilTo(strips * cut / 36, 0.125) };
  }
  // Shared by the pages: a headline, plain lines, then numbered steps. Text only, never HTML.
  function showList(out, big, lines, steps) {
    out.className = 'result'; out.textContent = '';
    function add(parent, tag, text) { var e = out.ownerDocument.createElement(tag); if (text) e.textContent = text; parent.appendChild(e); return e; }
    add(out, 'div', big).className = 'big';
    (lines || []).forEach(function (t) { add(out, 'p', t); });
    if (steps && steps.length) { var ol = add(out, 'ol'); steps.forEach(function (t) { add(ol, 'li', t); }); }
  }

  // ---- Figures drawn from a result ----
  // Each fig* function returns a plain description: { w, h, wide, label, caption, shapes: [[tag, attrs, style, text]] }.
  // `label` is the text alternative (it says in words what the drawing shows). drawFigure turns it into an inline SVG.
  var FIG_W = 300, FIG_PAD = 8;
  var INK = 'fill:var(--card);stroke:var(--ink);stroke-width:1.5', TXT = 'fill:var(--muted);font:11px system-ui,sans-serif';
  function fx(v) { return Math.round(v * 100) / 100; }
  function listSome(a, max) { return a.length <= max ? a.join(', ') : a.slice(0, max).join(', ') + ' and ' + (a.length - max) + ' more'; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function endLabels(shapes, y, last) {
    shapes.push(['text', { x: FIG_PAD, y: y }, TXT, '1']);
    shapes.push(['text', { x: FIG_PAD + FIG_W, y: y, 'text-anchor': 'end' }, TXT, String(last)]);
  }

  // The row as a strip, in the order it is worked. Increases are lines between stitches, decreases are filled pairs.
  function figEvenly(r) {
    if (!r || r.error) return null;
    var cur = tally(r).used, inc = !!r.increases, s = FIG_W / cur, H = 34, y = FIG_PAD + 6, shapes = [], at = [], pos = 0;
    shapes.push(['rect', { x: FIG_PAD, y: y, width: FIG_W, height: H }, INK]);
    r.steps.forEach(function (st) {
      pos += st.knit;
      var x = fx(FIG_PAD + pos * s);
      if (inc) {
        at.push(pos);
        shapes.push(['line', { x1: x, y1: y - 6, x2: x, y2: y + H + 6 }, 'stroke:var(--accent);stroke-width:2']);
      } else {
        at.push((pos + 1) + '-' + (pos + 2));
        shapes.push(['rect', { x: x, y: y, width: fx(Math.max(2 * s, 2)), height: H }, 'fill:var(--accent)']);
        pos += 2;
      }
    });
    endLabels(shapes, y + H + 20, cur);
    var n = at.length, where = r.flat ? 'row' : 'round';
    return {
      w: FIG_W + 2 * FIG_PAD, h: y + H + 26, wide: true, marks: at, shapes: shapes,
      label: 'The ' + where + ' of ' + cur + ' stitches drawn as a strip, in the order you work it. ' +
        (inc ? plural(n, 'increase') + ', one after each of these stitches: ' : plural(n, 'decrease') + ', joining these pairs of stitches: ') + listSome(at, 40) + '.',
      caption: 'The ' + where + ' in the order you work it, stitch 1 at the left. ' +
        (inc ? 'Each line is an M1 between two stitches.' : 'Each filled block is the two stitches a k2tog joins.')
    };
  }

  // The band as a strip with the buttonholes cut out.
  function figButtonholes(r, stitches, holeWidth) {
    if (!r || r.error) return null;
    var s = FIG_W / stitches, H = 34, y = FIG_PAD, shapes = [], at = [], pos = r.before;
    shapes.push(['rect', { x: FIG_PAD, y: y, width: FIG_W, height: H }, 'fill:var(--soft);stroke:var(--ink);stroke-width:1.5']);
    function hole() {
      at.push(holeWidth === 1 ? String(pos + 1) : (pos + 1) + '-' + (pos + holeWidth));
      shapes.push(['rect', { x: fx(FIG_PAD + pos * s), y: y + 11, width: fx(Math.max(holeWidth * s, 2)), height: H - 22, rx: 2 }, 'fill:var(--bg);stroke:var(--accent);stroke-width:2']);
      pos += holeWidth;
    }
    hole();
    r.gaps.forEach(function (g) { pos += g; hole(); });
    endLabels(shapes, y + H + 14, stitches);
    return {
      w: FIG_W + 2 * FIG_PAD, h: y + H + 20, wide: true, marks: at, shapes: shapes,
      label: 'The band of ' + stitches + ' stitches drawn as a strip with ' + plural(at.length, 'buttonhole') + ', worked over these stitches: ' + listSome(at, 40) + '.',
      caption: 'The band from the first stitch of the row (left) to the last. Each outlined slot is a buttonhole, to scale.'
    };
  }

  // The flat circle as rings, one per round, with a dot at each increase (up to 20 rounds).
  function figCircle(start, rounds) {
    if (!isPosInt(start) || !isPosInt(rounds) || rounds > 60) return null;
    var R = FIG_W / 2 - 4, c = FIG_PAD + FIG_W / 2, step = R / rounds, shapes = [], dots = 0, withDots = rounds > 1 && rounds <= 20;
    for (var r = 1; r <= rounds; r++) {
      shapes.push(['circle', { cx: c, cy: c, r: fx(r * step) }, 'fill:' + (r === 1 ? 'var(--soft)' : 'none') + ';stroke:var(--ink);stroke-width:' + (rounds > 30 ? 0.6 : 1)]);
    }
    if (withDots) for (r = 2; r <= rounds; r++) {
      // the increase sits after (r - 2) stitches on odd rounds and after half of them on even rounds
      var off = r % 2 ? r - 2 : Math.floor((r - 2) / 2);
      for (var j = 0; j < start; j++) {
        var a = 2 * Math.PI * (off + 1 + j * r) / (start * r) - Math.PI / 2, rad = (r - 0.5) * step;
        shapes.push(['circle', { cx: fx(c + rad * Math.cos(a)), cy: fx(c + rad * Math.sin(a)), r: fx(Math.min(3, step * 0.3)) }, 'fill:var(--accent)']);
        dots++;
      }
    }
    return {
      w: FIG_W + 2 * FIG_PAD, h: FIG_W + 2 * FIG_PAD, wide: false, dots: dots, shapes: shapes,
      label: 'The circle drawn as ' + plural(rounds, 'ring') + ', one for each round, round 1 in the middle. The outer round has ' + (start * rounds) + ' stitches.' +
        (withDots ? ' Dots mark the ' + start + ' increases in every round after the first. On even rounds they are shifted half a group, so they do not line up into corners.' : ''),
      caption: 'One ring for each round, round 1 in the middle.' + (withDots ? ' Each dot is an increase: ' + start + ' in every round, shifted on even rounds.' : rounds > 20 ? ' Increases are not drawn above 20 rounds.' : '')
    };
  }

  // One repeat of the reed: a box for each dent with its threads.
  function figSley(r) {
    if (!r || r.error) return null;
    var n = r.pattern.length, cw = Math.min(40, FIG_W / n), x0 = FIG_PAD + (FIG_W - n * cw) / 2, H = 56, y = FIG_PAD, shapes = [], capped = false;
    r.pattern.forEach(function (k, i) {
      var x = x0 + i * cw, show = Math.min(k, 6);
      if (k > 6) capped = true;
      shapes.push(['rect', { x: fx(x), y: y, width: fx(cw), height: H }, k ? INK : 'fill:var(--bg);stroke:var(--ink);stroke-width:1.5']);
      for (var t = 1; t <= show; t++) {
        var tx = fx(x + cw * t / (show + 1));
        shapes.push(['line', { x1: tx, y1: y + 6, x2: tx, y2: y + H - 6 }, 'stroke:var(--accent);stroke-width:' + (cw < 20 ? 1.2 : 2)]);
      }
      shapes.push(['text', { x: fx(x + cw / 2), y: y + H + 14, 'text-anchor': 'middle' }, TXT, String(k)]);
    });
    return {
      w: FIG_W + 2 * FIG_PAD, h: y + H + 22, wide: true, shapes: shapes,
      label: 'One repeat of the reed drawn as ' + plural(n, 'dent') + ' in a row, holding ' + r.pattern.join(', ') + (n === 1 ? (r.pattern[0] === 1 ? ' end' : ' ends') : ' ends in that order') + '.',
      caption: 'One repeat: a box for each dent, a line for each end, the count underneath.' + (capped ? ' A box shows at most 6 lines; the number is the count.' : '') + (r.pattern.indexOf(0) >= 0 ? ' An empty box is a dent you skip.' : '')
    };
  }

  // The warp as bars in winding order, widths to scale by ends.
  function figStripes(r) {
    if (!r || r.error || !r.total) return null;
    var H = 60, y = FIG_PAD + 16, shapes = [], pos = 0, odd = oddStripes(r.ends);
    r.ends.forEach(function (e, i) {
      var x = FIG_PAD + pos / r.total * FIG_W, w = e / r.total * FIG_W;
      shapes.push(['rect', { x: fx(x), y: y, width: fx(w), height: H }, 'fill:var(--' + (i % 2 ? 'soft' : 'card') + ');stroke:var(--ink);stroke-width:1']);
      if (w >= 16) shapes.push(['text', { x: fx(x + w / 2), y: y - 5, 'text-anchor': 'middle' }, TXT, String(e)]);
      if (e % 2 && w > 2) shapes.push(['line', { x1: fx(x + 1), y1: y + H + 5, x2: fx(x + w - 1), y2: y + H + 5 }, 'stroke:var(--accent);stroke-width:3']);
      pos += e;
    });
    return {
      w: FIG_W + 2 * FIG_PAD, h: y + H + 12, wide: true, shapes: shapes,
      label: 'The warp of ' + plural(r.total, 'end') + ' drawn as ' + plural(r.ends.length, 'stripe') + ' in winding order, widths to scale: ' + listSome(r.ends, 40) + ' ends.' +
        (odd.length ? ' Odd counts in stripe' + (odd.length > 1 ? 's ' : ' ') + listSome(odd, 40) + '.' : ' Every stripe has an even count.'),
      caption: 'Stripes in winding order, widths to scale, ends above. The two shades only tell neighbors apart.' + (odd.length ? ' A line under a stripe marks an odd count.' : '')
    };
  }

  // Shared by the pages: put a figure (or nothing) into its box as an inline SVG with a text alternative and a caption.
  function drawFigure(fig, spec) {
    fig.textContent = '';
    if (!spec) return;
    var d = fig.ownerDocument, NS = 'http://www.w3.org/2000/svg', svg = d.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + spec.w + ' ' + spec.h);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', spec.label);
    spec.shapes.forEach(function (s) {
      var e = d.createElementNS(NS, s[0]);
      for (var k in s[1]) e.setAttribute(k, s[1][k]);
      if (s[2]) e.setAttribute('style', s[2]);
      if (s[3] != null) e.textContent = s[3];
      svg.appendChild(e);
    });
    fig.className = spec.wide ? 'figure wide' : 'figure';
    fig.appendChild(svg);
    var p = d.createElement('p'); p.textContent = spec.caption; fig.appendChild(p);
  }

  // ---- Copy result / print ----
  // The result box as plain lines: the headline, each paragraph, numbered steps, table rows.
  function resultLines(out) {
    var lines = [];
    function tag(e) { return String(e.tagName || e.tag || '').toLowerCase(); }
    function txt(e) { return String(e.textContent || '').replace(/\s+/g, ' ').trim(); }
    function kids(e) { return Array.prototype.slice.call(e.children || []); }
    function rows(e) { kids(e).forEach(function (c) { var t = tag(c); if (t === 'tr') lines.push(kids(c).map(txt).join(' | ')); else if (t === 'thead' || t === 'tbody' || t === 'tfoot') rows(c); }); }
    kids(out).forEach(function (c) {
      var t = tag(c);
      if (t === 'ol') kids(c).forEach(function (li, i) { lines.push((i + 1) + '. ' + txt(li)); });
      else if (t === 'ul') kids(c).forEach(function (li) { lines.push('- ' + txt(li)); });
      else if (t === 'table') rows(c);
      else if (txt(c)) lines.push(txt(c));
    });
    return lines;
  }
  // The note a maker pastes into a pattern file: what the tool is, what was typed, the result, the drawing in words, where it came from.
  function formatCopy(title, inputs, lines, figLabel, url) {
    var out = [title];
    (inputs || []).forEach(function (p) { out.push(p[0] + ': ' + p[1]); });
    out.push('');
    (lines || []).forEach(function (l) { out.push(l); });
    if (figLabel) { out.push(''); out.push('Diagram in words: ' + figLabel); }
    if (url) { out.push(''); out.push(url); }
    return out.join('\n');
  }
  // What the form holds now, as [label, value] pairs. A radio group gives its legend and the chosen label.
  function inputPairs(form) {
    var pairs = [];
    function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
    function own(label) { var t = ''; Array.prototype.forEach.call(label.childNodes, function (n) { if (n.nodeType === 3) t += n.nodeValue; }); return clean(t); }
    Array.prototype.forEach.call(form.elements, function (el) {
      var type = el.type, label = el.labels && el.labels[0];
      if (!label || type === 'button' || type === 'submit') return;
      if (type === 'radio') {
        if (!el.checked) return;
        var fs = el.closest('fieldset'), lg = fs && fs.querySelector('legend');
        pairs.push([lg ? clean(lg.textContent) : 'Choice', own(label)]);
      } else if (type === 'checkbox') {
        pairs.push([own(label), el.checked ? 'yes' : 'no']);
      } else {
        var small = label.querySelector('small'), name = own(label) + (small ? ' (' + clean(small.textContent) + ')' : '');
        var v = el.tagName === 'SELECT' ? clean(el.options[el.selectedIndex] && el.options[el.selectedIndex].textContent) : clean(el.value);
        pairs.push([name, v === '' ? '(empty)' : v]);
      }
    });
    return pairs;
  }
  // The whole note for the page as it stands, or '' when there is no result to copy.
  function copyText(doc) {
    var out = doc.getElementById('out'), f = doc.getElementById('f'), fig = doc.getElementById('fig'), h1 = doc.querySelector('h1');
    if (!out || !f || /\berror\b/.test(out.className) || !out.children.length) return '';
    var svg = fig && fig.querySelector('svg'), loc = doc.location;
    return formatCopy(h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : doc.title, inputPairs(f), resultLines(out), svg ? svg.getAttribute('aria-label') : '',
      loc && /^https?:/.test(loc.protocol) ? loc.origin + loc.pathname : '');
  }
  // Under the result of every page with a form: "Copy result" and "Print", and a line for paper that says what was typed.
  function initActions(doc) {
    var out = doc.getElementById('out'), f = doc.getElementById('f');
    if (!out || !f || doc.getElementById('actions')) return;
    var fig = doc.getElementById('fig'), win = doc.defaultView;
    function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    var paper = el('div', 'paper'), pIn = el('p'), pFrom = el('p');
    paper.appendChild(pIn); paper.appendChild(pFrom);
    out.parentNode.insertBefore(paper, out);
    function fillPaper() {
      pIn.textContent = 'You entered: ' + inputPairs(f).map(function (p) { return p[0] + ': ' + p[1]; }).join('; ') + '.';
      var loc = doc.location, d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      pFrom.textContent = 'Printed ' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + (loc && /^https?:/.test(loc.protocol) ? ' from ' + loc.host + loc.pathname : '') + '.';
    }
    var box = el('div', 'actions'), copy = el('button', '', 'Copy result'), print = el('button', '', 'Print'), note = el('span');
    box.id = 'actions'; copy.type = 'button'; print.type = 'button'; note.setAttribute('role', 'status');
    box.appendChild(copy); box.appendChild(print); box.appendChild(note);
    var after = fig && fig.parentNode === out.parentNode ? fig : out;
    after.parentNode.insertBefore(box, after.nextSibling);
    var timer;
    function say(t) { note.textContent = t; clearTimeout(timer); timer = setTimeout(function () { note.textContent = ''; }, 4000); }
    function byHand(text) {
      var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      var ok = false; try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      say(ok ? 'Copied.' : 'Could not copy. Select the result and copy it by hand.');
    }
    copy.addEventListener('click', function () {
      var text = copyText(doc);
      if (!text) return;
      var nav = win && win.navigator;
      if (nav && nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(text).then(function () { say('Copied.'); }, function () { byHand(text); });
      else byHand(text);
    });
    print.addEventListener('click', function () { fillPaper(); win.print(); });
    // Enter in a form with a single field submits it, which reloads the page and throws away what was typed.
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    f.addEventListener('input', fillPaper); f.addEventListener('change', fillPaper);
    if (win) win.addEventListener('beforeprint', fillPaper);
    fillPaper();
    doc.body.className = (doc.body.className ? doc.body.className + ' ' : '') + 'tool';
  }
  if (typeof document !== 'undefined' && document.getElementById && document.body) { try { initActions(document); } catch (e) { /* the page works without the buttons */ } }

  return {
    resultLines: resultLines, formatCopy: formatCopy, inputPairs: inputPairs, copyText: copyText, initActions: initActions,
    figEvenly: figEvenly, figButtonholes: figButtonholes, figCircle: figCircle, figSley: figSley, figStripes: figStripes, drawFigure: drawFigure,
    quiltBacking: quiltBacking, quiltBinding: quiltBinding, settingTriangles: settingTriangles, hstCut: hstCut, quiltBorders: quiltBorders,
    inchFraction: inchFraction, metersToBuy: metersToBuy, sleyMetric: sleyMetric, ceilTo: ceilTo, piecesFor: piecesFor, showList: showList,
    dyeSteps: dyeSteps, stockSteps: stockSteps, mordantSteps: mordantSteps, bathSteps: bathSteps, acidFor: acidFor, fmtGrams: fmtGrams,
    dyeAmount: dyeAmount, stockSolution: stockSolution, percentOfFiber: percentOfFiber, dyeBath: dyeBath, GRAMS_PER_OZ: GRAMS_PER_OZ,
    warpPlan: warpPlan, weftNeed: weftNeed, settFromWraps: settFromWraps, sleyPattern: sleyPattern, stripeEnds: stripeEnds, oddStripes: oddStripes, showError: showError,
    crochetEvenly: crochetEvenly, circleRounds: circleRounds, foundationChain: foundationChain, yarnFromSwatch: yarnFromSwatch, motifCount: motifCount,
    castOn: castOn, shapeEvery: shapeEvery, pickUp: pickUp, buttonholes: buttonholes, writeButtonholeRow: writeButtonholeRow,
    spread: spread, runs: runs, increaseEvenly: increaseEvenly, decreaseEvenly: decreaseEvenly,
    tally: tally, writeRow: writeRow, convertGauge: convertGauge, widthFor: widthFor,
    skeinsNeeded: skeinsNeeded, toYards: toYards, fromYards: fromYards, YARDS_PER_METER: YARDS_PER_METER
  };
});
