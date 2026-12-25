const {test}=require('node:test')
const assert=require('node:assert/strict')
const {enemies,levels}=require('../rules')
const {Game}=require('../engine')
const chapter=levels.filter(l=>l.region==='fontaine')
function game(){
  const g=new Game(()=>{},()=>.5,{...chapter.at(-1),firstWaveDelay:999})
  assert.equal(g.chooseTeam(g.stage.recommended,null),undefined)
  g.start()
  return g
}
function unit(g,col=3,row=2){
  g.add('gold',row,col)
  return g.at(row,col)
}
const spawn=(g,k,x=5,row=2)=>Object.assign(g.spawn(row,k),{x,speed:0})
function tick(g,n=1){for(let i=0;i<n;i++)g.tick(1/60)}
function release(g,m){
  tick(g)
  assert.ok(m.cast,m.kind)
  tick(g,Math.round(60*enemies[m.kind].cast))
}
function near(a,b){assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)}

test('枫丹九关的 35 波共 528 只，每路间隔、首秀、队伍和强敌间隔符合配置',()=>{
  assert.deepEqual(chapter.map(l=>l.waves.length),[3,3,3,4,4,4,4,5,5])
  assert.deepEqual(chapter.map(l=>l.waves.flat().length),[28,28,28,52,58,58,64,100,112])
  const debut={}
  for(const l of chapter){
    const p=l.pacing
    assert.equal(new Set(l.recommended).size,8)
    assert.ok(l.recommended.every(k=>l.roster.includes(k)))
    for(const [i,w] of l.waves.entries()){
      let last=-Infinity,heavy=-Infinity,group
      const lanes=[]
      for(const [time,row,k,id] of w){
        const e=enemies[k]
        assert.ok(e.fontaine&&row>=0&&row<5)
        debut[k]??=l.code
        assert.ok(time-last+1e-6>=(!i?p.setupGap:i===1?p.earlyGap:group===id?p.rushGap:p.minGap))
        assert.ok(time-(lanes[row]??-Infinity)+1e-6>=(i<2?p.cycle:p.rushLaneGap))
        if(e.hp+e.armor>=400){
          assert.ok(time-heavy+1e-6>=(i<2?p.cycle:p.rushHeavyGap))
          heavy=time
        }
        lanes[row]=last=time
        group=id
      }
    }
  }
  assert.deepEqual(debut,{bubbleFoal:'5-1',shellCrab:'5-1',ballOctopus:'5-1',bubbleStallion:'5-2',
    galeRogue:'5-2',geoProbe:'5-3',recordHound:'5-3',tideRogue:'5-4',clockAmp:'5-4',builderMek:'5-5',
    assaultMek:'5-5',suppressionMek:'5-6',taintedSpout:'5-7',taintedCrusher:'5-8',annihilationMek:'5-9'})
})

test('海马在射程边缘锁格，冻结暂停蓄力，原目标移除时不转火',()=>{
  const g=game(),m=spawn(g,'bubbleFoal',6.51),u=unit(g)
  tick(g);assert.ok(!m.cast)
  m.x=6.5;tick(g)
  assert.equal(m.cast.x,u.x)
  m.frozenUntil=g.time+.6
  tick(g,30);near(m.cast.left,1.3)
  g.place('remove',2,3)
  const other=unit(g,4)
  tick(g,90);assert.equal(other.hp,300)
  assert.equal(m.casts,1)
  tick(g,600);assert.equal(other.hp,235)
  tick(g,600);assert.equal(m.casts,2)
})

test('重甲蟹破壳溢伤与加速只结算一次',()=>{
  const g=game(),m=g.spawn(2,'shellCrab')
  m.x=5
  g.hit(m,{damage:230})
  assert.equal(m.hp,361);assert.equal(m.armor,0)
  near(m.speed,1.6/6)
  g.hit(m,{damage:1});near(m.speed,1.6/6)
})

test('章鱼双击与压制机关三连射分段命中，破甲会中断剩余段',()=>{
  for(const k of ['ballOctopus','suppressionMek']){
    const g=game(),m=spawn(g,k),u=unit(g),e=enemies[k]
    release(g,m);assert.equal(u.hp,300-e.power)
    tick(g,Math.round(e.interval*60)-1);assert.equal(u.hp,300-e.power)
    tick(g);assert.equal(u.hp,300-e.power*2)
    if(m.armor)g.hit(m,{damage:m.armor})
    tick(g,30);assert.equal(u.hp,300-e.power*2)
    assert.ok(!m.cast)
  }
  const g=game(),m=spawn(g,'suppressionMek'),u=unit(g)
  release(g,m);tick(g,36);assert.equal(u.hp,90)
})

