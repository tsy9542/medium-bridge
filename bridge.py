import base64, html, io, json, os, re, secrets, shutil, sys, threading, webbrowser, zipfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import asyncio, urllib.request
from playwright.async_api import async_playwright
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a): return None
def resource(url):
    with urllib.request.build_opener(NoRedirect()).open(url,timeout=20) as r:
        raw=r.read(16000001)
        if len(raw)>16000000: raise ValueError('檔案過大')
        return raw,r.headers.get('Content-Type','application/octet-stream')

ROOT=Path(__file__).resolve().parent
SITE='https://tsy9542.github.io'
def normalize(url):
    u=urlsplit(url.strip())
    if u.scheme=='https' and u.netloc==SITE[8:] and u.path in ('/medium-bridge/demo','/medium-bridge/demo/','/medium-bridge/demo/index.html'):
        return SITE+'/medium-bridge/demo/'
    if u.scheme!='https' or u.netloc!=SITE[8:] or not re.fullmatch(r'/(?:en/)?blog/[a-z0-9-]+/(?:index.html)?',u.path.rstrip('/')+'/' if not u.path.endswith('index.html') else u.path):
        raise ValueError('請貼上 tsy9542.github.io 的單篇文章網址，或使用獨立示範頁。')
    return SITE+u.path.removesuffix('index.html').rstrip('/')+'/'

def convert(url):
    return asyncio.run(process(normalize(url)))

async def process(url):
    async with async_playwright() as p:
        path=os.getenv('BRIDGE_CHROME') or shutil.which('chromium') or shutil.which('google-chrome')
        try: browser=await p.chromium.launch(executable_path=path)
        except Exception:
            try: browser=await p.chromium.launch(channel='chrome')
            except Exception: browser=await p.chromium.launch(channel='msedge')
        ctx=await browser.new_context(viewport={'width':1440,'height':1080},device_scale_factor=2,service_workers='block',reduced_motion='reduce',accept_downloads=False)
        async def intercept(route):
            req=route.request
            if (req.method=='GET' and req.url.startswith(SITE+'/') and
                (req.resource_type!='document' or req.url==url) and req.resource_type in ['document','stylesheet','script','font','image','media']):
                try:
                    raw,mime=await asyncio.to_thread(resource,req.url)
                    await route.fulfill(body=raw,content_type=mime)
                except Exception: await route.abort()
            else: await route.abort()
        await ctx.route('**/*',intercept)
        page=await ctx.new_page()
        page.set_default_timeout(12000)
        response=await page.goto(url,wait_until='domcontentloaded',timeout=45000)
        if not response or response.status!=200: raise ValueError('無法讀取原文，請確認文章已公開。')
        await page.add_style_tag(content="""body header:not(.note-head),.reading-tools,body>nav,body>dialog,.privacy-banner,progress{visibility:hidden!important}
        .article-content :is(.diagram-scroll,.table-scroll){max-height:none!important;overflow:visible!important}
        .article-content figcaption{display:none!important} *{animation:none!important;transition:none!important}""")
        data=await page.evaluate((ROOT/'extract.js').read_text('utf8'))
        if not data['blocks']: raise ValueError('沒有可轉換的段落。')
        await page.evaluate("""()=>{for(const e of document.querySelectorAll('body *'))if(['fixed','sticky'].includes(getComputedStyle(e).position)&&!e.closest('.article-content'))e.style.visibility='hidden'}""")
        for i,b in enumerate(data['blocks']):
            if 'id' not in b: continue
            el=page.locator('[data-mb-id="%d"]'%i)
            try:
                if b['broken']: raise ValueError()
                if await el.evaluate("e=>e.matches('img')&&e.naturalWidth>0"):
                    png=base64.b64decode(await el.evaluate("""e=>{let c=document.createElement('canvas');let k=Math.min(1,2600/Math.max(e.naturalWidth,e.naturalHeight));c.width=e.naturalWidth*k;c.height=e.naturalHeight*k;c.getContext('2d').drawImage(e,0,0,c.width,c.height);return c.toDataURL().split(',')[1]}"""))
                else:
                    await el.evaluate("""e=>{e.scrollIntoView({block:'center'});let w=Math.max(e.scrollWidth,...Array.from(e.querySelectorAll('.diagram-scroll,.table-scroll'),x=>x.scrollWidth));if(w>e.clientWidth){e.style.minWidth=w+8+'px';e.style.maxWidth='none'}}""")
                    png=await el.screenshot(animations='disabled',timeout=7500)
                b['png']=base64.b64encode(png).decode()
            except Exception:
                data['warnings'].append('第 %d 段圖片未能擷取，請回原文確認。'%(i+1))
        await browser.close()
    return data

