const {test}=require('node:test')
const assert=require('node:assert/strict')
const {heroes,enemies,levels}=require('../rules')
const {Game}=require('../engine')
const sumeruBattle=require('../sumerubattle')
const {round,planFor}=require('./round.cjs')
const chapter=levels.filter(l=>l.region==='sumeru')
const units=Object.keys(enemies).filter(k=>enemies[k].sumeru)
function game(...ids){
  const level=chapter.at(-1)
  // Legacy combat coverage only. The campaign no longer grants Candace.
  const g=new Game(()=>{},()=>.5,ids.includes('candace')?{...level,roster:[...level.roster,'candace']}:level)
  assert.equal(g.chooseTeam([...new Set([...ids,...g.pool])].slice(0,g.stage.teamSize),'cyno'),undefined)
  g.start()
  return g
}
const tick=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)}
const mob=(g,x=4,row=2,kind='scout')=>Object.assign(g.spawn(row,kind),{x,speed:0})
const apply=(g,m,element,amount=1,damage=0)=>g.hit(m,{element,amount,damage,antiAir:true})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)
function core(g,m){
  g.hit(m,{element:'grass',amount:1,damage:0,antiAir:true,ignoreAuraCooldown:true})
  g.hit(m,{element:'water',amount:1,damage:0,antiAir:true,ignoreAuraCooldown:true})
}
test('须弥九关按顺序解锁，场景、敌人首遇和推荐队均匹配',()=>{
  assert.deepEqual(chapter.map(l=>l.scene),[...Array(4).fill('forest'),...Array(5).fill('desert')])
  assert.deepEqual(chapter.map(l=>l.unlock),['tighnari','nilou','nahida','wanderer','cyno','faruzan','alhaitham','dori','dehya'])
  assert.equal(units.length,16)
  assert.equal(units.filter(k=>enemies[k].air).length,5)
  for(const id of units)assert.equal(levels.find(l=>l.waves.flat().some(a=>a[2]===id)).code,enemies[id].debut)
  for(const l of chapter){
    assert.equal(new Set(l.recommended).size,8)
    if(l.unlock!=='cyno')assert.ok(l.recommended.includes(l.unlock),l.code)
    assert.ok(l.recommended.every(k=>l.roster.includes(k)))
  }
})
test('激化只启动一次，零附着直击也强化，间接伤害不递归，5 秒不续期',()=>{
  const g=game(),m=mob(g),hp=m.hp
  apply(g,m,'electro')
  apply(g,m,'grass',1,5)
  assert.equal(m.hp,hp-25)
  tick(g,60)
  apply(g,m,'grass',0,2)
  apply(g,m,'electro',1,2)
  apply(g,m,'grass',1,2)
  g.hit(m,{element:'electro',amount:0,damage:2,indirect:true})
  assert.equal(m.hp,hp-63)
  assert.equal(m.quickUntil,5)
  tick(g,240)
  apply(g,m,'grass',0,2)
  assert.equal(m.hp,hp-65)
})
test('燃烧每四分之一秒结算，草延时水缩时，冰草共存时融化后触发燃烧',()=>{
  const g=game(),m=mob(g),hp=m.hp
  apply(g,m,'ice')
  apply(g,m,'grass')
  apply(g,m,'fire',1)
  assert.equal(m.burnUntil,2)
  tick(g,14);assert.equal(m.hp,hp)
  tick(g,1);assert.equal(m.hp,hp-2)
  apply(g,m,'grass',.5)
  assert.equal(m.burnUntil,2.5)
  apply(g,m,'water',.25)
  assert.equal(m.burnUntil,2)
  tick(g,120)
  assert.equal(m.hp,hp-16)
  const t=mob(g,7)
  apply(g,t,'grass');apply(g,t,'fire');apply(g,t,'water')
  tick(g,121)
  assert.equal(t.hp,hp)
})
test('草原核上限五枚、先进先爆，五秒到期，烈绽放只覆盖本路半格且不连锁',()=>{
  const g=game(),m=mob(g),hp=m.hp,edge=mob(g,4.5),far=mob(g,4.51),side=mob(g,4,1)
  for(let i=0;i<6;i++)core(g,m)
  assert.equal(g.cores.length,5)
  assert.equal(m.hp,hp-10)
  tick(g,299);assert.equal(m.hp,hp-10)
  tick(g,1);assert.equal(m.hp,hp-60)
  core(g,m)
  apply(g,edge,'fire',0,1)
  assert.equal(m.hp,hp-80)
  assert.equal(edge.hp,hp-81)
  assert.equal(far.hp,hp);assert.equal(side.hp,hp)
  assert.equal(g.cores.length,0)
})
test('多枚超绽放分配不同近敌，超额飞离，敌方引雷只反追我方',()=>{
  const g=game(),a=mob(g),b=mob(g,4.4),hp=a.hp
  for(let i=0;i<3;i++)core(g,a)
  apply(g,a,'electro',0,0)
  assert.deepEqual(g.flights.map(f=>f.target?.id),[a.id,b.id,undefined])
  tick(g,27)
  assert.equal(a.hp,hp-30);assert.equal(b.hp,hp-30)
  a.x=7;b.x=8
  const source=mob(g,3.5,2,'sporeLeaf')
  g.add('gold',2,3)
  const u=g.units[0]
  mob(g,5,2,'stretchVolt')
  core(g,source)
  tick(g,133)
  assert.equal(u.hp,heroes.gold.hp-90)
  assert.equal(g.flights[0].target,u)
  tick(g,27)
  assert.equal(u.hp,heroes.gold.hp-120)
})
test('提纳里主箭加四枚错峰问号弧细箭，展开 0.6 秒后再锁定 3×3 并对空结算',()=>{
  const g=game('tighnari')
  g.add('tighnari',2,1)
  const a=mob(g,3),b=mob(g,3.5,1,'sporeLeaf'),c=mob(g,4,3),hp=a.hp
  tick(g,71);assert.equal(g.arrows.length,0)
  tick(g,1);assert.equal(g.arrows.length,1)
  tick(g,14)
  assert.equal(a.hp,hp-40)
  assert.equal(g.flights.length,4)
  assert.ok(g.flights.every(f=>f.tighnari&&f.phase==='spiral'&&f.target===null))
  assert.ok(g.flights[0].start<g.flights[1].start&&g.flights[1].start<g.flights[2].start&&g.flights[2].start<g.flights[3].start,'staggered launch')
  c.dead=true
  tick(g,36) // arrow 0 finishes its 0.6s ?-loop and locks on while arrow 3 is still drawing its ?
  assert.equal(g.flights[0].phase,'homing')
  assert.equal(g.flights[3].phase,'spiral')
  tick(g,14) // all 4 finish staggered 0.6s loops (3 * 0.07s ≈ 13 frames)
  assert.ok(g.flights.every(f=>f.phase==='homing'&&f.target))
  assert.deepEqual(g.flights.map(f=>f.target.id),[b.id,a.id,b.id,a.id])
  tick(g,22) // remaining homing flights land
  assert.equal(c.hp,hp)
  assert.equal(b.hp,enemies.sporeLeaf.hp-12)
  assert.equal(a.hp,hp-52)
})
test('妮露第三拍可由邻路独立触发，坎蒂丝仅战死时释放水浪',()=>{
  const g=game('nilou','candace')
  g.add('nilou',2,2)
  const a=mob(g,3.6),b=mob(g,2,1),hp=a.hp
  tick(g,121)
  assert.equal(a.hp,hp-16);assert.equal(b.hp,hp)
  a.dead=true;tick(g,48)
  assert.equal(b.hp,hp-8)
  g.add('candace',1,1)
  g.place('remove',1,1)
  assert.equal(b.hp,hp-8)
  g.add('candace',1,1)
  const u=g.at(1,1)
  g.damageHero(u,150)
  assert.equal(u.hp,1200)
  g.damageHero(u,1200);g.damageHero(u,1)
  assert.equal(b.hp,hp-48)
})
test('风仪每人最多增幅 3 名不重复风系 10%，不叠加；箭矢 1.5 秒后风四面体爆开 3×3 并挂风弱 15%',()=>{
  const g=game('wanderer','faruzan')
  g.add('wanderer',2,1);g.add('faruzan',1,1);g.add('faruzan',3,1);g.add('wanderer',4,6)
  const a=mob(g,3),b=mob(g,4),c=mob(g,5),hp=a.hp
  assert.equal(g.units[0].windBuff,.1)
  assert.equal(g.units[3].windBuff,0)
  tick(g,249)
  near(a.hp,hp-64*1.1);near(b.hp,hp-32*1.1);near(c.hp,hp)
  g.place('remove',1,1);g.place('remove',3,1)
  assert.equal(g.units[0].windBuff,0)
  // Capacity 3 & non-overlapping across two Faruzans
  const g2=game('faruzan','wanderer')
  g2.add('faruzan',2,2)
  const w1=g2.add('wanderer',1,2),w2=g2.add('wanderer',3,2),w3=g2.add('wanderer',2,3),w4=g2.add('wanderer',1,3)
  const allies=[g2.at(1,2),g2.at(3,2),g2.at(2,3),g2.at(1,3)]
  assert.equal(allies.filter(u=>u.windBuff===.1).length,3)
  assert.equal(allies.filter(u=>u.windBuff===0).length,1)
  g2.add('faruzan',2,4)
  assert.equal(allies.filter(u=>u.windBuff===.1).length,4)
  assert.ok(allies.every(u=>u.windBuff===.1))
  // Wind Tetrahedron delayed 1.5s explosion + 3x3 + 15% wind vulnerability
  const g3=game('faruzan','wanderer')
  g3.add('faruzan',2,1)
  const p=mob(g3,4,2),q=mob(g3,4.5,1,'sporeLeaf'),far=mob(g3,7,2)
  p.hp=q.hp=far.hp=500
  tick(g3,72) // shoots at 1.2s
  tick(g3,24) // hits p (~23 frames) -> plants tetrahedron without immediate damage
  assert.equal(p.hp,500)
  assert.ok(g3.signals.some(s=>s.kind==='tetraCharge'))
  tick(g3,86) // ~1.45s, not yet 1.5s
  assert.equal(p.hp,500)
  tick(g3,5) // bursts across 3x3 at 1.5s
  assert.equal(p.hp,488)
  assert.equal(q.hp,488)
  assert.equal(far.hp,500)
  assert.ok(p.windVulnUntil>g3.time&&q.windVulnUntil>g3.time)
  assert.ok(!far.windVulnUntil)
  // Direct wind damage is amplified by 15%
  g3.hit(p,{damage:100,element:'wind',amount:0})
  near(p.hp,488-115)
  // Render smoke test for Tighnari spiral arrow & Faruzan tetrahedron
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  const calls={fills:0,strokes:0}
  const env={
    ctx:{save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,stroke(){calls.strokes++},fill(){calls.fills++},lineCap:'',lineJoin:'',strokeStyle:'',fillStyle:'',lineWidth:1,globalAlpha:1},
    cw:128,ch:92.8,tau:Math.PI*2,X:x=>192+x*128,Y:r=>218+(r+.5)*92.8,
    clamp:v=>Math.max(0,Math.min(1,v)),ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    glow:noop,star:noop
  }
  const fxSrc=fs.readFileSync(path.join(__dirname,'../effects.js'),'utf8')
  const code=fxSrc.slice(fxSrc.indexOf('function tighnariSpiralPos('),fxSrc.indexOf('function lyneyMagicTrick('))
  const {tighnariSpiralPos,drawWindTetrahedron}=vm.runInNewContext(code+'\n({tighnariSpiralPos,drawWindTetrahedron})',env)
  const p0=tighnariSpiralPos({x:4,row:2,index:1},0),pBelly=tighnariSpiralPos({x:4,row:2,index:1},.47),pTop=tighnariSpiralPos({x:4,row:2,index:1},.71),pEnd=tighnariSpiralPos({x:4,row:2,index:1},1)
  assert.ok(pBelly[0]>p0[0]+15&&pTop[1]<p0[1]-50&&pEnd[0]<p0[0]-10&&pEnd[1]<p0[1]-30,'question-mark arc rises, loops right, crowns high, and hooks left')
  drawWindTetrahedron(0,0,24,.5,.3,1)
  assert.ok(calls.fills>=4&&calls.strokes>=4,'wind tetrahedron renders all 4 faces')
})
test('炽砂护域按比例增减生命，炎拳不引爆拳路外的核',()=>{
  assert.equal(heroes.dehya.price,100)
  const g=game('dehya','candace')
  g.add('candace',1,2)
  const u=g.units[0]
  u.hp=525
  g.add('dehya',2,2);g.add('dehya',0,2)
  near(u.hp,577.5);assert.equal(u.shield,150)
  const a=mob(g,4),b=mob(g,4.1)
  core(g,b);tick(g,73)
  assert.equal(g.cores.length,1)
  assert.equal(a.hp,enemies.scout.hp-24)
  g.place('remove',2,2);near(u.hp,577.5)
  g.place('remove',0,2);near(u.hp,525)
})
test('镜域十二斩逐次重选地面和浮空目标，只在第 1、4、7、10 斩附草',()=>{
  const g=game('alhaitham')
  const a=mob(g,4),b=mob(g,2,3),c=mob(g,3,1,'sporeLeaf')
  a.hp=c.hp=1000
  g.add('alhaitham',2,2)
  tick(g,47);assert.equal(a.hp,1000)
  for(let n=1;n<=12;n++){
    tick(g,n===1?1:12)
    assert.equal(g.units.length,0)
    assert.equal(a.hp,1000-60*n)
    assert.equal(c.hp,a.hp)
    assert.equal(c.aura,n===1?'grass':null)
    near(c.stacks,c.aura?1:0)
    c.aura=null;c.stacks=0
    b.x=7
  }
  near(g.time,3)
  tick(g,24)
  assert.equal(c.hp,280)
  assert.equal(b.hp,enemies.scout.hp-60)
})
test('边列镜域可命中 3×3 内未入场目标，漂浮敌人中途进入按镜域总斩数附草',()=>{
  const g=game('alhaitham'),a=mob(g,9.1,1,'sporeLeaf'),b=mob(g,9.1)
  const late=mob(g,10.2,1,'sporeLeaf')
  g.add('alhaitham',2,8)
  tick(g,120)
  assert.ok(a.dead&&b.dead)
  assert.equal(late.hp,enemies.sporeLeaf.hp)
  late.x=8.9
  tick(g,24)
  assert.equal(late.hp,enemies.sporeLeaf.hp-120)
  assert.equal(late.stacks,0)
  late.hp=300
  tick(g,12)
  assert.equal(late.hp,240)
  near(late.stacks,1)
})
test('赛诺逐爪重选、首爪附雷、每路独立两次、同敌不重触发',()=>{
  const g=game(),a=mob(g,0,2,'sporeGale')
  a.hp=2000
  tick(g,6);assert.equal(a.hp,2000)
  tick(g,1);assert.equal(a.hp,1840)
  const b=mob(g,2)
  b.hp=900
  tick(g,24)
  assert.equal(a.hp,1520);assert.equal(b.hp,580);assert.equal(b.stacks,0)
  tick(g,340);assert.equal(g.guardRows[2].remaining,1)
  mob(g,0);tick(g,1)
  assert.equal(g.guardRows[2].remaining,0)
  assert.equal(g.guardRows[1].remaining,2)
})
function casting(id){
  const g=game(),m=mob(g,id==='stretchStone'?4:4.4,2,id)
  m.walked=2;m.enteredAt=-10
  g.add('gold',2,3);g.add('gold',2,2)
  const [front,back]=g.units
  front.hp=back.hp=1000
  const ally=mob(g,5,3)
  ally.hp=100
  g.advanceEnemy(m,1/60)
  assert.ok(m.cast,id)
  const cast=()=>g.advanceEnemy(m,enemies[id].cast)
  return {g,m,front,back,ally,cast}
}
test('每种须弥敌人都有可中断的施法，间接伤害不计数，打断耗次数',()=>{
  for(const id of units){
    const {g,m}=casting(id),e=enemies[id]
    g.hit(m,{damage:1,indirect:true,antiAir:true})
    assert.equal(m.cast.count,0,id)
    const power=e.stop==='single'||e.stop==='damage'?e.threshold:e.stop==='armor'?m.armor:1
    const el=e.stop==='water'?'water':'grass'
    const hits=e.stop==='hits'?e.threshold:e.stop==='catalyze'?3:1
    for(let n=0;n<hits;n++){
      assert.ok(m.cast,id)
      apply(g,m,el,e.stop==='catalyze'?.5:1,power)
    }
    assert.equal(m.cast,null,id)
    assert.equal(m.casts,1,id)
    assert.equal(m.heldUntil,1,id)
    assert.equal(m.readyAt,e.cd,id)
  }
})
test('七种蕈兽分别锁格、治疗、加速、跳跃、扫火、召雷、修壳',()=>{
  for(const [id,d] of [['sporeLeaf',60],['stretchGale',75],['stretchFlare',130],['stretchVolt',90]]){
    const {front,back,cast}=casting(id)
    cast();assert.equal(front.hp,1000-d,id);assert.equal(back.hp,1000,id)
  }
  const heal=casting('sporeTide')
  heal.cast();assert.equal(heal.ally.hp,180)
  const wind=casting('sporeGale')
  wind.cast();assert.equal(wind.ally.galeUntil,4)
  const g=game(),m=mob(g,4,2,'stretchStone')
  g.add('gold',2,3)
  m.armor=55
  g.advanceEnemy(m,0);g.advanceEnemy(m,2.5)
  assert.equal(m.armor,145)
  g.hit(m,{damage:145})
  near(m.speed,1/4.5)
})
test('镀金旅团锁定后排、焚沙留场不叠加、外圈回轮、护盾拆解不溢出',()=>{
  const hunt=casting('galeHuntress')
  hunt.cast();assert.equal(hunt.back.hp,855);assert.equal(hunt.front.hp,1000)
  const sand=casting('scorchNarrator')
  sand.cast();sand.m.readyAt=0;sand.g.advanceEnemy(sand.m,0);sand.cast()
  sand.m.dead=true;tick(sand.g,180)
  assert.equal(sand.front.hp,695)
  const dance=casting('leafDancer')
  dance.cast();dance.m.dead=true;tick(dance.g,36)
  assert.equal(dance.front.hp,890);assert.equal(dance.back.hp,1000)
  const stone=casting('stoneEnchanter')
  stone.front.shield=150;stone.cast()
  assert.equal(stone.front.hp,810);assert.equal(stone.front.shield,0)
})
test('圣骸兽各自的范围与破甲状态。破甲当击不吃增伤，三秒后恢复正常',()=>{
  for(const id of units.filter(k=>enemies[k].family==='圣骸兽')){
    const {g,m,cast,front,back}=casting(id)
    cast()
    const [hit,splash]={boneVulture:[150,0],boneCroc:[260,100],boneFang:[220,0],boneScorpion:[150,0],boneSerpent:[90,90]}[id]
    assert.equal(front.hp,1000-hit,id)
    assert.equal(back.hp,1000-splash,id)
    const hp=m.hp
    apply(g,m,null,0,m.armor+4);assert.equal(m.hp,hp-4)
    assert.equal(m.heldUntil,3);assert.equal(m.exposedUntil,3)
    apply(g,m,null,0,40);assert.equal(m.hp,hp-54)
    g.hit(m,{damage:4,indirect:true,antiAir:true});assert.equal(m.hp,hp-58)
    tick(g,180)
    if(id==='boneScorpion')assert.equal(front.hp,790)
    apply(g,m,null,0,40);assert.equal(m.hp,hp-98)
  }
})
test('所有须弥关卡用推荐阵容与正常资源可通关',()=>{
  for(const l of chapter)for(const n of [1,7,42]){
    let seed=n
    const [state]=round(()=>((seed=seed*16807%2147483647)/2147483647),planFor(l),false,l)
    assert.equal(state,'won',l.code+' seed '+n)
  }
})

