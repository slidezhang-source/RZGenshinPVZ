// Portable build. Precompiled battle sheets keep routine builds dependency-free.
const fs=require('node:fs')
const path=require('node:path')
const read=(file,encoding='utf8')=>fs.readFileSync(path.join(__dirname,file),encoding)
async function build(){
  await require('./packposes.cjs')()
  const css=read('style.css')
  const html=read('index.html')
    .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
    .replace(/<script src="([\w.]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
    .replace(/assets\/(?:[\w-]+\/)*[\w-]+\.(png|webp)/g,(file,type)=>'data:image/'+type+';base64,'+read(file,'base64'))
  fs.mkdirSync(path.join(__dirname,'design'),{recursive:true})
  fs.writeFileSync(path.join(__dirname,'design/风起地.html'),html)
}
build()
