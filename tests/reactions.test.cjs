const test=require('node:test')
const assert=require('node:assert/strict')
const {Game,resolve}=require('../engine')
const {reactions,levels,heroes}=require('../rules')
const keys=['fire','water','electro','ice','wind','grass','geo']
// Independent transcription of the reference: rows apply, columns are already present.
const matrix=[
  [0,.5,1,2,0,1,0],
  [2,0,1,1,0,1,0],
  [1,1,0,1,0,1,0],
  [.5,1,1,0,0,0,0],
  [.5,.5,.5,.5,0,0,0],
  [1,1,1,0,0,0,0],
  [.5,.5,.5,.5,0,0,0]
]
const hit=(element,amount=1)=>({element,amount,damage:10})
const target=()=>({hp:1000,armor:0,aura:null,stacks:0})
const pools=m=>[m.aura,m.stacks,m.grassStacks||0]
function mixed(ice,grass,reverse=false,m=target()){
  const hits=[hit('ice',ice),hit('grass',grass)]
  for(const h of reverse?hits.reverse():hits)assert.equal(resolve(m,h).reaction,null)
  return m
}
test('逐格校验 7×7 消耗表，按实际附着量缩放，零量和无反应不扣底',()=>{
  for(const [i,element] of keys.entries())for(const [j,aura] of keys.entries()){
    const rate=matrix[i][j],name=element+' → '+aura
    assert.equal(reactions[element]?.[aura]?.consume??0,rate,name)
    for(const amount of [0,.5,1]){
      const m={...target(),aura,stacks:3}
      const r=resolve(m,hit(element,amount))
      const spent=rate*amount
      assert.equal(r.reaction?.consume??0,amount?rate:0,name)
      const left=m.aura===aura?m.stacks:m.grassStacks
      assert.equal(left,3-spent,name)
      for(const [kind,shield] of [['hammer','electro'],['cryoGunner','ice']]){
        if(shield!==aura)continue
        const warded={...target(),kind,ward:8}
        const result=resolve(warded,hit(element,amount))
        assert.deepEqual([result.spent,warded.ward,warded.hp],[spent,8-spent,1000],name)
      }
    }
  }
})
test('风岩耗尽微量水底后不残留，破盾当击不穿透',()=>{
  for(const element of ['wind','geo']){
    const m=target()
    resolve(m,hit('water',.1))
    resolve(m,hit(element))
    assert.deepEqual(pools(m),[null,0,0])
    const warded={...target(),kind:'hammer',ward:.125}
    const r=resolve(warded,hit(element))
    assert.deepEqual([r.spent,r.broken,warded.hp,warded.ward],[.125,true,1000,0])
  }
})
test('冰草双向共存，各自叠加和封顶，不互相抵消',()=>{
  for(const reverse of [false,true]){
    const m=mixed(1,2,reverse)
    assert.deepEqual(pools(m),['ice',1,2])
    resolve(m,hit('grass',2),2.5)
    assert.deepEqual(pools(m),['ice',1,3])
    resolve(m,hit('ice',3),2.5)
    assert.deepEqual(pools(m),['ice',3,3])
    resolve(m,hit('water',0),2.5)
    assert.deepEqual(pools(m),['ice',3,3])
  }
})
test('先消耗冰，按剩余攻击量与草反应，单次命中只结算一次伤害',()=>{
  for(const reverse of [false,true])for(const [element,iceRule,grassRule,rate] of [
    ['fire','融化','燃烧',2],['water','冻结','绽放',1],['electro','超导','激化',1]
  ]){
    const m=mixed(rate*.5,1,reverse)
    const r=resolve(m,hit(element))
    assert.deepEqual([r.reaction.name,r.extraReaction.name,r.damage],[iceRule,grassRule,element==='fire'?20:10])
    assert.deepEqual(pools(m),['grass',.5,0])
    const exact=mixed(rate,1,reverse)
    assert.equal(resolve(exact,hit(element)).extraReaction,null)
    assert.deepEqual(pools(exact),['grass',1,0])
    const partial=mixed(3,2,reverse)
    resolve(partial,hit(element))
    assert.deepEqual(pools(partial),['ice',3-rate,2])
    const excess=mixed(.25*rate,.25,reverse)
    resolve(excess,hit(element))
    assert.deepEqual(pools(excess),[null,0,0])
    assert.equal(excess.auraUntil[element],-Infinity)
  }
})
test('风、岩只消耗冰，草不参与扩散或结晶',()=>{
  for(const element of ['wind','geo']){
    const m=mixed(.25,1)
    const r=resolve(m,hit(element))
    assert.equal(r.extraReaction,null)
    assert.equal(r.aura,'ice')
    assert.deepEqual(pools(m),['grass',1,0])
    assert.equal(resolve(m,hit(element)).reaction,null)
    assert.deepEqual(pools(m),['grass',1,0])
  }
})
test('火解冻沿用融化倍率，剩余水底按 0.5 倍扣量',()=>{
  const m=target()
  resolve(m,hit('water',2))
  resolve(m,hit('ice'))
  assert.equal(resolve(m,hit('fire')).damage,20)
  assert.deepEqual([m.frozenUntil,...pools(m)],[0,'water',.5,0])
})
test('双附着独立衰减，开盾清除两种附着，连续反应计数两次',()=>{
  const g=new Game(undefined,()=>.5,levels[0])
  g.chooseTeam(['ember'])
  g.start()
  const spawn=(kind,ice,grass)=>mixed(ice,grass,true,Object.assign(g.spawn(1,kind),{x:6,speed:0}))
  const a=spawn('scout',.2,1),b=spawn('scout',1,.2),c=spawn('hammer',2,2)
  c.speed=1
  for(let i=0;i<60;i++)g.tick(1/60)
  assert.ok(a.aura==='grass'&&Math.abs(a.stacks-.8)<1e-8&&!a.grassStacks)
  assert.ok(b.aura==='ice'&&Math.abs(b.stacks-.8)<1e-8&&!b.grassStacks)
  assert.deepEqual([c.ward,...pools(c)],[4,null,0,0])
  const d=spawn('scout',1,1)
  g.hit(d,heroes.ember)
  assert.deepEqual([g.reactionCount,g.melts,...pools(d)],[2,1,'grass',.5,0])
})
test('每只怪物自带火水雷冰草五个 2.5 秒附着计时器，冷却内不挂同元素但不影响异元素反应',()=>{
  // 1) 火元素在第 1 秒挂上，2.5 秒内即使被其他元素清底也不能再挂火，且不刷新计时器
  const a=target()
  resolve(a,hit('fire',1),1)
  assert.deepEqual(pools(a),['fire',1,0])
  assert.equal(a.auraUntil.fire,3.5)
  resolve(a,hit('fire',1),1.5)
  assert.deepEqual(pools(a),['fire',1,0])
  assert.equal(a.auraUntil.fire,3.5)
  // 用 0.5 水反应刚好清掉 1 火底（1 水耗 2 火），再立刻挂火仍被 2.5s 计时器拦截
  assert.equal(resolve(a,hit('water',.5),2).reaction.name,'蒸发')
  assert.deepEqual(pools(a),[null,0,0])
  resolve(a,hit('fire',1),3.49)
  assert.deepEqual(pools(a),[null,0,0])
  // 满 2.5 秒（t = 3.5）后允许重新挂火并开启新一轮计时器
  resolve(a,hit('fire',1),3.5)
  assert.deepEqual(pools(a),['fire',1,0])
  assert.equal(a.auraUntil.fire,6)
  // 2) 反应溢出不能绕过冷却重挂同元素（先挂火，0.5s 后水蒸发清底并溢出挂水；随后过量火再次蒸发但冷却内不挂火）
  const b=target()
  resolve(b,hit('fire',1),0)
  resolve(b,hit('water',1),0.5)
  assert.deepEqual(pools(b),['water',.5,0])
  assert.equal(b.auraUntil.water,3)
  assert.equal(resolve(b,hit('fire',2),1).reaction.name,'蒸发')
  assert.deepEqual(pools(b),[null,0,0])
  // 3) 五个元素计时器各自独立（含冰草共存）
  const c=target()
  resolve(c,hit('ice',1),0)
  resolve(c,hit('grass',1),0.1)
  assert.deepEqual(pools(c),['ice',1,1])
  assert.equal(c.auraUntil.ice,2.5)
  assert.equal(c.auraUntil.grass,2.6)
  resolve(c,hit('ice',1),1)
  resolve(c,hit('grass',1),1)
  assert.deepEqual(pools(c),['ice',1,1])
  // 4) 雷元素独立计时且不阻挡其他元素
  const d=target()
  resolve(d,hit('electro',1),0)
  assert.equal(d.auraUntil.electro,2.5)
  assert.equal(resolve(d,hit('water',1),0.2).reaction.name,'感电')
  assert.deepEqual(pools(d),[null,0,0])
  resolve(d,hit('electro',1),2.4)
  assert.deepEqual(pools(d),[null,0,0])
  resolve(d,hit('electro',1),2.5)
  assert.deepEqual(pools(d),['electro',1,0])
  // 5) 预留 ignoreAuraCooldown 特殊豁免标记
  resolve(d,Object.assign(hit('electro',1),{ignoreAuraCooldown:true}),2.6)
  assert.deepEqual(pools(d),['electro',2,0])
  // 6) Game.spawn 初始化完整五元素计时器
  const g=new Game(undefined,()=>.5,levels[0])
  const spawned=g.spawn(0,'scout')
  assert.deepEqual(Object.keys(spawned.auraUntil).sort(),['electro','fire','grass','ice','water'])
})
test('草元素相关反应超量消耗后，后手元素不残留且不进入附着冷却',()=>{
  for(const [element,name] of [['fire','燃烧'],['water','绽放'],['electro','激化']]){
    // 1) 草底不足（0.5）被火/水/雷（1）超量消耗：清空且后手不残留、不触发冷却
    const onGrass=target()
    resolve(onGrass,hit('grass',.5),0)
    const r1=resolve(onGrass,hit(element,1),0)
    assert.equal(r1.reaction.name,name)
    assert.deepEqual(pools(onGrass),[null,0,0])
    assert.equal(onGrass.auraUntil[element],-Infinity)
    resolve(onGrass,hit(element,1),0)
    assert.deepEqual(pools(onGrass),[element,1,0])
    // 2) 火/水/雷底不足（0.5）被草（1）超量消耗：清空且草不残留、不触发冷却
    const onOther=target()
    resolve(onOther,hit(element,.5),0)
    const r2=resolve(onOther,hit('grass',1),0)
    assert.equal(r2.reaction.name,name)
    assert.deepEqual(pools(onOther),[null,0,0])
    assert.equal(onOther.auraUntil.grass,-Infinity)
    resolve(onOther,hit('grass',1),0)
    assert.deepEqual(pools(onOther),['grass',1,0])
    // 3) 底元素充足（2）被后手（1）消耗时，正常保留剩余 1 单位底元素（双向）
    const g2=target()
    resolve(g2,hit('grass',2),0)
    assert.equal(resolve(g2,hit(element,1),0).reaction.name,name)
    assert.deepEqual(pools(g2),['grass',1,0])
    const o2=target()
    resolve(o2,hit(element,2),0)
    assert.equal(resolve(o2,hit('grass',1),0).reaction.name,name)
    assert.deepEqual(pools(o2),[element,1,0])
  }
})
test('冻结首次 3 秒，同一单位重复触发每次减 0.5 秒至 0.5 秒，且不同单位独立计数',()=>{
  const a=target()
  let now=0
  for(const expected of [3,2.5,2,1.5,1,.5,.5]){
    resolve(a,Object.assign(hit('water',1),{ignoreAuraCooldown:true}),now)
    const r=resolve(a,Object.assign(hit('ice',1),{ignoreAuraCooldown:true}),now)
    assert.equal(r.reaction.name,'冻结')
    assert.equal(a.frozenUntil,now+expected)
    now+=expected+.1
  }
  // 不同单位独立计数，首次冻结仍为 3 秒
  const b=target()
  resolve(b,Object.assign(hit('water',1),{ignoreAuraCooldown:true}),10)
  assert.equal(resolve(b,Object.assign(hit('ice',1),{ignoreAuraCooldown:true}),10).reaction.name,'冻结')
  assert.equal(b.frozenUntil,13)
  // 冻结未结束时再次触发不缩短现有截止时间，但累计冻结次数
  resolve(b,Object.assign(hit('water',1),{ignoreAuraCooldown:true}),10.1)
  assert.equal(resolve(b,Object.assign(hit('ice',1),{ignoreAuraCooldown:true}),10.1).reaction.name,'冻结')
  assert.equal(b.frozenUntil,13)
  assert.equal(b.freezeCount,2)
  resolve(b,Object.assign(hit('water',1),{ignoreAuraCooldown:true}),13.1)
  resolve(b,Object.assign(hit('ice',1),{ignoreAuraCooldown:true}),13.1)
  assert.equal(b.frozenUntil,15.1)
})
