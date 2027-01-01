const test=require('node:test')
const assert=require('node:assert/strict')
const {Game,resolve}=require('../engine')
const {heroes,enemies,stage,levels,unlockCondition}=require('../rules')
const {round,planFor,teamFor}=require('./round.cjs')
const fire=heroes.ember,ice=heroes.frost
const core=['ningguang','xingqiu','ganyu','zhongli','baizhu','keqing']
function advance(g,sec){for(let i=0;i<Math.round(sec*60);i++)g.tick(1/60)}
function sandbox(emit,rng=()=>.5){
  const g=new Game(emit,rng,levels[1])
  g.chooseTeam(teamFor(g.stage,[]))
  g.start();g.beginWave()
  g.spawned=g.stage.waves[0].length-1
  g.nextSpawnAt=Infinity
  return g
}
test('两种融化、元素上限、超量消耗',()=>{
  const m={hp:270,armor:0,stacks:0}
  for(let i=0;i<5;i++)resolve(m,fire,i*2.5)
  assert.equal(m.stacks,3)
  assert.equal(resolve(m,ice,20).damage,60)
  assert.equal(m.stacks,2.5)
  assert.equal(m.aura,'fire')
  m.aura='ice';m.stacks=3
  assert.equal(resolve(m,fire,25).damage,40)
  assert.equal(m.stacks,1)
  assert.equal(resolve(m,fire,28).damage,40)
  assert.equal(m.stacks,0)
  assert.equal(m.aura,null)
})
test('五行九列空场，开战 24 秒后才出现首怪，备战期间可生产',()=>{
  const g=new Game(undefined,()=>.5,levels[1])
  g.chooseTeam(teamFor(g.stage,[]))
  assert.equal(stage.rows,5)
  assert.equal(stage.cols,9)
  assert.equal(g.units.length,0)
  assert.equal(g.mobs.length,0)
  assert.equal(g.money,300)
  assert.ok(g.place('gold',5,0))
  assert.ok(g.place('gold',4,9))
  assert.equal(g.place('gold',4,8),undefined)
  assert.ok(g.at(4,8))
  advance(g,30)
  assert.equal(g.time,0)
  g.start()
  advance(g,24-1/60)
  assert.equal(g.wave,0)
  assert.equal(g.mobs.length,0)
  assert.equal(g.money,350)
  advance(g,1/60)
  assert.equal(g.wave,1)
  assert.equal(g.mobs.length,1)
  assert.equal(g.money,375)
  advance(g,4*fire.cooldown)
  assert.ok(g.mobs.some(m=>m.row===4))
})
test('移除不返还原石、阻止重叠、8 秒冷却',()=>{
  const g=new Game(undefined,Math.random,levels[1])
  g.chooseTeam(teamFor(g.stage,[]))
  g.place('ember',3,2)
  assert.equal(g.money,200)
  assert.ok(g.place('gold',3,2))
  g.place('remove',3,2)
  assert.equal(g.at(3,2),undefined)
  assert.equal(g.money,200)
  g.start()
  g.place('ember',3,2)
  advance(g,7.98)
  assert.ok(g.place('ember',3,3))
  advance(g,1/60)
  assert.equal(g.place('ember',3,3),undefined)
  g.place('remove',3,3)
  assert.equal(g.at(3,3),undefined)
  assert.equal(g.money,25)
})
test('阿贝多第 6、18、42、66 秒仅在蒙德独立判定双倍产出，璃月与稻妻固定 25',()=>{
  const payouts=[]
  const rolls=[0.249,0.25,0.1,0.5]
  const g=sandbox((type,unit,amount)=>{
    if(type==='income'&&unit)payouts.push([Math.round(g.time*60),amount])
  })
  g.rng=()=>rolls.shift()
  assert.equal(g.place('gold',0,0),undefined)
  advance(g,67)
  assert.deepEqual(payouts,[[360,50],[1080,25],[2520,50],[3960,25]])
  assert.equal(g.money,stage.budget-heroes.gold.price+8*stage.income+150)
  assert.equal(rolls.length,0)
  for(const lvl of [levels[9],levels[18]]){
    const other=[]
    const h=new Game((type,unit,amount)=>{if(type==='income'&&unit)other.push(amount)},()=>0,lvl)
    h.chooseTeam(['gold',...h.pool.filter(k=>k!=='gold')].slice(0,h.stage.teamSize))
    h.place('gold',0,0)
    h.start()
    advance(h,20)
    assert.deepEqual(other,[25,25],lvl.region)
  }
})
test('常驻攻击角色预先布阵和战中补位均按首击前摇出手，后续间隔不变',()=>{
  const attacks=new Set(['shoot','slash','bolt','combo','crane','sumeruAttack','fontaineAttack'])
  for(const [kind,h] of Object.entries(heroes)){
    if(!h.damage||!h.period)continue
    const firstFrame=Math.round(h.first*60)
    for(const ready of [true,false]){
      const frames=[]
      const g=new Game((event,u,data)=>{
        if((attacks.has(event)||event==='natlan'&&['吐息','震地','焚曜','弹射','霜斩'].includes(data.action)||event==='natlan'&&data.index===0)&&u.kind===kind&&(kind!=='venti'||data?.step===0))frames.push(Math.round((g.time-deployed)*60))
      },()=>.5,['candace','kachina'].includes(kind)?{...levels.at(-1),roster:[...levels.at(-1).roster,kind]}:levels.at(-1))
      g.chooseTeam([...new Set([kind,...core,...g.pool])].slice(0,g.stage.teamSize))
      if(!ready){g.start();advance(g,3)}
      const deployed=g.time
      assert.equal(g.place(kind,2,0),undefined,kind)
      if(ready){advance(g,5);g.start()}
      const m=target(g,2,Math.min(2,.5+h.range))
      advance(g,(firstFrame-1)/60)
      assert.deepEqual(frames,[],kind)
      assert.equal(m.hp,270,kind)
      advance(g,1/60)
      assert.deepEqual(frames,[firstFrame],kind)
      advance(g,h.period)
      assert.deepEqual(frames,[firstFrame,firstFrame+Math.round(h.period*60)],kind)
    }
  }
})
test('无目标时前摇也会结束，移除后重新部署独立计时',()=>{
  const g=encounter()
  g.place('lisa',2,0)
  advance(g,8)
  const m=target(g,2,2)
  advance(g,1/60)
  assert.equal(m.hp,250)
  g.place('remove',2,0)
  assert.equal(g.place('lisa',2,0),undefined)
  advance(g,71/60)
  assert.equal(m.hp,250)
  advance(g,1/60)
  assert.equal(m.hp,230)
})
const rangedTeam=['ember','lisa','venti','xingqiu','ganyu','xianyun']
test('六名远程角色等怪物中心到达最右格才开始瞄准或攻击，闲云保留机关',()=>{
  for(const kind of rangedTeam){
    const events=[]
    const g=encounter(type=>{if(['shoot','bolt','crane'].includes(type))events.push(type)},rangedTeam)
    assert.equal(g.place(kind,2,1),undefined)
    const u=g.at(2,1)
    const m=target(g,2,g.stage.cols+.001)
    advance(g,6)
    assert.deepEqual(events,[],kind)
    assert.equal(u.charge,null,kind)
    if(kind==='xianyun')assert.equal(u.stored,3)
    m.x=g.stage.cols
    advance(g,1/60)
    if(heroes[kind].windup){
      assert.deepEqual(events,[],kind)
      assert.equal(u.charge,g.time)
      advance(g,heroes[kind].windup)
    }
    assert.equal(events.length,1,kind)
    if(kind==='xianyun'){
      assert.equal(g.cranes.length,1)
      assert.equal(u.stored,2)
      advance(g,heroes.xianyun.releaseGap*2)
      assert.equal(events.length,3)
      assert.equal(g.cranes.length,3)
      assert.equal(u.stored,0)
    }
  }
})
test('最右列的角色不能将怪物挡在场外，入场后双方正常攻击',()=>{
  const g=encounter()
  g.place('lisa',2,8)
  const m=g.spawn(2,'scout')
  m.speed=.2
  advance(g,2.5)
  assert.ok(Math.abs(m.x-9)<1e-8)
  assert.deepEqual([g.at(2,8).hp,m.hp],[300,270])
  advance(g,1/60)
  assert.ok(m.biting&&g.at(2,8).hp<300)
  assert.equal(m.hp,250)
})
test('远程传导、绽放、聚怪及扩散不会波及尚未入场的目标',()=>{
  for(const kind of ['lisa','ganyu','venti','xianyun']){
    const g=encounter(undefined,rangedTeam)
    g.place(kind,2,6)
    const front=target(g,2,8.9,'scout','fire',1)
    const next=target(g,2,9.1)
    advance(g,kind==='ganyu'?5.2:2.9)
    assert.ok(front.hp<270,kind)
    assert.deepEqual([next.x,next.hp,next.aura,next.heldUntil],[9.1,270,null,0],kind)
  }
})
test('目标被击退出场后飞行物不会追出棋盘或改打场外怪物',()=>{
  for(const kind of ['xingqiu','xianyun']){
    const g=encounter(undefined,rangedTeam)
    g.place(kind,2,1)
    const front=target(g,2,8.8),next=target(g,2,9.1)
    advance(g,1.2)
    assert.equal(g.arrows.length+g.cranes.length,1)
    g.knockback(front,.5)
    advance(g,2)
    assert.deepEqual([front.hp,next.hp,g.arrows.length,g.cranes.length],[270,270,0,0],kind)
  }
})
test('安柏蓄力、2.0 秒间隔、只命中前排',()=>{
  const shots=[]
  const g=sandbox(t=>{if(t==='shoot')shots.push(Math.round(g.time*60))})
  g.add('ember',0,1); g.spawn(0,'scout');g.spawn(0,'scout')
  g.mobs[0].x=5
  advance(g,6)
  assert.deepEqual(shots,[72,192,312])
  assert.deepEqual(g.mobs.map(m=>m.hp),[210,270])
})
test('凯亚严格覆盖前方两格、4.5 秒间隔，同行群攻',()=>{
  const g=sandbox()
  g.add('frost',0,1)
  assert.equal(g.at(0,1).hp,750)
  for(const [row,x] of [[0,.5],[0,2.5],[0,3.5],[0,3.51],[1,2.5]]){
    g.spawn(row,'scout');Object.assign(g.mobs.at(-1),{x,speed:0})
  }
  advance(g,1.2+4.5-1/60)
  assert.deepEqual(g.mobs.map(m=>m.hp),[270,230,230,270,270])
  advance(g,1/60)
  assert.deepEqual(g.mobs.map(m=>m.hp),[270,190,190,270,270])
  // Smoke-test Kaeya's cascading 2-cell frost peak renderer across all phases.
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  const calls={fills:0,strokes:0,flakes:0,shards:0,stars:0}
  const ctx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,
    fill(){calls.fills++},stroke(){calls.strokes++},
    createLinearGradient:grad
  }
  const vmEnv={
    ctx,cw:128,clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    oval:noop,glow:noop,
    star(){calls.stars++},
    frostFlake(){calls.flakes++},
    gemShard(){calls.shards++}
  }
  const src=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const code=src.slice(src.indexOf('function drawIcePeak('),src.indexOf('function swordSweep('))
  const frostPeaks=vm.runInNewContext(code+'\nfrostPeaks',vmEnv)
  for(const t of [.05,.25,.50,.85])frostPeaks(t,2)
  assert.ok(calls.fills>20&&calls.strokes>20&&calls.flakes>0&&calls.shards>0&&calls.stars>0)
})
test('护甲溢出、临界值、移速、接触伤害',()=>{
  const g=sandbox();g.spawn(0,'guard')
  const m=g.mobs[0]
  assert.equal(m.x,9.5)
  advance(g,5.5)
  assert.ok(Math.abs(m.x-8.5)<.0001)
  g.hit(m,{damage:380})
  assert.equal(m.armor,0);assert.equal(m.hp,260)
  g.add('gold',0,6);m.x=7
  advance(g,1);assert.ok(Math.abs(g.units[0].hp-200)<.001)
  advance(g,2);assert.equal(g.units.length,0)
  g.hit(m,{damage:170});assert.ok(!m.dead)
  g.hit(m,{damage:1});assert.ok(m.dead)
})
function encounter(emit,team=['jean','venti','lisa','klee','noelle','zhongli']){
  const g=new Game(emit,()=>.5,levels[17])
  assert.equal(g.chooseTeam(team,'diluc'),undefined)
  g.start()
  return g
}
function target(g,row,x,kind='scout',aura=null,stacks=0){
  g.spawn(row,kind)
  return Object.assign(g.mobs.at(-1),{x,speed:0,aura,stacks})
}
const wind={element:'wind',amount:1,damage:5}
const electro={element:'electro',amount:1,damage:20}

