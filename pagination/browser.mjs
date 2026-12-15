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
    await page.locator('summary').press('Enter')
    assert.ok(await page.locator('#reply').isVisible())
    await fit()
    assert.deepEqual(errors,[])
    await page.close()
  }
})
