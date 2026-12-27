// アクセス解析（Google アナリティクス 4）
// GA_ID が空のあいだは何もしない。発行された測定ID（G-から始まる）を入れると動き出す
(function () {
  var GA_ID = 'G-7N1ZYWWHNX';
  if (!GA_ID) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID);
  // Google 広告の計測（広告から来た人が問い合わせたかを数える）。2026-12-27 追加
  gtag('config', 'AW-18659328819');
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  // 問い合わせにつながる操作を数える
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('lin.ee/') !== -1) {
      gtag('event', 'line_click', { link_url: href, page_path: location.pathname });
      gtag('event', 'conversion', { send_to: 'AW-18659328819/jHJrCI7q6dUdELOGu8FF' }); // Google広告「LINEボタンクリック」
    } else if (href.indexOf('mailto:') === 0) {
      gtag('event', 'mail_click', { page_path: location.pathname });
    }
  });
  // フォームの送信が成功したとき（index.html の送信処理が知らせる）
  window.addEventListener('yodakiya:contact-sent', function (ev) {
    gtag('event', 'generate_lead', { method: 'form', form_type: (ev.detail && ev.detail.type) || '' });
    gtag('event', 'conversion', { send_to: 'AW-18659328819/gG8yCIvq6dUdELOGu8FF' }); // Google広告「HPフォーム送信」
  });
})();
