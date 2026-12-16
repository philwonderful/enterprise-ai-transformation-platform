function assess(p){
 const n=k=>Number(p[k]), cost=n('setup')+12*n('monthly'),
 gain=n('volume')*12*(n('before')-n('after'))/60*n('hour')*n('reuse')/100+n('extra');
 const roi=cost?(gain-cost)/cost*100:null;
 const days=n('days'),due=n('due');
 const grades=[roi===null?0:1+[0,25,75,150].filter(x=>roi>=x).length,n('impact'),
  1+[40,20,10,5].filter(x=>days<=x).length,due?1+[90,60,30,14].filter(x=>due<=x).length:1,n('data'),n('proof')];
 const score=cost?grades.reduce((a,v,i)=>a+v*[6,5,3,3,2,1][i],0):null;
 const action=!cost?'成本待估':score>=80?'優先試點':score>=65?'排入候選':'補證據或縮小範圍';
 return {score,gain,cost,roi,action,limited:n('proof')<3||n('data')<3};
}
if(typeof module!=='undefined')module.exports=assess;
