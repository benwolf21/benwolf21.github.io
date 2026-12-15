// Serve locally on port 9417 or set TOUR_URL to the published site.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const root=process.env.TOUR_URL||'http://127.0.0.1:9417/'
test('project previews preserve their pixels and avoid duplicate downloads',async t=>{
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for(const [path,width] of [['',375],['fr.html',1280]]){
    const page=await browser.newPage({viewport:{width,height:810}})
    const requests=[]
    page.on('request',r=>requests.push(new URL(r.url()).pathname))
    await page.goto(root+path,{waitUntil:'domcontentloaded'})
    const previews=page.locator('.pair img')
    assert.equal(await previews.count(),2)
    for(const img of await previews.all()){
      await img.scrollIntoViewIfNeeded()
      await img.evaluate(el=>el.decode())
      const fallback=await img.evaluate(el=>new URL(el.src).pathname)
      assert.ok(!requests.includes(fallback),'Original PNG requested before fallback')
      const info=await img.evaluate(async el=>{
        const pixels=image=>{
          const canvas=document.createElement('canvas')
          canvas.width=image.naturalWidth
          canvas.height=image.naturalHeight
          const ctx=canvas.getContext('2d')
          ctx.drawImage(image,0,0)
          return ctx.getImageData(0,0,canvas.width,canvas.height).data
        }
        const source=el.currentSrc
        const width=el.naturalWidth,height=el.naturalHeight
        const a=pixels(el)
        // Simulate an unsupported format and compare the displayed fallback.
        el.closest('picture').querySelector('source').remove()
        await new Promise(resolve=>requestAnimationFrame(resolve))
        await el.decode()
        const b=pixels(el)
        return {source,original:el.currentSrc,alt:el.alt,
          equal:width===el.naturalWidth&&height===el.naturalHeight&&a.every((v,i)=>v===b[i]),
          fills:el.clientWidth===el.closest('section').clientWidth}
      })
      assert.ok(info.alt && info.fills && info.equal,JSON.stringify(info))
      assert.equal(info.source,info.original.replace(/\.png$/,'.webp'))
      assert.equal(new URL(info.original).pathname,fallback)
      for(const url of [info.source,info.original]){
        assert.equal(requests.filter(r=>r===new URL(url).pathname).length,1,url)
      }
    }
    assert.ok(!requests.includes('/assets/tour.mp4'))
    await page.close()
  }
})
