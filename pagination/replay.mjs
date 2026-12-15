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
