import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../halo/player.js', import.meta.url), 'utf8')

function player(hash='', options={}) {
  const location={hash}
  const elements = new Map()
  const listeners = {}
  const drawing = {bars:0,clearRect(){this.bars=0}, fillRect(x,y,width,height){if(width===3&&height===146)this.bars++}}
  function find(key) {
    if (!elements.has(key)) elements.set(key, {
      getContext: () => drawing, setAttribute(){},
      click() { if (!this.disabled) return this.onclick() }
    })
    return elements.get(key)
  }
  const document = {
    hidden: false, documentElement: {}, querySelector:find, querySelectorAll:()=>[],
    addEventListener(name, fn){listeners[name]=fn}
  }
  const starts = []
  let engine
  class AudioContext {
    constructor() {engine=this; this.currentTime=1; this.state='suspended'}
    async resume() {this.state='running'}
    async suspend() {this.state='suspended'}
    async decodeAudioData() {
      return {duration:8,length:750,numberOfChannels:2,
        getChannelData:i=>new Float32Array(750).fill(i===0 ? 0.125 : -0.25)}
    }
    createBufferSource() {return {connect:g=>g, start:at=>starts.push(at)}}
    createGain() {return {gain:{setTargetAtTime(){}},connect(){}}}
  }
  const delayed = Promise.withResolvers()
  runInNewContext(script, {
    document, AudioContext, AbortController, location, window:{addEventListener:document.addEventListener},
    requestAnimationFrame(){}, cancelAnimationFrame(){}, matchMedia:()=>({matches:false}),
    fetch:async (name,{signal}={})=> {
      if(name==='peaks.json') return {ok:true,json:async()=>options.peaks ?? [[],[]]}
      if(options.failOnce===name){
        options.failOnce=null
        return {ok:false}
      }
      await new Promise((resolve,reject)=>{
        if(signal?.aborted)return reject(signal.reason)
        signal?.addEventListener('abort',()=>reject(signal.reason),{once:true})
        delayed.promise.then(resolve)
      })
      return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}
    }
  })
  return {
    location, back:find('header a'), language:()=>document.documentElement.lang, toggle:find('#switch'),
    navigate(hash){location.hash=hash; listeners.hashchange()},
    tip:find('#tip'), b:find('#b'), drawing, play:find('#play'), starts, release:delayed.resolve, state:()=>engine.state,
    visibility(hidden){document.hidden=hidden; listeners.visibilitychange()}
  }
}

test('leaving during loading cancels playback even after returning', async () => {
  const p=player()
  const pending=p.play.click()
  p.visibility(true)
  p.visibility(false)
  p.release()
  await pending
  assert.equal(p.state(),'suspended')
  assert.match(p.play.textContent,/Play/)
  await p.play.click()
  assert.equal(p.state(),'running')
  assert.equal(p.starts.length,2)
  assert.equal(p.starts[0],p.starts[1])
})

test('hiding an active player pauses it until an explicit resume', async () => {
  const p=player()
  p.release()
  await p.play.click()
  p.visibility(true)
  await new Promise(resolve=>setImmediate(resolve))
  p.visibility(false)
  assert.equal(p.state(),'suspended')
  await p.play.click()
  assert.equal(p.state(),'running')
  assert.equal(p.starts.length,2)
})

test('language links survive reload and history without restarting the loop', async () => {
  const p=player('#fr')
  assert.equal(p.language(),'fr')
  p.release()
  await p.play.click()
  p.toggle.click()
  assert.equal(p.location.hash,'#en')
  p.navigate(p.location.hash)
  assert.equal(p.language(),'en')
  p.toggle.click()
  assert.equal(p.location.hash,'#fr')
  assert.equal(player(p.location.hash).language(),'fr')
  p.navigate('#fr')
  assert.equal(p.language(),'fr')
  p.navigate('')
  assert.equal(p.language(),'en')
  assert.equal(p.state(),'running')
  assert.equal(p.starts.length,2)
})

test('a failed second WAV suspends the context and allows a clean French retry',async()=>{
  const p=player('#fr',{failOnce:'halo.wav'})
  p.release()
  await p.play.click()
  assert.equal(p.state(),'suspended')
  assert.match(p.play.textContent,/Réessayer/)
  assert.equal(p.starts.length,0)
  await p.play.click()
  assert.equal(p.starts.length,2)
  assert.equal(p.state(),'running')
  assert.doesNotMatch(p.tip.textContent,/impossible/)
})

test('a stalled download can be cancelled without waiting for the response',async()=>{
  const p=player()
  const start=p.play.click()
  await new Promise(resolve=>setImmediate(resolve))
  assert.match(p.play.textContent,/Cancel/)
  p.play.click()
  await start
  assert.equal(p.state(),'suspended')
  assert.equal(p.starts.length,0)
  assert.match(p.play.textContent,/Play/)
  p.release()
  await p.play.click()
  assert.equal(p.starts.length,2)
})

test('a partial waveform response cannot break track B',async()=>{
  const p=player('',{peaks:[[0.2]]})
  await new Promise(resolve=>setImmediate(resolve))
  p.b.click()
  p.release()
  await p.play.click()
  assert.equal(p.drawing.bars,375)
  assert.equal(p.starts.length,2)
})

test('the player sets the return language without waiting for the WAV inspector',()=>{
  const p=player('#fr')
  assert.equal(p.back.href,'../fr.html#work')
  p.navigate('#en')
  assert.equal(p.back.href,'../#work')
  p.navigate('#fr')
  assert.equal(p.back.href,'../fr.html#work')
})

test('deep links to the timing lab keep the player in the same language',()=>{
  const p=player('#lab-fr')
  assert.equal(p.language(),'fr')
  p.navigate('#lab')
  assert.equal(p.language(),'en')
  p.navigate('#lab-fr')
  assert.equal(p.language(),'fr')
})