def bundle(data):
    buf=io.BytesIO()
    esc=html.escape
    url=esc(data['url'])
    title=esc(data['title'])
    parts=['<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="'+url+'"><title>'+title+'</title><article><h1>'+title+'</h1>']
    with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
        for n,b in enumerate(data['blocks'],1):
            stem=f'{n:03}-{b["type"]}'
            if b['type']=='text': parts.append(b['html'])
            elif b['type']=='code':
                z.writestr(stem+'.txt',b['text'])
                parts.append('<pre>'+esc(b['text'])+'</pre>')
            else:
                if b.get('table'): z.writestr(stem+'.json',json.dumps(b['table'],ensure_ascii=False,indent=2))
                if b.get('png'):
                    z.writestr(stem+'.png',base64.b64decode(b['png']))
                    parts.append(f'<img src="{stem}.png" alt="{esc(b["label"])}" style="max-width:100%">')
                else: parts.append(f'<a href="{url}">[ {stem} ]</a>')
                if b['label']: parts.append('<p><em>'+esc(b['label'])+'</em></p>')
        parts.append(f'<p>原文出處 · <a href="{url}">{url}</a></p></article>')
        z.writestr('index.html','\n'.join(parts))
        z.writestr('source.txt',data['url'])
    return buf.getvalue()

def render(data=None,token=''):
    if data: data['archive']=base64.b64encode(bundle(data)).decode()
    return (ROOT/'ui.html').read_text('utf8').replace('TOKEN_HERE',token).replace('DATA_HERE',json.dumps(data,ensure_ascii=False).replace('<',r'\u003c'))

def serve():
    token=secrets.token_urlsafe(24)
    lock=threading.Lock()
    class Handler(BaseHTTPRequestHandler):
        def send(self,status,body):
            self.send_response(status)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Frame-Options','DENY')
            self.end_headers()
            self.wfile.write(body.encode())
        def do_GET(self):
            if self.path!='/' or self.headers.get('Host')!=host:return self.send_error(404)
            self.send(200,render(token=token))
        def do_POST(self):
            if self.path!='/convert' or self.headers.get('Host')!=host or self.headers.get('Origin')!='http://'+host or self.headers.get('X-Bridge')!=token:return self.send_error(403)
            n=int(self.headers.get('Content-Length','0'))
            if not 1<=n<=2048:return self.send_error(400)
            if not lock.acquire(False):return self.send(409,'正在處理另一篇文章。')
            try:
                data=convert(self.rfile.read(n).decode())
                self.send(200,render(data,token))
            except ValueError as exc:self.send(400,str(exc))
            except Exception as exc:
                print(exc)
                self.send(500,'轉換失敗。請檢查網路和 Chrome 安裝狀態，詳情見終端機。')
            finally:lock.release()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    host='127.0.0.1:'+str(server.server_port)
    print('http://'+host,flush=True)
    webbrowser.open('http://'+host)
    server.serve_forever()
if __name__=='__main__':
    if len(sys.argv)>1:
        data=convert(sys.argv[1])
        dest=Path(sys.argv[2] if len(sys.argv)>2 else 'story.html')
        dest.write_text(render(data),'utf8')
        print(dest,[(i,b['type'],len(b.get('png',''))) for i,b in enumerate(data['blocks'],1) if b['type']!='text'],data['warnings'])
    else:serve()
