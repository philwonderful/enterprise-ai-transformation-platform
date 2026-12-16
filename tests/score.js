const a=require('node:assert/strict'),score=require('../web/score');
const p={volume:600,before:25,after:10,hour:600,reuse:60,extra:0,setup:180000,monthly:12000,days:15,due:14,impact:5,data:4,proof:2};
a.equal(score(p).score,83);a.equal(score(p).roi,100);a.equal(score({...p,volume:300}).roi,0);
a.equal(score({...p,setup:0,monthly:0}).score,null);
a.equal(score({...p,volume:0,extra:259200,setup:108000,monthly:0,days:5,due:80,impact:2,data:5}).score,67);
console.log('Portfolio checks passed');
