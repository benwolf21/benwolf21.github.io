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
test('portfolio links directly to the review and the timing lab',()=>{
  const home=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  for(const url of ['pilot/','halo/#lab']) assert.ok(home.includes('href="'+url+'"'))
})
