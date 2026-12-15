import {teams,review,followUp} from './review.mjs'

const en = {
  label:'Customer success · Fictional support desk', title:{All:'More handoffs. Fewer people using the tool.',North:'One agent handled every North transfer in week 2.',South:'South doubled its active users.'},
  split:(a,b,c,d)=>`N1 went from ${a} to ${b} handoffs. Everyone else combined went from ${c} to ${d}.`,
  joined:(n,total)=>`S3 and S4 became active in week 2. Together they completed ${n} of the team’s ${total} handoffs that week.`,
  intro:'Eight agents share a support desk. Each ticket handoff passes a case to a teammate. Compare two weeks, then practice a check-in below the table. Choose South to hear from S3.',
  controls:'Review scope', All:'All seats', North:'North', South:'South',
  totals:'Handoffs', active:'Active seats', retained:'Retained', new:'Newly active', lapsed:'Lapsed', inactive:'Inactive',
  finding:{
    All:'Six seats were active in week 1. Only three stayed active. Two others started using the tool in week 2, masking part of the drop.',
    North:'N1 completed all ten handoffs in week 2. N2, N3 and N4 recorded none. The counts alone cannot tell us why.',
    South:'S1 and S2 stayed active. S3 and S4 joined them in week 2. Two weeks of activity cannot establish a lasting trend.'
  },
  evidence:'Handoffs by seat', definition:'November 2–8 and 9–15, 2026 · UTC. A seat is active after one distinct completed handoff. Sign-ins and drafts do not count. Retention counts how many agents from the first week returned in the second.',
  seat:'Seat', week1:'Week of November 2–8', week2:'Week of November 9–15', change:'Activity',
  next:'Account follow-up', owner:'Owner · Customer success manager',
  northAsk:'On Nov 16, ask the North lead whether N2–N4 had shifts with cases to transfer. If they did, observe one handoff with them and check access before suggesting training.',
  southAsk:'On Nov 16, ask S3 and S4 what helped them complete a transfer. Ask the South lead to confirm who is scheduled next week before setting expectations.',
  northGoal:'Nov 23 review · Check for at least 3 of 4 active seats in North during Nov 16–22 UTC.',
  southGoal:'Nov 23 review · Check whether all 4 seats in South stayed active during Nov 16–22 UTC.',
  none:'No handoffs', pending:'Choose the active agents or select “No handoffs” to see the result.',
  simulate:'Try a scenario. Which seats completed a handoff in week 3?',
  check:'Ask who had a case to pass on before recommending training. Check in with ',
  allActive:'Everyone completed a handoff. Check again next week to see if it lasts.',
  yes:'Target met', no:'Below target', download:'Download review (.txt)', hint:'Includes the selected evidence and action plan. Simulated results stay out of the file.',
  guide:'Inspect the SQL and source data ↗', queue:'Work the support queue →',
  error:'The full eight-seat record is unavailable. Reload to retry or check the source data below.'
}
const fr = {
  label:'Réussite client · Service d’assistance fictif', title:{All:'Plus de transferts, moins d’utilisateurs.',North:'Au Nord, une seule personne a effectué tous les transferts de la deuxième semaine.',South:'Le Sud a doublé son nombre de comptes actifs.'},
  split:(a,b,c,d)=>`N1 est passé de ${a} à ${b} transferts. Ensemble, les autres membres sont passés de ${c} à ${d}.`,
  joined:(n,total)=>`En deuxième semaine, les deux nouveaux comptes actifs, S3 et S4, ont réalisé ${n} des ${total} transferts de l’équipe.`,
  intro:'Huit agents se partagent les demandes d’assistance. Chaque transfert confie un ticket à un collègue. Comparez les deux semaines, puis simulez un entretien sous le tableau. Choisissez le Sud pour découvrir les débuts de S3.',
  controls:'Périmètre', All:'Ensemble', North:'Nord', South:'Sud',
  totals:'Transferts', active:'Comptes actifs', retained:'Toujours actifs', new:'Nouveaux actifs', lapsed:'Activité interrompue', inactive:'Inactif',
  finding:{
    All:'Sur six comptes actifs en première semaine, trois le sont restés. Deux autres sont devenus actifs en deuxième semaine, ce qui masque une partie de la baisse.',
    North:'N1 a réalisé les dix transferts de la deuxième semaine. N2, N3 et N4 n’en ont effectué aucun. Ces chiffres ne suffisent pas à expliquer pourquoi.',
    South:'S1 et S2 sont restés actifs. S3 et S4 les ont rejoints en deuxième semaine. Deux semaines ne suffisent pas à établir une tendance durable.'
  },
  evidence:'Transferts par compte', definition:'Du 2 au 8 et du 9 au 15 novembre 2026, en UTC. Un compte est actif dès son premier transfert terminé. Chaque transfert compte une fois. Les connexions et brouillons sont exclus. La rétention porte sur les comptes actifs en première semaine.',
  seat:'Compte', week1:'Semaine du 2 au 8 novembre', week2:'Semaine du 9 au 15 novembre', change:'Activité',
  next:'Suivi du client', owner:'Pilote · Responsable de la réussite client',
  northAsk:'Le 16 novembre, demander au responsable du Nord si N2, N3 et N4 ont eu des tickets à transférer pendant leur service. Si oui, observer un transfert avec eux et vérifier leurs accès avant de proposer une formation.',
  southAsk:'Le 16 novembre, demander à S3 et S4 ce qui les a aidés à effectuer un transfert. Vérifier le planning de la semaine suivante avec la direction du Sud avant de fixer les attentes.',
  northGoal:'Bilan du 23 novembre · Vérifier si au moins 3 comptes sur 4 ont été actifs au Nord du 16 au 22 novembre en UTC.',
  southGoal:'Bilan du 23 novembre · Vérifier si les 4 comptes du Sud sont restés actifs du 16 au 22 novembre en UTC.',
  none:'Aucun transfert', pending:'Choisissez les agents actifs ou « Aucun transfert » pour afficher le résultat.',
  simulate:'Simulation. Quels comptes ont effectué un transfert en troisième semaine ?',
  check:'Avant de proposer une formation, vérifiez qui avait une demande à transférer. Faites le point avec ',
  allActive:'Tout le monde a effectué un transfert. Refaites le point la semaine prochaine pour voir si cette activité se maintient.',
  yes:'Objectif atteint', no:'Sous l’objectif', download:'Télécharger le bilan (.txt)', hint:'Le fichier contient les données sélectionnées et le plan de suivi. Les résultats simulés en sont exclus.',
  guide:'Examiner la requête SQL et les données ↗', queue:'Trier les demandes →',
  error:'Les données des huit comptes sont incomplètes ou indisponibles. Rechargez la page ou consultez les données ci-dessous.'
}

