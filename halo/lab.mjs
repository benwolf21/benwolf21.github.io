import {inspect,compare,readPair,durationLabel} from './inspect.mjs'

const get=id=>document.getElementById(id)
const copy={
  en:{
    labTitle:'Will these loops stay in sync?',
    labIntro:'Check the two WAV files before your browser changes their sample rate for playback.',
    measure:'Inspect WAV files', retry:'Retry inspection',
    simulate:'Simulate a 44.1 kHz header on B',
    headings:['Measurement','A · Original','B · Limited'],
    metrics:['Sample rate','Frames','Duration','Peak · dBFS'],
    match:'Timing matches. Both files use the same clock and frame count. Listen for changes in attack with the player above.',
    rate:'Sample rates differ. Check the export settings and the original session rate before converting the file.',
    length:'Frame counts differ. Check the export selection, leading silence and effect tails.',
    scenario:'Only the declared rate changes in this simulation. The samples and the player stay untouched.',
    delay:'Duration difference (B − A)', save:'Save report', failure:'Could not verify both stereo PCM16 files. Check your connection and try again.',
    demoMode:'Demo pair',localMode:'My WAV files',firstLabel:'A · Reference',secondLabel:'B · Export',
    privacy:'Choose two mono or stereo 16-bit or 24-bit PCM WAV clips, up to 16 MiB each. They stay on this device. Reports omit names. The player above always plays the demo.',
    clearClips:'Clear files',cancel:'Cancel inspection',localTitle:'Local comparison',localAction:'Compare my clips',
    localError:'Check both clips. Use standard mono or stereo 16-bit or 24-bit PCM WAV files up to 16 MiB each.',
    layout:'Channels',bits:'Bit depth',stereo:'Stereo',quiet:'Silent',left:'Left · dBFS',right:'Right · dBFS',limits:'Samples at limits',
    silent:'All samples are zero. Check the source and export range.',
    side:['Left channel is silent. Check routing and pan.','Right channel is silent. Check routing and pan.'],
    ceiling:'Samples reached a digital limit. Inspect the waveform before concluding that the audio clipped.',
    changed:'Channel counts differ. Confirm the intended output format.',
    same:'Both clips have the same duration. Check the first and last transients for alignment.',
    converted:'Different rates and frame counts give the same duration. This is consistent with sample-rate conversion. Check the first transient before assuming a timing problem.',
    live:'Measured files', test:'Simulation'
  },
  fr:{
    labTitle:'Ces boucles resteront-elles synchronisées ?',
    labIntro:'Vérifiez les deux fichiers WAV avant que le navigateur adapte leur fréquence d’échantillonnage à votre appareil.',
    measure:'Analyser les WAV', retry:'Réessayer',
    simulate:'Simuler un en-tête à 44,1 kHz sur B',
    headings:['Mesure','A · Original','B · Avec limiteur'],
    metrics:['Fréquence','Trames','Durée','Crête · dBFS'],
    match:'Les durées concordent. La fréquence et le nombre de trames sont identiques. Comparez l’attaque des notes dans le lecteur ci-dessus.',
    rate:'Les fréquences diffèrent. Vérifiez les paramètres d’export et la fréquence de la session d’origine avant de convertir le fichier.',
    length:'Le nombre de trames diffère. Vérifiez la plage exportée, le silence initial et la fin des effets.',
    scenario:'La simulation modifie uniquement la fréquence déclarée. Les échantillons et la lecture restent inchangés.',
    delay:'Écart de durée (B − A)', save:'Enregistrer le rapport', failure:'Impossible de vérifier les deux fichiers PCM 16 bits stéréo. Vérifiez votre connexion et réessayez.',
    demoMode:'Exemple',localMode:'Mes fichiers WAV',firstLabel:'A · Référence',secondLabel:'B · Export',
    privacy:'Choisissez deux extraits WAV PCM mono ou stéréo 16 ou 24 bits de 16 Mio maximum chacun. Ils restent sur cet appareil. Le rapport omet les noms. Le lecteur du haut joue toujours la démo.',
    clearClips:'Effacer la sélection',cancel:'Annuler l’analyse',localTitle:'Comparaison locale',localAction:'Comparer mes extraits',
    localError:'Vérifiez les deux extraits. Utilisez des WAV PCM mono ou stéréo 16 ou 24 bits standard de 16 Mio maximum chacun.',
    layout:'Canaux',bits:'Résolution',stereo:'Stéréo',quiet:'Silence',left:'Gauche · dBFS',right:'Droite · dBFS',limits:'Échantillons aux limites',
    silent:'Tous les échantillons sont nuls. Vérifiez la source et la plage exportée.',
    side:['Canal gauche muet. Vérifiez le routage et le panoramique.','Canal droit muet. Vérifiez le routage et le panoramique.'],
    ceiling:'Des échantillons atteignent une limite numérique. Examinez la forme d’onde avant de conclure à un écrêtage.',
    changed:'Le nombre de canaux varie. Vérifiez le format de sortie souhaité.',
    same:'Les durées sont identiques. Vérifiez l’alignement de la première et de la dernière attaque.',
    converted:'La fréquence et le nombre de trames diffèrent, mais les durées sont identiques. Une conversion de fréquence peut expliquer ce résultat. Vérifiez la première attaque.',
    live:'Fichiers mesurés', test:'Simulation'
  }
}
let files, pending, failed=false, report, local=false
const inputs=[get('firstClip'),get('secondClip')]
function update(){
  const french=['#fr','#lab-fr'].includes(location.hash)
  const lang=french?'fr':'en'
  Object.assign(get('labLanguage'),{
    href:french?'#lab':'#lab-fr',lang:french?'en':'fr',textContent:french?'English':'Français'
  })
  const t=copy[lang]
  get('channelCase').textContent=lang==='fr'?'Exercice · Retrouvez le canal gauche →':'Practice case · Restore a missing left channel →'
  get('channelCase').href=lang==='fr'?'channel/#fr':'channel/'
  for (const id of ['labTitle','labIntro','simulate','save','demoMode','localMode','privacy','firstLabel','secondLabel','clearClips']) get(id).textContent=t[id]
  get('demoMode').setAttribute('aria-pressed',String(!local))
  get('localMode').setAttribute('aria-pressed',String(local))
  get('labIntro').hidden=local
  get('localFiles').hidden=!local
  get('simulation').hidden=local
  get('measure').textContent=pending?t.cancel:local?t.localAction:failed?t.retry:t.measure
  get('measure').hidden=!!files
  get('result').hidden=!files
  get('fault').textContent=failed?(local?t.localError:t.failure):''
  if(!files){
    for(const id of ['readings','timing','diagnosis']) get(id).replaceChildren()
    return
  }
  const simulated=get('mistag').checked
  const [a,b]=files
  const {candidate,seconds,deltaMs,issue}=compare(a,b,simulated)
  const fmt=(n,d=0)=>n.toLocaleString(lang,{minimumFractionDigits:d,maximumFractionDigits:d})
  const level=n=>n===-Infinity?t.quiet:fmt(n,2)
  const rows=[
    local?[t.headings[0],t.firstLabel,t.secondLabel]:t.headings,
    [t.metrics[0],fmt(a.rate)+' Hz',fmt(candidate.rate)+' Hz'],
    [t.metrics[1],fmt(a.frames),fmt(candidate.frames)],
    [t.metrics[2],fmt(a.frames/a.rate,3)+' s',fmt(seconds,3)+' s'],
    [t.metrics[3],level(a.peak),level(candidate.peak)]
  ]
  const findings=[]
  if(local){
    const metric=(title,read)=>rows.push([title,read(a),read(b)])
    metric(t.layout,x=>x.channels===1?'Mono':t.stereo)
    metric(t.bits,x=>x.bits+' bits')
    if(a.channels===2||b.channels===2){
      metric(t.left,x=>x.channels===2?level(x.peaks[0]):'—')
      metric(t.right,x=>x.channels===2?level(x.peaks[1]):'—')
    }
    metric(t.limits,x=>fmt(x.limits))
    if(a.channels!==b.channels)findings.push(t.changed)
    for(const [label,x] of [['A',a],['B',b]]){
      const side=x.peaks.indexOf(-Infinity)
      if(side!==-1)findings.push(label+' · '+(x.peak===-Infinity?t.silent:t.side[side]))
    }
    if(a.limits||b.limits)findings.push(t.ceiling)
  }
  const table=get('readings')
  table.replaceChildren()
  rows.forEach((values,i)=>{
    const row=table.insertRow()
    values.forEach((value,j)=>{
      const cell=document.createElement(i&&j?'td':'th')
      if(!i||!j)cell.scope=i?'row':'col'
      cell.textContent=value
      row.append(cell)
    })
  })
  const status=(local?t.localTitle:simulated?t.test:t.live)+' · '+t.delay+' = '+(local?durationLabel(deltaMs,lang):fmt(deltaMs,1)+' ms')
  get('timing').textContent=status
  get('timing').classList.toggle('warning',deltaMs!==0||findings.length>0)
  const advice=local && deltaMs===0 ? (issue==='rate'?t.converted:t.same) :
    t[issue]+(simulated?' '+t.scenario:'')
  const diagnosis=[...findings,advice].join('\n')
  get('diagnosis').textContent=diagnosis
  report=['Wolf Halo · '+t.labTitle,'https://benwolf21.github.io/halo/#'+lang,
    local?t.localTitle:'A · dry.wav    B · halo.wav','',status,'',...rows.map(row=>row.join('\t')),'',diagnosis,''].join('\n')
}
function reset(clear=false){
  pending?.abort()
  pending=files=report=undefined
  failed=false
  get('mistag').checked=false
  if(clear) for(const input of inputs) input.value=''
  update()
}
get('demoMode').onclick=()=>{if(local){local=false;reset(true)}}
get('localMode').onclick=()=>{if(!local){local=true;reset(true)}}
get('clearClips').onclick=()=>{reset(true);inputs[0].focus()}
for(const input of inputs) input.onchange=()=>reset()

get('measure').onclick=async()=>{
  if(pending){reset();return}
  const job=new AbortController()
  pending=job
  failed=false
  update()
  try{
    const result=local?await readPair(inputs.map(input=>input.files[0]),job.signal):
      await Promise.all(['dry.wav','halo.wav'].map(async path=>{
        const response=await fetch(path,{signal:job.signal})
        if(!response.ok)throw Error(path)
        return inspect(await response.arrayBuffer())
      }))
    if(pending===job)files=result
  }catch{
    if(pending===job){failed=true;job.abort()}
  }finally{
    if(pending===job){
      const focused=document.activeElement===get('measure')
      pending=undefined
      update()
      if(files&&focused)get(local?'timing':'mistag').focus()
    }
  }
}
get('mistag').onchange=update
get('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}))
  link.download=local?'wav-comparison.txt':get('mistag').checked?'halo-simulation.txt':'halo-qa.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
function navigate(){
  update()
  get('lab').hidden=false
  if(['#lab','#lab-fr'].includes(location.hash))get('lab').scrollIntoView()
}
window.addEventListener('hashchange',navigate)
navigate()
