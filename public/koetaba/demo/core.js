// 集計と匿名の守り方。画面には触らない（テストは test/core.test.js）
// 回答の点：5〜1、0＝分からない、null＝まだ答えていない
(function(root){
'use strict';
const MIN=3; // この人数に満たない集計は出さない
const GROUPS=['boss','peer','sub'];
const GROUP_NAMES={boss:'上司',peer:'同僚',sub:'部下'};
const CATS=['伝える力','聞く力','段取り','挑戦する姿勢','チーム貢献'];
const QUESTIONS=[
  {cat:0,text:'用件や結論を、分かりやすく伝えている'},
  {cat:0,text:'自分の考えを、早めに周りへ伝えている'},
  {cat:1,text:'相手の話を、最後まで聞いている'},
  {cat:1,text:'意見が違うときも、まず相手の考えを確かめている'},
  {cat:2,text:'期限から逆算して、仕事を進めている'},
  {cat:2,text:'遅れそうなときは、早めに知らせている'},
  {cat:3,text:'新しいやり方を、自分から試している'},
  {cat:3,text:'うまくいかなかったことを、次に生かしている'},
  {cat:4,text:'困っている人に、自分から声をかけている'},
  {cat:4,text:'知っていることを、周りに共有している'}
];
const SCALE=[[5,'とてもそう思う'],[4,'そう思う'],[3,'どちらとも言えない'],[2,'あまりそう思わない'],[1,'そう思わない'],[0,'分からない']];

const key=(target,rater)=>target+'>'+rater;
const blank=()=>({scores:QUESTIONS.map(()=>null),good:'',more:'',done:false});
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const sum=a=>a.reduce((x,y)=>x+y,0);

// その人を評価する人。同じ人が2つの区分にいても1回だけ数え、本人は周囲に入れない
function ratersOf(state,target){
  const a=state.assign[target]||{},seen=new Set([target]),out=[];
  for(const g of GROUPS)for(const id of a[g]||[])if(!seen.has(id)){seen.add(id);out.push({id,group:g})}
  return out;
}
// 回答を頼んでいる組み合わせの一覧（自己評価を含む）。評価する人がいない人には、自己評価も頼まない
function pairs(state){
  return state.people.flatMap(p=>{
    const rs=ratersOf(state,p.id);
    return [...(rs.length&&state.assign[p.id].self?[{target:p.id,rater:p.id,group:'self'}]:[]),
      ...rs.map(r=>({target:p.id,rater:r.id,group:r.group}))];
  });
}
// 未回答／途中／済み。中身は返さない
function statusOf(state,target,rater){
  const a=state.answers[key(target,rater)];
  if(!a)return 'none';
  if(a.done)return 'done';
  return a.scores.some(s=>s!==null)||a.good||a.more?'doing':'none';
}
// 担当者に見せる回答状況。点数やコメントは含めない
function progress(state){
  const list=pairs(state).map(p=>({rater:p.rater,status:statusOf(state,p.target,p.rater)}));
  const people=state.people.map(p=>{
    const mine=list.filter(x=>x.rater===p.id),done=mine.filter(x=>x.status==='done').length;
    return {id:p.id,total:mine.length,done,status:!mine.length?'free':done===mine.length?'done':mine.some(x=>x.status!=='none')?'doing':'none'};
  });
  return {total:list.length,done:list.filter(x=>x.status==='done').length,people};
}
// 評価される人の一覧
const targets=state=>state.people.filter(p=>ratersOf(state,p.id).length).map(p=>p.id);
/* いま締め切ると、周囲の回答が3人に満たないおそれがある人。
   「頼んだぶんを全部答え終えた人」だけで数える。届いた回答で数えると、途中の人が誰について答えたかが担当者に分かるため */
function short(state){
  const fin=new Set(progress(state).people.filter(p=>p.status==='done').map(p=>p.id));
  return targets(state).filter(t=>ratersOf(state,t).filter(r=>fin.has(r.id)).length<MIN);
}
// 頼んだ人が3人に満たず、全員が答えても結果を出せない人
const thin=state=>targets(state).filter(t=>ratersOf(state,t).length<MIN);
// 呼び名。同じ名字の人がいるときは、名前まで付けて区別する
function callName(state,id){
  const sei=p=>p.name.split(' ')[0],me=state.people.find(p=>p.id===id);
  return state.people.some(p=>p.id!==id&&sei(p)===sei(me))?fullName(state,id):sei(me);
}
// 一覧に出す名前。同じ名前の人がいるときは、部署も付けて区別する
function fullName(state,id){
  const me=state.people.find(p=>p.id===id);
  return state.people.some(p=>p.id!==id&&tight(p.name)===tight(me.name))?`${me.name}（${me.dept||'部署なし'}）`:me.name;
}

/* 人の登録と割り当て。締め切ったあとは変えられない */
const NAME_MAX=20,PEOPLE_MAX=100;
const editable=state=>{if(state.closed)throw new Error('締め切ったあとは変えられません')};
const tight=s=>s.replace(/\s/g,''); // 空白の有無だけの違いは、同じ名前とみなす
const has=(state,id)=>state.people.some(p=>p.id===id);
// 貼り付けた文字を読む。1行に1人。名前のあとの部署は、タブ（表計算からの貼り付け）か読点・カンマで区切る
function parsePeople(text,state){
  const add=[],dup=[],bad=[],seen=new Set(state.people.map(p=>tight(p.name)+'\t'+p.dept));
  for(const line of text.split(/\r\n|\r|\n/)){
    const [name='',dept='']=line.split(/[\t,、，]/).map(s=>s.replace(/\s+/g,' ').trim());
    if(!name&&!dept||/^(名前|氏名)$/.test(name))continue; // 空の行と見出しの行
    if(!name||name.length>NAME_MAX||dept.length>NAME_MAX||state.people.length+add.length>=PEOPLE_MAX){bad.push(name||dept);continue}
    const k=tight(name)+'\t'+dept;
    if(seen.has(k))dup.push(name);else{seen.add(k);add.push({name,dept})}
  }
  return {add,dup,bad};
}
/* 割り当てを変える。途中の人（一部だけ答え終えた人など）の分は減らせない。
   減らしたときの件数の変化から、誰について答え終えたかが担当者に分かるため。
   判定に使うのは、担当者にもう見えている状態だけなので、外せないこと自体からは何も分からない。
   減らしてよいのは、未回答の人、全部答え終えた人、頼んだのが1件だけの人。
   途中の人でも、あとから足した分（late）は、済みの件数が足したとき（base）から変わっていなければ、まだ答えていないと分かるので取り消せる */
function change(state,what,f){
  editable(state);
  const next=JSON.parse(JSON.stringify(state));f(next);
  const of=(s,id)=>pairs(s).filter(p=>p.rater===id).map(p=>p.target);
  const after=new Map(progress(next).people.map(p=>[p.id,p.done])),late={},stuck=[];
  for(const p of progress(state).people){
    if(!after.has(p.id))continue;
    const a=of(state,p.id),b=of(next,p.id),lost=a.filter(x=>!b.includes(x)),got=b.filter(x=>!a.includes(x));
    const l=(state.late||{})[p.id],fresh=p.status==='doing'&&!!l&&l.base===p.done;
    if(lost.length&&p.status==='doing'&&p.total>1&&!(fresh&&lost.every(x=>l.ids.includes(x))))stuck.push(p.id);
    const ids=[...(fresh?l.ids.filter(x=>!lost.includes(x)):[]),...(p.status==='doing'||p.status==='done'?got:[])];
    if(ids.length)late[p.id]={base:after.get(p.id),ids};
  }
  if(stuck.length)throw new Error(`${stuck.map(id=>callName(state,id)+'さん').join('、')}が回答の途中です。いま${what}と、件数の変化から誰について答えたかが分かってしまうため、できません`);
  f(state);state.late=late;
}
// 割り当てから外せるか（画面の表示用）。担当者に見えている状態だけで決まる
function canRemove(state,target,id){
  try{removeRater(JSON.parse(JSON.stringify(state)),target,id);return true}catch{return false}
}
function addPeople(state,list){
  editable(state);let n=1;
  for(const {name,dept} of list){while(has(state,'p'+n))n++;state.people.push({id:'p'+n,name,dept})}
}
// 一覧から消すと、その人の割り当てと、その人が答えた・その人について答えた内容も消える
function removePerson(state,id){
  change(state,`${callName(state,id)}さんを一覧から消す`,s=>{
    s.people=s.people.filter(p=>p.id!==id);
    delete s.assign[id];if(s.next)delete s.next[id];
    for(const a of Object.values(s.assign))for(const g of GROUPS)a[g]=(a[g]||[]).filter(x=>x!==id);
    for(const k of Object.keys(s.answers))if(k.split('>').includes(id))delete s.answers[k];
  });
}
function addRater(state,target,group,id){
  editable(state);
  if(!GROUPS.includes(group)||!has(state,target)||!has(state,id))throw new Error('登録されていない人か区分です');
  if(target===id)throw new Error('本人は「自己評価」で答えます');
  if(ratersOf(state,target).some(r=>r.id===id))throw new Error('もう選ばれています');
  change(state,'足す',s=>{const a=s.assign[target]||(s.assign[target]={self:true});(a[group]||(a[group]=[])).push(id)});
}
// 外しても回答は消さず、集計に入れないだけにする。加え直すと戻る
function removeRater(state,target,id){
  change(state,'外す',s=>{const a=s.assign[target];if(a)for(const g of GROUPS)a[g]=(a[g]||[]).filter(x=>x!==id)});
}
function setSelf(state,target,on){
  editable(state);if(!state.assign[target])throw new Error('先に評価する人を選びます');
  change(state,'自己評価をやめる',s=>{s.assign[target].self=!!on});
}

function canSubmit(a){return a.scores.length===QUESTIONS.length&&a.scores.every(s=>Number.isInteger(s)&&s>=0&&s<=5)}
function submit(state,target,rater){
  if(state.closed)throw new Error('締め切ったあとは送れません');
  if(!pairs(state).some(p=>p.target===target&&p.rater===rater))throw new Error('この組み合わせは頼まれていません');
  const a=state.answers[key(target,rater)];
  if(!a||!canSubmit(a))throw new Error('答えていない質問があります');
  if(a.done)throw new Error('もう送ってあります');
  a.done=true;
}

/* 本人に渡す結果。守り方は4つ
   1. 締め切るまで出さない（回答が1件増える前後を見比べると、その1件が分かるため）
   2. 周囲の回答が全部で3人未満なら、点数もコメントも出さない
   3. 質問ごとに、点をつけた人（「分からない」を除く）が3人以上のものだけ使う
   4. 区分ごとの平均は、その区分が3人以上で、残りの人数も0か3人以上のときだけ出す
      （残りが1〜2人だと、「周囲」から引き算して逆算できるため） */
function result(state,target){
  if(!state.closed)return {status:'open'};
  const get=id=>{const a=state.answers[key(target,id)];return a&&a.done?a:null};
  const selfA=(state.assign[target]||{}).self?get(target):null;
  const rs=ratersOf(state,target).map(r=>({group:r.group,a:get(r.id)})).filter(r=>r.a);
  const enough=rs.length>=MIN;
  const vals=(q,g)=>rs.filter(r=>!g||r.group===g).map(r=>r.a.scores[q]).filter(s=>s>0);
  const usable=QUESTIONS.map((_,q)=>enough&&vals(q).length>=MIN);
  const items=CATS.map((name,c)=>{
    const all=QUESTIONS.map((_,q)=>q).filter(q=>QUESTIONS[q].cat===c);
    const own=selfA?all.map(q=>selfA.scores[q]).filter(s=>s>0):[];
    const qs=all.filter(q=>usable[q]);
    const avg=g=>mean(qs.map(q=>mean(vals(q,g))));
    let show=qs.length?GROUPS.filter(g=>qs.every(q=>vals(q,g).length>=MIN)):[];
    if(qs.some(q=>{const rest=vals(q).length-sum(show.map(g=>vals(q,g).length));return rest>0&&rest<MIN}))show=[];
    return {name,self:own.length?mean(own):null,others:qs.length?avg():null,groups:show.map(g=>({id:g,name:GROUP_NAMES[g],value:avg(g)}))};
  });
  if(!enough)return {status:'few',items,strong:[],grow:[],good:[],more:[]};
  const rank=QUESTIONS.map((x,q)=>({q,m:usable[q]?mean(vals(q)):0})).filter(x=>x.m).sort((x,y)=>y.m-x.m||x.q-y.q);
  const k=Math.min(2,Math.floor(rank.length/2)),top=rank.slice(0,k);
  const low=k?rank.slice(-k).reverse().filter(x=>x.m<top[k-1].m):[];
  // 並び順から書いた人が分からないよう、文字の順に並べ替える
  const texts=f=>rs.map(r=>r.a[f].trim()).filter(Boolean).sort((x,y)=>x<y?-1:x>y?1:0);
  return {status:'ok',n:rs.length,items,strong:low.length?top.map(x=>x.q):[],grow:low.map(x=>x.q),good:texts('good'),more:texts('more')};
}

// 自己評価と周囲の差がいちばん大きい項目。表示する小数1けたで比べ、0.5未満は差として扱わない
function gap(items){
  const r=n=>Math.round(n*10);
  return items.filter(i=>i.self!==null&&i.others!==null).map(i=>({name:i.name,diff:(r(i.others)-r(i.self))/10}))
    .filter(x=>Math.abs(x.diff)>=0.5).sort((x,y)=>Math.abs(y.diff)-Math.abs(x.diff))[0]||null;
}

const api={MIN,GROUPS,GROUP_NAMES,CATS,QUESTIONS,SCALE,key,blank,ratersOf,pairs,statusOf,progress,targets,short,thin,callName,fullName,PEOPLE_MAX,parsePeople,addPeople,removePerson,addRater,removeRater,canRemove,setSelf,canSubmit,submit,result,gap};
if(typeof module!=='undefined')module.exports=api;else root.Koetaba=api;
})(this);