test('泡泡雄海马和喷吐幻灵接受近战攻击，边路电弧和浊雨范围不变',()=>{
  for(const k of ['bubbleStallion','taintedSpout']){
    const g=game(),m=spawn(g,k,5,0),front=unit(g,3,0),back=unit(g,0,0),side=unit(g,3,1),out=unit(g,3,2)
    g.hit(m,{damage:50,weapon:'melee'});assert.equal(m.hp,enemies[k].hp-50)
    release(g,m)
    assert.deepEqual([front.hp,back.hp,side.hp,out.hp],k==='bubbleStallion'?[205,300,205,300]:[300,170,300,300])
  }
})

test('风行游侠需走满一格，跃斩遇首人即止，定身时落空',()=>{
  for(const root of [false,true]){
    const g=game(),m=spawn(g,'galeRogue'),u=unit(g)
    tick(g);assert.ok(!m.cast)
    const v=unit(g,4)
    m.walked=1
    if(root)m.rootUntil=4
    release(g,m)
    near(m.x,root?5:4.5);assert.equal(u.hp,300);assert.equal(v.hp,root?300:155)
  }
})
test('水行游侠与歼灭机关按释放时的同路范围结算，石化暂停',()=>{
  for(const k of ['tideRogue','annihilationMek']){
    const g=game(),m=spawn(g,k),a=unit(g),b=unit(g,2),side=unit(g,4,3)
    tick(g);m.stoneUntil=g.time+1;tick(g,45)
    near(m.cast.left,enemies[k].cast)
    const c=unit(g,4)
    tick(g,Math.round(60*enemies[k].cast)+14)
    assert.deepEqual([a.hp,b.hp,c.hp,side.hp],k==='tideRogue'?[175,300,175,300]:[110,110,110,300])
  }
})

test('粉碎幻灵按起手时生命锁定强化范围，半血恰好触发',()=>{
  for(const hp of [602,603]){
    const g=game(),m=spawn(g,'taintedCrusher'),a=unit(g),b=unit(g,3,1),c=unit(g,3,3)
    m.hp=hp;tick(g);m.hp=400;tick(g,132)
    assert.deepEqual([a.hp,b.hp,c.hp],hp===602?[45,45,45]:[115,300,300])
  }
})
test('侦察记录型入场前不累计步数，冲刺三秒且不重复',()=>{
  const g=game(),m=g.spawn(2,'recordHound')
  tick(g,120);near(m.walked,0)
  tick(g,240);near(m.walked,1)
  release(g,m);near(m.sprintUntil-g.time,3)
  tick(g,60);near(m.walked,1+1.85/4)
  tick(g,240);assert.equal(m.casts,1)
  const x=m.x;tick(g,60);near(x-m.x,.25)
})
test('算力增幅器只增幅范围内的其他机关，接触秒伤和移速同时生效',()=>{
  const g=game(),m=spawn(g,'clockAmp'),a=spawn(g,'recordHound',5,1),b=spawn(g,'shellCrab'),c=spawn(g,'geoProbe',5,4)
  release(g,m)
  near(a.overclockUntil-g.time,5)
  for(const other of [m,b,c])assert.ok(!other.overclockUntil)
  a.speed=.25;tick(g,60);near(a.x,5-.25*1.45)
  const u=unit(g,4,1);tick(g,60);near(u.hp,300-62*1.45)
})
test('地质勘探型锁定第二人，仅一人时命中首人',()=>{
  for(const second of [false,true]){
    const g=game(),m=spawn(g,'geoProbe'),a=unit(g,4),b=second&&unit(g,3)
    release(g,m);assert.equal(a.hp,second?300:180)
    if(b)assert.equal(b.hp,180)
  }
})
test('建造机关只修补缺甲最多的目标，目标破甲或离开范围则焊接失效',()=>{
  for(const mode of ['repair','broken','far','cap']){
    const g=game(),m=spawn(g,'builderMek'),a=spawn(g,'assaultMek'),b=spawn(g,'geoProbe')
    a.armor=mode==='cap'?170:10;b.armor=110
    tick(g);assert.equal(m.cast.target,a)
    if(mode==='broken')g.hit(a,{damage:10})
    if(mode==='far')a.x+=2
    tick(g,96)
    assert.equal(a.armor,{repair:160,broken:0,far:10,cap:235}[mode]);assert.equal(b.armor,110)
  }
})
test('攻坚机关按命中时的普通盾与玉璋盾加倍，无盾保持原伤害',()=>{
  for(const shield of ['shield','jade',null]){
    const g=game(),m=spawn(g,'assaultMek'),u=unit(g)
    tick(g)
    if(shield)u[shield]=200
    tick(g,114);assert.equal(u.hp,shield?170:135)
  }
})

