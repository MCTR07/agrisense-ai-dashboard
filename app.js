const icons = {
  sprout:'M7 20h10M12 20v-8m0 2C7 14 4 11 4 6c5 0 8 3 8 8Zm0-2c0-5 3-8 8-8 0 5-3 8-8 8Z',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  pulse:'M2 12h5l3-7 4 14 3-7h5',
  chart:'M3 3v18h18M8 16v-3m5 3V8m5 8v-6',
  leaf:'M20 4C11 3 5 6 5 13a6 6 0 0 0 6 6c7 0 10-6 9-15ZM3 21l11-11',
  sparkles:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM19 2v5m-2-2.5h4',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12a2 2 0 0 0 4 0',
  history:'M3 11a9 9 0 1 1 2 7m-2-13v6h6m3-4v5l4 2',
  settings:'M5 5h14M5 12h14M5 19h14M9 2v6m6 1v6m-5 1v6',
  info:'M12 16v-5m0-3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  chevron:'m9 6 6 6-6 6', arrow:'M3 12h17m-6-6 6 6-6 6',
  calendar:'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5',
  drop:'M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12Z',
  temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Zm3-6v9',
  humidity:'M7 3C6 6 3 8 3 11a4 4 0 0 0 8 0c0-3-3-5-4-8Zm10 6c-1 3-4 5-4 8a4 4 0 1 0 8 0c0-3-3-5-4-8Z',
  rain:'M6 14a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6H6Zm2 3-1 3m6-3-1 3m6-3-1 3',
  cube:'m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M3 7l9 5v10', menu:'M3 6h18M3 12h18M3 18h18'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

const metrics = [
  {name:'Soil Moisture', icon:'drop', key:'soil', unit:'%', tone:'#a9dc74', state:'Within demo range', chart:[55,59,57,63,60,68,64], range:[35,80], notes:'A capacitive probe needs dry and moist reference points before raw values can be reported as calibrated moisture percentages.'},
  {name:'Air Temperature', icon:'temp', key:'temperature', unit:'°C', tone:'#edaa76', state:'Within demo range', chart:[23,24,22,25,26,25,26.4], range:[15,35], notes:'Compare the DHT11 with a reference thermometer before interpreting physical readings.'},
  {name:'Air Humidity', icon:'humidity', key:'humidity', unit:'%', tone:'#86c7f2', state:'Within demo range', chart:[55,60,58,65,59,65,68], range:[35,85], notes:'Relative humidity readings depend on sensor placement and airflow. Compare the DHT11 with a reference hygrometer.'},
  {name:'Rainfall', icon:'rain', key:'rain', unit:'mm', tone:'#a5a9ef', state:'24-hour demo total', chart:[1,0,3,0,2,0,4.2], range:[0,8], notes:'Rainfall in millimetres equals valid bucket tips multiplied by the calibrated millimetres per tip.'}
];
const stages = ['Nursery','Transplanting','Vegetative growth','Flowering','Fruit development','Harvest'];
const stageNotes = ['Start with healthy seedlings and monitor growing medium moisture.','Transplant established seedlings and check soil moisture around the roots.','Monitor foliage and provide plant support as stems develop.','Inspect flowers and check soil moisture regularly.','Support fruit-bearing stems and look for changes in plant condition.','Inspect fruit for maturity and handle harvested tomatoes gently.'];
const today = new Date();
const dateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const records = Array.from({length:30},(_,i)=>{
  const date = new Date(today.getFullYear(),today.getMonth(),today.getDate()-29+i,8);
  const readings = Object.fromEntries(metrics.map((metric,m)=>{
    const value = i >= 23 ? metric.chart[i-23] : metric.chart[(i*3+m)%7] + (m===3 ? 0 : (i%5)-2);
    return [metric.key,value];
  }));
  return {date,...readings};
});
const latest = records.at(-1);
const nextAlert = {reading:records.at(-3), threshold:64};
const saved = (key,fallback) => {
  try { return JSON.parse(localStorage.getItem('agrisense-'+key)) ?? fallback; }
  catch { return fallback; }
};
function save(key,value){try{localStorage.setItem('agrisense-'+key,JSON.stringify(value));}catch{}}
let stage = saved('stage',3);
if (!Number.isInteger(stage) || !stages[stage]) stage=3;
let acknowledged = saved('ack',false);
let period = 7;
let selection = 'soil';
let model = false; // Start with the field artwork; interactive 3D remains available.
let spinPaused = true; // Rotation is opt-in to avoid distracting motion.
const pages = {
 overview:['Overview','Your tomato crop and environmental conditions at a glance.'],
 monitoring:['Field Monitoring','Inspect simulated soil, environmental, and rainfall readings.'],
 analytics:['Analytics','Explore patterns in the simulated readings.'],
 crop:['Crop Management','Track tomato growth from nursery to harvest.'],
 advisory:['Crop Advisory','Review the readings and rules behind each suggested check.'],
 alerts:['Alerts','Review threshold events from the simulated field.'],
 history:['Historical Data','Browse the 30 daily samples used in this demonstration.'],
 settings:['Settings','Manage preferences for this demonstration.'],
 about:['About Project','A community project for small-scale tomato growers.']
};
const main = document.querySelector('#main');
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView({block:'start'}); });
const dateLabel = date => date.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const panel = (title,body) => '<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const paragraph = text => '<p class="muted">'+text+'</p>';
const link = (href,text) => '<a class="panel-link" href="#'+href+'">'+text+icon('arrow')+'</a>';
const button = (href,text) => '<a class="button" href="#'+href+'">'+text+icon('arrow')+'</a>';

