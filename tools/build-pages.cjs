// サービスページ（/homepage/ /line-yoyaku/ /pos/ /gyomu-system/ /claude-code/ /excel-shuri/ /ai-katsuyo/ /faq/）を生成する。
// ヘッダーとフッターは public/index.html から切り出して使うので、トップを直したらこれを実行し直す。
//   node tools/build-pages.cjs
const fs = require('fs');
const path = require('path');
const LP = require('./lp-sections.cjs'); // LINE予約・レジのページに足す部分
const PUB = path.join(__dirname, '..', 'public');
const index = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const cut = (a, b) => { const i = index.indexOf(a); const j = index.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return index.slice(i, j + b.length); };
const HEADER = cut('<header>', '</header>').replace('href="#contact"', 'href="/#contact"'); // フォームはトップにしかない
const FOOTER = cut('<footer>', '</footer>');
const LINE = 'https://lin.ee/w3bAPYd';
const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 3.9 3.5 7.2 8.3 7.9.3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.5s5.8-3.4 7.9-5.8C21.4 14.4 22 12.8 22 11c0-4.4-4.5-8-10-8z"/></svg>';
const CTA = `<div class="hero-cta">
        <a class="btn btn-line" href="${LINE}" target="_blank" rel="noopener">${BUBBLE}LINEで気軽に相談する</a>
        <a class="btn btn-ghost" href="/#contact">フォームでお問い合わせ</a>
      </div>`;
const CTA_BAND = (title, sub) => `<section>
  <div class="wrap">
    <div class="cta-band reveal">
      <div><h2>${title}</h2><p>${sub}</p></div>
      ${CTA}
    </div>
  </div>
</section>`;

function page({ slug, title, description, crumb, h1, lead, body, ld = [], visual = '', tags = '', parent = null, ogType = 'website' }) {
  const url = `https://yodakiya.com/${slug}/`;
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'よだき屋', item: 'https://yodakiya.com/' },
      ...(parent ? [{ '@type': 'ListItem', position: 2, name: parent.name, item: 'https://yodakiya.com' + parent.url }] : []),
      { '@type': 'ListItem', position: parent ? 3 : 2, name: crumb, item: url } ] },
    ...ld,
  ];
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://yodakiya.com/assets/og.png">
<meta property="og:site_name" content="よだき屋">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@400;500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">${visual ? '\n<link rel="stylesheet" href="/assets/lp.css">' : ''}
</head>
<body>

${HEADER}

<main>
<section class="page-hero${visual ? ' lp-hero' : ''}">
  <div class="wrap">${visual ? '\n    <div class="lp-hero-grid">\n    <div>' : ''}
    <p class="breadcrumb"><a href="/">よだき屋</a> ／ ${parent ? `<a href="${parent.url}">${parent.name}</a> ／ ` : ''}${crumb}</p>
    <h1>${h1}</h1>
    <p class="lead">${lead}</p>
    ${tags ? tags + '\n    ' : ''}${CTA}${visual ? '\n    </div>\n    ' + visual + '\n    </div>' : ''}
  </div>
</section>

${body}
</main>

${FOOTER}

