const api=location.origin==='https://tsy9542.github.io'?'https://medium-bridge.aptmarmot.chatgpt.site':''
import {zipSync,strToU8} from 'fflate'
import {extract,esc,safe} from './article.js'
const $=id=>document.getElementById(id)
let manual=false,pasteHTML='',timer
function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3200)}
function mode(b){manual=b;$('manual').hidden=!b;$('link').setAttribute('aria-pressed',!b);$('paste').setAttribute('aria-pressed',b);$('url').required=!b;$('body').required=b;$('url').placeholder=b?'原文網址（選填）':'https://example.com/my-article';$('privacy').textContent=b?'內文在本機處理。外部圖片會連線到圖片來源。':'網址會送至伺服器讀取公開網頁，請勿貼入私人連結。';$('status').textContent=''}
$('link').onclick=()=>mode(false);$('paste').onclick=()=>mode(true);mode(false)
$('help').onclick=$('about').onclick=()=>$('guide').showModal()
$('close').onclick=()=>$('guide').close()
$('body').oninput=()=>{pasteHTML=''}
$('body').onpaste=e=>{
 const html=e.clipboardData.getData('text/html')
 if(html&&(!$('body').value||$('body').selectionEnd-$('body').selectionStart===$('body').value.length)){
  e.preventDefault();pasteHTML=html;$('body').value=e.clipboardData.getData('text/plain')||'已貼上圖文內容'
  $('status').textContent='已保留網頁格式。編輯文字將切換為純文字模式。'
 }}
