import {ledger} from './ledger.mjs'

const en={
  label:'Work Hours · Practice with fictional shifts',title:'Two shifts. Why is the total missing?',
  intro:'You worked two hours at Market and four at Café. Market’s hourly rate was saved as “1,000”. Should the app guess what that means?',
  shifts:'Your saved shifts',job:'Job',hours:'Hours',amount:'Pay',estimate:'Estimated pay',unknown:'On hold',review:'Check rate',
  why:'Both shifts are here. Showing only the Café pay as your total would leave out two hours of work.',
  fixed:'Two shifts, six hours. Market adds $51 to the $80 from Café. No hours were added or removed.',
  fix:'Correct the rate',manager:'The manager confirms $25.50 per hour at Market. Replace the unclear number below. Leave both shifts as they are.',
  prompt:'Market hourly rate in US dollars',apply:'Check the rate',reset:'Start over',
  long:'The full entry has more than 18 characters. Check the original amount before typing the confirmed rate. The estimate is on hold.',
  example:'How could a wrong rate pass the check?',
  cause:'A spreadsheet can add zeros in front of a number. In an earlier version of this exercise, the field stopped at 18 characters. Pasting 000000000000025.509 cut off the final 9, so the app accepted 25.50. Try the same entry now. Both shifts should stay visible and the total should stay on hold.',
  sample:'Test the long entry',
  hiddenExample:'Why did a correct-looking rate fail?',
  hiddenHint:'A copied amount can include an invisible character. Try the sample below. It looks like 25.50, but the Mac app rejects it. Select the entire amount and type it again to clear the hidden character.',
  hiddenSample:'Try a copied rate',
  invisible:'The entry contains an invisible character. Select the entire amount, type 25.50 and check again.',
  format:'Use a positive amount with up to two decimal places. Try 25.50 or 25,50.',
  mismatch:'That amount differs from the confirmed $25.50. Both shifts are unchanged.',
  verified:'Correct. Both original shifts are included in the $131 estimate.',
  scope:'Browser exercise based on the Mac practice ledger. Only the confirmed rate unlocks this example. It uses straight time before deductions. Nothing is saved or sent.',
  practice:'Compare with the Mac app ↗',tests:'Rate repair tests ↗',recovery:'Unreadable file tests ↗'
}
const fr={
  label:'Work Hours · Exercice fictif',title:'Deux services. Où est le total ?',
  intro:'Vous avez travaillé deux heures chez Market et quatre chez Café. Le taux horaire de Market indique « 1,000 ». L’appli devrait-elle deviner le montant ?',
  shifts:'Services enregistrés',job:'Emploi',hours:'Heures',amount:'Montant',estimate:'Salaire estimé',unknown:'En attente',review:'À vérifier',
  why:'Les deux services sont là. Si on affichait uniquement le salaire de Café comme total, il manquerait deux heures de travail.',
  fixed:'Deux services, six heures. Les 51 $ de Market s’ajoutent aux 80 $ de Café. Aucune heure ajoutée ni supprimée.',
  fix:'Corriger le taux',manager:'Le responsable confirme un taux horaire de 25,50 $ chez Market. Remplacez le montant ambigu sans modifier les heures.',
  prompt:'Taux horaire de Market en dollars américains',apply:'Vérifier le taux',reset:'Recommencer',
  long:'La saisie dépasse 18 caractères. Vérifiez le montant d’origine avant de saisir le taux confirmé. Le total reste en attente.',
  example:'Comment un taux incorrect a-t-il pu passer le contrôle ?',
  cause:'Un tableur peut ajouter des zéros devant un nombre. Dans une ancienne version de cet exercice, le champ s’arrêtait à 18 caractères. En collant 000000000000025,509, on perdait le dernier 9. L’application acceptait alors 25,50. Refaites le test. Les deux services doivent rester visibles et le total doit rester en attente.',
  sample:'Tester la saisie trop longue',
  hiddenExample:'Pourquoi ce taux semble-t-il correct malgré l’erreur ?',
  hiddenHint:'Un montant copié peut contenir un caractère invisible. Essayez cet exemple. Le montant affiché est 25,50 mais la version Mac le refuse. Sélectionnez le montant entier et retapez-le pour supprimer ce caractère.',
  hiddenSample:'Essayer un taux copié',
  invisible:'La saisie contient un caractère invisible. Sélectionnez le montant entier, tapez 25,50 et vérifiez à nouveau.',
  format:'Entrez un montant positif avec au maximum deux décimales. Essayez 25,50 ou 25.50.',
  mismatch:'Ce montant ne correspond pas au taux confirmé de 25,50 $. Les deux services restent intacts.',
  verified:'Exact. Les deux services sont compris dans le total estimé de 131 $.',
  scope:'Exercice inspiré de la version Mac. Seul le taux confirmé permet d’afficher le total. Calcul au taux normal avant retenues. Rien n’est enregistré ni envoyé.',
  practice:'Comparer avec la version Mac ↗',tests:'Tests de correction du taux ↗',recovery:'Tests de fichier illisible ↗'
}
const el=id=>document.getElementById(id)
let checked=false
function render(){
  const french=location.hash==='#fr',t=french?fr:en
  document.documentElement.lang=french?'fr':'en'
  document.title=t.title+' · Work Hours'
  document.querySelector('.brand').href=french?'../fr.html#examples':'../#examples'
  Object.assign(el('language'),french?{lang:'en',href:'#en',textContent:'English'}:{lang:'fr',href:'#fr',textContent:'Français'})
  for(const id of Object.keys(t))if(el(id))el(id).textContent=t[id]
  const money=cents=>new Intl.NumberFormat(french?'fr-CA':'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol'}).format(cents/100)
  const {rows,status,total}=ledger(checked?el('rate').value:'1,000')
  const body=document.querySelector('tbody')
  body.replaceChildren()
  for(const row of rows){
    const tr=body.insertRow()
    const heading=document.createElement('th')
    heading.scope='row'
    heading.textContent=row.job
    tr.append(heading)
    tr.insertCell().textContent=row.hours
    tr.insertCell().textContent=row.amount===null?t.review:money(row.amount)
  }
  el('total').textContent=total===null?t.unknown:money(total)
  el('why').textContent=total===null?t.why:t.fixed
  el('feedback').textContent=checked?t[status]:''
  el('rate').setAttribute('aria-invalid',String(checked&&total===null))
}
document.querySelector('form').onsubmit=event=>{event.preventDefault();checked=true;render()}
function demonstrate(value){
  const rate=el('rate')
  rate.value=value
  checked=true
  render()
  rate.focus()
  rate.setSelectionRange(rate.value.length,rate.value.length)
  el('feedback').scrollIntoView({block:'nearest'})
}
el('sample').onclick=()=>demonstrate((location.hash==='#fr'?'25,509':'25.509').padStart(19,'0'))
el('hiddenSample').onclick=()=>demonstrate('\ufeff'+(location.hash==='#fr'?'25,50':'25.50'))
el('rate').oninput=()=>{if(checked){checked=false;render()}}
el('reset').onclick=()=>{checked=false;el('rate').value='1,000';render();el('rate').select()}
window.addEventListener('hashchange',render)
render()
