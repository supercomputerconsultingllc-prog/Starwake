// Build a portable HTML5 game. Requires only the Node.js standard library.
const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
const scripts=['cosmos','sprites','rocks','sound','profile','flight','fleet','threats','rhythm','campaign','render','radio','deck','interface']
const styles=['style','deck','radio','fleet','campaign']
function bundle(){
 const src=scripts.map(n=>read(n+'.js')).join('\n')
 const script="(()=>{\n'use strict'\n"+src+"\n})()"
 new Function(script)
 const art=fs.readFileSync(path.join(__dirname,'art','afterlight.webp')).toString('base64')
 const css=styles.map(n=>read(n+'.css')).join('\n').replace('/*ART*/',()=>art)
 const data=read('frame.html').replace('<!--ICONS-->',()=>read('icons.html')).replace('<!--DECK-->',()=>read('deck.html')).replace('/*CSS*/',()=>css).replace('/*JS*/',()=>script)
 const bytes=Buffer.byteLength(data)
 if(bytes<164*1024)throw new Error('Starwake must be at least 164 KiB')
 return data
}
module.exports={bundle}
if(require.main===module){
 const data=bundle()
 fs.writeFileSync(path.join(__dirname,'Starwake.html'),data)
 console.log('Starwake.html  '+Buffer.byteLength(data)+' bytes')
}
