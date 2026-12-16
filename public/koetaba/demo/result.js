// 結果シート（本人の画面）。K.result が返したものだけを使い、回答は読まない
(function(){
'use strict';
const K=Koetaba,app=document.getElementById('app'),st=Store.load();
// 締め切る前は本物の結果を出さない。かわりに、初めから入っている回答だけの見本を見せる
const demo=!st.closed,src=demo?Object.assign(KoetabaSample(),{closed:true}):st;
const list=K.targets(src),person=id=>src.people.find(p=>p.id===id),sei=id=>K.callName(src,id);
const f=n=>n.toFixed(1);

function chart(items,others){
  const bar=(c,v,name)=>v===null?h('span',{class:'none'},`${name}：出せません`):h('span',{class:'bar '+c,style:`--v:${v}`},h('i',{}),h('span',{class:'vh'},name),f(v));
  return h('div',{class:'plot'},
    h('ul',{class:'sbars'},items.map(i=>h('li',{},h('span',{class:'label'},i.name),
      h('span',{class:'track'},bar('',i.self,'自己評価'),others&&bar('o',i.others,'周囲の評価'))))),
    h('p',{class:'axis','aria-hidden':'true'},[0,1,2,3,4,5].map(n=>h('span',{style:`--n:${n}`},String(n)))));
}
function groups(items){
  const ids=K.GROUPS.filter(g=>items.some(i=>i.groups.some(x=>x.id===g)));
  if(!ids.length)return null;
  const val=(i,g)=>{const x=i.groups.find(y=>y.id===g);return x?f(x.value):'−'};
  return h('div',{class:'groups'},h('table',{},
    h('caption',{},`${K.MIN}人以上が答えた区分の平均`),
    h('thead',{},h('tr',{},h('td',{}),items.map(i=>h('th',{scope:'col'},i.name)))),
    h('tbody',{},ids.map(g=>h('tr',{},h('th',{scope:'row'},K.GROUP_NAMES[g]),items.map(i=>h('td',{},val(i,g))))))));
}
function gapText(items){
  if(!items.some(i=>i.self!==null&&i.others!==null))return '自己評価と周囲の評価を比べられる項目が、ありませんでした。';
  const g=K.gap(items);
  if(!g)return '自己評価と周囲の評価に、大きな差はありませんでした。';
  const d=f(Math.abs(g.diff));
  return g.diff>0?`差がいちばん大きいのは「${g.name}」。自分で思うより、周りは${d}高く見ています。`
    :`差がいちばん大きいのは「${g.name}」。周りの見え方は、自己評価より${d}低めです。`;
}
const box=(c,t,sub,qs,some)=>h('section',{class:c},h('h3',{},t),h('p',{class:'b-sub'},sub),
  qs.length?h('ul',{class:'dots'},qs.map(q=>h('li',{},K.QUESTIONS[q].text))):h('p',{},some?'点の差が小さく、選べませんでした。':`点をつけた人が${K.MIN}人に満たず、選べませんでした。`));
const says=(t,a)=>a.length>0&&[h('h4',{},t),h('ul',{},a.map(x=>h('li',{},`「${x}」`)))];

function sheet(id){
  const p=person(id),r=K.result(src,id),few=r.status==='few';
  if(!st.next)st.next={};
  const next=h('textarea',{id:'next',rows:'2',maxlength:'120',placeholder:'例：打ち合わせの最初に、自分の考えを一言伝える',value:st.next[id]||'',oninput:e=>{st.next[id]=e.target.value;Store.save()}});
  return h('article',{class:'sheet'},
    h('header',{},h('p',{class:'kicker'},'360度評価'),h('h1',{tabindex:'-1'},'結果シート'),
      h('p',{class:'meta'},`${p.name}さん（架空） / ${p.dept} / ${src.when}`)),
    h('div',{class:'c-head'},h('h2',{},few?'自己評価（5点満点）':'自己評価と周囲の評価（5点満点）'),
      !few&&h('p',{class:'legend'},h('span',{},h('i',{}),'自己評価'),h('span',{class:'o'},h('i',{}),`周囲の評価（${r.n}人）`))),
    few&&h('p',{class:'care'},`周囲の回答が${K.MIN}人に満たなかったため、周囲の点数とコメントは出していません。誰の回答か分かってしまうのを防ぐためです。`),
    few&&r.items.every(i=>i.self===null)?h('p',{},'自己評価も届いていません。'):chart(r.items,!few),
    !few&&h('p',{class:'gap'},gapText(r.items)),
    !few&&groups(r.items),
    !few&&h('div',{class:'two'},box('strong','強み','周りの点が高かった行動',r.strong,r.items.some(i=>i.others!==null)),box('grow','伸びしろ','比べると低めだった行動',r.grow,r.items.some(i=>i.others!==null))),
    !few&&h('section',{class:'says'},h('h3',{},'周囲からのコメント'),
      r.good.length+r.more.length?[says('助かった行動',r.good),says('こうするともっと良い',r.more)].flat():h('p',{},'今回、コメントはありませんでした。')),
    !few&&h('section',{class:'next'},h('label',{for:'next'},'次に試すこと',h('small',{},'自分で1つだけ決めて書く')),next),
    h('p',{class:'end'},h('span',{},few?'':`${K.MIN}人に満たない区分は「周囲」にまとめています。誰が書いたかは探さないでください。`),h('b',{},'※ 架空のデータです')));
}
function draw(move){
  const want=location.hash.slice(1),id=list.includes(want)?want:list.includes('tanaka')?'tanaka':list[0];
  document.title=`${sei(id)}さんの結果シート（お試し）｜こえたば`;
  app.replaceChildren(
    h('aside',{class:'r-side'},
      h('h2',{},'本人に渡す、',h('span',{class:'nb'},'やさしい結果シート')),
      h('ul',{class:'r-points'},h('li',{},'自己評価と周囲の評価を並べて表示'),h('li',{},'強みから先に伝えます'),h('li',{},'回答者の名前は載せません')),
      h('nav',{'aria-label':'シートを選ぶ'},h('p',{},'誰のシートを見ますか（架空）'),
        h('div',{class:'tabs'},list.map(x=>h('a',{href:'#'+x,'aria-current':x===id&&'page'},sei(x)+'さん')))),
      demo&&h('p',{class:'r-note'},h('b',{},'これは見本です。'),'まだ締め切っていないため、初めから入っている回答だけで作っています。あなたの答えを入れて見るには、',h('a',{href:'status.html'},'回答状況で締め切ります'),'。'),
      !Store.saved&&h('p',{class:'r-note'},'このブラウザでは保存できません。')),
    sheet(id),
    K.result(src,id).status==='few'?h('aside',{class:'r-talk'},h('h2',{},'このシートについて'),
      h('p',{},`周囲の${K.MIN}人以上が答えると、点数とコメントが載ります。次の回は、${K.MIN}人より少し多めに頼んでおくと安心です。`)):
    h('aside',{class:'r-talk'},
      h('h2',{},'話すときの順番'),
      h('ol',{},h('li',{},h('b',{},'強みから読む'),'周りが助かっている行動を、先に話します。'),
        h('li',{},h('b',{},'差を話す'),'点の高い低いより、見え方の違いを話題にします。'),
        h('li',{},h('b',{},'次を1つ決める'),'本人が、自分の言葉で書きます。')),
      h('button',{type:'button',class:'btn',onclick:()=>print()},'印刷・PDFに保存'),
      h('p',{class:'r-want'},'自分の会社でも使ってみたい方へ。',h('a',{href:'../index.html#news'},'正式に始まったら知らせてもらう'))));
  if(move){const t=app.querySelector('.sheet h1');t.focus({preventScroll:true});scrollTo(0,0)}
}
addEventListener('hashchange',()=>draw(true));
draw();
})();
