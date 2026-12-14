import {render,differences,isolate} from './render.mjs'
import {inspect} from '../inspect.mjs'

const copy={
 en:{
  back:'← Audio QA lab',label:'Music technology / Support exercise',title:'Where did the left channel go?',
  brief:'“Both meters move in my session, but I only hear the high notes after export.” Compare the original with the exported WAV. Can you restore the bass part without changing the melody?',
  method:'Generated stereo clips · 3 seconds · 48 kHz · 24-bit PCM. Use the meters or listen. Each test starts from the same fault.',
  listen:'Listen to A and B',monitor:['Stereo','Left','Right'],
  quiet:'B is silent on the left. Keep the volume where it is and compare with A.',
  hint:'Choose one side to hear it through both speakers. Meters and WAV downloads stay stereo.',
  ref:'A · Original',out:'B · Test export',question:'Try a fix and check both channels',
  sides:['Left','Right'],silent:'Silent',download:'Download WAV',counter:'Try the support desk →',
  options:['Copy right to left','Raise gain by 6 dB','Reconnect the left source','Reset fault'],
  diff:'Samples that differ from A',reply:'Suggested customer reply',save:'Save investigation (.txt)',
  missing:'B has two channels and the same length as A. Its left samples are all zero. The file itself contains the fault, so check the export routing first.',
  duplicate:'Both meters move, but both sides now carry the high melody. The bass part is still missing. Compare the left samples with A.',
  boost:'Doubling the level leaves silence at zero and changes the working right channel. Check the input feeding the left side.',
  reroute:'Both channels match the original sample for sample. This exact check works here because the test uses the same format and no processing.',
  note:'I found silence in the left channel of the export. Please check that both sides of the stereo bus feed the export, then render the same section to a new file. Play it outside the session and confirm you hear both parts. If one is still missing, send the routing and export settings. You can keep the recording private.'
 },
 fr:{
  back:'← Labo audio',label:'Technologie musicale / Assistance',title:'Où est passé le canal gauche ?',
  brief:'« Les deux vumètres bougent dans ma session, mais après l’export je n’entends que les aigus. » Comparez l’original et le WAV exporté. Pouvez-vous retrouver la basse sans modifier la mélodie ?',
  method:'Extraits stéréo générés · 3 secondes · 48 kHz · PCM 24 bits. Observez les niveaux ou écoutez. Chaque essai reprend le même défaut.',
  listen:'Écouter A et B',monitor:['Stéréo','Gauche','Droite'],
  quiet:'Le canal gauche de B est muet. Gardez le même volume et comparez avec A.',
  hint:'Choisissez un canal pour l’entendre sur les deux haut-parleurs. Les vumètres et les fichiers WAV restent en stéréo.',
  ref:'A · Original',out:'B · Export de test',question:'Essayez une correction et vérifiez les deux canaux',
  sides:['Gauche','Droite'],silent:'Silence',download:'Télécharger le WAV',counter:'Passer au service client →',
  options:['Copier la droite à gauche','Ajouter 6 dB de gain','Reconnecter la source gauche','Rétablir le défaut'],
  diff:'Échantillons différents de A',reply:'Réponse proposée',save:'Télécharger le diagnostic (.txt)',
  missing:'B a deux canaux et la même durée que A. Tous les échantillons de gauche sont nuls. Le défaut est présent dans le fichier. Vérifiez d’abord le routage de l’export.',
  duplicate:'Les deux vumètres bougent, mais la mélodie aiguë passe des deux côtés. La basse manque toujours. Comparez le canal gauche avec celui de A.',
  boost:'Doubler le niveau ne change rien au silence et modifie le canal droit qui fonctionnait. Vérifiez la source du canal gauche.',
  reroute:'Les deux canaux correspondent à l’original échantillon par échantillon. Cette vérification exacte convient ici car le format est identique et aucun traitement n’est appliqué.',
  note:'Le canal gauche de l’export est silencieux. Vérifiez que les deux côtés du bus stéréo alimentent l’export, puis exportez le même passage dans un nouveau fichier. Écoutez-le hors de la session pour vérifier que les deux parties sont présentes. Si une partie manque encore, envoyez les réglages de routage et d’export. Vous pouvez garder votre enregistrement privé.'
 }
}
const get=id=>document.getElementById(id)
const make=tag=>document.createElement(tag)
const modes=['duplicate','boost','reroute','missing']
const source=render('source')
let mode='missing', result=render(mode)
const players=[]
const clips=['source','export'].map((id,i)=>{
 const box=get(id)
 const tracks=[0,1].map(()=>{
  const row=make('div'),label=make('span'),level=make('span'),canvas=make('canvas')
  row.className='track'
  canvas.width=600
  canvas.height=92
  canvas.setAttribute('aria-hidden','true')
  row.append(label,level,canvas)
  box.append(row)
  return {label,level,canvas}
 })
 const audio=make('audio'),link=make('a')
 audio.controls=true
 audio.preload='metadata'
 audio.onplay=()=>{if(!audio.paused)players.forEach(other=>{if(other!==audio)other.pause()})}
 players.push(audio)
 box.append(audio,link)
 return {audio,link,tracks}
})