<script src="/assets/analytics.js" defer></script>
<script src="/assets/site.js" defer></script>
</body>
</html>
`;
}

const service = (name, url, desc, extra = {}) => ({ '@type': 'Service', name, url, description: desc, serviceType: name,
  provider: { '@type': 'Organization', '@id': 'https://yodakiya.com/#org', name: 'よだき屋', url: 'https://yodakiya.com/' },
  areaServed: { '@type': 'AdministrativeArea', name: '宮崎県' }, ...extra });

const pages = [];

// ===== ホームページ制作 =====
pages.push(page({
  slug: 'homepage',
  title: '宮崎のホームページ制作｜5万円から・保守月3,000円〜｜よだき屋',
  description: '宮崎県全域対応のホームページ制作。小さなお店・会社向けに、スマホで見やすいホームページを5万円からつくります。保守は月3,000円〜、契約の縛りなし、データは全部お渡しします。',
  crumb: 'ホームページ制作',
  h1: '宮崎のホームページ制作',
  lead: '小さなお店や会社のホームページを、スマホで見やすい形で5万円からつくります。宮崎県内ならどこでも、対面またはオンラインでご相談いただけます。',
  ld: [service('ホームページ制作', 'https://yodakiya.com/homepage/', '宮崎県の小さなお店・会社向けのホームページ制作と保守。', {
    offers: [
      { '@type': 'Offer', name: 'ホームページ作成', price: '50000', priceCurrency: 'JPY', description: '1ページ構成の目安。内容により変わります。' },
      { '@type': 'Offer', name: 'ホームページ保守', price: '3000', priceCurrency: 'JPY', description: '月額。' } ] })],
  body: `<section>
  <div class="wrap">
    <div class="eyebrow reveal">こんな方に</div>
    <h2 class="reveal">こんな方からご相談をいただいています</h2>
    <ul class="checks reveal">
      <li>はじめてホームページを作りたい</li>
      <li>今のホームページが古く、スマホで見にくい</li>
      <li>制作会社に払っている保守費が高い・何をしてもらっているか分からない</li>
      <li>ホームページのデータを渡してもらえない</li>
      <li>Googleマップや検索から、もっとお客様に見つけてほしい</li>
      <li>予約や問い合わせを、電話以外でも受けたい</li>
    </ul>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="eyebrow reveal">料金</div>
    <h2 class="reveal">料金の目安</h2>
    <table class="price-table reveal">
      <tr><th>ホームページ作成</th><td><b>50,000円〜</b><br>1ページ構成（お店の紹介・メニューや料金・アクセス・お問い合わせ）の目安です。ページ数や内容に合わせてお見積りします。</td></tr>
      <tr><th>保守</th><td><b>月額 3,000円〜</b><br>文章や写真の差し替え、営業時間やメニューの更新など、公開後の更新をお引き受けします。</td></tr>
      <tr><th>ドメイン・サーバー</th><td>実費（お客様名義で取得できます）</td></tr>
    </table>
    <p class="note">※ 契約期間の縛りはありません。保守をやめるときも、サイトのデータは全部お渡しします。</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="eyebrow reveal">含まれるもの</div>
    <h2 class="reveal">標準でおこなうこと</h2>
    <div class="feature-grid">
      <div class="feature reveal"><h3>スマホ・パソコン両対応</h3><p>お客様の多くはスマホで見ています。小さな画面でも読みやすく、電話やLINEにすぐつながる作りにします。</p></div>
      <div class="feature reveal"><h3>検索・Googleマップの基本設定</h3><p>Googleに正しく読み取ってもらうための設定と、Search Console の登録、Googleビジネスプロフィールとのつなぎ込みをおこないます。</p></div>
      <div class="feature reveal"><h3>お問い合わせの導線</h3><p>フォーム・公式LINE・電話など、お店に合った連絡方法を用意します。フォームの内容はメールでお店に届きます。</p></div>
      <div class="feature reveal"><h3>独自ドメインとSSL</h3><p>お店の名前のアドレス（〇〇.com など）で公開し、通信を暗号化します。</p></div>
      <div class="feature reveal"><h3>データは全部お渡し</h3><p>完成したサイトのデータは一式お渡しします。将来ほかの会社に頼むことになっても、そのまま使えます。</p></div>
      <div class="feature reveal"><h3>予約システムとの組み合わせ</h3><p>サロンや飲食店なら、<a href="/line-yoyaku/">LINE予約システム</a>と組み合わせて「見る→予約する」までをひと続きにできます。</p></div>
    </div>
  </div>
</section>

<section style="background:var(--bg-soft)" id="works">
  <div class="wrap">
    <div class="eyebrow reveal">制作例</div>
    <h2 class="reveal">宮崎市のサロン様のホームページ</h2>
    <div class="prose reveal">
      <p>宮崎市のリラクゼーションサロン様の公式ホームページを、1ページ構成でつくりました。はじめてのお客様が、お店の雰囲気・料金・行き方を確かめてから予約できるように並べています。</p>
    </div>
    <ul class="checks reveal">
      <li>メニューと料金を、施術の写真つきで掲載</li>
      <li>来店からお帰りまでの流れを、写真で順番に紹介</li>
      <li>地図に加えて、お店までの道順を案内</li>
      <li>お客様の声を掲載</li>
      <li>公式LINEと、いつもの予約サイトへのボタンを設置</li>
      <li>店名・住所・営業時間を、Googleが読み取れる形で設定</li>
    </ul>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="eyebrow reveal">業種ごとに</div>
    <h2 class="reveal">お店や会社に合わせて載せる内容</h2>
    <div class="prose reveal"><p>ホームページを見る人が知りたいことは、業種によって違います。お話を伺いながら、載せるものを一緒に決めます。</p></div>
    <div class="feature-grid">
      <div class="feature reveal"><h3>サロン・美容室</h3><p>メニューと料金、施術の流れ、お店の雰囲気が分かる写真、予約の方法。ひとりで営業しているお店なら、施術中に電話に出られないことも書いておくと親切です。</p></div>
      <div class="feature reveal"><h3>飲食店</h3><p>メニュー、営業時間と定休日、駐車場の有無、席の数や個室、予約の方法。初めての方は、行く前に駐車場と定休日を確かめることが多いです。</p></div>
      <div class="feature reveal"><h3>工務店・設備・便利屋</h3><p>対応できる作業、対応地域、施工前後の写真、見積りまでの流れ。料金の幅が分かるだけでも、問い合わせのしやすさが変わります。</p></div>
    </div>
  </div>
</section>

