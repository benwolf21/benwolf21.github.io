// Run from the portfolio root with a local Bakery Orders clone. No network or database.
import {execFileSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const revisions=['3792ae960d8396480b8cf55ef7e454ceaaa1e188','76430a8763e3a0c8f7b562f5ae984804f5c93887']
const folder=process.argv[2]||'../bakery-orders'
const read=(rev,file)=>execFileSync('git',['-C',folder,'show',rev+':public/app/'+file],{encoding:'utf8'})
const results=[]
for(const revision of revisions){
  const source=read(revision,'ui.js')+'\n'+read(revision,'cards.js')+'\n;OrderActions'
  const labels=JSON.parse(read(revision,'strings.json'))
  for(const lang of ['en','fr','es','fa'])for(const choice of ['Cancel','Cash']){
    const buttons=[],requests=[]
    const t=key=>labels[key]?.[lang]||key
    function h(tag,attrs,...children){
      const el={...attrs,children,addEventListener(){},showModal(){},close(){},remove(){},focus(){}}
      if(tag==='button')buttons.push(el)
      return el
    }
    const ui=runInNewContext(source,{
      h,t,MutationObserver:class{observe(){}},window:{},document:{addEventListener(){}},money:String,$:()=>({append(){}}),
      setInterval(){},api:{send:async (...args)=>requests.push(args)},PAYMENT_METHODS:['Cash'],toast(){}
    })
    const done=ui.pay({id:7,balance_cents:600},()=>{})
    buttons.find(button=>button.children[0]===t(choice)).onclick()
    await done
    assert.ok(requests.length<=1)
    for(const [verb,path,body] of requests){
      assert.equal(verb,'POST')
      assert.equal(path,'/api/orders/7/payments')
      assert.equal(body.amount_cents,600)
    }
    results.push({revision:revision.slice(0,7),lang,choice,label:t(choice),method:requests[0]?.[2].method??null})
  }
}
const output='export default '+JSON.stringify(results,null,2)+'\n'
if(process.argv.includes('--print'))process.stdout.write(output)
else assert.equal(readFileSync(new URL('../payment/cases.mjs',import.meta.url),'utf8'),output)
