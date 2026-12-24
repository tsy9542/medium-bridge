import {extract,safe} from './article.js'
import assert from 'node:assert/strict'
for (const x of ['http://127.0.0.1','http://[::1]','http://0x7f000001/','file:///etc/hosts','https://localhost','http://a.internal/path','https://user:pw@example.org','javascript:alert(1)','https://example.org:444'])assert.equal(safe(x),'')
const story=extract('<article><h1>My example</h1><p>Article <a href="/next">link</a> <a href="javascript:alert(1)">bad</a></p><pre><code> a &lt; b\n  c</code></pre><table><tr><td>12</td></tr></table><svg width="200"><script>alert(2)</script></svg><img src="pic.png" onerror="alert(3)"><canvas></canvas></article>','https://example.org/post',true)
assert.deepEqual(story.blocks.map(b=>b.type),['text','code','table','svg','image','missing'])
assert.equal(story.blocks[1].text,' a < b\n  c')
assert.equal(story.blocks[4].src,'https://example.org/pic.png')
assert(!JSON.stringify(story).includes('alert'))
assert(story.blocks[0].html.includes('https://example.org/next'))
console.log('Extraction and URL checks passed')
