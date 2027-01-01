// 可重复资源验收：结构、清单、图集、嵌入汇总、本地链接/锚点、重复与登记。
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const ROOT=path.resolve(__dirname,'..')
const P=p=>path.join(ROOT,p)
const read=p=>fs.readFileSync(P(p),'utf8')
const D=require('../scripts/catalog-data.cjs')
const pages=require('../scripts/sync-catalog-pages.cjs')
const {heroes:book,monsters,frameCount}=D.validate()
const manifest=JSON.parse(read('assets/角色动作清单.json'))
const baseline=JSON.parse(read('docs/acceptance/T5-基线动作帧摘要.json'))
const migrated=JSON.parse(read('docs/acceptance/资源迁移表.json')).rows
const tracked=()=>execFileSync('git',['-c','core.quotepath=false','ls-files','-z'],{cwd:ROOT,encoding:'utf8'}).split('\0').filter(Boolean)
const sha=b=>createHash('sha256').update(b).digest('hex')
const norm=p=>p.normalize('NFC')
const lineAt=(text,index)=>text.slice(0,index).split('\n').length

function parseArrayAt(text,i){let depth=0,q='',esc=false;for(let j=i;j<text.length;j++){const c=text[j];if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c===q)q='';}else if(c==='"'||c==="'")q=c;else if(c==='[')depth++;else if(c===']'&&--depth===0)return [j+1,JSON.parse(text.slice(i,j+1))]}throw Error('未闭合的 JSON 数组：偏移 '+i)}
function atlasObject(){const ctx={};vm.runInNewContext(read('poseatlas.js')+';this.poseAtlas=poseAtlas',ctx);return ctx.poseAtlas}
function listDocs(){
 const out=['README.md','UNITS.md','AGENTS.md','角色动作预览.html','风起地-角色汇总.html','须弥角色设计/须弥战斗图鉴.html','枫丹角色设计/枫丹战斗图鉴.html']
 for(const dir of ['docs','archive'])walk(P(dir),p=>{if(/\.(md|html)$/i.test(p))out.push(path.relative(ROOT,p).split(path.sep).join('/'))})
 return [...new Set(out)]
}
function walk(dir,fn){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p,fn);else fn(p)}}
const anchors=new Map()
function githubSlug(s){return s.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/<[^>]*>/g,'').replace(/[*_`~]/g,'').trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-')}
function anchorSet(file){
 if(anchors.has(file))return anchors.get(file)
 const rel=path.relative(ROOT,file).split(path.sep).join('/'),s=fs.readFileSync(file,'utf8'),set=new Set()
 if(file.endsWith('.html')){
  for(const m of s.matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/g))set.add(m[1])
  // 两个现行页的锚点由内嵌名单在浏览器运行时创建。
  if(rel==='docs/catalog/风起地-角色汇总.html'){for(const m of monsters)set.add('monster-'+m.id);for(const h of ['monsters','sumeru-monsters','scene'])set.add(h)}
  if(rel==='docs/catalog/角色动作预览.html')for(const m of [...book.items,...book.archived])set.add(m.id)
 }else{
  for(const m of s.matchAll(/<a\s+[^>]*\bid\s*=\s*["']([^"']+)["']/g))set.add(m[1])
  let fenced=false
  for(const line of s.split('\n')){
   if(/^```/.test(line)){fenced=!fenced;continue}
   if(fenced)continue
   const m=/^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);if(m){set.add(githubSlug(m[1]));set.add(githubSlug(m[1]).replace(/[^\p{L}\p{N}_-]/gu,''))}
  }
 }
 anchors.set(file,set);return set
}
function localLinks(file,s){
 const out=[];if(file.endsWith('.html')){
  // 排除 <script> 内的模板字符串；只检查静态导航/图片属性。
  const visible=s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,m=>m.replace(/[^\n]/g,' '))
  for(const m of visible.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/g))out.push([m[1],m.index])
 }else{
  for(const m of s.matchAll(/!?\[[^\]\n]*\]\(([^)\n]+)\)/g))out.push([m[1],m.index])
 }
 return out
}
function checkLocalLinks(files){
 const errors=[];let count=0
 for(const rel of files){const file=P(rel),s=fs.readFileSync(file,'utf8')
  for(const [raw,index] of localLinks(file,s)){
   const target=raw.trim().split(/\s+/)[0].replace(/^<|>$/g,'')
   if(!target||/^(?:data:|https?:|mailto:|tel:|javascript:)/i.test(target))continue
   count++
   const hashAt=target.indexOf('#'),qAt=target.indexOf('?'),cut=Math.min(...[hashAt,qAt].filter(x=>x>=0).concat(target.length))
   let relPath=target.slice(0,cut),fragment=hashAt>=0?target.slice(hashAt+1).split('?')[0]:''
   try{relPath=decodeURIComponent(relPath);fragment=decodeURIComponent(fragment)}catch(e){}
   const targetAbs=relPath?path.resolve(path.dirname(file),relPath):file
   if(!fs.existsSync(targetAbs)){
    // 规范顺序是先单测再 build：干净检出时刻意豁免尚未生成的离线包链接，构建后由第 7 项检查。
    if(targetAbs===P('风起地.html'))continue
    errors.push(`${rel}:${lineAt(s,index)} -> ${raw}（目标不存在）`);continue
   }
   if(fragment&&/\.(md|html)$/i.test(targetAbs)&&fs.statSync(targetAbs).isFile()&&!anchorSet(targetAbs).has(fragment))errors.push(`${rel}:${lineAt(s,index)} -> ${raw}（锚点不存在）`)
  }
 }
 return {count,errors}
}

