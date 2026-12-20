'use strict'
let run=null
const historyParams='timezone=Asia%2FKolkata&past_days=92&forecast_days=1&hourly=temperature_2m,relative_humidity_2m,soil_moisture_3_to_9cm,precipitation,wind_speed_10m'
function clearPrediction(){
 $('compare').hidden=true;run=null;$('downloadTest').hidden=true;$('scores').replaceChildren();$('risks').replaceChildren()
 $('modelStatus').textContent='Waiting for current weather. Predictions require fresh hourly inputs.'
}
function resetAdvice(){resetLab();clearPrediction();$('thread').replaceChildren();$('prompt').value=''}
function fresh(){return data&&!cache&&!busy&&data.daily.time[30]===ist()&&Math.abs(Date.now()-Date.parse(data.current.time+'+05:30'))<7200000}
async function forecastModel(id){
 if(!fresh())return
 $('modelStatus').textContent='Training on local weather history…'
 try{
 const r=await get('https://api.open-meteo.com/v1/forecast?latitude='+loc.lat+'&longitude='+loc.lon+'&'+historyParams)
 if(id!==request||!fresh())return
 const p=predict(r.hourly,data.current.time)
 const when=new Date(Date.parse(p.to+'Z')+86400000).toISOString().slice(0,16).replace('T',' ')
 run={...p,when};showBench(p)
 $('downloadTest').hidden=false
 $('downloadTest').onclick=()=>{
  const columns='target_IST,latitude,longitude,soil_reference_m3m3,soil_ridge,soil_previous,temp_reference_C,temp_ridge,temp_previous,wet_reference_1mm,rain_logistic,rain_training_frequency,soil_forest,temp_forest,wet_forest'
  const rows=p.audit.map(([time,...v])=>[time,loc.lat,loc.lon,...v].join(','))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([[columns,...rows].join('\r\n')],{type:'text/csv'}))
  a.download='AgriSense-model-test-'+p.to.slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 $('modelStatus').textContent='Target '+when+' IST · '+p.train+' training pairs · 28 test days ('+p.wet+' wet) · '+p.n+' pairs for the final fit'
 $('scores').innerHTML=p.stats.map((s,i)=>{
 const n=[4,2,3][i],better=s.score<s.baseline
 return '<article><small>'+['Soil water · 3–9 cm','Air temperature · 2 m','Precipitation ≥1 mm'][i]+'</small><strong>'+[fmt(s.next,' m³/m³',3),fmt(s.next,'°C'),fmt(s.next*100,'%',0)][i]+'</strong><div class="flag '+(better?'':'caution')+'">'+(better?'Lower error than baseline':'No gain over baseline')+'</div>'+line(i===2?'Brier score':'Mean absolute error',s.score.toFixed(n))+line(i===2?'Wet-rate baseline':'Repeat-last baseline',s.baseline.toFixed(n))+'<p>'+(i===2?'Small sample · experimental probability':'80th percentile of absolute error: '+fmt(s.err80,i?'°C':' m³/m³',n))+'</p></article>'
 }).join('')
 }catch{if(id===request)$('modelStatus').textContent='Prediction unavailable. Refresh to retry. At least 70 complete daily pairs are needed.'}
}
function watchField(){
 const a=Object.keys(log).sort().map(k=>log[k].probe).filter(v=>v!==''&&Number.isFinite(+v)).map(Number)
 let msg='Probe check · '+a.length+' readings. Save 11 different days to screen for unusual changes.'
 if(a.length>=11){
 const median=v=>[...v].sort((x,y)=>x-y)[Math.floor(v.length/2)]
 const prev=a.slice(-31,-1),center=median(prev),mad=median(prev.map(x=>Math.abs(x-center)))
 msg='Latest probe '+a.at(-1)+'% · prior median '+center+'%. '+(Math.abs(a.at(-1)-center)>Math.max(5,4.45*mad)?'Unusual reading. Check placement and repeat the measurement.':'Within the example range.')+' Rule: deviation above 4.45 median absolute deviations with a 5-point floor.'
 }
 const anomaly=probeForest(a)
 if(anomaly)msg+=' Isolation forest trained on '+anomaly.count+' earlier readings. Score '+anomaly.score.toFixed(3)+' vs 95th percentile '+anomaly.threshold.toFixed(3)+'. '+(anomaly.outside?'Outside previous range. Review the latest value.':anomaly.score>anomaly.threshold?'Review the latest value.':'No extra flag.')
 else msg+=' Isolation forest needs 21 daily readings.'
 $('anomaly').textContent=msg
 if(!fresh()){$('risks').textContent='Waiting for fresh weather.';return}
 const d=data.daily
 $('risks').innerHTML=d.time.slice(30).map((s,j)=>{
 const i=j+30,r=rain(i),rh=d.relative_humidity_2m_mean?.[i],t=d.temperature_2m_max[i],w=d.wind_speed_10m_max[i],risks=[]
 if(t>=35)risks.push('Heat')
 if(w>=30)risks.push('Wind')
 if(r>=20)risks.push('Drainage')
 if(r>=1&&rh>=80)risks.push('Inspect leaves')
 if(![r,rh,t,w].every(Number.isFinite))risks.push('Missing data')
 return '<div class="'+(risks.length?'watch':'')+'"><b>'+date(s)+'</b>'+(risks.join(' · ')||'No flag')+'</div>'
 }).join('')+'<p style="grid-column:1/-1">Heat ≥35°C · wind ≥30 km/h · drainage ≥20 mm rain · leaf check ≥1 mm rain with mean humidity ≥80%. These are example triggers. Actual leaf wetness is unknown.</p>'
}
const sources=['https://www.agritech.tnau.ac.in/org_farm/orgfarm_tomato_water.html','https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/yard-and-garden-problems/tomato-leaf-spot-diseases','https://open-meteo.com/en/docs']
const labels=[
 ['Watering','Rain','Leaf health','Predictions','Growth stage','Heat & wind'],
 ['ನೀರಾವರಿ','ಮಳೆ','ಎಲೆ ಆರೋಗ್ಯ','ಮುನ್ಸೂಚನೆ','ಬೆಳವಣಿಗೆ','ಗಾಳಿ'],
 ['నీరు','వర్షం','ఆకు ఆరోగ్యం','అంచనా','దశ','గాలి'],
 ['सिंचाई','बारिश','पत्ते','पूर्वानुमान','अवस्था','हवा']]
