import {rounds,review,checks,readiness,handoff,recovery} from './review.mjs'

const el=id=>document.getElementById(id)
const choices=['pause','repeat','review']
const selected=new Map()
const results={}
const states=['unknown','verified','failed']
const root='https://github.com/benwolf21/technical-support-portfolio/blob/main/implementation/'
const en={
  simulate:'Simulate the shift lead’s checks',
  checks:{
    orders:'Every open order matches the paper register by number and pickup time.',
    routing:'Each item reached the right station exactly once.',
    restore:'The team restored the test orders and checked every revision.'
  },
  beforeRetry:'What to check before trying again',
  repair:{
    orders:'Match each order number and pickup time against the paper register. Have the shift lead resolve each mismatch before the next count.',
    routing:'Trace the affected item from its order to the station tickets. Confirm one copy at the intended station and none elsewhere before resuming preparation.',
    restore:'Restore a backup in a separate test workspace. Compare the latest inscription on each restored order with the paper register. Leave live orders untouched.'
  },
  states:['Unchecked','Verified','Failed'],
  hold:'Wait for the remaining checks. Keep using the paper register.',
  stop:'Stop the trial. Keep paper as the official record. Review the failure with the shift lead, reconcile open orders and repeat the checks before restarting.',
  supervised:'Recommend one more supervised shift for approval. Keep the paper register and stop on any loss, duplicate, routing error or failed recovery.',
  label:'Customer success  /  Fictional training exercise',
  heading:'Is the bakery ready to switch?',
  intro:'The team updates a message on a cake order. Compare the kitchen’s read-back with the paper register. Choose a next step for each trial and take away a note for the shift lead.',
  evidence:'Median time to a correct read-back',question:'What would you recommend?',
  note:'Medians include successful attempts with help. A missing revision counts as a failure and has no completion time. Each trial uses the same paper baseline.',
  message:'Note to the shift lead',save:'Download handoff (.txt)',next:'Next trial →',again:'Start over',
  guide:'Read the pilot plan ↗',data:'First trial data (.csv) ↗',support:'Try the support desk →',
  round:'Trial',person:'Person',paper:'Paper',app:'App',both:'People who tried both methods',
  missing:'Revision missing',help:'with help',independent:'without help',passed:'successful',
  options:['Pause and investigate a failure','Run more practice with the same people','Ask the shift lead to review expansion'],
  retry:'Look again.',correct:'Good call.',
  reasons:[
    'The faster median leaves out P03’s missing revision. P02 needed help finding the queue.',
    'Each method has three results, but only P01 and P02 tried both. P04 replaced P03 in the app trial.',
    'All three people used both methods independently. This small trial still needs a shift lead’s review.'
  ],
  replies:[
    'Please keep the paper register in use. A revised inscription never reached the baker. I’ll compare the saved message with the kitchen ticket on the same test server, coach the team on finding the queue and repeat the read-back without prompts.',
    'Please keep the trial on this shift. Let’s have P03 try the app and P04 try paper, then check that everyone can complete the handoff independently before comparing times.',
    'The paper register remains our official record throughout the trial.'
  ]
}
const fr={
  simulate:'Simulez les contrôles du responsable',
  checks:{
    orders:'Le numéro et l’heure de retrait de chaque commande en cours correspondent au registre papier.',
    routing:'Chaque article est arrivé une seule fois au bon poste.',
    restore:'L’équipe a restauré les commandes de test et vérifié toutes les modifications.'
  },
  beforeRetry:'Vérifications avant la reprise',
  repair:{
    orders:'Comparez le numéro et l’heure de retrait de chaque commande avec le registre papier. Faites corriger chaque écart par le responsable avant le prochain comptage.',
    routing:'Retrouvez l’article sur la commande et les tickets de production. Avant de reprendre la préparation, vérifiez qu’il figure une seule fois au bon poste et à aucun autre.',
    restore:'Restaurez une copie de sauvegarde dans un espace de test distinct. Comparez la dernière inscription de chaque commande avec le registre papier. Ne modifiez pas les commandes en cours.'
  },
  states:['À vérifier','Validé','Échec'],
  hold:'Attendez la fin des contrôles. Continuez à utiliser le registre papier.',
  stop:'Suspendez l’essai. Le registre papier fait foi. Avec le responsable, examinez l’échec, vérifiez les commandes en cours et refaites les contrôles avant de reprendre.',
  supervised:'Proposez un service supplémentaire sous supervision, avec l’accord du responsable. Gardez le registre papier. Arrêtez au premier oubli, doublon, problème de transmission ou échec de restauration.',
  label:'Accompagnement client  /  Exercice fictif',
  heading:'Peut-on changer de méthode ?',
  intro:'L’équipe modifie le message à inscrire sur un gâteau. Comparez les résultats de la relecture en cuisine pour les deux méthodes. Choisissez la suite de chaque essai et préparez une note pour le responsable.',
  evidence:'Délai médian avant une relecture correcte',question:'Que recommandez-vous ?',
  note:'La médiane inclut les réussites avec aide. Une modification manquante compte comme un échec sans durée. Les résultats sur papier servent de référence pour les trois essais.',
  message:'Note au responsable',save:'Télécharger la note (.txt)',next:'Essai suivant →',again:'Recommencer',
  guide:'Lire le guide ↗',data:'Données du premier essai (.csv) ↗',support:'Passer au service client →',
  round:'Essai',person:'Code',paper:'Papier',app:'Appli',both:'Personnes ayant testé les deux méthodes',
  missing:'Modification absente',help:'avec aide',independent:'sans aide',passed:'réussis',
  options:['Suspendre l’essai et examiner un échec','Refaire un exercice avec les mêmes personnes','Proposer une extension sous supervision'],
  retry:'Regardez de plus près.',correct:'Bonne décision.',
  reasons:[
    'La médiane plus rapide exclut la modification perdue de P03. P02 a eu besoin d’aide pour trouver la file.',
    'Chaque méthode compte trois résultats, mais seuls P01 et P02 ont testé les deux. P04 a remplacé P03 dans l’appli.',
    'Les trois personnes ont réussi sans aide avec les deux méthodes. Ce petit essai doit encore être validé par le responsable.'
  ],
  replies:[
    'Gardons le registre papier. Une modification du message n’est jamais arrivée en cuisine. Je vais comparer le message enregistré avec le ticket sur le même serveur de test, montrer à l’équipe comment retrouver la file et refaire la relecture sans aide.',
    'Limitons l’essai à cette équipe. Proposons à P03 de tester l’appli et à P04 de tester le papier. Vérifions ensuite que chacun réussit sans aide avant de comparer les durées.',
    'Le registre papier fait foi pendant toute la durée de l’essai.'
  ]
}

