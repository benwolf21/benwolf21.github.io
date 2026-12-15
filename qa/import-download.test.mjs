// node --test qa/import-download.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ticketsCSV, contactsCSV, reviewCSV, original} from '../imports/reconcile.mjs'

const ids = ['001','002','003']
const names = ['North','East','West']
const records = csv => csv.trimEnd().split('\r\n').slice(1).map(line=>line.split(','))

test('approved ticket recipients stay fixed when a contact is reassigned',()=>{
  assert.equal(ticketsCSV(),'ticket,account,expected\r\nA,001,North\r\nB,002,East\r\nC,003,West\r\n')
  assert.equal(contactsCSV(original),'account,contact\r\n001,North\r\n002,East\r\n002,West\r\n')
  for (const invalid of [[],['1','002','003'],['001','002','003,West'],['001','002',,'003']]) {
    assert.throws(()=>contactsCSV(invalid))
  }
})

test('joining both downloads reconstructs all 81 review rows across 27 assignments',()=>{
  const tickets = records(ticketsCSV())
  let complete=0, swapped=0, ambiguous=0
  for(const north of ids) for(const east of ids) for(const west of ids) {
    const chosen = [north,east,west]
    const contacts = records(contactsCSV(chosen))
    assert.deepEqual(contacts,chosen.map((id,i)=>[id,names[i]]))
    const expected = tickets.map(([ticket,id,approved])=>{
      const matches = contacts.filter(([account])=>account===id).map(([,name])=>name)
      const finding = matches.length===0 ? 'missing' : matches.length>1 ? 'multiple' :
        matches[0]===approved ? 'matched' : 'wrong_recipient'
      return [ticket,id,approved,matches.join('|'),String(matches.length),finding]
    })
    assert.deepEqual(records(reviewCSV(chosen)),expected)
    if(expected.some(row=>row[4]!=='1')) ambiguous++
    else if(expected.some(row=>row[5]!=='matched')) swapped++
    else complete++
  }
  assert.deepEqual({complete,swapped,ambiguous},{complete:1,swapped:5,ambiguous:21})
})

test('the local command compares both recipient columns against the downloaded headers',()=>{
  const html = readFileSync(new URL('../imports/index.html',import.meta.url),'utf8')
  const command = html.match(/<code id="command">([^<]+)<\/code>/)[1]
  assert.equal(command,'convert-flower check-join tickets.csv contacts.csv --key account --expected-column expected --actual-column contact')
})

test('spreadsheet conversion never silently repairs a stripped identifier',async()=>{
  const {inspect,stagedCSV}=await import('../imports/reconcile.mjs')
  const altered=['1','002','003']
  assert.equal(inspect(altered).decision,'hold')
  assert.deepEqual(inspect(altered).unmatched,[0])
  assert.equal(stagedCSV(altered),'account,contact\r\n1,North\r\n002,East\r\n003,West\r\n')
  assert.deepEqual(inspect(['1','2','3']).unmatched,[0,1,2])
  assert.equal(inspect(['1','2','3']).output,0)
  assert.deepEqual(inspect(ids).unmatched,[])
  for(const bad of ['01','0001','+1',' 1','1,North','1\n','1.0','4',1]){
    assert.throws(()=>stagedCSV([bad,'002','003']))
  }
})

test('a blank ticket account holds all 343 contact assignments',async()=>{
  const {stagedIDs,inspect}=await import('../imports/reconcile.mjs')
  assert.equal(stagedIDs.length,7)
  for(const a of stagedIDs)for(const b of stagedIDs)for(const c of stagedIDs){
    const ids=[a,b,c]
    const result=inspect(ids,true)
    assert.equal(result.decision,'hold')
    assert.deepEqual(result.rows[0],{account:'  ',contacts:[],state:'blank'})
    assert.equal(result.output,ids.filter(id=>['002','003'].includes(id)).length)
    assert.match(reviewCSV(ids,true),/A,  ,North,,0,missing_account/)
  }
})
