import {safe,esc} from './article.js'
import {parseHTML} from 'linkedom'
const TTL=86400000
const headers={'X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
const kinds=['image/png','image/jpeg','image/webp','image/gif']
const ext=['png','jpg','webp','gif']
function imageType(a){
 const hex=Array.from(a.slice(0,12),x=>x.toString(16).padStart(2,'0')).join('')
 if(hex.startsWith('89504e470d0a1a0a'))return 0
 if(hex.startsWith('ffd8ff'))return 1
 if(/^52494646.{8}57454250/.test(hex))return 2
 if(/^474946383[79]61/.test(hex))return 3
 return -1
}
async function fetchImage(src,host){
 let url=safe(src)
 for(let n=0;n<4&&url;n++){
  if(new URL(url).hostname===host)break
  const r=await fetch(url,{redirect:'manual',headers:{Accept:kinds.join(',')},signal:AbortSignal.timeout(8000)})
  if([301,302,303,307,308].includes(r.status)){url=safe(r.headers.get('location'),url);continue}
  if(!r.ok||!r.body||Number(r.headers.get('content-length'))>4500000)break
  let a=[],size=0
  for await(const chunk of r.body){size+=chunk.length;if(size>4500000)throw Error();a.push(chunk)}
  return new Uint8Array(await new Blob(a).arrayBuffer())
 }
 throw Error()
}
export function clean(raw){
 const doc=parseHTML('<html><body>'+raw+'</body></html>').document
 function walk(el,depth){
  if(depth>60)return ''
  if(el.nodeType===3)return esc(el.data.replace(/[\r\n\t]+/g,' '))
  if(el.nodeType!==1)return ''
  const tag=el.localName
  if(['script','style','iframe','object','form','svg','math','template'].includes(tag))return ''
  if(tag==='br')return '<br>'
  let body=[...el.childNodes].map(c=>walk(c,depth+1)).join('')
  if(!body.replace(/<[^>]*>/g,'').replace(/[\s\u200b\ufeff]/g,''))return ''
  if(['p','h2','h3','li','blockquote'].includes(tag)){
   body=body.replace(/^(?:\s|<br>)+|(?:\s|<br>)+$/g,'').replace(/(?:<br>\s*){2,}/g,'<br>')
  }
  if(tag==='a'){
   const href=safe(el.getAttribute('href'))
   if(href)return '<a rel="nofollow noopener" href="'+esc(href)+'">'+body+'</a>'
  }
  return ['p','h2','h3','em','strong','b','i','code','ul','ol','li','s','sup','sub','blockquote'].includes(tag)?'<'+tag+'>'+body+'</'+tag+'>':body
 }
 return [...doc.body.childNodes].map(e=>walk(e,0).trim()).join('')
}
// Avoid pre blocks: some importers flatten literal LF and append an empty pre.
export function importCode(text){
 const lines=String(text).replace(/\r\n?/g,'\n').split('\n')
 const first=lines.findIndex(line=>line.trim())
 if(first===-1)return ''
 let end=lines.length
 while(!lines[end-1].trim())end--
 const rows=lines.slice(first,end).map(line=>{
  if(!line.trim())return ''
  const value=esc(line.replace(/\t/g,'    ')).replace(/^ +| {2,}/g,spaces=>'&#160;'.repeat(spaces.length))
  return '<code>'+value+'</code>'
 })
 return '<p>'+rows.join('<br>')+'</p>'
}
async function sweep(bucket){
 const list=await bucket.list({prefix:'imports/',limit:100})
 const old=list.objects.filter(o=>Number(o.key.split('/')[1])<=Date.now()).map(o=>o.key)
 if(old.length)await bucket.delete(old)
}
export async function publish(data,u,bucket,ctx){
 if(data?.rightsConfirmed!==true)throw Error('請先確認你擁有文章與素材的公開分享及轉載權限。')
 const {blocks}=data
 if(!Array.isArray(blocks)||!blocks.length||blocks.length>3000)throw Error('文章過長或沒有正文。')
 if(!bucket)throw Error('暫存服務尚未啟用，請稍後再試。')
 const origin=safe(String(data.url||'')),title=esc(String(data.title||'').trim().replace(/\s+/g,' ').slice(0,400))
 if(data.url&&!origin)throw Error('原文網址無效，請重新確認。')
 const expires=Date.now()+TTL,id=expires+'-'+crypto.randomUUID(),prefix='imports/'+expires+'/'+id+'/',link=u.origin+'/import/'+id
 const assets=[],parts=[],issues=[]
 let total=0
 for(const b of blocks){
  if(b.type==='text'){
   let block=clean(String(b.html))
   // Keep an opening disclosure in regular body text, not an italic subtitle.
   if(!parts.length)block=block.replace(/^<p><em>((?:Disclosure|AI 使用說明)[^<]*)<\/em><\/p>$/i,'<p>$1</p>')
   if(block)parts.push(block)
   continue
  }
  if(b.type==='code'){const block=importCode(b.text||'');if(block)parts.push(block);continue}
  if(assets.length>=40)throw Error('一篇最多可處理 40 張圖片。')
  const i=assets.length+1
  assets.push({b,i,idx:parts.length})
  parts.push('')
 }
 for(let n=0;n<assets.length;n+=4)await Promise.all(assets.slice(n,n+4).map(async({b,i,idx})=>{
  let buf
  try{
   if(typeof b.png==='string'&&b.png.startsWith('data:image/png;base64,')){
    buf=Uint8Array.from(atob(b.png.slice(22)),x=>x.charCodeAt(0))
   }else if(b.src)buf=await fetchImage(b.src,u.hostname)
   const type=imageType(buf)
   if(type<0||buf.length<24||buf.length>4500000)throw Error()
   total+=buf.length
   if(total>12500000)throw Error()
   const key=i+'.'+ext[type]
   await bucket.put(prefix+key,buf,{httpMetadata:{contentType:kinds[type]}})
   parts[idx]='<figure><img src="'+link+'/'+key+'" alt="'+esc(String(b.label||'').slice(0,500))+'"></figure>'
  }catch{
   issues.push(i)
   const src=safe(b.src||'')||origin
   const msg=esc(b.label||'')||'Media '+i
   parts[idx]=src?'<p><a href="'+esc(src)+'">'+msg+' ↗</a></p>':'<p>〔'+msg+'〕</p>'
  }
 }))
 if(total>12500000)throw Error('圖片合計超過 12 MB，請縮小圖片或分篇匯入。')
 if(!parts.length||(assets.length&&assets.length===issues.length&&assets.length===parts.length))throw Error('沒有可匯入的內容。')
 if(origin)parts.push('<p>原文出處 · <a href="'+esc(origin)+'">'+esc(origin)+'</a></p>')
 const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>'+title+'</title><meta property="og:type" content="article"><meta property="og:title" content="'+title+'">'+(origin?'<link rel="canonical" href="'+esc(origin)+'"><meta property="og:url" content="'+esc(origin)+'">':'')+'<style>article{max-width:740px;margin:50px auto;padding:0 20px;font:19px/1.7 Georgia,serif;overflow-wrap:anywhere}img{max-width:100%;height:auto}figure{margin:24px 0}code{font:0.88em/1.6 monospace;overflow-wrap:anywhere;background:#f1f4f3}h1,h2,h3{line-height:1.25}</style></head><body><article>'+(title?'<h1>'+title+'</h1>':'')+parts.join('')+'</article></body></html>'
 await bucket.put(prefix+'index.html',html,{httpMetadata:{contentType:'text/html; charset=utf-8'}})
 ctx?.waitUntil(sweep(bucket).catch(()=>{}))
 return {link,expires,issues:issues.sort((a,b)=>a-b),images:assets.length-issues.length}
}
export async function servePage(path,bucket,head){
 const match=path.match(/^\/import\/((\d{13})-[a-f0-9-]{36})(?:\/(\d{1,2}\.(?:png|jpg|gif|webp))?)?$/)
 if(!match)return new Response('Not found',{status:404,headers})
 const [,id,expires,asset]=match
 if(Number(expires)<=Date.now())return new Response('This import link has expired.',{status:410,headers})
 const key='imports/'+expires+'/'+id+'/'+(asset||'index.html')
 const file=head?await bucket.head(key):await bucket.get(key)
 if(!file)return new Response('Not found',{status:404,headers})
 return new Response(head?null:file.body,{headers:{...headers,'Content-Type':file.httpMetadata.contentType,'Content-Length':String(file.size)}})
}
