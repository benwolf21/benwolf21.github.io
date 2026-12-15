import {initial, replay} from './replay.mjs'

const en = {
  label:'Software QA · Simulated API incident', title:'All three requests succeeded. What went missing?',
  intro:'Export all five tickets open at the start, two per page. Change which ticket closes after page 1 and compare the live queue with a copy frozen at the start.',
  when:'Close after page 1', none:'No ticket', page:'Page', live:'Live queue', frozen:'Frozen copy',
  first:'Both readers get 41 and 42. The next request skips the first two positions, regardless of which tickets occupy them.',
  stable:'No ticket closes. Both readers skip the same positions and return the same IDs.',
  shifted:id=>'Ticket '+id+' closes. Ticket 43 moves into position 2, so the live reader skips it on page 2. Ticket 43 is still open.',
  removed:id=>'Ticket '+id+' closes before it is read. The live queue no longer includes it, but it belongs in the export because it was open at the start.',
  end:'The live reader gets an empty page. The frozen copy still has ticket 45. Both readers stop when a page has fewer than two tickets.',
  source:'IDs in order', total:'Full export', missing:'Missing', complete:'All five included',
  key:'Crossed out = skipped by offset. Gold = returned on this page. The full export combines all three pages.',
  handoff:'Original incident · Customer reply and release check',
  customer:'Customer reply', reply:'Your export missed ticket 43 when ticket 41 closed. Ticket 43 is still open. Please use the queue for follow-up and hold the export. I’ll compare a fresh export against the starting list before confirming it’s safe to use.',
  engineering:'Release check', acceptance:'Save the starting IDs. Close ticket 41 after the first request. Require exactly 41, 42, 43, 44 and 45 in order, once each. Repeat with no closure. A frozen export records the starting state, so check current status before replying.',
  guide:'Run the HTTP and SQL checks ↗', queue:'Try support triage →'
}
const fr = {
  label:'Assurance qualité · Incident API simulé', title:'Trois requêtes réussies. Que manque-t-il ?',
  intro:'Exportez les cinq tickets ouverts au départ, deux par page. Choisissez le ticket à fermer après la première page. Comparez la file en temps réel à une copie figée au départ.',
  when:'Fermer après la page 1', none:'Aucun ticket', page:'Page', live:'File en temps réel', frozen:'Copie figée',
  first:'Les deux requêtes renvoient les tickets 41 et 42. La requête suivante saute les deux premières positions, quels que soient les tickets qui les occupent.',
  stable:'Aucun ticket ne se ferme. Les deux méthodes sautent les mêmes positions et renvoient les mêmes identifiants.',
  shifted:id=>'Le ticket '+id+' se ferme. Le ticket 43 passe en deuxième position. La requête sur la file en temps réel le saute à la page 2, alors qu’il est toujours ouvert.',
  removed:id=>'Le ticket '+id+' se ferme avant sa lecture. Il disparaît de la file en temps réel, mais il doit figurer dans l’export puisqu’il était ouvert au départ.',
  end:'La file en temps réel renvoie une page vide. La copie figée contient encore le ticket 45. La lecture s’arrête dès qu’une page contient moins de deux tickets.',
  source:'Identifiants dans l’ordre', total:'Export complet', missing:'Ticket absent', complete:'Cinq tickets sur cinq',
  key:'Biffé = position sautée. Doré = ticket renvoyé sur cette page. L’export complet regroupe les trois pages.',
  handoff:'Incident initial · Réponse au client et vérification',
  customer:'Réponse au client', reply:'Votre export a omis le ticket 43 à la fermeture du ticket 41. Le ticket 43 est toujours ouvert. Pour le suivi, utilisez la file et mettez l’export de côté. Je comparerai un nouvel export à la liste initiale avant de vous confirmer que vous pouvez l’utiliser.',
  engineering:'Avant la mise en production', acceptance:'Conserver les identifiants initiaux. Fermer le ticket 41 après la première requête. Vérifier que les tickets 41, 42, 43, 44 et 45 apparaissent dans cet ordre, une seule fois chacun. Répéter sans fermer de ticket. L’export figé reflète l’état initial. Vérifier l’état actuel avant de répondre.',
  guide:'Exécuter les contrôles HTTP et SQL ↗', queue:'Trier les tickets →'
}
const el = id => document.getElementById(id)
const buttons = [...el('pages').children]
let page = 1
const node = (tag, text, style) => {
  const item = document.createElement(tag)
  if (text !== undefined) item.textContent = text
  if (style) item.className = style
  return item
}

function panel(t, closed, snapshot) {
  const {pages, exported, missing} = replay(closed, snapshot)
  const {source, offset, ids, status, url} = pages[page]
  const card = node('article')
  const row = node('div', undefined, 'row')
  source.forEach((id, i) => row.append(node('span', id, i < offset ? 'past' : ids.includes(id) ? 'hit' : '')))
  const summary = node('div', t.total+'  ['+exported.join(', ')+']', 'result')
  summary.append(node('b', missing.length ? t.missing+' · '+missing.join(', ') : t.complete, missing.length ? 'bad' : ''))
  card.append(node('h2', snapshot ? t.frozen : t.live), node('code','GET '+url),
    node('div', t.source), row, node('code','HTTP '+status+' → ['+ids.join(', ')+']'), summary)
  return card
}

function render() {
  const french = location.hash === '#fr'
  const t = french ? fr : en
  const closed = Number(el('close').value) || null
  document.documentElement.lang = french ? 'fr' : 'en'
  document.title = t.title+' · Ben Abrahami'
  document.querySelector('.brand').href = french ? '../fr.html#work' : '../#work'
  el('queue').href = french ? '../queue/#fr' : '../queue/'
  Object.assign(el('language'), french ? {lang:'en', textContent:'English', href:'#en'} : {lang:'fr', textContent:'Français', href:'#fr'})
  for (const key of ['label','title','intro','when','key','handoff','customer','reply','engineering','acceptance','guide','queue']) el(key).textContent = t[key]
  el('close').lastElementChild.textContent = t.none
  el('pages').setAttribute('aria-label', t.page)
  buttons.forEach((button,i) => {
    button.textContent = t.page+' '+(i+1)
    button.setAttribute('aria-pressed', String(page === i))
  })
  const explanation = page === 0 ? t.first : !closed ? t.stable : page === 2 ? t.end : closed < 43 ? t.shifted(closed) : t.removed(closed)
  el('diagnosis').textContent = explanation
  el('comparison').replaceChildren(panel(t,closed,false),panel(t,closed,true))
}
initial.forEach(id => el('close').add(new Option('#'+id, id)))
el('close').add(new Option(en.none, ''))
el('close').onchange = () => { page = 1; render() }
buttons.forEach((button,i) => { button.onclick = () => { page = i; render() } })
window.addEventListener('hashchange', render)
render()
