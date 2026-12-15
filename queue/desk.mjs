import {setupPromise} from './promise.mjs'
import {english,french as frenchMessages} from './messages.mjs'
import {snapshot,clock} from './review.mjs'

const en={
  back:'Back to queue',
  label:'Technical support · Fictional shift', title:'Who needs a reply first?',
  intro:'The team aims to reply within 60 minutes. A follow-up, an automatic receipt or an internal note can make an old request look new. Select a ticket to trace the wait.',
  when:'Queue at', reset:'Reset exercise', simulate:'Simulate a public reply', undo:'Undo simulated reply',
  note:'No messages are sent. Changing the queue time at the top clears simulated replies. Compare T-43 at 10:00 and 10:01 to see what the next agent would find.',
  guide:'Read the customer replies ↗', sql:'Inspect the SQL ↗', support:'Another case in English and French ↗',
  customer:'Customer message',automatic:'Automatic receipt',internal:'Internal note',reply:'Agent replied',simulated:'Simulated reply',
  summary:(n,id)=>n?n+' waiting · '+id+' first':'No replies pending',
  status:{answered:()=>'Answered',overdue:n=>-n+' min overdue',due_now:()=>'Due now',
    due_soon:n=>'Due soon · '+n+' min left',waiting:n=>n+' min left'},
  wait:(time,n)=>'Waiting since '+time+' UTC. '+n+' minutes have passed without a public reply.',
  done:'The reply covers the last customer message. Check for a new message before following up.',
  tie:'Both events occurred in the same second. Their sequence determines who replied last.'
}
const fr={
  back:'Retour à la file',
  label:'Assistance technique · Simulation', title:'À qui répondre en premier ?',
  intro:'L’équipe vise une réponse en 60 minutes. Une relance, un accusé de réception automatique ou une note interne peut masquer une longue attente. Sélectionnez un ticket pour consulter son historique.',
  when:'File à',reset:'Réinitialiser',simulate:'Simuler une réponse au client',undo:'Annuler la réponse simulée',
  note:'Aucun message ne sera envoyé. Changer l’heure de la file en haut de page efface les réponses simulées. Comparez le ticket T-43 à 10 h et à 10 h 01 pour voir ce que trouvera la personne qui prend la relève.',
  guide:'Lire les réponses aux clients ↗',sql:'Consulter la requête SQL ↗',support:'Autre cas en français et en anglais ↗',
  customer:'Message du client',automatic:'Accusé de réception automatique',internal:'Note interne',reply:'Réponse de l’équipe',simulated:'Réponse simulée',
  summary:(n,id)=>n?n+' en attente · '+id+' en premier':'Aucune réponse en attente',
  status:{answered:()=>'Répondu',overdue:n=>-n+' min de retard',due_now:()=>'Échéance immédiate',
    due_soon:n=>'Échéance proche · '+n+' min',waiting:n=>n+' min restantes'},
  wait:(time,n)=>'En attente depuis '+time+' UTC. Le client attend une réponse depuis '+n+' minutes.',
  done:'L’équipe a répondu au dernier message. Vérifiez si le client a écrit à nouveau avant de le relancer.',
  tie:'Les deux événements ont eu lieu à la même seconde. Leur ordre indique qui a répondu en dernier.'
}

