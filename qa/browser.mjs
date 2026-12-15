// Run with node --test qa/browser.mjs. No server or live customer data.
import {before, after, test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'

const origin='https://portfolio.test'
let browser
before(async()=>{browser=await chromium.launch({channel:'chrome'})})
after(async()=>{await browser?.close()})

async function scenario(t,path,width){
  const page=await browser.newPage({viewport:{width,height:820},serviceWorkers:'block'})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',error=>errors.push(error.message))
  t.after(async()=>{
    await page.close()
    assert.deepEqual(errors,[])
  })
  // Serve only the exercises and their shared assets from this checkout.
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    const file=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
    if(url.origin!==origin || !/^\/(?:mark\.svg|style\.css|(?:imports|counter|pilot|queue|shifts|payment)\/[\w-]+\.(?:html|mjs|css))$/.test(file)){
      errors.push('Unexpected request: '+url.pathname)
      return route.abort()
    }
    const contentType=file.endsWith('.mjs')?'text/javascript':undefined
    await route.fulfill({path:fileURLToPath(new URL('..'+file,import.meta.url)),contentType})
  })
  await page.goto(origin+path)
  return page
}

async function checkWidth(page){
  const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
  assert.equal(dimensions[0],dimensions[1],'Page should fit without horizontal scrolling')
}

async function download(page,name,selector='#save'){
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()])
  assert.equal(file.suggestedFilename(),name)
  const text=await readFile(await file.path(),'utf8')
  await file.delete()
  return text
}

