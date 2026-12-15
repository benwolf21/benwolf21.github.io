import {expectedItems,incidents,verdict,route,caseHash} from './cases.mjs'

const en={
 label:'Bakery Orders / Support desk',titles:['Did the order go in twice?','Should we cancel one order?','Should we send the order again?','Did each team get the right item?','Which message will the baker see?'],
 intro:'Each basket contains five baguettes, a cake and a tart. Check the order numbers and what each kitchen team received. What would you tell the cashier?',
 ticket:'Counter report',decision:'Your next step',sent:'What appeared on screen',slips:'Kitchen tickets',order:'Order #',inspect:'Technical details',
 guide:'The token identifies a submission. A retry uses the same token. Here, 201 means the app created an order and 200 means it found the existing order.',reply:'Suggested reply',
 note:'Training simulation with fictional records. No orders are changed and no messages are sent. Cases 1, 2 and 5 follow API tests. Cases 3 and 4 simulate a missing ticket and a routing error.',
 sql:'Read the routing query ↗',api:'Run the API exercise ↗',
 questions:['“The tablet froze. I tapped again and the printer gave me three tickets. How many cakes do we need?”','“Two tablets sent the same basket. The totals match. Can I cancel the second order?”','“I tried twice. The bread and cake teams are working, but the tart team has no ticket. Should I submit again?”','“All seven items are on the tickets, but the cake team is asking for tart instructions. Can I confirm the order?”','“The customer changed the message. I typed the new words and tapped Submit again. Can the baker start writing?”'],
 requested:'Customer wants',printed:'Baker sees',
 fields:['Time','Token','HTTP','Order'],sections:['Bread','Cakes','Tarts'],absent:'missing',
 items:{baguettes:'baguettes',cake:'cake',tart:'tart'},
 options:{retry:'Confirm one complete order',review:'Ask the shift lead to check both orders',missing:'Report a missing kitchen ticket',routing:'Pause preparation and check which team got each ticket',
 edit:'Edit the saved order and check the message with the baker'},
 reason:{routing:'Order #624 has all seven items. Cakes received the tart and Tarts received the cake. The ticket counts alone look correct.',
 retry:'Both taps showed #318. Each team got its part of the same order. The cake team has just one cake to make.',
 review:'The tablets show two separate orders, #421 and #422. Ask the customer whether they wanted both before canceling either one.',
 missing:'Both taps showed #516. Six of seven items reached a station. Sending the basket again risks extra work.',
 edit:'The second tap found #725 again. It left the original message on the cake ticket. All seven items are there, but the words are wrong.'},
 replies:{routing:'Keep #624 open. Please hold the cake and tart while the lead checks both tickets against the order. Leave the bread ticket in place. Do not resubmit.',
 retry:'Please prepare one cake. The three tickets belong to the same order. Check #318 at each station before pickup.',
 review:'Please hold off on cancellation. Check both pickup slips with the shift lead and confirm whether the customer wanted two orders. Keep both numbers for the review.',
 missing:'Please keep #516 open. Ask the tart station to verify its queue with the lead before preparing anything extra. I’ll investigate the missing ticket and confirm when all seven items are covered.',
 edit:'Please pause the lettering. Open #725, edit the cake message to “Bonne fête, Léa !” and save. Ask the baker to read it back before writing.'},
 hint:['Three stations can print tickets for a single order. Compare the order numbers, then add the three quantities.',
 'Both baskets are complete, but the last column has two different numbers. Can the tickets tell you how many purchases the customer intended?',
 'The order number repeats. Check the station totals against the seven items in the basket before confirming.',
 'Compare the item name on each ticket with the station that received it.','The order number stayed the same. Compare the exact words the customer asked for with the cake ticket.'],
 verify:'Before closing',save:'Save case notes (.txt)',pilot:'Review a rollout with the shift lead →',
 closure:{
  routing:'Confirm one cake at Cakes and one tart at Tarts. Check that neither station still lists the other item and that Bread still has five baguettes.',
  retry:'Counter staff should confirm that each station sees #318 once, with five baguettes, one cake and one tart in total.',
  review:'The shift lead should record the customer’s decision for #421 and #422 and confirm the final quantities with each station.',
  missing:'Support should trace the tart ticket for #516. Close only after the tart team confirms one tart and the counter accounts for all seven items.',
 edit:'Check that both screens show “Bonne fête, Léa !” with both accents. If another tablet has an older version, refresh it. Confirm one order, one payment and one cake ticket.'},
 next:'Next case →',reset:'Start again',progress:'resolved',item:'Case'
}
const fr={
 label:'Bakery Orders / Assistance',titles:['La commande est-elle passée deux fois ?','Faut-il annuler une commande ?','Faut-il renvoyer la commande ?','Chaque équipe a-t-elle reçu le bon article ?','Quel message le pâtissier verra-t-il ?'],
 intro:'Chaque panier contient cinq baguettes, un gâteau et une tarte. Vérifiez les numéros de commande et les bons reçus en cuisine. Que dire à la personne au comptoir ?',
 ticket:'Appel du comptoir',decision:'Que faire ensuite ?',sent:'À l’écran',slips:'Bons de préparation',order:'Commande nº ',inspect:'Détails techniques',
 guide:'Le jeton identifie un envoi. Une nouvelle tentative réutilise le même jeton. Ici, le code 201 indique que la commande a été créée et le code 200 indique que la commande existait déjà.',reply:'Réponse proposée',
 note:'Exercice sur des données fictives. Aucune commande ne sera modifiée et aucun message ne sera envoyé. Les cas 1, 2 et 5 reprennent les tests de l’API. Les cas 3 et 4 simulent un bon manquant et une erreur de répartition.',
 sql:'Voir la requête SQL ↗',api:'Tester l’API ↗',
 questions:['« La tablette a bloqué. J’ai appuyé une deuxième fois et trois bons sont sortis. Combien de gâteaux faut-il préparer ? »','« Deux tablettes ont envoyé le même panier. Les montants sont identiques. Puis-je annuler la deuxième commande ? »','« J’ai essayé deux fois. Le pain et le gâteau sont en préparation, mais l’équipe des tartes n’a rien reçu. Je renvoie la commande ? »','« Les sept articles figurent sur les bons, mais le poste des gâteaux demande la recette de la tarte. Je confirme la commande ? »','« Le client a changé le message. J’ai saisi le nouveau texte et renvoyé la commande. Le pâtissier peut-il commencer à écrire ? »'],
 requested:'Texte demandé',printed:'Bon du pâtissier',
 fields:['Heure','Jeton','HTTP','Nº'],sections:['Pain','Gâteaux','Tartes'],absent:'bon absent',
 items:{baguettes:'baguettes',cake:'gâteau',tart:'tarte'},
 options:{retry:'Confirmer une seule commande complète',review:'Faire vérifier deux commandes par le responsable',missing:'Signaler une commande incomplète en cuisine',routing:'Suspendre la préparation et vérifier les affectations',
 edit:'Modifier la commande enregistrée et vérifier le texte avec le pâtissier'},
 reason:{routing:'Les sept articles de la commande nº 624 sont présents. Les postes des gâteaux et des tartes ont reçu chacun le bon de l’autre.',
 retry:'Le nº 318 s’est affiché les deux fois. Chaque équipe a reçu sa part de la même commande. Il y a un seul gâteau à préparer.',
 review:'Les tablettes affichent deux commandes distinctes, les nº 421 et 422. Avant toute annulation, demandez au client s’il voulait bien les deux.',
 missing:'Le nº 516 s’est affiché les deux fois. Seuls six articles sur sept figurent sur les bons. Un nouvel envoi risque de créer un doublon.',
 edit:'Le deuxième envoi a retrouvé la commande nº 725 sans changer le message. Les sept articles sont là, mais le texte du bon est incorrect.'},
 replies:{routing:'Gardez la commande nº 624 ouverte. Mettez le gâteau et la tarte en attente pendant que le responsable vérifie les deux bons. Laissez le bon du pain en place et ne renvoyez pas la commande.',
 retry:'Préparez un seul gâteau. Les trois bons concernent la même commande. Vérifiez le nº 318 à chaque poste avant le retrait.',
 review:'N’annulez rien pour le moment. Comparez les deux bons de retrait avec le responsable et vérifiez si le client souhaitait deux commandes. Gardez les deux numéros.',
 missing:'Gardez la commande nº 516 ouverte. Demandez à l’équipe des tartes de vérifier sa file avec le responsable avant toute préparation supplémentaire. Je vais rechercher le bon manquant et confirmer la prise en charge des sept articles.',
 edit:'Attendez avant d’écrire sur le gâteau. Ouvrez la commande nº 725, remplacez le message par « Bonne fête, Léa ! » et enregistrez. Demandez au pâtissier de relire le texte à voix haute.'},
 hint:['Trois postes peuvent imprimer des bons pour une seule commande. Comparez les numéros, puis additionnez les trois quantités.',
 'Les deux paniers sont complets, mais les numéros diffèrent. Les bons suffisent-ils pour savoir combien de commandes le client voulait passer ?',
 'Le numéro de commande est identique. Comparez les quantités des bons aux sept articles du panier avant de confirmer.',
 'Comparez le nom de chaque article au poste qui a reçu le bon.','Le numéro de commande est le même. Comparez mot pour mot le texte demandé et le bon du pâtissier.'],
 verify:'Avant de clôturer le dossier',save:'Télécharger la fiche (.txt)',pilot:'Évaluer un essai avec le responsable →',
 closure:{
  routing:'Vérifiez que chaque poste ne voit que son article, un gâteau ou une tarte, et que le poste du pain a toujours cinq baguettes.',
  retry:'Le comptoir doit vérifier que chaque poste voit une seule fois le nº 318, soit cinq baguettes, un gâteau et une tarte au total.',
  review:'Le responsable doit consigner la décision du client pour les commandes nº 421 et 422 et confirmer les quantités définitives avec chaque poste.',
  missing:'L’assistance doit retrouver la trace du bon de tarte de la commande nº 516. Clôturez le dossier quand le poste confirme une seule tarte et que le comptoir retrouve les sept articles.',
 edit:'Vérifiez que les deux écrans affichent « Bonne fête, Léa ! » avec les deux accents. Actualisez toute tablette qui affiche une ancienne version. Confirmez une seule commande, un seul paiement et un seul bon pour le gâteau.'},
 next:'Cas suivant →',reset:'Recommencer',progress:'cas résolus',item:'Cas'
}
const get=id=>document.getElementById(id)
const text=(id,value)=>get(id).textContent=value
let {index,lang}=route(location.hash)
const selections=new Map()
const solved=i=>selections.get(i)===verdict(incidents[i])
function restore(){
 const target=route(location.hash)
 if(target.index!==index)get('detail').open=false
 index=target.index
 lang=target.lang
 render()
}
function change(i,language=lang){
 const hash=caseHash(language,i)
 if(location.hash!==hash)history.pushState(null,'',hash)
 restore()
}
const cases=incidents.map((_,i)=>{
 const button=document.createElement('button')
 button.onclick=()=>change(i)
 get('cases').append(button)
 return button
})
const actions=Object.keys(en.options).map(key=>{
 const button=document.createElement('button')
 button.onclick=()=>{
   selections.set(index,key)
   render()
   get('feedback').scrollIntoView({block:'nearest'})
 }
 get('choices').append(button)
 return [key,button]
})
function render(){
 const french=lang==='fr'
 const t=french?fr:en
 document.documentElement.lang=french?'fr':'en'
 text('title',t.titles[index])
 document.title=t.item+' '+(index+1)+' · '+t.titles[index]+' · Bakery Orders'
 get('switch').lang=french?'en':'fr'
 text('switch',french?'English':'Français')
 for(const id of ['label','intro','ticket','decision','sent','slips','guide','inspect','reply','note','api','sql','verify','save','pilot'])text(id,t[id])
 document.querySelector('header a').href=french?'../fr.html#examples':'../#examples'
 get('pilot').href='../pilot/'+(french?'#fr':'')
 const incident=incidents[index]
 const sql=get('sql')
 sql.href=new URL(incident.items?'routing-diff.sql':'routing.sql',sql.href).href
 const selected=selections.get(index)
 const done=solved(index)
 const count=cases.filter((_,i)=>solved(i)).length
 text('progress',count+' / '+cases.length+' '+(french&&count===1?'cas résolu':t.progress))
 cases.forEach((button,i)=>{
  button.textContent=t.item+' '+(i+1)+(solved(i)?' ✓':'')
  button.setAttribute('aria-pressed',i===index)
 })
 text('question',t.questions[index])
 for(const [id,rows] of [['fields',[t.fields]],['requests',incident.requests]]){
   get(id).replaceChildren()
   for(const row of rows){
    const tr=get(id).insertRow()
    for(const value of row){
     const cell=document.createElement(id==='fields'?'th':'td')
     cell.textContent=value
     tr.append(cell)
    }
   }
 }
 const element=(tag,value)=>{
   const node=document.createElement(tag)
   node.textContent=value
   return node
 }
 get('attempts').replaceChildren(...incident.requests.map(([time,,,id])=>
   element('li',time+' · '+t.order+id)))
 get('orders').replaceChildren()
 for(const [id,counts] of Object.entries(incident.orders)){
   const items=incident.items?.[id]??expectedItems
   const slip=document.createElement('div')
   const list=document.createElement('ul')
   counts.forEach((n,i)=>{
     const quantity=n?n+' × '+t.items[items[i]]:t.absent
     list.append(element('li',t.sections[i]+' — '+quantity))
   })
   if(incident.inscription){
     const {requested,kitchen}=incident.inscription
     const comparison=element('div','')
     comparison.className='inscription'
     comparison.append(element('p',t.requested+' · '+requested),element('p',t.printed+' · '+kitchen))
     slip.append(comparison)
   }
   slip.append(element('strong',t.order+id),list)
   get('orders').append(slip)
 }
 actions.forEach(([key,button])=>{
   button.textContent=t.options[key]
   button.setAttribute('aria-pressed',key===selected)
 })
 get('feedback').classList.toggle('ok',done)
 text('feedback',done?t.reason[selected]:selected?t.hint[index]:'')
 get('handoff').hidden=!done
 text('message',done?t.replies[selected]:'')
 text('closure',done?t.closure[selected]:'')
 text('next',count===cases.length?t.reset:t.next)
}
get('next').onclick=()=>{
 let next=cases.findIndex((_,i)=>!solved(i))
 if(next<0){selections.clear();get('detail').open=false;next=0}
 change(next)
 cases[next].focus()
 get('cases').scrollIntoView({block:'start'})
}
get('save').onclick=()=>{
 if(!solved(index))return
 const t=lang==='fr'?fr:en
 const {requests}=incidents[index]
 const lines=[
  t.label+' · '+t.item+' '+(index+1),t.note,
  t.ticket,get('question').textContent,
  t.guide,'POST /api/orders',[t.fields,...requests].map(row=>row.join(' | ')).join('\n'),
  t.slips,...Array.from(get('orders').children,slip=>Array.from(slip.querySelectorAll('strong,li,.inscription p'),node=>node.textContent).join('\n')),
  t.options[selections.get(index)],get('feedback').textContent,
  t.reply,get('message').textContent,t.verify,get('closure').textContent,
  get('sql').href,get('api').href,
  'https://benwolf21.github.io/counter/'+caseHash(lang,index)
 ]
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'],{type:'text/plain;charset=utf-8'}))
 link.download='bakery-case-'+lang+'-'+(index+1)+'.txt'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
get('switch').onclick=()=>change(index,lang==='fr'?'en':'fr')
window.addEventListener('hashchange',restore)
render()
