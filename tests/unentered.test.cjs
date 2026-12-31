const test=require('node:test')
const assert=require('node:assert/strict')
const {heroes,enemies,levels}=require('../rules.js')
const {Game}=require('../engine.js')

const lastLevel=levels.at(-1)
function setup(team){
  const full=[...new Set([...team,...lastLevel.roster])].slice(0,Math.max(lastLevel.teamSize,team.length))
  const stage={...lastLevel,roster:[...new Set([...lastLevel.roster,...full])],teamSize:full.length}
  const g=new Game(()=>{},()=>.5,stage)
  assert.equal(g.chooseTeam(full,null),undefined)
  g.money=5000
  g.start()
  return g
}
function spawn(g,row,x,kind='scout',hp=2000){
  const m=g.spawn(row,kind)
  m.x=x;m.speed=0;m.hp=hp
  return m
}
function step(g,seconds){
  const n=Math.round(seconds*60)
  for(let i=0;i<n;i++)g.tick(1/60)
}

test('终结技可命中未入场敌人，但同角色的普通攻击不可命中未入场敌人',()=>{
  // 1. 钟离：天星 3×3 命中未入场地面与飞行敌人
  {
    const g=setup(['zhongli'])
    assert.equal(g.place('zhongli',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',500)
    const air=spawn(g,1,9.3,'hydro',500)
    const far=spawn(g,2,10.05,'scout',500)
    assert.equal(g.place('remove',2,8),undefined)
    step(g,1.1)
    assert.equal(ground.hp,300)
    assert.equal(air.hp,300)
    assert.ok(ground.stoneUntil>g.time&&air.stoneUntil>g.time)
    assert.equal(far.hp,500)
  }
  // 2. 雷电影：普攻不打未入场，无想一刀可命中未入场
  {
    const g=setup(['raiden'])
    assert.equal(g.place('raiden',2,8),undefined)
    const ground=spawn(g,2,9.3,'scout',3000)
    const air=spawn(g,2,9.3,'hydro',3000)
    step(g,3.2)
    assert.equal(ground.hp,3000)
    assert.equal(air.hp,3000)
    assert.equal(g.at(2,8).wishes||0,0)
    assert.equal(g.place('remove',2,8),undefined)
    assert.equal(ground.hp,1500)
    assert.equal(air.hp,1500)
  }
  // 3. 纳西妲：普攻不打未入场，终结技初击与 5 秒引爆均命中未入场
  {
    const g=setup(['nahida'])
    assert.equal(g.place('nahida',2,4),undefined)
    const ground=spawn(g,0,9.4,'scout',500)
    const air=spawn(g,4,9.3,'hydro',500)
    step(g,6.2)
    assert.equal(ground.hp,500)
    assert.equal(air.hp,500)
    assert.equal(g.place('remove',2,4),undefined)
    assert.equal(ground.hp,490)
    assert.equal(air.hp,490)
    assert.ok(ground.seedUntil>g.time&&air.seedUntil>g.time)
    step(g,5.1)
    assert.equal(ground.hp,480)
    assert.equal(air.hp,480)
  }
  // 4. 阿蕾奇诺：普攻不打未入场，终结技「如月长存」椭圆范围命中未入场地面与飞行敌人
  {
    const g=setup(['arlecchino'])
    assert.equal(g.place('arlecchino',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',3000)
    const air=spawn(g,2,9.3,'hydro',3000)
    const diag=spawn(g,1,9.4,'scout',3000)
    step(g,3.5)
    assert.equal(ground.hp,3000)
    assert.equal(air.hp,3000)
    assert.equal(diag.hp,3000)
    assert.equal(g.place('remove',2,8),undefined)
    const expected=3000-(heroes.arlecchino.exitBase+heroes.arlecchino.startBond*heroes.arlecchino.exitPerBond)
    assert.equal(ground.hp,expected)
    assert.equal(air.hp,expected)
    assert.equal(diag.hp,expected)
  }
  // 5. 玛薇卡：骑车与焚曜普攻均不打未入场，终结技「恭听太阳的轰鸣」椭圆范围命中未入场地面与飞行敌人
  {
    const g=setup(['mavuika'])
    assert.equal(g.place('mavuika',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',3000)
    const air=spawn(g,2,9.3,'hydro',3000)
    step(g,3.0)
    assert.equal(ground.hp,3000)
    assert.equal(air.hp,3000)
    assert.equal(g.place('remove',2,8),undefined)
    assert.equal(ground.hp,2100)
    assert.equal(air.hp,2100)
  }
  // 6. 丝柯克：普通霜斩不打未入场，终结技「群星寂灭」命中 inStarfall 范围内的未入场地面与飞行敌人
  {
    const g=setup(['skirk'])
    assert.equal(g.place('skirk',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',3000)
    const air=spawn(g,1,9.3,'hydro',3000)
    step(g,3.0)
    assert.equal(ground.hp,3000)
    assert.equal(air.hp,3000)
    assert.equal(g.place('remove',2,8),undefined)
    assert.equal(ground.hp,2250)
    assert.equal(air.hp,2250)
  }
  // 7. 温迪：普攻及强化箭不打未入场，终结技「高天之歌」椭圆范围命中未入场地面与飞行敌人
  {
    const g=setup(['venti'])
    assert.equal(g.place('venti',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',3000)
    const air=spawn(g,1,9.3,'hydro',3000)
    step(g,3.0)
    assert.equal(ground.hp,3000)
    assert.equal(air.hp,3000)
    assert.equal(g.place('remove',2,8),undefined)
    step(g,5.5)
    assert.equal(ground.hp,3000-120)
    assert.equal(air.hp,3000-120)
  }
})

test('一次性角色可命中未入场敌人，常规远程角色仍受入场限制',()=>{
  // 1. 可莉：3×3 爆炸命中未入场地面敌人
  {
    const g=setup(['klee'])
    assert.equal(g.place('klee',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',2000)
    const diag=spawn(g,1,9.4,'scout',2000)
    step(g,1.0)
    assert.equal(ground.hp,1100)
    assert.equal(diag.hp,1100)
  }
  // 2. 神里绫华：雪暴可推进至右边界外命中并定身未入场地面敌人
  {
    const g=setup(['ayaka'])
    assert.equal(g.place('ayaka',2,7),undefined)
    const ground=spawn(g,2,9.5,'scout',3000)
    step(g,1.9)
    assert.ok(ground.hp<3000)
    assert.ok(ground.rootUntil>g.time)
  }
  // 3. 艾尔海森：镜域 3×3 命中未入场地面与飞行敌人
  {
    const g=setup(['alhaitham'])
    assert.equal(g.place('alhaitham',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',2000)
    const air=spawn(g,1,9.3,'hydro',2000)
    step(g,1.1)
    assert.ok(ground.hp<2000&&air.hp<2000)
  }
  // 4. 夏洛蒂：闪拍 3×3 命中未入场地面与飞行敌人并附冰
  {
    const g=setup(['charlotte'])
    assert.equal(g.place('charlotte',2,8),undefined)
    const ground=spawn(g,2,9.4,'scout',500)
    const air=spawn(g,1,9.3,'hydro',500)
    step(g,0.7)
    assert.equal(ground.hp,460)
    assert.equal(air.hp,460)
  }
  // 5. 玛拉妮：冲浪可撞击并均分伤害给未入场敌人
  {
    const g=setup(['mualani'])
    assert.equal(g.place('mualani',2,8),undefined)
    const a=spawn(g,2,9.2,'scout',3000)
    const b=spawn(g,2,9.5,'scout',3000)
    step(g,0.5)
    assert.equal(a.hp,2100)
    assert.equal(b.hp,2100)
    assert.equal(g.units.length,0)
  }
  // 6. 常规远程角色（安柏/丽莎）仍不可命中未入场敌人
  {
    const g=setup(['ember','lisa'])
    assert.equal(g.place('ember',1,6),undefined)
    assert.equal(g.place('lisa',2,6),undefined)
    const a=spawn(g,1,9.1,'scout',500)
    const b=spawn(g,2,9.1,'scout',500)
    step(g,4.0)
    assert.equal(a.hp,500)
    assert.equal(b.hp,500)
  }
})

test('深渊魔物未入场未开盾时拦截普通攻击，但可被终结技直接命中击杀',()=>{
  const g=setup(['raiden'])
  assert.equal(g.place('raiden',2,8),undefined)
  const abyss=spawn(g,2,9.5,'abyssLeaf',1200)
  assert.equal(abyss.ward,0)
  // Normal attack (including direct ranged/melee hit without allowUnentered) does not damage unentered abyss mob.
  g.hit(abyss,{damage:100,element:'electro',amount:1})
  assert.equal(abyss.hp,1200)
  step(g,3.2)
  assert.equal(abyss.hp,1200)
  // Finisher (allowUnentered: true) hits and kills the unshielded unentered abyss mob directly.
  assert.equal(g.place('remove',2,8),undefined)
  assert.ok(abyss.dead)
})
