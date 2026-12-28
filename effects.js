'use strict'

// All particles follow event-local time. Pausing, fast-forwarding and replaying
// effects never consume the combat RNG.
const clamp=n=>Math.min(1,Math.max(0,n))
const ease=t=>1-(1-clamp(t))**3
const fx=[]
const durations={
  natlanStrike:.48,  natlan:.62,solar:2.66,sumeruAttack:.4,fontaineAttack:.4,fontaineBuff:.45,clorindeShot:.25,clorindePierce:.45,deploy:.52,removed:.37,fallen:.65,death:.58,contact:.23,hit:.78,
  shoot:.28,bolt:.31,slash:.47,combo:.43,cut:.57,bloom:.61,
  blast:.79,meteor:1.04,phoenix:1.04,heal:.95,refresh:.84,jade:.64,
  break:.74,breach:.74,push:.51,income:1.22,
  rifle:.43,summon:.79,wardUp:.65,wardHit:.67,
  crane:.42,windDrop:.56,xiaoDash:.76,
  flame:.6,flare:.44,plant:.55,firework:.64,snow:.5,thunder:.95,tenko:.82,musou:Musou.duration,balemoon:Musou.balemoonDuration,jelly:.58,ripple:.84,
  cancel:.75,parry:.4,restore:.62,impact:.4,beam:.48
}
const plungeAt=.38
const plungeDelay=durations.xiaoDash*plungeAt
const reactionColors={
  融化:'#ffdc89',蒸发:'#ffe4b8',冻结:'#a6f5ff',感电:'#ddbbff',
  超导:'#bdc8ff',超载:'#ff9589',扩散:'#8cffdb',
  结晶:'#ffd77a',燃烧:'#ff9955',绽放:'#b2f98a',激化:'#d1f97c'
}
function effect(type,u,data){
  if(type==='hurt'){motionOf(u).hit=animationTime;return}
  if(!u || !durations[type])return
  const state=motionOf(u)
  if(type==='deploy')state.entry=animationTime
  if(type==='summon'||type==='rifle')state.cast=animationTime
  if(type==='wardHit'){
    state.hit=animationTime+(data.plunge?plungeDelay:0)
    const previous=fx.find(f=>f.type==='wardHit'&&f.id===u.id&&f.age<.42&&!!f.data.plunge===!!data.plunge&&f.data.columnCut===data.columnCut)
    if(previous){
      previous.data.spent+=data.spent
      previous.data.broken=data.broken
      previous.age=previous.t=0
      return
    }
  }
  const action=BattlePoses.release(type,u,data)
  if(action){
    const caster=type==='heal'?motionOf(data.source):state
    caster.cast=animationTime
    caster.action=action
    if(type==='combo'){
      caster.combo=data.burst
      caster.destination=data
    }
  }
  if(type==='hit'){
    state.hit=animationTime+(data.plunge?plungeDelay:0)
    // Include the splash damage of a reaction in its number, but keep
    // distinct reactions produced within the same frame visible.
    const previous=fx.find(f=>f.type==='hit'&&f.id===u.id&&f.age===0&&f.data.immune===data.immune&&!data.plunge&&f.data.columnCut===data.columnCut)
    if(previous&&(!data.reaction||!previous.data.reaction)){
      previous.data.damage+=data.damage
      if(data.reaction)Object.assign(previous.data,{reaction:data.reaction,extraReaction:data.extraReaction,aura:data.aura,element:data.element})
      return
    }
  }
  const x=X(u.x),y=Y(u.row)
  const f={type,id:u.id,x,y,kind:u.kind,age:0,t:0,data,action}
  if(data?.columnCut)f.age=Musou.rowAt-Musou.columnAt
  if(data?.plunge){
    f.age=-plungeDelay
    if(type==='push')state.plungeMotion=u.motion
  }
  if(type==='death')f.form=u.kind==='brute'&&u.enraged?'rage':enemies[u.kind].broken||u.kind
  fx.push(f)
}
function advanceEffects(dt){
  const cut=Musou.active()
  const hold=cut?Math.max(0,Math.min(dt,Musou.hitAt(cut)-cut.age)):0
  let count=0
  for(const f of fx){
    f.age+=f===cut?dt:dt-hold
    f.t=Math.max(0,f.age/durations[f.type])
    if(f.t<1)fx[count++]=f
  }
  fx.length=count
  layoutDamage()
}

// Resolve positions once per impact. A crowd can share a number when all
// targets at that position took the same damage from the same reaction.
function layoutDamage(){
  const numbers=fx.filter(f=>f.type==='hit'&&f.age>=0&&!f.grouped)
  const placed=numbers.filter(f=>f.labelX!=null && f.age<.54)
  const groups=new Map()
  for(const f of numbers){
    if(f.labelX!=null)continue
    const {damage,reaction,element}=f.data
    const key=[f.x,f.y,damage,element,f.data.immune,reaction?.name,f.data.extraReaction?.name].join('/')
    const first=groups.get(key)
    if(first){
      first.count++
      f.grouped=true
    }else{
      f.count=1
      groups.set(key,f)
    }
  }
  for(const f of groups.values()){
    const digits=String(Number(f.data.damage.toFixed(1))).length
    f.width=Math.max(f.data.extraReaction?112:f.data.reaction?60:40,digits*15+(f.count>1?44:4))
    f.labelX=f.x+54
    f.offsetY=0
    for(const dx of [54,-54,116,-116,0]){
      const center=f.x+dx
      if(center<53||center>1483)continue
      const overlaps=placed.some(p=>p.y===f.y && Math.abs(center-p.labelX)<(f.width+p.width)/2)
      if(!overlaps){
        f.labelX=center
        break
      }
    }
    f.offsetY=placed.some(p=>p.y===f.y&&Math.abs(f.labelX-p.labelX)<40)?30:0
    placed.push(f)
  }
}

// Tapered highlights, fragments and trails
function star(x,y,r,color){
  if(r<=0)return
  ctx.beginPath()
  ctx.moveTo(x,y-r)
  ctx.quadraticCurveTo(x+r*.09,y-r*.1,x+r*.76,y)
  ctx.quadraticCurveTo(x+r*.09,y+r*.1,x,y+r)
  ctx.quadraticCurveTo(x-r*.09,y+r*.1,x-r*.76,y)
  ctx.quadraticCurveTo(x-r*.09,y-r*.1,x,y-r)
  ctx.fillStyle=color
  ctx.fill()
}
function stroke(color,width){
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke()
}
function arc(x,y,rx,ry,angle,length,color,width,tilt=0){
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,tilt,angle,angle+length)
  stroke(color,width)
}
function polygon(points,color,edge,width=1.5){
  ctx.beginPath()
  ctx.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  ctx.closePath()
  ctx.fillStyle=color
  ctx.fill()
  if(edge)stroke(edge,width)
}
function ray(x,y,angle,length,width,color){
  const dx=Math.cos(angle),dy=Math.sin(angle)
  polygon([x+dy*width,y-dx*width,x+length*dx,y+length*dy,x-dy*width,y+dx*width],color)
}
function burst(t,radius,color,count=12){
  const travel=1-(1-t)**2
  for(let i=0;i<count;i++){
    const a=i*2.4+.4
    const d=(.15+.85*travel)*radius*(.78+.22*Math.sin(i*6.9))
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.78+30*t*t
    if(i%3===0)star(x,y,11*(1-t),'#fffef3')
    else ray(x,y,a+Math.PI,(1-t)*radius*.3,3*(1-t),i%2?color:'#fff8db')
  }
}
function gemShard(x,y,r,angle,color){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  polygon([0,-r,r*.37,0,0,r*.56,-r*.37,0],color,'#ffffffe0',1.25)
  polygon([0,-r,0,r*.56,-r*.37,0],'#ffffff9e')
  ctx.restore()
}
function shards(t,radius,color,n){
  for(let i=0;i<n;i++){
    const a=i*2.4
    const travel=radius*(.27+.73*ease(t))*(.8+.18*Math.cos(i*7))
    gemShard(Math.cos(a)*travel,Math.sin(a)*travel*.65+45*t*t,
      (8+(i%4)*4)*(1-t),a+t*4,color)
  }
}
function leaf(x,y,angle,r,color){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(-r,0)
  ctx.quadraticCurveTo(-.15*r,-r,r,0)
  ctx.quadraticCurveTo(.35*r,r,-r,0)
  ctx.fillStyle=color
  ctx.fill()
  ray(-r,0,0,1.7*r,1,'#fffecb')
  ctx.restore()
}
function petals(t,radius,color){
  for(let i=0;i<10;i++){
    const a=i*2.4+t*2.7
    const r=(.2+.8*ease(t))*radius
    leaf(r*Math.cos(a),r*Math.sin(a)*.58-23*t,a+1.2,11*(1-t*.7),i%2?color:'#edffbb')
  }
}
function meadowMotes(clock,harbor){
  for(let i=0;i<33;i++){
    const x=(i*373+clock*(7+i%4*3))%1560
    const y=170+(i*167%525)+Math.sin(clock*.87+i)*18
    const size=1.8+Math.sin(clock*2+i*4)*1.5
    if(harbor&&i%3===0)leaf(x,y,clock*.7+i,3*size,i%2?'#b4432299':'#ffe58abf')
    else if(i%4===0&&!harbor)leaf(x,y,clock+i,2*size,'#dff9a389')
    else star(x,y,size+1,'#fffec9c4')
  }
}
function seal(x,y,r,color,clock,flat=.36){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,flat)
  ctx.rotate(clock)
  arc(0,0,r,r,0,tau,color,2)
  for(let i=0;i<6;i++){
    ctx.rotate(tau/6)
    arc(0,0,r*.86,r*.86,.08,.88,color,2)
    diamond(r,0,5,'#fffdda')
    ray(r*.87,0,Math.PI,11,2.5,color)
  }
  ctx.restore()
}
function heroCircle(h,clock,charge,follow){
  arc(0,38,45,10,0,tau,h.color+'ce',2)
  arc(0,38,45,10,clock*1.5,1.3,'#fffce1',2.5)
  if(charge||follow)seal(0,38,51+follow*8,h.color,clock*2,.28)
}
function chargeEffect(kind,color,t,clock,action){
  ctx.save()
  const [dx,dy]=releaseOffset(kind,kind==='tighnari'||kind==='lyney'?'普攻':action==='起手'?'满弓':action)
  ctx.translate(dx,dy)
  glow(0,0,12+t*26,color)
  const radius=28-t*16
  for(let i=0;i<6;i++){
    const angle=i*tau/6+clock*3
    const distance=radius+((i/6-clock*1.8)%1+1)%1*26
    const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance
    if(kind==='ganyu')gemShard(x,y,6,angle, color)
    else ray(x,y,angle,13,2.8,'#ffeb89')
  }
  star(0,0,9+17*t,'#fff')
  ctx.restore()
}
function windReady(phase){
  for(let i=0;i<2;i++){
    const t=(phase+i*.5)%1
    arc(0,30-75*t,53,14,phase*7,3.7,'#adffed',2)
    leaf(49*Math.sin(phase*4+i),30-75*t,phase,7,'#67fbd7')
  }
}
function musicNotes(elapsed){
  ctx.save()
  ctx.globalAlpha=clamp((.52-elapsed)*6)
  for(let i=0;i<2;i++){
    const a=elapsed*7+i
    const x=32+i*13+Math.sin(a)*6
    const y=-10-elapsed*91-12*i
    oval(x,y,5,3.8,'#caffd4')
    ctx.beginPath()
    ctx.moveTo(x+4,y)
    ctx.lineTo(x+4,y-16)
    ctx.quadraticCurveTo(x+14,y-10,x+12,y-7)
    stroke('#dcffed',2.4)
  }
  ctx.restore()
}

function ward(u,phase,hit){
  if(u.jade){
    const a=phase*1.8
    polygon([0,-78,49,-55,54,15,0,43,-54,15,-49,-55],'#ffbb2919','#ffbd31',3)
    for(let i=0;i<4;i++){
      const x=Math.cos(a+i*Math.PI/2)*55
      const y=Math.sin(a+i*Math.PI/2)*14+8
      gemShard(x,y,10,0,'#ffc340')
    }
  }
  if(u.shield){
    const color=u.kind==='noelle'?'#ffe082':'#7fffd1'
    const radius=57+hit*6+Math.sin(phase*2)*1.5
    ctx.save()
    ctx.translate(0,-16)
    const tint=ctx.createRadialGradient(0,0,12,0,0,radius)
    tint.addColorStop(0,color+'00')
    tint.addColorStop(.75,color+'0b')
    tint.addColorStop(1,color+'67')
    oval(0,0,radius,radius,tint)
    stroke(color,2.2)
    for(let i=0;i<3;i++){
      const angle=phase*1.3+i*tau/3
      arc(0,0,radius-4,radius-4,angle,.7,'#ffffdf',2.2)
      star(radius*Math.cos(angle),radius*Math.sin(angle),8,'#fff')
    }
    ctx.restore()
  }
  if(hit)glow(45,-10,31*hit,'#ffdc61')
}
function rageAura(phase){
  for(let i=0;i<6;i++){
    const t=(phase*.29+i/6)%1
    const x=45*Math.sin(i*8)+t*18
    ray(x,33-t*71,-1.17,28*(1-t),6*(1-t),'#ff431aad')
    star(x,33-t*71,6*(1-t),'#ffd24a')
  }
}
function conductArmor(phase){
  for(let i=0;i<3;i++){
    const a=phase*1.6+i*tau/3
    gemShard(Math.sin(a)*46,15+Math.cos(a)*12,9,a,'#bc81ff')
  }
}
function electricArc(phase){
  const jolt=Math.sin(Math.floor(phase*5))*7
  ctx.beginPath()
  ctx.moveTo(-42,-28)
  ctx.lineTo(-32,-8+jolt)
  ctx.lineTo(-14,-21)
  ctx.lineTo(-6,2)
  ctx.lineTo(12,jolt)
  ctx.lineTo(19,13)
  ctx.lineTo(40,-14)
  stroke('#7638e3bd',6)
  stroke('#eaffff',2)
  star(40,-14,8,'#fff')
}
function crystalPrison(stone,phase){
  const color=stone?'#d99946':'#73e7ff'
  const edge=stone?'#ffe290':'#edffff'
  polygon([-40,26,-47,-20,-26,-67,10,-78,41,-52,48,15,28,35,-16,35],color+'61',edge,2)
  polygon([-40,26,-47,-20,-26,-67,-12,-21],edge+'75')
  polygon([41,-52,48,15,28,35,20,-9],edge+'71')
  for(let i=-2;i<=2;i++){
    const x=18*i
    const h=15+i*i*7
    polygon([x-11,34,x-8,24-h,x+2,18-h,x+11,29,x+8,36],color+'bf',edge)
    ray(x-6,26-h,-.2,9,2,'#fff')
  }
  if(!stone)star(39,-45,10+Math.sin(phase*2)*4,'#fff')
}

