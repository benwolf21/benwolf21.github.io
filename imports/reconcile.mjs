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

// Only the fixed exercise IDs enter the file. Keep them stable across translations.
const contacts=['North','East','West']
const findings={verified:'matched',wrong:'wrong_recipient',multiple:'multiple',missing:'missing'}
export function reviewCSV(assignments){
  const {rows}=inspect(assignments)
  const lines=['ticket,account,approved_contact,proposed_contacts,export_rows,finding']
  rows.forEach(({account,contacts:matches,state},i)=>{
    const proposed=matches.map(index=>contacts[index]).join('|')
    lines.push(['ABC'[i],account,contacts[i],proposed,matches.length,findings[state]].join(','))
  })
  return lines.join('\r\n')+'\r\n'
}