test('雷电影费用及须弥角色再部署时间、前排生命',()=>{
  assert.equal(heroes.raiden.price,250)
  const cooldowns={tighnari:8,nilou:30,dori:8,candace:30,wanderer:8,faruzan:30,dehya:30,alhaitham:30,nahida:50}
  for(const [id,cd] of Object.entries(cooldowns)){
    const g=game(id)
    assert.equal(g.place(id,2,3),undefined)
    assert.equal(g.cool[id],cd)
    if(['nilou','candace'].includes(id))assert.equal(g.at(2,3).hp,1200)
  }
})
test('提纳里四箭单敌 8+4+4+4，多目标先分散，每次发射重新计算',()=>{
  for(const count of [1,2,3,4]){
    const g=game('tighnari')
    g.add('tighnari',2,1)
    const targets=[mob(g,3),mob(g,3,1),mob(g,3,3),mob(g,4,2)]
    g.mobs.length=count
    for(let i=1;i<=2;i++){
      tick(g,i===1?165:270)
      const damage=g.mobs.reduce((sum,m)=>sum+270-m.hp,0)
      assert.equal(damage,i*(40+count*8+(4-count)*4))
    }
    if(count===1)assert.equal(targets[0].hp,150)
  }
})
test('流浪者第三次出手对前两名敌人分别结算两刃，停手后回到单刃',()=>{
  const g=game('wanderer'),hits=[]
  g.emit=(type,m,d)=>{if(type==='hit')hits.push([m.id,d.damage])}
  g.add('wanderer',2,1)
  const a=mob(g,3),b=mob(g,4)
  tick(g,249)
  assert.deepEqual(hits,[[a.id,16],[a.id,16],[a.id,16],[a.id,16],[b.id,16],[b.id,16]])
  g.mobs.length=0
  tick(g,241)
  mob(g,3)
  tick(g,1)
  assert.equal(g.units[0].step,1)
  assert.equal(g.arrows[0].pierce,false)
})
test('纳西妲每 6 秒攻击每行最前方的已入场敌人，可对空，普攻不留印',()=>{
  const g=game('nahida')
  g.place('nahida',2,5)
  const r0Front=mob(g,2,0),r0Back=mob(g,5,0)
  const r1Air=mob(g,1.5,1,'sporeGale'),r1Ground=mob(g,3,1)
  const r2Unentered=mob(g,9.1,2),r2Front=mob(g,6,2)
  const r3Front=mob(g,4,3),r4Front=mob(g,7.5,4,'hydro')
  const targets=[r0Front,r0Back,r1Air,r1Ground,r2Unentered,r2Front,r3Front,r4Front]
  const hp=targets.map(m=>m.hp)
  const losses=()=>targets.map((m,i)=>hp[i]-m.hp)
  tick(g,359)
  assert.deepEqual(losses(),[0,0,0,0,0,0,0,0])
  tick(g,1)
  assert.deepEqual(losses(),[10,0,10,0,0,10,10,10])
  for(const m of [r0Front,r1Air,r2Front,r3Front,r4Front]){
    assert.deepEqual([m.aura,m.stacks,m.seedUntil],['grass',2,undefined])
  }
  for(const m of [r0Back,r1Ground,r2Unentered]){
    assert.equal(m.seedUntil,undefined)
  }
  r0Front.dead=true
  r1Air.dead=true
  r2Front.dead=true
  tick(g,360)
  assert.deepEqual(losses(),[10,10,10,10,0,10,20,20])
  assert.equal(g.at(2,5).kind,'nahida')
})
test('纳西妲终结技可命中未入场敌人并留印，跟随移动，满五秒引爆一次并附草 2',()=>{
  const g=game('nahida')
  const a=mob(g),b=mob(g,5,1,'sporeGale'),out=mob(g,9.3,4),lost=mob(g,6,4)
  assert.equal(g.place('nahida',2,3),undefined)
  tick(g,48)
  g.damageHero(g.at(2,3),750)
  assert.equal(a.hp,260)
  near(a.seedUntil,5.8)
  assert.ok(b.seedUntil&&out.seedUntil)
  assert.equal(out.hp,260)
  const before=b.hp
  a.x=2;a.row=3;a.aura=null;a.stacks=0
  out.x=7
  lost.dead=true
  tick(g,299)
  assert.equal(a.hp,260)
  tick(g,1)
  assert.deepEqual([a.hp,a.aura,a.stacks,a.seedUntil,b.hp,out.hp,lost.hp],[250,'grass',2,0,before-10,250,260])
  tick(g,301)
  assert.equal(a.hp,250)
})
test('纳西妲冷却不受草反应影响，含激化增伤和草原核触发，不重复计入持续伤害',()=>{
  const g=game('nahida')
  const a=mob(g)
  core(g,a)
  assert.equal(g.cool.nahida,undefined)
  g.place('nahida',2,3)
  g.touchCores('electro',()=>true)
  near(g.cool.nahida,50)
  const b=mob(g,6)
  core(g,b)
  g.touchCores('fire',()=>true)
  near(g.cool.nahida,50)
  const c=mob(g,4,3)
  apply(g,c,'grass');apply(g,c,'fire')
  near(g.cool.nahida,50)
  tick(g,60)
  near(g.cool.nahida,50)
  const d=mob(g,4,1)
  apply(g,d,'electro');apply(g,d,'grass')
  apply(g,d,'grass');apply(g,d,'electro')
  near(g.cool.nahida,50)
  const e=mob(g,5,4)
  apply(g,e,'water');apply(g,e,'ice')
  near(g.cool.nahida,50)
})
test('纳西妲初击与草之印各自触发反应且不缩减冷却，元素盾挡下初击也留印',()=>{
  const g=game('nahida'),a=mob(g),b=mob(g,5,3,'hammer')
  b.ward=8
  // Leave enough water after the 0.8 s cast to consume the full grass aura.
  apply(g,a,'water',3)
  g.place('nahida',2,3)
  tick(g,48)
  g.place('remove',2,3)
  near(b.seedUntil,5.8)
  assert.ok(b.ward>0)
  const shieldedHp=b.hp
  b.ward=0
  near(g.cool.nahida,50)
  tick(g,102)
  apply(g,a,'water',2)
  tick(g,198)
  near(g.cool.nahida,50)
  assert.ok(!a.seedUntil&&!b.seedUntil)
  assert.deepEqual([b.hp,b.aura,b.stacks],[shieldedHp-10,'grass',2])
})
test('草之印可穿盾标记，五秒后仍有盾时按当时的盾量结算引爆',()=>{
  const g=game('nahida'),m=mob(g,4,2,'hammer')
  m.ward=8
  const hp=m.hp
  g.place('nahida',2,3)
  tick(g,48)
  g.place('remove',2,3)
  near(m.seedUntil,5.8)
  const spent=8-m.ward
  assert.ok(spent>0)
  tick(g,300)
  assert.deepEqual([m.hp,m.ward,m.seedUntil],[hp,8-2*spent,0])
  near(g.cool.nahida,50)
})

