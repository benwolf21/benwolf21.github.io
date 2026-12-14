import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inspect, compare } from '../halo/inspect.mjs'

const wav=name=>Uint8Array.from(readFileSync(new URL('../halo/'+name+'.wav',import.meta.url))).buffer
const a=inspect(wav('dry')), b=inspect(wav('halo'))

test('shipped stereo masters match the eight-second player and peak labels',()=>{
  assert.deepEqual([a.frames,a.rate,b.frames,b.rate],[384000,48000,384000,48000])
  assert.deepEqual([a.peak.toFixed(2),b.peak.toFixed(2)],['-7.45','-14.02'])
  assert.equal(compare(a,b).issue,'match')
  assert.equal(compare(a,b).deltaMs,0)
})

test('the simulated clock changes duration but leaves the measured results intact',()=>{
  const simulation=compare(a,b,true)
  assert.equal(simulation.issue,'rate')
  assert.equal(simulation.deltaMs.toFixed(1),'707.5')
  assert.equal(simulation.candidate.peak,b.peak)
  assert.equal(compare(a,b).seconds,8)
  assert.equal(compare(a,{...b,frames:b.frames-1}).issue,'length')
})

test('invalid headers, truncated samples and incorrect format fail closed',()=>{
  for(const offset of [0,4,8,12,16,20,22,24,28,32,34,36,40]){
    const bytes=wav('dry')
    new Uint8Array(bytes)[offset]^=1
    assert.throws(()=>inspect(bytes),/Invalid/,String(offset))
  }
  assert.throws(()=>inspect(wav('dry').slice(0,-1)),/Invalid/)
})

test('odd metadata chunks include their padding byte',()=>{
  const original=new Uint8Array(wav('dry'))
  const bytes=new Uint8Array(original.length+10)
  bytes.set(original.subarray(0,12))
  bytes.set([74,85,78,75,1,0,0,0,42,0],12)
  bytes.set(original.subarray(12),22)
  new DataView(bytes.buffer).setUint32(4,bytes.length-8,true)
  assert.deepEqual(inspect(bytes.buffer),a)
})

test('local comparison retains only numbers, including for silence',async()=>{
  const {readPair}=await import('../halo/inspect.mjs')
  const silent=wav('dry')
  new Uint8Array(silent).fill(0,44)
  const pair=[new Blob([silent]),new Blob([wav('halo')])]
  const result=await readPair(pair,new AbortController().signal)
  assert.deepEqual(result,[{rate:48000,frames:384000,peak:-Infinity},b])
})

test('missing, empty and oversized inputs fail before either clip is read',async()=>{
  const {readPair,limit}=await import('../halo/inspect.mjs')
  let reads=0
  const file={size:500,arrayBuffer(){reads++;return wav('halo')}}
  for(const bad of [undefined,{size:0},{size:limit+1}]){
    await assert.rejects(readPair([file,bad],new AbortController().signal),RangeError)
  }
  assert.equal(reads,0)
})

test('cancellation during the first read skips the second file',async()=>{
  const {readPair}=await import('../halo/inspect.mjs')
  const controller=new AbortController()
  let reads=0
  const file={size:500,arrayBuffer(){reads++;controller.abort();return wav('dry')}}
  await assert.rejects(readPair([file,file],controller.signal),{name:'AbortError'})
  assert.equal(reads,1)
})

test('single-frame and smaller differences retain their direction in both languages',async()=>{
  const {durationLabel}=await import('../halo/inspect.mjs')
  const delta=compare(a,{...b,frames:b.frames-1}).deltaMs
  assert.equal(durationLabel(delta,'en'),'-0.021 ms')
  assert.equal(durationLabel(-delta,'fr'),'0,021 ms')
  assert.equal(durationLabel(0,'en'),'0.0 ms')
  assert.equal(durationLabel(-0.00012,'fr'),'-1,2E-4 ms')
  assert.equal(durationLabel(0.00012,'en'),'1.2E-4 ms')
})
