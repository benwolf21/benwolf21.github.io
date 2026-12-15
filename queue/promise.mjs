import {clock} from './review.mjs'

const due=615
export function checkPromise(now,reply){
  const visible=reply!==null&&reply<=now?reply:null
  const state=visible!==null?(visible<=due?'on_time':'late'):
    now<due?'pending':now===due?'due_now':'overdue'
  return {state,visible}
}

const en={
  promiseTitle:'Did we keep the promise?',
  context:'You told the customer to expect news by 10:15 UTC. A teammate wrote a private note at 10:08. Try sending a practice update at different times.',
  asofLabel:'Review T-41 at',update:'Simulate an update now',retry:'Restart this example',
  note:'10:08 · Private note. The customer has heard nothing new.',
  received:'Customer received the update.',pending:'Still time. Check the export and update the customer by 10:15.',
  due_now:'The update is due now. Reply even if the report is still running.',
  overdue:'The update is overdue. Contact the customer now.',
  late:'The update arrived late. Keep the delay in the shift notes and avoid a duplicate reply.',
  on_time:'The update arrived on time. Check whether the customer still needs help.',
  evidence:'See how the database checks this promise ↗'
}
const fr={
  promiseTitle:'Avons-nous tenu notre promesse ?',
  context:'Vous avez promis des nouvelles au plus tard à 10 h 15 UTC. Un collègue a ajouté une note interne à 10 h 08. Simulez une réponse à différentes heures.',
  asofLabel:'Revoir le ticket T-41 à',update:'Simuler un envoi à cette heure',retry:'Recommencer cet exemple',
  note:'10:08 · Note interne. Le client n’a pas reçu de nouvelles.',
  received:'Le client a reçu des nouvelles.',pending:'Il reste du temps. Vérifiez l’export et répondez au plus tard à 10 h 15.',
  due_now:'C’est l’heure prévue. Répondez même si le rapport est encore en cours.',
  overdue:'L’échéance est dépassée. Répondez au client maintenant.',
  late:'La réponse est arrivée en retard. Notez le retard pour la relève et évitez un deuxième envoi.',
  on_time:'La réponse est arrivée à temps. Vérifiez si le client a encore besoin d’aide.',
  evidence:'Voir la vérification dans la base de données ↗'
}

// The shift note describes only what the next agent could know at the selected time.
export function shiftTask(now,reply,french){
  const {state,visible}=checkPromise(now,reply)
  const deadline=clock(due)+' UTC'
  const delay=Math.max(0,(visible??now)-due)
  const minutes=delay+' minute'+(delay===1?'':'s')
  const prefix=(french?'Point à ':'As of ')+clock(now)+' UTC · '
  if(visible!==null){
    const sent=clock(visible)+' UTC'
    return prefix+(french
      ? 'Réponse reçue à '+sent+' ('+(delay?minutes+' de retard':'à temps')+'). Vérifier le premier export sans renvoyer le même message.'
      : 'Update received at '+sent+' ('+(delay?minutes+' late':'on time')+'). Check the original export without repeating the update.')
  }
  if(state==='pending')return prefix+(french
    ? 'Vérifier le premier export et répondre au plus tard à '+deadline+'.'
    : 'Check the original export and update the customer by '+deadline+'.')
  if(state==='due_now')return prefix+(french
    ? 'Réponse attendue maintenant. Donner des nouvelles même si l’export est en cours.'
    : 'Update due now. Reply even if the export is still running.')
  return prefix+(french
    ? 'Échéance de '+deadline+' dépassée ('+minutes+' de retard). Vérifier la conversation et répondre maintenant.'
    : 'Update due at '+deadline+' ('+minutes+' late). Check the conversation and reply now.')
}

export function setupPromise(){
  const el=id=>document.getElementById(id)
  let reply=null, copy=en, task=null
  const time=el('asof')
  for(let i=614;i<=618;i++)time.add(new Option(clock(i)+' UTC',i))
  function draw(){
    const {state,visible}=checkPromise(Number(time.value),reply)
    el('timeline').textContent=visible===null?copy.note:clock(visible)+' · '+copy.received
    el('decision').textContent=copy[state]
    el('update').disabled=visible!==null
    if(task)task.textContent='T-41 · '+shiftTask(Number(time.value),reply,copy===fr)
  }
  function reset(){
    reply=null
    time.value='616'
    draw()
  }
  time.onchange=draw
  el('update').onclick=()=>{
    reply=Number(time.value)
    draw()
    el('decision').focus()
  }
  el('retry').onclick=reset
  reset()
  return {
    show(item,french){
      task=item
      el('promise').hidden=!task
      copy=french?fr:en
      for(const key of ['promiseTitle','context','asofLabel','update','retry','evidence'])el(key).textContent=copy[key]
      if(task)draw()
      else reset()
    },
    lines(){
      if(el('promise').hidden)return []
      return ['',copy.promiseTitle,copy.asofLabel+' '+clock(Number(time.value))+' UTC',
        el('timeline').textContent,el('decision').textContent]
    }
  }
}