test('妮露的 3×3 领域只按生成位置升级新核，含斜角、队友触发和重复覆盖',()=>{
  const g=game('nilou')
  const edge=mob(g,5,1),outside=mob(g,5.01,1),far=mob(g,3.5,4)
  core(g,edge)
  g.add('nilou',2,3)
  g.add('nilou',1,3)
  for(const m of [edge,outside,far])core(g,m)
  assert.deepEqual(g.cores.map(p=>p.bountiful),[false,true,false,false])
  assert.deepEqual(g.cores.map(p=>p.expires),[5,1,5,5])
  g.place('remove',1,3)
  g.place('remove',2,3)
  tick(g,60)
  assert.equal(g.cores.length,3)
  assert.equal(edge.hp,enemies.scout.hp-20)
  assert.equal(far.hp,enemies.scout.hp)
})
test('丰穰之核不受敌我雷和草触发，1 秒后只伤落点本路半格，不二次减冷却',()=>{
  const g=game('nilou'),m=mob(g,4),edge=mob(g,4.5),far=mob(g,4.51),side=mob(g,4,1)
  g.add('nilou',2,3)
  g.cool.nahida=30
  core(g,m)
  sumeruBattle.touch(g,'electro',()=>true,true)
  apply(g,m,'electro',0)
  apply(g,m,'grass',0)
  tick(g,59)
  assert.equal(g.cores.length,1)
  assert.equal(g.flights.length,0)
  assert.equal(m.hp,enemies.scout.hp)
  tick(g,1)
  assert.deepEqual([m,edge,far,side].map(a=>enemies.scout.hp-a.hp),[20,20,0,0])
  assert.equal(g.cores.length,0)
  near(g.cool.nahida,30)
  assert.ok(g.signals.some(s=>s.kind==='丰穰之核'))
})
test('同次雷击只消耗普通核，丰穰之核保留火引爆与全场上限',()=>{
  const g=game('nilou'),m=mob(g),hp=m.hp
  core(g,m)
  g.add('nilou',2,3)
  core(g,m)
  g.touchCores('electro',()=>true)
  assert.equal(g.flights.length,1)
  assert.equal(g.cores.length,1)
  assert.ok(g.cores[0].bountiful)
  for(let i=0;i<5;i++)core(g,m)
  assert.equal(m.hp,hp-20)
  assert.equal(g.cores.length,5)
  g.touchCores('fire',()=>true)
  assert.equal(m.hp,hp-120)
  assert.equal(g.cores.length,0)
})

