import {teams,review,followUp} from './review.mjs'

const en = {
  label:'Customer success · Fictional support desk', title:'More handoffs. Fewer people using the tool.',
  intro:'Eight agents share a support desk. Each ticket handoff passes a case to a teammate. Compare two weeks, then pick a team to see who needs a check-in.',
  controls:'Review scope', All:'All seats', North:'North', South:'South',
  totals:'Handoffs', active:'Active seats', retained:'Retained', new:'Newly active', lapsed:'Lapsed', inactive:'Inactive',
  finding:{
    All:'Six seats were active in week 1. Only three stayed active. Two others started using the tool in week 2, masking part of the drop.',
    North:'N1 completed all ten handoffs in week 2. N2, N3 and N4 recorded none. The counts alone cannot tell us why.',
    South:'S1 and S2 stayed active. S3 and S4 joined them in week 2. Two weeks of activity cannot establish a lasting trend.'
  },
  evidence:'Handoffs by seat', definition:'Nov 2–8 (W1) and Nov 9–15 (W2), 2026 · UTC. A seat is active after one distinct completed handoff. Sign-ins and drafts do not count. Retention uses only W1 active seats.',
  seat:'Seat', week1:'W1', week2:'W2', change:'Activity',
  next:'Account follow-up', owner:'Owner · Customer success manager',
  northAsk:'On Nov 16, ask the North lead whether N2–N4 had shifts with cases to transfer. If they did, observe one handoff with them and check access before suggesting training.',
  southAsk:'On Nov 16, ask S3 and S4 what helped them complete a transfer. Ask the South lead to confirm who is scheduled next week before setting expectations.',
  northGoal:'Nov 23 review · Check for at least 3 of 4 active seats in North during Nov 16–22 UTC.',
  southGoal:'Nov 23 review · Check whether all 4 seats in South stayed active during Nov 16–22 UTC.',
  simulate:'Try a scenario. Which seats completed a handoff in week 3?',
  check:'Ask who had a case to pass on before recommending training. Check in with ',
  allActive:'Everyone completed a handoff. Check again next week to see if it lasts.',
  yes:'Target met', no:'Below target', download:'Download review (.txt)', hint:'Includes the selected evidence and action plan. Simulated results stay out of the file.',
  guide:'Inspect the SQL and source data ↗', queue:'Work the support queue →',
  error:'The full eight-seat record is unavailable. Reload to retry or check the source data below.'
}
const fr = {
  label:'Réussite client · Service d’assistance fictif', title:'Plus de transferts, moins d’utilisateurs.',
  intro:'Huit agents se partagent les demandes d’assistance. Chaque transfert confie un ticket à un collègue. Comparez les deux semaines, puis choisissez une équipe pour préparer le suivi.',
  controls:'Périmètre', All:'Ensemble', North:'Nord', South:'Sud',
  totals:'Transferts', active:'Comptes actifs', retained:'Toujours actifs', new:'Nouveaux actifs', lapsed:'Activité interrompue', inactive:'Inactif',
  finding:{
    All:'Sur six comptes actifs en première semaine, trois le sont restés. Deux autres sont devenus actifs en deuxième semaine, ce qui masque une partie de la baisse.',
    North:'N1 a réalisé les dix transferts de la deuxième semaine. N2, N3 et N4 n’en ont effectué aucun. Ces chiffres ne suffisent pas à expliquer pourquoi.',
    South:'S1 et S2 sont restés actifs. S3 et S4 les ont rejoints en deuxième semaine. Deux semaines ne suffisent pas à établir une tendance durable.'
  },
  evidence:'Transferts par compte', definition:'Du 2 au 8 (sem. 1) et du 9 au 15 (sem. 2) novembre 2026, en UTC. Un compte est actif dès son premier transfert terminé. Chaque transfert compte une fois. Les connexions et brouillons sont exclus. La rétention porte sur les comptes actifs en première semaine.',
  seat:'Compte', week1:'Sem. 1', week2:'Sem. 2', change:'Activité',
  next:'Suivi du client', owner:'Pilote · Responsable de la réussite client',
  northAsk:'Le 16 novembre, demander au responsable du Nord si N2, N3 et N4 ont eu des tickets à transférer pendant leur service. Si oui, observer un transfert avec eux et vérifier leurs accès avant de proposer une formation.',
  southAsk:'Le 16 novembre, demander à S3 et S4 ce qui les a aidés à effectuer un transfert. Vérifier le planning de la semaine suivante avec la direction du Sud avant de fixer les attentes.',
  northGoal:'Bilan du 23 novembre · Vérifier si au moins 3 comptes sur 4 ont été actifs au Nord du 16 au 22 novembre en UTC.',
  southGoal:'Bilan du 23 novembre · Vérifier si les 4 comptes du Sud sont restés actifs du 16 au 22 novembre en UTC.',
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
const scopes = ['All',...teams]
const simulated = new Set()
let members, scope = 'All', failed = false

function render(){
  const french = location.hash === '#fr', t = french ? fr : en
  const lang = french ? 'fr' : 'en'
  document.documentElement.lang = lang
  document.title = t.title+' · Ben Abrahami'
  document.querySelector('.brand').href = french ? '../fr.html#work' : '../#work'
  el('pilot').href = french ? '../pilot/#fr' : '../pilot/'
  el('pilot').textContent = french ? 'Évaluer un essai avant le déploiement ↗' : 'Review a pre-launch pilot ↗'
  el('queue').href = french ? '../queue/#fr' : '../queue/'
  Object.assign(el('language'), french ? {lang:'en',textContent:'English',href:'#en'} : {lang:'fr',textContent:'Français',href:'#fr'})
  for(const key of ['label','title','intro','guide','queue','error']) el(key).textContent=t[key]
  el('error').hidden = !failed
  if(!members || failed) return
  el('dashboard').hidden = false
  for(const key of [...scopes,'evidence','definition','seat','week1','week2','change','next','owner','download','hint']) el(key).textContent=t[key]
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
  el('summary').replaceChildren(stats,node('p',t.finding[scope]))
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
    const update = () => {
      const {count,met,checkIn} = followUp(members,team,simulated)
      result.replaceChildren(node('strong',t[team]+' · '+count+' / 4 · '+(met ? t.yes : t.no)),
        node('span',checkIn.length ? t.check+checkIn.join(', ')+'.' : t.allActive))
    }
    for(const {id} of members.filter(m => m.team === team)){
      const label = node('label'), input = node('input')
      input.type = 'checkbox'
      input.checked = simulated.has(id)
      input.onchange = () => {
        if(input.checked) simulated.add(id)
        else simulated.delete(id)
        update()
      }
      label.append(input,id)
      block.querySelector('.checks').append(label)
    }
    update()
    return block
  }))
  el('download').onclick = () => {
    const lines = [t.label+' · '+t[scope],t.definition,'',
      ...Object.entries(metrics).map(([key,value]) => t[key]+'  '+value),
      t.finding[scope],'',[t.seat,t.week1,t.week2,t.change].join('\t'),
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
