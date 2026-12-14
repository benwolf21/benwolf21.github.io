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

test('both homepages expose the same six studies in the same order',()=>{
 const paths=html=>Array.from(html.matchAll(/<article>.*?href="([^"]+)"/g),match=>match[1])
 const fr=read('fr.html')
 assert.equal(paths(page).length,6)
 assert.deepEqual(paths(page).map(path=>path.split('#')[0]),paths(fr).map(path=>path.split('#')[0]))
 for(const html of [page,fr]){
   assert.ok(paths(html).includes('https://github.com/benwolf21/work-hours/pull/1'))
   assert.ok(paths(html).some(path=>path.endsWith('/retries.md#when-the-totals-match')))
   assert.equal(new Set(paths(html)).size,6)
 }
 for(const route of ['counter/','pilot/']){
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
    assert.deepEqual(links.filter(url=>url.endsWith('#tour')),[home+'#tour'],lang)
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
      return {start:times.slice(3,8),text:lines.join(' ')}
    })
    const paragraphs=section.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>([^<]+)<\/p>/g)
    let index=0
    for(const [,duration,label,paragraph] of paragraphs){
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
