// 现行阵容与动作的唯一推导源：rules.js + assets/角色动作清单.json。
// 目录、预览页与资源检查复用此模块，不从手写列表或名称相似度推断。
const rules=require('../rules.js')
const manifest=require('../assets/角色动作清单.json')
const REGION_ORDER=['mond','liyue','inazuma','sumeru','fontaine','natlan','other']
const ARCHIVED={
  candace:{region:'sumeru',regionName:'须弥',origCode:'4-8'},
  kachina:{region:'natlan',regionName:'纳塔',origCode:'6-2'}
}

function contentIds(value,out=new Set()){
  if(typeof value==='string')out.add(value)
  else if(Array.isArray(value))for(const item of value)contentIds(item,out)
  else if(value&&typeof value==='object')for(const item of Object.values(value))contentIds(item,out)
  return out
}

function heroIndex(){
  const first=new Map()
  for(const level of rules.levels)for(const id of level.unlocks||[])if(!first.has(id))first.set(id,level)
  const seen=new Set(); const order=[]
  for(const level of rules.levels)for(const id of level.unlocks||[])if(!seen.has(id)){seen.add(id);order.push(id)}
  const manifestById=new Map(manifest.roster.map(r=>[r.id,r]))
  const items=order.map((id,i)=>{
    const level=first.get(id), chapter=rules.chapters[level.chapter]
    const unit=rules.heroes[id]||rules.guardians[id],art=manifestById.get(id)
    if(!unit||!art)throw new Error('规则与动作清单缺一：'+id)
    const region=rules.unitRegion(id)
    const regionName=rules.factions.find(f=>f.region===region)?.name||chapter.name
    return {id,name:unit.name,kind:rules.heroes[id]?'部署':'守护',region,regionName,
      code:level.code,order:i+1,actions:art.frames.map(f=>f.action),files:art.frames.map(f=>f.file),weapon:art.weapon||unit.weapon||null}
  })
  const archived=manifest.roster.filter(r=>!seen.has(r.id)).map(r=>{
    const meta=ARCHIVED[r.id]
    if(!meta)throw new Error('动作清单存在未知留档 ID：'+r.id)
    return {id:r.id,name:rules.heroes[r.id]?.name||r.name,kind:'留档',region:meta.region,regionName:meta.regionName,origCode:meta.origCode,code:'留档',actions:r.frames.map(f=>f.action),files:r.frames.map(f=>f.file)}
  })
  return {items,archived,first,manifestById}
}

function monsterIndex(){
  const ids=new Set(Object.keys(rules.enemies)), firstStage=new Map(), inWave=new Set()
  for(const level of rules.levels){
    for(const id of contentIds(level.waves)) if(ids.has(id)){inWave.add(id);if(!firstStage.has(id))firstStage.set(id,level.code)}
  }
  for(const [id,e] of Object.entries(rules.enemies))if(e.summonedBy&&firstStage.has(e.summonedBy)&&!firstStage.has(id))firstStage.set(id,firstStage.get(e.summonedBy))
  const items=Object.entries(rules.enemies).map(([id,e])=>{
    const stage=firstStage.get(id)
    if(!stage)throw new Error('找不到怪物首遇关卡：'+id)
    const chapter=rules.levels.find(l=>l.code===stage)?.chapter
    return {id,name:e.name,family:e.family||'普通敌人',stage,chapter:chapter+1,
      chapters:[String(chapter+1)],mode:e.summonedBy?'召唤':(inWave.has(id)?'关卡编队':'其他状态'),summonedBy:e.summonedBy||null}
  })
  if(new Set(items.map(x=>x.id)).size!==items.length)throw new Error('怪物 ID 重复')
  return items
}

function validate(){
  const heroes=heroIndex(), monsters=monsterIndex()
  if(heroes.items.length!==57||heroes.items.filter(h=>h.kind==='部署').length!==52||heroes.items.filter(h=>h.kind==='守护').length!==5)throw new Error('现行阵容统计异常')
  if(heroes.archived.length!==2||heroes.archived.map(h=>h.id).sort().join(',')!=='candace,kachina')throw new Error('留档阵容异常')
  if(monsters.length!==74||new Set(monsters.map(m=>m.id)).size!==74)throw new Error('怪物定义统计异常')
  if(manifest.roster.length!==59||manifest.roster.reduce((n,m)=>n+m.frames.length,0)!==309)throw new Error('动作清单统计异常')
  return {heroes,monsters,frameCount:309}
}

module.exports={REGION_ORDER,ARCHIVED,contentIds,heroIndex,monsterIndex,validate,manifest,rules}
if(require.main===module){const {heroes,monsters,frameCount}=validate();console.log(JSON.stringify({current:heroes.items.length,deploy:heroes.items.filter(h=>h.kind==='部署').length,guardians:heroes.items.filter(h=>h.kind==='守护').length,archived:heroes.archived.map(x=>x.id),monsters:monsters.length,manifestIds:manifest.roster.length,frameCount},null,2))}
