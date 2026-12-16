const assert=require('node:assert/strict'),T=require('../web/engine'),V=require('../web/reviewer');
for(const [k,s] of Object.entries(T.examples)){
 const {kind,p}=T.parse(s);assert.equal(k,kind);
 const r=V.compile(k,p);assert(!r.attempts[0].pass);assert(r.attempts[1].pass);assert.equal(r.attempts[1].review.ok,10);
 assert(!V.evaluate(T.compose(k,p,true,true),true).pass);
 assert(V.compile(k,p,false).pending);assert.throws(()=>V.execute(r.agent,p,false));
 assert.throws(()=>V.execute(JSON.parse(JSON.stringify(r.agent)),p));
 const {b}=V.execute(r.agent,p);
 assert.equal(b.impact,{material:120,yield:15,schedule:2}[k]);
 console.log(k,r.attempts.map(t=>t.review.ok),b.reason);
}
const p=T.defaults.material,a=V.compile('material',p).agent;
for(const split of [true,false])for(let eta=0;eta<1440;eta++)for(let iqc=0;iqc<=480;iqc+=60){
 const {c}=V.execute(a,{...p,eta,iqc,split});assert.equal(c.notify,eta+iqc>(split?840:480));
}
assert.equal(V.execute(a,{...p,split:true,eta:660}).b.impact,60);
assert.equal(V.execute(a,{...p,eta:null}).b.code,'unknown');
assert.throws(()=>V.compile('yield',{...T.defaults.yield,good:1100}));
console.log('25,920 timing comparisons passed');
const R=require('../web/release');
for(const k of Object.keys(T.examples)){
 const s=R.fresh(k),next=(act='next',on=true,note='')=>R.update(s,R.roles(k)[s.i],act,on,note,{ok:10,match:true});
 assert.throws(()=>R.update(s,'上版主管','next',true,''));
 next();next();assert.throws(()=>next('next',false));next();
 assert.throws(()=>next('reject'));next('reject',true,'需補驗');assert.equal(s.i,0);assert(!s.evidence);
 for(let n=0;n<5;n++)next();next('fail');assert.throws(()=>next());next('back');assert.equal(s.active,'人工覆核');
 for(let n=0;n<6;n++)next();assert.equal(s.active,'R03');next();assert.equal(s.i,7);
}
console.log('3 release lifecycle routes passed')
