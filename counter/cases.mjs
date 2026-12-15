// Fictional request traces. Each order should route five baguettes, one cake and one tart.
export const expectedItems=['baguettes','cake','tart']
export const incidents=[
  {requests:[['09:02','K14',201,318],['09:03','K14',200,318]],orders:{318:[5,1,1]}},
  {requests:[['09:17','M27',201,421],['09:17','M28',201,422]],orders:{421:[5,1,1],422:[5,1,1]}},
  {requests:[['09:42','P36',201,516],['09:43','P36',200,516]],orders:{516:[5,1,0]}},
  {requests:[['10:04','R42',201,624],['10:05','R42',200,624]],
   orders:{624:[5,1,1]},items:{624:['baguettes','tart','cake']}},
  {requests:[['10:32','L51',201,725],['10:34','L51',200,725]],orders:{725:[5,1,1]},
   inscription:{requested:'Bonne fête, Léa !',kitchen:'Happy Birthday'}}
]

export function verdict({requests,orders,items,inscription}){
  const ids=new Set(requests.map(row=>row[3]))
  if([...ids].some(id=>[5,1,1].some((qty,i)=>orders[id]?.[i]!==qty)))return 'missing'
  if(items && [...ids].some(id=>expectedItems.some((item,i)=>items[id]?.[i]!==item)))return 'routing'
  if(ids.size>1)return 'review'
  if(inscription && inscription.requested!==inscription.kitchen)return 'edit'
  const [first,second]=requests
  return first[1]===second[1] && first[2]===201 && second[2]===200 ? 'retry' : 'review'
}

// Links carry only a language and case number. Answers stay in this tab.
export function route(hash){
  const match=/^#(fr|en)(?:-([1-9]\d*))?$/.exec(hash)
  const number=Number(match?.[2]||1)
  return {lang:match?.[1]||'en',index:number<=incidents.length?number-1:0}
}

export function caseHash(lang,index){
  return '#'+lang+'-'+(index+1)
}
