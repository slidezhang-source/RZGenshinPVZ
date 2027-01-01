'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

function createRenderSandbox(){
  const calls={fill:0,stroke:0,ellipse:0,beginPath:0,clip:0,drawImage:0}
  const noop=()=>{}
  const grad=()=>({addColorStop:noop})
  const mockCtx=new Proxy({
    save:noop,restore:noop,scale:noop,translate:noop,rotate:noop,clearRect:noop,
    fillRect:noop,strokeRect:noop,
    beginPath(){calls.beginPath++},closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,bezierCurveTo:noop,
    ellipse(){calls.ellipse++},arc:noop,rect:noop,roundRect:noop,
    fill(){calls.fill++},stroke(){calls.stroke++},clip(){calls.clip++},
    fillText:noop,strokeText:noop,drawImage(){calls.drawImage++},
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
  return {sandbox,calls,rulesMod,engMod}
}

test('VentiVortex 渲染管线零报错覆盖三态风矢、椭圆聚怪、12 脉冲、消散且不改战斗数值',()=>{
  const {sandbox,calls,rulesMod,engMod}=createRenderSandbox()
  const baseStage=rulesMod.stage
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.01,{
    ...baseStage,budget:9999,firstWaveDelay:999,
    roster:['venti','ember']
  })
  g.chooseTeam(['venti'],'diluc')
  assert.equal(g.place('venti',2,0),undefined)
  g.start()

  const a=Object.assign(g.spawn(2,'scout'),{x:3.5,speed:0,hp:500})
  const b=Object.assign(g.spawn(3,'scout'),{x:4.2,speed:0,hp:500})
  const c=Object.assign(g.spawn(1,'scout'),{x:4.0,speed:0,hp:500})
  const outside=Object.assign(g.spawn(4,'scout'),{x:6.5,speed:0,hp:500})

  const step=n=>{
    for(let i=0;i<n;i++){
      sandbox.animationTime+=1/60
      g.tick(1/60)
    }
  }

  // Exercise normal & empowered straight-line Gale Arrow rendering.
  let sawNormal=false,sawEmpowered=false
  for(let i=0;i<160&&(!sawNormal||!sawEmpowered);i++){
    step(1)
    if(!sawNormal&&g.arrows.some(ar=>!ar.empowered&&!ar.ultimate)){
      sawNormal=true
      const bf=calls.fill,bs=calls.stroke
      sandbox.draw(g,null,null,1/60,false)
      assert.ok(calls.fill>bf&&calls.stroke>bs,'normal arrow should emit canvas ops')
    }
    if(!sawEmpowered&&g.arrows.some(ar=>ar.empowered)){
      sawEmpowered=true
      const bf=calls.fill,bs=calls.stroke
      sandbox.draw(g,null,null,1/60,false)
      assert.ok(calls.fill>bf&&calls.stroke>bs,'empowered arrow should emit canvas ops')
    }
  }
  assert.ok(sawNormal&&sawEmpowered,'expected both normal and empowered Venti arrows')

  // Trigger 【高天之歌】 via removal and render ultimate arrow + 2x2 elliptical vortex.
  g.arrows.length=0
  a.hp=500;b.hp=500;c.hp=500;outside.hp=500
  assert.equal(g.place('remove',2,0),undefined)
  assert.equal(g.arrows.filter(ar=>ar.ultimate).length,1)
  sandbox.draw(g,null,null,1/60,false)

  for(let i=0;i<120&&g.vortices.length===0;i++)step(1)
  assert.equal(g.vortices.length,1)
  const v=g.vortices[0]
  assert.ok(Math.abs(v.x-3.5)<1e-6,'vortex should expand on first enemy hit')
  assert.equal(b.row,2,'row 3 target should be pulled into row 2')
  assert.equal(c.row,2,'row 1 target should be pulled into row 2')
  assert.equal(outside.hp,500,'outside ellipse target should stay unaffected')

  const api=vm.runInContext('VentiVortex',sandbox)
  for(const fn of ['arrow','ground','behind','front','preview']){
    assert.equal(typeof api[fn],'function',`missing VentiVortex.${fn}`)
  }
  const spy={ground:0,behind:0,front:0}
  const origGround=api.ground,origBehind=api.behind,origFront=api.front
  api.ground=(...args)=>{spy.ground++;return origGround(...args)}
  api.behind=(...args)=>{spy.behind++;return origBehind(...args)}
  api.front=(...args)=>{spy.front++;return origFront(...args)}

  sandbox.draw(g,null,null,1/60,false)
  for(const frames of [20,48,48,48,48,48]){
    step(frames)
    sandbox.draw(g,null,null,1/60,false)
  }
  assert.ok(spy.ground>=6&&spy.behind>=6&&spy.front>=6,'all 3 depth passes should execute')
  step(40)
  assert.equal(g.vortices.length,0,'vortex should expire after 4.8s')
  assert.equal(a.hp,380,'all 12 pulses should deal 120 total damage')
  assert.equal(b.hp,380)
  assert.equal(c.hp,380)
  assert.equal(outside.hp,500)

  // Compatibility wrapper cyclone() still renders cleanly.
  assert.doesNotThrow(()=>sandbox.cyclone(400,300,69,0.5))
})
