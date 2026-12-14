import {tones} from './tones.mjs'
const $=s=>document.querySelector(s)
const names=['Dry','Normal','Linear']
const descriptions=['Original instrumental loop','Listen for the lighter kick and clearer upper notes.','Compare the low end with normal mode.']
const buttons=[...document.querySelectorAll('.modes button')]
const play=$('#play'), trim=$('#trim'), status=$('#status')
const canvas=$('canvas'), pen=canvas.getContext('2d')
let ctx, files, job, frame, start, selected=0, channels=[]

let preview
fetch('peaks.json').then(r=>r.json()).then(peaks=>{
  preview=peaks
  if(!files)draw()
}).catch(()=>{})
function draw(){
  pen.clearRect(0,0,canvas.width,canvas.height)
  const samples=files?.[selected].buffer.getChannelData(0)
  pen.fillStyle=['#bfb6ff','#8df3d4','#fdb68b'][selected]
  for(let i=0;i<400;i++){
    if(!samples){
      const h=preview[selected][i]*(trim.checked?[.5577,.9928,1][selected]:1)
      pen.fillRect(i*4,78-h,3,2*h)
      continue
    }
    let peak=0
    for(let j=i*samples.length/400|0;j<(i+1)*samples.length/400;j++)peak=Math.max(peak,Math.abs(samples[j]))
    const h=Math.max(1,peak*155*(trim.checked?files[selected].scale:1))
    pen.fillRect(i*4,78-h,3,h*2)
  }
}
function refresh(){
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(selected===i)))
  if(files||preview)draw()
  channels.forEach(({gain},i)=>{
    const value=i===selected?(trim.checked?files[i].scale:1):0
    gain.gain.setTargetAtTime(value,ctx.currentTime,.008)
  })
  if(!job)status.textContent=names[selected]+' · '+descriptions[selected]
}
buttons.forEach((button,i)=>button.onclick=()=>{selected=i;refresh()})
trim.onchange=refresh
function progress(){
  const pos=Math.max(0,ctx.currentTime-start)%6
  $('i').style.left=pos/6*100+'%'
  frame=requestAnimationFrame(progress)
}
function stop(){
  job?.abort()
  job=null
  cancelAnimationFrame(frame)
  for(const {source,gain} of channels){
    gain.gain.setTargetAtTime(0,ctx.currentTime,.006)
    source.stop(ctx.currentTime+.05)
  }
  channels=[]
  $('i').style.left='0'
  play.textContent='Play loop'
  status.textContent='Stopped · '+names[selected]
}
async function load(signal){
  const clips=await Promise.all(names.map(async name=>{
    const res=await fetch(name.toLowerCase()+'.wav',{signal})
    if(!res.ok)throw Error('Missing audio')
    const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
    if(buffer.numberOfChannels!==1||Math.abs(buffer.duration-6)>.001)throw Error('Invalid loop')
    let sum=0
    for(const x of buffer.getChannelData(0))sum+=x*x
    if(!Number.isFinite(sum)||sum<=0)throw Error('Invalid samples')
    return {buffer,rms:Math.sqrt(sum/buffer.length)}
  }))
  const min=Math.min(...clips.map(c=>c.rms))
  for(const c of clips)c.scale=min/c.rms
  return clips
}
play.onclick=async()=>{
  if(job||channels.length)return stop()
  const request=job=new AbortController()
  play.textContent='Cancel'
  status.textContent='Loading three loops…'
  try{
    ctx??=new AudioContext()
    await ctx.resume()
    if(job!==request)return
    const decoded=files||await load(request.signal)
    if(job!==request)return
    files=decoded
    start=ctx.currentTime+.05
    for(const {buffer} of files){
      const source=ctx.createBufferSource(), gain=ctx.createGain()
      source.buffer=buffer
      source.loop=true
      gain.gain.value=0
      source.connect(gain).connect(ctx.destination)
      source.start(start)
      channels.push({source,gain})
    }
    job=null
    play.textContent='Stop'
    refresh()
    progress()
  }catch{
    if(job!==request)return
    stop()
    status.textContent='Audio unavailable. Retry playback or use the WAV downloads.'
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)

const tone=$('#tone')
const x=f=>48+570*Math.log(f/50)/Math.log(300)
const y=db=>36-7*db
const format=n=>(n>0?'+':'')+n.toFixed(2)+' dB'
function chart(){
  const row=tones[Number(tone.value)]
  const freq=row[0].toLocaleString('en-US')+' Hz'
  $('#hz').textContent=freq
  tone.setAttribute('aria-valuetext',freq)
  document.querySelectorAll('#readings b').forEach((b,i)=>b.textContent=format(row[i+1]))
  const delta=row[3]-row[2]
  $('#result').textContent=Math.abs(delta)<.01?'The two outputs differ by less than 0.01 dB at '+freq+'.':
    'At '+freq+', linear mode is '+Math.abs(delta).toFixed(2)+' dB '+(delta>0?'above':'below')+' normal mode.'
  const grid=[0,-10,-20].map(db=>`<path d="M48 ${y(db)}h570" stroke="#454558"/><text x="4" y="${y(db)+6}" font-size="18" fill="#cccbdc">${db}</text>`).join('')
  const traces=['#b5b4ca','#8df3d4','#fdb68b'].map((color,i)=>{
    const points=tones.map(r=>x(r[0])+','+y(r[i+1])).join(' ')
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="${i===2?'9 6':'none'}"/><circle cx="${x(row[0])}" cy="${y(row[i+1])}" r="${9-i*2}" fill="${color}"/>`
  }).join('')
  $('svg').innerHTML=grid+`<path stroke="#fff" opacity=".6" d="M${x(row[0])} 4v190"/>`+traces+
    '<g fill="#cccbdc" font-size="18"><text x="48" y="214">50 Hz</text><text x="344" y="214">1 kHz</text><text x="556" y="214">15 kHz</text></g>'
}
tone.oninput=chart
chart()
