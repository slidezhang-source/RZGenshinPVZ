// 依据 rules.js 的 levels[].unlocks 同步动作清单的展示元数据。
// 不生成/改动动作帧内容和 file；原画路径迁移由单独的迁移步骤负责。
const fs=require('node:fs'),path=require('node:path'),rules=require('../rules.js')
const {ARCHIVED}=require('./catalog-data.cjs')
const file=path.join(__dirname,'..','assets','角色动作清单.json')
const manifest=JSON.parse(fs.readFileSync(file,'utf8'))
const first=new Map()
for(const level of rules.levels)for(const id of level.unlocks||[])if(!first.has(id))first.set(id,level)
for(const entry of manifest.roster){
 const level=first.get(entry.id)
 if(level){
  const regionKey=rules.unitRegion(entry.id)
  const regionName=rules.factions.find(f=>f.region===regionKey)?.name||rules.chapters[level.chapter].name
  entry.code=level.code
  entry.region=regionName
  entry.regionKey=regionKey
  entry.status='current'
 }else{
  const meta=ARCHIVED[entry.id]
  if(!meta)throw new Error('动作清单存在无法归属的 ID：'+entry.id)
  entry.code='留档';entry.region=meta.regionName;entry.regionKey=meta.region;entry.status='archived'
 }
}
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n')
console.log('synced',manifest.roster.length,'manifest entries')
