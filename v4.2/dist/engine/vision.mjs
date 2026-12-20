import * as ort from './ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href
let session
onmessage=async({data})=>{
 try{
  session??=await ort.InferenceSession.create(new URL('leaf.onnx',self.location.href).href,{executionProviders:['wasm']})
  const result=await session.run({input:new ort.Tensor('float32',data,[1,224,224,3])})
  postMessage(Array.from(result.predictions.data))
 }catch(e){postMessage(null)}
}
