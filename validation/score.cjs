const predict=require('../dist/predict.js'),assert=require('node:assert/strict')
for(const name of ['blr','kolar']){
 const h=require('./'+name+'.json').hourly
 const origin='2026-12-20T12:00',p=predict(h,origin)
 console.log(name,p.stats.map(s=>s.score));assert.equal(p.audit.length,28);p.stats.forEach((s,j)=>{for(const k of [1,2]){let metric=p.audit.reduce((t,row)=>t+Math.abs(row[1+j*3]-row[1+j*3+k])**(j===2?2:1),0)/28;assert(Math.abs(metric-(k===1?s.score:s.baseline))<1e-9)}})
 for(const a of Object.values(h))a.splice(h.time.indexOf(origin)+1)
 assert.deepEqual(predict(h,origin),p)
 h.temperature_2m.fill(null)
 assert.throws(()=>predict(h,origin))
}