// A curved blade with a bright leading edge and transparent inner wake.
function crescent(x,y,w,h,angle,color){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  const light=ctx.createLinearGradient(0,-h,0,h)
  light.addColorStop(0,color+'00')
  light.addColorStop(.58,color+'be')
  light.addColorStop(1,'#fcffff')
  ctx.beginPath()
  ctx.moveTo(-w,0)
  ctx.bezierCurveTo(-.35*w,h,1.16*w,h, .75*w,-h)
  ctx.bezierCurveTo(1.5*w,.8*h,-.22*w,1.72*h,-w,0)
  ctx.fillStyle=light
  ctx.fill()
  stroke('#ffffffc4',1.3)
  ctx.restore()
}

function cyclone(x,y,radius,phase){
  ctx.save()
  ctx.translate(x,y)
  const a=phase*9
  for(let i=0;i<5;i++){
    const r=radius*(.33+i*.19)
    const height=radius*(.48-i*.29)
    const offset=Math.sin(a+i*.7)*radius*.14
    const start=a+i*1.7
    arc(offset,height,r,r*.28,start,4.5,'#08b99772',r*.2,-.14)
    arc(offset,height,r,r*.28,start,3.9,i%2?'#cafff7':'#52ffd4',r*.089,-.14)
    arc(offset,height,r,r*.28,start,2.3,'#fff',1.6,-.14)
    leaf(r*Math.cos(start),height+r*.3*Math.sin(start),start,7,'#a2ffd2')
  }
  ctx.restore()
}
function drawBolt(dx,dy,t){
  const length=Math.hypot(dx,dy)
  const segments=Math.max(5,Math.ceil(length/17))
  const step=length/segments
  let seed=137+Math.floor(t*8)
  // A stable shape per flash, independent of the combat RNG and frame rate.
  const noise=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.save()
  ctx.rotate(Math.atan2(dy,dx))
  ctx.beginPath()
  ctx.moveTo(0,0)
  for(let i=1;i<segments;i++){
    const x=step*(i+noise()*.86-.43)
    const y=(noise()-.5)*23+Math.sin(i*1.43)*5
    ctx.lineTo(x,y)
    if(noise()<.22){
      const sign=y<0?-1:1
      ctx.lineTo(x+7,y+sign*9)
      ctx.lineTo(x+4,y+sign*12)
      ctx.lineTo(x+9+noise()*14,y+sign*(16+noise()*12))
      ctx.moveTo(x,y)
    }
  }
  ctx.lineTo(length,0)
  stroke('#741de846',10)
  stroke('#a43fffcb',4.4)
  stroke('#fff2ff',1.45)
  glow(0,0,24,'#ad4eff')
  glow(length,0,32,'#b75aff')
  ctx.restore()
}
function projectile(a,clock){
  const travelled=(a.x-a.origin)*cw
  // Ease the visual launch point into the existing trajectory. Collision always
  // uses the projectile's unmodified world position.
  const blend=clamp(1-travelled/cw)
  const [handX,handY]=blend?castPoint(a.kind,motionOf(a.source).action||'普攻'):[0,0]
  const x=X(a.x)+13+(handX-13)*blend,y=Y(a.row)-9+(handY+2)*blend
  if(a.kind==='venti'){
    cyclone(x,y,30,clock)
    return
  }
  ctx.save()
  ctx.translate(x,y)
  ctx.beginPath()
  ctx.rect(-Math.max(0,travelled-12),-38,travelled+56,76)
  ctx.clip()
  if(a.kind==='wanderer'){
    SumeruFX.windBlade(a.pierce,clock)
    ctx.restore()
    return
  }
  const fish=a.kind==='kokomi'
  const water=fish||a.kind==='xingqiu'
  const ice=a.kind==='ganyu'
  const tint=heroes[a.kind]?.sumeru?heroes[a.kind].color:water?'#29a5ff':ice?'#74eaff':'#ff5710'
  const trail=ctx.createLinearGradient(-111,0,4,0)
  trail.addColorStop(0,tint+'00')
  trail.addColorStop(.8,tint+'d9')
  trail.addColorStop(1,'#fff')
  for(let i=0;i<3;i++){
    const wave=(i-1)*Math.sin(clock*25)*13
    ctx.beginPath()
    ctx.moveTo(-112,wave*1.35)
    ctx.quadraticCurveTo(-46,-wave,0,0)
    stroke(trail,i===1?11:3.2)
  }
  glow(0,0,26,tint)
  if(fish){
    const sway=4*Math.sin(clock*25)
    polygon([-12,0,-31,-12+sway,-26,sway,-31,12+sway],'#55ceff','#f4ffff')
    polygon([6,-6,-10,-15,-6,-4],'#c7fcff','#fff')
    oval(1,0,17,9,'#48caff')
    arc(1,0,17,9,0,tau,'#eaffff',2)
    oval(8,-2,2.4,2.4,'#2858ac')
    star(-4,-1,5,'#fff')
    for(let i=0;i<4;i++)arc(-40-i*16,10*Math.sin(i*4+clock*15),3,3,0,tau,'#b5faff',1.4)
  }else if(water){
    polygon([-44,-6,0,-6,23,0,0,6,-44,6],'#79e5ff','#fff')
    ray(-44,0,0,60,3,'#2787ec')
    box(-61,-2,19,4,2,'#c6ffff')
    polygon([-46,0,-51,-13,-40,-6,-40,6,-51,13],'#4abff9','#fff')
    diamond(-43,0,5,'#ffffd7')
    for(let i=1;i<=4;i++)oval(-18*i,Math.sin(clock*22+i*4)*11,4-i*.4,2,'#e6faff')
  }else{
    ray(10,0,Math.PI,91,4,'#fff8cb')
    polygon([18,0,-10,-10,-4,0,-10,10],a.kind==='tighnari'?'#b5ff56':ice?'#adfdff':'#ffad32','#fff')
    for(let i=0;i<5;i++){
      const px=-16*i-8,py=Math.cos(i*4+clock*18)*9
      if(ice)star(px,py,5,'#fff')
      else ray(px,py,Math.PI+.18*Math.sin(clock*25+i),13,3,'#ffda54')
    }
  }
  ctx.restore()
}

function iceFlower(t,r){
  const scale=.25+.75*ease(t*2)
  ctx.save()
  ctx.rotate(t*.56)
  for(let i=0;i<6;i++){
    ctx.rotate(tau/6)
    const length=scale*r
    polygon([0,-6,length*.74,-10,length,0,length*.74,10,0,6],'#53c1ff7a','#cfffff')
    ray(0,0,0,length,3,'#f8ffff')
    for(const side of [-1,1])ray(length*.51,0,.72*side,length*.31,3,'#e7ffff')
    gemShard(length*.87,0,10,tau/4,'#69ddff')
  }
  ctx.restore()
  shards(t,r*1.15,'#67deff',12)
}

function explosion(t,radius){
  const r=ease(t*1.6)*radius
  glow(0,0,r,'#ff671d')
  for(let i=0;i<9;i++){
    const a=i*2.4
    const size=(.23+.08*Math.sin(i))*(1-t)*radius
    const x=Math.cos(a)*r*.58,y=Math.sin(a)*r*.46-t*30
    oval(x,y,size,size,'#f550248e')
    oval(x,y-size*.2,size*.72,size*.72,'#ffb632d9')
    star(x,y,size*.8,'#fff5a0')
  }
  // The four-leaf sparks echo the clover on Klee's hat.
  for(let i=0;i<6;i++){
    const angle=i*tau/6+.38*t
    ctx.save()
    ctx.translate(r*Math.cos(angle)*.8,r*Math.sin(angle)*.61)
    ctx.rotate(angle+t*1.6)
    const size=6*(1-t)
    for(let j=0;j<4;j++){
      ctx.rotate(Math.PI/2)
      oval(size,0,size,size*.81,'#ff6c23')
      stroke('#fff2bd',1.4)
    }
    diamond(0,0,size,'#fff')
    ctx.restore()
  }
  arc(0,15,r,r*.7,0,tau,'#fffca8',5*(1-t))
  burst(t,radius*1.19,'#ff480e',24)
}

