'use strict'
let renderer=null,player=null,sourceUrl='',voiceEpoch=0,voiceTimeout,recordTimer
function silence(){
 voiceEpoch++;clearTimeout(voiceTimeout)
 renderer?.terminate();renderer=null
 if(player){player.pause();player.removeAttribute('src');player.load();player=null}
 if(sourceUrl){URL.revokeObjectURL(sourceUrl);sourceUrl=''}
 window.speechSynthesis?.cancel()
 for(const id of ['talkOutput','briefOutput'])$(id).replaceChildren()
}
function stopMic(){
 clearTimeout(recordTimer)
 const old=recognition;recognition=null
 $('listen').textContent='Speak'
 try{old?.abort()}catch{}
}
function playMessage(raw,locale,box='talkOutput'){
 silence();stopMic()
 const id=voiceEpoch,host=$(box),note=document.createElement('span')
 host.append(note)
 const clean=raw.replace(/Qwen · experimental/g,'').replaceAll('m³/m³',' cubic metres per cubic metre ').replaceAll('°C',' degrees Celsius ').replaceAll('≥',' at least ').replaceAll('km/h',' kilometres per hour ').replace(/(\d)\s*mm\b/g,'$1 millimetres').replace(/(\d)\s*cm\b/g,'$1 centimetres').replaceAll('·',', ').replaceAll('*','').replace(/\n/g,'. ').trim()
 if(!clean){note.textContent='Ask a question first.';return}
 const lang=/[ಀ-೿]/.test(clean)?'kn':/[ఀ-౿]/.test(clean)?'te':/[ऀ-ॿ]/.test(clean)?'hi':'en'
 const stop=document.createElement('button');stop.textContent='Stop audio';stop.onclick=silence;host.append(stop)
 note.textContent='Preparing local audio… First play downloads the voice engine (18 MB).'
 const audio=document.createElement('audio');player=audio;audio.controls=true;audio.hidden=true;host.append(audio)
 function fail(){
  if(id!==voiceEpoch)return
  clearTimeout(voiceTimeout);renderer?.terminate();renderer=null
  note.textContent='Could not load the voice engine. Check your connection and retry.'
  if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
   const u=new SpeechSynthesisUtterance(clean)
   u.lang=languages.find(l=>l.startsWith(lang))||locale
   u.onstart=()=>{if(id===voiceEpoch)note.textContent='Using device voice.'}
   u.onerror=()=>{if(id===voiceEpoch)note.textContent='Voice unavailable. Please retry when connected.'}
   u.onend=()=>{if(id===voiceEpoch)silence()}
   speechSynthesis.speak(u)
  }
 }
 try{
  renderer=new Worker('./voice/render.mjs',{type:'module'})
  renderer.onerror=fail;voiceTimeout=setTimeout(fail,60000)
  renderer.onmessage=({data:bytes})=>{
   if(id!==voiceEpoch)return
   if(!bytes)return fail()
   clearTimeout(voiceTimeout);renderer.terminate();renderer=null
   sourceUrl=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
   const link=document.createElement('a');link.href=sourceUrl;link.download='AgriSense-voice.wav';link.textContent='Save audio';host.append(link)
   audio.hidden=false;audio.onplaying=()=>note.textContent='Playing on this device'
   audio.onended=()=>note.textContent='Tap play to hear it again.'
   audio.onerror=()=>{if(id===voiceEpoch)note.textContent='Use Save audio to open the recording in your music player.'}
   audio.src=sourceUrl
   note.textContent='Audio ready. Tap play.'
   audio.play().catch(()=>{if(id===voiceEpoch)note.textContent='Tap the play button below to start.'})
  }
  renderer.postMessage({text:clean,lang})
 }catch{fail()}
}
function voiceInput(){
 silence()
 const msg=$('talkOutput'),fallback=()=>{stopMic();msg.textContent='Use your keyboard microphone to dictate, then tap Send.';$('prompt').focus()}
 const API=window.SpeechRecognition||window.webkitSpeechRecognition
 if(recognition){stopMic();return}
 if(!API){fallback();return}
 try{
  const r=recognition=new API();r.lang=languages[$('lang').selectedIndex];let result=false
  r.onresult=e=>{
   if(recognition!==r)return
   result=true;$('prompt').value=($('prompt').value+' '+e.results[0][0].transcript).trim().slice(0,400)
   msg.textContent='Check your text and tap Send.';$('prompt').focus()
  }
  r.onerror=()=>{if(recognition===r)fallback()}
  r.onend=()=>{if(recognition===r){if(!result)fallback();else stopMic()}}
  r.start();$('listen').textContent='Stop mic';msg.textContent='Listening…'
  recordTimer=setTimeout(()=>{if(recognition===r)fallback()},16000)
 }catch{fallback()}
}
$('listen').onclick=voiceInput
$('read').onclick=()=>{const m=conversation.filter(x=>x.role==='assistant').at(-1);playMessage(m?.content||$('briefText').textContent,m?.locale||'en-IN')}
$('briefRead').onclick=()=>playMessage($('briefText').textContent,'en-IN','briefOutput')
$('chat').onclose=()=>{stopMic();silence()}