test('资源登记：596 条来源有去向，最终图片无未登记项、无意外重复',()=>{
 assert.equal(migrated.length,596);assert.equal(new Set(migrated.map(r=>r.source)).size,596)
 for(const r of migrated){assert.ok(fs.existsSync(P(r.final_path)),`迁移表终点不存在：${r.source} -> ${r.final_path}`)}
 const trackedSet=new Set(tracked()),records=new Set(migrated.map(r=>r.final_path))
 for(const r of migrated)if(r.blob_unchanged)assert.ok(records.has(r.final_path))
 // 路径碰撞：大小写折叠 + Unicode NFC 后不得同键不同路径。
 const keys=new Map()
 for(const f of trackedSet){const k=norm(f).toLowerCase();if(keys.has(k)&&keys.get(k)!==f)throw Error(`路径碰撞：${keys.get(k)} / ${f}`);keys.set(k,f)}
 assert.equal(keys.size,trackedSet.size)
 const expected=new Set(migrated.map(r=>r.final_path).filter(p=>/\.(png|webp|jpg|jpeg|gif)$/i.test(p)))
 expected.add('assets/runtime/units/portraits.webp')
 expected.add('docs/media/screenshots/portrait-comparison.webp')
 for(const id of ['ayaka','mavuika','raiden','keqing','furina','arlecchino','yae','ayato','kokomi','navia','neuvillette'])expected.add('docs/media/screenshots/'+id+'-fx.gif')
 expected.add('assets/runtime/natlan/enemies.webp')
 expected.add('assets/runtime/natlan/abyss.png')
 expected.add('assets/runtime/effects/zhongli-meteor.png')
 expected.add('assets/runtime/scenes/title.webp')
 for(const p of [
   'assets/source/poses/丝柯克/丝柯克_待机.png',
   'assets/source/poses/丝柯克/丝柯克_霜斩.png',
   'assets/source/poses/丝柯克/丝柯克_汲取.png',
   'assets/source/poses/丝柯克/丝柯克_寂灭.png',
   'assets/source/poses/胡桃/胡桃_安神秘法.png',
   'assets/runtime/natlan/skirk.png',
   'assets/combat/skirk.webp',
   'assets/runtime/fontaine/singer.png',
   'assets/source/poses/芙宁娜/芙宁娜_白待机.png',
   'assets/source/poses/芙宁娜/芙宁娜_白起手.png',
   'assets/source/poses/芙宁娜/芙宁娜_白狂欢.png',
 ])expected.add(p)
 for(const id of D.rules.trial.roster){
   expected.add('assets/combat/'+id+'.webp')
   for(const frame of book.manifestById.get(id).frames)expected.add('assets/'+frame.file)
 }
 const actual=tracked().filter(p=>/\.(png|webp|jpg|jpeg|gif)$/i.test(p))
 assert.deepEqual([...new Set(actual)].sort(),[...expected].sort(),'新增未登记图片或登记项缺文件')
 const seen=new Map()
 for(const f of actual){const h=sha(fs.readFileSync(P(f)));assert.ok(!seen.has(h),`意外重复图片：${seen.get(h)} / ${f}`);seen.set(h,f)}
 assert.equal(actual.length,519)
})