const el = id => document.getElementById(id)
const node = (tag,content) => {
  const item = document.createElement(tag)
  if (content !== undefined) item.textContent = content
  return item
}
// The conversations are hypothetical. Keep them out of the two-week evidence and download.
const conversations = {
  en:{
    title:'Practice a check-in', prompt:'Choose a possible reply', action:'What would you do next?',
    North:'N2 recorded no transfers in week 2. You ask about their last shift that week.',
    South:'S3 started transferring cases in week 2. You ask how the first transfer went.',
    choices:{schedule:'Check the next shift',access:'Check permissions',coach:'Practice together',share:'Share the example'},
    scenarios:{
      North:[
        ['access','Missing button','I had a ticket ready, but the transfer button was gone.','Ask the administrator to check N2’s role today. Have N2 transfer a test ticket and confirm it arrives before closing the issue.'],
        ['schedule','No cases','I was covering the front desk. There were no tickets to pass on.','Ask the lead when N2 will next handle tickets. Review that shift before drawing conclusions about adoption.'],
        ['coach','Unclear steps','I could see the button, but I was unsure who would get the ticket.','Walk through the recipient list with N2. Then have them send a test ticket independently and verify who received it.']
      ],
      South:[
        ['coach','Needed help','My lead talked me through every step. I still need help picking the right team.','Practice routing one sample together. Ask S3 to route a second one alone and check the destination. Activity alone cannot prove independence.'],
        ['share','Useful checklist','I followed a short checklist on my own and the other team confirmed receipt.','Ask S3 for permission to share the checklist. Have a teammate try it on a sample ticket and verify delivery before recommending it more widely.']
      ]
    },
    retry:{schedule:'A shift date tells you when someone worked. Look for what happened during the transfer.',access:'Has the agent described a missing control or a permission problem?',coach:'What step did the agent say they found confusing?',share:'Did the agent describe a method that worked independently?'},
    again:'Try another response.',correct:'Good next step.'
  },
  fr:{
    title:'Simuler un entretien',prompt:'Choisissez une réponse possible',action:'Que faites-vous ensuite ?',
    North:'N2 n’a effectué aucun transfert en deuxième semaine. Vous lui demandez comment s’est passé son dernier service de la semaine.',
    South:'S3 a commencé à transférer des tickets en deuxième semaine. Vous lui demandez comment s’est passé le premier transfert.',
    choices:{schedule:'Vérifier le planning',access:'Vérifier les droits',coach:'S’exercer ensemble',share:'Partager la méthode'},
    scenarios:{
      North:[
        ['access','Bouton absent','J’avais un ticket à transférer, mais le bouton avait disparu.','Demandez à l’administrateur de vérifier le rôle de N2 aujourd’hui. Avant de clore le dossier, faites transférer un ticket test par N2 et confirmez sa réception.'],
        ['schedule','Aucun ticket','J’étais à l’accueil. Je n’avais aucun ticket à transférer.','Demandez au responsable quand N2 traitera de nouveau des tickets. Faites le point après ce service avant de tirer des conclusions sur l’utilisation de l’outil.'],
        ['coach','Étapes peu claires','Je voyais le bouton, mais je ne savais pas qui recevrait le ticket.','Parcourez la liste des destinataires avec N2. Demandez ensuite à N2 de transférer un ticket test sans aide et vérifiez qui l’a reçu.']
      ],
      South:[
        ['coach','Besoin d’aide','Mon responsable m’a guidé à chaque étape. J’ai encore besoin d’aide pour choisir la bonne équipe.','Faites un essai ensemble. Demandez à S3 de transférer un deuxième ticket sans aide et vérifiez la destination. L’activité ne suffit pas à démontrer l’autonomie.'],
        ['share','Fiche pratique','J’ai suivi une fiche sans aide et l’autre équipe a confirmé la réception.','Demandez à S3 son accord pour partager la fiche. Faites-la essayer à un collègue sur un ticket test et vérifiez la réception avant de la diffuser.']
      ]
    },
    retry:{schedule:'Le planning indique les horaires. Que s’est-il passé pendant le transfert ?',access:'La personne a-t-elle signalé un bouton absent ou un problème de droits ?',coach:'Quelle étape la personne a-t-elle trouvée difficile ?',share:'Une méthode a-t-elle fonctionné sans aide ?'},
    again:'Essayez une autre réponse.',correct:'Bonne décision.'
  }
}
const practice = {North:{index:0},South:{index:0}}
function conversation(team,lang){
  const t=conversations[lang], state=practice[team], scenarios=t.scenarios[team]
  el('conversationTitle').textContent=t.title
  el('context').textContent=t[team]
  el('prompt').textContent=t.prompt
  el('action').textContent=t.action
  const reply=el('reply')
  reply.replaceChildren(...scenarios.map(([,label],i)=>new Option(label,i)))
  reply.selectedIndex=state.index
  function refresh(){
    const [answer,,quote,plan]=scenarios[state.index]
    el('quote').textContent=quote
    const correct=state.choice===answer
    el('response').textContent=!state.choice ? '' : correct ? t.correct+' '+plan : t.retry[state.choice]+' '+t.again
    for(const button of el('choices').children) button.setAttribute('aria-pressed',String(button.value===state.choice))
  }
  reply.onchange=()=>{
    state.index=reply.selectedIndex
    state.choice=null
    refresh()
  }
  el('choices').replaceChildren(...Object.entries(t.choices).map(([key,text])=>{
    const button=node('button',text)
    button.value=key
    button.onclick=()=>{state.choice=key;refresh()}
    return button
  }))
  refresh()
}

