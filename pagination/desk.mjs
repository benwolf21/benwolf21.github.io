import {initial, replay, situations, recover, audit} from './replay.mjs'

const en = {
  shiftTitle:'Next shift · Practice note', initialState:'Before the first check', saveNote:'Download shift note (.txt)', done:'Two checks complete',
  original:'Original export for South · 41, 42, 44, 45. Request 43 was missing.',
  followUp:'South received all five requests. Confirm who will reply to #43. A receipt only confirms delivery.',
  events:{
    restored:'Delivered #43 to South once.',
    'already received':'South already had #43. No new copy.',
    'hold for review':'Delivery mismatch. Nothing sent.',
    'finish pending work':'Waited for Ana to finish saving. Nothing sent.',
    'check current assignment':'Stopped to check responsibility for #43. Nothing sent.'
  },
  challenge:'Can you get #43 to the right team without sending it twice?',
  mission:'The South team should receive all five requests. The original file left out #43. Check what happened since then before sending it again. This practice run stays in your browser.',
  scenario:'What changed?', received:'Who received each request?',
  situations:['Still waiting','Arrived late','Went to North','Someone took it','Request closed','Ana is taking #43','Both teams got #44','South got #44 twice'],
  tally:(copies,unique)=>`${copies} receipts for ${unique} of 5 requests`,
  report:'See both teams’ receipts for #44 on GitHub ↗',
  cross:'Hold the resend. Both teams received #44, but nobody received #43. Ask North and South who is handling #44. Check #43 again after resolving the extra delivery.',
  repeat:'Hold the resend. South received #44 twice. Ask South to confirm only one person will reply. Then check the missing #43 again.',
  North:'North', South:'South', absent:'No receipt',
  run:'Check and restore #43', again:'Check again', restart:'Start over',
  proof:'See the delivery checks on GitHub ↗',
  start:'Choose a situation, then check whether #43 still needs to be sent.',
  restored:'South received #43. All five requests arrived once. Check again to see what a second attempt does.',
  'already received':'South already has #43. Nothing was sent during this check. Five requests, five receipts.',
  'hold for review':'Stop here. There are five receipts, but North has #43. Confirm ownership with both teams before moving it.',
  'finish pending work':'Wait. Ana is saving her assignment. Nothing was sent. Check again to see who took #43.',
  saving:'Ana now has #43. Ask her to confirm she can see the request. South still has only four receipts. Keep the missing receipt under review.',
  owned:'Someone already took #43. Ask them to confirm the handoff before sending another copy.',
  closed:'The request closed after the export. Check the resolution before assigning more work.',
  label:'Software testing · Fictional example', title:'Why was request #43 left out?',
  intro:'Imagine you’re handing over five requests for help to the next shift. The app copies two at a time.',
  story:[
    ['The app copies #41 and #42.', 'It remembers where to start next. The third spot belongs to #43.'],
    ['Someone finishes #41.', 'It leaves the list. Everyone moves up one spot. The app still starts at the third spot, so it copies #44 and #45. It skips #43, even though that person still needs help.'],
    ['The fix keeps the original list.', 'The app makes a copy of the list before it starts. Now #43 stays in the third spot. All five requests reach the next shift.']
  ],
  captions:['Copied first','Skipped','All five copied'],
  experiment:'Try a different example and see the technical details',
  tutorial:'Each request for help is called a ticket. Choose which ticket leaves the list, then compare the pages. HTTP 200 means the server answered. A page can still leave out a ticket.',
  when:'Close after page 1', none:'No ticket', page:'Page', live:'Live queue', frozen:'Frozen copy',
  first:'Both readers get 41 and 42. The next request skips the first two positions, regardless of which tickets occupy them.',
  stable:'No ticket closes. Both readers skip the same positions and return the same IDs.',
  shifted:id=>'Ticket '+id+' closes. Ticket 43 moves into position 2, so the live reader skips it on page 2. Ticket 43 is still open.',
  removed:id=>'Ticket '+id+' closes before it is read. The live queue no longer includes it, but it belongs in the export because it was open at the start.',
  end:'The live reader gets an empty page. The frozen copy still has ticket 45. Both readers stop when a page has fewer than two tickets.',
  source:'IDs in order', total:'Full export', missing:'Missing', complete:'All five included',
  key:'Crossed out = skipped by offset. Gold = returned on this page. The full export combines all three pages.',
  handoff:'What would you tell the customer?',
  customer:'Sample reply for this example',
  reply(closed, missing) {
    if (!missing) return 'All five requests appear once in the report. Nothing changed while the app copied them. Please check the current list before following up in case someone has already replied.'
    if (closed === missing) return `Request #${missing} closed while the app was copying the list. It belongs in the report because it was open when the app started copying. I’ll send a corrected report. You can leave that request closed.`
    return `When #${closed} closed, the app skipped #${missing}. That person is still waiting. Please open #${missing} in the app and follow up now. I’ll check the other four requests and send a corrected report.`
  },
  engineering:'How to check the fix',
  acceptance:closed => (closed ? `Close #${closed} after the app copies the first two requests.` : 'Leave all five requests open.') + ' Check that the corrected report lists 41, 42, 43, 44 and 45 in order, once each. Then check that the app still shows the latest status for each person.',
  guide:'Run the HTTP and SQL checks ↗', queue:'Try support triage →'
}
const fr = {
  shiftTitle:'Relève · Exercice fictif', initialState:'Avant le premier contrôle', saveNote:'Télécharger la note (.txt)', done:'Deux contrôles terminés',
  original:'Export initial pour le Sud · 41, 42, 44, 45. La demande nº 43 manquait.',
  followUp:'Le Sud a bien reçu les cinq demandes. Vérifiez qui répondra à la nº 43. Un reçu confirme uniquement la livraison.',
  events:{
    restored:'La nº 43 a été transmise une fois au Sud.',
    'already received':'Le Sud avait déjà la nº 43. Aucun nouvel envoi.',
    'hold for review':'Écart de livraison. Aucun envoi.',
    'finish pending work':'Enregistrement en cours pour Ana. Aucun envoi.',
    'check current assignment':'Prise en charge de la nº 43 à vérifier. Aucun envoi.'
  },
  challenge:'Comment transmettre la demande nº 43 à la bonne équipe sans doublon ?',
  mission:'L’équipe Sud doit recevoir les cinq demandes. Le fichier initial a omis la nº 43. Vérifiez ce qui a changé depuis avant de la renvoyer. Cet exercice se déroule dans votre navigateur.',
  scenario:'Qu’est-ce qui a changé ?', received:'Qui a reçu chaque demande ?',
  situations:['En attente','Arrivée en retard','Envoyée au Nord','Déjà attribuée','Demande close','Ana prend la demande','Les deux équipes ont la nº 44','Le Sud a reçu deux fois la nº 44'],
  tally:(copies,unique)=>`${copies} reçus pour ${unique} demandes sur 5`,
  report:'Voir les reçus des deux équipes pour la nº 44 sur GitHub ↗',
  cross:'Suspendez le renvoi. Les deux équipes ont reçu la nº 44, mais aucune n’a reçu la nº 43. Demandez au Nord et au Sud qui traite la nº 44. Une fois le doublon réglé, vérifiez à nouveau la nº 43.',
  repeat:'Suspendez le renvoi. Le Sud a reçu deux fois la nº 44. Vérifiez avec cette équipe qu’une seule personne répondra. Vérifiez ensuite la nº 43 manquante.',
  North:'Nord', South:'Sud', absent:'Aucun reçu',
  run:'Vérifier et rétablir la nº 43', again:'Vérifier à nouveau', restart:'Recommencer',
  proof:'Voir les contrôles de réception sur GitHub ↗',
  start:'Choisissez une situation et vérifiez si la demande nº 43 doit encore être envoyée.',
  restored:'Le Sud a reçu la nº 43. Les cinq demandes sont arrivées une seule fois. Vérifiez à nouveau pour voir ce qui se passe au deuxième essai.',
  'already received':'Le Sud a déjà la nº 43. Aucun nouvel envoi. Cinq demandes, cinq reçus.',
  'hold for review':'Suspendez l’envoi. Il y a cinq reçus, mais le Nord a reçu la nº 43. Vérifiez avec les deux équipes qui doit la traiter.',
  'finish pending work':'Patientez. Ana enregistre la prise en charge de la demande nº 43. Rien n’a été envoyé. Vérifiez à nouveau.',
  saving:'Ana traite maintenant la demande nº 43. Vérifiez avec elle que la demande est visible. L’équipe Sud n’a que quatre accusés de réception. Cherchez pourquoi il en manque un.',
  owned:'Quelqu’un a déjà pris en charge la nº 43. Demandez à cette personne de confirmer la réception avant tout nouvel envoi.',
  closed:'La demande a été clôturée après l’export. Vérifiez la résolution avant de réattribuer le travail.',
  label:'Test logiciel · Exemple fictif', title:'Pourquoi la demande nº 43 manque-t-elle ?',
  intro:'Imaginez que vous passez le relais à l’équipe suivante. Elle doit recevoir cinq demandes d’aide. L’application les copie deux par deux.',
  story:[
    ['L’application copie les demandes 41 et 42.', 'Elle reprendra à la troisième place. Pour le moment, c’est la demande 43.'],
    ['Quelqu’un traite la demande 41.', 'Elle quitte la liste. Toutes les autres remontent d’une place. L’application reprend à la troisième place et copie les demandes 44 et 45. Elle saute la 43 alors que la personne attend encore une réponse.'],
    ['La solution garde la liste de départ.', 'L’application utilise une copie de la liste initiale. La demande 43 reste en troisième position. L’équipe suivante reçoit les cinq demandes.']
  ],
  captions:['Déjà copiées','Oubliée','Toutes copiées'],
  experiment:'Essayer un autre exemple et voir les détails techniques',
  tutorial:'Une demande d’aide s’appelle aussi un ticket. Choisissez le ticket qui quitte la liste et comparez les pages. Le code HTTP 200 indique que le serveur a répondu. Il peut quand même manquer un ticket.',
  when:'Fermer après la page 1', none:'Aucun ticket', page:'Page', live:'File en temps réel', frozen:'Copie figée',
  first:'Les deux requêtes renvoient les tickets 41 et 42. La requête suivante saute les deux premières positions, quels que soient les tickets qui les occupent.',
  stable:'Aucun ticket ne se ferme. Les deux méthodes sautent les mêmes positions et renvoient les mêmes identifiants.',
  shifted:id=>'Le ticket '+id+' se ferme. Le ticket 43 passe en deuxième position. La requête sur la file en temps réel le saute à la page 2, alors qu’il est toujours ouvert.',
  removed:id=>'Le ticket '+id+' se ferme avant sa lecture. Il disparaît de la file en temps réel, mais il doit figurer dans l’export puisqu’il était ouvert au départ.',
  end:'La file en temps réel renvoie une page vide. La copie figée contient encore le ticket 45. La lecture s’arrête dès qu’une page contient moins de deux tickets.',
  source:'Identifiants dans l’ordre', total:'Export complet', missing:'Ticket absent', complete:'Cinq tickets sur cinq',
  key:'Biffé = position sautée. Doré = ticket renvoyé sur cette page. L’export complet regroupe les trois pages.',
  handoff:'Que répondre au client ?',
  customer:'Réponse possible pour cet exemple',
  reply(closed, missing) {
    if (!missing) return 'Les cinq demandes figurent chacune une seule fois dans le rapport. La liste est restée stable pendant la copie. Avant de répondre, vérifiez dans l’application si quelqu’un s’en est déjà occupé.'
    if (closed === missing) return `La demande nº ${missing} a été clôturée pendant la copie. Elle doit figurer dans le rapport car elle était ouverte au début de la copie. Je vous enverrai un rapport corrigé. Inutile de rouvrir cette demande.`
    return `À la clôture de la demande nº ${closed}, l’application a sauté la demande nº ${missing}. Cette personne attend toujours. Merci de lui répondre dès maintenant depuis la demande nº ${missing}. Je vérifierai les quatre autres demandes et vous enverrai un rapport corrigé.`
  },
  engineering:'Comment vérifier la correction',
  acceptance:closed => (closed ? `Clôturez la demande nº ${closed} après la copie des deux premières demandes.` : 'Laissez les cinq demandes ouvertes.') + ' Vérifiez que les demandes 41, 42, 43, 44 et 45 apparaissent dans cet ordre, une seule fois chacune dans le rapport corrigé. Vérifiez ensuite que l’application affiche toujours le statut actuel de chaque demande.',
  guide:'Exécuter les contrôles HTTP et SQL ↗', queue:'Trier les tickets →'
}
const el = id => document.getElementById(id)
const buttons = [...el('pages').children]
let page = 1
const node = (tag, text, style) => {
  const item = document.createElement(tag)
  if (text !== undefined) item.textContent = text
  if (style) item.className = style
  return item
}