test('4-7 奖励多莉，4-8 起可选，坎蒂丝仅保留原始资料',()=>{
  assert.equal(chapter[6].reward,'dori')
  assert.equal(heroes.candace.name,'坎蒂丝')
  for(const level of levels){
    assert.equal(level.roster.includes('candace'),false)
    assert.equal(level.roster.includes('dori'),levels.indexOf(level)>=levels.indexOf(chapter[7]))
  }
  const g=new Game(undefined,undefined,chapter[7])
  assert.ok(g.chooseTeam(g.stage.recommended.map(k=>k==='dori'?'candace':k)))
  assert.equal(g.chooseTeam(g.pool.slice(0,8)),undefined)
  assert.equal(g.place('dori',2,2),'本局未选择此角色')
  assert.equal(g.chooseTeam(g.stage.recommended),undefined)
  g.money=124
  assert.equal(g.place('dori',2,2),'原石不足')
  assert.doesNotMatch(heroes.dori.description+heroes.dori.tip,/紧张|压力|敌人|战局|概率/)
})

test('多莉备战部署扣 125，开战后每 12 秒结算，战中补位另起计时，移除或阵亡即停',()=>{
  const received=[]
  const g=new Game((type,u,value)=>{
    if(type==='income'&&u)received.push([Math.round(g.time*60),u.row,value])
  },()=>.5,chapter[7])
  assert.equal(g.chooseTeam(g.stage.recommended),undefined)
  assert.equal(g.place('dori',2,2),undefined)
  assert.equal(g.money,g.stage.budget-125)
  assert.equal(g.at(2,2).hp,300)
  tick(g,720)
  assert.equal(g.time,0)
  g.start()
  tick(g,479)
  assert.equal(g.place('dori',1,1),'部署冷却中')
  tick(g,240)
  assert.deepEqual(received,[])
  const before=g.money
  tick(g,1)
  assert.equal(g.money,before+25)
  tick(g,60)
  assert.equal(g.place('dori',1,1),undefined)
  g.rng=()=>.15
  tick(g,660)
  g.rng=()=>.01
  tick(g,60)
  assert.deepEqual(received,[[720,2,25],[1440,2,50],[1500,1,75]])
  g.place('remove',2,2)
  g.damageHero(g.at(1,1),500)
  tick(g,721)
  assert.equal(received.length,3)
})

