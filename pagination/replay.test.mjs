import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial, replay} from './replay.mjs'

test('the live export loses an open ticket despite three 200 responses', () => {
  const {pages, missing} = replay()
  assert.deepEqual(pages.map(p => p.ids), [[41,42],[44,45],[]])
  assert.deepEqual(pages.map(p => p.status), [200,200,200])
  assert.deepEqual(pages[1].source, [42,43,44,45])
  assert.deepEqual(missing, [43])
  assert.deepEqual(pages.map(p => p.url), [0,2,4].map(n => '/tickets?offset='+n+'&limit=2'))
})

test('each snapshot request uses the same copy, including the short final page', () => {
  for (const id of [...initial,null]) {
    const {pages, exported, missing} = replay(id,true)
    assert.deepEqual(pages.map(p => p.url), [0,2,4].map(n => '/tickets?snapshot=1&offset='+n+'&limit=2'))
    assert.deepEqual(pages.map(p => p.ids), [[41,42],[43,44],[45]])
    assert.deepEqual(exported, initial)
    assert.deepEqual(missing, [])
  }
})

test('closing an unread ticket omits that ticket instead of its neighbor', () => {
  assert.deepEqual(replay(42).missing,[43])
  for (const id of [43,44,45]) assert.deepEqual(replay(id).missing,[id])
  assert.deepEqual(replay(null).exported,initial)
  assert.throws(() => replay(0),RangeError)
})

test('five receipts can cover four requests without making a retry safe',async()=>{
  const {recover,audit}=await import('./replay.mjs')
  for(const scenario of ['cross','repeat']){
    const {receipts}=recover(scenario)
    assert.equal(receipts.length,5)
    const issues=audit(receipts).filter(row=>row.finding!=='received')
    assert.deepEqual(issues.map(row=>row.id),[43,44])
    assert.equal(issues[1].other,scenario==='cross'?1:0)
    for(const attempt of [1,2]){
      assert.deepEqual(recover(scenario,attempt),{receipts,result:'hold for review'})
    }
  }
})
