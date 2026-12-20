const predict=require('../dist/predict.js'),assert=require('node:assert/strict')
for(const name of ['blr','kolar']){
 const h=require('./'+name+'.json').hourly
 const origin='2026-12-20T12:00',p=predict(h,origin)
 console.log(name,p.stats.map(s=>[s.score,s.forestLoss,s.baseline]));assert.equal(p.audit.length,28);p.stats.forEach((s,j)=>{for(const k of [1,2,3]){let metric=p.audit.reduce((t,row)=>t+Math.abs(row[1+j*3]-row[k===3?10+j:1+j*3+k])**(j===2?2:1),0)/28;assert(Math.abs(metric-(k===1?s.score:k===2?s.baseline:s.forestLoss))<1e-9)}})
 for(const a of Object.values(h))a.splice(h.time.indexOf(origin)+1)
 assert.deepEqual(predict(h,origin),p)
 h.temperature_2m.fill(null)
 assert.throws(()=>predict(h,origin))
}
const {probeForest}=predict
assert.equal(probeForest([30,40]),null)
const anomaly=probeForest([...Array.from({length:35},(_,i)=>45+(i%10)),95])
console.log('Synthetic probe test',anomaly)
assert(anomaly.outside);assert(Number.isFinite(anomaly.score));assert(!probeForest(Array(21).fill(45)).outside)
