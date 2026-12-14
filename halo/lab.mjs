import {inspect,compare} from './inspect.mjs'

const get=id=>document.getElementById(id)
const copy={
  en:{
    labTitle:'Will these loops stay in sync?',
    labIntro:'Check the two WAV files before your browser changes their sample rate for playback.',
    measure:'Inspect WAV files', working:'Reading files…', retry:'Retry inspection',
    simulate:'Simulate a 44.1 kHz header on B',
    headings:['Measurement','A · Original','B · Limited'],
    metrics:['Sample rate','Frames','Duration','Peak · dBFS'],
    match:'Timing matches. Both files use the same clock and frame count. Listen for changes in attack with the player above.',
    rate:'Sample rates differ. Check the export settings and the original session rate before converting the file.',
    length:'Frame counts differ. Check the export selection, leading silence and effect tails.',
    scenario:'Only the declared rate changes in this simulation. The samples and the player stay untouched.',
    delay:'Duration difference (B − A)', save:'Save report', failure:'Could not verify both stereo PCM16 files. Check your connection and try again.',
    live:'Measured files', test:'Simulation'
  },
  fr:{
    labTitle:'Ces boucles resteront-elles synchronisées ?',
    labIntro:'Vérifiez les deux fichiers WAV avant que le navigateur adapte leur fréquence d’échantillonnage à votre appareil.',
    measure:'Analyser les WAV', working:'Lecture des fichiers…', retry:'Réessayer',
    simulate:'Simuler un en-tête à 44,1 kHz sur B',
    headings:['Mesure','A · Original','B · Avec limiteur'],
    metrics:['Fréquence','Trames','Durée','Crête · dBFS'],
    match:'Les durées concordent. La fréquence et le nombre de trames sont identiques. Comparez l’attaque des notes dans le lecteur ci-dessus.',
    rate:'Les fréquences diffèrent. Vérifiez les paramètres d’export et la fréquence de la session d’origine avant de convertir le fichier.',
    length:'Le nombre de trames diffère. Vérifiez la plage exportée, le silence initial et la fin des effets.',
    scenario:'La simulation modifie uniquement la fréquence déclarée. Les échantillons et la lecture restent inchangés.',
    delay:'Écart de durée (B − A)', save:'Enregistrer le rapport', failure:'Impossible de vérifier les deux fichiers PCM 16 bits stéréo. Vérifiez votre connexion et réessayez.',
    live:'Fichiers mesurés', test:'Simulation'
  }
}
let files, busy=false, failed=false, report
function update(){
  const lang=location.hash==='#fr'?'fr':'en'
  const t=copy[lang]
  for (const id of ['labTitle','labIntro','simulate','save']) get(id).textContent=t[id]
  get('measure').textContent=busy?t.working:failed?t.retry:t.measure
  get('measure').disabled=busy
  get('measure').hidden=!!files
  get('result').hidden=!files
  get('fault').textContent=failed?t.failure:''
  if(!files)return
  const simulated=get('mistag').checked
  const [a,b]=files
  const {candidate,seconds,deltaMs,issue}=compare(a,b,simulated)
  const fmt=(n,d=0)=>n.toLocaleString(lang,{minimumFractionDigits:d,maximumFractionDigits:d})
  const rows=[
    t.headings,
    [t.metrics[0],fmt(a.rate)+' Hz',fmt(candidate.rate)+' Hz'],
    [t.metrics[1],fmt(a.frames),fmt(candidate.frames)],
    [t.metrics[2],fmt(a.frames/a.rate,3)+' s',fmt(seconds,3)+' s'],
    [t.metrics[3],fmt(a.peak,2),fmt(candidate.peak,2)]
  ]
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
  const status=(simulated?t.test:t.live)+' · '+t.delay+' = '+fmt(deltaMs,1)+' ms'
  get('timing').textContent=status
  get('timing').classList.toggle('warning',issue!=='match')
  const advice=t[issue]+(simulated?' '+t.scenario:'')
  get('diagnosis').textContent=advice
  report=['Wolf Halo · '+t.labTitle,'https://benwolf21.github.io/halo/#'+lang,
    'A · dry.wav    B · halo.wav','',status,'',...rows.map(row=>row.join('\t')),'',advice,''].join('\n')
}
get('measure').onclick=async()=>{
  busy=true
  failed=false
  update()
  try{
    files=await Promise.all(['dry.wav','halo.wav'].map(async path=>{
      const response=await fetch(path)
      if(!response.ok)throw Error(path)
      return inspect(await response.arrayBuffer())
    }))
  }catch{failed=true}
  finally{busy=false;update()}
  if(files)get('mistag').focus({preventScroll:true})
}
get('mistag').onchange=update
get('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}))
  link.download=get('mistag').checked?'halo-simulation.txt':'halo-qa.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
window.addEventListener('hashchange',update)
update()
get('lab').hidden=false
if(location.hash==='#lab')get('lab').scrollIntoView()