const el=id=>document.getElementById(id)
const handled=new Set()
const promise=setupPromise()
let selected='T-41'
function render(){
  const french=location.hash==='#fr',t=french?fr:en
  document.documentElement.lang=french?'fr':'en'
  document.title=t.title+' · Ben Abrahami'
  document.querySelector('.brand').href=french?'../fr.html#examples':'../#examples'
  Object.assign(el('language'),french?{lang:'en',textContent:'English',href:'#en'}:{lang:'fr',textContent:'Français',href:'#fr'})
  for(const key of ['label','title','intro','when','back','reset','note','guide','sql','support'])el(key).textContent=t[key]
  const now=Number(el('time').value)
  const rows=snapshot(now,handled)
  const pending=rows.filter(r=>r.left!==null)
  el('summary').textContent=t.summary(pending.length,pending[0]?.id)
  el('tickets').replaceChildren(...rows.map(row=>{
    const button=document.createElement('button')
    button.setAttribute('aria-pressed',String(row.id===selected))
    button.setAttribute('aria-controls','events')
    const status=document.createElement('span')
    status.textContent=t.status[row.state](row.left)
    button.append(row.id,status)
    button.onclick=()=>{
      selected=row.id
      render()
      el('selected').focus({preventScroll:true})
      const panel=el('selected').parentElement
      panel.scrollIntoView({block:panel.offsetHeight>innerHeight?'start':'nearest'})
    }
    return button
  }))
  const copy=french?frenchMessages:english
  const [customer,draft]=copy.cases[selected]
  el('customerLabel').textContent=copy.customer
  el('customer').textContent=customer
  el('draftLabel').textContent=handled.has(selected)?copy.sent:copy.draft
  el('draft').textContent=draft||''
  el('response').hidden=!pending.some(row=>row.id===selected)&&!handled.has(selected)
  const active=handled.has('T-41')
  el('jump').hidden=!active||selected!=='T-41'
  el('jump').textContent=french?'Vérifier la promesse de 10 h 15 ↓':'Check the 10:15 promise ↓'
  const replies=rows.filter(row=>handled.has(row.id))
  for(const key of ['follow','save','none'])el(key).textContent=copy[key]
  el('none').hidden=replies.length>0
  let promiseTask=null
  const tasks=replies.map(({id})=>{
    const li=document.createElement('li')
    if(id==='T-41')promiseTask=li
    else li.textContent=id+' · '+copy.cases[id][2]
    return li
  })
  promise.show(promiseTask,french)
  el('tasks').replaceChildren(...tasks)
  el('save').onclick=()=>{
    const lines=[t.label,t.when+' '+clock(now)+' UTC',el('summary').textContent]
    for(const row of pending)lines.push(row.id+' · '+t.status[row.state](row.left)+' · '+copy.cases[row.id][0])
    lines.push('',copy.follow,...(tasks.length?tasks.map(item=>item.textContent):[copy.none]))
    for(const {id} of replies)lines.push('',id+' · '+copy.sent,copy.cases[id][1])
    lines.push(...promise.lines())
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/plain;charset=utf-8'}))
    link.download='queue-'+document.documentElement.lang+'.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  const current=rows.find(r=>r.id===selected)
  el('selected').textContent=selected+' · '+t.status[current.state](current.left)
  el('events').replaceChildren(...current.events.map(event=>{
    const li=document.createElement('li'),time=document.createElement('time')
    time.textContent=clock(event.time)
    li.append(time,t[event.kind])
    return li
  }))
  const tied=current.events.some((event,i)=>i>0&&event.time===current.events[i-1].time)
  el('explanation').textContent=(current.since===null?t.done:t.wait(clock(current.since),now-current.since))+(tied?' '+t.tie:'')
  el('simulate').hidden=current.since===null&&!handled.has(selected)
  el('simulate').textContent=handled.has(selected)?t.undo:t.simulate
}
function returnToTicket(){
  const ticket=el('tickets').querySelector('[aria-pressed=true]')
  ticket.focus({preventScroll:true})
  ticket.scrollIntoView({block:'center'})
}
el('jump').onclick=()=>el('promiseTitle').focus()
el('back').onclick=returnToTicket
document.querySelector('.detail').onkeydown=event=>{
  if(event.key==='Escape')returnToTicket()
}
el('simulate').onclick=()=>{
  if(handled.has(selected))handled.delete(selected)
  else handled.add(selected)
  render()
}
el('time').onchange=()=>{handled.clear();render()}
el('reset').onclick=()=>{handled.clear();selected='T-41';el('time').value='600';render()}
window.addEventListener('hashchange',render)
render()
