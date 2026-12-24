import {parseHTML} from 'linkedom'
import {Readability} from '@mozilla/readability'
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function safe(raw,base){
 try{
  if(!raw||raw.length>4096)return ''
  const u=new URL(raw,base||undefined),h=u.hostname.replace(/\.$/,'')
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(h)||/(^|\.)(local|internal|localhost|home|test|invalid|lan|arpa|onion|svc|localdomain)$/i.test(h))return ''
  return u.href
 }catch{return ''}
}
export function extract(raw,url='',pasted=false){
 const doc=parseHTML(/<html[\s>]/i.test(raw)?raw:'<html><head></head><body>'+raw+'</body></html>').document
 if(doc.querySelectorAll('*').length>35000)throw Error('網頁結構過大，請改貼內文。')
 doc.querySelectorAll('script,template,form,button,nav,footer,aside,[hidden],.term-help,.reading-tools,.more-notes,.outline,.share-buttons,.advertisement,.comments').forEach(e=>e.remove())
 let title=(doc.querySelector('h1')?.textContent||doc.querySelector('meta[property="og:title"]')?.content||doc.title||'').trim()
 let root=doc.querySelector('.article-content,[itemprop="articleBody"],.entry-content,.post-content,.article-body')||doc.querySelector('article')||doc.querySelector('main')
 if(!root&&!pasted){
  try{
   Object.defineProperty(doc,'baseURI',{value:url})
   const a=new Readability(doc.cloneNode(true),{charThreshold:100}).parse()
   if(a?.content){title=title||a.title;root=parseHTML('<html><body>'+a.content+'</body></html>').document.body}
  }catch{}
 }
 root=root||doc.body
 const warnings=new Set(),blocks=[]
 const skip='style,script,noscript,template,button,header nav,form,select,input,textarea,[aria-hidden="true"],[hidden]'
 function inline(e){
  if(e.nodeType===3)return esc(e.data)
  if(e.nodeType!==1||e.matches(skip))return ''
  let tag=e.localName,html=Array.from(e.childNodes,inline).join('')
  if(tag==='br')return '<br>'
  if(tag==='a'){let href=safe(e.getAttribute('href'),url);if(href)return '<a href="'+esc(href)+'">'+html+'</a>'}
  if(['b','strong','em','i','s','code','sup','sub','ul','ol','li','blockquote','p'].includes(tag))return '<'+tag+'>'+html+'</'+tag+'>'
  return html
 }
 const special='pre,figure,table,img,svg,iframe,canvas,video,audio'
 function walk(e,depth=0){
  if(depth>100)throw Error('網頁層級過深，請改貼內文。')
  if(e.nodeType===3){if(e.data.trim())blocks.push({type:'text',html:'<p>'+esc(e.data.trim())+'</p>'});return}
  if(e.nodeType!==1||e.matches(skip))return
  let t=e.localName
  if(t==='h1'&&e.textContent.trim()===title)return
  if(e.matches('figure.diagram')&&!e.querySelector('svg,img')||e.matches('iframe,canvas,video,audio')||(t==='figure'&&!e.querySelector('pre,table,img,svg')&&e.querySelector('[role="img"],canvas,iframe,video'))){
   warnings.add('互動圖或嵌入媒體無法直接還原，請依標記補圖。')
   blocks.push({type:'missing',label:e.querySelector('figcaption')?.textContent||e.getAttribute('title')||'互動媒體'});return
  }
  if(t==='pre'){blocks.push({type:'code',text:e.textContent});return}
  if(t==='figure'&&e.querySelector('pre')){e.querySelectorAll('pre').forEach(x=>walk(x,depth+1));return}
  if(t==='img'){
   let src=['data-src','data-original','src'].map(k=>safe(e.getAttribute(k),url)).find(Boolean)
   if(!src)warnings.add('圖片網址無法讀取，請手動補圖。')
   blocks.push({type:src?'image':'missing',src,label:e.getAttribute('alt')||''});return
  }
  if(t==='table'){
   const rows=[...e.querySelectorAll('tr')].map(r=>[...r.children].filter(c=>c.matches('td,th')).map(c=>c.textContent.trim()))
   if(rows.length)blocks.push({type:'table',rows});return
  }
  if(t==='svg'){
   if(Number(e.getAttribute('width')||100)<28)return
   e.querySelectorAll('script,foreignObject,iframe,image,a,animate,set,animateTransform,animateMotion').forEach(x=>x.remove())
   for(const x of [e,...e.querySelectorAll('*')])for(const a of [...x.attributes])if(/^on/i.test(a.name)||(/href/i.test(a.name)&&!a.value.startsWith('#')))x.removeAttribute(a.name)
   e.setAttribute('xmlns','http://www.w3.org/2000/svg')
   blocks.push({type:'svg',svg:e.outerHTML,label:e.getAttribute('aria-label')||'SVG'});return
  }
  if(e.matches('h1,h2,h3,h4,h5,h6,summary,dt')){let tag=e.matches('h1,h2')?'h2':'h3';blocks.push({type:'text',html:'<'+tag+'>'+esc(e.textContent.trim())+'</'+tag+'>'});return}
  if(e.matches('p,blockquote,ul,ol,li,dd,figcaption')&&!e.querySelector(special)){
   if(e.textContent.trim())blocks.push({type:'text',html:e.matches('li,dd,figcaption')?'<p>'+inline(e)+'</p>':inline(e)});return
  }
  if(e.matches('a,em,strong,code')&&!e.querySelector(special)){blocks.push({type:'text',html:'<p>'+inline(e)+'</p>'});return}
  e.childNodes.forEach(x=>walk(x,depth+1))
 }
 root.childNodes.forEach(x=>walk(x))
 if(!blocks.length||(!pasted&&blocks.map(x=>x.html||x.text||'').join('').length<80))throw Error('找不到完整正文。動態網頁或限制存取的文章請改貼內文。')
 return {title:title.slice(0,400),blocks,url,warnings:[...warnings]}
}