const ZhongliMeteor=(()=>{
  const monolithFaces=(()=>{
    const norm=([x,y,z])=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    const axes=[
      [[0,0,1],[1,0,0]],[[0,0,-1],[-1,0,0]],
      [[1,0,0],[0,0,-1]],[[-1,0,0],[0,0,1]],
      [[0,1,0],[1,0,0]],[[0,-1,0],[1,0,0]]
    ]
    const list=[]
    // 6 thick octagonal obsidian armor slabs around the molten core.
    const h=.82,m=.44,d=.76,th=.11,bs=.84
    const oct=[[ -m,-h],[m,-h],[h,-m],[h,m],[m,h],[-m,h],[-h,m],[-h,-m]]
    axes.forEach(([n,u],idx)=>{
      const v=cross(n,u)
      const pt=(px,py,pd)=>[
        n[0]*pd+u[0]*px+v[0]*py,
        n[1]*pd+u[1]*px+v[1]*py,
        n[2]*pd+u[2]*px+v[2]*py
      ]
      list.push({
        kind:'plate',n,u,v,d,glyph:idx%3,idx,
        base:oct.map(([px,py])=>pt(px,py,d)),
        outer:oct.map(([px,py])=>pt(px*bs,py*bs,d+th)),
        center:pt(0,0,d+th*.5),
        spin:[u[0]*.7+v[0]*.7,u[1]*.7+v[1]*.7,u[2]*.7+v[2]*.7]
      })
    })
    // 8 chamfered corner blocks completing the iconic Planet Befall polyhedron.
    for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
      const n=norm([sx,sy,sz])
      const ref=Math.abs(n[1])<.9?[0,1,0]:[1,0,0]
      const u=norm(cross(ref,n)),v=cross(n,u)
      const cr=.37,cd=.96,cth=.08,cb=.76
      const tri=[]
      for(let i=0;i<6;i++){
        const a=i*tau/6+((sx*sy*sz)>0?.26:-.26)
        const rr=i%2?cr*.92:cr*1.12
        tri.push([Math.cos(a)*rr,Math.sin(a)*rr])
      }
      const pt=(px,py,pd)=>[
        n[0]*pd+u[0]*px+v[0]*py,
        n[1]*pd+u[1]*px+v[1]*py,
        n[2]*pd+u[2]*px+v[2]*py
      ]
      list.push({
        kind:'corner',n,u,v,d:cd,idx:list.length,
        base:tri.map(([px,py])=>pt(px,py,cd)),
        outer:tri.map(([px,py])=>pt(px*cb,py*cb,cd+cth)),
        center:pt(0,0,cd+cth*.5),
        spin:norm([v[0]-u[0],v[1]-u[1],v[2]-u[2]])
      })
    }
    return list
  })()

  function vortexOffset(cx,cy){
    const ox=cx>1180?-118:118
    const targetVy=Math.max(158,cy-196)
    return [ox,targetVy-cy]
  }

  function rotVec(p,rx,ry,rz){
    let [x,y,z]=p
    const cx=Math.cos(rx),sx=Math.sin(rx)
    let ny=y*cx-z*sx,nz=y*sx+z*cx;y=ny;z=nz
    const cy=Math.cos(ry),sy=Math.sin(ry)
    let nx=x*cy+z*sy;nz=-x*sy+z*cy;x=nx;z=nz
    const cz=Math.cos(rz),sz=Math.sin(rz)
    nx=x*cz-y*sz;ny=x*sz+y*cz;x=nx;y=ny
    return [x,y,z]
  }

  function shadeHex(hex,factor){
    const n=parseInt(hex.slice(1),16)
    const r=clamp(((n>>16)&255)*factor/255)*255|0
    const g=clamp(((n>>8)&255)*factor/255)*255|0
    const b=clamp((n&255)*factor/255)*255|0
    return 'rgb('+r+','+g+','+b+')'
  }

  // Dark-core gold-rimmed obsidian flakes seen orbiting Zhongli's splash meteor.
  function drawObsidianFlake(x,y,size,angle,alpha=1){
    if(alpha<=.01||size<=.5)return
    ctx.save()
    ctx.globalAlpha*=clamp(alpha)
    ctx.translate(x,y)
    ctx.rotate(angle)
    const s=size,h=size*.76
    ctx.beginPath()
    ctx.moveTo(-s*.85,-h*.45)
    ctx.lineTo(s*.75,-h*.95)
    ctx.lineTo(s*.95,h*.55)
    ctx.lineTo(-s*.65,h*.85)
    ctx.closePath()
    ctx.fillStyle='#241108'
    ctx.fill()
    ctx.strokeStyle='#ffb932'
    ctx.lineWidth=Math.max(1.2,size*.22)
    ctx.stroke()
    ctx.strokeStyle='#fff4b8'
    ctx.lineWidth=Math.max(.6,size*.08)
    ctx.stroke()
    ctx.restore()
  }

  // Soft painterly swept cloud arc replacing hard oval blobs.
  function cloudRibbon(r,start,span,thickness,color,lobeSeed){
    const steps=16
    ctx.beginPath()
    for(let i=0;i<=steps;i++){
      const p=i/steps
      const env=Math.sin(p*Math.PI)
      const billow=1+.34*Math.sin(p*9.5+lobeSeed)+.18*Math.cos(p*17-lobeSeed*2)
      const rr=r+thickness*env*billow
      const a=start+span*p
      const x=Math.cos(a)*rr,y=Math.sin(a)*rr*.93
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    for(let i=steps;i>=0;i--){
      const p=i/steps
      const env=Math.sin(p*Math.PI)
      const rr=r-thickness*.38*env*(.75+.25*Math.sin(p*11+lobeSeed))
      const a=start+span*p
      ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr*.93)
    }
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }

  // Swirling painterly golden-umber cloud nebula framing the meteor.
  function drawVortex(x,y,scale,spin,alpha,flash=0){
    if(alpha<=.01||scale<=.02)return
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(scale,scale)
    ctx.globalAlpha*=clamp(alpha)

    // 1. Wide atmospheric warm glow anchoring the vortex in the sky.
    const haze=ctx.createRadialGradient(0,0,10,0,0,162)
    haze.addColorStop(0,'rgba(255,250,210,'+(.95+flash*.05)+')')
    haze.addColorStop(.26,'rgba(255,206,82,.76)')
    haze.addColorStop(.52,'rgba(196,108,22,.44)')
    haze.addColorStop(.78,'rgba(88,38,12,.22)')
    haze.addColorStop(1,'rgba(36,15,6,0)')
    oval(0,0,162,152,haze)

    // 2. Outer dramatic swept dark-umber dust plumes (painterly ribbons, not donuts).
    ctx.save()
    ctx.rotate(spin*.42)
    const outerDefs=[
      [104,-.3,1.55,34,'#34180b'],
      [108,1.2,1.65,30,'#4b2310'],
      [100,2.7,1.48,36,'#2f1509'],
      [106,4.2,1.60,32,'#552811'],
      [112,5.3,1.10,24,'#3d1c0d']
    ]
    for(let i=0;i<outerDefs.length;i++){
      const [r,st,sp,th,col]=outerDefs[i]
      cloudRibbon(r,st,sp,th,col,i*2.3+spin*.6)
      // Golden sunlit inner belly rim-lit by the meteor core.
      cloudRibbon(r-4,st+.12,sp*.78,th*.36,'rgba(232,140,26,.68)',i*2.3+spin*.6)
    }
    ctx.restore()

    // 3. Soft feathered mid-ring billowing dark smoke puffs blended into the ribbons.
    ctx.save()
    ctx.rotate(-spin*.58)
    for(let i=0;i<10;i++){
      const a=i*tau/10+.22
      const d=92+Math.sin(i*3.1+spin)*10
      const pr=34+(i%3)*10
      const px=Math.cos(a)*d,py=Math.sin(a)*d*.92
      const puff=ctx.createRadialGradient(px,py,4,px,py,pr)
      puff.addColorStop(0,'rgba(78,36,14,.74)')
      puff.addColorStop(.55,'rgba(128,62,18,.42)')
      puff.addColorStop(1,'rgba(78,36,14,0)')
      oval(px,py,pr,pr*.86,puff)
    }
    ctx.restore()

    // 4. Sweeping incandescent amber-gold inner vortex ribbons.
    ctx.save()
    ctx.rotate(spin*.95)
    for(let i=0;i<7;i++){
      const a=i*tau/7
      const r=72+(i%3)*10
      cloudRibbon(r,a,1.22,12+(i%2)*5,'rgba(255,196,52,.78)',i*1.9)
      cloudRibbon(r-3,a+.14,.78,5,'rgba(255,248,196,.90)',i*1.9)
    }
    ctx.restore()

    // 5. Outer jagged ink-gold wisps echoing the splash art's torn cloud edges.
    ctx.save()
    ctx.rotate(spin*.28)
    for(let i=0;i<6;i++){
      const a=i*tau/6-.35
      cloudRibbon(124,a,.62,10,'rgba(52,24,10,.65)',i*3.7)
      arc(0,0,128,119,a+.05,.42,'rgba(218,132,28,.62)',2.2)
    }
    ctx.restore()

    // 6. Blinding white-cream-gold center core behind the meteor monolith.
    const coreR=80+flash*32
    const core=ctx.createRadialGradient(0,0,4,0,0,coreR)
    core.addColorStop(0,'rgba(255,255,246,'+(.98+flash*.02)+')')
    core.addColorStop(.36,'rgba(255,234,146,.88)')
    core.addColorStop(.70,'rgba(246,162,36,.40)')
    core.addColorStop(1,'rgba(235,122,18,0)')
    oval(0,0,coreR,coreR,core)

    // Sharp radial spear streaks shooting outward through the cloud ring.
    for(let i=0;i<10;i++){
      const a=i*tau/10+spin*.38+Math.sin(i*4.3)*.22
      const start=54+(i%3)*16
      const len=32+(i%4)*15+flash*20
      ray(Math.cos(a)*start,Math.sin(a)*start,a,len,2.4+(i%2)*1.1,i%3?'#ffe68a':'#ffffff')
    }

    // Orbiting obsidian-gold flakes suspended in the vortex.
    for(let i=0;i<7;i++){
      const a=i*tau/7+spin*1.05
      const d=86+(i%3)*18
      drawObsidianFlake(Math.cos(a)*d,Math.sin(a)*d*.91,6+(i%3)*2.4,a*1.7+spin,0.92)
    }
    ctx.restore()
  }

  // Draw recessed perspective-locked Liyue geometric geo glyphs onto a face plate.
  function drawFaceGlyph(proj,variant,heat){
    const strokePath=(pts,close=false)=>{
      ctx.beginPath()
      ctx.moveTo(pts[0][0],pts[0][1])
      for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
      if(close)ctx.closePath()
    }
    const glowColor=heat>.6?'#fff4a6':'#ffaa1e'
    const coreColor=heat>.5?'#ffffff':'#fff6c2'
    const drawLines=(list,close,wDark,wGlow,wCore)=>{
      ctx.lineJoin='round';ctx.lineCap='round'
      for(const pts of list){
        strokePath(pts,close)
        ctx.strokeStyle='#241108cc';ctx.lineWidth=wDark;ctx.stroke()
      }
      for(const pts of list){
        strokePath(pts,close)
        ctx.strokeStyle=glowColor;ctx.lineWidth=wGlow;ctx.stroke()
      }
      for(const pts of list){
        strokePath(pts,close)
        ctx.strokeStyle=coreColor;ctx.lineWidth=wCore;ctx.stroke()
      }
    }
    if(variant===0){
      // Nested glowing square frame with blazing central geo lozenge.
      const sq=[proj(-.40,-.40),proj(.40,-.40),proj(.40,.40),proj(-.40,.40)]
      const dm=[proj(0,-.24),proj(.24,0),proj(0,.24),proj(-.24,0)]
      drawLines([sq],true,5.2,3.4,1.6)
      strokePath(dm,true)
      ctx.fillStyle='#ffcb3c';ctx.fill()
      ctx.strokeStyle='#fffbe2';ctx.lineWidth=1.5;ctx.stroke()
      drawLines([
        [proj(-.40,0),proj(-.24,0)],[proj(.24,0),proj(.40,0)],
        [proj(0,-.40),proj(0,-.24)],[proj(0,.24),proj(0,.40)]
      ],false,4.2,2.6,1.2)
    }else if(variant===1){
      // Notched Liyue corner-fret frame with central vertical geo seal bar.
      const paths=[
        [proj(-.42,-.18),proj(-.42,-.42),proj(-.18,-.42)],
        [proj(.18,-.42),proj(.42,-.42),proj(.42,-.18)],
        [proj(.42,.18),proj(.42,.42),proj(.18,.42)],
        [proj(-.18,.42),proj(-.42,.42),proj(-.42,.18)],
        [proj(-.20,-.20),proj(.20,-.20),proj(.20,.20),proj(-.20,.20),proj(-.20,-.20)],
        [proj(0,-.34),proj(0,.34)]
      ]
      drawLines(paths,false,4.6,3.0,1.4)
    }else{
      // Angular molten diagonal rune fissure with twin glowing geo rectangles.
      const paths=[
        [proj(-.44,-.24),proj(-.10,-.24),proj(.10,.24),proj(.44,.24)],
        [proj(-.26,.12),proj(-.08,.12),proj(-.08,.36),proj(-.26,.36),proj(-.26,.12)],
        [proj(.08,-.36),proj(.26,-.36),proj(.26,-.12),proj(.08,-.12),proj(.08,-.36)]
      ]
      drawLines(paths,false,4.8,3.2,1.5)
    }
  }

  // True 3D-rotated chamfered obsidian-gold cube monolith with blazing molten core.
  function drawMonolith(x,y,radius,rx,ry,rz,heat=0,shatter=0,alpha=1){
    if(radius<=1||alpha<=.01)return
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha*=clamp(alpha)

    const fov=4.6
    const project=p=>{
      const q=rotVec(p,rx,ry,rz)
      const s=radius*fov/(fov-q[2])
      return [q[0]*s,q[1]*s,q[2]]
    }

    // 1. Intense blazing golden halo & white-hot interior molten core peeking through seams.
    const coreScale=1+.45*heat+shatter*.55
    const halo=ctx.createRadialGradient(0,0,radius*.12,0,0,radius*1.85*coreScale)
    halo.addColorStop(0,'rgba(255,255,238,'+clamp(.96-shatter*.2)+')')
    halo.addColorStop(.28,'rgba(255,212,68,'+clamp(.85-shatter*.25)+')')
    halo.addColorStop(.58,'rgba(235,120,16,'+clamp(.40-shatter*.2)+')')
    halo.addColorStop(1,'rgba(180,62,8,0)')
    oval(0,0,radius*1.85*coreScale,radius*1.85*coreScale,halo)

    // Solid inner glowing core sphere visible in every crack between obsidian plates.
    const innerR=radius*(.83+shatter*.16)
    if(innerR>2){
      const core=ctx.createRadialGradient(-innerR*.18,-innerR*.18,innerR*.08,0,0,innerR)
      core.addColorStop(0,'#ffffff')
      core.addColorStop(.45,'#fff19e')
      core.addColorStop(.78,'#ffb422')
      core.addColorStop(1,'#c9570c')
      oval(0,0,innerR,innerR,core)
    }

    // 2. Depth-sort all 14 beveled obsidian armor pieces.
    const light=rotVec([-.52,-.68,.52],0,0,0)
    const lLen=Math.hypot(...light)
    light[0]/=lLen;light[1]/=lLen;light[2]/=lLen

    const items=[]
    for(const f of monolithFaces){
      const rn=rotVec(f.n,rx,ry,rz)
      if(shatter<=0&&rn[2]<-.22)continue
      const push=shatter*(f.kind==='plate'?1.12:1.42)*(0.78+.32*Math.sin(f.idx*2.3+1))
      const dx=f.n[0]*push,dy=f.n[1]*push,dz=f.n[2]*push
      const tumble=shatter*(1.65+(f.idx%4)*.48)*(f.idx%2?1:-1)
      const xform=p=>{
        if(shatter<=.001)return p
        const c=[p[0]-f.center[0],p[1]-f.center[1],p[2]-f.center[2]]
        const t=rotVec(c,tumble*f.spin[0],tumble*f.spin[1],tumble*f.spin[2])
        return [t[0]+f.center[0]+dx,t[1]+f.center[1]+dy,t[2]+f.center[2]+dz]
      }
      const rc=project(xform(f.center))
      items.push({f,rn,z:rc[2],xform})
    }
    items.sort((a,b)=>a.z-b.z)

    // 3. Paint beveled dark obsidian slabs with blazing molten-gold seams & carved runes.
    for(const {f,rn,xform} of items){
      const ndl=Math.max(0,rn[0]*light[0]+rn[1]*light[1]+rn[2]*light[2])
      const rim=Math.pow(clamp(1-Math.abs(rn[2])),2.1)
      const basePts=f.base.map(p=>project(xform(p)))
      const outPts=f.outer.map(p=>project(xform(p)))

      const poly=(pts,fill,strokeCol,lw)=>{
        ctx.beginPath()
        ctx.moveTo(pts[0][0],pts[0][1])
        for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
        ctx.closePath()
        if(fill){ctx.fillStyle=fill;ctx.fill()}
        if(strokeCol){ctx.strokeStyle=strokeCol;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke()}
      }

      // Bevel skirt: darker obsidian edge outlined with blazing golden crack glow.
      const skirtBase=f.kind==='plate'?'#3b1c0e':'#2c140a'
      const skirtCol=shadeHex(skirtBase,.75+ndl*.55)
      poly(basePts,skirtCol,'#ffb82e',Math.max(1.8,radius*.042*(1+heat*.4)))

      // Subtle glowing inner-wall highlight when tilted.
      poly(basePts,null,'#fff2a6',Math.max(.8,radius*.015*(1+heat*.5)))

      // Outer lit armor face with diagonal molten-bronze to deep-obsidian gradient.
      const cA=f.kind==='plate'
        ? shadeHex('#bd6d24',.46+ndl*.72+heat*.22)
        : shadeHex('#8f4c1a',.42+ndl*.65+heat*.18)
      const cB=shadeHex('#2b1409',.78+ndl*.38+rim*.32)
      const p0=outPts[0],pMid=outPts[Math.floor(outPts.length/2)]
      const grad=ctx.createLinearGradient(p0[0],p0[1],pMid[0],pMid[1])
      grad.addColorStop(0,cA)
      grad.addColorStop(.55,shadeHex('#5d3015',.75+ndl*.55))
      grad.addColorStop(1,cB)
      poly(outPts,grad,rim>.45||heat>.45?'#ffe278':'#d98720',Math.max(1.3,radius*.026))

      // Specular inner rim edge on the sunlit plate side + chisel bevel ridge.
      if(f.kind==='plate'){
        const faceProj=(px,py)=>project(xform([
          f.n[0]*(f.d+.115)+f.u[0]*px*.86+f.v[0]*py*.86,
          f.n[1]*(f.d+.115)+f.u[1]*px*.86+f.v[1]*py*.86,
          f.n[2]*(f.d+.115)+f.u[2]*px*.86+f.v[2]*py*.86
        ]))
        // Recessed stone bevel highlight frame giving slabs real chiseled weight.
        const bevelPts=[faceProj(-.58,-.30),faceProj(-.58,-.58),faceProj(-.30,-.58)]
        ctx.beginPath();ctx.moveTo(bevelPts[0][0],bevelPts[0][1])
        ctx.lineTo(bevelPts[1][0],bevelPts[1][1]);ctx.lineTo(bevelPts[2][0],bevelPts[2][1])
        ctx.strokeStyle=rn[2]>-.02?'rgba(255,214,120,.58)':'rgba(255,180,68,.38)'
        ctx.lineWidth=1.5;ctx.stroke()
        if(rn[2]>-.02||shatter>.05)drawFaceGlyph(faceProj,f.glyph,Math.max(heat,shatter))
      }else if(f.kind==='corner'&&(rn[2]>.12||shatter>.08)){
        // Small glowing golden diamond boss inlaid on corner blocks.
        const c=project(xform([f.n[0]*(f.d+.095),f.n[1]*(f.d+.095),f.n[2]*(f.d+.095)]))
        const dr=Math.max(2.5,radius*.085)
        ctx.save()
        ctx.translate(c[0],c[1])
        diamond(0,0,dr,'#ffbe32')
        diamond(0,0,dr*.55,'#fff9cc')
        ctx.restore()
      }
    }

    // 4. Additive glint flare across the hottest cracks so the meteor reads as blazing.
    if(shatter<.85){
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=(.36+heat*.34)*(1-shatter*.8)
      const flare=ctx.createRadialGradient(0,0,2,0,0,radius*1.25)
      flare.addColorStop(0,'#fff6c0')
      flare.addColorStop(.45,'#ffae2266')
      flare.addColorStop(1,'#ff770000')
      oval(0,0,radius*1.25,radius*1.25,flare)
      ctx.restore()
    }

    // 5. Tightly orbiting dark-core gold-rimmed rock flakes around the monolith.
    if(shatter<.6){
      const flakeCount=6
      for(let i=0;i<flakeCount;i++){
        const a=i*tau/flakeCount+ry*1.4+rx*.8
        const rr=radius*(1.12+.14*Math.sin(i*3.4+ry*2))
        const fx=Math.cos(a)*rr,fy=Math.sin(a)*rr*.78
        drawObsidianFlake(fx,fy,radius*(.085+(i%2)*.035),a*1.8,1-shatter)
      }
    }
    ctx.restore()
  }

  // Fiery plasma cone, umber dust wake and speed streaks during the dive.
  function drawTrail(x0,y0,x1,y1,dive,spin){
    if(dive<=.02)return
    const dx=x1-x0,dy=y1-y0,dist=Math.hypot(dx,dy)
    if(dist<8)return
    const ang=Math.atan2(dy,dx)
    const wakeLen=Math.min(dist,230)*(.35+.65*dive)
    ctx.save()
    ctx.translate(x1,y1)
    ctx.rotate(ang)

    // Sweeping dark-umber smoke plume trailing behind.
    const smoke=ctx.createLinearGradient(-wakeLen,0,18,0)
    smoke.addColorStop(0,'rgba(36,16,7,0)')
    smoke.addColorStop(.45,'rgba(78,34,12,.68)')
    smoke.addColorStop(.82,'rgba(196,102,18,.82)')
    smoke.addColorStop(1,'rgba(255,198,64,.90)')
    ctx.beginPath()
    ctx.moveTo(16,-56)
    ctx.lineTo(-wakeLen,-88*dive-18)
    ctx.lineTo(-wakeLen*.72,0)
    ctx.lineTo(-wakeLen,88*dive+18)
    ctx.lineTo(16,56)
    ctx.closePath()
    ctx.fillStyle=smoke;ctx.fill()

    // Intense incandescent plasma spear cone hugging the meteor body.
    const flame=ctx.createLinearGradient(-wakeLen*.95,0,26,0)
    flame.addColorStop(0,'rgba(255,148,18,0)')
    flame.addColorStop(.38,'rgba(255,194,46,.82)')
    flame.addColorStop(.78,'rgba(255,248,188,.96)')
    flame.addColorStop(1,'rgba(255,255,248,1)')
    ctx.beginPath()
    ctx.moveTo(28,-24)
    ctx.lineTo(-wakeLen*.96,-58*dive-12)
    ctx.lineTo(-wakeLen*.96,58*dive+12)
    ctx.lineTo(28,24)
    ctx.closePath()
    ctx.fillStyle=flame;ctx.fill()

    // Supersonic entry shock rings compressed tightly behind the monolith.
    for(let i=0;i<2;i++){
      const rx=-28-i*44*dive
      arc(rx,0,12+i*6,58+i*14,-1.25,2.5,'rgba(255,246,192,'+(.72-i*.28)*dive+')',3.2-i)
    }

    // Dynamic oblique golden speed needles.
    for(let i=-3;i<=3;i++){
      const sy=i*18+Math.sin(spin*6+i*2)*5
      const sx=-18-((i*i*9+Math.floor(spin*40))%42)
      ray(sx,sy,Math.PI,58+Math.abs(i)*14+dive*52,i===0?4.6:2.6,Math.abs(i)<=1?'#ffffff':'#ffd24e')
    }

    // Trailing dark-core gold-rimmed obsidian fragments ripped off by entry heat.
    for(let i=0;i<7;i++){
      const p=((i/7+dive*1.35)%1)
      const fx=-38-p*wakeLen*.85
      const fy=Math.sin(i*4.7+spin*3)*(18+p*38)
      drawObsidianFlake(fx,fy,(7+(i%3)*3)*(1-p*.55),i*2.1+spin*4,1-p)
    }
    ctx.restore()
  }

  // Ground telegraph during the 1.0s g.delayed phase: clean 3x3 footprint + shadow.
  function groundTelegraph(g,u,t){
    const r=ch*1.48
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,topY,cw*g.stage.cols,ch*g.stage.rows)
    ctx.clip()
    ctx.translate(X(u.x),Y(u.row))
    // Crisp 3x3 tile highlights matching actual hit footprint.
    for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
      const alpha=.10+t*.12
      box((col-.5)*cw+3,(row-.5)*ch+3,cw-6,ch-6,8,'rgba(255,148,18,'+alpha+')','rgba(255,222,120,'+(.42+t*.32)+')',2)
    }
    // Outer soft golden radial wash + dual Liyue geo octagram seals.
    oval(0,0,r,r,'rgba(255,146,16,'+(.14+t*.14)+')')
    seal(0,0,r-2,'#ffdf82',t*1.2,1)
    ctx.save()
    ctx.rotate(-t*.8+Math.PI/8)
    const sq=r*.68
    ctx.strokeStyle='rgba(255,232,148,'+(.55+t*.35)+')'
    ctx.lineWidth=2.2
    ctx.strokeRect(-sq,-sq,sq*2,sq*2)
    ctx.rotate(Math.PI/4)
    ctx.strokeRect(-sq,-sq,sq*2,sq*2)
    ctx.restore()
    // Clockwise white-gold countdown arc.
    arc(0,0,r-8,r-8,-Math.PI/2,tau*t,'#fff9bf',5.5)
    // Inner converging seal.
    seal(0,0,(1-t)*76+20,'#fff09c',-t*2.6,1)
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2)
      diamond(r-20,0,9,'#ffdb61')
      diamond(r-20,0,4.5,'#fff')
    }
    // Shrinking darkening elliptical meteor shadow conveying height & weight.
    const dive=t<.48?0:((t-.48)/.52)**2.3
    const sr=cw*(.96-.42*dive)
    const sAlpha=.14+.46*dive
    oval(0,12,sr,sr*.46,'rgba(24,10,4,'+sAlpha+')')
    oval(0,12,sr*.72,sr*.31,'rgba(255,180,46,'+(.10+.22*dive)+')')
    ctx.restore()
  }

  // Ground impact fissures inside the 3x3 zone after the meteor hits.
  function groundImpact(f){
    const {y,t,data}=f
    const cx=X(data.x),cy=y+14
    const fade=clamp((1-t)*1.8)
    ctx.save()
    ctx.globalAlpha*=fade
    ctx.translate(cx,cy)
    // Scorched dark crater wash beneath the golden glow.
    const crater=ctx.createRadialGradient(0,0,10,0,0,cw*1.45)
    crater.addColorStop(0,'rgba(255,214,96,.55)')
    crater.addColorStop(.36,'rgba(120,52,14,.42)')
    crater.addColorStop(.75,'rgba(44,20,9,.22)')
    crater.addColorStop(1,'rgba(32,14,6,0)')
    oval(0,0,cw*1.45,ch*1.45,crater)
    // Organic jagged branching molten fissures spreading across the 3x3 crater.
    const reach=ease(t*3.2)
    ctx.lineJoin='round';ctx.lineCap='round'
    const crackAngles=[.08,.58,1.18,1.72,2.45,3.02,3.58,4.24,4.96,5.62]
    crackAngles.forEach((a,i)=>{
      const baseLen=cw*(i%2===0?1.18:.76)*(0.86+.18*Math.sin(i*5.3))*reach
      const pts=[[0,0]]
      for(let s=1;s<=5;s++){
        const p=s/5
        const jitter=Math.sin(i*9.7+s*13.1)*18*p
        pts.push([
          Math.cos(a)*baseLen*p-Math.sin(a)*jitter,
          (Math.sin(a)*baseLen*p+Math.cos(a)*jitter)*.67
        ])
      }
      const trace=(arr)=>{
        ctx.beginPath();ctx.moveTo(arr[0][0],arr[0][1])
        for(let k=1;k<arr.length;k++)ctx.lineTo(arr[k][0],arr[k][1])
      }
      const lw=1-t*.42
      trace(pts);ctx.strokeStyle='#241007c4';ctx.lineWidth=6.2*lw;ctx.stroke()
      trace(pts);ctx.strokeStyle='#ffaa22';ctx.lineWidth=2.8*lw;ctx.stroke()
      trace(pts);ctx.strokeStyle='#fff6b8';ctx.lineWidth=1.1*lw;ctx.stroke()
      // Secondary fork branching off the main fissure
      if(i%2===0&&reach>.4){
        const bp=pts[2],ba=a+(i%4===0?.46:-.48),bl=baseLen*.38
        const fork=[bp,[bp[0]+Math.cos(ba)*bl*.55,bp[1]+Math.sin(ba)*bl*.38],[bp[0]+Math.cos(ba)*bl,bp[1]+Math.sin(ba)*bl*.65]]
        trace(fork);ctx.strokeStyle='#241007a0';ctx.lineWidth=3.6*lw;ctx.stroke()
        trace(fork);ctx.strokeStyle='#ffb933';ctx.lineWidth=1.5*lw;ctx.stroke()
      }
    })
    seal(0,0,cw*1.38,'#ffdc72',.52*t,.7)
    ctx.restore()
  }

  // Full 1.0s sky vortex spawn + monolith materialization + gravity dive.
  function skyDescent(g,p,t){
    const cx=X(p.x),cy=Y(p.row)
    const [ox,oy]=vortexOffset(cx,cy)
    const vx=cx+ox,vy=cy+oy
    const appear=ease(t/.36)
    const rowScale=cy<310?.84:1
    const vortexScale=appear*rowScale*(1+.06*Math.sin(t*14))
    const vortexFade=t<.86?1:1-(t-.86)/.14*.18
    const dive=t<.48?0:((t-.48)/.52)**2.3
    const mx=vx+(cx-vx)*dive
    const my=vy+(cy-18-vy)*dive
    const mScale=ease(t/.40)
    const radius=64*mScale*(1+.08*dive)
    const rx=.58+t*2.8
    const ry=.44+t*4.1
    const rz=-.18+dive*1.15
    const heat=clamp(dive*1.15+(t<.48?.18*(1-t/.48):0))

    drawVortex(vx,vy,vortexScale,t*2.4,vortexFade,t<.36?(1-t/.36)*.6:dive*.35)
    if(dive>.02)drawTrail(vx,vy,mx,my,dive,t*2.4)
    drawMonolith(mx,my,radius,rx,ry,rz,heat,0,clamp(t/.14))
  }

  // Impact phase (fx type === 'meteor', f.t in [0, 1]).
  // Note: paintEffects() already translated to (x, y - 7) before calling this.
  function impact(f){
    const {x,y,t,data}=f
    const dx=X(data.x)-x
    ctx.save()
    ctx.translate(dx,7) // Align origin back to exact (X(data.x), Y(data.row)).

    // 1. Seamlessly dissipate the high-altitude vortex over the first 42% of impact.
    if(t<.42){
      const [ox,oy]=vortexOffset(X(data.x),y)
      const rowScale=y<310?.84:1
      const vt=t/.42
      drawVortex(ox,oy,(1+.14*vt)*rowScale,2.4+vt*1.5,(1-vt)*(1-vt)*.82,0)
    }

    // 2. Impact shockwaves: dark-umber dust ring + blinding white-gold ring + octagonal seal.
    const r=196*ease(t*1.65)
    const waveAlpha=clamp(1-t)
    arc(0,8,r*1.08,r*.72,0,tau,'rgba(68,32,14,'+(.55*waveAlpha)+')',24*waveAlpha)
    arc(0,8,r,r*.67,0,tau,'rgba(255,174,34,'+(.88*waveAlpha)+')',13*waveAlpha)
    arc(0,8,r*.94,r*.63,0,tau,'rgba(255,248,185,'+waveAlpha+')',4*waveAlpha)
    if(t<.58){
      const st=t/.58
      ctx.save()
      ctx.globalAlpha*=(1-st)
      ctx.translate(0,8)
      ctx.scale(1,.67)
      ctx.rotate(st*.9)
      const sq=118*ease(st*1.5)
      ctx.strokeStyle='#ffe286';ctx.lineWidth=3.5*(1-st)
      ctx.strokeRect(-sq,-sq,sq*2,sq*2)
      ctx.rotate(Math.PI/4)
      ctx.strokeRect(-sq,-sq,sq*2,sq*2)
      ctx.restore()
    }

    // 3. Initial blinding white-gold flash at ground zero.
    if(t<.30){
      const ft=1-t/.30
      glow(0,-6,175*(1-ft*.35),'#ffaa22')
      oval(0,-6,96*ft,74*ft,'rgba(255,255,240,'+(ft*.95)+')')
      star(0,-6,118*ft,'#fffbe4')
    }

    // 4. The 3D obsidian-gold monolith slams in and shatters outward in golden core light.
    if(t<.38){
      const st=t/.38
      drawMonolith(0,-18+24*ease(st),67*(1-.08*st),3.38+st*.7,4.54+st*.9,.97+st*.6,1,ease(st)*1.15,clamp((1-st)*1.4))
    }

    // 5. Bursting dark-core gold-rimmed obsidian flakes & golden sparks.
    for(let i=0;i<14;i++){
      const a=i*2.399+.35
      const travel=(18+168*ease(t))*(.72+.28*Math.cos(i*4.1))
      const fx=Math.cos(a)*travel
      const fy=Math.sin(a)*travel*.62+56*t*t-24*t
      drawObsidianFlake(fx,fy,(9+(i%3)*4)*(1-t*.75),a+t*5.5,1-t*.9)
    }
    shards(t,172,'#cc711c',16)
    burst(t,158,'#ffd034',18)
    ctx.restore()
  }

  return {vortexOffset,drawVortex,drawMonolith,drawTrail,groundTelegraph,groundImpact,skyDescent,impact}
})()

