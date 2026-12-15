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
  function fail(out, text) { out.className = 'result error'; out.replaceChildren(el('p', text)); }
  // The year whose records are due: last year, except in December, when people get this year's ready.
  function dueYear() { var d = new Date(); return d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1; }
  // Enter in a form with a single field submits it, which reloads the page and throws away what was typed.
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  window.ItaUI = { el: el, add: add, button: button, list: list, table: table, download: download, files: files, messages: messages, fail: fail, dueYear: dueYear };
})();
