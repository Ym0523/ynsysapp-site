// 回答状況（担当者の画面）。K.progress と K.short だけを使い、回答の中身は読まない
(function(){
'use strict';
const K=Koetaba,app=document.getElementById('app'),dlg=document.getElementById('dlg');
const st=Store.load(),person=id=>st.people.find(p=>p.id===id),sei=id=>K.callName(st,id);
const names=ids=>ids.map(id=>sei(id)+'さん').join('、');
const TAG={none:'未回答',doing:'途中'};

function open(title,...kids){
  dlg.replaceChildren(h('h2',{id:'dlg-t',tabindex:'-1',autofocus:true},title),...kids.flat().filter(Boolean));
  dlg.showModal();
}
const close=(t='閉じる')=>h('button',{type:'button',class:'back',onclick:()=>dlg.close()},t);

function remind(p){
  const left=p.total-p.done;
  const area=h('textarea',{rows:'6',readonly:true,'aria-label':'声かけの文面',value:`${sei(p.id)}さん、お疲れさまです。\n360度評価の回答が、あと${left}件残っています。\n1件5〜10分ほどです。手の空いたときにお願いします。\n「分からない」と答えても大丈夫です。`});
  const msg=h('p',{class:'done-msg',role:'status'});
  open(`${sei(p.id)}さんへの声かけ`,
    h('p',{},'ここからは送りません。コピーして、いつもの連絡方法で送ってください。'),area,
    h('button',{type:'button',class:'btn',onclick:async()=>{
      try{await navigator.clipboard.writeText(area.value);msg.textContent='コピーしました。'}
      catch{area.focus();area.select();msg.textContent='コピーできませんでした。文面を選んであるので、手でコピーしてください。'}
    }},'文面をコピー'),msg,close());
}
function confirmClose(){
  const p=K.progress(st),few=K.short(st),left=p.total-p.done;
  open('回答を締め切りますか',
    h('p',{},left?`まだ${left}件の回答が残っています。締め切ると、もう答えられません。`:'すべての回答がそろっています。締め切ると結果シートができます。'),
    few.length&&h('p',{class:'care'},`${names(few)}は、周囲の回答が${K.MIN}人に満たないおそれがあります。満たないと、周囲の点数もコメントも出せません。`),
    h('p',{class:'small'},'締め切りは取り消せません。開け直せると、増えた1件の中身が前後の見比べで分かってしまうためです。'),
    h('button',{type:'button',class:'btn',onclick:()=>{st.closed=true;Store.save();dlg.close();draw(true)}},'締め切る'),
    close('まだ締め切らない'));
}

function draw(focus){
  const p=K.progress(st),left=p.total-p.done,pct=p.total?Math.floor(p.done/p.total*100):0;
  const wait=p.people.filter(x=>x.done<x.total),fin=p.people.filter(x=>x.total&&x.done===x.total);
  const tile=(c,t,n)=>h('div',{class:'tile '+c},h('p',{},h('i',{}),t),h('b',{},String(n),h('small',{},' 件')));
  const rate=h('section',{class:'panel'},
    h('h2',{},'全体の回答率'),
    h('div',{class:'donut',style:`--p:${pct}`,role:'img','aria-label':`回答済み ${pct}％`},h('b',{},pct+'%')),
    h('div',{class:'tiles'},tile('ok','回答済み',p.done),tile('no','未回答',left)),
    h('p',{},`頼んだ${p.total}件のうち、${p.done}件が届いています。1件は、1人が1人について答えたぶんです。`));
  const row=x=>h('li',{},
    h('span',{class:'ava','aria-hidden':'true'},person(x.id).name[0]),
    h('b',{},K.fullName(st,x.id)),
    h('span',{class:'left'},`あと${x.total-x.done}件`,h('small',{},TAG[x.status])),
    h('button',{type:'button',class:'btn',onclick:()=>remind(x),'aria-label':`${K.fullName(st,x.id)}さんへの声かけの文面`},'声かけの文面'));
  const waiting=h('section',{class:'panel'},
    h('header',{},h('h2',{},'まだ答え終わっていない人'),h('span',{},`${wait.length}人（架空）`)),
    wait.length?h('ul',{class:'wait'},wait.map(row)):h('p',{class:'empty'},p.total?'全員が答え終わりました。':['まだ誰にも回答を頼んでいません。',h('a',{href:'assign.html'},'人の登録と割り当てへ')]),
    fin.length&&h('p',{class:'fin'},h('b',{},'答え終わった人'),names(fin.map(x=>x.id))));
  const few=K.short(st);
  const sheets=h('section',{class:'panel'},
    h('header',{},h('h2',{tabindex:'-1','data-focus':true},'締め切りました'),h('span',{},'結果シートができています')),
    h('ul',{class:'wait sheets'},K.targets(st).map(id=>h('li',{},
      h('span',{class:'ava','aria-hidden':'true'},person(id).name[0]),h('b',{},K.fullName(st,id)),
      h('span',{class:'left'},few.includes(id)?'シートで確認':'結果あり'),
      h('a',{class:'btn',href:'result.html#'+id,'aria-label':`${K.fullName(st,id)}さんとしてシートを開く`},'本人として開く')))),
    h('p',{class:'fin'},'結果シートを開けるのは本人だけ、という作りです。お試しでは、本人になったつもりで開けます。'));
  const lock=h('section',{class:'lock'},h('img',{src:'../assets/lock.svg',alt:'',width:'74',height:'74'}),
    h('div',{},h('h2',{},'回答の中身は、担当者にも見えません'),h('p',{},'この画面で分かるのは、人ごとの残りの件数と、途中かどうかだけです。')));
  const act=st.closed||!p.total?null:h('div',{class:'act'},h('button',{type:'button',class:'btn',onclick:confirmClose},'回答を締め切る'),
    h('p',{class:'small'},'締め切るまで、結果は誰にも出ません。'));
  app.replaceChildren(rate,h('div',{class:'col'},...[st.closed?sheets:waiting,lock,act,
    Store.saved?null:h('p',{class:'warn',role:'alert'},'このブラウザでは保存できません。ほかの画面に移ると、最初の状態に戻ります。')].filter(Boolean)));
  if(focus)app.querySelector('[data-focus]')?.focus();
}
draw();
})();
