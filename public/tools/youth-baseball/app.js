// Youth baseball and softball coaching helpers. No dependencies; works in the browser and in Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CoachTools = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var INFIELD = ['P', 'C', '1B', '2B', '3B', 'SS'];
  var OUTFIELD = { 9: ['LF', 'CF', 'RF'], 10: ['LF', 'LCF', 'RCF', 'RF'] };

  function cleanNames(list) {
    return list.map(function (s) { return String(s).trim(); }).filter(function (s) { return s !== ''; });
  }

  // Build a fielding plan.
  // names: players in roster order. innings: 1..9. opts.fielders: 9 or 10.
  // opts.pitchers / opts.catchers: names allowed in that position (empty = anyone).
  function fieldingPlan(names, innings, opts) {
    opts = opts || {};
    names = cleanNames(names);
    var N = names.length, fielders = opts.fielders === 10 ? 10 : 9;
    if (N < 7) return { error: 'Enter at least 7 players, one per line.' };
    if (N > 20) return { error: 'Enter 20 players or fewer.' };
    if (new Set(names.map(function (n) { return n.toLowerCase(); })).size !== N) return { error: 'Two players have the same name. Add an initial so they can be told apart.' };
    if (!Number.isInteger(innings) || innings < 1 || innings > 9) return { error: 'Innings must be a whole number from 1 to 9.' };

    var positions = INFIELD.concat(OUTFIELD[fielders]);
    while (positions.length > N) positions.pop(); // short-handed: drop outfielders from the right
    var F = positions.length, B = N - F;
    var warnings = [];
    function allowed(listName, label) {
      var list = cleanNames(opts[listName] || []);
      var idx = [];
      list.forEach(function (n) {
        var i = names.findIndex(function (x) { return x.toLowerCase() === n.toLowerCase(); });
        if (i < 0) warnings.push(n + ' is listed as a ' + label + ' but is not on the roster.'); else if (idx.indexOf(i) < 0) idx.push(i);
      });
      return idx;
    }
    var canPitch = allowed('pitchers', 'pitcher'), canCatch = allowed('catchers', 'catcher');

    var count = names.map(function () { var o = {}; positions.forEach(function (p) { o[p] = 0; }); return o; });
    var infield = names.map(function () { return 0; }), bench = names.map(function () { return 0; });
    var grid = names.map(function () { return []; }), plan = [];

    for (var i = 0; i < innings; i++) {
      var sitting = {};
      for (var k = 0; k < B; k++) sitting[(i * B + k) % N] = true; // walk round the roster: bench time never differs by more than one
      var free = [];
      for (var p = 0; p < N; p++) if (!sitting[p]) free.push(p);
      var field = {};
      var rot = function (p) { return (p - i * 3 % N + 2 * N) % N; }; // changes who wins ties each inning
      var take = function (pos, pool, label) {
        var cands = free.filter(function (p) { return pool.length === 0 || pool.indexOf(p) >= 0; });
        if (cands.length === 0) { cands = free.slice(); warnings.push('Inning ' + (i + 1) + ': every listed ' + label + ' is on the bench, so someone else is at ' + pos + '.'); }
        cands.sort(function (a, b) { return count[a][pos] - count[b][pos] || infield[a] - infield[b] || rot(a) - rot(b); });
        var who = cands[0];
        field[pos] = who; free.splice(free.indexOf(who), 1);
      };
      take('P', canPitch, 'pitcher');
      take('C', canCatch.filter(function (p) { return p !== field.P; }).length || canCatch.length === 0 ? canCatch : [], 'catcher');
      var spots = positions.filter(function (p) { return p !== 'P' && p !== 'C'; });
      var inSpots = spots.filter(function (p) { return INFIELD.indexOf(p) >= 0; });
      var outSpots = spots.filter(function (p) { return INFIELD.indexOf(p) < 0; });
      free.sort(function (a, b) { return infield[a] - infield[b] || rot(a) - rot(b); });
      var groupIn = free.slice(0, inSpots.length), groupOut = free.slice(inSpots.length);
      var place = function (group, list) {
        var left = list.slice();
        group.forEach(function (p) {
          left.sort(function (x, y) { return count[p][x] - count[p][y] || (list.indexOf(x) + i) % list.length - (list.indexOf(y) + i) % list.length; });
          field[left.shift()] = p;
        });
      };
      place(groupIn, inSpots); place(groupOut, outSpots);

      var byPos = {}, benchNames = [];
      positions.forEach(function (pos) {
        var p = field[pos]; byPos[pos] = names[p]; count[p][pos]++; grid[p][i] = pos;
        if (INFIELD.indexOf(pos) >= 0) infield[p]++;
      });
      Object.keys(sitting).forEach(function (p) { p = Number(p); bench[p]++; grid[p][i] = 'Bench'; benchNames.push(names[p]); });
      plan.push({ field: byPos, bench: benchNames });
    }

    var summary = names.map(function (n, p) {
      var played = innings - bench[p];
      return { name: n, played: played, infield: infield[p], outfield: played - infield[p], bench: bench[p] };
    });
    // When more than half the team sits (2B > N), 2B - N players must sit two innings running at every change of inning.
    // The walk down the roster gives exactly that many, never more. List who they are so the page can say it.
    var sitTwice = [];
    grid.forEach(function (row, p) {
      for (var j = 1; j < row.length; j++) if (row[j] === 'Bench' && row[j - 1] === 'Bench') { sitTwice.push(names[p]); break; }
    });
    return { names: names, positions: positions, benchPerInning: B, sitTwice: sitTwice, innings: plan, grid: grid, summary: summary, warnings: warnings.filter(function (w, i, a) { return a.indexOf(w) === i; }) };
  }

  // Continuous batting order that moves down the roster each game, so everyone gets turns near the top.
  function battingOrder(names, game, step) {
    names = cleanNames(names);
    if (names.length < 2) return { error: 'Enter at least 2 players, one per line.' };
    if (!Number.isInteger(game) || game < 1) return { error: 'The game number must be 1 or more.' };
    if (!Number.isInteger(step) || step < 0) return { error: 'The step must be 0 or more.' };
    var shift = ((game - 1) * step) % names.length;
    return { order: names.slice(shift).concat(names.slice(0, shift)), leadoff: names[shift], shift: shift };
  }

  // Expected plate appearances for each spot when `batters` come to the plate in a game.
  function plateAppearances(rosterSize, batters) {
    if (!Number.isInteger(rosterSize) || rosterSize < 1 || !Number.isInteger(batters) || batters < 0) return { error: 'Enter whole numbers.' };
    var base = Math.floor(batters / rosterSize), extra = batters % rosterSize, out = [];
    for (var i = 0; i < rosterSize; i++) out.push(base + (i < extra ? 1 : 0));
    return { perSpot: out };
  }

  // Pitch counts and days of rest, as published. Figures checked 2026-12-10 against
  // littleleague.org/playing-rules/pitch-count/ (Regulation VI, baseball) and mlb.com/pitch-smart/pitching-guidelines.
  // rest: [ageMax, [a, b, c, d]] means more than a pitches = 1 day, more than b = 2, more than c = 3, more than d = 4.
  // Added 2026-12-10: Little League tournament rule 4 (the tournament rules document at littleleague.org/downloads/tournament-rules-baseball)
  // and PONY Baseball (ponybbsb.freshdesk.com, "2024 PONY Baseball Pitching Rules").
  // firstPitch: the rest tier is set by the count when the last batter came up. threeDays: the rule bars pitching three days running.
  // notes: other limits of that rule, shown with the answer.
  var PITCH_RULES = {
    ll: {
      name: 'Little League Baseball regular season',
      limits: [[6, 8, 50], [9, 10, 75], [11, 12, 85], [13, 16, 95]],
      rest: [[14, [20, 35, 50, 65]], [16, [30, 45, 60, 75]]],
      catcherAfter: 40, firstPitch: true, threeDays: true,
      notes: ['A player who has caught in four or more innings of a game may not pitch that day.',
        'Minor, Major and Intermediate divisions: one game as pitcher in a day.']
    },
    llt: {
      name: 'Little League Baseball tournament, Little League to Junior League',
      limits: [[8, 8, 50], [9, 10, 75], [11, 12, 85], [13, 14, 95]],
      rest: [[14, [20, 35, 50, 65]]],
      catcherAfter: 40, firstPitch: true, threeDays: true,
      notes: ['A player cannot pitch in two games in a day. Junior League only: a pitcher with 30 or fewer pitches in the first game may pitch in the second (not league age 12).',
        'A player who has caught in four or more innings of a game may not pitch that day.',
        'A player who caught for three innings or fewer and then delivers 21 or more pitches may not go back to catcher that day.',
        'A tournament pitcher may not pitch in regular season or Special Games while the team is still in the tournament.']
    },
    lls: {
      name: 'Little League Baseball tournament, Senior League',
      limits: [[12, 12, 85], [13, 16, 95]],
      rest: [[12, [20, 35, 50, 65]], [16, [30, 45, 60, 75]]],
      catcherAfter: 40, firstPitch: true, threeDays: true,
      notes: ['A player may pitch in up to two games in a day, but only with 30 or fewer pitches in the first game (not league age 12).',
        'A player who has caught in four or more innings of a game may not pitch that day.',
        'A player who caught for three innings or fewer and then delivers 31 or more pitches may not go back to catcher that day.',
        'A tournament pitcher may not pitch in regular season or Special Games while the team is still in the tournament.']
    },
    pony: {
      name: 'PONY Baseball regular season and tournament',
      limits: [[7, 8, 50], [9, 10, 75], [11, 12, 85], [13, 14, 95], [15, 16, 95], [17, 18, 105]],
      rest: [[14, [20, 35, 50, 65]], [16, [30, 45, 60, 75]], [18, [30, 45, 60, 80]]],
      catcherAfter: null, firstPitch: true, threeDays: false,
      notes: ['More than one game in a day is allowed: the pitches in all of them add up to one daily count, and the total may not pass the daily limit.',
        'A pitcher taken off the mound may not pitch again in the same game.',
        'The PONY pages we read have no rule against pitching three days in a row and no catcher limit. Your league may add its own.']
    },
    ps: {
      name: 'MLB and USA Baseball Pitch Smart guidelines',
      limits: [[7, 8, 50], [9, 10, 75], [11, 12, 85], [13, 14, 95], [15, 16, 95], [17, 18, 105]],
      rest: [[14, [20, 35, 50, 65]], [16, [30, 45, 60, 75]], [18, [30, 45, 60, 80]]],
      catcherAfter: null, firstPitch: false, threeDays: true,
      notes: []
    }
  };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(t);
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : null;
  }
  function addDays(iso, n) {
    var d = new Date(parseDay(iso) + n * 86400000);
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }
  function dayName(iso) { var d = new Date(parseDay(iso)); return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate(); }

  // o.rules: 'll' or 'ps'. o.age: league age. o.pitches: the count when the pitcher's last batter came up.
  // o.date: 'YYYY-MM-DD' of the outing. o.dayBefore: true if the player also pitched the day before.
  function pitchRest(o) {
    var set = PITCH_RULES[o.rules];
    if (!set) return { error: 'Choose a rule set.' };
    var age = o.age, n = o.pitches;
    var lo = set.limits[0][0], hi = set.limits[set.limits.length - 1][1];
    if (!Number.isInteger(age) || age < lo || age > hi) return { error: 'These rules cover ages ' + lo + ' to ' + hi + '.' };
    if (!Number.isInteger(n) || n < 1 || n > 200) return { error: 'Enter the number of pitches as a whole number from 1 to 200.' };
    if (parseDay(o.date) === null) return { error: 'Choose the date of the game.' };
    var limit = set.limits.filter(function (b) { return age >= b[0] && age <= b[1]; })[0][2];
    var cuts = set.rest.filter(function (r) { return age <= r[0]; })[0][1];
    var rest = cuts.filter(function (c) { return n > c; }).length;
    var tiers = [], from = 1;
    for (var k = 0; k <= cuts.length && from <= limit; k++) {
      var to = k < cuts.length ? Math.min(cuts[k], limit) : limit;
      tiers.push({ from: from, to: to, rest: k, eligible: addDays(o.date, k + 1), current: n >= from && (n <= to || to === limit) });
      from = to + 1;
    }
    var eligible = addDays(o.date, rest + 1), bumped = false;
    if (o.dayBefore && rest === 0 && set.threeDays) { eligible = addDays(o.date, 2); bumped = true; } // never three days running
    var restDates = [];
    for (var d = 1; addDays(o.date, d) < eligible; d++) restDates.push(addDays(o.date, d));
    var next = cuts.filter(function (c) { return c >= n && c < limit; })[0];
    return {
      rules: set.name, limit: limit, restDays: rest, eligible: eligible, restDates: restDates, tiers: tiers,
      overLimit: n > limit, atLimit: n >= limit, thirdDayBlocked: bumped,
      battersStartableBefore: next === undefined ? null : next, // start a batter at this count or lower and the rest tier does not change
      pitchesToLimit: Math.max(0, limit - n),
      mayCatchToday: set.catcherAfter === null ? null : n <= set.catcherAfter,
      firstPitch: set.firstPitch, threeDays: set.threeDays, notes: set.notes.slice()
    };
  }

  // Season playing time. games: [{ label, innings, rows: [{ name, bench, infield }] }], rows only for players who were there.
  // infield may be null when the coach did not record it. Shares are counted over the games a player attended.
  function seasonTotals(games) {
    var map = {}, list = [], totalF = 0, totalP = 0;
    for (var g = 0; g < games.length; g++) {
      var game = games[g], inn = game.innings, seen = {}, where = 'Game ' + (g + 1) + ': ';
      if (!Number.isInteger(inn) || inn < 1 || inn > 9) return { error: where + 'innings must be a whole number from 1 to 9.' };
      if (!game.rows || game.rows.length === 0) return { error: where + 'no players.' };
      for (var r = 0; r < game.rows.length; r++) {
        var row = game.rows[r], name = String(row.name).trim(), key = name.toLowerCase();
        if (!name) return { error: where + 'a player has no name.' };
        if (seen[key]) return { error: where + name + ' is listed twice.' };
        seen[key] = true;
        if (!Number.isInteger(row.bench) || row.bench < 0 || row.bench > inn) return { error: where + name + ': innings sat must be a whole number from 0 to ' + inn + '.' };
        var known = row.infield !== null && row.infield !== undefined;
        if (known && (!Number.isInteger(row.infield) || row.infield < 0 || row.infield > inn - row.bench)) return { error: where + name + ': infield innings must be a whole number from 0 to ' + (inn - row.bench) + ' (the innings fielded).' };
        var p = map[key];
        if (!p) { p = map[key] = { name: name, games: 0, possible: 0, fielded: 0, bench: 0, infield: 0, infieldOf: 0, lastBench: 0 }; list.push(p); }
        p.name = name; p.games++; p.possible += inn; p.fielded += inn - row.bench; p.bench += row.bench; p.lastBench = row.bench;
        if (known) { p.infield += row.infield; p.infieldOf += inn - row.bench; }
        totalF += inn - row.bench; totalP += inn;
      }
    }
    var team = totalP ? totalF / totalP : 0;
    list.forEach(function (p) { p.share = p.fielded / p.possible; p.owed = team * p.possible - p.fielded; }); // owed > 0: behind the team average by that many innings
    var low = null, high = null;
    list.forEach(function (p) { if (!low || p.share < low.share) low = p; if (!high || p.share > high.share) high = p; });
    return { players: list, games: games.length, teamShare: team, low: low, high: high };
  }

  // List order for the next game. The fielding plan benches from the top of the list, and with an uneven bench
  // the top of the list sits the extra inning. So the players who have fielded the largest share go first.
  // Players with no games yet are treated as exactly average.
  function nextOrder(totals, present) {
    present = cleanNames(present);
    var by = {};
    totals.players.forEach(function (p) { by[p.name.toLowerCase()] = p; });
    var rows = present.map(function (n, i) {
      var p = by[n.toLowerCase()];
      return { name: n, isNew: !p, share: p ? p.share : totals.teamShare, owed: p ? p.owed : 0, lastBench: p ? p.lastBench : 0, i: i };
    });
    rows.sort(function (a, b) { return (Math.abs(b.share - a.share) > 1e-9 ? b.share - a.share : 0) || a.lastBench - b.lastBench || a.i - b.i; });
    return rows;
  }

  function csvCell(v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function seasonCsv(totals) {
    var out = ['Player,Games,Innings possible,Innings fielded,Innings sat,Infield innings,Field share %'];
    totals.players.forEach(function (p) {
      out.push([csvCell(p.name), p.games, p.possible, p.fielded, p.bench, p.infieldOf ? p.infield : '', Math.round(p.share * 1000) / 10].join(','));
    });
    return out.join('\r\n') + '\r\n';
  }

  // One game of a fielding plan in the form the season totals take.
  function planToGame(plan, label) {
    return { label: label, innings: plan.innings.length, rows: plan.summary.map(function (s) { return { name: s.name, bench: s.bench, infield: s.infield }; }) };
  }

  // The abbreviations on a printed sheet, spelled out, for the positions a plan really uses.
  var POSITION_NAMES = { P: 'pitcher', C: 'catcher', '1B': 'first base', '2B': 'second base', '3B': 'third base', SS: 'shortstop', LF: 'left field', CF: 'center field', RF: 'right field', LCF: 'left-center field', RCF: 'right-center field' };
  function positionKey(positions) {
    return positions.filter(function (p, i, a) { return POSITION_NAMES[p] && a.indexOf(p) === i; }).map(function (p) { return p + ' ' + POSITION_NAMES[p]; }).join(', ');
  }

  // One inning read out by position: "P Ann, C Bo, ... Sitting: Cy, Di." A name that ends in a full stop does not get a second one.
  function inningLine(positions, inning) {
    var line = positions.map(function (pos) { return pos + ' ' + inning.field[pos]; }).join(', ');
    if (inning.bench.length) line += '. Sitting: ' + inning.bench.join(', ');
    return line.slice(-1) === '.' ? line : line + '.';
  }

  return { inningLine: inningLine, positionKey: positionKey, seasonTotals: seasonTotals, nextOrder: nextOrder, seasonCsv: seasonCsv, planToGame: planToGame, pitchRest: pitchRest, PITCH_RULES: PITCH_RULES, addDays: addDays, dayName: dayName, fieldingPlan: fieldingPlan, battingOrder: battingOrder, plateAppearances: plateAppearances, INFIELD: INFIELD };
});