function meteor(t){
  if(t<.2){
    const p=clamp(t/.2)
    ZhongliMeteor.drawVortex(80,-195,ease(p*1.5),p*2,1,0)
    ZhongliMeteor.drawMonolith(80*(1-p),-195*(1-p*p),58,.6+p*2,.5+p*3,p*.9,p,0,1)
    return
  }
  const st=(t-.2)/.8
  if(st<.35)ZhongliMeteor.drawMonolith(0,-10,64,2.6,3.5,.9,1,ease(st/.35),1-st/.35)
  const r=180*ease(st*1.6)
  arc(0,10,r,r*.67,0,tau,'#ffb022be',12*(1-st))
  arc(0,10,r,r*.67,0,tau,'#fff7b1',3*(1-st))
  shards(st,167,'#cc711c',18)
  burst(st,145,'#ffd034')
}

function craneFlight(c,clock){
  const spread=(c.slot-(c.volley.size-1)/2)*16
  const bob=Math.sin(clock*13+c.id*2.1)*6
  const x=X(c.x),y=Y(c.row)-28+bob+spread
  const angle=Math.atan2((c.vy||0)*ch,(c.vx||1)*cw)
  const leftDir=(c.vx||1)<0
  ctx.save()
  ctx.translate(x,y)
  ctx.save()
  ctx.rotate(angle)
  const wake=ctx.createLinearGradient(-74,0,6,0)
  wake.addColorStop(0,'#4becc800')
  wake.addColorStop(.65,'#64f6d8aa')
  wake.addColorStop(1,'#eafffa')
  for(const s of [-1,0,1]){
    ctx.beginPath()
    ctx.moveTo(-72,s*12+Math.sin(clock*18+s)*4)
    ctx.quadraticCurveTo(-32,-s*6,0,0)
    stroke(wake,s===0?6.5:2.4)
  }
  leaf(-44,Math.sin(clock*16+c.id)*10,0,7,'#8effdf')
  star(-24,-9*Math.sin(clock*14+c.id),5,'#eafffa')
  ctx.restore()
  if(c.slot===0)glow(0,0,31,'#52e6c5')
  ctx.rotate(leftDir?Math.atan2(-(c.vy||0)*ch,-(c.vx||-1)*cw)*.35:angle*.35)
  sprite(ctx,'crane',0,29,58,leftDir)
  ctx.restore()
}
function windDropBurst(t){
  const r=66*ease(t*1.9)
  const drop=1-clamp(t*3.2)
  if(drop>0){
    ctx.save()
    ctx.translate(0,-64*drop)
    glow(0,0,34*drop,'#5cf7d2')
    ray(0,-42*drop,Math.PI/2,64,9*drop,'#cffff4')
    ctx.restore()
  }
  arc(0,22,r,r*.42,0,tau,'#2fdca9c8',8*(1-t))
  arc(0,22,r*.78,r*.33,t*5,4.2,'#d9fff7',3*(1-t))
  petals(t,64,'#5cf2ca')
  burst(t,52,'#7effdf',8)
}
function jadeLance(x,y,height,lean,phase){
  if(phase<=0||phase>=1)return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(lean)
  const h=height*ease(phase*4)*(1-clamp((phase-.68)/.32)**2)
  const w=height*.092
  ctx.globalAlpha*=clamp((1-phase)*3)
  ray(0,0,-Math.PI/2,h*1.18,2.7*w,'#10ffcf44')
  ray(0,0,-Math.PI/2,h,3.6,'#bcfff5')
  polygon([0,-h,w,-h*.52,w*.38,-h*.39,0,-h*.28,-w*.38,-h*.39,-w,-h*.52],'#0a575e','#66ffe5',2)
  polygon([0,-h,w,-h*.52,0,-h*.39],'#00c9b3')
  polygon([0,-h,-w,-h*.52,0,-h*.39],'#85ffed')
  for(const s of [-1,1]){
    polygon([0,-h*.33,s*w*1.55,-h*.5,s*w*1.1,-h*.33,0,-h*.21],'#159589','#73ffe5',1.4)
  }
  diamond(0,-h*.34,w*.6,'#fffccb')
  ray(0,-h,Math.PI/2,h*.6,1.5,'#e6fffd')
  ctx.restore()
}
function xiaoPlunge(t,data,y){
  const span=(data.reach-Rules.breachX)*cw
  const home=(guardHomeX-Rules.breachX)*cw
  const land=span*.38
  const height=Math.min(170,y-182)
  const up=clamp(t/.23),drop=clamp((t-.23)/(plungeAt-.23))
  const back=clamp((t-.60)/.40)
  const hit=clamp((t-plungeAt)/(1-plungeAt))
  const lift=height*(up*(2-up)-drop*drop)
  const pos=home+(land-home)*(ease(t/plungeAt)-ease(back))
  const floor=42
  ctx.globalAlpha=1
  oval(pos,floor,31-lift*.075,7,'#17263b77')
  if(t<plungeAt){
    // A corkscrew of wind traces the ascent, then collapses into the spear point.
    for(let i=0;i<3;i++){
      const angle=t*18+i*tau/3
      const radius=51-24*drop
      arc(pos,floor-lift-34+i*13,radius,14,angle,2,'#042d4099',7,-.24)
      arc(pos,floor-lift-34+i*13,radius,14,angle,2,'#72ffdb',2.6,-.24)
    }
    for(let i=0;i<9;i++){
      const f=(i*.23+t*2)%1
      const x=home+(pos-home)*f+Math.sin(i*7+f*6)*32
      ray(x,floor-lift*f,-1.3,42*f,3*f,'#79ffde')
    }
    if(drop>0){
      const tipY=floor-lift
      ray(land,tipY,-Math.PI/2,120,17,'#01daa398')
      ray(land,tipY,-Math.PI/2,132,4,'#eefffa')
      star(land,tipY,13,'#bffff6')
    }
  }else{
    ctx.save()
    ctx.globalAlpha=clamp((1-hit)*2.7)
    const r=ease(hit*2)
    const center=span*.5
    const shadow=ctx.createLinearGradient(0,floor-35,0,floor+27)
    shadow.addColorStop(0,'#04283a22')
    shadow.addColorStop(.55,'#021c27cc')
    shadow.addColorStop(1,'#0ecba746')
    oval(center,floor-5,span*.5*r,32*r,shadow)
    for(let j=0;j<11;j++){
      const a=j*2.4,dx=Math.cos(a)*span*.47*r,dy=Math.sin(a)*30*r
      ctx.beginPath()
      ctx.moveTo(center,floor-5)
      ctx.lineTo(center+dx*.54+7,floor-12+dy*.5)
      ctx.lineTo(center+dx,floor-5+dy)
      stroke(j%3?'#06232cc0':'#61ffd9b0',2.5)
    }
    for(let i=0;i<3;i++)arc(center,floor-5,span*(.5-i*.04)*r,(33-i*5)*r,hit*6+i*2,4,i?'#95ffe8':'#10deb0',i?2:5)
    for(let i=0;i<26;i++){
      const phase=(i*.618)%1
      const dx=(phase*span-land)
      const x=land+dx*ease(hit*1.8)
      const py=floor-(22+79*((i*3)%7)/6)*Math.sin(hit*Math.PI)
      const size=(6+i%8)*(1-hit)
      ctx.save()
      ctx.translate(x,py)
      ctx.rotate(i+hit*6)
      polygon([-size,0,-size*.5,-size*1.6,size,.3*size,size*.32,size],'#0c2535','#0c635c')
      ctx.restore()
      if(i%3===0)star(x+6,py-9,size,'#88ffda')
    }
    for(const [i,f] of [.08,.20,.55,.7,.84,.94].entries()){
      const delay=Math.abs(f-.38)*.28
      jadeLance(span*f,floor-(i%2?21:1),[88,124,105,136,93,120][i],(f-.38)*.57,(hit-delay)/(1-delay))
    }
    glow(land,floor,80*(1-hit),'#20ebba')
    ctx.restore()
  }
  ctx.save()
  if(data.index===data.total)ctx.globalAlpha=clamp((1-t)*4)
  ctx.translate(pos,floor-lift-44*Math.sin(back*Math.PI))
  if(t<.23){
    battlePose('xiao',t<.055?'守护起手':'折返',96)
  }else if(BattlePoses.special('xiaoDash',t)==='守护攻击'){
    // Pivot about the weapon tip as the masked guard lands, then recover.
    const [sx,sy]=releaseOffset('xiao','守护攻击',96)
    const tilt=1.25*(1-ease(hit*2.35))
    ctx.translate(land-pos,sy*ease(hit*3.1))
    ctx.rotate(tilt)
    ctx.translate(-sx*(1-.63*ease(hit*2.35)),-sy)
    battlePose('xiao','守护攻击',96)
  }else{
    battlePose('xiao','折返',92)
  }
  ctx.restore()
}
function phoenixFlight(t){
  const distance=(stage.cols+2)*cw*t
  ctx.translate(distance,0)
  const fire=ctx.createLinearGradient(-411,0,0,0)
  fire.addColorStop(0,'#ff3c0200')
  fire.addColorStop(.67,'#ff5210ab')
  fire.addColorStop(1,'#ffeb6a')
  for(let i=-2;i<=2;i++){
    ctx.beginPath()
    ctx.moveTo(-410,Math.sin(t*19+i)*51)
    ctx.bezierCurveTo(-240,i*-36,-99,i*44,0,0)
    stroke(fire,i===0?24:9)
  }
  for(let i=0;i<21;i++){
    const q=(i/21+t*2)%1
    star(-350*q,Math.sin(17*i+q*9)*44,9*(1-q),'#ffe849')
  }
  glow(0,0,80,'#ff7b1e')
  ctx.rotate(Math.sin(t*14)*.1)
  sprite(ctx,'phoenix',0,80,173)
}

