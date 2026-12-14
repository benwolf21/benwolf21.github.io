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