test('固定随机序列下九关均以正常资源合法部署通关，空场均失败',()=>{
  const {round,planFor}=require('./round.cjs')
  for(const l of chapter){
    let seed=2
    assert.equal(round(()=>((seed=seed*16807%2147483647)/2147483647),planFor(l),false,l)[0],'won',l.code)
    assert.equal(round(()=>.5,[],false,l)[0],'lost',l.code)
  }
})

test('全部 15 种枫丹敌人本体生命提高 40%，护甲不变，均可被地面角色拦截',()=>{
  const base={
    bubbleFoal:[185,0],shellCrab:[265,220],ballOctopus:[260,0],bubbleStallion:[270,0],
    galeRogue:[375,0],tideRogue:[425,0],taintedSpout:[340,0],taintedCrusher:[860,0],
    recordHound:[225,55],clockAmp:[260,85],geoProbe:[325,155],builderMek:[410,185],
    assaultMek:[465,235],suppressionMek:[410,160],annihilationMek:[530,260]
  }
  assert.equal(Object.values(enemies).filter(e=>e.fontaine).length,15)
  for(const [k,[hp,armor]] of Object.entries(base)){
    const g=game(),u=unit(g),m=g.spawn(2,k)
    assert.equal(m.hp,Math.round(hp*1.4),k)
    assert.equal(m.armor,armor,k)
    assert.ok(!enemies[k].air,k)
    m.x=4
    m.casts=enemies[k].uses
    tick(g,60)
    assert.equal(m.x,4,k)
    assert.ok(m.biting&&u.hp<300,k)
    near(300-u.hp,enemies[k].dps)
  }
})

for(const k of ['taintedSpout','taintedCrusher']){
  test(enemies[k].name+'永久自挂水，水伤与水扩散免疫，水附着不会衰减或被反应覆盖',()=>{
    const g=game(),m=spawn(g,k),hp=m.hp
    const wet=()=>assert.deepEqual([m.aura,m.stacks,m.grassStacks],['water',g.stage.cap,0])
    wet();tick(g,1200);wet()
    for(const amount of [0,1,15])g.hit(m,{damage:5000,amount,element:'water'})
    assert.equal(m.hp,hp);assert.equal(g.reactionCount,0)
    for(let i=1;i<=2;i++){
      g.hit(m,{damage:20,amount:10,element:'fire'})
      assert.equal(m.hp,hp-30*i);wet()
    }
    g.hit(m,{damage:10,amount:10,element:'ice'})
    assert.ok(m.frozenUntil>g.time);wet()
    g.hit(m,{damage:10,amount:10,element:'fire'})
    assert.equal(m.hp,hp-90);assert.equal(g.melts,1);wet()
    g.hit(m,{damage:0,amount:10,element:'electro'})
    tick(g,181);assert.equal(m.hp,hp-120);wet()
    g.hit(m,{damage:0,amount:10,element:'grass'})
    assert.equal(g.cores.length,1);wet()
    g.hit(m,{damage:10,amount:10,element:'geo'})
    assert.equal(g.reactionCount,7);wet()
    const other=spawn(g,'bubbleFoal',5.3)
    g.hit(m,{damage:10,amount:10,element:'wind'})
    assert.equal(m.hp,hp-140);wet()
    assert.equal(other.aura,'water')
    assert.equal(other.hp,enemies.bubbleFoal.hp-20)
    g.hit(other,{damage:20,amount:0,element:'water'})
    assert.equal(other.hp,enemies.bubbleFoal.hp-40)
    tick(g,330);assert.equal(other.aura,null);wet()
  })
}
