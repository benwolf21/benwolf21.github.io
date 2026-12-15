import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {review,followUp} from './review.mjs'

const {members} = JSON.parse(await readFile(new URL('./data.json',import.meta.url),'utf8'))
for (const [team,totals,active,retained,joined,lapsed] of [
  ['All',[12,18],[6,5],3,2,3],
  ['North',[8,10],[4,1],1,0,3],
  ['South',[4,8],[2,4],2,2,0]
]) test(team+' separates workload from active seats',()=>{
  const result = review(members,team)
  assert.deepEqual(result.totals,totals)
  assert.deepEqual(result.active,active)
  assert.deepEqual([result.retained,result.new,result.lapsed],[retained,joined,lapsed])
  assert.equal(result.active[0],retained+lapsed)
  assert.equal(result.active[1],retained+joined)
})

test('the manager follow-up matches individual seat histories',()=>{
  const rows = review(members).rows
  assert.deepEqual(rows.filter(r=>r.state==='new').map(m=>m.id),['S3','S4'])
  assert.deepEqual(rows.filter(r=>r.state==='lapsed').map(m=>m.id),['N2','N3','N4'])
  assert.equal(rows.find(m=>m.id==='N1').week2,10)
})

test('missing seats, duplicate IDs and invalid values do not become zero activity',()=>{
  assert.throws(()=>review(members.slice(1)))
  for(const change of [{id:'N2'},{team:'South'},{week1:-1},{week2:null},{week2:0.5}]){
    assert.throws(()=>review([{...members[0],...change},...members.slice(1)]))
  }
  assert.equal(review([{...members[0],week1:0,week2:0},...members.slice(1)]).rows[0].state,'inactive')
})

test('all 256 week-three combinations keep separate targets and individual follow-ups',()=>{
  for(let mask=0;mask<256;mask++){
    const done = new Set(members.filter((_,i)=>mask & (1<<i)).map(m=>m.id))
    for(const team of ['North','South']){
      const ids = [1,2,3,4].map(n=>team[0]+n)
      const expected = ids.filter(id=>!done.has(id))
      const none = expected.length===4
      if(none)assert.equal(followUp(members,team,done),null)
      else assert.throws(()=>followUp(members,team,done,true),/conflict/)
      const plan = followUp(members,team,done,none)
      assert.deepEqual(plan.checkIn,expected)
      assert.equal(plan.count,4-expected.length)
      assert.equal(plan.met,team==='South' ? !expected.length : expected.length<=1)
    }
  }
  assert.throws(()=>followUp(members,'All',new Set()))
})
