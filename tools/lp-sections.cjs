// /line-yoyaku/ と /pos/ に足す部分。build-pages.cjs から読み込む。
// 元からある見出し・料金・できることの文章は build-pages.cjs 側にある（勝手に書き換えない）。
// 実在の店名は出さない。数字は note で公開済みのものだけを使う。
const img = (n, w, h, alt = '', lazy = true) => `<img src="/assets/lp/${n}.webp" width="${w}" height="${h}" alt="${alt}"${lazy ? ' loading="lazy"' : ''}>`;
const phone = (n, alt, lazy = true) => `<div class="phone">${img(n, 780, 1560, alt, lazy)}</div>`;
const head = (eyebrow, h2) => `<div class="eyebrow reveal">${eyebrow}</div>
    <h2 class="reveal">${h2}</h2>`;
const faq = (items) => `<section>
  <div class="wrap">
    ${head('よくある質問', 'よくある質問')}
    <div class="faq">
${items.map(([q, a]) => `      <details class="reveal"><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
    </div>
    <div class="more-links reveal"><a href="/faq/">ほかの質問も見る</a></div>
  </div>
</section>`;
const flow = (h2, steps, prep) => `<section id="flow">
  <div class="wrap">
    ${head('進め方', h2)}
    <ol class="flow">
${steps.map(([t, p]) => `      <li class="reveal"><h3>${t}</h3><p>${p}</p></li>`).join('\n')}
    </ol>
    <div class="prep reveal"><b>ご用意いただくもの</b><p>${prep}</p></div>
  </div>
</section>`;

// ---------- LINE予約 ----------
const lineFaqs = [
  ['サロンや飲食店以外でも使えますか？', 'はい、業種は問いません。教室やスタジオ、レンタルスペースなど、日時を決めて予約を受けるお店なら、受け方に合わせて設定します。'],
  ['今使っているLINE公式アカウントで予約を受けられますか？', 'はい。お店のLINE公式アカウントに予約の画面をつなげます。お持ちでなければ、作成からお手伝いします。'],
  ['LINE公式アカウントの設定や使い方だけでも相談できますか？', 'はい。アカウントの作成、あいさつメッセージやリッチメニューの設定、配信の使い方まで、予約システムと一緒でなくてもご相談いただけます。'],
  ['今の予約サイトは解約しないといけませんか？', 'いいえ、そのまま使い続けて大丈夫です。新しいお客様は予約サイト、二回目からのお客様はLINE、という使い分けができます。'],
  ['ホットペッパーと併用しても大丈夫ですか？', 'はい。ホットペッパービューティーの予約通知を取り込んで、LINE予約とのダブルブッキングを防いだ実績があります。'],
  ['LINEを使わないお客様はどうなりますか？', 'これまでどおり電話で受けて、お店の画面から登録してください。LINEの予約と同じ台帳に並びます。'],
  ['宮崎のお店ですが、直接会って相談できますか？', 'はい。宮崎市・都城市・延岡市・日向市など、宮崎県全域のお店からのご相談を、対面でもオンライン（ビデオ通話）でもお受けしています。県外のお店とは、オンラインを中心に進めます。'],
  ['契約期間の縛りはありますか？', 'ありません。月額のサービスは、いつでもやめられます。'],
  ['どのくらいの期間で使い始められますか？', '内容によって変わります。お見積りの際に、使い始めるまでの目安をお伝えします。'],
];
const line = {
  hero: `<div class="lp-visual" aria-label="お客様の予約画面とお店の管理画面">
      <div class="noren">${img('il-noren', 480, 164, '', false)}</div>
      <div class="pair">
        <div><span class="cap">お客様</span>${phone('s-salon-2', 'お客様が空いている日時を選ぶ画面（デモ）', false)}</div>
        <div><span class="cap">お店</span>${phone('s-salon-store', 'お店が予約を確認する画面（デモ）', false)}</div>
      </div>
    </div>`,
  tags: `<ul class="lp-tags"><li class="lp-tag-cp"><a href="#campaign"><b>初月無料・初期設定無料</b>（3月末まで・先着30店）</a></li><li>初期 <b>0円〜</b></li><li>月額 <b>3,000円〜</b></li><li>契約期間の縛りなし</li><li><a href="#line-official">公式LINEの構築・設定・運用相談もできます</a></li></ul>`,
  before: `<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('こんなとき', 'こんなことはありませんか')}
    <div class="worries">
      <div class="worry reveal">${img('il-phone', 480, 480)}<p>接客中や作業中で、電話に出られない</p></div>
      <div class="worry reveal">${img('il-messages', 480, 480)}<p>DMやLINEで、日時のやりとりが何往復も続く</p></div>
      <div class="worry reveal">${img('il-notebook', 480, 480)}<p>電話とネットの予約を、別々に書き写している</p></div>
      <div class="worry reveal">${img('il-purse', 480, 480)}<p>いつものお客様の予約にも、手数料がかかっている</p></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    ${head('予約の流れ', 'お客様の予約は、LINEの中で終わります')}
    <ol class="steps3">
      <li class="reveal">${phone('s-salon-1', 'コースを選ぶ画面（デモ）')}<h3><span>1</span>メニューを選ぶ</h3><p>LINEのメニューから予約の画面を開き、コースや人数を選びます。</p></li>
      <li class="reveal">${phone('s-salon-2', '日時を選ぶ画面（デモ）')}<h3><span>2</span>空いている日時を選ぶ</h3><p>○のついた枠を押すだけです。埋まっている時間は選べません。</p></li>
      <li class="reveal"><div class="phone"><div class="chat"><div class="top">ひだまり</div><span class="day">予約したとき</span><div class="msg"><b>ご予約を承りました</b>12月25日（金）13:00〜<br>リッチ・約120分<br>お待ちしております。</div><span class="day">前日</span><div class="msg"><b>明日のご予約のお知らせ</b>12月25日（金）13:00〜<br>ご都合が悪くなった場合はご連絡ください。</div></div></div><h3><span>3</span>LINEに知らせが届く</h3><p>予約の内容と前日のお知らせが、お客様のLINEに届きます。（文面は例です）</p></li>
    </ol>
  </div>