test('最终关角色、温迪全场唯一终结技与部署冷却',()=>{
  assert.equal(new Game().place('lisa',0,0),'本关未开放此角色')
  const g=encounter()
  g.stage={...g.stage,firstWaveDelay:120}
  assert.equal(levels[8].roster.length,9)
  assert.equal(heroes.lisa.hp,fire.hp)
  assert.equal(heroes.lisa.period,fire.period)
  assert.equal(heroes.jean.hp,ice.hp)
  assert.equal(heroes.jean.period,ice.period)
  assert.equal(heroes.venti.hp,fire.hp)
  assert.equal(heroes.venti.limit,1)
  assert.ok(heroes.venti.tags.includes('终结技'))
  assert.equal(heroes.klee.hp,750)
  assert.equal(g.place('venti',0,0),undefined)
  assert.equal(g.money,200)
  assert.equal(g.cool.venti,50)
  assert.equal(g.place('venti',1,1),'部署冷却中')
  advance(g,50-1/60)
  assert.equal(g.place('venti',1,1),'部署冷却中')
  advance(g,1/60)
  g.money=299
  assert.equal(g.place('venti',1,1),'原石不足')
  // Deploying to another empty cell silently moves Venti without firing ultimate.
  g.money=500
  assert.equal(g.place('venti',1,1),undefined)
  assert.equal(g.units.filter(u=>u.kind==='venti').length,1)
  assert.equal(g.at(0,0),undefined)
  assert.ok(g.at(1,1))
  assert.equal(g.arrows.length,0)
  // Redeploying on the same cell refreshes Venti and triggers 【高天之歌】.
  g.money=500
  advance(g,50)
  g.at(1,1).hp=123
  assert.equal(g.place('venti',1,1),undefined)
  assert.equal(g.at(1,1).hp,300)
  assert.equal(g.arrows.filter(a=>a.ultimate).length,1)
  g.arrows.length=0
  // Removing Venti triggers 【高天之歌】.
  g.place('remove',1,1)
  assert.equal(g.at(1,1),undefined)
  assert.equal(g.arrows.filter(a=>a.ultimate).length,1)
})
test('每秒衰减 0.2，零量不反应、不覆盖，风不附着',()=>{
  const g=encounter()
  const m=target(g,1,5,'scout','fire',1)
  g.hit(m,{...electro,amount:0})
  assert.equal(m.hp,250)
  assert.equal(m.aura,'fire')
  advance(g,1)
  assert.ok(Math.abs(m.stacks-.8)<1e-8)
  advance(g,4)
  assert.equal(m.aura,null)
  g.hit(m,wind)
  assert.equal(m.aura,null)
  assert.equal(m.hp,245)
})
test('丽莎先击最近目标，每 3 击附雷 0.5，传导只命中一个邻居且不附雷',()=>{
  const g=encounter()
  g.place('lisa',2,0)
  const far=target(g,2,7)
  const main=target(g,2,4)
  const side=target(g,1,3)
  const other=target(g,3,5,'scout','ice',1)
  advance(g,1.2)
  assert.equal(main.aura,'electro')
  assert.ok(Math.abs(main.stacks-.5)<1e-8)
  assert.deepEqual([main.hp,far.hp,side.hp,other.hp],[250,270,270,250])
  assert.equal(other.aura,'ice')
  assert.equal(g.reactionCount,0)
  main.aura=null;main.stacks=0;main.hp=500
  advance(g,2)
  assert.equal(main.aura,null)
  advance(g,2)
  assert.equal(main.aura,null)
  advance(g,2)
  assert.equal(main.aura,'electro')
  assert.ok(Math.abs(main.stacks-.5)<1e-8)
})
test('可莉允许在敌方脚下部署，覆盖九格且只引爆一次',()=>{
  const g=encounter()
  const inside=[]
  for(const row of [1,2,3]){
    for(const x of [2.5,3.5,4.5])inside.push(target(g,row,x,'rock'))
  }
  const outside=target(g,2,5.5)
  assert.equal(g.place('klee',2,3),undefined)
  advance(g,.8)
  assert.equal(g.kills,0)
  for(const m of inside)assert.equal(m.armor,200)
  assert.equal(inside[0].stacks,2)
  assert.equal(outside.hp,270)
  assert.equal(g.units.length,0)
  assert.equal(g.cool.klee,50)
  assert.equal(g.money,350)
})
test('所有可部署角色基准冷却均属于 8 / 30 / 50 秒三档',()=>{
  const tiers=new Set([8,30,50])
  for(const [id,h] of Object.entries(heroes)){
    assert.ok(tiers.has(h.cooldown),`${id} cooldown ${h.cooldown}`)
  }
  assert.deepEqual(
    {jean:heroes.jean.cooldown,dori:heroes.dori.cooldown,kokomi:heroes.kokomi.cooldown,sigewinne:heroes.sigewinne.cooldown,chevreuse:heroes.chevreuse.cooldown},
    {jean:8,dori:8,kokomi:30,sigewinne:30,chevreuse:30}
  )
})
test('琴满 7.5 秒蓄力后风压剑先吸引至身前，再向上击飞击退并造成 80 风伤，连击普攻 40 伤无击退',()=>{
  const g=encounter()
  g.place('jean',1,1)
  assert.equal(g.cool.jean,8)
  advance(g,7.5-1/60)
  const a=target(g,1,3.5)
  const b=target(g,1,2.4)
  const c=target(g,1,3.51)
  advance(g,1/60) // pull starts at u.x + 0.75 = 2.25
  assert.deepEqual([a.x,b.x,c.x],[2.25,2.25,3.51])
  assert.deepEqual([a.hp,b.hp,c.hp],[270,270,270])
  advance(g,.35) // 0.34s pull ends -> upward launch + 1.75 knockback to 4.0
  assert.deepEqual([a.x,b.x,c.x],[4,4,3.51])
  assert.ok(a.motion.jump>0&&b.motion.jump>0,'enemies launched upward')
  assert.deepEqual([a.hp,b.hp,c.hp],[190,190,270])
  c.x=2.5
  advance(g,4.16)
  assert.equal(c.hp,230)
  assert.equal(c.x,2.5)
})
test('琴差一帧未蓄满时普攻 40 无元素，重新蓄满后 80 风伤可扩散',()=>{
  const hits=[]
  const g=encounter((type,m,result)=>{if(type==='hit')hits.push([result.element,result.damage])})
  g.place('jean',1,1)
  advance(g,7.5-2/60)
  const m=target(g,1,3,'scout','fire',3)
  advance(g,1/60)
  assert.deepEqual(hits,[[undefined,40]])
  assert.deepEqual([m.x,m.aura,g.reactionCount],[3,'fire',0])
  m.x=5
  advance(g,7.5-1/60)
  assert.equal(g.rested(g.at(1,1)),false)
  m.x=3
  advance(g,1/60) // pull begins
  assert.equal(m.x,2.25)
  assert.equal(hits.length,1)
  advance(g,.35) // launch & hit
  assert.deepEqual(hits.slice(1),[['wind',80],['fire',20]])
  assert.deepEqual([m.x,m.aura,g.reactionCount],[4,'fire',1])
})
test('琴普攻不消耗元素盾，只有蓄力攻击削盾并击退；风压剑两阶段特效绘制正常',()=>{
  const g=encounter()
  g.place('jean',1,1)
  const m=target(g,1,3,'hammer')
  m.ward=8
  advance(g,4.6)
  assert.deepEqual([m.ward,m.x],[8,3])
  m.x=5
  advance(g,7.5)
  m.x=3
  advance(g,1/60)
  assert.equal(m.ward,8)
  advance(g,.35)
  assert.deepEqual([m.ward,m.x],[7.5,4])
  // Render smoke test for jeanGaleBlade across pull/charge & launch phases
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  let ops=0
  const env={
    ctx:{save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,beginPath:noop,moveTo:noop,lineTo:noop,createLinearGradient:grad,globalAlpha:1},
    cw:128,ch:92.8,unitScale:92.8/116,tau:Math.PI*2,
    clamp:v=>Math.max(0,Math.min(1,v)),ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    arc(){ops++},oval(){ops++},polygon(){ops++},stroke(){ops++},leaf(){ops++},gemShard(){ops++},star(){ops++},glow(){ops++},ray(){ops++},crescent(){ops++},
    releaseOffset:()=>[48,-60]
  }
  const fxSrc=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const code=fxSrc.slice(fxSrc.indexOf('function jeanGaleBlade('),fxSrc.indexOf('function swordSweep('))
  const {jeanGaleBlade}=vm.runInNewContext(code+'\n({jeanGaleBlade})',env)
  for(const t of [.08,.28,.45,.75]){
    ops=0
    jeanGaleBlade(t,{range:2,pullTo:.75})
    assert.ok(ops>15,`jeanGaleBlade renders at t=${t}`)
  }
})
test('温迪普攻 3+1 直线飓风箭矢：前三箭 15 单体首箭附风 0.5，第四箭 40 贯穿整行附风 0.5，2 秒循环',()=>{
  const shots=[]
  const g=encounter((type,u,data)=>{if(type==='shoot'&&u.kind==='venti')shots.push([Math.round(g.time*60),data.step,!!data.empowered])})
  g.place('venti',2,0)
  const front=target(g,2,3.5,'scout',null,0);front.hp=500
  const back=target(g,2,5.5,'scout',null,0);back.hp=500
  // Cycle 1: shots at 1.2s (72), 1.533s (92), 1.867s (112), 2.2s (132).
  // At speed 13, empowered arrow from tick 132 clears x=5.5 by t=2.7s (before cycle 2 arrow 0 at t=3.2s).
  advance(g,2.7)
  assert.deepEqual(shots,[[72,0,false],[92,1,false],[112,2,false],[132,3,true]])
  assert.equal(front.hp,500-15*3-40)
  assert.equal(back.hp,500-40)
  advance(g,0.51)
  assert.deepEqual(shots,[[72,0,false],[92,1,false],[112,2,false],[132,3,true],[192,0,false]])
  // Check wind amount only on 1st normal arrow and 4th empowered arrow
  const g2=encounter()
  g2.place('venti',2,0)
  const m1=target(g2,2,1.5,'scout','water',2);m1.hp=500
  const m2=target(g2,2,4.5,'scout','water',2);m2.hp=500
  let swirlCount=0
  g2.emit=(type,u,data)=>{if(type==='hit'&&data.reaction?.name==='扩散')swirlCount++}
  advance(g2,1.35);assert.equal(swirlCount,1,'only 1st normal arrow applies 0.5 wind')
  advance(g2,0.75);assert.equal(swirlCount,1,'2nd and 3rd normal arrows carry 0 wind')
  advance(g2,0.75);assert.equal(swirlCount,3,'4th empowered arrow swirls both front and back enemies')
})
test('温迪终结技【高天之歌】：离场/牺牲触发，空路在尽头前 3 格展开，击退 0.5、牵引无盾、12×10 风伤仅 1/4/7/10 附风 1',()=>{
  // 1. Empty lane expands at cols - 2.5 = 6.5 (战场尽头前 3 格)
  const empty=encounter()
  empty.place('venti',2,0)
  empty.place('remove',2,0)
  advance(empty,1.5)
  assert.equal(empty.vortices.length,1)
  assert.ok(Math.abs(empty.vortices[0].x-6.5)<1e-6)
  // 2. Impact knockback 0.5, ellipse pull only unshielded, 12x10 wind dmg, wind 1 on pulses 1/4/7/10
  const g=encounter()
  const hitAmounts=[]
  const origHit=g.hit.bind(g)
  g.hit=(m,h,ranged)=>{if(h.element==='wind'&&m===main)hitAmounts.push(h.amount);return origHit(m,h,ranged)}
  g.place('venti',2,0)
  const main=target(g,2,4.0,'scout',null,0);main.hp=500
  const adjFree=target(g,1,4.8,'scout',null,0);adjFree.hp=500
  const armored=target(g,3,4.0,'scout',null,0);armored.hp=500;armored.armor=20
  const warded=target(g,1,4.0,'hammer',null,0);warded.hp=500;warded.wardOpened=true;warded.ward=50
  const far=target(g,2,6.1,'scout',null,0);far.hp=500
  // Kill Venti (sacrifice) to trigger 【高天之歌】
  g.damageHero(g.at(2,0),999)
  assert.equal(g.at(2,0).hp,0)
  assert.equal(g.arrows.filter(a=>a.ultimate).length,1)
  // Let projectile travel from x=0.5 to x=4.0 at ultSpeed 9 (~0.389s)
  advance(g,0.42)
  assert.equal(g.at(2,0),undefined)
  assert.equal(g.vortices.length,1)
  assert.ok(Math.abs(g.vortices[0].x-4.0)<1e-6)
  // Impact-tile knockback 0.5 cells
  assert.ok(Math.abs(main.x-4.5)<1e-6,'impact-tile enemy knocked back 0.5')
  // Unshielded adjacent enemy pulled in immediately; armored/warded NOT pulled
  assert.ok(Math.abs(adjFree.x-4.0)<1e-6&&adjFree.row===2,'unshielded enemy pulled to eye')
  assert.equal(armored.row,3,'armored enemy NOT pulled while armor > 0')
  assert.equal(warded.row,1,'warded enemy NOT pulled while ward > 0')
  assert.equal(far.hp,500,'outside ellipse radius 2 unaffected')
  // After knockback finishes (0.24s), main is pulled back into eye
  advance(g,0.28)
  assert.ok(Math.abs(main.x-4.0)<1e-6,'unshielded impact enemy pulled back into eye')
  // After pulse 2 (0.8s elapsed -> 3rd hit = 30 dmg breaks armored's 20 armor), armored gets pulled!
  advance(g,0.65)
  assert.equal(armored.armor,0)
  assert.equal(armored.row,2,'armored enemy pulled immediately once armor breaks')
  // Finish remaining duration past 4.8s
  advance(g,4.2)
  assert.equal(g.vortices.length,0)
  assert.equal(main.hp,500-120)
  assert.equal(adjFree.hp,500-120)
  assert.equal(hitAmounts.length,12)
  assert.deepEqual(hitAmounts,[1,0,0,1,0,0,1,0,0,1,0,0])
})
test('双向超载，额外伤害不重复触发，火雷等量抵消',()=>{
  for(const [aura,hit] of [['fire',electro],['electro',fire]]){
    const g=encounter()
    const a=target(g,1,4,'scout',aura,2)
    const b=target(g,2,5,'scout',aura,1)
    const c=target(g,0,5.1)
    g.hit(a,hit)
    assert.deepEqual([a.hp,b.hp,c.hp,a.stacks,b.stacks],[230,250,270,1,1])
    assert.equal(g.reactionCount,1)
  }
})
test('双向超导的 10% 只增幅护甲伤害，溢出按原始伤害结算',()=>{
  for(const [aura,hit] of [['ice',electro],['electro',ice]]){
    const g=encounter()
    const a=target(g,2,4,'rock',aura,1)
    const b=target(g,3,5,'guard')
    assert.equal(a.armor,1100)
    g.hit(a,hit)
    assert.equal(a.armorBonus,.1)
    assert.equal(b.armorBonus,.1)
    g.hit(b,{damage:20})
    assert.equal(b.armor,348)
    b.armor=11
    g.hit(b,{damage:20})
    assert.deepEqual([b.armor,b.hp],[0,260])
  }
})
test('风扩散按 0.5 倍消耗源附着，邻居再触发两倍融化，也支持水扩散',()=>{
  const g=encounter()
  const a=target(g,1,4,'scout','fire',3)
  const b=target(g,2,5,'scout','ice',3)
  const c=target(g,0,3)
  g.hit(a,wind)
  assert.deepEqual([a.aura,a.hp,b.hp,b.stacks,c.hp,c.aura,c.stacks],['fire',245,230,1,250,'fire',1])
  assert.equal(a.stacks,2.5)
  assert.equal(g.melts,1)
  a.aura='water';a.stacks=2
  g.hit(a,wind)
  assert.equal(c.aura,'water')
  assert.equal(a.stacks,1.5)
})
test('直接进入任意关卡，阵容累计到本关，守护独立于角色卡',()=>{
  const order=['ember','gold','frost','lisa','klee','diluc','noelle','jean','venti',
    'ningguang','xingqiu','ganyu','baizhu','keqing','xiao','hutao','xianyun','zhongli',
    'thoma','yoimiya','ayaka','ayato','yae','itto','sara','raiden','kokomi',
    'tighnari','nilou','nahida','wanderer','cyno','faruzan','alhaitham','dori','dehya',
    'charlotte','lyney','furina','navia','chevreuse','arlecchino','clorinde','sigewinne','neuvillette','kinich','mualani','ororon','chasca','mavuika','citlali','xilonen','iansan','skirk']
  const roster=[],guards=[]
  for(const [i,level] of levels.entries()){
    const id=order[i]
    if(id==='diluc'||id==='xiao'||id==='sara'||id==='cyno'||id==='clorinde')guards.push(id)
    else roster.push(id)
    assert.equal(level.unlock,id)
    const companion={klee:'bennett',yae:'kazuha',furina:'escoffier'}[id]
    if(companion)roster.push(companion)
    assert.deepEqual(level.unlocks,companion?[id,companion]:[id])
    assert.deepEqual(level.rewards,levels[i+1]?.unlocks??[])
    if(i<order.length-1)assert.equal(level.reward,order[i+1])
    else assert.equal(level.reward,undefined)
    assert.equal(unlockCondition(id),i?'从 '+level.code+' 起可用':'初始角色')
    const g=new Game(undefined,undefined,level)
    assert.deepEqual(g.pool,roster,level.code)
    assert.deepEqual(level.guardians,guards,level.code)
    assert.equal(g.guardian,guards[0]??null)
    assert.deepEqual(g.protection,Array(level.rows).fill(i>=5))
  }
})

