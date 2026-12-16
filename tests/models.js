const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const items={},get=id=>items[id]??={value:'',querySelectorAll:()=>[]};
let calls=[];
const p={baseModel:'local-a',cheapModel:'local-b',priceA:'1',priceB:'.4',cases:Array.from({length:10},(_,i)=>i%2+' 訊息'+i).join('\n'),problem:'訊息1'};
const ctx=vm.createContext({dirty:false,$,location:{hostname:'127.0.0.1'},read:()=>p,preview(){},form:{querySelectorAll:()=>[],elements:{namedItem:get}},fetch:async(url,o)=>{
 const req=JSON.parse(o.body);assert.equal(url,'/api/advice');assert.ok(req.classify);calls.push(req.model);return {ok:true,json:async()=>({answer:String(Number(req.question.slice(-1))%2)})};
}});
function $(id){return get(id)}
vm.runInContext(fs.readFileSync('web/studio.js','utf8'),ctx);
ctx.bindStudio();ctx.loadStudio({});
(async()=>{
 await get('race').onclick();
 assert.equal(calls.length,20);assert.match(get('winner').textContent,/路由 B/);
 await get('route').onclick();assert.equal(calls.at(-1),'local-b');assert.match(get('winner').textContent,/需要追蹤/);
 p.priceB='1';await get('route').onclick();assert.equal(calls.length,21);
 console.log('Model routing with simulated responses passed');
})().catch(e=>{console.error(e);process.exitCode=1});