test('动作清单：59 个 ID、309 帧，按基线顺序不缺帧，路径与地区元数据一致',()=>{
 assert.equal(manifest.roster.length,59);assert.equal(frameCount,309)
 assert.equal(manifest.width,768);assert.equal(manifest.height,512);assert.deepEqual(manifest.pivot,[384,467])
 assert.deepEqual(manifest.roster.map(r=>r.id),[...baseline.roster.map(r=>r.id),...D.rules.trial.roster])
 const byId=new Map(manifest.roster.map(r=>[r.id,r])),used=new Set()
 for(const snap of [...baseline.roster,
  {id:'bennett',actions:['待机','蓄势','点赞']},
  {id:'escoffier',actions:['待机','起手','普攻']},
  {id:'kazuha',actions:['待机','跃起','下落斩']}]){
  const r=byId.get(snap.id),first=heroesFirst(r.id)
  assert.deepEqual(r.frames.map(f=>f.action),snap.actions,`缺帧或动作顺序变化：${snap.id}`)
  assert.equal(r.status,first?'current':'archived')
  assert.equal(r.code,first?first.code:'留档')
  assert.equal(r.regionKey,first?first.region:D.ARCHIVED[r.id].region)
  for(const f of r.frames){
   assert.ok(f.file.startsWith('source/poses/'),`清单文件不在唯一原画源：${snap.id}/${f.action} -> ${f.file}`)
   assert.ok(fs.existsSync(P('assets/'+f.file)),`清单缺图：${r.id}/${f.action} -> ${f.file}`)
   assert.ok(!used.has(f.file),`同一帧被登记两次：${f.file}`);used.add(f.file)
  }
 }
 for(const h of [...book.items,...book.archived])assert.ok(byId.has(h.id),'规则角色未进动作清单：'+h.id)
 function heroesFirst(id){return book.items.find(h=>h.id===id)||null}
})

test('角色立绘与现行名单一致，裁切框与眼睛定位均在画布内',()=>{
 const {src,frames}=atlasObject().portraits
 assert.equal(src,'assets/runtime/units/portraits.webp')
 assert.deepEqual(Object.keys(frames),book.items.map(h=>h.id))
 for(const [id,[sx,sy,sw,sh,ex,ey]] of Object.entries(frames)){
   const f=book.manifestById.get(id).frames.find(f=>f.action==='待机'||f.action==='驻守')
   const [x,y,w,h]=f.bounds
   assert.ok(x>=0&&y>=0&&x+w<=manifest.width&&y+h<=manifest.height,id)
   assert.ok(sx>=0&&sy>=0&&ex>0&&ey>0&&ex<sw&&ey<sh,id)
   assert.equal(ex,Math.round((f.eyes[0]-x)*sw/w),id)
   assert.equal(ey,Math.round((f.eyes[1]-y)*sh/h),id)
 }
})

test('图集与清单一一对应，所有图集文件存在且帧映射一致',()=>{
 const atlas=atlasObject(),sheets=atlas.sheets,ids=manifest.roster.map(r=>r.id)
 assert.deepEqual(Object.keys(sheets),ids)
 const files=new Set(),want=new Set()
 for(const r of manifest.roster){
  const s=sheets[r.id],fn=r.id+'.'+(r.ext||'webp')
  assert.equal(s.src,'assets/combat/'+fn,`图集来源错配：${r.id}`)
  assert.ok(fs.existsSync(P(s.src)),`图集缺失：${s.src}`)
  assert.ok(fs.statSync(P(s.src)).size>100,`图集空文件：${s.src}`)
  assert.deepEqual(Object.keys(s.frames),r.frames.map(f=>f.action),`图集缺帧：${r.id}`)
  files.add(fn);want.add(fn)
 }
 assert.deepEqual(fs.readdirSync(P('assets/combat')).sort(),[...want].sort(),'combat 目录含未登记/多余图集')
 assert.equal(files.size,59)
})

