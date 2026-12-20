import {pipeline,env} from './transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.wasmPaths=new URL('./',self.location.href).href
env.backends.onnx.wasm.numThreads=1
let generate
onmessage=async({data:m})=>{
 try{
  if(m.load){
   generate=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:'wasm',dtype:'q8',progress_callback:p=>{
    if(p.status==='progress'&&p.file.endsWith('.onnx'))postMessage({progress:Math.floor(p.loaded/1000000)})
   }})
   postMessage({ready:true});return
  }
  const output=await generate(m.messages,{max_new_tokens:112,do_sample:false,return_full_text:false,repetition_penalty:1.12})
  const result=output[0].generated_text
  const text=typeof result==='string'?result:result.at(-1).content
  if(!text.trim())throw Error()
  postMessage({id:m.id,text})
 }catch(e){postMessage({fail:true})}
}