</section>`,
  kinds: `<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('お店の種類', 'お店の種類に合わせて')}
    <div class="prose reveal"><p>業種は問いません。予約を受けるお店や教室なら、それぞれの受け方に合わせて設定します。ここでは、サロンと飲食店を例にご紹介します。</p></div>
    <ul class="chips reveal" style="margin:0 0 34px"><li>サロン・美容室</li><li>飲食店</li><li>教室・スクール</li><li>スタジオ</li><li>整体</li><li>写真館</li><li>体験・ワークショップ</li><li>レンタルスペース</li></ul>
    <div class="kinds">
      <div class="kind reveal">
        <div class="kind-head">${img('il-salon', 600, 301)}<h3>サロン</h3></div>
        <ul>
          <li>コースとオプションの時間を足して、空いている枠だけを見せます</li>
          <li>施術のあとの片付けの時間を、自動で空けておけます</li>
          <li>会計・カルテ・売上まで、同じ画面で見られます</li>
        </ul>
        <div class="view">${img('s-salon-store', 780, 1560, 'サロンの予約一覧（デモ）')}</div>
        <div class="more-links"><a href="/demo/salon/both.html" target="_blank" rel="noopener">▶ サロンのデモを開く</a></div>
      </div>
      <div class="kind reveal">
        <div class="kind-head">${img('il-food', 600, 600)}<h3>飲食店</h3></div>
        <ul>
          <li>人数に合う卓が空いている時間だけを、予約できるようにします</li>
          <li>コースは前日まで、席だけなら当日も、と受付を分けられます</li>
          <li>大人数のときは、複数の卓をまとめて一つの予約にできます</li>
        </ul>
        <div class="view">${img('s-food-day', 1600, 1280, '卓ごとの予約の表（デモ）')}</div>
        <div class="more-links"><a href="/demo/yoyaku-inshoku/both.html" target="_blank" rel="noopener">▶ 飲食店のデモを開く</a></div>
      </div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    ${head('お店の決まり', '予約の受け方は、お店ごとに決められます')}
    <div class="feature-grid">
      <div class="feature reveal"><h3>いつまで受け付けるか</h3><p>「前日まで」「開始の1時間前まで」など、準備の都合に合わせて受付の締切を決められます。</p></div>
      <div class="feature reveal"><h3>何分刻みで見せるか</h3><p>30分ごと、10分ごとなど、お客様に見せる開始時間の間隔を選べます。</p></div>
      <div class="feature reveal"><h3>片付けの時間</h3><p>予約と予約のあいだに、片付けや準備の時間を自動で空けておけます。</p></div>
      <div class="feature reveal"><h3>同じ時間に何組まで</h3><p>席や部屋の数、スタッフの人数に合わせて、重ねて受けられる予約の数を決められます。</p></div>
      <div class="feature reveal"><h3>いつもと違う営業時間</h3><p>早朝の着付けのような特別な日だけ、開ける時間を変えられます。</p></div>
      <div class="feature reveal"><h3>自動で確定か、確認してからか</h3><p>届いた予約をそのまま確定にするか、お店が確認してから確定にするかを選べます。</p></div>
    </div>
    <div class="more-links reveal"><a href="https://note.com/charm_puma6113/n/n3d795ebacdd9" target="_blank" rel="noopener">お店の要望をどう形にしたか（noteの記事）</a></div>
  </div>
