'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

function createRenderSandbox(){
  const transforms=[]
  let cur={x:0,y:0,rot:0}
  const stack=[]
  const calls={fill:0,stroke:0,bezier:0}
  const noop=()=>{}
  const grad=()=>({addColorStop:noop})
  const mockCtx=new Proxy({
    save(){stack.push({...cur})},
    restore(){if(stack.length)cur=stack.pop()},
    scale:noop,
    translate(x,y){cur.x+=x;cur.y+=y;transforms.push({op:'translate',x:cur.x,y:cur.y})},
    rotate(a){cur.rot+=a;transforms.push({op:'rotate',rot:cur.rot,x:cur.x,y:cur.y})},
    clearRect:noop,fillRect:noop,strokeRect:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,
    bezierCurveTo(){calls.bezier++},
    ellipse:noop,arc:noop,rect:noop,roundRect:noop,
    fill(){calls.fill++},stroke(){calls.stroke++},clip:noop,
    fillText:noop,strokeText:noop,drawImage:noop,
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
  return {sandbox,calls,transforms,rulesMod,engMod,resetCur(){cur={x:0,y:0,rot:0};stack.length=0;transforms.length=0}}
}

test('行秋水帘剑：头顶召唤，梭形水柱沿直线向下斜飞向前方敌人中心，数值/ICD不变',()=>{
  const {sandbox,calls,transforms,rulesMod,engMod,resetCur}=createRenderSandbox()
  const X=vm.runInContext('X',sandbox),Y=vm.runInContext('Y',sandbox),cw=vm.runInContext('cw',sandbox)
  const g=new engMod.Game((type,u,data)=>sandbox.effect(type,u,data),()=>.5,rulesMod.levels[15])
  g.chooseTeam(['xingqiu','ningguang','ganyu','lisa','keqing','venti'])
  assert.equal(g.place('xingqiu',2,1),undefined)
  const u=g.at(2,1)
  g.start()

  // Stationary target: aimX equals target x exactly.
  const target=Object.assign(g.spawn(2,'scout'),{x:4.5,speed:0,hp:270})
  for(let i=0;i<72;i++)g.tick(1/60)
  assert.equal(g.arrows.length,1)
  const a=g.arrows[0]
  assert.ok(Math.abs(a.aimX-4.5)<1e-6,'stationary aimX should match target x')

  // Sample projectile positions at start, mid-flight, and near impact -> strictly collinear.
  const startX=X(a.origin)+6,startY=Y(a.row)-68
  const endX=X(a.aimX),endY=Y(a.row)-5
  const wantAngle=Math.atan2(endY-startY,endX-startX)
  assert.ok(wantAngle>0,'trajectory should angle downward from overhead to enemy center')

  const points=[]
  for(const frac of [0,.35,.7,1]){
    a.x=a.origin+(a.aimX-a.origin)*frac
    resetCur();calls.fill=0;calls.stroke=0;calls.bezier=0
    sandbox.projectile(a,g.time)
    assert.ok(calls.fill>0&&calls.stroke>0&&calls.bezier>0,'should draw fusiform water column')
    const rot=transforms.find(t=>t.op==='rotate')
    assert.ok(rot,'projectile should rotate along flight path')
    assert.ok(Math.abs(rot.rot-wantAngle)<1e-6,'angle should stay constant along straight line')
    points.push([rot.x,rot.y])
  }
  // Verify exact end point matches target center and all sampled points lie on the straight line.
  assert.ok(Math.hypot(points.at(-1)[0]-endX,points.at(-1)[1]-endY)<1e-6)
  for(const [px,py] of points){
    const cross=(px-startX)*(endY-startY)-(py-startY)*(endX-startX)
    assert.ok(Math.abs(cross)<1e-3,'point must lie on straight line from overhead to enemy center')
  }

  // Verify overhead summon ripple renders cleanly without error.
  resetCur()
  sandbox.advanceEffects(.05)
  sandbox.paintEffects()
  const shootRipple=transforms.find(t=>t.op==='translate'&&Math.abs(t.x-(X(u.x)+6))<1e-3&&Math.abs(t.y-(Y(u.row)-68))<1e-3)
  assert.ok(shootRipple,'overhead shoot ripple should render at (X(u.x)+6, Y(u.row)-68)')

  // Verify moving target intercepts predictively and keeps exact damage (10) & ICD (3).
  g.arrows.length=0
  target.x=5.0;target.speed=.4
  let a2
  for(let i=0;i<60;i++){
    g.tick(1/60)
    if(!a2&&g.arrows.length)a2=g.arrows[0]
  }
  const expectedAim=u.x+Math.max(.2,4.6-u.x)*rulesMod.heroes.xingqiu.speed/(rulesMod.heroes.xingqiu.speed+.4)
  assert.ok(a2&&Math.abs(a2.aimX-expectedAim)<.05,'moving target aimX should predict intercept')
  for(let i=0;i<40;i++)g.tick(1/60)
  assert.equal(target.hp,260,'exact damage 10 unchanged')
  // Shot 2 (index 1 under icd:3) applies no hydro aura; shot 1 (index 0) applied 0.5.
  assert.equal(target.aura,null,'2nd shot under icd:3 should not attach hydro')

  // Verify target-died-mid-flight fallback (a.x > a.aimX) renders horizontally at enemy center height.
  resetCur()
  a2.x=a2.aimX+0.8
  sandbox.projectile(a2,g.time)
  const fallbackRot=transforms.find(t=>t.op==='rotate')
  assert.ok(Math.abs(fallbackRot.rot)<1e-6&&Math.abs(fallbackRot.y-endY)<1e-6)
  assert.ok(cw>0)
})