<section style="background:var(--bg-soft)" id="area">
  <div class="wrap">
    <div class="eyebrow reveal">対応地域</div>
    <h2 class="reveal">宮崎県全域でお受けしています</h2>
    <div class="prose reveal">
      <p>宮崎市・都城市・延岡市・日向市・日南市・小林市・西都市・えびの市・串間市と、県内の町村からのご相談をお受けしています。打ち合わせは対面とオンラインのどちらでも大丈夫です。山間部など行き来に時間がかかる地域でも、オンラインなら移動なしで進められます。</p>
      <p>県外のお店・会社からのご依頼は、オンラインを中心にお受けしています。</p>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="eyebrow reveal">進め方</div>
    <h2 class="reveal">制作の流れ</h2>
    <ol class="flow">
      <li class="reveal"><h3>お問い合わせ</h3><p>フォームやLINEで、気軽にご連絡ください。</p></li>
      <li class="reveal"><h3>お話を聞く</h3><p>お店のこと、載せたい内容、お客様の層などを伺います。</p></li>
      <li class="reveal"><h3>ご提案・お見積り</h3><p>ページの構成と費用をお伝えします。納得いただけたら進めます。</p></li>
      <li class="reveal"><h3>制作・公開</h3><p>確認していただきながら仕上げ、公開後の更新もお手伝いします。</p></li>
    </ol>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="eyebrow reveal">よくある質問</div>
    <h2 class="reveal">ホームページ制作でよく迷うところ</h2>
    <div class="faq">
      <details class="reveal"><summary>InstagramやGoogleマップがあれば、ホームページはいりませんか？</summary><p>お店によっては、それで足りることもあります。ホームページが役立つのは、料金・行き方・よくある質問などを一か所にまとめて見せたいときや、会社名で調べた取引先・求職者に確かめてもらいたいときです。必要かどうかの相談からで構いません。</p></details>
      <details class="reveal"><summary>1ページで足りますか？</summary><p>メニューや料金、アクセス、問い合わせ先を伝えるのが目的なら、1ページでも十分に伝わります。サービスの種類が多い、事例を増やしていきたいといった場合は、ページを分けたほうが見やすくなります。</p></details>
      <details class="reveal"><summary>公開すれば、すぐ検索で上に出ますか？</summary><p>すぐには出ません。Googleに登録されるまでに数日から数週間、お店の名前以外の言葉で見つけてもらえるようになるまでには、さらに時間がかかります。順位の保証はできませんが、検索に必要な基本の設定は制作のときにおこないます。</p></details>
      <details class="reveal"><summary>今のホームページを作り直すとき、確認しておくことはありますか？</summary><p>ドメイン（〇〇.com などのアドレス）が誰の名義になっているかを、先に確認してください。制作会社の名義だと、同じアドレスを使い続けるために手続きが必要になることがあります。分からなければ、調べるところからお手伝いします。</p></details>
    </div>
    <div class="more-links reveal"><a href="/faq/">ほかの質問を見る →</a></div>
  </div>
</section>

${CTA_BAND('ホームページのこと、まずは気軽にご相談ください', '「何から決めればいいか分からない」段階でも大丈夫です。')}`,
}));

// ===== LINE予約 =====
pages.push(page({
  slug: 'line-yoyaku',
  title: 'LINE予約システム｜お店向け 月3,000円〜｜よだき屋',
  description: 'お客様はLINEから予約、お店はスマホで確認。お店向けのLINE予約システムです。業種は問いません。初期0円・月額3,000円〜。電話に出られない時間の予約を逃しません。LINE公式アカウントの構築・設定・運用相談も。実際に動くデモもご覧いただけます。',
  crumb: 'LINE予約システム',
  h1: 'LINE予約システム',
  lead: 'お客様はいつものLINEから空き状況を見て予約、お店はスマホで予約を確認・承認。接客中や作業中で電話に出られない時間の予約も逃しません。業種は問いません。',
  ld: [service('LINE予約システム', 'https://yodakiya.com/line-yoyaku/', 'LINE公式アカウントから予約できる、お店向けの予約システム。', {
    offers: { '@type': 'Offer', name: 'LINE予約システム', price: '3000', priceCurrency: 'JPY', description: '初期0円・月額3,000円〜。内容によりお見積り。' } }), LP.faqLd(LP.line.faqs)],
  visual: LP.line.hero, tags: LP.line.tags,
  body: `${LP.line.before}