function swordSweep(t,kind,{range,element,step,sweep}){
  const wind=element==='wind'
  const color=elements[element]?.color||'#fff5b1'
  const w=cw*range
  if(kind==='hutao'){
    const start=releaseOffset(kind,'普攻')[0]*unitScale
    const tip=start+(w-start)*ease(t*durations.slash/.115)
    ray(tip,14,Math.PI,tip,7*(1-t),'#fc4629bc')
    ray(tip,14,Math.PI,tip*.8,3*(1-t),'#ffdf82')
    crescent(tip-24,0,26,37,.24-t,'#ff983f')
    for(let i=0;i<6;i++){
      const x=tip*(i+1)/7,y=9*Math.sin(i*2)-t*(24+i*5)
      const size=(1-t)*9
      for(const side of [-1,1])leaf(x,y,-1.5+side*(.8+.4*Math.sin(t*20)),size,i%2?'#ffac36':'#fff097')
    }
    return
  }
  if(kind==='itto'&&!sweep){
    const [dx]=releaseOffset(kind,'普攻')
    ctx.translate(dx*unitScale,32)
    shards(t,48,color,6)
    arc(0,0,52*ease(t),18*ease(t),0,tau,color,4*(1-t))
    return
  }
  ctx.save()
  ctx.translate(15+w*.45,-4)
  if(step===2)ctx.scale(1,-1)
  if(step===3)ctx.scale(1,.56)
  ctx.scale(.58+.42*ease(t*3),1)
  if(!element){
    crescent(0,0,w*.58,41,-.52+t*.77,'#ffefd2')
    crescent(0,-10,w*.49,30,-.69+t*.77,'#ffffff')
    ctx.restore()
    return
  }
  crescent(0,0,w*.58,41,-.52+t*.77,wind?'#0cdeb4':color)
  crescent(0,-10,w*.49,30,-.69+t*.77,wind?'#7affdb':'#f6fbff')
  for(let i=0;i<7;i++){
    const x=(i/6-.5)*w,y=-t*(22+19*Math.sin(i*3.8))
    if(wind)leaf(x,y,t*5+i,11*(1-t),'#6dffcd')
    else gemShard(x,y,17*(1-t),t+i*.19,color)
  }
  ctx.restore()
}
function lightningCuts(t,combo){
  if(combo){
    const r=61*ease(t*5)
    oval(0,0,r,r,'#20084258')
    arc(0,0,r,r,t*4,5.5,'#c584ff',2)
    if(t>.5)shards((t-.5)*2,92,'#b797ff',11)
  }
  for(let i=0;i<(combo?8:1);i++){
    const p=clamp((t-.08-i*.064)*2.6)
    if(p<=0||p>=1)continue
    ctx.save()
    ctx.rotate(.66+i*1.93)
    if(combo)ctx.translate(0,Math.sin(i*2.7)*36)
    ctx.globalAlpha*=1-p*p
    const span=ease(p*3)*(combo?94:68)
    polygon([-span,0,-3,-8,span,0,6,8],'#a046ffb0')
    polygon([-span,0,0,-2.3,span,0,6,2.3],'#fff4ff')
    if(combo)star(span*.57,0,10*(1-p),'#fff')
    ctx.restore()
  }
}
function healTrail(t,source,x,y){
  const frames=poseAtlas.sheets[source.kind]?.frames||{}
  const key=['治疗','普攻','闪拍','起手','待机'].find(k=>frames[k])||'待机'
  const [sx,sy]=castPoint(source.kind,key)
  const dx=X(source.x)-x+sx,dy=Y(source.row)-y+sy
  const cool=source.kind==='kokomi'||heroes[source.kind]?.fontaine
  if(t<.55){
    const p=clamp(t/.52)
    const ribbon=ctx.createLinearGradient(dx,0,0,0)
    ribbon.addColorStop(0,'#95ffab00')
    ribbon.addColorStop(.5,cool?'#80e4ff90':'#b2ff8290')
    ribbon.addColorStop(1,cool?'#f2fcff':'#fcffc5')
    ctx.beginPath()
    ctx.moveTo(dx,dy)
    ctx.quadraticCurveTo(dx*.5,dy*.5-85,0,-10)
    stroke(ribbon,4)
    const px=dx*(1-p),py=dy*(1-p)-170*p*(1-p)-10*p*p
    if(cool)star(px,py,11,'#cafffb')
    else leaf(px,py,-.5+p,12,'#56e568')
  }
  petals(t,58,cool?'#69fbe4':'#48f49a')
  for(let i=0;i<3;i++){
    const p=(t+i/3)%1
    const dx=(i-1)*33,dy=18-66*p
    const d=14*Math.sin(p*Math.PI)
    box(dx-d/2,dy-2,d,4,2,'#caffad')
    box(dx-2,dy-d/2,4,d,2,'#caffad')
  }
}
function alchemy(t,doubled){
  const y=-9-46*ease(t)
  const r=18*Math.sin(t*Math.PI)
  for(const x of doubled?[-17,17]:[0]){
    glow(x,y,31,'#ffc234')
    diamond(x,y,r,'#fff')
    gemShard(x,y,r,.33,'#8dfaff')
    star(x,y,r*.7,'#ffffff')
  }
  burst(t,58,'#ffc936',8)
}