test('每关使用当时解锁的角色通关，空场判负',()=>{
  for(const level of levels){
    let seed=2
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    assert.equal(round(random,planFor(level),false,level)[0],'won',level.code)
    assert.equal(round(()=>.5,[],false,level)[0],'lost',level.code)
  }
})
test('蒙德没有愚人众，璃月四种主敌逐关首登，召唤物不编入波次',()=>{
  assert.equal(levels.length,54)
  assert.deepEqual(levels.slice(0,9).map(l=>l.waves.flat().length),[8,13,22,25,29,36,46,51,80])
  const first=kind=>levels.find(l=>l.waves.flat().some(e=>e[2]===kind))?.code
  for(const l of levels){
    for(const [t,row,kind] of l.waves.flat()){
      assert.ok(t>=0&&row>=0&&row<5&&enemies[kind])
      if(l.region==='mond')assert.ok(['scout','guard','rock','brute'].includes(kind))
    }
  }
  assert.deepEqual(['musketeer','cicinMage','hammer','cryoGunner','cicin'].map(first),
    ['2-1','2-2','2-3','2-4',undefined])
  assert.deepEqual(levels[9].waves[0][0],[0,2,'musketeer'])
})

test('火枪每走一格射击，三格停步，7 秒一枪，前排护盾先承伤',()=>{
  const shots=[]
  const g=sandbox((type,m,u)=>{if(type==='rifle')shots.push([Math.round(g.time*60),u.col])},()=>1/3)
  const gun=g.spawn(2,'musketeer')
  assert.equal(gun.speed,.2)
  assert.equal(gun.hp,enemies.scout.hp)
  for(const [row,col] of [[2,1],[1,4],[2,3]])g.add('gold',row,col)
  const front=g.at(2,3)
  front.shield=20;front.jade=30
  advance(g,5-1/60)
  assert.equal(shots.length,0)
  advance(g,1/60)
  assert.deepEqual([front.hp,front.shield,front.jade],[290,0,0])
  advance(g,10)
  assert.ok(Math.abs(gun.x-6.5)<1e-7)
  const x=gun.x
  advance(g,7-1/60)
  assert.equal(front.hp,170)
  front.hp=60
  advance(g,7+1/60)
  assert.equal(gun.x,x)
  assert.equal(g.at(1,4).hp,300)
  assert.equal(g.at(2,1).hp,240)
  assert.deepEqual(shots,[[300,3],[600,3],[900,3],[1320,3],[1740,1]])
})