function showStory(t) {
  const live = replay(41), fixed = replay(41,true)
  const lists = [initial, live.pages[1].source, fixed.exported]
  const marked = [live.pages[0].ids, live.missing, fixed.exported]
  el('story').replaceChildren(...t.story.map(([title,description],i) => {
    const step = node('li')
    const copy = node('div')
    copy.append(node('h2',title),node('p',description))
    const figure = node('figure')
    const boxes = node('div',undefined,'boxes')
    for (const id of lists[i]) {
      boxes.append(node('span',id,marked[i].includes(id)?'marked':''))
    }
    figure.append(boxes,node('figcaption',t.captions[i]+' · '+marked[i].join(', ')))
    step.append(copy,figure)
    return step
  }))
}

function panel(t, closed, snapshot) {
  const {pages, exported, missing} = replay(closed, snapshot)
  const {source, offset, ids, status, url} = pages[page]
  const card = node('article')
  const row = node('div', undefined, 'row')
  source.forEach((id, i) => row.append(node('span', id, i < offset ? 'past' : ids.includes(id) ? 'hit' : '')))
  const summary = node('div', t.total+'  ['+exported.join(', ')+']', 'result')
  summary.append(node('b', missing.length ? t.missing+' · '+missing.join(', ') : t.complete, missing.length ? 'bad' : ''))
  card.append(node('h2', snapshot ? t.frozen : t.live), node('code','GET '+url),
    node('div', t.source), row, node('code','HTTP '+status+' → ['+ids.join(', ')+']'), summary)
  return card
}

