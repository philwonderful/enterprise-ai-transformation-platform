'use strict';
const $=id=>document.getElementById(id),T=Twin,V=Verifier;
let online=true,k='material',config,records=[],db=false,live=null,source='',unsaved=false;
const defs={
 part:['零件',Object.keys(T.PARTS)],units:['試產台數'],ready:['已放行庫存'],lot:['在途數量'],start:['開線時間','time'],eta:['到廠時間（可留空）','time'],iqc:['IQC 檢驗分鐘'],rate:['每小時產量'],split:['可否分批',['整批齊料','可分批']],channel:['通報草稿',['LINE','Teams','兩者','僅報告']],
 total:['抽驗台數'],good:['良品台數'],target:['最低良率 %'],delay:['延誤天數'],slack:['可用緩衝天數'],threshold:['超過幾天通報']
};
const questions={material:'到廠後要檢驗多久？可否先用已放行的庫存開線？每台用一組，假設檢驗與生產連續進行。',yield:'抽驗了幾台？最低良率是多少？低於門檻才通報。',schedule:'這次延誤可用多少緩衝吸收？請確認影響超過幾天才通報。'};
const tabs=Object.keys(T.examples);
function field(key,v){
 const [title,values]=defs[key];
 let el=Array.isArray(values)?'<select id="f-'+key+'">'+values.map((s,i)=>'<option '+((key==='split'?i===Number(v):s===v)?'selected':'')+'>'+s+'</option>').join('')+'</select>':'<input id="f-'+key+'" type="'+(values||'number')+'" value="'+(values?(v===null?'':T.clock(v)):Number(v))+'" min="0" step="any">';
 return '<label>'+title+el+'</label>';
}
function form(kind,p,custom=''){
 k=kind;config={...p};source=custom||T.examples[k];$('prompt').value=source;
 $('fields').innerHTML=Object.keys(T.defaults[k]).map(key=>field(key,p[key])).join('');
 $('question').textContent=questions[k];$('error').textContent='';
 $('tabs').innerHTML=tabs.map(x=>'<button class="'+(x===k?'on':'')+'" data-kind="'+x+'">'+T.names[x]+'</button>').join('');
 $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>form(b.dataset.kind,T.defaults[b.dataset.kind]));
 if(k==='material')$('f-part').onchange=()=>{for(const [key,val] of Object.entries(T.PARTS[$('f-part').value]))$('f-'+key).value=key==='eta'?T.clock(val):val};
 idle();
}
function idle(){
 live=null;
 $('result').innerHTML='<h2>B　獨立驗收</h2>'+(online?'<article class="blue"><strong>等待候選版本</strong>先執行 A 的自測，再用另一套算式和 10 個固定案例驗收。</article><p>'+({material:'A 從到廠時間往後算放行，B 從用料期限倒推最晚到貨時間。',yield:'A 計算良率，B 反推至少需要幾台良品。',schedule:'A 扣除緩衝，B 比較延誤與容許上限。'})[k]+'</p>':'<article class="warn">B 已離線。候選版本無法啟用，通報暫停。先前合格紀錄仍保留。</article>')+'<small>運算位置　地端規則引擎　／　雲端用量 0</small>';
}
function read(){
 let p={};
 for(const key of Object.keys(T.defaults[k])){
  const f=$('f-'+key),v=f.value;
  p[key]=key==='split'?f.selectedIndex===1:f.tagName==='SELECT'?v:f.type==='time'?(!v&&key==='eta'?null:T.parseTime(v)):v===''?NaN:Number(v);
 }
 T.validate(k,p);return p;
}
function parse(){
 const text=$('prompt').value,r=T.parse(text);
 if(!r){idle();$('error').textContent='請指定試產備料、良率或里程碑，或直接選擇上方範例。';return}
 form(r.kind,r.p,text);
}
function report(p,c,b){
 let title,action;
 if(k==='material'){
 const extra=c.code==='late'&&p.ready*60>=(c.release-p.start)*p.rate;
 title=({stock:'現貨足夠，可如期開線',short:'仍缺 '+c.short+' 組',unknown:'到貨時間待確認',late:'開線延後 '+T.duration(-c.margin)+'，最快 '+T.clock(c.release),pause:T.clock(c.limit)+' 起斷料 '+T.duration(-c.margin),ok:'可如期生產，緩衝 '+T.duration(c.margin)})[c.code];
 action=extra?'請生管確認分批。現貨可供應到 '+T.clock(Math.floor(p.ready*60/p.rate)+p.start)+'，可維持原定開線。':c.code==='short'?'請採購確認額外料源。':c.code==='unknown'?'請採購取得供應商承諾交期。':c.code==='pause'||c.code==='late'?'請採購協調提前交貨，生管評估調整排程。':'維持原排程，持續確認實際放行時間。';
 }else if(k==='yield'){
 title='實際良率 '+Number(c.percent.toFixed(4))+'%　／　目標 '+p.target+'%';action=b.impact?'離門檻差 '+b.impact+' 台，請品保確認缺陷分布與複驗計畫。':'本批達標。';
 }else{
 title='里程碑淨延誤 '+c.days+' 天';action=c.code==='delay'?'請 PM 確認受影響的相依工作與趕工方案。':'目前未超過通報門檻。';
 }
 return {title,action};
}
function build(){
 if($('prompt').value!==source){parse();if(!$('error').textContent)$('error').textContent='已更新問卷，請確認推定值後再次試跑。';return}
 try{
 $('error').textContent='';
 const p=read(),r=V.compile(k,p,online);
 if(r.pending){idle();$('result').innerHTML+='<p>A 自測完成。B 恢復後請重新試跑。</p>';return}
 if(!r.agent)throw Error('驗收未通過，未啟用。');
 const {c,b}=V.execute(r.agent,p,online),{title,action}=report(p,c,b),[a,z]=r.attempts;
 live=r.agent;
 const table=z.review.tests.map((t,i)=>'<tr><td>'+t.name+'</td><td class="'+(a.review.tests[i].pass?'':'bad')+'">'+(a.review.tests[i].pass?'✓ ':'× ')+a.review.tests[i].actual+'</td><td>✓ '+t.actual+'</td></tr>').join('');
 const draft=!c.notify?'未產生通報。':(p.channel==='兩者'?['LINE','Teams']:[p.channel]).map(ch=>ch+' 草稿｜'+(p.part||T.names[k])+'　'+title+'。'+(ch==='Teams'?b.reason:'')+action).join('\n\n');
 $('result').innerHTML='<h2>B　獨立驗收通過</h2><small>v1.1 已在本機啟用　／　A 自測 3/3　／　B 驗收 10/10</small><article class="'+(['ok','stock'].includes(c.code)?'':'warn')+'"><strong>'+title+'</strong>'+action+'</article><article class="blue"><b>B 的交叉檢查</b><br>'+b.reason+'</article><p>'+T.fixes[k]+'</p><details><summary>版本測試差異　'+a.review.ok+'/10 → 10/10</summary><table><tr><th>固定案例</th><th>v1.0</th><th>v1.1</th></tr>'+table+'</table><p>'+live.steps.map(x=>T.LABELS[x]).join(' → ')+'</p></details><details open><summary>通知預覽</summary><p id="memo"></p></details><div class="row"><button id="bad">測試越權更新</button><button id="export">匯出驗收 JSON</button></div><div id="feedback" role="status"></div>';
 $('memo').textContent=draft;
 $('bad').onclick=()=>{const r=V.evaluate(T.compose(k,p,true,true),online);$('feedback').textContent=r.pass?'更新通過':'B 阻擋 v1.2 寫入排程，保留 v1.1。'};
 const record={kind:k,config:p,created:new Date().toISOString(),version:live.version,summary:title};
 const bundle={record,agent:live,attempts:r.attempts,judgment:b,action,draft};
 $('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(bundle,null,2)],{type:'application/json'}));a.download='TwinPilot-'+k+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};
 records.unshift(record);records=records.slice(0,30);save(record);
 }catch(e){idle();$('error').textContent=e.message}
}
function historyView(){
 $('saved').textContent=records.length?'':'通過驗收後，這裡可載入過去的設定。';
 records.slice(0,6).forEach(r=>{const b=document.createElement('button');b.textContent=(r.config.part||T.names[r.kind])+' · '+r.summary;b.onclick=()=>{form(r.kind,r.config,'載入已驗收設定｜'+T.names[r.kind]+'，以問卷數值為準');$('prompt').focus()};$('saved').append(b)});
 $('storage').textContent=unsaved?'本次僅暫存於記憶體。':(db?'SQLite 本機資料庫':'瀏覽器本機儲存')+' · 顯示最近 6 筆';
}
async function save(record){
 if(db){try{const r=await fetch('/api/runs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});if(!r.ok)throw Error();unsaved=false}catch{unsaved=true}}
 else try{localStorage.setItem('tp1',JSON.stringify(records));unsaved=false}catch{unsaved=true}
 historyView();
}
$('offline').onclick=()=>{online=!online;$('offline').textContent=online?'B 驗收中樞在線 · 模擬離線':'B 離線 · 恢復驗收';$('offline').setAttribute('aria-pressed',String(!online));idle()};
$('parse').onclick=parse;$('prompt').oninput=idle;$('fields').oninput=idle;$('build').onclick=build;
form('material',T.defaults.material);
(async()=>{
 if(['127.0.0.1','localhost'].includes(location.hostname)){
  try{const r=await fetch('/api/runs');const rows=await r.json();if(Array.isArray(rows)){db=true;records=rows}}catch{}
 }
 if(!db)try{records=JSON.parse(localStorage.getItem('tp1')||'[]')}catch{records=[]}
 records=records.filter(r=>{try{return T.validate(r.kind,r.config)}catch{return false}});historyView();
})();
