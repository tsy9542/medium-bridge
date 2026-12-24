import {build} from 'esbuild'
import {writeFileSync,mkdirSync} from 'node:fs'
let client=(await build({entryPoints:['client.js'],bundle:true,minify:true,write:false,platform:'browser'})).outputFiles[0].text
mkdirSync('dist/server',{recursive:true})
await build({entryPoints:['worker.js'],bundle:true,minify:true,format:'esm',platform:'browser',outfile:'dist/server/index.js',loader:{'.html':'text'},plugins:[{name:'client',setup(b){b.onResolve({filter:/client\.bundle$/},()=>({path:'client',namespace:'bundle'}));b.onLoad({filter:/.*/,namespace:'bundle'},()=>({contents:client,loader:'text'}))}}]})