// Reaction silhouettes are deliberately different even at the smallest scale.
function reactionBurst(data,t){
  const effect=data.reaction.effect
  const color=reactionColors[data.reaction.name]
  if(effect==='swirl'){
    const carried=elements[data.aura].color
    for(let i=0;i<3;i++){
      const a=t*6+i*tau/3
      const r=94*ease(t*1.5)
      arc(0,0,r,r*.63,a,1.6,carried,7*(1-t),-.35)
      arc(0,0,r*.93,r*.59,a,1.8,'#caffea',3*(1-t),-.35)
    }
    petals(t,97,carried)
  }else if(effect==='freeze'){
    shards(t,76,'#77e4ff',11)
    arc(0,21,65*ease(t),19*ease(t),0,tau,'#c4ffff',3*(1-t))
  }else if(effect==='conduct'){
    iceFlower(t,67)
    ctx.save()
    ctx.rotate(1.3)
    electricArc(t*6)
    ctx.restore()
  }else if(effect==='shock'){
    for(let i=0;i<3;i++){
      const a=i*tau/3+t*3
      arc(0,0,50,33,a,1.67,i===1?'#b279ff':'#7ae8ff',3.7,.67)
      oval(45*Math.cos(a),38*Math.sin(a),5,5,'#dbfbff')
    }
    electricArc(t*5)
  }else if(effect==='overload'){
    const radius=ease(t)*104
    arc(0,0,radius,radius*.68,0,tau,'#ff3c61cd',9*(1-t))
    arc(0,0,radius+4,radius*.68+4,0,tau,'#ffd798',3*(1-t))
    for(let i=0;i<6;i++){
      const angle=i*tau/6+.2
      ray(0,0,angle,84*(1-t),9*(1-t),i%2?'#ff5515':'#f454da')
    }
    burst(t,117,'#ff6761')
  }else if(!data.reaction.multiplier){
    burst(t,63,color,8)
  }else if(data.reaction.name==='蒸发'){
    for(let i=0;i<7;i++){
      const x=Math.sin(8*i+t*2)*42
      const y=16-t*(54+i*7)
      const r=(6+i*2)*Math.sin(t*Math.PI)
      oval(x,y,r,r,'#fff6d78c')
      arc(x,y,r,r,3.1,2,'#fff',1.4)
    }
    burst(t,65,'#65deff',8)
  }else{
    shards(t,77,'#59ccff',9)
    crescent(0,0,58,42,t*4,'#ff6111')
    burst(t,72,'#ff762a',8)
  }
  if(t<.35)glow(0,0,45*(1-t*2.8),color)
}

function paintGroundEffects(g){
  for(const {meteor:u,next} of g.delayed){
    if(!u)continue
    const t=clamp(1-(next-g.time)/heroes.zhongli.impactDelay)
    ZhongliMeteor.groundTelegraph(g,u,t)
  }
  for(const v of g.vortices){
    const t=(g.time-v.start)/v.h.duration
    ctx.save()
    ctx.globalAlpha=.65*clamp((1-t)*4)
    seal(X(v.x),Y(v.row),cw*v.h.width/2,'#aeffdb',t*8,3*ch/(cw*v.h.width))
    ctx.restore()
  }
  for(const f of fx){
    const {type,x,y,t,kind,data}=f
    ctx.save()
    ctx.globalAlpha=clamp((1-t)*2)
    if(type==='ripple'){
      jellyArea(data,t)
    }else if(type==='meteor'){
      ZhongliMeteor.groundImpact(f)
    }else if(type==='blast'){
      oval(x,y+12,cw*1.45,ch*1.45,'#ff55072b')
    }else if(type==='deploy'||type==='removed'){
      seal(x,y+30,26+ease(t)*38,heroes[kind].color,t*1.6)
    }else if(type==='jade'||type==='refresh'||type==='heal'||type==='income'){
      seal(x,y+24,59,type==='heal'?'#acffce':'#ffdb6f',t*2)
    }
    ctx.restore()
  }
}

