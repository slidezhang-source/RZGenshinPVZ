'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

function createRenderSandbox(){
  const texts=[]
  const noop=()=>{}
  const grad=()=>({addColorStop:noop})
  const mockCtx=new Proxy({
    save:noop,restore:noop,scale:noop,translate:noop,rotate:noop,clearRect:noop,
    fillRect:noop,strokeRect:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,bezierCurveTo:noop,
    ellipse:noop,arc:noop,rect:noop,roundRect:noop,
    fill:noop,stroke:noop,clip:noop,
    fillText(text){texts.push(String(text))},strokeText:noop,drawImage:noop,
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
  return {sandbox,texts,rulesMod,engMod}
}

test('伤害与治疗飘字四舍五入显示整数，实际生效值与元素盾数值不变',()=>{
  const {sandbox,texts,rulesMod,engMod}=createRenderSandbox()
  const fx=vm.runInContext('fx',sandbox)

  // 1. Damage floats round half-up (including IEEE 754 artifact 50*1.15) and preserve immune text.
  const cases=[
    [12.4,'12'],
    [12.5,'13'],
    [50*1.15,'58'],
    [43.75,'44'],
    [0.4,'0'],
    [0.5,'1']
  ]
  for(const [damage,expected] of cases){
    fx.length=0;texts.length=0
    sandbox.effect('hit',{id:1,kind:'scout',x:4,row:2},{damage,element:'fire',aura:null,reaction:null,extraReaction:null})
    sandbox.advanceEffects(0)
    sandbox.paintLabels()
    assert.deepEqual(texts,[expected],`damage ${damage}`)
  }
  fx.length=0;texts.length=0
  sandbox.effect('hit',{id:2,kind:'scout',x:4,row:2},{damage:0,immune:true,element:'fire',aura:null,reaction:null,extraReaction:null})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['免疫'])

  // 2. Actual simulation damage on HP remains exact fractional value.
  const m={kind:'scout',hp:270,armor:0,stacks:0,aura:null}
  const exactRes=engMod.resolve(m,{damage:50*1.15})
  assert.equal(exactRes.damage,50*1.15)
  assert.equal(m.hp,270-50*1.15)
  const m2={kind:'scout',hp:270,armor:0,stacks:0,aura:null}
  assert.equal(engMod.resolve(m2,{damage:12.4}).damage,12.4)
  assert.equal(m2.hp,270-12.4)

  // 3. Same-frame merged hits sum exact values before rounding (12.4 + 12.4 = 24.8 -> 25).
  fx.length=0;texts.length=0
  const mergedTarget={id:3,kind:'scout',x:4,row:2}
  sandbox.effect('hit',mergedTarget,{damage:12.4,element:'fire',aura:null,reaction:null,extraReaction:null})
  sandbox.effect('hit',mergedTarget,{damage:12.4,element:'fire',aura:null,reaction:null,extraReaction:null})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['25'])

  // 4. Same-position hits whose rounded displayed damages match group cleanly.
  fx.length=0;texts.length=0
  sandbox.effect('hit',{id:10,kind:'scout',x:4,row:2},{damage:12.4,element:'fire',aura:null,reaction:null,extraReaction:null})
  sandbox.effect('hit',{id:11,kind:'scout',x:4,row:2},{damage:12.3,element:'fire',aura:null,reaction:null,extraReaction:null})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['12 ×2'])

  // 5. Hero healing rounds half-up instead of ceiling, actual HP stays exact; fractional shield rounds half-up.
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.5,rulesMod.levels[1])
  const u={id:20,kind:'ember',x:1,row:2,hp:200,maxHp:300,shield:0}
  const source={id:21,kind:'baizhu',x:0,row:2}
  u.hp+=15.4
  assert.equal(u.hp,215.4)
  for(const [restored,expected] of [[15.4,'+15'],[15.5,'+16'],[50*1.15,'+58']]){
    fx.length=0;texts.length=0
    sandbox.effect('heal',u,{restored,shield:0,source})
    sandbox.advanceEffects(0)
    sandbox.paintLabels()
    assert.deepEqual(texts,[expected],`heal ${restored}`)
  }
  fx.length=0;texts.length=0
  sandbox.effect('heal',u,{restored:0,shield:11.666666666666657,source})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['+12'])

  // 6. Rifle damage displays integer.
  fx.length=0;texts.length=0
  sandbox.effect('rifle',{id:30,kind:'musketeer',x:5,row:2},{x:1,row:2})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['−60'])

  const NatlanFX=vm.runInContext('NatlanFX',sandbox)
  const FontaineFX=vm.runInContext('FontaineFX',sandbox)

  // 7. Natlan enemy healing rounds half-up.
  const healEnemy=Object.entries(rulesMod.enemies).find(([,e])=>e.heal)?.[0]
  assert.ok(healEnemy,'expected a Natlan healing enemy')
  for(const [heal,expected] of [[15.4,'+15'],[15.5,'+16']]){
    texts.length=0
    NatlanFX.enemyStrike({kind:healEnemy,x:500,y:400,t:.2,data:{cells:[{x:4,row:2}],heal}})
    assert.deepEqual(texts,[expected],`natlan heal ${heal}`)
  }

  // 8. Fontaine self-damage rounds half-up (including IEEE 754 artifact 50*1.15).
  for(const [loss,expected] of [[50*1.15,'−58'],[15.4,'−15']]){
    texts.length=0
    FontaineFX.draw({
      time:1,units:[],droplets:[],salons:[],beams:[],bubbles:[],
      ftFx:[{kind:'selfLoss',x:2,row:2,start:.9,duration:.45,loss}]
    })
    assert.deepEqual(texts,[expected],`selfLoss ${loss}`)
  }

  // 9. Elemental ward damage (wardHit) still keeps decimals.
  fx.length=0;texts.length=0
  sandbox.effect('wardHit',{id:40,kind:'hammer',x:4,row:2},{damage:0,shield:'electro',spent:0.25,broken:false})
  sandbox.advanceEffects(0)
  sandbox.paintLabels()
  assert.deepEqual(texts,['−0.25'])
  assert.ok(g)
})