test('神灯每轮只抽一次，友军减少、敌人增多、敌人逼近均独立提高高档概率',()=>{
  const g=game('dori')
  g.add('dori',2,0)
  const payouts=()=>{
    const totals={25:0,50:0,75:0}
    let rolls=0
    g.rng=()=>(rolls+++.5)/10000
    for(let i=0;i<10000;i++)totals[sumeruBattle.lampIncome(g,heroes.dori)]++
    assert.equal(rolls,10000)
    return Object.values(totals)
  }
  for(let i=0;i<10;i++)g.add('ember',i%5,1+Math.floor(i/5))
  mob(g,9.01)
  mob(g,1).dead=true
  assert.deepEqual(payouts(),[8000,1800,200])
  const first=mob(g,9)
  const calm=payouts()
  function higher(before,after){
    assert.ok(before[0]>after[0]&&before[2]<after[2])
  }
  for(const u of g.units.slice(6))u.hp=0
  const fewer=payouts()
  higher(calm,fewer)
  for(let i=0;i<4;i++)mob(g,9)
  const crowded=payouts()
  higher(fewer,crowded)
  first.x=4.5
  const middle=payouts()
  higher(crowded,middle)
  assert.deepEqual(middle,[4750,2650,2600])
  for(const u of g.units.slice(1))u.hp=0
  for(let i=0;i<6;i++)mob(g,0)
  assert.deepEqual(payouts(),[1500,3500,5000])
})

