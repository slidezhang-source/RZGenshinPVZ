const test=require('node:test')
const assert=require('node:assert/strict')
const {Game}=require('../engine.js')
const {levels}=require('../rules.js')
const poses=require('../battleposes.js')
const {roster}=require('../../assets/角色动作清单.json')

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
  advance(42)
  assert.equal(pose(),'二段斩')
  advance(42*8)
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
  target.x=4
  advance(270)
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