test('汇总和预览内嵌数据与 rules.js / 动作清单同步，74 定义无遗漏或重复',()=>{
 const preview=read('docs/catalog/角色动作预览.html'),m=preview.match(/const roster=\/\* roster:start \*\/[\s\S]*?\/\* roster:end \*\//)
 assert.ok(m,'预览缺少 roster 标记');const embedded=JSON.parse(m[0].replace(/^const roster=\/\* roster:start \*\/|\/\* roster:end \*\/$/g,''))
 assert.deepEqual(embedded,pages.previewRoster(),'预览 roster 过期：重新运行 sync-catalog-pages.cjs')
 assert.equal(embedded.length,59);assert.equal(embedded.reduce((n,r)=>n+r.frames.length,0),309)
 assert.deepEqual(embedded.filter(r=>r.status==='archived').map(r=>r.id).sort(),['candace','kachina'])
 const summary=read('docs/catalog/风起地-角色汇总.html'),g=summary.match(/<script id="catalog-generated-data" type="application\/json">([\s\S]*?)<\/script>/)
 assert.ok(g,'汇总缺少生成数据');const generated=JSON.parse(g[1])
 const plain=x=>JSON.parse(JSON.stringify(x))
 assert.deepEqual(generated.pairedHeroes.map(h=>[h.id,h.level]),[['bennett','1-5'],['kazuha','3-5'],['escoffier','5-3']])
 for(const h of generated.pairedHeroes)assert.equal(summary.split('id="hero-'+h.id+'"').length,2)
 assert.deepEqual(generated.natlanHeroes,plain(pages.natlanHeroes()),'纳塔生成数据过期')
 assert.deepEqual(generated.otherHeroes,plain(pages.otherHeroes()),'其他阵营生成数据过期')
 assert.deepEqual(generated.fontaineMonsters,plain(pages.fontaineMonsters()),'枫丹怪物生成数据过期')
 assert.equal(generated.natlanHeroes.length,9);assert.equal(generated.otherHeroes.length,1);assert.equal(generated.fontaineMonsters.length,15)
 assert.deepEqual(generated.guardNames,book.items.filter(h=>h.kind==='守护').map(h=>h.name))
 let baseStart=summary.indexOf('const monsters=[');let [baseEnd,base]=parseArrayAt(summary,summary.indexOf('[',baseStart))
 let moreStart=summary.indexOf('monsters.push(...[',baseEnd);let [moreEnd,more]=parseArrayAt(summary,summary.indexOf('[',moreStart))
 assert.ok([...base,...more,...generated.fontaineMonsters].every(m=>!m.chapters.includes('6')))
 assert.equal(base.length,24);assert.equal(more.length,16)
 assert.deepEqual(generated.natlanMonsters,plain(pages.natlanMonsters()))
 assert.equal(generated.natlanMonsters.length,19)
 const ids=[...base,...more,...generated.fontaineMonsters,...generated.natlanMonsters].map(m=>m.id)
 assert.equal(ids.length,74);assert.equal(new Set(ids).size,74)
 assert.deepEqual([...ids].sort(),monsters.map(m=>m.id).sort())
 assert.match(summary,/<section id="natlan"/);assert.match(summary,/<section id="other"/)
 assert.equal((summary.match(/<tr id="hero-(?:kinich|kachina|mualani|xilonen|mavuika|ororon|citlali|iansan|chasca|skirk)"/g)||[]).length,10)
 assert.ok(!summary.includes('五章可用 45 名')&&!summary.includes('四章共 40 种')&&!summary.includes('怪物汇总<small>40</small>'),'汇总仍有过期统计')
 const catalog=read('docs/README.md')
 assert.match(catalog,/\| 现行解锁角色 \| 57 \|/);assert.match(catalog,/\| 怪物定义 \| 74 \|/)
 assert.match(catalog,/动作清单 \| 59 ID \/ 309 帧/)
})

test('本地 Markdown/HTML 链接与锚点全部可解析',()=>{
 const {count,errors}=checkLocalLinks(listDocs())
 if(errors.length)throw Error('共有 '+errors.length+' 条局部断链：\n'+errors.slice(0,30).join('\n'))
 assert.ok(count>300,'本地链接检查覆盖数偏低：'+count)
})

test('破坏样例：坏链接会指出源文件、行号与目标',()=>{
 const tmp=fs.mkdtempSync(path.join(ROOT,'tests','.resource-selftest-'))
 try{fs.writeFileSync(path.join(tmp,'README.md'),'# 样例\n\n[故意坏链](./not-found-target.md)\n')
  const rel=path.relative(ROOT,path.join(tmp,'README.md')).split(path.sep).join('/')
  const {errors}=checkLocalLinks([rel])
  assert.equal(errors.length,1,errors.join('\n'))
  assert.match(errors[0],/\.resource-selftest-[^/]+\/README\.md:3/)
  assert.match(errors[0],/not-found-target\.md/)
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})

test('离线包（构建后）不残留本地 assets 外链',t=>{
 if(!fs.existsSync(P('风起地.html')))return t.skip('尚未构建：先运行 node build.cjs')
 const s=read('风起地.html'),local=/assets\/(?:[\w-]+\/)*[\w-]+\.(?:png|webp|jpg)/g
 const left=s.match(local)||[];assert.deepEqual(left.slice(0,10),[],'离线包残留本地图片路径')
 assert.equal(s.match(/<img[^>]+src="(?!data:image\/|#)/g),null,'离线包有外链图片')
 const assets=new Set()
 for(const [,js] of read('index.html').matchAll(/<script src="([\w.]+)"><\/script>/g)){
   for(const [file] of read(js).matchAll(/assets\/(?:[\w-]+\/)*[\w-]+\.(?:png|webp)/g))assets.add(file)
 }
 // Compare the actual embedded bytes, so replacing many legacy sheets with one
 // shared atlas cannot hide an omitted or stale image.
 const embedded=new Set([...s.matchAll(/data:image\/(?:png|webp);base64,([A-Za-z0-9+/=]+)/g)].map(m=>sha(m[1])))
 for(const path of assets)assert.ok(embedded.has(sha(fs.readFileSync(P(path),'base64'))),'离线包缺图或未更新 '+path)
 assert.ok(!s.includes('assets/source/'),'离线包不应引用原画归档目录')
})
