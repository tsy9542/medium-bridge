import {build} from 'esbuild'
import {writeFileSync,mkdirSync} from 'node:fs'
let client=(await build({entryPoints:['client.js'],bundle:true,minify:true,write:false,platform:'browser'})).outputFiles[0].text
mkdirSync('dist/server',{recursive:true})
await build({entryPoints:['worker.js'],bundle:true,minify:true,format:'esm',platform:'browser',outfile:'dist/server/index.js',loader:{'.html':'text'},plugins:[{name:'client',setup(b){b.onResolve({filter:/client\.bundle$/},()=>({path:'client',namespace:'bundle'}));b.onLoad({filter:/.*/,namespace:'bundle'},()=>({contents:client,loader:'text'}))}}]})
const {readFileSync}=await import('node:fs')
mkdirSync('dist/pages',{recursive:true})
writeFileSync('dist/pages/app.js',client)
writeFileSync('dist/pages/index.html',readFileSync('index.html','utf8').replace('href="/"','href="./"').replace('src="/app.js','src="./app.js').replace('<head>','<head><meta name="referrer" content="no-referrer">'))
mkdirSync('dist/pages/demo',{recursive:true})
writeFileSync('dist/pages/demo/index.html',readFileSync('demo.html'))
