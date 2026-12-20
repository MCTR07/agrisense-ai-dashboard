import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const sums=JSON.parse(readFileSync('checksums.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
async function download(url){
 for(let i=0;i<3;i++)try{
  const response=await fetch(url,{signal:AbortSignal.timeout(90000)})
  if(!response.ok)throw Error(url+' returned '+response.status)
  return Buffer.from(await response.arrayBuffer())
 }catch(e){if(i===2)throw e}
}
const packages=new Map()
async function runtime(pkg,v,name){
 const base=pkg.split('/').at(-1)
 if(!packages.has(pkg))packages.set(pkg,download('https://registry.npmjs.org/'+pkg+'/-/'+base+'-'+v+'.tgz'))
 const input=await packages.get(pkg)
 const tar=args=>execFileSync('tar',args,{input,maxBuffer:64000000})
 const file=tar(['-tzf','-']).toString().split('\n').find(f=>f.endsWith('/'+name))
 if(!file)throw Error(pkg+' missing '+name)
 return tar(['-xOzf','-',file])
}
for(const [path,digest] of Object.entries(sums)){
 if(existsSync(path)&&hash(readFileSync(path))===digest)continue
 const name=path.split('/').at(-1)
 console.log('Preparing',name)
 let bytes
 if(name==='leaf.onnx')bytes=await download('https://huggingface.co/wisamWR/Tomato_Leaf_Diseases-CNN_Comparative_Analysis/resolve/96442caec5d8f7c2d1f27abeba9047c36f10a949/EfficientNetV2B0.onnx')
 else if(name.startsWith('espeak'))bytes=await runtime('espeak-ng','1.0.2',name)
 else if(name.startsWith('transformers')||name.includes('jsep.wasm'))bytes=await runtime('@huggingface/transformers','3.8.1',name)
 else bytes=await runtime('onnxruntime-web','1.22.0',name)
 if(hash(bytes)!==digest)throw Error('Unexpected file contents for '+name)
 writeFileSync(path,bytes)
}
console.log('Verified',Object.keys(sums).length,'assets')
