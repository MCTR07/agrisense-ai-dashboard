import speak from './espeak-ng.js'
self.onmessage=async({data:{text,lang}})=>{
 try{
  const m=await speak({arguments:['-v',lang,'-s','151','-w','voice.wav','--',text]})
  const bytes=m.FS.readFile('voice.wav')
  if(bytes.length<1000)throw Error()
  postMessage(bytes,[bytes.buffer])
 }catch{postMessage(null)}
}