test('艾尔海森镜域为 3D 六边形棱柱，每次打击随机取三顶点成透明激光玻璃三角面且不越界',()=>{
  const fs=require('node:fs')
  const path=require('node:path')
  const vm=require('node:vm')
  const cw=128,ch=92.8,tau=2*Math.PI
  const rx=1.5*cw,ry=1.5*ch
  const calls={ovals:[],arcs:[],lines:[],ellipses:[],polygons:[]}
  let lastMove=null
  const ctx={
    globalAlpha:1,fillStyle:'',strokeStyle:'',lineWidth:1,
    save(){},restore(){},translate(){},rotate(){},scale(){},rect(){},clip(){},
    beginPath(){lastMove=null},closePath(){},fill(){},stroke(){},
    moveTo(x,y){lastMove=[x,y]},
    lineTo(x,y){if(lastMove)calls.lines.push([lastMove[0],lastMove[1],x,y]);lastMove=[x,y]},
    ellipse(x,y,a,b){calls.ellipses.push([x,y,a,b])},
    createLinearGradient(){return {addColorStop(){}}}
  }
  const sandbox={
    ctx,cw,ch,tau,left:192,topY:218,stage:{cols:9,rows:5},heroes,
    X:x=>192+x*cw,Y:row=>218+(row+.5)*ch,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    oval:(x,y,a,b)=>calls.ovals.push([x,y,a,b]),
    arc:(x,y,a,b)=>calls.arcs.push([x,y,a,b]),
    polygon:pts=>calls.polygons.push(pts),
    ray(){},glow(){},diamond(){},star(){},stroke(){}
  }
  const source=fs.readFileSync(path.join(__dirname,'../sumerufx.js'),'utf8')
  const SumeruFX=vm.runInNewContext(source+'\nSumeruFX',sandbox)
  SumeruFX.domain(0.4)
  // 3D hexagonal column floor + inner ring (12 coords) + 6 vertical glass wall panes (8 coords)
  assert.ok(calls.polygons.filter(pts=>pts.length===12).length>=2,'hexagonal column floor and inner ring')
  assert.ok(calls.polygons.filter(pts=>pts.length===8).length>=12,'6 prism glass walls and faceted vertex nodes')
  for(const pts of calls.polygons){
    for(let i=0;i<pts.length;i+=2){
      const d=(pts[i]/rx)**2+(pts[i+1]/ry)**2
      assert.ok(d<=1.06,'polygon vertex outside ellipse: '+d)
    }
  }
  // Each of the 12 strikes forms a triangular glass-laser plane between 3 prism vertices
  const seenTriangles=new Set()
  for(let step=1;step<=12;step++){
    calls.lines.length=0
    calls.polygons.length=0
    SumeruFX.reflection(step,0.4,1.2)
    const tris=calls.polygons.filter(pts=>pts.length===6)
    assert.ok(tris.length>=3,'triangular glass plane and internal refraction facets for step '+step)
    seenTriangles.add(tris[0].map(v=>Math.round(v)).join(','))
    assert.ok(calls.lines.length>=3,'perimeter laser edges for step '+step)
    for(const [x1,y1,x2,y2] of calls.lines){
      const d1=(x1/rx)**2+(y1/ry)**2
      const d2=(x2/rx)**2+(y2/ry)**2
      assert.ok(d1<=1.06&&d2<=1.06,`step ${step} endpoint outside ellipse: ${d1}, ${d2}`)
    }
  }
  assert.ok(seenTriangles.size>=10,'distinct pseudo-random 3-vertex triangles across 12 strikes')
  // Casting hexagonal column projection renders cleanly
  calls.polygons.length=0
  SumeruFX.casting({x:4.5,row:2,next:0.4},0.1)
  assert.ok(calls.polygons.filter(pts=>pts.length===12).length>=2,'casting renders hexagonal seal')
})
test('草原核与丰穰之核（Pro 版）渲染冒烟且丰穰之核层次更华丽',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
  const noop=()=>{},grad=()=>({addColorStop:noop})
  let ops=0
  const ctx={
    save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,rect:noop,clip:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo(){ops++},bezierCurveTo(){ops++},ellipse(){ops++},
    fill(){ops++},stroke(){ops++},createLinearGradient:grad,fillStyle:'',globalAlpha:1
  }
  const sandbox={
    ctx,cw:128,ch:92.8,tau:2*Math.PI,left:192,topY:218,stage:{cols:9,rows:5},heroes,
    X:x=>192+x*128,Y:row=>218+(row+.5)*92.8,
    clamp:v=>Math.max(0,Math.min(1,v)),
    ease:v=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3},
    oval(){ops++},arc(){ops++},polygon(){ops++},ray:noop,
    glow(){ops++},diamond(){ops++},star(){ops++},leaf(){ops++},stroke(){ops++}
  }
  const source=fs.readFileSync(path.join(__dirname,'../sumerufx.js'),'utf8')
  const SumeruFX=vm.runInNewContext(source+'\nSumeruFX',sandbox)
  let dendroOps=0,proOps=0
  for(const [rem,clk] of [[4.6,.4],[2.2,2.8],[.5,4.5]]){
    ops=0;SumeruFX.dendroCore(400,400,rem,clk);dendroOps+=ops
  }
  for(const [rem,clk] of [[.95,.05],[.5,.5],[.15,.85]]){
    ops=0;SumeruFX.bountifulCore(400,400,rem,clk);proOps+=ops
  }
  assert.ok(dendroOps>90,'dendroCore renders layered 3D seed-bud and motes')
  assert.ok(proOps>dendroOps*1.25,'bountifulCore renders richer Pro ornament layers')
})