function textData(t){
 const blocks=[]
 t.split(/^```[^\n]*$/gm).forEach((part,i)=>{
 if(i%2)blocks.push({type:'code',text:part.replace(/^\n|\n$/g,'')})
 else for(let p of part.split(/\n\s*\n/))if(p.trim()){let tag=p.startsWith('## ')?'h2':'p';blocks.push({type:'text',html:'<'+tag+'>'+esc(p.trim().replace(/^## /,'')).replaceAll('\n','<br>')+'</'+tag+'>'})}
 })
 return {blocks,warnings:[],url:'',title:''}
}
$('demo').onclick=()=>{mode(false);$('url').value='https://tsy9542.github.io/medium-bridge/demo/';$('form').requestSubmit()}
$('form').onsubmit=async e=>{
 e.preventDefault();const btn=$('go');if(btn.disabled)return
 btn.disabled=true;btn.textContent='整理中…';$('status').textContent='';$('demo').disabled=true;$('paste').disabled=$('link').disabled=true
 try{
  let d, url=safe($('url').value.trim())
  if(manual&&$('url').value.trim()&&!url)throw Error('原文網址無效，請更正或清空後再試。')
  if(manual){
   if(!$('body').value.trim())throw Error('請先貼入文章內容。')
   if(($('body').value.length+pasteHTML.length)>2500000)throw Error('請分段貼入較短的內容。')
   d=pasteHTML?extract(pasteHTML,url,true):textData($('body').value);d.url=url;d.title=$('title').value.trim()||d.title
  }else{
   if(!url)throw Error('請使用完整的公開網址，例如 https://example.com/post')
   const r=await fetch(api+'/convert',{method:'POST',body:url,headers:{'X-Bridge':'1'},signal:AbortSignal.timeout(35000)})
   const result=await r.json();if(!r.ok)throw Error(result.message||'無法解析文章。');d=result
  }
  await show(d)
 }catch(err){$('status').textContent=(err.name==='TimeoutError'?'連線逾時，請改貼內文。':err.message||'無法轉換，請改貼內文。')}
 finally{btn.disabled=false;btn.textContent='轉換文章　→';$('demo').disabled=false;$('paste').disabled=$('link').disabled=false}
}
$('back').onclick=()=>{$('output').hidden=true;$('landing').hidden=false;$('story').replaceChildren();$('status').textContent='';$('form').scrollIntoView({block:'center'})}
function save(blob,n){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function button(parent,text,fn){let b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b}
const raw=src=>Uint8Array.from(atob(src.split(',')[1]),x=>x.charCodeAt(0))
async function copy(s,type='text'){
 try{
 if(type==='png')await navigator.clipboard.write([new ClipboardItem({'image/png':new Blob([raw(s)],{type:'image/png'})})])
 else if(type==='text')await navigator.clipboard.writeText(s)
 else{
 let el=document.createElement('div');el.style='position:fixed;left:-100000px';el.innerHTML=s;el.querySelectorAll('img').forEach(i=>i.replaceWith(i.alt));document.body.append(el);let plain=el.innerText;el.remove()
 await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([plain],{type:'text/plain'}),'text/html':new Blob([s],{type:'text/html'})})])
 }
 toast('已複製到剪貼簿')
 }catch{if(type==='png'){save(new Blob([raw(s)],{type:'image/png'}),'image.png');toast('已改為下載圖片')}else toast('無法複製，請允許剪貼簿存取或下載素材包。')}
}
function canvas(){let c=document.createElement('canvas');return [c,c.getContext('2d')]}
function drawTable(rows){
 const [c,g]=canvas(),cols=Math.max(...rows.map(r=>r.length))
 if(!cols||cols>14||rows.length>130)throw Error()
 let w=Math.min(380,Math.floor(1750/cols)),h=0
 g.font='18px sans-serif'
 let grid=rows.map(r=>{
 let row=r.map(t=>{let lines=[''];for(let ch of t){if(g.measureText(lines.at(-1)+ch).width>w-30)lines.push('');lines[lines.length-1]+=ch}return lines})
 let rh=Math.max(1,...row.map(x=>x.length))*28+26;h+=rh;return [row,rh]})
 if(h>5000)throw Error()
 c.width=w*cols*2;c.height=h*2;g.scale(2,2);let y=0
 grid.forEach(([row,rh],i)=>{g.fillStyle=i?i%2?'#f3f6f1':'#fff':'#12543f';g.fillRect(0,y,c.width,rh);g.font='18px sans-serif';g.fillStyle=i?'#182e25':'white';row.forEach((cell,j)=>cell.forEach((line,k)=>g.fillText(line,j*w+14,y+33+28*k)));y+=rh})
 return c.toDataURL()
}
async function raster(b){
 if(b.type==='table')return drawTable(b.rows)
 let img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer'
 img.src=b.type==='svg'?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(b.svg):b.src
 await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(reject,6000))])
 const [c,g]=canvas(),k=Math.min(b.svg?2:1,2800/Math.max(img.naturalWidth,img.naturalHeight))
 c.width=img.naturalWidth*k;c.height=img.naturalHeight*k;if(!c.width||!c.height)throw Error()
 g.drawImage(img,0,0,c.width,c.height);return c.toDataURL()
}
async function show(d){
 setupImport(d)
 let article=$('story'),index=$('index');article.replaceChildren();index.replaceChildren()
 let title=d.title?'<h1>'+esc(d.title)+'</h1>':'',html=title,files={},marks=[],count=0,codes=0,missing=0,pixels=0
 article.innerHTML=title
 const assets=d.blocks.filter(b=>['svg','table','image'].includes(b.type))
 for(let i=0;i<Math.min(assets.length,40)&&pixels<18000000;i+=5){
 $('go').textContent='整理圖片 '+(i+1)+' / '+assets.length
 await Promise.all(assets.slice(i,i+5).map(async b=>{try{b.png=await raster(b);pixels+=b.png.length}catch{}}))
 }
 for(let b of d.blocks){
 if(b.type==='text'){html+=b.html+'\n';article.insertAdjacentHTML('beforeend',b.html);continue}
 let f=document.createElement('figure'),bar=document.createElement('div');bar.className='row';f.append(bar);article.append(f)
 let n=String(++count).padStart(2,'0'),kind=({code:'程式碼',table:'表格',image:'圖片',svg:'圖表',missing:'待補素材'})[b.type],label=n+' · '+kind
 bar.textContent=label;button(index,label,()=>f.scrollIntoView({behavior:'smooth',block:'center'}))
 if(b.type==='code'){
  codes++;let p=document.createElement('pre');p.textContent=b.text;f.append(p);html+=p.outerHTML+'\n';files[n+'.txt']=strToU8(b.text);button(bar,'複製原碼',()=>copy(b.text));continue
 }
 if(b.rows)files[n+'-table.json']=strToU8(JSON.stringify(b.rows,null,2))
 let mark='〔'+label+'〕';html+='<p>'+mark+'</p>\n'
 let src=b.png||b.src
 if(src){let img=new Image();img.referrerPolicy='no-referrer';img.alt=b.label||mark;img.src=src;f.append(img)
 marks.push({mark,src:b.src||b.png,local:b.png?n+'.png':b.src})
 if(b.png){files[n+'.png']=raw(b.png);button(bar,'複製圖片',()=>copy(b.png,'png'));button(bar,'下載 PNG',()=>save(new Blob([raw(b.png)],{type:'image/png'}),n+'.png'))}
 else{missing++;let a=document.createElement('a');a.href=b.src;a.textContent='另開原圖 ↗';a.target='_blank';a.rel='noopener';bar.append(a);files[n+'-link.txt']=strToU8(b.src)}
 }else{missing++;f.append('請對照原文補上此素材。')}
 if(b.label){let cap=document.createElement('figcaption');cap.textContent=b.label;f.append(cap)}
 }
 if(d.url){
  const source='<p>原文出處 · <a href="'+esc(d.url)+'">'+esc(d.url)+'</a></p>'
  html+=source
  article.insertAdjacentHTML('beforeend',source)
 }
 function formatted(local=false){let s=html;if(local||$('embed').checked)for(let m of marks)s=s.replace('<p>'+m.mark+'</p>',()=>'<p><img style="max-width:100%" src="'+esc(local?m.local:m.src)+'" alt="'+m.mark+'"></p>');return s}
 $('copy').onclick=()=>copy(formatted(),'html')
 $('source').hidden=$('original').hidden=!d.url;$('source').onclick=()=>copy(d.url);$('original').href=d.url
 $('zip').onclick=()=>{files['index.html']=strToU8('<!doctype html><meta charset="utf-8">'+(d.url?'<link rel="canonical" href="'+esc(d.url)+'">':'')+'<title>'+esc(d.title)+'</title><article>'+formatted(true)+'</article>');if(d.url)files['source.txt']=strToU8(d.url);save(new Blob([zipSync(files,{level:1})],{type:'application/zip'}),'medium-bridge.zip')}
 $('count').textContent=codes+' 段程式碼　'+(count-codes)+' 個圖表與媒體'
 $('warnings').textContent=[...d.warnings,missing?missing+' 個素材未能轉成 PNG，請對照原文或原圖連結。':''].join(' ').trim()
 $('landing').hidden=true;$('output').hidden=false;window.scrollTo(0,0)
}

function codePictures(text){
 const [c,g]=canvas(),lines=[]
 for(const line of text.replaceAll('\t','    ').split('\n')){
  let s=''
  g.font='20px monospace'
  for(const ch of line){if(g.measureText(s+ch).width>1160){lines.push(s);s=''}s+=ch}
  lines.push(s)
 }
 const out=[]
 for(let i=0;i<lines.length;i+=55){
  const page=lines.slice(i,i+55)
  c.width=1800;c.height=(page.length*31+64)*1.5
  g.scale(1.5,1.5);g.fillStyle='#172e28';g.fillRect(0,0,c.width,c.height)
  g.fillStyle='#f5fff9';g.font='20px monospace'
  page.forEach((line,j)=>g.fillText(line,32,50+j*31))
  out.push({type:'image',png:c.toDataURL(),label:'Code'})
 }
 return out
}
function setupImport(d){
 const publish=$('publish'),status=$('publishStatus'),option=$('codePicture')
 const rights=$('rights')
 rights.checked=false
 rights.disabled=false
 publish.disabled=true
 $('sourceInfo').textContent=d.url?'文末出處與 canonical 將指向 '+d.url:'未提供來源網址，無法附上原文出處與 canonical。已發表的文章請先返回補上原文網址。'
 option.checked=false;option.parentElement.hidden=!d.blocks.some(b=>b.type==='code')
 const reset=()=>{$('ready').hidden=true;$('copyFeedback').textContent='';publish.className='primary';status.textContent='';publish.textContent='產生 Medium 匯入網址';$('share').value=''}
 reset();option.onchange=reset
 rights.onchange=()=>{publish.disabled=!rights.checked;if(!rights.checked)reset()}
 $('share').onclick=()=>$('share').select()
 const transfer=async go=>{
  const msg=$('copyFeedback')
  try{await navigator.clipboard.writeText($('share').value)}
  catch{
   $('share').focus();$('share').select()
   msg.textContent='瀏覽器未允許複製。請複製已選取的網址，再按下方連結。'
   return
  }
  msg.textContent='已複製網址，請貼入 Medium Import。'
  if(!go)return
  const target=window.open('about:blank','_blank')
  if(!target){msg.textContent='已複製網址。瀏覽器阻擋了新分頁，請按下方連結開啟。';return}
  target.opener=null
  target.location.replace($('importLink').href)
 }
 $('copyLink').onclick=()=>transfer(false)
 $('copyGo').onclick=()=>transfer(true)
 publish.onclick=async()=>{
  if(!rights.checked){status.textContent='請先確認你有權公開分享和轉載這篇文章與素材。';return}
  reset();rights.disabled=publish.disabled=option.disabled=$('back').disabled=true
  status.textContent='正在整理圖文並建立公開匯入頁…'
  try{
   const blocks=d.blocks.flatMap(b=>{
    if(b.type==='text')return {type:'text',html:b.html}
    if(b.type==='code')return option.checked?codePictures(b.text):{type:'code',text:b.text}
    return {type:b.type,png:b.png,src:b.src,label:b.label}
   })
   const body=JSON.stringify({title:d.title,url:d.url,blocks,rightsConfirmed:rights.checked})
   if(new Blob([body]).size>18000000)throw Error('文章和圖片超過 18 MB，請分段處理。')
   const r=await fetch(api+'/publish',{method:'POST',headers:{'X-Bridge':'1','Content-Type':'application/json'},body,signal:AbortSignal.timeout(65000)})
   const result=await r.json()
   if(!r.ok)throw Error(result.message||'暫存失敗')
   $('share').value=result.link;$('checkPage').href=result.link;$('ready').hidden=false
   publish.textContent='重新產生網址';publish.className='soft';$('copyGo').scrollIntoView({block:'nearest'})
   status.textContent='已嵌入 '+result.images+' 張圖片，有效至 '+new Date(result.expires).toLocaleString()+'。'+(result.issues.length?'第 '+result.issues.join('、')+' 個媒體未能擷取，已保留連結或標記，請先預覽。':'')
  }catch(e){status.textContent=e.name==='TimeoutError'?'建立網址逾時，請重試。':e.message}
  finally{rights.disabled=option.disabled=$('back').disabled=false;publish.disabled=!rights.checked}
 }
}