<section>
  <div class="wrap">
    <div class="eyebrow reveal">できること</div>
    <h2 class="reveal">できること</h2>
    <div class="feature-grid">
      <div class="feature reveal"><h3>LINEからそのまま予約</h3><p>お店のLINE公式アカウントから、メニューと空いている日時を選んで予約できます。アプリのインストールや会員登録はいりません。</p></div>
      <div class="feature reveal"><h3>二重予約を防ぐ</h3><p>利用時間や片付けの時間も含めて空き枠を計算するので、予約が重なりません。休みや臨時休業もすぐ反映できます。</p></div>
      <div class="feature reveal"><h3>前日のお知らせ</h3><p>予約の前日に、お客様のLINEへ自動でお知らせを送ります。うっかり忘れによるキャンセルを減らせます。</p></div>
      <div class="feature reveal"><h3>電話予約もまとめて管理</h3><p>電話で受けた予約もお店の画面から登録でき、LINEの予約と一つの台帳で見られます。</p></div>
      <div class="feature reveal"><h3>会計・売上・カルテ</h3><p>会計の記録、月ごと・メニューごとの売上、お客様ごとのメモ（カルテ）まで、必要なものだけ追加できます。</p></div>
      <div class="feature reveal"><h3>ホットペッパー併用にも対応</h3><p>ホットペッパービューティーの予約通知を取り込み、LINE予約とのダブルブッキングを防いだ実績があります。</p></div>
    </div>
    <p class="note reveal">席・卓・部屋ごとに、人数に合わせて空きを管理すること（複数の席をまとめて予約するなど）もできます。</p>
  </div>
</section>

${LP.line.kinds}

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="eyebrow reveal">デモ</div>
    <h2 class="reveal">実際に触って試せます</h2>
    <div class="prose reveal">
      <p>架空のサロン「ひだまり」で、お客様のスマホ画面とお店の管理画面を並べて表示します。左で予約すると、右の予約一覧に届きます。</p>
      <div class="more-links"><a href="/demo/salon/both.html" target="_blank" rel="noopener">▶ LINE予約のデモを開く</a></div>
    </div>
    ${LP.line.demoFood}
  </div>
</section>

${LP.line.oa}

<section>
  <div class="wrap">
    <div class="eyebrow reveal">料金</div>
    <h2 class="reveal">料金の目安</h2>
    <div class="campaign-box reveal" id="campaign">
      <p class="campaign-label">キャンペーン</p>
      <h3>初月無料・初期設定無料</h3>
      <p>2027年3月31日までにお申し込みいただいたお店、先着30店が対象です。</p>
      <ul>
        <li>初期設定（メニュー・料金・営業時間の登録、お店のLINE公式アカウントへの接続）が無料</li>
        <li>LINE公式アカウントをお持ちでないお店は、作成と基本の設定（あいさつメッセージ・リッチメニュー）も無料</li>
        <li>使い始めた月の月額が無料</li>
      </ul>
      <p class="note">※ 追加機能は、これまでどおり内容に合わせてお見積りします。先着30店に達した時点で終了します。</p>
    </div>
    <table class="price-table reveal">
      <tr><th>初期費用</th><td><b>0円〜</b></td></tr>
      <tr><th>月額</th><td><b>3,000円〜</b><br>予約システム・サーバー・保守を含みます。</td></tr>
      <tr><th>追加機能</th><td>会計・売上、カルテ、口コミ受付、席や部屋ごとの管理などは、内容に合わせてお見積りします。</td></tr>
${LP.line.priceRow}    </table>
    <p class="note">※ LINE公式アカウントはお店のものをそのまま使います（お持ちでなければ作成からお手伝いします）。</p>
  </div>
</section>

${LP.line.after}

