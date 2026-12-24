import {publish,servePage} from './imports.js'
import {safe,extract} from './article.js'
import home from './index.html'
import app from './client.bundle'
const error=(message,status=400)=>Response.json({message},{status,headers:{'Cache-Control':'no-store'}})
async function read(r,max){
 if(!r.body||+r.headers.get('content-length')>max)throw Error()
 let reader=r.body.getReader(),data='',n=0,d=new TextDecoder()
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw Error()}data+=d.decode(value,{stream:true})}
 return data+d.decode()
}
const pages='https://tsy9542.github.io'
export default {async fetch(req,env,ctx){
 const url=new URL(req.url)
 if(req.headers.get('Origin')===pages&&['/convert','/publish'].includes(url.pathname)){
  const cors={'Access-Control-Allow-Origin':pages,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Bridge','Access-Control-Max-Age':'600','Vary':'Origin'}
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  const result=await handle(req,env,ctx)
  for(const [name,value] of Object.entries(cors))result.headers.set(name,value)
  return result
 }
 return handle(req,env,ctx)
}}
async function handle(req,env,ctx){
 const u=new URL(req.url)
 if(req.method==='GET'&&['/','/app.js'].includes(u.pathname)){
  const js=u.pathname!=='/'
  return new Response(js?app:home,{headers:{'Content-Type':(js?'text/javascript':'text/html')+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; img-src https: data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}})
 }
 if(['GET','HEAD'].includes(req.method)&&u.pathname.startsWith('/import/'))return servePage(u.pathname,env.BUCKET,req.method==='HEAD')
 if(!['/convert','/publish'].includes(u.pathname)||req.method!=='POST')return error('Not found',404)
 if(req.headers.get('X-Bridge')!=='1'||(req.headers.get('Origin')&&![pages,u.origin].includes(req.headers.get('Origin'))))return error('Forbidden',403)
 if(u.pathname==='/publish'){
  let data
  try{data=JSON.parse(await read(req,18000000))}catch{return error('內容格式不符或超過 18 MB。')}
  try{return Response.json(await publish(data,u,env.BUCKET,ctx),{headers:{'Cache-Control':'no-store'}})}
  catch(e){return error(/^[一-龥]/.test(e.message)?e.message:'暫存失敗，請稍後重試。',422)}
 }
 try{
  let url=safe((await read(req,4096)).trim())
  for(let i=0;i<5;i++){
   if(!url||new URL(url).hostname===u.hostname)return error('請輸入公開文章網址，不支援內網、IP 或自訂連接埠。')
   const r=await fetch(url,{redirect:'manual',headers:{Accept:'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(12000)})
   if([301,302,303,307,308].includes(r.status)){url=safe(r.headers.get('location'),url);continue}
   if(!r.ok)return error('來源網站回傳 HTTP '+r.status+'。請改貼你有權使用的內文。',422)
   if(!/^(text\/html|application\/xhtml\+xml)/i.test(r.headers.get('content-type')||''))return error('只支援 HTML 文章，請改貼內文。')
   let raw=await read(r,2500000)
   if(/<title[^>]*>[^<]*(just a moment|access denied|captcha|verify you are human|attention required)/i.test(raw))return error('來源網站要求驗證，請改貼內文。',422)
   try{return Response.json(extract(raw,url),{headers:{'Cache-Control':'no-store'}})}catch{return error('找不到可讀的正文，請改貼文章內容。',422)}
  }
 }catch{}
 return error('無法讀取這個網址。可能是連線逾時、來源限制或頁面超過 2.5 MB，請改貼內文。',422)
}
