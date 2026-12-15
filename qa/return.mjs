// Serve the checkout locally or set TOUR_URL to the published homepage.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const root=process.env.TOUR_URL||'http://127.0.0.1:9417/'
test('every practice example returns to the open list in the same language',async t=>{
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for(const [lang,width] of [['en',375],['fr',320]]){
    const home=root+(lang==='fr'?'fr.html':'')
    const page=await browser.newPage({viewport:{width,height:810}})
    const ready={waitUntil:'domcontentloaded'}
    await page.goto(home,ready)
    const list=page.locator('.examples')
    assert.equal(await list.isVisible(),false)
    await page.locator('summary').click()
    const links=list.locator('a')
    assert.equal(await links.count(),9)
    for(let i=0;i<9;i++){
      const target=await links.nth(i).evaluate(a=>a.href)
      await links.nth(i).press('Enter')
      await page.waitForURL(url=>url.pathname===new URL(target).pathname,ready)
      assert.equal(await page.locator('html').getAttribute('lang'),lang,target)
      await page.locator('header a').first().press('Enter')
      await page.waitForURL(url=>url.pathname===new URL(home).pathname,ready)
      assert.equal(page.url(),home+'#examples',target)
      assert.ok(await list.isVisible(),target)
      await page.waitForFunction(()=>document.querySelector('.examples').getBoundingClientRect().top<innerHeight)
    }
    await page.locator('header .language').press('Enter')
    await page.waitForURL((lang==='fr'?root:root+'fr.html')+'#examples',ready)
    assert.ok(await list.isVisible())
    await page.close()
  }
})
