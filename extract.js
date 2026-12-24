async () => {
 const root=document.querySelector('article .article-content') || document.querySelector('article');
 if(!root) throw Error('找不到文章正文，請使用單篇筆記網址。');
 const title=document.querySelector('article h1')?.innerText||document.title;
 const blocks=[], warnings=[];
 root.querySelectorAll('details').forEach(e=>e.open=true);
 root.querySelectorAll('img').forEach(e=>e.loading='eager');
 await Promise.race([Promise.allSettled([document.fonts.ready,...Array.from(root.querySelectorAll('img'),i=>i.decode())]),new Promise(r=>setTimeout(r,6000))]);
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const skip='script,style,template,noscript,nav,button,input,select,textarea,.term-help,.reading-tools,.outline,.note-head,.more-notes,[hidden],[aria-hidden=true]';
 const special='pre,figure,table,canvas,img,svg,video,iframe,[role=img]';
 function inline(el){
  if(el.nodeType===3)return esc(el.data);
  if(el.nodeType!==1||el.matches(skip))return '';
  const tag=el.localName;
  if(tag==='br')return '<br>';
  const body=Array.from(el.childNodes,inline).join('');
  if(tag==='a'&&/^https?:/.test(el.href))return '<a href="'+esc(el.href)+'">'+body+'</a>';
  if(['b','strong','i','em','code','s','sub','sup','li','ol','ul','blockquote','p'].includes(tag))return '<'+tag+'>'+body+'</'+tag+'>';
  return body;
 }
 function walk(e){
  if(e.nodeType===3){if(e.data.trim())blocks.push({type:'text',html:'<p>'+esc(e.data.trim())+'</p>'});return}
  if(e.nodeType!==1||e.matches(skip))return;
  if(e.matches('figure.snippet,pre')||e.matches('figure')&&e.querySelector('pre')&&!e.querySelector('img,canvas')){
   const pre=e.matches('pre')?e:e.querySelector('pre');
   if(pre){
    blocks.push({type:'code',text:(pre.querySelector('code')||pre).textContent,lang:e.querySelector('figcaption span')?.innerText||'Code'});
    return;
   }
  }
  if(e.matches('iframe,video,audio')){
   warnings.push('外嵌媒體改成原文連結');
   blocks.push({type:'text',html:'<p><a href="'+esc(location.href)+'">↗ '+esc(e.title||document.title)+'</a></p>'});return;
  }
  if(e.matches(special)){
   const img=e.matches('img')?e:e.querySelector('img');
   const kind=e.matches('table')?'table':img?'image':'chart';
   const label=e.querySelector('figcaption')?.innerText||img?.alt||e.getAttribute('aria-label')||e.querySelector('[aria-label]')?.getAttribute('aria-label')||'';
   const id=blocks.length;
   e.setAttribute('data-mb-id',id);
   let src=img?.currentSrc||img?.src||'';
   if(!/^https?:/.test(src))src='';
   if(e.querySelector('button,input,select')||e.matches('canvas'))warnings.push('互動圖表僅保留目前畫面');
   const table=e.matches('table')?Array.from(e.rows,r=>Array.from(r.cells,c=>c.innerText)):null;
   blocks.push({type:kind,id,label,src,table,broken:!!img&&!img.naturalWidth});return;
  }
  if(e.matches('h1,h2,h3,h4,h5,h6,summary,dt')){
   const h=e.matches('h1,h2')?'h2':'h3';
   blocks.push({type:'text',html:'<'+h+'>'+esc(e.innerText)+'</'+h+'>'});return;
  }
  if(e.matches('hr')){blocks.push({type:'text',html:'<hr>'});return}
  if(e.matches('p,ul,ol,blockquote,dd,li')&&!e.querySelector(special)){
   if(e.textContent.trim())blocks.push({type:'text',html:e.matches('dd,li')?'<p>'+inline(e)+'</p>':inline(e)});return
  }
  if(e.matches('a,strong,em,code')&&!e.querySelector(special)){blocks.push({type:'text',html:'<p>'+inline(e)+'</p>'});return}
  e.childNodes.forEach(walk);
 }
 root.childNodes.forEach(walk);
 return {title,blocks,warnings:[...new Set(warnings)],url:location.href};
}
