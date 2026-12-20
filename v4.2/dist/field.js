'use strict'
const $=id=>document.getElementById(id), esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('agri4:'+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem('agri4:'+k,JSON.stringify(v));return true}catch{return false}}
const home={name:'Bengaluru',lat:12.9716,lon:77.5946}, query='timezone=Asia%2FKolkata&past_days=30&forecast_days=7&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,precipitation&hourly=soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,soil_temperature_0cm,shortwave_radiation,cloud_cover&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean,et0_fao_evapotranspiration,weather_code,rain_sum,showers_sum'
const ist=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const fmt=(x,u='',n=1)=>Number.isFinite(x)?Number(x.toFixed(n))+u:'—'
const date=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
const line=(k,v)=>'<div class="line"><span>'+k+'</span><b>'+v+'</b></div>'
const wind=x=>Number.isFinite(x)?['N','NE','E','SE','S','SW','W','NW'][Math.round(x/45)%8]:''
const sky=x=>x==null?'Unavailable':x===0?'Clear':x<3?'Partly cloudy':x===3?'Overcast':x<50?'Fog':x<60?'Drizzle':x<70?'Rain':x<80?'Snow':x<90?'Showers':'Thunderstorms'
let loc=read('area',home),data,request=0,log={},day,cache=false,busy=false,lookup=0
const key=()=>loc.lat.toFixed(5)+','+loc.lon.toFixed(5)
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(18000),cache:'no-store',credentials:'omit'})
 if(!r.ok)throw Error('HTTP '+r.status)
 const d=await r.json();if(d.error)throw Error(d.reason);return d
}
function valid(x){
 return x?.daily?.time?.length===37&&x.current?.time?.slice(0,10)===x.daily.time[30]&&x.hourly?.time?.length>720&&['rain_sum','showers_sum','temperature_2m_max','wind_speed_10m_max'].every(k=>x.daily[k]?.length===37)
}
function use(l){
 if(!Number.isFinite(l.lat)||!Number.isFinite(l.lon)||l.lat<6||l.lat>38||l.lon<68||l.lon>98){$('results').textContent='Choose coordinates within the India region.';return}
 loc=l;save('area',l);$('picker').close();data=null;resetAdvice()
 for(const id of ['metrics','week','bars','soil','alerts'])$(id).replaceChildren()
 $('now').textContent='Loading '+loc.name+'…';$('csv').disabled=true
 $('locationBtn').textContent=loc.name+' ⌄';$('saved').textContent='';loadLog();restoreThread();update()
}
async function update(){
 const id=++request, k=key()
 clearPrediction();busy=true;updateLab();$('refresh').disabled=true;$('status').textContent='Updating '+loc.name+' from Open-Meteo…'
 let d,source
 try{
  d=await get('https://api.open-meteo.com/v1/forecast?latitude='+loc.lat+'&longitude='+loc.lon+'&'+query)
  if(!valid(d))throw Error('Incomplete response')
  if(id!==request)return
  save('last',{k,d});cache=d.daily.time[30]!==ist()||Math.abs(Date.now()-Date.parse(d.current.time+'+05:30'))>7200000;source=cache?'Older or mismatched timestamp · saved model run':'Open-Meteo · model estimates'
 }catch(e){
  if(id!==request)return
  const prev=read('last',{})
  d=prev.k===k?prev.d:data
  if(!valid(d)&&loc.lat===home.lat&&loc.lon===home.lon)try{d=await get('bengaluru.json')}catch{}
  cache=true;source='Refresh failed · saved data only'
 }
 if(id!==request)return
 busy=false;$('refresh').disabled=false;$('status').className=cache?'warn':''
 if(!valid(d)){
  $('status').textContent='Weather unavailable for this location. Check your connection and retry.'
  $('now').textContent=loc.name+' · No weather data';$('alerts').textContent='Weather checks unavailable.';return
 }
 data=d
 $('status').textContent=source+' · '+d.current.time.replace('T',' ')+' IST · '+k+' · '+(cache?'Check dates before use':'30 min refresh')
 $('csv').disabled=false;render();forecastModel(id)
}
const rain=i=>{const a=data.daily.rain_sum[i],b=data.daily.showers_sum[i];return Number.isFinite(a)&&Number.isFinite(b)?a+b:null}
function render(){
 const {current:c,daily:d,hourly:h}=data,idx=h.time.indexOf(c.time.slice(0,13)+':00'),v=k=>h[k]?.[idx]
 $('now').innerHTML='<small>'+(cache?'SAVED WEATHER':'CURRENT ESTIMATE')+' · '+date(d.time[30])+'</small><h2>'+esc(loc.name)+'</h2><strong>'+fmt(c.temperature_2m,'°C')+'</strong>'+sky(c.weather_code)+'<p>'+fmt(d.temperature_2m_min[30],'°')+' low &nbsp; / &nbsp; '+fmt(d.temperature_2m_max[30],'°')+' high · '+fmt(d.precipitation_probability_max[30],'%')+' max rain chance</p><p>Precipitation · '+fmt(c.precipitation,' mm')+' in the preceding '+fmt(c.interval/60,' min')+'</p>'
 $('metrics').innerHTML=[['Rain forecast',fmt(rain(30),' mm'),'Previous day '+fmt(rain(29),' mm')],['Air humidity',fmt(c.relative_humidity_2m,'%'),'Cloud cover '+fmt(v('cloud_cover'),'%')],['Wind · '+wind(c.wind_direction_10m),fmt(c.wind_speed_10m,' km/h'),'Gusts '+fmt(c.wind_gusts_10m,' km/h')],['Soil · 0–1 cm',fmt(v('soil_moisture_0_to_1cm'),' m³/m³',3),'Surface '+fmt(v('soil_temperature_0cm'),'°C')]].map(a=>'<div class="metric"><span>'+a[0]+'</span><b>'+a[1]+'</b><small>'+a[2]+'</small></div>').join('')
 $('week').innerHTML=d.time.slice(30).map((s,j)=>{
 const i=j+30,x=d.weather_code[i]
 return '<div class="day"><b>'+date(s)+'</b><i title="'+sky(x)+'">'+(x==null?'–':x<2?'☀':x<50?'☁':x>=95?'ϟ':'☂')+'</i><strong>'+fmt(d.temperature_2m_max[i],'°',0)+' / '+fmt(d.temperature_2m_min[i],'°',0)+'</strong><em>'+fmt(d.precipitation_probability_max[i],'%')+'<br>'+fmt(rain(i),' mm')+'</em><span>'+fmt(d.wind_speed_10m_max[i],' km/h',0)+'</span></div>'
 }).join('')
 $('soil').innerHTML=['0_to_1','1_to_3','3_to_9'].map(z=>line(z.replace('_to_','–')+' cm',fmt(v('soil_moisture_'+z+'cm'),' m³/m³',3))).join('')+line('Solar radiation',fmt(v('shortwave_radiation'),' W/m²'))+line('Reference ET₀ · daily',fmt(d.et0_fao_evapotranspiration?.[30],' mm'))+'<p>'+esc(h.time[idx]?.replace('T',' ')??'Hour unavailable')+' IST</p>'
 historyChart();checks()
}
function historyChart(){
 if(!data)return
 const d=data.daily,n=+$('period').value,start=30-n,values=d.time.slice(start,30).map((_,j)=>rain(j+start)),max=Math.max(1,...values)
 $('bars').innerHTML='<h2 style="margin-top:16px">'+(values.includes(null)?'Incomplete series':fmt(values.reduce((a,b)=>a+b,0),' mm'))+'</h2><div class="graph">'+values.map((x,j)=>'<button aria-label="'+d.time[start+j]+' '+fmt(x,' mm')+'" title="'+date(d.time[start+j])+' · '+fmt(x,' mm')+'"><b style="height:'+(x==null?0:Math.max(3,100*x/max))+'%"></b></button>').join('')+'</div><div class="row"><span>'+date(d.time[start])+'</span><span>'+date(d.time[29])+'</span></div><div id="report"></div>'
 const buttons=$('bars').querySelectorAll('button')
 buttons.forEach((b,j)=>b.onclick=()=>{
  buttons.forEach(t=>t.classList.toggle('on',b===t))
  const i=start+j
  $('report').textContent=d.time[i]+' · Rain '+fmt(rain(i),' mm')+' · High '+fmt(d.temperature_2m_max[i],'°C')+' · Mean humidity '+fmt(d.relative_humidity_2m_mean?.[i],'%')+' · Max wind '+fmt(d.wind_speed_10m_max[i],' km/h')
 });buttons[n-1].click()
}
function checks(){
 watchField();updateLab()
 const notes=['Check seedling trays for uneven moisture.','Inspect moisture around newly transplanted roots.','Check leaf growth and plant supports.','Inspect flowers and check root-zone moisture.','Check fruit supports and moisture consistency.','Inspect fruit maturity and access to the plot.']
 let list=[esc($('stage').value)+' · '+notes[$('stage').selectedIndex]]
 if(cache||!data||data.daily.time[30]!==ist())list.push('No current weather check available.')
 else{
  const d=data.daily
  for(let i=30;i<37;i++){
   if(rain(i)>=20)list.push(date(d.time[i])+' · Rain forecast ≥20 mm. Inspect drainage.')
   if(d.wind_speed_10m_max[i]>=30)list.push(date(d.time[i])+' · Wind forecast ≥30 km/h. Check plant supports.')
   if(d.temperature_2m_max[i]>=35)list.push(date(d.time[i])+' · High ≥35°C. Inspect plants for heat stress.')
  }
  if(list.length===1)list.push('No example rain, wind or heat limit triggered in the available forecast.')
 }
 $('alerts').innerHTML=list.map(t=>'<div class="note">'+t+'</div>').join('')
}
function loadLog(){
 day=ist();log=read('log'+key(),{})
 const a=log[day]??{},prev=log[Object.keys(log).sort().pop()]??{}
 $('plot').value=prev.plot??'';$('stage').value=prev.stage??'Flowering'
 for(const k of ['manual','probe','kg','notes'])$(k).value=a[k]??''
 $('entries').innerHTML=Object.keys(log).sort().reverse().map(s=>{
 const r=log[s];return '<p>'+esc(s)+' · '+esc(r.plot)+' · '+esc(r.stage)+' · '+esc(r.manual||'—')+' mm · '+esc(r.probe||'—')+'%<br>'+esc(r.kg||'—')+' kg · '+esc(r.notes)+'</p>'
 }).join('')||'No entries yet.'
 checks()
}
$('farm').onsubmit=e=>{
 e.preventDefault();const s=ist()
 if(s!==day){loadLog();$('saved').textContent='A new day has started in India. Check today’s values before saving.';return}
 log[s]=Object.fromEntries(['plot','stage','manual','probe','kg','notes'].map(k=>[k,$(k).value]))
 if(!save('log'+key(),log)){$('saved').textContent='Storage unavailable. Entry was not saved.';log=read('log'+key(),{});return}
 loadLog();$('saved').textContent='Saved for '+s+' IST · one entry per day and location.'
}
$('clear').onclick=()=>{if(confirm('Delete all local entries at these coordinates?')&&save('log'+key(),{})){loadLog();$('saved').textContent='Plot cleared.'}}
$('period').onchange=historyChart;$('stage').onchange=checks;$('refresh').onclick=update
$('csv').onclick=()=>{
 const d=data.daily,n=+$('period').value
 const rows=['date_IST,latitude,longitude,source,rain_including_showers_mm,precipitation_mm,tmin_C,tmax_C,mean_humidity_pct,wind_max_kmh,ET0_mm,manual_rain_mm,probe_index_pct']
 for(let i=30-n;i<37;i++){
 const s=d.time[i],r=log[s]??{}
 rows.push([s,loc.lat,loc.lon,i<30?'Open-Meteo_past_model':'Open-Meteo_forecast',Number.isFinite(rain(i))?rain(i).toFixed(2):'',d.precipitation_sum[i],d.temperature_2m_min[i],d.temperature_2m_max[i],d.relative_humidity_2m_mean?.[i],d.wind_speed_10m_max[i],d.et0_fao_evapotranspiration?.[i],r.manual,r.probe].join(','))
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));a.download='AgriSense-'+d.time[30]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function choices(items){
 $('results').replaceChildren()
 items.forEach(x=>{const b=document.createElement('button');b.textContent=x.name+' · '+x.lat.toFixed(3)+', '+x.lon.toFixed(3);b.onclick=()=>use(x);$('results').append(b)})
}
$('locationBtn').onclick=()=>{choices([home,{name:'Kolar',lat:13.13768,lon:78.12999}]);$('picker').showModal()}
$('picker').onclose=()=>lookup++
$('close').onclick=()=>$('picker').close()
$('search').onsubmit=async e=>{
 e.preventDefault();const id=++lookup;$('results').textContent='Searching…'
 try{
 const r=await get('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent($('place').value.trim())+'&countryCode=IN&count=8&language=en')
 if(id!==lookup)return
 const list=(r.results??[]).filter(x=>x.country_code==='IN').map(x=>({name:[...new Set([x.name,x.admin2,x.admin1].filter(Boolean))].join(', '),lat:x.latitude,lon:x.longitude}))
 choices(list);if(!list.length)$('results').textContent='No match. Try a nearby town or coordinates.'
 }catch{if(id===lookup)$('results').textContent='Search unavailable. Try coordinates.'}
}
$('coords').onsubmit=e=>{e.preventDefault();use({lat:+$('lat').value,lon:+$('lon').value,name:'Selected coordinates'})}
$('gps').onclick=()=>{
 const id=++lookup;$('results').textContent='Locating…'
 const fail=()=>{if(id===lookup)$('results').textContent='GPS unavailable. Search a town or use coordinates.'}
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(p=>{if(id===lookup)use({name:'GPS location',lat:+p.coords.latitude.toFixed(5),lon:+p.coords.longitude.toFixed(5)})},fail,{timeout:12000})
}
function active(){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===(location.hash||'#weather')))}
window.onhashchange=active;active();document.addEventListener("DOMContentLoaded",()=>use(loc))
setInterval(()=>{if(!busy)update()},1800000)