const scopes = ['All',...teams]
const simulated = new Set()
// An unanswered team is different from an explicit week with no activity.
const noHandoffs = new Set()
let members, scope = 'All', failed = false

function render(){
  const french = location.hash === '#fr', t = french ? fr : en
  const lang = french ? 'fr' : 'en'
  document.documentElement.lang = lang
  const title = failed || !members ? (french ? 'Bilan d’activité' : 'Activity review') : t.title[scope]
  document.title = title+' · Ben Abrahami'
  el('title').textContent = title
  document.querySelector('.brand').href = french ? '../fr.html#examples' : '../#examples'
  el('pilot').href = french ? '../pilot/#fr' : '../pilot/'
  el('pilot').textContent = french ? 'Évaluer un essai avant le déploiement ↗' : 'Review a pre-launch pilot ↗'
  el('queue').href = french ? '../queue/#fr' : '../queue/'
  Object.assign(el('language'), french ? {lang:'en',textContent:'English',href:'#en'} : {lang:'fr',textContent:'Français',href:'#fr'})
  for(const key of ['label','intro','guide','queue','error']) el(key).textContent=t[key]
  el('error').hidden = !failed
  if(!members || failed) return
  el('dashboard').hidden = false
  for(const key of [...scopes,'evidence','definition','seat','change','next','owner','download','hint']) el(key).textContent=t[key]
  for(const [key,dates] of [['week1','2–8'],['week2','9–15']]){
    el(key).textContent=dates
    el(key).setAttribute('aria-label',t[key])
  }
  el('controls').setAttribute('aria-label',t.controls)
  scopes.forEach(key => el(key).setAttribute('aria-pressed',String(scope === key)))
  const data = review(members,scope)
  const metrics = {
    totals:data.totals.join(' → '),active:data.active.join(' → '),
    retained:data.retained+' / '+data.active[0],new:data.new,lapsed:data.lapsed
  }
  const stats = node('div')
  stats.className = 'stats'
  for(const [key,value] of Object.entries(metrics)){
    const box = node('div',t[key])
    box.append(node('b',value))
    stats.append(box)
  }
  // Compare the same people across weeks, even when someone stops using the tool.
  const n1 = data.rows.find(m=>m.id==='N1')
  const detail = scope==='South'
    ? t.joined(data.rows.filter(m=>m.state==='new').reduce((sum,m)=>sum+m.week2,0),data.totals[1])
    : t.split(n1.week1,n1.week2,data.totals[0]-n1.week1,data.totals[1]-n1.week2)
  el('summary').replaceChildren(stats,node('p',detail),node('div',t.finding[scope]))
  const peak = Math.max(...members.flatMap(m => [m.week1,m.week2]))
  const names = french ? {retained:'Maintenue',new:'Nouvelle',lapsed:'Interrompue',inactive:'Aucune'} : t
  document.querySelector('tbody').replaceChildren(...data.rows.map(m => {
    const row = node('tr'), id = node('th',m.id)
    id.scope = 'row'
    row.append(id)
    for(const n of [m.week1,m.week2]){
      const cell = node('td',n), bar = node('i')
      bar.style.width = (peak ? 100*n/peak : 0)+'%'
      cell.append(bar)
      row.append(cell)
    }
    const activity = node('td',names[m.state])
    activity.className = m.state
    row.append(activity)
    return row
  }))
  conversation(scope === 'South' ? 'South' : 'North',lang)
  const plans = scope === 'All' ? teams : [scope]
  const notes = []
  el('plans').replaceChildren(...plans.map(team => {
    const block = el('teamPlan').content.cloneNode(true)
    const ask = team === 'South' ? t.southAsk : t.northAsk
    const goal = team === 'South' ? t.southGoal : t.northGoal
    notes.push(t[team],ask,goal,'')
    block.querySelector('h3').textContent = t[team]
    block.querySelector('.ask').textContent = ask
    block.querySelector('.goal').textContent = goal
    block.querySelector('legend').textContent = t[team]+' · '+t.simulate
    const result = block.querySelector('.result')
    const checks = block.querySelector('.checks')
    const none = node('button',t.none)
    none.type = 'button'
    none.className = 'none'
    const update = () => {
      none.setAttribute('aria-pressed',String(noHandoffs.has(team)))
      const outcome = followUp(members,team,simulated,noHandoffs.has(team))
      if(!outcome){
        result.textContent = t.pending
        return
      }
      const {count,met,checkIn} = outcome
      result.replaceChildren(node('strong',t[team]+' · '+count+' / 4 · '+(met ? t.yes : t.no)),
        node('span',checkIn.length ? t.check+checkIn.join(', ')+'.' : t.allActive))
    }
    for(const {id} of members.filter(m => m.team === team)){
      const label = node('label'), input = node('input')
      input.type = 'checkbox'
      input.value = id
      input.checked = simulated.has(id)
      input.onchange = () => {
        noHandoffs.delete(team)
        if(input.checked) simulated.add(id)
        else simulated.delete(id)
        update()
      }
      label.append(input,id)
      checks.append(label)
    }
    checks.append(none)
    none.onclick = () => {
      if(noHandoffs.has(team)) noHandoffs.delete(team)
      else {
        noHandoffs.add(team)
        for(const input of checks.querySelectorAll('input')){
          input.checked = false
          simulated.delete(input.value)
        }
      }
      update()
    }
    update()
    return block
  }))
  el('download').onclick = () => {
    const lines = [t.label+' · '+t[scope],title,t.definition,'',
      ...Object.entries(metrics).map(([key,value]) => t[key]+'  '+value),
      detail,t.finding[scope],'',[t.seat,t.week1,t.week2,t.change].join('\t'),
      ...data.rows.map(m => [m.id,m.week1,m.week2,names[m.state]].join('\t')),
      '',t.owner,...notes,el('guide').href]
    const link = node('a')
    link.download = 'adoption-'+scope.toLowerCase()+'-'+lang+'.txt'
    link.href = URL.createObjectURL(new Blob([lines.join('\n')+'\n'], {type:'text/plain;charset=utf-8'}))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href),1000)
  }
}

scopes.forEach(key => el(key).onclick = () => {scope = key;render()})
window.addEventListener('hashchange',render)
render()
try {
  const response = await fetch('./data.json')
  if(!response.ok) throw new Error('Missing fixture')
  const data = await response.json()
  // The written case names individual agents. Suppress it if a different cohort or
  // changed activity would contradict the account manager’s recommendations.
  const account = review(data.members)
  const north = review(data.members,'North')
  const south = review(data.members,'South')
  if(account.active[0] !== 6 || account.retained !== 3 || account.new !== 2 ||
     account.totals[1] <= account.totals[0] || north.active[0] !== 4 ||
     north.active[1] !== 1 || !north.rows.some(m=>m.id==='N1' && m.week2===10) ||
     !south.rows.every(m=>m.state===(['S1','S2'].includes(m.id)?'retained':'new'))){
    throw new Error('Unexpected case data')
  }
  members = data.members
} catch {
  failed = true
}
render()