test('摩耶之殿全场维持 20 秒并提高四类草反应 20% 伤害，离场或阵亡即结束',()=>{
  const level=chapter.at(-1)
  const make=(rng=()=>.5)=>{
    const g=new Game(()=>{},rng,level)
    assert.equal(g.chooseTeam(['nahida','nilou','tighnari','lisa','dehya','xingqiu','ember','dori'],'cyno'),undefined)
    return g
  }
  // 1) 备战阶段部署，开战后完整持续 20 秒
  const gPre=make()
  assert.equal(gPre.place('nahida',2,1),undefined)
  assert.equal(gPre.at(2,1).shrineStart,0)
  assert.equal(gPre.at(2,1).shrineUntil,20)
  gPre.start()
  assert.equal(sumeruBattle.shrineActive(gPre),true)
  tick(gPre,1199)
  assert.equal(sumeruBattle.shrineActive(gPre),true)
  tick(gPre,1)
  assert.equal(sumeruBattle.shrineActive(gPre),false)
  // 2) 战中登场提升燃烧 / 绽放 / 丰穰之核 / 烈绽放 / 超绽放 20%，不提升激化/直击/敌方超绽放
  const g=make(()=>.5)
  g.start()
  const u=mob(g,5,2)
  g.place('nahida',2,1)
  g.at(2,1).next=999
  assert.equal(sumeruBattle.shrineActive(g),true)
  // 燃烧：2 * 1.2 = 2.4
  const b=mob(g,6,0),bHp=b.hp
  apply(g,b,'grass');apply(g,b,'fire')
  tick(g,15)
  near(bHp-b.hp,2.4)
  // 激化启动伤害不受摩耶之殿加成（仍为 20）
  const q=mob(g,6,4),qHp=q.hp
  apply(g,q,'electro');apply(g,q,'grass',1,5)
  near(qHp-q.hp,25)
  // 普通绽放：10 * 1.2 = 12
  const bl=mob(g,4,3),blHp=bl.hp
  core(g,bl)
  tick(g,300)
  near(blHp-bl.hp,12)
  // 丰穰之核：20 * 1.2 = 24
  g.add('nilou',1,4)
  const bo=mob(g,4,1),boHp=bo.hp
  core(g,bo)
  tick(g,60)
  near(boHp-bo.hp,24)
  // 烈绽放：20 * 1.2 = 24
  const bu=mob(g,7,2),buHp=bu.hp
  core(g,bu)
  g.touchCores('fire',p=>p.row===2&&Math.abs(p.x-7)<=.5)
  near(buHp-bu.hp,24)
  // 我方超绽放：30 * 1.2 = 36
  const hy=mob(g,7,3),hyHp=hy.hp
  core(g,hy)
  g.touchCores('electro',p=>p.row===3&&Math.abs(p.x-7)<=.5)
  tick(g,27)
  near(hyHp-hy.hp,36)
  // 敌方超绽放打我方不受加成（仍为 30），放在妮露 3×3 外避免生成丰穰之核
  const host=mob(g,5,4)
  g.add('gold',4,2)
  const gold=g.at(4,2),goldHp=gold.hp
  core(g,host)
  sumeruBattle.touch(g,'electro',()=>true,true)
  tick(g,27)
  near(goldHp-gold.hp,30)
  // 3) 移除立即结束摩耶之殿，阵亡同样立即结束，冷却完成后再部署重新展开 20 秒
  g.place('remove',2,1)
  assert.equal(sumeruBattle.shrineActive(g),false)
  const normal=mob(g,4,4),normalHp=normal.hp
  core(g,normal)
  tick(g,300)
  near(normalHp-normal.hp,10)
  g.cool.nahida=0
  assert.equal(g.place('nahida',2,1),undefined)
  assert.equal(sumeruBattle.shrineActive(g),true)
  near(g.at(2,1).shrineUntil,g.time+20)
  g.damageHero(g.at(2,1),750)
  assert.equal(sumeruBattle.shrineActive(g),false)
})

