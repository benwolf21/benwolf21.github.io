import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../halo/player.js', import.meta.url), 'utf8')

function player() {
  const elements = new Map()
  const listeners = {}
  const drawing = {clearRect(){}, fillRect(){}}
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
    async decodeAudioData() {return {duration:8}}
    createBufferSource() {return {connect:g=>g, start:at=>starts.push(at)}}
    createGain() {return {gain:{setTargetAtTime(){}},connect(){}}}
  }
  const delayed = Promise.withResolvers()
  runInNewContext(script, {
    document, AudioContext, location:{hash:''},
    requestAnimationFrame(){}, cancelAnimationFrame(){}, matchMedia:()=>({matches:false}),
    fetch:async name=> {
      if(name==='peaks.json') return {json:async()=>[[],[]]}
      await delayed.promise
      return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}
    }
  })
  return {
    play:find('#play'), starts, release:delayed.resolve, state:()=>engine.state,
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
