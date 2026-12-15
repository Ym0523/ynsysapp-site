// Shared page helpers for the lawn tools. The lawn area and the season log stay in this browser only (localStorage).
(function () {
  'use strict';
  var AREA = 'lawn-area-v1', LOG = 'lawn-log-v1', SHAPES = 'lawn-shapes-v1';
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function get(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; } }
  function set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function loadArea() { var a = Number(get(AREA, 0)); return isFinite(a) && a > 0 ? a : 0; }
  function saveArea(a) { return set(AREA, a); }
  function loadLog() { var l = get(LOG, {}); if (!l || typeof l !== 'object' || Array.isArray(l)) l = {}; if (!Array.isArray(l.apps)) l.apps = []; return l; }
  function saveLog(l) { return set(LOG, l); }
  function loadShapes() { var s = get(SHAPES, null); return Array.isArray(s) ? s : null; }
  function saveShapes(s) { return set(SHAPES, s); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fail(out, r) {
    if (!r.error) { out.className = 'result'; return false; }
    out.className = 'result error'; out.replaceChildren(el('p', r.error)); return true;
  }
  // rows: array of arrays of {t:text, c:class}; head: array of strings
  function table(head, rows) {
    var wrap = el('div', undefined, 'scroll'), t = el('table', undefined, 'grid'), th = el('thead'), tr = el('tr'), tb = el('tbody');
    head.forEach(function (h) { var c = el('th', h); c.scope = 'col'; tr.appendChild(c); });
    th.appendChild(tr); t.appendChild(th);
    rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (c, i) { var cell = el(i === 0 ? 'th' : 'td', c.t, c.c); if (i === 0) cell.scope = 'row'; row.appendChild(cell); });
      tb.appendChild(row);
    });
    t.appendChild(tb); wrap.appendChild(t); return wrap;
  }
  function list(tag, items) { var l = el(tag); items.forEach(function (t) { l.appendChild(el('li', t)); }); return l; }
  // Enter in a form with a single field submits it, which reloads the page and throws away what was typed.
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  var target = document.getElementById('out');
  if (target && target.parentNode) {
    var credit = el('p', 'Made with the free lawn tools at yodakiya.com/tools/lawn-care/', 'printonly credit');
    target.parentNode.insertBefore(credit, target.nextSibling);
  }
  // A few ruled lines to write on, shown on paper only.
  function ruled(label, n) {
    var d = el('div', undefined, 'printonly ruled'); d.appendChild(el('strong', label));
    for (var i = 0; i < n; i++) d.appendChild(el('span'));
    return d;
  }
  function button(text, fn) { var b = el('button', text, 'act'); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function printButton() { return button('Print this', function () { window.print(); }); }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function n(v) { return String(v).trim() === '' ? NaN : Number(v); }
  function commas(v) { return Math.round(v).toLocaleString('en-US'); }
  window.LawnUI = { get: get, set: set, el: el, loadArea: loadArea, saveArea: saveArea, loadLog: loadLog, saveLog: saveLog, loadShapes: loadShapes, saveShapes: saveShapes, today: today, fail: fail, table: table, list: list, ruled: ruled, button: button, printButton: printButton, download: download, n: n, commas: commas };
})();
