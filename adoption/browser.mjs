// Run separately with node --test adoption/browser.mjs using playwright-core and Chrome.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

test('team evidence, keyboard simulation and bilingual handoff stay consistent', async t=>{
  const browser = await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for (const width of [320,1280]) {
    const page = await browser.newPage({viewport:{width,height:820},serviceWorkers:'block'})
    const errors = []
    let corrupt = false
    page.setDefaultTimeout(4000)
    page.on('pageerror',error=>errors.push(error.message))
    await page.route('**/*',async route=>{
      const url = new URL(route.request().url())
      const name = url.pathname === '/adoption/' ? '/adoption/index.html' : url.pathname
      if(url.origin!=='https://portfolio.test' || !/^\/(mark\.svg|style\.css|adoption\/(index\.html|review\.css|desk\.mjs|review\.mjs|data\.json))$/.test(name)){
        errors.push(name)
        return route.abort()
      }
      if(corrupt && name.endsWith('data.json')){
        const data = JSON.parse(await readFile(new URL('./data.json',import.meta.url),'utf8'))
        if(width===320) data.members.pop()
        else data.members.find(m=>m.id==='N2').week2=1
        return route.fulfill({json:data})
      }
      await route.fulfill({path:fileURLToPath(new URL('..'+name,import.meta.url)),contentType:name.endsWith('.mjs')?'text/javascript':undefined})
    })
    await page.goto('https://portfolio.test/adoption/')
    await page.waitForSelector('#dashboard')
    const metrics = () => page.locator('.stats b').allTextContents()
    const fit = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.deepEqual(await metrics(),['12 → 18','6 → 5','3 / 6','2','3'])
    await fit()
    assert.match(await page.locator('#summary p').innerText(),/2 to 10 handoffs.*10 to 8/)
    const verdicts = page.locator('.result')
    assert.deepEqual(await verdicts.allTextContents(),Array(2).fill('Choose the active agents or select “No handoffs” to see the result.'))
    const none = page.locator('.none').first()
    await none.press('Enter')
    assert.match(await verdicts.first().innerText(),/0 \/ 4 · Below target/)
    assert.doesNotMatch(await verdicts.last().innerText(),/Below target/)
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=fr]')
    assert.equal(await none.getAttribute('aria-pressed'),'true')
    assert.match(await verdicts.first().innerText(),/0 \/ 4 · Sous l’objectif/)
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=en]')
    await page.getByRole('checkbox',{name:'N1'}).press('Space')
    assert.equal(await none.getAttribute('aria-pressed'),'false')
    assert.match(await verdicts.first().innerText(),/1 \/ 4/)
    await none.press('Space')
    assert.equal(await page.locator('input:checked').count(),0)
    await none.press('Space')
    assert.match(await verdicts.first().innerText(),/Choose the active agents/)
    await page.getByRole('checkbox',{name:'N1'}).press('Space')
    await page.getByRole('checkbox',{name:'N1'}).press('Space')
    assert.match(await verdicts.first().innerText(),/Choose the active agents/)
    for(const [team,answers] of [['South',['coach','share']],['North',['access','schedule','coach']]]){
      await page.locator('#'+team).press('Enter')
      const expected = team==='South' ? 'South doubled its active users.' : 'One agent handled every North transfer in week 2.'
      assert.equal(await page.locator('h1').innerText(),expected)
      assert.ok((await page.title()).startsWith(expected))
      assert.match(await page.locator('#summary p').innerText(),team==='South' ? /S3 and S4.*4 of the team’s 8/ : /2 to 10 handoffs.*6 to 0/)
      const before = await metrics()
      const reply = page.locator('#reply'), response = page.locator('#response')
      assert.equal(await reply.locator('option').count(),answers.length)
      for(const [i,answer] of answers.entries()){
        await reply.selectOption(String(i))
        assert.equal(await response.innerText(),'')
        for(const choice of ['schedule','access','coach','share']){
          const button = page.locator('#choices button[value="'+choice+'"]')
          await button.press('Enter')
          assert.equal(await button.getAttribute('aria-pressed'),'true')
          assert.match(await response.innerText(),choice===answer ? /Good next step/ : /Try another response/)
          await page.locator('#language').press('Enter')
          await page.waitForSelector('html[lang=fr]')
          assert.equal(await reply.inputValue(),String(i))
          assert.equal(await button.getAttribute('aria-pressed'),'true')
          assert.match(await response.innerText(),choice===answer ? /Bonne décision/ : /Essayez une autre/)
          await fit()
          await page.locator('#language').press('Enter')
          await page.waitForSelector('html[lang=en]')
        }
        assert.deepEqual(await metrics(),before)
      }
    }
    await page.locator('#choices button[value="coach"]').press('Enter')
    assert.deepEqual(await metrics(),['8 → 10','4 → 1','1 / 4','0','3'])
    const toggle = id => page.getByRole('checkbox',{name:id}).press('Space')
    await toggle('N1')
    await toggle('N3')
    assert.match(await page.locator('.result').innerText(),/Below target/)
    await toggle('N4')
    assert.match(await page.locator('.result').innerText(),/Target met/)
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=fr]')
    assert.match(await page.locator('.result').innerText(),/3 \/ 4 · Objectif atteint/)
    await fit()
    if(width===320){
      const spacing = await page.addStyleTag({content:'*{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important}'})
      for(const lang of ['fr','en']){
        if(lang==='en') await page.locator('#language').press('Enter')
        await page.waitForSelector('html[lang='+lang+']')
        const full = lang==='fr' ? ['Semaine du 2 au 8 novembre','Semaine du 9 au 15 novembre'] : ['Week of November 2–8','Week of November 9–15']
        for(const name of full)assert.equal(await page.getByRole('columnheader',{name,exact:true}).count(),1)
        const lines=await page.locator('#week1,#week2').evaluateAll(headers=>headers.map(header=>{
          const range=document.createRange()
          range.selectNodeContents(header)
          return range.getClientRects().length
        }))
        assert.deepEqual(lines,[1,1])
        const overflow = await page.locator('h1,th,td').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent))
        assert.deepEqual(overflow,[])
        await fit()
      }
      await spacing.evaluate(style=>style.remove())
      await page.locator('#language').press('Enter')
      await page.waitForSelector('html[lang=fr]')
    }
    const pending = page.waitForEvent('download')
    await page.locator('#download').press('Enter')
    const download = await pending
    assert.equal(download.suggestedFilename(),'adoption-north-fr.txt')
    const report = await readFile(await download.path(),'utf8')
    assert.match(report,/N1\t2\t10\tMaintenue/)
    assert.match(report,/N2\t2\t0\tInterrompue/)
    assert.match(report,/23 novembre/)
    assert.match(report,/Au Nord, une seule personne/)
    assert.match(report,/de 2 à 10 transferts.*de 6 à 0/)
    assert.ok(report.includes('Compte\tSemaine du 2 au 8 novembre\tSemaine du 9 au 15 novembre\tActivité'))
    assert.doesNotMatch(report,/S4|Objectif atteint|Bonne décision|Parcourez la liste/)
    await page.locator('#South').press('Enter')
    assert.match(await page.locator('#quote').innerText(),/fiche/)
    assert.match(await page.locator('#response').innerText(),/Bonne décision/)
    assert.match(await page.locator('h1').innerText(),/Le Sud a doublé/)
    const received = page.waitForEvent('download')
    await page.locator('#download').press('Enter')
    const south = await readFile(await (await received).path(),'utf8')
    assert.ok(south.includes(await page.locator('#summary p').innerText()))
    assert.match(south,/S3 et S4, ont réalisé 4 des 8/)
    assert.doesNotMatch(south,/N1|moins d’utilisateurs|Bonne décision/)
    assert.deepEqual(await metrics(),['4 → 8','2 → 4','2 / 2','2','0'])
    assert.equal(await page.locator('input:checked').count(),0)
    await fit()
    for(const id of ['S1','S2','S3']) await toggle(id)
    await page.locator('#All').press('Enter')
    assert.equal(await page.getByRole('checkbox').count(),8)
    assert.equal(await page.locator('input:checked').count(),6)
    const results = page.locator('.result')
    assert.match(await results.first().innerText(),/Objectif atteint[\s\S]*N2/)
    assert.match(await results.last().innerText(),/Sous l’objectif[\s\S]*S4/)
    const allPending = page.waitForEvent('download')
    await page.locator('#download').press('Enter')
    const allReport = await readFile(await (await allPending).path(),'utf8')
    assert.match(allReport,/au Nord du 16/)
    assert.match(allReport,/de 2 à 10 transferts.*de 10 à 8/)
    assert.match(allReport,/Plus de transferts, moins d’utilisateurs/)
    assert.match(allReport,/du Sud sont restés/)
    assert.doesNotMatch(allReport,/Objectif atteint|Sous l’objectif|Faites le point/)
    await fit()
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=en]')
    assert.match(await results.first().innerText(),/Target met[\s\S]*N2/)
    await toggle('S4')
    assert.match(await results.last().innerText(),/Everyone completed/)
    assert.equal(await page.locator('input:checked').count(),7)
    await fit()
    corrupt = true
    await page.reload()
    await page.waitForSelector('#error')
    assert.equal(await page.locator("h1").innerText(),"Activity review")
    assert.ok(await page.locator('#dashboard').isHidden())
    assert.deepEqual(errors,[])
    await page.close()
  }
})
