const $=id=>document.getElementById(id),form=$('edit'),key='enterpriseAI.v20';
const fields={volume:'每月筆數',before:'現況分鐘／筆',after:'改善後分鐘／筆',hour:'時薪',reuse:'工時轉用率 %',extra:'其他年效益',setup:'建置與調查成本',monthly:'每月營運成本',days:'開發人日',due:'距期限天數（0 無期限）',impact:'影響 1 個人 → 5 營運',data:'資料 1 未知 → 5 穩定',proof:'證據 1 假設 → 5 多期實績',added:'增加 AI 的首年成本',benefit:'增加 AI 的首年效益'};
for(const [k,label] of Object.entries(fields)){
 const ranked=['impact','data','proof'].includes(k);
 $(['added','benefit'].includes(k)?'compare':'numbers').insertAdjacentHTML('beforeend','<label>'+label+'<input required type="number" name="'+k+'" min="'+(ranked||k==='days'?1:0)+'" step="'+(ranked||k==='days'||k==='due'?1:'any')+'" max="'+(ranked?5:k==='reuse'?100:1e12)+'"></label>');
}
const blank={title:'',owner:'',problem:'',stage:'立項前調查',flow:'',next:'',date:'',options:'',volume:0,before:0,after:0,hour:600,reuse:60,extra:0,setup:0,monthly:0,days:1,due:0,impact:1,data:1,proof:1,added:0,benefit:0,log:[]};
let rows=[
 {...blank,title:'手機試產備料預警',stage:"試點中",date:day(-1),progress:55,risk:"尚缺夜班放行紀錄",owner:'物控 PM',problem:'判斷相機模組晚到會不會缺料，品保未放行不得計入。',volume:600,before:25,after:10,setup:180000,monthly:12000,days:15,due:14,impact:5,data:4,proof:2,added:126000,benefit:86400,next:'抽查各班工單並確認品保放行時間',flow:'物控更新交期 → 品保確認放行 → 生管確認分批。目標每筆 10 分鐘。'},
 {...blank,title:'週報自動化',stage:'待驗收',date:day(0),progress:85,next:'核對本週報表並簽核',problem:'跨部門每週合併進度報表',owner:'PMO',extra:259200,setup:108000,days:5,due:80,impact:2,data:5,proof:2},
 {...blank,title:'手機通話降噪調查',date:day(3),progress:15,problem:'夜市通話時，對方聽不清楚。只有三件客訴。',owner:'產品 PM',days:5,due:5,impact:4,data:2,next:'6 台手機、3 種情境、2 版韌體各測兩次。調查上限 9,600 元。',flow:'客服 → 聲學工程師 → 製程與韌體交叉比對 → 品保盲測'}];
