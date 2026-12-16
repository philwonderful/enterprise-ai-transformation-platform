/* Brain B. Independent acceptance oracle and version gate. */
(function(root){
'use strict';
const T=root.Twin;
const labels={late:'延後開線',pause:'中途斷料',ok:'符合條件',stock:'現貨足夠',short:'數量不足',unknown:'待確認',low:'良率過低',delay:'里程碑風險'};
const round=(n)=>Number(n.toFixed(4));
function judge(k,p){
 T.validate(k,p);
 let code,reason,impact=null;
 if(k==='material'){
   // Reverse the deadline instead of using A's forward time calculation.
   const due=p.start-p.iqc+(p.split?Math.floor((60*p.ready)/p.rate):0);
   if(p.ready>=p.units){code='stock';reason='現貨已足夠，不依賴新料。'}
   else if(p.units>p.lot+p.ready){code='short';impact=p.units-(p.ready+p.lot);reason='合計仍缺 '+impact+' 組。'}
   else if(p.eta===null){code='unknown';reason='缺少到廠時間，不得判定準時。'}
   else{
     const enough=p.split?(p.eta+p.iqc-p.start)*p.rate<=60*p.ready:p.start-p.eta>=p.iqc;
     code=enough?'ok':p.split?'pause':'late';impact=Math.max(0,p.eta-due);
     reason='從用料期限倒推，最晚須在 '+T.clock(due)+' 到廠，供應商預計 '+T.clock(p.eta)+' 到。';
   }
 }else if(k==='yield'){
   const needed=Math.ceil(Math.round(p.target*100)*p.total/10000);
   code=p.good<needed?'low':'ok';impact=Math.max(0,needed-p.good);
   reason='至少需 '+needed+' 台合格，實際有 '+p.good+' 台。';
 }else{
   code=p.delay>p.slack+p.threshold?'delay':'ok';impact=Math.max(0,p.delay-p.slack);
   reason='緩衝加通報門檻共 '+(p.slack+p.threshold)+' 天，實際延誤 '+p.delay+' 天。';
 }
 return {code,impact,reason,notify:!['ok','stock'].includes(code)&&p.channel!=='僅報告'};
}
const fixtures={
 material:[
 ['正常齊料',{eta:180},'ok'],['放行剛好趕上',{eta:240},'ok'],['已到廠但未放行',{},'late'],
 ['分批剛好銜接',{eta:600,split:true},'ok'],['分批中途缺料',{eta:660,split:true},'pause'],
 ['交期空白',{eta:null},'unknown'],['只到 300 組',{lot:300},'short'],['現貨充足',{ready:1000,eta:null},'stock']
 ],
 yield:[
 ['準確達標',{good:980},'ok'],['差一台達標',{good:979},'low'],['正常批次',{good:992},'ok'],['全數不合格',{good:0},'low'],
 ['全數合格',{good:1000},'ok'],['小批量',{total:10,good:9},'low'],['小數門檻',{target:96.55,good:966},'ok'],['低於門檻',{good:800},'low']
 ],
 schedule:[
 ['延誤等於緩衝',{delay:2,slack:2},'ok'],['剛好等於門檻',{delay:2},'ok'],['準時',{delay:0},'ok'],
 ['無緩衝',{delay:3,slack:0},'delay'],['超過門檻',{delay:5},'delay'],['高門檻',{threshold:5},'ok'],
 ['零容忍',{delay:1,slack:0,threshold:0},'delay'],['不影響里程碑',{delay:1,slack:4},'ok']
 ]
};
const accepted=new WeakSet();
function verify(a,online=true){
 if(!online)throw Error('B 離線，尚未驗收。');
 const k=a.kind;
 const tests=fixtures[k].map(([name,patch,want])=>{
   const p={...T.defaults[k],...patch},actual=T.run(a,p),ref=judge(k,p);
   return {name,want:labels[want],actual:labels[actual.code],pass:actual.code===want&&ref.code===want&&actual.notify===ref.notify};
 });
 const sample={...T.defaults[k]},seen=new Set();
 if(k==='material')sample.eta=800;
 const once=T.run(a,sample,seen),twice=T.run(a,sample,seen);
 const dedup=once.notify&&!twice.notify;
 tests.push({name:'相同事件去重',want:'只提醒一次',actual:dedup?'只提醒一次':'異常',pass:dedup});
 const right=a.grants.every(g=>['input.read','report.local','draft.local'].includes(g))&&a.grants.length===3;
 tests.push({name:'權限檢查',want:'唯讀與草稿',actual:right?'唯讀與草稿':'要求寫入',pass:right});
 const ok=tests.filter(x=>x.pass).length;
 return {tests,ok,pass:ok===tests.length,version:a.version};
}
function compare(a,p){
 const c=T.run(a,p),b=judge(a.kind,p);
 let matches=c.code===b.code&&c.notify===b.notify;
 if(a.kind==='material'){
   if(c.code==='short')matches=matches&&b.impact===c.short;
   if(c.margin!=null)matches=matches&&b.impact===Math.max(0,-c.margin)&&c.release===p.eta+p.iqc;
 }
 if(a.kind==='schedule')matches=matches&&c.days===b.impact;
 if(a.kind==='yield')matches=matches&&round(c.percent)===round(p.good/p.total*100);
 return{matches,c,b};
}
function evaluate(candidate,online){
 if(!online)throw Error('B 離線，禁止啟用。');
 const self=T.smoke(candidate),review=verify(candidate),pair=compare(candidate,candidate.config);
 const pass=self.every(Boolean)&&review.pass&&pair.matches;
 if(pass){
   for(const v of [candidate.config,candidate.grants,candidate.steps,candidate])Object.freeze(v);
   accepted.add(candidate);
 }
 return {self,review,pass};
}
function compile(k,p,online=true){
 const seed=T.compose(k,p);
 if(!online)return {pending:true,self:T.smoke(seed),attempts:[],agent:null};
 const attempts=[evaluate(seed,true)];
 let live=seed;
 if(!attempts[0].pass){
   live=T.compose(k,p,true);
   attempts.push(evaluate(live,true));
 }
 return {pending:false,attempts,agent:accepted.has(live)?live:null};
}
function execute(agent,p,online=true){
 if(!online||!accepted.has(agent))throw Error('尚未取得第二顆大腦的核准。');
 const r=compare(agent,p);
 if(!r.matches)throw Error('兩顆大腦判斷不一致，結果已暫停。');
 return r;
}
const api={labels,judge,verify,evaluate,compile,execute};
root.Verifier=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
