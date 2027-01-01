const test=require('node:test')
const assert=require('node:assert/strict')
const {levels,heroes,enemies,guardians}=require('../rules')
const {Game}=require('../engine')
const {round,planFor}=require('./round.cjs')
const draft=require('../docs/design/inazuma/enemies/draft.json')
function battle(ids=[],guard=null,emit){
  const stage={...levels[26],firstWaveDelay:1000}
  const g=new Game(emit,()=>.5,stage)
  assert.equal(g.chooseTeam([...new Set([...ids,...g.pool])].slice(0,g.stage.teamSize),guard),undefined)
  g.start()
  return g
}
function advance(g,seconds){
  for(let i=0;i<Math.round(seconds*60);i++)g.tick(1/60)
}
function mob(g,kind,x=5,row=2,walked=0){
  return Object.assign(g.spawn(row,kind),{x,speed:0,walked})
}
function unit(g,kind,x=3,row=2){
  g.add(kind,row,x)
  return g.units.at(-1)
}
function cast(g,m){
  g.tick(0)
  assert.ok(m.cast,m.kind)
}
const tap=(h,damage=1)=>({...h,damage})
test('全部 15 种稻妻敌人按设计首次入场，每关推荐角色均已解锁，开局保持部署间隔',()=>{
  for(const {id,stage,hp,dps,pace,armor} of draft){
    const l=levels.find(l=>l.waves.flat().some(e=>e[2]===id))
    const e=enemies[id]
    assert.equal(l.code,stage)
    assert.deepEqual([e.hp,e.dps,e.secondsPerCell,e.armor],[hp,dps,[pace,pace],armor])
  }
  for(const l of levels.slice(18)){
    const events=[]
    const g=new Game(undefined,()=>.5,l)
    assert.equal(g.chooseTeam(l.recommended,l.guardians.at(-1)),undefined)
    g.start()
    while(g.time<51.01){
      const prev=g.spawned
      g.tick(1/60)
      if(prev!==g.spawned)events.push([Math.round(g.time),g.mobs.at(-1).row,g.mobs.at(-1).kind])
    }
    assert.deepEqual(events,l.waves[0].slice(0,3).map(([t,r,k])=>[l.firstWaveDelay+t,r,k]))
  }
})
test('飘浮灵无视地面拦截与无对空能力的攻击，行秋的飞剑穿过它，弓箭入场后才能命中',()=>{
  for(const id of draft.filter(x=>x.family==='飘浮灵').map(m=>m.id)){
    const g=battle()
    const m=mob(g,id,9.1)
    const hp=m.hp,armor=m.armor
    g.hit(m,heroes.ganyu)
    assert.equal(m.hp,hp)
    m.x=5
    for(const h of [heroes.xingqiu,heroes.ayaka,heroes.hutao,heroes.itto])g.hit(m,h)
    assert.deepEqual([m.hp,m.armor,m.aura],[hp,armor,null])
    g.hit(m,heroes.lisa)
    assert.ok(m.hp<hp||m.armor<armor)
  }
  const g=battle(),m=mob(g,'pyro',5),u=unit(g,'xingqiu',4)
  m.speed=.25
  advance(g,1.5)
  assert.equal(g.arrows.length,0)
  assert.ok(!m.biting&&m.x<5)
  m.speed=0
  const back=mob(g,'scout',6)
  advance(g,1)
  assert.ok(back.hp<270)
  g.hit(m,heroes.ember)
  assert.equal(m.hp,90)
  assert.equal(u.hp,300)
})
test('天星可对空伤害并石化，命中范围内未入场目标并保留范围限制',()=>{
  const g=battle()
  unit(g,'zhongli',7)
  g.place('remove',2,7)
  const air=Object.assign(mob(g,'hydro',9,1),{hp:300})
  const out=mob(g,'hydro',9.01),side=mob(g,'hydro',7,0)
  advance(g,1.1)
  assert.equal(air.hp,100)
  assert.ok(Math.abs(air.stoneUntil-9)<1e-6)
  for(const m of [out,side])assert.deepEqual([m.hp,m.stoneUntil],[120,undefined])
  // At col=8, 3x3 covers x <= 10.0 so an unentered flyer at 9.3 IS hit and petrified.
  const g2=battle()
  unit(g2,'zhongli',8)
  g2.place('remove',2,8)
  const unenteredAir=Object.assign(mob(g2,'hydro',9.3,1),{hp:300})
  advance(g2,1.1)
  assert.equal(unenteredAir.hp,100)
  assert.ok(Math.abs(unenteredAir.stoneUntil-9)<1e-6)
})
test('温迪能以飘浮灵为目标，终结技牵引无盾相邻行飞行目标并造成 12 次风伤',()=>{
  const g=battle()
  const v=unit(g,'venti')
  const air=mob(g,'hydro',5);air.hp=200
  const side=mob(g,'cryo',5.5,1);side.hp=200
  advance(g,1.5)
  assert.ok(air.hp<200,'gale arrow hits flyer')
  g.arrows.length=0
  air.hp=200;side.hp=200
  assert.equal(g.place('remove',v.row,v.col),undefined)
  advance(g,6.0)
  assert.equal(side.row,air.row)
  assert.equal(side.x,air.x)
  assert.deepEqual([air.hp,side.hp],[80,80])
})
test('超载和感电继承触发者的对空资格',()=>{
  const g=battle()
  const air=mob(g,'hydro',4)
  const m=mob(g,'jintou',4)
  g.hit(m,heroes.lisa);g.hit(m,heroes.hutao)
  assert.equal(air.hp,120)
  m.aura='fire';m.stacks=1
  g.hit(m,heroes.lisa)
  assert.equal(air.hp,100)
  m.aura='fire';m.stacks=1
  g.hit(m,heroes.raiden)
  assert.equal(air.hp,80)
  air.aura='water';air.stacks=1
  g.hit(air,tap(heroes.raiden))
  advance(g,3.1)
  assert.equal(air.hp,49)
})
test('宵宫和神里绫人各消耗 150 原石，绫华和未满愿力的雷电影分别冷却 30、50 秒',()=>{
  for(const id of ['yoimiya','ayato']){
    const g=battle([id])
    g.money=149
    assert.equal(g.place(id,2,2),'原石不足')
    g.money=150
    assert.equal(g.place(id,2,2),undefined)
    assert.equal(g.money,0)
  }
  for(const id of ['ayaka','raiden']){
    const g=battle([id])
    g.money=1000
    assert.equal(g.place(id,2,2),undefined)
    advance(g,2)
    if(id==='raiden')g.place('remove',2,2)
    assert.equal(g.units.length,0)
    advance(g,(id==='raiden'?48:28)-1/60)
    assert.equal(g.place(id,2,2),'部署冷却中')
    advance(g,1/60)
    assert.equal(g.place(id,2,2),undefined)
  }
})
test('杀生樱单株每 2 秒落雷，仍每 4 秒增设一株',()=>{
  const bolts=[]
  const g=battle([],null,(type,u)=>{if(type==='bolt')bolts.push([u.row,Math.round(g.time*60)])})
  unit(g,'yae')
  for(const row of [1,2,3])mob(g,'rock',5,row)
  advance(g,7.2)
  assert.deepEqual(bolts,[[2,72],[2,192],[2,312],[1,312],[2,432],[1,432]])
})
test('托马 75 原石、神里绫华 125 原石；托马限同路一人，前排合并 450 普通盾；换人及撤下静默清盾，破盾喷火给一斗积攒怪力',()=>{
  const a=battle(['ayaka'])
  a.money=124
  assert.equal(a.place('ayaka',2,2),'原石不足')
  a.money=125
  assert.equal(a.place('ayaka',2,2),undefined)
  assert.equal(a.money,0)
  const g=battle(['thoma'])
  const front=unit(g,'itto',4)
  g.money=74
  assert.equal(g.place('thoma',2,2),'原石不足')
  g.money=75
  assert.equal(g.place('thoma',2,2),undefined)
  assert.equal(g.money,0)
  g.money=75
  g.cool.thoma=0
  assert.match(g.place('thoma',2,0),/每路/)
  assert.equal(front.shield,450)
  front.shield+=150
  const m=mob(g,'defender',6),air=mob(g,'hydro',6)
  g.damageHero(front,450)
  assert.deepEqual([front.shield,front.power,m.armor],[150,1,480])
  g.damageHero(front,150)
  assert.deepEqual([front.shield,front.power,m.armor,air.hp],[0,2,420,120])
  advance(g,1.2)
  assert.deepEqual([front.power,m.armor],[1,240])
  m.dead=true
  advance(g,28.8-1/60)
  assert.equal(front.shield,0)
  advance(g,1/60)
  assert.equal(front.shield,450)
  const next=unit(g,'noelle',5)
  advance(g,30-1/60)
  assert.equal(front.shield,450)
  advance(g,1/60)
  assert.deepEqual([front.shield,next.shield],[0,1650])
  g.place('remove',2,2)
  assert.equal(next.shield,1200)
})
test('宵宫基础 10 火伤，第四箭追加 40 烟花，换目标重置；岩壳按段拆',()=>{
  const fireworks=[]
  const g=battle([],null,(type,m)=>{if(type==='firework')fireworks.push(m)})
  const u=unit(g,'yoimiya')
  const a=mob(g,'scout')
  advance(g,4.6)
  assert.equal(a.hp,190)
  assert.equal(fireworks.length,1)
  assert.equal(u.streak,0)
  advance(g,1)
  a.dead=true
  const b=mob(g,'geo')
  const bx0=b.x
  g.vortex(b,heroes.venti)
  assert.ok(Math.abs(b.x-(bx0+.5))<1e-6,'impact-tile enemy knocked back 0.5')
  advance(g,1.1)
  assert.equal(u.streak,1)
  assert.equal(b.armor,40)
  assert.equal(b.aura,null)
  advance(g,1)
  assert.equal(b.armor,0)
  assert.equal(b.hp,90)
  assert.ok(b.heldUntil>g.time)
})
test('球形雪暴以 2.25 格/秒推进，遇敌停驻并定身至击杀，每 0.2 秒 80 冰伤共 20 次，每 3 击附冰 0.5',()=>{
  const g=battle(['ayaka'])
  assert.equal(g.place('ayaka',2,1),undefined)
  const a=mob(g,'rock',4)
  a.speed=.2
  a.armor=2000
  const b=mob(g,'scout',7)
  advance(g,1.1)
  assert.equal(g.snow.length,1)
  const startX=g.snow[0].x
  advance(g,.4)
  assert.ok(Math.abs(g.snow[0].x-startX-.9)<1e-6)
  assert.equal(a.armor,2000)
  advance(g,.5)
  assert.equal(g.snow.length,1)
  assert.ok(a.rootUntil>g.time)
  assert.equal(a.aura,'ice')
  assert.ok(a.stacks>.4&&a.stacks<=.5)
  assert.equal(a.armor,1920)
  const pinnedX=a.x
  a.aura=null;a.stacks=0
  advance(g,.4)
  assert.equal(a.x,pinnedX)
  assert.equal(a.armor,1760)
  assert.equal(a.aura,null)
  advance(g,.2)
  assert.equal(a.armor,1680)
  assert.equal(a.aura,null)
  advance(g,3.5)
  assert.equal(g.snow.length,0)
  assert.equal(a.armor,400)
  assert.equal(b.hp,270)
  advance(g,.5)
  assert.ok(a.x<pinnedX)
  const f=battle(['ayaka'])
  f.cool.ayaka=0
  assert.equal(f.place('ayaka',2,1),undefined)
  const c=mob(f,'scout',4),d=mob(f,'scout',6)
  advance(f,4.5)
  assert.ok(c.dead&&d.dead)
})
test('绫人水影每 0.6 秒单斩 20，每 3 击附水 0.5，第 10 斩群攻后休 4.5 秒，超 4.5 秒重置',()=>{
  const g=battle()
  const u=unit(g,'ayato')
  const a=mob(g,'rock',4.2),b=mob(g,'scout',5.2)
  advance(g,1.25)
  assert.equal(a.armor,1080)
  assert.equal(a.aura,'water')
  assert.equal(b.hp,270)
  a.aura=null;a.stacks=0
  advance(g,1.2)
  assert.equal(a.armor,1040)
  assert.equal(a.aura,null)
  advance(g,.6)
  assert.equal(a.armor,1020)
  assert.equal(a.aura,null)
  advance(g,3.6)
  assert.equal(a.armor,900)
  assert.equal(b.hp,250)
  assert.equal(b.aura,'water')
  assert.equal(u.strikes,0)
  advance(g,4.4)
  assert.equal(a.armor,900)
  advance(g,.2)
  assert.equal(a.armor,880)
  assert.equal(u.strikes,1)
  a.dead=true;b.dead=true
  advance(g,4.6)
  assert.equal(u.strikes,0)
  const f=battle()
  const ay=unit(f,'ayato')
  advance(f,1.2)
  const boss=mob(f,'enwai')
  ay.next=f.time+1/60
  cast(f,boss)
  advance(f,2.0)
  assert.ok(!boss.cast&&boss.heldUntil>f.time)
})
test('杀生樱招齐后蓄力 9 秒回收并降下三路大型落雷（各 80 雷伤附雷 1），无延迟重复打击，随后重新召唤',()=>{
  const blasts=[]
  const g=battle([],null,(type,u,data)=>{if(type==='tenko')blasts.push([Math.round(g.time*60),data.strikes])})
  const u=unit(g,'yae'),m=Object.assign(mob(g,'hydro',1,1),{hp:500}),mid=mob(g,'rock',5,2),low=mob(g,'rock',6,3)
  advance(g,5.2)
  assert.deepEqual(u.flowers.map(f=>f.row),[2,1])
  assert.equal(m.hp,480)
  advance(g,4)
  assert.equal(u.flowers.length,3)
  assert.ok(u.chargeStart!=null)
  mid.armor=1100;low.armor=1100
  advance(g,8.9)
  assert.equal(blasts.length,0)
  advance(g,.15)
  assert.equal(blasts.length,1)
  assert.equal(blasts[0][1].length,3)
  assert.equal(u.flowers.length,0)
  assert.equal(g.tenko.length,0)
  assert.equal(mid.aura,'electro')
  assert.equal(low.aura,'electro')
  assert.ok(mid.armor<=1020&&low.armor<=1020)
  advance(g,1.3)
  assert.equal(u.flowers.length,1)
  g.place('remove',2,3)
  const hpBefore=m.hp
  advance(g,4)
  assert.equal(m.hp,hpBefore)
  const edge=unit(g,'yae',2,0)
  advance(g,6)
  assert.deepEqual(edge.flowers.map(f=>f.row),[0,1])
})
test('八重神子空行大落雷随机补打有敌行，间隔 0.7 秒逐次衰减 50%（80→40→20），支持格内群伤与目标死亡重选',()=>{
  // Case 1: Only 1 occupied row (two empty lanes) -> 3 strikes: 80, 40, 20 at t, t+0.7, t+1.4
  const hits1=[]
  const g1=battle([],null,(type,m,data)=>{if(type==='hit')hits1.push([m.row,m.x,data.damage,Math.round(g1.time*60)])})
  const u1=unit(g1,'yae',2,2)
  u1.flowers=[{kind:'yae',row:2,x:2.5,next:999},{kind:'yae',row:1,x:2.5,next:999},{kind:'yae',row:3,x:2.5,next:999}]
  u1.chargeStart=g1.time-9
  const a=Object.assign(mob(g1,'rock',6,2),{armor:1000})
  const b=Object.assign(mob(g1,'rock',6.4,2),{armor:1000})
  const far=Object.assign(mob(g1,'rock',6.6,2),{armor:1000})
  g1.tick(1/60)
  u1.next=999
  assert.equal(a.armor,920)
  assert.equal(b.armor,920)
  assert.equal(far.armor,1000)
  assert.equal(g1.tenko.length,2)
  advance(g1,0.68)
  assert.equal(a.armor,920)
  advance(g1,0.03)
  assert.equal(a.armor,880)
  assert.equal(b.armor,880)
  assert.equal(g1.tenko.length,1)
  advance(g1,0.65)
  assert.equal(a.armor,880)
  advance(g1,0.05)
  assert.equal(a.armor,860)
  assert.equal(b.armor,860)
  assert.equal(g1.tenko.length,0)
  // Case 2: 2 occupied rows (1 empty lane) -> 2 immediate 80 + 1 delayed 40 at +0.7s
  const g2=battle()
  const u2=unit(g2,'yae',2,2)
  u2.flowers=[{kind:'yae',row:2,x:2.5,next:999},{kind:'yae',row:1,x:2.5,next:999},{kind:'yae',row:3,x:2.5,next:999}]
  u2.chargeStart=g2.time-9
  const r1=Object.assign(mob(g2,'rock',6,1),{armor:1000})
  const r2=Object.assign(mob(g2,'rock',6,2),{armor:1000})
  g2.tick(1/60)
  assert.equal(r1.armor,920)
  assert.equal(r2.armor,920)
  assert.equal(g2.tenko.length,1)
  // Remove Yae before delayed strike; delayed bolt should still land
  g2.place('remove',2,2)
  advance(g2,0.72)
  assert.equal(r1.armor+r2.armor,1800)
  // Case 3: Original delayed row clears before landing -> retargets another occupied row
  const g3=battle()
  const u3=unit(g3,'yae',2,2)
  u3.flowers=[{kind:'yae',row:2,x:2.5,next:999},{kind:'yae',row:1,x:2.5,next:999},{kind:'yae',row:3,x:2.5,next:999}]
  u3.chargeStart=g3.time-9
  const deadSoon=Object.assign(mob(g3,'rock',6,1),{armor:1000})
  const survivor=Object.assign(mob(g3,'rock',6,2),{armor:1000})
  g3.tick(1/60)
  const pendingRow=g3.tenko[0].row
  if(pendingRow===1)deadSoon.dead=true
  else survivor.dead=true
  advance(g3,0.72)
  assert.equal(pendingRow===1?survivor.armor:deadSoon.armor,880)
})
test('所有守护均由飘浮灵抵线触发，裟罗本路 750 雷伤、邻路 120 无附着',()=>{
  for(const id of ['xiao','diluc']){
    const g=battle([],id)
    const trigger=mob(g,'anemo',0),near=mob(g,'hydro',3),far=mob(g,'hydro',6)
    advance(g,.1)
    assert.equal(g.guardRows[2].remaining,guardians[id].uses-1)
    assert.ok(trigger.dead&&near.dead)
    assert.equal(!!far.dead,id==='diluc')
  }
  const g=battle([],'sara')
  const m=mob(g,'rock',0),side=mob(g,'scout',4,1),far=mob(g,'scout',4.01,1)
  advance(g,.1)
  assert.deepEqual([m.armor,side.hp,side.aura,far.hp,g.guardRows[2].remaining],[350,150,null,270,0])
  const air=mob(g,'cryo',0,1)
  advance(g,.1)
  assert.ok(air.dead)
  assert.deepEqual(g.guardRows.map(s=>s.remaining),[1,0,0,1,1])
})
test('雷电影 1.2 秒首击后每 1.8 秒对空群攻，每次只积一层愿力',()=>{
  const g=battle(),u=unit(g,'raiden',8)
  const waiting=mob(g,'hydro',9.1)
  advance(g,1.18)
  assert.equal(u.wishes||0,0)
  const air=mob(g,'hydro',9),same=mob(g,'electro',8.8)
  advance(g,.02)
  assert.deepEqual([air.hp,same.hp,waiting.hp,u.wishes],[60,90,120,1])
  advance(g,1.78)
  assert.equal(u.wishes,1)
  advance(g,.02)
  assert.deepEqual([air.hp,same.hp,waiting.hp,u.wishes],[0,60,120,2])
})
test('雷电影战斗中 0 至 5 层离场只横斩一次，满层纵斩也对空，布阵移除静默',()=>{
  for(const death of [false,true])for(let n=0;n<=6;n++){
    const casts=[]
    const g=battle([],null,(type,u,data)=>{if(type==='musou')casts.push(data.column)})
    const u=unit(g,'raiden')
    if(n)u.wishes=n
    const rear=mob(g,'hydro',1),cross=Object.assign(mob(g,'cryo',4.5),{hp:4000}),side=mob(g,'anemo',4.5,3)
    if(death)g.damageHero(u,1000)
    else assert.equal(g.place('remove',2,3),undefined)
    assert.deepEqual(casts,[n===6?4:null])
    assert.ok(rear.dead)
    assert.equal(cross.hp,n===6?1000:2500)
    assert.equal(!!side.dead,n===6)
    assert.equal(g.burst(u),false)
    assert.equal(g.units.length,0)
  }
  const g=new Game(undefined,Math.random,levels[26])
  unit(g,'raiden')
  const m=mob(g,'hydro')
  g.place('remove',2,3)
  assert.equal(m.hp,120)
  assert.equal(g.units.length,0)
})
test('雷电影满愿力后阵亡或主动移除释放无想一刀，先斩整行再斩紧邻前列',()=>{
  const g=battle()
  const u=unit(g,'raiden',3,2)
  mob(g,'rock',5,2)
  advance(g,10.18)
  assert.equal(u.wishes,5)
  advance(g,.02)
  assert.equal(u.wishes,6)
  const near=mob(g,'enwai',5.5,2),far=mob(g,'enwai',8.9,2),side=mob(g,'jintou',4,1),air=mob(g,'hydro',4,2)
  const behind=mob(g,'scout',0,2)
  assert.equal(g.place('remove',2,3),undefined)
  assert.ok(near.dead&&far.dead&&behind.dead&&side.dead&&air.dead)
  assert.equal(g.units.length,0)
  // Sacrifice trigger when full wishes
  const f=battle()
  const r=unit(f,'raiden',3,2)
  r.wishes=6
  const foe=mob(f,'enwai',4.5,2)
  f.damageHero(r,1000)
  assert.ok(foe.dead&&f.units.length===0)
})
test('无想一刀按横纵顺序各造成 1500 雷伤，交叉格可受两击，仅横斩附雷',()=>{
  const hits=[]
  const g=battle([],null,(type,m,data)=>{
    if(type==='hit')hits.push([m.id,data.damage,data.element,!!data.columnCut])
  })
  const u=unit(g,'raiden',3,2)
  const tough=(x,row)=>Object.assign(mob(g,'scout',x,row),{hp:5000})
  const top=Object.assign(tough(4,0),{aura:'fire',stacks:1})
  const both=tough(4.5,2),edge=tough(9,2),bottom=tough(4.99,4)
  const rear=tough(.5,2),center=tough(u.x,2)
  const fragile=mob(g,'scout',4.2,2)
  const second=tough(5,3),flying=mob(g,'anemo',5.5,3)
  const outside=[tough(3.99,1),tough(6,3),mob(g,'cryo',.5,1)]
  const waitingRow=tough(9.01,2)
  u.wishes=6
  assert.equal(g.burst(u),true)
  assert.equal(g.burst(u),false)
  assert.deepEqual(hits,[
    [both.id,1500,'electro',false],[edge.id,1500,'electro',false],[rear.id,1500,'electro',false],
    [center.id,1500,'electro',false],[fragile.id,1500,'electro',false],[waitingRow.id,1500,'electro',false],
    [top.id,1500,'electro',true],[both.id,1500,'electro',true],[bottom.id,1500,'electro',true],
    [second.id,1500,'electro',true],[flying.id,1500,'electro',true]
  ])
  assert.deepEqual([both.hp,both.aura,both.stacks,edge.hp,rear.hp,center.hp,waitingRow.hp],[2000,'electro',2,3500,3500,3500,3500])
  assert.deepEqual([top.hp,top.aura,top.stacks,bottom.hp,bottom.aura,g.reactionCount],[3500,'fire',1,3500,null,0])
  assert.ok(fragile.dead&&flying.dead&&g.kills===2&&outside.every(m=>!m.dead))
})
test('雷电影普攻仍只覆盖前方两格且不打未入场目标，身后和远处的敌人不能用于积攒愿力',()=>{
  const g=battle(),u=unit(g,'raiden',3,2)
  const rear=mob(g,'scout',3.49),far=mob(g,'scout',5.51)
  advance(g,1.3)
  assert.equal(u.wishes||0,0)
  const edge=mob(g,'scout',5.5)
  advance(g,.1)
  assert.deepEqual([rear.hp,edge.hp,far.hp,u.wishes],[270,210,270,1])
  // At col=8, normal attacks must NOT hit unentered ground or air enemies.
  const g2=battle(),u2=unit(g2,'raiden',8,2)
  const waitGround=mob(g2,'scout',9.2,2),waitAir=mob(g2,'hydro',9.2,2)
  advance(g2,3.1)
  assert.deepEqual([waitGround.hp,waitAir.hp,u2.wishes||0],[270,120,0])
})
test('无想一刀可命中同行及纵斩列内的未入场目标，最后一列释放时纵斩不会折返',()=>{
  for(const col of [7,8]){
    const g=battle()
    const u=unit(g,'raiden',col)
    u.wishes=6
    const entered=mob(g,'scout',9,2),side=mob(g,'scout',9,0)
    const waiting=[mob(g,'scout',9.01,2),mob(g,'scout',9.01,4)]
    g.damageHero(u,1000)
    assert.ok(entered.dead&&!!side.dead===(col===7))
    assert.ok(waiting[0].dead)
    assert.equal(!!waiting[1].dead,col===7)
  }
})
test('心海在 3-9 接替末位，150 原石、30 秒冷却，最多两名，空场保留召唤',()=>{
  const g=battle(['kokomi'])
  assert.equal(levels[25].reward,'kokomi')
  assert.ok(!levels[25].roster.includes('kokomi')&&levels[26].recommended.includes('kokomi'))
  const money=g.money
  assert.equal(g.place('kokomi',1,1),undefined)
  assert.equal(g.money,money-150)
  const u=g.at(1,1)
  u.hp=200
  advance(g,29.95)
  assert.equal(g.place('kokomi',3,1),'部署冷却中')
  assert.deepEqual([u.hp,u.shots,u.jelly],[200,undefined,undefined])
  advance(g,.05)
  assert.equal(g.place('kokomi',3,1),undefined)
  assert.match(g.available('kokomi'),/最多 2 名/)
  mob(g,'scout',8,0)
  advance(g,1.9)
  assert.ok(u.jelly&&!g.at(3,1).jelly)
})
test('心海普攻命中才治疗 25 点，跨三路按生命比例、前排排序，含自己且不溢出',()=>{
  const events=[]
  const g=battle(['kokomi'],null,(type,u,d)=>{if(type==='heal'&&!d.fromJelly)events.push([u.kind,d.restored])})
  const u=unit(g,'kokomi',1),front=unit(g,'noelle',4,1),back=unit(g,'gold',0,3),far=unit(g,'gold',2,0)
  const air=mob(g,'anemo',5)
  u.hp=299;front.hp=600;back.hp=150;far.hp=1
  advance(g,1.2)
  assert.equal(g.arrows.length,1)
  assert.equal(air.hp,enemies.anemo.hp)
  assert.equal(events.length,0)
  advance(g,.6)
  assert.equal(air.hp,enemies.anemo.hp-8)
  assert.deepEqual(events,[['noelle',25]])
  advance(g,2)
  assert.equal(back.hp,175)
  front.hp=1200;back.hp=300
  advance(g,2)
  assert.equal(u.hp,300)
  advance(g,2)
  assert.deepEqual(events,[['noelle',25],['gold',25],['kokomi',1]])
  assert.equal(far.hp,1)
  assert.equal(u.shots,4)
})
test('化海月每次脉冲治疗 3×3 覆盖区内生命比例最低的一名友方 25 点，跳过阿蕾奇诺，触发芙宁娜气氛值，离场停止',()=>{
  const heals=[]
  const stage={...levels.find(l=>l.code==='5-9'),firstWaveDelay:1000}
  const g=new Game((type,u,d)=>{if(type==='heal'&&d.fromJelly)heals.push([u.kind,d.restored,Math.round(g.time*60)])},()=>.5,stage)
  assert.equal(g.chooseTeam(['kokomi','furina','arlecchino','noelle','gold','ember','lisa','ganyu']),undefined)
  g.start()
  const k=unit(g,'kokomi',0,2)
  const furina=unit(g,'furina',4,2)
  const arle=unit(g,'arlecchino',5,1)
  const front=unit(g,'noelle',5,3)
  const outside=unit(g,'gold',2,2)
  furina.next=999
  furina.hp=200
  arle.hp=100
  front.hp=600
  outside.hp=10
  mob(g,'rock',5.5,2)
  advance(g,1.82)
  assert.ok(k.jelly)
  // Noelle 600/1200 = 0.50 < Furina 200/300 = 0.67; Arlecchino skipped; outside gold skipped
  assert.deepEqual(heals,[['noelle',25,109]])
  assert.equal(front.hp,625)
  assert.equal(arle.hp,100)
  assert.equal(outside.hp,10)
  assert.ok(furina.fanfare>=1,'水母治疗应触发芙宁娜气氛值')
  advance(g,2)
  assert.equal(heals.length,2)
  assert.equal(front.hp,650)
  g.place('remove',k.row,k.col)
  advance(g,4)
  assert.equal(heals.length,2)
})
test('化海月固定三行，逐波重判边界、入场和冻结，四次后消失，12 秒再召唤',()=>{
  const times=[]
  const g=battle(['kokomi'],null,t=>{if(t==='ripple')times.push(Math.round(g.time*60))})
  const u=unit(g,'kokomi',1)
  const a=mob(g,'scout',7.6,1),b=mob(g,'scout',9,3),c=mob(g,'scout',9.01,3),outside=mob(g,'scout',8,0)
  b.aura='ice';b.stacks=2
  advance(g,1.8)
  assert.deepEqual(times,[])
  advance(g,1/60)
  assert.deepEqual([u.jelly.x,u.jelly.row,a.aura,c.aura,outside.aura],[7.6,2,'water',null,null])
  assert.ok(b.frozenUntil>g.time)
  a.x=6.09;c.x=6.1
  advance(g,6)
  assert.deepEqual(times,[109,229,349,469])
  assert.equal(a.hp,enemies.scout.hp-4)
  assert.equal(c.hp,enemies.scout.hp-12)
  assert.equal(u.jelly,null)
  assert.equal(u.shots,undefined)
  advance(g,6)
  assert.equal(u.jelly.x,6.09)
  assert.equal(times[4],829)
})
test('元素盾、失去目标、心海阵亡或移除均不触发治疗，离场收回水母',()=>{
  for(const mode of ['ward','miss','fallen','removed']){
    const g=battle(['kokomi'])
    const u=unit(g,'kokomi',1),ally=unit(g,'gold',0,1)
    ally.hp=100
    const m=mob(g,mode==='ward'?'hammer':'scout',7)
    if(mode==='ward')m.ward=8
    advance(g,1.9)
    assert.ok(u.jelly&&g.arrows.length)
    if(mode==='miss')m.dead=true
    if(mode==='fallen')g.damageHero(u,300)
    if(mode==='removed')g.place('remove',u.row,u.col)
    advance(g,2)
    assert.equal(ally.hp,100,mode)
    if(mode==='fallen'||mode==='removed'){
      assert.equal(u.jelly,null)
      assert.equal(m.hp,enemies.scout.hp-12)
    }
  }
})
test('雷腾格挡游鱼不回血，邻行化海月一次挂水即可打断炎威',()=>{
  const g=battle(['kokomi'])
  const u=unit(g,'kokomi',1)
  u.hp=200
  const thunder=mob(g,'raikou',4.5,2,1)
  const fire=mob(g,'enwai',6,3)
  unit(g,'noelle',4,3)
  advance(g,1.7)
  assert.equal(thunder.cast.count,1)
  assert.equal(u.hp,200)
  assert.ok(fire.cast)
  advance(g,.2)
  assert.equal(thunder.cast.count,2)
  assert.equal(thunder.aura,null)
  assert.ok(!fire.cast&&fire.heldUntil>g.time)
  assert.equal(fire.armor,enemies.enwai.armor-4)
  assert.equal(u.hp,200)
})
test('冰飘浮灵封印心海的第四次出手，击败施法者后恢复攻击',()=>{
  const g=battle(['kokomi'])
  const u=unit(g,'kokomi',1)
  const ice=mob(g,'cryo',5)
  mob(g,'scout',6)
  advance(g,7.3)
  assert.equal(u.shots,3)
  assert.equal(u.locks[0].source,ice)
  g.hit(ice,{...heroes.ember,damage:500})
  advance(g,1/60)
  assert.equal(u.shots,4)
})
test('阵刀番在入场后主动走满 1.5 格才拔刀，残盾震晕、击退打断',()=>{
  const g=battle()
  const u=unit(g,'noelle',5)
  u.shield=1
  const m=g.spawn(2,'jintou')
  advance(g,10)
  assert.ok(!m.cast)
  advance(g,.02)
  assert.equal(m.cast.left,1.6)
  advance(g,1.6)
  assert.ok(m.heldUntil>g.time+1.9)
  assert.equal(u.shield,1)
  const b=mob(g,'jintou',7,2,1.5)
  cast(g,b)
  g.knockback(b,.5)
  advance(g,2)
  assert.ok(!b.cast&&b.used&&b.x===7.5)
})
test('火付番锁定格子，水击哑火，未打断时持续 3 秒灼烧替换上场的角色',()=>{
  const g=battle()
  unit(g,'gold',0)
  unit(g,'gold',2)
  const a=mob(g,'hitsuke',7,2,1)
  cast(g,a)
  assert.equal(a.cast.target.col,0)
  g.hit(a,heroes.xingqiu)
  assert.equal(a.hp,190)
  assert.ok(!a.cast&&a.used)
  const b=mob(g,'hitsuke',7,2,1)
  cast(g,b)
  g.place('remove',2,0)
  const t=unit(g,'itto',0)
  advance(g,6)
  assert.equal(t.hp,840)
  assert.equal(g.fires.length,0)
})
test('机巧番只瞄准弓法，计入打在甲上的攻击，完全吸收不封攻',()=>{
  const g=battle()
  const u=unit(g,'ganyu',2)
  u.next=100
  unit(g,'xingqiu',3).next=100
  const a=mob(g,'kikou',6.5)
  cast(g,a)
  assert.equal(a.cast.target,u)
  g.hit(a,heroes.ember);g.hit(a,heroes.ember)
  assert.equal(a.armor,50)
  assert.ok(!a.cast&&a.heldUntil===2)
  u.jade=120
  const b=mob(g,'kikou',5)
  cast(g,b)
  advance(g,2.4)
  assert.equal(u.jade,0)
  assert.ok(!u.locks)
})
test('防卫者弓法封顶，近战翻倍仅对护甲生效，天星同时击破双盾和岩瓣',()=>{
  const g=battle()
  const m=mob(g,'defender',4)
  g.hit(m,{...heroes.ganyu,damage:heroes.ganyu.bloomDamage})
  assert.equal(m.armor,460)
  const other=mob(g,'defender',3,1),shell=mob(g,'geo',3,3)
  const hp=shell.hp
  unit(g,'zhongli')
  g.place('remove',2,3)
  m.x=6
  advance(g,1)
  assert.deepEqual([other.armor,other.hp,shell.armor,shell.hp],[0,280,0,hp-200])
  g.hit(m,{damage:200})
  assert.equal(m.armor,260)
  g.hit(m,{...heroes.frost,damage:150})
  assert.deepEqual([m.armor,m.hp],[0,460])
  assert.ok(Math.abs(m.heldUntil-4)<1e-8)
})
test('侦察者只连接至多两名邻近地面敌人，附雷切断并瘫痪',()=>{
  const g=battle()
  const m=mob(g,'scout-machine')
  const a=mob(g,'scout',4,1),b=mob(g,'scout',4.5,2)
  mob(g,'cryo',4.1,3);mob(g,'scout',6,2)
  g.tick(0)
  advance(g,4)
  assert.deepEqual(m.links,[a,b])
  g.hit(a,heroes.ember)
  assert.equal(a.hp,260)
  g.hit(m,{...heroes.lisa,amount:0})
  assert.ok(m.links)
  g.hit(m,heroes.lisa)
  assert.ok(!m.links&&m.heldUntil>5.9)
  g.hit(a,heroes.ember)
  assert.equal(a.hp,240)
})
test('歼击者扎根免牵引，甘雨单箭打断；贯穿光束在残盾上停止',()=>{
  const g=battle()
  const back=unit(g,'gold',0),mid=unit(g,'noelle',1),front=unit(g,'gold',2)
  mid.shield=10
  const a=mob(g,'destroyer',6,2,1)
  cast(g,a)
  g.hit(a,heroes.ganyu)
  g.hit(a,{...heroes.ganyu,damage:heroes.ganyu.bloomDamage,areaHit:true})
  assert.ok(!a.cast&&a.rooted)
  assert.deepEqual([a.armor,a.hp],[0,380])
  g.vortex({x:6.5,row:1},heroes.venti)
  assert.deepEqual([a.x,a.row],[6,2])
  g.vortices.length=0
  const b=mob(g,'destroyer',7,2,1)
  cast(g,b)
  advance(g,3)
  assert.deepEqual([front.hp,mid.hp,back.hp],[120,1030,300])
})
test('火灵半血触发一次，冰击可打断；水灵只治疗邻近受伤者',()=>{
  const g=battle()
  const u=unit(g,'gold')
  const m=mob(g,'pyro')
  g.hit(m,heroes.ganyu)
  assert.ok(!m.cast)
  g.hit(m,{...heroes.ganyu,damage:heroes.ganyu.bloomDamage,areaHit:true})
  assert.ok(m.cast)
  g.hit(m,tap(heroes.ganyu))
  assert.equal(m.cast,null)
  const a=mob(g,'hydro')
  const b=mob(g,'scout')
  b.hp=100
  g.tick(0)
  advance(g,5)
  assert.equal(a.cast.target,b)
  advance(g,2)
  assert.deepEqual([b.hp,u.hp],[200,300])
})
test('冰灵死亡解除停攻，草灵烧苞救产石；雷灵断线和跳电只影响相邻格',()=>{
  const g=battle()
  const archer=unit(g,'ember',2),mint=unit(g,'gold',3)
  archer.next=100;mint.next=9
  const ice=mob(g,'cryo'),plant=mob(g,'dendro')
  g.tick(0)
  advance(g,7)
  assert.ok(archer.locks.length&&mint.bud)
  g.hit(ice,heroes.klee);g.hit(plant,heroes.ember)
  advance(g,.1)
  assert.ok(!archer.locks.length&&!mint.bud)
  const t=mob(g,'electro',4)
  const other=unit(g,'gold',1,1)
  g.tick(0)
  advance(g,5)
  g.hit(t,heroes.xianyun)
  assert.equal(t.cast,null)
  t.readyAt=0
  cast(g,t)
  advance(g,2)
  assert.deepEqual([mint.hp,archer.hp,other.hp],[200,220,300])
})
test('风灵展翼可被弓打断，成功加速只影响身后两格地面敌人',()=>{
  const g=battle()
  const m=mob(g,'anemo',4,2,2)
  cast(g,m)
  g.hit(m,heroes.ember)
  assert.ok(!m.cast)
  const a=mob(g,'scout',6),b=mob(g,'scout',3),c=mob(g,'pyro',5)
  m.walked=4
  cast(g,m)
  advance(g,2)
  assert.ok(a.hasteUntil>5.9&&!b.hasteUntil&&!c.hasteUntil)
})
test('雷腾格挡弱击且不附着，40 点破势。结对死亡给另一只 4 秒复仇窗口',()=>{
  const g=battle()
  const m=mob(g,'raikou',6,2,1)
  cast(g,m)
  g.hit(m,heroes.ember)
  assert.deepEqual([m.cast.count,m.armor,m.aura],[1,240,null])
  g.hit(m,heroes.frost)
  assert.ok(!m.cast&&m.armor===200&&m.heldUntil===2)
  const f=battle()
  f.wave=4;f.waveHealth=0
  const wave=f.stage.waves[3]
  f.spawnNext(wave);f.spawnNext(wave)
  f.nextSpawnAt=Infinity
  const [p,q]=f.mobs
  assert.equal(p.partner,q)
  q.hp=400;q.x=8
  f.hit(p,{damage:1200})
  advance(f,239/60)
  assert.equal(q.hp,400)
  advance(f,.04)
  assert.equal(q.hp,640)
  assert.ok(q.enraged)
})
test('八重神子樱花大小落雷与心海水母椭圆示意绘制正常',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  const calls={bezier:0,fills:0,strokes:0,boxes:0,ellipses:[]}
  const ctx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,rect:noop,clip:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,
    bezierCurveTo(){calls.bezier++},
    ellipse(x,y,rx,ry){calls.ellipses.push([x,y,rx,ry])},
    fill(){calls.fills++},stroke(){calls.strokes++},
    createRadialGradient:grad,createLinearGradient:grad
  }
  const cw=128,ch=92.8
  const sandbox={
    ctx,cw,ch,left:192,topY:218,stage:{cols:9,rows:5},tau:Math.PI*2,
    X:x=>192+x*cw,Y:row=>218+(row+.5)*ch,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    box(){calls.boxes++},stroke:()=>{calls.strokes++},
    glow:noop,arc:noop,oval:noop,star:noop,burst:noop
  }
  const src=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const yaeCode=src.slice(src.indexOf('function drawSakuraPetal('),src.indexOf('function fireworkExplosion('))
  const jellyCode=src.slice(src.indexOf('function jellyArea('),src.indexOf('function drawJelly('))
  const {drawYaeBolt,jellyArea}=vm.runInNewContext(yaeCode+'\n'+jellyCode+'\n({drawYaeBolt,jellyArea})',sandbox)
  let smallDraws=0,majorDraws=0
  for(const t of [.05,.25,.55,.85]){
    calls.fills=0;calls.bezier=0
    drawYaeBolt(0,-20,260,40,t,false)
    smallDraws+=calls.fills+calls.bezier
    calls.fills=0;calls.bezier=0
    drawYaeBolt(0,-20,260,40,t,true)
    majorDraws+=calls.fills+calls.bezier
  }
  assert.ok(smallDraws>40,'small sakura bolt renders petals and blossom')
  assert.ok(majorDraws>smallDraws*1.5,'major Tenko sakura bolt is significantly richer')
  for(const t of [0,.4]){
    calls.boxes=0;calls.ellipses.length=0
    jellyArea({x:5.5,row:2},t)
    assert.equal(calls.boxes,0)
    assert.ok(calls.ellipses.some(([, ,rx,ry])=>Math.abs(rx-1.5*cw)<1e-6&&Math.abs(ry-1.5*ch)<1e-6))
  }
  // Smoke-test Yoimiya's parabolic short slim arrow & compact mini-firework.
  const arrowY=[]
  const yCtx={
    save:noop,restore:noop,rotate:noop,beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    translate(_x,y){arrowY.push(y)},stroke:noop,fill:noop
  }
  const yEnv={
    ctx:yCtx,cw,tau:Math.PI*2,X:x=>192+x*cw,Y:row=>218+(row+.5)*ch,
    clamp:v=>Math.max(0,Math.min(1,v)),ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    glow:noop,polygon:noop,star:noop,ray:noop,arc:noop
  }
  const yCode=src.slice(src.indexOf('function yoimiyaArrow('),src.indexOf('function projectile('))
  const fwCode=src.slice(src.indexOf('function fireworkExplosion('),src.indexOf('function frostFlake('))
  const {parabolicArrow,yoimiyaArrow,fireworkExplosion}=vm.runInNewContext(yCode+'\n'+fwCode+'\n({parabolicArrow,yoimiyaArrow,fireworkExplosion})',yEnv)
  const baseY=218+2.5*ch-9
  for(const kind of ['yoimiya','ember','ganyu','tighnari','faruzan','lyney']){
    const drawFn=kind==='yoimiya'?yoimiyaArrow:parabolicArrow
    drawFn({kind,origin:1.5,aimX:5.5,x:1.5,row:2},192+1.5*cw+13,baseY,.2)
    const yStart=arrowY.at(-1)
    drawFn({kind,origin:1.5,aimX:5.5,x:3.5,row:2},192+3.5*cw+13,baseY,.4)
    const yMid=arrowY.at(-1)
    drawFn({kind,origin:1.5,aimX:5.5,x:5.5,row:2},192+5.5*cw+13,baseY,.6)
    const yEnd=arrowY.at(-1)
    assert.ok(yMid<yStart&&Math.abs(yStart-baseY)<1e-6&&Math.abs(yEnd-baseY)<1e-6,`${kind} arrow arcs upward along parabola`)
  }
  for(const t of [.05,.3,.7])fireworkExplosion(t)
  // Smoke-test Ayato's water-illusion clone slash & emitted targetX.
  const slashEvents=[]
  const ag=battle([],null,(type,_u,data)=>{if(type==='slash')slashEvents.push(data)})
  unit(ag,'ayato')
  mob(ag,'rock',4.2)
  advance(ag,1.25)
  assert.ok(slashEvents.length>=1&&Math.abs(slashEvents[0].targetX-0.7)<.1,'torrent emits targetX relative to Ayato')
  const poseXs=[]
  const aCalls={fills:0,strokes:0,beziers:0,ellipses:0}
  const aCtx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,
    bezierCurveTo(){aCalls.beziers++},
    ellipse(){aCalls.ellipses++},
    fill(){aCalls.fills++},stroke(){aCalls.strokes++},
    createRadialGradient:grad,createLinearGradient:grad,globalAlpha:1
  }
  const aEnv={
    ctx:aCtx,cw,ch,unitScale:92.8/116,tau:Math.PI*2,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    arc:noop,oval:noop,polygon:noop,star:noop,glow:noop,stroke:()=>{aCalls.strokes++},
    crescent:noop,
    battlePose(_kind,_action,_h,x){poseXs.push(x)}
  }
  const ayatoCode=src.slice(src.indexOf('let _ayatoCloneCanvas='),src.indexOf('function swordSweep('))
  const {ayatoWaterSlash}=vm.runInNewContext(ayatoCode+'\n({ayatoWaterSlash})',aEnv)
  for(const [step,final] of [[1,false],[2,false],[3,true]]){
    for(const t of [.05,.22,.48,.82]){
      aCalls.fills=0;aCalls.beziers=0;aCalls.ellipses=0;poseXs.length=0
      ayatoWaterSlash(t,{range:2,step,final,targetX:1.7})
      assert.ok(aCalls.fills+aCalls.beziers+aCalls.ellipses>0,'draws water-illusion VFX')
      if(t>=.22&&t<=.5){
        assert.ok(poseXs.length>=1&&poseXs.every(x=>x>0)&&poseXs.at(-1)>cw*.5,'water clone dashes forward ahead of origin')
      }
    }
  }
})
test('九关推荐阵容在不同随机序列下使用合法部署通关',()=>{
  for(const level of levels.slice(18,27))for(let seed of [1,7,42]){
    const rng=()=>((seed=seed*16807%2147483647)/2147483647)
    const result=round(rng,planFor(level),false,level)
    assert.equal(result[0],'won',level.code+' '+result)
  }
})
