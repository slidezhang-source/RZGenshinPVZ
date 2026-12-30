const {test}=require('node:test')
const assert=require('node:assert/strict')
const {heroes,guardians,enemies,levels}=require('../rules')
const {Game}=require('../engine')
const ft=require('../fontainebattle')

const testLevel=levels.find(l=>l.code==='5-9')
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)}
const mob=(g,x=4,row=2,kind='scout')=>Object.assign(g.spawn(row,kind),{x,speed:0,hp:5000})
const near=(a,b,eps=1e-4)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`)

function makeGame(team,guard='clorinde',rng=()=>.01){
  const g=new Game(()=>{},rng,{...testLevel,budget:9999,firstWaveDelay:999})
  const full=[...new Set([...team,...g.pool])].slice(0,g.stage.teamSize)
  assert.equal(g.chooseTeam(full,guard),undefined)
  g.start()
  return g
}

test('5-9 累计开放全部 9 名枫丹角色，生命值符合最新调整',()=>{
  assert.ok(testLevel,'missing 5-9')
  assert.equal(testLevel.region,'fontaine')
  assert.deepEqual(levels.filter(l=>l.region==='fontaine').map(l=>l.unlock),['charlotte','lyney','furina','navia','chevreuse','arlecchino','clorinde','sigewinne','neuvillette'])
  for(const id of ['lyney','sigewinne','chevreuse','furina','charlotte'])assert.equal(heroes[id].hp,300,id)
  for(const id of ['arlecchino','neuvillette'])assert.equal(heroes[id].hp,750,id)
  assert.equal(heroes.navia.hp,1200)
  assert.ok(guardians.clorinde)
  assert.equal(guardians.clorinde.uses,Infinity)
})

test('林尼：4.5 秒周期，每次扣 25% 生命（最低 50%），按已损生命百分比增伤',()=>{
  const g=makeGame(['lyney'])
  g.place('lyney',2,1)
  const u=g.at(2,1)
  const m=mob(g,3,2)
  const startHp=m.hp
  tick(g,270) // 4.5s -> first shot fires!
  assert.equal(u.hp,225) // 300 - 75
  tick(g,30) // arrow hits
  near(startHp-m.hp,75) // 60 * (1 + 0.25) = 75
  assert.equal(m.aura,'fire')
  near(m.stacks,.5,.08)
  const after1=m.hp
  tick(g,270) // 9.0s -> second shot
  assert.equal(u.hp,150) // 225 - 75 (50% floor)
  tick(g,30)
  near(after1-m.hp,90) // 60 * (1 + 0.50) = 90
  tick(g,270) // third shot, HP stays floored at 150
  assert.equal(u.hp,150)
  // Emit check for cosmetic magic trick + smoke test all 3 variants
  const tricks=[]
  const g2=new Game((type)=>tricks.push(type),()=>.5,levels.find(l=>l.code==='5-9'))
  g2.chooseTeam(['lyney',...g2.pool.filter(id=>id!=='lyney')].slice(0,g2.stage.teamSize))
  g2.start();g2.place('lyney',2,1)
  Object.assign(g2.spawn(2,'scout'),{x:3,speed:0,hp:500})
  for(let i=0;i<300;i++)g2.tick(1/60)
  assert.ok(tricks.includes('lyneyTrick'),'Lyney arrow hit emits cosmetic lyneyTrick')
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{}
  let drawOps=0
  const env={
    ctx:{save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,beginPath:noop,closePath:noop,roundRect:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,fill(){drawOps++},stroke(){drawOps++},fillText(){drawOps++},fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',globalAlpha:1},
    tau:Math.PI*2,clamp:v=>Math.max(0,Math.min(1,v)),ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    glow:noop,oval:noop,arc:noop,polygon(){drawOps++},stroke(){drawOps++},diamond(){drawOps++},star(){drawOps++}
  }
  const fxSrc=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const code=fxSrc.slice(fxSrc.indexOf('function lyneyMagicTrick('),fxSrc.indexOf('function sumeruEffects('))
  const {lyneyMagicTrick}=vm.runInNewContext(code+'\n({lyneyMagicTrick})',env)
  for(const variant of [0,1,2]){
    drawOps=0
    for(const t of [.05,.3,.75])lyneyMagicTrick(t,variant)
    assert.ok(drawOps>15,`Lyney variant ${variant} renders magic trick VFX`)
  }
})

test('夏洛蒂：0.6 秒后 3×3 挂冰 2、回血 200（跳过阿蕾奇诺），随后退场',()=>{
  assert.equal(heroes.charlotte.price,50)
  const g=makeGame(['charlotte','navia','arlecchino'])
  g.place('navia',1,2)
  g.place('arlecchino',2,3)
  g.place('charlotte',2,2)
  g.at(1,2).hp=500
  g.at(2,3).hp=400
  const m1=mob(g,3.2,2), m2=mob(g,3.5,3,'sporeLeaf'), far=mob(g,6,2)
  const hp1=m1.hp,hp2=m2.hp
  tick(g,37)
  assert.equal(g.at(2,2),undefined) // consumed
  assert.equal(hp1-m1.hp,40)
  assert.equal(hp2-m2.hp,40) // hits flying too
  assert.equal(m1.aura,'ice')
  near(m1.stacks,2,.05)
  assert.equal(far.hp,5000)
  assert.equal(g.at(1,2).hp,700) // healed +200
  assert.equal(g.at(2,3).hp,400) // Arlecchino NOT healed
})

test('希格雯：4 跳 5/5/5/20（首末挂水 0.5、末跳 1×1），每跳疗 20，结束产 2 枚源水之滴',()=>{
  const g=makeGame(['sigewinne','navia','arlecchino'])
  g.place('sigewinne',2,1)
  g.place('navia',1,1)
  g.place('arlecchino',2,0)
  g.at(1,1).hp=800
  g.at(2,0).hp=200 // must be skipped!
  const a=mob(g,4,2), b=mob(g,4.3,2)
  const startA=a.hp,startB=b.hp
  tick(g,73) // 1.2s launch
  assert.equal(g.bubbles.length,1)
  tick(g,120) // travel + 4 bounces
  const totalDmg=(startA-a.hp)+(startB-b.hp)
  // Step 0:5, Step 1:5, Step 2:5, Step 3 (1x1 hits both a & b): 20+20=40 => total 55
  near(totalDmg,55)
  assert.equal(g.at(1,1).hp,880) // 4 * 20 = 80 healed
  assert.equal(g.at(2,0).hp,200) // skipped
  assert.equal(g.droplets.length,2)
})

test('夏沃蕾：4.5 秒 40 火伤，任意超载开启 5 秒 3×3 火雷 +30% 光环且不叠加',()=>{
  const g=makeGame(['chevreuse','lyney'])
  g.place('chevreuse',2,2)
  g.place('chevreuse',2,1) // second Chevreuse must NOT stack
  g.place('lyney',2,3)
  const m=mob(g,5,2)
  const far=mob(g,7,0)
  // Trigger overload far away
  g.hit(far,{element:'electro',amount:1,damage:0})
  g.hit(far,{element:'fire',amount:1,damage:0})
  const chev=g.at(2,2), lyn=g.at(2,3)
  near(ft.buffScale(g,lyn,'fire'),1.3)
  near(ft.buffScale(g,lyn,'electro'),1.3)
  near(ft.buffScale(g,lyn,'water'),1.0) // non fire/electro unaffected
  tick(g,310) // >5s expires
  near(ft.buffScale(g,lyn,'fire'),1.0)
  assert.ok(chev.overloadUntil<=g.time)
})

test('娜维娅：每损 300 血与牺牲各触发 1×1 80 岩伤双倍破甲（主动移除不触发）',()=>{
  assert.equal(heroes.navia.lossStep,300)
  const g=makeGame(['navia'])
  g.place('navia',2,2)
  const u=g.at(2,2)
  const m=mob(g,3.2,2,'guard')
  m.armor=1000
  const startArmor=m.armor
  g.damageHero(u,299)
  assert.equal(m.armor,startArmor) // not yet
  g.damageHero(u,1) // total 300 -> salvo 1! 80*2 = 160 armor dmg
  assert.equal(m.armor,startArmor-160)
  g.damageHero(u,300) // total 600 -> salvo 2!
  assert.equal(m.armor,startArmor-320)
  g.damageHero(u,300) // total 900 -> salvo 3!
  assert.equal(m.armor,startArmor-480)
  g.damageHero(u,300) // dies -> salvo 4 on death!
  assert.equal(m.armor,startArmor-640)
  // Test manual remove does NOT trigger salvo
  g.place('navia',1,2)
  const m2=mob(g,3.2,1,'guard')
  g.place('remove',1,2)
  assert.equal(m2.armor,370)
})

test('芙宁娜：3×3 友方任意生命变动（受击/自扣/治疗）每 2% 叠 1 气氛值，满 100 放万众狂欢 +75% 10s',()=>{
  let r=0
  const g=makeGame(['furina','navia','lyney','charlotte','noelle','neuvillette'],null,()=>(r++%3)/3)
  g.place('furina',2,2)
  g.place('navia',2,3) // inside 3x3 (hp=1200)
  g.place('noelle',1,2) // inside 3x3 (shield=1200)
  g.place('lyney',2,1) // inside 3x3 (hp=300)
  g.place('neuvillette',3,2) // inside 3x3 (hp=750)
  g.cool.navia=0
  g.place('navia',0,6) // OUTSIDE 3x3
  const f=g.at(2,2), nav=g.at(2,3), noe=g.at(1,2), farNav=g.at(0,6)
  // 1) Shield-absorbed damage on Noelle must NOT grant fanfare
  g.damageHero(noe,300)
  near(f.fanfare,0)
  // 2) Enemy damage outside 3x3 must NOT grant fanfare
  g.damageHero(farNav,240)
  near(f.fanfare,0)
  // 3) Actual HP loss inside 3x3: Navia loses 240/1200 = 20% => +10 fanfare
  g.damageHero(nav,240)
  near(f.fanfare,10)
  // 4) Heal + droplet heal via clean board
  const g2=makeGame(['furina','navia','lyney','charlotte','neuvillette'],null,()=>0)
  g2.place('furina',2,2)
  g2.place('navia',2,3)
  g2.place('lyney',2,1)
  g2.place('neuvillette',3,2)
  g2.at(2,3).hp=1000 // down 200 (1/6 of 1200)
  g2.at(3,2).hp=300
  const f2=g2.at(2,2)
  // Charlotte 3x3 heals Navia (+200 => 8.333) & Neuvillette (+200 => 13.333)
  g2.place('charlotte',3,3)
  tick(g2,37)
  near(f2.fanfare,(200/1200)/.02+(200/750)/.02,1e-2)
  // Neuvillette droplet heal (+150/750 = 20% => +10)
  const beforeDrop=f2.fanfare
  ft.spawnDroplet(g2,4,2)
  mob(g2,5,2) // inside Neuvillette 5x5, out of Navia melee bite range
  tick(g2,2)
  near(f2.fanfare-beforeDrop,10,1e-2)
  // Trigger Revelry 0.6s after fanfare hits 100 (even while salon companion is still active!)
  mob(g,5,2)
  tick(g,75) // 1.2s -> first summon
  assert.equal(g.salons.length,1)
  const salonBefore=g.salons[0]
  // Salon attack drains Furina (300) + Navia (1200) + Noelle (1200) + Lyney (300) + Neuvillette (750) = 5 allies * 2% = +5 fanfare (no double count!)
  const beforeSalon=f.fanfare
  g.salons[0].nextAtk=g.time
  tick(g,1)
  near(f.fanfare-beforeSalon,5,1e-3)
  // Fill fanfare to 100 via real damage -> schedules revelry for 0.6s later
  f.fanfare=95
  f.revelryAt=null
  g.damageHero(nav,120) // 120/1200 = 10% => +5 fanfare -> 100!
  near(f.fanfare,100)
  assert.ok(f.revelryAt!=null)
  tick(g,30) // 0.5s: not yet triggered
  assert.ok(f.revelryUntil<=g.time)
  assert.equal(f.fanfare,100)
  tick(g,8) // >0.6s: triggers immediately while salon stays active and gets +75% buff!
  assert.equal(f.fanfare,0)
  assert.ok(f.revelryUntil>g.time+9.8)
  assert.equal(g.salons[0],salonBefore)
  near(ft.buffScale(g,g.at(2,3),'water'),1.75)
  near(ft.buffScale(g,g.at(2,3),'fire'),1.75)
  near(ft.healScale(g,g.at(2,3)),1.3)
  near(ft.healScale(g,g.at(0,6)),1.0)
})

test('芙宁娜：250 原石 / 8s 冷却，原格再部署切换黑白形态，众水的歌者每 2 秒治疗最低 3 名友方 20（狂欢 +30%）',()=>{
  assert.equal(heroes.furina.price,250)
  assert.equal(heroes.furina.cooldown,8)
  const g=makeGame(['furina','navia','noelle','lyney','charlotte','arlecchino'],null,()=>0)
  g.place('furina',2,2)
  const f=g.at(2,2)
  assert.equal(f.form,'ousia')
  g.place('navia',2,3) // inside 3x3
  g.place('noelle',1,2) // inside 3x3
  g.place('lyney',0,6) // outside 3x3
  g.place('arlecchino',2,1) // must NEVER be healed
  mob(g,5,2)
  tick(g,75) // 1.2s -> Ousia summons first salon member
  assert.equal(g.salons.length,1)
  tick(g,410) // >8s cooldown ready
  assert.equal(g.place('furina',0,0),'芙宁娜只能在原格切换形态')
  f.fanfare=40
  assert.equal(g.place('furina',2,2),undefined)
  assert.equal(f.form,'pneuma')
  assert.equal(f.fanfare,40)
  assert.equal(g.salons.length,0)
  assert.equal(g.singers.length,1)
  // Injure 4 allies (plus Arlecchino at lowest HP to ensure she is skipped)
  g.at(2,1).hp=10 // Arlecchino (skipped!)
  g.at(2,3).hp=220 // Navia (2nd lowest eligible)
  g.at(1,2).hp=250 // Noelle (3rd lowest eligible)
  g.at(0,6).hp=200 // Lyney (1st lowest eligible, outside 3x3)
  f.hp=290 // Furina (4th lowest, not healed when 3 lower exist)
  tick(g,120) // 2.0s -> singer heals Navia, Noelle, Lyney by 20 each
  near(g.at(2,1).hp,10)
  near(g.at(2,3).hp,240)
  near(g.at(1,2).hp,270)
  near(g.at(0,6).hp,220)
  near(f.hp,290)
  // Revelry grants +30% incoming healing to 3x3 allies (singer heals 26 inside, 20 outside; Charlotte heals 260 inside)
  f.revelryUntil=g.time+10
  tick(g,120) // 2.0s -> singer heals Navia +26, Noelle +26, Lyney +20
  near(g.at(2,3).hp,266)
  near(g.at(1,2).hp,296)
  near(g.at(0,6).hp,240)
  // Charlotte 3x3 heal boosted by +30% (200 * 1.3 = 260) on Navia
  g.place('charlotte',3,3)
  tick(g,37)
  near(g.at(2,3).hp,526)
  // Toggle back to Ousia after cooldown
  g.cool.furina=g.time
  assert.equal(g.place('furina',2,2),undefined)
  assert.equal(f.form,'ousia')
  assert.equal(g.singers.length,0)
})

test('孤心沙龙：召唤后立刻冷却 4 秒，三名不同成员各自攻击，满 12 秒同帧轮换',()=>{
  const g=makeGame(['furina'],null,()=>0)
  g.place('furina',0,1)
  const owner=g.at(0,1)
  mob(g,6)
  tick(g,71)
  assert.equal(g.salons.length,0)
  for(let i=0;i<3;i++){
    if(i)tick(g,239)
    assert.equal(g.salons.length,i)
    tick(g,1)
    assert.equal(g.salons.length,i+1)
    near(owner.next,g.time+4)
    near(g.salons[i].expires,g.time+12)
  }
  const [sea,usher,crab]=g.salons
  assert.deepEqual(g.salons.map(s=>s.def.id),['chevalmarin','usher','crabaletta'])
  assert.deepEqual(g.salons.map(s=>s.hits),[8,2,0])
  for(const a of g.salons)for(const b of g.salons)if(a!==b)assert.ok(Math.abs(a.x-b.x)>.65)
  tick(g,239)
  assert.equal(g.salons[0],sea)
  tick(g,1)
  assert.equal(sea.hits,11)
  assert.equal(g.salons.length,3)
  assert.equal(g.salons[0],usher)
  assert.equal(g.salons[1],crab)
  const replacement=g.salons[2]
  assert.notEqual(replacement.id,sea.id)
  assert.equal(replacement.def,sea.def)
  assert.equal(replacement.hits,0)
  near(replacement.expires,25.2)
  near(owner.next,17.2)
  tick(g,30)
  assert.equal(crab.hits,1)
  tick(g,210)
  assert.equal(g.salons.length,3)
  assert.equal(g.salons.includes(usher),false)
  assert.equal(g.salons[0],crab)
  assert.equal(g.salons[1],replacement)
  g.place('remove',0,1)
  assert.equal(g.salons.length,0)
})

test('孤心沙龙：无目标时冷却就绪，空档不补召，离场不重置其他计时',()=>{
  const g=makeGame(['furina'],null,()=>.5)
  g.place('furina',0,1)
  const owner=g.at(0,1)
  tick(g,300)
  assert.equal(g.salons.length,0)
  const target=mob(g,6)
  tick(g,1)
  const [first]=g.salons
  near(owner.next,g.time+4)
  target.dead=true
  tick(g,360)
  assert.equal(g.salons.length,1)
  assert.equal(first.hits,0)
  mob(g,6)
  tick(g,1)
  assert.equal(g.salons.length,2)
  const second=g.salons[1]
  tick(g,240)
  assert.equal(g.salons.length,3)
  const next=owner.next
  tick(g,119)
  near(g.time,first.expires)
  assert.equal(g.salons.length,2)
  assert.equal(g.salons[0],second)
  near(owner.next,next)
  tick(g,121)
  assert.equal(g.salons.length,3)
  g.damageHero(owner,1000)
  assert.equal(g.salons.length,0)
})

for(const [i,id,period,damage,amount,fx] of [
  [0,'chevalmarin',1,10,.5,'waterDart'],
  [1,'usher',2,20,1,'tentacleWhip'],
  [2,'crabaletta',4.5,40,1,'crabSplash']
]){
  test('孤心沙龙 '+id+' 跟随、出手时间、命中位置与范围',()=>{
    const g=makeGame(['furina'],null,()=>(i+.5)/3)
    g.place('furina',0,1)
    const main=mob(g,6)
    tick(g,72)
    const [s]=g.salons
    assert.equal(s.def.id,id)
    assert.equal(s.def.frame,i)
    assert.equal(s.facing,1)
    main.x=5.25
    const edge=mob(g,5.75),outside=mob(g,5.76),otherRow=mob(g,5.25,3)
    tick(g,period*60-1)
    near(s.x+s.def.offset,main.x)
    assert.equal(main.hp,5000)
    tick(g,1)
    assert.equal(main.hp,5000-damage)
    near(main.stacks,amount)
    assert.equal(edge.hp,i===2?4960:5000)
    assert.equal(outside.hp,5000)
    assert.equal(otherRow.hp,5000)
    const impact=g.ftFx.find(f=>f.kind===fx)
    near(impact.start,s.lastAtk)
    near(impact.x,main.x)
    assert.equal(impact.row,main.row)
    main.x=.55
    tick(g,period*60)
    assert.equal(s.facing,-1)
    near(s.x-s.def.offset,main.x)
    assert.equal(main.hp,5000-2*damage)
    assert.equal(g.ftFx.find(f=>f.kind===fx).facing,-1)
    tick(g,720-period*120)
    assert.equal(g.salons.includes(s),false)
    assert.equal(g.salons.length,3)
    assert.ok(g.ftFx.some(f=>f.kind==='salonOut'))
    tick(g,35)
    assert.ok(!g.ftFx.some(f=>f.kind==='salonOut'))
  })
}

test('克洛琳德：无限次守护，3×80 雷枪＋闪电贯穿至 3 格＋转身 3×80 雷枪＋贯穿回原位，冷却 30s',()=>{
  const bp=require('../battleposes')
  const g=makeGame(['navia'],'clorinde')
  const a=mob(g,0,2)
  const b=mob(g,2.8,2)
  const far=mob(g,3.5,2)
  const startA=a.hp,startB=b.hp
  tick(g,1) // triggers immediately (outbound shot 0 hits a)
  assert.ok(g.guardRows[2].readyAt>=g.time+29.9)
  const sStart=bp.clorindeState(0)
  assert.equal(sStart.facing,1)
  near(sStart.x,-.55)
  const sDashOut=bp.clorindeState(.99)
  assert.equal(sDashOut.dash,1)
  assert.equal(sDashOut.facing,1)
  assert.ok(sDashOut.x>0&&sDashOut.x<3)
  const sTurn=bp.clorindeState(1.25)
  assert.equal(sTurn.facing,-1)
  near(sTurn.x,3.0)
  const sDashBack=bp.clorindeState(2.19)
  assert.equal(sDashBack.dash,1)
  assert.equal(sDashBack.facing,-1)
  assert.ok(sDashBack.x>-.55&&sDashBack.x<3)
  assert.equal(bp.clorindeState(2.5),null)
  tick(g,150) // 2.5s completes full round-trip combo
  // Outbound: a takes 3*80 + 240 = 480, b takes 240
  // Return: b takes 3*80 + 240 = 480, a takes 240
  // Total: a = 720, b = 720, far untouched
  assert.equal(startA-a.hp,720)
  assert.equal(startB-b.hp,720)
  assert.equal(far.hp,5000)
  assert.equal(g.guardRows[2].remaining,Infinity)
})

test('阿蕾奇诺：初始 100 契、普攻耗 10% 加 5×消耗、损血增契、移除/牺牲触发如月长存时停椭圆大爆',()=>{
  const events=[]
  const g=new Game((type,u,data)=>events.push({type,kind:u?.kind,data}),()=>.01,{...testLevel,budget:9999,firstWaveDelay:999})
  const full=[...new Set(['arlecchino',...g.pool])].slice(0,g.stage.teamSize)
  assert.equal(g.chooseTeam(full,'clorinde'),undefined)
  g.start()
  g.place('arlecchino',2,2)
  const u=g.at(2,2)
  assert.equal(u.bond,100)
  const far=mob(g,u.x+2.01),rear=mob(g,u.x-.01)
  tick(g,73)
  near(u.bond,100)
  const m=mob(g,u.x+2)
  tick(g,1)
  near(u.bond,90)
  near(5000-m.hp,40+5*10)
  assert.deepEqual([far.hp,rear.hp],[5000,5000])
  // Lose 10% HP (75) -> +10 bond
  g.damageHero(u,75)
  near(u.bond,100)
  // Test 2-cell ellipse boundary (center 2.5, 2) on remove emits 'balemoon' (and NOT 'removed')
  const inside=[
    mob(g,4.5,2),  // dx=2, dy=0 -> IN
    mob(g,4.23,1), // dx=1.73, dy=1 -> 1.73^2+1^2=3.9929 <= 4 -> IN
    mob(g,2.5,0)   // dx=0, dy=2 -> IN
  ]
  const outside=[
    mob(g,4.51,2), // dx=2.01, dy=0 -> OUT
    mob(g,4.24,1), // dx=1.74, dy=1 -> 1.74^2+1^2=4.0276 > 4 -> OUT
    mob(g,2.51,0)  // dx=0.01, dy=2 -> OUT
  ]
  const expected=200+u.bond*10
  events.length=0
  g.place('remove',2,2)
  assert.ok(events.some(e=>e.type==='balemoon'&&e.kind==='arlecchino'))
  assert.ok(!events.some(e=>e.type==='removed'&&e.kind==='arlecchino'))
  for(const t of inside)near(5000-t.hp,expected)
  for(const t of outside)assert.equal(t.hp,5000)
  // Test lethal damage emits 'balemoon' (and NOT 'fallen')
  g.cool.arlecchino=0
  g.place('arlecchino',2,2)
  events.length=0
  g.damageHero(g.at(2,2),2000)
  assert.ok(events.some(e=>e.type==='balemoon'&&e.kind==='arlecchino'))
  assert.ok(!events.some(e=>e.type==='fallen'&&e.kind==='arlecchino'))
})

test('那维莱特花 300 原石再部署，原位释放 3×3 水伤后生成六滴，不刷新角色',()=>{
  const id='neuvillette',g=makeGame([id])
  g.money=600
  assert.equal(g.place(id,2,3),undefined)
  const u=g.at(2,3)
  assert.equal(g.money,300)
  assert.equal(g.cool[id],50)
  assert.equal(g.place(id,2,3),'部署冷却中')
  g.time=50
  g.money=299
  assert.equal(g.place(id,2,3),'原石不足')
  g.money=300
  g.add('gold',0,0)
  assert.equal(g.place(id,0,0),'此处已有角色')
  assert.equal(g.money,300)
  const inside=[mob(g,2,1),mob(g,2.5,2),mob(g,5,3,'sporeLeaf')]
  const outside=[mob(g,5.01,3),mob(g,3.5,4),mob(g,8,0)]
  const immune=mob(g,4,3,'taintedCrusher')
  const hits=[]
  g.emit=(type,m,data)=>{if(type==='hit'&&!data.immune)hits.push([g.droplets.length,data.element,data.damage])}
  Object.assign(u,{hp:300,chargeState:'charge',chargeLeft:6.8,absorbed:0})
  assert.equal(g.place(id,0,7),undefined)
  assert.deepEqual(hits,inside.map(()=>[0,'water',200]))
  for(const m of inside)assert.deepEqual([m.hp,m.aura,m.stacks],[4800,'water',1])
  for(const m of [...outside,immune])assert.equal(m.hp,5000)
  assert.equal(g.money,0)
  assert.equal(g.cool[id],100)
  assert.equal(g.at(2,3),u)
  assert.equal(g.at(0,7),undefined)
  assert.deepEqual([u.hp,u.chargeState,u.chargeLeft],[300,'charge',6.8])
  assert.equal(g.droplets.length,6)
  assert.ok(g.droplets.every(d=>d.x>u.x&&d.row===u.row&&d.expires===65))
  tick(g,1)
  assert.equal(g.droplets.length,3)
  assert.equal(u.hp,750)
  near(u.chargeLeft,.8-1/60)
})
test('潮水啊，我已归来！按战斗时间敛目、启眸、归潮，蓄力完成不打断姿态',()=>{
  const poses=require('../battleposes')
  const id='neuvillette',g=makeGame([id]),motion={cast:-10}
  g.emit=(type,u,action)=>{
    if(type==='fontaineAttack')Object.assign(motion,{cast:g.time,action})
  }
  g.place(id,2,2)
  const u=g.at(2,2),pose=()=>poses.hero(g,u,motion,g.time,{起手:true,推裁:true,敛目:true})
  g.time=50
  mob(g,3.5,2)
  tick(g,1)
  assert.equal(pose(),'起手')
  u.chargeLeft=6.3
  assert.equal(g.place(id,2,2),undefined)
  assert.equal(pose(),'敛目')
  tick(g,20)
  assert.equal(u.chargeState,'beam')
  assert.equal(motion.action,'推裁')
  assert.equal(pose(),'启眸')
  tick(g,10)
  assert.equal(pose(),'归潮')
  tick(g,49)
  assert.equal(pose(),'推裁')
  assert.equal(g.beams[0].owner,u)
})
test('那维莱特最右列原格再部署，已有水滴被六枚新水球替换，15 秒后消失',()=>{
  const id='neuvillette',g=makeGame([id])
  g.place(id,0,8)
  const u=g.at(0,8)
  g.time=50
  ft.spawnDroplet(g,1,2)
  assert.equal(g.place(id,0,8),undefined)
  assert.equal(g.droplets.length,6)
  assert.ok(g.droplets.every(d=>d.x>u.x&&d.x<g.stage.cols&&d.row===0))
  assert.equal(new Set(g.droplets.map(d=>[d.x,d.offset].join(','))).size,6)
  assert.equal(g.units.length,1)
  assert.equal(g.at(0,8),u)
  tick(g,900)
  assert.equal(g.droplets.length,0)
  g.place('remove',0,8)
  g.time=100
  assert.equal(g.place(id,1,0),undefined)
  assert.equal(g.at(1,0).kind,id)
  assert.equal(g.droplets.length,0)
})
test('那维莱特：7s 蓄力吸 3 滴减 2s 并回 20% 血，5×5 范围连线最低血并转火（不打 5×5 外）',()=>{
  const g=makeGame(['neuvillette'])
  g.place('neuvillette',2,2) // center x=2.5, row=2 -> 5x5 covers x in [0, 5], row in [0, 4]
  const u=g.at(2,2)
  u.hp=300
  ft.spawnDroplet(g,4,2)
  ft.spawnDroplet(g,5,2)
  ft.spawnDroplet(g,6,2)
  const outSameLane=Object.assign(mob(g,6.5,2),{hp:10}) // lowest HP overall, same lane, OUTSIDE 5x5!
  const lowIn5x5=Object.assign(mob(g,4.2,2),{hp:40})
  const backDiag=Object.assign(mob(g,1.0,4),{hp:5000}) // behind & dy=2, INSIDE 5x5!
  tick(g,2) // starts charging & absorbs all 3 droplets -> chargeLeft ~1.0s, hp = 300 + 3*150 = 750
  assert.equal(g.droplets.length,0)
  assert.equal(u.hp,750)
  assert.ok(u.chargeLeft<=1.01)
  tick(g,65) // finishes 1s charge & fires first beam pulse -> targets lowIn5x5, NOT outSameLane
  assert.equal(u.chargeState,'beam')
  assert.equal(outSameLane.hp,10,'must NOT hit enemy outside 5x5 even in same lane')
  tick(g,220) // finishes 3.2s beam
  assert.ok(lowIn5x5.dead)
  assert.equal(outSameLane.hp,10,'beam must never spill outside 5x5')
  assert.ok(backDiag.hp<5000,'should retarget lowest HP enemy inside 5x5 (including behind/diagonal)')
  assert.ok(u.hp>=375) // floored at 50% (375)
})

test('那维莱特：切换目标时水柱以 0.3 秒/一圈角速度平滑旋转，非瞬间转向',()=>{
  const wrap=a=>{a%=Math.PI*2;if(a>Math.PI)a-=Math.PI*2;if(a<-Math.PI)a+=Math.PI*2;return a}
  const g=makeGame(['neuvillette'])
  g.place('neuvillette',2,2) // x=2.5, row=2
  const u=g.at(2,2)
  ft.spawnDroplet(g,4,2)
  ft.spawnDroplet(g,4,2)
  ft.spawnDroplet(g,4,2)
  const right=Object.assign(mob(g,4.5,2),{hp:20}) // angle = 0, killed on first pulse
  const left=Object.assign(mob(g,0.5,2),{hp:5000}) // angle = PI (180° opposite)
  tick(g,2) // absorb 3 droplets -> chargeLeft ~1.0s
  for(let i=0;i<70&&u.chargeState!=='beam';i++)g.tick(1/60) // stop on the exact beam-fire & kill frame
  assert.equal(u.chargeState,'beam')
  assert.ok(right.dead)
  const b=g.beams[0]
  assert.ok(b,'beam active')
  assert.equal(b.target,left)
  near(b.angle,0,1e-3) // still pointing right on the kill frame
  // After 0.05s (3 frames) at 0.3s/rev => 0.05/0.3 * 2PI = PI/3 rotated
  tick(g,3)
  near(Math.abs(wrap(b.angle)),Math.PI/3,1e-2)
  assert.ok(Math.abs(wrap(b.angle-Math.PI))>1.5,'must not snap to opposite target instantly')
  // After another 2 frames (total 5/60s -> 100°), still turning toward PI
  tick(g,2)
  near(Math.abs(wrap(b.angle)),(5/60)/0.3*Math.PI*2,1e-2)
  assert.ok(Math.abs(wrap(b.angle-Math.PI))>0.8)
  // After total 9 frames (0.15s -> 180°), beam finishes rotating onto left
  tick(g,4)
  near(Math.abs(wrap(b.angle-Math.PI)),0,1e-3)
  // Wait for next pulse (0.4s) -> hits left!
  tick(g,25)
  assert.ok(left.hp<5000,'should damage left target once rotated onto it')
})

test('那维莱特不会攻击水免疫敌人（含浊水幻灵与溯流大灵），也不会为其蓄力',()=>{
  const g=makeGame(['neuvillette'])
  const hitLog=[]
  g.emit=(type,m,data)=>{if(type==='hit')hitLog.push(m.kind)}
  g.place('neuvillette',2,2) // 5x5 covers x in [0,5]
  const u=g.at(2,2)
  const spout=Object.assign(mob(g,3.2,2,'taintedSpout'),{hp:20})
  const crusher=Object.assign(mob(g,3.6,2,'taintedCrusher'),{hp:30})
  const spirit=Object.assign(mob(g,3.9,2,'tideSpirit'),{hp:10})
  tick(g,30)
  assert.equal(u.chargeState,'idle','must not charge when only water-immune enemies are in 5x5')
  // Add a normal enemy directly behind the water-immune line
  const normal=Object.assign(mob(g,4.8,2,'scout'),{hp:5000})
  tick(g,2)
  assert.equal(u.chargeState,'charge')
  u.chargeLeft=0.01
  tick(g,5)
  assert.equal(u.chargeState,'beam')
  assert.equal(g.beams[0].target,normal)
  assert.ok(normal.hp<5000,'normal enemy behind immune line takes beam damage')
  assert.deepEqual([spout.hp,crusher.hp,spirit.hp],[20,30,10])
  assert.ok(!hitLog.some(k=>k!=='scout'),'water-immune enemies must not receive hit events from beam')
  // Recast returningTide also skips water-immune enemies
  hitLog.length=0
  g.time=50
  g.money=300
  assert.equal(g.place('neuvillette',2,2),undefined)
  assert.deepEqual([spout.hp,crusher.hp,spirit.hp],[20,30,10])
  assert.ok(!hitLog.some(k=>k!=='scout'),'water-immune enemies must not receive hit events from recast')
})

test('那维莱特：处于万众狂欢时，高压水柱期间持续吸收源水之滴，每滴延长 1 秒喷射时长',()=>{
  // 1) Without Revelry: beam does NOT absorb droplets and ends at 3.2s
  const g1=makeGame(['neuvillette'])
  g1.place('neuvillette',2,2)
  const u1=g1.at(2,2)
  mob(g1,4.2,2)
  u1.chargeState='charge';u1.chargeLeft=.01;u1.absorbed=0
  tick(g1,2)
  assert.equal(u1.chargeState,'beam')
  ft.spawnDroplet(g1,4,2)
  tick(g1,30)
  assert.equal(g1.droplets.length,1,'must NOT absorb beam droplets without Revelry')
  // 2) With Revelry: absorbs initial & newly spawned droplets, each +1.0s expires and +20%*1.3 heal
  const g2=makeGame(['neuvillette','furina'])
  g2.place('neuvillette',2,2)
  g2.place('furina',2,3)
  const u2=g2.at(2,2),f2=g2.at(2,3)
  const targetMob=Object.assign(mob(g2,4.2,2),{hp:5000})
  f2.revelryUntil=g2.time+4 // active for first 4s
  u2.chargeState='charge';u2.chargeLeft=.01;u2.absorbed=0;u2.hp=400
  tick(g2,2)
  assert.equal(u2.chargeState,'beam')
  const baseExpires=g2.beams[0].expires
  ft.spawnDroplet(g2,4,2)
  tick(g2,1)
  assert.equal(g2.droplets.length,0,'must absorb droplet during Revelry beam')
  near(g2.beams[0].expires,baseExpires+1,1e-4)
  // Heal: 750 * 0.2 * 1.3 = 195 (400 + 195 = 595, then minus 8% beam hit cost 60 -> 535 or before next hit)
  assert.ok(u2.hp>500,'absorbed droplet heals with Revelry +30% boost')
  // Spawn a second droplet while beam is still firing and Revelry is active
  tick(g2,120) // ~2.0s into beam, Revelry still active
  ft.spawnDroplet(g2,4.5,2)
  tick(g2,1)
  assert.equal(g2.droplets.length,0)
  near(g2.beams[0].expires,baseExpires+2,1e-4)
  // After Revelry ends, newly spawned droplets are NOT absorbed, but already-earned duration remains
  tick(g2,140) // >4.3s total -> past base 3.2s AND past Revelry 4s!
  assert.equal(u2.chargeState,'beam','extended beam remains active past base 3.2s')
  ft.spawnDroplet(g2,4,2)
  tick(g2,1)
  assert.equal(g2.droplets.length,1,'stops absorbing once Revelry expires')
  // Wait for extended 5.2s beam to finish cleanly
  tick(g2,60)
  assert.equal(u2.chargeState,'rest')
  assert.ok(targetMob.hp<5000)
})

test('浏览器渲染层冒烟测试：9 名枫丹角色全部攻击/治疗/蓄力/退场特效逐帧 draw 零报错',()=>{
  const fs=require('node:fs')
  const vm=require('node:vm')
  const noop=()=>{}
  const grad=()=>({addColorStop:noop})
  const mockCtx=new Proxy({
    save:noop,restore:noop,scale:noop,translate:noop,rotate:noop,clearRect:noop,
    fillRect:noop,strokeRect:noop,beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,bezierCurveTo:noop,ellipse:noop,arc:noop,rect:noop,roundRect:noop,
    fill:noop,stroke:noop,clip:noop,fillText:noop,strokeText:noop,drawImage:noop,
    createLinearGradient:grad,createRadialGradient:grad,
    measureText:()=>({width:20}),setTransform:noop,canvas:{width:2304,height:1296}
  },{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}})
  class MockImage{constructor(){this.naturalWidth=512;this.naturalHeight=512;this.complete=true}}
  class MockPath2D{constructor(){}}
  const rulesMod=require('../rules')
  const izMod=require('../islandbattle')
  const smMod=require('../sumerubattle')
  const ftMod=require('../fontainebattle')
  const engMod=require('../engine')
  const bpMod=require('../battleposes')
  const sandbox={
    Rules:rulesMod,IslandBattle:izMod,SumeruBattle:smMod,FontaineBattle:ftMod,Engine:engMod,BattlePoses:bpMod,
    Image:MockImage,Path2D:MockPath2D,
    document:{querySelector:()=>({getContext:()=>mockCtx})},
    performance:{now:()=>0},console,Math
  }
  sandbox.globalThis=sandbox
  vm.createContext(sandbox)
  for(const file of ['poseatlas.js','scene.js','musou.js','sumerufx.js','fontainefx.js','natlanfx.js','effects.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file})
  }
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.01,{...testLevel,budget:9999,firstWaveDelay:999})
  g.chooseTeam(testLevel.roster.filter(id=>heroes[id].fontaine),'clorinde')
  // Deploy all 8 Fontaine heroes
  const spots=[['lyney',0,1],['sigewinne',1,1],['chevreuse',2,1],['navia',2,3],['charlotte',3,2],['furina',4,1],['arlecchino',1,3],['neuvillette',3,1]]
  for(const [id,r,c] of spots){
    assert.equal(g.place(id,r,c),undefined,id)
    g.at(r,c).hp=Math.max(100,g.at(r,c).hp-150) // injured so healers heal immediately!
  }
  g.start()
  // Spawn targets across lanes (ground + air + near guard line for Clorinde)
  Object.assign(g.spawn(0,'scout'),{x:5,speed:0,hp:5000})
  Object.assign(g.spawn(1,'scout'),{x:4,speed:0,hp:5000})
  Object.assign(g.spawn(1,'scout'),{x:4.3,speed:0,hp:5000})
  Object.assign(g.spawn(2,'guard'),{x:4,speed:0,hp:5000})
  Object.assign(g.spawn(3,'sporeLeaf'),{x:5,speed:0,hp:5000})
  Object.assign(g.spawn(4,'scout'),{x:0,speed:0,hp:5000}) // triggers Clorinde guard
  // Trigger overload for Chevreuse aura + hurt Navia for rose salvo
  const chevTarget=g.mobs[2]
  g.hit(chevTarget,{element:'electro',amount:1,damage:0})
  g.hit(chevTarget,{element:'fire',amount:1,damage:0})
  g.damageHero(g.at(2,3),650)
  // Step 10 seconds with draw() called every frame, honoring Musou/Balemoon time-stop
  let sawBalemoonFrozen=false,sawBalemoonActive=false
  const arlecchinoFrames=vm.runInContext('poseAtlas.sheets.arlecchino.frames',sandbox)
  for(const act of ['待机','赤镰','厄月','嘘声','张翼','如月']){
    assert.ok(arlecchinoFrames[act],`missing arlecchino frame: ${act}`)
  }
  const musouApi=vm.runInContext('Musou',sandbox)
  for(let i=0;i<680;i++){
    if(!musouApi.frozen()){
      sandbox.animationTime+=1/60
      g.tick(1/60)
    }
    const fur=g.at(4,1)
    if(i===200&&fur){fur.fanfare=100;fur.revelryAt=g.time+.6}
    if(i===280&&fur){g.cool.furina=g.time;g.place('furina',fur.row,fur.col)}
    // Remove Arlecchino mid-battle to trigger time-stop 'balemoon' cutscene (嘘声/张翼/如月)
    if(i===300&&g.at(1,3))g.place('remove',1,3)
    if(musouApi.active()?.type==='balemoon'){
      sawBalemoonActive=true
      if(musouApi.frozen())sawBalemoonFrozen=true
    }
    sandbox.draw(g,null,null,1/60,i/60)
  }
  assert.ok(sawBalemoonActive,'expected balemoon cutscene active during smoke test')
  assert.ok(sawBalemoonFrozen,'expected balemoon time-stop frozen during smoke test')
  assert.equal(musouApi.active(),undefined)
  // Sample a fresh cut at 2×, then pause just before the slash hits.
  const effects=vm.runInContext('fx',sandbox)
  effects.length=0
  const caster={id:-1,kind:'arlecchino',x:8.5,row:0}
  sandbox.effect('balemoon',caster,{bond:100,damage:1200})
  sandbox.effect('hit',g.mobs[0],{element:'fire',damage:1200})
  const cut=musouApi.active(),impact=effects.find(f=>f.type==='hit')
  const pose=()=>bpMod.special(cut.type,cut.t)
  assert.equal(pose(),'嘘声')
  for(let i=0;i<24;i++)sandbox.advanceEffects(2/60)
  assert.equal(pose(),'张翼')
  sandbox.advanceEffects(musouApi.balemoonHitAt-.01-cut.age)
  const paused=cut.age
  sandbox.draw(g,null,null,0,10)
  assert.equal(cut.age,paused)
  assert.equal(impact.age,0)
  assert.equal(musouApi.frozen(),true)
  sandbox.advanceEffects(.04)
  near(impact.age,.03)
  assert.equal(pose(),'如月')
  sandbox.advanceEffects(.21)
  assert.equal(musouApi.frozen(),false)
  sandbox.advanceEffects(.4)
  assert.equal(musouApi.active(),undefined)
  // Also test hover preview rendering for all 8 heroes (incl. Neuvillette 5x5) + remove Arlecchino
  for(const [id] of spots){
    sandbox.draw(g,id,{row:2,col:2},1/60,10)
  }
})

test('终结技标签：雷电影与阿蕾奇诺在场花相同原石可静默移位或原地刷新（不触发旧位置终结技）',()=>{
  assert.deepEqual(heroes.raiden.tags,['终结技'])
  assert.deepEqual(heroes.arlecchino.tags,['终结技'])
  const events=[]
  const g=new Game((type,u,data)=>events.push({type,kind:u?.kind,data}),()=>.01,{...testLevel,budget:9999,firstWaveDelay:999})
  const full=[...new Set(['raiden','arlecchino','navia',...g.pool])].slice(0,g.stage.teamSize)
  assert.equal(g.chooseTeam(full,'clorinde'),undefined)
  g.start()
  // Deploy Raiden & build wishes + damage her
  assert.equal(g.place('raiden',2,2),undefined)
  assert.equal(g.place('navia',1,1),undefined)
  const r1=g.at(2,2)
  r1.wishes=5
  r1.hp=200
  const mobOld=mob(g,3.5,2)
  // On cooldown: cannot redeploy yet
  assert.equal(g.place('raiden',0,4),'部署冷却中')
  tick(g,30*60+1)
  // Cannot overwrite another hero
  assert.equal(g.place('raiden',1,1),'此处已有角色')
  const moneyBeforeR=g.money
  const hpBeforeR=mobOld.hp
  events.length=0
  // Redeploy Raiden to empty tile (0,4): silent move & full refresh, NO musou/removed!
  assert.equal(g.place('raiden',0,4),undefined)
  assert.equal(moneyBeforeR-g.money,heroes.raiden.price)
  assert.ok(!events.some(e=>e.type==='musou'||e.type==='removed'))
  assert.ok(events.some(e=>e.type==='deploy'&&e.kind==='raiden'))
  assert.equal(mobOld.hp,hpBeforeR,'silent redeploy must NOT trigger old-position Musou')
  assert.equal(g.units.filter(u=>u.kind==='raiden').length,1)
  assert.equal(g.at(2,2),undefined)
  const r2=g.at(0,4)
  assert.ok(r2&&r2!==r1)
  assert.equal(r2.hp,750)
  assert.equal(r2.wishes||0,0)
  assert.equal(g.place('raiden',0,5),'部署冷却中')

  // Deploy Arlecchino, damage & accumulate high bond, then redeploy onto OWN tile for in-place refresh
  assert.equal(g.place('arlecchino',2,3),undefined)
  const a1=g.at(2,3)
  g.damageHero(a1,500)
  assert.ok(a1.hp<300&&a1.bond>150)
  const mobNearA=mob(g,3.5,2)
  tick(g,50*60+1)
  const moneyBeforeA=g.money
  const hpBeforeA=mobNearA.hp
  events.length=0
  assert.equal(g.place('arlecchino',2,3),undefined)
  assert.equal(moneyBeforeA-g.money,heroes.arlecchino.price)
  assert.ok(!events.some(e=>e.type==='balemoon'||e.type==='removed'))
  assert.ok(events.some(e=>e.type==='deploy'&&e.kind==='arlecchino'))
  assert.equal(mobNearA.hp,hpBeforeA,'silent redeploy must NOT trigger old-position Balemoon')
  assert.equal(g.units.filter(u=>u.kind==='arlecchino').length,1)
  const a2=g.at(2,3)
  assert.ok(a2&&a2!==a1)
  assert.equal(a2.hp,750)
  assert.equal(a2.bond,100)
})

test('雷电影满愿力减 20 秒且只减一次，阿蕾奇诺每次出手仅减 1 秒',()=>{
  const g=makeGame(['raiden','arlecchino'])
  g.place('raiden',0,2)
  g.place('arlecchino',1,2)
  tick(g,72)
  assert.deepEqual([g.cool.raiden,g.cool.arlecchino],[50,50])
  for(const row of [0,1])for(const x of [3.5,3.8])mob(g,x,row)
  tick(g,1)
  assert.deepEqual([g.cool.raiden,g.cool.arlecchino],[50,49])
  tick(g,540)
  assert.equal(g.at(0,2).wishes,6)
  assert.deepEqual([g.cool.raiden,g.cool.arlecchino],[30,45])
  tick(g,120)
  assert.deepEqual([g.cool.raiden,g.cool.arlecchino],[30,44])
})
test('四名终结技角色战前部署进入 50 秒冷却，钟离与纳西妲付费移位不触发终结技',()=>{
  for(const id of ['zhongli','nahida','raiden','arlecchino']){
    const g=new Game(()=>{},()=>.1,{...testLevel,budget:9999,firstWaveDelay:999})
    g.chooseTeam([...new Set([id,...g.pool])].slice(0,g.stage.teamSize))
    assert.equal(g.place(id,0,0),undefined)
    assert.equal(g.cool[id],50)
    assert.equal(g.place('remove',0,0),undefined)
    assert.equal(g.delayed.length+g.signals.length,0)
    if(!['zhongli','nahida'].includes(id))continue
    g.start()
    g.add(id,0,0)
    const m=mob(g,1,0)
    g.time=50
    assert.equal(g.place(id,1,0),undefined)
    assert.equal(g.units.length,1)
    assert.equal(g.delayed.length+g.signals.length,0)
    assert.equal(m.hp,5000)
  }
})
