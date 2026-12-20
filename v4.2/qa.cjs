const fs=require('fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const env={document:{addEventListener(){}},assert,console}
vm.runInNewContext(fs.readFileSync('dist/assistant.js','utf8')+`
for(const l of labels)l.forEach((q,i)=>assert.equal(topic(q),i,q))
for(const [q,i] of [['Should I water today?',0],['Will it rain tomorrow?',1],['yellow leaves',2],['How reliable is this?',3],['harvest',4],['weather',5],['pesticide dose',-1],['unknown',-1]])assert.equal(topic(q),i,q)
`,env)
