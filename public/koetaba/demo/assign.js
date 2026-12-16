// 人の登録と割り当て（担当者の画面）。変更はすべて core.js の関数を通す。回答の中身は読まない
(function(){
'use strict';
const K=Koetaba,app=document.getElementById('app'),dlg=document.getElementById('dlg'),msg=document.getElementById('msg');
const st=Store.load(),person=id=>st.people.find(p=>p.id===id),call=id=>K.callName(st,id)+'さん';
const EXAMPLE='森 あかり\t営業部\n林 大地\t製造部\n石川 結衣\t総務部';
let sel=st.people[0]?.id,timer;

const say=t=>{msg.textContent=t;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',Math.max(8000,t.length*200))};
// 変更して、保存して、描き直す。focus は描き直したあとに操作を続ける場所
function change(f,text,focus){
  try{f()}catch(e){draw(focus);say(e.message+'。');return}
  Store.save();draw(focus);say(text);
}
function open(title,...kids){
  msg.textContent='';dlg.replaceChildren(h('h2',{id:'dlg-t',tabindex:'-1',autofocus:true},title),...kids.flat().filter(Boolean));dlg.showModal();
}
const close=(t='やめる')=>h('button',{type:'button',class:'back',onclick:()=>dlg.close()},t);

function paste(){
  const out=h('div',{class:'found','aria-live':'polite'}),go=h('button',{type:'button',class:'btn',disabled:true});
  let r={add:[]};
  const read=()=>{
    r=K.parsePeople(area.value,st);
    out.replaceChildren(...[
      r.add.length&&h('p',{},h('b',{},`${r.add.length}人を読み取りました`),r.add.map(p=>p.dept?`${p.name}（${p.dept}）`:p.name).join('、')),
      r.dup.length&&h('p',{},`同じ名前と部署があるため、加えません：${r.dup.join('、')}`),
      r.bad.length&&h('p',{},`名前か部署が長すぎる、または${K.PEOPLE_MAX}人を超えるため、加えません：${r.bad.length}行`)].filter(Boolean));
    go.disabled=!r.add.length;go.textContent=r.add.length?`${r.add.length}人を登録する`:'登録する';
  };
  const area=h('textarea',{id:'paste',rows:'6',placeholder:'森 あかり、営業部','aria-describedby':'paste-ex',oninput:read});
  go.onclick=()=>{const n=r.add.length;dlg.close();change(()=>K.addPeople(st,r.add),`${n}人を登録しました。`,'#add-people')};
  open('名前をまとめて登録',
    h('p',{id:'paste-ex'},'1行に1人ずつ。名前のあとに読点かタブで区切って、部署も書けます。表計算の2列を、そのまま貼り付けられます。'),
    h('p',{class:'care'},'お試しでは、実在の人の名前を入れないでください。'),
    h('label',{for:'paste',class:'lab'},'名前と部署'),area,
    h('button',{type:'button',class:'back',onclick:()=>{area.value=EXAMPLE;read()}},'架空の名前の例を入れる'),out,go,close());
  read();
}
function pick(g){
  const t=person(sel),used=new Set([sel,...K.ratersOf(st,sel).map(r=>r.id)]);
  const rest=st.people.filter(p=>!used.has(p.id)).sort((a,b)=>(b.dept===t.dept)-(a.dept===t.dept)); // 同じ部署の人を先に
  const go=h('button',{type:'submit',class:'btn',disabled:true},'加える');
  const form=h('form',{onchange:()=>{const n=form.querySelectorAll(':checked').length;go.disabled=!n;go.textContent=n?`${n}人を加える`:'加える'},onsubmit:e=>{
      e.preventDefault();const ids=[...form.querySelectorAll(':checked')].map(x=>x.value);dlg.close();
      change(()=>ids.forEach(id=>K.addRater(st,sel,g,id)),`${K.GROUP_NAMES[g]}に${ids.length}人を加えました。`,'#add-'+g);
    }},
    h('ul',{class:'picks'},rest.map(p=>h('li',{},h('label',{},h('input',{type:'checkbox',value:p.id}),h('span',{},p.name),h('small',{},p.dept))))),go);
  open(`${call(sel)}の${K.GROUP_NAMES[g]}を選ぶ`,
    rest.length?h('p',{},`${call(sel)}から見て${K.GROUP_NAMES[g]}にあたる人です。何人でも選べます。`):h('p',{},'選べる人が残っていません。先に人を登録してください。'),
    rest.length&&form,close());
}
function confirmRemove(id){
  const n=K.pairs(st).filter(p=>p.target===id||p.rater===id).length;
  open(`${call(id)}を一覧から消しますか`,
    h('p',{},n?`頼んでいる回答${n}件の割り当ても消えます。もう届いている回答があれば、それも消えます。`:'まだ何も頼んでいない人です。'),
    h('p',{class:'small'},'取り消しはできません。'),
    h('button',{type:'button',class:'btn',onclick:()=>{const name=call(id);dlg.close();change(()=>{K.removePerson(st,id);sel=st.people[0]?.id;app.dataset.view='list'},`${name}を一覧から消しました。`,'#add-people')}},'消す'),close());
}
function ask(){
  const thin=K.thin(st),area=h('textarea',{rows:'7',readonly:true,'aria-label':'お願いの文面',value:'みなさん、お疲れさまです。\n360度評価の回答をお願いします。\n\n・1件5〜10分が目安です\n・性格ではなく、仕事で見た行動を答えます\n・「分からない」も選べます\n・本人に、回答者の名前は見せません'});
  const done=h('p',{class:'done-msg',role:'status'}),p=K.progress(st);
  open('回答のお願い',
    thin.length&&h('p',{class:'care'},`${thin.map(call).join('、')}は、評価する人が${K.MIN}人に満たないため、このままでは周囲の点数もコメントも出せません。`),
    h('p',{},`${p.people.filter(x=>x.total).length}人に、合わせて${p.total}件を頼みます。ここからは送りません。コピーして、いつもの連絡方法で送る形です。`),area,
    h('button',{type:'button',class:'btn',onclick:async()=>{
      try{await navigator.clipboard.writeText(area.value);done.textContent='コピーしました。'}
      catch{area.focus();area.select();done.textContent='コピーできませんでした。文面を選んであるので、手でコピーしてください。'}
    }},'文面をコピー'),done,
    h('p',{class:'small'},'お試しで答えられるのは、鈴木 一郎さん（架空）の役だけです。'),
    h('p',{class:'links'},h('a',{href:'answer.html'},'答えてみる'),h('a',{href:'status.html'},'回答状況を見る')),close('閉じる'));
}

function staff(){
  const targets=K.targets(st);
  const row=p=>{
    const n=K.ratersOf(st,p.id).length,on=p.id===sel;
    return h('li',{},h('button',{type:'button','data-id':p.id,'aria-current':on&&'true',onclick:()=>{sel=p.id;app.dataset.view='one';draw('#who')}},
      h('span',{class:'ava','aria-hidden':'true'},p.name[0]),
      h('span',{class:'t-name'},p.name,h('small',{},p.dept||'部署なし')),
      h('span',{class:'cnt'+(!n?' no':n<K.MIN?' few':'')},!n?'評価なし':n<K.MIN?`あと${K.MIN-n}人必要`:`評価者 ${n}人`)));
  };
  return h('section',{class:'panel staff'},
    h('header',{},h('h2',{},'社員一覧'),h('span',{},`全員で${st.people.length}人（架空）`)),
    h('ul',{},st.people.map(row)),
    !st.closed&&h('button',{type:'button',class:'add wide',id:'add-people',onclick:paste},'＋ 名前をまとめて登録'),
    h('p',{class:'small'},targets.length>20?`評価される人は${targets.length}人です。21人以上の料金は、まだ決まっていません。`:`評価される人は${targets.length}人です（1回ぶんは20人まで）。`));
}
function advice(rs){
  if(!rs.length)return '評価する人を選ぶと、評価される人になります。選ばなければ、この人の結果シートは作りません。';
  if(rs.length<K.MIN)return `あと${K.MIN-rs.length}人加えてください。周囲の回答が${K.MIN}人に満たないと、点数もコメントも出せません。`;
  const one=K.GROUPS.filter(g=>rs.filter(r=>r.group===g).length===1).map(g=>K.GROUP_NAMES[g]);
  return (rs.length===K.MIN?`ちょうど${K.MIN}人です。1人でも答えないと結果を出せないため、少し多めに頼むと安心です。`:'')
    +(one.length?`${one.join('と')}は${one.length>1?'それぞれ':''}1人だけです。点数は「周囲」にまとめますが、コメントは内容から誰が書いたか分かりやすくなります。`:'');
}
function detail(){
  if(!sel)return h('section',{class:'panel'},h('p',{},'まだ誰も登録されていません。「名前をまとめて登録」から始めます。'));
  const p=person(sel),rs=K.ratersOf(st,sel),a=st.assign[sel],tip=advice(rs);
  const group=g=>{
    const mine=rs.filter(r=>r.group===g),name=K.GROUP_NAMES[g];
    return h('section',{class:'grp'},h('header',{},h('h3',{},name),h('span',{},mine.length+'人')),
      h('ul',{class:'chips'},mine.map(r=>{const free=st.closed||K.canRemove(st,sel,r.id);return h('li',{},st.closed?h('span',{class:'chip'},K.fullName(st,r.id)):
        h('button',{type:'button',class:'chip','aria-label':`${K.fullName(st,r.id)}さん${free?`を${name}から外す`:'は回答の途中のため、いまは外せません'}`,
          onclick:()=>change(()=>K.removeRater(st,sel,r.id),`${call(r.id)}を外しました。加え直すと元に戻ります。`,'#add-'+g)},K.fullName(st,r.id),h('i',{'aria-hidden':'true',class:!free&&'stay'},free?'×':'途中')))}),
        !st.closed&&h('li',{},h('button',{type:'button',class:'add',id:'add-'+g,'aria-label':name+'を追加',onclick:()=>pick(g)},'＋ 追加')),
        st.closed&&!mine.length&&h('li',{class:'small'},'なし')));
  };
  return h('section',{class:'panel one'},
    h('button',{type:'button',class:'back to-list',onclick:()=>{app.dataset.view='list';draw(`[data-id="${sel}"]`)}},'一覧へ戻る'),
    h('p',{class:'kicker'},'選んだ人'),
    h('h2',{id:'who',tabindex:'-1'},h('span',{class:'nb'},`${p.name}さん（架空）を`),h('span',{class:'nb'},'評価する人')),
    K.GROUPS.map(group),
    !st.closed&&h('p',{class:'care tip'},tip),
    st.closed?h('p',{class:'care'},'回答を締め切ったため、登録も割り当ても変えられません。もう一度試すときは、お試しの目次で最初の状態に戻します。'):
    [h('div',{class:'one-act'},
      h('label',{class:'self'+(rs.length?'':' off')},h('input',{type:'checkbox',id:'self',checked:!!(rs.length&&a.self),disabled:!rs.length,
        onchange:e=>{const on=e.target.checked;change(()=>K.setSelf(st,sel,on),on?'本人にも自己評価を頼みます。':'自己評価は頼みません。','#self')}}),h('span',{},'本人も自己評価する')),
      h('button',{type:'button',class:'btn',disabled:!K.targets(st).length,onclick:ask},'この内容で回答を頼む')),
    h('button',{type:'button',class:'back',onclick:()=>confirmRemove(sel)},`${call(sel)}を一覧から消す`)]);
}
function draw(focus){
  const top=app.querySelector('.staff ul')?.scrollTop||0;
  app.replaceChildren(...[staff(),h('div',{class:'col'},detail()),
    Store.saved?null:h('p',{class:'warn',role:'alert'},'このブラウザでは保存できません。ほかの画面に移ると、最初の状態に戻ります。')].filter(Boolean));
  app.querySelector('.staff ul').scrollTop=top;
  if(focus){
    const e=app.querySelector(focus),narrow=matchMedia('(max-width:900px)').matches;
    e?.focus({preventScroll:focus==='#who'});
    if(focus==='#who'&&narrow)scrollTo(0,0);
  }
}
draw();
})();