test('火枪空路停步不越界，受控期间不射击，恢复后能攻击新部署的目标',()=>{
  const g=sandbox(undefined,()=>0)
  const gun=g.spawn(0,'musketeer')
  advance(g,12)
  assert.equal(gun.walked,3)
  g.add('gold',0,2)
  gun.stoneUntil=g.time+4
  advance(g,8)
  assert.equal(g.at(0,2).hp,300)
  advance(g,3)
  assert.equal(g.at(0,2).hp,240)
})

test('雷莹每七秒成对出现在召唤者后一格，只能由存活的召唤者召出',()=>{
  const g=sandbox(undefined,()=>1/3)
  g.spawn(0,'cicin')
  assert.equal(g.mobs.length,0)
  const mage=g.spawn(3,'cicinMage')
  assert.deepEqual([mage.speed,mage.hp],[.1,270])
  const count=g.spawned
  advance(g,7-1/60)
  assert.equal(g.summoned,0)
  advance(g,1/60)
  assert.equal(g.summoned,2)
  for(const m of g.mobs.slice(1)){
    assert.deepEqual([m.kind,m.row,m.x,m.hp,m.speed],['cicin',3,mage.x+1,40,.4])
  }
  assert.equal(g.spawned,count)
  advance(g,7)
  assert.equal(g.summoned,4)
  g.hit(mage,{damage:270})
  g.spawn(3,'cicin',mage)
  advance(g,7)
  assert.equal(g.summoned,4)
  assert.equal(g.mobs.length,4)
})

test('雷莹每秒造成 50 接触伤害，40 点伤害击杀，胜利等待召唤物清场',()=>{
  const g=sandbox()
  g.wave=g.stage.waves.length
  g.spawned=g.stage.waves.at(-1).length
  const mage=g.spawn(2,'cicinMage')
  const bug=g.spawn(2,'cicin',mage)
  g.hit(mage,{damage:300})
  g.add('gold',2,4)
  bug.x=5
  advance(g,1)
  assert.equal(g.state,'running')
  assert.ok(Math.abs(g.at(2,4).hp-250)<1e-6)
  g.hit(bug,{damage:39})
  assert.ok(!bug.dead)
  g.hit(bug,{damage:1})
  advance(g,1/60)
  assert.equal(g.state,'won')
  assert.equal(g.kills,2)
})

test('雷锤和冰胖自主前进一格各开一次盾，强制位移不计，护盾不随时间衰减',()=>{
  const openings=[]
  const g=sandbox((type,m)=>{if(type==='wardUp')openings.push(m.kind)},()=>1/3)
  const hammer=g.spawn(0,'hammer')
  const cryo=g.spawn(3,'cryoGunner')
  assert.deepEqual([hammer.hp,hammer.speed,cryo.hp,cryo.speed],[270,.2,810,.1])
  g.move(hammer,7,0,.2)
  advance(g,5-1/60)
  assert.equal(hammer.ward,0)
  g.hit(hammer,fire)
  advance(g,1/60)
  assert.deepEqual([hammer.ward,hammer.hp,hammer.stacks,cryo.ward],[4,250,0,0])
  advance(g,5)
  assert.deepEqual([cryo.ward,hammer.ward],[4,4])
  g.hit(hammer,wind)
  g.hit(cryo,wind)
  advance(g,10)
  assert.deepEqual([cryo.ward,hammer.ward],[3.5,3.5])
  assert.deepEqual(openings,['hammer','cryoGunner'])
})

test('元素盾仅按反应比例扣量，零附着、同属性及持续伤害被挡，破盾当击不穿透',()=>{
  const g=encounter()
  for(const [kind,same,opposite] of [['hammer',electro,ice],['cryoGunner',ice,electro]]){
    const m=target(g,0,8.5,kind)
    const hp=m.hp
    m.ward=8
    for(const attack of [{damage:9999},same,heroes.itto,{...fire,amount:0}])g.hit(m,attack)
    assert.equal(m.ward,8)
    g.hit(m,opposite)
    g.hit(m,heroes.xingqiu)
    assert.equal(m.ward,6.5)
    g.hit(m,fire)
    assert.equal(m.ward,kind==='hammer'?5.5:4.5)
    m.shocks=[{next:0,left:1,rule:{damage:10,interval:1}}]
    advance(g,1/60)
    g.hit(m,{...fire,damage:9999,amount:8})
    assert.deepEqual([m.hp,m.ward,m.aura,m.dead],[hp,0,null,undefined])
    g.hit(m,fire)
    assert.deepEqual([m.hp,m.aura,m.stacks],[hp-20,'fire',1])
  }
})

