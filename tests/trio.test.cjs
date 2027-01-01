const test=require('node:test')
const assert=require('node:assert/strict')
const {Game}=require('../engine')
const {trial,levels,heroes,unitRegion,unlockCondition}=require('../rules')
const advance=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)}
const dummy=(g,row,x)=>Object.assign(g.spawn(row,'scout'),{x,speed:0})
function setup(id){
  const g=new Game(()=>{},()=>.5,{...trial,firstWaveDelay:1000})
  assert.equal(g.place(id,2,2),undefined)
  g.start()
  return g
}

test('测试关独立于主线，地区、费用、部署冷却与重开',()=>{
  assert.deepEqual(trial.roster.map(unitRegion),['mond','fontaine','inazuma'])
  for(const id of trial.roster){
    const [code,partner]={bennett:['1-5','klee'],kazuha:['3-5','yae'],escoffier:['5-3','furina']}[id]
    const index=levels.findIndex(l=>l.code===code)
    assert.deepEqual(levels[index-1].rewards,[partner,id])
    assert.equal(unlockCondition(id),'从 '+code+' 起可用')
    levels.forEach((l,i)=>assert.equal(l.roster.includes(id),i>=index,l.code))
    const g=setup(id)
    assert.equal(g.money,trial.budget-heroes[id].price)
    if(id!=='kazuha'){
      assert.equal(g.place(id,1,2),undefined)
      g.place('remove',1,2)
    }
    assert.match(g.available(id),/冷却/)
    assert.equal(g.cool[id],id==='escoffier'?8:30)
    assert.equal(setup(id).units.length,1)
  }
})

test('班尼特不攻击，第20秒只给前后邻格增伤，重叠不叠加，4/8/12秒治疗',()=>{
  const g=setup('bennett')
  for(const [id,row,col] of [['escoffier',2,1],['escoffier',2,3],['bennett',2,4],['escoffier',1,2],['escoffier',2,0]]){
    assert.equal(g.place(id,row,col),undefined)
    g.cool[id]=0
  }
  const [b,left,right,b2,other,far]=g.units
  for(const u of g.units)u.hp=100
  advance(g,1199)
  assert.ok(g.units.every(u=>!u.approvedUntil))
  advance(g,1)
  assert.deepEqual(g.units.filter(u=>u.approvedUntil),[left,right])
  const m=dummy(g,2,4.49)
  far.next=100
  advance(g,22)
  assert.equal(m.hp,270-48*2)
  m.dead=true
  advance(g,217)
  assert.deepEqual(g.units.map(u=>u.hp),[100,100,100,100,100,100])
  advance(g,1)
  assert.deepEqual(g.units.map(u=>u.hp),[150,150,150,150,100,100])
  advance(g,240)
  assert.equal(right.hp,200)
  advance(g,240)
  assert.deepEqual(g.units.map(u=>u.hp),[250,250,250,250,100,100])
  const next=dummy(g,2,4.49)
  advance(g,22)
  assert.equal(next.hp,270-40*2)
  next.dead=true
  advance(g,458)
  assert.ok(Math.abs(left.approvedUntil-52)<1e-6)
  assert.equal(b.hp,250)
  assert.equal(b2.hp,250)
  assert.equal(other.hp,far.hp)
})

test('班尼特单独守场没有普攻，治疗不溢出',()=>{
  const g=setup('bennett'),m=dummy(g,2,4)
  g.units[0].hp=749
  advance(g,1920)
  assert.equal(m.hp,270)
  assert.equal(g.units[0].hp,750)
})

test('爱可菲碎冰仅命中同路已入场敌人，中心不重复命中',()=>{
  const g=setup('escoffier')
  const mobs=[[2,8],[2,8.85],[2,8.86],[3,8],[2,9.01]].map(([r,x])=>dummy(g,r,x))
  advance(g,72)
  assert.deepEqual(mobs.map(m=>m.hp),[230,250,270,270,270])
  assert.deepEqual(mobs.slice(0,2).map(m=>[m.aura,m.stacks]),[['ice',.5],['ice',.5]])
})

