// Zero-dependency portable build. Keep the sources next to this script.
const fs=require('node:fs')
const path=require('node:path')
const read=(file,encoding='utf8')=>fs.readFileSync(path.join(__dirname,file),encoding)
const meadow='data:image/png;base64,'+read('assets/meadow.png','base64')
const css=read('style.css').replaceAll('url(assets/meadow.png)','none')+'\nbody:before,#game{background-image:url('+meadow+')}';
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace(/<script src="([\w.]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
  .replace(/assets\/(cast|reinforcements|guardians|liyue)\.png/g,file=>'data:image/png;base64,'+read(file,'base64'))
fs.writeFileSync(path.join(__dirname,'风起地.html'),html)
