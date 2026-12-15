// Consume the same modules used on the published pages. See qa/verify.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkPromise,shiftTask} from '../queue/promise.mjs'
import {snapshot} from '../queue/review.mjs'
import {review} from '../adoption/review.mjs'
import {replay,recover,situations,audit} from '../pagination/replay.mjs'

const reference = JSON.parse(readFileSync(0, 'utf8'))
assert.equal(reference.queue.length, 64)
for (const {minute, handled, expected} of reference.queue) {
  const rows = snapshot(minute, new Set(handled))
  const actual = rows.map(({id, since, left, state}) => [id, since, left, state])
  assert.deepEqual(actual, expected, 'Queue at minute '+minute+' after replies to '+JSON.stringify(handled))
}
console.log('Queue: priority, wait start, deadline and warning agree for 64 combinations.')

assert.equal(reference.promises.length,60)
for(const {shift,now,reply,visible,state} of reference.promises){
  for(const french of [false,true]){
    const task=shiftTask(now,reply,french)
    // A future delivery must be indistinguishable from no reply in an earlier review.
    assert.equal(task,shiftTask(now,visible,french))
    const stamp=minute=>'10:'+String(minute-600).padStart(2,'0')+' UTC'
    assert.ok(task.startsWith((french?'Point à ':'As of ')+stamp(now)))
    if(visible!==null){
      assert.ok(task.includes((french?'Réponse reçue à ':'Update received at ')+stamp(visible)))
      if(state==='on_time')assert.ok(task.includes(french?'à temps':'on time'))
    }else{
      assert.doesNotMatch(task,/Réponse reçue|Update received/)
      if(state==='pending')assert.ok(task.includes(stamp(615)))
      if(state==='due_now')assert.match(task,/maintenant|due now/)
    }
    if(state==='late'||state==='overdue'){
      const delay=(visible??now)-615
      assert.ok(task.includes(delay+' minute'+(delay===1?'':'s')+(french?' de retard':' late')))
    }
  }
  assert.deepEqual(checkPromise(now,reply),{state,visible},
    'Promise at '+shift+' reviewed at '+now+' with update '+reply)
}
console.log('Follow-up status, delivery times and bilingual notes agree with SQL for 60 histories.')

const {members} = JSON.parse(readFileSync(new URL('../adoption/data.json', import.meta.url), 'utf8'))
assert.deepEqual(members, reference.roster, 'Weekly totals for each seat must match the original events')
assert.equal(reference.accounts.length, 257)
for (const {input, summaries, label} of reference.accounts) {
  for (const expected of summaries) {
    const {rows, totals, active, retained, new: joined, lapsed} = review(input, expected.team)
    assert.deepEqual({
      team: expected.team, seats: rows.length, volume1: totals[0], volume2: totals[1],
      active1: active[0], active2: active[1], retained, newly_active: joined, lapsed
    }, expected, 'Account review: '+label+' / '+expected.team)
  }
}
console.log('Adoption: both teams agree for the original account and 256 four-seat patterns.')

assert.equal(reference.exports.length, 4)
for (const {closed, frozen, trace, missing} of reference.exports) {
  const result = replay(closed, frozen)
  const context = 'Export: closed='+closed+', snapshot='+frozen
  const pages = result.pages.map(({url:path, status, ids}) => ({path,status,ids}))
  assert.deepEqual(pages, trace, context+' request or response')
  assert.deepEqual(result.missing, missing, context+' missing IDs')
}
console.log('Export: each page and missing ID agree with four local HTTP replays.')

assert.equal(reference.recovery.length,24)
assert.deepEqual(reference.recovery.map(r=>r.situation+r.attempts).sort(),
  situations.flatMap(s=>[s+0,s+1,s+2]).sort())
for(const {situation,attempts,receipts,result,audit:rows} of reference.recovery){
  assert.deepEqual(audit(receipts).map(({id,finding,teams,other})=>
    [id,finding,teams.length,'South',teams.length-other,other]),rows,situation+' receipt breakdown')
  assert.deepEqual(recover(situation,attempts),{receipts,result},situation+' attempt '+attempts)
}
console.log('Recovery: eight receiving desk scenarios agree before and after two attempts.')
