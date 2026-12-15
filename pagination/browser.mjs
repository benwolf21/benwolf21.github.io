// Optional browser regression: node --test pagination/browser.mjs with playwright-core and Chrome.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'

test('step through each request and switch languages without losing the investigation', async t => {
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  for (const width of [320,1280]) {
    const page = await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'})
    const errors = []
    page.on('pageerror',error => errors.push(error.message))
    await page.route('**/*',async route => {
      const url = new URL(route.request().url())
      const name = url.pathname === '/pagination/' ? '/pagination/index.html' : url.pathname
      if (url.origin !== 'https://portfolio.test' || !/^\/(mark\.svg|style\.css|pagination\/(index\.html|trace\.css|desk\.mjs|replay\.mjs))$/.test(name)) {
        errors.push(name)
        return route.abort()
      }
      await route.fulfill({path:fileURLToPath(new URL('..'+name,import.meta.url)),contentType:name.endsWith('.mjs')?'text/javascript':undefined})
    })
    await page.goto('https://portfolio.test/pagination/')
    assert.equal(await page.locator('article code:visible').count(),0)
    assert.equal(await page.locator('#story li').count(),3)
    assert.deepEqual(await page.locator('#story li:nth-child(2) .boxes span').allTextContents(),['42','43','44','45'])
    assert.deepEqual(await page.locator('#story li:nth-child(2) .marked').allTextContents(),['43'])
    assert.equal(await page.locator('#story li:last-child .marked').count(),5)
    await page.locator('#experiment').press('Enter')
    await page.locator('article code').first().waitFor()
    const results = () => page.locator('article code:last-of-type').allTextContents()
    const select = page.locator('#close')
    const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await fit()
    assert.deepEqual(await results(),['HTTP 200 → [44, 45]','HTTP 200 → [43, 44]'])
    await page.getByRole('button',{name:'Page 1'}).press('Enter')
    assert.deepEqual(await results(),Array(2).fill('HTTP 200 → [41, 42]'))
    await select.selectOption('45')
    await page.getByRole('button',{name:'Page 3'}).press('Space')
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=fr]')
    assert.equal(await select.inputValue(),'45')
    assert.deepEqual(await results(),['HTTP 200 → []','HTTP 200 → [45]'])
    assert.equal(await page.locator('.bad').innerText(),'Ticket absent · 45')
    await select.selectOption('')
    assert.deepEqual(await results(),Array(2).fill('HTTP 200 → [43, 44]'))
    assert.equal(await page.locator('.bad').count(),0)
    assert.match(await page.locator('#story').innerText(),/Oubliée · 43/)
    await page.locator('#handoff').press('Enter')
    assert.ok(await page.locator('#reply').isVisible())
    for (const id of ['', '41', '42', '43', '44', '45']) {
      await select.selectOption(id)
      for (const lang of ['fr','en']) {
        if (await page.locator('html').getAttribute('lang') !== lang) {
          await page.locator('#language').press('Enter')
          await page.waitForSelector('html[lang='+lang+']')
        }
        const french = lang === 'fr'
        const reply = await page.locator('#reply').innerText()
        const check = await page.locator('#acceptance').innerText()
        const refs = text => text.match(/4[1-5]/g) || []
        assert.deepEqual(refs(reply), !id ? [] : Number(id) < 43 ? [id,'43','43'] : [id])
        assert.deepEqual(refs(check), [...(id ? [id] : []),'41','42','43','44','45'])
        if (!id) assert.match(reply, french ? /cinq demandes/ : /All five/)
        else if (Number(id) < 43) assert.match(reply, french ? /attend toujours/ : /still waiting/)
        else assert.match(reply, french ? /Inutile de rouvrir/ : /leave that request closed/)
        await fit()
      }
    }
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=fr]')
    await page.locator('#challenge').press('Enter')
    const status=page.locator('#outcome')
    const run=()=>page.locator('#recover').press('Enter')
    for(const [situation,pattern] of [['late',/déjà/],['wrong',/Nord/],['owned',/pris en charge/],['closed',/clôturée/],['waiting',/une seule fois/]]){
      await page.selectOption('#situation',situation)
      await run()
      assert.match(await status.innerText(),pattern)
      await fit()
    }
    await page.locator('#language').press('Enter')
    await page.waitForSelector('html[lang=en]')
    assert.match(await status.innerText(),/arrived once/)
    await run()
    assert.match(await status.innerText(),/Nothing was sent/)
    assert.equal(await page.locator('#receipts li').count(),5)
    await page.click('#restart')
    assert.equal(await page.locator('#receipts .attention').innerText(),'43 · No receipt')
    await page.selectOption('#situation','saving')
    await run()
    assert.match(await status.innerText(),/Ana is saving/)
    await page.locator('#language').press('Enter')
    await page.waitForSelector("html[lang=fr]")
    assert.match(await status.innerText(),/Ana enregistre/)
    await fit()
    await run()
    assert.match(await status.innerText(),/Ana traite maintenant/)
    await fit()
    await page.locator('#language').press('Enter')
    await page.waitForSelector("html[lang=en]")
    await run()
    assert.match(await status.innerText(),/Ana now has #43/)
    assert.equal(await page.locator('#receipts .attention').innerText(),'43 · No receipt')
    await page.selectOption('#situation','wrong')
    await run()
    assert.match(await status.innerText(),/North has #43/)
    await fit()
    assert.deepEqual(errors,[])
    await page.close()
  }
})