const text3=[
 ['Check moisture near the roots first. If the soil is still moist, reassess before adding water. Direct water toward the soil and keep foliage dry. A model value alone cannot set an irrigation dose.','Review forecast rain alongside your own gauge. Check drainage after heavy rain.','Check lower leaves for spots and avoid wetting foliage. If spots spread, ask a local extension specialist to examine a sample. Weather alone cannot identify a disease.','Tomorrow at the same hour. An asterisk marks a model that did not beat its baseline.','Inspect the plant at its current stage.','Check the forecast high and maximum wind. Inspect supports and look for wilting.','Choose a topic below. I cannot prescribe chemicals or identify a disease.','Current data unavailable. Refresh the weather first.'],
 ['ಮೊದಲು ಬೇರುಗಳ ಬಳಿ ಮಣ್ಣಿನ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ. ಮಣ್ಣು ತೇವವಾಗಿದ್ದರೆ ಮತ್ತೆ ನೀರು ಕೊಡುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ. ಎಲೆಗಳನ್ನು ಒದ್ದೆ ಮಾಡಬೇಡಿ.','ಸ್ಥಳೀಯ ಮಳೆಮಾಪಕದೊಂದಿಗೆ ಹೋಲಿಸಿ. ಭಾರಿ ಮಳೆಯ ನಂತರ ನೀರು ಸರಿಯಾಗಿ ಹರಿಯುತ್ತಿದೆಯೇ ನೋಡಿ.','ಕೆಳಗಿನ ಎಲೆಗಳಲ್ಲಿ ಕಲೆಗಳಿವೆಯೇ ನೋಡಿ. ರೋಗ ಖಚಿತಪಡಿಸಲು ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.','ನಾಳೆ ಇದೇ ಸಮಯಕ್ಕೆ. * ಎಂದರೆ ಸರಳ ಅಂದಾಜಿಗಿಂತ ಉತ್ತಮವಾಗಿಲ್ಲ.','ಈ ಹಂತದಲ್ಲಿ ಗಿಡವನ್ನು ಪರಿಶೀಲಿಸಿ.','ತಾಪಮಾನ ಮತ್ತು ಗಾಳಿ ಪರಿಶೀಲಿಸಿ. ಗಿಡದ ಆಸರೆ ನೋಡಿ.','ಕೆಳಗೆ ವಿಷಯ ಆಯ್ಕೆ ಮಾಡಿ. ರೋಗ ನಿರ್ಣಯ ಸಾಧ್ಯವಿಲ್ಲ.','ಹೊಸ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'],
 ['ముందు వేర్ల దగ్గర తేమ చూడండి. మట్టి తడిగా ఉంటే నీరు పెట్టేముందు మళ్లీ తనిఖీ చేయండి. ఆకులు తడవకుండా చూడండి.','వర్షమాపకంతో పోల్చండి. భారీ వర్షం తర్వాత నీరు నిలవకుండా చూడండి.','కింది ఆకులపై మచ్చలు చూడండి. వ్యాధి నిర్ధారణకు స్థానిక వ్యవసాయ నిపుణుడిని సంప్రదించండి.','రేపు ఇదే సమయానికి. * అంటే సాధారణ అంచనా కంటే మెరుగ్గా లేదు.','ఈ దశలో మొక్కను తనిఖీ చేయండి.','ఉష్ణోగ్రత, గాలి మరియు మొక్కల ఆధారాలు పరిశీలించండి.','కింది అంశాన్ని ఎంచుకోండి. వ్యాధిని నిర్ధారించలేను.','తాజా సమాచారం లేదు. మళ్లీ ప్రయత్నించండి.'],
 ['पहले जड़ों के पास मिट्टी की नमी देखें। मिट्टी नम है तो पानी देने से पहले दोबारा जाँचें। पत्तियाँ सूखी रखें।','स्थानीय वर्षामापी से तुलना करें। तेज बारिश के बाद जल निकासी जाँचें।','निचली पत्तियों पर धब्बे देखें। रोग की पुष्टि के लिए स्थानीय कृषि विशेषज्ञ से मिलें।','कल इसी समय। * का मतलब है कि मॉडल साधारण अनुमान से बेहतर नहीं था।','इस अवस्था में पौधे की जाँच करें।','तापमान और हवा देखें। पौधों का सहारा जाँचें।','नीचे विषय चुनें। रोग की पहचान यहाँ संभव नहीं है।','ताज़ा डेटा उपलब्ध नहीं है। फिर कोशिश करें।']
]
const intents=[
 /water|irrig|moist|soil|drip|dry|ನೀರ|ತೇವ|నీరు|నీళ|తేమ|पानी|नमी|सिंचाई/i,
 /rain|shower|precip|ಮಳೆ|వర్ష|बारिश|वर्षा/i,
 /leaf|leaves|spot|disease|fung|blight|yellow|pest|rot\b|ಎಲೆ|ರೋಗ|ఆకు|ఆకుల|తెగులు|पत्त|रोग/i,
 /predict|model|accuracy|error|\bml\b|ಮುನ್ಸೂಚನೆ|అంచనా|पूर्वानुमान/i,
 /stage|flower|fruit|growth|nursery|harvest|transplant|ಬೆಳವಣಿಗೆ|ಹೂ|దశ|పూత|अवस्था|फूल/i,
 /heat|hot|wind|temp|weather|humidity|ಗಾಳಿ|ಬಿಸಿ|గాలి|వేడి|हवा|गर्मी|तापमान/i]
