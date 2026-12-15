// Fictional service requests. Contact ownership was confirmed independently.
export const accounts=['001','002','003']
// Short values model a spreadsheet changing text to numbers. Never pad them on import.
export const blank='  '
export const stagedIDs=[...accounts,'1','2','3',blank]
const ticketIDs=missing=>missing?[blank,...accounts.slice(1)]:accounts
export const original=['001','002','002']

export function inspect(assignments,missingID=false){
  const source=ticketIDs(missingID)
  const rows=source.map((account,i)=>{
    const contacts=assignments.flatMap((value,j)=>account.trim() && value===account?[j]:[])
    const state=!account.trim()?'blank':!contacts.length?'missing':contacts.length>1?'multiple':contacts[0]===i?'verified':'wrong'
    return {account,contacts,state}
  })
  const output=rows.reduce((n,row)=>n+row.contacts.length,0)
  const decision=missingID||rows.some(row=>row.state==='missing'||row.state==='multiple')?'hold':
    rows.some(row=>row.state==='wrong')?'review':'ready'
  const unmatched=assignments.flatMap((value,i)=>value.trim() && source.includes(value)?[]:[i])
  return {rows,output,decision,unmatched}
}

// Only the fixed exercise IDs enter the file. Keep them stable across translations.
const contacts=['North','East','West']
const findings={blank:'missing_account',verified:'matched',wrong:'wrong_recipient',multiple:'multiple',missing:'missing'}
export function reviewCSV(assignments,missingID=false){
  const {rows}=inspect(assignments,missingID)
  const lines=['ticket,account,approved_contact,proposed_contacts,export_rows,finding']
  rows.forEach(({account,contacts:matches,state},i)=>{
    const proposed=matches.map(index=>contacts[index]).join('|')
    lines.push(['ABC'[i],account,contacts[i],proposed,matches.length,findings[state]].join(','))
  })
  return lines.join('\r\n')+'\r\n'
}

// The approved recipients are fixed. Only the staged contact file changes.
export function ticketsCSV(missingID=false){
  return 'ticket,account,expected\r\n'+ticketIDs(missingID).map((id,i)=>'ABC'[i]+','+id+','+contacts[i]+'\r\n').join('')
}
export function contactsCSV(assignments){
  return exportContacts(assignments,accounts)
}
export function stagedCSV(assignments){
  return exportContacts(assignments,stagedIDs)
}
function exportContacts(assignments,allowed){
  if(assignments.length!==contacts.length || !contacts.every((_,i)=>allowed.includes(assignments[i]))){
    throw new Error('Expected one exercise account per contact')
  }
  return 'account,contact\r\n'+contacts.map((name,i)=>assignments[i]+','+name+'\r\n').join('')
}
