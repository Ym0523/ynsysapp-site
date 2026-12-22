// サービスページの締めの帯の前に「関連するコラム」を差し込む。
const { articles } = require('./column-sections.cjs');
const MAP = {
  'homepage': ['homepage-hiyou', 'google-business-profile'],
  'line-yoyaku': ['koshiki-line-yoyaku', 'line-yoyaku-hiyou'],
  'pos': ['pos-erabikata'],
  'gyomu-system': ['excel-gyomu-system'],
  'ai-katsuyo': ['ai-katsuyo-hajimekata'],
  'claude-code': ['ai-katsuyo-hajimekata'],
  'mujin': ['mujin-nyutaiten'],
};
// コラムの最後に出す「あわせて読みたいコラム」
const COL_MAP = {
  'koshiki-line-yoyaku': ['line-yoyaku-hiyou', 'google-business-profile'],
  'line-yoyaku-hiyou': ['koshiki-line-yoyaku', 'pos-erabikata'],
  'homepage-hiyou': ['google-business-profile', 'koshiki-line-yoyaku'],
  'google-business-profile': ['homepage-hiyou', 'koshiki-line-yoyaku'],
  'pos-erabikata': ['line-yoyaku-hiyou', 'mujin-nyutaiten'],
  'mujin-nyutaiten': ['pos-erabikata', 'excel-gyomu-system'],
  'excel-gyomu-system': ['ai-katsuyo-hajimekata', 'pos-erabikata'],
  'ai-katsuyo-hajimekata': ['excel-gyomu-system', 'homepage-hiyou'],
};
function colLinks(slug) {
  const list = (COL_MAP[slug] || []).map(s => articles.find(a => a.slug === s)).filter(Boolean);
  if (!list.length) return '';
  return `    <div class="col-related">
      <h2>あわせて読みたいコラム</h2>
      <ul class="col-list">
${list.map(a => `        <li><a href="/column/${a.slug}/"><b>${a.h1}</b><span>${a.description}</span></a></li>`).join('\n')}
      </ul>
    </div>`;
}
const MARK = '<!-- related-columns -->';
function section(slug) {
  const list = (MAP[slug] || []).map(s => articles.find(a => a.slug === s)).filter(Boolean);
  if (!list.length) return '';
  return `${MARK}
<section style="background:var(--bg-soft)">
  <div class="wrap col-wrap">
    <h2 class="reveal">関連するコラム</h2>
    <ul class="col-list">
${list.map(a => `      <li><a href="/column/${a.slug}/"><b>${a.h1}</b><span>${a.description}</span></a></li>`).join('\n')}
    </ul>
  </div>
</section>
${MARK}

`;
}
function inject(html, slug) {
  const sec = section(slug);
  if (!sec) return html;
  // 既に入っていれば差し替える
  html = html.replace(new RegExp(MARK + '[\\s\\S]*?' + MARK + '\\s*'), '');
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  const re = /<section>\s*<div class="wrap">\s*<div class="cta-band/g;
  let last = -1, m;
  while ((m = re.exec(html))) last = m.index;
  if (last < 0) throw new Error('cta-band not found: ' + slug);
  return html.slice(0, last) + sec.replace(/\n/g, nl) + html.slice(last);
}
module.exports = { inject, MAP, colLinks };