let monitor=0
const controls=[...document.querySelectorAll('#monitor button')]
function listen(clip){
 if(clip.preview) URL.revokeObjectURL(clip.preview)
 clip.preview=monitor===0?null:URL.createObjectURL(
  new Blob([isolate(clip.bytes,monitor-1)],{type:'audio/wav'}))
 clip.audio.src=clip.preview||clip.url
}
controls.forEach((control,i)=>{
 control.onclick=()=>{
  if(monitor===i)return
  monitor=i
  players.forEach(player=>player.pause())
  clips.forEach(listen)
  update()
 }
})

function load(index,bytes,name){
 const clip=clips[index]
 if(clip.url) URL.revokeObjectURL(clip.url)
 clip.url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
 clip.bytes=bytes
 clip.link.href=clip.url
 listen(clip)
 clip.link.download='stereo-'+name+'.wav'
 clip.info=inspect(bytes,{local:true})
 const pcm=new DataView(bytes)
 clip.tracks.forEach(({canvas},side)=>{
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,600,92)
  ctx.fillStyle=side?'#a4ccff':'#9beacf'
  for(let x=0;x<600;x++){
   let peak=0
   for(let frame=x*240;frame<(x+1)*240;frame++){
    const at=44+frame*6+side*3
    peak=Math.max(peak,Math.abs(pcm.getUint16(at,true)+pcm.getInt8(at+2)*65536))
   }
   const height=Math.max(1,Math.round(peak/35000))
   ctx.fillRect(x,46-height/2,1,height)
  }
 })
}
load(0,source,'source')
load(1,result,mode)
const buttons=modes.map(key=>{
 const button=make('button')
 button.onclick=()=>{
  mode=key
  players.forEach(player=>player.pause())
  result=render(mode)
  load(1,result,mode)
  update()
 }
 get('choices').append(button)
 return button
})
function update(){
 const lang=location.hash==='#fr'?'fr':'en'
 const t=copy[lang], french=lang==='fr'
 document.documentElement.lang=lang
 document.title=t.title+' · Ben Abrahami'
 for(const key of ['listen','hint','back','label','title','brief','method','ref','out','question','reply','note','save','counter'])get(key).textContent=t[key]
 Object.assign(get('switch'),{textContent:french?'English':'Français',lang:french?'en':'fr',href:french?'#en':'#fr'})
 document.querySelector('footer a:last-child').href=french?'../../fr.html#work':'../../#work'
 get('verify').textContent=french?'Vérifier les WAV avec Python ↗':'Verify the WAVs with Python ↗'
 get('verify').hash=french?'le-retour-des-deux-vumètres-suffit-il':''
 get('counter').href='../../counter/'+(french?'#fr':'')
 get('back').href=french?'../#lab-fr':'../#lab'
 if(monitor===1 && clips[1].info.peaks[0]===-Infinity)get('hint').textContent=t.quiet+' '+t.hint
 controls.forEach((control,i)=>{
  control.textContent=t.monitor[i]
  control.setAttribute('aria-pressed',String(monitor===i))
 })
 clips.forEach(({audio,link,tracks,info},i)=>{
  const name=i?t.out:t.ref
  const silent=monitor!==0 && info.peaks[monitor-1]===-Infinity
  audio.setAttribute('aria-label',name+' · '+t.monitor[monitor]+(silent?' · '+t.silent:''))
  link.textContent=t.download+' · '+(i?'B':'A')
  tracks.forEach(({label,level},side)=>{
   label.textContent=t.sides[side]
   const peak=info.peaks[side]
   level.textContent=peak===-Infinity?t.silent:peak.toLocaleString(lang,{maximumFractionDigits:2})+' dBFS'
  })
 })
 buttons.forEach((button,i)=>{
  button.textContent=t.options[i]
  button.setAttribute('aria-pressed',String(modes[i]===mode))
 })
 const changed=differences(source,result)
 const solved=changed.every(n=>n===0)
 const summary=counts=>counts.map((n,i)=>t.sides[i]+' '+n.toLocaleString(lang)).join(' · ')
 get('diff').textContent=t.diff+' · '+summary(changed)
 get('diff').classList.toggle('ok',solved)
 get('why').textContent=t[mode]
 get('closure').hidden=!solved
 get('save').onclick=()=>{
  if(!solved)return
  const before=summary(differences(source,render('missing')))
  const lines=[t.label,t.title,t.brief,t.method,t.diff+' · '+before,t.missing,t.options[2],get('diff').textContent,t.reroute,t.reply,t.note,location.origin+location.pathname+'#'+lang]
  const link=make('a')
  link.href=URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'],{type:'text/plain;charset=utf-8'}))
  link.download='stereo-'+lang+'.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}
window.addEventListener('hashchange',update)
document.addEventListener('visibilitychange',()=>{if(document.hidden)players.forEach(player=>player.pause())})
update()
