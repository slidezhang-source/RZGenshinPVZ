// 生成 docs/README.md 与 docs/资源索引.csv；名单取 src/rules.js，动作与路径取当前清单。
const fs=require('node:fs'),path=require('node:path')
const data=require('./catalog-data.cjs'),{heroes,monsters,frameCount}=data.validate(),{manifest,rules}=data
const root=path.resolve(__dirname,'..','..'), exists=p=>fs.existsSync(path.join(root,p))
const summaryPage=exists('docs/catalog/风起地-角色汇总.html')?'catalog/风起地-角色汇总.html':'../design/风起地-角色汇总.html'
const actionPage=exists('docs/catalog/角色动作预览.html')?'catalog/角色动作预览.html':'../design/角色动作预览.html'
const pictures={
  mond:['codex-preview.png','preview.png','team-preview.png','mobile-preview.png'],
  liyue:['harbor-preview.png','liyue-preview.png'],
  inazuma:['inazuma-battle.png','inazuma-intel.png','inazuma-preview.png','inazuma-enemies-field.png','inazuma-enemies-preview.png'],
  sumeru:['sumeru/雨林实战.jpg','sumeru/沙漠实战.jpg'],
  fontaine:['fontaine/全员同场.jpg'], natlan:[]
}
const shot=(f)=>'../docs/media/screenshots/'+f
const rel=(p)=>p
const figExists=f=>exists('docs/media/screenshots/'+f)
const designLinks={
  sumeru:{heroes:'design/sumeru/heroes/须弥角色设计.md',enemy:'design/sumeru/enemies/须弥怪物与关卡设计.md',art:'design/sumeru/heroes/美术提示词.md',enemyArt:'design/sumeru/enemies/美术提示词.md'},
  fontaine:{heroes:'design/fontaine/heroes/枫丹角色设计.md',enemy:'design/fontaine/enemies/枫丹怪物与关卡设计.md',art:'design/fontaine/heroes/美术提示词.md',enemyArt:'design/fontaine/enemies/美术提示词.md'}
}
function poseDir(h){
  const name=manifest.roster.find(r=>r.id===h.id).name
  for(const p of ['assets/source/poses/'+name+'/','assets/'+name+'/'])if(exists(p))return '../'+p
  return '../assets/source/poses/'+name+'/'
}
function monsterArt(chapter){
  for(const p of ['assets/source/enemies/'+chapter+'/','assets/source/enemies/sumeru/','assets/source/enemies/fontaine/']){
    if((chapter==='sumeru'||chapter==='fontaine')&&exists(p))return '../'+p
  }
  return null
}
function chapterLevels(key){return rules.levels.filter(l=>rules.chapters[l.chapter].region===key)}
function esc(s){return String(s).replaceAll('|','\\|').replaceAll('\n',' ')}
let out=[]; const p=s=>out.push(s)
p('# 风起地 · 资源总目录')
p('')
p('> 由 `src/scripts/build-catalog.cjs` 从 `src/rules.js` 与 `assets/角色动作清单.json` 生成。现行状态以规则为准；历史设计稿与退役素材不参与现行统计。')
p('')
p('- [返回仓库首页](../README.md) · [基线验收报告](acceptance/T0-基线核对.md)'+(exists('archive/README.md')?' · [归档与退役索引](../archive/README.md)':''))
p(`- [现行角色与怪物汇总](${summaryPage}) · [现行动作预览](${actionPage})`)
p('- [历史须弥战斗图鉴](../archive/design/sumeru/须弥战斗图鉴.html) · [历史枫丹战斗图鉴](../archive/design/fontaine/枫丹战斗图鉴.html)')
p('- [六章资源索引 CSV](资源索引.csv)（可直接用表格软件按中文名、别名、ID 筛选）')
if(exists('docs/external/README.md'))p('- [T6 外部资料台账](external/README.md)（仓库外 46 项，独立计数，不纳入主线或发布包）')
p('')
p('## 一眼看懂状态')
p('')
p('| 项目 | 当前值 | 说明 |')
p('| --- | ---: | --- |')
p(`| 章节 / 可玩关卡 | 6 / ${rules.levels.length} | 第六章为 6-1 纳塔测试关，9 人整组解锁 |`)
p(`| 现行解锁角色 | ${heroes.items.length} | ${heroes.items.filter(h=>h.kind==='部署').length} 名部署、${heroes.items.filter(h=>h.kind==='守护').length} 名守护；按 \`levels[].unlocks\` 去重 |`)
p(`| 留档角色 | ${heroes.archived.length} | 坎蒂丝（\`candace\`，原 4-8 设计留档，现行不可部署）；多莉（\`dori\`）归 4-8 |`)
p(`| 怪物定义 | ${monsters.length} | 关卡编队 ${monsters.filter(m=>m.mode==='关卡编队').length} 种、召唤 ${monsters.filter(m=>m.mode==='召唤').length} 种；按稳定 ID 唯一 |`)
p(`| 动作清单 | ${manifest.roster.length} ID / ${frameCount} 帧 | 含坎蒂丝留档；现行 ${heroes.items.length} 人与留档各按 ID 关联 |`)
p('')
p('状态约定：**现行**指能从当前选关/选人入口使用；**测试关**指 6-1 纳塔九人；**留档**指保留资料但不参与当前部署；**历史设计稿**冻结在归档页；**退役**需有证据、替代项与恢复路径。')
if(exists('archive/aliases.json'))p(`- 同内容设计别名：**${JSON.parse(fs.readFileSync(path.join(root,'archive/aliases.json'),'utf8')).entries.length}** 对已按 blob 核对并合并，旧路径与恢复命令见[归档索引](../archive/README.md#aliases)。`)
if(exists('archive/retired/kirara/manifest.json'))p('- **退役**：绮良良（`kirara`）整组 8 件在 [archive/retired/kirara/](../archive/retired/kirara/)，不参与现行阵容、运行与图集生成。')
if(exists('archive/pending.json'))p('- **待核**：`assets/casts.png`、`assets/fontaine/salon.png`、`assets/raiden-cutin.webp`、`assets/raiden-eye.webp` 原位保留，依据与去向见[归档索引](../archive/README.md#pending)，不按搜索无结果删除。')
p('')
p('### 放置规则（新增资源先看这里）')
p('')
p('- 角色透明原画：`assets/source/poses/<设计目录>/<名>_<动作>.png`；动作清单留在 `assets/角色动作清单.json`，其中 `frames[].file` 相对 `assets/`。不要按名字猜路径。')
p('- 怪物姿态：`assets/source/enemies/<章节键>/<名>_<状态>.png`；运行图集仍在 `assets/combat/`，由 `node src/build.cjs`（含 `src/packposes.cjs`）生成，不手改。')
p('- 运行图片：`assets/runtime/{scenes,units,summons,effects,inazuma-enemies,sumeru,fontaine,natlan}/`，使用 ASCII 路径和 PNG/WebP，构建才能内嵌。')
p('- 设计稿与提示词：`docs/design/<章节键>/{heroes,enemies}/`；规范与制作记录：`docs/art/`；通用与章节截图：`docs/media/screenshots/`；历史图鉴与冻结稿：`archive/design/`；退役素材：`archive/retired/<单位ID>/`。')
p('- 新增/改名单后运行 `node src/scripts/sync-catalog-data.cjs`、`node src/scripts/sync-catalog-pages.cjs`、`node src/scripts/build-catalog.cjs` 与 `node src/build.cjs`，再运行资源检查和测试。新增展示页/旧地址跳转的规则见 [UNITS.md](../UNITS.md)。')
p('')
p('### 状态、来源与更新索引')
p('')
p('- 每个新增/迁移资源要在迁移表或本目录的对应章节登记：来源（原路径/提交/哈希）、状态（现行/测试关/留档/历史/退役/待核）、实际去向与恢复方法。只有规则或动作清单能证明其现行身份，不能按名称或“搜索无结果”判定退役。')
p('- 新增角色：先登记 `src/rules.js` 的 `heroes` 与 `levels[].unlocks`，再把各姿态放 `assets/source/poses/<设计目录>/` 并更新 `assets/角色动作清单.json` 的 `frames`；顺序、动作名与 `file` 以清单为唯一依据。')
p('- 新增怪物/效果：运行图放 `assets/runtime/` 并接 `src/scene.js` 或对应章节特效模块；画风与帧参考放 `assets/source/enemies/<章节键>/`。旧图鉴或退役证据放 `archive/`，不得放回运行目录。')
p('- 更新索引与重建：运行 `node src/scripts/sync-catalog-data.cjs` → `node src/scripts/sync-catalog-pages.cjs` → `node src/scripts/build-catalog.cjs` → `node src/build.cjs`，然后跑 `node --test src/tests/resources.test.cjs`、完整 Node 测试、`node src/check.cjs`、`node src/tests/viewport-browser.cjs` 与 `node src/tests/archive-browser.cjs`。')
p('- 提交边界：不提交本地生成的 `design/风起地.html`、`node_modules/`、缓存或临时截图。外部资料只在 [T6 台账](external/README.md) 登记，原件不放进本仓。')
p('')
p('## 中文名、别名与 ID 速查')
p('')
p('| 中文名 | 别名 | ID | 类型 | 现行状态 | 首个可用关 |')
p('| --- | --- | --- | --- | --- | --- |')
const aliases={clorinde:'克洛林德（设计名）',candace:'坎蒂斯（不采用）'}
for(const h of [...heroes.items,...heroes.archived]){
 const actual=manifest.roster.find(r=>r.id===h.id).name
 const alias=[actual!==h.name?actual:null,aliases[h.id]||null].filter(Boolean).join('；')
 p(`| [${esc(h.name)}](#hero-${h.id}) | ${esc(alias)||'—'} | \`${h.id}\` | ${h.kind} | ${h.kind==='留档'?'留档':'现行'} | ${h.kind==='留档'?'留档（原 4-8）':h.code} |`)
}
for(const m of monsters) p(`| [${esc(m.name)}](#monster-${m.id}) | — | \`${m.id}\` | ${m.family}／${m.mode} | 现行怪物定义 | ${m.stage} |`)
p('')
for(const [ci,chapter] of rules.chapters.entries()){
 const key=chapter.region, hs=heroes.items.filter(h=>h.region===key), ms=monsters.filter(m=>m.chapter===ci+1), levels=chapterLevels(key), docs=designLinks[key]
 p('<a id="'+key+'"></a>')
 p('')
 p(`## ${ci+1}. ${chapter.name} · \`${key}\``)
 p('')
 if(key==='natlan')p('> **测试关标记**：本章仅 6-1 纳塔测试关卡，九名角色整组解锁；不是六章以外的新增阵容统计。')
 p(`关卡：${levels.map(l=>`**${l.code} ${l.name}**`).join(' · ')}。`)
 p('')
 p('| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |')
 p('| --- | --- | --- | --- | ---: | --- |')
 for(const h of hs)p(`| <a id="hero-${h.id}"></a>**${h.name}** | \`${h.id}\` | ${h.kind} | ${h.code} | ${h.actions.length} | [动作预览](${actionPage}#${h.id}) · [原画目录](${poseDir(h)}) |`)
 if(warn=heroes.archived.filter(h=>h.region===key).length)p(`> 另有 ${warn} 名**留档**：坎蒂丝（\`candace\`），不计入现行名单，见下方留档区。`)
 p('')
 p('| 怪物 | ID | 类别 | 状态 | 首遇 |')
 p('| --- | --- | --- | --- | --- |')
 for(const m of ms)p(`| [${m.name}](#monster-${m.id}) | \`${m.id}\` | ${m.family} | ${m.mode} | ${m.stage} |`)
 if(!ms.length)p('| — | — | — | 无本章新增定义 | — |')
 p('')
 if(docs){
   p(`- [角色设计稿](${docs.heroes}) · [怪物与关卡设计](${docs.enemy})`)
   p(`- [角色美术提示词](${docs.art}) · [怪物美术提示词](${docs.enemyArt})`)
   p(`- [九人战斗姿态总图](design/${key}/heroes/九人战斗姿态.png)`)
   if(key==='sumeru')p('- [须弥战斗图鉴（历史冻结稿，保留原九人与坎蒂丝）](../archive/design/sumeru/须弥战斗图鉴.html)')
   if(key==='fontaine')p('- [枫丹战斗图鉴（历史冻结设计稿）](../archive/design/fontaine/枫丹战斗图鉴.html)')
   const poses=monsterArt(key); if(poses)p(`- [怪物姿态原画目录](${poses})`)
 }else{
   p('- 独立角色/怪物章节设计稿：**缺口**（执行包只提供全局 [美术提示词](art/prompts.md) 与 [战斗姿态标准](art/角色战斗姿态与技能特效设计标准.md)）；现行规则、关卡与动作分别以规则模块、动作清单和本页链接为准。')
   p('- 历史图鉴：无独立文件；通用入口和实战截图见下。')
 }
 const pics=pictures[key].filter(figExists)
 if(pics.length)p('- 截图：'+pics.map(f=>`[${path.basename(f)}](${shot(f)})`).join(' · '))
 p('')
}
p('<a id="candace"></a>')
p('')
p('## 留档角色')
p('')
p(`坎蒂丝（\`candace\`）只在原始设计、动作清单和原画中保留，\`levels[].unlocks\` 不含她。4-8 的现行角色是[多莉（\`dori\`）](${actionPage}#dori)。`)
p('')
p('| 名称 | ID | 状态 | 动作数 | 预览与原画 |')
p('| --- | --- | --- | ---: | --- |')
for(const h of heroes.archived)p(`| <a id="hero-${h.id}"></a>${h.name} | \`${h.id}\` | **留档**，现行不可部署 | ${h.actions.length} | [动作预览](${actionPage}#${h.id}) · [原画目录](${poseDir(h)}) |`)
p('')
p('## 怪物逐项索引（55 个定义）')
p('')
p('| ID | 名称 | 类型 | 首遇 | 出场/状态 |')
p('| --- | --- | --- | --- | --- |')
for(const m of [...monsters].sort((a,b)=>a.stage.localeCompare(b.stage,undefined,{numeric:true})||a.id.localeCompare(b.id)))p(`| \`${m.id}\` | <a id="monster-${m.id}"></a>${m.name} | ${m.family} | ${m.stage} | ${m.mode}${m.summonedBy?'（由 '+m.summonedBy+' 召唤）':''} |`)
p('')
p('## 展示页、历史图鉴与通用截图')
p('')
p(`- [现行角色与怪物汇总](${summaryPage}) · [现行动作预览](${actionPage})`)
p('- [须弥历史战斗图鉴](../archive/design/sumeru/须弥战斗图鉴.html)（冻结，保留原九人，不反映多莉接替坎蒂丝后的现行状态）')
p('- [枫丹历史战斗图鉴](../archive/design/fontaine/枫丹战斗图鉴.html)（历史设计稿，不代表当前数值）')
p('')
for(const f of [...pictures.mond,...pictures.liyue,...pictures.inazuma,...pictures.sumeru,...pictures.fontaine].filter(figExists))p(`- [${path.basename(f)}](${shot(f)})`)
p('')
p('- [全局美术提示词](art/prompts.md) · [角色动作生成说明](art/角色动作生成说明.md) · [角色战斗姿态与技能特效设计标准](art/角色战斗姿态与技能特效设计标准.md)')
if(exists('archive/README.md'))p('- [归档与退役索引](../archive/README.md)'+(exists('docs/acceptance/T5-验收报告.md')?' · [验收与回退](acceptance/T5-验收报告.md)':''));
else p('- 验收与回退报告待 T5 生成。')
p('')
p('> `design/` 下的 `角色动作预览.html`、`风起地-角色汇总.html`、`须弥角色设计/须弥战斗图鉴.html`、`枫丹角色设计/枫丹战斗图鉴.html` 保留轻量跳转、查询串与锚点；离线包也生成在 `design/风起地.html`。内容只维护当前副本。')
p('')
fs.writeFileSync(path.join(root,'docs/README.md'),out.join('\n'))
// machine-readable index
const q=['类型,名称,别名,ID,章节,状态,首个可用关,链接']
for(const h of [...heroes.items,...heroes.archived]){
 const actual=manifest.roster.find(r=>r.id===h.id).name, alias=[actual!==h.name?actual:null,aliases[h.id]||null].filter(Boolean).join('；')
 q.push(['角色',h.name,alias,h.id,h.regionName,h.kind==='留档'?'留档':'现行',h.kind==='留档'?'留档':h.code,actionPage+'#'+h.id].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))
}
for(const m of monsters)q.push(['怪物',m.name,'',m.id,'第'+m.chapter+'章',m.mode,m.stage,summaryPage+'#monster-'+m.id].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))
fs.writeFileSync(path.join(root,'docs/资源索引.csv'),q.join('\n')+'\n')
console.log('docs/README.md',out.length,'lines; index',q.length-1,'rows')
