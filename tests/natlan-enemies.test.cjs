const {test}=require('node:test')
const assert=require('node:assert/strict')
const {Game,resolve}=require('../engine')
const {levels,enemies,heroes}=require('../rules')
const level=levels.find(l=>l.code==='6-3')
const ids=Object.keys(enemies).filter(k=>enemies[k].natlan)
function setup(){
  const events=[]
  const g=new Game((type,m,data)=>events.push({type,m,data}),()=>.5,{...level,firstWaveDelay:999})
  g.chooseTeam(level.recommended)
  g.start()
  g.events=events
  return g
}
function hero(g,col=3,row=2){
  g.add('gold',row,col)
  return g.at(row,col)
}
const spawn=(g,k,x=4.5,row=2)=>Object.assign(g.spawn(row,k),{x,speed:0})
function tick(g,n=1){for(let i=0;i<n;i++)g.tick(1/60)}
function cast(g,m){
  tick(g)
  assert.ok(m.cast,m.kind)
  const frames=Math.round(60*enemies[m.kind].cast)
  tick(g,frames-1)
  assert.ok(m.cast)
  tick(g)
  assert.equal(m.cast,null)
}
test('纳塔首登、重装间隔与收官波五路元素顺序',()=>{
  const stages=levels.filter(l=>l.region==='natlan')
  assert.equal(ids.length,19)
  assert.deepEqual(new Set(stages.flatMap(l=>l.waves.flat().map(s=>s[2]))),new Set(ids))
  for(const k of ids)assert.equal(level.pacing.heavy.includes(k),enemies[k].hp+enemies[k].armor>=400)
  assert.ok(levels.filter(l=>l.chapter<5).every(l=>l.waves.flat().every(s=>!ids.includes(s[2]))))
  for(const k of ['abyssPlant','abyssLeaf']){
    assert.equal(stages.find(l=>l.waves.flat().some(s=>s[2]===k)).code,'6-3')
    assert.ok(stages.slice(0,2).every(l=>l.waves.flat().every(s=>s[2]!==k)))
    assert.ok(stages.slice(2).every(l=>l.waves.flat().some(s=>s[2]===k)))
  }
  const spirits=stages.at(-1).waves.at(-1).slice(5,10)
  assert.deepEqual(spirits.map(s=>s[1]),[0,1,2,3,4])
  assert.deepEqual(spirits.map(s=>enemies[s[2]].immuneElement),['fire','water','geo','electro','ice'])
})
test('五种大灵分别免疫同元素直伤、零附着、间接伤害及附着，不妨碍其他元素',()=>{
  for(const k of ids.filter(k=>enemies[k].immuneElement)){
    const g=setup(),m=spawn(g,k),element=enemies[k].immuneElement
    const other=element==='water'?'fire':'water'
    g.hit(m,{element:other,damage:20,amount:1})
    const state=structuredClone(m)
    for(const hit of [{amount:1},{amount:0},{amount:2,indirect:true}]){
      g.hit(m,{element,damage:500,...hit})
      assert.deepEqual(m,state)
      assert.equal(g.events.at(-1).data.immune,true)
    }
    assert.equal(g.reactionCount,0)
    assert.equal(m.hp+m.armor,enemies[k].hp+enemies[k].armor-20)
    g.hit(m,{damage:2000})
    g.hit(m,{damage:2000})
    assert.equal(g.kills,1)
  }
  const g=setup(),m=spawn(g,'stoneSpirit')
  assert.ok(resolve(m,heroes.zhongli).immune)
  assert.deepEqual([m.hp,m.armor,m.stoneUntil],[420,260,undefined])
})
test('焚燃十字、雳震和暝视龙竖列、碎晶打者九格，共用锁格预警，含空格补位',()=>{
  for(const [kind,count,damage] of [['flameSpirit',5,95],['stormSpirit',3,85],['iktomisaur',3,55],['crystalStriker',9,130]]){
    const g=setup(),m=spawn(g,kind),u=hero(g)
    tick(g)
    assert.equal(m.cast.cells.length,count)
    g.units.splice(g.units.indexOf(u),1)
    const center=hero(g),above=hero(g,3,1),diag=hero(g,2,1),side=hero(g,2),far=hero(g,1)
    tick(g,Math.round(enemies[kind].cast*60))
    const hp=heroes.gold.hp
    assert.deepEqual([center.hp,above.hp,diag.hp,side.hp,far.hp,u.hp],
      [hp-damage,hp-damage,hp-(count===9?damage:0),hp-(count>3?damage:0),hp,hp])
  }
})
test('溯流按已损失生命选邻路同伴，不选自身、场外或远处，满血不溢出，死亡不转移',()=>{
  for(const mode of ['dead','live']){
    const g=setup(),m=spawn(g,'tideSpirit',7.1)
    m.hp=1
    const a=spawn(g,'scout',5.1,1),b=spawn(g,'scout',7.1),c=spawn(g,'scout',9.01),d=spawn(g,'scout',5.09)
    tick(g)
    assert.ok(!m.cast)
    a.hp-=100;b.hp-=70;c.hp-=110;d.hp-=120
    tick(g)
    assert.equal(m.cast.target,a)
    if(mode==='dead')g.hit(a,{damage:1000})
    tick(g,120)
    assert.equal(b.hp,enemies.scout.hp-70)
    assert.equal(a.dead||a.hp===enemies.scout.hp,true)
    assert.equal(g.events.filter(e=>e.type==='natlanStrike').length,mode==='dead'?0:1)
  }
})
test('凛冽封前排，控念和穿浪选射程内最远格，封攻到期解除',()=>{
  for(const [kind,range,harm,lock] of [['frostSpirit',3,70,3],['spiritGuide',4,40,2],['waveArcher',5,145,0]]){
    const g=setup(),m=spawn(g,kind,7.5),front=hero(g,6),far=hero(g,7-range),out=hero(g,6-range)
    const target=kind==='frostSpirit'?front:far
    cast(g,m)
    assert.equal(target.hp,heroes.gold.hp-harm)
    assert.equal(out.hp,heroes.gold.hp)
    assert.equal((target===front?far:front).hp,heroes.gold.hp)
    assert.ok(Math.abs((target.locks?.[0].until??g.time)-g.time-lock)<1e-8)
    tick(g,lock*60)
    assert.ok(!target.locks?.length)
  }
})
test('削羽、窟岩同路穿透，超出射程不锁定，受控暂停，冷却后只再施放一次',()=>{
  for(const kind of ['featherBlade','stoneSpirit']){
    const g=setup(),e=enemies[kind],m=spawn(g,kind,3.51+e.reach),rear=hero(g)
    tick(g)
    assert.ok(!m.cast)
    m.x=3.5+e.reach
    const front=hero(g,4),other=hero(g,4,3)
    tick(g)
    m.frozenUntil=g.time+1
    tick(g,59)
    assert.equal(m.cast.left,e.cast)
    tick(g,Math.round(e.cast*60))
    assert.equal(front.hp,heroes.gold.hp-e.power)
    assert.equal(front.hp,rear.hp)
    assert.equal(other.hp,heroes.gold.hp)
    tick(g,e.cd*60-1)
    assert.equal(m.casts,1)
    cast(g,m)
    tick(g,600)
    assert.equal(m.casts,2)
  }
})
test('破甲打断且溢出扣血，嵴锋龙破甲只加速一次，强制位移取消蓄力',()=>{
  for(const k of ids.filter(k=>enemies[k].armor)){
    const g=setup(),u=hero(g),m=spawn(g,k)
    m.speed=.1
    tick(g)
    g.hit(m,{damage:m.armor+6})
    g.hit(m,{damage:1})
    assert.equal(m.hp,enemies[k].hp-7)
    assert.equal(m.cast,null)
    assert.equal(g.events.filter(e=>e.type==='cancel').length,1)
    assert.ok(Math.abs(m.speed-(k==='tepetlisaur'?.16:.1))<1e-8)
    m.speed=0
    tick(g,600)
    if(enemies[k].needsArmor||enemies[k].uses===1)assert.equal(u.hp,heroes.gold.hp)
  }
  const g=setup(),m=spawn(g,'flameSpirit')
  hero(g);tick(g);g.knockback(m,1)
  assert.equal(m.cast,null)
})
test('斥候和突角龙冲刺被后来部署的首人截停，匿叶龙落在拦截者背后一格',()=>{
  for(const kind of ['galeScout','tatankasaur','yumkasaur']){
    const g=setup(),u=hero(g),m=spawn(g,kind,kind==='yumkasaur'?4.7:6)
    tick(g)
    const front=hero(g,4)
    tick(g,Math.round(enemies[kind].cast*60))
    assert.equal(u.hp,heroes.gold.hp)
    assert.equal(front.hp,heroes.gold.hp-(enemies[kind].power||0))
    assert.equal(m.x,kind==='yumkasaur'?2.5:5)
    assert.equal(m.walked,0)
    assert.equal(m.casts,1)
  }
})
test('摔跤客识别白曜盾，鳍游龙只在低于半血时翻倍',()=>{
  const g=setup(),u=hero(g)
  g.add('citlali',2,0)
  g.at(2,0).next=0
  cast(g,spawn(g,'brawlWarrior'))
  assert.equal(u.opal,80)
  for(const diff of [0,1]){
    const g=setup(),u=hero(g),hp=u.hp=heroes.gold.hp/2-diff
    cast(g,spawn(g,'koholasaur'))
    assert.equal(u.hp,Math.max(0,hp-(diff?170:85)))
  }
})
test('绒翼龙与暝视龙入场后才可索敌，飞越地面防线，仅对空攻击命中',()=>{
  for(const k of ['qucusaur','iktomisaur']){
    const g=setup(),u=hero(g,8),m=spawn(g,k,9.01)
    tick(g);g.hit(m,heroes.ember)
    assert.ok(!m.cast)
    assert.equal(m.hp,enemies[k].hp)
    m.x=9
    g.hit(m,heroes.kinich)
    assert.equal(m.hp,enemies[k].hp)
    g.hit(m,heroes.ember)
    assert.equal(m.hp,enemies[k].hp-heroes.ember.damage)
    cast(g,m)
    assert.equal(u.hp,heroes.gold.hp-enemies[k].power)
    m.speed=.25
    tick(g,180)
    assert.ok(m.x<u.x&&!m.biting)
  }
})

