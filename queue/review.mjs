// Fictional support events, UTC minutes since midnight. Order breaks same-minute ties.
const history=[
  ['T-41',520,'customer'],['T-41',521,'automatic'],['T-41',591,'internal'],['T-41',595,'customer'],
  ['T-42',525,'customer'],['T-42',540,'reply'],['T-42',540,'customer'],
  ['T-43',555,'customer'],['T-43',601,'reply'],
  ['T-44',560,'customer'],['T-44',560,'reply'],
  ['T-45',582,'customer']
]
export const clock=m=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')

export function replyState(minutes){
  if(minutes===null)return 'answered'
  if(minutes<0)return 'overdue'
  if(minutes===0)return 'due_now'
  return minutes<=15?'due_soon':'waiting'
}

export function snapshot(now,handled=new Set()){
  const tickets=new Map()
  for(const [id,time,kind] of history){
    if(time>now)continue
    if(!tickets.has(id))tickets.set(id,{id,events:[],since:null})
    const row=tickets.get(id)
    row.events.push({time,kind})
    if(kind==='reply')row.since=null
    if(kind==='customer')row.since??=time
  }
  const rows=[...tickets.values()]
  for(const row of rows){
    if(handled.has(row.id)&&row.since!==null){
      row.events.push({time:now,kind:'simulated'})
      row.since=null
    }
    row.left=row.since===null?null:row.since+60-now
    row.state=replyState(row.left)
  }
  return rows.sort((a,b)=>(a.left??Infinity)-(b.left??Infinity)||a.id.localeCompare(b.id))
}