let current,dirty=false;
rows.push({...blank,title:'產線外觀檢測',stage:'方案評選',date:day(6),progress:30,owner:'品保主管',problem:'人工目檢不一致',next:'比對人工與影像檢測的漏檢率',setup:200000,extra:320000,impact:4,days:20,due:24,data:3,proof:3});
function valid(a){
 return Array.isArray(a)&&a.length>0&&a.every(p=>p&&typeof p.title==='string'&&Array.isArray(p.log)&&p.log.every(x=>typeof x==='string')&&Object.keys(fields).every(k=>Number.isFinite(+p[k]))&&Object.keys(blank).every(k=>k==='log'||['number','string'].includes(typeof p[k])));
}
try{let a=JSON.parse(localStorage.getItem(key)??localStorage.getItem("enterpriseAI.v05"));if(valid(a)){rows=a;localStorage.setItem(key,JSON.stringify(a))}else if(a===null)localStorage.setItem(key,JSON.stringify(rows))}catch{$('msg').textContent='瀏覽器儲存不可用，請匯出備份。'}
const read=()=>Object.fromEntries(new FormData(form)),money=n=>Math.round(n).toLocaleString('zh-TW');
function preview(){
 const p=read();refreshStudio(p);const r=assess(p),gain=+p.benefit-p.added;
 $('guide').textContent='規則提問　／　'+(/通話|收音|降噪/.test(p.problem)?'誰聽不清楚？固定音源後，同機換版或同版換機能重現嗎？分開記錄裝置數與片段數。':/備料|到廠|缺料/.test(p.problem)?'何時真正放行？哪些庫存已保留？是否允許分批？請與物控、品保及生管核對。':'誰遇到困難？上次發生在哪一步？現有工具能否處理？請列出可量測的成功條件。');
 $('out').innerHTML='<b>'+(r.score??'—')+' / 100　'+r.action+'</b><br>年效益 '+money(r.gain)+'　首年成本 '+money(r.cost)+'　ROI '+(r.roi===null?'待估':r.roi.toFixed(1)+'%')+'<br>覆核提醒　'+(r.limited||!r.cost?'只做調查或驗證，請補資料與實測。':'請交由負責人審查。');
 $('delta').textContent='加用 AI 的首年增量淨效益 NT$ '+money(gain)+(gain<0?'，建議保留原方案。':'，請另驗證品質與成本。');
}
function show(i){
 current=i;const p=rows[i]||blank;form.reset();loadStudio(p);
 for(const k of Object.keys(blank))if(k!=='log')form.elements.namedItem(k).value=p[k];
 $('history').textContent=[...lab.events.slice().reverse(),...p.log].join('\n');$('stamp').textContent=p.log.length+' 次更新';
 form.elements.namedItem('progress').value=p.progress??'';
 form.elements.namedItem('risk').value=p.risk||'';
 $('caption').textContent=i<0?'新增需求':'更新專案';
  dirty=false;$('state').textContent='尚未修改';$('ai').textContent=lab.advice||'選用功能，僅本機 Python 版。送出問題前先去識別化，僅用離線模型。';preview();
}
function switchTo(i){if(!dirty||confirm('放棄未儲存的變更？')){show(i);$('drawer').showModal();$('drawer').scrollTop=0}}
$('new').onclick=()=>switchTo(-1);
form.oninput=()=>{dirty=true;$('state').textContent='有變更，請儲存';preview()};
form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true);
function persist(a){
 try{const old=localStorage.getItem(key);
 localStorage.setItem(key,JSON.stringify(a));$('msg').textContent='已儲存在此瀏覽器。';
 if(old)try{localStorage.setItem(key+'.prev',old)}catch{$('msg').textContent='已存檔，但空間不足以保留前一份，請另匯出 JSON。'}}catch{$('msg').textContent='只能暫存，請立即匯出備份。'}rows=a;
}
form.onsubmit=e=>{
 e.preventDefault();const p=read(),a=rows.slice(),i=current<0?a.length:current;
 p.lab=lab; if(p.stage==='結案')p.progress='100';
 p.log=[new Date().toLocaleString()+' · '+p.owner+' · '+p.stage+' · '+(assess(p).score??'待估')+' · '+(p.progress?p.progress+'%':'進度待填')+' · '+p.next+' · '+p.date+' · '+(p.decision||'')+' · '+p.note,...(a[i]?.log||[])];delete p.note;
 a[i]=p;persist(a);show(i);$('drawer').close();render();
};
$('backup').onclick=()=>{if(dirty)return alert('請先儲存變更');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));a.download='portfolio-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('restore').onchange=async e=>{try{const a=JSON.parse(await e.target.files[0].text());if(!valid(a))throw Error();if(confirm('以備份取代瀏覽器中全部需求及未儲存的變更？')){persist(a);show(0);render()}}catch{alert('請選擇本平台匯出的需求備份')}finally{e.target.value=''}};
$('ask').onclick=async()=>{
 if(location.hostname!=='127.0.0.1'||!$('model').value.trim())return $('ai').textContent='請用 Python 本機版並輸入已安裝的模型名稱。';
 const i=current,q=read().problem;$('ask').disabled=true;$('ai').textContent='本機推論中…';
 try{const res=await fetch('/api/advice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:$('model').value,question:q})});
 const a=await res.json();if(i===current&&q===read().problem){$('ai').textContent=a.answer||'請檢查本機模型與服務。';if(a.answer){lab.advice=a.answer;changed()}}}
 catch{if(i===current)$('ai').textContent='服務未啟動或逾時，保留規則提問。'}finally{$('ask').disabled=false}
};
bindStudio();show(0);
function render(){paint(rows,switchTo)}
function dismiss(){
 if(dirty&&!confirm('放棄未儲存的變更？'))return;
 dirty=false;$('drawer').close()
}
$('drawer').oncancel=e=>{e.preventDefault();dismiss()};
$('close').onclick=dismiss;
for(const id of ['search','sort','view'])$(id).oninput=render;
$('urgent').onclick=()=>pick('todo');
render();
$('report').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([meeting(rows)],{type:'text/html;charset=utf-8'}));
 a.download='Project-review-'+day()+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
let renderedDay=day();
setInterval(()=>{if(day()!==renderedDay){renderedDay=day();render()}},60000);
