import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const readable = path => existsSync(new URL("../"+path,import.meta.url))
const page = read('index.html')
const transcript = read('transcript.html')

test('both tour tracks match the transcript and use the same cue boundaries', () => {
  function check(language, path) {
    assert.ok(page.includes('srclang="'+language+'" src="'+path+'"'))
    const [header, ...cues] = read(path).trim().split(/\r?\n\r?\n/)
    assert.equal(header, 'WEBVTT')
    assert.ok(cues.length)
    const section = transcript.split('<section id="'+language+'"')[1].split('</section>')[0]
    let previous = '00:00:00.000'
    return cues.map(cue => {
      const [times, ...text] = cue.split(/\r?\n/)
      assert.match(times, /^\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3}$/)
      const [start,end] = times.split(' --> ')
      assert.ok(start >= previous && end > start, times)
      previous = end
      assert.ok(text.join(' ').trim() && section.includes(text.join(' ')), cue)
      return times
    })
  }
  assert.deepEqual(check('en','assets/tour.vtt'),check('fr','assets/tour.fr.vtt'))
})

test('both homepages show three projects and keep nine practice links together',()=>{
 const paths=html=>Array.from(html.split('<details>')[1].split('</details>')[0].matchAll(/<li>.*?href="([^"]+)"/g),match=>match[1])
 const fr=read('fr.html')
 assert.equal(paths(page).length,9)
 assert.deepEqual(paths(page).map(path=>path.split('#')[0]),paths(fr).map(path=>path.split('#')[0]))
 for(const html of [page,fr]){
   assert.ok(paths(html).includes(html===fr?'shifts/#fr':'shifts/'))
   assert.ok(read('shifts/index.html').includes('https://github.com/benwolf21/work-hours/pull/1'))
   assert.ok(paths(html).includes(html===fr?'imports/#fr':'imports/'))
   assert.equal(new Set(paths(html)).size,9)
   assert.deepEqual([...html.matchAll(/<h2>([^<]+)<\/h2>/g)].map(m=>m[1]),['Bakery Orders','Work Hours','Convert Flower'])
   assert.ok(paths(html).includes(html===fr?'counter/#fr-5':'counter/#en-5'))
   assert.ok(html.includes('href="home.css"'))
 }
 assert.ok(fr.includes('href="pilot/#fr"'))
 assert.ok(page.includes('href="counter/"'))
 assert.ok(fr.includes('href="counter/#fr"'))
 for(const route of ['pagination/','adoption/','imports/','queue/','shifts/','payment/']){
   assert.ok(paths(fr).includes(route+'#fr'))
 }
 assert.ok(page.includes('href="fr.html" lang="fr"'))
 assert.ok(fr.includes('href="./" lang="en"'))
 assert.ok(fr.includes('href="transcript.html#fr"'))
 assert.ok(transcript.includes('href="fr.html#tour"'))
})

