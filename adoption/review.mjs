// Eight assigned seats over two complete weeks. A zero is evidence, an absent row is not.
export const teams = ['North','South']
const seats = new Set(['N1','N2','N3','N4','S1','S2','S3','S4'])

export function review(members, team='All') {
  if (!Array.isArray(members) || members.length !== seats.size ||
      new Set(members.map(m => m.id)).size !== seats.size ||
      !members.every(m => seats.has(m.id) && teams.includes(m.team) && m.team[0] === m.id[0] &&
        [m.week1,m.week2].every(n => Number.isSafeInteger(n) && n >= 0))) {
    throw new Error('Incomplete or invalid seat data')
  }
  if (team !== 'All' && !teams.includes(team)) throw new Error('Unknown team')
  const rows = members.filter(m => team === 'All' || team === m.team).map(m => ({
    ...m, state:m.week1 ? (m.week2 ? 'retained' : 'lapsed') : (m.week2 ? 'new' : 'inactive')
  }))
  const totals = ['week1','week2'].map(week => rows.reduce((sum,m) => sum + m[week],0))
  const active = ['week1','week2'].map(week => rows.filter(m => m[week] > 0).length)
  const count = state => rows.filter(m => m.state === state).length
  return {rows,totals,active,retained:count('retained'),new:count('new'),lapsed:count('lapsed')}
}
