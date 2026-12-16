/* Local role-playing exercise. No remote calls, identity claims or deployment credentials. */
(function(root){
const stages=['需求','資料確認','雙腦驗證','UAT','核准','試點','正式運行','封存'];
const owners=['產品 PM','資料負責人','AI 工程師','業務驗收人','上版主管','維運工程師','維運工程師','上版主管'];
const labels=['送交資料確認','鎖定資料版本','建立並跑雙腦測試','接受結果','核准試點','正式上版','結案下架','新一輪需求'];
const domains={material:['試產備料','物控','生管','確認到貨、現貨、檢驗時間與產能。','整批及分批開線須各自符合工廠規則。'],yield:['良率監控','品保資料組','品保主管','確認良品數、抽驗數與門檻。','門檻須使用原始比率，剛好達標不得誤報。'],schedule:['里程碑預警','專案排程組','專案主管','確認延誤日數與可用緩衝。','只在扣除緩衝後的影響超過門檻時通知。']};
function roles(k){let r=owners.slice();r[1]=domains[k][1];r[3]=domains[k][2];return r}
function fresh(k){return {k,i:0,n:1,events:[],active:'人工覆核',fallback:'人工覆核',fault:false,evidence:null}}
function update(s,user,act,on,note,proof){
 const need=roles(s.k)[s.i],before=stages[s.i],id='R'+String(s.n).padStart(2,'0');
 if(user!==need)throw Error('請由「'+need+'」處理。');
 if(!on&&['next','fail'].includes(act)&&s.i>=2&&s.i<=5)throw Error('B 離線，暫停驗收及上版。');
 let verb=labels[s.i];
 if(act==='next'){
   if(s.fault&&s.i===5)throw Error('試點異常，請先回復。');
   if(s.i===2){
     if(!proof||proof.ok!==10||!proof.match)throw Error('驗證未通過。');
     s.evidence=proof;
   }
   if(s.i>=3&&s.i<=5&&!s.evidence)throw Error('缺少驗收證據。');
   if(s.i===4)s.fallback=s.active;
   if(s.i===5)s.active=id;
   if(s.i===6)s.active='人工覆核';
   if(s.i===7){s.n++;s.i=0;s.evidence=null}else s.i++;
 }else if(act==='fail'&&[5,6].includes(s.i)){s.fault=true;verb='發現漏報，暫停自動輸出'}
 else if(act==='back'&&[5,6].includes(s.i)){verb='回復至'+s.fallback;s.active=s.fallback;s.fault=false;s.i=0;s.n++;s.evidence=null}
 else if(act==='reject'&&[3,4].includes(s.i)){if(!note.trim())throw Error('請先填寫退回原因。');verb='退回需求，舊簽核失效';s.n++;s.i=0;s.evidence=null}
 else throw Error('無效操作');
 s.events.unshift({id,before,verb,user,note,time:new Date().toLocaleString('zh-TW'),proof:before==='雙腦驗證'?proof:null})
}
if(typeof module!=='undefined'){module.exports={update,roles,fresh};return}
const $id=x=>document.getElementById(x);
let states={},key='material',actor=owners[0],temporary=false;
try{states=JSON.parse(localStorage.getItem('tpr2')||'{}')}catch{temporary=true}
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function render(){
 let s=states[key]||(states[key]=fresh(key)),d=domains[key],i=s.i,rr=roles(key),want=rr[i];
 const role=Array.from(new Set(rr)).map(x=>'<option '+(x===actor?'selected':'')+'>'+x+'</option>').join('');
 const brief=['PM 定義需求與成功條件，使用下方固定工單。',d[3],'A 組合規則，B 獨立重算，所有測項通過才能送驗。',d[4],'確認 UAT 與版本一致，授權單一試點。','以單線試跑模擬發現漏報，或核准後擴大。','維運追蹤漏報與異常，可回復或下架。','保留歷次證據，停止這個版本的自動輸出。'][i];
 const actions='<button class="on" data-a="next">'+labels[i]+'</button>'+(i===3||i===4?' <button data-a="reject">退回修改</button>':'')+([5,6].includes(i)?' <button data-a="fail">模擬漏報</button> <button data-a="back">回復前版</button>':'');
 $id('release').innerHTML='<div class="row"><h2>上版協作中心</h2><small>角色演練 · 本機模擬，無真實部署</small></div><nav>'+Object.entries(domains).map(([k,v])=>'<button data-d="'+k+'" class="'+(k===key?'on':'')+'">'+v[0]+'</button>').join('')+'</nav><div class="rail">'+stages.map((x,j)=>'<div class="'+(j<i?'done':j===i?'now':'')+'">'+(j<i?'✓ ':'')+x+'</div>').join('')+'</div><div class="grid"><div><article class="'+(s.fault?'warn':'blue')+'"><small>R'+String(s.n).padStart(2,'0')+'　／　目前服務：'+escape(s.fault?'人工覆核（暫停）':s.active)+'</small><strong>'+want+' · '+stages[i]+'</strong>'+(s.fault?'試點或正式環境出現漏報。請回復到 '+escape(s.fallback)+'。':brief)+'</article><small>固定驗收工單，與工作台的自由試算分開</small><p>'+Twin.examples[key]+'</p>'+(s.evidence?'<article>雙腦驗證 '+s.evidence.first+'/10 → 10/10<br>'+escape(s.evidence.text)+'</article>':'')+'</div><div><label>扮演角色<select id="who">'+role+'</select></label><label>交接備註<input id="msg" maxlength="160" placeholder="退回時請填寫原因"></label><nav>'+actions+'</nav><div role="alert" class="bad" id="reason"></div><small>演練會自動帶入下一位負責人。可切換其他角色測試權限。</small></div></div><details open><summary>上版紀錄（'+s.events.length+'）</summary>'+s.events.slice(0,5).map(e=>'<div style="padding:8px 0;border-bottom:1px solid #dbe8ea;overflow-wrap:anywhere"><b>'+escape(e.id+' · '+e.user)+'</b>　'+escape(e.verb)+'　'+escape(e.note)+'<br><small>'+escape(e.time)+(e.proof?'　'+escape(e.proof.text):'')+'</small></div>').join('')+'</details><div class="row"><small>'+(temporary?'暫存於本次工作階段':'上版紀錄保留在此瀏覽器')+'</small><button id="json">匯出完整交接紀錄</button></div>';
 $id('who').onchange=e=>actor=e.target.value;
 $id('release').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{key=b.dataset.d;actor=roles(key)[states[key]?.i||0];render()});
 $id('release').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
 try{
 let proof=null;
 if(i===2&&online&&actor===want){
 const p=Twin.defaults[key],r=Verifier.compile(key,p,online),q=Verifier.execute(r.agent,p,online);
 const result=reportFor(key,p,q);
 proof={ok:r.attempts.at(-1).review.ok,first:r.attempts[0].review.ok,match:q.matches,text:result,version:r.agent.version,config:p,tests:r.attempts};
 }
 update(s,actor,b.dataset.a,online,$id('msg').value,proof);
 try{localStorage.setItem('tpr2',JSON.stringify(states))}catch{temporary=true}
 actor=rr[s.i];render();
 }catch(e){$id('reason').textContent=e.message}
 });
 $id('json').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.download='phone-'+key+'-release.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
}
function reportFor(k,p,q){return k==='material'?'整批最快 '+Twin.clock(q.c.release)+' 開線。'+q.b.reason:k==='yield'?'良率 '+q.c.percent+'%。'+q.b.reason:'淨延誤 '+q.c.days+' 天。'+q.b.reason}
$id('switcher').onclick=()=>{const box=$id('release'),show=box.hidden;box.hidden=!show;$id('bench').hidden=show;$id('switcher').textContent=show?'回試產工作台':'上版與多人協作演練';if(show)render()};
})(globalThis);
