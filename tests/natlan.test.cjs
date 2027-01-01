const test=require('node:test')
const assert=require('node:assert/strict')
const {heroes,levels,unlockCondition,unitRegion}=require('../rules')
const {Game}=require('../engine')
const {round}=require('./round.cjs')
const stages=levels.filter(l=>l.region==='natlan')
const ids=stages.map(l=>l.unlock)
const level=stages.at(-1)
function setup(rng=()=>.5,team=ids){
  const events=[]
  const g=new Game((type,u,data)=>events.push({type,u,data}),rng,{...level,firstWaveDelay:999})
  assert.equal(g.chooseTeam(team),undefined)
  g.start()
  const hit=g.hit.bind(g)
  g.hits=[]
  g.hit=(m,h,...args)=>{g.hits.push({m,...h});return hit(m,h,...args)}
  g.events=events
  return g
}
function advance(g,seconds){
  for(let i=0;i<Math.round(seconds*60);i++)g.tick(1/60)
}
function add(g,kind,row=2,col=2){g.add(kind,row,col);return g.units.at(-1)}
function enemy(g,x=5,row=2){return Object.assign(g.spawn(row,'scout'),{x,speed:0,hp:9999})}

test('纳塔 · 九关逐一解锁，推荐阵容完整，波次顺序与结算',()=>{
  assert.deepEqual(ids,['kinich','mualani','ororon','chasca','mavuika','citlali','xilonen','iansan','skirk'])
  const totals=[54,64,66,100,98,108,140,170,234]
  for(const [i,l] of stages.entries()){
    assert.equal(l.teamSize,9)
    assert.equal(new Set(l.recommended).size,9)
    assert.ok(l.recommended.includes(l.unlock))
    assert.ok(!l.roster.includes('kachina'),l.code)
    assert.ok(!l.recommended.includes('kachina'),l.code)
    assert.deepEqual(l.roster.filter(k=>heroes[k].natlan),ids.slice(0,Math.min(i+1,8)))
    assert.equal(unlockCondition(l.unlock),'从 '+l.code+' 起可用')
    assert.deepEqual(l.unlocks,[ids[i]])
    if(i===stages.length-1){
      assert.equal(heroes.skirk.natlan,false)
      assert.equal(heroes.skirk.region,'other')
      assert.equal(unitRegion('skirk'),'other')
    }
    assert.equal(l.waves.flat().length,totals[i],l.code)
    for(const wave of l.waves.slice(2)){
      const groups=new Map()
      for(const entry of wave){
        if(!groups.has(entry[3]))groups.set(entry[3],[])
        groups.get(entry[3]).push(entry)
      }
      for(const entries of groups.values()){
        const primary=entries.filter(e=>e[2]!=='abyssLeaf')
        assert.equal(primary.length,5,l.code)
        assert.equal(new Set(primary.map(e=>e[1])).size,5,l.code)
      }
    }
    const g=new Game(undefined,()=>.5,l)
    assert.equal(g.chooseTeam(l.recommended),undefined)
    const seen=[]
    const spawn=g.spawn.bind(g)
    g.spawn=(row,kind,...args)=>{seen.push([row,kind]);return spawn(row,kind,...args)}
    g.start()
    // Isolate the spawn and completion logic from the strength of a particular lineup.
    for(let step=0;step<60*900&&g.state==='running';step++){
      g.tick(1/60)
      for(const m of g.mobs)if(!m.dead&&g.entered(m))g.hit(m,{damage:5000,element:m.ward?"fire":undefined,antiAir:true})
    }
    assert.deepEqual(seen,l.waves.flat().map(([,row,kind])=>[row,kind]),l.code)
    assert.equal(g.state,'won',l.code)
    assert.equal(round(()=>.5,[],false,l)[0],'lost',l.code)
  }
  assert.deepEqual(ids.map(k=>[heroes[k].price,heroes[k].hp,heroes[k].cooldown]),[
    [200,300,8],[100,750,30],[150,300,8],[200,300,8],[350,750,50],[250,300,30],[125,300,8],[100,750,30],[300,750,50]])
})
test('阿乔 · 空路待命，龙息边界，四次后重新召唤',()=>{
  const g=setup(),u=add(g,'kinich')
  const outside=enemy(g,9.01)
  advance(g,5);assert.equal(u.breaths,4)
  const m=enemy(g),edge=enemy(g,6.5),miss=enemy(g,6.51),diag=enemy(g,6,1)
  advance(g,1/60)
  assert.deepEqual([m.hp,edge.hp,miss.hp,diag.hp,outside.hp],[9959,9959,9999,9959,9999])
  assert.equal(m.stacks,1)
  advance(g,13.5);assert.equal(u.breaths,0)
  advance(g,4.5);assert.equal(u.breaths,3)
  assert.equal(g.events.filter(e=>e.data?.action==='召唤').length,2)
})
test('卡齐娜 · 本格震击，隔两次附岩，实体护甲翻倍，接触可命中',()=>{
  const g=setup(),u=add(g,'kachina'),m=enemy(g,3),miss=enemy(g,3.01)
  m.armor=100;m.x=2.1
  advance(g,4.5)
  assert.deepEqual([m.armor,miss.hp],[60,9999])
  advance(g,13.5)
  assert.deepEqual(g.hits.map(h=>h.amount),[.5,0,0,.5])
  assert.equal(m.hp,9969)
  m.dead=true;miss.speed=.2
  advance(g,4.5)
  assert.ok(miss.hp<9999&&u.hp<1200)
})
test('玛拉妮 · 沿路行进，碰撞平摊，空路驶出后释放格子',()=>{
  assert.equal(heroes.mualani.price,100)
  assert.equal(heroes.mualani.speed,3.2)
  const g=setup()
  add(g,'mualani')
  const targets=[enemy(g),enemy(g,5.75),enemy(g,5.76),enemy(g,5,1)]
  advance(g,.5);assert.ok(g.units[0].surfX>4&&g.units[0].surfX<4.3)
  advance(g,.3)
  assert.deepEqual(targets.map(t=>t.hp),[9099,9099,9999,9999])
  assert.equal(g.units.length,0)
  add(g,'mualani',0);advance(g,2);assert.equal(g.units.length,1);assert.ok(g.units[0].surfX<9.5)
  advance(g,.25);assert.equal(g.units.length,0)
})
test('希诺宁 · 125 原石，三种曲目，无增伤/治疗目标时必产原石，增伤不叠加，生命最低者连续治疗',()=>{
  assert.equal(heroes.xilonen.price,125)
  const production=setup(()=>0)
  add(production,'xilonen');advance(production,15)
  assert.equal(production.money,level.budget+25+50)
  // No ally in front 3 cells and all healable allies at full HP -> always produce 50 primogems.
  for(const roll of [.5,.99]){
    const solo=setup(()=>roll)
    add(solo,'xilonen',2,2)
    advance(solo,15)
    assert.equal(solo.money,level.budget+25+50,`solo roll=${roll}`)
    assert.equal(solo.events.filter(e=>e.type==='natlan').at(-1)?.data.track,'原石')
  }
  const behindFull=setup(()=>.99)
  add(behindFull,'xilonen',2,3)
  add(behindFull,'ororon',2,1)
  const arle=add(behindFull,'arlecchino',2,0);arle.hp=100
  advance(behindFull,15)
  assert.equal(behindFull.money,level.budget+25+50)
  assert.equal(behindFull.events.filter(e=>e.type==='natlan').at(-1)?.data.track,'原石')
  // Injured healable ally behind Xilonen -> normal 3-way random (roll=.99 heals).
  const behindHurt=setup(()=>.99)
  add(behindHurt,'xilonen',2,3)
  const bh=add(behindHurt,'ororon',2,1);bh.hp=100
  advance(behindHurt,15)
  assert.equal(bh.hp,150)
  assert.equal(behindHurt.money,level.budget+25)
  // Ally in front 3 cells at full HP -> normal 3-way random (roll=.5 buffs).
  const g=setup()
  add(g,'xilonen',2,0);add(g,'xilonen',2,1)
  const u=add(g,'ororon',2,3),out=add(g,'kinich',2,5)
  advance(g,15)
  assert.ok(u.mixUntil>26);assert.equal(out.mixUntil,undefined)
  enemy(g,4.9);advance(g,1/60);assert.equal(g.hits[0].damage,13)
  const h=setup(()=>.99)
  add(h,'xilonen')
  const a=add(h,'kachina',2,4),b=add(h,'ororon',2,1)
  a.hp=300;b.hp=190
  advance(h,15);assert.equal(b.hp,240)
  advance(h,1);assert.deepEqual([a.hp,b.hp],[300,290])
})
test('玛薇卡 · 左四列天火每路首敌，原格强化保留血量且封顶，主动离场',()=>{
  const g=setup()
  assert.equal(g.place('mavuika',2,3),undefined)
  const u=g.at(2,3)
  const list=[enemy(g,5,0),enemy(g,5,1),enemy(g,5),enemy(g,6),enemy(g,5,3)]
  advance(g,2)
  assert.deepEqual(list.map(m=>m.hp),[9999,9979,9979,9999,9979])
  assert.equal(list[1].stacks,.5)
  assert.ok(g.place('mavuika',2,3))
  u.hp=327
  for(let i=0;i<2;i++){
    advance(g,50)
    assert.ok(g.place('mavuika',2,4))
    assert.equal(g.place('mavuika',2,3),undefined)
  }
  assert.equal(u.hp,327)
  advance(g,50)
  const money=g.money
  assert.ok(g.place('mavuika',2,3));assert.equal(g.money,money)
  const target=enemy(g,3.3)
  g.place('remove',2,3)
  assert.equal(target.hp,8649)
  assert.equal(target.stacks,2)
  assert.equal(g.events.filter(e=>e.type==='solar').length,1)
})
test('玛薇卡 · 驰轮追击与半径，撞击不逐帧叠伤，牺牲仍砸部署格',()=>{
  const g=setup(),u=add(g,'mavuika',2,4)
  enemy(g,6.51,1);enemy(g,5,0);advance(g,.1)
  assert.equal(u.bike.target,undefined)
  const m=enemy(g,6.5,1)
  advance(g,.6)
  assert.equal(u.bike.target,m)
  assert.ok(Math.abs(Math.hypot(u.bike.x-m.x,u.bike.row-m.row)-1)<1e-6)
  assert.equal(m.hp,9969)
  const angle=u.bike.angle
  m.x-=.25
  const side=enemy(g,m.x-1,m.row)
  advance(g,.5)
  assert.ok(Math.abs(u.bike.angle-angle-Math.PI)<1e-6)
  assert.deepEqual([m.hp,side.hp],[9969,9969])
  advance(g,.5)
  assert.ok(Math.abs(u.bike.angle-angle-2*Math.PI)<1e-6)
  assert.deepEqual([m.hp,side.hp],[9939,9969])
  const contacts=g.hits.filter(h=>h.m===m||h.m===side)
  assert.deepEqual(contacts.map(h=>[h.element,h.amount]),Array(3).fill(['fire',.5]))
  const back=enemy(g,2.5),outside=enemy(g,2.49)
  const killer=enemy(g,5.1)
  u.hp=.1;advance(g,1/60)
  assert.equal(killer.hp,9099)
  assert.equal(back.hp,9099)
  assert.equal(outside.hp,9999)
  assert.equal(killer.stacks,2)
  assert.equal(g.units.length,0)
})
test('欧洛伦 · 每 2 秒 10 雷伤，首击后最多四跳，逐击附雷，避开越界目标',()=>{
  assert.equal(heroes.ororon.period,2)
  assert.equal(heroes.ororon.first,2)
  assert.equal(heroes.ororon.damage,10)
  const g=setup()
  add(g,'ororon')
  const a=enemy(g),b=enemy(g,6.5,1),out=enemy(g,8.01,1)
  advance(g,3)
  assert.deepEqual([a.hp,b.hp,out.hp],[9969,9979,9999])
  assert.deepEqual(g.hits.map(h=>h.amount),[.5,.5,.5,.5,.5])
  advance(g,2)
  assert.deepEqual([a.hp,b.hp,out.hp],[9939,9959,9999])
  assert.equal(g.hits.length,10)
})
test('茜特菈莉 · 限两名，每路仅最前排持盾，5 点冰伤脉冲，转移与破盾停止脉冲',()=>{
  assert.equal(heroes.citlali.pulseDamage,5)
  const g=setup()
  g.place('citlali',2,0)
  const a=add(g,'kachina',1,3),b=add(g,'kinich',1,1),out=add(g,'kinich',0,1)
  const m=enemy(g,6,1),miss=enemy(g,6.01,1)
  advance(g,16)
  assert.deepEqual([a.opal,b.opal,out.opal],[300,0,undefined])
  assert.equal(m.hp,miss.hp-5);assert.equal(m.aura,'ice')
  a.shield=30;a.jade=20;g.damageHero(a,60);assert.equal(a.opal,290)
  const front=add(g,'kachina',1,4)
  advance(g,14)
  assert.deepEqual([a.opal,front.opal],[0,300])
  g.damageHero(front,301);assert.equal(front.hp,1199)
  assert.equal(g.place('citlali',3,1),undefined)
  advance(g,30)
  assert.match(g.place('citlali',0,0),/最多/)
})
test('伊安珊 · 即时退场，3×3 含斜角，12 秒后失效',()=>{
  const g=setup(),u=add(g,'ororon',1,1),out=add(g,'kinich',0,1)
  g.place('iansan',2,2)
  assert.equal(g.at(2,2),undefined);assert.equal(out.spiritUntil,undefined)
  assert.equal(u.spiritUntil,12)
  enemy(g,5,1);advance(g,13.5)
  assert.deepEqual(g.hits.filter(h=>h.element==='electro').map(h=>h.damage),[15,15,15,15,15,10])
})
test('恰斯卡 · 蓄力丢失目标重置，独立按人数加权，奇数弹附着，无染色时全风',()=>{
  const g=setup()
  const u=add(g,'chasca')
  for(const [i,k] of ['mavuika','ember','klee','ororon','citlali'].entries())add(g,k,1+Math.floor(i/3),1+i%3).locks=[{until:100}]
  const m=enemy(g)
  advance(g,2);m.x=10;advance(g,.1);assert.equal(u.charge,null)
  const rolls=[0,.59,.61,.81];g.rng=()=>rolls.shift()
  m.x=5;advance(g,4.4);assert.equal(g.hits.length,0)
  advance(g,.8)
  assert.deepEqual(g.hits.filter(h=>!h.indirect).map(h=>[h.element,h.damage,h.amount]),[
    ['fire',25,1],['fire',25,0],['electro',25,1],['ice',25,0],['wind',10,1],['wind',10,0]])
  const solo=setup()
  add(solo,'chasca');enemy(solo);advance(solo,5.2)
  assert.ok(solo.hits.length===6&&solo.hits.every(h=>h.element==='wind'&&h.damage===10))
})
test('玛拉妮 · 目标数量提高总伤害，范围外目标不参与均分',()=>{
  for(const [n,damage] of [[1,1200],[2,900],[3,800],[4,750],[5,720]]){
    const g=setup()
    add(g,'mualani')
    const targets=Array.from({length:n},(_,i)=>enemy(g,5+i*.15))
    const out=enemy(g,5.76),other=enemy(g,5,3)
    advance(g,1)
    assert.deepEqual(targets.map(m=>9999-m.hp),Array(n).fill(damage))
    assert.equal(out.hp,9999);assert.equal(other.hp,9999)
  }
})
test('玛薇卡 · 横纵半径各 2 格椭圆范围各命中一次，边界精确且只有终结技对空',()=>{
  const g=setup(),u=add(g,'mavuika',2,3)
  const air=Object.assign(g.spawn(2,'sporeLeaf'),{x:5,hp:9999,speed:0})
  advance(g,2)
  assert.equal(air.hp,9999)
  const cells=[]
  for(let dr=-2;dr<=2;dr++)for(let dx=-2;dx<=2;dx++){
    cells.push([enemy(g,u.x+dx,u.row+dr),dx*dx+dr*dr<=4])
  }
  const edges=[enemy(g,u.x+2,2),enemy(g,u.x+1.73,1),enemy(g,u.x,0)]
  const beyond=[enemy(g,u.x+2.01,2),enemy(g,u.x+1.74,1),enemy(g,u.x+.01,0)]
  g.place('remove',2,3)
  for(const [m,inside] of cells){
    assert.equal(m.hp,inside?9099:9999)
    assert.equal(m.stacks,inside?2:0)
  }
  assert.ok(edges.every(m=>m.hp===9099)&&beyond.every(m=>m.hp===9999))
  assert.deepEqual([air.hp,air.aura,air.stacks],[9099,'fire',2])
})
test('恰斯卡 · 一到两人保底 10，三人染色 15，最后两发恒为 10',()=>{
  for(const n of [1,2,3]){
    const g=setup()
    add(g,'chasca')
    for(let i=0;i<n;i++)add(g,'citlali',1,i+1)
    enemy(g);advance(g,5.2)
    const damage=Math.max(n*5,10)
    assert.deepEqual(g.hits.filter(h=>!h.indirect).map(h=>h.damage),[damage,damage,damage,damage,10,10])
  }
})
test('丝柯克 · 0.8 秒前方群斩（16 冰伤），吸裂隙触发三路前 2 格裂隙斩击',()=>{
  const g=setup(()=>.5,[...ids.slice(0,8),'skirk']),u=add(g,'skirk')
  const [a,b,c,rear,far,adjacent]=[enemy(g,3.5),enemy(g,4),enemy(g,4.5),enemy(g,2.49),enemy(g,4.51),enemy(g,4,1)]
  Object.assign(a,{aura:'water',stacks:1})
  Object.assign(b,{aura:'electro',stacks:1})
  advance(g,.8-1/60)
  assert.equal(a.hp,9999)
  advance(g,1/60)
  assert.deepEqual([a,b,c,rear,far,adjacent].map(t=>t.hp),[9983,9983,9983,9999,9999,9999])
  assert.deepEqual([c.aura,c.stacks,u.rifts.length],['ice',.5,2])
  const apply=(m,element)=>g.hit(m,{damage:0,element,amount:1})
  const other=enemy(g,8,0)
  apply(other,'ice');apply(other,'wind')
  assert.equal(u.rifts.length,2)
  apply(c,'wind')
  assert.equal(u.rifts.length,3)
  Object.assign(enemy(g,3.6),{aura:'water',stacks:2})
  advance(g,.8)
  assert.equal(u.rifts.length,3)
  // Place fresh targets right before the 12s absorption tick to verify the 3-lane × 2-cell multi-hit rift slash.
  advance(g,9.6)
  const [up,down,same,upRear,downFar,twoUp]=[
    enemy(g,4.5,1),enemy(g,2.5,3),enemy(g,4,2),enemy(g,2.49,1),enemy(g,4.51,3),enemy(g,3.5,0)
  ]
  const air=Object.assign(g.spawn(1,'sporeLeaf'),{x:3.5,hp:9999,speed:0})
  g.hits.length=0
  advance(g,.8)
  assert.deepEqual([u.rifts.length,u.iceBonus],[0,.75])
  assert.equal(9999-up.hp,70)
  assert.equal(9999-down.hp,70)
  assert.equal(9999-same.hp,70+28)
  advance(g,heroes.skirk.riftSlashGap*2)
  assert.equal(9999-up.hp,210)
  assert.equal(9999-down.hp,210)
  assert.equal(9999-same.hp,210+28)
  assert.deepEqual([upRear,downFar,twoUp,air].map(t=>t.hp),[9999,9999,9999,9999])
  assert.equal(g.hits.filter(h=>h.damage===70&&h.element==='ice'&&h.amount===0).length,8*3)
  assert.ok(g.hits.some(h=>h.damage===28&&h.element==='ice'&&h.amount===.5))
  const absorbs=g.events.filter(e=>e.type==='natlan'&&e.data?.action==='汲取').length
  // Verify 1 rift yields 1 slash (40 × 1.25 = 50) and 2 rifts yield 2 slashes (2 × 40 × 1.5 = 120).
  for(const [rifts,expectedPer,expectedTotal] of [[1,50,50],[2,60,120]]){
    const s=setup(()=>.5,[...ids.slice(0,8),'skirk']),su=add(s,'skirk')
    const target=enemy(s,4.2,1)
    su.rifts.push(...Array.from({length:rifts},(_,i)=>({x:4+i*.2,row:2})))
    su.absorbAt=s.time
    s.hits.length=0
    advance(s,heroes.skirk.riftSlashGap*rifts+.05)
    assert.equal(9999-target.hp,expectedTotal)
    assert.equal(s.hits.filter(h=>h.damage===expectedPer&&h.element==='ice'&&h.amount===0).length,rifts)
  }
  g.hits.length=0
  advance(g,12-heroes.skirk.riftSlashGap*2)
  assert.equal(g.events.filter(e=>e.type==='natlan'&&e.data?.action==='汲取').length,absorbs)
  assert.equal(g.hits.at(-1).damage,16)
})
test('丝柯克 · 群星寂灭按后 1 前 2 覆盖 12 格，立即吸收，全体五段可对空',()=>{
  const g=setup(()=>.5,[...ids.slice(0,8),'skirk']),u=add(g,'skirk',2,3)
  const cells=[]
  for(let r=0;r<5;r++)for(let c=0;c<9;c++)cells.push([enemy(g,c+.5,r),r>=1&&r<=3&&c>=2&&c<=5])
  const air=Object.assign(g.spawn(1,'sporeLeaf'),{x:5.5,hp:9999,speed:0})
  u.rifts.push({x:4,row:2},{x:5,row:2},{x:6,row:2})
  g.place('remove',2,3)
  assert.equal(u.rifts.length,0)
  assert.equal(g.hits.length,13*5)
  assert.ok(g.hits.every(h=>h.element==='ice'&&h.amount===0&&h.damage===262.5))
  for(const [m,inside] of cells)assert.equal(9999-m.hp,inside?1312.5:0)
  assert.equal(9999-air.hp,1312.5)
})
test('丝柯克 · 备战移除、唯一与再部署，牺牲时保留有效冰伤并吸收新裂隙',()=>{
  const skirkTeam=[...ids.slice(0,8),'skirk']
  const g=new Game(()=>{},()=>.5,{...level,firstWaveDelay:999})
  g.chooseTeam(skirkTeam)
  g.place('skirk',2,2)
  const m=enemy(g,4)
  g.place('remove',2,2)
  assert.equal(m.hp,9999)
  const b=setup(()=>.5,skirkTeam)
  assert.equal(b.place('skirk',2,2),undefined)
  assert.equal(b.place('skirk',1,1),'部署冷却中')
  advance(b,50)
  const t=enemy(b,4,1)
  assert.equal(b.place('skirk',1,2),undefined)
  const u=b.at(1,2)
  assert.equal(b.units.length,1)
  assert.equal(t.hp,9999)
  Object.assign(t,{aura:'water',stacks:1})
  advance(b,12)
  assert.equal(u.iceBonus,.5)
  Object.assign(t,{aura:'electro',stacks:1})
  advance(b,2)
  const hp=t.hp
  b.damageHero(u,750)
  assert.equal(hp-t.hp,5*150*2)
  assert.equal(b.events.filter(e=>e.type==='starfall').length,1)
})
test('卡齐娜留档不可选队，丝柯克非纳塔户口对深渊盾仅削 1 点且不重复增伤',()=>{
  assert.equal(heroes.kachina.name,'卡齐娜')
  for(const l of levels){
    assert.equal(l.roster.includes('kachina'),false,l.code)
    assert.equal(l.recommended?.includes('kachina')||false,false,l.code)
  }
  const check=new Game(()=>{},()=>.5,level)
  assert.ok(check.chooseTeam([...ids.slice(0,8),'kachina']))
  const g=setup(),u=add(g,'skirk',2,2)
  const abyss=Object.assign(g.spawn(2,'abyssPlant'),{x:4,speed:0,ward:40})
  advance(g,.8)
  assert.equal(abyss.ward,39)
  add(g,'iansan',2,1)
  advance(g,1/60)
  g.hits.length=0
  advance(g,.8)
  assert.equal(g.hits.at(-1).damage,24)
  g.place('remove',2,2)
  assert.equal(abyss.ward,33)
})
test('深渊魔物自 6-3 起每关登场，6-4 与 6-9 大量出现',()=>{
  const counts=stages.map(l=>{
    const all=l.waves.flat()
    const plants=all.filter(e=>e[2]==='abyssPlant').length
    const leaves=all.filter(e=>e[2]==='abyssLeaf').length
    assert.equal(plants,leaves,l.code)
    return plants+leaves
  })
  assert.deepEqual(counts.slice(0,2),[0,0])
  for(const [i,n] of counts.entries())if(i>=2)assert.ok(n>=2,stages[i].code)
  assert.equal(counts[3],32)
  assert.equal(counts[8],60)
  assert.ok(counts[3]>counts[2]&&counts[3]>counts[4]&&counts[3]>counts[5]&&counts[3]>counts[6]&&counts[3]>counts[7])
  assert.ok(counts[8]>counts[3])
})

