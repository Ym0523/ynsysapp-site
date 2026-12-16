// Page helpers for the OSHA file tools. Nothing here stores or sends anything: closing the page forgets all of it.
(function () {
  'use strict';
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function button(text, fn) { var b = el('button', text, 'act'); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function list(tag, items) { var l = el(tag); items.forEach(function (t) { l.appendChild(el('li', t)); }); return l; }
  function table(caption, head, rows) {
    var wrap = el('div', undefined, 'scroll'), t = el('table', undefined, 'grid'), tr = el('tr'), tb = el('tbody');
    wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', caption);
    t.appendChild(el('caption', caption));
    head.forEach(function (h) { var c = el('th', h); c.scope = 'col'; tr.appendChild(c); });
    add(t, add(el('thead'), tr));
    rows.forEach(function (r) { var row = el('tr'); r.forEach(function (c, i) { var cell = el(i ? 'td' : 'th', String(c)); if (!i) cell.scope = 'row'; row.appendChild(cell); }); tb.appendChild(row); });
    add(t, tb); return add(wrap, t);
  }
  function download(name, text) {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 10000);
  }
  // Reads the chosen files in the browser, on this device only. fn(error text or '', [{file, sheets}]); a text file becomes one sheet and keeps its text.
  function files(input, fn) {
    input.addEventListener('change', function () {
      var list = Array.prototype.slice.call(input.files || []); if (!list.length) return;
      Promise.all(list.map(function (f) {
        return f.arrayBuffer().then(function (buf) {
          var b = new Uint8Array(buf.slice(0, 2));
          if ((b[0] === 0x50 && b[1] === 0x4B) || (b[0] === 0xD0 && b[1] === 0xCF)) return window.ItaXlsx.read(buf).then(function (sheets) { return { file: f.name, sheets: sheets, book: true }; });
          var text = new TextDecoder().decode(buf);
          return { file: f.name, text: text, sheets: [{ name: f.name.replace(/\.[^.]+$/, ''), hidden: false, hiddenRows: 0, rows: window.OshaIta.parse(text).rows }] };
        }).catch(function (e) { throw new Error(f.name + ': ' + e.message); });
      })).then(function (books) { fn('', books); }, function (e) { fn(e.message, []); }).then(function () { input.value = ''; });
    });
  }
  // Errors, then things to look at, then what was put right (grouped, because it repeats on every row).
  function messages(box, msgs, fixedTitle) {
    function part(level) { return msgs.filter(function (m) { return m.level === level; }); }
    function lines(ms) {
      var ul = el('ul', undefined, 'msgs');
      ms.slice(0, 200).forEach(function (m) { ul.appendChild(add(el('li'), el('strong', m.where + ': '), document.createTextNode(m.text))); });
      if (ms.length > 200) ul.appendChild(el('li', 'and ' + (ms.length - 200) + ' more; put these right first'));
      return ul;
    }
    var err = part('error'), warn = part('warn'), fixed = part('fixed'), groups = {}, order = [];
    if (err.length) add(box, el('h3', 'Put right first (' + err.length + ')'), lines(err));
    if (warn.length) add(box, el('h3', 'Worth a look (' + warn.length + ')'), lines(warn));
    if (fixed.length) {
      fixed.forEach(function (m) { if (!groups[m.text]) { groups[m.text] = []; order.push(m.text); } if (groups[m.text].indexOf(m.where) < 0) groups[m.text].push(m.where); });
      var d = el('details'), ul = el('ul', undefined, 'msgs');
      order.forEach(function (t) { var g = groups[t]; ul.appendChild(el('li', t + ' (' + g.slice(0, 3).join('; ') + (g.length > 3 ? '; and ' + (g.length - 3) + ' more' : '') + ')')); });
      add(box, add(d, el('summary', fixedTitle + ' (' + order.length + ' kinds)'), ul));
    }
  }
  // Which column is which. kept remembers the visitor's choices for as long as the headings stay the same.
  function columnMap(kept, text, fields) {
    var s = String(text || '').trim() ? window.OshaIta.readSheet(text, fields) : null; if (!s || s.error) { kept.sig = null; return undefined; }
    var sig = s.head.join('\t'); if (kept.sig !== sig) { kept.sig = sig; kept.head = s.head; kept.map = s.map; }
    return kept.map;
  }
  function drawColumns(box, title, prefix, kept, fields, names, fn) {
    if (title) box.appendChild(el('h3', title));
    var g = el('div', undefined, 'row'), sels = {};
    fields.forEach(function (f) {
      var id = prefix + f[0], l = el('label', f[1]), sel = el('select'), none = el('option', '(not in the sheet)'); l.htmlFor = id; sel.id = id; none.value = ''; sel.appendChild(none); sels[f[0]] = sel;
      kept.head.forEach(function (h, i) { if (!h) return; var own = names.filter(function (n) { return n[0] === h; })[0], t = own ? own[1] : h, op = el('option', t.length > 60 ? t.slice(0, 57) + '...' : t); op.value = i; sel.appendChild(op); });
      sel.value = kept.map[f[0]] === undefined ? '' : String(kept.map[f[0]]);
      sel.addEventListener('change', function () {
        if (sel.value === '') delete kept.map[f[0]]; else {
          kept.map[f[0]] = +sel.value;
          // One column, one meaning: it is taken from the line that had it. Only the site may also be something else, such as the place.
          if (f[0] !== 'establishment_name') Object.keys(kept.map).forEach(function (k) { if (k !== f[0] && k !== 'establishment_name' && kept.map[k] === +sel.value) { delete kept.map[k]; if (sels[k]) sels[k].value = ''; } });
        }
        fn();
      });
      l.appendChild(sel); g.appendChild(l);
    });
    box.appendChild(g);
  }
  function fail(out, text) { out.className = 'result error'; out.replaceChildren(el('p', text)); }
  // The year whose records are due: last year, except in December, when people get this year's ready.
  function dueYear() { var d = new Date(); return d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1; }
  // Enter in a form with a single field submits it, which reloads the page and throws away what was typed.
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  // One page for each site. The sheets exist only while printing; Ctrl+P prints the result as before.
  // record: a last page for the office, where who signed and when it was posted is written down.
  function printPosting(sheets, record) {
    var box = document.getElementById('post'), T = window.OshaIta.POST_TEXT; box.replaceChildren();
    function facts(rows) { var t = el('table', undefined, 'facts'); rows.forEach(function (r) { var tr = el('tr'), h = el('th', r[0]); h.scope = 'row'; tr.appendChild(h); tr.appendChild(el('td', r[1])); t.appendChild(tr); }); return t; }
    function counts(rows) { var t = el('table', undefined, 'counts'); rows.forEach(function (r) { var tr = el('tr'), h = el('th', r[1]); h.scope = 'row'; tr.appendChild(el('td', '(' + r[0] + ')')); tr.appendChild(h); tr.appendChild(el('td', r[2], 'num')); t.appendChild(tr); }); return t; }
    function pair(a, b) { return add(el('div', undefined, 'pair'), a, b); }
    sheets.forEach(function (s) {
      var p = el('section', undefined, s.site.reduce(function (n, f) { return n + f[1].length; }, 0) > 220 ? 'sheet tight' : 'sheet'), sign = el('div', undefined, 'sign');
      add(p, el('p', 'Calendar year ' + s.year, 'yr'), el('h1', 'Summary of Work-Related Injuries and Illnesses'), el('p', 'Equivalent of OSHA Form 300A (29 CFR 1904.29(b)(4) and 1904.32)', 'sub'), el('p', T.all),
        el('h2', 'Establishment'), facts(s.site), el('h2', 'Employment'), pair(facts(s.staff.slice(0, 1)), facts(s.staff.slice(1))),
        pair(add(el('div'), el('h2', 'Total number of cases'), counts(s.cases)), add(el('div'), el('h2', 'Total number of days'), counts(s.days))), el('h2', 'Injury and illness types, total number of'), pair(counts(s.types.slice(0, 3)), counts(s.types.slice(3))),
        el('p', T.access, 'access'), el('h2', 'Sign here'), el('p', T.penalty, 'pen'), el('p', T.certify));
      ['Company executive', 'Title', 'Phone', 'Date'].forEach(function (t) { sign.appendChild(el('span', t)); });
      add(p, sign, el('p', 'Post this summary from ' + s.from + ' to ' + s.to + '.', 'when')); box.appendChild(p);
    });
    if (record) {
      var t = el('table', undefined, 'record'), hr = el('tr');
      ['Site', 'Signed by, title', 'Signed on', 'Posted on, place', 'Taken down on'].forEach(function (x) { var c = el('th', x); c.scope = 'col'; hr.appendChild(c); }); add(t, add(el('thead'), hr));
      var tb = el('tbody'); sheets.forEach(function (s) { var tr = el('tr'), c = el('th', s.site[0][1]); c.scope = 'row'; tr.appendChild(c); for (var i = 0; i < 4; i++) tr.appendChild(el('td')); tb.appendChild(tr); }); t.appendChild(tb);
      box.appendChild(add(el('section', undefined, 'sheet list'), el('p', 'Calendar year ' + sheets[0].year, 'yr'), el('h1', 'Posting record'), el('p', 'For the office file, not for the notice board. Post by ' + sheets[0].from + ', take down after ' + sheets[0].to + '.', 'sub'), t));
    }
    var title = document.title;
    function done() { window.removeEventListener('afterprint', done); document.body.classList.remove('posting'); box.hidden = true; document.title = title; }
    window.addEventListener('afterprint', done);
    document.title = 'OSHA 300A summary ' + sheets[0].year; box.hidden = false; document.body.classList.add('posting'); window.print();
  }
  window.ItaUI = { el: el, add: add, button: button, list: list, table: table, download: download, files: files, messages: messages, columnMap: columnMap, drawColumns: drawColumns, fail: fail, dueYear: dueYear, printPosting: printPosting };
})();
