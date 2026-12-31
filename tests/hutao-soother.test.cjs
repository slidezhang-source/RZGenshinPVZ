'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

function createRenderSandbox(){
  const calls={fill:0,stroke:0,fillText:[]}
  const noop=()=>{}
  const grad=()=>({addColorStop:noop})
  const mockCtx=new Proxy({
    save:noop,restore:noop,scale:noop,translate:noop,rotate:noop,clearRect:noop,
    fillRect:noop,strokeRect:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,bezierCurveTo:noop,
    ellipse:noop,arc:noop,rect:noop,roundRect:noop,
    fill(){calls.fill++},stroke(){calls.stroke++},clip:noop,
    fillText(text){calls.fillText.push(String(text))},strokeText:noop,drawImage:noop,
    createLinearGradient:grad,createRadialGradient:grad,
    measureText:()=>({width:20}),setTransform:noop,canvas:{width:2304,height:1296}
  },{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}})
  class MockImage{constructor(){this.naturalWidth=512;this.naturalHeight=512;this.complete=true}}
  class MockPath2D{constructor(){}}
  const rulesMod=require('../rules')
  const izMod=require('../islandbattle')
  const smMod=require('../sumerubattle')
  const ftMod=require('../fontainebattle')
  const ntMod=require('../natlanbattle')
  const engMod=require('../engine')
  const bpMod=require('../battleposes')
  const sandbox={
    Rules:rulesMod,IslandBattle:izMod,SumeruBattle:smMod,FontaineBattle:ftMod,NatlanBattle:ntMod,
    Engine:engMod,BattlePoses:bpMod,
    Image:MockImage,Path2D:MockPath2D,
    document:{querySelector:()=>({getContext:()=>mockCtx})},
    performance:{now:()=>0},console,Math
  }
  sandbox.globalThis=sandbox
  vm.createContext(sandbox)
  for(const file of ['poseatlas.js','scene.js','musou.js','sumerufx.js','fontainefx.js','natlanfx.js','effects.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file})
  }
  return {sandbox,calls,rulesMod,engMod,bpMod}
}

test('胡桃安神秘法姿态保持稳定、不被受击/治疗覆盖，特效与 selfLoss 渲染零报错',()=>{
  const {sandbox,calls,rulesMod,engMod,bpMod}=createRenderSandbox()
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.5,rulesMod.levels[15])
  g.chooseTeam(['hutao','ember','gold','ganyu','lisa','noelle'])
  assert.equal(g.place('hutao',2,2),undefined)
  const u=g.at(2,2)
  g.start()
  Object.assign(g.spawn(2,'scout'),{x:3.5,speed:0,hp:500})

  // Trigger soother via enemy damage (which also emits 'hurt' right after 'soother' and 'heal').
  g.damageHero(u,525)
  const frames=vm.runInContext('poseAtlas.sheets.hutao.frames',sandbox)
  assert.ok(frames['安神秘法'],'poseAtlas missing hutao/安神秘法')
  const m=sandbox.motionOf(u)
  const now=vm.runInContext('animationTime',sandbox)
  assert.equal(bpMod.hero(g,u,m,now,frames),'安神秘法')
  assert.equal(bpMod.hero(g,u,m,now+.35,frames),'安神秘法')
  assert.equal(bpMod.hero(g,u,m,now+.71,frames),'安神秘法')
  assert.notEqual(bpMod.hero(g,u,m,now+.73,frames),'安神秘法')

  // Render full frame + labels mid-animation.
  calls.fill=0;calls.stroke=0;calls.fillText.length=0
  sandbox.advanceEffects(.25)
  sandbox.draw(g,null,null,0,0)
  assert.ok(calls.fill>10&&calls.stroke>10,'spiritSoother should emit canvas fill/stroke ops')
  assert.ok(calls.fillText.includes('?'),'spiritSoother should draw floating ? mark')

  // Check selfLoss label renders as rounded integer.
  const fx=vm.runInContext('fx',sandbox)
  fx.length=0;calls.fillText.length=0
  sandbox.effect('selfLoss',u,{loss:55.2})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(calls.fillText,['−55'])
})
