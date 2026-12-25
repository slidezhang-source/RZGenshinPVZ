// Portable build. Precompiled battle sheets keep routine builds dependency-free.
const fs=require('node:fs')
const path=require('node:path')
const ROOT=path.resolve(__dirname,'..')
const read=(file,encoding='utf8')=>fs.readFileSync(path.join(ROOT,file),encoding)
async function build(){
  await require('./packposes.cjs')()
  const css=read('src/style.css')
  const html=read('index.html')
    .replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>'+css+'</style>')
    .replace(/<script src="([\w./-]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
    .replace(/(?:\.\.\/)?(assets\/(?:[\w-]+\/)*[\w-]+\.(png|webp))/g,(_,file,type)=>'data:image/'+type+';base64,'+read(file,'base64'))
  fs.mkdirSync(path.join(ROOT,'design'),{recursive:true})
  fs.writeFileSync(path.join(ROOT,'design/风起地.html'),html)
}
build()
