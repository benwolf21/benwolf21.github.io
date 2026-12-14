import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {incidents,verdict} from '../counter/cases.mjs'

test('exercise covers a retry, two orders and one missing station',()=>{
 assert.deepEqual(incidents.map(verdict),['retry','review','missing'])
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
