const $=s=>document.querySelector(s), play=$('#play'), cv=$('canvas'), g=cv.getContext('2d')
const fr={
 title:'Où est passée l’attaque de la grosse caisse ?',
 intro:'Lancez la boucle. Passez de A à B sans perdre le tempo. Écoutez le début de chaque coup de grosse caisse, puis l’espace entre les coups.',
 a:'A · Original',b:'B · Avec limiteur',question:'Pourquoi écouter à volume égal ?',
 answer:'On préfère souvent le mix le plus fort. Ici, les deux extraits mesurent −21,0 LUFS intégrés. Le limiteur rapproche les crêtes de la grosse caisse du reste du morceau. Si elle perd trop d’impact, relevez le seuil et réécoutez.',
 method:'Comment vérifier le mix d’un client',
 ask:'Le problème se produit-il dans la session ou uniquement après l’export ? Désactivez le limiteur, ajustez le volume à l’écoute et comparez les mêmes quatre mesures. Si seul l’export est touché, comparez le WAV à la version compressée avant de modifier le mix.',
 tech:'Les deux fichiers sont précalculés. Réglages de Wolf Halo en mode Punchy : seuil de −14 dB, plafond de −1 dB, relâchement de 125 ms et anticipation de 1 ms. La crête a atteint −1,02 dBFS avant l’ajustement du volume. Les deux formes d’onde utilisent la même échelle.',
 qa:'Consulter les six tests audio (en anglais) ↗',code:'Code source du limiteur ↗',note:'Démo sur une boucle synthétisée. Codex a contribué à l’audio, aux tests, au code et au texte.'
}
const texts=[...document.querySelectorAll('[data-t]')].map(e=>[e,e.textContent])
let french=['#fr','#lab-fr'].includes(location.hash),choice=0,ctx,buffers,started,playing=false,gains=[],pending=false,failed=false,raf
const waves=[[],[]]
let cancelled=false, download
const bins=375

// Use the decoded audio if the optional preview is unavailable or malformed.
function envelope(buffer){
 const result=Array(bins).fill(0)
 for(let c=0;c<buffer.numberOfChannels;c++){
  const samples=buffer.getChannelData(c)
  for(let i=0;i<samples.length;i++){
   const bin=Math.floor(i*bins/samples.length)
   result[bin]=Math.max(result[bin],Math.abs(samples[i]))
  }
 }
 return result
}

async function preview(){
 try{
  const response=await fetch('peaks.json')
  if(!response.ok)return
  const data=await response.json()
  if(!Array.isArray(data)||data.length!==2||!data.every(row=>
   Array.isArray(row)&&row.length===bins&&row.every(x=>Number.isFinite(x)&&x>=0&&x<=1)
  ))return
  if(!buffers){
   waves.splice(0,2,...data)
   draw()
  }
 }catch{
  // Listening is still available. Playback will generate both envelopes.
 }
}

function cancelLoading(){
 cancelled=true
 download?.abort()
}
function render(){
 $('header a').href=french?'../fr.html#work':'../#work'
 document.documentElement.lang=french?'fr':'en'
 for(const [e,en] of texts)e.textContent=french?fr[e.dataset.t]:en
 $('#switch').textContent=french?'English':'Français'
 $('#switch').lang=french?'en':'fr'
 play.disabled=pending&&!download
 if(download)play.textContent=french?'Annuler le chargement':'Cancel loading'
 else if(pending)play.textContent=french?'Un instant…':'Please wait…'
 else if(playing)play.textContent='Ⅱ Pause'
 else if(failed)play.textContent=french?'Réessayer':'Retry playback'
 else play.textContent=french?'▶ Écouter':'▶ Play'
 $('#peak').textContent=(french?'Crête  ':'Peak  ')+(choice?'−14.02':'−7.45').replace('.',french?',':'.')+' dBFS'
 $('#a').setAttribute('aria-pressed',choice===0)
 $('#b').setAttribute('aria-pressed',choice===1)
 if(download)$('#tip').textContent=french?'Chargement des deux pistes…':'Loading both tracks…'
 else $('#tip').textContent=failed?(french?'Lecture impossible. Réessayez ou téléchargez les WAV ci-dessous.':'Playback failed. Retry or download the WAV files below.'):(french?['A · Repérez les crêtes de la grosse caisse au début de chaque mesure.','B · Les crêtes sont plus basses. Distinguez-vous mieux le clavier entre les coups ?']:['A · Listen for the sharp kick at the start of each bar.','B · The peaks are lower. Can you hear more of the keys between kicks?'])[choice]
 draw()
}
function draw(){
 cancelAnimationFrame(raf)
 const pos=started===undefined?0:Math.max(0,ctx.currentTime-started)%8/8
 g.clearRect(0,0,1500,270)
 for(let i=0;i<16;i++){g.fillStyle=i%4?'#172c42':'#31455b';g.fillRect(i*1500/16,0,2,270)}
 waves[choice].forEach((v,i)=>{g.fillStyle=i<pos*bins?'#c4f7e2':choice?'#72b6ff':'#93c9ff';g.fillRect(i*4,135-292*v,3,Math.max(2,584*v))})
 g.fillStyle='#fff';g.fillRect(1500*pos,0,3,270)
 if(playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches)raf=requestAnimationFrame(draw)
}
function select(i){
 choice=i
 gains.forEach((node,j)=>node.gain.setTargetAtTime(+(i===j),ctx.currentTime,.006))
 render()
}
$('#a').onclick=()=>select(0)
$('#b').onclick=()=>select(1)
$('#switch').onclick=()=>{location.hash=french?'#en':'#fr'}
window.addEventListener('hashchange',()=>{
 french=['#fr','#lab-fr'].includes(location.hash)
 render()
})
play.onclick=async()=>{
 if(pending){
  if(download)cancelLoading()
  return
 }
 cancelled=false
 if(!buffers)download=new AbortController()
 pending=true;failed=false;render()
 try{
  ctx??=new AudioContext()
  if(playing){await ctx.suspend();playing=false}
  else{
   await ctx.resume()
   if(!buffers){
    const {signal}=download
    const decoded=await Promise.all(['dry','halo'].map(async name=>{
     const r=await fetch(name+'.wav',{signal})
     if(!r.ok)throw Error('audio')
     return ctx.decodeAudioData(await r.arrayBuffer())
    }))
    if(!cancelled){
     if(!waves[0].length)waves.splice(0,2,...decoded.map(envelope))
     buffers=decoded
    }
   }
   if(cancelled||document.hidden){
    await ctx.suspend()
    return
   }
   if(started===undefined){
    started=ctx.currentTime+.04
    buffers.forEach((buf,j)=>{
     const src=ctx.createBufferSource(),gain=ctx.createGain()
     gains.push(gain);src.buffer=buf;src.loop=true;gain.gain.value=+(choice===j)
     src.connect(gain).connect(ctx.destination);src.start(started)
    })
   }
   playing=true
  }
 }catch(e){
  download?.abort()
  failed=!cancelled
  if(ctx&&!playing&&ctx.state==='running')await ctx.suspend().catch(()=>{})
 }finally{
  download=undefined
  pending=false;render()
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return
 if(pending)cancelLoading()
 else if(playing)play.click()
})
preview()
render()
