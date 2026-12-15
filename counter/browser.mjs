import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'

test('check kitchen slips and downloads in both languages',async t=>{
  const base='https://portfolio.test/'
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:800}})
    const errors = []
    page.on('pageerror',error => errors.push(error.message))
    await page.route('**/*',async route => {
      const url = new URL(route.request().url())
      const name = url.pathname === '/counter/' ? '/counter/index.html' : url.pathname
      if (url.origin !== 'https://portfolio.test' || !/^\/(mark\.svg|style\.css|counter\/(index\.html|desk\.css|desk\.mjs|cases\.mjs))$/.test(name)) {
        errors.push(name)
        return route.abort()
      }
      await route.fulfill({path:fileURLToPath(new URL('..'+name,import.meta.url)),contentType:name.endsWith('.mjs')?'text/javascript':undefined})
    })
    const titles=new Set()
    page.setDefaultTimeout(5000)
    await page.goto(new URL('counter/',base).href)
    await page.waitForSelector('#choices button')
    for(const [i,ids] of [[318],[421,422],[516],[624],[725]].entries()){
      await page.locator('#cases button').nth(i).click()
      for(const lang of ['en','fr']){
        if(await page.locator('html').getAttribute('lang')!==lang)await page.click('#switch')
        titles.add(await page.innerText('h1'))
        assert.equal(await page.isVisible('#requests'),false)
        assert.deepEqual(await page.locator('#orders strong').allTextContents().then(a=>a.map(s=>Number(s.match(/\d+/)[0]))),ids)
        assert.equal(await page.locator('#attempts li').count(),2)
        assert.equal(await page.locator('#orders li').count(),ids.length*3)
        const lines=await page.locator('#orders li').allTextContents()
        if(i===2)assert.match(lines[2],lang==='en'?/missing/:/absent/)
        if(i===3)assert.match(lines[1],lang==='en'?/Cakes.*tart/:/Gâteaux.*tarte/)
        await page.locator('#choices button').nth((i+1)%5).click()
        assert.equal(await page.isVisible('#handoff'),false)
        await page.locator('#choices button').nth(i).press('Enter')
        assert.equal(await page.isVisible('#handoff'),true)
        assert.equal(await page.isVisible('#requests'),false)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.click('#inspect')
        assert.equal(await page.locator('#requests tr').count(),2)
        await page.click('#inspect')
        const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
        const notes=await readFile(await download.path(),'utf8')
        assert.ok(notes.includes(await page.innerText('#message')))
        for(const line of await page.locator('#orders li').allTextContents())assert.ok(notes.includes(line))
        if(i===4){
          assert.match(notes,/Bonne fête, Léa !/)
          assert.match(notes,/Happy Birthday/)
          assert.match(notes,lang==='fr'?/Actualisez/:/refresh/)
          assert.match(notes,/api\/replay.mjs/)
        }else assert.doesNotMatch(notes,/Bonne fête/)
        assert.ok(notes.includes('POST /api/orders'))
        assert.equal(download.suggestedFilename(),'bakery-case-'+lang+'-'+(i+1)+'.txt')
      }
      await page.click('#switch')
    }
    await page.click('#next')
    assert.match(await page.innerText('#progress'),/^0 /)
    assert.equal(titles.size,10)
    assert.deepEqual(errors,[])
    await page.close()
  }
})
