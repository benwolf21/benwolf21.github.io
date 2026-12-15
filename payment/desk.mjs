import cases from './cases.mjs'

const en={
  label:'Bakery Orders · Software testing',heading:'Why did Cancel mark an order paid?',
  intro:'Two baguettes cost $6. The cashier opens the payment menu by mistake. Choose Cancel to see what changed after the fix. Then try Cash.',
  picker:'Cashier’s menu language',Cancel:'Cancel',Cash:'Cash',before:'Before the fix',after:'After the fix',
  amount:'Balance on screen',start:'Waiting for a choice',none:'No payment request',method:'Recorded method',
  cancel:'The old app treated the word “Cancel” as a payment method. The fix leaves the $6 balance alone. No money changed hands.',
  cash:'Both versions request one $6 payment when the cashier chooses Cash. The fix still lets the cashier record an intentional payment.',
  counter:'What should the cashier do about an earlier order?',
  reply:'Keep the receipt and order number. Ask the shift lead to compare the receipt with the payment history before recording anything else. A “Paid” label alone cannot tell you whether the customer paid.',
  scope:'Fictional replay using captured requests from two versions of the web app. The balances show what would happen if each request succeeded. Each choice starts with the same $6 order. No payment is sent.',
  case:'Read the investigation ↗',fix:'Review the fix ↗',proof:'Reproduce the comparison ↗'
}
const fr={
  label:'Bakery Orders · Tests logiciels',heading:'Pourquoi « Annuler » a-t-il soldé la commande ?',
  intro:'Deux baguettes coûtent 6 $. La personne au comptoir ouvre le menu de paiement par erreur. Choisissez « Annuler » pour voir la correction, puis essayez « Espèces ».',
  picker:'Langue du menu de paiement',Cancel:'Annuler',Cash:'Espèces',before:'Avant la correction',after:'Après la correction',
  amount:'Solde à l’écran',start:'En attente de votre choix',none:'Aucune demande de paiement',method:'Mode enregistré',
  cancel:'L’ancienne version prenait le mot « Annuler » pour un mode de paiement. Après la correction, les 6 $ restent dus. Aucun argent n’a changé de mains.',
  cash:'Les deux versions demandent un paiement de 6 $ si vous choisissez « Espèces ». La correction permet toujours d’enregistrer un règlement volontaire.',
  counter:'Que faire pour une ancienne commande ?',
  reply:'Gardez le reçu et le numéro de commande. Avant toute nouvelle saisie, demandez au responsable de comparer le reçu à l’historique des paiements. La mention « Payé » ne suffit pas à confirmer un encaissement.',
  scope:'Simulation à partir des demandes observées dans deux versions de l’application web. Les soldes supposent que chaque demande aboutit. Chaque essai commence avec la même commande de 6 $. Aucun paiement n’est envoyé.',
  case:'Lire l’enquête ↗',fix:'Voir la correction ↗',proof:'Reproduire la comparaison ↗'
}
const get=id=>document.getElementById(id)
let choice=null
const menu=get('locale')
menu.value=location.hash==='#fr'?'fr':'en'
function node(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function render(){
  const french=location.hash==='#fr',t=french?fr:en
  document.documentElement.lang=french?'fr':'en'
  document.title=t.heading+' · Bakery Orders'
  document.querySelector('.brand').href=french?'../fr.html#work':'../#work'
  Object.assign(get('language'),french?{lang:'en',href:'#en',textContent:'English'}:{lang:'fr',href:'#fr',textContent:'Français'})
  for(const id of ['label','heading','intro','picker','counter','reply','scope','case','fix','proof'])get(id).textContent=t[id]
  const sample=cases.filter(row=>row.lang===menu.value)
  for(const key of ['Cancel','Cash']){
    const button=get(key)
    const label=sample.find(row=>row.choice===key).label
    const original=node('bdi',label)
    original.lang=menu.value
    button.replaceChildren(original)
    if(label!==t[key])button.append(' · '+t[key])
    button.setAttribute('aria-pressed',String(choice===key))
  }
  for(const [id,revision] of [['before','3792ae9'],['after','76430a8']]){
    const row=sample.find(row=>row.revision===revision&&row.choice===choice)
    const panel=get(id)
    const detail=node('p',row?t.none:t.start)
    if(row?.method){
      const value=node('bdi',row.method)
      value.lang=row.method==='Cash'?'en':menu.value
      detail.replaceChildren(t.method+' · ',value)
    }
    const due=row?.method?0:6
    panel.classList.toggle('error',Boolean(choice==='Cancel'&&row?.method))
    panel.replaceChildren(node('h2',t[id]),node('p',t.amount),node('b',french?due+' $':'$'+due),detail)
  }
  get('reason').textContent=choice?t[choice.toLowerCase()]:''
}
for(const key of ['Cancel','Cash'])get(key).onclick=()=>{choice=key;render()}
menu.onchange=render
window.addEventListener('hashchange',render)
render()
