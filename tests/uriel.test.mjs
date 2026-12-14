import {loadLoops,tracks} from '../uriel/loops.mjs'
import {createHash} from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tones} from '../uriel/tones.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
test('three distinct Uriel renders loop for two bars at 80 BPM with valid waveform previews',()=>{
  const peaks=JSON.parse(read('uriel/peaks.json'))
  const tracks=['dry','normal','linear'].map((key,i)=>{
    const wav=read('uriel/'+key+'.wav')
    assert.equal(wav.toString('ascii',0,4),'RIFF')
    assert.equal(wav.readUInt32LE(4),wav.length-8)
    assert.equal(wav.readUInt16LE(20),1)
    assert.equal(wav.readUInt16LE(22),1)
    assert.equal(wav.readUInt32LE(24),48000)
    assert.equal(wav.readUInt16LE(34),16)
    assert.equal(wav.readUInt32LE(40),48000*6*2)
    assert.equal(wav.length,44+48000*6*2)
    const data=Array.from({length:288000},(_,j)=>wav.readInt16LE(44+j*2))
    assert.ok(Math.abs(data[0]-data.at(-1))<16)
    const expected=Array.from({length:400},(_,j)=>Math.round(Math.max(...data.slice(720*j,720*j+720).map(Math.abs))*155/32768))
    assert.deepEqual(peaks[i],expected)
    assert.ok(Math.max(...expected)<78&&Math.max(...expected)>30)
    return wav
  })
  for(let i=0;i<3;i++)assert.ok(!tracks[i].equals(tracks[(i+1)%3]))
})
test('tone selector covers all measured frequencies and both portfolios link to the demo',()=>{
  assert.equal(tones.length,11)
  assert.deepEqual(tones[0],[50,-20.493,-20.503,-17.617])
  assert.equal(tones.at(-1)[0],15000)
  tones.forEach((r,i)=>assert.ok(r.length===4&&r.every(Number.isFinite)&&(!i||r[0]>tones[i-1][0])))
  for(const page of ['index.html','fr.html'])assert.ok(read(page).includes('href="uriel/"'))
})

test('FLAC stream metadata identifies the same interleaved samples in switch order',()=>{
  const pack=read('uriel/versions.flac')
  assert.equal(pack.toString('ascii',0,4),'fLaC')
  assert.ok(pack.length<tracks.length*576044*.4)
  const wavs=tracks.map(key=>read('uriel/'+key+'.wav'))
  const pcm=Buffer.alloc(288000*6)
  for(let i=0;i<288000;i++){
    for(let j=0;j<3;j++)pcm.writeInt16LE(wavs[j].readInt16LE(44+i*2),i*6+j*2)
  }
  assert.deepEqual(pack.subarray(26,42),createHash('md5').update(pcm).digest())
})

function setup(badPack=false){
  const requests=[]
  const mono=value=>{
    const data=new Float32Array([value,value])
    return {numberOfChannels:1,duration:6,length:2,getChannelData:()=>data,copyToChannel:src=>data.set(src)}
  }
  const ctx={
    createBuffer:()=>mono(0),
    decodeAudioData:async path=>path.endsWith('flac')?
      {numberOfChannels:badPack?2:3,duration:6,length:2,getChannelData:i=>mono(2**-i).getChannelData(0)}:
      mono(2**-tracks.indexOf(path.split('.')[0]))
  }
  const fetcher=async path=>{
    requests.push(path)
    return {ok:true,arrayBuffer:async()=>path}
  }
  return {ctx,requests,fetcher}
}

test('single request and downmixed fallback return identical sources and RMS trims',async()=>{
  for(const bad of [false,true]){
    const {ctx,requests,fetcher}=setup(bad)
    const clips=await loadLoops(ctx,new AbortController().signal,fetcher)
    assert.deepEqual(requests,bad?['versions.flac','dry.wav','normal.wav','linear.wav']:['versions.flac'])
    assert.deepEqual(clips.map(c=>c.rms),[1,.5,.25])
    assert.deepEqual(clips.map(c=>c.scale),[.25,.5,1])
  }
})

test('cancel during decoding cannot trigger a second round of downloads',async()=>{
  const job=new AbortController()
  const {ctx,requests,fetcher}=setup()
  ctx.decodeAudioData=async()=>{job.abort();throw Error('stale decode')}
  await assert.rejects(loadLoops(ctx,job.signal,fetcher),{name:'AbortError'})
  assert.deepEqual(requests,['versions.flac'])
})
