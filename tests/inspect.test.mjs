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
  assert.deepEqual(result,[{...a,peak:-Infinity,peaks:[-Infinity,-Infinity],limits:0},b])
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

function pcm(channels,bits,values){
  const stride=channels*bits/8
  const payload=values.length*bits/8
  const bytes=Buffer.alloc(44+payload+payload%2)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length-8,4)
  bytes.write('WAVEfmt ',8)
  bytes.writeUInt32LE(16,16)
  bytes.writeUInt16LE(1,20)
  bytes.writeUInt16LE(channels,22)
  bytes.writeUInt32LE(48000,24)
  bytes.writeUInt32LE(48000*stride,28)
  bytes.writeUInt16LE(stride,32)
  bytes.writeUInt16LE(bits,34)
  bytes.write('data',36)
  bytes.writeUInt32LE(payload,40)
  values.forEach((v,i)=>bytes.writeIntLE(v,44+i*bits/8,bits/8))
  return bytes.buffer
}

test('24-bit signed extrema count separately from quiet channel and padding',()=>{
  const mono=inspect(pcm(1,24,[-8388608,0,8388607]),{local:true})
  assert.deepEqual(mono,{channels:1,bits:24,rate:48000,peak:0,peaks:[0],frames:3,limits:2})
  const pair=inspect(pcm(2,24,[0,-4194304,0,1]),{local:true})
  assert.equal(pair.peaks[0],-Infinity)
  assert.equal(pair.peaks[1].toFixed(3),'-6.021')
  assert.equal(pair.limits,0)
  assert.equal(pair.frames,2)
})
test('a single low-order bit survives at the end of a stereo frame',()=>{
  const clip=inspect(pcm(2,24,[0,-1]),{local:true})
  assert.equal(clip.peaks[1].toFixed(2),'-138.47')
})
test('mono PCM16 uses two bytes per frame, demo validation stays strict',()=>{
  const bytes=pcm(1,16,[32767,-32768,0])
  const clip=inspect(bytes,{local:true})
  assert.equal(clip.frames,3)
  assert.equal(clip.limits,2)
  assert.throws(()=>inspect(bytes),/Invalid/)
  assert.throws(()=>inspect(pcm(2,24,[1,2])),/Invalid/)
})
test('partial stereo frames and inconsistent PCM24 headers fail closed',()=>{
  assert.throws(()=>inspect(pcm(2,24,[1,2,3]),{local:true}),/Invalid/)
  for(const offset of [20,22,28,32,34]){
    const bytes=pcm(2,24,[1,2])
    new Uint8Array(bytes)[offset]^=1
    assert.throws(()=>inspect(bytes,{local:true}),/Invalid/)
  }
})

test('the practice export loses the left part while preserving the right',async()=>{
  const {render,differences}=await import('../halo/channel/render.mjs')
  const source=render('source'), missing=render('missing')
  const a=inspect(source,{local:true}), b=inspect(missing,{local:true})
  assert.deepEqual([a.frames,a.rate,a.bits,a.channels],[144000,48000,24,2])
  assert.equal(b.peaks[0],-Infinity)
  assert.equal(a.peaks[1],b.peaks[1])
  assert.equal(compare(a,b).deltaMs,0)
  const [left,right]=differences(source,missing)
  assert.ok(left>140000)
  assert.equal(right,0)
})

test('two moving meters cannot substitute for an exact repair',async()=>{
  const {render,differences}=await import('../halo/channel/render.mjs')
  const a=render('source'), copy=render('duplicate'), boost=render('boost')
  const {peaks}=inspect(copy,{local:true})
  assert.ok(peaks.every(Number.isFinite))
  assert.equal(peaks[0],peaks[1])
  assert.ok(differences(a,copy)[0]>140000)
  assert.ok(differences(a,boost).every(n=>n>140000))
  assert.equal(inspect(boost,{local:true}).limits,0)
  assert.deepEqual(differences(a,render('reroute')),[0,0])
  assert.throws(()=>render('unknown'))
})

test('solo monitoring preserves stereo evidence and copies all three sample bytes',async()=>{
  const {render,isolate}=await import('../halo/channel/render.mjs')
  for(const mode of ['source','missing','duplicate','boost','reroute']){
    const original=render(mode)
    const snapshot=original.slice(0)
    for(const side of [0,1]){
      const preview=isolate(original,side)
      assert.deepEqual(preview.slice(0,44),snapshot.slice(0,44))
      const raw=new Uint8Array(snapshot)
      const heard=new Uint8Array(preview)
      for(let at=44;at<raw.length;at+=6){
        for(let i=0;i<3;i++){
          const expected=raw[at+3*side+i]
          if(heard[at+i]!==expected||heard[at+3+i]!==expected)
            assert.fail(mode+' wrong monitor sample at byte '+at)
        }
      }
      assert.deepEqual(original,snapshot)
    }
  }
  assert.throws(()=>isolate(render('source'),2),RangeError)
})
