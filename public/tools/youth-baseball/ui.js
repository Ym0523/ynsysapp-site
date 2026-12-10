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
  function printButton() { var b = el('button', 'Print this', 'act'); b.type = 'button'; b.addEventListener('click', function () { window.print(); }); return b; }
  window.CoachUI = { loadSeason: loadSeason, saveSeason: saveSeason, today: today, el: el, lines: lines, loadRoster: loadRoster, saveRoster: saveRoster, fail: fail, table: table, printButton: printButton };
})();