test('万叶0.7秒起跳，3×3 含边界，护甲与元素盾阻挡牵引但两段照常命中',()=>{
  const g=setup('kazuha')
  const a=dummy(g,1,1),b=dummy(g,3,4),miss=dummy(g,3,4.01),far=dummy(g,4,2)
  const guard=Object.assign(g.spawn(3,'guard'),{x:3.8,speed:0})
  const ward=Object.assign(g.spawn(1,'hammer'),{x:3.7,ward:1,speed:0})
  advance(g,41)
  assert.equal(a.hp,270)
  assert.equal(g.units.length,1)
  advance(g,1)
  assert.equal(g.units.length,0)
  for(const m of [a,b])assert.deepEqual([m.x,m.row,m.hp],[2.5,2,230])
  assert.deepEqual([guard.row,guard.armor,ward.row,ward.ward,ward.hp],[3,330,1,0,270])
  const entrant=dummy(g,1,3.1)
  advance(g,38)
  assert.equal(a.hp,230)
  advance(g,1)
  assert.deepEqual([a.hp,b.hp,guard.armor,ward.hp,entrant.hp,miss.hp,far.hp],[190,190,290,230,230,270,270])
  assert.equal(g.delayed.length,0)
})

test('万叶在扩散前锁定染色，落地不附着，空场也释放，未染色为风',()=>{
  for(const element of ['wind','ice','water','fire','electro']){
    const g=setup('kazuha'),hits=[],hit=g.hit.bind(g)
    g.hit=(m,h,...rest)=>{
      if(!h.indirect)hits.push([h.element,h.amount,h.damage])
      return hit(m,h,...rest)
    }
    if(element!=='wind')Object.assign(dummy(g,2,3.5),{aura:element,stacks:1})
    advance(g,42)
    if(element!=='wind')assert.deepEqual(hits,[['wind',2,40]])
    const fresh=dummy(g,1,3)
    advance(g,39)
    assert.deepEqual(hits.at(-1),[element,0,40])
    assert.equal(fresh.hp,230)
    assert.ok(!fresh.aura)
  }
})

test('万叶起跳前撤回会取消技能，起跳击杀最后一敌后仍完成落地',()=>{
  const g=setup('kazuha')
  advance(g,41)
  g.place('remove',2,2)
  const m=dummy(g,2,3.5)
  advance(g,60)
  assert.equal(m.hp,270)
  const last=setup('kazuha')
  last.wave=trial.waves.length
  last.spawned=trial.waves.at(-1).length
  dummy(last,1,3.5).hp=100
  advance(last,42)
  assert.equal(last.state,'running')
  advance(last,39)
  assert.equal(last.state,'won')
})

test('目标消失取消起手，撤回后没有残留伤害',()=>{
  const g=setup('escoffier'),m=dummy(g,2,4)
  advance(g,60)
  assert.ok(g.units[0].charge!=null)
  m.row=0
  advance(g,12)
  assert.equal(g.units[0].charge,null)
  m.row=2
  advance(g,10)
  g.place('remove',2,2)
  advance(g,60)
  assert.equal(m.hp,270)
})

test('三波共十一敌，五种速度下按费用部署，三人配合全歼',()=>{
  assert.deepEqual(trial.waves.map(w=>w.length),[3,3,5])
  for(const rate of [0,.25,.5,.75,.99]){
    const g=new Game(()=>{},()=>rate,trial)
    for(const [row,col] of [[2,1],[2,3],[1,1],[3,1]])assert.equal(g.place('escoffier',row,col),undefined)
    assert.equal(g.place('bennett',2,2),undefined)
    g.start()
    for(let i=0;i<12000&&g.state==='running';i++){
      g.tick(1/60)
      for(const c of [4,5,6])if(!g.at(2,c))g.place('escoffier',2,c)
      const m=g.mobs.find(m=>!m.armor&&m.x<8&&m.row!==2)
      if(m)g.place('kazuha',2,Math.floor(m.x))
    }
    assert.deepEqual([g.state,g.lives,g.kills],['won',3,11])
    assert.ok(g.reactionCount>0)
  }
})
