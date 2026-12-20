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
  test.forEach((r,i)=>audit[i].splice(1+3*k,3,r.y[k],model(r.x),k===2?rate:r.x[k]))
  const errors=test.map(r=>loss(model(r.x),r.y[k]))
  const baseline=avg(test.map(r=>loss(k===2?rate:r.x[k],r.y[k])))
  const next=fit(pairs,k)(rows.at(-1).x)
  if(!Number.isFinite(next)||!errors.every(Number.isFinite))throw Error('Incomplete model')
  const testForest=forest(train,k),fullForest=forest(pairs,k),current=rows.at(-1).x
  const forestNext=fullForest(current),forestLoss=avg(test.map(r=>loss(testForest(r.x),r.y[k])))
  test.forEach((r,i)=>audit[i][10+k]=testForest(r.x))
  const changes=current.map((x,i)=>{const a=current.slice();a[i]=avg(pairs.map(r=>r.x[i]));return forestNext-fullForest(a)})
  return {forestNext,forestLoss,changes,next,score:avg(errors),baseline,err80:errors.sort((a,b)=>a-b)[22]}
 })
 return {stats,audit,n:pairs.length,train:train.length,from:h.time[test[0].t],to:h.time[test.at(-1).t],wet:sum(test.map(r=>r.y[2]))}
}
if(typeof module!=='undefined')module.exports=predict

// Deterministic bagged regression trees. Three random feature candidates per split.
function forest(rows,k){
 let seed=2087+k
 function pick(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function tree(a,depth){
  const mean=a.reduce((s,r)=>s+r.y[k],0)/a.length
  if(depth>=5||a.length<8)return ()=>mean
  let best=Infinity,feature=-1,cut
  const cols=a[0].x.map((_,i)=>i)
  for(let m=0;m<3;m++){
   const f=cols.splice(pick(cols.length),1)[0],v=a.slice().sort((b,c)=>b.x[f]-c.x[f])
   let left=0,right=mean*a.length
   for(let j=1;j<v.length;j++){
    left+=v[j-1].y[k];right-=v[j-1].y[k]
    if(j<4||v.length-j<4||v[j-1].x[f]===v[j].x[f])continue
    const loss=-(left**2/j+right**2/(a.length-j))
    if(loss<best){feature=f;cut=(v[j-1].x[f]+v[j].x[f])/2;best=loss}
   }
  }
  if(feature<0)return ()=>mean
  const l=tree(a.filter(r=>r.x[feature]<=cut),depth+1),r=tree(a.filter(r=>r.x[feature]>cut),depth+1)
  return x=>x[feature]<=cut?l(x):r(x)
 }
 const trees=Array.from({length:48},()=>tree(rows.map(()=>rows[pick(rows.length)]),0))
 return x=>trees.reduce((s,f)=>s+f(x),0)/trees.length
}

// One-dimensional isolation forest for a single probe's daily index.
function probeForest(values){
 if(values.length<21||!values.every(Number.isFinite))return null
 const base=values.slice(-65,-1),last=values.at(-1)
 let seed=716
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function c(n){if(n<2)return 0;let h=0;for(let i=1;i<n;i++)h+=1/i;return 2*h-2*(n-1)/n}
 function build(a,d){
  const min=Math.min(...a),max=Math.max(...a)
  if(min===max||d>=Math.ceil(Math.log2(base.length)))return x=>d+c(a.length)
  const cut=min+random()*(max-min)
  const l=build(a.filter(x=>x<=cut),d+1),r=build(a.filter(x=>x>cut),d+1)
  return x=>x<=cut?l(x):r(x)
 }
 const trees=Array.from({length:100},()=>build(base,0))
 const score=x=>2**(-trees.reduce((s,f)=>s+f(x),0)/100/c(base.length))
 return {outside:last<Math.min(...base)||last>Math.max(...base),score:score(last),threshold:base.map(score).sort((a,b)=>a-b)[Math.ceil(base.length*.95)-1],count:base.length}
}
if(typeof module!=='undefined')module.exports.probeForest=probeForest
