// Lightweight form simulation for CI, independent of a browser.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('web/index.html','utf8'),els={},named={};
class Item {
 close(){} showModal(){} querySelectorAll(){return []} constructor(){this.value='';this.children=[];this.style={}}
 append(x){this.children.push(x)}
 replaceChildren(){this.children=[];this.style={}}
 insertAdjacentHTML(_,markup){scan(markup)}
 addEventListener(){}
 reset(){}
}
function scan(s){
 for(const m of s.matchAll(/id="(\w+)"/g))els[m[1]]=new Item();
 for(const m of s.matchAll(/<(?:input|textarea|select)[^>]* name="(\w+)"/g))named[m[1]]=new Item();
}
scan(html);els.edit.elements={namedItem:k=>named[k]};
let saved; const storage={};
const ctx=vm.createContext({JSON,setInterval:()=>{},document:{getElementById:k=>els[k],createElement:()=>new Item()},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v;if(k==="enterpriseAI.v20")saved=v}},FormData:class{constructor(){return Object.entries(named).map(([k,v])=>[k,v.value])}},innerWidth:1200,confirm:()=>true,alert:assert.fail});
for(const k of ['score','board','engine','reviewer','studio','portal'])vm.runInContext(fs.readFileSync('web/'+k+'.js','utf8'),ctx);
assert.match(els.out.innerHTML,/83 \/ 100/);
named.volume.value='300';els.edit.oninput();assert.match(els.out.innerHTML,/ROI 0.0%/);
els.edit.onsubmit({preventDefault(){}});
const backup=saved;
els.new.onclick();named.title.value='test';named.problem.value='通話';named.owner.value='PM';
els.edit.onsubmit({preventDefault(){}});
assert.equal(JSON.parse(saved).length,5);
els.restore.onchange({target:{files:[{text:async()=>backup}]}}).then(()=>{
 assert.equal(JSON.parse(saved).length,4);assert.equal(named.volume.value,'300');console.log('Form simulation passed');
});
const demo=JSON.parse(backup);
assert.equal(ctx.portfolio(demo).cost,632000);
assert.equal(ctx.portfolio(demo).missing,1);
assert.equal(ctx.portfolio(demo).all[0].late,true);
assert.equal(ctx.portfolio(demo).todo.length,4);
demo[0].stage='結案';
assert.equal(ctx.portfolio(demo).cost,308000);
assert.equal(ctx.portfolio(demo).todo.length,3);
assert.equal(ctx.portfolio([demo[0]]).roi,null);
assert.equal(ctx.portfolio([{...demo[1],date:ctx.day(8)}]).todo.length,0);
assert.equal(ctx.portfolio([{...demo[1],date:ctx.day(8),next:''}]).todo.length,1);
const report=ctx.meeting([{...demo[1],title:'<unsafe>',problem:'private-text',log:['private-note']}]);
assert.ok(report.includes('&lt;unsafe&gt;')&&!report.includes('private-'));
els.search.value='通話';els.search.oninput();assert.equal(els.count.textContent,'1 / 5');
els.search.value='';els.view.value='late';els.view.oninput();assert.equal(els.count.textContent,'1 / 5');
console.log('Dashboard, date filters and offline report passed');
assert.equal(ctx.inventory('工單,批次,帳面,保留,待驗,報表\n01,A,600,100,100,650').ready,400);
assert.throws(()=>ctx.inventory('工單,批次,帳面,保留,待驗,報表\n01,A,600,100,100,650\n01,A,1,0,0,1'));
assert.throws(()=>ctx.inventory('工單,批次,帳面,保留,待驗,報表\n01,A,30,100,100,650'));
for(const k of Object.keys(ctx.Twin.defaults))assert.match(ctx.runRule(k,JSON.stringify(ctx.Twin.defaults[k])),/10\/10/);
const clean={price:1,ok:10,n:10,positive:5,miss:0};
assert.equal(ctx.compareModels(clean,{...clean,price:.5}),'B');
assert.equal(ctx.compareModels(clean,{...clean,price:.5,miss:1}),'A');
assert.equal(ctx.compareModels({...clean,n:4},clean),'人工');
assert.match(ctx.experiment({sizeA:20,sizeB:20,passA:20,passB:20,feeA:100,feeB:60}),/節省 40%/);
named.template.value='material';els.generate.onclick();els.trial.onclick();named.reviewer.value='PM';els.promote.onclick();
assert.match(els.live.textContent,/v1/);
els.trial.onclick();els.promote.onclick();assert.match(els.live.textContent,/v2/);
els.rollback.onclick();assert.match(els.live.textContent,/v1/);
console.log('Studio checks passed');
assert.equal(ctx.compareModels(clean,{...clean,price:.8}),'A');
assert.throws(()=>ctx.inventory('工單,批次,帳面,保留,待驗,報表\n01,A,2,,0,2'));
const t=ctx.inventory(fs.readFileSync('docs/inventory.csv','utf8'));
assert.equal(t.drift,50);
assert.ok(ctx.interview('夜市通話')[1].includes('72'));
