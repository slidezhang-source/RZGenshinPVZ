// 将 rules.js + 动作清单推导出的展示数据嵌入两个现行页面。
// 运行后不会依赖 file:// 下的 JSON fetch；文件路径变化后重新运行即可。
const fs=require('node:fs')
const data=require('./catalog-data.cjs'),{heroes,monsters}=data.validate(),rules=data.rules
const files={preview:'docs/catalog/角色动作预览.html',summary:'docs/catalog/风起地-角色汇总.html'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const EL={grass:'草',geo:'岩',water:'水',fire:'火',electro:'雷',ice:'冰',wind:'风'}
const WEAPON={claymore:'双手剑',polearm:'长枪',catalyst:'法器',sword:'单手剑',bow:'弓'}
const ROLE={kinich:'草系吐息',kachina:'岩系前排',mualani:'水系冲浪',xilonen:'岩系辅助',mavuika:'火系终结技',ororon:'雷系弹射',citlali:'冰系护盾',iansan:'雷系增伤',chasca:'风系连射',skirk:'冰系终结技'}
const WEAK={
 bubbleFoal:'读条 1.3 秒后泡弹落格；用击退、护盾或提前击杀保护被锁定者。',shellCrab:'护甲耗尽后永久提速 60%；破甲前留好控制或护盾。',
 ballOctopus:'两腕间隔 0.4 秒连击，需前排承伤或用护盾吸收。',bubbleStallion:'对同列三路各 95 伤；不要把关键角色摆成同列。',
 galeRogue:'走满 1 格后跃出最多 2 格；定身可让其跃斩落空。',tideRogue:'横扫释放时命中同路前方 2 格；蓄力期间打断或前置护盾。',
 taintedSpout:'永久水附身且免疫水伤；改用火、冰、雷或物理处理。',taintedCrusher:'半血以下重拳强化为 255 并波及邻格；起手时压血或保盾。',
 recordHound:'走一格后提速 85% 持续 3 秒；提前拦截或用控制。',clockAmp:'令周围 3×3 其他机关加速增伤 45%；优先集中击杀。',
 geoProbe:'锁定同路前方第二名角色；分散站位或先清除。',builderMek:'为周围缺甲机关修复最多 150 护甲；优先集火或打断。',
 assaultMek:'对带普通盾或玉璋盾的目标伤害翻倍；无盾承伤或拆盾前预判。',suppressionMek:'同路连续三发各 70 伤；护盾、治疗并避免残血硬接。',
 annihilationMek:'贯穿同路前方 3.5 格，每名角色 190 伤；分散站位并打断。'
}
const COLORS={原海异种:'#2c93ad',丘丘游侠:'#6c849b',发条机关:'#9d7639',特化机关:'#a44f4c',浊水幻灵:'#4368a5'}
function pageExisting(paths){for(const p of paths)if(fs.existsSync(p))return p;throw new Error('找不到图像：'+paths.join(' / '))}
function fontaineMonsters(){
 return monsters.filter(m=>m.chapter===5).map(m=>{
  const e=rules.enemies[m.id],name=m.name
  const dir=fs.existsSync('assets/source/enemies/fontaine')?'assets/source/enemies/fontaine':'枫丹怪物设计/姿态'
  const atk=pageExisting([dir+'/'+name+'_出招.png'])
  const move=[dir+'/'+name+'_行进.png',dir+'/'+name+'_悬停.png'].find(p=>fs.existsSync(p))
  if(!move)throw new Error('找不到怪物第二帧：'+name)
  const sc=e.secondsPerCell||[5,5],pace=sc[0]===sc[1]?String(sc[0]):sc[0]+'～'+sc[1]
  const detail=e.cast!==undefined?`蓄力 ${e.cast} 秒，冷却 ${e.cd} 秒，每只最多 ${e.uses??'—'} 次。`:'被动技能，无蓄力与冷却。'
  return {id:m.id,name,family:m.family,stage:m.stage,chapters:m.chapters,mode:m.mode,hp:e.hp,armor:e.armor,dps:e.dps,pace,
    skill:e.skill,rule:e.description,weak:WEAK[m.id]||'对照技能描述选择击退、打断或护盾。',
    detail,role:m.family,color:COLORS[m.family]||'#53799c',images:['../../'+move,'../../'+atk],
    imagesBase:['../../'+move,'../../'+atk],counters:{},sign:e.sign||'',cast:e.cast,cd:e.cd,uses:e.uses,air:false}
 })
}
function natlanMonsters(){
 return monsters.filter(m=>m.chapter===6).map(m=>{
  const e=rules.enemies[m.id],el=rules.elements[e.immuneElement]
  return {...m,hp:e.hp,armor:e.armor,dps:e.dps,pace:e.secondsPerCell[0],skill:e.skill,
   rule:(el?'免疫'+el.name+'伤和'+el.name+'附着。':'')+e.description,weak:e.counter,
   detail:e.ward?'深渊护盾 '+e.ward.amount+' 点，破盾当击免伤。':'蓄力 '+e.cast+' 秒，'+(e.cd?'冷却 '+e.cd+' 秒，最多 '+e.uses+' 次。':'仅一次。'),
   abyss:rules.natlanArt[m.id].sheet==='abyssMobs'||undefined,role:m.family,color:el?.color||'#a64b26',frames:rules.natlanArt[m.id].frames,
   counters:{},sign:e.sign,air:!!e.air}
 })
}
function heroDetail(h,byId,note){
 const r=rules.heroes[h.id],art=byId.get(h.id)
 return {id:h.id,name:h.name,el:EL[r.element]||r.element,role:ROLE[h.id],title:r.title,weapon:WEAPON[r.weapon]||r.weapon,
  cost:r.price,hp:r.hp,cd:r.cooldown,limit:r.limit===undefined?'不限':String(r.limit),level:h.code,kind:h.kind,regionName:h.regionName,
  description:r.description,frames:art.frames.map(f=>({action:f.action,file:f.file})),note}
}
function natlanHeroes(){
 const byId=new Map(data.manifest.roster.map(r=>[r.id,r]))
 const current=heroes.items.filter(h=>h.region==='natlan').map(h=>heroDetail(h,byId,h.code+' 起可用，数值与机制取自 rules.js。'))
 const archived=heroes.archived.filter(h=>h.region==='natlan').map(h=>heroDetail(h,byId,`原 ${h.origCode} 纳塔设计留档，现行不可部署；数值与动作保留。`))
 return [...current,...archived]
}
function otherHeroes(){
 const byId=new Map(data.manifest.roster.map(r=>[r.id,r]))
 return heroes.items.filter(h=>h.region==='other').map(h=>heroDetail(h,byId,h.code+' 起可用，阵营归属「其他」（不计为纳塔户口，深渊护盾每击削 1 点），数值与机制取自 rules.js。'))
}
function previewRoster(){
 const {items,archived}=data.heroIndex(),byId=new Map(data.manifest.roster.map(r=>[r.id,r]))
 return [...items,...archived].map(h=>{
  const r=byId.get(h.id)
  return {id:h.id,name:h.name,code:h.code,regionName:h.regionName,kind:h.kind,status:h.kind==='留档'?'archived':'current',order:h.order||null,
   weapon:r.weapon||h.weapon||null,frames:r.frames.map(f=>({action:f.action,file:f.file}))}
 })
}
function heroRowHtml(x,tone){
 const src='../../assets/'+x.frames[0].file
 const role=esc(x.el+'系 '+x.role+' '+x.title+' '+x.description)
 const kind=x.kind==='留档'?'留档':'部署'
 const sub=kind==='留档'?'留档 · 不登场':`${x.level} · 部署`
 return `<tr id="hero-${x.id}" data-kind="${kind}" data-id="${x.id}" data-name="${esc(x.name)}" data-role="${role}" data-stage="${x.level}" style="--tone:${tone}"><th scope="row"><button class="identity" aria-haspopup="dialog"><span class="portrait"><img alt="" src="${src}"></span><span class="name">${esc(x.name)}<small>${sub}</small></span></button></th><td data-label="原石">${x.cost}</td><td data-label="冷却">${x.cd} 秒</td><td data-label="生命">${x.hp}</td><td class="effect"><b>${esc(x.title)}</b>${esc(x.description)}</td></tr>\n`
}
function natlanSection(ntList,otherList){
 let h='<!-- natlan:start -->\n<section id="natlan" data-region="纳塔"><h2><span>06</span>纳塔 <em>6-1 ～ 6-8</em></h2>\n<div class="draft-notes"><p>6-1 至 6-8 每关开放一名纳塔角色，提供 9 个出战位，守护单独选择。6-9 开放「其他」阵营的丝柯克；卡齐娜留档不再登场。</p></div>\n'
 h+='<table aria-label="纳塔角色"><colgroup><col class="hero"><col class="stat"><col class="stat"><col class="stat"><col></colgroup><thead><tr><th>角色</th><th>原石</th><th>冷却</th><th>生命</th><th>机制</th></tr></thead><tbody>'
 for(const x of ntList)h+=heroRowHtml(x,'#b45b2f')
 h+='</tbody></table></section>\n'
 h+='<section id="other" data-region="其他"><h2><span>07</span>其他 <em>6-9 解锁</em></h2>\n<div class="draft-notes"><p>非七国户口的现行角色。仍随第六章 6-9 解锁，但不计入纳塔阵营，直击深渊护盾每击仅削 1 点。</p></div>\n'
 h+='<table aria-label="其他阵营角色"><colgroup><col class="hero"><col class="stat"><col class="stat"><col class="stat"><col></colgroup><thead><tr><th>角色</th><th>原石</th><th>冷却</th><th>生命</th><th>机制</th></tr></thead><tbody>'
 for(const x of otherList)h+=heroRowHtml(x,'#5e69bd')
 h+='</tbody></table></section>\n<!-- natlan:end -->'
 return h
}
function sync(){
 let preview=fs.readFileSync(files.preview,'utf8')
 const pdata=JSON.stringify(previewRoster())
 preview=preview.replace(/const roster=\/\* roster:start \*\/[\s\S]*?\/\* roster:end \*\//,()=> 'const roster=/* roster:start */'+pdata+'/* roster:end */')
 fs.writeFileSync(files.preview,preview)
 let summary=fs.readFileSync(files.summary,'utf8')
 const nt=natlanHeroes(),ot=otherHeroes(),ft=fontaineMonsters()
 const pairedHeroes=heroes.items.filter(h=>heroes.first.get(h.id).unlock!==h.id).map(h=>{
   const level=heroes.first.get(h.id),unit=rules.heroes[h.id]
   const primary=level.unlock
   const item=heroDetail(h,heroes.manifestById,h.code+' 与'+rules.heroes[primary].name+'同时开放。')
   return {...item,role:unit.role,title:unit.skillName,weapon:unit.weapon==='melee'?(h.id==='escoffier'?'长柄武器':'单手剑'):'辅助',primary}
 })
 for(const hero of pairedHeroes){
   const marker='<!-- paired:'+hero.id+' -->'
   const start=summary.indexOf(marker)
   if(start>=0)summary=summary.slice(0,start)+summary.slice(summary.indexOf('</tr>',start)+5)
   const anchor=summary.indexOf('<tr id="hero-'+hero.primary+'"')
   if(anchor<0)throw Error('缺少同关角色 '+hero.primary)
   const end=summary.indexOf('</tr>',anchor)+5
   summary=summary.slice(0,end)+marker+heroRowHtml(hero,rules.heroes[hero.id].color).trim()+summary.slice(end)
 }
 summary=summary.replace(/六章可用 [0-9]+ 名　·　[0-9]+ 名部署角色/, '六章可用 '+heroes.items.length+' 名　·　'+heroes.items.filter(h=>h.kind==='部署').length+' 名部署角色')
   .replace(/角色汇总<small>[0-9]+/, '角色汇总<small>'+heroes.items.length)
 const byName=new Map(heroes.items.map(h=>[h.id,rules.heroes[h.id]||rules.guardians[h.id]]))
 const airHeroes=heroes.items.filter(h=>{const r=byName.get(h.id);return r.weapon==='bow'||r.weapon==='catalyst'||r.antiAir||/对空/.test(r.description||'')}).map(h=>h.name)
 const guardNames=heroes.items.filter(h=>h.kind==='守护').map(h=>h.name)
 const nonAttackHeroes=['班尼特','多莉','阿贝多','凝光','诺艾尔','白术','希诺宁','伊安珊']
 const generated={pairedHeroes,natlanHeroes:nt,otherHeroes:ot,natlanMonsters:natlanMonsters(),fontaineMonsters:ft,airHeroes,guardNames,nonAttackHeroes}
 const safe=JSON.stringify(generated).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029')
 summary=summary.replace(/(<script id="catalog-generated-data" type="application\/json">)[\s\S]*?(<\/script>)/,(_,open,close)=>open+safe+close)
 if(summary.includes('<!-- natlan:start -->'))summary=summary.replace(/<!-- natlan:start -->[\s\S]*?<!-- natlan:end -->/,()=>natlanSection(nt,ot))
 fs.writeFileSync(files.summary,summary)
 console.log('preview',previewRoster().length,'summary nt',nt.length,'other',ot.length,'ft monsters',ft.length,'air',airHeroes.length)
}
if(require.main===module)sync()
module.exports={sync,natlanMonsters,fontaineMonsters,natlanHeroes,otherHeroes,previewRoster}