test('纳西妲普攻留常驻标记不引爆且穿盾，终结技草之印仅 5 秒有效，四类反应可暴击',()=>{
  const events=[]
  let roll=0.199
  const level=chapter.at(-1)
  const g=new Game((type,m,data)=>{if(type==='hit')events.push({id:m.id,damage:data.damage,crit:!!data.crit})},()=>roll,level)
  assert.equal(g.chooseTeam(['nahida','nilou','tighnari','lisa','dehya','xingqiu','ember','dori'],'cyno'),undefined)
  g.start()
  // 1) 普攻穿盾留 nahidaMark，不留 seedUntil，5 秒后不引爆
  const shielded=mob(g,4,2,'hammer')
  shielded.ward=8
  assert.equal(g.place('nahida',2,1),undefined)
  tick(g,360)
  assert.equal(shielded.nahidaMark,true)
  assert.equal(shielded.seedUntil,undefined)
  const wardAfter=shielded.ward
  tick(g,300)
  assert.equal(shielded.ward,wardAfter)
  // 2) 未标记敌人即使 rng < 0.2 也不暴击（20 * 1.2 = 24）
  const unmarked=mob(g,7,0),unHp=unmarked.hp
  roll=0.05
  events.length=0
  core(g,unmarked)
  g.touchCores('fire',p=>p.row===0&&Math.abs(p.x-7)<=.5)
  near(unHp-unmarked.hp,24)
  assert.equal(events.some(e=>e.id===unmarked.id&&e.crit),false)
  // 3) 有 nahidaMark + 摩耶之殿生效：rng=0.199 暴击（10 * 1.2 * 2 = 24），rng=0.2 不暴击（12）
  const nahida=g.at(2,1)
  nahida.next=999
  const marked=mob(g,7,1)
  marked.nahidaMark=true
  let hp=marked.hp
  roll=0.199
  events.length=0
  core(g,marked)
  tick(g,300)
  near(hp-marked.hp,24)
  assert.ok(events.some(e=>e.id===marked.id&&e.crit&&Math.abs(e.damage-24)<1e-6))
  // 超绽放暴击：30 * 1.2 * 2 = 72
  hp=marked.hp
  core(g,marked)
  g.touchCores('electro',p=>p.row===1&&Math.abs(p.x-7)<=.5)
  tick(g,27)
  near(hp-marked.hp,72)
  // 烈绽放暴击：20 * 1.2 * 2 = 48
  hp=marked.hp
  core(g,marked)
  g.touchCores('fire',p=>p.row===1&&Math.abs(p.x-7)<=.5)
  near(hp-marked.hp,48)
  // rng=0.2 恰好不暴击（20 * 1.2 = 24）
  hp=marked.hp
  roll=0.2
  core(g,marked)
  g.touchCores('fire',p=>p.row===1&&Math.abs(p.x-7)<=.5)
  near(hp-marked.hp,24)
  // 燃烧暴击：2 * 1.2 * 2 = 4.8
  const burnM=mob(g,7,4),burnHp=burnM.hp
  burnM.nahidaMark=true
  roll=0.1
  apply(g,burnM,'grass');apply(g,burnM,'fire')
  tick(g,15)
  near(burnHp-burnM.hp,4.8)
  // 4) 终结技草之印：5 秒期间可暴击（离场后无摩耶之殿：20 * 2 = 40），引爆到期后恢复不可暴击（20）
  const seedTarget=mob(g,6,3)
  g.place('remove',2,1)
  assert.equal(sumeruBattle.shrineActive(g),false)
  assert.equal(sumeruBattle.isMarked(g,seedTarget),true)
  let sHp=seedTarget.hp
  roll=0.1
  core(g,seedTarget)
  g.touchCores('fire',p=>p.row===3&&Math.abs(p.x-6)<=.5)
  near(sHp-seedTarget.hp,40)
  tick(g,300)
  assert.equal(sumeruBattle.isMarked(g,seedTarget),false)
  sHp=seedTarget.hp
  roll=0.1
  core(g,seedTarget)
  g.touchCores('fire',p=>p.row===3&&Math.abs(p.x-6)<=.5)
  near(sHp-seedTarget.hp,20)
})
