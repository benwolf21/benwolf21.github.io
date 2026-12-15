// Fictional inscription read-backs. A missing revision has no completion time.
const paper = [38,42,31].map((seconds,i)=>({id:'P0'+(i+1),seconds}))
const attempt = (person,seconds,help=false)=>({id:'P0'+person,seconds,help})
export const rounds = [
  [attempt(1,26),attempt(2,17,true),attempt(3,null)],
  [attempt(1,25),attempt(2,23),attempt(4,21)],
  [attempt(1,25),attempt(2,24),attempt(3,29)]
].map(app=>({paper,app}))

function median(values){
  const times=[...values].sort((a,b)=>a-b)
  const n=times.length
  return n ? (times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2 : null
}

// The exercise records whole seconds. Compare each person with themselves,
// giving everyone one vote even if they practiced a step several times.
function independentTimes(rows){
  const times=new Map()
  for(const {id,seconds,help} of rows){
    if(help||seconds===null)continue
    if(!times.has(id))times.set(id,[])
    times.get(id).push(seconds)
  }
  return times
}

function compare(round){
  const paper=independentTimes(round.paper),app=independentTimes(round.app)
  const people=[...paper.keys()].filter(id=>app.has(id))
  const changes=people.map(id=>median(app.get(id))-median(paper.get(id)))
  return {people,delta:people.length<2?null:median(changes)}
}

export function summarize(rows) {
  const passed=rows.filter(row=>row.seconds!==null)
  return {
    median:median(passed.map(row=>row.seconds)),
    passed:passed.length, independent:passed.filter(row=>!row.help).length,
    total:rows.length, people:new Set(rows.map(row=>row.id))
  }
}

export function review(round) {
  const app=summarize(round.app), paper=summarize(round.paper)
  const people=new Set([...app.people,...paper.people])
  const paired=[...people].filter(id=>app.people.has(id)&&paper.people.has(id)).length
  const failed=[app,paper].some(group=>group.passed<group.total)
  const repeat=!people.size || paired!==people.size ||
    [app,paper].some(group=>group.independent<group.total)
  return {app,paper,paired,comparison:compare(round),total:people.size,decision:failed?'pause':repeat?'repeat':'review'}
}

// Simulated checks for a supervised shift. A failed check overrides unknowns.
export const checks=['orders','routing','restore']
// A failure changes the trial conditions. Keep other failures visible and
// require fresh evidence for anything verified before this failure.
export function recordCheck(results,key,state){
  if(!checks.includes(key)||!['unknown','verified','failed'].includes(state)){
    throw new Error('Invalid shift check')
  }
  const next={...results,[key]:state}
  if(state==='failed'){
    for(const other of checks)if(next[other]==='verified')next[other]='recheck'
  }
  return next
}

export function readiness(results){
  if(checks.some(key=>results[key]==='failed'))return 'stop'
  if(checks.every(key=>results[key]==='verified'))return 'supervised'
  return 'hold'
}

export function recovery(results,t){
  return checks.filter(key=>results[key]==='failed').map(key=>t.repair[key])
}

// Once the lead has checks to review, their current outcome supersedes the quiz answer.
export function handoff(stats,results,t,seconds){
  const lines=[]
  if(stats.decision==='review'){
    lines.push(t[readiness(results)],t.replies[2],t.simulate+'\n'+checks.map(key=>{
      const state=results[key]
      const index=state==='verified'?1:state==='failed'?2:state==='recheck'?3:0
      return t.checks[key]+' — '+t.states[index]
    }).join('\n'))
    const steps=recovery(results,t)
    if(steps.length) lines.push([t.beforeRetry,...steps.map(step=>'• '+step)].join('\n'))
  }else{
    const index=stats.decision==='pause'?0:1
    lines.push(t.options[index],t.replies[index])
  }
  const summary=['paper','app'].map(key=>{
    const m=stats[key]
    return t[key]+' · '+seconds(m.median)+' · '+m.passed+'/'+m.total+' '+t.passed+
      ' · '+m.independent+'/'+m.total+' '+t.independent
  })
  lines.push(t.timingTitle+'\n'+summary.join('\n'),t.both+' · '+stats.paired+'/'+stats.total,t.note)
  return lines
}

// Replay the same edits in isolation. Before PR 59 the changed field was
// overwritten and every other result survived, even after a failed restore.
export function replayRecovery(){
  let before={},now={}
  const frames=[]
  const edit=(key,state)=>{
    before={...before,[key]:state}
    now=recordCheck(now,key,state)
  }
  for(const key of checks)edit(key,'verified')
  for(const state of ['failed','verified']){
    edit('restore',state)
    frames.push({before,now})
  }
  edit('orders','verified')
  edit('routing','verified')
  frames.push({before,now})
  return frames
}