</section>`,
  demoFood: `<div class="prose reveal" style="margin-top:28px">
      <p>席や卓を管理する形は、架空の焼肉店「炭火焼肉 ひなた」で試せます。人数を選んで予約すると、お店の承認待ちに届き、卓ごとの表で確かめられます。</p>
      <div class="more-links"><a href="/demo/yoyaku-inshoku/both.html" target="_blank" rel="noopener">▶ 飲食店のLINE予約のデモを開く</a></div>
    </div>`,
  oa: `<section id="line-official">
  <div class="wrap">
    <div class="oa reveal">
      <div class="eyebrow">LINE公式アカウント</div>
      <h2><span class="nb">公式LINEの構築・設定・</span><span class="nb">運用もご相談ください</span></h2>
      <p>予約の画面をつなぐだけでなく、土台になるLINE公式アカウントもお手伝いします。「まだ持っていない」「作ったけれど、ほとんど使えていない」というお店も、今の状態を見ながら一緒に整えます。</p>
      <div class="oa-grid">
        <div class="oa-card"><span class="k">構築</span><ul class="tick"><li>アカウントの作成</li><li>プロフィールと基本情報の登録</li><li>友だち追加のQRコードやリンクの用意</li></ul></div>
        <div class="oa-card"><span class="k">設定</span><ul class="tick"><li>リッチメニュー（画面下のボタン）の作成</li><li>あいさつメッセージ・自動応答の設定</li><li>予約・ホームページ・地図へのつなぎ込み</li></ul></div>
        <div class="oa-card"><span class="k">運用相談</span><ul class="tick"><li>お店で友だちを増やす方法</li><li>お知らせの内容と、配信のタイミング</li><li>LINEの料金プランの選び方</li></ul></div>
      </div>
      <p class="note">予約システムと一緒でも、LINE公式アカウントのことだけでもご相談いただけます。費用は内容に合わせてお見積りします。</p>
    </div>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('予約サイトとの使い分け', '予約サイトは、やめなくて大丈夫です')}
    <div class="split reveal">
      <div class="box"><h3>はじめてのお客様</h3><p>これまでどおり、予約サイトやSNS、お店の前を通って見つけてもらいます。</p></div>
      <div class="plus" aria-hidden="true">＋</div>
      <div class="box main"><h3>二回目からのお客様</h3><p>お店のLINEから直接予約してもらいます。お知らせもLINEで届くので、次の来店につなげやすくなります。</p></div>
    </div>
  </div>
</section>`,
  priceRow: `      <tr><th>LINE公式アカウントの<br>構築・設定・運用相談</th><td>内容に合わせてお見積りします。</td></tr>
`,
  after: `${flow('使い始めるまでの流れ', [
    ['ご相談', 'LINEかフォームから、今の予約の受け方をお聞かせください。ご相談とお見積りは無料です。宮崎県内のお店は対面でもオンラインでも、県外のお店はオンラインでご相談いただけます。'],
    ['ご提案・お見積り', 'お店に合う形と費用、使い始めるまでの目安をお伝えします。'],
    ['設定・お試し', 'メニューや営業時間を入れて、実際の画面を触りながら直していきます。'],
    ['使い始める', 'お店のLINEに予約のボタンを出して、受付を始めます。そのあとの相談もお受けします。'],
  ], 'メニューと料金、営業時間と定休日、お店で使うスマホ（パソコン・タブレットでも可）。LINE公式アカウントは、お持ちでなければ作成からお手伝いします。')}

