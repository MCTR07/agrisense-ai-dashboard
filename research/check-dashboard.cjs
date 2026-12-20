// Smoke-test the offline explorer without a browser or network.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const ids={split:{value:'local'},target:{value:'Tmax'},pick:{replaceChildren(...o){this.options=o;this.value='0'}},view:{},note:{}}
const document={getElementById:id=>ids[id]}
class Option {constructor(text,value){Object.assign(this,{text,value})}}
vm.runInNewContext(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],{document,Option})
let count=0
for(const s of ['local','transfer'])for(const target of ['Rain','Tmax']){
  ids.split.value=s;ids.target.value=target;ids.split.onchange()
  for(const opt of ids.pick.options){
    ids.pick.value=opt.value;ids.pick.onchange()
    assert.equal(ids.view.innerHTML.match(/<section>/g).length,7)
    assert.doesNotMatch(ids.view.innerHTML,/NaN|undefined|Infinity/)
    count++
  }
}
assert.equal(count,76)
console.log(count,'selections passed')
