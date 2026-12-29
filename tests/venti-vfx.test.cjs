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

test('VentiVortex 渲染管线零报错覆盖风矢、聚怪、脉冲、消散且不改战斗数值',()=>{
  const {sandbox,calls,rulesMod,engMod}=createRenderSandbox()
  const baseStage=rulesMod.stage
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.01,{
    ...baseStage,budget:9999,firstWaveDelay:999,
    roster:['venti','ember']
  })
  g.chooseTeam(['venti'],'diluc')
  assert.equal(g.place('venti',2,0),undefined)
  g.start()

  const a=Object.assign(g.spawn(2,'scout'),{x:3.5,speed:0,hp:270})
  const b=Object.assign(g.spawn(3,'scout'),{x:4.2,speed:0,hp:270})
  const c=Object.assign(g.spawn(1,'scout'),{x:4.0,speed:0,hp:270})
  const outside=Object.assign(g.spawn(4,'scout'),{x:3.5,speed:0,hp:270})

  const step=n=>{
    for(let i=0;i<n;i++){
      sandbox.animationTime+=1/60
      g.tick(1/60)
    }
  }

  // Advance until the Storm Arrow is mid-flight.
  let sawArrow=false
  for(let i=0;i<120;i++){
    step(1)
    if(g.arrows.length===1){
      sawArrow=true
      const beforeFill=calls.fill,beforeStroke=calls.stroke
      sandbox.draw(g,null,null,1/60,false)
      assert.ok(calls.fill>beforeFill&&calls.stroke>beforeStroke,'arrow draw should emit canvas ops')
      break
    }
  }
  assert.ok(sawArrow,'expected Venti arrow in flight')

  // Advance until impact creates the Stormeye vortex.
  for(let i=0;i<120&&g.vortices.length===0;i++)step(1)
  assert.equal(g.vortices.length,1)
  const v=g.vortices[0]
  assert.ok(Math.abs(v.x-3.7)<1e-6,'vortex should spawn 0.2 tiles behind target')
  assert.equal(a.hp,260,'pulse 0 should deal 10 wind damage')
  assert.equal(b.row,2,'row 3 target should be pulled into row 2')
  assert.equal(c.row,2,'row 1 target should be pulled into row 2')
  assert.equal(outside.hp,270,'row 4 target should stay outside pull range')

  // Render at formation, mid-pulses, and dissipation + verify VentiVortex methods exist.
  const api=vm.runInContext('VentiVortex',sandbox)
  for(const fn of ['arrow','ground','behind','front','preview']){
    assert.equal(typeof api[fn],'function',`missing VentiVortex.${fn}`)
  }
  const spy={ground:0,behind:0,front:0}
  const origGround=api.ground,origBehind=api.behind,origFront=api.front
  api.ground=(...args)=>{spy.ground++;return origGround(...args)}
  api.behind=(...args)=>{spy.behind++;return origBehind(...args)}
  api.front=(...args)=>{spy.front++;return origFront(...args)}

  // Age ~0.05s (formation burst)
  sandbox.draw(g,null,null,1/60,false)
  // Step through remaining 1.95s sampling multiple frames including pulses and dissipation.
  for(const frames of [20,24,24,24,20]){
    step(frames)
    sandbox.draw(g,null,null,1/60,false)
  }
  assert.ok(spy.ground>=5&&spy.behind>=5&&spy.front>=5,'all 3 depth passes should execute')
  // Step past exact 2.0s vortex lifetime.
  step(20)
  assert.equal(g.vortices.length,0,'vortex should expire after 2.0s')
  assert.equal(a.hp,220,'all 5 pulses should deal 50 total damage')
  assert.equal(b.hp,220)
  assert.equal(c.hp,220)
  assert.equal(outside.hp,270)

  // Compatibility wrapper cyclone() still renders cleanly.
  assert.doesNotThrow(()=>sandbox.cyclone(400,300,69,0.5))
})
