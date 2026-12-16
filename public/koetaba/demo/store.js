// お試しのデータの置き場所。このブラウザの中だけ（外には送らない）
(function(root){
'use strict';
const K='koetaba-demo';let mem=null,ok=true;
// 壊れた保存は使わず、最初の状態から始める
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),str=x=>typeof x==='string';
const valid=s=>obj(s)&&s.v===2&&str(s.company)&&str(s.when)&&Array.isArray(s.people)&&s.people.every(p=>obj(p)&&str(p.id)&&str(p.name)&&p.name&&str(p.dept))
  &&obj(s.assign)&&Object.entries(s.assign).every(([id,a])=>obj(a)&&s.people.some(p=>p.id===id)&&['boss','peer','sub'].every(g=>a[g]===undefined||Array.isArray(a[g])&&a[g].every(x=>s.people.some(p=>p.id===x))))
  &&obj(s.answers)&&Object.values(s.answers).every(a=>obj(a)&&Array.isArray(a.scores)&&a.scores.length===10&&str(a.good)&&str(a.more))
  &&(s.next===undefined||obj(s.next))&&(s.late===undefined||obj(s.late)&&Object.values(s.late).every(l=>obj(l)&&Number.isInteger(l.base)&&Array.isArray(l.ids)));
root.Store={
  load(){
    if(mem)return mem;
    try{const s=JSON.parse(localStorage.getItem(K));if(valid(s))mem=s}catch{}
    return mem||(mem=KoetabaSample());
  },
  save(){try{localStorage.setItem(K,JSON.stringify(mem));ok=true}catch{ok=false}return ok},
  reset(){Object.assign(this.load(),KoetabaSample());this.save();return mem} /* 画面が持っている同じ入れ物を書き換える */,
  get saved(){return ok}
};
// 別のタブで変わったとき・「戻る」で古い画面が出たときは読み直す（古い内容で上書きしないため）
addEventListener('storage',e=>{if(e.key===K||e.key===null)location.reload()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
// 画面の部品を作る。文字は必ずテキストとして入れる（HTMLとして解釈させない）
root.h=(tag,attrs={},...kids)=>{
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(v===false||v==null)continue;
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='value')e.value=v;else e.setAttribute(k,v===true?'':v);
  }
  e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e;
};
})(this);