function sparkline(metric){
  const values = metric.chart;
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((value,i)=> [2+i*8,17-(value-min)/(max-min)*14].join(',')).join(' ');
  return '<svg class="sparkline" aria-hidden="true" viewBox="0 0 52 20"><polyline points="'+points+'" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function readings(){
  return '<div class="metrics">'+metrics.map(metric=>'<a class="metric" style="--tone:'+metric.tone+'" href="#monitoring/'+metric.key+'"><div class="metric-top"><span class="metric-icon">'+icon(metric.icon)+'</span>'+metric.name+'</div><div class="metric-value">'+latest[metric.key]+'<small>'+metric.unit+'</small></div><div class="metric-bottom"><span class="state">'+metric.state+'</span>'+sparkline(metric)+'</div></a>').join('')+'</div>';
}
function chartPanel(metric,showSelector=false){
  return '<section class="panel"><div class="panel-header"><div><h2>'+metric.name+' Trend</h2><p class="muted">Simulated readings over time</p></div><div class="segments" aria-label="Trend period">'+[7,14,30].map(days=>'<button type="button" data-period="'+days+'" aria-pressed="'+(days===period)+'" class="'+(days===period?'active':'')+'">'+days+'D</button>').join('')+'</div></div>'+
    (showSelector?'<div class="controls"><label for="metric">Metric</label><select id="metric">'+metrics.map(item=>'<option value="'+item.key+'" '+(item.key===selection?'selected':'')+'>'+item.name+'</option>').join('')+'</select></div>':'')+
    chart(metric)+'<div class="chart-legend"><i style="background:'+metric.tone+'"></i>'+metric.name+' ('+metric.unit+')</div></section>';
}
function chart(metric){
  const samples = records.slice(-period);
  const [min,max] = metric.range;
  const x = i=>37+i/(samples.length-1)*503;
  const y = value=>124-(value-min)/(max-min)*105;
  const points = samples.map((sample,i)=>[x(i),y(sample[metric.key])].join(',')).join(' ');
  const grid = Array.from({length:5},(_,i)=>{
    const value = max -(max-min)*i/4;
    const lineY = y(value);
    return '<path d="M37 '+lineY+'H540" stroke="#344237" stroke-dasharray="3 4"/><text x="31" y="'+(lineY+4)+'" text-anchor="end">'+Number(value.toFixed(1))+'</text>';
  }).join('');
  const labels = Array.from({length:Math.min(7,samples.length)},(_,i)=>{
    const index = Math.round(i*(samples.length-1)/6);
    const anchor = i===0?'start':i===6?'end':'middle';
    return '<text x="'+x(index)+'" y="148" text-anchor="'+anchor+'">'+dateLabel(samples[index].date)+'</text>';
  }).join('');
  const dots = samples.map((sample,i)=>'<circle cx="'+x(i)+'" cy="'+y(sample[metric.key])+'" r="3" fill="'+metric.tone+'"><title>'+dateLabel(sample.date)+' · '+sample[metric.key]+metric.unit+' (simulated)</title></circle>').join('');
  return '<svg class="chart" role="img" aria-label="'+metric.name+' simulated trend for '+period+' days" viewBox="0 0 550 156"><defs><linearGradient id="area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="'+metric.tone+'" stop-opacity=".27"/><stop offset="1" stop-color="'+metric.tone+'" stop-opacity=".02"/></linearGradient></defs>'+grid+'<polygon points="37,124 '+points+' 540,124" fill="url(#area)"/><polyline points="'+points+'" fill="none" stroke="'+metric.tone+'" stroke-width="2.4" stroke-linejoin="round"/>'+dots+labels+'</svg>';
}
function scene(){
  const plants = Array.from({length:16},(_,i)=>{
    const leaves = Array.from({length:7},(_,j)=>'<span class="leaf-disc" style="--angle:'+(j*51+i*21)+'deg;--height:'+(j%3*5)+'px"></span>').join('');
    return '<span class="plant" style="left:'+(16+(i%4)*23)+'%;top:'+(16+Math.floor(i/4)*23)+'%">'+leaves+'<span class="fruit"></span><span class="fruit"></span></span>';
  }).join('');
  return '<div class="scene" aria-hidden="true"><div class="tile-bottom"></div><div class="tile-wall"></div><div class="tile-wall right"></div><div class="tile-wall back"></div><div class="tile-wall left"></div><div class="tile"></div>'+plants+'</div>';
}
function overview(){
  const stagePanel = '<section class="panel crop-summary"><div class="panel-header"><div><h2>Crop Overview</h2><p class="muted">Tomato growth cycle</p></div></div><div class="stage-card"><span class="metric-icon">'+icon('leaf')+'</span><div><strong>'+stages[stage]+'</strong><small>Stage '+(stage+1)+' of '+stages.length+' · Tomato</small></div></div><div class="progress" aria-hidden="true">'+stages.map((_,i)=>'<span class="'+(i<=stage?'done':'')+'"></span>').join('')+'</div><div class="stages-caption"><span>Nursery</span><span>Harvest</span></div>'+link('crop','View crop timeline')+'</section>';
  return '<section class="hero"><div class="hero-content"><span class="eyebrow"><i></i> FIELD 01 / TOMATO PROTOTYPE</span><h2>Know your field.<br><em>Grow smarter.</em></h2><p>A clearer view of soil, weather and crop development — all in one workspace.</p>'+button('monitoring','Explore field data')+'</div><div class="art '+(model?'model':'')+'" id="art"><img class="hero-image" src="assets/tomato-field.webp" alt="3D render of tomato plants growing on a raised soil bed">'+scene()+'</div><div class="field-caption"><span>01 / TOMATO</span><small>Illustrative field model</small></div><div class="field-controls"><button type="button" class="view-control" id="spin-control">Pause rotation</button><button type="button" class="view-control" id="view-control" aria-pressed="'+model+'">'+icon('cube')+(model?'Field artwork':'3D field view')+'</button></div></section>'+
    '<div class="section-bar"><div><span class="section-kicker">01 / ENVIRONMENT</span><h2>Field readings</h2></div><a href="#monitoring">View all readings '+icon('arrow')+'</a></div>'+readings()+
    '<div class="section-bar overview-secondary"><div><span class="section-kicker">02 / FIELD INTELLIGENCE</span><h2>Trends &amp; growth</h2></div><span class="muted">Simulated observations</span></div><div class="lower">'+chartPanel(metrics[0])+stagePanel+'</div>';
}
function monitoring(detail){
  const metric = metrics.find(item=>item.key===detail);
  if(metric) return '<div class="stack">'+chartPanel(metric)+panel('Measurement and calibration',paragraph(metric.notes))+link('monitoring','All field readings')+'</div>';
  return '<div class="stack">'+readings()+panel('Device status',paragraph('Demo dataset active. ESP32 and physical sensors are disconnected.'))+
    panel('Sample timestamp',paragraph(latest.date.toLocaleString()+' · Simulated'))+'</div>';
}
function crop(){
  return panel('Tomato growth stages','<ol class="stage-list">'+stages.map((name,i)=>'<li class="'+(stage===i?'active':'')+'"><div><button type="button" data-stage="'+i+'" aria-pressed="'+(stage===i)+'">'+name+'</button>'+paragraph(stageNotes[i])+'</div>'+(stage===i?'<span class="eyebrow">Current</span>':'')+'</li>').join('')+'</ol>');
}
function advisory(){
  const soil = latest.soil;
  return '<div class="stack">'+panel('Rule-based crop guidance',paragraph('The demonstration compares simulated readings with example thresholds. Confirm field conditions and use calibrated thresholds for farm decisions.'))+
  panel(soil>=nextAlert.threshold?'Soil moisture meets the demo threshold':'Check soil moisture',paragraph('Observed '+soil+'% soil moisture. The example rule flags values below '+nextAlert.threshold+'%.')+paragraph(soil>=nextAlert.threshold?'Continue monitoring soil around the roots.':'Check moisture near the roots and confirm the sensor’s calibration.'))+
  panel(stages[stage],paragraph(stageNotes[stage])+paragraph('General cultivation context is available from the '+ '<a class="link" href="https://extension.umn.edu/vegetables/growing-tomatoes" target="_blank" rel="noopener">University of Minnesota Extension</a>.'))+'</div>';
}
function alerts(){
  const sample = nextAlert.reading;
  return panel('Low soil moisture · Example event','<div class="controls"><span class="chip">Advisory</span><span class="muted">'+(acknowledged?'Acknowledged':'Unacknowledged')+'</span></div>'+
    paragraph(sample.soil+'% observed · Trigger below '+nextAlert.threshold+'% · '+sample.date.toLocaleString()+' · Simulated')+
    paragraph('Check moisture near the roots and verify the probe’s calibration.')+
    '<div class="section-bar"><button class="button" id="ack" '+(acknowledged?'disabled':'')+'>'+(acknowledged?'Acknowledged':'Acknowledge alert')+'</button></div>');
}
function history(){
  return panel('Simulated sensor records','<div class="controls"><label for="from">From</label><input id="from" type="date" value="'+dateKey(records[0].date)+'"><label for="to">To</label><input id="to" type="date" value="'+dateKey(latest.date)+'"></div><div class="table-wrap"><table><thead><tr><th>Sample time</th>'+metrics.map(metric=>'<th>'+metric.name+' ('+metric.unit+')</th>').join('')+'<th>Source</th></tr></thead><tbody id="history-rows"></tbody></table></div>');
}
function fillHistory(){
  const from = document.querySelector('#from').value, to = document.querySelector('#to').value;
  const rows = records.filter(sample=>(!from||dateKey(sample.date)>=from)&&(!to||dateKey(sample.date)<=to)).reverse();
  document.querySelector('#history-rows').innerHTML = rows.map(sample=>'<tr><td>'+sample.date.toLocaleString()+'</td>'+metrics.map(metric=>'<td>'+sample[metric.key]+'</td>').join('')+'<td>Simulated</td></tr>').join('')||'<tr><td colspan="6">No samples in this date range.</td></tr>';
}
function settings(){
  return '<div class="stack">'+panel('Data source','<span class="demo"><i></i> Demo mode</span>'+paragraph('Live mode requires tested ESP32, sensor, and website integration.'))+
    panel('Local preferences',paragraph('Reset the selected growth stage and alert acknowledgement for this browser.')+'<div class="section-bar"><button class="button secondary" id="reset">Reset demo preferences</button><span class="muted" id="settings-status" role="status"></span></div>')+'</div>';
}
function about(){
  return '<div class="stack">'+panel('AgriSense AI',paragraph('Smart Crop Monitoring & Agricultural Advisory System Using IoT and AI')+paragraph('New Horizon College of Engineering · Department of Artificial Intelligence and Machine Learning · AY 2026–2027')+paragraph('Community Project Using Innovation and Design Thinking (25CPD37) · III–B · Faculty guide Dr. Sindhuja R.'))+
    panel('Objectives and proposed system',paragraph('Help tomato growers understand soil moisture, ambient temperature, relative humidity, and rainfall alongside growth-stage guidance.')+paragraph('Proposed data flow: soil probe, DHT11, and calibrated tipping-bucket gauge → ESP32 → Wi-Fi and backend → dashboard. This website runs with simulated samples and rule-based advice.'))+
    panel('Project team',paragraph('M. Charan Teja Reddy · Project coordination and AI/ML')+paragraph('Mamilla Ram Charan · IoT hardware and sensor integration')+paragraph('M. K. Tushit Vijay · Website and cloud integration')+paragraph('Mallappa · Team lead and documentation'))+'</div>';
}
function connectScene(){
  const art = document.querySelector('#art');
  if(!art) return;
  const image = art.querySelector('img');
  function updateImage(){
    art.classList.add('with-image');
  }
  image.addEventListener('error',()=>{ model=true; updateView(); });
  image.addEventListener('load',updateImage);
  if(image.complete && image.naturalWidth) updateImage();
  let drag, pitch=59, yaw=-33;
  function rotate(dx,dy){
    pitch = Math.min(78,Math.max(20,pitch-dy));
    yaw += dx;
    art.style.setProperty('--pitch',pitch+'deg');
    art.style.setProperty('--yaw',yaw+'deg');
  }
  const spinControl = document.querySelector('#spin-control');
  function updateSpin(){
    art.classList.toggle('spin-paused',spinPaused);
    spinControl.textContent = spinPaused ? 'Play rotation' : 'Pause rotation';
    spinControl.hidden = !model;
  }
  spinControl.onclick = ()=>{
    spinPaused = !spinPaused;
    updateSpin();
  };
  function updateView(){
    updateSpin();
    art.classList.toggle('model',model);
    art.tabIndex = model?0:-1;
    const label = document.querySelector('#view-control');
    label.setAttribute('aria-pressed',String(model));
    label.innerHTML = icon('cube')+(model?'Field artwork':'3D field view');
  }
  document.querySelector('#view-control').onclick = ()=>{
    model=!model;
    updateView();
    if(model) art.focus({preventScroll:true});
  };
  art.setAttribute('role','group');
  art.setAttribute('aria-label','Drag or use arrow keys to rotate the tomato plot');
  updateView();
  art.onkeydown=e=>{
    const angles = {ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-5],ArrowDown:[0,5]};
    if(!model||!angles[e.key])return;
    e.preventDefault();
    spinPaused=true;
    updateSpin();
    rotate(...angles[e.key]);
  };
  art.onpointerdown=e=>{
    if(!model)return;
    spinPaused=true;
    updateSpin();
    drag=[e.clientX,e.clientY];
    art.setPointerCapture(e.pointerId);
  };
  art.onpointermove=e=>{
    if(model){
      if(!drag)return;
      rotate((e.clientX-drag[0])*.55,(e.clientY-drag[1])*.35);
      drag=[e.clientX,e.clientY];
      return;
    }
    const rect=art.getBoundingClientRect();
    art.style.setProperty('--rx',((.5-(e.clientY-rect.top)/rect.height)*10)+'deg');
    art.style.setProperty('--ry',(((e.clientX-rect.left)/rect.width-.5)*14)+'deg');
  };
  art.onpointerup=art.onpointercancel=()=>{drag=null;};
  art.onpointerleave=()=>{art.style.removeProperty('--rx');art.style.removeProperty('--ry');};
}
function render(){
  const [route,detail] = location.hash.slice(1).split('/');
  const page = Object.hasOwn(pages,route) ? route : 'overview';
  const [title,description] = pages[page];
  const views = {overview,monitoring,analytics:()=>chartPanel(metrics.find(metric=>metric.key===selection),true),crop,advisory,alerts,history,settings,about};
  document.title = title+' · AgriSense AI';
  document.querySelector('#crumb').textContent=title;
  document.querySelector('#alert-count').hidden=acknowledged;
  document.querySelector('.notification b').hidden=acknowledged;
  document.querySelectorAll('nav a').forEach(anchor=>{
    const active=anchor.hash==='#'+page;
    anchor.classList.toggle('active',active);
    if(active)anchor.setAttribute('aria-current','page');else anchor.removeAttribute('aria-current');
  });
  const date = '<span class="date">'+icon('calendar')+today.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+'</span>';
  main.innerHTML='<div class="page-heading"><div><span class="section-kicker page-kicker">AGRISENSE / FIELD WORKSPACE</span><h1>'+ (page==='overview'?'Farm Overview':title)+'</h1><p>'+description+'</p></div>'+(page==='overview'?date:'')+'</div>'+views[page](detail);
  if(page==='overview')connectScene();
  if(page==='history')fillHistory();
}
main.addEventListener('click',event=>{
  const control=event.target.closest('button');
  if(!control)return;
  if(control.dataset.period){
    period=Number(control.dataset.period);
    render();
    document.querySelector('[data-period="'+period+'"]').focus();
  }
  if(control.dataset.stage){
    stage=Number(control.dataset.stage);
    save('stage',stage);
    render();
    document.querySelector('[data-stage="'+stage+'"]').focus();
  }
  if(control.id==='ack'){
    acknowledged=true;
    save('ack',true);
    render();
  }
  if(control.id==='reset'){
    stage=3;
    acknowledged=false;
    save('stage',stage);
    save('ack',false);
    render();
    document.querySelector('#settings-status').textContent='Demo preferences reset.';
    document.querySelector('#reset').focus();
  }
});
main.addEventListener('change',event=>{
  if(event.target.id==='metric'){
    selection=event.target.value;
    render();
    document.querySelector('#metric').focus();
  }
  if(['from','to'].includes(event.target.id))fillHistory();
});
const menu=document.querySelector('#menu');
const sidebar=document.querySelector('#sidebar');
const mobile=matchMedia('(max-width: 800px)');
function toggleMenu(open){
  sidebar.classList.toggle('open',open);
  sidebar.inert=mobile.matches&&!open;
  menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>{
  const open=!sidebar.classList.contains('open');
  toggleMenu(open);
  if(open)sidebar.querySelector('.active').focus();
};
mobile.addEventListener('change',()=>toggleMenu(false));
document.addEventListener('click',event=>{
  if(sidebar.classList.contains('open')&&(!event.target.closest('#sidebar, #menu')||event.target.closest('#sidebar a')))toggleMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&sidebar.classList.contains('open')){
    toggleMenu(false);
    menu.focus();
  }
});
window.onhashchange=()=>{
  toggleMenu(false);
  render();
  window.scrollTo(0,0);
  const heading=main.querySelector('h1');
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
};
toggleMenu(false);
render();
