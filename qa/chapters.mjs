// Serve the checkout on port 9417 or supply the public site root as TOUR_URL.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const root=process.env.TOUR_URL||'http://127.0.0.1:9417/'
test('transcript links cue the right paused video, captions and translated page',async t=>{
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:800}})
    page.setDefaultTimeout(7000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    for(const lang of ['en','fr']){
      await page.goto(root+'transcript.html#'+lang)
      const links=page.locator('#'+lang+' .chapter')
      assert.equal(await links.count(),5)
      for(const [i,start] of [0,11.666,23.500,35.791,48.291].entries()){
        await links.nth(i).press('Enter')
        await page.waitForURL('**/*?at='+start.toFixed(3)+'#tour')
        await page.waitForFunction(()=>{
          const v=document.querySelector('video')
          return v?.readyState>=2&&!v.seeking&&[...v.textTracks].some(track=>track.activeCues?.length)
        })
        const result=await page.locator('video').evaluate(v=>{
          const track=[...v.textTracks].find(c=>c.mode==='showing')
          const rect=v.getBoundingClientRect()
          return [document.documentElement.lang,v.paused,v.currentTime,track?.language,
            track?.activeCues?.[0]?.startTime,rect.top>=0&&rect.bottom<=innerHeight,
            document.documentElement.scrollWidth<=innerWidth]
        })
        assert.deepEqual(result,[lang,true,start,lang,start,true,true])
        const change=await page.locator('header .language').getAttribute('href')
        assert.equal(change,root+(lang==='en'?'fr.html':'')+'?at='+start.toFixed(3)+'#tour')
        await page.goBack()
        await page.waitForURL('**/transcript.html#'+lang)
      }
    }
    for(const fragment of ['#work','#about','#tour']){
      await page.goto(root+fragment)
      await page.locator('header .language').press('Enter')
      await page.waitForURL(root+'fr.html'+fragment)
    }
    await page.goto(root+'?at=-3#tour')
    assert.equal(await page.locator('video').evaluate(v=>v.preload),'none')
    assert.deepEqual(errors,[])
    await page.close()
  }
})
