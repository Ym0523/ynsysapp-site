// 回答画面。お試しでは、触る人は「鈴木 一郎さん」として答える
(function(){
'use strict';
const K=Koetaba,ME='suzuki',app=document.getElementById('app');
const st=Store.load(),person=id=>st.people.find(p=>p.id===id);
const Q=K.QUESTIONS.length,STATUS={none:'未回答',doing:'途中',done:'済み'};
let target=null,step=0; // step 0〜9＝質問、10＝コメント、11＝確認、12＝送信後
let fromCheck=false;

const isSelf=()=>target===ME;
const sei=p=>K.callName(st,p.id);
const ans=()=>st.answers[K.key(target,ME)];
const about=()=>isSelf()?'自分について':`${sei(person(target))}さん（架空）について`;
const who=()=>isSelf()?'自分の見え方と、周りの見え方を比べます':'あなたの名前は本人に見せません';

function show(...kids){
  app.replaceChildren(...kids.filter(Boolean));
  app.scrollTop=0;window.scrollTo(0,0);
  app.querySelector('[data-focus]')?.focus({preventScroll:true});
}
const title=(text,tag='h1')=>h(tag,{tabindex:'-1','data-focus':true},text);
const note=t=>h('p',{class:'foot'},t);
const saveNote=()=>Store.saved?null:h('p',{class:'warn',role:'alert'},'このブラウザでは保存できません。閉じると、答えた内容が消えます。');

function list(){
  target=null;document.title='スマホで答える（お試し）｜こえたば';
  const mine=K.pairs(st).filter(p=>p.rater===ME).sort((a,b)=>(a.target===ME)-(b.target===ME));
  const left=mine.filter(p=>K.statusOf(st,p.target,ME)!=='done').length;
  show(
    h('div',{class:'intro'},
      h('p',{class:'kicker'},`${st.company}（架空）`),
      title([h('span',{class:'nb'},'鈴木 一郎さんとして'),h('span',{class:'nb'},'答えてみる')]),
      h('p',{},st.closed?'回答は締め切られています。':!mine.length?'鈴木さんに頼まれている回答はありません。「人の登録と割り当て」で、評価する人に鈴木さんを加えると答えられます。':left?`あと${left}件あります。1件5〜10分が目安です。`:'すべて答え終わりました。ありがとうございました。')),
    h('ul',{class:'targets'},mine.map(p=>{
      const s=K.statusOf(st,p.target,ME),t=person(p.target),off=s==='done'||st.closed;
      return h('li',{},h('button',{type:'button',class:'target',disabled:off,onclick:()=>start(p.target)},
        h('span',{class:'ava','aria-hidden':'true'},t.name[0]),
        h('span',{class:'t-name'},p.target===ME?'自分について':`${t.name}さん`,h('small',{},p.target===ME?'自己評価':t.dept)),
        h('span',{class:'tag '+s},STATUS[s])));
    })),
    h('div',{class:'rule'},h('h2',{},'答える前に'),h('ul',{},
      h('li',{},'性格ではなく、仕事で見た行動を思い出して選びます。'),
      h('li',{},'見たことがなければ「分からない」で大丈夫です。'),
      h('li',{},'周りの回答が3人に満たないときは、点数もコメントも本人に出しません。'))),
    !left&&h('a',{class:'btn',href:mine.length?'index.html':'assign.html'},mine.length?'目次へ戻る':'人の登録と割り当てへ'),
    saveNote());
}
function start(id){
  target=id;const k=K.key(id,ME);
  if(!st.answers[k])st.answers[k]=K.blank();
  const i=ans().scores.indexOf(null);
  fromCheck=false;step=i<0?(isSelf()?11:10):i;draw();
}
function head(n){
  return [h('div',{class:'q-head'},h('p',{},about()),h('p',{class:'count'},n<Q?`${n+1} / ${Q}`:n===Q?'コメント':'確認')),
    h('div',{class:'meter','aria-hidden':'true'},h('i',{style:`width:${Math.min(n+1,Q)/Q*100}%`}))];
}
const back=to=>h('button',{type:'button',class:'back',onclick:to},fromCheck?'変えずに確認へ戻る':step===0?'相手を選ぶ画面へ戻る':'前へ戻る');

function question(){
  const q=K.QUESTIONS[step],a=ans();
  const err=h('p',{class:'err',role:'alert'});
  const form=h('form',{class:'q',novalidate:true,onsubmit:e=>{
      e.preventDefault();const v=new FormData(form).get('s');
      if(v===null){err.textContent='どれか1つ選んでください。迷うときは「分からない」でも大丈夫です。';form.querySelector('input').focus();return}
      a.scores[step]=Number(v);Store.save();
      if(fromCheck){fromCheck=false;step=11}else step+=step===Q-1&&isSelf()?2:1;
      draw();
    }},
    h('fieldset',{},
      h('legend',{tabindex:'-1','data-focus':true},h('span',{class:'q-no'},`質問 ${step+1}`),h('span',{class:'q-text'},q.text)),
      h('div',{class:'opts'},K.SCALE.map(([v,t])=>h('label',{class:v?'opt':'opt dk'},
        h('input',{type:'radio',name:'s',value:String(v),checked:a.scores[step]===v,onchange:()=>{err.textContent='';if(!fromCheck){a.scores[step]=v;Store.save()}}}),h('span',{},t))))),
    err,
    h('button',{class:'btn',type:'submit'},fromCheck?'直して確認へ戻る':'次へ'));
  show(...head(step),form,
    back(()=>{if(fromCheck){fromCheck=false;step=11;draw()}else if(step===0)list();else{step--;draw()}}),note(who()),saveNote());
}
function comment(){
  const a=ans();
  const area=(f,label,ok,ng)=>h('div',{class:'field'},
    h('label',{for:f},label,h('small',{},'任意')),
    h('p',{class:'ex',id:f+'-ex'},h('b',{},'例'),ok,h('br'),h('b',{class:'ng'},'避けたい例'),ng),
    h('textarea',{id:f,rows:'3',maxlength:'300','aria-describedby':f+'-ex',value:a[f],oninput:e=>{a[f]=e.target.value;Store.save()}}));
  show(...head(Q),
    title('短いコメント'),h('p',{class:'sub'},'どちらも、書かなくても進めます。'),
    area('good','助かった行動','「急な変更を、その日のうちに知らせてくれた」','「いい人」'),
    area('more','こうするともっと良い','「会議の前に資料があると、意見を出しやすい」','「だらしない」'),
    h('p',{class:'care'},'コメントは、書いたとおりに本人へ届きます。2人だけの出来事や、いつもの口ぐせを書くと、誰が書いたか推測されることがあります。'),
    h('button',{class:'btn',type:'button',onclick:()=>{fromCheck=false;step=11;draw()}},'確認へ進む'),
    !fromCheck&&back(()=>{step=Q-1;draw()}),saveNote());
}
function check(){
  const a=ans(),label=v=>(K.SCALE.find(s=>s[0]===v)||[0,'未回答'])[1];
  const edit=i=>()=>{step=i;fromCheck=true;draw()};
  const row=(i,t,v)=>h('li',{},h('button',{type:'button',onclick:edit(i)},h('span',{class:'c-q'},t),h('span',{class:'c-a'},v),h('span',{class:'c-e'},'直す')));
  const err=h('p',{class:'err',role:'alert'});
  show(...head(Q+1),title('この内容で送りますか'),
    h('ol',{class:'check'},K.QUESTIONS.map((q,i)=>row(i,q.text,label(a.scores[i]))),
      !isSelf()&&row(Q,'助かった行動',a.good.trim()||'（なし）'),
      !isSelf()&&row(Q,'こうするともっと良い',a.more.trim()||'（なし）')),
    h('p',{class:'care'},'送ったあとは、見直しも変更もできません。'),err,
    h('button',{class:'btn',type:'button',onclick:()=>{
      try{K.submit(st,target,ME)}catch(e){err.textContent=e.message+'。';return}
      Store.save();step=12;draw();
    }},'送る'),
    h('button',{type:'button',class:'back',onclick:list},'あとで送る（途中のまま残す）'),saveNote());
}
function thanks(){
  const next=K.pairs(st).find(p=>p.rater===ME&&K.statusOf(st,p.target,ME)!=='done');
  show(h('div',{class:'thanks'},
    h('img',{src:'../assets/mark.svg',alt:'',width:'112',height:'112'}),
    title([h('span',{class:'nb'},'答えてくれて'),h('span',{class:'nb'},'ありがとうございました')]),
    h('p',{},isSelf()?'自己評価は、周囲の評価と並べて結果シートに載ります。':'担当者に分かるのは、あなたの残りの件数と、途中かどうかだけです。点数もコメントも担当者には見えません。'),
    h('p',{class:'small'},'これはお試しです。回答はこのブラウザの中にだけ残り、どこにも送られていません。')),
    next&&h('button',{class:'btn',type:'button',onclick:()=>start(next.target)},next.target===ME?'次は自分について答える':`次は${sei(person(next.target))}さんについて答える`),
    h('button',{type:'button',class:'back',onclick:list},'一覧へ戻る'),saveNote());
}
function draw(){
  document.title=(step<Q?`質問${step+1}`:step===Q?'コメント':step===11?'確認':'送信しました')+'｜こえたば（お試し）';
  (step<Q?question:step===Q?comment:step===11?check:thanks)();
}
list();
})();
