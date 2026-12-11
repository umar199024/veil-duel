const {test}=require('node:test');
const assert=require('node:assert/strict');
const {winner,batch}=require('../web/game.js');
test('all nine move pairings',()=>{
 assert.deepEqual([0,1,2].map(a=>[0,1,2].map(b=>winner(a,b))),[[0,2,1],[1,0,2],[2,1,0]]);
});
test('all 729 weighted lineups match independent scoring',()=>{
 const sets=[0,1,2].flatMap(a=>[0,1,2].flatMap(b=>[0,1,2].map(c=>[a,b,c])));
 const points=(a,b)=>a.reduce((p,x,i)=>p+(b[i]===(x+2)%3?(i===1?2:1):0),0);
 for(const a of sets)for(const b of sets){
  const diff=points(a,b)-points(b,a);
  assert.equal(batch(a,b),diff>0?1:diff<0?2:0);
 }
});
