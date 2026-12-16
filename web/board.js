function day(offset=0){
 const d=new Date();d.setDate(d.getDate()+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function portfolio(items){
 const today=day(),end=day(7);
 const all=items.map((p,i)=>{
  const open=p.stage!=='結案',date=String(p.date||''),late=open&&date&&date<today;
  const gap=open&&(!date||!String(p.next).trim());
  const todo=open&&(gap||date<=end);
  const rank=!open?5:late?0:date===today?1:gap?2:todo?3:4;
  return {p,i,open,date,late,gap,todo,rank,...assess(p)};
 }).sort((a,b)=>a.rank-b.rank||a.date.localeCompare(b.date)||(b.score??-1)-(a.score??-1));
 const open=all.filter(x=>x.open),priced=open.filter(x=>x.cost>0);
 const total=k=>priced.reduce((s,x)=>s+x[k],0);
 const cost=total('cost'),gain=total('gain');
 return {all,open,todo:open.filter(x=>x.todo),missing:open.length-priced.length,cost,gain,roi:cost?(gain-cost)*100/cost:null};
}
const safe=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent=n=>n==null?'待估':Number(n.toFixed(1))+'%';
function pick(view){
 $('view').value=view;$('search').value='';$('sort').value='when';render();$('projects').scrollIntoView({behavior:'smooth'});
}
function paint(items,edit){
 const {all,open,todo,missing,cost,gain,roi}=portfolio(items),late=open.filter(x=>x.late).length;
 $('today').textContent=day().replaceAll('-',' / ')+'　 ·　手機製造事業部';
 function fill(id,html,fn){
  $(id).innerHTML=html;
  $(id).querySelectorAll('button').forEach(b=>b.onclick=()=>fn(b.dataset.id));
 }
 const card=(k,name,v,hint,icon)=>'<button data-id="'+k+'"><span>'+name+'</span><i>'+icon+'</i><strong>'+v+'</strong><small>'+hint+'</small></button>';
 fill('metrics',card('open','未結案專案',open.length,'共 '+all.length+' 案 · '+open.filter(x=>x.p.stage==='暫停').length+' 暫停','▦')+
 card('','組合預估 ROI',percent(roi),'已估 '+(open.length-missing)+' 案 · '+missing+' 待估','↗')+
 card('todo','近期跟進',todo.length,'七日內到期或待補資料','◷')+
 card('late','已逾期',late,late?'請更新追蹤日期與行動':'目前沒有逾期項目','!'),pick);
 const status=x=>!x.open?'已結案':x.late?'已逾期':!x.date?'待排程':x.date===day()?'今天':x.date===day(1)?'明天':x.date.slice(5).replace('-','/');
 const action=x=>!x.open?'已結案':x.p.next||'請補上下一步';
 const openProject=id=>edit(+id);
 fill('tasks',todo.slice(0,3).map(x=>'<button class="task" data-id="'+x.i+'"><em class="'+(x.late?'red':'')+'">'+safe(status(x))+'</em><span>'+safe(action(x))+'<small>'+safe(x.p.title)+' · '+safe(x.p.owner)+'</small></span><b>›</b></button>').join('')||'<p>近期沒有待跟進項目。</p>',openProject);
 const bar=(name,n)=>'<div class="row">'+name+'<b>'+money(n)+'</b></div><div class="rail"><div style="width:'+100*Math.abs(n)/Math.max(1,cost,Math.abs(gain))+'%"></div></div>';
 $('finance').innerHTML=cost?bar('年效益',gain)+bar('總成本',cost)+'<div class="row net">預估淨效益<strong class="'+(gain<cost?'red':'')+'">'+money(gain-cost)+'</strong></div><small>淨效益 ÷ 總成本，排除 '+missing+' 筆待估</small>':'尚無已估成本，請先填寫投資試算。';
 const q=$('search').value.trim().toLowerCase(),v=$('view').value,s=$('sort').value;
 const visible=all.filter(x=>(x.p.title+' '+x.p.owner+' '+(x.p.sop||'')).toLowerCase().includes(q)&&(!v||v===x.p.stage||(v==='missing'?x.open&&!x.cost:['open','late','todo'].includes(v)&&x[v])));
 if(['roi','score'].includes(s))visible.sort((a,b)=>(b[s]??-Infinity)-(a[s]??-Infinity));
 $('count').textContent=visible.length+' / '+all.length;
 fill('list',visible.map(x=>{
  const p=x.p,n=!x.open?100:p.progress==null||p.progress===''?null:Math.min(100,Math.max(0,+p.progress||0));
  return '<button class="line project" data-id="'+x.i+'"><span><b>'+safe(p.title)+'</b><small>'+safe(p.owner)+(x.p.lab?.versions?.length?' · 已啟用':'')+' · '+(x.score??'待估')+(x.score==null?'':' 分')+'</small></span>'+
  '<span><span class="row">'+safe(p.stage)+' <b>'+(n===null?'待填':n+'%')+'</b></span><span class="rail"><span style="width:'+(n??0)+'%"></span></span></span>'+
  '<strong class="'+(x.roi<0?'red':'')+'">'+percent(x.roi)+'</strong><span>'+safe(action(x))+(x.open&&p.risk?'<small class="red">卡點 · '+safe(p.risk)+'</small>':'')+'</span>'+
  '<span class="'+(x.late?'red':'')+'">'+safe(status(x))+'<small>'+safe(x.date)+'</small></span><b>›</b></button>';
 }).join('')||'<p>沒有符合條件的專案。<button data-id="reset">清除篩選</button></p>',id=>id==='reset'?pick(''):openProject(id));
}

// Export only the portfolio summary. Keep the form, prompts and backups private.
function meeting(items){
 const {all,open,missing,cost,gain,roi}=portfolio(items);
 const td=x=>'<td>'+safe(x)+'</td>';
 const table=all.map(x=>{
  const p=x.p;
  const done=!x.open?'100%':p.progress==null||p.progress===''?'待填':p.progress+'%';
  return '<tr>'+[p.title,p.owner,p.stage+' · '+done,percent(x.roi),x.open?p.next||'待補':'已結案',x.open?(x.late?'逾期 · ':'')+(x.date||'待排程'):'—',x.open?p.risk||'—':'—'].map(td).join('')+'</tr>';
 }).join('');
 return '<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>專案週會 '+day()+'</title><style>body{font:15px/1.7 system-ui,sans-serif;max-width:1200px;color:#232943;margin:4% auto;padding:16px}div{overflow:auto}h1{color:#4538c0}table{border-collapse:collapse;width:100%;min-width:750px}td,th{padding:13px 8px;text-align:left;border-bottom:1px solid #ddd;overflow-wrap:anywhere;max-width:280px}th{background:#efeffb}small{color:#505975}tr{break-inside:avoid}@media print{div{overflow:visible}table{font-size:11px;min-width:0}}</style><small>Enterprise AI Transformation Platform　／　匯出時間 '+safe(new Date().toLocaleString('zh-TW'))+'</small><h1>專案週會摘要</h1><p>未結案 '+open.length+' 件　 ·　預估 ROI '+percent(roi)+'　 ·　首年成本 NT$ '+money(cost)+'　 ·　淨效益 NT$ '+money(gain-cost)+'</p><div><table><thead><tr><th>專案</th><th>負責人</th><th>進度</th><th>預估 ROI</th><th>下一步</th><th>追蹤日</th><th>卡點</th></tr></thead><tbody>'+table+'</tbody></table></div><small>離線快照，包含全部專案。投資組合不計結案與 '+missing+' 筆待估。金額為首年估算，未經實績驗證。</small></html>';
}
