// お試し用の架空の会社。人物も回答もすべて作り物
(function(root){
'use strict';
const people=[
  ['sato','佐藤 花子','営業部'],['suzuki','鈴木 一郎','営業部'],['takahashi','高橋 美咲','企画部'],['tanaka','田中 健太','製造部'],
  ['ito','伊藤 さくら','総務部'],['watanabe','渡辺 大輔','製造部'],['kobayashi','小林 直樹','製造部'],['yamamoto','山本 葵','総務部']
].map(([id,name,dept])=>({id,name,dept}));
const assign={
  sato:{self:true,boss:['takahashi'],peer:['suzuki','ito'],sub:['watanabe']},
  suzuki:{self:true,boss:['takahashi'],peer:['sato','tanaka'],sub:[]},
  tanaka:{self:true,boss:['takahashi'],peer:['sato','suzuki','ito','yamamoto'],sub:['watanabe','kobayashi']}
};
const A=(s,good='',more='')=>({scores:[...s].map(Number),good,more,done:true});
const answers={
  'sato>sato':A('4443443334'),
  'sato>takahashi':A('3454434354','お客様の話を最後まで聞いてから提案していて、見習いたいです。','考えがまとまる前でも、早めに相談してもらえると動きやすいです。'),
  'sato>ito':A('4355443445','忙しい時期に、書類の確認を手伝ってくれて助かりました。'),
  'sato>watanabe':A('3354543345','質問すると、手を止めて聞いてくれます。','打ち合わせの最後に、決まったことをまとめてもらえると助かります。'),
  // 田中さんの結果は、紹介ページに載せた数字と同じになる（テストで確かめている）
  'tanaka>tanaka':A('4443434433'),
  'tanaka>takahashi':A('4354434454','遅れそうな作業を前日に知らせてくれて、予定を組み直せました。','打ち合わせで、考えを先に言ってもらえると早く決められます。'),
  'tanaka>sato':A('3454444545','難しい事情を、分かりやすい言葉で説明してくれました。'),
  'tanaka>ito':A('4344344444','備品の置き場所を見直してくれて、探す時間が減りました。','頼みごとは、期限も一緒に書いてもらえると助かります。'),
  'tanaka>yamamoto':A('3344434444','困っていたときに、先に声をかけてくれました。'),
  'tanaka>watanabe':A('3355444444','手順を変えた理由まで教えてくれるので、納得して動けます。','途中の進み具合も、もう少し知りたいです。'),
  'tanaka>kobayashi':A('4454334544','最後まで話を聞いてくれるので、相談しやすいです。'),
  'suzuki>takahashi':A('4433443433','見積もりの直しが早くて助かりました。')
};
const make=()=>JSON.parse(JSON.stringify({v:2,company:'みどり工房',when:'2026年12月',people,assign,answers,next:{},late:{},closed:false}));
if(typeof module!=='undefined')module.exports=make;else root.KoetabaSample=make;
})(this);
