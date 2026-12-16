// Turns an establishment sheet and an OSHA 300 log (pasted from a spreadsheet) into the two CSV files that
// OSHA's Injury Tracking Application takes, checks them, and counts days away. No storage, no network.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.OshaIta = factory(); })(this, function () {
  'use strict';

  // Header rows exactly as in OSHA's two template files (read 2026-12-15).
  var SUMMARY = ['establishment_name', 'ein', 'company_name', 'street_address', 'city', 'state', 'zip', 'naics_code', 'industry_description', 'size', 'establishment_type', 'year_filing_for', 'annual_average_employees', 'total_hours_worked', 'no_injuries_illnesses', 'total_deaths', 'total_dafw_cases', 'total_djtr_cases', 'total_other_cases', 'total_dafw_days', 'total_djtr_days', 'total_injuries', 'total_skin_disorders', 'total_respiratory_conditions', 'total_poisonings', 'total_hearing_loss', 'total_other_illnesses', 'change_reason'];
  var CASES = ['establishment_name', 'year_of_filing', 'case_number', 'job_title', 'date_of_incident', 'incident_location', 'incident_description', 'incident_outcome', 'dafw_num_away', 'djtr_num_tr', 'type_of_incident', 'date_of_birth', 'date_of_hire', 'sex', 'treatment_facility_type', 'treatment_in_patient', 'time_started_work', 'time_of_incident', 'time_unknown', 'nar_before_incident', 'nar_what_happened', 'nar_injury_illness', 'nar_object_substance', 'date_of_death'];
  var TOTALS = SUMMARY.slice(15, 27);

  function norm(s) { return String(s === undefined || s === null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  // Fields a sheet can hold. The pattern runs on the heading with everything but letters and digits taken out.
  var EST_FIELDS = [
    ['establishment_name', 'Establishment name', /^(establishment|site|facility|plant|store|branch|location|worksite)(name)?$/],
    ['ein', 'EIN', /^(ein|einnumber|fein|taxid|federaltaxid(number)?|employeridentificationnumber(ein)?)$/],
    ['company_name', 'Company name', /^(legal)?(company|employer|business)(legal)?(name)?$/],
    ['street_address', 'Street address', /^(street|address|streetaddress|address1|addressline1)$/],
    ['city', 'City', /^(city|town)$/],
    ['state', 'State', /^(state|st|stateorterritory)$/],
    ['zip', 'ZIP code', /^(zip|zipcode|postalcode|zip4)$/],
    ['naics_code', 'NAICS code', /^naics/],
    ['industry_description', 'Industry description', /^(industry|industrydescription)$/],
    ['peak', 'Most employees at any one time', /^(peak|max|maximum|most|highest)/],
    ['size', 'ITA size code (1, 21, 22, 3)', /^(size|sizecode|itasize(code)?|sizecategory|establishmentsize)$/],
    ['establishment_type', 'Government entity (1 no, 2 state, 3 local)', /^(establishmenttype|type|government(entity)?)$/],
    ['year_filing_for', 'Year', /^(year|yearfilingfor|calendaryear|filingyear|yearoffiling)$/],
    ['annual_average_employees', 'Annual average employees', /^(annual)?average(annual)?(number)?(of)?employees$|^averageheadcount$/],
    ['total_hours_worked', 'Total hours worked', /^(total)?hours(worked)?(byallemployees)?$|^totalhoursworked/],
    ['send_cases', 'Send case data (yes or no)', /^(send|submit|include)(300301|case)/],
    ['no_injuries_illnesses', 'Any injuries (1 yes, 2 no)', /^noinjuriesillnesses$/]
  ].concat(TOTALS.map(function (k) { return [k, k, new RegExp('^' + norm(k) + '$')]; })).concat([['change_reason', 'Reason for a resubmission', /^(changereason|reasonforchange)$/]]);

  var LOG_FIELDS = [
    ['establishment_name', 'Establishment name', /^(establishment|site|facility|plant|store|branch|worksite)(name)?$/],
    ['year_of_filing', 'Year', /^(year|yearoffiling|filingyear)$/],
    ['source_row', 'Sheet and row', /^sheetandrow$/],
    ['case_number', 'Case number (A)', /^a?(case|incident|log)(number|no|num|id)?$/],
    ['employee_name', 'Employee name (B), never copied', /^b?(employee|worker|injuredemployee|injuredworker|injuredperson)s?(full)?(name)?$|^(full|last)?name$/],
    ['job_title', 'Job title (C)', /^c?(job|jobtitle|occupation|position)(eg.*)?$/],
    ['date_of_incident', 'Date of injury or illness (D)', /^d?dateof(injury|incident|event|onset|accident)|^(injury|incident|event|accident)date$|^date$/],
    ['incident_location', 'Where the event occurred (E)', /^e?where(the)?event|^(incident|event|accident|injury)location$|^location$|^whereitoccurred$|^department$/],
    ['incident_description', 'Description of injury or illness (F)', /^f?describe(the)?injury|^(incident|injury)?description$|^descriptionof(injury|incident)/],
    ['incident_outcome', 'Outcome, in one column', /^(incident)?outcome$|^classification|^mostseriousoutcome|^caseclassification$|^casetype$/],
    ['col_G', 'Death (G)', /^death$|^fatality$/],
    ['col_H', 'Days away case (H)', /^daysawaycase$|^dafwcase$/],
    ['col_I', 'Transfer or restriction case (I)', /^(restricted|restriction|jobtransferorrestriction|transferrestriction|djtr)(case)?$/],
    ['col_J', 'Other recordable case (J)', /^otherrecordable(case)?s?$/],
    ['dafw_num_away', 'Number of days away (K)', /^(number(of)?|total)?days(awayfromwork|away)$|^dafwnumaway$|^(dafw|lost)days$|^awayfromwork$/],
    ['djtr_num_tr', 'Number of days restricted or transferred (L)', /^(number(of)?|total)?days(of|on)?(jobtransfer|restrict|transfer)|^djtrnumtr$|^(restricted|djtr)days$|^onjobtransferorrestriction$/],
    ['type_of_incident', 'Injury or illness type, in one column (M)', /^typeof(incident|injury|illness|case)|^(injury|illness|incident)type$|^injuryorillnesstype$/],
    ['col_M1', 'Injury (M1)', /^injury$/],
    ['col_M2', 'Skin disorder (M2)', /^skindisorders?$/],
    ['col_M3', 'Respiratory condition (M3)', /^respiratory(condition)?s?$/],
    ['col_M4', 'Poisoning (M4)', /^poisonings?$/],
    ['col_M5', 'Hearing loss (M5)', /^hearingloss$/],
    ['col_M6', 'All other illnesses (M6)', /^(all)?otherillness(es)?$/],
    ['date_of_birth', 'Date of birth', /^(dateofbirth|dob|birthdate)$/],
    ['date_of_hire', 'Date hired', /^(dateofhire|datehired|hiredate|doh)$/],
    ['sex', 'Sex', /^(sex|gender|maleorfemale)$/],
    ['treatment_facility_type', 'Treated in an emergency room', /^treatmentfacilitytype$|emergencyroom|^er(visit|treated)?$/],
    ['treatment_in_patient', 'Hospitalized overnight as an in-patient', /^treatmentinpatient$|inpatient|^hospitalized/],
    ['time_started_work', 'Time work began', /^time(started|employeebegan|began|employeestarted)(work)?$|^timework(began|started)$|^(shift)?start(time|ofshift)?$/],
    ['time_of_incident', 'Time of event', /^timeof(incident|event|injury|accident)$|^(incident|event|injury)time$/],
    ['time_unknown', 'Time of event unknown', /^time(of(incident|event))?unknown$/],
    ['nar_before_incident', 'What the employee was doing just before', /^narbeforeincident$|justbefore|^activitybefore|^beforeincident$/],
    ['nar_what_happened', 'What happened', /^narwhathappened$|^whathappened/],
    ['nar_injury_illness', 'What the injury or illness was', /^narinjuryillness$|^whatwastheinjury|^injuryillness$|^natureofinjury/],
    ['nar_object_substance', 'Object or substance that did the harm', /^narobjectsubstance$|^whatobject|^object(or)?(substance)?/],
    ['date_of_death', 'Date of death', /^dateofdeath$|^ifemployeedied/]
  ];
  // The letters printed on Form 300 win over the words beside them.
  var LETTER = { A: 'case_number', B: 'employee_name', C: 'job_title', D: 'date_of_incident', E: 'incident_location', F: 'incident_description', G: 'col_G', H: 'col_H', I: 'col_I', J: 'col_J', K: 'dafw_num_away', L: 'djtr_num_tr' };
  function formKey(h) {
    var s = String(h).trim(), m = s.match(/^\(\s*([A-L])\s*\)/i) || s.match(/^([A-L])$/i) || s.match(/^([A-L])[.:)]\s/i);
    if (m) return LETTER[m[1].toUpperCase()];
    m = s.match(/^\(?\s*M\s*\)?[\s-]*\(?\s*([1-6])\b/i) || s.match(/^\(\s*([1-6])\s*\)/);
    return m ? 'col_M' + m[1] : '';
  }

  // ---------- reading a pasted table ----------
  function parse(text) {
    var s = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    var first = s.slice(0, 4000), tabs = (first.match(/\t/g) || []).length, commas = (first.match(/,/g) || []).length, semis = (first.match(/;/g) || []).length;
    var d = tabs ? '\t' : semis > commas ? ';' : ',';
    var rows = [], row = [], cell = '', q = false, i = 0, c;
    for (; i < s.length; i++) {
      c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && cell === '') q = true;
      else if (c === d) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return { rows: rows.map(function (r) { return r.map(function (x) { return x.trim(); }); }), unclosed: q };
  }

  function guess(head, fields) {
    var map = {}, used = {};
    function take(key, i) { if (map[key] === undefined && !used[i]) { map[key] = i; used[i] = true; } }
    var keys = fields.map(function (f) { return f[0]; });
    head.forEach(function (h, i) { var k = String(h).trim().toLowerCase(); if (keys.indexOf(k) >= 0) take(k, i); });
    if (fields === LOG_FIELDS) head.forEach(function (h, i) { var k = formKey(h); if (k) take(k, i); });
    fields.forEach(function (f) { head.forEach(function (h, i) { if (f[2].test(norm(h))) take(f[0], i); }); });
    return map;
  }

  // Form 300 prints the letters in rows of their own: (A) to (F) above the words, (G) to (L) and (1) to (6) below them.
  function letterRow(cells) {
    var n = 0, full = 0;
    cells.forEach(function (c) { if (c) { full++; if (/^\(\s*([A-M]|[1-6])\s*\)$/i.test(c)) n++; } });
    return n >= 2 && n * 2 >= full;
  }
  // Finds the heading row (a log often has title lines above it) and returns the data rows under it.
  function readSheet(text, fields) {
    if (/^PK\u0003\u0004/.test(text || '')) return { error: 'this is an Excel workbook. Use the button that chooses a file, or copy the cells and paste them here.' };
    var p = parse(text), best = -1, score = 0, r, first, head;
    for (r = 0; r < Math.min(p.rows.length, 40); r++) {
      var n = Object.keys(guess(p.rows[r], fields)).length;
      if (n > score) { score = n; best = r; }
    }
    if (best < 0 || score < 2) return { error: 'no heading row was found. The first row of the paste should hold the column names.' };
    if (p.unclosed) return { error: 'a quotation mark is opened and never closed, so the rows cannot be told apart. Copy the cells from the spreadsheet again.' };
    head = p.rows[best].slice(); first = best + 1;
    var isLog = fields === LOG_FIELDS;
    if (isLog && !letterRow(head)) for (r = Math.max(0, best - 3); r <= Math.min(p.rows.length - 1, best + 3); r++) {
      if (r === best || !letterRow(p.rows[r])) continue;
      p.rows[r].forEach(function (c, i) { if (/^\(\s*([A-L]|[1-6])\s*\)$/i.test(c) && !formKey(head[i] || '')) head[i] = c + (head[i] ? ' ' + head[i] : ''); });
      if (r >= first) first = r + 1;
    }
    // All the letters in one row, and the words in the row under it.
    if (isLog && letterRow(head) && p.rows[first] && Object.keys(guess(p.rows[first], fields)).length >= 3) { p.rows[first].forEach(function (c, i) { head[i] = ((head[i] || '') + ' ' + c).trim(); }); first++; }
    for (r = 0; r < head.length; r++) if (head[r] === undefined) head[r] = '';
    var rows = [], title = p.rows[letterRow(p.rows[best]) ? first - 1 : best].map(norm).join('|');
    p.rows.slice(first).forEach(function (cells, i) {
      if (!cells.some(function (c) { return c !== ''; })) return;
      if (isLog && (letterRow(cells) || cells.map(norm).join('|') === title)) return; // the headings again, on the next page of the form
      rows.push({ line: first + 1 + i, cells: cells });
    });
    return { head: head, rows: rows, map: guess(head, fields), first: first };
  }

  // ---------- single values: each returns {v} with an optional note, or {err} ----------
  function pad(n) { return ('0' + n).slice(-2); }
  function ymd(y, m, d) { var t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? { y: y, m: m, d: d, n: t.getTime() / 864e5 } : null; }
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  // year: for a log whose dates carry only month and day, as Form 300 prints them
  function toDate(s, birth, year) {
    var t = String(s).trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?\s*([AP]M)?Z?$/i, ''), m, d = null, note = '';
    if (t === '') return { v: '' };
    if (year && ((m = t.match(/^(\d{1,2})\s*[\/\-]\s*(\d{1,2})$/)) || (m = t.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})$/)))) {
      d = ymd(year, /\d/.test(m[1]) ? +m[1] : MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
      if (d) note = 'the date has no year, so the year chosen above was added';
    } else if ((m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/))) { if (+m[1] > 12 && +m[2] <= 12) return { err: 'the date "' + s + '" looks like day first; OSHA wants month/day/year' }; d = ymd(+m[3], +m[1], +m[2]); }
    else if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) d = ymd(+m[1], +m[2], +m[3]);
    else if ((m = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/))) { if (birth) return { err: 'the date "' + s + '" has a two-digit year; write all four digits' }; d = ymd(2000 + +m[3], +m[1], +m[2]); }
    else if ((m = t.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/))) d = ymd(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
    else if ((m = t.match(/^(\d{1,2})[\s\-]([A-Za-z]{3})[a-z]*[\s\-](\d{4})$/))) d = ymd(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
    else if (/^\d{4,5}(\.0+)?$/.test(t) && +t > 3000 && +t < 80000) { var u = new Date(Date.UTC(1899, 11, 30) + Math.round(+t) * 864e5); d = ymd(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()); note = 'spreadsheet day number turned back into a date'; }
    if (!d) return { err: '"' + s + '" is not a date that can be read; use month/day/year' };
    var v = pad(d.m) + '/' + pad(d.d) + '/' + d.y;
    if (!note && v !== t && d.m + '/' + d.d + '/' + d.y !== t) note = 'date rewritten as month/day/year';
    return { v: v, n: d.n, y: d.y, note: note };
  }
  function toTime(s) {
    var t = String(s).trim(), m, h, mi;
    if (t === '') return { v: '' };
    if (/^(unknown|unk|n\/?a|none|not known|\?)$/i.test(t)) return { v: '', unknown: true };
    if ((m = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:([ap])\.?\s*m\.?)?$/i)) || (m = t.match(/^(\d{1,2})()\s*([ap])\.?\s*m\.?$/i))) {
      h = +m[1]; mi = +(m[2] || 0);
      if (m[3]) { if (h < 1 || h > 12) return { err: '"' + s + '" is not a time of day' }; h = h % 12 + (m[3].toLowerCase() === 'p' ? 12 : 0); }
    } else if ((m = t.match(/^(\d{2})(\d{2})$/))) { h = +m[1]; mi = +m[2]; }
    else if (/^0?\.\d+$/.test(t)) { var x = Math.round(+t * 1440); h = Math.floor(x / 60); mi = x % 60; }
    else return { err: '"' + s + '" is not a time that can be read; use 17:20 or 5:20 PM' };
    if (h > 23 || mi > 59) return { err: '"' + s + '" is not a time of day' };
    var v = pad(h) + ':' + pad(mi);
    return { v: v, note: v === t || h + ':' + pad(mi) === t ? '' : 'time rewritten on the 24-hour clock' };
  }
  function toInt(s) {
    var t = String(s).trim();
    if (t === '') return { v: '' };
    var c = t.replace(/,/g, '').replace(/\.0*$/, '');
    if (!/^\d+$/.test(c)) return { err: '"' + s + '" is not a whole number' };
    return { v: +c, note: String(+c) === t ? '' : 'number written without commas or decimals' };
  }
  function toYes(s) {
    var t = norm(s);
    if (t === '') return { v: '' };
    if (/^(1|y|yes|true|x)$/.test(t)) return { v: 1, note: t === '1' ? '' : 'yes and no written as 1 and 0' };
    if (/^(0|n|no|false)$/.test(t)) return { v: 0, note: t === '0' ? '' : 'yes and no written as 1 and 0' };
    return { err: '"' + s + '" should be yes or no' };
  }
  function digits(s) { return String(s).replace(/[\s\-]/g, ''); }
  function toEin(s) {
    var t = digits(s);
    if (t === '') return { v: '' };
    if (/^\d{8}$/.test(t)) return { v: '0' + t, note: 'EIN had eight digits; the zero a spreadsheet drops was put back in front' };
    if (!/^\d{9}$/.test(t)) return { err: 'EIN "' + s + '" should have nine digits' };
    return { v: t, note: t === String(s).trim() ? '' : 'EIN written without the dash' };
  }
  function toZip(s) {
    var t = digits(s);
    if (t === '') return { v: '' };
    if (/^(\d{4}|\d{8})$/.test(t)) return { v: '0' + t, note: 'ZIP code had one digit too few; the zero a spreadsheet drops was put back in front' };
    if (/^\d{3}$/.test(t)) return { v: '00' + t, note: 'ZIP code had three digits; the two zeros a spreadsheet drops were put back in front' };
    if (!/^(\d{5}|\d{9})$/.test(t)) return { err: 'ZIP code "' + s + '" should have five or nine digits' };
    return { v: t, note: t === String(s).trim() ? '' : 'ZIP code written without the dash' };
  }
  var STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', AS: 'American Samoa', GU: 'Guam', MP: 'Northern Mariana Islands', PR: 'Puerto Rico', VI: 'Virgin Islands' };
  function toState(s) {
    var t = String(s).trim(), k;
    if (t === '') return { v: '' };
    if (STATES.hasOwnProperty(t)) return { v: t };
    if (STATES.hasOwnProperty(t.toUpperCase())) return { v: t.toUpperCase(), note: 'state written as its two-letter code' };
    for (k in STATES) if (norm(STATES[k]) === norm(t)) return { v: k, note: 'state written as its two-letter code' };
    return { err: '"' + s + '" is not a state or territory' };
  }
  function toOutcome(s) {
    var t = norm(s);
    if (t === '') return { v: '' };
    if (/^[1-4]$/.test(t)) return { v: +t };
    var v = /^g$|^death|^fatal|^died/.test(t) ? 1 : /^h$|^daysaway|^dafw|^losttime|^awayfromwork/.test(t) ? 2 : /^i$|restrict|transfer|^djtr/.test(t) ? 3 : /^j$|^other|^medicaltreatment/.test(t) ? 4 : 0;
    return v ? { v: v, note: 'outcome written as OSHA\'s code' } : { err: 'outcome "' + s + '" is not one of death, days away, transfer or restriction, other recordable' };
  }
  function toType(s) {
    var t = norm(s);
    if (t === '') return { v: '' };
    var m = t.match(/^m?([1-6])$/);
    if (m) return { v: +m[1], note: t === m[1] ? '' : 'type written as OSHA\'s code' };
    var v = /^injur/.test(t) ? 1 : /^skin/.test(t) ? 2 : /^resp/.test(t) ? 3 : /^poison/.test(t) ? 4 : /^hearing/.test(t) ? 5 : /^(all)?other/.test(t) ? 6 : 0;
    return v ? { v: v, note: 'type written as OSHA\'s code' } : { err: 'type "' + s + '" is not one of injury, skin disorder, respiratory condition, poisoning, hearing loss, other illness' };
  }
  function marked(s) { return !/^(|0|n|no|false|-|☐|○)$/i.test(String(s).trim()); }

  // OSHA's checklist: no ( ) ~ @ # $ % ^ & * ? or ... anywhere; no periods, slashes, dashes or colons in title, place and description.
  // A mark between two digits (10.5, 1/2) stays, because taking it out would change the figure.
  function clean(s, strict) {
    var t = String(s).replace(/\s*\n\s*/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
    t = t.normalize('NFKD').replace(/[̀-ͯ]/g, '');
    t = t.replace(/(\d)\s*"/g, '$1 in').replace(/"/g, '').replace(/\.{2,}/g, ' ').replace(/\s*&\s*/g, ' and ').replace(/\s*%/g, ' percent').replace(/\s*@\s*/g, ' at ').replace(/#\s*(?=\d)/g, 'No ').replace(/\$\s*(\d[\d,.]*\d|\d)/g, '$1 dollars').replace(/[()~#$^*?]/g, ' ');
    if (strict) t = t.replace(/[.\-\/:]/g, function (c, i) { return /\d/.test(t[i - 1] || '') && /\d/.test(t[i + 1] || '') ? c : ' '; });
    return t.replace(/^[=+\-@\s]+/, '').replace(/\s+([,.;])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  }

  // Things in the free text that look like they identify a person. Common words that are also names are left alone.
  var PLAIN = /^(the|and|new|day|may|lane|hand|foot|long|short|green|brown|white|black|west|north|young|wood|stone|price|page|case|ball|banks|bush|field|fields|hall|hill|king|love|mills|parks|rivers|waters|woods|cook|carpenter|baker|driver|mason|miller|porter|butcher|temp|unknown|employee)$/i;
  function personal(text, name) {
    var found = [];
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) found.push('what looks like a Social Security number');
    if (/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/.test(text)) found.push('what looks like a phone number');
    if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) found.push('what looks like an e-mail address');
    if (/\bDr\.?\s+[A-Z][a-z]+/.test(text)) found.push('what looks like a doctor\'s name');
    if (name && !/privacy/i.test(name)) name.split(/[\s,.]+/).forEach(function (w) {
      if (w.length < 3 || PLAIN.test(w)) return;
      if (new RegExp('(^|[^A-Za-z])' + w.replace(/[^A-Za-z]/g, '\\$&') + '($|[^A-Za-z])', 'i').test(text)) found.push('"' + w + '" from the employee name column');
    });
    return found;
  }

  // ---------- the two files ----------
  // o: { est: text, log: text, year, estMap, logMap, caseFor: 'hundred'|'all'|'none', clean: bool, casesOnly: bool }
  function build(o) {
    var msgs = [], year = +o.year, est = [], byName = Object.create(null), cases = [], doClean = o.clean !== false;
    if (!/^\d{4}$/.test(String(o.year)) || year < 2016 || year > 2100) return { error: 'Type the calendar year the injuries happened in, with four digits.' };
    function say(level, file, where, text) { msgs.push({ level: level, file: file, where: where, text: text }); }
    function cellOf(row, map, key) { var i = map[key]; return i === undefined || i === '' || i < 0 ? '' : (row.cells[i] || ''); }
    function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    var lost = {}, hasLog = !!String(o.log || '').trim(), E = null, L = null;
    if (!o.casesOnly) {
      if (!String(o.est || '').trim()) return { error: 'Paste the list of establishments first: one row for each place of work, with the column names in the first row.' };
      E = readSheet(o.est, EST_FIELDS);
      if (E.error) return { error: 'Establishments: ' + E.error };
      if (!E.rows.length) return { error: 'Establishments: there is a heading row and nothing under it.' };
    }
    if (hasLog) {
      L = readSheet(o.log, LOG_FIELDS);
      if (L.error) return { error: 'Log: ' + L.error };
    } else if (o.casesOnly) return { error: 'Paste the file first.' };
    var em = E && (o.estMap || E.map), lm = L && (o.logMap || L.map);

    if (E) E.rows.forEach(function (row) {
      var where = 'Establishments, row ' + row.line, e = { row: row.line, given: {}, cases: [] };
      function get(k) { return cellOf(row, em, k); }
      // file 'ITA': wrong for the upload, but the figure is not on the 300A sheet that is posted
      function use(k, fn, label, need, file) {
        var raw = get(k), r = fn(raw); file = file || '300A';
        if (r.err) { say('error', file, where, cap(label) + ': ' + r.err + '.'); return ''; }
        if (r.note) say('fixed', '300A', where, r.note);
        if (r.v === '' && need) say('error', file, where, cap(label) + ' is empty.');
        return r.v;
      }
      e.name = get('establishment_name');
      if (e.name) where = 'Establishment "' + e.name + '"';
      e.where = where;
      if (!e.name) say('error', 'both', where, 'The establishment name is empty.');
      else if (e.name.length > 100) say('error', 'both', where, 'The name is ' + e.name.length + ' characters long; the limit is 100.');
      if (e.name) { if (byName[norm(e.name)]) say('error', 'both', where, 'This name is in the list twice. Every establishment needs its own name.'); else byName[norm(e.name)] = e; }
      e.ein = use('ein', toEin, 'EIN', true, 'ITA');
      e.company = get('company_name');
      if (!e.company) say('warn', '300A', where, 'No company name. OSHA asks for the legal company name either here or inside the establishment name.');
      e.street = get('street_address');
      if (!e.street) say('error', '300A', where, 'Street address is empty.');
      else if (/\bP\.?\s*O\.?\s*Box\b/i.test(e.street)) say('warn', '300A', where, 'The address is a PO box. OSHA asks for the street address of the place itself.');
      e.city = get('city');
      if (!e.city) say('error', '300A', where, 'City is empty.');
      [['company', 'company name'], ['street', 'street address'], ['city', 'city']].forEach(function (p) { if (e[p[0]].length > 100) say('error', '300A', where, 'The ' + p[1] + ' is longer than 100 characters.'); });
      e.state = use('state', toState, 'state', true);
      e.zip = use('zip', toZip, 'ZIP code', true);
      e.naics = digits(get('naics_code')).replace(/\.0+$/, '');
      if (!/^\d{6}$/.test(e.naics)) say('error', 'ITA', where, e.naics ? 'NAICS code "' + get('naics_code') + '" should have exactly six digits.' : 'NAICS code is empty.');
      else if (!/^(11|21|22|23|31|32|33|42|44|45|48|49|51|52|53|54|55|56|61|62|71|72|81|92)/.test(e.naics)) say('warn', '300A', where, 'No NAICS sector starts with ' + e.naics.slice(0, 2) + '. Look the code up again.');
      e.industry = get('industry_description');
      if (e.industry.length > 300) say('error', '300A', where, 'The industry description is longer than 300 characters.');
      var peak = use('peak', toInt, 'most employees', false, 'ITA'), size = get('size');
      if (peak !== '') {
        e.size = peak < 20 ? 1 : peak < 100 ? 21 : peak < 250 ? 22 : 3;
        if (size !== '' && +size !== e.size) say('error', 'ITA', where, 'The size code ' + size + ' does not fit ' + peak + ' employees, which is code ' + e.size + '.');
      } else if (size === '2') say('error', 'ITA', where, 'Size code 2 was retired in 2023. Use 21 for 20 to 99 employees and 22 for 100 to 249.');
      else if (/^(1|21|22|3)$/.test(size)) e.size = +size;
      else say('error', 'ITA', where, size === '' ? 'The size is empty. Give the most employees who worked there at any point in the year, or OSHA\'s size code.' : 'Size code "' + size + '" is not one of 1, 21, 22 and 3.');
      var type = get('establishment_type');
      e.type = type === '' || /^(no|n|private)$/i.test(type) ? 1 : /^[123]$/.test(type) ? +type : /^state/i.test(type) ? 2 : /^(local|city|county)/i.test(type) ? 3 : 0;
      if (!e.type) say('error', 'ITA', where, 'Government entity "' + type + '" should be 1 (not government), 2 (state) or 3 (local).');
      else if (type === '') say('fixed', '300A', where, 'establishment type filled in as 1, not a government entity');
      var ey = get('year_filing_for');
      if (ey !== '' && +ey !== year) e.doubt = true, say('error', '300A', where, 'The year in the list is ' + ey + ', and the year chosen here is ' + year + '.');
      else if (ey === '' && em.year_filing_for !== undefined) say('fixed', '300A', where, 'empty year filled in with ' + year);
      e.avg = use('annual_average_employees', toInt, 'annual average number of employees', true);
      e.hours = use('total_hours_worked', toInt, 'total hours worked', true);
      if (e.avg === 0) say('error', '300A', where, 'Average employees cannot be 0.');
      if (e.hours === 0) say('error', '300A', where, 'Hours worked cannot be 0.');
      if (e.avg && e.hours) {
        var per = e.hours / e.avg;
        if (per >= 8760) e.doubt = true, say('error', '300A', where, 'Hours divided by average employees is ' + Math.round(per) + '. It must be under 8,760, the hours in a year.');
        else if (per <= 500) say('warn', '300A', where, 'Hours divided by average employees is ' + Math.round(per) + '. OSHA\'s check expects more than 500; look at both figures again.');
      }
      var top = { 1: 19, 21: 99, 22: 249 }[e.size];
      if (e.avg && top && e.avg > top) say('warn', '300A', where, 'The average (' + e.avg + ') is above the size group, which goes by the most employees at any point and stops at ' + top + '.');
      e.send = use('send_cases', toYes, 'send case data', false, 'ITA');
      TOTALS.forEach(function (k) { var v = use(k, toInt, k, false); if (v !== '') e.given[k] = v; });
      e.flag = get('no_injuries_illnesses');
      e.reason = get('change_reason');
      if (e.reason.length > 100) say('error', 'ITA', where, 'The reason for the change is longer than 100 characters.');
      est.push(e);
    });

    if (L) {
      var seen = Object.create(null), has = function (k) { return lm[k] !== undefined && lm[k] !== '' && lm[k] >= 0; }, oneCol = has('incident_outcome'), typeCol = has('type_of_incident');
      // A column nobody can find is one problem, not one for every row.
      var ASK = ' Choose it under "Which of your columns is which".';
      if (!o.casesOnly && L.rows.length) [
        ['case', ['case_number'], 'the case number'], ['date', ['date_of_incident'], 'the date of the injury or illness'],
        ['out', ['incident_outcome', 'col_G', 'col_H', 'col_I', 'col_J'], 'the outcome: death, days away, transfer or restriction, or other (G to J, or one column)'],
        ['type', ['type_of_incident', 'col_M1', 'col_M2', 'col_M3', 'col_M4', 'col_M5', 'col_M6'], 'the kind of injury or illness (M1 to M6, or one column)']
      ].concat(est.length > 1 ? [['site', ['establishment_name'], 'the site of each case, and there are ' + est.length + ' sites in the list']] : []).forEach(function (x) {
        if (x[1].some(has)) return;
        lost[x[0]] = true; say('error', 'both', 'Log', 'No column was found for ' + x[2] + '.' + ASK);
      });
      L.rows.forEach(function (row) {
        function get(k) { return cellOf(row, lm, k); }
        var num = get('case_number'), src = get('source_row'), where = (src ? 'Log, ' + src : 'Log, row ' + row.line) + (num ? ' (case ' + num + ')' : '');
        // Lines such as "Page totals" under the log carry no case number, no date and no description.
        if (!num && !get('date_of_incident') && !get('incident_description')) { say('warn', 'both', where, 'Left out: the row has no case number, date or description. A totals line can be ignored.'); return; }
        var date = get('date_of_incident'), full = row.cells.filter(function (c, i) { return c && ['establishment_name', 'year_of_filing', 'source_row'].every(function (k) { return +lm[k] !== i || lm[k] === undefined; }); });
        if (!o.casesOnly && !date && full.some(function (c) { return /^((page|grand|sub|year|yearly)[\s-]*)?totals?\W*$/i.test(c); })) { say('warn', 'both', where, 'Left out: a totals line. The totals here are added up from the cases.'); return; }
        if (!num && !date && full.length === 1 && cases.length && cases[cases.length - 1].line === row.line - 1 && full[0] === (get('incident_description') || get('incident_location') || get('job_title'))) { say('error', 'both', where, 'It has text but no case number, date or mark. If it continues the case above, put both lines into one row.'); return; }
        if (!o.casesOnly && !date && full.length === 1) { say('warn', 'both', where, 'Left out: the row holds nothing but "' + (full[0].length > 60 ? full[0].slice(0, 57) + '...' : full[0]) + '".'); return; }
        if (!num && !date && !full.some(function (c) { return /^(x|\d+|true|yes)$/i.test(c); })) { say('error', 'both', where, 'It has text but no case number, date or mark. If it continues the case above, put both lines into one row.'); return; }
        var name = get('establishment_name'), e = null;
        if (o.casesOnly) {
          if (!name) say('error', 'cases', where, 'The establishment name is empty.');
          e = byName[name];
          if (!e) { e = byName[name] = { name: name, size: 22, cases: [], given: {}, send: 1 }; est.push(e); }
        } else if (!name) { if (est.length === 1) e = est[0]; else if (!lost.site) say('error', 'both', where, 'The log does not say which establishment this case belongs to.'); }
        else {
          e = byName[norm(name)] || null;
          if (!e) say('error', 'both', where, '"' + name + '" is not in the list of establishments.');
          else if (e.name !== name) say('fixed', 'cases', where, 'establishment name spelled as in the list, because OSHA matches it letter by letter');
        }
        var c = { line: row.line, where: where, e: e, num: num, get: get };
        function conv(r) { if (r.err) { say('error', 'both', where, cap(r.err) + '.'); return ''; } if (r.note) say('fixed', 'cases', where, r.note); return r.v; }

        // outcome: one column, or the four tick columns of Form 300
        if (oneCol) {
          c.outcome = conv(toOutcome(get('incident_outcome')));
          if (!get('incident_outcome')) say('error', 'both', where, 'The outcome is empty.');
        } else {
          var g = [1, 2, 3, 4].filter(function (i) { return marked(get('col_' + 'GHIJ'[i - 1])); });
          c.outcome = g.length === 1 ? g[0] : '';
          if (g.length > 1) say('error', 'both', where, 'More than one of columns G to J is marked. Mark only the most serious outcome.');
          else if (!g.length && !lost.out) say('error', 'both', where, 'No outcome is marked (columns G to J).');
        }
        if (typeCol) {
          c.type = conv(toType(get('type_of_incident')));
          if (!get('type_of_incident')) say('error', 'both', where, 'The injury or illness type is empty.');
        } else {
          var ms = [1, 2, 3, 4, 5, 6].filter(function (i) { return marked(get('col_M' + i)); });
          c.type = ms.length === 1 ? ms[0] : '';
          if (ms.length > 1) say('error', 'both', where, 'More than one of columns M1 to M6 is marked. Mark one.');
          else if (!ms.length && !lost.type) say('error', 'both', where, 'No injury or illness type is marked (columns M1 to M6).');
        }

        c.away = conv(toInt(get('dafw_num_away').replace(/\s*days?$/i, ''))) || 0;
        c.restr = conv(toInt(get('djtr_num_tr').replace(/\s*days?$/i, ''))) || 0;
        if (!o.casesOnly) [[2, 'dafw_num_away', 'the number of days away from work (K)'], [3, 'djtr_num_tr', 'the number of days of transfer or restriction (L)']].forEach(function (x) {
          if (c.outcome === x[0] && !has(x[1]) && !lost[x[1]]) { lost[x[1]] = true; say('error', 'both', 'Log', 'No column was found for ' + x[2] + '.' + ASK); }
        });
        if (c.outcome === 2 && !c.away && !lost.dafw_num_away) say('error', 'both', where, 'It is marked as a days-away case and the number of days away is 0 or empty.');
        if (c.outcome === 3 && !c.restr && !lost.djtr_num_tr) say('error', 'both', where, 'It is marked as a transfer or restriction case and the number of those days is 0 or empty.');
        if (c.outcome === 3 && c.away) say('error', 'both', where, 'It has ' + c.away + ' days away but is marked as transfer or restriction. A case with days away belongs in column H.');
        if (c.outcome === 4 && (c.away || c.restr)) say('error', 'both', where, 'It is marked as other recordable but has days away or restricted. Such a case belongs in column H or I.');
        if (c.outcome === 1 && (c.away || c.restr)) say('warn', 'cases', where, 'A death case carries day counts. The case file takes 0 for both; the 300A totals keep the days in your log.');
        if (c.away + c.restr > 180) say('warn', 'both', where, 'It has ' + (c.away + c.restr) + ' days. The rule lets you stop at 180 for days away and restricted days together.');
        if (c.away > 999 || c.restr > 999) say('error', 'cases', where, 'The day count is longer than the three digits OSHA takes.');

        var dt = toDate(date, false, o.casesOnly ? 0 : year);
        c.date = conv(dt); c.n = dt.n;
        if (!date) { if (!lost.date) say('error', 'both', where, 'The date of the injury or illness is empty.'); }
        else if (dt.y && dt.y !== year) say('error', 'both', where, 'The date ' + dt.v + ' is not in ' + year + '. A case stays on the log of the year it happened in.');
        if (o.casesOnly && get('year_of_filing') !== String(year)) say('error', 'cases', where, 'year_of_filing is "' + get('year_of_filing') + '" and the year chosen here is ' + year + '.');
        if (!num) { if (!lost['case']) say('error', 'both', where, 'The case number is empty.'); }
        else if (e) { var key = e.name + '\n' + num; if (seen[key]) say('error', 'both', where, 'Case number ' + num + ' is used twice at this establishment (also in row ' + seen[key] + ').'); else seen[key] = row.line; }
        cases.push(c);
        if (e) e.cases.push(c);
      });
    }

    // Days nobody can find would end up as 0 without a word.
    if (L && !o.casesOnly && cases.length) [['dafw_num_away', 'days away from work (K)'], ['djtr_num_tr', 'days of transfer or restriction (L)']].forEach(function (x) {
      if (!has(x[0]) && !lost[x[0]]) say('warn', 'both', 'Log', 'No column was found for the number of ' + x[1] + ', so they are counted as 0. If your log has one, choose it under "Which of your columns is which".');
    });

    // 300A totals
    est.forEach(function (e) {
      if (o.casesOnly) { e.includeCases = true; return; }
      var t = {}; TOTALS.forEach(function (k) { t[k] = 0; });
      e.cases.forEach(function (c) {
        if (c.outcome) t[TOTALS[c.outcome - 1]]++;
        t.total_dafw_days += c.away; t.total_djtr_days += c.restr;
        if (c.type) t[TOTALS[5 + c.type]]++;
      });
      var given = Object.keys(e.given);
      if (hasLog) given.forEach(function (k) { if (e.given[k] !== t[k]) e.doubt = true, say('error', '300A', e.where, 'Your list or 300A sheet says ' + k + ' is ' + e.given[k] + ', and the log adds up to ' + t[k] + '.'); });
      else if (given.length) {
        if (given.length < TOTALS.length) e.doubt = true, say('error', '300A', e.where, 'Some of the 300A totals are empty: ' + TOTALS.filter(function (k) { return e.given[k] === undefined; }).join(', ') + '. Write 0 where there were none.');
        given.forEach(function (k) { t[k] = e.given[k]; });
      }
      var a = t.total_deaths + t.total_dafw_cases + t.total_djtr_cases + t.total_other_cases, b = TOTALS.slice(6).reduce(function (s, k) { return s + t[k]; }, 0);
      if (!hasLog && given.length === TOTALS.length) {
        if (a !== b) e.doubt = true, say('error', '300A', e.where, 'The case totals (G to J) add up to ' + a + ' and the injury and illness types (M1 to M6) to ' + b + '. They must be equal.');
        if (t.total_dafw_days < t.total_dafw_cases) say('error', '300A', e.where, t.total_dafw_cases + ' days-away cases but only ' + t.total_dafw_days + ' days away. Each such case has at least one day.');
        if (t.total_djtr_days < t.total_djtr_cases) say('error', '300A', e.where, t.total_djtr_cases + ' transfer or restriction cases but only ' + t.total_djtr_days + ' days. Each such case has at least one day.');
        if (e.flag && e.flag !== (a ? '1' : '2')) say('error', '300A', e.where, 'no_injuries_illnesses is ' + e.flag + ' with ' + a + ' cases. 1 means there were injuries or illnesses, 2 means there were none.');
      }
      e.t = t; e.total = a; if (!hasLog && !given.length) e.doubt = true;
      if (a === 0 && !given.length && !e.cases.length) say('warn', '300A', e.where, hasLog ? 'No case in the log belongs here, so it is filed with zeros.' : 'No log and no totals were given, so it is filed with zeros.');
      e.includeCases = !hasLog ? false : e.send !== '' ? !!e.send : o.caseFor === 'all' ? true : o.caseFor === 'none' ? false : e.size === 22 || e.size === 3;
    });

    // case rows
    var caseRows = [];
    cases.forEach(function (c) {
      if (!c.e || !c.e.includeCases) return;
      var where = c.where, r = {}, get = c.get, name = get('employee_name');
      function conv(v, label, need) { if (v.err) { say('error', 'cases', where, label + ': ' + v.err + '.'); return ''; } if (v.note) say('fixed', 'cases', where, v.note); if (v.v === '' && need) say('error', 'cases', where, label + ' is empty.'); return v.v; }
      function text(k, label, max, strict, need) {
        var raw = get(k), v = doClean ? clean(raw, strict) : raw.replace(/\s*\n\s*/g, ' ');
        if (v !== raw) say('fixed', 'cases', where, 'characters that OSHA\'s checklist says to avoid replaced in the text');
        if (!v && need) say('error', 'cases', where, label + ' is empty.');
        if (max && v.length > max) say('error', 'cases', where, label + ' is ' + v.length + ' characters long; the limit is ' + max + '.');
        personal(raw, name).forEach(function (p) { say('error', 'cases', where, label + ' holds ' + p + '. OSHA asks for text that does not identify anyone; reword it in your sheet.'); });
        return v;
      }
      r.establishment_name = c.e.name; r.year_of_filing = year; r.case_number = c.num;
      if (c.num.length > 100) say('error', 'cases', where, 'The case number is longer than 100 characters.');
      r.job_title = text('job_title', 'Job title', 255, true, true);
      r.date_of_incident = c.date;
      r.incident_location = text('incident_location', 'Where it happened', 255, true, true);
      r.incident_description = text('incident_description', 'The description', 255, true, true);
      r.incident_outcome = c.outcome;
      r.dafw_num_away = c.outcome === 2 ? c.away : 0;
      r.djtr_num_tr = c.outcome === 2 || c.outcome === 3 ? c.restr : 0;
      r.type_of_incident = c.type;
      var b = toDate(get('date_of_birth'), true), h = toDate(get('date_of_hire'), true), dd = toDate(get('date_of_death'));
      r.date_of_birth = conv(b, 'Date of birth', true);
      r.date_of_hire = conv(h, 'Date hired', true);
      if (b.n !== undefined && c.n !== undefined) { var age = (c.n - b.n) / 365.25; if (age < 14 || age > 90) say('warn', 'cases', where, 'The date of birth makes the employee ' + Math.floor(age) + ' years old on the day. Check it.'); }
      if (h.n !== undefined && c.n !== undefined && h.n > c.n) say('warn', 'cases', where, 'The date hired is after the injury.');
      var sx = norm(get('sex'));
      r.sex = /^m(ale)?$/.test(sx) ? 'M' : /^f(emale)?$/.test(sx) ? 'F' : '';
      if (sx && !r.sex) say('fixed', 'cases', where, 'sex left blank, because the file takes only M, F or nothing');
      r.treatment_facility_type = conv(toYes(get('treatment_facility_type')), 'Treated in an emergency room', true);
      r.treatment_in_patient = conv(toYes(get('treatment_in_patient')), 'Hospitalized overnight', true);
      r.time_started_work = conv(toTime(get('time_started_work')), 'Time work began', false);
      var ti = toTime(get('time_of_incident')), tu = toYes(get('time_unknown'));
      r.time_of_incident = conv(ti, 'Time of event', false);
      r.time_unknown = '';
      if (!ti.err) {
        if (ti.v && tu.v === 1) say('error', 'cases', where, 'The time of the event is given and also marked as unknown.');
        if (!ti.v) { r.time_unknown = 1; if (tu.v !== 1) say('fixed', 'cases', where, 'no time of event, so the file says the time is unknown'); }
      }
      r.nar_before_incident = text('nar_before_incident', 'What the employee was doing just before', 0, false, true);
      r.nar_what_happened = text('nar_what_happened', 'What happened', 0, false, true);
      r.nar_injury_illness = text('nar_injury_illness', 'What the injury or illness was', 0, false, true);
      r.nar_object_substance = text('nar_object_substance', 'The object or substance', 0, false, false);
      r.date_of_death = conv(dd, 'Date of death', c.outcome === 1);
      if (c.outcome !== 1 && r.date_of_death) say('error', 'cases', where, 'There is a date of death but the outcome is not death.');
      if (dd.n !== undefined && c.n !== undefined && dd.n < c.n) say('error', 'cases', where, 'The date of death is before the injury.');
      caseRows.push(r);
    });

    var sumRows = o.casesOnly ? [] : est.map(function (e) {
      var r = { establishment_name: e.name, ein: e.ein, company_name: e.company, street_address: e.street, city: e.city, state: e.state, zip: e.zip, naics_code: e.naics, industry_description: e.industry, size: e.size || '', establishment_type: e.type || '', year_filing_for: year, annual_average_employees: e.avg, total_hours_worked: e.hours, no_injuries_illnesses: e.total ? 1 : 2, change_reason: e.reason };
      TOTALS.forEach(function (k) { r[k] = e.t[k]; });
      return r;
    });
    function blocked(f) { return msgs.some(function (m) { return m.level === 'error' && (m.file === f || m.file === 'both' || (f === 'ITA' && m.file === '300A')); }); }
    var left = L ? L.head.filter(function (h, i) { return h && i !== lm.source_row && (i === lm.employee_name || !Object.keys(lm).some(function (k) { return +lm[k] === i && lm[k] !== ''; })); }) : [];
    return {
      establishments: est, rates: o.casesOnly || msgs.some(function (m) { return m.level === 'error' && m.file === 'both'; }) ? [] : rates(est), messages: msgs, summaryRows: sumRows, caseRows: caseRows, logCases: cases.length, leftOut: left,
      posting: est.length && !o.casesOnly && !blocked('300A') ? est.map(function (e) { return posting(e, year); }) : [],
      summaryCsv: sumRows.length && !blocked('ITA') ? toCsv(SUMMARY, sumRows) : '', casesCsv: caseRows.length && !blocked('cases') ? toCsv(CASES, caseRows) : '',
      errors: msgs.filter(function (m) { return m.level === 'error'; }).length
    };
  }

  function toCsv(head, rows) {
    function q(v) { v = v === undefined || v === null ? '' : String(v); return /[",\n\r]|^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [head.join(',')].concat(rows.map(function (r) { return head.map(function (k) { return q(r[k]); }).join(','); })).join('\r\n') + '\r\n';
  }

  // Looks at a finished ITA file: the heading row against OSHA's template, then the same checks as build().
  function check(text, year, doClean) {
    if (/^PK\u0003\u0004/.test(text || '')) return { error: 'This is an Excel workbook. Use the button that chooses a file, or copy the cells and paste them here.' };
    var p = parse(text), head = p.rows[0] || [];
    if (!head.some(Boolean)) return { error: 'Paste the file, or choose it, first.' };
    var low = head.map(function (h) { return h.toLowerCase(); }), isCases = low.indexOf('incident_outcome') >= 0 || low.indexOf('case_number') >= 0, want = isCases ? CASES : SUMMARY;
    if (low.filter(function (h) { return want.indexOf(h) >= 0; }).length < 3) return { error: 'The first row does not look like either of OSHA\'s two heading rows. To build the files from your own log, use the log to CSV page.' };
    var out = [], dup = {};
    function say(level, t) { out.push({ level: level, file: 'head', where: 'Heading row', text: t }); }
    want.forEach(function (k) {
      if (low.indexOf(k) >= 0) return;
      if (k === 'ein' && low.indexOf('ein_number') >= 0) say('error', 'The column ein is called ein_number here. OSHA\'s written instructions say ein_number; its template and sample file say ein, and this tool follows those.');
      else say('error', 'The column ' + k + ' is missing.');
    });
    low.forEach(function (h, i) {
      if (!h) return;
      if (dup[h]) say('error', 'The column ' + h + ' is there twice.');
      dup[h] = true;
      if (want.indexOf(h) < 0) { if (h !== 'ein_number' || isCases) say('error', 'OSHA\'s template has no column called "' + head[i] + '".'); }
      else if (head[i] !== h) say('error', '"' + head[i] + '" should be in small letters: ' + h + '.');
    });
    if (!out.length && low.join() !== want.join()) say('warn', 'The columns are not in the order of OSHA\'s template.');
    var r = build(isCases ? { log: text, year: year, casesOnly: true, clean: doClean } : { est: text, year: year, clean: doClean });
    if (r.error) return { error: r.error };
    r.kind = isCases ? '300/301 case file' : '300A summary file';
    r.head = out;
    r.rows = isCases ? r.logCases : r.summaryRows.length;
    r.csv = isCases ? r.casesCsv : r.summaryCsv;
    var a = r.csv ? parse(r.csv).rows : [], b = p.rows.filter(function (x) { return x.some(Boolean); });
    r.same = !!r.csv && JSON.stringify(a) === JSON.stringify(b);
    return r;
  }

  // ---------- days away and restricted (29 CFR 1904.7(b)(3) and (4)) ----------
  // injury 'yyyy-mm-dd', periods [{kind:'away'|'restricted', from, to}] with both days included
  function countDays(injury, periods) {
    function day(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/), d = m && ymd(+m[1], +m[2], +m[3]); return d ? d.n : null; }
    var start = day(injury), limit = 180, list = [], i, p;
    if (start === null) return { error: 'Give the day of the injury, or the day the illness began.' };
    for (i = 0; i < periods.length; i++) {
      p = periods[i]; if (!p.from && !p.to) continue;
      var a = day(p.from), b = day(p.to);
      if (a === null || b === null) return { error: 'Period ' + (i + 1) + ' needs both a first and a last day. If the person is still off, put the day you expect as the last one.' };
      if (b < a) return { error: 'Period ' + (i + 1) + ' ends before it begins.' };
      if (a < start) return { error: 'Period ' + (i + 1) + ' begins before the injury.' };
      if (b - a > 3700) return { error: 'Period ' + (i + 1) + ' is longer than ten years. Check the years.' };
      list.push({ kind: p.kind === 'restricted' ? 'restricted' : 'away', a: a, b: b, i: i + 1 });
    }
    list.sort(function (x, y) { return x.a - y.a; });
    for (i = 1; i < list.length; i++) if (list[i].a <= list[i - 1].b) return { error: 'Periods ' + Math.min(list[i - 1].i, list[i].i) + ' and ' + Math.max(list[i - 1].i, list[i].i) + ' share a day. A day counts once, as away or as restricted.' };
    function iso(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
    var sum = { away: 0, restricted: 0 }, full = 0, capDay = '', steps = [];
    list.forEach(function (x) {
      var from = x.a === start ? x.a + 1 : x.a, all = Math.max(0, x.b - from + 1), left = limit - sum.away - sum.restricted, n = Math.min(all, left);
      if (!capDay && all > 0 && all >= left) capDay = iso(from + left - 1);
      sum[x.kind] += n; full += all;
      steps.push({ kind: x.kind, from: iso(x.a), to: iso(x.b), skipped: x.a === start, all: all, counted: n, running: sum.away + sum.restricted });
    });
    return { away: sum.away, restricted: sum.restricted, full: full, capped: full > limit, capDay: capDay, steps: steps, outcome: sum.away ? 2 : sum.restricted ? 3 : 4, year: +injury.slice(0, 4) };
  }

  // Made-up data for the "try it" button.
  // What goes on the yearly summary posted at one site (29 CFR 1904.32(b)(2)), in the order of Form 300A.
  // The four statements are those of the form; an equivalent form has to carry the ones on access and on penalties.
  var POST_TEXT = {
    all: 'All establishments covered by Part 1904 must complete this Summary page, even if no work-related injuries or illnesses occurred during the year. Remember to review the Log to verify that the entries are complete and accurate before completing this summary.',
    access: 'Employees, former employees, and their representatives have the right to review the OSHA Form 300 in its entirety. They also have limited access to the OSHA Form 301 or its equivalent. See 29 CFR Part 1904.35, in OSHA\'s recordkeeping rule, for further details on the access provisions for these forms.',
    penalty: 'Knowingly falsifying this document may result in a fine.',
    certify: 'I certify that I have examined this document and that to the best of my knowledge the entries are true, accurate, and complete.'
  };
  function group(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  // Cases x 200,000 / hours worked, with two decimals. OSHA's forms package: all recordable cases = G + H + I + J, DART = H + I, days away = H.
  function rate(cases, hours) { return (Math.round(cases * 2e7 / hours) / 100).toFixed(2); }
  // One row for each site and one for all of them. Nothing at all when a figure of any site is missing or in doubt, because the last row would be wrong.
  function rates(est) {
    if (!est.length || est.some(function (e) { return e.doubt || !e.hours; })) return [];
    function line(name, hours, t) {
      var all = t[0] + t[1] + t[2] + t[3], dart = t[1] + t[2];
      return { name: name, hours: hours, cases: all, trir: rate(all, hours), dart_cases: dart, dart: rate(dart, hours), away_cases: t[1], away: rate(t[1], hours), one_more: rate(1, hours) };
    }
    var sum = [0, 0, 0, 0], hours = 0, rows = est.map(function (e) {
      var t = TOTALS.slice(0, 4).map(function (k) { return e.t[k]; });
      t.forEach(function (n, i) { sum[i] += n; }); hours += e.hours; return line(e.name, e.hours, t);
    });
    if (rows.length > 1) { rows.push(line('All sites together', hours, sum)); rows[rows.length - 1].all = true; }
    return rows;
  }
  function ratesCsv(rows, year) {
    var head = ['Site', 'Year', 'Hours worked', 'Recordable cases (G to J)', 'TRIR', 'DART cases (H and I)', 'DART rate', 'Days-away cases (H)', 'Days-away rate'];
    return toCsv(head, rows.map(function (r) { var v = [r.name, year, r.hours, r.cases, r.trir, r.dart_cases, r.dart, r.away_cases, r.away], o = {}; head.forEach(function (h, i) { o[h] = v[i]; }); return o; }));
  }
  function posting(e, year) {
    function pick(list) { return list.map(function (p) { return [p[0], p[1], group(e.t[TOTALS[p[2]]])]; }); }
    return {
      year: year, from: 'February 1, ' + (year + 1), to: 'April 30, ' + (year + 1),
      site: [['Establishment name', e.name], ['Company name', e.company], ['Street', e.street], ['City, state, ZIP', [e.city, e.state].filter(Boolean).join(', ') + ' ' + e.zip], ['Industry description', e.industry], ['NAICS code, if known', e.naics]],
      staff: [['Annual average number of employees', group(e.avg)], ['Total hours worked by all employees', group(e.hours)]],
      cases: pick([['G', 'Deaths', 0], ['H', 'Cases with days away from work', 1], ['I', 'Cases with job transfer or restriction', 2], ['J', 'Other recordable cases', 3]]),
      days: pick([['K', 'Days away from work', 4], ['L', 'Days of job transfer or restriction', 5]]),
      types: pick([['M1', 'Injuries', 6], ['M2', 'Skin disorders', 7], ['M3', 'Respiratory conditions', 8], ['M4', 'Poisonings', 9], ['M5', 'Hearing loss', 10], ['M6', 'All other illnesses', 11]])
    };
  }

  // ---------- the page that only makes the 300A to post ----------
  var POST_KEYS = ['establishment_name', 'company_name', 'street_address', 'city', 'state', 'zip', 'industry_description', 'naics_code', 'annual_average_employees', 'total_hours_worked'];
  var POST_HEAD = ['Establishment name', 'Company name', 'Street address', 'City', 'State', 'ZIP', 'Industry description', 'NAICS', 'Average employees', 'Hours worked', 'Year'];
  var TOTAL_NAMES = ['G, deaths', 'H, cases with days away', 'I, cases with transfer or restriction', 'J, other recordable cases', 'K, days away', 'L, days of transfer or restriction', 'M1, injuries', 'M2, skin disorders', 'M3, respiratory conditions', 'M4, poisonings', 'M5, hearing loss', 'M6, all other illnesses'];
  function filled(s) { return POST_KEYS.some(function (k) { return String(s[k] || '').trim() !== ''; }); }
  // sites: [{establishment_name, ..., totals}], mode: 'log', 'type' (totals typed for each site) or 'none' (nobody was hurt anywhere).
  // logMap: which column is which, when the visitor has chosen. s.form: {year, totals} of a Form 300A that was read for this site.
  // Built by the same code as the upload files; what only the upload needs is left out of the messages.
  function postOnly(sites, mode, log, year, logMap) {
    var used = [], keys = mode === 'type' ? POST_KEYS.concat(TOTALS) : POST_KEYS;
    sites.forEach(function (s, i) { if (filled(s)) used.push({ s: s, i: i }); });
    if (!used.length) return { error: 'Fill in at least one site, or choose a file with your sites.' };
    if (mode === 'log' && !String(log || '').trim()) return { error: 'There is no log yet. Choose or paste it, type the totals instead, or say that no site had a case.' };
    var r = build({ year: year, caseFor: 'none', logMap: logMap, log: mode === 'log' ? log : '', est: toCsv(keys, used.map(function (u) { var o = {}; keys.forEach(function (k) { var v = TOTALS.indexOf(k) >= 0 ? (u.s.totals || {})[k] : u.s[k]; o[k] = String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim(); }); return o; })) });
    if (r.error) return r;
    if (mode === 'log' && !r.logCases && !r.messages.some(function (m) { return m.level === 'error' && /^Log/.test(m.where); })) return { error: 'No case was found in the log. If nobody was hurt at any site, choose "No site had a recordable case".' };
    var msgs = r.messages.filter(function (m) { return (m.file === '300A' || m.file === 'both' || (m.level === 'fixed' && /spelled as in the list/.test(m.text))) && !/^establishment type|^number written/.test(m.text) && !(mode === 'none' && /filed with zeros/.test(m.text)); }).map(function (m) {
      var t = m.text.replace(/filed with zeros/, 'shown with zeros').replace(/, because OSHA matches it letter by letter/, ''), w = m.where.match(/^Establishments, row (\d+)$/);
      TOTALS.forEach(function (k, i) { t = t.replace(new RegExp('\\b' + k + '\\b', 'gi'), '(' + TOTAL_NAMES[i] + ')'); });
      return { level: m.level, where: w ? 'Site ' + (used[+w[1] - 2].i + 1) : m.where, text: t };
    });
    // Nothing typed is not the same as nobody hurt.
    var bare = mode === 'type' ? used.filter(function (u) { return TOTALS.every(function (k) { return String((u.s.totals || {})[k] === undefined ? '' : u.s.totals[k]).trim() === ''; }); }) : [];
    msgs = msgs.filter(function (m) { return mode !== 'type' || !/^No log and no totals/.test(m.text); });
    bare.forEach(function (u) { msgs.push({ level: 'error', where: u.s.establishment_name ? 'Establishment "' + String(u.s.establishment_name).trim() + '"' : 'Site ' + (u.i + 1), text: 'No totals are typed. Write 0 in each box where there were none.' }); });
    // A form already filled in for this year against the log. The sheet is made from the log, so this is something to look into, not a stop.
    var agree = 0, differ = [];
    if (mode === 'log' && !msgs.some(function (m) { return m.level === 'error' && /^Log/.test(m.where); })) used.forEach(function (u, i) {
      var f = u.s.form, n = 0, d = []; if (!f || +f.year !== +year) return;
      TOTALS.forEach(function (k, j) { var v = toInt(f.totals[k]); if (v.err || v.v === '') return; n++; if (v.v !== r.establishments[i].t[k]) d.push('(' + TOTAL_NAMES[j] + ') ' + v.v + ' on the form, ' + r.establishments[i].t[k] + ' in the log'); });
      if (d.length) differ.push({ level: 'warn', where: 'Establishment "' + r.establishments[i].name + '"', text: 'The Form 300A you chose and the log do not agree: ' + d.join('; ') + '. The sheet made here has the figures of the log. Find out which is right before anyone signs.' });
      else if (n === TOTALS.length) agree++;
    });
    msgs = differ.concat(msgs);
    var errors = msgs.filter(function (m) { return m.level === 'error'; }).length;
    return { messages: msgs, errors: errors, agree: agree, differ: differ.length, establishments: r.establishments, logCases: r.logCases, posting: errors ? [] : r.posting };
  }
  // The columns that the totals are counted from.
  var COUNTED = LOG_FIELDS.filter(function (f) { return /^(establishment_name|case_number|date_of_incident|incident_description|incident_outcome|col_[GHIJM]\d?|dafw_num_away|djtr_num_tr|type_of_incident)$/.test(f[0]); });
  function siteFile(sites, year) {
    return toCsv(POST_HEAD, sites.filter(filled).map(function (s) { var o = {}; POST_KEYS.forEach(function (k, i) { o[POST_HEAD[i]] = String(s[k] || '').trim(); }); o.Year = year; return o; }));
  }
  // A list of sites as text -> {sites, cleared}. Employees, hours and totals of another year are not taken over.
  function sitesFrom(text, year) {
    var t = readSheet(text, EST_FIELDS); if (t.error) return { error: t.error };
    if (t.map.establishment_name === undefined) return { error: 'no column with the name of the establishment was found.' };
    var cleared = 0, list = t.rows.map(function (r) {
      function get(k) { var i = t.map[k]; return i === undefined ? '' : r.cells[i] || ''; }
      var f = {}; POST_KEYS.concat(TOTALS).forEach(function (k) { f[k] = get(k); });
      var s = toSite(f, +get('year_filing_for') || 0, year, true); if (s.cleared) cleared++; return s.site;
    }).filter(function (s) { return s.establishment_name; });
    return list.length ? { sites: list, cleared: cleared } : { error: 'there is a heading row and no site under it.' };
  }
  // lenient: a list without a year is taken to be for the chosen year; a form without a year is not.
  function toSite(f, has, year, lenient) {
    var old = has ? has !== +year : !lenient, s = { totals: {} };
    POST_KEYS.forEach(function (k) { s[k] = f[k] || ''; });
    var cleared = old && !!(s.annual_average_employees || s.total_hours_worked);
    if (old) s.annual_average_employees = s.total_hours_worked = '';
    else {
      TOTALS.forEach(function (k) { if (f[k] !== undefined && f[k] !== '') s.totals[k] = f[k]; });
      // Kept apart, because the totals can be typed over.
      if (Object.keys(s.totals).length) { s.form = { year: +year, totals: {} }; for (var t in s.totals) s.form.totals[t] = s.totals[t]; }
    }
    return { site: s, cleared: cleared };
  }
  // OSHA's worksheet: all employees paid in all pay periods / number of pay periods, rounded up. A period with nobody on the payroll counts.
  function averageEmployees(text) {
    var parts = String(text || '').split(/[\s;]+|,(?!\d)|,(?=\d{1,2}(?!\d))/).filter(Boolean), sum = 0;
    if (!parts.length) return { error: 'Type the number of employees paid in each pay period.' };
    for (var i = 0; i < parts.length; i++) { if (/,/.test(parts[i])) return { error: '"' + parts[i] + '" can be one number or several. Write it without the comma, or put a space after each comma.' }; var n = toInt(parts[i]); if (n.err) return { error: n.err + '.' }; sum += n.v; }
    return { periods: parts.length, sum: sum, exact: sum / parts.length, average: Math.ceil(sum / parts.length) };
  }
  function hoursWorked(fullTime, each, overtime, others) {
    var v = [fullTime, each, overtime, others].map(function (x) { return String(x === undefined ? '' : x).trim() === '' ? 0 : +String(x).replace(/,/g, ''); });
    if (v.some(function (x) { return !(x >= 0) || !isFinite(x); })) return { error: 'Use numbers only, 0 or more.' };
    if (v[1] > 8760) return { error: 'A year has 8,760 hours. Look at the hours for one full-time employee again.' };
    var sum = v[0] * v[1] + v[2] + v[3]; return sum ? { hours: Math.ceil(sum) } : { error: 'Type the hours first.' };
  }

  function tsv(rows) { return rows.map(function (r) { return r.join('\t'); }).join('\n') + '\n'; }
  var SAMPLE = {
    year: 2026,
    est: tsv([
      ['Establishment', 'EIN', 'Company', 'Address', 'City', 'State', 'Zip', 'NAICS', 'Peak employees', 'Average employees', 'Hours worked'],
      ['Dayton Plant', '12-3456789', 'Example Metal Works Inc', '100 Example Ave', 'Dayton', 'Ohio', '45402', '332119', '142', '131', '262,400'],
      ['Newark Warehouse', '12-3456789', 'Example Metal Works Inc', '22 Sample St', 'Newark', 'NJ', '7102', '493110', '64', '58', '113,900'],
      ['Dayton Office', '12-3456789', 'Example Metal Works Inc', '102 Example Ave', 'Dayton', 'OH', '45402', '551114', '23', '21', '42,000']
    ]),
    log: tsv([
      ['Site', '(A) Case no.', '(B) Employee\'s name', '(C) Job title', '(D) Date of injury', '(E) Where the event occurred', '(F) Describe injury or illness', '(G) Death', '(H) Days away from work', '(I) Job transfer or restriction', '(J) Other recordable cases', '(K) Away from work', '(L) On job transfer or restriction', '(M1) Injury', '(M2) Skin disorder', '(M3) Respiratory condition', '(M4) Poisoning', '(M5) Hearing loss', '(M6) All other illnesses', 'Date of birth', 'Date hired', 'Sex', 'Emergency room', 'In-patient', 'Time employee began work', 'Time of event', 'What was the employee doing just before', 'What happened', 'What was the injury', 'What object or substance'],
      ['Dayton Plant', '1', 'Alex Samplename', 'Press operator', '2/9/2026', 'Press line #2', 'Cut to left hand from sheet metal edge (7 stitches)', '', 'X', '', '', '4', '6', 'X', '', '', '', '', '', '4/12/1988', '6/1/2015', 'F', 'Yes', 'No', '6:00 AM', '9:40 AM', 'Stacking cut blanks', 'A blank slid off the stack & the edge cut the left hand', 'Laceration of the left palm', 'Sheet metal blank'],
      ['Dayton Plant', '2', 'Jordan Samplename', 'Welder', '5/20/2026', 'Weld shop', 'Rash on both forearms from coolant', '', '', 'X', '', '', '12', '', 'X', '', '', '', '', '11/3/1979', '2/14/2011', 'M', 'No', 'No', '2:00 PM', '', 'Topping up coolant', 'Coolant splashed on both arms during the week', 'Contact dermatitis', 'Water based coolant'],
      ['Dayton Plant', '3', 'Robin Samplename', 'Maintenance tech', '8/31/2026', 'Mezzanine stairs', 'Sprained right ankle on stairs', '', '', '', 'X', '', '', 'X', '', '', '', '', '', '7/7/1994', '9/19/2022', 'F', 'No', 'No', '7:00 AM', '3:15 PM', 'Carrying a toolbox down the stairs', 'Missed the last step and turned the ankle', 'Sprain of the right ankle', 'Stairs'],
      ['Newark Warehouse', '1', 'Casey Samplename', 'Forklift driver', '10/5/2026', 'Dock 4', 'Lower back strain from lifting a carton', '', 'X', '', '', '9', '', 'X', '', '', '', '', '', '1/22/1990', '3/3/2024', 'M', 'No', 'No', '8:00 AM', '11:30 AM', 'Unloading a trailer by hand', 'Lifted a 60 pound carton and felt pain in the lower back', 'Strain of the lower back', 'Carton']
    ])
  };

  return { SUMMARY: SUMMARY, CASES: CASES, TOTALS: TOTALS, POST_TEXT: POST_TEXT, EST_FIELDS: EST_FIELDS, LOG_FIELDS: LOG_FIELDS, COUNTED: COUNTED, parse: parse, readSheet: readSheet, guess: guess, toDate: toDate, toTime: toTime, toInt: toInt, toYes: toYes, toEin: toEin, toZip: toZip, toState: toState, toOutcome: toOutcome, toType: toType, clean: clean, personal: personal, build: build, check: check, toCsv: toCsv, countDays: countDays, rate: rate, ratesCsv: ratesCsv, POST_KEYS: POST_KEYS, TOTAL_NAMES: TOTAL_NAMES, postOnly: postOnly, siteFile: siteFile, sitesFrom: sitesFrom, toSite: toSite, averageEmployees: averageEmployees, hoursWorked: hoursWorked, SAMPLE: SAMPLE };
});
