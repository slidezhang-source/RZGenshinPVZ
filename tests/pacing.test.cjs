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

test('蒙德保持原间隔，璃月及以后前期放缓、后期高频分批出怪',()=>{
  for(const l of levels){
    const p=l.pacing
    const setupGap=p.setupGap??p.cycle
    const earlyGap=p.earlyGap??p.minGap
    const rushLaneGap=p.rushLaneGap??p.cycle
    const rushHeavyGap=p.rushHeavyGap??p.minGap
    for(const [i,wave] of l.waves.entries()){
      const lanes=[]
      let last=-Infinity,heavy=-Infinity,previousGroup
      assert.equal(wave[0][0],0)
      for(const [index,[t,row,kind,group]] of wave.entries()){
        if(kind==='abyssLeaf'){
          assert.deepEqual(wave[index-1].slice(0,3),[t,row,'abyssPlant'])
          assert.equal(wave[index-1][3],group)
          continue
        }
        const setup=i===0||['1-1','1-2'].includes(l.code)
        const grouped=group!=null
        const inside=grouped&&group===previousGroup
        const minStep=setup?setupGap:grouped?(inside?p.rushGap:p.minGap):earlyGap
        assert.ok(t-last>=minStep-1e-9,l.code+' w'+(i+1))
        assert.ok(t-(lanes[row]??-Infinity)>=(grouped?rushLaneGap:p.cycle)-1e-9,l.code+' w'+(i+1))
        if(p.heavy.includes(kind)){
          assert.ok(t-heavy>=(grouped?rushHeavyGap:p.cycle)-1e-9,l.code+' w'+(i+1))
          heavy=t
        }
        last=lanes[row]=t
        previousGroup=group
      }
    }
  }
})

test('蒙德后期保持原编制，璃月及以后后期大波 5～7 只/批并支持精英混编',()=>{
  const mondCounts={
    '1-7':[10,9,12,15],'1-8':[9,10,14,18],'1-9':[10,11,12,20,27]
  }
  for(const l of levels){
    if(l.chapter===0){
      if(mondCounts[l.code])assert.deepEqual(l.waves.map(w=>w.length),mondCounts[l.code],l.code)
      for(const [i,w] of l.waves.entries()){
        const grouped=!!mondCounts[l.code]&&i>=l.waves.length-2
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
    }else{
      assert.equal(l.firstWaveDelay,28,l.code)
      const repeats=l.region==='natlan'?2:1
      assert.equal(l.waves[0].length,5*repeats,l.code)
      assert.equal(l.waves[1].filter(e=>e[2]!=='abyssLeaf').length,7*repeats+(l.code==='6-3'?1:0),l.code)
      const rushStart=l.waves.length<=3?2:2
      for(const [i,w] of l.waves.entries()){
        const grouped=i>=rushStart
        assert.ok(w.every(e=>(e[3]!=null)===grouped),l.code+' w'+(i+1))
        if(!grouped)continue
        const groups=[]
        for(const entry of w)(groups[entry[3]]??=[]).push(entry)
        for(const entries of groups){
          const primary=entries.filter(e=>e[2]!=='abyssLeaf').length
          assert.ok(primary>=5&&primary<=7,l.code+' w'+(i+1))
        }
        assert.ok(w.some(([t],j)=>j&&Math.abs(t-w[j-1][0]-l.pacing.rushGap)<1e-9),l.code)
      }
    }
  }
})

test('分批进攻空路仍等 8 秒，批中七敌、批间五敌时放缓，延迟不补刷',()=>{
  const wave=levels[8].waves.at(-1)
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

test('纳塔每波重复完整编队，前两波保持节奏，第三波起批内和恢复间隔减半',()=>{
  const stages=levels.filter(l=>l.region==='natlan')
  for(const l of stages){
    for(const [i,wave] of l.waves.entries()){
      const extra=l.code==='6-3'&&i===1
      if(extra){
        const pair=wave.slice(-2)
        assert.deepEqual(pair.map(e=>e.slice(1)),[[2,'abyssPlant'],[2,'abyssLeaf']])
        assert.equal(pair[0][0],pair[1][0])
      }
      const w=extra?wave.slice(0,-2):wave
      const half=w.length/2
      const laneKind=entry=>entry.slice(1,3)
      assert.deepEqual(w.slice(0,half).map(laneKind),w.slice(half).map(laneKind),l.code)
      if(i===0)assert.deepEqual(w.map(s=>s[0]),Array.from({length:10},(_,j)=>j*11))
      if(i===1)for(let j=1;j<w.length;j++){
        const gap=w[j][0]-w[j-1][0]
        if(w[j][2]==='abyssLeaf'){assert.equal(gap,0,l.code);continue}
        const prevPrimary=w[j-1][2]==='abyssLeaf'?w[j-2]:w[j-1]
        const heavyBackToBack=l.pacing.heavy.includes(w[j][2])&&l.pacing.heavy.includes(prevPrimary[2])
        assert.ok(gap===6||((j===half||heavyBackToBack)&&gap===l.pacing.cycle),l.code)
      }
    }
  }
  const l=stages[0]
  for(const [i,gap] of [11,6,.35].entries()){
    const g=new Game(undefined,()=>.5,{...l,firstWaveDelay:0,waves:[l.waves[i]]})
    g.chooseTeam(l.recommended)
    for(let row=0;row<5;row++)g.add('yoimiya',row,0)
    g.start()
    g.tick(0)
    assert.equal(g.nextSpawnAt,gap)
    for(let n=1;n<60*gap;n++)g.tick(1/60)
    assert.equal(g.spawned,1)
    g.tick(1/60)
    assert.equal(g.spawned,2)
  }
  assert.equal(l.pacing.rushRecover,1.5)
})