function node(tag,text){
  const item=document.createElement(tag)
  if(text!==undefined) item.textContent=text
  return item
}
function render(){
  const [,lang='en',num='1']=location.hash.match(/^#(fr|en)(?:-([123]))?$/)||[]
  const i=Number(num)-1, french=lang==='fr', t=french?fr:en
  const trial=rounds[i], stats=review(trial)
  const title=t.round+' '+num
  const seconds=n=>n===null?t.missing:n.toLocaleString(lang)+' s'
  document.documentElement.lang=lang
  document.title=t.heading+' · '+title+' · Ben Abrahami'
  for(const id of ['label','heading','intro','evidence','question','note','message','save','guide','data','support']){
    el(id).textContent=t[id]
  }
  const other=french?'en':'fr'
  Object.assign(el('language'),{lang:other,href:'#'+other+'-'+num,textContent:french?'English':'Français'})
  document.querySelector('header a').href=french?'../fr.html#work':'../#work'
  el('guide').href=root+(french?'pilote-fr.md':'pilot.md')
  el('support').href='../counter/'+(french?'#fr':'')
  el('rounds').setAttribute('aria-label',t.round)
  el('rounds').replaceChildren(...rounds.map((_,index)=>{
    const link=node('a',t.round+' '+(index+1))
    link.href='#'+lang+'-'+(index+1)
    if(i===index) link.setAttribute('aria-current','step')
    return link
  }))
  el('metrics').replaceChildren(...['paper','app'].map(key=>{
    const m=stats[key], card=node('div')
    card.append(node('strong',t[key]),node('b',seconds(m.median)),
      node('span',m.passed+'/'+m.total+' '+t.passed+' · '+m.independent+'/'+m.total+' '+t.independent))
    return card
  }))
  el('caption').textContent=t.both+' · '+stats.paired+'/'+stats.total
  const columns=node('tr')
  for(const text of [t.person,t.paper,t.app]) columns.append(node('th',text))
  el('columns').replaceChildren(columns)
  el('attempts').replaceChildren(...Array.from(new Set([...stats.paper.people,...stats.app.people]),id=>{
    const row=node('tr')
    row.append(node('th',id))
    for(const method of [trial.paper,trial.app]){
      const result=method.find(entry=>entry.id===id)
      const cell=node('td',result?seconds(result.seconds)+(result.help?' · '+t.help:''):'—')
      if(result?.help||result?.seconds===null) cell.className='flag'
      row.append(cell)
    }
    return row
  }))
  function answer(){
    const choice=selected.get(i), correct=choice===stats.decision
    Array.from(el('options').children).forEach((button,index)=>{
      button.setAttribute('aria-pressed',String(choice===choices[index]))
    })
    el('feedback').textContent=choice?(correct?t.correct:t.retry)+' '+t.reasons[i]:''
    el('handoff').hidden=!correct
  }
  el('options').replaceChildren(...t.options.map((text,index)=>{
    const button=node('button',text)
    button.onclick=()=>{selected.set(i,choices[index]);answer()}
    return button
  }))
  const last=i===rounds.length-1
  el('reply').textContent=t.replies[i]
  el('drill').hidden=!last
  if(last){
    el('simulate').textContent=t.simulate
    const update=()=>{
      el('outcome').textContent=t[readiness(results)]
      const steps=recovery(results,t)
      const panel=el('recovery')
      panel.hidden=!steps.length
      panel.replaceChildren()
      if(steps.length){
        const list=node('ul')
        list.append(...steps.map(step=>node('li',step)))
        panel.append(node('h3',t.beforeRetry),list)
      }
    }
    el('checks').replaceChildren(...checks.map(key=>{
      const label=node('label',t.checks[key])
      const select=node('select')
      select.id='check-'+key
      label.htmlFor=select.id
      states.forEach((state,j)=>select.add(new Option(t.states[j],state)))
      select.value=results[key]||'unknown'
      select.onchange=()=>{results[key]=select.value;update()}
      label.append(select)
      return label
    }))
    update()
  }
  el('save').onclick=()=>{
    const [action,...details]=handoff(stats,results,t,seconds)
    const lines=[t.label,title,action,t.reasons[i],...details,el('guide').href]
    const file=node('a')
    file.href=URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'],{type:'text/plain;charset=utf-8'}))
    file.download='bakery-'+lang+'-'+num+'.txt'
    file.click()
    setTimeout(()=>URL.revokeObjectURL(file.href),1000)
  }
  el('next').textContent=last?t.again:t.next
  el('next').onclick=()=>{
    if(last){
      selected.clear()
      for(const key of checks)delete results[key]
    }
    location.hash=lang+'-'+(last?1:i+2)
  }
  answer()
}
render()
window.addEventListener('hashchange',()=>{
  render()
  el('rounds').querySelector('[aria-current]').focus({preventScroll:true})
  el('rounds').scrollIntoView({block:'start'})
})
