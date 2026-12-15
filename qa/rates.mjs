// Run from this checkout with the Work Hours repo alongside it. No saved data is read.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ledger} from '../shifts/ledger.mjs'

const swift=fileURLToPath(new URL('../../work-hours/Standalone/Model/HourlyRate.swift',import.meta.url))
const cases=new Set(['','0','-1','1e3','1 000','25,5.0','25..5','25.','+25.50',
  '25\n.50','\ufeff25.50','25,50\ufeff','2\u200b5.50','٢٥٫٥٠','２５.５０',
  '90071992547409.90','90071992547409.91','90071992547409.92'])
for(const dot of [',','.']){
  for(const dollars of ['','0','1','25','0025','99']){
    for(const fraction of ['0','01','5','49','50','51','99','000','509']){
      for(const space of ['',' ','\u00a0','\u202f']){
        cases.add(space+dollars+dot+fraction+space)
      }
    }
  }
}
const inputs=[...cases]
const dir=mkdtempSync(join(tmpdir(),'work-hours-test-'))
try{
  const main=join(dir,'main.swift'), binary=join(dir,'rates')
  writeFileSync(main,`import Foundation
let data = FileHandle.standardInput.readDataToEndOfFile()
let inputs = try JSONDecoder().decode([String].self, from: data)
let values = inputs.map { HourlyRate($0)?.dollars }
FileHandle.standardOutput.write(try JSONEncoder().encode(values))
`)
  execFileSync('swiftc',[swift,main,'-o',binary])
  const values=JSON.parse(execFileSync(binary,[],{input:JSON.stringify(inputs),encoding:'utf8'}))
  assert.equal(values.length,inputs.length)
  const differences=[]
  inputs.forEach((input,i)=>{
    const expected=values[i]===null?'invalid':values[i]===25.5?'verified':'mismatch'
    const {status,total,rows}=ledger(input)
    const actual=['format','invisible'].includes(status)?'invalid':status
    if(expected!==actual)differences.push({input,expected,actual})
    assert.deepEqual(rows.map(r=>r.hours),[2,4])
    assert.equal(rows[1].amount,8000)
    assert.equal(total,actual==='verified'?13100:null)
  })
  assert.deepEqual(differences,[])
  console.log(inputs.length+' rate cases agree with the Swift parser and the practice ledger rules.')
}finally{
  rmSync(dir,{recursive:true,force:true})
}