function topic(q){
 if(/spray|dosage|pesticide|fungicide|poison|fertili|medicine|कीटनाशक|ಔಷಧ|మందు/i.test(q))return -1
 if(/error|accuracy|reliable|how good/i.test(q)||intents[3].test(q)&&!intents[1].test(q))return 3
 return intents.findIndex(r=>r.test(q))
}
function answer(i,q){
 const l=$('lang').selectedIndex,t=text3[l],r=log[ist()]||{},stage=$('stage').value
 if(i<0)return t[6]
 const next=/tomorrow|ನಾಳೆ|రేపు|कल/i.test(q),j=next?31:30
 const stageInfo=stage+' · '+(l?t[4]:$('alerts').firstElementChild?.textContent?.split(' · ').at(-1)||t[4])
 if(i===4)return stageInfo
 if(!fresh())return t[7]+(i===0||i===2?'\n'+t[i]:'')
 const d=data.daily,h=data.hourly,idx=h.time.indexOf(data.current.time.slice(0,13)+':00')
 let details=date(d.time[j])+' · '+stage+'\n'
 if(i===3){
  if(run&&!l&&/error|accuracy|how good|reliable/i.test(q))return '28 later days · lower errors win. Soil and temperature use mean absolute error. Rain uses a Brier score. Model vs baseline:\n'+run.stats.map((s,k)=>['Soil (m³/m³)','Temperature (°C)','Rain'][k]+' '+s.score.toFixed(4)+' vs '+s.baseline.toFixed(4)).join('\n')+'\nReference: Open-Meteo model data. No farm validation yet.'
  if(!run)return $('modelStatus').textContent
  return t[3]+'\n'+run.when+' IST\n'+run.stats.map((s,k)=>['Soil 3–9 cm ','Air ','≥1 mm '][k]+[fmt(s.next,' m³/m³',3),fmt(s.next,'°C'),fmt(s.next*100,'%',0)][k]+(s.score>=s.baseline?' *':'')).join('\n')
 }
 if([0,1,2].includes(i))details+=labels[l][1]+' '+fmt(rain(j),' mm')+' · '+fmt(d.precipitation_probability_max[j],'%')+'\n'
 if(i===0){
  details+='3–9 cm · '+fmt(h.soil_moisture_3_to_9cm[idx],' m³/m³',3)+' (model)\n'
  if(r.probe)details+='Probe · '+r.probe+'%\n'
  if(!l)details+=stageInfo+'\n'
 }
 if((i===1||i===0)&&r.manual)details+='Gauge · '+ist()+' · '+r.manual+' mm\n'
 if(i===2)details+='RH · '+fmt(d.relative_humidity_2m_mean[j],'%')+'\n'
 if(i===5)details+=fmt(d.temperature_2m_max[j],'°C')+' · '+fmt(d.wind_speed_10m_max[j],' km/h')+' · RH '+fmt(d.relative_humidity_2m_mean[j],'%')+'\n'
 return details+t[i]
}
function say(s,mine=false,source=-1,locale=languages[$('lang').selectedIndex]){
 const b=document.createElement('div');b.className='msg'+(mine?' mine':'');b.textContent=s
 if(source>=0){const a=document.createElement('a');a.href=sources[source];a.target='_blank';a.rel='noopener';a.textContent=['TNAU · Tomato irrigation','UMN Extension · Leaf health','Open-Meteo · Weather inputs'][source];b.append(a)}
 if(!mine){const a=document.createElement('button');a.className='hear';a.textContent='Listen';a.onclick=()=>playMessage(s,locale);b.append(a)}
 $('thread').append(b);$('thread').scrollTop=$('thread').scrollHeight
}
function askQuestion(q,i=topic(q)){
 askLab(q,i)
}
function topics(){
 $('topics').replaceChildren()
 labels[$('lang').selectedIndex].forEach((label,i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>askQuestion(label,i);$('topics').append(b)})
}
function welcome(){
 $('thread').replaceChildren();say('Ask a question or tap a topic. Enable on-device AI for generated replies.')
}
function openChat(){
 silence()
 $('context').textContent=loc.name+' · '+$('stage').value+' · '+(fresh()?data.current.time.replace('T',' ')+' IST':'No fresh data')
 topics();if(!$('thread').children.length)welcome();$('chat').showModal()
}
document.addEventListener('DOMContentLoaded',()=>{
 $('ask').onclick=openChat;$('explain').onclick=()=>{openChat();askQuestion(labels[$('lang').selectedIndex][3],3)}
 $('exitChat').onclick=()=>$('chat').close();$('lang').onchange=topics;$('resetChat').onclick=forgetThread
 $('question').onsubmit=e=>{e.preventDefault();const q=$('prompt').value.trim();if(q){askQuestion(q);$('prompt').value=''}}
})