test('video defaults follow page language and local files exist',()=>{
 for(const [lang,html] of [['en',page],['fr',read('fr.html')]]){
  assert.ok(html.includes('<html lang="'+lang+'">'))
  const defaults=html.match(/<track [^>]* default>/g)
  assert.equal(defaults.length,1)
  assert.ok(defaults[0].includes('srclang="'+lang+'"'))
  for(const [,url] of html.matchAll(/(?:src|href|poster)="([^"]+)"/g)){
   if(/^(https?:|mailto:|#)/.test(url))continue
   const path=url.split('#')[0]
   assert.ok(readable(path.endsWith('/')?path+'index.html':path),path)
  }
 }
})

test('each transcript has one return to its own video and a switch to the other language',()=>{
  for(const [lang,other,home] of [['en','fr','./'],['fr','en','fr.html']]){
    const html=lang==='en'?page:read(home)
    const section=transcript.split('<section id="'+lang+'" lang="'+lang+'">')[1].split('</section>')[0]
    const links=Array.from(section.matchAll(/<a [^>]*href="([^"]+)"/g),match=>match[1])
    assert.deepEqual(links.filter(url=>url.endsWith('#tour')&&!url.includes('?')),[home+'#tour'],lang)
    assert.ok(links.includes('#'+other))
    assert.ok(html.includes('id="tour"'))
    assert.ok(html.includes('href="transcript.html#'+lang+'"'))
  }
})

test('every visible transcript timestamp matches its corresponding caption start',()=>{
  for(const [lang,path] of [['en','assets/tour.vtt'],['fr','assets/tour.fr.vtt']]){
    const section=transcript.split('<section id="'+lang+'"')[1].split('</section>')[0]
    const cues=read(path).trim().split(/\r?\n\r?\n/).slice(1).map(cue=>{
      const [times,...lines]=cue.split(/\r?\n/)
      return {start:times.slice(3,8),seconds:(Number(times.slice(3,5))*60+Number(times.slice(6,12))).toFixed(3),text:lines.join(' ')}
    })
    const paragraphs=section.matchAll(/<a class="chapter" href="([^"]+)"><time datetime="([^"]+)">([^<]+)<\/time><span>[^<]+<\/span><\/a>([^<]+)<\/p>/g)
    let index=0
    for(const [,url,duration,label,paragraph] of paragraphs){
      const home=lang==='en'?'./':'fr.html'
      assert.equal(url,home+'?at='+cues[index].seconds+'#tour')
      assert.ok(read('assets/tour-chapters.mjs').includes("'"+cues[index].seconds+"'"))
      const start=cues[index].start
      const [m,s]=start.split(':').map(Number)
      assert.equal(label,start)
      assert.equal(duration,'PT'+m+'M'+s+'S')
      let text=cues[index++].text
      while(text.length<paragraph.length && index<cues.length)text+=' '+cues[index++].text
      assert.equal(text,paragraph,lang+' '+label)
    }
    assert.equal(index,cues.length)
  }
})

test('all 343 contact assignments separate missing matches from incorrect ownership',async()=>{
  const {accounts,inspect,original,stagedIDs}=await import('../imports/reconcile.mjs')
  assert.deepEqual(inspect(original).rows.map(row=>row.state),['verified','multiple','missing'])
  const decisions={hold:0,review:0,ready:0}
  for(const a of stagedIDs)for(const b of stagedIDs)for(const c of stagedIDs){
    const mapping=[a,b,c]
    const result=inspect(mapping)
    const valid=mapping.filter(id=>accounts.includes(id))
    assert.equal(result.output,valid.length)
    assert.equal(result.unmatched.length,3-valid.length)
    const expected=new Set(valid).size<3?'hold':mapping.join()===accounts.join()?'ready':'review'
    assert.equal(result.decision,expected,mapping.join())
    decisions[result.decision]++
    for(const row of result.rows){
      assert.ok(row.contacts.every(index=>mapping[index]===row.account))
      assert.equal(row.contacts.length,mapping.filter(id=>id===row.account).length)
    }
  }
  assert.deepEqual(decisions,{hold:337,review:5,ready:1})
  const html=read('imports/index.html')
  assert.ok(html.includes('/sql/recipient-review.sql'))
  assert.ok(html.includes('/convert-flower/blob/main/docs/reconcile.md'))
})

test('ticket review keeps one row per source ticket and distinguishes swaps from duplicates',async()=>{
  const {accounts,reviewCSV,original,stagedIDs}=await import('../imports/reconcile.mjs')
  const rows=values=>reviewCSV(values).trimEnd().split('\r\n').slice(1)
  assert.deepEqual(rows(original),[
    'A,001,North,North,1,matched',
    'B,002,East,East|West,2,multiple',
    'C,003,West,,0,missing'
  ])
  assert.deepEqual(rows(['001','003','002']).slice(1),[
    'B,002,East,West,1,wrong_recipient',
    'C,003,West,East,1,wrong_recipient'
  ])
  for(const a of stagedIDs)for(const b of stagedIDs)for(const c of stagedIDs){
    const mapping=[a,b,c]
    const records=rows(mapping)
    assert.equal(records.length,3)
    records.forEach((record,index)=>{
      const [ticket,id,expected,actual,n,reason]=record.split(',')
      assert.equal(ticket,'ABC'[index])
      assert.equal(id,accounts[index])
      const contacts=['North','East','West'].filter((_,i)=>mapping[i]===id)
      assert.equal(expected,['North','East','West'][index])
      assert.equal(actual,contacts.join('|'))
      assert.equal(Number(n),contacts.length)
      assert.equal(reason,!contacts.length?'missing':contacts.length>1?'multiple':
        expected===actual?'matched':'wrong_recipient')
    })
  }
})

test('the queue follows the SQL handoff without leaking the next minute',async()=>{
  const {snapshot}=await import('../queue/review.mjs')
  const before=snapshot(600),after=snapshot(601)
  assert.deepEqual(before.map(r=>[r.id,r.left]),[
    ['T-41',-20],['T-42',0],['T-43',15],['T-45',42],['T-44',null]
  ])
  assert.deepEqual(after.map(r=>[r.id,r.left]),[
    ['T-41',-21],['T-42',-1],['T-45',41],['T-43',null],['T-44',null]
  ])
  assert.ok(before.every(r=>r.events.every(e=>e.time<=600)))
  for(const now of [600,601]){
    const initial=snapshot(now)
    for(let mask=0;mask<32;mask++){
      const handled=new Set(initial.filter((_,i)=>mask&(1<<i)).map(r=>r.id))
      const pending=rows=>rows.filter(r=>r.since!==null).map(r=>r.id)
      assert.deepEqual(pending(snapshot(now,handled)),pending(initial).filter(id=>!handled.has(id)))
    }
    assert.deepEqual(snapshot(now),initial)
  }
})

test('the queue warns at 15 minutes without masking a due or overdue ticket',async()=>{
  const {replyState}=await import('../queue/review.mjs')
  assert.deepEqual([null,-1,0,1,15,16].map(replyState),
    ['answered','overdue','due_now','due_soon','due_soon','waiting'])
})

test('the Work Hours exercise keeps both shifts through failed and repeated checks',async()=>{
  const {ledger}=await import('../shifts/ledger.mjs')
  const original=[['Market',2],['Café',4]]
  for(const input of ['1,000','1.000','25,5.0','25.500','25e0','0','-25','', '25.49','25','25.50','25,5',' 25,50 ','1,000']){
    const {rows,status,total}=ledger(input)
    assert.deepEqual(rows.map(r=>[r.job,r.hours]),original)
    assert.equal(rows[1].amount,8000)
    const valid=['25.50','25,5',' 25,50 '].includes(input)
    assert.equal(status,valid?'verified':['25','25.49'].includes(input)?'mismatch':'format')
    assert.equal(total,valid?13100:null)
    assert.equal(rows[0].amount,valid?5100:null)
  }
})

test('Cancel never creates a payment after the fix and Cash still works in all four menus',async()=>{
  const {default:cases}=await import('../payment/cases.mjs')
  assert.equal(cases.length,16)
  for(const [lang,label] of Object.entries({en:'Cancel',fr:'Annuler',es:'Cancelar',fa:'انصراف'})){
    for(const revision of ['3792ae9','76430a8']){
      const match=cases.filter(row=>row.lang===lang&&row.revision===revision)
      assert.equal(match.length,2)
      assert.equal(match.find(row=>row.choice==='Cash').method,'Cash')
      const cancel=match.find(row=>row.choice==='Cancel')
      assert.equal(cancel.label,label)
      assert.equal(cancel.method,revision==='3792ae9'?label:null)
    }
  }
  assert.ok(read('payment/index.html').includes('troubleshooting/cancel-payment.md'))
})

test('Work Hours never accepts the first 18 characters of a longer entry',async()=>{
  const {ledger}=await import('../shifts/ledger.mjs')
  assert.doesNotMatch(read('shifts/index.html'),/<input[^>]*maxlength/i)
  for(const separator of ['.',',']){
    const prefix=('25'+separator+'50').padStart(18,'0')
    assert.equal(ledger(prefix).total,13100)
    for(const suffix of ['0','9','USD','1'.repeat(10000)]){
      const {status,total,rows}=ledger(prefix+suffix)
      assert.equal(status,'long')
      assert.equal(total,null)
      assert.deepEqual(rows.map(r=>r.amount),[null,8000])
    }
  }
})

test('each homepage has one localized Bakery Orders demo link', () => {
  for (const [html, expected] of [[page, ['']], [read('fr.html'), ['?lang=fr']]]) {
    const links = [...html.matchAll(/href="https:\/\/benwolf21\.github\.io\/bakery-orders\/([^"]*)"/g)]
    assert.deepEqual(links.map(match => match[1]), expected)
  }
})

test('Work Hours rejects hidden formatting before trimming copied amounts',async()=>{
  const {ledger}=await import('../shifts/ledger.mjs')
  for(const text of ['25.50','25,50']){
    for(const mark of ['\ufeff','\u200b','\u2060']){
      for(const input of [mark+text,text+mark,text.slice(0,2)+mark+text.slice(2)]){
        const {status,rows,total}=ledger(input)
        assert.equal(status,'invisible')
        assert.equal(total,null)
        assert.deepEqual(rows.map(r=>r.amount),[null,8000])
      }
    }
    assert.equal(ledger('\u202f'+text+'\u00a0').total,13100)
  }
  for(const input of ['.75',',01'])assert.equal(ledger(input).status,'mismatch')
  for(const input of ['.',',','90071992547409.90'])assert.equal(ledger(input).status,'format')
})