${CTA_BAND('予約の電話、取りこぼしていませんか？', '今の予約の受け方を伺って、合う形をご提案します。')}`,
}));

// ===== POS・QR =====
pages.push(page({
  slug: 'pos',
  title: 'レジ（POS）・QRオーダー｜宮崎のお店向け 初期10万円〜｜よだき屋',
  description: '宮崎のお店向けのレジ（POS）とQRオーダー。業種は問いません。お店の会計に合わせたタブレットレジや、席のQRコードからスマホで注文できるQRオーダー＋ハンディ＋レジをつくります。初期10万円〜。デモあり。',
  crumb: 'レジ（POS）・QRオーダー',
  h1: '<span class="nb">レジ（POS）・</span><span class="nb">QRオーダー</span>',
  lead: 'お店のやり方に合わせたレジをつくります。業種は問いません。会計・在庫・会員をまとめたタブレットレジや、席から注文できるQRオーダーなど、既製品では合わなかった部分を形にします。',
  ld: [service('レジ（POS）・QRオーダー', 'https://yodakiya.com/pos/', '店舗向けのタブレットレジ（POS）とQRオーダーの開発・運用。', {
    offers: { '@type': 'Offer', name: 'レジ（POS）', price: '100000', priceCurrency: 'JPY', description: '初期10万円〜・月額5,000円〜。内容によりお見積り。' } }), LP.faqLd(LP.pos.faqs)],
  visual: LP.pos.hero, tags: LP.pos.tags,
  body: `${LP.pos.before}

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="eyebrow reveal">レジ（POS）</div>
    <h2 class="reveal">お店の会計に合わせたレジ</h2>
    <div class="prose reveal"><p>物販、サロン、教室、体験、飲食、レジャー施設など、業種は問いません。必要な機能だけを選んで組み合わせます。時間で料金が決まるお店のために作ったレジは、実際のお店で毎日使われています。</p></div>
    <div class="feature-grid">
      <div class="feature reveal"><h3>商品・メニューの会計</h3><p>画面で商品やメニューを選ぶと、合計が出ます。割引やおつりの計算も自動です。</p></div>
      <div class="feature reveal"><h3>会員・料金区分</h3><p>一般・会員・月額会員など、お店の料金ルールに合わせて計算します。月会費の支払い状況も管理できます。</p></div>
      <div class="feature reveal"><h3>日報・月レポート</h3><p>日ごとの売上や客数、曜日別の傾向をグラフで確認でき、CSVで書き出せます。</p></div>
      <div class="feature reveal"><h3>時間制の料金</h3><p>台・席・部屋ごとに、時間と料金を自動で計算。延長や途中参加にも対応し、商品と一緒に会計できます。</p></div>
      <div class="feature reveal"><h3>お客様向けの表示</h3><p>店内のモニターに料金表や会計の内容、利用時間を表示できます。英語の併記にも対応しています。</p></div>
      <div class="feature reveal"><h3>レシート・ドロワ</h3><p>レシートプリンタやキャッシュドロワとつないで使えます。</p></div>
    </div>
    <div class="more-links reveal"><a href="/demo/register/index.html" target="_blank" rel="noopener">▶ レジのデモを開く（商品を売るお店の例）</a><a href="/demo/pos/index.html" target="_blank" rel="noopener">▶ レジのデモを開く（時間制のお店の例）</a></div>
    <p class="note reveal">どちらも架空のお店です。会計や在庫の動きを、実際に触って試せます。入れた内容は、ほかの人には見えません。</p>
    ${LP.pos.screens}
  </div>
</section>

${LP.pos.stock}

<section>
  <div class="wrap">
    <div class="eyebrow reveal">QRオーダー</div>
    <h2 class="reveal">飲食店のQRオーダー＋ハンディ＋レジ</h2>
    <div class="prose reveal"><p>席のQRコードからお客様のスマホで注文でき、スマホが苦手なお客様にはスタッフがハンディで注文を受けられます。注文は厨房とレジにそのまま届きます。</p></div>
    <div class="feature-grid">
      <div class="feature reveal"><h3>スマホで注文</h3><p>席のQRコードを読むとメニューが開き、そのまま注文できます。注文の聞き間違いや伝票の書き写しがなくなります。</p></div>
      <div class="feature reveal"><h3>ハンディも併用</h3><p>スタッフのスマホを注文端末として使えます。QRとハンディの注文が同じ伝票にまとまります。</p></div>
      <div class="feature reveal"><h3>厨房とレジに直送</h3><p>注文は厨房の伝票とレジの会計にそのまま届き、会計の呼び出しも一目で分かります。</p></div>
    </div>
    ${LP.pos.qrSteps}
    <div class="more-links reveal"><a href="/demo/qr/index.html" target="_blank" rel="noopener">▶ QRオーダーのデモを開く</a></div>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="eyebrow reveal">料金</div>
    <h2 class="reveal">料金の目安</h2>
    <table class="price-table reveal">
      <tr><th>レジ（POS）</th><td><b>初期 10万円〜</b>／月額 5,000円〜</td></tr>
      <tr><th>QRオーダー＋ハンディ＋レジ</th><td><b>初期 10万円〜</b>（機器代込み）／月額 6,000円〜</td></tr>
    </table>
    <p class="note">※ 料金のルールや台数・席数、必要な機器によって変わります。今の会計の流れを伺ってお見積りします。</p>
  </div>
</section>

${LP.pos.after}

${CTA_BAND('今のレジ、お店のやり方に合っていますか？', '会計の流れを伺って、合う形をご提案します。')}`,
}));

// ===== 業務システム =====
pages.push(page({
  slug: 'gyomu-system',
  title: '業務システム開発｜案件・見積・予定・請求をひとつに 初期5万円〜｜よだき屋',
  description: '業種は問いません。会社やお店の業務システムを宮崎で開発。問い合わせ、見積、人と車の予定、現場のスマホ報告、請求、入金までをひとつにまとめます。初期5万円〜・月額3,000円〜。実際に動くデモもご覧いただけます。',
  crumb: '業務システム開発',
  h1: '<span class="nb">業務システム開発</span>',
  lead: '見積はExcel、予定はホワイトボード、請求は別のソフト。分かれている仕事をひとつにまとめて、事務所でも現場でも同じ内容を見られるようにします。',
  ld: [service('業務システム開発', 'https://yodakiya.com/gyomu-system/', '業種を問わない、会社やお店向けの業務システムの開発。案件・見積・予定・請求・入金の管理など。', {
    offers: { '@type': 'Offer', name: '業務システム開発', price: '50000', priceCurrency: 'JPY', description: '初期5万円〜・月額3,000円〜。内容によりお見積り。' } }), LP.faqLd(LP.gyomu.faqs)],
  visual: LP.gyomu.hero, tags: LP.gyomu.tags,
  body: `${LP.gyomu.body}

