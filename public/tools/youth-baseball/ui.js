// Shared page helpers for the coaching tools. Roster is kept in this browser only (localStorage).
(function () {
  'use strict';
  var KEY = 'coach-roster-v1';
  var SAMPLE = 'Avery\nBlake\nCasey\nDrew\nEllis\nFinley\nGray\nHarper\nIndy\nJules\nKai';
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function lines(v) { return String(v).split(/\r?\n|,/); }
  function loadRoster(area) {
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    area.value = saved || SAMPLE;
  }
  function saveRoster(area) { try { localStorage.setItem(KEY, area.value); } catch (e) {} }
  var SEASON = 'coach-season-v1';
  function loadSeason() {
    try { var g = JSON.parse(localStorage.getItem(SEASON) || '[]'); return Array.isArray(g) ? g : []; } catch (e) { return []; }
  }
  function saveSeason(games) { try { localStorage.setItem(SEASON, JSON.stringify(games)); return true; } catch (e) { return false; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fail(out, r) {
    if (!r.error) { out.className = 'result'; return false; }
    out.className = 'result error'; out.replaceChildren(el('p', r.error)); return true;
  }
  // rows: array of arrays of {t:text, c:class}; head: array of strings
  function table(head, rows) {
    var wrap = el('div', undefined, 'scroll'), t = el('table', undefined, 'grid'), th = el('thead'), tr = el('tr'), tb = el('tbody');
    head.forEach(function (h, i) { var c = el('th', h); c.scope = 'col'; tr.appendChild(c); });
    th.appendChild(tr); t.appendChild(th);
    rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (c, i) { var cell = el(i === 0 ? 'th' : 'td', c.t, c.c); if (i === 0) cell.scope = 'row'; row.appendChild(cell); });
      tb.appendChild(row);
    });
    t.appendChild(tb); wrap.appendChild(t); return wrap;
  }
  // Paper: open any folded list while printing, and put one small line under the sheet saying where it was made.
  var opened = [];
  window.addEventListener('beforeprint', function () {
    opened = [].slice.call(document.querySelectorAll('.result details:not([open])'));
    opened.forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () { opened.forEach(function (d) { d.open = false; }); opened = []; });
  // Enter in a form with a single field submits it, which reloads the page and throws away what was typed.
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  var target = document.getElementById('out');
  if (target && target.parentNode) {
    var credit = el('p', 'Made with the free coach tools at yodakiya.com/tools/youth-baseball/', 'printonly credit');
    target.parentNode.insertBefore(credit, target.nextSibling);
  }
  // A few ruled lines to write on, shown on paper only.
  function ruled(label, n) {
    var d = el('div', undefined, 'printonly ruled'); d.appendChild(el('strong', label));
    for (var i = 0; i < n; i++) d.appendChild(el('span'));
    return d;
  }
  function printButton() { var b = el('button', 'Print this', 'act'); b.type = 'button'; b.addEventListener('click', function () { window.print(); }); return b; }
  window.CoachUI = { loadSeason: loadSeason, saveSeason: saveSeason, today: today, el: el, lines: lines, loadRoster: loadRoster, saveRoster: saveRoster, fail: fail, table: table, printButton: printButton, ruled: ruled };
})();
