// Both readers promise the same export: all tickets open when page one was read.
export const initial = Object.freeze([41, 42, 43, 44, 45])
const limit = 2

export function replay(closed = 41, snapshot = false) {
  if (closed !== null && !initial.includes(closed)) throw new RangeError('Unknown ticket')
  const pages = []
  const exported = []
  for (let offset = 0; ; offset += limit) {
    const source = snapshot || offset === 0 ? initial : initial.filter(id => id !== closed)
    const ids = source.slice(offset, offset + limit)
    const url = '/tickets?' + (snapshot ? 'snapshot=1&' : '') + 'offset=' + offset + '&limit=' + limit
    pages.push({url, offset, source, ids, status: 200})
    exported.push(...ids)
    if (ids.length < limit) break
  }
  const missing = initial.filter(id => !exported.includes(id))
  return {pages, exported, missing}
}

// The original export skipped #43. A receipt is evidence of arrival, not a reply.
export const situations=['waiting','late','wrong','owned','closed','saving','cross','repeat']

// The five approved requests all belong to South. Keep every copy visible.
export function audit(receipts){
  return initial.map(id=>{
    const teams=receipts.filter(([ticket])=>ticket===id).map(([,team])=>team).sort()
    const other=teams.filter(team=>team!=='South').length
    const count=teams.length
    const finding=count===0?'missing':count>1?(other?'duplicate and wrong team':'duplicate'):
      other?'wrong team':'received'
    return {id,teams,finding,other}
  })
}
export function recover(situation, attempts=0){
  if(!situations.includes(situation) || ![0,1,2].includes(attempts))throw new RangeError('Unknown recovery step')
  const receipts=replay(41).exported.map(id=>[id,'South'])
  if(situation==='late')receipts.push([43,'South'])
  if(situation==='wrong')receipts.push([43,'North'])
  if(situation==='cross')receipts.push([44,'North'])
  if(situation==='repeat')receipts.push([44,'South'])
  let result=null
  for(let n=0;n<attempts;n++){
    const receipt=receipts.find(([id])=>id===43)
    if(audit(receipts).some(row=>row.id!==43 && row.finding!=='received'))result='hold for review'
    else if(receipt)result=receipt[1]==='South'?'already received':'hold for review'
    else if(situation==='saving' && n===0)result='finish pending work'
    else if(['owned','closed','saving'].includes(situation))result='check current assignment'
    else{
      receipts.push([43,'South'])
      result='restored'
    }
  }
  return {result,receipts:receipts.sort(([a,x],[b,y])=>a-b||x.localeCompare(y))}
}
