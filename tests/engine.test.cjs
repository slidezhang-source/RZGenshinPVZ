const test=require('node:test')
const assert=require('node:assert/strict')
const {Game,resolve}=require('../engine')
const {heroes,stage,levels}=require('../rules')
const {round,planFor}=require('./round.cjs')
const fire=heroes.ember,ice=heroes.frost
function advance(g,sec){for(let i=0;i<Math.round(sec*60);i++)g.tick(1/60)}
function sandbox(emit,rng=()=>.5){
  const g=new Game(emit,rng,levels[1])
  g.start();g.beginWave()
  g.spawned=g.stage.waves[0].length-1
  g.since=1000
  return g
}
test('两种融化、元素上限、超量消耗',()=>{
  const m={hp:270,armor:0,stacks:0}
  for(let i=0;i<5;i++)resolve(m,fire)
  assert.equal(m.stacks,3)
  assert.equal(resolve(m,ice).damage,60)
  assert.equal(m.stacks,2.5)
  assert.equal(m.aura,'fire')
  m.aura='ice';m.stacks=3
  assert.equal(resolve(m,fire).damage,40)
  assert.equal(m.stacks,1)
  assert.equal(resolve(m,fire).damage,40)
  assert.equal(m.stacks,0)
  assert.equal(m.aura,null)
})
test('五行九列空场，开战 24 秒后才出现首怪，备战期间可生产',()=>{
  const g=new Game(undefined,()=>.5,levels[1])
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
  advance(g,24)
  assert.ok(g.mobs.some(m=>m.row===4))
})
test('移除不返还原石、阻止重叠、8 秒冷却',()=>{
  const g=new Game(undefined,Math.random,levels[1])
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
test('阿贝多第 6、18、42、66 秒独立判定双倍产出，实际原石同步入账',()=>{
  const payouts=[]
  const rolls=[0.249,0.25,0.1,0.5]
  const g=sandbox((type,unit,amount)=>{
    if(type==='income'&&unit)payouts.push([Math.round(g.time*60),amount])
  },()=>rolls.shift())
  assert.equal(g.place('gold',0,0),undefined)
  advance(g,67)
  assert.deepEqual(payouts,[[360,50],[1080,25],[2520,50],[3960,25]])
  assert.equal(g.money,stage.budget-heroes.gold.price+8*stage.income+150)
  assert.equal(rolls.length,0)
})
test('安柏蓄力、2.0 秒间隔、只命中前排',()=>{
  const shots=[]
  const g=sandbox(t=>{if(t==='shoot')shots.push(Math.round(g.time*60))})
  g.add('ember',0,1); g.spawn(0,'scout');g.spawn(0,'scout')
  g.mobs[0].x=5
  advance(g,6)
  assert.deepEqual(shots,[40,160,280])
  assert.deepEqual(g.mobs.map(m=>m.hp),[210,270])
})
test('凯亚严格覆盖前方两格、4.5 秒间隔，同行群攻',()=>{
  const g=sandbox()
  g.add('frost',0,1)
  assert.equal(g.at(0,1).hp,750)
  for(const [row,x] of [[0,.5],[0,2.5],[0,3.5],[0,3.51],[1,2.5]]){
    g.spawn(row,'scout');Object.assign(g.mobs.at(-1),{x,speed:0})
  }
  advance(g,4.5)
  assert.deepEqual(g.mobs.map(m=>m.hp),[270,230,230,270,270])
  advance(g,1/60)
  assert.deepEqual(g.mobs.map(m=>m.hp),[270,190,190,270,270])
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
function encounter(emit){
  const g=new Game(emit,()=>.5,levels[8])
  g.start()
  return g
}
function target(g,row,x,kind='scout',aura=null,stacks=0){
  g.spawn(row,kind)
  return Object.assign(g.mobs.at(-1),{x,speed:0,aura,stacks})
}
const wind={element:'wind',amount:1,damage:5}
const electro={element:'electro',amount:1,damage:20}

test('最终关角色、两名温迪上限和部署冷却',()=>{
  assert.equal(new Game().place('lisa',0,0),'本关未开放此角色')
  const g=encounter()
  assert.equal(g.stage.roster.length,8)
  assert.equal(heroes.lisa.hp,fire.hp)
  assert.equal(heroes.lisa.period,fire.period)
  assert.equal(heroes.jean.hp,ice.hp)
  assert.equal(heroes.jean.period,ice.period)
  assert.equal(heroes.venti.hp,fire.hp)
  assert.equal(heroes.klee.hp,750)
  assert.equal(g.place('venti',0,0),undefined)
  assert.equal(g.money,250)
  assert.equal(g.cool.venti,30)
  assert.equal(g.place('venti',1,1),'部署冷却中')
  advance(g,30)
  g.place('venti',1,1)
  g.money=500
  advance(g,30)
  assert.match(g.place('venti',2,2),/最多/)
  g.place('remove',0,0)
  assert.equal(g.place('venti',2,2),undefined)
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
test('丽莎先击最近目标，传导只命中一个邻居，包含斜角',()=>{
  const g=encounter()
  g.place('lisa',2,0)
  const far=target(g,2,7)
  const main=target(g,2,4)
  const side=target(g,1,3)
  const other=target(g,3,5,'scout','ice',1)
  advance(g,1/60)
  assert.equal(main.aura,'electro')
  assert.deepEqual([main.hp,far.hp,side.hp,other.hp],[250,270,270,250])
  assert.equal(other.aura,'ice')
  assert.equal(g.reactionCount,0)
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
test('琴超过六秒才击退，范围一格，连续出剑不触发',()=>{
  const g=encounter()
  g.place('jean',1,1)
  assert.equal(g.cool.jean,7.5)
  advance(g,6)
  const a=target(g,1,2.5)
  const b=target(g,1,2.4)
  const c=target(g,1,2.51)
  advance(g,1/60)
  assert.deepEqual([a.x,b.x,c.x],[3.5,3.4,2.51])
  assert.deepEqual([a.hp,b.hp,c.hp],[190,190,270])
  c.x=2.5
  advance(g,4.5)
  assert.equal(c.hp,190)
  assert.equal(c.x,2.5)
})
test('温迪命中时聚怪 1.5 秒，三段各 10，后续两段不扩散',()=>{
  const g=encounter()
  g.place('venti',2,0)
  const a=target(g,2,3.5)
  const b=target(g,3,4.5)
  const outer=target(g,4,3.5)
  advance(g,1/60)
  assert.equal(g.arrows.length,1)
  advance(g,33/60)
  assert.deepEqual([b.x,b.row],[a.x,a.row])
  assert.equal(a.hp,260)
  b.aura='water';b.stacks=1
  advance(g,29/60)
  assert.equal(a.hp,260)
  advance(g,1/60)
  assert.equal(a.hp,250)
  advance(g,.5)
  assert.equal(a.hp,240)
  assert.equal(b.hp,240)
  assert.equal(b.aura,'water')
  assert.equal(outer.hp,270)
  advance(g,29/60)
  assert.equal(g.vortices.length,1)
  advance(g,1/60)
  assert.equal(g.vortices.length,0)
  assert.equal(a.hp,240)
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
test('风扩散清空源附着，邻居再触发两倍融化，也支持水扩散',()=>{
  const g=encounter()
  const a=target(g,1,4,'scout','fire',3)
  const b=target(g,2,5,'scout','ice',3)
  const c=target(g,0,3)
  g.hit(a,wind)
  assert.deepEqual([a.aura,a.hp,b.hp,b.stacks,c.hp,c.aura,c.stacks],[null,245,230,1,250,'fire',1])
  assert.equal(g.melts,1)
  a.aura='water';a.stacks=2
  g.hit(a,wind)
  assert.equal(c.aura,'water')
  assert.equal(a.stacks,0)
})
test('每关使用当时解锁的角色通关，空场判负',()=>{
  for(const level of levels){
    let seed=2
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    assert.equal(round(random,planFor(level),false,level)[0],'won',level.code)
    assert.equal(round(()=>.5,[],false,level)[0],'lost',level.code)
  }
})
test('诺艾尔在怪物脚下部署，先扣盾，每 20 秒刷新不叠加',()=>{
  const g=encounter()
  const m=target(g,0,3.5)
  assert.equal(g.place('noelle',0,3),undefined)
  const u=g.at(0,3)
  assert.equal(g.money,450)
  advance(g,5)
  assert.ok(Math.abs(u.shield-1500)<1e-6)
  assert.equal(u.hp,2000)
  m.x=8
  advance(g,15)
  assert.equal(u.shield,2000)
  u.shield=1
  m.x=3.5
  advance(g,1)
  assert.ok(Math.abs(u.hp-1901)<1e-6)
})
test('迪卢克每行一次，900 火伤穿行，幸存者仍可突破',()=>{
  const g=encounter()
  target(g,1,0)
  const rock=target(g,1,7,'rock')
  const other=target(g,2,7)
  advance(g,1/60)
  assert.equal(g.kills,1)
  assert.equal(g.lives,3)
  assert.deepEqual([rock.armor,rock.stacks,rock.aura],[200,1,'fire'])
  assert.equal(other.hp,270)
  target(g,1,-.01)
  advance(g,1/60)
  assert.equal(g.lives,2)
  assert.equal(g.protection[2],true)
})
test('暴徒承受 370 护盾伤害后速度提高至普通的 1.5 倍',()=>{
  const g=encounter()
  g.spawn(1,'brute')
  const m=g.mobs[0]
  assert.equal(m.hp,540)
  assert.equal(m.speed,.5/5.5)
  g.hit(m,{damage:370})
  assert.equal(m.speed,1.5/5.5)
  assert.equal(m.enraged,true)
  g.hit(m,{damage:539})
  assert.ok(!m.dead)
  g.hit(m,{damage:1})
  assert.ok(m.dead)
})

test('璃月全关开放，水帘剑单体每秒一次，霜华箭蓄力一秒后每三秒绽放',()=>{
  for(const level of levels){
    const g=new Game(undefined,Math.random,level)
    for(const key of ['xingqiu','ganyu','zhongli','baizhu','keqing'])assert.equal(g.available(key),undefined)
  }
  const shots=[]
  const g=encounter((type,u)=>{if(type==='shoot')shots.push([u.kind,Math.round(g.time*60)])})
  g.place('xingqiu',0,0)
  g.place('ganyu',3,0)
  const first=target(g,0,2),second=target(g,0,3)
  const a=target(g,3,2),b=target(g,4,3),c=target(g,2,3.01)
  advance(g,1.5)
  assert.deepEqual([first.hp,second.hp,a.hp,b.hp,c.hp],[250,270,210,210,270])
  assert.equal(first.aura,'water')
  assert.equal(b.aura,'ice')
  advance(g,2.6)
  assert.deepEqual(shots.filter(s=>s[0]==='ganyu').map(s=>s[1]),[61,241])
  assert.deepEqual(shots.filter(s=>s[0]==='xingqiu').map(s=>s[1]),[1,61,121,181,241])
})
test('冻结停止行动，火融化立即解冻，重复冻结减半且不解除石化',()=>{
  const g=encounter()
  const m=target(g,1,5,'scout','water',.5)
  m.speed=.2
  g.hit(m,heroes.ganyu)
  assert.equal(m.frozenUntil,1)
  assert.equal(m.aura,null)
  advance(g,.6)
  assert.equal(m.x,5)
  g.hit(m,{...fire,amount:0})
  assert.equal(m.frozenUntil,1)
  g.hit(m,fire)
  assert.equal(m.hp,150)
  assert.equal(m.frozenUntil,0)
  advance(g,.1)
  assert.ok(m.x<5)
  m.aura='ice';m.stacks=.5
  g.hit(m,heroes.xingqiu)
  assert.equal(m.frozenUntil,g.time+.5)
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
test('天星只破岩盾，石化四秒，前排双盾顺序与即时退场',()=>{
  const g=encounter()
  g.add('noelle',1,2);g.add('gold',1,0);g.add('gold',4,1)
  const [front,back,last]=g.units
  const rock=target(g,1,4,'rock'),guard=target(g,3,6,'guard'),outer=target(g,4,5,'rock')
  guard.speed=.2
  assert.equal(g.place('zhongli',2,2),undefined)
  assert.equal(g.at(2,2),undefined)
  assert.equal(g.cool.zhongli,50)
  assert.deepEqual([rock.armor,rock.hp,guard.armor,outer.armor],[0,70,170,1100])
  assert.deepEqual([front.shield,front.jade,back.jade,last.jade],[2000,2000,0,2000])
  front.shield=50
  target(g,1,3)
  advance(g,1)
  assert.ok(Math.abs(front.jade-1950)<1e-6)
  assert.equal(front.hp,2000)
  advance(g,2.9);assert.equal(guard.x,6)
  advance(g,.2);assert.ok(guard.x<6)
})
test('白术优先治疗同路最低比例，满血叠盾',()=>{
  const g=encounter()
  g.place('baizhu',1,0);g.add('ember',1,2);g.add('gold',2,0)
  const [,a,b]=g.units
  a.hp=275;b.hp=10
  advance(g,1.9);assert.equal(a.shield,0)
  advance(g,2.1)
  assert.deepEqual([a.hp,a.shield,b.hp],[300,100,10])
})
test('刻晴每四次攻击追加无附着连斩，三路前方一格',()=>{
  const g=encounter()
  g.place('keqing',2,2)
  const targets=[1,2,3].map(r=>target(g,r,3.5))
  const outside=[target(g,0,3),target(g,1,3.51),target(g,2,2)]
  advance(g,5.9)
  for(const m of targets){assert.equal(m.hp,210);m.aura='water';m.stacks=2}
  advance(g,.2)
  for(const m of targets)assert.equal(m.hp,130)
  assert.equal(g.reactionCount,3)
  for(const m of outside)assert.equal(m.hp,270)
})
