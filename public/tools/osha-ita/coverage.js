// Compares a list of sites with the three industry lists of 29 CFR Part 1904. The lists go by older NAICS codes,
// so newer codes are first led back to the group they had then. No storage, no network.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./app.js')); else root.ItaCoverage = factory(root.OshaIta); })(this, function (A) {
  'use strict';
  // Appendix A to Subpart E (88 FR 47346, July 21, 2023): 300A from sites with 20 to 249 employees. Read 2026-12-16.
  var APP_A = {
    '11': 'Agriculture, Forestry, Fishing and Hunting', '22': 'Utilities', '23': 'Construction', '31': 'Manufacturing', '32': 'Manufacturing', '33': 'Manufacturing', '42': 'Wholesale Trade',
    '4413': 'Automotive Parts, Accessories, and Tire Stores', '4421': 'Furniture Stores', '4422': 'Home Furnishings Stores', '4441': 'Building Material and Supplies Dealers', '4442': 'Lawn and Garden Equipment and Supplies Stores',
    '4451': 'Grocery Stores', '4452': 'Specialty Food Stores', '4522': 'Department Stores', '4523': 'General Merchandise Stores, including Warehouse Clubs and Supercenters', '4533': 'Used Merchandise Stores', '4542': 'Vending Machine Operators', '4543': 'Direct Selling Establishments',
    '4811': 'Scheduled Air Transportation', '4841': 'General Freight Trucking', '4842': 'Specialized Freight Trucking', '4851': 'Urban Transit Systems', '4852': 'Interurban and Rural Bus Transportation', '4853': 'Taxi and Limousine Service', '4854': 'School and Employee Bus Transportation', '4855': 'Charter Bus Industry', '4859': 'Other Transit and Ground Passenger Transportation',
    '4871': 'Scenic and Sightseeing Transportation, Land', '4881': 'Support Activities for Air Transportation', '4882': 'Support Activities for Rail Transportation', '4883': 'Support Activities for Water Transportation', '4884': 'Support Activities for Road Transportation', '4889': 'Other Support Activities for Transportation',
    '4911': 'Postal Service', '4921': 'Couriers and Express Delivery Services', '4922': 'Local Messengers and Local Delivery', '4931': 'Warehousing and Storage', '5152': 'Cable and Other Subscription Programming', '5311': 'Lessors of Real Estate',
    '5321': 'Automotive Equipment Rental and Leasing', '5322': 'Consumer Goods Rental', '5323': 'General Rental Centers', '5617': 'Services to Buildings and Dwellings', '5621': 'Waste Collection', '5622': 'Waste Treatment and Disposal', '5629': 'Remediation and Other Waste Management Services',
    '6219': 'Other Ambulatory Health Care Services', '6221': 'General Medical and Surgical Hospitals', '6222': 'Psychiatric and Substance Abuse Hospitals', '6223': 'Specialty Hospitals', '6231': 'Nursing Care Facilities', '6232': 'Residential Disability, Mental Health, and Substance Abuse Facilities', '6233': 'Continuing Care Retirement Communities and Assisted Living Facilities', '6239': 'Other Residential Care Facilities', '6242': 'Community Food and Housing, and Emergency and Other Relief Services', '6243': 'Vocational Rehabilitation Services',
    '7111': 'Performing Arts Companies', '7112': 'Spectator Sports', '7121': 'Museums, Historical Sites, and Similar Institutions', '7131': 'Amusement Parks and Arcades', '7132': 'Gambling Industries', '7211': 'Traveler Accommodation', '7212': 'RV Parks and Recreational Camps', '7223': 'Special Food Services', '8113': 'Commercial and Industrial Machinery Repair and Maintenance', '8123': 'Drycleaning and Laundry Services'
  };
  // Appendix B to Subpart E (same notice): 300 and 301 data from sites with 100 or more.
  var APP_B = ('1111 1112 1113 1114 1119 1121 1122 1123 1129 1133 1141 1142 1151 1152 1153 2213 2381 3111 3113 3114 3115 3116 3117 3118 3119 3121 3161 3162 3211 3212 3219 3261 3262 3271 3272 3273 3279 3312 3314 3315 3321 3323 3324 3325 3326 3327 3328 3331 3335 3361 3362 3363 3366 3371 3372 3379 ' +
    '4231 4233 4235 4239 4244 4248 4413 4422 4441 4442 4451 4522 4523 4533 4543 4811 4841 4842 4851 4852 4853 4854 4859 4871 4881 4883 4889 4911 4921 4931 5322 5621 5622 6219 6221 6222 6223 6231 6232 6233 6239 6243 7111 7112 7131 7211 7212 7223').split(' ');
  // Appendix A to Subpart B (79 FR 56186, September 18, 2014): industries that need not keep the log.
  var EXEMPT = ('4412 4431 4461 4471 4481 4482 4483 4511 4512 4531 4532 4812 4861 4862 4869 4879 4885 5111 5112 5121 5122 5151 5172 5173 5179 5181 5182 5191 5211 5221 5222 5223 5231 5232 5239 5241 5242 5251 5259 5312 5331 5411 5412 5413 5414 5415 5416 5417 5418 5511 5611 5614 5615 5616 ' +
    '6111 6112 6113 6114 6115 6116 6117 6211 6212 6213 6214 6215 6244 7114 7115 7213 7221 7222 7224 8112 8114 8121 8122 8131 8132 8133 8134 8139').split(' ');

  // Newer code -> the group it had when the lists were written (Bureau of Labor Statistics, CES pages on NAICS 2012, 2017 and 2022).
  // '?' : the new code took in several old groups that the lists treat differently.
  var OLDER = [
    ['44911', '4421'], ['44912', '4422'], ['4492', '4431'], ['445132', '4542'], ['4521', '4522'], ['4529', '4523'], ['4551', '4522'], ['4552', '4523'], ['4561', '4461'], ['4571', '4471'], ['4572', '4543'],
    ['4581', '4481'], ['4582', '4482'], ['4583', '4483'], ['4591', '4511'], ['4592', '4512'], ['4593', '4531'], ['4594', '4532'], ['4595', '4533'], ['4599', '4539'],
    ['5131', '5111'], ['5132', '5112'], ['5161', '5151'], ['5162', '?'], ['5192', '5191'],
    ['51711', '5171'], ['517111', '5171'], ['517112', '5172'], ['517311', '5171'], ['517312', '5172'], ['517210', '5172'], ['517911', '5173'], ['517919', '5179'], ['517121', '5173'], ['517122', '?'], ['517410', '5174'], ['517810', '5179'], ['5171', '?'], ['5173', '?'],
    ['7225', '7221']
  ];
  function older(code) {
    var best = null; OLDER.forEach(function (o) { if (code.indexOf(o[0]) === 0 && (!best || o[0].length > best[0].length)) best = o; });
    // A code cut off before the digit that decides: 4491 alone can be furniture (4421) or home furnishings (4422).
    if (!best && OLDER.some(function (o) { return o[0].indexOf(code) === 0 && o[0] !== code && o[0].length === 5; })) return '?';
    return best ? best[1] : code.slice(0, 4);
  }
  var CHANGED = /^(449|45[5-9])/;
  function inA(g) { return APP_A[g] ? g : APP_A[g.slice(0, 2)] ? g.slice(0, 2) : ''; }

  // band: 0 under 20, 1 for 20-99, 2 for 100-249, 3 for 250 and more
  // -> {file: 'none'|'300A'|'both'|'check', log: 'yes'|'exempt'|'check', why, notes}
  function judge(code, band, state) {
    var g = older(code), open = g === '?', a = open ? '' : inA(g), b = !open && APP_B.indexOf(g) >= 0, x = !open && EXEMPT.indexOf(g) >= 0, notes = [], r = { group: open ? '' : g, notes: notes, log: open ? 'check' : x ? 'exempt' : 'yes' };
    var as = open ? '' : g !== code.slice(0, 4) ? code + ' counted as the older group ' + g : 'group ' + g;
    if (band === 0) { r.file = 'none'; r.why = 'Fewer than 20 employees at the site.'; }
    else if (code.slice(0, 2) === '92') { r.file = r.log = 'check'; r.why = 'A government code. The lists are for industries, and for government employers the state decides; ask the State Plan.'; }
    else if (open) {
      // Neither the old telecom groups nor 5151, 5152 and 5191 are in Appendix B, and telecom is not in Appendix A either.
      if (band < 3 && code.slice(0, 3) === '517') { r.file = 'none'; r.why = 'Telecommunications is not in Appendix A or B.'; }
      else { r.file = 'check'; r.why = 'Code ' + code + ' covers older groups that the lists treat differently. Look up what the site was under NAICS 2012 or 2017.'; }
    }
    else if (x) { r.file = 'none'; r.why = 'In the list of partially exempt industries (' + as + ').'; }
    else if (b && band >= 2) { r.file = 'both'; r.why = '100 or more employees, in Appendix B (' + as + ').'; }
    else if (band === 3) { r.file = '300A'; r.why = '250 or more employees, not in the exempt list (' + as + ')' + (b ? '.' : ', not in Appendix B.'); }
    else if (a) { r.file = '300A'; r.why = '20 to 249 employees, in Appendix A (' + (a.length === 2 ? as + ', under ' + ({ '31': '31-33', '32': '31-33', '33': '31-33' }[a] || a) : as) + ' ' + APP_A[a] + ')' + (band === 2 ? ', not in Appendix B.' : b ? '; in Appendix B too, which starts at 100 employees.' : '.'); }
    else { r.file = 'none'; r.why = '20 to 249 employees, not in Appendix A (' + as + ').'; }
    if (band && CHANGED.test(code)) notes.push('If this site sells mainly online, by mail order or door to door, its older group was 4541 or 4543, and the answer can change.');
    if (/^722[12]$/.test(g) && code.slice(0, 4) === '7225') notes.push('The exempt list names the older restaurant groups 7221 and 7222, which became 7225. That they stay exempt is our reading.');
    if (g === '5171') notes.push('The exempt list names wireless carriers and resellers, not wired carriers.');
    if (state === 'MN' && (r.file !== 'both')) notes.push('Minnesota asks more private sites for data than the federal lists do. Ask Minnesota OSHA.');
    return r;
  }

  function band(n) { return n < 20 ? 0 : n < 100 ? 1 : n < 250 ? 2 : 3; }
  var BAND = ['under 20', '20 to 99', '100 to 249', '250 or more'], SIZE = { 1: 0, 21: 1, 22: 2, 3: 3 };
  // A pasted list -> one answer for each site. Rows without a usable code or size are answered with what is missing.
  function run(text, map) {
    if (!String(text || '').trim()) return { error: 'Paste the list of sites or add one first.' };
    var t = A.readSheet(text, A.EST_FIELDS); if (t.error) return { error: 'The list could not be read: ' + t.error };
    var m = map || t.map;
    if (m.naics_code === undefined) return { error: 'No column with the NAICS code was found. Name it "NAICS".', sheet: t };
    if (m.peak === undefined && m.size === undefined) return { error: 'No column with the most employees at any point in the year was found. Name it "Peak employees".' + (m.annual_average_employees !== undefined ? ' The average is not enough: the rule goes by the highest number.' : ''), sheet: t };
    if (!t.rows.length) return { error: 'There is a heading row and no site under it.', sheet: t };
    var rows = t.rows.map(function (row, i) {
      function get(k) { return m[k] === undefined ? '' : String(row.cells[m[k]] || '').trim(); }
      var s = { name: get('establishment_name') || 'Row ' + row.line, cells: row.cells, naics: get('naics_code').replace(/[\s\-]/g, '').replace(/\.0+$/, ''), state: '', peak: get('peak'), problems: [] }, p = A.toInt(s.peak), z = get('size'), st = A.toState(get('state'));
      s.state = st.err ? '' : st.v;
      if (!/^\d{4,6}$/.test(s.naics)) s.problems.push(s.naics ? 'NAICS code "' + s.naics + '" should have six digits' : 'NAICS code is empty');
      else if (!/^(1[1]|2[123]|3[123]|4[24589]|5[1-6]|6[12]|7[12]|81|92)/.test(s.naics)) s.problems.push('no NAICS sector starts with ' + s.naics.slice(0, 2));
      if (s.peak !== '') { if (p.err) s.problems.push('most employees: ' + p.err); else s.band = band(p.v); }
      else if (SIZE[z] !== undefined) s.band = SIZE[z];
      else s.problems.push(z ? 'size code "' + z + '" is not one of 1, 21, 22 and 3' : 'most employees is empty');
      if (s.problems.length) { s.file = s.log = 'check'; s.why = s.problems.join('; ') + '.'; s.why = s.why.charAt(0).toUpperCase() + s.why.slice(1); s.notes = []; s.bad = true; }
      else { var j = judge(s.naics, s.band, s.state); s.file = j.file; s.log = j.log; s.why = j.why; s.notes = j.notes; s.group = j.group; }
      s.size = s.band === undefined ? '' : BAND[s.band]; return s;
    });
    function n(f) { return rows.filter(function (s) { return s.file === f; }).length; }
    return { sheet: t, rows: rows, both: n('both'), only: n('300A'), none: n('none'), check: n('check') };
  }
  var FILE = { both: '300A, 300 and 301', '300A': '300A', none: 'No routine filing', check: 'Look up by hand' }, LOG = { yes: 'Yes', exempt: 'Partly exempt', check: 'Look up by hand' };
  // toFile: only the sites that file, so that the list goes straight into the page that builds the upload.
  function listCsv(r, toFile) {
    var own = r.sheet.head.map(function (h, i) { return [h, i]; }).filter(function (h) { return h[0] && !/^(send|submit|include)(300301|case)/.test(h[0].toLowerCase().replace(/[^a-z0-9]/g, '')); });
    var add = toFile ? ['Send cases'] : ['To file', 'Keeps the log', 'Why', 'Note'], head = own.map(function (h) { return h[0]; }).concat(add);
    var rows = r.rows.filter(function (s) { return !toFile || s.file === 'both' || s.file === '300A'; }).map(function (s) {
      return own.map(function (h) { return s.cells[h[1]] || ''; }).concat(toFile ? [s.file === 'both' ? 'yes' : 'no'] : [FILE[s.file], LOG[s.log], s.why, s.notes.join(' ')]);
    });
    function q(v) { return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [head].concat(rows).map(function (x) { return x.map(function (v) { return q(String(v)); }).join(','); }).join('\r\n') + '\r\n';
  }
  var SAMPLE = [['Establishment', 'State', 'NAICS', 'Peak employees'], ['Dayton Plant', 'OH', '332119', '142'], ['Newark Warehouse', 'NJ', '493110', '64'], ['Dayton Office', 'OH', '551114', '23'], ['Columbus Discount Store', 'OH', '455219', '118'], ['Reno Thrift Store', 'NV', '459510', '31'], ['Tulsa Electrical Crew', 'OK', '238210', '120'], ['Tampa Restaurant', 'FL', '722511', '45'], ['Akron Parts Counter', 'OH', '441330', '12']].map(function (r) { return r.join('\t'); }).join('\n') + '\n';
  return { APP_A: APP_A, APP_B: APP_B, EXEMPT: EXEMPT, OLDER: OLDER, older: older, inA: inA, judge: judge, band: band, run: run, listCsv: listCsv, FILE: FILE, LOG: LOG, SAMPLE: SAMPLE };
});