${CTA_BAND('「このExcelを何とかしたい」からで大丈夫です', '今の仕事の流れを伺って、合う形をご提案します。')}`,
}));

// ===== Claude Codeの導入支援 =====
pages.push(page({
  slug: 'claude-code',
  title: 'Claude Codeの導入支援｜入れ方から仕事に合わせた設定まで 4,500円〜｜よだき屋',
  description: 'Claude Code（クロードコード）を、お使いのパソコンで仕事に使えるようにします。Windows・Mac対応の導入手順書、会社の決まりごとを覚えさせる設定、ひと言で動く手順、安全のための設定、7日間の質問対応で4,500円〜。プログラミングの経験は不要です。',
  crumb: 'Claude Codeの導入支援',
  h1: '<span class="nb">Claude Codeの</span><span class="nb">導入支援</span>',
  lead: 'Claude Codeを、お使いのパソコンで仕事に使えるようにします。入れ方の手順書から、お仕事に合わせた設定、使い始めの質問まで、まとめてお手伝いします。',
  ld: [service('Claude Codeの導入支援', 'https://yodakiya.com/claude-code/', 'Claude Codeの導入手順書の作成、仕事に合わせた設定、安全のための設定、使い始めの質問対応。', {
    offers: { '@type': 'Offer', name: 'Claude Codeの導入支援', price: '4500', priceCurrency: 'JPY', description: 'パソコン1台。Claudeの利用料は別。' } }), LP.faqLd(LP.claude.faqs)],
  visual: LP.claude.hero, tags: LP.claude.tags,
  body: `${LP.claude.body}

${CTA_BAND('「何ができるか知りたい」からで大丈夫です', '今の作業を伺って、任せられそうなことをお伝えします。')}`,
}));

// ===== 社員のAI活用支援 =====
pages.push(page({
  slug: 'ai-katsuyo',
  title: 'AI活用研修・AI顧問｜社員一人ひとりの業務改善を支援｜よだき屋',
  description: '社員一人ひとりが、自分の業務にAIを活用できるように支援します。週1回×5回のAI活用ワークショップ（5名まで・10万円〜）と、研修後も継続して相談できるAI顧問（月5万円〜）。オンライン対応・宮崎県内は訪問も可能です。',
  crumb: 'AI活用研修・AI顧問',
  h1: '<span class="nb">AI活用研修</span><span class="nb">・AI顧問</span>',
  lead: '社員一人ひとりが、自分の業務にAIを活用できるように。少人数のワークショップと、その後のAI顧問で、社内に定着するまで支援します。',
  ld: [service('AI活用支援（ワークショップ・AI顧問）', 'https://yodakiya.com/ai-katsuyo/', '社員向けのAI活用ワークショップ（週1回×5回・5名まで）と、月ごとのAI顧問。', {
    offers: [
      { '@type': 'Offer', name: 'AI活用ワークショップ', price: '100000', priceCurrency: 'JPY', description: '週1回・全5回、5名まで。' },
      { '@type': 'Offer', name: 'AI顧問（月2回）', price: '50000', priceCurrency: 'JPY', description: '月額。定例月2回とチャット相談。' },
      { '@type': 'Offer', name: 'AI顧問（月4回）', price: '80000', priceCurrency: 'JPY', description: '月額。定例月4回とチャット相談。' } ] }), LP.faqLd(LP.ai.faqs)],
  visual: LP.ai.hero, tags: LP.ai.tags,
  body: `${LP.ai.body}