test('Support: reject the wrong response and export the resolved case in French',async t=>{
  const page=await scenario(t,'/counter/#en-4',375)
  await page.getByRole('button',{name:'Confirm one complete order'}).click()
  assert.equal(await page.locator('#handoff').isVisible(),false)
  await page.getByRole('button',{name:/Pause preparation/}).press('Enter')
  await page.locator('#switch').click()
  await page.getByRole('button',{name:/Suspendre la préparation/,pressed:true}).waitFor()
  await checkWidth(page)
  const report=await download(page,'bakery-case-fr-4.txt')
  assert.match(report,/Gardez la commande nº 624 ouverte/)
  assert.ok(report.includes('routing-diff.sql'))
  assert.ok(report.trimEnd().endsWith('/counter/#fr-4'))
  assert.doesNotMatch(report,/Confirm one complete order|#318/)
  await page.goBack()
  await page.getByRole('button',{name:/Pause preparation/,pressed:true}).waitFor()
})

test('Pilot: a failed restore overrides approval in the downloaded handoff',async t=>{
  const page=await scenario(t,'/pilot/#en-3',1280)
  await page.getByRole('button',{name:/Ask the shift lead/}).click()
  for(const key of ['orders','routing','restore']){
    await page.locator('#check-'+key).selectOption('verified')
  }
  assert.match(await page.locator('#outcome').innerText(),/Recommend one more/)
  const first=await download(page,'bakery-en-3.txt')
  assert.match(first,/Recommend one more supervised shift/)
  await page.locator('#check-restore').selectOption('failed')
  await page.locator('#language').click()
  await page.getByText(/^Suspendez l’essai\./).waitFor()
  assert.equal(await page.locator('#check-restore').inputValue(),'failed')
  const report=await download(page,'bakery-fr-3.txt')
  const outcome=await page.locator('#outcome').innerText()
  assert.equal(report.split('\n\n')[2],outcome,'Export must lead with the current decision')
  assert.match(report,/restauré.* — Échec/)
  assert.doesNotMatch(report,/Proposez un service|Recommend one more/)
  await page.locator('#next').click()
  await page.waitForURL('**/pilot/#fr-1')
  await page.locator('#rounds a[href="#fr-3"]').click()
  await page.getByRole('button',{name:/Proposer une extension/}).click()
  assert.deepEqual(await page.locator('select').evaluateAll(nodes=>nodes.map(n=>n.value)),
    ['unknown','unknown','unknown'])
  await checkWidth(page)
})

test('Import: distinguish a missing match from a swap and reset after correction',async t=>{
  const page=await scenario(t,'/imports/#fr',320)
  const pick=(i,value)=>page.locator('select').nth(i).selectOption(value)
  const decision=()=>page.locator('#decision').innerText()
  assert.equal(await decision(),'Suspendre l’import')
  await checkWidth(page)
  await pick(1,'003')
  assert.equal(await decision(),'Vérifier les destinataires')
  await page.locator('#language').click()
  await page.getByText('Check the recipients',{exact:true}).waitFor()
  await pick(2,'003')
  await pick(1,'002')
  assert.equal(await decision(),'Ready for a test import')
  assert.equal(await page.locator('td.flag').count(),0)
  await checkWidth(page)
  await page.locator('#reset').click()
  assert.equal(await decision(),'Hold the import')
  assert.equal(await page.locator('td.flag').count(),2)
})

test('Pilot: recovery steps follow the failed checks across languages and downloads',async t=>{
  const page=await scenario(t,'/pilot/#en-3',320)
  await page.getByRole('button',{name:/Ask the shift lead/}).click()
  const set=(key,value)=>page.locator('#check-'+key).selectOption(value)
  const steps=page.locator('#recovery li')
  for(const key of ['restore','orders','routing']) await set(key,'failed')
  assert.equal(await steps.count(),3)
  const english=await download(page,'bakery-en-3.txt')
  for(const line of await steps.allTextContents())assert.ok(english.includes(line))
  await checkWidth(page)
  await page.locator('#language').click()
  await page.getByText(/^Suspendez l’essai\./).waitFor()
  const [orders,routing,restore]=await steps.allTextContents()
  assert.match(orders,/numéro/)
  assert.match(routing,/poste/)
  assert.match(restore,/copie/)
  await set('routing','verified')
  await set('orders','unknown')
  assert.deepEqual(await steps.allTextContents(),[restore])
  const french=await download(page,'bakery-fr-3.txt')
  assert.ok(french.includes(restore)&&!french.includes(orders)&&!french.includes(routing))
  await checkWidth(page)
  await set('restore','verified')
  assert.ok(await page.locator('#recovery').isHidden())
  assert.ok(!(await download(page,'bakery-fr-3.txt')).includes(restore))
})

test('Import: the review download follows edits and retains stable account IDs in French',async t=>{
  const page=await scenario(t,'/imports/',320)
  const get=()=>download(page,'ticket-review.csv')
  const first=await get()
  assert.match(first,/B,002,East,East\|West,2,multiple\r\nC,003,West,,0,missing/)
  await page.locator('select').nth(1).selectOption('003')
  const swapped=await get()
  assert.equal(swapped.match(/wrong_recipient/g)?.length,2)
  await page.locator('#language').click()
  await page.getByRole('button',{name:/Télécharger/}).waitFor()
  assert.equal(await get(),swapped)
  await checkWidth(page)
  await page.locator('select').nth(2).selectOption('003')
  await page.locator('select').nth(1).selectOption('002')
  assert.equal((await get()).match(/,matched\r\n/g)?.length,3)
  await page.locator('#reset').click()
  assert.equal(await get(),first)
})

test('Queue: simulate a reply, undo in French and inspect a changing snapshot',async t=>{
  for(const width of [320,1280]){
    const page=await scenario(t,'/queue/',width)
    const select=id=>page.getByRole('button',{name:new RegExp(id)}).press('Enter')
    const summary=()=>page.locator('#summary').innerText()
    assert.equal(await summary(),'4 waiting · T-41 first')
    await page.locator('#simulate').click()
    assert.equal(await summary(),'3 waiting · T-42 first')
    await page.locator('#language').click()
    await page.getByRole('button',{name:/Annuler la réponse/}).click()
    assert.equal(await summary(),'4 en attente · T-41 en premier')
    await select('T-44')
    assert.ok(await page.locator('#simulate').isHidden())
    await select('T-42')
    assert.match(await page.locator('#explanation').innerText(),/même seconde/)
    await page.locator('#simulate').click()
    await select('T-43')
    assert.doesNotMatch(await page.locator('#events').innerText(),/10:01/)
    await page.locator('#time').selectOption('601')
    assert.match(await page.locator('#events').innerText(),/10:01/)
    assert.ok(await page.locator('#simulate').isHidden())
    assert.equal(await summary(),'3 en attente · T-41 en premier')
    await checkWidth(page)
    await page.locator('#reset').click()
    assert.equal(await summary(),'4 en attente · T-41 en premier')
  }
})

test('Queue: keep keyboard focus visible and return to the same ticket after sorting',async t=>{
  for(const lang of ['en','fr']){
    const page=await scenario(t,'/queue/#'+lang,320)
    await page.setViewportSize({width:320,height:420})
    const ticket=page.getByRole('button',{name:/T-41/})
    const visibleFocus=async selector=>{
      const active=page.locator(selector+':focus')
      assert.equal(await active.count(),1,selector+' should have focus')
      const box=await active.boundingBox()
      assert.ok(box.y>=0 && box.y+box.height<=420,'Focus must remain on screen')
    }
    await ticket.press('Enter')
    await visibleFocus('#selected')
    await page.keyboard.press('Tab')
    await visibleFocus('#simulate')
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await visibleFocus('#back')
    await page.keyboard.press('Enter')
    await visibleFocus('#tickets button[aria-pressed=true]')
    assert.ok(await ticket.evaluate(button=>button===document.activeElement))
    await page.getByRole('button',{name:/T-44/}).press('Enter')
    await page.keyboard.press('Tab')
    await visibleFocus('#back')
    await page.keyboard.press('Escape')
    assert.match(await page.locator(':focus').innerText(),/T-44/)
  }
})

test('Import: a language switch preserves assignment inputs and the local check result',async t=>{
  const page=await scenario(t,'/imports/',320)
  await page.locator('summary').press('Enter')
  const tickets=()=>download(page,'tickets.csv','#tickets')
  const contacts=()=>download(page,'contacts.csv','#contacts')
  const original=await contacts()
  const approved=await tickets()
  assert.match(original,/002,West/)
  await page.locator('select').nth(1).selectOption('003')
  const swap=await contacts()
  assert.match(swap,/003,East/)
  await page.locator('#language').click()
  await page.waitForSelector('html[lang=fr]')
  assert.equal(await tickets(),approved)
  assert.equal(await contacts(),swap)
  assert.match(await page.locator('#expected').innerText(),/review \(1\)/)
  await checkWidth(page)
  await page.locator('select').nth(1).selectOption('002')
  await page.locator('select').nth(2).selectOption('003')
  assert.match(await contacts(),/003,West/)
  assert.match(await page.locator('#expected').innerText(),/completed \(0\)/)
  await page.locator('#reset').click()
  assert.equal(await contacts(),original)
})

test('Queue: the 15-minute warning follows the selected ticket and clears on reply',async t=>{
  const page=await scenario(t,'/queue/',320)
  const ticket=id=>page.getByRole('button',{name:new RegExp(id)})
  assert.match(await ticket('T-43').innerText(),/Due soon · 15 min left/)
  assert.doesNotMatch(await ticket('T-45').innerText(),/Due soon/)
  await ticket('T-43').press('Enter')
  const heading=()=>page.locator('#selected').innerText()
  assert.match(await heading(),/Due soon/)
  await page.locator('#language').click()
  await page.waitForSelector('html[lang=fr]')
  assert.match(await heading(),/Échéance proche · 15 min/)
  await checkWidth(page)
  await page.locator('#simulate').click()
  assert.match(await heading(),/Répondu/)
  await page.locator('#simulate').click()
  assert.match(await heading(),/Échéance proche/)
  await page.locator('#time').selectOption('601')
  assert.match(await heading(),/Répondu/)
  assert.doesNotMatch(await page.locator('#tickets').innerText(),/Échéance proche/)
})

test('Pilot: compare independent results and save the same evidence in both languages',async t=>{
  for(const width of [320,1280]){
    const page=await scenario(t,'/pilot/#en-1',width)
    for(const [i,expected] of ['1/3 (P01)','2/4 (P01, P02)','3/3 (P01, P02, P03)'].entries()){
      const n=i+1
      await page.click('#rounds a[href="#en-'+n+'"]')
      await page.waitForSelector('#rounds a[aria-current][href="#en-'+n+'"]')
      await page.locator('#options button').nth(i).press('Enter')
      for(const lang of ['en','fr']){
        if(lang==='fr')await page.click('#language')
        await page.waitForSelector('html[lang="'+lang+'"]')
        assert.ok((await page.innerText('#count')).includes(expected))
        const finding=await page.innerText('#finding')
        assert.match(finding,[/Too few|Trop peu/,/16 s/,/13 s/][i])
        const report=await download(page,'bakery-'+lang+'-'+n+'.txt')
        for(const id of ['count','finding','reply'])assert.ok(report.includes(await page.innerText('#'+id)),id)
        for(const row of await page.locator('#attempts tr').all()){
          assert.ok(report.includes((await row.locator('th,td').allTextContents()).join(' | ')))
        }
        assert.doesNotMatch(report,/undefined|NaN/)
        await page.locator('#timingTitle').press('Enter')
        assert.equal(await page.isVisible('#metrics'),true)
        await checkWidth(page)
        await page.locator('#timingTitle').press('Enter')
      }
      await page.click('#language')
      await page.waitForSelector('html[lang="en"]')
    }
  }
})

test('Queue: the next shift keeps promises after the reply leaves the waiting list',async t=>{
  for(const width of [320,1280]){
    const page=await scenario(t,'/queue/#fr',width)
    const read=lang=>download(page,'queue-'+lang+'.txt')
    const select=id=>page.getByRole('button',{name:new RegExp(id)}).click()
    await page.waitForSelector('html[lang=fr]')
    assert.match(await page.innerText('#customer'),/export/)
    assert.doesNotMatch(await read('fr'),/10:15/)
    await page.click('#simulate')
    await select('T-42')
    assert.match(await page.innerText('#commitments'),/T-41.*10:15/)
    assert.match(await read('fr'),/T-41.*10:15/)
    await page.click('#language')
    await page.waitForSelector('html[lang=en]')
    assert.match(await read('en'),/T-41.*10:15/)
    for(const id of ['T-42','T-43','T-45']){
      await select(id)
      const reply=await page.innerText('#draft')
      await page.click('#simulate')
      assert.ok((await read('en')).includes(reply))
    }
    assert.equal(await page.innerText('#summary'),'No replies pending')
    assert.equal(await page.locator('#commitments li').count(),4)
    await checkWidth(page)
    await select('T-41')
    await page.click('#simulate')
    assert.doesNotMatch(await read('en'),/10:15/)
    await page.selectOption('#time','601')
    await select('T-43')
    assert.ok(await page.isHidden('#response'))
    assert.equal(await page.locator('#commitments li').count(),0)
    const report=await read('en')
    assert.doesNotMatch(report,/T-43|T-44|10:15/)
    assert.match(report,/10:01 UTC/)
    await page.click('#reset')
    assert.match(await read('en'),/T-43/)
    await page.click('#language')
    await page.waitForSelector('html[lang=fr]')
    assert.equal(await page.locator('.brand').getAttribute('href'),'../fr.html#work')
  }
})

test('Work Hours: reject ambiguous rates and keep the original shifts across languages',async t=>{
  for(const width of [320,390,1280]){
    const page=await scenario(t,'/shifts/#fr',width)
    const rate=page.locator('#rate')
    const total=page.locator('#total')
    await page.waitForSelector('html[lang=fr]')
    await page.click('#apply')
    assert.match(await page.innerText('#feedback'),/décimales/)
    await rate.fill('25.49')
    await rate.press('Enter')
    assert.match(await page.innerText('#feedback'),/ne correspond pas/)
    assert.equal(await total.innerText(),'En attente')
    await rate.fill('25,50')
    await rate.press('Enter')
    assert.match(await total.innerText(),/131,00/)
    await checkWidth(page)
    await page.click('#language')
    await page.waitForSelector('html[lang=en]')
    assert.equal(await rate.inputValue(),'25,50')
    assert.equal(await total.innerText(),'$131.00')
    await rate.fill('25.50')
    assert.equal(await total.innerText(),'On hold')
    await page.click('#apply')
    await page.click('#apply')
    assert.deepEqual(await page.locator('tbody tr').allInnerTexts(),['Market\t2\t$51.00','Café\t4\t$80.00'])
    await checkWidth(page)
    await page.click('#reset')
    assert.equal(await total.innerText(),'On hold')
    assert.equal(await rate.inputValue(),'1,000')
    assert.equal(await page.locator('tbody tr').count(),2)
  }
})

test('Payment: compare both controls and retain the menu language across a page translation',async t=>{
  for(const width of [320,1280]){
    const page=await scenario(t,'/payment/#fr',width)
    const balances=()=>page.locator('.pair b').allTextContents()
    await page.waitForSelector('html[lang=fr]')
    assert.deepEqual(await balances(),['6 $','6 $'])
    for(const [locale,label] of Object.entries({en:'Cancel',fr:'Annuler',es:'Cancelar',fa:'انصراف'})){
      await page.selectOption('#locale',locale)
      await page.locator('#Cancel').press('Enter')
      assert.deepEqual(await balances(),['0 $','6 $'])
      assert.equal(await page.innerText('#before bdi'),label)
      assert.equal(await page.locator('#after bdi').count(),0)
      await checkWidth(page)
      await page.click('#Cash')
      assert.deepEqual(await balances(),['0 $','0 $'])
      assert.deepEqual(await page.locator('.pair bdi').allTextContents(),['Cash','Cash'])
    }
    await page.click('#Cancel')
    await page.click('#language')
    await page.waitForSelector('html[lang=en]')
    assert.deepEqual(await balances(),['$0','$6'])
    assert.equal(await page.inputValue('#locale'),'fa')
    assert.equal(await page.innerText('#before bdi'),'انصراف')
    await page.click('#counter')
    assert.match(await page.innerText('#reply'),/receipt/)
    await checkWidth(page)
  }
})

test('Queue: a private note does not keep a promise and a later update cannot change an earlier snapshot',async t=>{
  for(const width of [320,1280]){
    const page=await scenario(t,'/queue/',width)
    const state=()=>page.innerText('#decision')
    assert.equal(await page.isVisible('#promise'),false)
    await page.click('#simulate')
    await page.locator('#jump').press('Enter')
    assert.ok(await page.isVisible('#promiseTitle:focus'))
    assert.match(await state(),/overdue/)
    await page.click('#update')
    assert.match(await state(),/late/)
    assert.equal(await page.locator('#update').isDisabled(),true)
    await page.selectOption('#asof','615')
    assert.match(await state(),/due now/)
    assert.doesNotMatch(await page.innerText('#timeline'),/10:16/)
    const report=()=>download(page,'queue-en.txt')
    assert.doesNotMatch(await report(),/10:16/)
    await page.selectOption('#asof','617')
    assert.ok((await report()).includes(await state()))
    await page.click('#language')
    await page.waitForSelector('html[lang=fr]')
    assert.match(await state(),/retard/)
    assert.ok((await download(page,'queue-fr.txt')).includes(await state()))
    await page.click('#retry')
    await page.selectOption('#asof','614')
    await page.click('#update')
    assert.match(await state(),/à temps/)
    await checkWidth(page)
    await page.click('#simulate')
    assert.ok(await page.isHidden('#promise'))
    await page.click('#simulate')
    assert.match(await state(),/dépassée/)
    await page.selectOption('#time','601')
    assert.ok(await page.isHidden('#promise'))
  }
})
