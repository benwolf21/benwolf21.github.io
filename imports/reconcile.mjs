// Fictional service requests. Contact ownership was confirmed independently.
export const accounts=['001','002','003']
export const original=['001','002','002']

export function inspect(assignments){
  const rows=accounts.map((account,i)=>{
    const contacts=assignments.flatMap((value,j)=>value===account?[j]:[])
    const state=!contacts.length?'missing':contacts.length>1?'multiple':contacts[0]===i?'verified':'wrong'
    return {account,contacts,state}
  })
  const output=rows.reduce((n,row)=>n+row.contacts.length,0)
  const decision=rows.some(row=>row.state==='missing'||row.state==='multiple')?'hold':
    rows.some(row=>row.state==='wrong')?'review':'ready'
  return {rows,output,decision}
}