${CTA_BAND('「何から始めればよいか」からご相談ください', '現在の業務を伺い、AIで改善できそうなことをお伝えします。')}`,
}));

// ===== マクロ修理（Excel VBA・GAS・Access） =====
pages.push(page({
  slug: 'excel-shuri',
  title: 'Excelマクロの修理・保守｜動かないVBA・GAS・Accessを直します 5,000円〜｜よだき屋',
  description: '動かなくなったExcelのマクロ（VBA）、Googleスプレッドシートの自動化（GAS）、Accessを直します。作った人がいない、Officeを更新したら止まった、別のパソコンで動かない、といったご相談に。修理は1件5,000円〜、月額保守は月3,000円〜。全国からオンラインでお受けします。',
  crumb: 'Excelマクロの修理・保守',
  h1: '<span class="nb">Excelマクロの</span><span class="nb">修理・保守</span>',
  lead: '動かなくなったExcelのマクロや、Googleスプレッドシートの自動化を直します。作った人がいなくても、中身を読んで原因を調べるところからお受けします。',
  ld: [service('Excelマクロの修理・保守', 'https://yodakiya.com/excel-shuri/', 'Excelマクロ（VBA）・Googleスプレッドシート（GAS）・Accessの不具合の調査と修正、修正後の月額保守。', {
    areaServed: { '@type': 'Country', name: '日本' },
    offers: [
      { '@type': 'Offer', name: '修理', price: '5000', priceCurrency: 'JPY', description: '1件。内容によりお見積り。' },
      { '@type': 'Offer', name: '月額保守', price: '3000', priceCurrency: 'JPY', description: '月額。' } ] }), LP.faqLd(LP.excel.faqs)],
  visual: LP.excel.hero, tags: LP.excel.tags,
  body: `${LP.excel.body}

${CTA_BAND('「エラーの写真を見てほしい」からで大丈夫です', '画面の写真を送っていただければ、おおよその金額をお伝えします。')}`,
}));

// ===== 記帳代行 =====
pages.push(page({
  slug: 'kicho-daiko',
  title: '記帳代行｜領収書・通帳から仕訳を作り会計ソフトの取込用データでお渡し 3,000円〜｜よだき屋',
  description: '領収書の写真や通帳・カードの明細から仕訳を作り、freee・マネーフォワード・弥生の取込用データでお渡しする記帳代行です。確定申告前のまとめ記帳は100仕訳3,000円〜、毎月の記帳は月3,000円〜。全国からオンラインでお受けします。税務相談・申告書の作成は行いません。',
  crumb: '記帳代行',
  h1: '記帳代行',
  lead: '領収書の写真や通帳・カードの明細を送っていただければ、仕訳を作って、お使いの会計ソフトに取り込めるデータでお渡しします。確定申告前のまとめての記帳も、毎月の記帳もお受けします。',
  ld: [service('記帳代行', 'https://yodakiya.com/kicho-daiko/', '領収書・通帳・カード明細からの仕訳の入力と帳簿の作成。会計ソフトの取込用データで納品。税務相談・申告書の作成は含まない。', {
    areaServed: { '@type': 'Country', name: '日本' },
    offers: [
      { '@type': 'Offer', name: 'まとめ記帳', price: '3000', priceCurrency: 'JPY', description: '100仕訳まで。超える分は100仕訳ごとに3,000円。' },
      { '@type': 'Offer', name: '毎月の記帳（月50仕訳まで）', price: '3000', priceCurrency: 'JPY', description: '月額。' },
      { '@type': 'Offer', name: '毎月の記帳（月100仕訳まで）', price: '5000', priceCurrency: 'JPY', description: '月額。' } ] }), LP.faqLd(LP.kicho.faqs)],
  visual: LP.kicho.hero, tags: LP.kicho.tags,
  body: `${LP.kicho.body}

${LP.kicho.cta(CTA)}`,
}));

// ===== FAQ =====
const faqs = [
  ['宮崎県内ならどこでも対応していますか？', 'はい。宮崎市・延岡市・都城市・日向市など、宮崎県全域でお受けしています。打ち合わせは対面・オンライン（ビデオ通話）のどちらでも大丈夫です。'],
  ['宮崎県外からの依頼もできますか？', 'はい、県外のお店・会社からのご依頼もお受けしています。打ち合わせはオンライン（ビデオ通話）を中心に進めます。'],
  ['相談や見積りに費用はかかりますか？', 'ご相談とお見積りは無料です。内容にご納得いただいてから進めます。'],
  ['パソコンやITに詳しくなくても大丈夫ですか？', '大丈夫です。専門用語はできるだけ使わずにご説明します。「何を頼めばいいか分からない」という段階からご相談ください。'],
  ['契約期間の縛りはありますか？', 'ありません。保守などの月額サービスも、いつでもやめられます。'],
  ['ホームページのデータはもらえますか？', 'はい、完成したデータは一式お渡しします。将来ほかの会社に頼むことになっても、そのまま使えます。'],
  ['今あるホームページの修正や引き継ぎだけでも頼めますか？', 'はい。ほかの会社が作ったホームページの更新や、管理の引き継ぎもお受けしています。まずは今の状態を確認させてください。'],
  ['ホームページの更新は自分でできますか？', '更新は保守（月額3,000円〜）でこちらがお引き受けします。ご自分で更新したい場合は、その前提で作ることもできますので、ご相談ください。'],
  ['今使っているLINE公式アカウントで予約を受けられますか？', 'はい。お店のLINE公式アカウントに予約の画面をつなげます。お持ちでなければ、作成からお手伝いします。'],
  ['ホットペッパーと併用しても大丈夫ですか？', 'はい。ホットペッパービューティーの予約通知を取り込んで、LINE予約とのダブルブッキングを防いだ実績があります。'],
  ['どのくらいの期間でできますか？', '内容によって変わります。お見積りの際に、公開・導入までの目安をお伝えします。'],
];
pages.push(page({
  slug: 'faq',
  title: 'よくある質問｜宮崎のホームページ制作・LINE予約のよだき屋',
  description: 'よだき屋へのよくある質問。対応地域（宮崎県全域）、相談・見積り、契約期間、ホームページのデータ、LINE予約、ホットペッパーとの併用などについてお答えします。',
  crumb: 'よくある質問',
  h1: 'よくある質問',
  lead: 'よくいただくご質問をまとめました。ここにないことも、LINEやフォームから気軽にお尋ねください。',
  ld: [{ '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `<section>
  <div class="wrap">
    <div class="faq">
