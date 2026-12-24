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
import {publish,servePage,clean,importCode} from './imports.js'
const objects=new Map()
const bucket={put:async(k,v,o)=>objects.set(k,{body:v,httpMetadata:o.httpMetadata,size:new Blob([v]).size}),get:k=>objects.get(k),head:k=>objects.get(k)}
const fixture={rightsConfirmed:true,url:'https://example.org/story',title:'<Title>',blocks:[{type:'text',html:'<p onclick="bad()">hi<script>oops</script></p>'},{type:'code',text:' a < b\n  c'},{type:'table',png:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='}]}
const out=await publish(fixture,new URL('https://example.net'),bucket)
assert.equal(out.images,1)
const path=new URL(out.link).pathname
const html=await (await servePage(path,bucket)).text()
assert(html.includes('rel="canonical" href="https://example.org/story"'))
assert(html.includes('<p><code>&#160;a &lt; b</code><br><code>&#160;&#160;c</code></p>'))
assert(!html.includes('<pre>')&&!html.includes('>\n<'))
assert.equal(clean('<h2>Title</h2>\n<p><br></p><p>&nbsp;</p><p> <em> </em> </p>\n<p>Text<br><br></p>'),'<h2>Title</h2><p>Text</p>')
assert.equal(importCode(' \n\t\n'),'')
assert.equal(importCode('\r\n| $P(Rain|Clouds)$ | **60%** |\r\n'),'<p><code>| $P(Rain|Clouds)$ | **60%** |</code></p>')
assert.equal(importCode('## Forecast check\r\n\r\n| Measure | Value |\n| --- | --- |\n'),'<p><code>## Forecast check</code><br><br><code>| Measure | Value |</code><br><code>| --- | --- |</code></p>')
assert(html.includes(out.link+'/1.png'))
assert(!/onclick|<script>|<Title>/.test(html))
assert.equal((await servePage(path+'/1.png',bucket,true)).headers.get('content-type'),'image/png')
assert.equal((await servePage(path.replace(/\d{13}/,'1000000000000'),bucket)).status,410)
assert.equal((await servePage(path+'/1.svg',bucket)).status,404)
console.log('Import page, asset and expiry checks passed')
import {readFileSync} from 'node:fs'
const demoUrl='https://tsy9542.github.io/medium-bridge/demo/'
const demo=extract(readFileSync('demo.html','utf8'),demoUrl)
assert.equal(demo.blocks.filter(b=>b.type==='table').length,1)
assert.equal(demo.blocks.filter(b=>b.type==='code').length,1)
assert(html.includes('<p>原文出處 · <a href="https://example.org/story">https://example.org/story</a></p>'))
const size=objects.size
for(const rightsConfirmed of [false,undefined,'true',1,null]){
 await assert.rejects(publish({...fixture,rightsConfirmed},new URL('https://example.net'),bucket),/轉載權限/)
}
assert.equal(objects.size,size)
const without=await publish({...fixture,url:''},new URL('https://example.net'),bucket)
const noSource=await (await servePage(new URL(without.link).pathname,bucket)).text()
assert(!noSource.includes('canonical')&&!noSource.includes('原文出處'))
console.log('Demo, consent and attribution checks passed')
