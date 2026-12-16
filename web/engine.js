/* TwinPilot • portable execution layer. All generated programs use a closed set of operations. */
(function (root) {
'use strict';
const PARTS={
 '相機模組':{ready:600,lot:400,eta:360},
 '螢幕':{ready:300,lot:700,eta:420},
 '電池':{ready:800,lot:200,eta:240}
};
const defaults={
 material:{part:'相機模組',units:1000,ready:600,lot:400,start:480,eta:360,iqc:240,rate:100,split:false,channel:'LINE'},
 yield:{total:1000,good:965,target:98,channel:'Teams'},
 schedule:{delay:3,slack:1,threshold:1,channel:'Teams'}
};
const names={material:'試產備料',yield:'良率監控',schedule:'里程碑預警'};
const examples={
 material:'手機週五 08:00 試產 1,000 台。幫我追蹤相機模組，影響開線就用 LINE 提醒我。',
 yield:'監控手機組裝良率，抽驗 1000 台，良品 965 台，低於 98% 就通知 Teams。',
 schedule:'追蹤 PVT 里程碑。供應商延誤 3 天，有 1 天緩衝，影響超過 1 天就通知 Teams。'
};
const pad=n=>String(n).padStart(2,'0');
function clock(t){
 if(t===null)return '待確認';
 let day=Math.floor(t/1440),minutes=t-day*1440;
 return (day===0?'':day===-1?'前一日 ':day===1?'隔日 ':day+' 天後 ')+pad(Math.floor(minutes/60))+':'+pad(minutes%60);
}
function duration(m){return m===0?'0 分鐘':[(m>=60?Math.floor(m/60)+' 小時':''),(m%60?m%60+' 分鐘':'')].filter(Boolean).join(' ')}
function parseTime(s){
 const m=String(s).match(/^([0-9]{1,2}):([0-9]{2})$/);
 return m&&+m[1]<24&&+m[2]<60?+m[1]*60 + Number(m[2]):NaN;
}
const field=(s,re,fallback)=>{const m=s.match(re);return m?Number(m[1]):fallback};
function parse(raw){
 const s=String(raw).normalize('NFKC').replaceAll(',','');
 const kind=/良率|良品|抽驗|yield|不良率/i.test(s)?'yield':/里程碑|緩衝|時差|延期|延誤.+天|schedule/i.test(s)?'schedule':/備料|料件|到料|齊料|零件|試產|開線|物料|電池|相機|鏡頭|螢幕|屏幕|面板|交期|物控|組裝|缺料|到貨/i.test(s)?'material':null;
 if(!kind)return null;
 let p={...defaults[kind]};
 if(/不通知|只看結果|不外送/.test(s))p.channel='僅報告';
 else if(/teams/i.test(s)&&/line/i.test(s))p.channel='兩者';
 else if(/teams/i.test(s))p.channel='Teams';
 else if(/line/i.test(s))p.channel='LINE';
 if(kind==='material'){
   p.part=/電池/.test(s)?'電池':/螢幕|屏幕|面板/.test(s)?'螢幕':'相機模組';
   Object.assign(p,PARTS[p.part]);
   p.units=field(s,/(?:試產|組裝|生產|工單|需求)\s*(\d+)\s*(?:台|支|部)/,field(s,/(\d+)\s*(?:台|支|部)/,p.units));
   p.ready=field(s,/(?:庫存|現貨|已放行|現有)[^\d]{0,4}(\d+)/,p.ready);
   p.lot=field(s,/(?:在途|另有|來料數量|待到貨)[^\d]{0,4}(\d+)/,p.lot);
   p.iqc=/免驗/.test(s)?0:60*field(s,/(?:IQC|檢驗|驗收|品檢|驗料)[^\d]{0,5}([\d.]+)\s*(?:小時|h)/i,4);
   p.rate=field(s,/(?:每小時|時產)[^\d]{0,3}(\d+)/,100);
   p.split=/分批|先用庫存/.test(s)&&!/不(?:可|能|准|允許)?分批|整批|齊套/.test(s);
   const times=[...s.matchAll(/(\d{1,2}:\d{2}|\d{1,2}點)/g)];
   for(const m of times){
     const t=parseTime(m[1].replace('點',':00'));
     const before=s.slice(Math.max(0,m.index-7),m.index),after=s.slice(m.index+m[1].length,m.index+m[1].length+5);
     if(/^\s*(?:到貨|到廠|抵達|送達|到料)/.test(after)||/(?:到貨|到廠|抵達|送達|到料|交期|ETA)[時間為約改成在預計是 ]*$/i.test(before))p.eta=t;
     else p.start=t;
   }
   if(/交期未定|交期未知|未回覆/.test(s))p.eta=null;
 }else if(kind==='yield'){
   p.total=field(s,/(?:抽驗|檢查|檢驗|抽查|抽檢|總共)[^\d]{0,3}(\d+)/,p.total);
   p.good=field(s,/(?:良品|合格)[^\d]{0,3}(\d+)/,p.good);
   p.target=field(s,/([\d.]+)\s*%/,p.target);
 }else{
   p.delay=field(s,/(?:晚|延遲|延誤|延期)[^\d]{0,4}(\d+)\s*天/,p.delay);
   p.slack=field(s,/(\d+)\s*天(?:的)?緩衝/,field(s,/緩衝[^\d]{0,4}(\d+)/,p.slack));
   p.threshold=field(s,/超過\s*(\d+)\s*天/,p.threshold);
 }
 return {kind,p};
}
const range=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function validate(k,p){
 if(!Object.hasOwn(defaults,k)||!p||!['LINE','Teams','兩者','僅報告'].includes(p.channel))throw Error('請選擇支援的任務及輸出通道。');
 if(k==='material'){
   if(!Object.hasOwn(PARTS,p.part)||!range(p.start,0,1439)||!(p.eta===null||range(p.eta,0,1439))||!range(p.iqc,0,1440)||typeof p.split!=='boolean')throw Error('請確認日期內的開線、到貨時間與 0 至 24 小時的檢驗工時。');
   if(!range(p.rate,1,100000)||!range(p.units,1,1000000)||!range(p.ready,0,1000000)||!range(p.lot,0,1000000))throw Error('需求與時產須為正整數，現貨和在途數量不能是負數。');
 }else if(k==='yield'){
   if(!range(p.total,1,10000000)||!range(p.good,0,p.total)||!Number.isFinite(p.target)||p.target<0||p.target>100||Math.abs(p.target*100-Math.round(p.target*100))>1e-6)throw Error('良品數不可大於抽驗數，目標良率介於 0 到 100%，最多兩位小數。');
 }else if(![p.delay,p.slack,p.threshold].every(n=>range(n,0,3650)))throw Error('延誤、緩衝和通報門檻須為 0 至 3650 的整數天數。');
 return true;
}
const LABELS={
 inventory:'盤點需求缺口',arrival:'直接採用到廠時間',release:'計入檢驗放行時間',supply:'計算供料期限',risk:'判斷缺料與停線',
 rate:'換算良率',rounded:'先四捨五入',precise:'原始比率比對',gross:'直接使用延誤天數',net:'扣除可用緩衝',threshold:'比較通報門檻',draft:'產生訊息草稿'
};
const programs={
 material:['inventory','arrival','supply','risk','draft'],
 yield:['rate','rounded','draft'],
 schedule:['gross','threshold','draft']
};
const changes={material:['arrival','release'],yield:['rounded','precise'],schedule:['gross','net']};
const fixes={material:'到廠後加入進料檢驗工時，再判斷能否放行。',yield:'先用未四捨五入的原始數據比對門檻，再格式化百分比。',schedule:'先扣除可吸收延誤的緩衝，再檢查對里程碑的影響。'};
const grants=['input.read','report.local','draft.local'];
function compose(kind,p,repaired=false,forbidden=false){
 validate(kind,p);
 const [from,to]=changes[kind];
 const options=Object.fromEntries(Object.keys(defaults[kind]).map(k=>[k,p[k]]));
 return {kind,version:forbidden?'1.2':repaired?'1.1':'1.0',config:options,
   trigger:{material:'eta.changed',yield:'batch.checked',schedule:'plan.changed'}[kind],
   steps:programs[kind].map(s=>s===from&&repaired?to:s),grants:forbidden?[...grants,'schedule.write']:[...grants]};
}
// A executes a typed, finite program. Models never get to execute arbitrary JavaScript.
const ops={
 inventory(c,p){c.need=Math.max(p.units-p.ready,0);c.short=Math.max(c.need-p.lot,0)},
 arrival(c,p){c.release=p.eta},
 release(c,p){c.release=p.eta==null?null:p.eta+p.iqc},
 supply(c,p){c.limit=p.start+(p.split?Math.floor(p.ready*60/p.rate):0)},
 risk(c,p){
   if(!c.need)c.code='stock';
   else if(c.short)c.code='short';
   else if(c.release===null)c.code='unknown';
   else {c.margin=c.limit-c.release;c.code=c.margin>=0?'ok':p.split?'pause':'late'}
 },
 rate(c,p){c.percent=100*p.good/p.total},
 rounded(c,p){c.code=Math.round(c.percent)<p.target?'low':'ok'},
 precise(c,p){c.code=p.good*10000<p.total*Math.round(p.target*100)?'low':'ok'},
 gross(c,p){c.days=p.delay},
 net(c,p){c.days=Math.max(0,p.delay-p.slack)},
 threshold(c,p){c.code=c.days>p.threshold?'delay':'ok'},
 draft(c,p,seen){
   const key=JSON.stringify(p);
   c.notify=!['ok','stock'].includes(c.code)&&p.channel!=='僅報告'&&!seen.has(key);
   if(c.notify)seen.add(key);
 }
};
function run(a,p=a.config,seen=new Set()){
 validate(a.kind,p);
 const c={};
 for(const s of a.steps){if(!Object.hasOwn(ops,s))throw Error('無法執行未登錄的步驟');ops[s](c,p,seen)}
 return c;
}
function smoke(a){
 const k=a.kind,d=defaults[k];
 const samples=k==='material'?[[{ready:1000},'stock'],[{eta:null},'unknown'],[{lot:300},'short']]:
 k==='yield'?[[{good:950},'low'],[{good:1000},'ok'],[{good:980},'ok']]:
 [[{delay:0},'ok'],[{delay:10},'delay'],[{delay:1},'ok']];
 return samples.map(([patch,want])=>run(a,{...d,...patch}).code===want);
}
const api={parse,validate,compose,run,smoke,clock,parseTime,duration,PARTS,defaults,names,examples,LABELS,fixes};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.Twin=api;
})(globalThis);