${faq(lineFaqs)}`,
  faqs: lineFaqs,
};

// ---------- レジ（POS）・QRオーダー ----------
const posFaqs = [
  ['どんな業種のお店でも使えますか？', 'はい、業種は問いません。商品の会計も、時間で決まる料金も、お店の決まりに合わせて作れます。今の料金表と会計の流れを見せてください。'],
  ['今の料金ルールが複雑でも大丈夫ですか？', '会員区分、延長の刻み、パック料金、割引など、今のやり方を伺ったうえで、計算できる形にします。'],
  ['レジの機器も用意してもらえますか？', '必要なタブレットやレシートプリンタを、お店に合わせてご案内します。今お持ちの機器が使えるかどうかも確認します。'],
  ['パソコンやITに詳しくなくても大丈夫ですか？', '大丈夫です。専門用語はできるだけ使わずにご説明します。'],
  ['契約期間の縛りはありますか？', 'ありません。月額のサービスは、いつでもやめられます。'],
  ['どのくらいの期間でできますか？', '内容によって変わります。お見積りの際に、導入までの目安をお伝えします。'],
];
const pos = {
  hero: `<div class="lp-visual pos" aria-label="タブレットレジとQRオーダーの画面">
      <div class="tablet">${img('s-reg', 1920, 1200, 'タブレットレジの会計画面（見本）', false)}</div>
      ${`<div class="phone">${img('s-qr-phone', 760, 1380, 'スマホの注文画面（デモ）', false)}</div>`}
    </div>`,
  tags: `<ul class="lp-tags"><li>初期 <b>10万円〜</b></li><li>月額 <b>5,000円〜</b></li><li>契約期間の縛りなし</li></ul>`,
  before: `<section style="background:var(--bg-soft)">
  <div class="wrap">
    ${head('導入の前と後', '手書きの伝票と電卓から、タブレット1台へ')}
    <div class="ba">
      <div class="box before reveal"><div class="pic">${img('il-slips', 760, 540)}</div><span class="label">導入前</span><ul><li>伝票に手書きして、電卓で計算</li><li>請求し忘れに気づけない</li><li>閉店後に伝票を集めて、売上を集計</li><li>在庫の数は、オーナーしか分からない</li></ul></div>
      <div class="box after reveal"><div class="pic"><div class="tablet" style="max-width:370px">${img('s-reg-pay', 1920, 1200, 'お会計の画面（見本）')}</div></div><span class="label">導入後</span><ul class="tick"><li>商品やメニューを選べば、料金は自動で計算</li><li>会員の割引や時間制の料金も、まとめて会計</li><li>日報と月の集計は、開けばできている</li><li>在庫の数を、スタッフみんなで確かめられる</li></ul></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    ${head('お店の変化', '導入したお店で起きた変化')}
    <div class="nums">
      <div class="num reveal"><span>レジのお金が合わない日</span><b>無くなった</b></div>
      <div class="num reveal"><span>レジ締めの作業</span><b><small>1日</small> 30分 <small>短縮</small></b></div>
      <div class="num reveal"><span>請求し忘れ</span><b><small>月平均</small> 約3,000円<small>分</small></b><p class="note" style="margin-top:2px">が解消</p></div>
      <div class="num reveal"><span>発注の作業</span><b><small>月</small> 20時間 <small>短縮</small></b></div>
    </div>
    <p class="note reveal">※ ビリヤード店様1店舗で伺った内容です。効果はお店によって変わります。</p>
    <div class="more-links reveal"><a href="https://note.com/charm_puma6113/n/n3d6e3b9690b0" target="_blank" rel="noopener">このレジを作ったときの話（noteの記事）</a></div>
  </div>
