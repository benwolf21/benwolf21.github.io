import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {review,rounds,summarize} from '../pilot/review.mjs'

test('original pilot reproduces the published scorecard',()=>{
  const {app,paper,decision}=review(rounds[0])
  assert.deepEqual([app.median,app.passed,app.independent,app.total],[21.5,2,1,3])
  assert.deepEqual([paper.median,paper.independent],[38,3])
  assert.equal(decision,'pause')
})
test('three successes with different people require another trial',()=>{
  const {paired,total,decision}=review(rounds[1])
  assert.deepEqual([paired,total,decision],[2,4,'repeat'])
})
test('review requires independent completion on both methods',()=>{
  const round=structuredClone(rounds[2])
  assert.equal(review(round).decision,'review')
  round.paper[1].help=true
  assert.equal(review(round).decision,'repeat')
  round.app[0].seconds=null
  assert.equal(review(round).decision,'pause')
})
test('empty and unsuccessful trials never yield a zero-second pass',()=>{
  assert.equal(summarize([{id:'X',seconds:null}]).median,null)
  assert.equal(review({paper:[],app:[]}).decision,'repeat')
  assert.equal(review({paper:[],app:[{id:'X',seconds:9}]}).decision,'repeat')
})
test('portfolio links directly to the review and support desk',()=>{
  const home=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  for(const url of ['pilot/','counter/']) assert.ok(home.includes('href="'+url+'"'))
})

test('only three verified checks allow a supervised shift and any failure stops it',async()=>{
  const {readiness}=await import('../pilot/review.mjs')
  const states=['unknown','failed','verified']
  for(const orders of states)for(const routing of states)for(const restore of states){
    const results={orders,routing,restore}
    const values=Object.values(results)
    const expected=values.includes('failed')?'stop':values.includes('unknown')?'hold':'supervised'
    assert.equal(readiness(results),expected,JSON.stringify(results))
  }
  assert.equal(readiness({orders:'verified',restore:'verified'}),'hold')
  assert.equal(readiness({orders:'verified',routing:'verified',restore:'yes'}),'hold')
})

test('the exported decision follows the latest checks and includes the comparison',async()=>{
  const {handoff}=await import('../pilot/review.mjs')
  const t={
    options:['Investigate','Repeat','Consider expansion'],replies:['A','B','Keep paper'],
    states:['Unchecked','Verified','Failed'],checks:{orders:'Orders',routing:'Routing',restore:'Restore'},
    beforeRetry:'Recovery',repair:{routing:'Trace the ticket'},
    simulate:'Checks',stop:'Stop',hold:'Wait',supervised:'Supervised only',
    timingTitle:'Median',paper:'Paper',app:'App',passed:'passed',independent:'independent',
    both:'Paired',note:'Successful attempts only'
  }
  const results={orders:'verified',routing:'failed',restore:'verified'}
  const report=i=>handoff(review(rounds[i]),results,t,n=>n+' s').join('\n')
  assert.match(report(2),/^Stop\nKeep paper\nChecks\nOrders — Verified\nRouting — Failed/)
  assert.doesNotMatch(report(2),/Consider expansion|Supervised only/)
  assert.match(report(2),/Recovery\n• Trace the ticket/)
  results.routing='unknown'
  assert.doesNotMatch(report(2),/Recovery|Trace the ticket/)
  assert.match(report(2),/^Wait\n/)
  results.routing='verified'
  assert.match(report(2),/^Supervised only\n/)
  assert.match(report(1),/^Repeat\nB\n.*[\s\S]*Paired · 2\/4/)
  assert.match(report(0),/App · 21\.5 s · 2\/3 passed · 1\/3 independent/)
  assert.doesNotMatch(report(0),/Supervised only|Checks/)
})

test('the handoff lists only unresolved failures in checklist order',async()=>{
  const {recovery}=await import('../pilot/review.mjs')
  const t={repair:{orders:'Reconcile',routing:'Trace',restore:'Restore a copy'}}
  for(const orders of ['unknown','verified','failed']){
    for(const routing of ['unknown','verified','failed']){
      for(const restore of ['unknown','verified','failed']){
        const results={restore,routing,orders}
        const expected=Object.keys(t.repair).filter(key=>results[key]==='failed')
        assert.deepEqual(recovery(results,t),expected.map(key=>t.repair[key]))
      }
    }
  }
})

test('attempting both methods does not guarantee two independent successes',()=>{
  const [first,second,last]=rounds.map(review)
  assert.equal(first.paired,3)
  assert.deepEqual(first.comparison,{people:['P01'],delta:null})
  assert.deepEqual(second.comparison,{people:['P01','P02'],delta:-16})
  assert.deepEqual(last.comparison,{people:['P01','P02','P03'],delta:-13})
  assert.equal(second.decision,'repeat')
  assert.equal(first.decision,'pause')
})

test('repeated attempts do not give one person extra weight',()=>{
  const rows=times=>times.flatMap((values,i)=>values.map(seconds=>({id:String(i),seconds})))
  const trial={paper:rows([[4],[15],[27]]),app:rows([[5,6,5],[18],[30]])}
  assert.equal(review(trial).comparison.delta,3)
  trial.app.reverse()
  trial.app.push({id:'1',seconds:1,help:true},{id:'0',seconds:null})
  assert.equal(review(trial).comparison.delta,3)
  assert.equal(review(trial).decision,'pause')
})

test('ties, slower trials and the absence of comparable pairs stay distinct',()=>{
  const trial=structuredClone(rounds[2])
  trial.app=structuredClone(trial.paper).reverse()
  assert.equal(review(trial).comparison.delta,0)
  trial.app.forEach(row=>row.seconds+=2)
  assert.equal(review(trial).comparison.delta,2)
  trial.paper.forEach(row=>row.help=true)
  assert.deepEqual(review(trial).comparison,{people:[],delta:null})
})

test('a new failure retires prior passes and preserves every other failure',async()=>{
  const {checks,recordCheck,readiness}=await import('../pilot/review.mjs')
  const states=['verified','failed','unknown','recheck']
  for(const orders of states)for(const routing of states)for(const restore of states){
    const before=Object.freeze({orders,routing,restore})
    for(const key of checks){
      const stopped=recordCheck(before,key,'failed')
      assert.equal(readiness(stopped),'stop')
      const repaired=recordCheck(stopped,key,'verified')
      assert.notEqual(readiness(repaired),'supervised')
      for(const other of checks.filter(k=>k!==key)){
        assert.equal(repaired[other],before[other]==='verified'?'recheck':before[other])
      }
      const complete=checks.reduce((r,k)=>recordCheck(r,k,'verified'),repaired)
      assert.equal(readiness(complete),'supervised')
    }
  }
  assert.throws(()=>recordCheck({},'orders','recheck'))
  assert.throws(()=>recordCheck({},'other','failed'))
})

test('the isolated replay contrasts the original field update with the corrected decision',async()=>{
  const {replayRecovery,readiness}=await import('../pilot/review.mjs')
  const frames=replayRecovery()
  assert.deepEqual(frames.map(({before,now})=>[readiness(before),readiness(now)]),
    [['stop','stop'],['supervised','hold'],['supervised','supervised']])
  assert.deepEqual(frames[1].now,{orders:'recheck',routing:'recheck',restore:'verified'})
  assert.deepEqual(frames[1].before,frames[2].now)
  frames[0].now.orders='verified'
  assert.deepEqual(replayRecovery()[0].now,{orders:'recheck',routing:'recheck',restore:'failed'})
})
