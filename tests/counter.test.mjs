import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {incidents,verdict} from '../counter/cases.mjs'

test('exercise covers a retry, two orders and missing and swapped tickets',()=>{
 assert.deepEqual(incidents.map(verdict),['retry','review','missing','routing','edit'])
 for(const {requests,orders} of incidents){
   assert.deepEqual([...new Set(requests.map(row=>String(row[3])))],Object.keys(orders))
 }
})

test('same token cannot hide a missing ticket or a wrong quantity',()=>{
 for(const counts of [[],[5,1],[4,1,2],[5,0,1]]){
   const incident=structuredClone(incidents[0])
   incident.orders[318]=counts
   assert.equal(verdict(incident),'missing')
 }
})

test('different order numbers require review even when tokens match',()=>{
 const incident=structuredClone(incidents[1])
 incident.requests[1][1]=incident.requests[0][1]
 assert.equal(verdict(incident),'review')
})

test('home page exposes the exercise and the evidence links point to the case repository',()=>{
 const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
 assert.ok(read('index.html').includes('href="counter/"'))
 for(const path of ['sql/routing.sql','api/replay.mjs']){
  assert.ok(read('counter/index.html').includes('technical-support-portfolio/blob/main/'+path))
 }
})

test('support links round-trip every case in both languages without the answer',async()=>{
 const {route,caseHash}=await import('../counter/cases.mjs')
 for(const lang of ['en','fr']){
   assert.deepEqual(route('#'+lang),{lang,index:0})
   incidents.forEach((_,index)=>{
     const hash=caseHash(lang,index)
     assert.equal(hash,'#'+lang+'-'+(index+1))
     assert.deepEqual(route(hash),{lang,index})
   })
 }
})

test('invalid links never select a nonexistent case',async()=>{
 const {route}=await import('../counter/cases.mjs')
 for(const hash of ['','#fr-0','#en--1','#en-2-extra','#en-6','#en-3?answer=missing']){
   assert.equal(route(hash).index,0)
 }
 assert.deepEqual(route('#fr-99'),{lang:'fr',index:0})
})

test('identical counts cannot certify that the right stations got the work',()=>{
 const example=structuredClone(incidents[3])
 assert.deepEqual(example.orders[624],incidents[0].orders[318])
 assert.equal(verdict(example),'routing')
 example.items[624]=['baguettes','cake','tart']
 assert.equal(verdict(example),'retry')
 example.items[624]=['baguettes','cake','cake']
 assert.equal(verdict(example),'routing')
})

test('one complete set of tickets can still carry the wrong inscription',()=>{
 const order=structuredClone(incidents[4])
 assert.equal(verdict(order),'edit')
 order.inscription.kitchen='Bonne fete, Lea !'
 assert.equal(verdict(order),'edit')
 order.inscription.kitchen=order.inscription.requested
 assert.equal(verdict(order),'retry')
 for(const [file,lang] of [['index.html','en'],['fr.html','fr']]){
   assert.ok(readFileSync(new URL('../'+file,import.meta.url),'utf8').includes('href="counter/#'+lang+'-5"'))
 }
})