</section>`,
  screens: `<div class="screens">
      <figure class="reveal"><div class="tablet">${img('s-reg', 1920, 1200, '会計の画面（見本）')}</div><figcaption>会計。商品やメニューを選ぶだけで、合計が出ます</figcaption></figure>
      <figure class="reveal"><div class="tablet">${img('s-reg-report', 1920, 1200, '売上の画面（見本）')}</div><figcaption>売上。日ごとと、分類ごとの内訳</figcaption></figure>
      <figure class="reveal"><div class="tablet">${img('s-pos', 1920, 1200, '時間制のお店の台一覧の画面（デモ）')}</div><figcaption>時間制のお店の例。台ごとの時間と料金</figcaption></figure>
    </div>
    <p class="note reveal">画面は架空のお店の見本です。</p>`,
  stock: `<section>
  <div class="wrap">
    <div class="media">
      <div class="reveal">${img('il-stock', 560, 618)}</div>
      <div class="reveal">
        <div class="eyebrow">在庫と発注</div>
        <h2>在庫と発注も、レジと一緒に</h2>
        <p>商品を会計すると、在庫の数も一緒に減っていきます。棚を数えて紙に書き写さなくても、今の数をレジの画面で確かめられます。</p>
        <p>仕入れた分を登録しておけば、何をどれだけ頼むかも、その場で決められます。在庫の管理が必要ないお店では、外した形でお作りします。</p>
      </div>
    </div>
  </div>
</section>

<section style="background:var(--bg-soft)">
  <div class="wrap">
    <div class="media">
      <div class="reveal">${img('il-purse', 480, 480)}</div>
      <div class="reveal">
        <div class="eyebrow">お店の種類</div>
        <h2>お店の種類は問いません</h2>
        <p>商品の数で決まる会計も、時間で決まる料金も、お店の決まりに合わせて作ります。</p>
        <ul class="chips"><li>物販・雑貨</li><li>サロン</li><li>教室・スクール</li><li>体験・ワークショップ</li><li>飲食店</li><li>レンタルスペース</li><li>コワーキング</li><li>ビリヤード・ダーツ</li></ul>
      </div>
    </div>
  </div>
</section>`,
  qrSteps: `<ol class="steps3 mixed" style="margin-top:44px">
      <li class="reveal"><div class="shot">${img('il-qr', 560, 530)}</div><h3><span>1</span>席のQRコードを読む</h3><p>お客様のスマホにメニューが開きます。アプリを入れてもらう必要はありません。</p></li>
      <li class="reveal"><div class="shot">${img('s-qr-kitchen', 1200, 900, '厨房に届く伝票（デモ）')}</div><h3><span>2</span>厨房に伝票が届く</h3><p>料理とドリンクに分けて表示でき、時間のたった伝票は色で分かります。</p></li>
      <li class="reveal"><div class="shot">${img('s-qr-register', 1648, 1240, 'レジの会計画面（デモ）')}</div><h3><span>3</span>レジで会計する</h3><p>卓ごとの合計がそのまま出ます。まだ出していない品があれば知らせます。</p></li>
    </ol>`,
  after: `${flow('使い始めるまでの流れ', [
    ['ご相談', 'LINEかフォームから、今の会計の流れをお聞かせください。ご相談とお見積りは無料です。'],
    ['ご提案・お見積り', '料金の決まりや使う機能を伺い、必要な機器と費用、導入までの目安をお伝えします。'],
    ['作りながら確認', '実際の画面を触っていただき、お店のやり方に合うまで直していきます。'],
    ['お店で使い始める', '機器をつないで、会計の練習をしてから始めます。そのあとの相談もお受けします。'],
  ], '料金表、今お使いの伝票やレジの写真、商品やメニューの一覧。写真はLINEで送っていただけます。')}

${faq(posFaqs)}`,
  faqs: posFaqs,
};

const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const gyomu = require('./gyomu-sections.cjs')({ img, head, faq, flow }); // 業務システム
const claude = require('./claude-sections.cjs')({ head, faq, flow }); // Claude Codeの導入支援
const ai = require('./ai-sections.cjs')({ img, head, faq, flow }); // 社員のAI活用支援
const kicho = require('./kicho-sections.cjs')({ head, faq, flow }); // 記帳代行
const excel = require('./excel-sections.cjs')({ head, faq, flow }); // マクロ修理
module.exports = { line, pos, gyomu, claude, ai, kicho, excel, faqLd };