test('天星穿过元素盾直击本体，元素盾仍拦截扩散及火凤凰伤害，物理盾溢出照常扣血',()=>{
  const g=encounter()
  const a=target(g,1,4,'cryoGunner')
  a.ward=8
  g.place('zhongli',1,3)
  g.place('remove',1,3)
  advance(g,1)
  assert.deepEqual([a.ward,a.hp],[8,610])
  const b=target(g,1,5,'scout','fire',1)
  g.hit(b,wind)
  assert.equal(a.ward,6)
  target(g,1,0)
  advance(g,1/60)
  assert.deepEqual([a.ward,a.hp],[4,610])
  const guard=target(g,2,6,'guard')
  g.hit(guard,{damage:400})
  assert.deepEqual([guard.armor,guard.hp],[0,240])
})

test('诺艾尔在怪物脚下部署，1200 血盾，先扣盾，每 30 秒刷新不叠加',()=>{
  const g=encounter()
  const m=target(g,0,3.5)
  assert.equal(g.place('noelle',0,3),undefined)
  const u=g.at(0,3)
  assert.equal(g.money,425)
  assert.equal(g.cool.noelle,30)
  advance(g,5)
  assert.ok(Math.abs(u.shield-700)<1e-6)
  assert.equal(u.hp,1200)
  m.x=8
  advance(g,25-1/60)
  assert.ok(Math.abs(u.shield-700)<1e-6)
  assert.equal(g.available('noelle'),'部署冷却中')
  advance(g,1/60)
  assert.equal(u.shield,1200)
  u.shield=1
  m.x=3.5
  advance(g,1)
  assert.ok(Math.abs(u.hp-1101)<1e-6)
})
test('无守护时走过左边界还需完整一格才扣生命，每只只扣一次',()=>{
  const g=new Game()
  g.start()
  const m=target(g,1,0)
  m.speed=.2
  advance(g,5-1/60)
  assert.ok(m.x<-.99&&m.x>-1)
  assert.equal(g.lives,3)
  advance(g,1/60)
  assert.equal(g.lives,2)
  assert.equal(g.mobs.length,0)
  advance(g,1)
  assert.equal(g.lives,2)
})
test('迪卢克从身后 1 格起覆盖同路全程，每路一次，幸存者再走一格才突破',()=>{
  const casts=[]
  const g=encounter((type,u)=>{if(type==='phoenix')casts.push([u.row,u.x])})
  const survivor=target(g,1,0,'rock')
  const rear=target(g,1,-1)
  const rock=target(g,1,9.5,'rock')
  const other=target(g,2,7)
  advance(g,1/60)
  assert.deepEqual(casts,[[1,-1]])
  assert.equal(rear.dead,true)
  assert.equal(g.lives,3)
  assert.deepEqual([rock.armor,rock.stacks,rock.aura],[200,1,'fire'])
  assert.equal(survivor.armor,200)
  assert.equal(other.hp,270)
  survivor.speed=.2
  advance(g,5-1/60)
  assert.equal(g.lives,3)
  advance(g,1/60)
  assert.equal(g.lives,2)
  assert.deepEqual(casts,[[1,-1]])
  assert.equal(g.protection[2],true)
})
test('暴徒承受 370 护盾伤害后速度提高至普通的 2 倍',()=>{
  const g=encounter()
  g.spawn(1,'brute')
  const m=g.mobs[0]
  assert.equal(m.hp,540)
  assert.equal(m.speed,.5/5.5)
  g.hit(m,{damage:370})
  assert.equal(m.speed,2/5.5)
  assert.equal(m.enraged,true)
  g.hit(m,{damage:539})
  assert.ok(!m.dead)
  g.hit(m,{damage:1})
  assert.ok(m.dead)
})