test('第二波末尾成对出发，先后入场各开一次盾，破盾当击不溢出',()=>{
  const g=setup(),wave=level.waves[1]
  g.wave=1
  g.beginWave()
  g.spawned=wave.length-2
  const hp=g.waveHealth
  g.spawnNext(wave)
  const [front,rear]=g.mobs
  assert.deepEqual(g.mobs.map(m=>[m.kind,m.row,m.x,m.ward]),[
    ['abyssPlant',2,9.5,0],['abyssLeaf',2,10.5,0]])
  assert.equal(g.spawned,wave.length)
  assert.equal(g.waveHealth-hp,2400)
  g.hit(rear,{damage:9999})
  tick(g,180)
  assert.deepEqual([front.ward,rear.ward,rear.hp],[40,0,1200])
  tick(g,360)
  assert.deepEqual([front.ward,rear.ward],[40,40])
  g.hit(front,{damage:9999})
  g.hit(front,{damage:0,element:'water',amount:1})
  assert.equal(front.ward,40)
  g.hit(front,heroes.zhongli)
  assert.equal(front.ward,39)
  g.hit(front,{damage:99,element:'water',amount:3})
  assert.equal(front.ward,38)
  for(let i=0;i<13;i++)g.hit(front,heroes.mualani)
  assert.deepEqual([front.ward,front.hp,rear.ward],[0,1200,40])
  front.x=9.1
  tick(g,60)
  assert.equal(g.events.filter(e=>e.type==='wardUp').length,2)
  g.hit(front,heroes.mualani)
  assert.equal(g.kills,1)
  assert.equal(rear.ward,40)
})
test('扩散和超载波及深渊盾均不扣点，恰斯卡六发逐击削盾',()=>{
  const g=setup(),m=g.spawn(2,'abyssLeaf')
  g.advanceEnemy(m,3)
  Object.assign(m,{x:6,speed:0})
  for(const element of ['wind','electro']){
    const other=spawn(g,'brute',6.5)
    g.hit(other,{element:'fire',damage:1,amount:1})
    g.hit(other,{element,damage:1,amount:1})
    assert.equal(m.ward,40)
    other.dead=true
  }
  assert.equal(g.reactionCount,2)
  g.add('chasca',2,1)
  tick(g,320)
  assert.deepEqual([m.ward,m.hp],[22,1200])
  for(let i=0;i<22;i++)g.hit(m,{damage:30,element:'fire',amount:0})
  assert.deepEqual([m.ward,m.hp],[0,1200])
  g.hit(m,{damage:30,element:'fire',amount:1})
  g.hit(m,{damage:30,element:'water',amount:1})
  assert.equal(g.reactionCount,3)
  assert.ok(m.hp<1140)
})
