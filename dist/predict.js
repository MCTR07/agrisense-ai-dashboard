// Fit separate one-day models locally. Inputs end at the forecast origin.
function predict(h,origin){
 const end=h.time.indexOf(origin.slice(0,13)+':00')
 if(end<24*78)throw Error('Insufficient history')
 const sum=a=>a.reduce((s,x)=>s+x,0),avg=a=>sum(a)/a.length
 const soil=h.soil_moisture_3_to_9cm,temp=h.temperature_2m
 const rows=[]
 for(let t=end-24*91;t<=end;t+=24){
  if(t<23)continue
  const window=a=>a.slice(t-23,t+1)
  const raw=[...window(h.precipitation),...window(h.relative_humidity_2m),...window(h.wind_speed_10m),...window(temp),soil[t]]
  if(!raw.every(Number.isFinite))continue
  const rain=sum(window(h.precipitation))
  rows.push({t,x:[soil[t],temp[t],avg(window(temp)),avg(window(h.relative_humidity_2m)),avg(window(h.wind_speed_10m)),Math.log1p(rain)],y:[soil[t],temp[t],Number(rain>=1)]})
 }
 const pairs=rows.slice(1).flatMap((r,i)=>r.t-rows[i].t===24?[{x:rows[i].x,y:r.y,t:r.t}]:[])
 if(pairs.length<70||rows.at(-1).t!==end)throw Error('Missing weather records')
 const train=pairs.slice(0,-28),test=pairs.slice(-28)
 function fit(set,k){
  const means=set[0].x.map((_,j)=>avg(set.map(r=>r.x[j])))
  const sd=means.map((m,j)=>Math.sqrt(avg(set.map(r=>(r.x[j]-m)**2)))||1)
  const scale=x=>[1,...x.map((v,j)=>(v-means[j])/sd[j])]
  const base=avg(set.map(r=>r.y[k])),w=Array(7).fill(0)
  const samples=set.map(r=>[scale(r.x),r.y[k]])
  const estimate=x=>{let v=0;for(let i=0;i<w.length;i++)v+=w[i]*x[i];return k===2?1/(1+Math.exp(-v)):base+v}
  for(let n=0;n<240;n++){
   const g=w.map((v,j)=>j?v*0.14:0)
   for(const [x,y] of samples){
    const error=(estimate(x)-y)/samples.length
    for(let j=0;j<w.length;j++)g[j]+=error*x[j]
   }
   for(let j=0;j<w.length;j++)w[j]-=(k===2?.45:.11)*g[j]
  }
  return x=>{const v=estimate(scale(x));return k===0?Math.min(1,Math.max(0,v)):v}
 }
 const audit=test.map(r=>[h.time[r.t]])
 const stats=[0,1,2].map(k=>{
  const model=fit(train,k),rate=avg(train.map(r=>r.y[k]))
  const loss=(a,b)=>k===2?(a-b)**2:Math.abs(a-b)
  test.forEach((r,i)=>audit[i].push(r.y[k],model(r.x),k===2?rate:r.x[k]))
  const errors=test.map(r=>loss(model(r.x),r.y[k]))
  const baseline=avg(test.map(r=>loss(k===2?rate:r.x[k],r.y[k])))
  const next=fit(pairs,k)(rows.at(-1).x)
  if(!Number.isFinite(next)||!errors.every(Number.isFinite))throw Error('Incomplete model')
  return {next,score:avg(errors),baseline,err80:errors.sort((a,b)=>a-b)[22]}
 })
 return {stats,audit,n:pairs.length,train:train.length,from:h.time[test[0].t],to:h.time[test.at(-1).t],wet:sum(test.map(r=>r.y[2]))}
}
if(typeof module!=='undefined')module.exports=predict
