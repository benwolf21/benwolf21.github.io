import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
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
