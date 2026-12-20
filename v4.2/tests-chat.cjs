const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const els={},responses=[],ctx={document:{addEventListener(){}},$:k=>els[k]??={value:'',selectedIndex:0,textContent:'',replaceChildren(){}},read:(k,d)=>d,save:()=>true,ist:()=>'',log:{},key:()=>'',stopMic(){},silence(){},setTimeout,clearTimeout,assert,responses}
vm.runInNewContext(['assistant','lab'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
say=(s,mine)=>{if(!mine)responses.push(s)}
fresh=()=>false
$('briefText').textContent='Forecast 0 mm'
const ask=q=>{askQuestion(q);return responses.at(-1)}
for (const ai of [true,false]){
 ready=ai
 conversation=[]
 const a=ask('Hi'),b=ask('Hello')
 assert(!a.includes('Forecast')&&!b.includes('Forecast')&&a!==b)
 assert.match(ask('Hello, how are you?'),/here/)
 assert.equal(pendingAI.length,0)
}
profile.name='Charan'
conversation=[]
assert.match(ask('Hi broo!'),/Charan/)
assert.match(ask('What is my name?'),/Charan/)
assert.match(ask('Give me my field summary'),/Forecast/)
assert.doesNotMatch(ask('Hello, my tomatoes are wilting'),/Forecast/)
assert.match(ask('Hi, should I water today?'),/roots/)
assert.match(ask('And tomorrow?'),/roots/)
assert.match(ask('Thanks'),/welcome/)
for(const [n,q] of ['Hi','ನಮಸ್ಕಾರ','హలో','नमस्ते'].entries()){
 $('lang').selectedIndex=n;conversation=[];assert.match(ask(q),/Charan/)
}
`,ctx)
console.log('Chat regression checks passed.')
