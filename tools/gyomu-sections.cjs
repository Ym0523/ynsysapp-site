// /gyomu-system/（業務システム開発）の本文。build-pages.cjs から読み込む。
// 画面は架空の会社「みほん設備」の見本。お客様の事例として書かない。実在の会社名は出さない。
module.exports = ({ img, head, faq, flow }) => {
  const DEMO = '/demo/gyomu/index.html';
  const MORE = [
    { key: 'juchu', name: '受注・在庫', img: 's-gyoshu-juchu', w: 1920, h: 1440, alt: '今日の発送と、足りない在庫が並ぶ画面（見本）', lead: '品物を仕入れて、取引先やお客様に送る仕事の見本です。',
      can: ['注文を入れると、足りない在庫が分かる', '発送と入荷で、在庫の数が変わる', '納品書と、月ごとの請求書を出せる'] },
    { key: 'kyoshitsu', name: '教室', img: 's-gyoshu-kyoshitsu', w: 1920, h: 1440, alt: 'クラスごとの出欠を付ける画面（見本）', lead: '生徒さんが、決まった曜日に通う教室の見本です。',
      can: ['出欠を付けると、クラスの空きが分かる', '休んだ分の振替先を、空いている日から選べる', '月謝をまだ受け取っていない人が分かる'] },
    { key: 'kashidashi', name: '貸し出し', img: 's-gyoshu-kashidashi', w: 2400, h: 1800, alt: '品物ごとの貸し出しの予定表（見本）', lead: '道具や機材、備品を貸す仕事の見本です。',
      can: ['品物ごとの予定が、ひと目で分かる', '日にちが重なる予約は、登録できない', '返却の遅れと、次の予約への影響が分かる'] },
  ];
  const faqs = [
    ['今使っているExcelは、そのまま残せますか？', '残せます。全部を一度に移さず、請求だけ、予定だけ、と困っているところから始めることもできます。今のExcelのデータを取り込むこともできますので、項目が分かるものを見せてください。'],
    ['市販のソフトと、どちらがいいですか？', '市販のソフトが仕事の流れに合うなら、そのほうが早く安く始められます。お話を伺って、そちらが合うと思ったときはそのようにお伝えします。'],
    ['現場の人がスマホに慣れていなくても使えますか？', '現場用の画面は、今日の行き先と報告だけに絞って作れます。文字の大きさやボタンの数も、使う方に合わせます。'],
    ['会計ソフトとつなげますか？', 'お使いの会計ソフトに取り込める形で、データを書き出せるようにします。ソフトによってできることが違うので、お見積りの前に確認します。'],
    ['途中でやめるとき、データはどうなりますか？', '登録されたデータは全部お渡しします。契約期間の縛りもありません。'],
    ['どのくらいの期間でできますか？', '内容によって変わります。お見積りの際に、使い始めるまでの目安をお伝えします。'],
  ];
  return {
    faqs,
    hero: `<div class="lp-visual pos" aria-label="事務所のパソコンの画面と、現場のスマホの画面">
      <div class="tablet">${img('s-gyomu-home', 2720, 1800, '今日の予定とやることが並ぶホーム画面（見本）', false)}</div>
      <div class="phone">${img('s-gyomu-field', 780, 1400, '現場スタッフのスマホ画面（見本）', false)}</div>
    </div>`,
    tags: `<ul class="lp-tags"><li>初期 <b>5万円〜</b></li><li>月額 <b>3,000円〜</b></li><li>契約期間の縛りなし</li></ul>`,
    body: `<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('こんなとき', 'こんなことはありませんか')}
    <div class="worries gyomu">
      <div class="worry reveal">${img('il-notebook', 480, 480)}<p>見積と予定と請求で、同じことを何度も書いている</p></div>
      <div class="worry reveal">${img('il-slips', 760, 540)}<p>請求したか、入金があったか、書類をめくって確かめている</p></div>
      <div class="worry reveal">${img('il-call', 480, 480)}<p>現場から「次はどこ？」と、電話がかかってくる</p></div>
      <div class="worry reveal">${img('il-messages', 480, 480)}<p>作業の報告と写真が、LINEのあちこちに散らばっている</p></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    ${head('仕事の流れ', '一度入れた内容を、最後まで使います')}
    <ol class="steps3 mixed gyomu">
      <li class="reveal"><div class="shot">${img('s-gyomu-job', 2480, 1800, '見積の内容を入れる画面（見本）')}</div><h3><span>1</span>見積を作る</h3><p>お客様と作業の内容を入れると、見積書になります。材料費を入れれば、粗利も分かります。</p></li>
      <li class="reveal"><div class="shot">${img('s-gyomu-sched', 2720, 1720, '人と車の予定表（見本）')}</div><h3><span>2</span>予定を決めて、現場へ</h3><p>誰がどの車で行くかを決めます。現場の方はスマホで行き先を見て、終わったら写真と一緒に報告します。</p></li>
      <li class="reveal"><div class="shot">${img('s-gyomu-inv', 1588, 2180, '見積の内容から作った請求書（見本）')}</div><h3><span>3</span>請求書を出す</h3><p>見積の内容が、そのまま請求書になります。入金の期日を過ぎた分は、印がつきます。</p></li>
    </ol>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('できること', 'どの仕事がどこまで進んだか、ひと目で')}
    <div class="screens one">
      <figure class="reveal"><div class="tablet">${img('s-gyomu-jobs', 2720, 1720, '案件を進み具合ごとに並べた画面（見本）')}</div><figcaption>進み具合ごとに、仕事が並びます</figcaption></figure>
    </div>
    <div class="feature-grid" style="margin-top:40px">
      <div class="feature reveal"><h3>見積書・請求書</h3><p>今お使いの書式に合わせて作り、印刷やPDFでの保存ができます。番号も自動で付きます。</p></div>
      <div class="feature reveal"><h3>請求もれを見つける</h3><p>作業が終わって請求していない仕事、入金の遅れ、返事待ちの見積をまとめて出します。</p></div>
      <div class="feature reveal"><h3>人と車の予定表</h3><p>同じ人や車の予定が重なったときは、その場で知らせます。</p></div>
      <div class="feature reveal"><h3>現場のスマホ画面</h3><p>今日の行き先、地図、電話番号、注意点を一つにまとめます。報告と写真もここから送れます。</p></div>
      <div class="feature reveal"><h3>お客様ごとの履歴</h3><p>前に何をいくらで受けたかを、お客様の画面から確かめられます。</p></div>
      <div class="feature reveal"><h3>売上と粗利の集計</h3><p>月ごとの売上と粗利をグラフで確認でき、CSVで書き出せます。</p></div>
    </div>
  </div>
</section>

<section id="demo">
  <div class="wrap">
    <div class="oa reveal">
      <div class="eyebrow">デモ</div>
      <h2>実際に触って試せます</h2>
      <p>架空の会社「みほん設備」の見本です。問い合わせの登録から見積、予定、現場の報告、請求、入金まで、ひと通り動きます。入れた内容はお使いの端末の中にだけ残り、ほかの人には見えません。</p>
      <div class="more-links demo-links"><a href="${DEMO}" target="_blank" rel="noopener">▶ 事務所の画面を開く</a><a href="${DEMO}#/field" target="_blank" rel="noopener">▶ 現場のスマホ画面を開く</a></div>
      <p class="note">この見本を土台に、仕事の流れに合わせて作り変えます。ログインや、事務所と現場でのデータの共有は、ご依頼をいただいてから会社ごとに用意します。</p>
    </div>
  </div>
</section>

<section id="demo-more" style="padding-top:0">
  <div class="wrap">
    ${head('ほかの仕事の見本', '受注や教室、貸し出しの見本もあります')}
    <div class="kinds three">
      ${MORE.map((m) => `<div class="kind reveal">
        <div class="view">${img(m.img, m.w, m.h, m.alt)}</div>
        <h3>${m.name}</h3>
        <p>${m.lead}</p>
        <ul>${m.can.map((c) => `<li>${c}</li>`).join('')}</ul>
        <div class="more-links"><a href="/demo/gyoshu/${m.key}/index.html" target="_blank" rel="noopener">▶ ${m.name}の見本を開く</a></div>
      </div>`).join('\n      ')}
    </div>
    <p class="note">どれも架空の会社の見本です。パソコンでもスマホでも開けます。ここにない仕事の仕組みも、お話を伺って作ります。</p>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="media">
      <div class="reveal">${img('il-talk', 800, 602)}</div>
      <div class="reveal">
        <div class="eyebrow">会社に合わせて</div>
        <h2>先に、今の仕事の流れを伺います</h2>
        <p>工事・設備・清掃・リフォーム・便利屋など、現場のある会社では、同じ業種でも見積の出し方や人の決め方が違います。仕事の段階の呼び方、書類の項目、誰にどこまで見せるかを、一つずつ決めていきます。</p>
        <p>使わない機能は外します。現場のない会社の、こんな仕組みも作れます。</p>
        <ul class="chips"><li>顧客管理</li><li>在庫管理</li><li>日報</li><li>受発注</li><li>貸し出しの管理</li><li>申請と承認</li></ul>
      </div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    ${head('料金', '料金の目安')}
    <table class="price-table reveal">
      <tr><th>初期費用</th><td><b>50,000円〜</b><br>お客様・案件・見積書・請求書・入金の管理と、書式の調整、事務所の方のログイン（5人まで）の目安です。</td></tr>
      <tr><th>月額</th><td><b>3,000円〜</b><br>サーバー・データの保管・保守を含みます。</td></tr>
      <tr><th>追加の機能</th><td>予定表、現場のスマホ画面、今のExcelからのデータの取り込み、会計ソフト向けの書き出しなどは、内容に合わせてお見積りします。</td></tr>
    </table>
    <p class="note">※ 使う人数や必要な機能によって変わります。お見積りで、初期費用と月額の両方をお伝えします。</p>
  </div>
</section>

${flow('使い始めるまでの流れ', [
      ['ご相談', 'LINEかフォームから、今の仕事の流れと困っていることをお聞かせください。ご相談とお見積りは無料です。'],
      ['ご提案・お見積り', 'お使いの書類やExcelを見せていただき、必要な機能と費用、使い始めるまでの目安をお伝えします。'],
      ['作りながら確認', '実際の画面を触っていただき、仕事の流れに合うまで直していきます。'],
      ['使い始める', '使い方をご説明してから始めます。そのあとの相談もお受けします。'],
    ], '今お使いの見積書・請求書、予定表やExcel。項目が分かれば大丈夫です。お客様の名前や金額は消してからお送りください。')}

${faq(faqs)}`,
  };
};
