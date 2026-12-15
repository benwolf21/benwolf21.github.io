import cases from './cases.mjs'

const en={
  label:'Bakery Orders · Software testing',heading:'Why did Cancel mark an order paid?',
  intro:'Two baguettes cost $6. The cashier opens the payment menu by mistake. Choose Cancel to see what changed after the fix. Then try Cash.',
  picker:'Cashier’s menu language',Cancel:'Cancel',Cash:'Cash',before:'Before the fix',after:'After the fix',
  amount:'Balance on screen',start:'Waiting for a choice',none:'No payment request',method:'Method sent',
  cancel:['The old app sent “','” as a payment method. The fix sends no request and keeps the $6 balance.'],
  cash:['Choosing “','” sends one $6 request in both versions. The request uses the method Cash in every menu language.'],
  save:'Download the QA report (.txt)',hint:'Includes your selection, the steps to repeat it and results for all four menus.',
  selected:'Your selection',steps:'How to reproduce',expected:'Expected behavior',observed:'Captured requests',
  setup:'Open the payment menu on a fictional $6 order for two baguettes. Select the indicated button. Start with a fresh order for each test.',
  rule:'Cancel should send no request and leave $6 due. Cash should send one $6 request with method Cash.',
  payload:'One $6 request with method',languages:'All menu languages',build:'Web app revision',
  warning:'The old version could hide a balance when the cashier meant to cancel. The comparison covers the web order card only.',
  counter:'What should the cashier do about an earlier order?',
  reply:'Keep the receipt and order number. Ask the shift lead to compare the receipt with the payment history before recording anything else. A “Paid” label alone cannot tell you whether the customer paid.',
  scope:'Fictional replay using captured requests from two versions of the web app. The balances show what would happen if each request succeeded. Each choice starts with the same $6 order. No payment is sent.',
  case:'Read the investigation ↗',fix:'Review the fix ↗',proof:'Reproduce the comparison ↗'
}
const fr={
  label:'Bakery Orders · Tests logiciels',heading:'Pourquoi « Annuler » a-t-il soldé la commande ?',
  intro:'Deux baguettes coûtent 6 $. La personne au comptoir ouvre le menu de paiement par erreur. Choisissez « Annuler » pour voir la correction, puis essayez « Espèces ».',
  picker:'Langue du menu de paiement',Cancel:'Annuler',Cash:'Espèces',before:'Avant la correction',after:'Après la correction',
  amount:'Solde à l’écran',start:'En attente de votre choix',none:'Aucune demande de paiement',method:'Mode envoyé',
  cancel:['L’ancienne version envoyait « ',' » comme mode de paiement. Après la correction, aucune demande ne part et les 6 $ restent dus.'],
  cash:['Le bouton « ',' » déclenche une demande de 6 $ dans les deux versions. Le mode de paiement envoyé reste Cash dans les quatre langues.'],
  save:'Télécharger le rapport de test (.txt)',hint:'Le rapport reprend votre choix, les étapes du test et les résultats des quatre menus.',
  selected:'Votre choix',steps:'Comment reproduire le problème',expected:'Résultat attendu',observed:'Requêtes observées',
  setup:'Ouvrez le menu de paiement pour une commande fictive de deux baguettes à 6 $. Choisissez le bouton indiqué. Utilisez une nouvelle commande pour chaque test.',
  rule:'Annuler doit laisser 6 $ à payer sans envoyer de requête. Espèces doit envoyer une seule demande de 6 $ avec le mode Cash.',
  payload:'Une demande de 6 $ avec le mode',languages:'Toutes les langues du menu',build:'Version web',
  warning:'L’ancienne version pouvait masquer un solde quand la personne au comptoir voulait annuler. Ce test porte uniquement sur la fiche de commande de la version web.',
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
  for(const id of ['label','heading','intro','picker','counter','reply','scope','save','hint','case','fix','proof'])get(id).textContent=t[id]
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
  get('report').hidden=!choice
  if(choice){
    const [lead,end]=t[choice.toLowerCase()]
    const label=node('bdi',sample.find(row=>row.choice===choice).label)
    label.lang=menu.value
    get('reason').replaceChildren(lead,label,end)
  }
}

function report(t){
  const lines=[t.label,t.heading,t.warning,t.scope,'',t.steps,t.setup,
    t.selected+' · '+menu.selectedOptions[0].textContent+' · '+get(choice).textContent,
    '',t.expected,t.rule,'',t.observed,get('reason').textContent,'',t.languages]
  for(const option of menu.options){
    lines.push('',option.textContent+' ('+option.value+')')
    for(const key of ['Cancel','Cash']){
      const rows=cases.filter(row=>row.lang===option.value&&row.choice===key)
      lines.push(rows[0].label+' · '+key)
      for(const row of rows){
        lines.push('  '+(row.revision==='3792ae9'?t.before:t.after)+' · '+t.build+' '+row.revision+' — '+(row.method?t.payload+' '+row.method:t.none))
      }
    }
  }
  lines.push('',t.counter,t.reply,'',get('case').href,get('fix').href,get('proof').href)
  return lines.join('\n')+'\n'
}
get('save').onclick=()=>{
  if(!choice)return
  const lang=document.documentElement.lang
  const link=node('a','')
  link.download='payment-'+lang+'-'+menu.value+'-'+choice.toLowerCase()+'.txt'
  link.href=URL.createObjectURL(new Blob([report(lang==='fr'?fr:en)],{type:'text/plain;charset=utf-8'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
for(const key of ['Cancel','Cash'])get(key).onclick=()=>{choice=key;render()}
menu.onchange=render
window.addEventListener('hashchange',render)
render()
