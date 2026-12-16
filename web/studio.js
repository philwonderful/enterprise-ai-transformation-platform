'use strict';
let lab,ticket=null,token=0;
const control=k=>form.elements.namedItem(k);
const studioFields='inventory template config reviewer decision cases baseModel cheapModel priceA priceB spent actual sop sizeA sizeB passA passB feeA feeB'.split(' ');
function changed(){dirty=true;$('state').textContent='請儲存本次變更';preview()}
function jump(i){
 const el=form.querySelectorAll('article,details')[i];if(i)el.open=true;
 $('steps').querySelectorAll('button').forEach((b,j)=>b.className=i===j?'chosen':'');
 el.scrollIntoView({block:'start'});
}
function loadStudio(p){
 token++;ticket=null;
 lab=JSON.parse(JSON.stringify(p.lab||{}));
 if(!lab||typeof lab!=='object'||Array.isArray(lab))lab={};
 if(!Array.isArray(lab.versions))lab.versions=[];
 if(!Array.isArray(lab.events))lab.events=[];
 for(const k of studioFields)control(k).value=p[k]??(k==='template'?'material':k==='decision'?'待評估':'');
 $('check').textContent=(lab.last?'前次驗收（啟用前須重測） '+lab.last:'')||'先建立參數，再執行雙腦驗收。';
 $('live').textContent=lab.versions.length?'啟用版本 '+lab.versions.at(-1)?.name+' · 儲存後保留':'尚無啟用版本';
 $('winner').textContent=lab.result?.text||'尚無評測。沒有本機模型時仍可執行規則。';
 $('race').disabled=$('route').disabled=typeof location!=='undefined'&&location.hostname!=='127.0.0.1';
 form.querySelectorAll('details').forEach(d=>d.open=false);
 $('steps').querySelectorAll('button').forEach((b,j)=>b.className=j?'':'chosen');
}
function inventory(raw){
 const lines=raw.trim().split(/\r?\n/);
 if(lines.shift()!=='工單,批次,帳面,保留,待驗,報表'||!lines.length)throw Error('請按示範格式提供表頭與資料');
 const seen=new Set();let ready=0,drift=0,order;
 lines.forEach((l,i)=>{
  const [id,b,...a]=l.split(',').map(x=>x.trim());
  if(!id||!b||a.length!==4||a.some(x=>!/^\d{1,9}$/.test(x)))throw Error('第 '+(i+2)+' 行缺欄或數量格式錯誤');
  if(order&&order!==id)throw Error('請一次只匯入一張工單');
  if(seen.has(b))throw Error('重複批次 '+b);
  seen.add(b);order=id;
  const [stock,locked,pending,bw]=a.map(Number);
  if(locked+pending>stock)throw Error('批次 '+b+' 扣減超過帳面量');
  ready+=stock-locked-pending;drift+=Math.abs(bw-stock);
 });
 return {ready,drift,order,count:seen.size};
}
function interview(q){
 if(/通話|降噪|收音/.test(q))return ['客服確認收聽方向 → 硬體核對收音 → 同機換版 → 品保盲測','安排 6 台、3 情境、2 版、各 2 次。72 段只代表 6 台，先重現再擴測。','比較收音孔、既有參數與裝置端降噪。量測辨識率、耗電與延遲。'];
 if(/料|庫存|放行/.test(q))return ['物控匯出庫存 → 品保確認放行 → 生管評估分批 → 主管核准','核對每班一筆正常工單及所有已知異常，先排除重複扣庫。','優先查 ERP 放行欄位，再用規則倒推缺料。只在交期來自自由文字時評估 AI。'];
 return ['訪談負責人 → 重播最近案例 → 記錄現況工時 → 小規模比較 → 驗收','請負責人提供最近一次異常及一件正常對照，標記時間、結果與缺漏。','先比較現有 SOP 與固定規則。非結構化資料才評估模型，跨步驟持續追蹤再考慮 Agent。'];
}
function refreshStudio(p){
 const rec=interview(p.problem);
 $('choices').textContent=rec[2]+'\n'+(+p.data<3||+p.proof<3?'B 覆核　資料或證據不足，先做小規模驗證。':'B 覆核　請比對工時、品質與每件成本。');
 try{const a=inventory(p.inventory||'');$('reconcile').textContent=a.order+' · '+a.count+' 批 · 可用 '+a.ready+' 組 · 報表差異絕對值合計 '+a.drift+(a.drift?'，請核對快照時間。':'')}
 catch(e){$('reconcile').textContent=e.message}
 $('ab').textContent=experiment(p);
 $('real').textContent=+p.spent>0&&p.actual!==''?'同期實際 ROI '+percent(100*(p.actual-p.spent)/p.spent)+' · 淨效益 NT$ '+money(p.actual-p.spent):'請填寫同一期間的實際成本及效益，未填不列入實績。';
 if(ticket&&ticket.key!==signature(p)){ticket=null;$('check').textContent='輸入已改變，請重新驗收。'}
 if(lab.result&&lab.result.key!==testKey(p))$('winner').textContent='測試集或模型條件已變更，請重測。';
}
function signature(p){return JSON.stringify([p.template,p.config,p.inventory])}
function runRule(k,raw){
 if(!Object.hasOwn(Twin.defaults,k))throw Error('無此範本');
 const p=JSON.parse(raw);
 if(!p||Object.keys(Twin.defaults[k]).some(x=>!(x in p)))throw Error('參數不完整');
 Twin.validate(k,p);
 const r=Verifier.compile(k,p);
 if(!r.agent)throw Error('B 驗收未通過');
 const b=Verifier.execute(r.agent,p).b;
 return Twin.names[k]+' · '+r.attempts.map(x=>x.review.ok+'/10').join(' → ')+'\n'+Verifier.labels[b.code]+' · '+b.reason;
}
function compareModels(a,b){
 const cost=x=>x.ok?x.price*x.n/x.ok:Infinity;
 const eligible=x=>x.n>=10&&x.positive>=5&&x.n-x.positive>=5&&!x.miss&&x.ok/x.n>=.9;
 return eligible(a)&&eligible(b)&&b.ok>=a.ok&&cost(a)>0&&cost(b)<=cost(a)*.7?'B':eligible(a)?'A':'人工';
}
const testKey=p=>JSON.stringify([p.baseModel,p.cheapModel,p.priceA,p.priceB,p.cases]);
async function classify(model,question){
 if(location.hostname!=='127.0.0.1')throw Error('請用 Python 本機服務啟動後再試');
 const res=await fetch('/api/advice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,model,classify:true})});
 if(!res.ok)throw Error('請檢查模型名稱及輸入');
 const a=(await res.json()).answer;
 if(!a)throw Error('模型無回應，請確認 Ollama 和本機模型');
 return /^[01]$/.test(a.trim())?a.trim():'?';
}
function bindStudio(){
 $('undo').onclick=()=>{
  try{const prev=JSON.parse(localStorage.getItem(key+'.prev'));
  if(!valid(prev))return alert('尚無前一次儲存紀錄。');
  if(confirm('還原上一次儲存前的全部需求？目前資料會成為下一份備份。')){persist(prev);show(0);render()}}
  catch{alert('備份無法讀取，請匯入 JSON。')}};
 $('steps').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>jump(i));
 $('plan').onclick=()=>{
 const p=read(),rec=interview(p.problem);
 if((p.flow||p.next)&&!confirm('用建議取代流程與下一步？'))return;
 if(!p.config){control('template').value=/良率|良品/.test(p.problem)?'yield':/里程碑|排程/.test(p.problem)?'schedule':'material'}control('flow').value=rec[0];control('next').value=rec[1];changed()};
 $('start').onclick=()=>{
 const q=$('idea').value.trim();if(!q)return $('idea').focus();
 switchTo(-1);control('title').value=q.slice(0,28);control('problem').value=q.slice(0,1500);
 $('plan').onclick();control('owner').focus()};
 $('example').onclick=()=>{control('inventory').value='工單,批次,帳面,保留,待驗,報表\n手機試產01,A,600,100,100,650';changed()};
 $('upload').onchange=async e=>{const f=e.target.files[0],t=token;if(!f)return;if(f.size>200000)return alert('檔案請小於 200 KB');const raw=await f.text();if(t===token){control('inventory').value=raw;changed()}};
 $('generate').onclick=()=>{const p=read();control('config').value=JSON.stringify(Twin.defaults[p.template],null,2);changed()};
 $('applyData').onclick=()=>{try{const p=read(),a=inventory(p.inventory);
 if(p.template!=='material')throw Error('請先選擇備料預警');
 if(a.drift&&!confirm('報表與帳面有差異。已確認快照時間並使用帳面扣減後的數量？'))return;
 control('config').value=JSON.stringify({...JSON.parse(p.config||JSON.stringify(Twin.defaults.material)),ready:a.ready},null,2);changed()}catch(e){$('check').textContent=e.message}};
 $('trial').onclick=()=>{ticket=null;const p=read();try{
 if(p.template==='material'&&p.inventory.trim()&&inventory(p.inventory).ready!==JSON.parse(p.config).ready)throw Error('請先引用最新的可用量');
 const result=runRule(p.template,p.config);ticket={key:signature(p),result};lab.last=result;
 $('check').textContent=result;changed()}catch(e){$('check').textContent='未通過 · '+e.message}};
 $('promote').onclick=()=>{const p=read();
 if(!ticket||signature(p)!==ticket.key||!p.reviewer.trim())return $('check').textContent='請先通過本次驗收並填寫驗收人。';
 const name='v'+(lab.events.length+1);
 lab.versions.push({name,k:p.template,raw:p.config,reviewer:p.reviewer,result:ticket.result});
 lab.events.push(day()+' 啟用 '+name+' · '+p.reviewer);ticket=null;$('runLive').onclick();changed()};
 $('rollback').onclick=()=>{if(!lab.versions.length)return;
 const old=lab.versions.pop();lab.events.push(day()+' 撤回 '+old?.name);ticket=null;$('runLive').onclick();changed()};
 $('runLive').onclick=()=>{const v=lab.versions.at(-1);
 try{$('live').textContent=v?v.name+' · '+v.reviewer+'\n'+runRule(v.k,v.raw):'尚無啟用版本'}catch(e){$('live').textContent='停止執行 · '+e.message}};
 $('sampleTests').onclick=()=>{control('cases').value='1 缺料兩小時\n0 已全數交貨\n1 放行時間待確認\n0 驗收通過';changed()};
 $('race').onclick=async()=>{
 const p=read(),t=token,key=testKey(p);delete lab.result;changed();
 try{
 const cases=p.cases.trim().split(/\r?\n/).map(l=>l.match(/^([01])\s+(.+)$/));
 if(cases.length>30||cases.some(x=>!x)||new Set(cases.map(x=>x[2].trim())).size!==cases.length)throw Error('請填 1–30 道不同題目，每行以 0 或 1 加空白開頭');
 if(!p.baseModel||!p.cheapModel||p.baseModel===p.cheapModel||!p.priceA||!p.priceB)throw Error('請填兩個不同模型和單次費用');
 $('race').disabled=true;
 const results=[];
 for(const [model,price] of [[p.baseModel,p.priceA],[p.cheapModel,p.priceB]]){
 const r={model,price:+price,n:cases.length,positive:0,ok:0,miss:0};const start=Date.now();
 for(const [,label,q] of cases){
 if(t!==token||testKey(read())!==key)return;
 $('winner').textContent=model+' 測試中，已完成 '+r.n+' 題中的 '+(r.done||0)+' 題';
 const pred=await classify(model,q);r.done=(r.done||0)+1;
 r.ok+=Number(pred===label);if(label==='1'){r.positive++;if(pred!=='1')r.miss++}
 }r.ms=Math.round((Date.now()-start)/r.n);results.push(r)}
 if(t!==token||testKey(read())!==key)return;
 const choice=compareModels(...results),text=results.map(r=>r.model+' · 正確 '+r.ok+'/'+r.n+' · 漏報 '+r.miss+' · 平均 '+r.ms+' ms · 每合格件 NT$ '+(r.ok?(r.n*r.price/r.ok).toFixed(3):'待估')).join('\n')+'\n建議路由 '+choice;
 lab.result={key,choice,text,results};$('winner').textContent=text;changed();
 }catch(e){if(t===token)$('winner').textContent=e.message}finally{if(t===token)$('race').disabled=false}};
 $('route').onclick=async()=>{
 const p=read(),t=token,r=lab.result;
 if(!r||testKey(p)!==r.key||!['A','B'].includes(r.choice)||!Array.isArray(r.results)||r.results.length!==2||compareModels(...r.results)!==r.choice||!p.problem)return $('winner').textContent='未達門檻，請人工覆核或補充測試。';
 try{const result=await classify(r.choice==='B'?p.cheapModel:p.baseModel,p.problem);
 if(t===token&&r===lab.result&&testKey(read())===r.key&&read().problem===p.problem)$('winner').textContent=r.text+'\n本案結果 · '+({'0':'正常','1':'需要追蹤'}[result]||'格式異常，請人工覆核')}
 catch(e){if(t===token)$('winner').textContent=e.message+'，轉人工'}};
 $('summary').onclick=()=>{
 const p=read(),r=assess(p),a=document.createElement('a');
 const text=['# '+p.title,day()+' · '+p.owner+' · '+p.stage,p.problem,p.flow,'預估 ROI '+percent(r.roi),$('real').textContent,experiment(p),p.decision,p.options,'下一步 '+p.next,p.date,lab.last,...lab.events,lab.result?.key===testKey(p)?lab.result.text:'尚無有效模型評測','## SOP',p.sop].join('\n\n');
 a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download='project-'+day()+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
}
function experiment(p){
 const rows=[];
 for(const k of ['A','B']){
  const n=+p['size'+k],ok=+p['pass'+k],fee=+p['fee'+k];
  if(!(n>0)||p['pass'+k]===''||p['fee'+k]==='')return '兩組皆填妥後比較合格率與每件成本。';
  if(!Number.isInteger(n)||!Number.isInteger(ok)||ok<0||ok>n||!(fee>=0))return '請核對合格件數、樣本數及總費用。';
  rows.push({quality:ok/n*100,cost:ok?fee/ok:null});
 }
 const [a,b]=rows;
 return rows.map((x,i)=>(i?'B':'A')+' 合格率 '+percent(x.quality)+' · 每合格件 '+(x.cost===null?'無合格件':'NT$ '+x.cost.toFixed(2))).join('\n')+'\nB 相對 A 合格率差 '+(b.quality-a.quality).toFixed(1)+' 個百分點'+(a.cost&&b.cost!==null?'，每件節省 '+percent((a.cost-b.cost)*100/a.cost):'')+'。僅描述樣本，不自動放行。';
}