let attempts=0
function showRecovery(t){
  const scenario=el('situation').value
  const {receipts,result}=recover(scenario,attempts)
  for(const key of ['challenge','mission','scenario','received','restart','proof'])el(key).textContent=t[key]
  Array.from(el('situation').options).forEach((option,i)=>{option.textContent=t.situations[i]})
  const rows=audit(receipts)
  el('tally').textContent=t.tally(receipts.length,rows.filter(row=>row.teams.length).length)
  el('report').textContent=t.report
  el('report').parentElement.hidden=scenario!=='cross'
  el('receipts').replaceChildren(...rows.map(({id,teams,finding})=>{
    const label=teams.map(team=>t[team]).join(' + ')||t.absent
    return node('li',id+' · '+label,finding==='received'?'':'attention')
  }))
  el('recover').textContent=attempts===2?t.done:attempts?t.again:t.run
  el('recover').setAttribute('aria-disabled',String(attempts===2))
  const specific=result==='check current assignment'||(result==='hold for review'&&['repeat','cross'].includes(scenario))
  const outcome=t[specific?scenario:result||'start']
  el('outcome').textContent=outcome
  el('shiftNote').hidden=!attempts
  el('checks').replaceChildren()
  el('saveNote').onclick=null
  if(!attempts)return
  const entries=Array.from({length:attempts},(_,i)=>{
    const step=recover(scenario,i+1)
    return t.events[step.result]+' · '+t.tally(step.receipts.length,new Set(step.receipts.map(([id])=>id)).size)
  })
  const delivered=rows.every(row=>row.finding==='received')
  el('shiftTitle').textContent=t.shiftTitle
  el('checks').append(...entries.map(entry=>node('li',entry)))
  el('followUp').hidden=!delivered
  el('followUp').textContent=delivered?t.followUp:''
  el('saveNote').textContent=t.saveNote
  el('saveNote').onclick=()=>{
    const lines=[t.shiftTitle,t.original,t.initialState+' · '+t.situations[situations.indexOf(scenario)],'',
      ...entries.map((entry,i)=>(i+1)+'. '+entry),'',t.received,
      ...Array.from(el('receipts').children,item=>item.textContent),'',delivered?t.followUp:outcome]
    const link=node('a')
    link.download='shift-43-'+scenario+'-'+document.documentElement.lang+'.txt'
    link.href=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/plain;charset=utf-8'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
}
situations.forEach(id=>el('situation').add(new Option(id,id)))
// Keep progress in this browser history entry. A copied link starts a fresh exercise.
function remember(url=location.href){
  history.replaceState({scenario:el('situation').value,attempts},'',url)
}
function choose(){
  const url=new URL(location.href)
  if(el('situation').value==='waiting')url.searchParams.delete('case')
  else url.searchParams.set('case',el('situation').value)
  attempts=0
  remember(url)
  render()
}
el('situation').onchange=choose
el('recover').onclick=()=>{
  if(attempts===2)return
  attempts++
  remember()
  render()
}
el('restart').onclick=()=>{el('situation').value='waiting';choose()}

function render() {
  const french = location.hash === '#fr'
  const t = french ? fr : en
  const closed = Number(el('close').value) || null
  document.documentElement.lang = french ? 'fr' : 'en'
  document.title = t.title+' · Ben Abrahami'
  document.querySelector('.brand').href = french ? '../fr.html#examples' : '../#examples'
  el('queue').href = french ? '../queue/#fr' : '../queue/'
  Object.assign(el('language'), french ? {lang:'en', textContent:'English', href:'#en'} : {lang:'fr', textContent:'Français', href:'#fr'})
  showStory(t)
  showRecovery(t)
  for (const key of ['label','title','intro','experiment','tutorial','when','key','handoff','customer','engineering','guide','queue']) el(key).textContent = t[key]
  const [missing] = replay(closed).missing
  el('reply').textContent = t.reply(closed, missing)
  el('acceptance').textContent = t.acceptance(closed)
  el('close').lastElementChild.textContent = t.none
  el('pages').setAttribute('aria-label', t.page)
  buttons.forEach((button,i) => {
    button.textContent = t.page+' '+(i+1)
    button.setAttribute('aria-pressed', String(page === i))
  })
  const explanation = page === 0 ? t.first : !closed ? t.stable : page === 2 ? t.end : closed < 43 ? t.shifted(closed) : t.removed(closed)
  el('diagnosis').textContent = explanation
  el('comparison').replaceChildren(panel(t,closed,false),panel(t,closed,true))
}
initial.forEach(id => el('close').add(new Option('#'+id, id)))
el('close').add(new Option(en.none, ''))
el('close').onchange = () => { page = 1; render() }
buttons.forEach((button,i) => { button.onclick = () => { page = i; render() } })
function readLocation(){
  const preset=new URL(location.href).searchParams.get('case')
  const scenario=situations.includes(preset)?preset:'waiting'
  const saved=history.state
  // A new language fragment inherits the current checks. Back and Forward
  // restore the exact step saved for the destination instead.
  const restored=saved?.scenario===scenario && [0,1,2].includes(saved.attempts)
  if(restored){
    attempts=saved.attempts
  }else if(el('situation').value!==scenario){
    attempts=0
  }
  el('situation').value=scenario
  if(!restored)remember()
  render()
}
window.addEventListener('popstate',readLocation)
window.addEventListener('hashchange',readLocation)
readLocation()
if(attempts || situations.includes(new URL(location.href).searchParams.get('case'))){
  el('recovery').open=true
  el('recovery').scrollIntoView()
}