${faqs.map(([q, a]) => `      <details class="reveal"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
    </div>
  </div>
</section>

${CTA_BAND('ほかにも気になることがあれば', 'LINEなら、写真や画面のスクリーンショットを送りながら相談できます。')}`,
}));

// ===== コラム =====
const { articles } = require('./column-sections.cjs');
const COL = { name: 'コラム', url: '/column/' };
const colSlugs = [];
articles.forEach(a => {
  const url = `https://yodakiya.com/column/${a.slug}/`;
  colSlugs.push('column/' + a.slug);
  pages.push(page({
    slug: 'column/' + a.slug, title: a.title, description: a.description, crumb: a.h1, h1: a.h1, lead: a.lead, parent: COL, ogType: 'article',
    ld: [
      { '@type': 'BlogPosting', headline: a.h1, description: a.description, url, mainEntityOfPage: url, inLanguage: 'ja', datePublished: a.date, dateModified: a.date,
        image: 'https://yodakiya.com/assets/og.png', author: { '@id': 'https://yodakiya.com/#org' }, publisher: { '@id': 'https://yodakiya.com/#org' } },
      { '@type': 'FAQPage', mainEntity: a.faqs.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })) },
    ],
    body: `<section class="col-section">
  <div class="wrap col-wrap">
    <p class="col-date">公開日：<time datetime="${a.date}">${a.date.replace(/-/g, '.')}</time></p>
    <div class="col-summary"><p class="col-summary-label">この記事の要点</p>${a.summary}</div>
    <article class="col-body">
${a.body}
    </article>
    <div class="col-faq">
      <h2>よくある質問</h2>
      <div class="faq">
${a.faqs.map(([q, ans]) => `        <details><summary>${q}</summary><p>${ans}</p></details>`).join('\n')}
      </div>
    </div>
${require('./related-columns.cjs').colLinks(a.slug)}
    <p class="col-more"><a href="${a.service.url}">${a.service.name}のページを見る →</a>　<a href="/column/">コラムの一覧へ →</a></p>
  </div>
</section>

${CTA_BAND('導入についてのご相談はお気軽に', 'LINEまたはフォームから、現在の状況をお聞かせください。ご相談・お見積りは無料です。')}`,
  }));
});
pages.push(page({
  slug: 'column', title: 'コラム｜ホームページ・LINE予約・レジ・AI活用の導入を解説｜よだき屋',
  description: '宮崎のシステム屋「よだき屋」のコラム。ホームページ制作の費用、Googleビジネスプロフィール、LINE予約、レジ（POS）の選び方、業務システム、社員のAI活用など、お店や会社のIT導入に関する疑問にお答えします。',
  crumb: 'コラム', h1: 'コラム', lead: 'お店や会社のIT導入について、よくいただくご質問にお答えします。',
  ld: [{ '@type': 'CollectionPage', name: 'よだき屋のコラム', url: 'https://yodakiya.com/column/', isPartOf: { '@id': 'https://yodakiya.com/#website' },
    hasPart: articles.map(a => ({ '@type': 'BlogPosting', headline: a.h1, url: `https://yodakiya.com/column/${a.slug}/`, datePublished: a.date })) }],
  body: `<section class="col-section">
  <div class="wrap col-wrap">
    <ul class="col-list">
${articles.map(a => `      <li><a href="/column/${a.slug}/"><span class="col-list-date">${a.date.replace(/-/g, '.')}</span><b>${a.h1}</b><span>${a.description}</span></a></li>`).join('\n')}
    </ul>
  </div>
</section>`,
}));
colSlugs.push('column');

const slugs = ['homepage', 'line-yoyaku', 'pos', 'gyomu-system', 'claude-code', 'ai-katsuyo', 'excel-shuri', 'kicho-daiko', 'faq', ...colSlugs];
pages.forEach((html, i) => {
  const dir = path.join(PUB, slugs[i]);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), require('./related-columns.cjs').inject(html, slugs[i]));
  console.log('wrote', slugs[i]);
});