test('行秋每 3 击附水 0.5，甘雨每次歇 3 秒蓄力 1.5 秒射出霜华箭',()=>{
  const shots=[]
  const g=encounter((type,u)=>{if(type==='shoot')shots.push([u.kind,Math.round(g.time*60)])},core)
  g.place('xingqiu',0,0)
  g.place('ganyu',3,0)
  const first=target(g,0,2),second=target(g,0,3)
  const a=target(g,3,2),b=target(g,3,2.75),c=target(g,3,2.76),adjacent=target(g,4,2)
  advance(g,1.5)
  assert.equal(first.hp,260)
  assert.equal(first.aura,'water')
  first.aura=null;first.stacks=0
  advance(g,2)
  assert.equal(first.hp,240)
  assert.equal(first.aura,null)
  advance(g,1)
  assert.equal(first.hp,230)
  assert.equal(first.aura,'water')
  assert.equal(second.hp,270)
  assert.equal(heroes.ganyu.price,175)
  advance(g,.3)
  assert.deepEqual([a.hp,b.hp,c.hp,adjacent.hp],[250,270,270,270])
  assert.equal(a.aura,'ice')
  advance(g,.2)
  assert.deepEqual([a.hp,b.hp,c.hp,adjacent.hp],[200,220,270,270])
  assert.equal(b.aura,'ice')
  const rearIn=target(g,3,1.25),rearOut=target(g,3,1.24)
  const rearHits=g.near(a,heroes.ganyu.splash).map(t=>t.id)
  assert.ok(rearHits.includes(rearIn.id)&&!rearHits.includes(rearOut.id))
  advance(g,4.5)
  assert.deepEqual(shots.filter(s=>s[0]==='ganyu').map(s=>s[1]),[270,540])
  assert.deepEqual(shots.filter(s=>s[0]==='xingqiu').slice(0,5).map(s=>s[1]),[72,132,192,252,312])
  // Smoke-test Ganyu's rising frost-lance + delicate snowflower bloom and Hu Tao's flame butterflies.
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  const calls={fills:0,bezier:0,rays:0}
  const ctx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,
    bezierCurveTo(){calls.bezier++},fill(){calls.fills++},stroke:noop,
    createLinearGradient:grad,createRadialGradient:grad,globalAlpha:1
  }
  const vmEnv={
    ctx,cw:128,tau:Math.PI*2,unitScale:1,elements:{fire:{color:'#ff704b'}},durations:{slash:.47},
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    oval:noop,arc:noop,glow:noop,star:noop,frostFlake:noop,gemShard:noop,crescent:noop,polygon:noop,
    ray(){calls.rays++},releaseOffset:()=>[20,0]
  }
  const src=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const bloomCode=src.slice(src.indexOf('function frostflakeBloom('),src.indexOf('function iceFlower('))
  const hutaoCode=src.slice(src.indexOf('function drawFlameButterfly('),src.indexOf('function spaceCuts('))
  const {frostflakeBloom,swordSweep}=vm.runInNewContext(bloomCode+'\n'+hutaoCode+'\n({frostflakeBloom,swordSweep})',vmEnv)
  for(const t of [.08,.22,.35,.65,.88])frostflakeBloom(t)
  assert.ok(calls.fills>0&&calls.rays>=15)
  calls.bezier=0
  for(const t of [.1,.35,.65])swordSweep(t,'hutao',{range:2,element:'fire'})
  assert.ok(calls.bezier>=8,'Hu Tao thrust renders flame butterfly wings')
})
test('冻结停止行动，火融化立即解冻，重复冻结每次减 0.5 秒至 0.5 秒且不解除石化',()=>{
  const g=encounter()
  const m=target(g,1,5,'scout','water',.5)
  m.speed=.2
  g.hit(m,heroes.ganyu)
  assert.equal(m.frozenUntil,3)
  assert.equal(m.aura,null)
  advance(g,.6)
  assert.equal(m.x,5)
  g.hit(m,{...fire,amount:0})
  assert.equal(m.frozenUntil,3)
  g.hit(m,fire)
  assert.equal(m.hp,190)
  assert.equal(m.frozenUntil,0)
  advance(g,.1)
  assert.ok(m.x<5)
  m.aura='ice';m.stacks=.5
  g.hit(m,heroes.xingqiu)
  assert.equal(m.frozenUntil,g.time+2.5)
  m.stoneUntil=4
  const pos=m.x
  g.hit(m,fire)
  advance(g,1)
  assert.equal(m.x,pos)
})
test('双向感电按秒独立跳三次，剩余附着按比例保留',()=>{
  for(const [aura,hit] of [['water',heroes.keqing],['electro',heroes.xingqiu]]){
    const g=encounter(),m=target(g,0,5,'scout',aura,1)
    g.hit(m,hit)
    assert.equal(m.stacks,.5)
    const hp=m.hp
    advance(g,.9);assert.equal(m.hp,hp)
    advance(g,.1);assert.equal(m.hp,hp-10)
    advance(g,3);assert.equal(m.hp,hp-30)
    assert.equal(g.reactionCount,1)
  }
})
test('水火蒸发双向倍率与消耗',()=>{
  const m={hp:270,armor:0,aura:'fire',stacks:2}
  assert.equal(resolve(m,heroes.xingqiu).damage,20)
  assert.equal(m.stacks,1)
  Object.assign(m,{aura:'water',stacks:1})
  assert.equal(resolve(m,fire).damage,30)
  assert.equal(m.stacks,.5)
})
test('钟离 0.6 秒给各行前排加盾，移除 1 秒后天星同时破盾、伤本体和石化',()=>{
  const breaks=[]
  const g=encounter((type,m)=>{
    if(type==='break')breaks.push([m.kind,m.armor,m.hp,m.stoneUntil-g.time])
  })
  g.add('noelle',1,2);g.add('gold',1,0);g.add('gold',4,1)
  const [front,back,last]=g.units
  const rock=target(g,1,1,'rock'),guard=target(g,3,4,'guard'),outer=target(g,4,2.5,'rock')
  guard.hp=500 // Keep one target alive above its retreat threshold for the full petrification.
  const center=target(g,2,2,'guard'),outside=target(g,2,4.01,'rock')
  assert.equal(g.place('zhongli',2,2),undefined)
  advance(g,.6-1/60)
  assert.equal(g.money,300)
  assert.deepEqual([front.jade,rock.armor,guard.armor],[0,1100,370])
  advance(g,1/60)
  assert.equal(g.at(2,2).jade,750)
  assert.deepEqual([front.shield,front.jade,back.jade,last.jade],[1200,750,0,750])
  advance(g,1)
  assert.equal(g.cool.zhongli,50)
  assert.equal(g.at(2,2).kind,'zhongli')
  g.place('remove',2,2)
  assert.equal(g.at(2,2),undefined)
  advance(g,59/60)
  assert.deepEqual(breaks,[])
  assert.equal(center.stoneUntil,undefined)
  assert.equal(center.hp,270)
  advance(g,1/60)
  assert.deepEqual(breaks,[['rock',0,70,8],['guard',0,300,8],['guard',0,70,8]])
  guard.speed=.2
  assert.deepEqual([center.armor,outside.armor],[0,1100])
  assert.deepEqual([rock.armor,rock.hp,guard.armor,outer.armor],[0,70,0,1100])
  front.shield=50
  target(g,1,3)
  advance(g,1)
  assert.ok(Math.abs(front.jade-700)<1e-6)
  assert.equal(front.hp,1200)
  advance(g,6.9);assert.equal(guard.x,4)
  advance(g,.2);assert.ok(guard.x<4)
})
test('钟离登场后每 50 秒刷新一次玉璋护盾，周期内保持待机并在末尾起手蓄力',()=>{
  const jades=[]
  const g=encounter((type,u)=>{if(type==='jade')jades.push([Math.round(g.time*60),u.kind,u.jade])})
  g.add('noelle',1,2);g.add('gold',1,0)
  assert.equal(g.place('zhongli',2,2),undefined)
  const zl=g.at(2,2),front=g.at(1,2),back=g.at(1,0)
  advance(g,.6)
  assert.equal(front.jade,750)
  assert.equal(zl.jade,750)
  assert.equal(back.jade,0)
  assert.equal(jades.length,2)
  front.jade=200
  g.add('ember',1,4)
  const newFront=g.at(1,4)
  const BattlePoses=require('../battleposes.js')
  const frames={待机:1,起手:1,蓄力:1}
  const motion={entry:-1,hit:-1,cast:-1,action:null}
  advance(g,10)
  assert.equal(BattlePoses.hero(g,zl,motion,g.time,frames),'待机')
  advance(g,40-1/60)
  assert.equal(front.jade,200)
  assert.equal(newFront.jade,0)
  assert.equal(BattlePoses.hero(g,zl,motion,g.time,frames),'蓄力')
  advance(g,1/60)
  assert.equal(newFront.jade,750)
  assert.equal(zl.jade,750)
  assert.equal(front.jade,200)
  assert.equal(jades.length,4)
  advance(g,49.55)
  assert.equal(BattlePoses.hero(g,zl,motion,g.time,frames),'起手')
  // Render smoke test for Zhongli's 3D Jade Shield cylinder & apply burst
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  let ops=0
  const env={
    ctx:{save:noop,restore:noop,translate:noop,scale:noop,beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,ellipse(){ops++},clip:noop,fill(){ops++},fillRect(){ops++},createLinearGradient:grad,createRadialGradient:grad,fillStyle:'',globalAlpha:1},
    tau:Math.PI*2,clamp:v=>Math.max(0,Math.min(1,v)),ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    polygon(){ops++},stroke(){ops++},star(){ops++},gemShard(){ops++},glow:noop
  }
  const fxSrc=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const code=fxSrc.slice(fxSrc.indexOf('function jadeRune('),fxSrc.indexOf('function ward('))
  const {jadeCylinderBack,jadeCylinderFront,jadeApplyBurst}=vm.runInNewContext(code+'\n({jadeCylinderBack,jadeCylinderFront,jadeApplyBurst})',env)
  for(const [phase,hit] of [[0,0],[1.2,0],[2.5,.6]]){
    ops=0
    jadeCylinderBack(phase,hit)
    assert.ok(ops>5,'jadeCylinderBack renders')
    ops=0
    jadeCylinderFront(phase,hit)
    assert.ok(ops>8,'jadeCylinderFront renders')
  }
  for(const t of [.05,.35,.75]){
    ops=0
    jadeApplyBurst(t)
    assert.ok(ops>6,'jadeApplyBurst renders')
  }
})
test('钟离未赋盾即牺牲，原格再部署不影响天星按落地时的位置选敌',()=>{
  const g=encounter()
  g.place('zhongli',2,2)
  const incoming=target(g,2,5,'rock'),leaving=target(g,1,2,'rock')
  g.damageHero(g.at(2,2),750)
  advance(g,.5)
  g.add('gold',2,2)
  incoming.x=3.9;leaving.x=4.1
  advance(g,.5)
  assert.deepEqual([incoming.hp,leaving.hp,g.at(2,2).jade],[70,270,0])
  assert.equal(g.delayed.length,0)
})
test('白术每 4 秒治疗：优先回血，全满后仅给前排加盾，血盾均满不触发',()=>{
  const heals=[]
  const g=encounter((type,u,data)=>{if(type==='heal')heals.push([u.kind,data.restored,data.shield])},core)
  g.place('baizhu',1,0);g.add('ember',1,2);g.add('gold',2,0)
  const [bz,a,b]=g.units
  a.hp=275;b.hp=10
  advance(g,3.9);assert.equal(heals.length,0)
  advance(g,.15)
  assert.deepEqual([a.hp,a.shield,b.hp],[300,0,10])
  assert.deepEqual(heals,[['ember',25,0]])
  advance(g,4)
  assert.deepEqual([a.shield,bz.shield],[50,0])
  advance(g,8)
  assert.equal(a.shield,150)
  const countBefore=heals.length
  advance(g,8)
  assert.equal(heals.length,countBefore)
  g.add('noelle',1,4)
  const n=g.at(1,4)
  n.hp=1000
  advance(g,1/60)
  assert.equal(n.hp,1050)
  assert.equal(n.shield,1200)
  n.hp=1200
  const afterFull=heals.length
  advance(g,8)
  assert.equal(heals.length,afterFull)
})
test('刻晴普攻只打最近一名，第 4 次只对主目标附雷，三路前方 2 格追加无附着连斩',()=>{
  const cuts=[]
  const g=encounter((type,m,burst)=>{if(type==='cut')cuts.push([m.row,burst])},core)
  g.place('keqing',2,2)
  const targets=[1,2,3].map(r=>target(g,r,4.5))
  const outside=[target(g,0,3),target(g,1,4.51),target(g,2,2)]
  advance(g,7.1)
  assert.deepEqual(cuts,[[2,false],[2,false],[2,false]])
  assert.deepEqual(targets.map(m=>m.hp),[270,210,270])
  assert.deepEqual(targets.map(m=>m.aura),[null,'electro',null])
  for(const m of targets){m.aura='water';m.stacks=2}
  advance(g,.2)
  assert.deepEqual(cuts.slice(3),[[1,true],[2,true],[3,true]])
  assert.deepEqual(targets.map(m=>m.hp),[210,130,210])
  assert.equal(g.reactionCount,1)
  assert.equal(g.at(2,2).count,0)
  for(const m of outside)assert.equal(m.hp,270)
})

