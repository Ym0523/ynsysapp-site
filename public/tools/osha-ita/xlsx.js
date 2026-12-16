// Reads the cells of an Excel workbook (.xlsx, .xlsm) in the browser: unzips it, takes the text as Excel shows it
// where that matters (dates, times, leading zeros), and puts the log sheets of several sites under each other.
// No storage, no network. Tests run the same code in Node.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./app.js')); else root.ItaXlsx = factory(root.OshaIta); })(this, function (A) {
  'use strict';
  var LIMIT = 80 * 1024 * 1024; // unpacked size of one part; a log is far smaller

  // ---------- zip ----------
  function inflate(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('this browser is too old to open a workbook. Copy the cells and paste them instead.');
    var reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = [], size = 0;
    function next() {
      return reader.read().then(function (r) {
        if (r.done) { var all = new Uint8Array(size), at = 0; parts.forEach(function (p) { all.set(p, at); at += p.length; }); return all; }
        size += r.value.length; if (size > LIMIT) { reader.cancel(); throw new Error('the workbook is too large to open here. Copy the cells and paste them instead.'); }
        parts.push(r.value); return next();
      });
    }
    return next();
  }
  function unzip(buf) {
    var b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength), i, end = -1, files = Object.create(null);
    for (i = b.length - 22; i >= 0 && i > b.length - 65600; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) throw new Error('the file is damaged or not complete.');
    var n = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true), dec = new TextDecoder();
    for (i = 0; i < n; i++) {
      if (v.getUint32(at, true) !== 0x02014b50) throw new Error('the file is damaged or not complete.');
      var nl = v.getUint16(at + 28, true), name = dec.decode(b.subarray(at + 46, at + 46 + nl)).replace(/\\/g, '/').replace(/^\//, '');
      files[name.toLowerCase()] = { method: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true) };
      at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return {
      has: function (name) { return !!files[name.toLowerCase()]; },
      text: function (name) {
        var f = files[name.toLowerCase()]; if (!f) return Promise.resolve('');
        var s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = b.subarray(s, s + f.size);
        return Promise.resolve(f.method === 0 ? raw : inflate(raw)).then(function (x) { return dec.decode(x); });
      }
    };
  }

  // ---------- the little XML that is needed ----------
  function un(s) {
    return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, function (m, t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); })
      .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, function (m, e) { e = e.toLowerCase(); return e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e]; })
      .replace(/_x([0-9a-f]{4})_/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\r\n?/g, '\n');
  }
  // Calls fn(attributes, inner text) for every element called name, whatever its prefix.
  function each(xml, name, fn) {
    var re = new RegExp('<(?:[\\w.-]+:)?' + name + '((?:\\s+[\\w:.-]+\\s*=\\s*(?:"[^"]*"|\'[^\']*\'))*)\\s*(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?' + name + '\\s*>)', 'g'), m;
    while ((m = re.exec(xml))) {
      var at = {}; (m[1] || '').replace(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, function (x, k, d, s) { at[k.replace(/^.*:/, '')] = un(d === undefined ? s : d); return ''; });
      fn(at, m[2] || '');
    }
  }
  // Text of a string item: its runs, without the reading aids that East Asian files carry.
  function plain(inner) { var t = ''; each(inner.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, ''), 't', function (a, s) { t += un(s); }); return t; }

  // ---------- number formats ----------
  // Returns 'date', 'time', 'both', {pre, zeros, post} for formats such as 00000 or "2026-"000, or ''.
  function kindOf(id, code) {
    if (code === undefined) return (id >= 14 && id <= 17) || (id >= 27 && id <= 31) || id === 36 || (id >= 50 && id <= 58) ? 'date' : (id >= 18 && id <= 21) || (id >= 32 && id <= 35) || (id >= 45 && id <= 47) ? 'time' : id === 22 ? 'both' : '';
    var first = code.split(';')[0], z = first.match(/^((?:"[^"]*"|\\.|[-\/ ])*)(0+)((?:"[^"]*"|\\.|[-\/ ])*)$/);
    if (z && (z[2].length > 1 || z[1])) { var lit = function (s) { return s.replace(/"([^"]*)"|\\(.)/g, function (m, q, c) { return q === undefined ? c : q; }); }; return { pre: lit(z[1]), zeros: z[2].length, post: lit(z[3]) }; }
    var s = first.replace(/"[^"]*"|\\.|_.|\*./g, '').replace(/\[(h+|m+|s+)\]/gi, '$1').replace(/\[[^\]]*\]/g, '').replace(/General/gi, '').replace(/AM\/PM|A\/P/gi, 'h');
    var day = /[dy]/i.test(s) || /m{3}/i.test(s), time = /[hs]/i.test(s);
    return day && time ? 'both' : day ? 'date' : time ? 'time' : /^m+$/i.test(s.trim()) ? 'date' : '';
  }
  function show(v, kind, d1904) {
    var x = Number(v); if (v === '' || !isFinite(x)) return v;
    if (kind && typeof kind === 'object') return x >= 0 && x % 1 === 0 ? kind.pre + ('0'.repeat(kind.zeros) + x).slice(-Math.max(kind.zeros, String(x).length)) + kind.post : String(x);
    if (!kind || x < 0) return String(+x.toPrecision(15));
    var min = Math.round((x % 1) * 1440), day = Math.floor(x); if (min === 1440) { min = 0; day++; }
    var time = Math.floor(min / 60) + ':' + ('0' + min % 60).slice(-2);
    if (kind === 'time' || day === 0) return time; // a time typed with a date behind it counts as the time
    var t = new Date(Date.UTC(1899, 11, 30) + (day + (d1904 ? 1462 : day < 60 ? 1 : 0)) * 864e5);
    return (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + '/' + t.getUTCFullYear() + (kind === 'both' && min ? ' ' + time : '');
  }

  // ---------- the workbook ----------
  // Resolves to [{name, hidden, rows: [[text]], hiddenRows}]; rows[i] is row i + 1 of the sheet.
  function read(buf) {
    return Promise.resolve().then(function () {
      var b = new Uint8Array(buf);
      if (b[0] === 0xD0 && b[1] === 0xCF) throw new Error('this is an older Excel file (.xls) or one with a password. Open it in Excel, choose Save As, pick "Excel Workbook (*.xlsx)" without a password, and choose the new file.');
      if (b[0] !== 0x50 || b[1] !== 0x4B) throw new Error('this is not an Excel workbook.');
      var zip = unzip(buf);
      if (zip.has('xl/workbook.bin')) throw new Error('this is a binary workbook (.xlsb). Save it as "Excel Workbook (*.xlsx)" first.');
      if (!zip.has('xl/workbook.xml')) throw new Error('there is no Excel workbook in this file.');
      return Promise.all(['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml', 'xl/styles.xml'].map(zip.text)).then(function (p) {
        var rel = {}, strings = [], codes = {}, kinds = [], d1904 = false, sheets = [];
        each(p[1], 'Relationship', function (a) { rel[a.Id] = a.Target.charAt(0) === '/' ? a.Target.slice(1) : 'xl/' + a.Target.replace(/^\.\//, ''); });
        each(p[2], 'si', function (a, s) { strings.push(plain(s)); });
        each(p[3], 'numFmt', function (a) { codes[a.numFmtId] = a.formatCode; });
        each(p[3], 'cellXfs', function (a, s) { each(s, 'xf', function (x) { kinds.push(kindOf(+x.numFmtId || 0, codes[x.numFmtId])); }); });
        // Excel adds a second element of this name (x15) without the attribute, so it must not be reset there.
        each(p[0], 'workbookPr', function (a) { if (a.date1904 === '1' || a.date1904 === 'true') d1904 = true; });
        each(p[0], 'sheet', function (a) { if (/worksheets\//i.test(rel[a.id] || '')) sheets.push({ name: a.name, hidden: !!a.state && a.state !== 'visible', path: rel[a.id] }); });
        return sheets.reduce(function (done, s) {
          return done.then(function (out) { return zip.text(s.path).then(function (xml) { var r = cells(xml, strings, kinds, d1904); out.push({ name: s.name, hidden: s.hidden, rows: r.rows, hiddenRows: r.hidden }); return out; }); });
        }, Promise.resolve([]));
      });
    });
  }
  function cells(xml, strings, kinds, d1904) {
    var rows = [], hidden = 0, r = 0;
    each(xml, 'row', function (a, inner) {
      r = a.r ? +a.r : r + 1; if (r > 20000) return;
      var row = [], c = -1;
      each(inner, 'c', function (k, body) {
        if (k.r) { c = 0; k.r.replace(/[^A-Z]/gi, '').toUpperCase().split('').forEach(function (l) { c = c * 26 + l.charCodeAt(0) - 64; }); c--; } else c++;
        if (c > 400) return;
        var v = ''; each(body, 'v', function (x, s) { v = un(s); });
        if (k.t === 's') v = strings[+v] || '';
        else if (k.t === 'inlineStr') v = plain(body);
        else if (k.t === 'b') v = v === '1' || v === 'true' ? 'TRUE' : 'FALSE';
        else if (k.t === 'd') v = v.replace('T00:00:00', '');
        else if (k.t !== 'str' && k.t !== 'e') v = show(v, kinds[+k.s || 0], d1904);
        v = v.replace(/\t/g, ' ').trim(); if (v) row[c] = v;
      });
      for (var i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = '';
      if ((a.hidden === '1' || a.hidden === 'true') && row.some(Boolean)) hidden++;
      rows[r - 1] = row;
    });
    for (var i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    return { rows: rows, hidden: hidden };
  }

  // ---------- sheets into the text boxes ----------
  function tsv(rows) {
    var w = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 2);
    return rows.map(function (r) { var o = []; for (var i = 0; i < w; i++) { var c = r[i] || ''; o.push(/["\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c); } return o.join('\t'); }).join('\n') + '\n';
  }
  // Is the sheet a log (or a list of sites)? Returns what readSheet finds, or null.
  function look(sheet, fields) {
    if (!sheet.rows.length) return null;
    var s = A.readSheet(tsv(sheet.rows), fields), has = s.map || {};
    if (s.error) return null;
    if (fields === A.EST_FIELDS) return has.establishment_name !== undefined && (has.ein !== undefined || has.naics_code !== undefined || has.total_hours_worked !== undefined) ? s : null;
    return has.case_number !== undefined && (has.date_of_incident !== undefined || has.incident_description !== undefined) && Object.keys(has).length >= 4 ? s : null;
  }
  // The name written on the form itself, beside or inside "Establishment name".
  function siteOn(rows) {
    for (var r = 0; r < Math.min(rows.length, 30); r++) for (var c = 0; c < rows[r].length; c++) {
      var m = rows[r][c].match(/^(?:your\s+)?establishment(?:\s+name)?\s*(:?)\s*(.*)$/i); if (!m) continue;
      if (m[2] && (m[1] || /^(?:your\s+)?establishment\s+name/i.test(rows[r][c]))) return m[2].replace(/^_+|_+$/g, '').trim();
      for (var k = c + 1; k < rows[r].length; k++) if (rows[r][k]) return /^(city|state|street|ein|naics|year|company)\b/i.test(rows[r][k]) ? '' : rows[r][k];
      return '';
    }
    return '';
  }
  function yearOf(sheet) {
    var m = sheet.name.match(/(?:^|\D)(20\d\d)(?:\D|$)/), r, c; if (m) return +m[1];
    for (r = 0; r < Math.min(sheet.rows.length, 12); r++) for (c = 0; c < sheet.rows[r].length; c++) {
      // The form prints "Year 20" and leaves room for the two digits.
      m = sheet.rows[r][c].match(/^(?:calendar\s+)?year:?\s*20[\s_]*(\d\d)?[\s_]*$/i);
      if (m && m[1]) return 2000 + +m[1];
      if (m) { var two = sheet.rows[r].slice(c + 1).filter(Boolean)[0] || ''; return /^\d\d$/.test(two) ? 2000 + +two : 0; }
      m = sheet.rows[r][c].match(/^(?:calendar\s+)?year:?\s*(20\d\d)?$/i);
      if (m) { if (m[1]) return +m[1]; for (var k = c + 1; k < sheet.rows[r].length; k++) if (sheet.rows[r][k]) return /^(20)?\d\d$/.test(sheet.rows[r][k]) ? +sheet.rows[r][k] % 100 + 2000 : 0; }
    }
    return 0;
  }
  var GENERIC = /^((sheet|page|tab|table|log|form|osha|s|300a?|301|20\d\d|data|cases|injur(y|ies)|illness(es)?|and|of|\(?\d{1,2}\)?)[\s_\-.']*)+$/i;
  // books: [{file, sheets}] -> [{file, name, rows, site, year, cases, hiddenRows}], only sheets that hold a log
  // loose: also sheets in which only some of the columns are known by their names; the visitor is asked for the rest.
  function some(s) {
    var t = s.rows.length && !look(s, A.EST_FIELDS) && !formOf(s.rows) ? A.readSheet(tsv(s.rows), A.LOG_FIELDS) : null, has = t && !t.error ? t.map : {};
    return Object.keys(has).length >= 3 && (has.date_of_incident !== undefined || has.case_number !== undefined || has.incident_description !== undefined) && t.rows.length ? t : null;
  }
  function logs(books, loose) {
    var out = [];
    books.forEach(function (b) {
      b.sheets.forEach(function (s) {
        if (s.hidden) return;
        var t = look(s, A.LOG_FIELDS), strict = !!t; if (!t && loose) t = some(s); if (!t) return;
        out.push({ file: b.file, name: s.name, rows: s.rows, table: t, hiddenRows: s.hiddenRows, year: yearOf(s), ownSite: t.map.establishment_name !== undefined, site: siteOn(s.rows.slice(0, t.first)) || (GENERIC.test(s.name) ? '' : s.name), cases: !strict ? t.rows.length : t.rows.filter(function (r) { return r.cells[t.map.case_number] && (r.cells[t.map.date_of_incident] || r.cells[t.map.incident_description]); }).length });
      });
    });
    out.forEach(function (l) { if (!l.site) l.site = books.length > 1 ? l.file.replace(/\.[^.]+$/, '') : ''; });
    return out;
  }
  var HEAD = { col_G: '(G) Death', col_H: '(H) Days away from work', col_I: '(I) Job transfer or restriction', col_J: '(J) Other recordable cases', col_M1: '(M1) Injury', col_M2: '(M2) Skin disorder', col_M3: '(M3) Respiratory condition', col_M4: '(M4) Poisoning', col_M5: '(M5) Hearing loss', col_M6: '(M6) All other illnesses' };
  // One sheet goes in as it is, so the row numbers stay those of Excel. Several are put under each other, with the site and the source of each row.
  function join(list) {
    if (list.length === 1 && (list[0].ownSite || !list[0].site)) return tsv(list[0].rows);
    var head = ['Establishment', 'Sheet and row'], at = { establishment_name: 0, source_row: 1 }, rows = [];
    function col(key, name) { if (at[key] === undefined) { at[key] = head.length; head.push(name); } return at[key]; }
    var many = list.some(function (l) { return l.file !== list[0].file; });
    list.forEach(function (l) {
      var t = l.table, to = [];
      Object.keys(t.map).forEach(function (k) { to[t.map[k]] = col(k, HEAD[k] || k); });
      t.head.forEach(function (h, i) { if (h && to[i] === undefined) to[i] = col('x ' + h, h); });
      t.rows.forEach(function (r) {
        var o = []; r.cells.forEach(function (c, i) { if (to[i] !== undefined) o[to[i]] = c; });
        if (!o[0]) o[0] = l.site;
        o[1] = (many ? l.file + ', ' : '') + l.name + ', row ' + r.line;
        rows.push(o);
      });
    });
    return tsv([head].concat(rows));
  }
  // The sheet that looks most like a list of sites.
  function sites(sheets) {
    var best = null, n = 0;
    sheets.forEach(function (s) { var t = s.hidden ? null : look(s, A.EST_FIELDS), k = t ? Object.keys(t.map).length : 0; if (k > n) { n = k; best = s; } });
    return best;
  }
  // ---------- Form 300A: the labels stand beside, above or below the values ----------
  var EG = '\\s*(?:,?\\s*if known)?\\s*(?:\\((?:e\\.?g|i\\.?e)[^)]*\\))?\\s*';
  function lab(words) { return new RegExp('^(?:' + words + ')' + EG + '(:?)[\\s_]*(.*?)[\\s_]*$', 'i'); }
  var LABEL = {
    establishment_name: lab('(?:your\\s+)?establishment(?:\\s+name)?'), street_address: lab('street(?:\\s+address)?'), city: lab('city'), state: lab('state'), zip: lab('zip(?:\\s*code)?'),
    industry_description: lab('industry\\s+description'), naics_code: lab('(?:or\\s+)?(?:north\\s+american\\s+industr[a-z]*\\s+classification(?:\\s+system)?\\s*(?:\\(?naics\\)?)?|naics)(?:\\s+code)?'),
    annual_average_employees: lab('annual\\s+average\\s+number\\s+of\\s+employees'), total_hours_worked: lab('total\\s+hours\\s+worked(?:\\s+by\\s+all\\s+employees)?(?:\\s+last\\s+year)?'),
    total_injuries: lab('(?:\\(?\\s*m?\\s*1\\s*\\)\\s*)?injur(?:y|ies)'), total_skin_disorders: lab('(?:\\(?\\s*m?\\s*2\\s*\\)\\s*)?skin\\s+disorders?'), total_respiratory_conditions: lab('(?:\\(?\\s*m?\\s*3\\s*\\)\\s*)?respiratory\\s+conditions?'),
    total_poisonings: lab('(?:\\(?\\s*m?\\s*4\\s*\\)\\s*)?poisonings?'), total_hearing_loss: lab('(?:\\(?\\s*m?\\s*5\\s*\\)\\s*)?hearing\\s+loss(?:es)?'), total_other_illnesses: lab('(?:\\(?\\s*m?\\s*6\\s*\\)\\s*)?all\\s+other\\s+illnesses')
  };
  var OVER = { G: 'total_deaths', H: 'total_dafw_cases', I: 'total_djtr_cases', J: 'total_other_cases', K: 'total_dafw_days', L: 'total_djtr_days' };
  var PRINTED = /^(standard industrial|or$|sic\b|\(|establishment information|employment information|worksheet on|sign here|knowingly|i certify|my knowledge|company executive|title$|phone$|date$|post this|public reporting|injury and illness types|total number of|number of (cases|days)|if you don)/i;
  function count(s) { return /^\d[\d,]*(\.\d+)?$/.test(s); }
  // Words of the form itself, with nothing filled in behind them.
  function printed(s) { return PRINTED.test(s) || Object.keys(LABEL).some(function (k) { var m = s.match(LABEL[k]); return m && !m[2]; }); }
  function formOf(rows) {
    var f = {}, at = {}, r, c, n = Math.min(rows.length, 80);
    function cell(y, x) { return (rows[y] || [])[x] || ''; }
    function all(fn) { for (r = 0; r < n; r++) for (c = 0; c < rows[r].length; c++) if (rows[r][c]) fn(rows[r][c].replace(/\s+/g, ' '), r, c); }
    all(function (s, y, x) {
      var line = s.match(/^city\b[\s:_]*(.*?)[\s_]*\bstate\b[\s:_]*(.*?)[\s_]*\bzip(?: code)?\b[\s:_]*(.*?)[\s_]*$/i);
      if (line && line[1]) { ['city', 'state', 'zip'].forEach(function (k, i) { if (!at[k]) { at[k] = [y, x, line[i + 1]]; } }); return; }
      Object.keys(LABEL).forEach(function (k) {
        var m = s.match(LABEL[k]); if (!m || at[k]) return;
        // Text behind a label in the same cell counts after a colon or a line of underscores: "City Bakery" is a name, not a city.
        if (m[2] && !m[1] && !/_/.test(s) && !(k === 'establishment_name' && /^your /i.test(s)) && !(/^(total_|annual_|naics)/.test(k) && count(m[2])) && !(k === 'street_address' && /^\d/.test(m[2]))) return;
        at[k] = [y, x, m[2]];
      });
    });
    if (!at.establishment_name || !at.annual_average_employees || !at.total_hours_worked) return null;
    Object.keys(at).forEach(function (k) {
      var y = at[k][0], x = at[k][1], v = at[k][2], num = /^(total_|annual_|naics)/.test(k), i, j, end = rows[y].length;
      function digits(yy, xx) { var t = ''; while (/^\d$/.test(cell(yy, xx))) t += cell(yy, xx++); return t; } // one digit in each box
      function take(yy, xx) { var s = cell(yy, xx), d = k === 'naics_code' || k === 'zip' ? digits(yy, xx) : ''; return d.length > 1 ? d : !num || count(s) ? s : ''; }
      for (i = x + 1; i < end && !v; i++) if (cell(y, i)) { if (printed(cell(y, i))) { end = i; break; } v = take(y, i); if (!v) break; }
      // Nothing beside it: the next filled row under it, at most two rows down, unless that is the form's own text.
      if (!v && !/^total_(?!hours)/.test(k)) for (j = y + 1, end = Math.min(end, x + 12); j <= y + 2 && !v; j++) {
        for (i = x; i < end; i++) if (cell(j, i)) break;
        if (i >= end) continue;
        if (!printed(cell(j, i))) v = take(j, i);
        break;
      }
      f[k] = v || '';
    });
    // (G) to (L) are printed under the figures.
    all(function (s, y, x) {
      var m = s.match(/^\(\s*([G-L])\s*\)$/i), k = m && OVER[m[1].toUpperCase()]; if (!k || f[k]) return;
      var near = [x], lo = x - 1, hi = x + 1;
      while (lo >= 0 && lo > x - 4 && !cell(y, lo)) near.push(lo--);
      while (hi < x + 4 && !cell(y, hi)) near.push(hi++);
      for (var j = y - 1; j >= y - 3 && j >= 0; j--) for (var i = 0; i < near.length; i++) if (count(cell(j, near[i]))) { f[k] = cell(j, near[i]); return; }
    });
    return f;
  }
  // books -> [{file, name, year, f: {field: text}}], one for each filled or blank Form 300A
  function summaries(books) {
    var out = [];
    books.forEach(function (b) { b.sheets.forEach(function (s) {
      var f = s.hidden || look(s, A.EST_FIELDS) ? null : formOf(s.rows);
      if (f && (f.establishment_name || f.annual_average_employees || f.total_hours_worked)) out.push({ file: b.file, name: s.name, year: yearOf(s), f: f, ein: '', company: '', peak: '' });
    }); });
    return out;
  }
  var ASKED = ['establishment_name', 'ein', 'company_name', 'street_address', 'city', 'state', 'zip', 'naics_code', 'industry_description', 'peak', 'annual_average_employees', 'total_hours_worked'];
  // The list of sites made from the forms. EIN and company are not on the form: an empty one is taken from the site above.
  function siteList(list) {
    var ein = '', company = '';
    return tsv([ASKED.concat(A.TOTALS)].concat(list.map(function (l) {
      ein = l.ein || ein; company = l.company || company;
      return ASKED.concat(A.TOTALS).map(function (k) { return k === 'ein' ? ein : k === 'company_name' ? company : k === 'peak' ? l.peak : l.f[k] || ''; });
    })));
  }
  // The sheet that holds one of OSHA's two files.
  function ready(sheets) {
    return sheets.filter(function (s) { var h = (s.rows[0] || []).map(function (c) { return c.toLowerCase(); }); return !s.hidden && [A.SUMMARY, A.CASES].some(function (w) { return h.indexOf('establishment_name') >= 0 && h.filter(function (c) { return w.indexOf(c) >= 0; }).length >= 3; }); })[0] || null;
  }
  return { read: read, tsv: tsv, logs: logs, join: join, sites: sites, summaries: summaries, siteList: siteList, ready: ready, siteOn: siteOn, yearOf: yearOf, kindOf: kindOf, show: show };
});
