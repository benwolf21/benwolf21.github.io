import {accounts,original,inspect,reviewCSV} from './reconcile.mjs'
const en={
  label:'Implementation · Fictional data',title:'Which ticket went missing?',
  intro:'A service team is moving three tickets to a new system. Each ticket should reach one contact. Compare the export with the customer’s confirmed directory, then correct the account numbers.',
  heading:'Import preview',ticket:'Ticket / account',contact:'Recipient',check:'Check',
  edit:'Account for each contact',reference:'The customer confirmed North → 001, East → 002 and West → 003.',
  names:['North','East','West'],reset:'Restore original file',none:'None',
  multiple:'Multiple',missing:'Missing',verified:'Verified',wrong:'Wrong contact',
  summary:n=>'3 tickets in → '+n+' rows out',
  hold:['Hold the import','At least one ticket has several recipients and another has none. Check which contact has the wrong account.'],
  review:['Check the recipients','Every ticket has one match, but the directory disagrees. A count check alone would let the error through.'],
  ready:['Ready for a test import','All three recipients match the directory. Import a test batch and verify the assignments before notifying customers.'],
  save:'Download review (.csv)',hint:'One row per ticket. Import account IDs as text to keep leading zeros. The file uses the same contact IDs and findings as the SQL check.',
  guide:'Run the CSV check in Convert Flower ↗',sql:'Check the recipients with SQL ↗'
}
const fr={
  label:'Mise en service · Données fictives',title:'Quel ticket a disparu ?',
  intro:'Une équipe transfère trois tickets vers un nouveau système. Chaque ticket doit parvenir à un seul contact. Comparez l’export avec le répertoire validé par le client, puis corrigez les numéros de compte.',
  heading:'Aperçu de l’import',ticket:'Ticket / compte',contact:'Destinataire',check:'Contrôle',
  edit:'Compte de chaque contact',reference:'Le client confirme les affectations suivantes. Nord → 001, Est → 002 et Ouest → 003.',
  names:['Nord','Est','Ouest'],reset:'Rétablir les données initiales',none:'Aucun',
  multiple:'Plusieurs',missing:'Absent',verified:'Vérifié',wrong:'Mauvais contact',
  summary:n=>'3 tickets reçus → '+n+' lignes exportées',
  hold:['Suspendre l’import','Au moins un ticket a plusieurs destinataires et un autre n’en a aucun. Vérifiez le numéro de compte de chaque contact.'],
  review:['Vérifier les destinataires','Chaque ticket a un seul destinataire, mais les affectations diffèrent du répertoire. Le nombre de lignes ne suffit pas.'],
  ready:['Lancer un essai','Les trois destinataires correspondent au répertoire. Importez un lot de test et vérifiez les affectations avant de prévenir les clients.'],
  save:'Télécharger le bilan (.csv)',hint:'Une ligne par ticket. Importez les comptes au format texte pour conserver les zéros initiaux. Les identifiants et les codes de contrôle sont ceux de la requête SQL.',
  guide:'Vérifier un fichier CSV avec Convert Flower ↗',sql:'Vérifier les destinataires en SQL ↗'
}
const el=id=>document.getElementById(id)
let assignments=[...original]
function render(){
  const french=location.hash==='#fr',t=french?fr:en
  document.documentElement.lang=french?'fr':'en'
  document.title=t.title+' · Ben Abrahami'
  document.querySelector('.brand').href=french?'../fr.html#work':'../#work'
  Object.assign(el('language'),french?{lang:'en',textContent:'English',href:'#en'}:{lang:'fr',textContent:'Français',href:'#fr'})
  for(const key of ['label','title','intro','heading','ticket','contact','check','edit','reference','reset','save','hint','guide','sql'])el(key).textContent=t[key]
  function update(){
    const {rows,decision,output}=inspect(assignments)
    const body=document.querySelector('tbody')
    body.replaceChildren()
    rows.forEach(({account,contacts,state},i)=>{
      const row=body.insertRow()
      const heading=document.createElement('th')
      heading.scope='row'
      heading.textContent='ABC'[i]+' / '+account
      row.append(heading)
      row.insertCell().textContent=contacts.map(j=>t.names[j]).join(', ')||t.none
      const cell=row.insertCell()
      cell.textContent=t[state]
      if(state!=='verified')cell.className='flag'
    })
    el('summary').textContent=t.summary(output)
    el('status').classList.toggle('ok',decision==='ready')
    el('decision').textContent=t[decision][0]
    el('reason').textContent=t[decision][1]
  }
  el('checks').replaceChildren(...t.names.map((name,i)=>{
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=name
    accounts.forEach(id=>select.add(new Option(id,id)))
    select.value=assignments[i]
    select.onchange=()=>{assignments[i]=select.value;update()}
    label.append(select)
    return label
  }))
  update()
}
el('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([reviewCSV(assignments)],{type:'text/csv;charset=utf-8'}))
  link.download='ticket-review.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
el('reset').onclick=()=>{assignments=[...original];render()}
window.addEventListener('hashchange',render)
render()
