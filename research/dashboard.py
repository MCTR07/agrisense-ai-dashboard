"""Regenerate the portable research explorer after scoring."""
from pathlib import Path
import pandas as pd
s=pd.read_csv('results/scores.csv')
s=s[s.group!='grid_year']
data=s.to_json(orient='records',double_precision=9)
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>AgriSense • Karnataka benchmark</title>
<style>
*{box-sizing:border-box}body{background:#f6f6ef;color:#172e26;font:16px/1.5 system-ui;margin:auto;max-width:960px;padding:4vw}header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #a2b8a5;padding-bottom:15px}small,header,label{font:700 12px monospace;letter-spacing:1px;text-transform:uppercase}h1{font:normal clamp(34px,5vw,60px)/1.07 Georgia;letter-spacing:-1px;margin:36px 0 10px}p{max-width:730px}form{display:flex;flex-wrap:wrap;gap:14px;margin:27px 0}select{display:block;background:white;padding:11px;border:1px solid #829386;border-radius:6px;color:inherit;font:15px system-ui;margin-top:6px;max-width:100%}article{background:#fff;border:1px solid #d3dfce;padding:clamp(13px,3vw,36px);border-radius:12px}h2{font-size:20px;margin:6px 0}section{display:grid;grid-template-columns:minmax(90px,180px) 1fr 68px;align-items:center;gap:10px;margin:15px 0;font-size:14px}i{display:block;background:#829e91;height:18px}section:first-of-type i{background:#00683f}strong{text-align:right;font:600 14px monospace}aside{background:#f0f4ed;border-left:3px solid #09623d;padding:12px 15px;margin-top:24px}footer{margin:24px 0;font-size:14px}a{color:#026447}
</style><header>AgriSense / V5<span>Research branch</span></header>
<h1>Which method held up?</h1><p>Ten years of daily weather at 12 Karnataka grid points. Compare next-day predictions for a location, season or year. Shorter bars show lower error.</p>
<form><label>Experiment<select id=split><option value=local>Local · 2023–25</option><option value=transfer>Held-out grid · 2025</option></select></label>
<label>Target<select id=target><option value=Tmax>Maximum temperature</option><option value=Rain>Rain ≥ 1 mm</option></select></label>
<label>Breakdown<select id=pick></select></label></form>
<article aria-live=polite id=view></article><footer id=note></footer>
<footer>Source · <a href="https://open-meteo.com/en/docs/historical-weather-api">Open-Meteo / ERA5</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Derived daily scores. Reanalysis study only. No farm measurements or live forecasts.</footer>
<script>
const data=DATASET, el=id=>document.getElementById(id), names={yesterday:'Yesterday',week:'7-day history',month:'28-day history',climate:'Calendar month',linear:'Ridge',forest:'Random forest',boost:'Gradient boosting'}
function render(reset){
let rain=el('target').value=='Rain',sel=el('pick'),a=data.filter(r=>r.split==el('split').value&&r.target==el('target').value)
if(reset)sel.replaceChildren(...a.map((r,i)=>new Option(i?r.group+' · '+r.label:'All locations',i)))
let r=a[+sel.value],m=Object.keys(names).sort((i,j)=>r[i]-r[j]),fmt=x=>x.toFixed(rain?5:4)
names.linear=rain?'Logistic':'Ridge'
let ref=m.find(k=>['week','month','yesterday','climate'].includes(k)),best=m.find(k=>['boost','linear','forest'].includes(k))
el('view').innerHTML='<small>'+r.n.toLocaleString('en-IN')+' grid-days</small><h2>'+(rain?'Brier score':'Mean absolute error (°C)')+'</h2>'+m.map(k=>'<section><span>'+names[k]+'</span><div><i style="width:'+100*r[k]/r[m[6]]+'%"></i></div><strong>'+fmt(r[k])+'</strong></section>').join('')+'<aside>'+names[best]+' vs '+names[ref]+': '+fmt(Math.abs(r[best]-r[ref]))+(r[best]<r[ref]?' lower':' higher')+' loss. Winners are descriptive within this selection.</aside>'
el('note').textContent=(r.split=='transfer'?'Training excludes the selected grid in each fold. Its recent weather remains available as input. ':'Models refit each January using earlier years only. ')+(rain?'History uses wet-day frequencies. Yesterday gives a binary prediction.':'History uses medians. Calendar month uses prior years.')+' Bar scales reset with each selection.'
}
for(let k of ['target','split','pick'])el(k).onchange=()=>render(k!='pick')
render(true)
</script></html>"""
Path('index.html').write_text(html.replace('DATASET',data))