// Keep the shell translucent, with eight facets representing the remaining gauge.
function wardShell(m,ward,phase,crowded){
  const ice=ward.element==='ice'
  const color=ice?'#58dcff':'#c28aff'
  const edge=ice?'#dafdff':'#ffdcff'
  ctx.save()
  ctx.translate(0,-19)
  const rx=ice?75:68,ry=ice?72:66
  const points=[]
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8
    points.push(rx*Math.cos(a),ry*Math.sin(a))
  }
  polygon(points,color+'22',color+'d4',5)
  polygon(points,'transparent',edge,1.6)
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8
    const x=points[i*2],y=points[i*2+1]
    if(i<m.ward)diamond(x,y,4+Math.sin(phase+i),edge)
    if(ice&&!(i%2))gemShard(x,y,10,a+Math.PI/2,color)
    if(!ice&&i%2){
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x*.78+Math.sin(phase*2+i)*6,y*.86)
      ctx.lineTo(x*.87,y*.68)
      ctx.lineTo(x*.65,y*.55)
      stroke(edge,2)
    }
  }
  // Move the gauge away from the feet of units in the lane above.
  if(crowded)ctx.translate(-61,-25)
  else ctx.translate(0,-ry+5)
  box(-40,-14,80,28,10,'#162541f7',color,2)
  label((ice?'冰':'雷')+'盾 '+Number(m.ward.toFixed(2)),0,4,17,edge)
  const gap=ward.amount>4?1:2,w=(70-gap*(ward.amount-1))/ward.amount
  for(let i=0;i<ward.amount;i++){
    const f=clamp(m.ward-i),x=-35+i*(w+gap)
    box(x,8,w,4,1,'#55627b')
    if(f)box(x,8,w*f,4,1,color)
  }
  ctx.restore()
}
function enemyTell(m,e,phase){
  const left=e.rifle&&!m.stationary?(Math.floor(m.walked+1e-8)+1-m.walked)/m.speed:m.actionIn
  if(left>1)return
  const color=e.rifle?'#ff7734':'#ce7dff'
  const p=1-left
  ctx.save()
  ctx.translate(e.rifle?-48:-32,e.rifle?11:8)
  glow(0,0,10+21*p,color)
  arc(0,0,19,19,-Math.PI/2,p*tau,color,3)
  star(0,0,6+5*p+Math.sin(phase*4)*2,'#fffcd1')
  ctx.restore()
}
function rifleFlash(dx,t){
  const start=Math.max(-52,dx*.6)
  const muzzle=1-clamp(t*2)
  const end=start+(dx-start)*clamp(t*5)
  ctx.translate(0,1)
  if(muzzle){
    glow(start,0,34*muzzle,'#ff5b0c')
    star(start,0,24*muzzle,'#fffbc2')
    ray(start,0,Math.PI,56*muzzle,8*muzzle,'#ffcd58')
  }
  const length=Math.max(0,start-end)
  ray(end,0,0,length,5*(1-t),'#ec491aaf')
  ray(end,0,0,length,2.4*(1-t),'#ffed9a')
  star(end,0,12*(1-t),'#fff')
  if(t>.2){
    ctx.translate(dx,0)
    burst((t-.2)/.8,44,'#ff9541',11)
  }
}
// These actors have left the simulation by the time their final skill is drawn.
// Match the unit's ground anchor in drawHero, including the -7 effects offset.
function lastPose(f,action,opacity=1){
  ctx.save()
  ctx.globalAlpha*=clamp(opacity)
  battlePose(f.kind,action,116*unitScale,0,7+41*unitScale)
  ctx.restore()
}
// Each gem leaves the jinni's hand and fans out over the lamp.
function lampTreasure(t,amount){
  const n=Math.ceil(amount/heroes.dori.yield)
  const lift=ease(t)
  ctx.save()
  ctx.scale(unitScale,unitScale)
  ctx.globalAlpha*=clamp((1-t)*3)
  for(let i=0;i<n;i++){
    const side=i-(n-1)/2
    const x=(side*24-29)*lift,y=-lift*27+Math.abs(side)*9*lift
    const r=(12+Math.sin(t*Math.PI)*4)*clamp(t*9)
    glow(x,y,r*1.7,'#f283f5')
    star(x,y,r,'#fff8ce')
    star(x,y,r*.78,'#73d9ff')
    diamond(x,y,r*.32,'#fff4fc')
  }
  for(let j=0;j<7;j++){
    const a=j*tau/7+lift*1.4
    star(-lift*25+Math.cos(a)*lift*47,-lift*23+Math.sin(a)*lift*22,6*Math.sin(t*Math.PI),j%2?'#ffd372':'#ffc8fa')
  }
  ctx.restore()
}
function castPoint(kind,action){
  const [x,y]=releaseOffset(kind,action)
  return [x*unitScale,7+(41+y)*unitScale]
}
function drawYaeBolt(x0,y0,x1,y1,t,major=false){
  const dx=x1-x0,dy=y1-y0
  ctx.save()
  // Brief fox-fire link from the totem or caster
  if(!major&&t<.45){
    ctx.save()
    ctx.globalAlpha=clamp((.45-t)*3)*.7
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo((x0+x1)/2,Math.min(y0,y1)-36,x1,y1-28)
    stroke('#f59bff',3)
    ctx.restore()
  }
  ctx.translate(x1,y1)
  const height=major?340:230
  const beamW=major?36:14
  const flash=clamp(1-t*1.15)
  // Descending sakura-lightning pillar (distinct from Lisa's horizontal chain arc)
  const grad=ctx.createLinearGradient(0,-height,0,28)
  grad.addColorStop(0,'#ff8cf400')
  grad.addColorStop(.35,major?'#e962ffbb':'#f48cff99')
  grad.addColorStop(1,'#fff4ff')
  ctx.beginPath()
  ctx.moveTo(-beamW*.4,-height);ctx.lineTo(beamW*.4,-height)
  ctx.lineTo(beamW*.7*flash,24);ctx.lineTo(-beamW*.7*flash,24);ctx.closePath()
  ctx.fillStyle=grad;ctx.fill()
  // Crisp sakura-violet vertical core zigzag
  let seed=731+Math.floor(t*10)+(major?99:0)
  const noise=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.beginPath()
  ctx.moveTo(0,-height)
  const steps=major?9:6
  for(let i=1;i<steps;i++){
    const py=-height+height*i/steps
    const px=(noise()-.5)*(major?26:14)
    ctx.lineTo(px,py)
  }
  ctx.lineTo(0,18)
  stroke(major?'#c83bff':'#e166ff',major?11:5.5)
  stroke('#fff5ff',major?4:2)
  // Ground kitsune seal + sakura petals
  const r=(major?72:36)*ease(t*1.8)
  seal(0,20,r,major?'#ff8cf6':'#f0a0ff',t*4,.36)
  arc(0,20,r*1.1,r*.4,0,tau,'#ffd2ff',major?5*(1-t):2.5*(1-t))
  glow(0,12,major?78*(1-t*.5):36*(1-t*.5),'#f17bff')
  for(let i=0;i<(major?12:6);i++){
    const a=i*2.4+t*2.8
    const d=(.2+.85*ease(t))*(major?82:42)
    leaf(Math.cos(a)*d,14+Math.sin(a)*d*.45-t*(major?58:32),a+1.4,(major?12:7)*(1-t*.6),i%2?'#ffc4f9':'#e68cff')
  }
  if(major)burst(t,92,'#f27dff',16)
  ctx.restore()
}
function fireworkExplosion(t){
  // Multi-layered Japanese hanabi chrysanthemum burst
  const r=82*ease(t*1.5)
  glow(0,0,r*.85*(1-t*.5),'#ff8f2e')
  arc(0,0,r,r*.78,0,tau,'#ffe78a',6*(1-t))
  arc(0,0,r*.66,r*.52,t*3,tau,'#ff5e3a',4*(1-t))
  const petalsCount=14
  for(let i=0;i<petalsCount;i++){
    const a=i*tau/petalsCount+.15
    const dist=(.18+.88*ease(t*1.3))*r*(i%2?1:.72)
    const px=Math.cos(a)*dist,py=Math.sin(a)*dist*.82+24*t*t
    const tail=(1-t)*(i%2?30:20)
    ray(px,py,a+Math.PI,tail,(1-t)*4.5,i%3===0?'#fff39c':i%3===1?'#ff7834':'#ff5a8b')
    star(px,py,(i%2?11:8)*(1-t*.85),i%2?'#fffbe0':'#ffd04d')
  }
  if(t<.35)star(0,0,34*(1-t/.35),'#ffffff')
}
function drawSnowSphere(x,y,clock){
  ctx.save()
  ctx.translate(x,y-8)
  const r=46+Math.sin(clock*10)*3
  // Outer frosty sphere aura
  const grad=ctx.createRadialGradient(-10,-12,6,0,0,r)
  grad.addColorStop(0,'#ffffffeb')
  grad.addColorStop(.4,'#9fefffcc')
  grad.addColorStop(.78,'#3eb7ff7a')
  grad.addColorStop(1,'#2990f000')
  oval(0,0,r,r,grad)
  // Swirling blizzard shells & crystal rim
  arc(0,0,r*.88,r*.88,clock*5,4.2,'#d9fbff',3)
  arc(0,0,r*.72,r*.34,clock*8,4.6,'#ffffffde',3,.45)
  arc(0,0,r*.72,r*.34,-clock*7+1.4,4.4,'#8ce7ff',2.6,-.45)
  arc(0,0,r*.52,r*.24,clock*11+2.1,3.8,'#ffffff',2,.15)
  for(let i=0;i<6;i++){
    const a=clock*5.5+i*tau/6
    gemShard(Math.cos(a)*r*.78,Math.sin(a)*r*.78,10,a+Math.PI/2,i%2?'#e8ffff':'#7ad9ff')
  }
  star(0,0,15+Math.sin(clock*14)*3,'#ffffff')
  ctx.restore()
}
function paintEffects(){
  const cut=Musou.active()
  for(const f of fx){
    const {type,x,y,t,kind,data}=f
    const pending=f.age<0||(cut&&cut.age<Musou.hitAt(cut)&&f.age===0)
    if(type==='solar'||type==='musou'||type==='balemoon'||(pending&&type!=='death'))continue
    ctx.save()
    ctx.translate(x,y-7)
    ctx.globalAlpha=clamp((1-t)*3)
    switch(type){
      case 'natlanStrike':NatlanFX.enemyStrike(f);break
      case 'natlan':NatlanFX.paint(f);break
      case 'flame':case 'plant':case 'impact':{
        const color=type==='plant'?'#efb0ff':'#ff9153'
        const [sx,sy]=f.action?castPoint(kind,f.action):[0,0]
        const dx=X(data.x)-x+(type==='plant'?41:0),dy=Y(data.row)-y-(type==='plant'?11:0)
        ray(sx,sy,Math.atan2(dy-sy,dx-sx),Math.hypot(dx-sx,dy-sy),6*(1-t),color)
        ctx.translate(dx,dy)
        burst(t,56,color)
        break
      }
      case 'beam':
        ray(0,0,Math.PI,x-X(data),31*(1-t),'#ff662e')
        ray(0,0,Math.PI,x-X(data),14*(1-t),'#fff3a8')
        break
      case 'thunder':{
        const from=X(-1)-x,to=X(4)-x
        ctx.save()
        ctx.beginPath();ctx.rect(from,topY-y+7,to-from,stage.rows*ch);ctx.clip()
        for(let i=-1;i<=1;i++){
          const main=i===0
          ctx.save();ctx.translate(from,i*ch)
          box(0,-ch/2,to-from,ch,0,main?'#aa71ff45':'#aa71ff1c')
          for(let k=0;k<5;k++){
            const start=k*.13,span=.42
            const lt=(t-start)/span
            if(lt<=0||lt>=1)continue
            ctx.save()
            ctx.translate((k+.5)*cw,0)
            ctx.globalAlpha*=clamp((1-lt)*3)
            if(main){
              ctx.save();ctx.translate(0,-130);ctx.scale(1.45,1.45)
              drawBolt(0,112,lt)
              ctx.restore()
              arc(0,22,52*ease(lt),19*ease(lt),0,tau,'#e6b8ff',5*(1-lt))
              burst(lt,56,'#c67aff',10)
            }else{
              ctx.save();ctx.translate(0,-58);ctx.scale(.65,.65)
              drawBolt(0,95,lt)
              ctx.restore()
              arc(0,18,24*ease(lt),9*ease(lt),0,tau,'#d8b4ff',2*(1-lt))
            }
            ctx.restore()
          }
          ctx.restore()
        }
        ctx.restore()
        break
      }
      case 'tenko':
        for(const s of data.strikes){
          drawYaeBolt(0,-20,X(s.x)-x,Y(s.row)-y,t,true)
        }
        break
      case 'snow':
        iceFlower(t,60)
        lastPose(f,BattlePoses.special(type,t))
        break
      case 'jelly':{
        const [sx,sy]=castPoint(kind,'召唤')
        star(sx,sy,28*(1-t),'#d0fbff')
        for(let i=0;i<6;i++)star(sx+(i-2.5)*11,sy-42*t+8*Math.cos(i),6*(1-t),'#ffdef8')
        break
      }
      case 'restore':petals(t,50,'#a3ff86');break
      case 'flare':ray(0,0,0,data*cw,39*(1-t),'#ff7c36');break
      case 'firework':fireworkExplosion(t);break
      case 'cancel':case 'parry':
        burst(t,38,'#ffe2a7',6)
        label(type==='cancel'?'打断':'格挡',0,-53-t*24,20,'#ffdd97')
        break
      case 'rifle':
        rifleFlash(X(data.x)-x,t)
        break
      case 'summon':
        ctx.translate(X(data.x)-x,0)
        seal(0,25,49+15*t,'#ae77ff',t*3)
        for(const side of [-1,1]){
          const dx=side*30*ease(t)
          star(dx,4-31*t,16*(1-t),'#fcdeff')
          arc(dx,-6,16+12*t,27+16*t,t*5,4,'#e4b8ff',2,side*.35)
        }
        break
      case 'wardUp':
        seal(0,31,69*ease(t),elements[data].color,t*2)
        for(let i=0;i<10;i++)star(Math.sin(i*5)*53,31-t*(72+i*5),8*(1-t),'#fff')
        break
      case 'wardHit': {
        const color=elements[data.shield].color
        if(data.broken)shards(t,90,color,14)
        else if(t<.55){
          arc(0,-9,54+t*14,55+t*12,2.1,2.14,color,6*(1-t))
          star(-51,-6,21*(1-1.8*t),'#fff')
        }
        break
      }
      case 'deploy':
      case 'removed':
        if(type==='removed')lastPose(f,BattlePoses.exit(kind,poseAtlas.sheets[kind].frames),1-t)
        for(let i=0;i<7;i++){
          star(Math.sin(i*4)*46,35-t*(60+i*8),7*(1-t),i%2?'#fff':heroes[kind].color)
        }
        break
      case 'hit': {
        const color=elements[data.element]?.color||'#fff0ab'
        if(t<.33){
          const p=t*3
          star(0,0,38*(1-p),'#fff')
          burst(p,39,color,6)
        }
        if(data.reaction && t<.8)reactionBurst(data,t/.8)
        break
      }
      case 'contact':
        ctx.scale(.75,.75)
        burst(t,35,data?'#8afbff':'#ffae5a',7)
        break
      case 'shoot':
        ctx.translate(...castPoint(kind,f.action))
        star(0,0,21*(1-t),'#fff')
        burst(t,31,heroes[kind].color,5)
        break
      case 'bolt': {
        if(kind==='yae'){
          drawYaeBolt(41,-18,X(data.x)-x,Y(data.row)-y,t,false)
          break
        }
        const [sx,sy]=kind==='lisa'?castPoint(kind,f.action):[0,0]
        ctx.translate(sx,sy)
        drawBolt(X(data.x)-x-sx,Y(data.row)-y-sy,t)
        break
      }
      case 'bloom':
        iceFlower(t,38)
        break
      case 'slash':
        swordSweep(t,kind,data)
        break
      case 'push':
        crescent(0,0,52,26,-1.2+t*.4,'#74ffda')
        break
      case 'combo':
        ctx.translate(X(data.x)-x,Y(data.row)-y)
        crescent(-10,0,51,26,.46-t,'#d283ff')
        break
      case 'cut':
        if(data)ctx.rotate(f.id*2.39)
        lightningCuts(t,data)
        break
      case 'blast':
        explosion(t,cw*1.5)
        lastPose(f,BattlePoses.special(type,t),1-t*1.25)
        break
      case 'meteor':
        ZhongliMeteor.impact(f)
        ctx.translate(X(data.x)-x,0)
        lastPose(f,BattlePoses.special(type,t))
        break
      case 'phoenix':
        phoenixFlight(t)
        break
      case 'crane':
        ctx.translate(...castPoint(kind,f.action))
        glow(0,0,34*(1-t),'#68ffe0')
        arc(0,0,22+32*ease(t),14+20*ease(t),t*5,4.2,'#90ffe8',3*(1-t))
        petals(t,48,'#5be9c8')
        break
      case 'windDrop':
        windDropBurst(t)
        break
      case 'xiaoDash':
        xiaoPlunge(t,data,y)
        break
      case 'heal':
        healTrail(t,data.source,x,y)
        break
      case 'refresh':
      case 'jade':
        shards(t,58,'#ffcb4e',8)
        break
      case 'income':
        ctx.translate(...castPoint(kind,f.action))
        if(kind==='dori')lampTreasure(t,data)
        else if(kind==='ningguang'){
          glow(0,0,24,'#ffba38')
          for(let j=0;j<4;j++){
            const a=t*4+j*tau/4
            diamond(Math.cos(a)*50,-t*63+Math.sin(a)*17,8,'#fff2a3')
          }
        }else alchemy(t,data>heroes[kind].yield)
        break
      case 'break':
        shards(t,63,kind==='rock'?'#eea432':'#ad6637',9)
        if(kind==='brute')burst(t,81,'#f94313')
        break
      case 'death':
      case 'fallen':
        if(t<.65){
          ctx.save()
          ctx.globalAlpha*=.86*(1-t/.65)
          const side=f.form?1:-1
          ctx.translate(side*32*t,38-23*Math.sin(t*Math.PI*1.54))
          ctx.rotate(side*t*.87)
          if(type==='fallen')battlePose(kind,BattlePoses.exit(kind,poseAtlas.sheets[kind].frames),116*unitScale)
          else if(kind==='cicin')sprite(ctx,kind,0,-45,51)
          else sprite(ctx,f.form||kind,0,0,87,!!f.form)
          ctx.restore()
        }
        if(!pending)burst(t,62,f.form?'#ffbc6b':'#adffff',10)
        break
    }
    ctx.restore()
  }
  if(cut?.type==='solar')NatlanFX.solar(cut)
  else if(cut)Musou.paint(cut)
}

