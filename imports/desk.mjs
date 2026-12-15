import {blank,stagedIDs,original,inspect,reviewCSV,ticketsCSV,stagedCSV} from './reconcile.mjs'
const en={
  blankTitle:'Can two blank account numbers match?',
  blankIntro:'Ticket A and the North contact both have two spaces where their account numbers should be. An earlier check treated those spaces as a match. Correct one file at a time and see when it’s safe to try the import.',
  swapTitle:'Did the right people get their tickets?',
  swapIntro:'Three tickets went in. Three rows came out. East and West traded account numbers, so two tickets would go to the wrong people. Use the approved list to fix both contacts.',
  label:'Implementation · Fictional data',title:'Which ticket went missing?',
  intro:'A service team is moving three tickets to a new system. Each ticket should reach one contact. Compare the export with the customer’s confirmed directory, then correct the account numbers.',
  heading:'Import preview',ticket:'Ticket / account',contact:'Recipient',check:'Check',
  edit:'Account for each contact',reference:'The customer confirmed North → 001, East → 002 and West → 003.',
  spaces:'What if ticket A and North both have two spaces instead of an account number? Try fixing just one file first.',
  erase:'Try two blank accounts',blank:'No ID',empty:'Blank (2 spaces)',
  restore:'Restore 001 on ticket A',
  source:'Ticket A has no account number. Two spaces cannot identify a customer. The approved record confirms 001 for ticket A. Restore it and check North’s number.',
  noContact:names=>'Missing account number for '+names+'. Choose the confirmed number for each contact, then check the other rows.',
  strip:'Try a spreadsheet error',
  sheet:'Start with the approved list and let a spreadsheet turn 001 into 1. Can you restore the missing match?',
  lost:items=>'No exact account match for '+items+'. A spreadsheet may have removed the zeros. Check the approved list before changing any ID.',
  names:['North','East','West'],reset:'Restore original file',none:'None',
  multiple:'Multiple',missing:'Missing',verified:'Verified',wrong:'Wrong contact',
  summary:n=>'3 tickets in → '+n+(n===1?' row out':' rows out'),
  hold:['Hold the import','At least one ticket has several recipients and another has none. Check which contact has the wrong account.'],
  review:['Check the recipients','Every ticket has one match, but the directory disagrees. A count check alone would let the error through.'],
  ready:['Ready for a test import','All three recipients match the directory. Import a test batch and verify the assignments before notifying customers.'],
  save:'Download review (.csv)',hint:'One row per ticket. Import account IDs as text to keep leading zeros. The file uses the same contact IDs and findings as the SQL check.',
  reproduce:'Reproduce with Convert Flower',
  instructions:'Save both files in one folder under the exact names shown. Keep account IDs as text so 001 stays 001. The contact IDs stay in English in every file.',
  tickets:'Download tickets.csv',contacts:'Download contacts.csv',
  run:'Install Convert Flower from the current GitHub checkout. Run this command in a local terminal from the folder containing both files.',
  prediction:'Expected for these assignments',
  outcomes:'completed (0) means all recipients match. review (1) flags a missing, duplicate or incorrect match. For problem (1), check the file names and column headers.',
  repeat:'Choose “Restore original file” above to replay the initial error. After each change, download both files again. The blank account exercise also changes tickets.csv.',
  guide:'Run the CSV check in Convert Flower ↗',sql:'Check the recipients with SQL ↗'
}
const fr={
  blankTitle:'Deux comptes vides correspondent-ils ?',
  blankIntro:'Le numéro de compte du ticket A et celui du contact Nord contiennent chacun deux espaces. Un ancien contrôle y voyait une correspondance. Corrigez un fichier à la fois pour voir quand vous pouvez tester l’import.',
  swapTitle:'Les tickets arrivent-ils au bon endroit ?',
  swapIntro:'Trois tickets donnent trois lignes. Les numéros de compte de l’Est et de l’Ouest ont été inversés. Deux tickets iraient au mauvais destinataire. Corrigez les deux contacts à l’aide du répertoire validé.',
  label:'Mise en service · Données fictives',title:'Quel ticket a disparu ?',
  intro:'Une équipe transfère trois tickets vers un nouveau système. Chaque ticket doit parvenir à un seul contact. Comparez l’export avec le répertoire validé par le client, puis corrigez les numéros de compte.',
  heading:'Aperçu de l’import',ticket:'Ticket / compte',contact:'Destinataire',check:'Contrôle',
  edit:'Compte de chaque contact',reference:'Le client confirme les affectations suivantes. Nord → 001, Est → 002 et Ouest → 003.',
  spaces:'Et si le ticket A et le contact Nord avaient chacun deux espaces au lieu d’un numéro de compte ? Essayez de corriger un seul fichier pour commencer.',
  erase:'Simuler deux comptes vides',blank:'Sans nº',empty:'Vide (2 espaces)',
  restore:'Rétablir 001 sur le ticket A',
  source:'Le ticket A n’a pas de numéro de compte. Deux espaces ne permettent pas d’identifier un client. Le client a confirmé le nº 001 pour ce ticket. Rétablissez-le et vérifiez le numéro du Nord.',
  noContact:names=>'Numéro de compte manquant pour '+names+'. Sélectionnez le numéro confirmé pour chaque contact et vérifiez les autres lignes.',
  strip:'Simuler une erreur de tableur',
  sheet:'Partez de la liste approuvée et laissez le tableur transformer 001 en 1. Pouvez-vous rétablir la correspondance ?',
  lost:items=>'Aucun compte ne correspond exactement à ces données ('+items+'). Le tableur a peut-être supprimé les zéros. Consultez la liste approuvée avant toute correction.',
  names:['Nord','Est','Ouest'],reset:'Rétablir les données initiales',none:'Aucun',
  multiple:'Plusieurs',missing:'Absent',verified:'Vérifié',wrong:'Mauvais contact',
  summary:n=>'3 tickets reçus → '+n+(n<2?' ligne exportée':' lignes exportées'),
  hold:['Suspendre l’import','Au moins un ticket a plusieurs destinataires et un autre n’en a aucun. Vérifiez le numéro de compte de chaque contact.'],
  review:['Vérifier les destinataires','Chaque ticket a un seul destinataire, mais les affectations diffèrent du répertoire. Le nombre de lignes ne suffit pas.'],
  ready:['Lancer un essai','Les trois destinataires correspondent au répertoire. Importez un lot de test et vérifiez les affectations avant de prévenir les clients.'],
  save:'Télécharger le bilan (.csv)',hint:'Une ligne par ticket. Importez les comptes au format texte pour conserver les zéros initiaux. Les identifiants et les codes de contrôle sont ceux de la requête SQL.',
  reproduce:'Reproduire le contrôle avec Convert Flower',
  instructions:'Enregistrez les deux fichiers dans le même dossier sous les noms indiqués. Gardez les comptes au format texte pour conserver les zéros de 001. Les identifiants des contacts restent en anglais dans tous les fichiers.',
  tickets:'Télécharger tickets.csv',contacts:'Télécharger contacts.csv',
  run:'Installez Convert Flower à partir du code actuel sur GitHub. Dans un terminal local, exécutez cette commande depuis le dossier des deux fichiers.',
  prediction:'Résultat attendu pour ces affectations',
  outcomes:'completed (0) indique que tous les destinataires sont corrects. review (1) signale une correspondance absente, multiple ou incorrecte. Si vous obtenez problem (1), vérifiez les noms de fichiers et les en-têtes.',
  repeat:'Pour reproduire l’erreur de départ, choisissez « Rétablir les données initiales » ci-dessus. Après chaque modification, téléchargez les deux fichiers à nouveau. L’exercice sur les comptes vides modifie aussi tickets.csv.',
  guide:'Vérifier un fichier CSV avec Convert Flower ↗',sql:'Vérifier les destinataires en SQL ↗'
}
const el=id=>document.getElementById(id)
const requested=new URLSearchParams(location.search).get('case')
const initial=['blank','swap'].includes(requested)?requested:'original'
let assignments, missingID, exercise
function start(name){
  exercise=name
  missingID=name==='blank'
  if(missingID) assignments=[blank,'002','003']
  else if(name==='swap') assignments=['001','003','002']
  else if(name==='short') assignments=['1','002','003']
  else assignments=[...original]
  render()
}
function render(){
  const french=location.hash==='#fr',t=french?fr:en
  document.documentElement.lang=french?'fr':'en'

  document.querySelector('.brand').href=french?'../fr.html#examples':'../#examples'
  Object.assign(el('language'),french?{lang:'en',textContent:'English',href:'#en'}:{lang:'fr',textContent:'Français',href:'#fr'})
  for(const key of ['label','title','intro','heading','ticket','contact','check','edit','reference','restore','spaces','erase','strip','sheet','reset','save','hint','guide','sql','reproduce','instructions','tickets','contacts','run','outcomes','repeat'])el(key).textContent=t[key]
  if(exercise==='blank'||exercise==='swap'){
    el('title').textContent=t[exercise+'Title']
    el('intro').textContent=t[exercise+'Intro']
  }
  document.title=el('title').textContent+' · Ben Abrahami'
  function update(){
    el('restore').hidden=!missingID
    const {rows,decision,output,unmatched}=inspect(assignments,missingID)
    const body=document.querySelector('tbody')
    body.replaceChildren()
    rows.forEach(({account,contacts,state},i)=>{
      const row=body.insertRow()
      const heading=document.createElement('th')
      heading.scope='row'
      heading.textContent='ABC'[i]+' / '+(account.trim()||'—')
      row.append(heading)
      row.insertCell().textContent=contacts.map(j=>t.names[j]).join(', ')||t.none
      const cell=row.insertCell()
      cell.textContent=t[state]
      if(state!=='verified')cell.className='flag'
    })
    el('summary').textContent=t.summary(output)
    el('expected').textContent=t.prediction+' · '+(decision==='ready'?'completed (0)':'review (1)')
    el('status').classList.toggle('ok',decision==='ready')
    el('decision').textContent=t[decision][0]
    const blanks=unmatched.filter(i=>assignments[i]===blank)
    el('reason').textContent=missingID ? t.source
      : blanks.length ? t.noContact(blanks.map(i=>t.names[i]).join(', '))
      : unmatched.length
      ? t.lost(unmatched.map(i=>t.names[i]+' → '+assignments[i]).join(', '))
      : t[decision][1]
  }
  el('checks').replaceChildren(...t.names.map((name,i)=>{
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=name
    stagedIDs.forEach(id=>select.add(new Option(id===blank?t.empty:id,id)))
    select.value=assignments[i]
    select.onchange=()=>{assignments[i]=select.value;update()}
    label.append(select)
    return label
  }))
  update()
}
function download(filename,csv){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  link.download=filename
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
el('save').onclick=()=>download('ticket-review.csv',reviewCSV(assignments,missingID))
el('tickets').onclick=()=>download('tickets.csv',ticketsCSV(missingID))
el('contacts').onclick=()=>download('contacts.csv',stagedCSV(assignments))
el('erase').onclick=()=>{
  start('blank')
  el('decision').focus()
}
el('restore').onclick=()=>{
  missingID=false
  render()
  el('decision').focus()
}
el('strip').onclick=()=>{
  start('short')
  el('decision').focus()
}
el('reset').onclick=()=>start(initial)
window.addEventListener('hashchange',render)
start(initial)