test('丝柯克群星寂灭特效绘制在 2×1.5 椭圆内、后退一格前冲释放并绘制裂隙斩击',()=>{
  const fs=require('node:fs')
  const path=require('node:path')
  const vm=require('node:vm')
  const cw=128,ch=92.8,tau=2*Math.PI
  const rx=2*cw,ry=1.5*ch
  const calls={ellipses:[],boxes:0,stars:[],polygons:[],poses:[],arcs:0,seals:0,shards:0,fills:0,strokes:0}
  const ctx={
    save(){},restore(){},translate(){},rotate(){},scale(){},rect(){},clip(){},
    beginPath(){},closePath(){},moveTo(){},lineTo(){},fill(){calls.fills++},stroke(){calls.strokes++},fillRect(){},
    ellipse(x,y,a,b){calls.ellipses.push([x,y,a,b])},
    createRadialGradient(){return {addColorStop(){}}},
    createLinearGradient(){return {addColorStop(){}}}
  }
  const sandbox={
    ctx,cw,ch,tau,left:192,topY:218,stage:{cols:9,rows:5},heroes,unitScale:1,elements:{ice:{color:'#99eaff'}},
    X:x=>192+x*cw,Y:row=>218+(row+.5)*ch,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    box(){calls.boxes++},
    oval(){},
    arc(){calls.arcs++},
    seal(){calls.seals++},
    star(x,y){calls.stars.push([x,y])},
    polygon(pts){calls.polygons.push(pts)},
    ray(){},glow(){},diamond(){},label(){},burst(){},
    gemShard(){calls.shards++},
    battlePose(id,action,size,x,y){calls.poses.push([id,action,size,x,y])}
  }
  const source=fs.readFileSync(path.join(__dirname,'../natlanfx.js'),'utf8')
  const NatlanFX=vm.runInNewContext(source+'\nNatlanFX',sandbox)
  const h=heroes.skirk
  NatlanFX.starGround({age:0.5,t:0.3,x:192+3.5*cw,y:218+2.5*ch,data:{row:2,x:3.5,rifts:[]}})
  assert.equal(calls.boxes,0)
  assert.ok(calls.ellipses.some(([x,y,a,b])=>x===0&&y===0&&a===rx&&b===ry))
  assert.equal(calls.stars.length,110)
  for(const [x,y] of calls.stars){
    const d=(x/rx)**2+(y/ry)**2
    assert.ok(d<=1+1e-6,'star outside ellipse: '+d)
  }
  const baseF={x:192+3.5*cw,y:218+2.5*ch,data:{row:2,x:3.5,rifts:[{x:4,row:2}]}}
  calls.poses.length=0
  NatlanFX.starfall({...baseF,age:0,t:0})
  assert.ok(Math.abs(calls.poses.at(-1)[3]-(-cw/2))<1e-6,'start at deployment cell')
  calls.poses.length=0
  NatlanFX.starfall({...baseF,age:.42,t:.42/2.48})
  assert.ok(Math.abs(calls.poses.at(-1)[3]-(-1.5*cw))<1e-6,'retreat one full cell')
  assert.equal(calls.poses.at(-1)[1],'寂灭')
  calls.poses.length=0
  NatlanFX.starfall({...baseF,age:h.impactDelay,t:h.impactDelay/2.48})
  assert.ok(Math.abs(calls.poses.at(-1)[3])<1e-6,'dash forward to starfall center')
  const angles=[-.44,.46,-.94,.12,.99]
  calls.polygons.length=0
  NatlanFX.starfall({...baseF,age:h.impactDelay+(h.hits-1)*h.hitGap+0.01,t:0.73})
  const slashTips=calls.polygons.filter(pts=>pts.length===14).map(pts=>pts[6])
  assert.equal(slashTips.length,angles.length*2)
  for(let i=0;i<angles.length;i++){
    const expected=1/Math.hypot(Math.cos(angles[i])/rx,Math.sin(angles[i])/ry)
    assert.ok(Math.abs(slashTips[i*2]-expected)<1e-6,`slash ${i} tip mismatch: ${slashTips[i*2]} vs ${expected}`)
    assert.ok(Math.abs(slashTips[i*2+1]-expected)<1e-6,`slash ${i} mirror tip mismatch: ${slashTips[i*2+1]} vs ${expected}`)
  }
  const paintFirst={kind:'skirk',x:192+2.5*cw,y:218+2.5*ch,data:{action:'汲取',x:2.5,row:2,rifts:[{x:3.5,row:2},{x:4,row:1},{x:4.5,row:3}],slashIndex:0,slashTotal:3}}
  const paintFollow={kind:'skirk',x:192+2.5*cw,y:218+2.5*ch,data:{action:'汲取',x:2.5,row:2,rifts:[],slashIndex:1,slashTotal:3}}
  const paintFinal={kind:'skirk',x:192+2.5*cw,y:218+2.5*ch,data:{action:'汲取',x:2.5,row:2,rifts:[],slashIndex:2,slashTotal:3}}
  calls.seals=0;calls.fills=0;calls.strokes=0
  NatlanFX.paint({...paintFirst,t:.10})
  assert.ok(calls.seals>0,'gather seal drawn during rift pull')
  calls.fills=0;calls.strokes=0
  NatlanFX.paint({...paintFirst,t:.38})
  assert.ok(calls.fills>=8&&calls.strokes>=6,'first razor crescent and spatial tears drawn')
  calls.fills=0;calls.strokes=0;calls.seals=0
  NatlanFX.paint({...paintFollow,t:.25})
  const followFills=calls.fills
  assert.equal(calls.seals,0,'follow-up slash skips gather seal')
  assert.ok(followFills>=8&&calls.strokes>=6,'follow-up alternating slash drawn immediately')
  calls.fills=0;calls.strokes=0
  NatlanFX.paint({...paintFinal,t:.25})
  assert.ok(calls.fills>followFills,'final slash adds extra diagonal cross-tear')
  NatlanFX.paint({...paintFinal,t:.78})
})

