// Fictional fixed shifts from the Mac practice ledger. Amounts in cents.
const shifts=Object.freeze([
  Object.freeze({job:'Market',hours:2}),
  Object.freeze({job:'Café',hours:4})
])

export function checkRate(input){
  // Validate after entry. A field-level cutoff can drop a third decimal digit.
  if(input.length>18)return 'long'
  // JS trim() silently removes a byte order mark. Keep formatting marks
  // out of the amount and tell the user how to correct the original entry.
  if(/\p{Cf}/u.test(input))return 'invisible'
  const text=input.trim().replace(',','.')
  const match=/^(\d*)(?:\.(\d{1,2}))?$/.exec(text)
  if(!match)return 'format'
  const cents=Number(match[1]+(match[2]||'').padEnd(2,'0'))
  if(!Number.isSafeInteger(cents)||cents<=0||Math.round(Number(text)*100)!==cents)return 'format'
  return cents===2550?'verified':'mismatch'
}

export function ledger(input){
  const status=checkRate(input)
  const rows=shifts.map(({job,hours})=>{
    const rate=job==='Café'?2000:status==='verified'?2550:null
    return {job,hours,amount:rate===null?null:hours*rate}
  })
  const total=rows.every(row=>row.amount!==null)?rows.reduce((sum,row)=>sum+row.amount,0):null
  return {status,rows,total}
}
