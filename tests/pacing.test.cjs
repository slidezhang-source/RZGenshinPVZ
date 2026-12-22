const test=require('node:test')
const assert=require('node:assert/strict')
const {Game}=require('../engine')
const {stage,levels,heroes}=require('../rules')
const cycle=heroes.ember.cooldown

function battle(waves,rng=()=>.5,emit){
  const level={...stage,firstWaveDelay:0,waves}
  const g=new Game(emit,rng,level)
  g.start()
  g.tick(0)
  return g
}
const solo=[[0,0,'scout']]

test('常规波保持原间隔，分批进攻不挤占同路部署冷却，强敌与批次间至少间隔 4 秒',()=>{
  for(const l of levels){
    for(const [i,wave] of l.waves.entries()){
      const lanes=[]
      let last=-Infinity,heavy=-Infinity,previousGroup
      assert.equal(wave[0][0],0)
      for(const [t,row,kind,group] of wave){
        const setup=i===0||['1-1','1-2'].includes(l.code)
        const inside=group!=null&&group===previousGroup
        assert.ok(t-last>=(setup?cycle:inside?2:4),l.code)
        assert.ok(t-(lanes[row]??-Infinity)>=cycle,l.code)
        if(l.pacing.heavy.includes(kind)){
          assert.ok(t-heavy>=(group==null?cycle:4),l.code)
          heavy=t
        }
        last=lanes[row]=t
        previousGroup=group
      }
    }
  }
})

test('指定后期关卡分批进攻，须弥从第四波起分批，末波增量更大，每批 2～5 只且分路',()=>{
  const counts={
    '1-7':[10,9,12,15],'1-8':[9,10,14,18],'1-9':[10,11,12,20,27],
    '2-5':[9,9,14,17],'2-6':[8,10,14,20],'2-7':[10,11,17,24],
    '2-8':[10,11,12,19,28],'2-9':[10,13,14,24,35],
    '3-5':[9,11,15,21],'3-6':[9,11,16,24],'3-7':[10,11,18,28],
    '3-8':[10,11,13,22,32],'3-9':[10,12,14,25,38],
    '4-4':[8,10,12,15],'4-5':[8,10,12,19],'4-6':[9,10,11,20],'4-7':[9,10,11,23],
    '4-8':[9,10,12,20,23],'4-9':[10,11,12,23,28]
  }
  for(const l of levels){
    if(counts[l.code])assert.deepEqual(l.waves.map(w=>w.length),counts[l.code],l.code)
    for(const [i,w] of l.waves.entries()){
      const grouped=!!counts[l.code]&&i>=(l.chapter===3?3:l.waves.length-2)
      assert.ok(w.every(e=>(e[3]!=null)===grouped),l.code)
      if(!grouped)continue
      const groups=[]
      for(const entry of w)(groups[entry[3]]??=[]).push(entry)
      for(const entries of groups){
        assert.ok(entries.length>=2&&entries.length<=5,l.code)
        assert.equal(new Set(entries.map(e=>e[1])).size,entries.length,l.code)
      }
      assert.ok(w.some(([t],j)=>j&&t-w[j-1][0]===2),l.code)
      assert.ok(w.some(([t],j)=>j&&t-w[j-1][0]>=6),l.code)
    }
  }
})

test('分批进攻空路仍等 8 秒，批中七敌、批间五敌时放缓，延迟不补刷',()=>{
  const wave=levels[17].waves.at(-1)
  const g=battle([wave])
  assert.equal(g.nextSpawnAt,8)
  for(let row=0;row<5;row++)g.add('ember',row,0)
  for(let i=0;i<3;i++)g.spawn(0,'rock')
  g.tick(8)
  assert.equal(g.spawned,2)
  assert.equal(g.nextSpawnAt,10)
  g.tick(2)
  assert.equal(g.nextSpawnAt,12)
  g.tick(2)
  assert.equal(g.mobs.length,7)
  assert.equal(g.nextSpawnAt,20)
  g.mobs.splice(0,3)
  g.tick(8)
  assert.equal(g.mobs.length,5)
  assert.equal(g.spawned,5)
  assert.equal(g.nextSpawnAt,28)
  g.tick(8)
  assert.equal(g.spawned,6)
  assert.equal(g.nextSpawnAt,30)
})

test('空路、场上已有五敌时放慢，延迟后不集中补刷',()=>{
  const wave=Array.from({length:6},(_,i)=>[i*4,i%5,'scout'])
  const g=battle([wave])
  assert.equal(g.nextSpawnAt,cycle)
  for(let row=0;row<5;row++)g.add('ember',row,0)
  g.tick(13)
  assert.equal(g.spawned,2)
  assert.equal(g.nextSpawnAt,17)
  for(let i=0;i<3;i++)g.tick(4)
  assert.equal(g.spawned,5)
  assert.equal(g.nextSpawnAt-g.time,cycle)
})

test('普通波按本波生命和物理护甲提前激活，忽略其他来源，触发后缓冲两秒',()=>{
  const g=battle([[[0,0,'guard']],solo,solo])
  const guard=g.mobs[0]
  g.spawn(1,'rock')
  g.tick(9)
  assert.equal(g.nextWaveAt,28)
  g.hit(guard,{damage:300})
  g.tick(.1)
  assert.equal(g.nextWaveAt,11.1)
  g.tick(1.99)
  assert.equal(g.wave,1)
  g.tick(.01)
  assert.equal(g.wave,2)
  assert.equal(g.spawned,1)
})

test('清场后仍有最短波间隔，末波超时预警仅一次，召唤物不影响普通波激活',()=>{
  let warnings=0
  const g=battle([[[0,0,'cicinMage']],solo,solo],()=>.5,t=>{if(t==='warning')warnings++})
  const mage=g.mobs[0]
  for(let i=0;i<5;i++)g.spawn(0,'cicin',mage)
  g.hit(mage,{damage:300})
  g.tick(4)
  assert.equal(g.nextWaveAt,28)
  g.tick(.1)
  assert.equal(g.nextWaveAt,cycle)
  g.tick(cycle-4.1)
  assert.equal(g.wave,2)
  for(const m of g.mobs)m.speed=0
  g.tick(44.99)
  assert.equal(warnings,0)
  g.tick(.01)
  assert.equal(g.warningLeft,8)
  g.tick(7.99)
  assert.equal(g.wave,2)
  g.tick(.01)
  assert.equal(warnings,1)
  assert.equal(g.wave,3)
})

test('固定种子抽样 10000 次普通波交接，快速清场、自然超时与末波预警均守时',()=>{
  let seed=42
  const rng=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<10000;i++){
    const g=battle([solo,solo,solo],rng)
    const fast=i%2===0
    const deadline=g.naturalDelay
    assert.ok(deadline>=25&&deadline<=31)
    assert.ok(g.healthFraction>=.5&&g.healthFraction<=.65)
    if(fast)g.hit(g.mobs[0],{damage:300})
    g.tick(5)
    const due=fast?cycle:deadline
    g.tick(due-5-.01)
    assert.equal(g.wave,1)
    g.tick(.01)
    assert.equal(g.wave,2)
    for(const m of g.mobs)g.hit(m,{damage:300})
    g.tick(.01)
    assert.equal(g.warningLeft.toFixed(2),'8.00')
    g.tick(7.99)
    assert.equal(g.wave,2)
    g.tick(.01)
    assert.equal(g.wave,3)
  }
})