function paintLabels(){
  for(const f of fx){
    const {type,x,y,t,data,kind}=f
    if(f.grouped||f.age<0)continue
    ctx.save()
    ctx.globalAlpha=clamp((1-t)*3.6)
    if(type==='hit'){
      const reaction=data.reaction
      const color=reaction?reactionColors[reaction.name]:elements[data.element]?.color||'#fff'
      const pop=1+.23*Math.sin(Math.PI*clamp(t*4))
      ctx.translate(f.labelX,y-6-ease(t)*38-f.offsetY)
      ctx.scale(pop,pop)
      if(data.extraReaction){
        label(reaction.name,-25,-23,20,color)
        label(data.enhanced||data.extraReaction.name,25,-23,20,reactionColors[data.extraReaction.name])
      }else if(data.enhanced)label(data.enhanced,0,-23,21,'#ceff88')
      else if(reaction)label(reaction.name,0,-23,21,color)
      const suffix=f.count>1?' ×'+f.count:''
      label((data.immune?'免疫':Number(data.damage.toFixed(1)))+suffix,0,0,reaction?25:20,reaction?'#fff7d6':color)
    }else{
      const height=y-39-ease(t)*34
      if(type==='wardHit'){
        const text=data.spent?'−'+Number(data.spent.toFixed(2)):'免疫'
        label(text,x-59,y+17-30*t,19,elements[data.shield].color)
      }
      if(type==='rifle')label('−'+enemies[kind].rifle.damage,X(data.x),height,21,'#ffb57a')
      if(type==='income')label('+'+data+(data>heroes[kind].yield?'!':''),x,height-12,24,'#fff0a3')
      if(type==='heal'&&data.restored)label('+'+Math.ceil(data.restored),x,height,19,'#adffbc')
      if(type==='heal'&&data.shield)label('+'+data.shield,x,height,19,'#80faff')
      if(type==='break'&&kind==='brute')label('狂暴',x,y+24-16*t,20,'#ffca75')
      if(type==='breach')label('−1 ♥',x,y-40*t,32,'#ff8984')
    }
    ctx.restore()
  }
}

// Threats are drawn under the actors. The reticle stays on the marked tile.
function jellyArea(center,t){
  const x=X(center.x),y=Y(center.row)
  ctx.save()
  ctx.beginPath()
  ctx.rect(left,topY,cw*stage.cols,ch*stage.rows)
  ctx.clip()
  box(x-1.5*cw,y-1.5*ch,3*cw,3*ch,17,'#43dafa35','#a6f6ffbb',2)
  if(t>0){
    const r=ease(t)
    arc(x,y,1.5*cw*r,1.5*ch*r,0,tau,'#b3fbff',4*(1-t))
    for(let i=0;i<16;i++){
      const a=i*tau/16
      const px=x+1.34*cw*r*Math.cos(a),py=y+1.34*ch*r*Math.sin(a)-16*t
      arc(px,py,5,5,0,tau,'#b2fcff',1.5)
      oval(px-2,py-2,1.5,1.5,'#fff')
    }
  }
  ctx.restore()
}
function drawJelly(f,clock){
  ctx.save()
  // Offset the bell to leave the center of the enemy sprite visible.
  ctx.translate(X(f.x)-46,Y(f.row)-22+4*Math.sin(clock*4))
  const beat=Math.cos((f.next-clock)*Math.PI)
  glow(0,0,44,'#4f9dff')
  for(let i=-2;i<=2;i++){
    const x=i*8,sway=7*Math.sin(clock*5+i)
    ctx.beginPath()
    ctx.moveTo(x,0)
    ctx.bezierCurveTo(x+sway,13,x-sway,21,x+sway,42-i*i*5)
    stroke('#657be8',5)
    stroke(i%2?'#baffff':'#ffe1fb',2.8)
  }
  ctx.scale(1+.08*beat,1-.07*beat)
  const bell=ctx.createLinearGradient(0,-28,0,8)
  bell.addColorStop(0,'#ebffff')
  bell.addColorStop(.48,'#62dcff')
  bell.addColorStop(1,'#996dfa')
  ctx.beginPath()
  ctx.moveTo(-26,2)
  ctx.bezierCurveTo(-26,-37,26,-37,26,2)
  for(let x=26;x>-25;x-=13)ctx.quadraticCurveTo(x-6.5,12,x-13,2)
  ctx.fillStyle=bell
  ctx.fill()
  stroke('#474fbc',4)
  stroke('#d3fcff',2)
  arc(0,-1,20,20,3.52,1,'#fff',3)
  diamond(0,-7,8,'#fff6ce')
  for(const side of [-1,1])oval(12*side,-5,2,2,'#e5fffd')
  ctx.restore()
}
function islandField(g){
  const clock=g.time
  function link(m,t,color){
    ctx.beginPath()
    ctx.moveTo(X(m.x),Y(m.row))
    ctx.lineTo(X(t.x),Y(t.row))
    stroke('#3d214ac4',6);stroke(color,3)
  }
  for(const f of g.fires){
    box(X(f.col)+2,Y(f.row)-ch/2+2,cw-4,ch-4,7,'#ff671167','#ffd166',2)
    for(let i=0;i<6;i++)star(X(f.x)+38*Math.sin(i),Y(f.row)-28*Math.cos(clock*5+i),10,'#ffde67')
  }
  for(const s of g.snow)drawSnowSphere(X(s.x),Y(s.row),clock)
  for(const u of g.units)if(u.flowers)for(const f of u.flowers){
    const fxPos=X(f.x)+42,fyPos=Y(f.row)+20+Math.sin(clock*3+f.row)*4
    ctx.save()
    ctx.translate(fxPos,fyPos)
    oval(0,12,24,6,'#3c165c4d')
    glow(0,-24,34,'#e380ff')
    sprite(ctx,'sakura',0,16,86)
    for(let i=0;i<2;i++){
      const p=(clock*.55+i*.5+f.row*.2)%1
      leaf(Math.sin(p*tau+f.row)*26,-8-p*52,p*4+i,6*Math.sin(p*Math.PI),'#ffd1fb')
    }
    ctx.restore()
  }
  for(const m of g.mobs){
    if(m.dead)continue
    if(m.links)for(const t of m.links)link(m,t,'#ffce62')
    const c=m.cast
    if(!c)continue
    const x=X(m.x),y=Y(m.row)
    if(enemies[m.kind].natlan){NatlanFX.enemyIntent(g,m,c);continue}
    if(enemies[m.kind].fontaine){FontaineFX.enemyIntent(g,m,c);continue}
    if(enemies[m.kind].sumeru){sumeruIntent(m,c,clock);continue}
    if(c.target){
      const t=c.target,color=m.kind==='hitsuke'?'#ff9c5c':m.kind==='hydro'?'#81eaff':'#e9b7ff'
      link(m,t,color)
      seal(X(t.x),Y(t.row),44,color,clock*2,.94)
      box(X(t.x)-cw/2+2,Y(t.row)-ch/2+2,cw-4,ch-4,7,color+'31',color,2)
    }
    if(m.kind==='jintou'||m.kind==='enwai'||m.kind==='destroyer'){
      const dist=m.kind==='destroyer'?x-left:Math.min(x-left,cw*2)
      const color=m.kind==='jintou'?'#fff3d0':'#ff684a'
      polygon([x,y,x-dist,y-41,x-dist,y+41],color+'42',color,1.8)
    }
  }
}

// Forecast the locked cell or path, even if the original defender is removed.
function sumeruIntent(m,c,clock){
  const e=enemies[m.kind],p=c.point
  const color=e.stop==='water'||m.kind==='boneVulture'?'#ff9446':
    ['stretchVolt','boneScorpion'].includes(m.kind)?'#d5a2ff':
    ['sporeGale','sporeTide','stretchStone'].includes(m.kind)?'#81ffde':'#ff795a'
  const x=X(m.x),y=Y(m.row),tx=X(p.x),ty=Y(p.row)
  const tile=(x,y,w,h)=>box(x-w*cw/2+2,y-h*ch/2+2,w*cw-4,h*ch-4,9,color+'33',color,2)
  const line=['stretchGale','boneSerpent','boneFang','stretchFlare'].includes(m.kind)
  if(line){
    const d=Math.min(m.x,m.unmasked?1:e.reach)*cw
    polygon([x-d,y,x-d+24,y-28,x-d+24,y-18,x,y-18,x,y+18,x-d+24,y+18,x-d+24,y+28],color+'55',color,2)
  }else if(m.kind==='leafDancer'){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)tile(tx+cw*i,ty+ch*j,1,1)
  }else{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);stroke(color,2)
    const area=m.kind==='sporeGale'
    tile(tx,ty,area?3:1,area||m.kind==='boneVulture'&&!m.unmasked?3:1)
    if(m.kind==='boneCroc'&&!m.unmasked)tile(tx-cw,ty,1,1)
    seal(tx,ty,33,color,clock*3,.8)
  }
  arc(x,y+18,41,16,-Math.PI/2,tau*clamp(1-c.left/e.cast),color,4)
}

function sumeruEffects(g){
  for(const u of g.units){
    if(u.maxHp>heroes[u.kind].hp)diamond(X(u.x)+25,Y(u.row)-25,6,'#ffb461')
    if(u.linked)for(const v of u.linked){
      const a=Math.atan2(Y(v.row)-Y(u.row),X(v.x)-X(u.x))
      ray(X(u.x)+Math.cos(a)*28,Y(u.row)+Math.sin(a)*28,a,14,5,'#82ffe0')
    }
  }
  for(const p of g.cores){
    // Offset coincident cores on screen only. Damage always uses the original drop point.
    const pile=g.cores.filter(q=>q.row===p.row&&Math.abs(q.x-p.x)<.15)
    const slot=pile.indexOf(p)-(pile.length-1)*.5
    const x=X(p.x)+slot*29,y=Y(p.row)+26+Math.sin(g.time*5+p.x)*3
    if(p.bountiful){
      SumeruFX.bountifulCore(x,y,p.expires-g.time)
      continue
    }
    glow(x,y,24,'#abff41')
    diamond(x,y,13,'#35612e');diamond(x,y,10,'#efff83')
    leaf(x+2,y-8,-.6,9,'#91ed59')
    arc(x,y,16,16,-Math.PI/2,tau*clamp((p.expires-g.time)/5),'#fff7b5',2)
  }
  for(const f of g.flights){
    const t=clamp((g.time-f.start)/f.duration)
    const tracking=f.target&&!f.target.dead&&f.target.hp>0
    const dx=tracking?X(f.target.x)-X(f.x):cw,dy=tracking?Y(f.target.row)-Y(f.row):-Y(f.row)-50
    const color=f.hostile?'#ff605d':f.core?'#df98ff':'#bcff5d'
    for(let i=6;i>=0;i--){
      const k=Math.max(0,t-i*.022),bend=Math.sin(k*Math.PI)
      const x=X(f.x)+k*dx+(f.side||0)*bend*38,y=Y(f.row)+dy*k-(57+(f.side||0)*12)*bend+(f.core?27*(1-k):0)
      if(!i){glow(x,y,18,color);star(x,y,10,'#fff')}
      oval(x,y,7-i,7-i,color)
    }
  }
  for(const f of g.signals){
    const t=clamp((g.time-f.start)/f.duration),r=ease(t),k=f.kind
    ctx.save()
    ctx.translate(X(f.x),Y(f.row))
    ctx.globalAlpha=clamp((1-t)*2.4)
    if(k==='alhaitham'||k==='nahida'||k==='candace'){
      battlePose(k,{alhaitham:'空间斩',nahida:'赋种',candace:'决潮'}[k],116*unitScale,0,41*unitScale)
    }
    if(k==='domain'||k==='mirror'){
      SumeruFX.fieldClip(X(f.x),Y(f.row))
      if(k==='domain')SumeruFX.domain(t)
      else SumeruFX.reflection(f.step,t)
    }else if(k==='seedBurst'){
      seal(0,0,12+40*r,'#eaff8a',t*5,.88)
      burst(t,51,'#b7ff53',12)
      for(let i=0;i<4;i++){ctx.rotate(tau/4);leaf(8+41*r,0,t+.6,15*(1-t),'#ccff76')}
    }else if(k==='leaf'){
      seal(0,0,34,'#dcff82',t*3,1)
      for(let i=0;i<4;i++){ctx.rotate(tau/4);leaf(9,0,.6,16,'#c7ff70')}
    }else if(k==='cyno'){
      SumeruFX.claw(f.step,t)
    }else if(k==='ring'||k==='candace'||k==='echo'){
      const color=k==='echo'?'#daff72':'#84eeff'
      seal(0,0,cw*1.5*r,color,t*5,ch/cw)
      for(let j=0;j<3;j++)arc(0,0,cw*1.4*r,ch*1.4*r,t*5+j*tau/3,1.5,color,7)
    }else if(k==='dance'||k==='punch'||k==='spear'){
      if(k==='spear')ray(0,0,0,cw*r,5,'#fff6bd')
      else arc(0,0,cw*1.5*r,41,-1.2+r*.5,1.8,k==='punch'?'#ff9141':'#91edff',10)
    }else if(k==='sand'){
      seal(0,24,48,'#ff992c',g.time*3,.48)
      for(let i=0;i<8;i++)star(35*Math.cos(i),24-((i*.19+g.time)%1)*61,5,'#ffce63')
    }else if(k==='impact'){
      burst(t,44,'#ffbf78')
    }else if(k==='丰穰之核'){
      SumeruFX.bountifulBurst(t)
    }else if(k.endsWith('绽放')){
      const color=k==='烈绽放'?'#ffac61':k==='超绽放'?'#efbaff':'#dbff73'
      burst(t,54,color)
      label(k,0,23-31*t,18,color)
    }
    ctx.restore()
  }
}
