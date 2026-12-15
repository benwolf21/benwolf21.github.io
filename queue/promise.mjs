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

export function setupPromise(){
  const el=id=>document.getElementById(id)
  let reply=null, copy=en
  const time=el('asof')
  for(let i=614;i<=618;i++)time.add(new Option(clock(i)+' UTC',i))
  function draw(){
    const {state,visible}=checkPromise(Number(time.value),reply)
    el('timeline').textContent=visible===null?copy.note:clock(visible)+' · '+copy.received
    el('decision').textContent=copy[state]
    el('update').disabled=visible!==null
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
    show(active,french){
      el('promise').hidden=!active
      copy=french?fr:en
      for(const key of ['promiseTitle','context','asofLabel','update','retry','evidence'])el(key).textContent=copy[key]
      if(active)draw()
      else reset()
    },
    lines(){
      if(el('promise').hidden)return []
      return ['',copy.promiseTitle,copy.asofLabel+' '+clock(Number(time.value))+' UTC',
        el('timeline').textContent,el('decision').textContent]
    }
  }
}
