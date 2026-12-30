const test=require('node:test')
const assert=require('node:assert/strict')
const {Game}=require('../engine.js')
const {levels}=require('../rules.js')
const poses=require('../battleposes.js')
const {roster}=require('../assets/角色动作清单.json')

function sample(kind,guard=null){
  const motion={hit:-10,entry:-10,cast:-10}
  const frames=Object.fromEntries(roster.find(m=>m.id===kind).frames.map(f=>[f.action,true]))
  const g=new Game((type,unit,data)=>{
    if(unit?.kind!==kind)return
    const action=poses.release(type,unit,data)
    if(action)Object.assign(motion,{action,cast:g.time})
  },()=>.4,levels.at(-1))
  assert.equal(g.chooseTeam([...new Set([kind,...g.pool])].slice(0,g.stage.teamSize),guard),undefined)
  assert.equal(g.place(kind,2,2),undefined)
  const u=g.at(2,2)
  g.start()
  const target=Object.assign(g.spawn(2,'scout'),{x:3.9,speed:0,hp:9999})
  function advance(frames){for(let i=0;i<frames;i++)g.tick(1/60)}
  return {g,u,target,advance,pose:()=>poses.hero(g,u,motion,g.time,frames)}
}
test('甘雨只在入场后拉弓，目标离开时卸力，封攻不会继续瞄准',()=>{
  const {g,u,target,advance,pose}=sample('ganyu')
  target.x=g.stage.cols+.01
  advance(180)
  assert.equal(pose(),'待机')
  target.x=g.stage.cols
  advance(1)
  assert.equal(pose(),'起手')
  advance(30)
  assert.equal(pose(),'蓄力')
  advance(35)
  assert.equal(pose(),'满弓')
  target.x+=.1
  advance(1)
  assert.equal(pose(),'待机')
  target.x=7
  u.locks=[{until:g.time+1}]
  advance(1)
  assert.equal(pose(),'待机')
  assert.equal(g.arrows.length,0)
})
test('绫人水影姿态跟随十段斩击与末斩收势',()=>{
  const {advance,pose}=sample('ayato')
  advance(71)
  assert.equal(pose(),'起手')
  advance(1)
  assert.equal(pose(),'一段斩')
  advance(36)
  assert.equal(pose(),'二段斩')
  advance(36*8)
  assert.equal(pose(),'三段斩')
  advance(14)
  assert.equal(pose(),'收势')
  advance(14)
  assert.equal(pose(),'警戒')
})
test('一斗的横扫读取消耗前的怪力，下一击恢复普攻',()=>{
  const {g,u,advance,pose}=sample('itto')
  g.damageHero(u,300)
  advance(61)
  assert.equal(pose(),'强化起手')
  advance(11)
  assert.equal(u.power,0)
  assert.equal(pose(),'强化横扫')
  advance(180)
  assert.equal(pose(),'普攻')
})
test('琴空闲满 7.5 秒只持剑，接敌才显示风压剑',()=>{
  const {target,advance,pose}=sample('jean')
  target.x=8
  advance(450)
  assert.equal(pose(),'蓄力就绪')
  target.x=4
  advance(1)
  assert.equal(pose(),'技能释放')
  advance(22) // wait for 0.34s pull & upward launch to resolve
  target.x=4
  advance(248)
  assert.equal(pose(),'普攻')
})
test('魈只在本路备战，折返后的冷却与再次触发各自独立',()=>{
  const {g,target,advance}=sample('ember','xiao')
  target.x=.1
  assert.equal(poses.guard(g,2),'守护起手')
  assert.equal(poses.guard(g,3),'驻守')
  target.x=0
  advance(1)
  assert.equal(g.guardRows[2].remaining,2)
  assert.equal(poses.special('xiaoDash',.7),'折返')
  advance(65)
  assert.equal(poses.guard(g,2),'驻守')
  assert.equal(g.guardRows[2].remaining,2)
})

test('刻晴强化斩在前方两格和相邻路线内折返，贴边时收窄，收招回部署格',()=>{
  const {stage,heroes}=require('../rules')
  for(const row of [0,2,stage.rows-1])for(const col of [0,stage.cols-2,stage.cols-1]){
    const u={row,x:col+.5}
    const path=poses.keqingPath(u,{row},stage)
    assert.deepEqual(path[0],[0,0])
    assert.deepEqual(path.at(-1),[0,0])
    const lanes=new Set()
    for(let i=0;i<path.length-1;i++){
      const time=(i+.95)*poses.dashStep
      const {x,y,facing}=poses.keqingDash(path,time)
      assert.ok(x>=0&&x<=heroes.keqing.range&&u.x+x<stage.cols)
      assert.ok(Math.abs(y)<=1&&row+y>=0&&row+y<stage.rows)
      assert.equal(facing,i%2?-1:1)
      lanes.add(row+y)
    }
    for(const r of [row-1,row,row+1])if(r>=0&&r<stage.rows)assert.ok(lanes.has(r))
    assert.equal(poses.keqingDash(path,(path.length-1)*poses.dashStep),null)
  }
})