test('欧洛伦穿梭电球与茜特菈莉白曜护盾及霜脉气息特效渲染正常',()=>{
  const fs=require('node:fs')
  const path=require('node:path')
  const vm=require('node:vm')
  const cw=128,ch=92.8,tau=2*Math.PI
  const calls={fills:0,strokes:0,ellipses:0,arcs:0,glows:0,diamonds:0,bars:0,curves:0,beziers:0}
  const ctx={
    globalAlpha:1,fillStyle:'',strokeStyle:'',lineWidth:1,
    save(){},restore(){},translate(){},rotate(){},scale(){},rect(){},clip(){},
    beginPath(){},closePath(){},moveTo(){},lineTo(){},
    quadraticCurveTo(){calls.curves++},
    bezierCurveTo(){calls.beziers++},
    fill(){calls.fills++},
    stroke(){calls.strokes++},
    fillRect(){},
    ellipse(){calls.ellipses++},
    createRadialGradient(){return {addColorStop(){}}},
    createLinearGradient(){return {addColorStop(){}}}
  }
  const sandbox={
    ctx,cw,ch,tau,left:192,topY:218,stage:{cols:9,rows:5},heroes,unitScale:1,
    elements:{electro:{color:'#b58dff'},ice:{color:'#99eaff'}},
    X:x=>192+x*cw,Y:row=>218+(row+.5)*ch,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    box(){},oval(){},
    arc(){calls.arcs++},
    seal(){},star(){},polygon(){},ray(){},
    glow(){calls.glows++},
    diamond(){calls.diamonds++},
    label(){},burst(){},gemShard(){},battlePose(){},
    bar(){calls.bars++},
    stroke(){calls.strokes++}
  }
  const source=fs.readFileSync(path.join(__dirname,'../natlanfx.js'),'utf8')
  const NatlanFX=vm.runInNewContext(source+'\nNatlanFX',sandbox)
  // Ororon shuttling electric orb (first hop & enemy-to-enemy bounce)
  const orbFirst={kind:'ororon',x:192+1.5*cw,y:218+2.5*ch,data:{action:'弹射',fromX:1.5,fromRow:2,x:4.5,row:2,el:'electro'}}
  calls.ellipses=0;calls.glows=0;calls.diamonds=0
  NatlanFX.paint({...orbFirst,t:.05})
  NatlanFX.paint({...orbFirst,t:.18})
  assert.ok(calls.ellipses>=12,'orb, spinning rings, and trail pearls rendered')
  assert.ok(calls.diamonds>=8,'orbiting sparks rendered during flight')
  assert.equal(calls.glows,0,'no arrival impact glow before orb lands')
  calls.glows=0;calls.arcs=0
  NatlanFX.paint({...orbFirst,t:.45})
  assert.ok(calls.glows>=1&&calls.arcs>=2,'arrival impact ripple renders after landing')
  const orbHop={kind:'ororon',x:192+1.5*cw,y:218+2.5*ch,data:{action:'弹射',fromX:4.5,fromRow:2,x:5.5,row:1,el:'electro'}}
  NatlanFX.paint({...orbHop,t:.14})
  NatlanFX.paint({...orbHop,t:.7})
  // Citlali redesigned Opal Shield dome + wings + cradle + crystals
  calls.fills=0;calls.strokes=0;calls.curves=0;calls.bars=0;calls.ellipses=0
  NatlanFX.status({kind:'citlali',opal:300,x:4.5,row:2},{time:1.2})
  assert.ok(calls.fills>=10&&calls.strokes>=8&&calls.curves>=8&&calls.bars===1,'opal shield dome, wing crests, cradle, and bar drawn')
  // Citlali Opal Shield attack aura (霜脉) + apply pulse (白曜)
  const pulseF={kind:'citlali',x:192+4.5*cw,y:218+2.5*ch,data:{action:'霜脉',x:4.5,row:2,el:'ice'}}
  calls.fills=0;calls.strokes=0;calls.ellipses=0
  NatlanFX.paint({...pulseF,t:.15})
  NatlanFX.paint({...pulseF,t:.45})
  NatlanFX.paint({...pulseF,t:.8})
  assert.ok(calls.fills>=20&&calls.strokes>=6&&calls.ellipses>=18,'subtle clockwise spiral wisps and concentric eyes rendered')
  const applyF={kind:'citlali',x:192+1.5*cw,y:218+2.5*ch,data:{action:'白曜',x:4.5,row:2,el:'ice'}}
  NatlanFX.paint({...applyF,t:.3})
})