test('凝光首次 6 秒，仅在璃月最左两列后续生产速度 +75%，蒙德与稻妻固定 24 秒',()=>{
  const events=[]
  const g=new Game((type,u,n)=>{if(type==='income'&&u)events.push([Number(g.time.toFixed(2)),u.col,n])},()=>0,{...levels[9],budget:300})
  g.chooseTeam(['ningguang',...g.pool.filter(k=>k!=='ningguang')].slice(0,6))
  for(const col of [0,1,2])g.place('ningguang',0,col)
  assert.equal(g.money,150)
  g.start()
  advance(g,34)
  const tickAt=t=>Number((Math.ceil(t*60)/60).toFixed(2))
  const second=tickAt(6+24/1.75)
  const third=tickAt(6+48/1.75)
  assert.deepEqual(events,[[6,0,25],[6,1,25],[6,2,25],[second,0,25],[second,1,25],[30,2,25],[third,0,25],[third,1,25]])
  const other=[]
  const h=new Game((type,u)=>{if(type==='income'&&u)other.push(Number(h.time.toFixed(2)))},()=>0,{...levels.find(l=>l.code==='5-9'),budget:300})
  h.chooseTeam([...core,'lisa','klee'])
  h.place('ningguang',0,0)
  h.start()
  advance(h,31)
  assert.deepEqual(other,[6,30])
})
function craneBattle(emit,row=2,col=3){
  const g=encounter(emit,['xianyun','ningguang','xingqiu','ganyu','baizhu','keqing'])
  assert.equal(g.place('xianyun',row,col),undefined)
  assert.equal(g.money,200)
  return g
}
test('诺艾尔和闲云的部署冷却均为 30 秒',()=>{
  const g=encounter(undefined,['noelle','xianyun','ember','gold','ganyu','jean'])
  for(const id of ['noelle','xianyun'])assert.equal(g.place(id,0,id==='noelle'?1:0),undefined)
  assert.equal(g.money,125)
  g.money=500
  advance(g,30-1/60)
  for(const id of ['noelle','xianyun'])assert.equal(g.available(id),'部署冷却中')
  advance(g,1/60)
  for(const id of ['noelle','xianyun'])assert.equal(g.available(id),undefined)
})
test('闲云 1.2 秒蓄好首个机关，之后每 2.2 秒蓄一个机关，部分蓄力时发射不重置进度，持续有敌时每次仅发一鹤',()=>{
  const casts=[]
  const g=craneBattle((type,u,data)=>{if(type==='crane')casts.push([Math.round(g.time*60),data.length])})
  const u=g.units[0]
  advance(g,1.2-1/60)
  assert.equal(u.stored,0)
  advance(g,1/60)
  assert.equal(u.stored,1)
  advance(g,1)
  const m=target(g,2,7)
  advance(g,1/60)
  assert.equal(u.stored,0)
  advance(g,5)
  assert.deepEqual(casts,[[133,1],[204,1],[336,1]])
  assert.equal(m.hp,210)
})
test('闲云仅索敌本行与上下相邻行，最多存三鹤，满蓄以 0.2 秒间隔依次发射并重新等待 2.2 秒',()=>{
  const launches=[]
  const g=craneBattle((type,u,data)=>{if(type==='crane')launches.push([Math.round(g.time*60),data[0].id])}),u=g.units[0]
  const outside=[target(g,0,3.5),target(g,4,3.5)]
  for(const n of [1,2,3,3]){
    advance(g,n===1?1.2:2.2)
    assert.equal(u.stored,n)
  }
  const inRange=[target(g,2,2),target(g,1,5),target(g,3,6)]
  advance(g,1/60)
  const t0=Math.round(g.time*60)
  assert.equal(u.stored,2)
  assert.equal(g.cranes.length,1)
  advance(g,.2)
  assert.equal(u.stored,1)
  advance(g,.2)
  assert.equal(u.stored,0)
  assert.deepEqual(launches,[[t0,inRange[0].id],[t0+12,inRange[1].id],[t0+24,inRange[2].id]])
  advance(g,2.2-.4-1/60)
  assert.deepEqual(outside.map(m=>m.hp),[270,270])
  assert.deepEqual(inRange.map(m=>m.hp),[250,250,250])
  assert.equal(g.cranes.length,0)
  advance(g,1/60)
  assert.equal(g.cranes.length,1)
})
test('闲云优先分攻，每个目标分别承受 20、10，仅首个机关附带 0.5 风',()=>{
  const g=craneBattle()
  advance(g,10)
  const a=target(g,1,2),b=target(g,3,7,'scout','ice',2)
  const hits=[]
  const hit=g.hit.bind(g)
  g.hit=(m,h)=>{hits.push([m.id,h.damage,h.amount]);hit(m,h)}
  advance(g,1.5)
  assert.deepEqual(hits,[[a.id,20,.5],[a.id,10,0],[b.id,20,0]])
  assert.equal(b.aura,'ice')
  assert.deepEqual([a.hp,b.hp],[240,250])
})
test('闲云同轮三鹤集火 40 点，两名闲云各自计算减伤',()=>{
  const g=craneBattle()
  g.add('xianyun',1,2)
  advance(g,10)
  const m=target(g,2,7)
  advance(g,2)
  assert.equal(m.hp,270-40*2)
  advance(g,2.2)
  assert.equal(m.hp,270-40*2-20*2)
})
test('闲云飞行中丢失目标仅在原范围内重选，中途无敌时保留未发机关',()=>{
  const g=craneBattle(undefined,0,0)
  advance(g,3.4)
  const first=target(g,1,4),next=target(g,0,6),outside=target(g,2,2)
  advance(g,1/60)
  assert.equal(g.cranes.length,1)
  assert.equal(g.units[0].stored,1)
  first.dead=true
  advance(g,1.5)
  assert.deepEqual([next.hp,outside.hp],[240,270])
  assert.equal(g.cranes.length,0)
  // If all targets disappear mid-volley, remaining unlaunched cranes stay stored.
  const g2=craneBattle(),u2=g2.units[0]
  advance(g2,5.6)
  assert.equal(u2.stored,3)
  const m=target(g2,2,7)
  advance(g2,1/60)
  assert.equal(u2.stored,2)
  m.dead=true
  advance(g2,.5)
  assert.equal(u2.stored,2)
  assert.equal(u2.volley,null)
})
test('闲云只有每轮首鹤能触发扩散和削元素盾，windDropBurst 绘制无异常',()=>{
  const g=craneBattle()
  advance(g,3.4)
  const back=target(g,2,2,'scout','fire',1)
  const warded=target(g,3,7,'hammer')
  warded.ward=8
  advance(g,1)
  assert.equal(back.aura,'fire')
  assert.ok(Math.abs(back.stacks-.55)<1e-8)
  assert.equal(back.hp,230)
  assert.equal(warded.ward,8)
  back.dead=true
  advance(g,2.2)
  assert.equal(warded.ward,7.75)
  // Smoke-test the spectral adeptal crane dissipation renderer across phases and directions.
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  const calls={bezier:0,quad:0,fills:0,strokes:0}
  const ctx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    bezierCurveTo(){calls.bezier++},quadraticCurveTo(){calls.quad++},
    fill(){calls.fills++},stroke(){calls.strokes++},
    createRadialGradient:grad,createLinearGradient:grad
  }
  const sandbox={
    ctx,tau:Math.PI*2,clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    glow:noop,ray:noop,arc:noop,oval:noop,petals:noop,burst:noop,star:noop,leaf:noop
  }
  const src=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const start=src.indexOf('function drawAdeptalCrane(')
  const end=src.indexOf('function jadeLance(')
  const fn=vm.runInNewContext(src.slice(start,end)+'\nwindDropBurst',sandbox)
  for(const vx of [1,-1])for(const t of [.05,.25,.55,.85])fn(t,{vx,vy:0,slot:0})
  assert.ok(calls.bezier>0&&calls.quad>0&&calls.fills>0&&calls.strokes>0)
})
test('魈只在守护线触发，身后 1 格至前方 3 格各受 400 风伤并击退 3 格',()=>{
  const casts=[]
  const g=encounterWithXiao((type,u,data)=>{if(type==='xiaoDash')casts.push([u.x,data.reach])})
  const edge=target(g,2,3,'rock')
  const ward=target(g,2,1,'cryoGunner')
  ward.ward=8
  const outside=target(g,2,3.01)
  const side=target(g,1,2)
  advance(g,2)
  assert.equal(casts.length,0)
  const front=target(g,2,0,'brute')
  const rear=target(g,2,-1,'rock')
  advance(g,1/60)
  assert.deepEqual(casts,[[-1,3]])
  assert.deepEqual([front.hp,edge.armor,ward.ward,rear.armor],[510,700,7.5,700])
  assert.deepEqual([front.x,edge.x,ward.x,rear.x],[3,6,4,2])
  assert.deepEqual([outside.hp,side.hp,outside.x,side.x],[270,270,3.01,2])
  assert.equal(g.lives,3)
  advance(g,4)
  assert.equal(casts.length,1)
  assert.equal(g.guardRows[2].remaining,2)
})
function encounterWithXiao(emit){
  const g=new Game(emit,()=>.5,levels.find(l=>l.code==='5-9'))
  assert.equal(g.chooseTeam([...core,'lisa','klee'],'xiao'),undefined)
  g.start()
  return g
}
test('魈击退后即便冷却已过也不追击，等敌人走回守护线才打第二次',()=>{
  const times=[]
  const g=encounterWithXiao(type=>{if(type==='xiaoDash')times.push(g.time)})
  const tough=target(g,1,0,'rock')
  tough.speed=.2
  advance(g,15)
  assert.equal(times.length,1)
  assert.ok(tough.x>0&&tough.x<.1)
  assert.equal(tough.armor,700)
  advance(g,.5)
  assert.equal(times.length,2)
  assert.ok(times[1]-times[0]>=15)
  assert.equal(tough.armor,300)
  assert.ok(tough.x>2.9)
  assert.equal(g.lives,3)
})
test('魈每路独立冷却 1 秒，第三次触发后退场，第四只正常突破',()=>{
  const casts=[]
  const g=encounterWithXiao((type,u,data)=>{if(type==='xiaoDash')casts.push([u.row,data.index])})
  target(g,1,0)
  advance(g,1/60)
  const waiting=target(g,1,0,'rock')
  waiting.speed=.2
  target(g,2,0)
  advance(g,1-1/60)
  assert.deepEqual(casts,[[1,1],[2,1]])
  assert.ok(waiting.x<0&&waiting.armor===1100)
  advance(g,1/60)
  assert.deepEqual(casts.at(-1),[1,2])
  assert.ok(Math.abs(waiting.x-2.8)<1e-8)
  advance(g,2)
  assert.equal(casts.length,3)
  assert.equal(g.protection[1],true)
  target(g,1,0)
  advance(g,1/60)
  assert.deepEqual(casts.at(-1),[1,3])
  assert.equal(g.protection[1],false)
  assert.equal(g.guardRows[2].remaining,2)
  const last=target(g,1,0)
  last.speed=.2
  advance(g,5)
  assert.equal(g.lives,2)
  assert.equal(casts.length,4)
})
test('胡桃从 2-7 起可用，150 原石，攻击前扣 8% 当前生命，每损 2% 生命 +1 基础伤害',()=>{
  assert.ok(!levels[14].roster.includes('hutao'))
  const losses=[]
  const g=new Game((type,u,data)=>{if(type==='selfLoss'&&u.kind==='hutao')losses.push(data.loss)},()=>.5,levels[15])
  assert.equal(g.chooseTeam(['hutao','ember','gold','ganyu','lisa','noelle']),undefined)
  g.start()
  assert.equal(g.place('hutao',2,2),undefined)
  assert.equal(g.money,g.stage.budget-150)
  const u=g.at(2,2)
  assert.deepEqual([u.hp,g.cool.hutao],[ice.hp,ice.cooldown])
  const targets=[target(g,2,3.2),target(g,2,4.5)]
  const others=[target(g,1,3),target(g,2,4.51),target(g,2,2.49)]
  advance(g,1.2)
  // 1st hit: 750 * 0.08 = 60 loss -> 690 HP (8% lost -> +4 base dmg) -> 44 fire dmg.
  assert.equal(u.hp,690)
  assert.deepEqual(losses,[60])
  for(const m of targets)assert.deepEqual([m.hp,m.aura,m.stacks],[226,'fire',1])
  for(const m of others)assert.equal(m.hp,270)
  advance(g,ice.period-1/60)
  assert.equal(targets[1].hp,226)
  advance(g,1/60)
  // 2nd hit: 690 * 0.08 = 55.2 loss -> 634.8 HP (15.36% lost -> +7.68 base dmg) -> 47.68 fire dmg.
  assert.ok(Math.abs(u.hp-634.8)<1e-6)
  assert.ok(Math.abs(targets[1].hp-(226-47.68))<1e-6)
  // Exact front-cell edge (x=2.5) is also included in range.
  const edge=target(g,2,2.5)
  advance(g,ice.period)
  assert.ok(edge.hp<270)
  assert.equal(g.at(2,2).x,2.5)
})
test('胡桃受击首次降至 30% 及以下释放安神秘法（享低血增伤与增益，触核，回 30% 生命，仅一次）',()=>{
  const events=[]
  const g=new Game((type,u,data)=>{if(u?.kind==='hutao'&&['soother','heal'].includes(type))events.push([type,data])},()=>.5,levels.at(-1))
  g.chooseTeam(['hutao','furina','ember','gold','ganyu','lisa','noelle','zhongli','dehya'])
  g.start()
  assert.equal(g.place('hutao',2,2),undefined)
  assert.equal(g.place('furina',2,1),undefined)
  const u=g.at(2,2),f=g.at(2,1)
  f.revelryUntil=g.time+10
  const m=target(g,2,3.5)
  const out=target(g,2,4.6)
  m.hp=500;out.hp=500
  // Drop Hu Tao to exactly 30% (225 HP -> 70% lost -> +35 base dmg -> 75 * 1.75 = 131.25).
  g.damageHero(u,525)
  assert.equal(u.sootherUsed,true)
  assert.ok(Math.abs(u.hp-450)<1e-6)
  assert.ok(Math.abs(m.hp-(500-75*1.75))<1e-6)
  assert.deepEqual([m.aura,m.stacks],['fire',2])
  assert.equal(out.hp,500)
  assert.deepEqual(events.map(e=>e[0]),['soother','heal'])
  assert.ok(Math.abs(events[1][1].restored-225)<1e-6)
  // Dropping <= 30% again must not trigger a second time.
  g.damageHero(u,300)
  assert.equal(events.filter(e=>e[0]==='soother').length,1)
  assert.ok(Math.abs(u.hp-150)<1e-6)
})
test('胡桃自扣血触发安神秘法、致命伤害不触发、空目标仍回血、适配迪希雅加血上限',()=>{
  const events=[]
  const g=new Game((type,u)=>{if(u?.kind==='hutao'&&type==='soother')events.push(g.time)},()=>.5,levels.at(-1))
  g.chooseTeam(['hutao','dehya','ember','gold','ganyu','lisa','noelle','zhongli','venti'])
  g.start()
  assert.equal(g.place('hutao',2,2),undefined)
  const u=g.at(2,2)
  // Lethal hit must NOT trigger soother.
  g.damageHero(u,750)
  assert.equal(events.length,0)
  assert.equal(u.sootherUsed,undefined)

  // With Dehya (+10% max HP -> 825 max HP), threshold is 247.5, heal is 247.5.
  const ev2=[]
  const g2=new Game((type,unit,data)=>{if(unit?.kind==='hutao'&&['soother','heal'].includes(type))ev2.push([type,data])},()=>.5,levels.at(-1))
  g2.chooseTeam(['hutao','dehya','ember','gold','ganyu','lisa','noelle','zhongli','venti'])
  g2.start()
  assert.equal(g2.place('hutao',2,2),undefined)
  assert.equal(g2.place('dehya',2,1),undefined)
  const u2=g2.at(2,2)
  assert.ok(Math.abs(u2.maxHp-825)<1e-6)
  // No enemies: drop to 247.5 HP -> still casts soother and heals 247.5.
  g2.damageHero(u2,825-247.5)
  assert.equal(ev2.filter(e=>e[0]==='soother').length,1)
  assert.ok(Math.abs(u2.hp-495)<1e-6)

  // Self-loss crossing 30% on normal attack triggers soother right after the attack lands.
  const ev3=[]
  const g3=new Game((type,unit)=>{if(unit?.kind==='hutao'&&['slash','soother','heal'].includes(type))ev3.push(type)},()=>.5,levels[15])
  g3.chooseTeam(['hutao','ember','gold','ganyu','lisa','noelle'])
  g3.start()
  assert.equal(g3.place('hutao',2,2),undefined)
  const u3=g3.at(2,2)
  // Set HP just above 30% so 8% self-loss crosses <= 225.
  u3.hp=240
  const m3=target(g3,2,3.5);m3.hp=500
  advance(g3,1.2)
  assert.deepEqual(ev3,['slash','soother','heal'])
  assert.equal(u3.sootherUsed,true)
  assert.ok(Math.abs(u3.hp-(240*.92+225))<1e-6)
  // Normal attack hit: 40 + (1 - 220.8/750)/0.02 = 75.28; Soother hit: 40 + 35.28 = 75.28.
  // Same-tick fire attachment respects the global 2.5s per-element aura cooldown (remains 1U fire).
  assert.ok(Math.abs(m3.hp-(500-75.28*2))<1e-6)
  assert.deepEqual([m3.aura,m3.stacks],['fire',1])
})
test('阵容与守护校验，守护独立且可不选，战斗锁定阵容',()=>{
  const level={...levels.find(l=>l.code==='5-9'),guardians:['xiao']}
  const g=new Game(undefined,Math.random,level)
  const team=[...core,'lisa','klee']
  g.start()
  assert.equal(g.state,'ready')
  assert.ok(g.chooseTeam(team.slice(1)))
  assert.ok(g.chooseTeam([...team.slice(1),team[1]]))
  assert.ok(g.chooseTeam([...team,'ember']))
  assert.ok(g.chooseTeam(team,'diluc'))
  assert.equal(g.chooseTeam(team,'xiao'),undefined)
  assert.equal(g.guardian,'xiao')
  assert.ok(g.protection.every(Boolean))
  assert.equal(g.chooseTeam(team),undefined)
  assert.equal(g.guardian,null)
  team[0]='ember'
  assert.equal(g.team[0],'ningguang')
  assert.ok(g.place('ember',1,2))
  assert.equal(g.place('ningguang',1,2),undefined)
  assert.ok(g.chooseTeam(team))
  g.start()
  assert.ok(g.chooseTeam(team))
  assert.ok(g.place('ember',0,0))
  assert.ok(!g.protection.some(Boolean))
  assert.equal(heroes.frost.price,125)
  const few=new Game()
  assert.deepEqual(few.team,['ember'])
  few.start()
  assert.equal(few.state,'running')
})

test('稻妻、须弥各增加一个出战位，回到之前的关卡恢复对应上限',()=>{
  for(const [index,size] of [[17,6],[18,7],[26,7],[27,8],[35,8],[17,6]]){
    const level=levels[index]
    const g=new Game(undefined,Math.random,level)
    assert.equal(level.teamSize,size)
    assert.ok(g.chooseTeam(g.pool.slice(0,size-1)))
    assert.ok(g.chooseTeam(g.pool.slice(0,size+1)))
    assert.equal(g.chooseTeam(level.recommended??g.pool.slice(0,size)),undefined)
    assert.equal(g.team.length,size)
  }
})
