'use strict'

// All particles follow event-local time. Pausing, fast-forwarding and replaying
// effects never consume the combat RNG.
const clamp=n=>Math.min(1,Math.max(0,n))
const ease=t=>1-(1-clamp(t))**3
const roundDisplay=n=>Math.round(n+1e-9)||0
const fx=[]
const durations={
  approval:.94,mapleRise:Rules.heroes.kazuha.flight,mapleLand:.62,
  natlanStrike:.48,  natlan:.62,starfall:2.48,solar:2.66,sumeruAttack:.4,fontaineAttack:.4,fontaineBuff:.45,clorindeShot:.25,clorindePierce:.45,deploy:.52,removed:.37,fallen:.65,death:.58,contact:.23,hit:.78,
  shoot:.28,bolt:.42,slash:.47,combo:.43,cut:.57,bloom:.84,
  blast:.79,meteor:1.04,phoenix:1.04,heal:.95,refresh:.84,jade:.64,
  break:.74,breach:.74,push:.51,income:1.22,
  rifle:.43,summon:.79,wardUp:.65,wardHit:.67,
  crane:.42,windDrop:1.0,xiaoDash:.76,
  flame:.6,flare:.44,plant:.55,firework:.54,lyneyTrick:.82,snow:.5,thunder:.95,tenko:1.0,musou:Musou.duration,balemoon:Musou.balemoonDuration,jelly:.58,ripple:.84,
  cancel:.75,parry:.4,restore:.62,impact:.4,beam:.48,selfLoss:.45,soother:.88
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
    if(previous&&data.starHit==null){
      previous.data.spent+=data.spent
      previous.data.broken=data.broken
      previous.age=previous.t=0
      return
    }
  }
  const action=BattlePoses.release(type,u,data)
  if(action){
    const caster=type==='heal'?motionOf(data.source):state
    if(!(type==='natlan'&&u.kind==='skirk'&&action==='霜斩'&&caster.action==='汲取'&&animationTime-caster.cast<.35)){
      caster.cast=animationTime
      caster.action=action
    }
    if(type==='combo'){
      caster.path=data.burst?BattlePoses.keqingPath(u,data,stage):null
      caster.destination=data
    }
  }
  if(type==='hit'){
    state.hit=animationTime+(data.plunge?plungeDelay:0)
    // Include the splash damage of a reaction in its number, but keep
    // distinct reactions produced within the same frame visible.
    const previous=fx.find(f=>f.type==='hit'&&f.id===u.id&&f.age===0&&f.data.immune===data.immune&&!data.plunge&&f.data.columnCut===data.columnCut&&!!f.data.crit===!!data.crit)
    if(data.starHit==null&&previous&&(!data.reaction||!previous.data.reaction)){
      previous.data.damage+=data.damage
      if(data.reaction)Object.assign(previous.data,{reaction:data.reaction,extraReaction:data.extraReaction,aura:data.aura,element:data.element})
      return
    }
  }
  const x=X(u.x),y=Y(u.row)
  const f={type,id:u.id,x,y,kind:u.kind,age:0,t:0,data,action}
  if(data?.starHit!=null)f.age=-data.starHit*heroes.skirk.hitGap
  if(data?.columnCut)f.age=Musou.rowAt-Musou.columnAt
  if(data?.plunge){
    f.age=-plungeDelay
    if(type==='push')state.plungeMotion=u.motion
  }
  if(type==='death')f.form=u.kind==='brute'&&u.enraged?'rage':enemies[u.kind].broken||u.kind
  if(type==='lyneyTrick')f.variant=Math.floor(Math.random()*3)
  fx.push(f)
}
function advanceEffects(dt){
  const cut=Musou.active()
  const hold=cut?Math.max(0,Math.min(dt,Musou.hitAt(cut)-cut.age)):0
  let count=0
  for(const f of fx){
    f.age+=f===cut?dt:dt-hold
    const dur=f.type==='slash'&&f.kind==='frost'?.72:f.type==='slash'&&f.kind==='jean'&&f.data?.gale?.86:f.type==='slash'&&f.kind==='ayato'?(f.data?.final||f.data?.step===3?.68:.60):durations[f.type]
    f.t=Math.max(0,f.age/dur)
    if(f.t<1)fx[count++]=f
  }
  fx.length=count
  layoutDamage()
}

// Resolve positions once per impact. A crowd can share a number when all
// targets at that position took the same damage from the same reaction.
function layoutDamage(){
  // Only show the current cut over each target during the five-hit flurry.
  for(const f of fx)if(f.type==='hit'&&f.data.starHit<heroes.skirk.hits-1&&f.age>=heroes.skirk.hitGap)f.grouped=true
  const numbers=fx.filter(f=>f.type==='hit'&&f.age>=0&&!f.grouped)
  const placed=numbers.filter(f=>f.labelX!=null && f.age<.54)
  const groups=new Map()
  for(const f of numbers){
    if(f.labelX!=null)continue
    const {damage,reaction,element}=f.data
    const shown=f.data.immune?'免疫':roundDisplay(damage)
    const key=[f.x,f.y,shown,element,f.data.immune,reaction?.name,f.data.extraReaction?.name,!!f.data.crit].join('/')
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
    const digits=String(f.data.immune?'免疫':roundDisplay(f.data.damage)).length
    f.width=Math.max(f.data.extraReaction?112:f.data.reaction?60:f.data.crit?68:40,digits*15+(f.count>1?44:4))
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

function jadeRune(x,y,scaleX,size,alpha=1){
  if(Math.abs(scaleX)<.06||alpha<=.02)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(Math.abs(scaleX),1)
  ctx.globalAlpha*=alpha
  // Pure glowing Geo energy crystal diamond (no dark frame/outline).
  glow(0,0,size*1.65,'#ffbf47')
  polygon([0,-size*1.22,size*.74,0,0,size*1.22,-size*.74,0],'#f2a832cc','#fff2b899',.8)
  polygon([0,-size*.72,size*.42,0,0,size*.72,-size*.42,0],'#ffd96e')
  polygon([0,-size*.72,0,0,-size*.42,0],'#fffbe0dd')
  ctx.restore()
}
function jadeCylinderGeom(hit=0){
  return {rx:46+hit*3.5,ry:12+hit*1,topY:-74,botY:39}
}
function jadeCylinderBack(phase,hit=0){
  const {rx,ry,topY,botY}=jadeCylinderGeom(hit)
  ctx.save()
  // Soft translucent rear Geo energy membrane.
  const backGrad=ctx.createLinearGradient(-rx,0,rx,0)
  backGrad.addColorStop(0,'rgba(168,98,22,0.34)')
  backGrad.addColorStop(.24,'rgba(218,146,44,0.18)')
  backGrad.addColorStop(.5,'rgba(248,194,88,0.12)')
  backGrad.addColorStop(.76,'rgba(218,146,44,0.18)')
  backGrad.addColorStop(1,'rgba(168,98,22,0.34)')
  ctx.beginPath()
  ctx.ellipse(0,topY,rx,ry,0,Math.PI,tau)
  ctx.lineTo(rx,botY)
  ctx.ellipse(0,botY,rx,ry,0,0,Math.PI,true)
  ctx.closePath()
  ctx.fillStyle=backGrad
  ctx.fill()
  // Soft amber-gold top cap glow (no hard dark lid rim).
  const capGrad=ctx.createRadialGradient(0,topY,4,0,topY,rx)
  capGrad.addColorStop(0,'rgba(255,232,162,0.22)')
  capGrad.addColorStop(.7,'rgba(222,150,48,0.16)')
  capGrad.addColorStop(1,'rgba(196,120,28,0.02)')
  ctx.beginPath()
  ctx.ellipse(0,topY,rx,ry,0,0,tau)
  ctx.fillStyle=capGrad
  ctx.fill()
  // Delicate glowing rear energy arcs at top & base.
  ctx.beginPath();ctx.ellipse(0,topY,rx,ry,0,Math.PI,tau)
  stroke('rgba(255,220,128,0.42)',1.8)
  ctx.beginPath();ctx.ellipse(0,botY,rx,ry,0,Math.PI,tau)
  stroke('rgba(232,162,56,0.38)',2.0)
  // Soft ascending warm-gold energy motes behind the hero.
  for(let i=0;i<3;i++){
    const mt=(phase*.36+i/3)%1
    const mx=Math.sin(i*2.6+phase*.7)*rx*.68
    const my=botY-mt*(botY-topY)
    star(mx,my,4.6*Math.sin(mt*Math.PI),'#ffe9a8')
  }
  // Back-half orbiting luminous Geo crystal diamonds (sin < 0).
  const a=phase*1.15
  for(let i=0;i<4;i++){
    const ang=a+i*Math.PI/2
    if(Math.sin(ang)>=0)continue
    const rxPos=Math.cos(ang)*(rx+1)
    const ryPos=-18+Math.sin(ang)*10+Math.sin(phase*2.2+i)*3
    jadeRune(rxPos,ryPos,Math.sin(ang),7.8,.62)
  }
  ctx.restore()
}
function jadeCylinderFront(phase,hit=0){
  const {rx,ry,topY,botY}=jadeCylinderGeom(hit)
  ctx.save()
  // Clipped translucent front energy membrane with Fresnel amber-gold sheen.
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-rx,topY)
  ctx.ellipse(0,topY,rx,ry,0,Math.PI,0,true)
  ctx.lineTo(rx,botY)
  ctx.ellipse(0,botY,rx,ry,0,0,Math.PI,false)
  ctx.closePath()
  ctx.clip()
  const frontGrad=ctx.createLinearGradient(-rx,0,rx,0)
  frontGrad.addColorStop(0,'rgba(248,188,66,0.56)')
  frontGrad.addColorStop(.14,'rgba(206,128,30,0.28)')
  frontGrad.addColorStop(.32,'rgba(255,214,118,0.08)')
  frontGrad.addColorStop(.68,'rgba(255,214,118,0.08)')
  frontGrad.addColorStop(.86,'rgba(206,128,30,0.28)')
  frontGrad.addColorStop(1,'rgba(248,188,66,0.56)')
  ctx.fillStyle=frontGrad
  ctx.fillRect(-rx-2,topY-ry-2,(rx+2)*2,botY-topY+ry*2+4)
  // Soft vertical-gradient fade near top/bottom inside edge curtains.
  const vGrad=ctx.createLinearGradient(0,topY-ry,0,botY+ry)
  vGrad.addColorStop(0,'rgba(255,232,160,0.28)')
  vGrad.addColorStop(.16,'rgba(255,214,110,0.02)')
  vGrad.addColorStop(.84,'rgba(255,214,110,0.02)')
  vGrad.addColorStop(1,'rgba(232,152,38,0.24)')
  ctx.fillStyle=vGrad
  ctx.fillRect(-rx-2,topY-ry-2,(rx+2)*2,botY-topY+ry*2+4)
  // Subtle translucent crystalline Geo lattice on the curved left & right flanks.
  const drift=(phase*14)%26
  for(const side of [-1,1]){
    ctx.save()
    ctx.globalAlpha*=.34
    for(let row=-1;row<5;row++){
      const cy=botY-row*26-drift
      const cx=side*(rx-11)
      ctx.beginPath()
      ctx.moveTo(cx,cy-12)
      ctx.lineTo(cx+7.5,cy)
      ctx.lineTo(cx,cy+12)
      ctx.lineTo(cx-7.5,cy)
      ctx.closePath()
      stroke('#ffe9a6',1.0)
    }
    ctx.restore()
  }
  // Curved-glass ivory-gold specular reflection streak.
  const specX=-rx*.46
  const specGrad=ctx.createLinearGradient(specX-10,0,specX+10,0)
  specGrad.addColorStop(0,'rgba(255,245,204,0)')
  specGrad.addColorStop(.5,'rgba(255,245,204,0.24)')
  specGrad.addColorStop(1,'rgba(255,245,204,0)')
  ctx.fillStyle=specGrad
  ctx.fillRect(specX-10,topY-ry,20,botY-topY+ry*2)
  // Soft upward-gliding translucent energy band inside the barrier.
  const scanT=(phase*.34)%1
  const scanY=botY-scanT*(botY-topY)
  ctx.save()
  ctx.globalAlpha*=.46*Math.sin(scanT*Math.PI)
  ctx.beginPath();ctx.ellipse(0,scanY,rx,ry,0,0,Math.PI)
  stroke('rgba(255,240,180,0.85)',4.2)
  stroke('#fffbe6',1.5)
  ctx.restore()
  ctx.restore()
  // Soft glowing vertical Fresnel energy edges (no solid cage bars!).
  for(const side of [-1,1]){
    const ex=side*rx
    const edgeFade=ctx.createLinearGradient(0,topY,0,botY)
    edgeFade.addColorStop(0,'rgba(255,224,132,0.18)')
    edgeFade.addColorStop(.2,'rgba(255,206,92,0.52)')
    edgeFade.addColorStop(.8,'rgba(255,206,92,0.52)')
    edgeFade.addColorStop(1,'rgba(232,158,48,0.22)')
    ctx.beginPath();ctx.moveTo(ex,topY);ctx.lineTo(ex,botY)
    stroke(edgeFade,4.8)
    const coreFade=ctx.createLinearGradient(0,topY,0,botY)
    coreFade.addColorStop(0,'rgba(255,248,214,0.15)')
    coreFade.addColorStop(.25,'rgba(255,244,196,0.72)')
    coreFade.addColorStop(.75,'rgba(255,244,196,0.72)')
    coreFade.addColorStop(1,'rgba(255,240,186,0.22)')
    ctx.beginPath();ctx.moveTo(ex,topY);ctx.lineTo(ex,botY)
    stroke(coreFade,1.4)
  }
  // Luminous soft top & bottom energy rings (no dark bolted hoops).
  ctx.beginPath();ctx.ellipse(0,topY,rx,ry,0,0,Math.PI)
  stroke('rgba(255,224,132,0.58)',3.2)
  ctx.beginPath();ctx.ellipse(0,topY,rx,ry,0,.22,Math.PI-.22)
  stroke('rgba(255,248,218,0.82)',1.3)
  ctx.beginPath();ctx.ellipse(0,botY,rx,ry,0,0,Math.PI)
  stroke('rgba(224,146,36,0.56)',4.2)
  ctx.beginPath();ctx.ellipse(0,botY,rx,ry,0,.18,Math.PI-.18)
  stroke('rgba(255,232,152,0.82)',1.6)
  // Tiny luminous amber wisps rising softly off the barrier crown.
  for(let i=0;i<3;i++){
    const wt=(phase*.48+i/3)%1
    const wx=Math.cos(phase*.9+i*2.1)*rx*.58
    const wy=topY-wt*14
    star(wx,wy,3.2*Math.sin(wt*Math.PI),'#fff2be')
  }
  // Hit impact radiant golden barrier shockwave.
  if(hit>0){
    ctx.save()
    ctx.globalAlpha*=clamp(hit*1.2)
    ctx.beginPath()
    ctx.ellipse(0,-18,rx+hit*6,ry+hit*3,0,0,Math.PI)
    stroke('rgba(255,216,96,0.72)',5.2*hit+1.2)
    stroke('#fffbe0',1.8*hit+.4)
    ctx.restore()
  }
  // Front-half orbiting luminous Geo crystal diamonds (sin >= 0).
  const a=phase*1.15
  for(let i=0;i<4;i++){
    const ang=a+i*Math.PI/2
    if(Math.sin(ang)<0)continue
    const rxPos=Math.cos(ang)*(rx+1)
    const ryPos=-18+Math.sin(ang)*10+Math.sin(phase*2.2+i)*3
    jadeRune(rxPos,ryPos,Math.sin(ang),8.4,.92)
  }
  ctx.restore()
}
function jadeApplyBurst(t){
  const fade=clamp((1-t)*1.8)
  const open=ease(clamp(t*2.4))
  const rx=46*(.72+.34*open)
  const ry=12*(.72+.34*open)
  const topY=-74+7,botY=39+7
  const curTop=botY-(botY-topY)*open
  ctx.save()
  ctx.globalAlpha*=fade
  // Rising luminous translucent amber-gold energy curtain.
  const sg=ctx.createLinearGradient(-rx,0,rx,0)
  sg.addColorStop(0,'rgba(255,214,108,0.54)')
  sg.addColorStop(.5,'rgba(232,162,56,0.12)')
  sg.addColorStop(1,'rgba(255,214,108,0.54)')
  ctx.beginPath()
  ctx.ellipse(0,curTop,rx,ry,0,Math.PI,tau)
  ctx.lineTo(rx,botY)
  ctx.ellipse(0,botY,rx,ry,0,0,Math.PI,false)
  ctx.closePath()
  ctx.fillStyle=sg
  ctx.fill()
  // Soft glowing expanding imperial-gold energy rings (no dark stroke).
  ctx.beginPath();ctx.ellipse(0,curTop,rx,ry,0,0,tau)
  stroke('rgba(255,218,118,0.72)',4.2);stroke('#fff8d6',1.6)
  ctx.beginPath();ctx.ellipse(0,botY,rx*1.12,ry*1.12,0,0,tau)
  stroke('rgba(248,184,68,0.68)',2.8)
  // 6 gilded Geo diamond shards orbiting outward as the barrier coalesces.
  for(let i=0;i<6;i++){
    const ang=i*tau/6+t*2.8
    const d=rx+10+ease(t)*18
    gemShard(Math.cos(ang)*d,-16+Math.sin(ang)*22-t*14,8.2*(1-t*.35),ang,'#ffd25e')
  }
  ctx.restore()
}
function ward(u,phase,hit){
  if(u.jade)jadeCylinderFront(phase,hit)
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

const VentiVortex=(()=>{
  function state(v,clock){
    const age=Math.max(0,clock-v.start)
    const dur=v.h.duration||2
    const t=clamp(age/dur)
    const open=ease(age/.16)
    const fade=clamp((1-t)/.16)
    const pullBoost=clamp(1-age/.36)
    const interval=v.h.interval||.4
    const pulseFrac=(((age%interval)+interval)%interval)/interval
    const pulseFlash=Math.exp(-pulseFrac*5.5)
    return {age,dur,t,open,fade,pullBoost,pulseFrac,pulseFlash}
  }

  // Paint a closed, aerodynamically tapered ribbon along a tilted elliptical arc.
  function windRibbon(rx,ry,tilt,start,span,width,color,yOff=0,steps=16){
    if(span<=.03||width<=.2)return
    const ct=Math.cos(tilt),st=Math.sin(tilt)
    const upper=[],lower=[]
    for(let i=0;i<=steps;i++){
      const p=i/steps
      const a=start+span*p
      const ca=Math.cos(a),sa=Math.sin(a)
      const lx=rx*ca,ly=ry*sa
      const px=lx*ct-ly*st
      const py=lx*st+ly*ct+yOff
      // Tangent vector in rotated frame for smooth normal extrusion
      const tx=(-rx*sa)*ct-(ry*ca)*st
      const ty=(-rx*sa)*st+(ry*ca)*ct
      const tl=Math.hypot(tx,ty)||1
      const nx=-ty/tl,ny=tx/tl
      const half=width*.5*Math.pow(Math.sin(p*Math.PI),.85)
      upper.push(px+nx*half,py+ny*half)
      lower.push(px-nx*half,py-ny*half)
    }
    ctx.beginPath()
    ctx.moveTo(upper[0],upper[1])
    for(let i=2;i<upper.length;i+=2)ctx.lineTo(upper[i],upper[i+1])
    for(let i=lower.length-2;i>=0;i-=2)ctx.lineTo(lower[i],lower[i+1])
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }

  // Split a continuous orbiting arc into contiguous back (sin<=0) or front (sin>=0)
  // sub-arcs so ribbons physically weave behind and in front of pulled enemies.
  function orbitRibbon(rx,ry,tilt,start,span,width,outerCol,midCol,edgeCol,yOff,pass){
    const back=pass==='back'
    const steps=28
    let runStart=null
    const flush=(s,e)=>{
      const sub=e-s
      if(sub<.10)return
      windRibbon(rx,ry,tilt,s,sub,width,outerCol,yOff,14)
      if(midCol)windRibbon(rx,ry,tilt,s+sub*.04,sub*.92,width*.44,midCol,yOff,12)
      if(edgeCol)windRibbon(rx,ry,tilt,s+sub*.10,sub*.74,Math.max(1.2,width*.15),edgeCol,yOff-1,10)
    }
    for(let i=0;i<=steps;i++){
      const a=start+span*(i/steps)
      const sa=Math.sin(a)
      const inPass=back?sa<=.06:sa>=-.06
      if(inPass&&runStart===null)runStart=a
      else if(!inPass&&runStart!==null){flush(runStart,a);runStart=null}
    }
    if(runStart!==null)flush(runStart,start+span)
  }

  function dandelion(x,y,r,angle,alpha=1){
    if(r<=.5||alpha<=.02)return
    ctx.save()
    ctx.globalAlpha*=clamp(alpha)
    ctx.translate(x,y)
    ctx.rotate(angle)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      const ex=Math.cos(a)*r,ey=Math.sin(a)*r
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.quadraticCurveTo(ex*.45-ey*.25,ey*.45+ex*.25,ex,ey)
      stroke('#e8fff8bb',.95)
      oval(ex,ey,.9,.9,'#ffffff')
    }
    oval(0,0,r*.24,r*.24,'#fffee8')
    ctx.restore()
  }

  // Barbatos four-point Mondstadt wind-compass astrolabe on the ground.
  function windCompass(radius,spin,alpha,flash){
    ctx.save()
    ctx.globalAlpha*=clamp(alpha)
    ctx.rotate(spin)
    arc(0,0,radius,radius,0,tau,'rgba(124,255,222,'+(.42+flash*.28)+')',1.7)
    arc(0,0,radius*.80,radius*.80,0,tau,'rgba(216,255,244,'+(.28+flash*.22)+')',1.15)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      ctx.save()
      ctx.rotate(a)
      polygon([radius*.34,0,radius*.82,-radius*.075,radius*1.04,0,radius*.82,radius*.075],'rgba(154,255,232,'+(.26+flash*.26)+')','rgba(235,255,249,'+(.58+flash*.25)+')',1.1)
      diamond(radius*.80,0,radius*.065,'#fff1b2')
      ctx.restore()
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4
      ctx.save()
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(radius*.72,0)
      ctx.lineTo(radius*.92,0)
      stroke('rgba(184,255,240,'+(.40+flash*.2)+')',1.3)
      ctx.restore()
    }
    ctx.restore()
  }

  const TIERS=[
    // [rx, ry, yOff, tilt, speed, width, phase]
    [54,18,34,-.16,9.2,11.0,0.0],
    [72,24,10,.13,-7.8,13.5,1.6],
    [90,29,-16,-.12,8.6,15.5,3.1],
    [104,33,-44,.16,-7.1,13.0,4.4],
    [116,35,-72,-.09,6.4,10.5,5.7]
  ]

  function arrow(x,y,clock,travelled,mode='ultimate'){
    ctx.save()
    ctx.translate(x,y)
    if(mode==='normal'){
      ctx.beginPath()
      ctx.rect(-Math.max(0,travelled-12),-28,travelled+56,56)
      ctx.clip()
      // Dead-straight aerodynamic backing + vivid emerald shaft + blazing white core
      const bg=ctx.createLinearGradient(-84,0,20,0)
      bg.addColorStop(0,'rgba(4,62,68,0)')
      bg.addColorStop(.62,'rgba(4,62,68,.48)')
      bg.addColorStop(1,'rgba(4,62,68,.18)')
      polygon([-84,-.4,12,-4.6,22,0,12,4.6,-84,.4],bg)
      const shaft=ctx.createLinearGradient(-84,0,20,0)
      shaft.addColorStop(0,'rgba(44,235,196,0)')
      shaft.addColorStop(.52,'rgba(56,236,198,.68)')
      shaft.addColorStop(1,'#f2fffb')
      polygon([-84,-.2,12,-2.6,22,0,12,2.6,-84,.2],shaft)
      ray(18,0,Math.PI,82,1.2,'#ffffff')
      // Two razor-straight parallel wind-shear streaks
      for(const sy of [-5.5,5.5]){
        const sg=ctx.createLinearGradient(-72,sy,6,sy)
        sg.addColorStop(0,'rgba(182,255,236,0)')
        sg.addColorStop(1,'rgba(220,255,246,.78)')
        ctx.beginPath();ctx.moveTo(-72,sy);ctx.lineTo(6,sy)
        stroke(sg,1.0)
      }
      // Crisp swept-back sonic wind chevron
      ctx.beginPath()
      ctx.moveTo(-14,-10.5);ctx.lineTo(8,0);ctx.lineTo(-14,10.5)
      stroke('rgba(5,72,78,.52)',3.0)
      stroke('rgba(168,255,233,.92)',1.4)
      // Acute swept-back razor arrowhead
      glow(6,0,14,'#2ee5be')
      polygon([24,0,-2,-6.4,5.5,0,-2,6.4],'#b6ffec','#ffffff',1.15)
      polygon([22,0,3,-2.6,8,0,3,2.6],'#ffffff')
      ctx.restore()
      return
    }
    const isUlt=mode==='ultimate'
    if(isUlt)ctx.scale(1.15,1.15)
    ctx.beginPath()
    ctx.rect(-Math.max(0,travelled-14),-50,travelled+94,100)
    ctx.clip()

    // 1. High-velocity piercing wind-lance core (dead-straight, zero wave)
    const backGrad=ctx.createLinearGradient(-144,0,34,0)
    backGrad.addColorStop(0,'rgba(3,52,58,0)')
    backGrad.addColorStop(.52,'rgba(3,52,58,.60)')
    backGrad.addColorStop(1,'rgba(3,52,58,.24)')
    polygon([-144,-1.0,16,-9.5,34,0,16,9.5,-144,1.0],backGrad)
    const coreGrad=ctx.createLinearGradient(-144,0,34,0)
    coreGrad.addColorStop(0,'rgba(34,229,189,0)')
    coreGrad.addColorStop(.44,'rgba(34,229,189,.58)')
    coreGrad.addColorStop(.82,'rgba(182,255,236,.90)')
    coreGrad.addColorStop(1,'#ffffff')
    polygon([-144,-.4,18,-4.8,32,0,18,4.8,-144,.4],coreGrad)
    ray(32,0,Math.PI,140,1.9,'#ffffff')

    // 2. Four dead-straight high-speed wind-shear razor lines
    for(const [sy,len,lw,a] of [[-7.5,138,1.5,.88],[7.5,138,1.5,.88],[-14.5,112,1.15,.62],[14.5,112,1.15,.62]]){
      const g=ctx.createLinearGradient(12-len,sy,12,sy)
      g.addColorStop(0,'rgba(168,255,233,0)')
      g.addColorStop(.75,'rgba(110,251,224,'+a+')')
      g.addColorStop(1,'rgba(248,255,253,'+a+')')
      ctx.beginPath();ctx.moveTo(12-len,sy);ctx.lineTo(12,sy)
      stroke(g,lw)
    }

    // 3. Three swept-back supersonic hurricane Mach-cone chevrons racing backward
    for(let i=0;i<3;i++){
      const p=((clock*5.2+i/3)%1)
      const cx=22-p*84
      const dx=-34-p*18
      const dy=14+p*15
      const alpha=Math.sin(p*Math.PI)*.96
      ctx.save()
      ctx.globalAlpha*=alpha
      const drawCone=()=>{
        ctx.beginPath()
        ctx.moveTo(cx+dx,-dy)
        ctx.lineTo(cx,0)
        ctx.lineTo(cx+dx,dy)
      }
      drawCone();stroke('rgba(4,64,70,.58)',5.0)
      drawCone();stroke('#36f2cb',2.6)
      drawCone();stroke('#f6fffd',1.2)
      ctx.restore()
    }

    // 4. Straight-streaking sharp wind-blade slivers & emerald leaves
    for(let i=0;i<4;i++){
      const p=((clock*4.4+i*.25)%1)
      const sx=-14-p*114
      const sy=(i%2?-1:1)*(7+(i<2?6:13))
      const sl=(18-p*6)*(i<2?1:.8)
      ctx.save()
      ctx.globalAlpha*=1-p*.82
      polygon([sx+sl*.5,sy,sx-sl*.5,sy-1.6,sx-sl*.5,sy+1.6],i%2?'#ebfff9':'#6efbe0')
      ctx.restore()
    }
    for(let i=0;i<2;i++){
      const p=((clock*3.6+i*.5)%1)
      const lx=-16-p*102
      const ly=(i?1:-1)*(11+p*7)
      leaf(lx,ly,0,5.8*(1-p*.3),i?'#b6ffea':'#4ef2cc')
    }

    // 5. Razor piercing spearhead (with swept wing-blades & faceted diamond core for ultimate)
    glow(6,0,isUlt?26:24,'#18d9b4')
    if(isUlt){
      // Twin swept-back razor side wing-blades
      polygon([14,-6,-18,-20,-2,-4],'#064952','#7affdf',1.3)
      polygon([14,6,-18,20,-2,4],'#064952','#7affdf',1.3)
      // Longer, sharper double-barbed spearhead
      polygon([44,0,2,-13.5,14,0,2,13.5],'#8effe4','#ffffff',1.6)
      polygon([42,0,10,-4.8,17,0,10,4.8],'#ffffff')
      // Faceted sharp 4-point dark-teal diamond singularity (replaces round orb)
      polygon([21,0,9.5,-3.2,6,-13,2.5,-3.2,-13,0,2.5,3.2,6,13,9.5,3.2],'#04343b','#7cffdf',1.4)
      // Piercing white needle-flare cross slicing through center
      polygon([32,0,6,-2.0,-14,0,6,2.0],'#ffffff')
      polygon([6,-17,8,0,6,17,4,0],'#f2fffc')
    }else{
      polygon([36,0,-2,-11.5,11,0,-2,11.5],'#b8ffee','#ffffff',1.5)
      polygon([34,0,5,-4.6,13,0,5,4.6],'#ffffff')
      // Sharp horizontal/vertical tip glint
      polygon([22,0,10,-2.0,-2,0,10,2.0],'#ffffff')
      polygon([10,-9.5,11.6,0,10,9.5,8.4,0],'#f2fffc')
    }
    ctx.restore()
  }

  function ground(v,clock){
    const {age,open,fade,pullBoost,pulseFrac,pulseFlash}=state(v,clock)
    const alpha=clamp(fade*(.25+.75*open))
    if(alpha<=.01)return
    const cx=X(v.x),cy=Y(v.row)
    const rx=cw*(v.ellipse2?(v.h.radius||2):(v.h.width||1.5)/2)
    const ry=ch*(v.ellipse2?(v.h.radius||2):1.5)
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,topY,cw*stage.cols,ch*stage.rows)
    ctx.clip()
    ctx.translate(cx,cy)
    ctx.globalAlpha*=alpha

    // 1. Deeper pressure-well elliptical shadow for strong contrast on bright grass.
    const well=ctx.createRadialGradient(0,0,rx*.06,0,0,rx)
    well.addColorStop(0,'rgba(2,28,35,.58)')
    well.addColorStop(.42,'rgba(6,82,86,.38)')
    well.addColorStop(.76,'rgba(18,186,158,.20)')
    well.addColorStop(1,'rgba(26,216,178,0)')
    ctx.save()
    ctx.scale(1,ry/rx)
    oval(0,0,rx*1.02,rx*1.02,well)
    ctx.restore()

    // 2. Outer perimeter wind-sheer rim marking exact 1.5 x 3 pull boundary.
    arc(0,0,rx,ry,0,tau,'rgba(6,84,88,'+(.34+pulseFlash*.14)+')',5.0)
    arc(0,0,rx,ry,0,tau,'rgba(34,224,184,'+(.40+pulseFlash*.18)+')',2.6)
    for(let i=0;i<4;i++){
      const a=age*1.8+i*Math.PI/2
      arc(0,0,rx*.99,ry*.99,a,.74,'rgba(210,255,244,.88)',2.0)
    }

    // 3. Barbatos 4-point wind-compass astrolabe rotating counter-clockwise.
    ctx.save()
    ctx.scale(1,ry/rx)
    windCompass(rx*.70,-age*1.35,.88+.12*pulseFlash,pulseFlash)
    ctx.restore()

    // 4. Eight inward logarithmic suction streams telegraphing 3-row pull.
    const streamSpeed=1.65+pullBoost*1.4
    for(let i=0;i<8;i++){
      const p=((age*streamSpeed+i*.125)%1)
      const r0=.99-p*.70
      const r1=Math.max(.18,r0-.26)
      const baseA=i*tau/8+age*1.6+(1-r0)*1.45
      const env=Math.sin(p*Math.PI)
      const drawStream=()=>{
        ctx.beginPath()
        for(let s=0;s<=7;s++){
          const q=s/7
          const rr=r0+(r1-r0)*q
          const ang=baseA+q*.64
          const px=Math.cos(ang)*rx*rr,py=Math.sin(ang)*ry*rr
          if(s===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
        }
      }
      drawStream();stroke('rgba(5,68,74,'+(env*(.30+pullBoost*.22))+')',4.2+env*2.0)
      drawStream();stroke('rgba(124,255,222,'+(env*(.58+pullBoost*.32))+')',1.8+env*1.8)
      const tx=Math.cos(baseA+.64)*rx*r1,ty=Math.sin(baseA+.64)*ry*r1
      star(tx,ty,2.8*env,'#f4fffc')
    }

    // 5. Implosion ripple contracting inward on every 0.4s damage pulse.
    const ripScale=.94-pulseFrac*.72
    const ripAlpha=Math.sin(pulseFrac*Math.PI)*.80
    arc(0,0,rx*ripScale,ry*ripScale,0,tau,'rgba(215,255,246,'+ripAlpha+')',1.8+pulseFlash*1.6)

    ctx.restore()
  }

  function behind(g){
    for(const v of g.vortices){
      const {age,t,open,fade,pulseFlash}=state(v,g.time)
      const alpha=clamp(fade*(.25+.75*open))
      if(alpha<=.01)continue
      const diss=t>.80?(t-.80)/.20:0
      const s=(.35+.65*open)*(1+.08*(1-fade))*(1+.04*pulseFlash)*(1+diss*.10)*(v.ellipse2?1.18:1)
      ctx.save()
      ctx.translate(X(v.x),Y(v.row)-14)
      ctx.scale(s,s)
      ctx.globalAlpha*=alpha

      // 1. Atmospheric hourglass updraft funnel column with dark-teal depth core.
      const colGrad=ctx.createLinearGradient(0,56,0,-104)
      colGrad.addColorStop(0,'rgba(4,42,48,.42)')
      colGrad.addColorStop(.38,'rgba(7,86,90,.34)')
      colGrad.addColorStop(.72,'rgba(22,188,162,.24)')
      colGrad.addColorStop(1,'rgba(154,255,234,0)')
      ctx.beginPath()
      ctx.moveTo(-58,56)
      ctx.bezierCurveTo(-36,8,-62,-44,-114,-104)
      ctx.lineTo(114,-104)
      ctx.bezierCurveTo(62,-44,36,8,58,56)
      ctx.closePath()
      ctx.fillStyle=colGrad
      ctx.fill()

      // 2. Soft dark-teal painterly cyclone wisps behind luminous ribbons (value contrast!).
      for(let i=0;i<TIERS.length;i++){
        const [rx,ry,yOff,tilt,spd,w,ph]=TIERS[i]
        const start=age*spd+ph
        orbitRibbon(rx*1.04,ry*1.04,tilt,start-.2,4.1,w*1.45,
          'rgba(4,44,50,.48)',
          'rgba(8,98,96,.38)',
          null,yOff+3,'back')
        orbitRibbon(rx,ry,tilt,start,3.9,w,
          i%2?'rgba(20,184,156,.68)':'rgba(10,126,120,.72)',
          'rgba(86,247,210,.62)',
          'rgba(216,255,246,.76)',
          yOff,'back')
        orbitRibbon(rx*.86,ry*.86,tilt*.8,start+2.6,2.3,w*.70,
          'rgba(5,56,64,.52)',
          'rgba(34,224,184,.50)',
          null,yOff+4,'back')
      }

      // 3. Elevated razor-sharp Anemo Cyclone Star-Core hovering above the crowd
      // (replaces rounded sphere with scythe wind-blades, shuriken pinwheel & faceted needle star).
      const eyeY=-56
      const eyeGlow=ctx.createRadialGradient(0,eyeY,2,0,eyeY,46+pulseFlash*10)
      eyeGlow.addColorStop(0,'rgba(116,255,226,.48)')
      eyeGlow.addColorStop(.5,'rgba(12,158,142,.20)')
      eyeGlow.addColorStop(1,'rgba(6,73,82,0)')
      oval(0,eyeY,46+pulseFlash*10,34+pulseFlash*7,eyeGlow)

      // Four fast-spinning tapered scythe wind-blades orbiting closely around the core
      ctx.save()
      ctx.translate(0,eyeY)
      for(const [rx,ry,tilt,spd,span,w,col,edge] of [
        [30,14,-.24,8.6,1.65,4.2,'rgba(5,72,80,.82)','rgba(116,255,228,.92)'],
        [36,16,.28,-7.4,1.55,3.8,'rgba(40,236,196,.78)','rgba(244,255,253,.95)'],
        [42,17,-.10,6.6,1.45,3.4,'rgba(5,72,80,.72)','rgba(92,250,212,.88)'],
        [28,13,.42,-9.2,1.50,4.6,'rgba(40,236,196,.72)','#f4fffd']
      ]){
        const a=age*spd
        windRibbon(rx,ry,tilt,a,span,w,col,0,12)
        windRibbon(rx,ry,tilt,a+.10,span*.76,Math.max(1.2,w*.36),edge,0,10)
      }

      // Spinning 4-blade dark-teal shuriken/pinwheel singularity
      ctx.save()
      ctx.rotate(age*6.2)
      const br=22+pulseFlash*4
      for(let i=0;i<4;i++){
        ctx.save()
        ctx.rotate(i*Math.PI/2)
        polygon([0,0,br*.28,-br*.34,br,-br*.06,br*.42,br*.14],'#04353d','#68ffdf',1.2)
        ctx.restore()
      }
      ctx.restore()

      // Counter-rotating diagonal emerald-white 4-point needle star
      ctx.save()
      ctx.rotate(-age*3.8)
      const dr=17+5*pulseFlash,dw=dr*.14
      polygon([0,-dr,dw,-dw,dr,0,dw,dw,0,dr,-dw,dw,-dr,0,-dw,-dw],'#9effe7','#eafff9',.8)
      ctx.restore()

      // Primary blazing pure-white 4-point needle flare
      ctx.save()
      ctx.rotate(age*2.4)
      const sr=24+9*pulseFlash,sw=sr*.12
      polygon([0,-sr,sw,-sw,sr,0,sw,sw,0,sr,-sw,sw,-sr,0,-sw,-sw],'#ffffff')
      ctx.restore()

      // Crisp horizontal/vertical micro-glint
      polygon([12,0,0,-1.4,-12,0,0,1.4],'#ffffff')
      polygon([0,-12,1.4,0,0,12,-1.4,0],'#ffffff')
      ctx.restore()

      ctx.restore()
    }
  }

  function front(g){
    for(const v of g.vortices){
      const {age,t,open,fade,pulseFlash}=state(v,g.time)
      const alpha=clamp(fade*(.25+.75*open))
      if(alpha<=.01)continue
      const diss=t>.80?(t-.80)/.20:0
      const s=(.35+.65*open)*(1+.08*(1-fade))*(1+.04*pulseFlash)*(1+diss*.14)*(v.ellipse2?1.18:1)
      ctx.save()
      ctx.translate(X(v.x),Y(v.row)-14)
      ctx.scale(s,s)
      ctx.globalAlpha*=alpha

      // 1. Airy front-hemisphere sweeping gale ribbons wrapping around enemies.
      // Lower tiers stay gossamer so enemy silhouettes and HP bars read clearly.
      for(let i=0;i<TIERS.length;i++){
        const [rx,ry,yOff,tilt,spd,w,ph]=TIERS[i]
        const start=age*spd+ph
        const tiltVar=tilt+(i%2?-.07:.05)*Math.sin(age*3+i)
        const thin=1-diss*.35
        const isLower=i<=2
        const oa=isLower?.26:.46
        const ma=isLower?.48:.72
        const ea=isLower?.68:.90
        orbitRibbon(rx,ry,tiltVar,start,3.8,w*thin,
          'rgba(10,148,136,'+oa+')',
          'rgba(148,255,232,'+ma+')',
          'rgba(255,255,255,'+ea+')',
          yOff,'front')
        if(i>=2){
          // Rich crown cross-currents framing the elevated Stormeye above the crowd.
          orbitRibbon(rx*.94,ry*1.06,-tiltVar*1.2,start+3.1,2.4,w*.56*thin,
            'rgba(6,84,88,.34)',
            'rgba(92,250,212,.58)',
            'rgba(235,255,249,.78)',
            yOff-4,'front')
        }
      }

      // 2. Three rising corkscrew updraft wisps climbing from base to wide crown.
      for(let k=0;k<3;k++){
        const phase=age*7.2+k*tau/3
        const pts=[]
        for(let i=0;i<=18;i++){
          const p=i/18
          const wy=50-146*p
          const wr=48+68*p+Math.sin(p*Math.PI*2)*8
          const wa=phase+p*4.9
          pts.push([Math.cos(wa)*wr,wy,Math.sin(wa)])
        }
        ctx.beginPath()
        let drawing=false
        for(let i=0;i<pts.length;i++){
          const [wx,wy,wz]=pts[i]
          if(wz>=-.05){
            if(!drawing){ctx.moveTo(wx,wy);drawing=true}
            else ctx.lineTo(wx,wy)
          }else drawing=false
        }
        stroke('rgba(6,86,90,'+(.28*(1-diss*.4))+')',3.2)
        stroke('rgba(196,255,244,'+(.56*(1-diss*.4))+')',1.5+pulseFlash*.7)
      }

      // 3. Eight orbiting emerald Mondstadt wind-leaves riding wide 3D ellipses.
      for(let i=0;i<8;i++){
        const a=age*(4.8+(i%3)*.82)+i*tau/8
        const lr=70+(i%4)*18+diss*22
        const ly=-14+(i%4-1.5)*28-diss*22
        const lz=Math.sin(a)
        const lx=Math.cos(a)*lr
        const lyProj=ly+lz*14
        ctx.save()
        ctx.globalAlpha*=.50+.50*(lz*.5+.5)
        leaf(lx,lyProj,a+1.05,(7.6+(i%3)*1.6)*(.80+.22*lz),i%3===0?'#e0fff4':i%2?'#8cffdc':'#3debc2')
        ctx.restore()
      }

      // 4. Nine dandelion tufts & subtle warm-gold Mondstadt bard wind-motes.
      for(let i=0;i<9;i++){
        const a=age*(3.1+(i%4)*.50)+i*2.399
        const dr=56+(i%4)*22+diss*(26+i*4)
        const lift=((age*1.0+i*.16)%1)
        const dx=Math.cos(a)*dr
        const dy=40-lift*144-diss*34+Math.sin(a)*10
        const da=Math.sin(lift*Math.PI)
        if(i===1||i===5||i===8){
          ctx.save()
          ctx.globalAlpha*=da*(.88+.12*pulseFlash)
          star(dx,dy,5.2+pulseFlash*1.6,'#fff1a8')
          ctx.restore()
        }else{
          dandelion(dx,dy,6.6+(i%3)*1.3,age*1.7+i,da*.96)
        }
      }

      // 5. Crisp formation snap-bloom impact burst on arrow detonation (age < 0.26s).
      if(age<.26){
        const bp=clamp(age/.26)
        const br=ease(bp)*118
        const ba=1-bp
        ctx.save()
        ctx.globalAlpha*=ba
        glow(0,-30,84*ba,'#8affdf')
        arc(0,-30,br,br*.62,0,tau,'#ebfff9',6*ba)
        arc(0,-30,br*.82,br*.52,0,tau,'#22e0b8',3*ba)
        for(let i=0;i<8;i++){
          const ra=i*tau/8+.25
          ray(Math.cos(ra)*16,-30+Math.sin(ra)*11,ra,br*.96,3.8*ba,i%2?'#ffffff':'#9effe7')
        }
        ctx.restore()
      }

      ctx.restore()
    }
  }

  function preview(x,y,radius,phase){
    ctx.save()
    ctx.translate(x,y)
    const s=radius/86
    ctx.scale(s,s)
    for(let i=0;i<4;i++){
      const [rx,ry,yOff,tilt,spd,w,ph]=TIERS[i]
      orbitRibbon(rx,ry,tilt,phase*spd*.5+ph,3.8,w,'rgba(20,184,156,.58)','rgba(148,255,232,.72)','#ffffff',yOff,'back')
      orbitRibbon(rx,ry,tilt,phase*spd*.5+ph,3.8,w,'rgba(26,212,176,.50)','rgba(148,255,232,.72)','#ffffff',yOff,'front')
    }
    ctx.restore()
  }

  return {state,arrow,ground,behind,front,preview}
})()

function cyclone(x,y,radius,phase){
  VentiVortex.preview(x,y,radius,phase)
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
function xingqiuRainSword(a,clock){
  const startX=X(a.origin)+6,startY=Y(a.row)-68
  const aimX=a.aimX??(a.origin+3.5)
  const endX=X(aimX),endY=Y(a.row)-5
  const dx=endX-startX,dy=endY-startY
  const dist=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx)
  const p=clamp((a.x-a.origin)/Math.max(.15,aimX-a.origin))
  let hx,hy,rot,d
  if(a.x<=aimX){
    const tipStart=Math.min(28,dist*.35)
    d=tipStart+(dist-tipStart)*p
    hx=startX+Math.cos(angle)*d
    hy=startY+Math.sin(angle)*d
    rot=angle
  }else{
    hx=X(a.x);hy=endY;rot=0
    d=dist+(a.x-aimX)*cw
  }
  const pop=clamp(.65+(a.x-a.origin)*1.4)
  ctx.save()
  ctx.translate(hx,hy)
  ctx.rotate(rot)
  ctx.scale(pop,.82+.18*pop)
  ctx.globalAlpha*=clamp(.55+(a.x-a.origin)*2.2)
  // Clipped slender liquid wake behind the fusiform water column.
  ctx.save()
  ctx.beginPath();ctx.rect(-d,-24,d+14,48);ctx.clip()
  const wake=ctx.createLinearGradient(-108,0,-12,0)
  wake.addColorStop(0,'#1d8cff00')
  wake.addColorStop(.55,'#4cc8ffbb')
  wake.addColorStop(1,'#e6fdff')
  ctx.beginPath()
  ctx.moveTo(-108,0)
  ctx.quadraticCurveTo(-56,Math.sin(clock*22)*2.6,-14,-2.4)
  ctx.lineTo(-14,2.4)
  ctx.quadraticCurveTo(-56,-Math.sin(clock*22)*2.6,-108,0)
  ctx.closePath()
  ctx.fillStyle=wake;ctx.fill()
  for(let i=0;i<4;i++){
    const tx=-26-i*19-((clock*110)%14)
    const ty=Math.sin(clock*20+i*2.1)*(2.8+i*.7)
    oval(tx,ty,2.8-i*.35,1.5-i*.15,'#d9f9ffcc')
  }
  ctx.restore()
  glow(-20,0,22,'#22a6ff')
  // Outer fusiform water column: arrow-like thickness (half-width 5.6px), sharp tips.
  const bodyGrad=ctx.createLinearGradient(-70,0,0,0)
  bodyGrad.addColorStop(0,'#1265d6cc')
  bodyGrad.addColorStop(.58,'#2ab4ffee')
  bodyGrad.addColorStop(1,'#d4fbff')
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.bezierCurveTo(-10,-5.2,-20,-5.8,-26,-5.6)
  ctx.bezierCurveTo(-44,-5.0,-58,-2.4,-70,0)
  ctx.bezierCurveTo(-58,2.4,-44,5.0,-26,5.6)
  ctx.bezierCurveTo(-20,5.8,-10,5.2,0,0)
  ctx.closePath()
  ctx.fillStyle=bodyGrad;ctx.fill()
  stroke('#e4fdffbb',1.1)
  // Inner crystalline Hydro core.
  const coreGrad=ctx.createLinearGradient(-58,0,-4,0)
  coreGrad.addColorStop(0,'#7aefff')
  coreGrad.addColorStop(.72,'#d9fcff')
  coreGrad.addColorStop(1,'#ffffff')
  ctx.beginPath()
  ctx.moveTo(-4,0)
  ctx.bezierCurveTo(-12,-2.6,-20,-2.9,-26,-2.8)
  ctx.bezierCurveTo(-40,-2.4,-50,-1.2,-58,0)
  ctx.bezierCurveTo(-50,1.2,-40,2.4,-26,2.8)
  ctx.bezierCurveTo(-20,2.9,-12,2.6,-4,0)
  ctx.closePath()
  ctx.fillStyle=coreGrad;ctx.fill()
  // Two gossamer spiraling water filaments wrapping along the spindle.
  for(const s of [-1,1]){
    ctx.beginPath()
    for(let i=0;i<=12;i++){
      const q=i/12,px=-8-q*56
      const py=Math.sin(q*Math.PI*2.2+clock*18+(s>0?0:Math.PI))*4.2*Math.sin(q*Math.PI)
      if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
    }
    stroke(s>0?'#d8fbffbb':'#68d4ffaa',1.25)
  }
  // Upper-front specular gleam and sharp tip sparkle.
  ctx.beginPath()
  ctx.moveTo(-6,-1.1)
  ctx.quadraticCurveTo(-19,-3.3,-34,-2.4)
  stroke('#ffffffdd',1.35)
  diamond(-6,0,2.6,'#ffffff')
  ctx.restore()
}
function yoimiyaArrow(a,x,y,clock){
  parabolicArrow(a,x,y,clock)
}
const bowArrowStyles={
  yoimiya:{glow:'#ff8c30',trailNear:'#ffe788cc',trailFar:'#ff7e2899',shaft:'#ff8e2b',core:'#fff6c8',head:'#ffe066',headEdge:'#fffdf0',fletch:'#ff5938',fletchEdge:'#ffd888',spark:'#fff3a8'},
  ember:{glow:'#ff6b2b',trailNear:'#ffd87acc',trailFar:'#ff5b2499',shaft:'#ff6c2c',core:'#fff4cc',head:'#ffca52',headEdge:'#fffdf2',fletch:'#e83e2c',fletchEdge:'#ffc570',spark:'#ffe690'},
  ganyu:{glow:'#6ee2ff',trailNear:'#e8fcffcc',trailFar:'#5ccfff99',shaft:'#66d8ff',core:'#f6feff',head:'#bdf4ff',headEdge:'#ffffff',fletch:'#3ca6f2',fletchEdge:'#d4f8ff',spark:'#ffffff'},
  tighnari:{glow:'#8ee044',trailNear:'#e2ff9acc',trailFar:'#6ac93899',shaft:'#82dc42',core:'#f4ffdb',head:'#c6ff6b',headEdge:'#fbfff0',fletch:'#3c9e36',fletchEdge:'#b8f572',spark:'#eeffaa'},
  faruzan:{glow:'#52e6c4',trailNear:'#d6fff4cc',trailFar:'#3cc8b499',shaft:'#50e2c0',core:'#f2fffc',head:'#a6ffea',headEdge:'#ffffff',fletch:'#28a89a',fletchEdge:'#b8fff0',spark:'#e6fff8'},
  lyney:{glow:'#ff5474',trailNear:'#ffcfd8cc',trailFar:'#e8446499',shaft:'#eb4d6a',core:'#fff0f4',head:'#ff96aa',headEdge:'#fff8fa',fletch:'#b82246',fletchEdge:'#ffb8c8',spark:'#ffe0e8'}
}
function drawSlimArrow(x,y,pitch,style,scale=1,clock=0){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(pitch)
  if(scale!==1)ctx.scale(scale,scale)
  glow(0,0,10,style.glow)
  // Short, slim arrow shaft, crisp arrowhead, and tiny fletching.
  ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(12,0)
  ctx.strokeStyle=style.shaft;ctx.lineWidth=3.0;ctx.lineCap='round';ctx.stroke()
  ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(12,0)
  ctx.strokeStyle=style.core;ctx.lineWidth=1.5;ctx.stroke()
  polygon([17,0,6,-4.2,9,0,6,4.2],style.head,style.headEdge,.8)
  polygon([-22,0,-27,-4.2,-18,-1.2,-18,1.2,-27,4.2],style.fletch,style.fletchEdge,.6)
  star(-8,Math.sin(clock*28)*4,2.8,style.spark)
  ctx.restore()
}
function parabolicArrow(a,x,y,clock){
  const style=bowArrowStyles[a.kind]||bowArrowStyles.yoimiya
  const span=Math.max(1.2,Math.min(8.5,(a.aimX??(a.origin+4))-a.origin))
  const spanPx=span*cw
  const p=clamp((a.x-a.origin)/span)
  const arcH=Math.min(44,14+span*5.2)
  const arcYAt=u=>-4*arcH*u*(1-u)
  const curY=y+arcYAt(p)
  const pitch=Math.atan2(-4*arcH*(1-2*p),spanPx)
  ctx.save()
  // Curved glowing trail following the parabola.
  for(let k=1;k<=7;k++){
    const u=p-k*.042
    if(u<0)break
    const v=p-(k-1)*.042
    const px=X(a.origin+u*span)+13
    const py=Y(a.row)-9+arcYAt(u)
    const qx=X(a.origin+v*span)+13
    const qy=Y(a.row)-9+arcYAt(v)
    const aFade=1-k/8
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(qx,qy)
    ctx.strokeStyle=k<3?style.trailNear:style.trailFar
    ctx.lineWidth=2.6*aFade+.3
    ctx.lineCap='round'
    ctx.stroke()
    if(k%2===0)star(px,py,2.2*aFade,style.spark)
  }
  ctx.restore()
  drawSlimArrow(x,curY,pitch,style,1,clock)
}
function projectile(a,clock){
  if(a.kind==='xingqiu'){xingqiuRainSword(a,clock);return}
  const travelled=(a.x-a.origin)*cw
  // Ease the visual launch point into the existing trajectory. Collision always
  // uses the projectile's unmodified world position.
  const blend=clamp(1-travelled/cw)
  const [handX,handY]=blend?castPoint(a.kind,motionOf(a.source).action||'普攻'):[0,0]
  const x=X(a.x)+13+(handX-13)*blend,y=Y(a.row)-9+(handY+2)*blend
  if(a.kind==='venti'){
    const mode=a.ultimate?'ultimate':a.empowered?'empowered':'normal'
    VentiVortex.arrow(x,y,clock,travelled,mode)
    return
  }
  if(bowArrowStyles[a.kind]){
    parabolicArrow(a,x,y,clock)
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
  const water=fish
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

function frostflakeBloom(t){
  const riseEnd=.24/.84 // synchronized with heroes.ganyu.bloomDelay (0.24s)
  const hitY=-6,apexY=-94,groundY=38
  const halfW=.75*cw
  ctx.save()
  if(t<riseEnd){
    // Phase 1: rising cryo frost-lance rushing straight up from impact point.
    const rt=clamp(t/riseEnd)
    const curY=hitY+(apexY-hitY)*ease(rt)
    // Brief impact flash at the arrow hit point.
    if(rt<.45){
      const fp=rt/.45
      glow(0,hitY,26*(1-fp),'#8be8ff')
      star(0,hitY,18*(1-fp),'#ffffff')
    }
    // Translucent upward vapor ribbon from hitY -> curY.
    const tg=ctx.createLinearGradient(0,hitY,0,curY)
    tg.addColorStop(0,'rgba(124,228,255,0.08)')
    tg.addColorStop(.55,'rgba(130,234,255,0.48)')
    tg.addColorStop(1,'rgba(244,253,255,0.92)')
    polygon([-6,hitY,-2.5,curY,2.5,curY,6,hitY],tg)
    // Crisp glowing frost needle spearhead riding upward.
    polygon([0,curY-14,4.5,curY+2,0,curY+12,-4.5,curY+2],'#e8fcff','#5cd2ff',1.0)
    glow(0,curY,18,'#7ce8ff')
    star(0,curY-2,10,'#ffffff')
    for(let i=0;i<4;i++){
      const p=clamp(rt*1.35-i*.18)
      if(p<=0)continue
      const sy=hitY+(curY-hitY)*(i/4+.12*p)
      const sx=Math.sin(i*3.7+rt*10)*(4+i*1.8)
      star(sx,sy,3.2*(1-rt*.3),'#e6faff')
    }
    ctx.restore()
    return
  }

  // Phase 2: understated snow-crystal flower accent + downward triangular blast.
  const bt=clamp((t-riseEnd)/(1-riseEnd))
  const spread=ease(clamp(bt*2.6))
  const fade=clamp((1-bt)*2.05)
  ctx.globalAlpha*=fade
  // Quickly fade residual vertical stem.
  if(bt<.22){
    const sa=1-bt/.22
    ctx.save();ctx.globalAlpha*=sa*.65
    ray(0,apexY,Math.PI/2,hitY-apexY,2.2*sa,'#c8f4ff')
    ctx.restore()
  }
  // Downward-radiating glacial triangle covering [-0.75*cw, +0.75*cw] across 1 lane.
  const lx=-halfW*spread,rx=halfW*spread
  const cone=ctx.createLinearGradient(0,apexY,0,groundY)
  cone.addColorStop(0,'#eefcffcc')
  cone.addColorStop(.52,'#6ce0ff55')
  cone.addColorStop(1,'#9cf0ff22')
  ctx.beginPath()
  ctx.moveTo(0,apexY);ctx.lineTo(rx,groundY);ctx.lineTo(lx,groundY);ctx.closePath()
  ctx.fillStyle=cone
  ctx.fill()
  // Crisp outer boundary rays framing the triangular blast zone.
  for(const sx of [lx,rx]){
    ctx.beginPath();ctx.moveTo(0,apexY);ctx.lineTo(sx,groundY)
    ctx.strokeStyle='#5cd2ffbb';ctx.lineWidth=3.6*(1-bt*.5)+.8;ctx.stroke()
    ctx.strokeStyle='#f2fdff';ctx.lineWidth=1.4;ctx.stroke()
  }
  // Five radiating downward ice-needle shafts fanning evenly across the triangle.
  for(let i=-2;i<=2;i++){
    const tx=i*.36*halfW*spread
    const a=Math.atan2(groundY-apexY,tx)
    const len=Math.hypot(tx,groundY-apexY)*clamp(bt*3.2)
    ray(0,apexY,a,len,i===0?3.4*(1-bt*.5)+.8:2.1*(1-bt*.5)+.4,i===0?'#ffffff':'#b8f4ff')
  }
  // 1.5-cell ground frost footprint & shimmering rim sparks.
  oval(0,groundY,halfW*spread,13*spread,'#a8f0ff55')
  arc(0,groundY,halfW*spread,13*spread,0,tau,'#e8fcff',2.2*(1-bt)+.5)
  for(let i=0;i<5;i++){
    const gx=(-0.72+i*.36)*halfW*spread
    star(gx,groundY+Math.sin(i*2.1)*3,4.2*(1-bt*.5),'#f2fdff')
  }
  // Understated delicate snow-crystal flower accent blooming softly at the apex.
  ctx.save()
  ctx.translate(0,apexY)
  glow(0,0,28*(1-bt*.55),'#8ceaff')
  const fR=16*ease(clamp(bt*3.2))*(1-bt*.28)
  ctx.save()
  ctx.globalAlpha*=.68
  ctx.rotate(bt*.55)
  for(let i=0;i<6;i++){
    ctx.rotate(tau/6)
    polygon([0,-1,fR*.52,-3.4,fR,0,fR*.52,3.4,0,1],'#9ceaff88','#f0fdffcc',.7)
  }
  ctx.restore()
  if(bt<.24)star(0,0,18*(1-bt/.24),'#ffffff')
  frostFlake(0,0,13*ease(clamp(bt*3.0))*(1-bt*.32),bt*1.4)
  ctx.restore()
  // Falling micro-snowflakes and ice shards inside the radiating triangle.
  for(let i=0;i<7;i++){
    const u=clamp((bt-i*.04)/.72)
    if(u<=0||u>=1)continue
    const frac=(i/6-.5)*1.4
    const py=apexY+(groundY-apexY)*ease(u)
    const px=frac*halfW*u*spread
    if(i%2===0)frostFlake(px,py,5.0*(1-u*.35),u*4+i)
    else gemShard(px,py,5.2*(1-u*.4),u*5+i,i%3===1?'#ffffff':'#7de6ff')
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
  function vortexOffset(cx,cy){
    const ox=cx>1180?-118:118
    const targetVy=Math.max(158,cy-196)
    return [ox,targetVy-cy]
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

  // Pure 2D cel-shaded Luban-lock meteor sprite (zero 3D projection).
  function drawMeteorSprite(x,y,size,angle=0,heat=0,alpha=1,spin=0){
    if(size<=2||alpha<=.01)return
    const r=size*.5
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha*=clamp(alpha)

    // Warm 2D amber-gold aura separating the dark charcoal beams from any backdrop.
    const haloR=r*(1.45+heat*.42)
    const halo=ctx.createRadialGradient(0,0,r*.18,0,0,haloR)
    halo.addColorStop(0,'rgba(255,254,232,'+(.90+heat*.10)+')')
    halo.addColorStop(.36,'rgba(255,212,72,'+(.72+heat*.18)+')')
    halo.addColorStop(.70,'rgba(235,128,18,'+(.28+heat*.20)+')')
    halo.addColorStop(1,'rgba(180,68,8,0)')
    oval(0,0,haloR,haloR,halo)

    ctx.save()
    ctx.rotate(angle)
    if(typeof meteorArt!=='undefined'&&meteorArt.naturalWidth){
      ctx.drawImage(meteorArt,-r,-r,size,size)
    }else{
      // Minimal 2D fallback before texture decode completes.
      polygon([-r*.6,-r*.2,r*.6,-r*.2,r*.6,r*.2,-r*.6,r*.2],'#2d221c','#ffd452',2)
      polygon([-r*.2,-r*.6,r*.2,-r*.6,r*.2,r*.6,-r*.2,r*.6],'#3b2b22','#ffd452',2)
    }
    ctx.restore()

    // Subtle additive golden pulse on peak dive/impact heat without blurring crisp ink lines.
    if(heat>.08){
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=clamp(heat*.45)
      const pulse=ctx.createRadialGradient(0,0,r*.05,0,0,r*1.08)
      pulse.addColorStop(0,'#fff8d6')
      pulse.addColorStop(.52,'rgba(255,186,42,.55)')
      pulse.addColorStop(1,'rgba(255,128,0,0)')
      oval(0,0,r*1.08,r*1.08,pulse)
      ctx.restore()
    }

    // Small orbiting 2D obsidian-gold flakes.
    for(let i=0;i<5;i++){
      const a=i*tau/5+spin*1.35
      const d=r*(1.02+.12*Math.sin(i*3.1+spin*2))
      drawObsidianFlake(Math.cos(a)*d,Math.sin(a)*d*.82,size*(.055+(i%2)*.018),a*1.4,.9)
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
    const dive=t<.45?0:((t-.45)/.55)**2.3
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

  // Full 1.0s sky vortex spawn + 2D meteor materialization + gravity dive.
  function skyDescent(g,p,t){
    const cx=X(p.x),cy=Y(p.row)
    const [ox,oy]=vortexOffset(cx,cy)
    const vx=cx+ox,vy=cy+oy
    const appear=ease(t/.36)
    const rowScale=cy<310?.84:1
    const vortexScale=appear*rowScale*(1+.06*Math.sin(t*14))
    const vortexFade=t<.86?1:1-(t-.86)/.14*.18
    const dive=t<.45?0:((t-.45)/.55)**2.3
    const mx=vx+(cx-vx)*dive
    const my=vy+(cy-20-vy)*dive
    const mScale=ease(t/.38)
    const size=154*rowScale*mScale*(1+.06*dive)
    // Gentle, continuous 2D rotation (~40° total) matching the fall direction.
    const rotDir=ox>0?-1:1
    const angle=rotDir*(-.14+t*.34+dive*.36)
    const heat=clamp(dive*1.05+(t<.45?.18*(1-t/.45):0))

    drawVortex(vx,vy,vortexScale,t*2.2,vortexFade,t<.36?(1-t/.36)*.55:dive*.32)
    if(dive>.02)drawTrail(vx,vy,mx,my,dive,t*2.2)
    drawMeteorSprite(mx,my,size,angle,heat,clamp(t/.14),t*2.1)
  }

  // Impact phase (fx type === 'meteor', f.t in [0, 1]).
  // Note: paintEffects() already translated to (x, y - 7) before calling this.
  function impact(f){
    const {x,y,t,data}=f
    const dx=X(data.x)-x
    ctx.save()
    ctx.translate(dx,7) // Align origin back to exact (X(data.x), Y(data.row)).

    // 1. Seamlessly dissipate the high-altitude vortex over the first 40% of impact.
    if(t<.40){
      const [ox,oy]=vortexOffset(X(data.x),y)
      const rowScale=y<310?.84:1
      const vt=t/.40
      drawVortex(ox,oy,(1+.14*vt)*rowScale,2.2+vt*1.4,(1-vt)*(1-vt)*.80,0)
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
      glow(0,-6,178*(1-ft*.35),'#ffaa22')
      oval(0,-6,98*ft,74*ft,'rgba(255,255,240,'+(ft*.95)+')')
      star(0,-6,120*ft,'#fffbe4')
    }

    // 4. The 2D Luban-lock meteor slams down, swells with golden overload, and bursts cleanly.
    if(t<.24){
      const st=t/.24
      const rowScale=y<310?.84:1
      const rotDir=X(data.x)>1180?1:-1
      const impactAngle=rotDir*(.56+.10*ease(st))
      drawMeteorSprite(0,-18+24*ease(st),162*rowScale*(1+.22*ease(st)),impactAngle,1,clamp(1-st*st),2.2+st*1.5)
    }

    // 5. Bursting 2D dark-core gold-rimmed obsidian shards & golden sparks.
    for(let i=0;i<16;i++){
      const a=i*2.399+.35
      const travel=(18+174*ease(t))*(.72+.28*Math.cos(i*4.1))
      const fx=Math.cos(a)*travel
      const fy=Math.sin(a)*travel*.62+58*t*t-26*t
      drawObsidianFlake(fx,fy,(10+(i%3)*4.5)*(1-t*.72),a+t*5.5,1-t*.88)
    }
    shards(t,176,'#cc711c',16)
    burst(t,162,'#ffd034',18)
    ctx.restore()
  }

  return {vortexOffset,drawVortex,drawMeteorSprite,drawTrail,groundTelegraph,groundImpact,skyDescent,impact}
})()

function meteor(t){
  if(t<.2){
    const p=clamp(t/.2)
    ZhongliMeteor.drawVortex(80,-195,ease(p*1.5),p*2,1,0)
    ZhongliMeteor.drawMeteorSprite(80*(1-p),-195*(1-p*p),140,.12*p,p,1,p*2)
    return
  }
  const st=(t-.2)/.8
  if(st<.25)ZhongliMeteor.drawMeteorSprite(0,-12,150*(1+.2*st),.1,1,1-st/.25,2+st)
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
function drawAdeptalCrane(flap,dissolve,isLead){
  // Luminous jade-cyan and gilded adeptal crane spirit rising from the wind impact.
  const backLift=flap*.92-.16
  const frontLift=flap
  const streak=dissolve*18
  const aura=ctx.createRadialGradient(2,-4,2,2,-4,48)
  aura.addColorStop(0,isLead?'#b8fff0cc':'#8effe8a6')
  aura.addColorStop(.45,'#42e6c455')
  aura.addColorStop(1,'#2ad0b400')
  oval(2,-4,48,34,aura)
  // Back wing (farther from viewer, slightly phase-offset and cooler teal).
  ctx.save()
  ctx.translate(-2,-6)
  ctx.rotate(-.38-backLift*.48)
  ctx.beginPath()
  ctx.moveTo(4,2)
  ctx.bezierCurveTo(-12,-18,-28,-32,-48-streak*.45,-34+backLift*8)
  ctx.quadraticCurveTo(-36,-18,-42-streak*.35,-18+backLift*6)
  ctx.quadraticCurveTo(-28,-8,-34,-6+backLift*4)
  ctx.quadraticCurveTo(-18,0,-6,5)
  ctx.closePath()
  ctx.fillStyle='#52e8cca8'
  ctx.fill()
  ctx.restore()
  // Three trailing adeptal tail plumes unraveling into mist.
  ctx.save()
  ctx.lineCap='round'
  for(const [off,len,amp] of [[-4,40,-9],[0,52+streak,2],[4,42,10]]){
    const tailGrad=ctx.createLinearGradient(-12,4,-12-len,off+amp)
    tailGrad.addColorStop(0,'#e8fff9e6')
    tailGrad.addColorStop(.5,'#57efd0bb')
    tailGrad.addColorStop(1,'#4becc800')
    ctx.beginPath()
    ctx.moveTo(-12,4+off*.35)
    ctx.bezierCurveTo(-24,6+off+flap*3,-34,off+amp-flap*4,-12-len,off+amp*.85-flap*6)
    ctx.strokeStyle=tailGrad
    ctx.lineWidth=Math.max(1.2,(off===0?3.4:2.2)*(1-dissolve*.55))
    ctx.stroke()
  }
  ctx.restore()
  // Slender S-curved crane body, neck, head, twin swept plumes, and gilded beak.
  const bodyGrad=ctx.createLinearGradient(-18,8,28,-20)
  bodyGrad.addColorStop(0,'#4be8c8d8')
  bodyGrad.addColorStop(.55,'#a6ffec')
  bodyGrad.addColorStop(1,'#f4fffc')
  ctx.beginPath()
  ctx.moveTo(-16,6)
  ctx.bezierCurveTo(-10,-3,2,-6,12,-4)
  ctx.bezierCurveTo(20,-4,22,-14,26,-20)
  ctx.quadraticCurveTo(30,-25,35,-21)
  ctx.lineTo(44,-18)
  ctx.lineTo(35,-16)
  ctx.bezierCurveTo(30,-11,26,-2,20,4)
  ctx.bezierCurveTo(10,12,-6,12,-16,6)
  ctx.closePath()
  ctx.fillStyle=bodyGrad
  ctx.fill()
  // Twin jade head-crest plumes & flowing mist ribbon echoing Xianyun's crane motif.
  ctx.beginPath()
  ctx.moveTo(28,-22)
  ctx.quadraticCurveTo(19,-32,12-streak*.4,-31)
  ctx.quadraticCurveTo(18,-25,26,-19)
  ctx.closePath()
  ctx.fillStyle='#c9fff3'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(26,-20)
  ctx.quadraticCurveTo(14,-23,2-streak*.6,-18+flap*4)
  ctx.strokeStyle='#ffe7a6cc'
  ctx.lineWidth=1.5
  ctx.stroke()
  // Gilded beak accent.
  ctx.beginPath()
  ctx.moveTo(35,-20.5);ctx.lineTo(44.5,-18);ctx.lineTo(35,-16.5);ctx.closePath()
  ctx.fillStyle='#ffeaad'
  ctx.fill()
  // Front wing with 5 tapered primary feather tips and delicate adeptal gold filigree.
  ctx.save()
  ctx.translate(2,-2)
  ctx.rotate(-.16-frontLift*.58)
  const wingGrad=ctx.createLinearGradient(8,4,-52-streak*.5,-40)
  wingGrad.addColorStop(0,'#f6fffcf2')
  wingGrad.addColorStop(.42,'#8cffeaee')
  wingGrad.addColorStop(.82,'#34dcb9cc')
  wingGrad.addColorStop(1,'#34dcb928')
  ctx.beginPath()
  ctx.moveTo(10,1)
  ctx.bezierCurveTo(-2,-22,-22,-38,-48-streak*.55,-42+frontLift*9)
  ctx.quadraticCurveTo(-33,-26,-45-streak*.45,-26+frontLift*7)
  ctx.quadraticCurveTo(-30,-17,-40-streak*.35,-14+frontLift*5)
  ctx.quadraticCurveTo(-25,-8,-33-streak*.22,-3+frontLift*3)
  ctx.quadraticCurveTo(-18,-1,-24,5)
  ctx.quadraticCurveTo(-6,7,10,1)
  ctx.closePath()
  ctx.fillStyle=wingGrad
  ctx.fill()
  ctx.strokeStyle='#e8fff9cc'
  ctx.lineWidth=1.1
  ctx.stroke()
  // Gilded filigree curves inspired by the mechanical crane's bronze-gold markings.
  ctx.beginPath()
  ctx.moveTo(6,-1)
  ctx.quadraticCurveTo(-12,-14,-28-streak*.25,-22+frontLift*4)
  ctx.moveTo(0,2)
  ctx.quadraticCurveTo(-14,-6,-26-streak*.18,-9+frontLift*2)
  ctx.strokeStyle='#ffe39acc'
  ctx.lineWidth=1.4
  ctx.stroke()
  ctx.restore()
  star(29.5,-19.5,2.2,'#fffce6')
}
function windDropBurst(t,data){
  const dir=(data?.vx||1)<0?-1:1
  const isLead=(data?.slot??0)===0
  // Phase 1: Crisp downward wind drop & expanding jade shockwave.
  const dropT=clamp(t/.36)
  const drop=1-clamp(t*4.5)
  if(drop>0){
    ctx.save()
    ctx.translate(0,-58*drop)
    glow(0,0,30*drop,'#5cf7d2')
    ray(0,-38*drop,Math.PI/2,58,7*drop,'#d8fff6')
    ctx.restore()
  }
  if(dropT<1){
    const r=68*ease(dropT)
    const waveA=1-dropT
    ctx.save()
    ctx.globalAlpha*=waveA
    arc(0,20,r,r*.40,0,tau,'#2fdca9d8',7*waveA+1)
    arc(0,20,r*.80,r*.32,dropT*5.5,4.2,'#e6fff9',3*waveA+.5)
    arc(0,20,r*.58,r*.24,-dropT*4.5+1.8,2.6,'#ffe59cbb',2*waveA)
    ctx.restore()
  }
  if(t<.56){
    const pt=clamp(t/.56)
    petals(pt,62,'#5cf2ca')
    burst(pt,48,'#8effe3',8)
  }
  // Phase 2: Swirling adeptal cloud-mist ribbons trailing the ascending crane spirit.
  if(t>=.12){
    const p=clamp((t-.12)/.88),pe=ease(p)
    const spiritAlpha=clamp(p*5)*((1-clamp((p-.34)/.66))**1.35)
    const cx=dir*(6+48*pe)
    const cy=4-80*pe-10*Math.sin(p*Math.PI)
    const dissolve=clamp((p-.28)/.72)
    ctx.save()
    ctx.lineCap='round'
    for(const [off,col,w] of [[-5,'#9dfff0',2.8],[6,'#ffe7a8',1.6]]){
      const g=ctx.createLinearGradient(0,18,cx,cy)
      g.addColorStop(0,'#4becc800')
      g.addColorStop(.55,col+(off<0?'b0':'88'))
      g.addColorStop(1,'#f2fffce6')
      ctx.beginPath()
      ctx.moveTo(dir*(-4+off),18)
      for(let i=1;i<=10;i++){
        const u=i/10
        const rx=dir*(-4+off)+(cx-dir*(-4+off))*u+Math.sin(u*Math.PI*2-p*5)*(7+off*.8)
        const ry=18+(cy-18)*u+Math.cos(u*Math.PI*2-p*5)*4
        ctx.lineTo(rx,ry)
      }
      ctx.globalAlpha*=spiritAlpha*.85
      ctx.strokeStyle=g
      ctx.lineWidth=w*(1-dissolve*.55)
      ctx.stroke()
    }
    ctx.restore()
    // Ascending jade crane spirit silhouette with flapping wings.
    ctx.save()
    ctx.globalAlpha*=spiritAlpha
    ctx.translate(cx,cy)
    ctx.scale(dir*(.62+.50*pe),.62+.50*pe)
    ctx.rotate(-.24+.12*p)
    const flap=Math.sin(p*Math.PI*2.8-.4)
    drawAdeptalCrane(flap,dissolve,isLead)
    ctx.restore()
    // Drifting jade feather wisps and tiny gilded adeptal starlight motes.
    for(let i=0;i<7;i++){
      const u=clamp(p-.06*i)
      if(u<=0||u>=1)continue
      const fa=(1-u)*spiritAlpha
      const fx=cx*u+dir*(-12+Math.sin(i*3.4+p*4)*22)+dir*(i%2?-1:1)*u*14
      const fy=14+(cy-14)*u-8*u+Math.cos(i*2.7+p*3)*10
      ctx.save()
      ctx.globalAlpha*=fa
      if(i%3===0)star(fx,fy,3.2*(1-u*.45),'#ffe8a3')
      else leaf(fx,fy,dir*(-.5+i*.7+p*2.5),6.5*(1-u*.35),i%2?'#c9fff4':'#5df2ce')
      ctx.restore()
    }
  }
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

function drawIcePeak(x,groundY,halfW,height,lean,alpha,glint){
  if(height<2||alpha<=.01)return
  const tipX=x+height*lean,tipY=groundY-height
  const ridgeX=x+height*lean*.22,ridgeY=groundY
  const sideH=height*.52,sideW=halfW*.62
  const sideTipX=x-halfW*.68-sideH*.22,sideTipY=groundY-sideH
  ctx.save()
  ctx.globalAlpha*=alpha
  // Ground rime shadow ring anchoring the peak to the lane floor.
  oval(x+halfW*.06,groundY,halfW*1.18,5.5,'#c6f6ff80')
  oval(x,groundY,halfW*.85,3.5,'#1e5f9c44')
  // Satellite angled secondary crystal shard jutting from the rear base.
  const subGrad=ctx.createLinearGradient(x-halfW*.4,groundY,sideTipX,sideTipY)
  subGrad.addColorStop(0,'#1a5da0')
  subGrad.addColorStop(.55,'#57c8ff')
  subGrad.addColorStop(1,'#e2fbff')
  ctx.beginPath()
  ctx.moveTo(x-halfW*.95,groundY+1)
  ctx.lineTo(sideTipX,sideTipY)
  ctx.lineTo(x-halfW*.18,groundY-sideH*.36)
  ctx.lineTo(x-halfW*.12,groundY+1)
  ctx.closePath()
  ctx.fillStyle=subGrad
  ctx.fill()
  ctx.strokeStyle='#c9f6ffcc'
  ctx.lineWidth=.9
  ctx.stroke()
  // Main 3D spire — left shadow facet (deep cobalt to glacial blue).
  const leftGrad=ctx.createLinearGradient(x-halfW,groundY,tipX,tipY)
  leftGrad.addColorStop(0,'#154e8c')
  leftGrad.addColorStop(.52,'#2d8fe0')
  leftGrad.addColorStop(1,'#7be6ff')
  ctx.beginPath()
  ctx.moveTo(x-halfW,groundY+1)
  ctx.lineTo(x-halfW*.46,groundY-height*.36)
  ctx.lineTo(tipX,tipY)
  ctx.lineTo(ridgeX,ridgeY+2)
  ctx.closePath()
  ctx.fillStyle=leftGrad
  ctx.fill()
  // Main 3D spire — right lit facet (glacial cyan to pure white).
  const rightGrad=ctx.createLinearGradient(ridgeX,groundY,tipX+halfW*.4,tipY)
  rightGrad.addColorStop(0,'#5fd4ff')
  rightGrad.addColorStop(.52,'#baf5ff')
  rightGrad.addColorStop(1,'#ffffff')
  ctx.beginPath()
  ctx.moveTo(ridgeX,ridgeY+2)
  ctx.lineTo(tipX,tipY)
  ctx.lineTo(x+halfW*.82,groundY-height*.32)
  ctx.lineTo(x+halfW,groundY+1)
  ctx.closePath()
  ctx.fillStyle=rightGrad
  ctx.fill()
  // Crisp outer rim & pure white central crystal ridge.
  ctx.beginPath()
  ctx.moveTo(x-halfW,groundY+1)
  ctx.lineTo(x-halfW*.46,groundY-height*.36)
  ctx.lineTo(tipX,tipY)
  ctx.lineTo(x+halfW*.82,groundY-height*.32)
  ctx.lineTo(x+halfW,groundY+1)
  ctx.strokeStyle='#d6f8ff'
  ctx.lineWidth=1.1
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(ridgeX,ridgeY+1)
  ctx.lineTo(tipX,tipY)
  ctx.strokeStyle='#ffffff'
  ctx.lineWidth=1.5
  ctx.stroke()
  // Small specular cross-star at the needle peak during gleaming hold.
  if(glint>.05){
    star(tipX,tipY,7*glint+1.5,'#ffffff')
  }
  ctx.restore()
}
function frostPeaks(t,range){
  const w=cw*range
  const groundY=36
  // Layer 1: Tapered sword chill swing arc launching the frost wave.
  if(t<.32){
    const st=clamp(t/.32)
    ctx.save()
    ctx.globalAlpha*=clamp((1-st)*2.2)
    const sa=ease(st)
    ctx.beginPath()
    ctx.moveTo(22,-28)
    ctx.quadraticCurveTo(64*sa+24,-10,56*sa+14,groundY-2)
    ctx.quadraticCurveTo(46*sa+14,4,22,-28)
    ctx.closePath()
    ctx.fillStyle='#a8f0ffcc'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(24,-24)
    ctx.quadraticCurveTo(66*sa+26,-8,58*sa+16,groundY-2)
    ctx.strokeStyle='#ffffff'
    ctx.lineWidth=2.6*(1-st)+.6
    ctx.stroke()
    glow(30,groundY-2,28*(1-st),'#70e2ff')
    ctx.restore()
  }
  // Layer 2: Frozen ground rime & jagged ice fissure surging across 2 cells.
  const reach=22+(w-14)*ease(clamp(t*2.8))
  if(t<.88){
    const fAlpha=clamp((.88-t)*2.6)
    ctx.save()
    ctx.globalAlpha*=fAlpha
    const rime=ctx.createLinearGradient(18,groundY,reach,groundY)
    rime.addColorStop(0,'#c6f5ff00')
    rime.addColorStop(.18,'#c6f5ff66')
    rime.addColorStop(.82,'#8eeaff88')
    rime.addColorStop(1,'#e6fcff00')
    oval((18+reach)*.5,groundY,Math.max(12,(reach-18)*.54),10,rime)
    // Jagged ice crack along the lane floor.
    ctx.beginPath()
    ctx.moveTo(22,groundY)
    for(let i=1;i<=7;i++){
      const u=i/7
      ctx.lineTo(22+(reach-22)*u,groundY+Math.sin(i*3.1)*3.6)
    }
    ctx.strokeStyle='#2d9cf0';ctx.lineWidth=3.6;ctx.stroke()
    ctx.strokeStyle='#f2fcff';ctx.lineWidth=1.4;ctx.stroke()
    ctx.restore()
  }
  // Layer 3: Six escalating multi-faceted glacial peaks erupting sequentially.
  const specs=[
    [.18,36,14,.16],
    [.34,52,17,.19],
    [.50,68,20,.21],
    [.66,82,22,.23],
    [.82,92,24,.25],
    [.96,70,19,.27]
  ]
  for(let i=0;i<specs.length;i++){
    const [fx,maxH,hw,lean]=specs[i]
    const delay=i*.042
    if(t<=delay)continue
    const u=clamp((t-delay)/(1-delay))
    const rise=u<.24?ease(u/.24):1
    const settle=u>.62?1-ease((u-.62)/.38):1
    const h=maxH*rise*(.35+.65*settle)
    const alpha=u>.62?clamp((1-u)/.38):clamp(u*7)
    const glint=u>=.18&&u<=.65?Math.sin((u-.18)/.47*Math.PI):0
    drawIcePeak(w*fx,groundY,hw*(.8+.2*rise),h,lean,alpha,glint)
  }
  // Layer 4: Hugging glacial mist, drifting 6-point snowflakes, and shatter shards.
  const mistA=clamp(t*4)*clamp((1-t)*2.2)*.45
  if(mistA>.01){
    ctx.save()
    ctx.globalAlpha*=mistA
    for(let i=0;i<4;i++){
      oval(w*(.22+i*.22),groundY-4-t*10,36,12,'#d4f9ff')
    }
    ctx.restore()
  }
  for(let i=0;i<5;i++){
    const ft=clamp((t-.08-i*.05)/.72)
    if(ft<=0||ft>=1)continue
    ctx.save()
    ctx.globalAlpha*=clamp(ft*4)*clamp((1-ft)*2.4)
    frostFlake(w*(.24+i*.17)+Math.sin(i*3.2+ft*4)*10,groundY-26-i%2*16-ft*52,(6+i%3*2)*(1-ft*.3),ft*4+i)
    ctx.restore()
  }
  if(t>.42){
    const st=clamp((t-.42)/.58)
    for(let i=0;i<14;i++){
      const px=w*(.16+.82*((i*7)%13)/12)+Math.cos(i*2.1)*st*32
      const py=groundY-18-(i%5)*14-Math.sin(st*Math.PI)*(24+i%4*12)+st*st*28
      ctx.save()
      ctx.globalAlpha*=clamp((1-st)*2.5)
      gemShard(px,py,(5+i%4*1.8)*(1-st*.5),i*1.1+st*6,i%2?'#e2fbff':'#68d6ff')
      ctx.restore()
    }
  }
}
function drawFlameButterfly(x,y,size,angle,flap,alpha){
  if(alpha<=.01)return
  const wingX=Math.max(.36,.42+.58*Math.abs(Math.cos(flap)))
  ctx.save()
  ctx.globalAlpha*=alpha
  ctx.translate(x,y)
  ctx.rotate(angle)
  glow(0,0,size*1.1,'#ff561f')
  for(const side of [-1,1]){
    ctx.save()
    ctx.scale(side*wingX,1)
    const wg=ctx.createLinearGradient(0,-size*.2,size*1.1,size*.4)
    wg.addColorStop(0,'#fff3b0')
    wg.addColorStop(.45,'#ff942e')
    wg.addColorStop(1,'#ff331a')
    // Forewing & tapered swallowtail hindwing silhouette.
    ctx.beginPath()
    ctx.moveTo(0,-size*.15)
    ctx.bezierCurveTo(size*.45,-size*.95,size*1.25,-size*.72,size*1.05,-size*.05)
    ctx.bezierCurveTo(size*.90,size*.12,size*.42,size*.18,0,size*.08)
    ctx.closePath()
    ctx.fillStyle=wg;ctx.fill()
    ctx.strokeStyle='#ffe28acc';ctx.lineWidth=.8;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0,size*.05)
    ctx.bezierCurveTo(size*.55,size*.12,size*.82,size*.45,size*.42,size*.92)
    ctx.quadraticCurveTo(size*.20,size*.46,0,size*.26)
    ctx.closePath()
    ctx.fillStyle=wg;ctx.fill()
    ctx.restore()
  }
  oval(0,0,size*.13,size*.36,'#fff8d6')
  ctx.restore()
}
let _ayatoCloneCanvas=null
function drawWaterDrop(x,y,size,angle,color,alpha=1){
  if(size<=.3||alpha<=.01)return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.globalAlpha*=alpha
  ctx.beginPath()
  ctx.moveTo(0,-size*1.25)
  ctx.bezierCurveTo(size*.85,-size*.1,size*.78,size*.95,0,size*.95)
  ctx.bezierCurveTo(-size*.78,size*.95,-size*.85,-size*.1,0,-size*1.25)
  ctx.closePath()
  ctx.fillStyle=color
  ctx.fill()
  oval(-size*.22,size*.2,size*.18,size*.32,'#ffffffd9')
  ctx.restore()
}
function drawWaterRipple(x,y,rx,ry,alpha,color='#7be6ff'){
  if(rx<=1||ry<=.5||alpha<=.01)return
  ctx.save()
  ctx.translate(x,y)
  ctx.globalAlpha*=alpha
  ctx.beginPath()
  ctx.ellipse(0,0,rx,ry,0,0,tau)
  stroke(color,1.9)
  ctx.beginPath()
  ctx.ellipse(0,0,rx,ry,0,-.55,1.25)
  stroke('#f0ffff',1.4)
  ctx.restore()
}
function drawHydroCamellia(x,y,r,rot,alpha){
  if(r<=.8||alpha<=.01)return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(rot)
  ctx.globalAlpha*=alpha
  for(let i=0;i<5;i++){
    ctx.save()
    ctx.rotate(i*tau/5)
    const pg=ctx.createRadialGradient(0,-r*.38,r*.08,0,-r*.52,r*.66)
    pg.addColorStop(0,'#f2ffff')
    pg.addColorStop(.52,'#8ef0ff')
    pg.addColorStop(1,'#38aef800')
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(r*.52,-r*.18,r*.64,-r*.92,0,-r*1.02)
    ctx.bezierCurveTo(-r*.64,-r*.92,-r*.52,-r*.18,0,0)
    ctx.fillStyle=pg
    ctx.fill()
    ctx.restore()
  }
  glow(0,0,r*.38,'#e8ffff')
  oval(0,0,r*.14,r*.14,'#ffffff')
  ctx.restore()
}
function ayatoWaterPose(action,height,x,y,t,alpha){
  if(alpha<=.01)return
  if(typeof document==='undefined'||typeof battleImage!=='function'){
    ctx.save()
    ctx.globalAlpha*=alpha
    if(typeof battlePose==='function')battlePose('ayato',action,height,x,y)
    ctx.restore()
    return
  }
  const image=battleImage('ayato')
  if(!image||!image.naturalWidth){
    ctx.save()
    ctx.globalAlpha*=alpha
    battlePose('ayato',action,height,x,y)
    ctx.restore()
    return
  }
  const {width,height:frameHeight,pivot,sheets}=poseAtlas
  const frames=sheets.ayato.frames
  const [sx,sy]=frames[action]||frames.一段斩||frames.警戒||frames.待机
  if(!_ayatoCloneCanvas){
    _ayatoCloneCanvas=document.createElement('canvas')
    _ayatoCloneCanvas.width=width
    _ayatoCloneCanvas.height=frameHeight
  }
  const oc=_ayatoCloneCanvas.getContext('2d')
  oc.save()
  oc.globalCompositeOperation='source-over'
  oc.clearRect(0,0,width,frameHeight)
  oc.drawImage(image,sx,sy,width,frameHeight,0,0,width,frameHeight)
  // Tint the silhouette into luminous translucent water while preserving crisp art linework.
  oc.globalCompositeOperation='source-atop'
  const tg=oc.createLinearGradient(0,22,0,frameHeight-16)
  tg.addColorStop(0,'rgba(236,253,255,0.68)')
  tg.addColorStop(.45,'rgba(94,220,255,0.62)')
  tg.addColorStop(1,'rgba(20,110,208,0.68)')
  oc.fillStyle=tg
  oc.fillRect(0,0,width,frameHeight)
  // Gentle rising diagonal caustic shimmer bands inside the water-illusion silhouette.
  oc.fillStyle='rgba(234,255,255,0.32)'
  for(let i=0;i<4;i++){
    const drift=((t*180+i*68)%(frameHeight+90))-45
    oc.beginPath()
    oc.moveTo(0,frameHeight-drift+24)
    oc.lineTo(width,frameHeight-drift-38)
    oc.lineTo(width,frameHeight-drift-18)
    oc.lineTo(0,frameHeight-drift+44)
    oc.closePath()
    oc.fill()
  }
  oc.restore()
  const k=height/poseHeight
  const dw=width*k,dh=frameHeight*k
  const dx=x-pivot[0]*k,dy=y-pivot[1]*k
  ctx.save()
  ctx.globalAlpha*=alpha
  // Soft outer aqua illumination halo around the water illusion.
  const halo=ctx.createRadialGradient(x,y-height*.48,height*.08,x,y-height*.48,height*.62)
  halo.addColorStop(0,'rgba(125,236,255,0.42)')
  halo.addColorStop(.55,'rgba(52,175,248,0.18)')
  halo.addColorStop(1,'rgba(20,110,208,0)')
  ctx.fillStyle=halo
  ctx.beginPath()
  ctx.ellipse(x,y-height*.48,height*.54,height*.62,0,0,tau)
  ctx.fill()
  ctx.drawImage(_ayatoCloneCanvas,dx,dy,dw,dh)
  ctx.restore()
}
function ayatoWaterSlash(t,{range=2,step=1,final=false,targetX}={}){
  const isFinal=!!(final||step===3)
  const maxReach=cw*range
  const rawTarget=(targetX!=null?targetX:(isFinal?1.35:1.05))*cw
  const cloneReach=isFinal
    ?Math.max(cw*.88,Math.min(cw*1.28,rawTarget-22))
    :Math.max(cw*.64,Math.min(cw*1.65,rawTarget-44))
  const dashT=ease(t/.17)
  const slide=t>.17?ease((t-.17)/.45)*(isFinal?22:12):0
  const cloneX=cloneReach*dashT+slide
  const footY=41*unitScale
  const clonePose=t<.08?'起手':(['一段斩','二段斩','三段斩'][(step||1)-1]||'一段斩')
  const dissolveT=clamp((t-.58)/.42)
  const cloneAlpha=clamp(t/.10)*(1-dissolveT*dissolveT)*.88

  // 1. Origin mirror-water ripple & launch camellia at Ayato's stationary feet.
  if(t<.48){
    const ot=clamp(t/.48)
    drawWaterRipple(0,footY,24+ot*42,7+ot*10,(1-ot)*.82,'#7de8ff')
    drawHydroCamellia(0,footY-2,16+ot*22,ot*1.1,(1-ot)*.52)
  }

  // 2. Hydro-wake stream & fading water afterimages bridging real body -> clone.
  if(t<.54){
    const wt=clamp(t/.54)
    const wa=(1-wt)*(1-wt*.35)
    const startX=10
    const endX=Math.max(startX+12,cloneX-8)
    const midX=(startX+endX)*.5
    ctx.save()
    ctx.globalAlpha*=wa
    // Outer deep-aqua liquid ribbon tapering from origin to the clone's heels.
    polygon([
      startX,footY-2,
      midX,footY-14*(1-wt*.45),
      endX,footY-7,
      endX,footY+4,
      midX,footY+5,
      startX,footY+3
    ],'rgba(42,166,245,0.42)')
    // Bright specular foam core streak.
    polygon([
      startX+6,footY-2,
      midX,footY-6*(1-wt*.35),
      endX-2,footY-3,
      endX-2,footY+1,
      midX,footY+1
    ],'rgba(226,252,255,0.78)')
    for(let i=0;i<4;i++){
      const p=(i+.5)/4
      const dx=startX+(endX-startX)*p
      const dy=footY-8-Math.sin(p*Math.PI)*12-wt*14
      drawWaterDrop(dx,dy,(4.2-wt*1.8),-.4+p*.5,'#9ef0ff',wa*.9)
    }
    ctx.restore()
  }
  if(t<.36){
    const ef=1-clamp(t/.36)
    for(const [frac,baseA] of [[.36,.24],[.68,.38]]){
      const ex=cloneX*frac
      if(ex>16)ayatoWaterPose(clonePose,116*unitScale,ex,footY-2,t,ef*baseA)
    }
  }

  // 3. Clone ground water-mirror & curling ankle hydro veil.
  const rt=clamp((t-.05)/.95)
  drawWaterRipple(cloneX,footY,34+rt*34,9+rt*7,(1-rt*.72)*.82,'#5bd8ff')
  drawWaterRipple(cloneX,footY,20+rt*48,5.5+rt*10,(1-rt)*.75,'#e2fbff')
  if(cloneAlpha>.05){
    ctx.save()
    ctx.globalAlpha*=cloneAlpha*.72
    for(const side of [-1,1]){
      const lift=Math.sin(t*tau+side)*4
      arc(cloneX+side*12,footY-14+lift,28+dissolveT*14,14+dissolveT*6,side>0?-.5:2.2,1.65,'#9cf2ff',2.4-dissolveT*1.2,side*.22)
    }
    ctx.restore()
  }

  // 4. Translucent water-illusion clone performing the slash pose.
  const waveX=Math.sin(t*24)*1.4
  const bobY=-Math.sin(t*Math.PI)*3-dissolveT*9
  ayatoWaterPose(clonePose,116*unitScale,cloneX+waveX,footY+bobY,t,cloneAlpha)
  if(dissolveT>0){
    ctx.save()
    ctx.globalAlpha*=(1-dissolveT)*.86
    for(let i=0;i<5;i++){
      const sy=footY-18-i*14-dissolveT*18
      const sx=cloneX+(i%2?1:-1)*(10+dissolveT*28)
      const len=22+i%3*10
      polygon([sx-len,sy,sx,sy-2.4,sx+len,sy,sx,sy+2.4],'#d8faff')
    }
    for(let i=0;i<6;i++){
      const a=-Math.PI*.15-i*.46
      const d=16+dissolveT*(46+i*5)
      drawWaterDrop(cloneX+Math.cos(a)*d,footY-34+Math.sin(a)*d*.75-dissolveT*16,4.5*(1-dissolveT*.55),a+Math.PI/2,'#a4f3ff',1-dissolveT)
    }
    ctx.restore()
  }

  // 5. Razor-tapered Shunsuiken hydro-blade crescent slash.
  const slashT=clamp((t-.10)/(isFinal?.68:.52))
  if(slashT>0&&slashT<1){
    const sa=clamp(slashT*5)*clamp((1-slashT)*1.65)
    const reachW=isFinal?Math.max(cw*.95,maxReach-cloneX+26):Math.min(cw*1.05,maxReach-cloneX+42)
    ctx.save()
    ctx.globalAlpha*=sa
    if(isFinal){
      const cx=cloneX+reachW*.42
      const cy=4
      // Sweeping twin-arc torrent wave spanning the full 2-cell AoE.
      crescent(cx,cy+8,reachW*.72,44,-.20+slashT*.34,'#1466c8')
      crescent(cx+8,cy-4,reachW*.64,34,-.28+slashT*.36,'#58ddff')
      crescent(cx+14,cy-10,reachW*.52,22,-.34+slashT*.38,'#f4ffff')
      // Surging ground wave crest rushing forward along the lane floor.
      const waveEnd=cloneX+reachW*(.48+.52*ease(slashT*1.6))
      polygon([
        cloneX-18,footY+2,
        cloneX+reachW*.35,footY-18*(1-slashT*.35),
        waveEnd,footY-6,
        waveEnd+18,footY+3,
        cloneX-18,footY+5
      ],'rgba(62,196,255,0.42)')
      polygon([
        cloneX-6,footY-1,
        cloneX+reachW*.38,footY-10*(1-slashT*.35),
        waveEnd+8,footY-2,
        cloneX+reachW*.38,footY-4
      ],'rgba(238,253,255,0.85)')
      // Hydro-camellia crest & floating petals at the AoE wave front.
      drawHydroCamellia(cloneX+reachW*.68,cy-14-slashT*14,26+slashT*16,slashT*1.4,clamp((1-slashT)*1.8))
      for(let i=0;i<10;i++){
        const p=i/9
        const dx=cloneX-8+reachW*(.12+p*.95)+slashT*22
        const dy=cy+Math.sin(i*2.7)*28-slashT*(26+i%3*12)+36*slashT*slashT
        drawWaterDrop(dx,dy,(4.8+i%3*1.2)*(1-slashT*.55),-.8+p*1.1,i%2?'#e2fbff':'#68dbff',1-slashT*.7)
      }
      star(waveEnd,cy-12,24*(1-slashT),'#ffffff')
    }else{
      const cx=cloneX+reachW*.38
      const cy=-4
      ctx.save()
      ctx.translate(cx,cy)
      if(step===2){
        ctx.scale(1,-1)
        ctx.rotate(-.24)
      }else{
        ctx.rotate(-.06)
      }
      ctx.scale(.62+.38*ease(slashT*3),1)
      crescent(0,0,reachW*.62,38,-.48+slashT*.74,'#1466c8')
      crescent(6,-7,reachW*.52,27,-.60+slashT*.74,'#58ddff')
      crescent(12,-11,reachW*.42,16,-.68+slashT*.74,'#f4ffff')
      // Forward razor water lance accentuating thrust clarity.
      const len=reachW*(.82+.24*ease(slashT*2.2))
      polygon([-reachW*.28,0,len*.45,-6*(1-slashT*.6),len,0,len*.45,6*(1-slashT*.6)],'rgba(230,252,255,0.72)')
      star(len,0,15*(1-slashT),'#ffffff')
      ctx.restore()
      for(let i=0;i<6;i++){
        const p=i/5
        const dx=cloneX+reachW*(.18+p*.78)+slashT*18
        const dy=cy+(step===2?-1:1)*Math.sin(i*3.1)*20-slashT*(18+i%2*10)+28*slashT*slashT
        drawWaterDrop(dx,dy,(4.0+i%2*1.1)*(1-slashT*.55),-.5+p*.9,i%2?'#eaffff':'#68dbff',1-slashT*.75)
      }
    }
    ctx.restore()
  }
}
function jeanGaleBlade(t,{range=2,pullTo=.75}={}){
  const w=cw*range
  const pullPx=pullTo*cw
  const footY=41*unitScale+7
  const split=.40 // ~0.34s pull & hilt->tip charge out of 0.86s total
  const [rtX,rtY]=typeof releaseOffset==='function'?releaseOffset('jean','普攻',116*unitScale):[48,-60]
  const tipOffX=rtX+12,tipOffY=footY+rtY-2
  const hiltX=14,hiltY=footY-26
  const swordDx=tipOffX-hiltX,swordDy=tipOffY-hiltY
  const swordAng=Math.atan2(swordDy,swordDx)
  const swordLen=Math.hypot(swordDx,swordDy)
  if(t<split){
    const pt=clamp(t/split)
    // 1. Inward-spiraling suction wind streams pulling all enemies across 2 cells to pullPx.
    ctx.save()
    ctx.globalAlpha*=clamp(pt*3.2)*(.82+.18*Math.sin(pt*18))
    for(let i=0;i<6;i++){
      const phase=(pt*1.75+i/6)%1
      const sx=pullPx+(w-pullPx+22)*(1-phase)
      const laneY=(i-2.5)*14*(1-phase*.65)
      const len=28+24*Math.sin(phase*Math.PI)
      polygon([sx,laneY,sx+len,laneY-3.2,sx+len+6,laneY,sx+len,laneY+3.2],i%2?'rgba(98,248,216,0.72)':'rgba(232,255,248,0.82)')
    }
    // Ground swirling suction vortex ring around the gathering point.
    ctx.save()
    ctx.translate(pullPx,footY-4)
    ctx.scale(1,.32)
    arc(0,0,76*(1-pt*.35),76*(1-pt*.35),pt*9,2.3,'#58edd0',3.6)
    arc(0,0,50*(1-pt*.25),50*(1-pt*.25),-pt*11,2.0,'#eafff9',2.4)
    ctx.restore()
    for(let i=0;i<5;i++){
      const a=i*tau/5+pt*6.5
      const r=cw*(.95-.65*ease(pt))
      leaf(pullPx+Math.cos(a)*r,4+Math.sin(a)*r*.38,a+1.4,8.5*(.7+.3*pt),i%2?'#6dffcd':'#ecfff5')
    }
    ctx.restore()

    // 2. Anemo energy streaming continuously from sword hilt -> sword tip.
    ctx.save()
    ctx.translate(hiltX,hiltY)
    ctx.rotate(swordAng)
    // Brightening blade sheath gradient (stronger toward the tip).
    const bg=ctx.createLinearGradient(0,0,swordLen,0)
    bg.addColorStop(0,'rgba(72,226,196,0.35)')
    bg.addColorStop(.55,'rgba(124,255,224,0.72)')
    bg.addColorStop(1,'rgba(244,255,252,0.96)')
    polygon([0,-3,swordLen,-5.5,swordLen+8,0,swordLen,5.5,0,3],bg)
    // Three helical energy ribbons surging from hilt (0) toward tip (swordLen).
    for(let j=0;j<3;j++){
      ctx.beginPath()
      for(let s=0;s<=12;s++){
        const u=s/12
        const px=u*swordLen
        const wave=Math.sin(u*8-pt*18+j*tau/3)*(9*(1-u*.55)+1.5)
        if(!s)ctx.moveTo(px,wave);else ctx.lineTo(px,wave)
      }
      stroke(j===0?'#f0fffb':'#5cf2d2',j===0?2.0:2.8)
    }
    // Streaming energy motes traveling from hilt -> tip.
    for(let i=0;i<7;i++){
      const u=(pt*2.4+i/7)%1
      const mx=u*swordLen
      const my=Math.sin(u*10+i*2.1)*6*(1-u*.5)
      star(mx,my,3.5+u*4.2,i%2?'#ffffff':'#82ffe0')
    }
    // Condensing wind-star orb at the sword tip.
    const orbR=6+16*ease(pt)
    glow(swordLen,0,orbR*1.6,'#6effdb')
    arc(swordLen,0,orbR*.95,orbR*.48,pt*12,2.4,'#48e8c6',2.2,pt*2)
    arc(swordLen,0,orbR*.75,orbR*.38,-pt*14,2.1,'#effffc',1.6,-pt*2)
    star(swordLen,0,orbR*.9,'#ffffff')
    ctx.restore()
    return
  }

  // Phase 2: forward-and-upward Gale Blade eruption & launch shockwave!
  const lt=clamp((t-split)/(1-split))
  const fade=clamp((1-lt)*1.95)
  const launchAng=-.48 // ~27.5 deg forward-and-upward
  ctx.save()
  ctx.globalAlpha*=fade
  // Ground liftoff shockwave ring right under the gathered enemies.
  ctx.save()
  ctx.translate(pullPx,footY-2)
  ctx.scale(1,.30)
  const gr=28+ease(lt)*96
  oval(0,0,gr,gr,'rgba(110,255,220,0.22)')
  arc(0,0,gr,gr,0,tau,'#7cfce0',3.4*(1-lt)+.6)
  ctx.restore()
  // Upward wind-draft needles at the gathering point.
  for(let i=0;i<5;i++){
    const gx=pullPx+(i-2)*16
    ray(gx,footY-6,-Math.PI/2+.16*(i-2),(46+i%2*24)*ease(clamp(lt*2.2))*(1-lt*.3),2.8*(1-lt)+.5,'#dffff6')
  }
  // Diagonal upward Gale Blast Cone erupting from the sword tip.
  ctx.save()
  ctx.translate(tipOffX-6,tipOffY+6)
  ctx.rotate(launchAng)
  const coneLen=w*.95*(.35+.65*ease(lt*1.8))
  const cg=ctx.createLinearGradient(0,0,coneLen,0)
  cg.addColorStop(0,'rgba(244,255,252,0.88)')
  cg.addColorStop(.45,'rgba(88,242,208,0.52)')
  cg.addColorStop(1,'rgba(16,178,144,0)')
  polygon([0,-6,coneLen,-42*(1-lt*.25),coneLen+22,0,coneLen,42*(1-lt*.25),0,6],cg)
  // Razor-tapered upward-sweeping Anemo crescents.
  crescent(coneLen*.42,-4,coneLen*.54,36,-.24+lt*.42,'#10b290')
  crescent(coneLen*.48,-8,coneLen*.46,24,-.30+lt*.42,'#66ffd8')
  crescent(coneLen*.54,-11,coneLen*.36,14,-.36+lt*.42,'#f2fffb')
  // 4 expanding helical wind rings spiraling forward & upward along the launch path.
  for(let i=0;i<4;i++){
    const p=clamp(lt*1.35-i*.16)
    if(p<=0||p>=1)continue
    const rx=12+p*36,ry=22+p*34
    const ox=24+p*(coneLen*.82)
    arc(ox,0,rx*.42,ry,p*8+i,tau*.78,i%2?'#eafffa':'#58f0d0',3.0*(1-p)+.5)
  }
  // Fluttering Anemo leaves & sharp wind shards riding the updraft.
  for(let i=0;i<9;i++){
    const d=(.12+.88*ease(lt))*coneLen*(.75+.25*Math.sin(i*4.3))
    const spread=(i/8-.5)*58*(.5+lt*.5)
    if(i%2===0)leaf(d,spread,lt*5+i,11*(1-lt*.45),i%4?'#6dffcd':'#eafff5')
    else gemShard(d,spread,9*(1-lt*.4),lt*4+i,'#a8ffea')
  }
  star(0,0,28*(1-lt*.7),'#ffffff')
  ctx.restore()
  ctx.restore()
}
function swordSweep(t,kind,{range,element,step,sweep,final,targetX,gale,pullDuration,pullTo}){
  const wind=element==='wind'
  const color=elements[element]?.color||'#fff5b1'
  const w=cw*range
  if(kind==='escoffier'){
    const reach=w*ease(clamp(t*4))
    ray(0,0,0,reach,4*(1-t),'#a1faff')
    star(reach,0,14*(1-t),'#ffffff')
    if(t>.2){
      ctx.translate(w,0)
      const spread=ease((t-.2)/.8)
      for(let i=0;i<8;i++){
        const a=i*tau/8
        gemShard(Math.cos(a)*cw*heroes.escoffier.radius*spread,Math.sin(a)*36*spread,25*(1-t),a,color)
      }
    }
    return
  }
  if(kind==='frost'){
    frostPeaks(t,range)
    return
  }
  if(kind==='jean'&&gale){
    jeanGaleBlade(t,{range,pullDuration,pullTo})
    return
  }
  if(kind==='ayato'){
    ayatoWaterSlash(t,{range,step,final,targetX})
    return
  }
  if(kind==='hutao'){
    const start=releaseOffset(kind,'普攻')[0]*unitScale
    const tip=start+(w-start)*ease(t*durations.slash/.115)
    ray(tip,14,Math.PI,tip,7.5*(1-t),'#fc4629bc')
    ray(tip,14,Math.PI,tip*.82,3.2*(1-t),'#ffdf82')
    crescent(tip-24,0,26,37,.24-t,'#ff983f')
    // Four delicate crimson-gold flame butterflies fluttering off the thrust.
    const butterflies=[
      [tip*.28,4,8.5,-.38,0],
      [tip*.56,-6,10.2,.24,.08],
      [tip*.82,8,9.0,-.28,.14],
      [tip*.98,-12,7.8,.42,.20]
    ]
    for(const [bx,by,sz,ang,dly] of butterflies){
      const bt=clamp((t-dly)/(1-dly))
      if(bt<=0)continue
      const rise=bt*(26+sz*1.6)
      const sway=Math.sin(bt*tau*1.4+dly*10)*8
      drawFlameButterfly(bx+sway,by-rise,sz*(1-bt*.25),ang+Math.sin(bt*8)*.2,bt*16+dly*12,clamp(bt*6)*clamp((1-bt)*2.2))
    }
    for(let i=0;i<5;i++){
      star(tip*(.2+i*.19),8+Math.sin(i*3.4)*10-t*(22+i*5),3.2*(1-t),'#ffe68a')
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
function spiritSoother(t,range){
  const w=cw*range
  const appear=ease(Math.min(1,t*3.2))
  const fade=clamp((1-t)*3.2)
  const sweep=ease(Math.min(1,t*1.55))
  // Compact summoning seal under Hu Tao and forward lane glow starting in front of her.
  ctx.save()
  ctx.globalAlpha*=.82*fade
  seal(0,34,46*appear,'#ff8836',t*2,.42)
  const lane=ctx.createLinearGradient(16,0,w+24,0)
  lane.addColorStop(0,'#ff5d2848')
  lane.addColorStop(.55,'#ff943638')
  lane.addColorStop(1,'#ffd86b00')
  box(16,-34,w+8,72,28,lane)
  ctx.restore()
  // Soft emerald-gold healing motes rising around Hu Tao.
  for(let i=0;i<6;i++){
    const p=clamp((t-.06*i)/.72)
    if(p<=0||p>=1)continue
    const mx=Math.sin(i*2.4+t*3)*28,my=28-p*76
    star(mx,my,5*Math.sin(p*Math.PI),i%2?'#b6ffc8':'#fff3a3')
  }
  // Tapered crimson-orange-gold flame crescent helper (sharp wispy tips, wide belly).
  const flameArc=(cx,cy,rx,ry,a0,span,thick,color)=>{
    const steps=26,outer=[],inner=[]
    for(let i=0;i<=steps;i++){
      const p=i/steps
      const a=a0+span*p
      const wave=1+.18*Math.sin(p*Math.PI*5-t*14)
      const half=thick*Math.pow(Math.sin(p*Math.PI),.85)*wave
      const c=Math.cos(a),s=Math.sin(a)
      outer.push([cx+(rx+half)*c,cy+(ry+half)*s])
      inner.push([cx+(rx-half*.65)*c,cy+(ry-half*.65)*s])
    }
    ctx.beginPath()
    ctx.moveTo(outer[0][0],outer[0][1])
    for(let i=1;i<=steps;i++)ctx.lineTo(outer[i][0],outer[i][1])
    for(let i=steps;i>=0;i--)ctx.lineTo(inner[i][0],inner[i][1])
    ctx.closePath()
    ctx.fillStyle=color;ctx.fill()
  }
  // Sweeping crimson-gold strike crescent centered IN FRONT of Hu Tao across her 2-cell zone.
  const cx=w*.54,cy=6
  const rx=w*.46*(.65+.35*appear),ry=40*(.7+.3*appear)
  const rot=-1.2+t*.45
  ctx.save()
  ctx.globalAlpha*=.95*fade
  flameArc(cx,cy,rx+4,ry+4,rot,3.95*appear,13*(1-t*.35),'#a61910')
  flameArc(cx,cy,rx,ry,rot+.15,3.6*appear,9.5*(1-t*.35),'#e83c1c')
  flameArc(cx,cy,rx-4,ry-3,rot+.32,3.2*appear,6*(1-t*.35),'#ff7e24')
  flameArc(cx,cy,rx-7,ry-5,rot+.48,2.75*appear,3.4*(1-t*.35),'#ffeb73')
  // Secondary detached outer flame wisp sweeping across the forward strike edge.
  flameArc(cx+4,cy-2,rx+12,ry+9,rot+.55,2.05*appear,5.5*(1-t*.4),'#ff5d28')
  // Tapered flame ribbon whipping from Hu Tao's outstretched hand across the 2-cell zone.
  const reach=46+(w*.90-46)*sweep
  const ribbon=ctx.createLinearGradient(26,0,w+14,0)
  ribbon.addColorStop(0,'#b51f1200')
  ribbon.addColorStop(.28,'#e83c1ccc')
  ribbon.addColorStop(.72,'#ff7a24ee')
  ribbon.addColorStop(1,'#ffea6e')
  ctx.beginPath()
  ctx.moveTo(26,4)
  ctx.quadraticCurveTo(26+(reach-26)*.45,-34*appear,reach,2-12*t)
  ctx.quadraticCurveTo(26+(reach-26)*.52,16,26,24)
  ctx.closePath()
  ctx.fillStyle=ribbon;ctx.fill()
  flameArc(26+(reach-26)*.52,6,Math.max(12,(reach-26)*.48),24*appear,-1.1+t*.2,2.1,4*(1-t*.35),'#fff3a3')
  ctx.restore()
  // Cute blazing ghost spirit (Boo Tao), nimbler scale sweeping in front of Hu Tao at lane height.
  const gx=46+(w*.90-46)*sweep
  const gy=4-18*Math.sin(sweep*Math.PI)
  const gScale=(.44+.20*Math.sin(Math.min(1,t*2.8)*Math.PI*.65))*Math.min(1,fade*1.4)
  ctx.save()
  ctx.translate(gx,gy)
  ctx.rotate(-.16+.28*sweep)
  ctx.scale(gScale,gScale)
  glow(0,0,36,'#ff6d2e')
  // Ghost body: plump curved teardrop with wispy tail trailing back toward Hu Tao.
  const body=ctx.createRadialGradient(-4,-10,4,0,6,48)
  body.addColorStop(0,'#ffffff')
  body.addColorStop(.62,'#ffece8')
  body.addColorStop(1,'#ffd2ca')
  ctx.beginPath()
  ctx.moveTo(0,-34)
  ctx.bezierCurveTo(26,-34,34,-12,26,12)
  ctx.bezierCurveTo(18,32,-12,38,-38,44)
  ctx.quadraticCurveTo(-24,26,-26,8)
  ctx.bezierCurveTo(-30,-14,-20,-34,0,-34)
  ctx.closePath()
  ctx.fillStyle=body;ctx.fill()
  stroke('#dc4b2f',2.8)
  // Two stubby outstretched ghost arms.
  for(const [ax,ay,rotA] of [[-24,-2,-.45],[25,-4,.35]]){
    ctx.save();ctx.translate(ax,ay);ctx.rotate(rotA)
    ctx.beginPath();ctx.moveTo(-7,-5);ctx.quadraticCurveTo(0,-13,8,-2);ctx.quadraticCurveTo(1,5,-7,3);ctx.closePath()
    ctx.fillStyle='#fff3f0';ctx.fill();stroke('#dc4b2f',2.2)
    ctx.restore()
  }
  // Cheeky vermilion expression: slanted happy eyes + joyful wide D-mouth.
  ctx.lineCap='round'
  for(const [ex,ey,ang] of [[-9,-11,-.24],[11,-13,.24]]){
    ctx.save();ctx.translate(ex,ey);ctx.rotate(ang)
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0)
    stroke('#e34120',4)
    ctx.restore()
  }
  ctx.beginPath()
  ctx.moveTo(-7,-2);ctx.quadraticCurveTo(1,-4,9,-3)
  ctx.bezierCurveTo(10,12,-6,13,-7,-2)
  ctx.closePath()
  ctx.fillStyle='#e34120';ctx.fill()
  ctx.restore()
  // Floating glowing '?' question mark scaled proportionally beside the ghost.
  const qScale=ease(Math.min(1,t*4))*Math.min(1,fade*1.3)
  if(qScale>0){
    ctx.save()
    ctx.translate(gx-22,gy-26-Math.sin(t*10)*3.5)
    ctx.rotate(-.18)
    ctx.scale(qScale,qScale)
    glow(0,0,14,'#ff9247')
    ctx.font='900 20px sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='#dc4d30'
    ctx.strokeText('?',0,0)
    ctx.fillStyle='#fff4ec';ctx.fillText('?',0,0)
    ctx.restore()
  }
  // Luminous golden butterflies fluttering across the forward strike zone.
  for(let i=0;i<9;i++){
    const u=i/8
    const bx=34+u*(w-18)*(.45+.55*sweep)+Math.sin(i*2.7+t*4)*10
    const by=-36+Math.sin(i*2.1+t*2.5)*30+34*(.5+.5*Math.cos(i*1.9))-t*(10+i*1.8)
    const clampedBy=Math.max(-42,Math.min(34,by))
    const flap=.38+.62*Math.abs(Math.sin(t*24+i*1.7))
    const sz=(6+(i%3)*2.2)*clamp((1-t)*2.6)
    ctx.save()
    ctx.translate(bx,clampedBy)
    ctx.rotate(.3*Math.sin(t*8+i)-.15)
    glow(0,0,sz*1.8,'#ff922b')
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side*flap,1)
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.quadraticCurveTo(sz*1.15,-sz*1.1,sz*1.25,-sz*.1)
      ctx.quadraticCurveTo(sz*.72,sz*.25,0,0)
      ctx.closePath()
      ctx.fillStyle='#ffdf4d';ctx.fill();stroke('#ff922b',1.2)
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.quadraticCurveTo(sz*.78,sz*.15,sz*.65,sz*.85)
      ctx.quadraticCurveTo(sz*.18,sz*.55,0,0)
      ctx.closePath()
      ctx.fillStyle='#fff8bf';ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  // 4-pointed golden sparkles twinkling across the forward strike zone.
  for(let i=0;i<7;i++){
    const sx=34+i*(w-18)/6+Math.sin(i*3.1)*8
    const sy=-36+Math.cos(i*2.3)*28+6-t*8
    const sr=(6.5+i%3*3)*Math.sin(clamp((t-.05*i)/.8)*Math.PI)
    star(sx,Math.max(-42,Math.min(34,sy)),sr,i%2?'#fffbd6':'#ffe46b')
  }
}
function spaceCuts(path,elapsed,dash){
  const {dashStep,keqingDash}=BattlePoses
  ctx.save()
  ctx.scale(1/unitScale,1/unitScale)
  // Keep earlier cuts suspended for a few beats as the sword doubles back.
  for(let i=0;i<=dash.i;i++){
    const age=elapsed-i*dashStep
    const fade=1-clamp((age-dashStep)/.38)
    if(!fade)continue
    const [x,y]=path[i],[tx,ty]=path[i+1]
    const dx=(tx-x)*cw,dy=(ty-y)*ch
    const length=Math.hypot(dx,dy)*(i===dash.i?dash.p:1)
    ctx.save()
    ctx.translate(x*cw,y*ch-8)
    ctx.rotate(Math.atan2(dy,dx))
    ctx.globalAlpha*=fade
    for(const [w,c] of [[19,'#7f22ff45'],[9,'#420580'],[6,'#ca77ff'],[2.3,'#fffaff']]){
      const b=w*fade
      polygon([-20,0,length*.48,-b,length+26,0,length*.58,b],c)
    }
    for(let j=1;j<=7;j++){
      const px=length*j/8,py=Math.sin(i+j*4.2)*(9+age*70)
      gemShard(px,py,fade*(3+j%3*3),i+j+age*6,j%2?'#974aff':'#ebaaff')
    }
    star(length,0,22*fade,'#ffffff')
    ctx.restore()
  }
  for(let i=1;i<=3;i++){
    const echo=keqingDash(path,elapsed-.034*i)
    if(!echo)break
    ctx.save()
    ctx.translate(echo.x*cw,echo.y*ch)
    ctx.scale(echo.facing,1)
    ctx.globalAlpha*=.32-i*.07
    battlePose('keqing','技能释放',116*unitScale,0,41*unitScale)
    ctx.restore()
  }
  ctx.restore()
}
function lightningCuts(t,combo){
  for(let i=0;i<(combo?2:1);i++){
    const p=clamp(combo?(t-.04-i*.11)*1.6:(t-.08)*2.6)
    if(p<=0||p>=1)continue
    ctx.save()
    ctx.rotate(.66+i*1.93)
    ctx.globalAlpha*=1-p*p
    const span=ease(p*3)*(combo?57:68)
    polygon([-span,0,-3,-8,span,0,6,8],'#a046ffb0')
    polygon([-span,0,0,-2.3,span,0,6,2.3],'#fff4ff')
    if(combo)star(span*.57,0,10*(1-p),'#fff')
    ctx.restore()
  }
}
function healTrail(t,source,x,y,origin){
  let dx,dy
  if(origin){
    dx=X(origin.x)-x;dy=Y(origin.row)-y-18
  }else{
    const frames=poseAtlas.sheets[source.kind]?.frames||{}
    const key=['治疗','普攻','闪拍','起手','待机'].find(k=>frames[k])||'待机'
    const [sx,sy]=castPoint(source.kind,key)
    dx=X(source.x)-x+sx;dy=Y(source.row)-y+sy
  }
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
  for(const v of g.vortices)VentiVortex.ground(v,g.time)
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
function drawSakuraPetal(x,y,size,angle,fill='#ffc4f2',edge='#fff5fc'){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  // Authentic V-notched cherry blossom petal tapering to a delicate base.
  ctx.beginPath()
  ctx.moveTo(0,size*.48)
  ctx.bezierCurveTo(-size*.58,size*.24,-size*.72,-size*.44,-size*.20,-size*.78)
  ctx.lineTo(0,-size*.46)
  ctx.lineTo(size*.20,-size*.78)
  ctx.bezierCurveTo(size*.72,-size*.44,size*.58,size*.24,0,size*.48)
  ctx.closePath()
  ctx.fillStyle=fill
  ctx.fill()
  if(edge){
    ctx.strokeStyle=edge
    ctx.lineWidth=Math.max(.7,size*.08)
    ctx.stroke()
  }
  ctx.restore()
}
function drawSakuraBlossom(x,y,radius,rot,outerCol='#ff7ce0',innerCol='#fff4fc',edgeCol='#ffd8fa',stamenCol='#ffe692'){
  if(radius<=1)return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(rot)
  const g=ctx.createRadialGradient(0,0,radius*.06,0,0,radius)
  g.addColorStop(0,innerCol)
  g.addColorStop(.58,outerCol)
  g.addColorStop(1,outerCol)
  for(let i=0;i<5;i++){
    drawSakuraPetal(0,0,radius*.82,i*tau/5,g,edgeCol)
  }
  // Five-dot golden stamen ring framing a luminous core.
  for(let i=0;i<5;i++){
    const a=i*tau/5+Math.PI/5
    oval(Math.cos(a)*radius*.20,Math.sin(a)*radius*.20,Math.max(1.2,radius*.055),Math.max(1.2,radius*.055),stamenCol)
  }
  oval(0,0,Math.max(1.6,radius*.095),Math.max(1.6,radius*.095),'#fffdf0')
  ctx.restore()
}
function drawYaeFork(pts,outerCol,midCol,coreCol,outerW,coreW){
  ctx.save()
  ctx.lineCap='butt'
  ctx.lineJoin='miter'
  const trace=()=>{
    ctx.beginPath()
    ctx.moveTo(pts[0][0],pts[0][1])
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
  }
  trace();ctx.strokeStyle=outerCol;ctx.lineWidth=outerW;ctx.stroke()
  if(midCol){trace();ctx.strokeStyle=midCol;ctx.lineWidth=outerW*.55;ctx.stroke()}
  trace();ctx.strokeStyle=coreCol;ctx.lineWidth=coreW;ctx.stroke()
  ctx.restore()
}
function drawYaeBolt(x0,y0,x1,y1,t,major=false){
  const height=major?320:215
  const flash=clamp(1-t*(major?1.1:1.3))
  const fade=clamp((1-t)*2.6)
  let seed=731+Math.floor(t*12)+(major?99:0)
  const noise=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.save()
  // Small bolt: spirit tether arc from Sesshou Sakura trailing two notched petals.
  if(!major&&t<.38){
    const ta=clamp((.38-t)*3.2)*.82
    const mx=(x0+x1)*.5,my=Math.min(y0,y1)-38
    ctx.save()
    ctx.globalAlpha*=ta
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(mx,my,x1,y1-28)
    stroke('#f59bff',3)
    stroke('#fff2fc',1.1)
    for(const u of [.32,.68]){
      const bx=(1-u)*(1-u)*x0+2*(1-u)*u*mx+u*u*x1
      const by=(1-u)*(1-u)*y0+2*(1-u)*u*my+u*u*(y1-28)
      drawSakuraPetal(bx,by-Math.sin(t*12+u*4)*4,6.5,t*8+u*5,'#ffb8f2','#fff7fd')
    }
    ctx.restore()
  }
  ctx.translate(x1,y1)
  ctx.globalAlpha*=fade
  // Sky sakura crest blooming open where lightning descends.
  if(major){
    const skyP=ease(clamp(t*2.4))
    ctx.save()
    ctx.translate(0,-height)
    ctx.scale(1,.44)
    ctx.globalAlpha*=clamp((1-t)*1.8)
    glow(0,0,94*skyP,'#c84dff')
    arc(0,0,86*skyP,86*skyP,t*2.2,tau,'#e68cff',4*flash+1)
    arc(0,0,66*skyP,66*skyP,-t*3.0,tau,'#ffd2ff',2.2)
    drawSakuraBlossom(0,0,68*skyP,t*1.2,'#ff7ce0','#fff5fc','#ffe0fb','#ffe692')
    ctx.restore()
  }else{
    const skyP=ease(clamp(t*3.0))
    ctx.save()
    ctx.translate(0,-height)
    ctx.globalAlpha*=clamp((1-t)*2.1)
    glow(0,0,34*skyP,'#f180ff')
    drawSakuraBlossom(0,0,22*skyP,t*2.0,'#ff8be6','#fff6fd','#ffe2fb','#ffe99a')
    ctx.restore()
  }
  // Towering lightning shaft with dark shrine-violet backing for major Tenko strikes.
  const beamW=major?46:15
  if(flash>.02){
    const pillarTop=-height,pillarBot=22
    if(major){
      const back=ctx.createLinearGradient(0,pillarTop,0,pillarBot)
      back.addColorStop(0,'#360b6600')
      back.addColorStop(.32,'#360b6699')
      back.addColorStop(1,'#360b6600')
      ctx.beginPath()
      ctx.moveTo(-beamW*.9,pillarTop);ctx.lineTo(beamW*.9,pillarTop)
      ctx.lineTo(beamW*1.15*flash,pillarBot);ctx.lineTo(-beamW*1.15*flash,pillarBot);ctx.closePath()
      ctx.fillStyle=back;ctx.fill()
    }
    const grad=ctx.createLinearGradient(0,pillarTop,0,pillarBot)
    grad.addColorStop(0,'#ff8cf400')
    grad.addColorStop(.28,major?'#e962ffcc':'#f48cffaa')
    grad.addColorStop(.82,'#ffd8f9ee')
    grad.addColorStop(1,'#ffffff')
    ctx.beginPath()
    ctx.moveTo(-beamW*.38,pillarTop);ctx.lineTo(beamW*.38,pillarTop)
    ctx.lineTo(beamW*.68*flash,pillarBot);ctx.lineTo(-beamW*.68*flash,pillarBot);ctx.closePath()
    ctx.fillStyle=grad;ctx.fill()
  }
  // Main razor-sharp jagged electro core.
  const steps=major?10:7
  const mainPts=[[0,-height]]
  for(let i=1;i<steps;i++){
    const py=-height+(height+18)*i/steps
    const px=(noise()-.5)*(major?30:16)
    mainPts.push([px,py])
  }
  mainPts.push([0,18])
  drawYaeFork(mainPts,major?'#a83bff':'#c852ff',major?'#ff8cf2':'#f69bff','#fff7ff',major?13*flash+2:6.5*flash+1,major?4.4*flash+1:2.2*flash+.6)
  // Secondary jagged mid-air forks (4 for major, 2 for small).
  const forkCount=major?4:2
  for(let f=0;f<forkCount;f++){
    const idx=Math.max(1,Math.min(steps-2,Math.floor((steps-2)*(f+1)/(forkCount+1))))
    const [sx,sy]=mainPts[idx]
    const side=f%2?1:-1
    const reach=major?34+f*8:18+f*5
    const fPts=[[sx,sy],[sx+side*reach*.48,sy+20],[sx+side*reach*.32,sy+38],[sx+side*reach,sy+62]]
    drawYaeFork(fPts,'#c24eff','#ff9df0','#fff8ff',major?4.5*flash+1:2.5*flash+.5,major?1.6*flash+.4:.9)
  }
  // Dual helical sakura-pink electro ribbons spiraling down the major Tenko bolt.
  if(major&&t<.56){
    const rFade=clamp((.56-t)*2.6)
    ctx.save()
    ctx.globalAlpha*=rFade
    for(const phase of [0,Math.PI]){
      ctx.beginPath()
      for(let i=0;i<=26;i++){
        const u=i/26
        const py=-height+(height+16)*u
        const amp=Math.sin(u*Math.PI)*36
        const px=Math.sin(u*tau*2.4+phase-t*10)*amp
        if(i===0)ctx.moveTo(px,py)
        else ctx.lineTo(px,py)
      }
      stroke('#ff78dc',5.5*rFade+1)
      stroke('#fff4fd',2*rFade+.5)
    }
    ctx.restore()
  }
  // Ground perspective sakura blossom crest & expanding shockwave rings.
  const gr=(major?92:38)*ease(t*(major?2.0:2.2))
  ctx.save()
  ctx.translate(0,20)
  ctx.scale(1,.42)
  glow(0,0,major?108*(1-t*.35):48*(1-t*.4),'#f17bff')
  if(major){
    arc(0,0,gr*1.12,gr*1.12,0,tau,'#d868ff',6*(1-t)+1)
    arc(0,0,gr*.94,gr*.94,t*2.6,tau,'#ffd2ff',3.2*(1-t)+.6)
    drawSakuraBlossom(0,0,gr,t*.7,'#ff66d4','#fff3fc','#ffdbfa','#ffe692')
    drawSakuraBlossom(0,0,gr*.56,-t*1.1,'#c668ff','#fff9fe','#ffe8fc','#fff2ad')
  }else{
    arc(0,0,gr*1.12,gr*1.12,0,tau,'#ffb8f2',3*(1-t)+.6)
    drawSakuraBlossom(0,0,gr,t*1.2,'#ff8be6','#fff5fc','#ffe0fb','#ffe692')
  }
  ctx.restore()
  // Rising 5-petal sakura energy crown erupting from the major impact.
  if(major&&t<.46){
    const cp=ease(clamp(t/.46)),ca=Math.sin(clamp(t/.46)*Math.PI)
    ctx.save()
    ctx.globalAlpha*=ca*.92
    for(let i=0;i<5;i++){
      const a=i*tau/5-.35+t*.6
      const px=Math.cos(a)*(18+52*cp)
      const py=12-72*cp+Math.sin(a)*14
      drawSakuraPetal(px,py,24*(.7+.4*cp),Math.cos(a)*.55,'#ff96e8cc','#fff7fd')
    }
    ctx.restore()
  }
  // Tumbling notched sakura petals + golden stamen sparks (18 blizzard / 7 scatter).
  const petalCount=major?18:7
  for(let i=0;i<petalCount;i++){
    const a=i*2.399963+t*(major?2.2:1.6)
    const dist=(.18+.88*ease(t))*(major?48+(i%5)*19:26+(i%3)*12)
    const px=Math.cos(a)*dist
    const py=12+Math.sin(a)*dist*.42-t*(major?94+(i%4)*16:42+(i%2)*14)
    const sz=(major?9+(i%5)*1.8:6.5+(i%3)*1.4)*(1-t*.35)
    const col=i%4===0?'#fff7fd':i%4===1?'#ffe3f7':i%4===2?'#ff8fdc':'#e66bff'
    drawSakuraPetal(px,py,sz,a+t*(major?5.2:3.8),col,'#fff5fc')
    if(major&&i%4===0)star(px*1.08,py-6,3.4*(1-t*.4),'#ffe796')
  }
  if(major)burst(t,92,'#f27dff',14)
  else burst(t,42,'#ff9ff0',5)
  ctx.restore()
}
function fireworkExplosion(t){
  // Compact, delicate mini-hanabi bursting right on the monster.
  const r=36*ease(t*1.9)
  const fade=clamp((1-t)*2.3)
  ctx.save()
  ctx.translate(0,-8)
  ctx.globalAlpha*=fade
  glow(0,0,r*.9*(1-t*.35),'#ff8f2e')
  arc(0,0,r,r*.86,0,tau,'#ffe78a',1.8*(1-t)+.4)
  arc(0,0,r*.60,r*.52,t*3,tau,'#ff7ca8cc',1.2*(1-t)+.3)
  const petalsCount=12
  for(let i=0;i<petalsCount;i++){
    const a=i*tau/petalsCount+.12
    const dist=(.18+.88*ease(t*1.5))*(i%2?r:r*.62)
    const px=Math.cos(a)*dist
    const py=Math.sin(a)*dist*.88+14*t*t
    const tail=(1-t)*(i%2?12:8)
    const col=i%3===0?'#ffe77a':i%3===1?'#ff732c':'#ff7ca8'
    ray(px,py,a+Math.PI,tail,(1-t)*2.2+.4,col)
    star(px,py,(i%2?4.5:3.2)*(1-t*.7),i%2?'#fffbe0':'#ffd04d')
  }
  if(t<.30)star(0,0,16*(1-t/.30),'#ffffff')
  ctx.restore()
}
function frostFlake(x,y,size,angle){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.beginPath()
  for(let k=0;k<6;k++){
    ctx.rotate(tau/6)
    ctx.moveTo(0,0);ctx.lineTo(size,0)
    ctx.moveTo(size*.74,-size*.26);ctx.lineTo(size*.51,0);ctx.lineTo(size*.74,size*.26)
  }
  stroke('#68cfff',size*.28)
  stroke('#ffffff',size*.14)
  ctx.restore()
}
// The far half carries the mist and wake. A few fast ribbons cross the actors.
function snowstorm(s,clock,front){
  const h=heroes.ayaka
  const pulse=s.target?clamp((s.nextHit-clock)/h.interval):0
  const r=h.radius*cw,wind=clock*6.6
  ctx.save()
  ctx.translate(X(s.x),Y(s.row)-7)
  ctx.rotate(-.11)
  if(front)ctx.globalAlpha*=.78
  if(!front){
    const cloud=ctx.createRadialGradient(0,0,0,0,0,1)
    cloud.addColorStop(0,'#fcffffeb')
    cloud.addColorStop(.42,'#a7f1ffcc')
    cloud.addColorStop(.77,'#378bef9e')
    cloud.addColorStop(1,'#0d72d200')
    ctx.save();ctx.scale(r*1.34,65+pulse*6)
    ctx.fillStyle=cloud;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
    for(let i=0;i<9;i++){
      const a=i*2.4+wind*.56
      const x=Math.cos(a)*r*.57,y=Math.sin(a)*32
      ctx.save();ctx.translate(x,y);ctx.scale(58,29)
      ctx.globalAlpha*=.56
      ctx.fillStyle=cloud;ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    for(let i=0;i<36;i++){
      const p=(clock*1.7+i*.71)%1
      const y=Math.sin(i*5.6)*48
      const x=-p*r*(s.target?.91:1.43)
      ray(x,y,Math.PI-.12,66*(1-p),2.6*(1-p),i%2?'#d0fcff':'#79d6ff')
      oval(x*1.4,y-4,1.8,1.8,'#f4ffff')
    }
    frostFlake(0,0,26+4*Math.sin(wind*2),-clock*2)
  }
  // Each spiral narrows at its ends and banks as it sweeps round the core.
  for(let i=0;i<6;i++){
    const a=wind+i*tau/6
    if((Math.sin(a)>0)!==front)continue
    const radius=r*(.86+.14*Math.sin(a*2)+.06*pulse)
    const y=(i%3-1)*26
    ctx.save()
    ctx.translate(0,y)
    ctx.rotate(.18*Math.cos(a))
    ctx.beginPath()
    for(let j=0;j<=24;j++){
      const p=j/24,b=a+2.7*(p-.5)
      const x=radius*Math.cos(b),z=(19+5*(i%2))*Math.sin(b)-21*p
      if(j===0)ctx.moveTo(x,z)
      else ctx.lineTo(x,z)
    }
    stroke('#398dff70',7);stroke(i%2?'#dffeffec':'#87ecffec',2.5)
    for(let j=24;j>=0;j--){
      const p=j/24,b=a+2.7*(p-.5)
      ctx.lineTo(radius*Math.cos(b),(19+5*(i%2))*Math.sin(b)-21*p+Math.sin(p*Math.PI)*10)
    }
    ctx.fillStyle=i%2?'#fff9':'#88edff85';ctx.fill()
    ctx.restore()
  }
  for(let i=0;i<66;i++){
    const a=i*2.4+wind*(.8+(i%5)*.12)
    if((Math.sin(a)>0)!==front)continue
    const x=Math.cos(a)*r*(.48+i%9*.082),y=41*Math.sin(i*45.3)+Math.sin(a)*14
    if(i%13===0)frostFlake(x,y,8+i%6,clock*2+i)
    else if(i%5===0)gemShard(x,y,7+i%7,a,'#86eaff')
    else{
      const size=1+i%3*.65
      oval(x,y,size,size,'#fff')
      ray(x,y,-.2,Math.sin(a)*size*7,size,'#e4fdffdc')
    }
  }
  ctx.restore()
}
// The same gold thumb marks the field and the recipients.
function approvalThumb(x,y,size){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size/32,size/32)
  ctx.lineJoin='round'
  oval(0,0,16,16,'#a63913')
  oval(0,0,14.5,14.5,'#ff9e24')
  oval(0,0,12,12,'#f56219')
  polygon([-6,-2,-2,-6,0,-12,3,-12,4,-10,3,-4,9,-4,11,-2,9,7,6,9,-1,9,-6,7],'#fff5bc','#b7470b',1.3)
  box(-11,-3,5,12,1.5,'#fffbe4','#b7470b',1)
  ctx.restore()
}
function mapleLeaf(x,y,size,angle,color){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.scale(size/12,size/12)
  polygon([0,12,-1,5,-8,6,-6,3,-12,-2,-7,-2,-8,-8,-3,-5,0,-13,3,-5,8,-8,7,-2,12,-2,6,3,8,6,1,5],color,'#ffe8a6',.8)
  ray(0,6,-Math.PI/2,13,.9,'#fff2bb')
  ctx.restore()
}
function mapleWind(f){
  const {t,data}=f,rising=f.type==='mapleRise',color=elements[data.element].color
  const radius=rising?1-ease(t)*.77:ease(t)
  const sweep=rising?1:-1
  if(rising)ctx.globalAlpha=1
  for(let i=0;i<3;i++){
    const a=t*8*sweep+i*tau/3
    arc(0,25,cw*1.45*radius,ch*1.28*radius,a,1.66,i?'#76ffe0':color,4)
    arc(0,25,cw*1.32*radius,ch*1.19*radius,a+.4,1.1,'#effffb',1.8)
  }
  seal(0,31,47+radius*15,color,t*5)
  for(let i=0;i<12;i++){
    const a=i*tau/12+sweep*t*5
    const d=radius*(i%3*.21+.55)
    mapleLeaf(Math.cos(a)*cw*1.45*d,18+Math.sin(a)*ch*1.38*d-t*18,7+i%4,a,i%3===0?color:i%2?'#c83417':'#ff9027')
  }
  if(rising){
    ctx.translate(0,-112*4*t*(1-t))
    lastPose(f,t<.62?'跃起':'下落斩')
  }else{
    lastPose(f,'下落斩',clamp((1-t)*2))
    star(30,34,26*(1-t),color)
  }
}
function paintEffects(){
  const cut=Musou.active()
  for(const f of fx){
    const {type,x,y,t,kind,data}=f
    const pending=f.age<0||(cut&&cut.age<Musou.hitAt(cut)&&f.age===0)
    if(type==='starfall'||type==='solar'||type==='musou'||type==='balemoon'||(pending&&type!=='death'))continue
    ctx.save()
    ctx.translate(x,y-7)
    ctx.globalAlpha=clamp((1-t)*3)
    switch(type){
      case 'approval':
        for(const side of [-1,1]){
          ray(side*40,31,side===1?0:Math.PI,(cw-40)*ease(t*2),3*(1-t),'#ffd560')
          star(side*cw*ease(t*2),31,13*(1-t),'#fff8bb')
        }
        approvalThumb(0,-66-13*t,42*ease(t*5))
        break
      case 'mapleRise':case 'mapleLand':mapleWind(f);break
      case 'fontaineAttack':
        // The camera flash consumes Charlotte in the same simulation step.
        if(kind==='charlotte')lastPose(f,f.action,1-t)
        break
      case 'natlanStrike':NatlanFX.enemyStrike(f);break
      case 'natlan':NatlanFX.paint(f);break
      case 'soother':spiritSoother(t,data.range);break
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
      case 'lyneyTrick':lyneyMagicTrick(t,f.variant??0);break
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
        if(data.crit&&t<.7){
          const p=t/.7
          glow(0,0,46*(1-p),'#ffe45e')
          star(0,0,42*(1-p),'#fff5a0')
          burst(p,62,'#ffe45e',10)
        }
        if(data.reaction && t<.8)reactionBurst(data,t/.8)
        break
      }
      case 'contact':
        ctx.scale(.75,.75)
        burst(t,35,data?'#8afbff':'#ffae5a',7)
        break
      case 'shoot':
        if(kind==='xingqiu'){
          ctx.translate(6,-61)
          const r=10+18*ease(t)
          arc(0,0,r,r*.38,0,tau,'#4ac4ff',2.4*(1-t))
          arc(0,0,r*.65,r*.25,0,tau,'#b8f8ff',1.6*(1-t))
          star(0,0,16*(1-t),'#eaffff')
          for(let i=0;i<4;i++){
            const a=i*tau/4+.5+t*.8
            oval(Math.cos(a)*(8+16*ease(t)),Math.sin(a)*(4+8*ease(t)),2.6*(1-t),2*(1-t),'#c8faff')
          }
          break
        }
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
        frostflakeBloom(t)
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
        windDropBurst(t,data)
        break
      case 'xiaoDash':
        xiaoPlunge(t,data,y)
        break
      case 'heal':
        healTrail(t,data.source,x,y,data.origin)
        break
      case 'refresh':
        shards(t,58,'#ffcb4e',8)
        break
      case 'jade':
        jadeApplyBurst(t)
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
  if(cut?.type==='starfall')NatlanFX.starfall(cut)
  else if(cut?.type==='solar')NatlanFX.solar(cut)
  else if(cut)Musou.paint(cut)
}

function paintLabels(){
  for(const f of fx){
    const {type,x,y,t,data,kind}=f
    if(f.grouped||f.age<0)continue
    if(type==='wardHit'&&data.starHit!=null&&data.starHit>0)continue
    if(type==='hit'&&Musou.active()?.type==='starfall'&&data.starHit==null)continue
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
      else if(data.crit)label('★ 暴击',0,-23,21,'#ffe978')
      const suffix=f.count>1?' ×'+f.count:''
      label((data.immune?'免疫':roundDisplay(data.damage))+suffix,0,0,data.crit?26:reaction?25:20,data.crit?'#fff07a':reaction?'#fff7d6':color)
    }else{
      const height=y-39-ease(t)*34
      if(type==='wardHit'){
        const text=data.spent?'−'+Number(data.spent.toFixed(2)):'免疫'
        label(text,x-59,y+17-30*t,19,elements[data.shield].color)
      }
      if(type==='rifle')label('−'+roundDisplay(enemies[kind].rifle.damage),X(data.x),height,21,'#ffb57a')
      if(type==='selfLoss')label('−'+roundDisplay(data.loss),x,y-38-t*22,16,'#ff9696')
      if(type==='income')label('+'+data+(data>heroes[kind].yield?'!':''),x,height-12,24,'#fff0a3')
      if(type==='heal'&&data.restored)label('+'+roundDisplay(data.restored),x,height,19,'#adffbc')
      if(type==='heal'&&data.shield)label('+'+roundDisplay(data.shield),x,height,19,'#80faff')
      if(type==='break'&&kind==='brute')label('狂暴',x,y+24-16*t,20,'#ffca75')
      if(type==='breach')label('−1 ♥',x,y-40*t,32,'#ff8984')
    }
    ctx.restore()
  }
}

// Threats are drawn under the actors. The reticle stays on the marked tile.
function jellyArea(center,t){
  const x=X(center.x),y=Y(center.row)
  const rx=1.5*cw,ry=1.5*ch
  ctx.save()
  ctx.beginPath()
  ctx.rect(left,topY,cw*stage.cols,ch*stage.rows)
  ctx.clip()
  const wash=ctx.createRadialGradient(x,y,0,x,y,rx)
  wash.addColorStop(0,'#5ef2ff18')
  wash.addColorStop(.68,'#43dafa2e')
  wash.addColorStop(1,'#35c8f84d')
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,0,0,tau)
  ctx.fillStyle=wash
  ctx.fill()
  ctx.strokeStyle='#a6f6ffbb'
  ctx.lineWidth=2.2
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(x,y,rx*.92,ry*.92,0,0,tau)
  ctx.strokeStyle='#e5fbff66'
  ctx.lineWidth=1.2
  ctx.stroke()
  if(t>0){
    const r=ease(t)
    arc(x,y,rx*r,ry*r,0,tau,'#b3fbff',4*(1-t))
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
  for(const s of g.snow)snowstorm(s,clock,false)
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

function tighnariSpiralPos(f,s){
  const ox=X(f.x),oy=Y(f.row)-10
  const fanX=((f.index||0)-1.5)*3.5
  const sc=.96+(f.index||0)*.05
  let lx,ly
  if(s<=.28){
    const u=s/.28,w=1-u
    lx=3*w*u*u*4+u*u*u*18
    ly=3*w*w*u*(-22)+3*w*u*u*(-44)+u*u*u*(-49)
  }else{
    const u=(s-.28)/.72
    const theta=1.16-u*4.58
    lx=5+33*Math.cos(theta)
    ly=-76+30*Math.sin(theta)
  }
  return [ox+fanX+lx*sc,oy+ly*sc]
}
function drawWindTetrahedron(cx,cy,r,rotY,rotX,alpha=1){
  if(r<=1||alpha<=.01)return
  const raw=[
    [0,-1.05,0],
    [0,.48,1],
    [-.866,.48,-.5],
    [.866,.48,-.5]
  ]
  const cy0=Math.cos(rotY),sy0=Math.sin(rotY)
  const cx0=Math.cos(rotX),sx0=Math.sin(rotX)
  const pts=raw.map(([vx,vy,vz])=>{
    const x1=vx*cy0+vz*sy0,z1=-vx*sy0+vz*cy0
    const y2=vy*cx0-z1*sx0,z2=vy*sx0+z1*cx0
    return [cx+x1*r,cy+y2*r,z2]
  })
  const faces=[[0,1,2],[0,2,3],[0,3,1],[1,3,2]].map(idx=>{
    const avgZ=(pts[idx[0]][2]+pts[idx[1]][2]+pts[idx[2]][2])/3
    return {idx,avgZ}
  }).sort((a,b)=>a.avgZ-b.avgZ)
  ctx.save()
  ctx.globalAlpha*=alpha
  const palette=['rgba(28,176,154,0.44)','rgba(64,224,196,0.48)','rgba(118,248,224,0.52)','rgba(18,136,126,0.38)']
  faces.forEach((f,i)=>{
    const [a,b,c]=f.idx.map(k=>pts[k])
    ctx.beginPath()
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath()
    ctx.fillStyle=palette[i]
    ctx.fill()
    ctx.strokeStyle='#dcfff8'
    ctx.lineWidth=1.8
    ctx.lineJoin='round'
    ctx.stroke()
  })
  glow(cx,cy,r*.58,'#7cfce0')
  star(cx,cy,r*.32,'#f4fffd')
  ctx.restore()
}
function lyneyMagicTrick(t,variant=0){
  const baseScale=.64
  const pop=(t<.18?ease(t/.18)*1.16:1.16-.16*ease((t-.18)/.16))*baseScale
  const lift=-12-ease(t)*20
  const fade=clamp((1-t)*2.1)
  ctx.save()
  ctx.translate(0,lift)
  ctx.globalAlpha*=fade
  // Shared rose-gold theatrical puff & sparkle burst.
  glow(0,0,30*(1-t*.45),'#ff6686')
  if(t<.32){
    const pt=t/.32
    for(let i=0;i<6;i++){
      const a=i*tau/6+.3
      const d=(7+pt*22)
      oval(Math.cos(a)*d,Math.sin(a)*d*.7,6*(1-pt),4.5*(1-pt),'#ffeaf0cc')
    }
  }
  // Swirling crimson ribbon ring.
  arc(0,3,20+t*17,7+t*6.5,t*3.2,2.1,'#e8385a',2.0*(1-t)+.5)
  arc(0,3,17+t*14,6+t*5,t*3.2+Math.PI,1.9,'#ffd478',1.4*(1-t)+.35)
  ctx.scale(pop,pop)
  if(variant===0){
    // 魔术牌: 4 fanning Fontaine playing cards.
    const cards=[
      [-22,6,-.58,'#d92b4c','♥'],
      [-8,-4,-.22,'#262038','♠'],
      [8,-4,.20,'#e03c5a','♦'],
      [22,6,.56,'#c88a28','✦']
    ]
    for(const [cx,cy,ang,col,suit] of cards){
      const sp=1+t*.32
      ctx.save()
      ctx.translate(cx*sp,cy-t*8)
      ctx.rotate(ang+t*.28*(ang<0?-1:1))
      ctx.beginPath()
      ctx.roundRect(-11,-16,22,32,3.5)
      ctx.fillStyle='#fff9f2'
      ctx.fill()
      ctx.strokeStyle='#d69a42'
      ctx.lineWidth=1.5
      ctx.stroke()
      ctx.beginPath()
      ctx.roundRect(-8.5,-13.5,17,27,2)
      ctx.strokeStyle=col+'88'
      ctx.lineWidth=.9
      ctx.stroke()
      ctx.fillStyle=col
      ctx.font='bold 14px sans-serif'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.fillText(suit,0,1)
      ctx.restore()
    }
  }else if(variant===1){
    // 魔术猫猫: Lyney's playful Grin-Malkin cat with mini top hat.
    ctx.save()
    ctx.translate(0,4-t*6)
    ctx.rotate(Math.sin(t*14)*.08)
    // Ears
    polygon([-18,-8,-23,-29,-6,-16],'#361c38','#ff7d99',1.4)
    polygon([18,-8,23,-29,6,-16],'#361c38','#ff7d99',1.4)
    polygon([-17,-11,-20,-24,-9,-16],'#f57d99')
    polygon([17,-11,20,-24,9,-16],'#f57d99')
    // Head
    oval(0,-1,22,18,'#3a1f3e')
    arc(0,-1,22,18,0,tau,'#d84468',1.6)
    // Winking eye (left) + golden cat eye (right)
    ctx.beginPath();ctx.moveTo(-12,-3);ctx.quadraticCurveTo(-7,-8,-3,-3)
    stroke('#ffe594',2.2)
    oval(9,-3,5.5,6.2,'#ffdf6b')
    oval(9.5,-3,2.2,4.8,'#2c142e')
    oval(7.8,-5.2,1.6,1.6,'#ffffff')
    // Cheeky :3 grin
    polygon([0,2,-2.8,-0.5,2.8,-0.5],'#ff8ca6')
    ctx.beginPath();ctx.moveTo(-6,5);ctx.quadraticCurveTo(-3,9.5,0,5);ctx.quadraticCurveTo(3,9.5,6,5)
    stroke('#ffe5b4',1.8)
    // Whiskers
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(s*14,1);ctx.lineTo(s*27,-2);stroke('#ffd882',1.2)
      ctx.beginPath();ctx.moveTo(s*14,5);ctx.lineTo(s*26,7);stroke('#ffd882',1.2)
    }
    // Red bowtie
    polygon([0,17,-11,12,-11,22],'#e83656','#ffd07a',1)
    polygon([0,17,11,12,11,22],'#e83656','#ffd07a',1)
    oval(0,17,3.2,3.2,'#ffe075')
    // Tilted mini magician hat
    ctx.save();ctx.translate(6,-18);ctx.rotate(.24)
    polygon([-12,0,12,0,9,-16,-9,-16],'#2f1a36','#e83e5e',1.2)
    polygon([-11,-1,11,-1,10.2,-5,-10.2,-5],'#e83656')
    oval(0,0,16,3.4,'#2f1a36')
    arc(0,0,16,3.4,0,tau,'#ffd875',1)
    ctx.restore()
    ctx.restore()
  }else{
    // 魔术礼帽: tilted velvet top hat bursting stars & red ribbons.
    ctx.save()
    ctx.translate(0,8-t*6)
    ctx.rotate(-.16)
    // Hat body & band
    polygon([-18,0,18,0,15,-34,-15,-34],'#2b1834','#ff829e',1.6)
    polygon([-17,-2,17,-2,16.2,-10,-16.2,-10],'#dc2e52')
    diamond(0,-6,4.2,'#ffe07a')
    // Rim
    oval(0,0,28,7,'#381f44')
    arc(0,0,28,7,0,tau,'#f0b858',1.6)
    // Bursting stars and tiny diamonds shooting out from rim/crown
    for(let i=0;i<5;i++){
      const a=-Math.PI/2+(i-2)*.38
      const d=26+t*26+(i%2)*8
      const sx=Math.cos(a)*d,sy=-22+Math.sin(a)*d*.85
      if(i%2===0)star(sx,sy,7.5*(1-t*.35),i===2?'#fff6cc':'#ff9ab0')
      else diamond(sx,sy,4.6*(1-t*.3),'#ffe075')
    }
    ctx.restore()
  }
  for(let i=0;i<4;i++){
    const a=i*tau/4+t*2.4+.5
    const r=26+t*22
    star(Math.cos(a)*r,Math.sin(a)*r*.75,5.5*(1-t*.5),i%2?'#ffe68a':'#ffaec2')
  }
  ctx.restore()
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
    const x=X(p.x)+slot*34,y=Y(p.row)+22+Math.sin(g.time*5+p.x)*3.2
    if(p.bountiful){
      SumeruFX.bountifulCore(x,y,p.expires-g.time,g.time)
      continue
    }
    SumeruFX.dendroCore(x,y,p.expires-g.time,g.time)
  }
  for(const f of g.flights){
    if(f.tighnari){
      if(g.time<f.start)continue
      const style=bowArrowStyles.tighnari
      if(f.phase==='spiral'){
        const s=clamp((g.time-f.start)/f.spiral)
        const [px,py]=tighnariSpiralPos(f,s)
        const [nx,ny]=tighnariSpiralPos(f,Math.min(1,s+.035))
        const [bx,by]=tighnariSpiralPos(f,Math.max(0,s-.035))
        const pitch=Math.atan2(ny-by,nx-bx)
        for(let k=1;k<=24;k++){
          const u=s-k*.036
          if(u<0)break
          const v=s-(k-1)*.036
          const [ux,uy]=tighnariSpiralPos(f,u)
          const [vx,vy]=tighnariSpiralPos(f,v)
          const aFade=1-k/26
          ctx.beginPath();ctx.moveTo(ux,uy);ctx.lineTo(vx,vy)
          ctx.strokeStyle=`rgba(16,86,36,${(0.58*aFade).toFixed(3)})`
          ctx.lineWidth=5.2*aFade+.8
          ctx.lineCap='round'
          ctx.stroke()
          ctx.beginPath();ctx.moveTo(ux,uy);ctx.lineTo(vx,vy)
          ctx.strokeStyle=k<7?'#f4ffba':'#8cff4c'
          ctx.lineWidth=2.6*aFade+.5
          ctx.lineCap='round'
          ctx.stroke()
        }
        drawSlimArrow(px,py,pitch,style,.82,g.time)
        if(s>.85)star(px,py,8.5*clamp((s-.85)/.15),'#f2ffbe')
      }else{
        const s=clamp((g.time-f.homingStart)/f.duration)
        const [sx,sy]=tighnariSpiralPos(f,1)
        const tracking=f.target&&!f.target.dead&&f.target.hp>0
        const tx=tracking?X(f.target.x):sx+cw
        const ty=tracking?Y(f.target.row)-8:sy-40
        const cx=(sx+tx)*.5-14
        const cy=(sy+ty)*.5+12
        const qpt=u=>{const w=1-u;return [w*w*sx+2*w*u*cx+u*u*tx,w*w*sy+2*w*u*cy+u*u*ty]}
        const [px,py]=qpt(s)
        const [nx,ny]=qpt(Math.min(1,s+.045))
        const [bx,by]=qpt(Math.max(0,s-.045))
        const pitch=Math.atan2(ny-by,nx-bx)
        for(let k=1;k<=10;k++){
          const u=s-k*.048
          if(u<0)break
          const v=s-(k-1)*.048
          const [ux,uy]=qpt(u)
          const [vx,vy]=qpt(v)
          const aFade=1-k/11
          ctx.beginPath();ctx.moveTo(ux,uy);ctx.lineTo(vx,vy)
          ctx.strokeStyle=`rgba(16,86,36,${(0.45*aFade).toFixed(3)})`
          ctx.lineWidth=4.4*aFade+.6
          ctx.lineCap='round'
          ctx.stroke()
          ctx.beginPath();ctx.moveTo(ux,uy);ctx.lineTo(vx,vy)
          ctx.strokeStyle=k<4?style.trailNear:style.trailFar
          ctx.lineWidth=2.5*aFade+.35
          ctx.lineCap='round'
          ctx.stroke()
        }
        drawSlimArrow(px,py,pitch,style,.82,g.time)
      }
      continue
    }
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
      else SumeruFX.reflection(f.step,t,f.start)
    }else if(k==='seedBurst'){
      seal(0,0,12+40*r,'#eaff8a',t*5,.88)
      burst(t,51,'#b7ff53',12)
      for(let i=0;i<4;i++){ctx.rotate(tau/4);leaf(8+41*r,0,t+.6,15*(1-t),'#ccff76')}
    }else if(k==='tetraCharge'){
      // Overwrite outer fade so the hovering tetrahedron stays crisp until detonation.
      ctx.globalAlpha=clamp(t*6)
      const pulse=t>.78?1+.22*Math.sin((t-.78)*45):1
      const spin=t*3.2+t*t*8.5
      // Ground geometric triangle seal & countdown ring.
      seal(0,32,36+t*14,'#5cf0d0',spin*.4,.32)
      ctx.save()
      ctx.translate(0,32);ctx.scale(1,.32)
      arc(0,0,46,46,-Math.PI/2,tau*t,'#d8fff6',3.2)
      ctx.restore()
      const hoverY=-24+Math.sin(t*tau*2.4)*5
      const size=(22+t*5)*pulse*(t>.92?1-(t-.92)*3.5:1)
      drawWindTetrahedron(0,hoverY,size,spin,.32+Math.sin(t*8)*.16,.95)
    }else if(k==='tetraBurst'){
      const rx=cw*1.5*ease(clamp(t*1.55))
      const ry=ch*1.5*ease(clamp(t*1.55))
      ctx.globalAlpha=clamp((1-t)*2.1)
      // Expanding 3×3 geometric Anemo shockwave & wind arcs.
      ctx.save()
      ctx.translate(0,6)
      oval(0,0,rx,ry,'#52ebc822')
      arc(0,0,rx,ry,0,tau,'#7cfce0',3.6*(1-t)+.6)
      arc(0,0,rx*.74,ry*.74,t*4,1.9,'#eafffa',2.8*(1-t)+.4)
      arc(0,0,rx*.74,ry*.74,t*4+Math.PI,1.9,'#40d4ba',2.8*(1-t)+.4)
      // Inner triangle pulse
      const tr=rx*.62
      ctx.beginPath()
      for(let i=0;i<3;i++){
        const a=i*tau/3-Math.PI/2+t*1.4
        const px=Math.cos(a)*tr,py=Math.sin(a)*tr*(ch/cw)
        if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py)
      }
      ctx.closePath();stroke('#c8fff2',2.2*(1-t)+.4)
      ctx.restore()
      // 8 shattered triangular crystal facets spinning outward.
      for(let i=0;i<8;i++){
        const a=i*tau/8+.25+t*.6
        const dist=16+ease(t)*(cw*.95+i%3*22)
        const fx=Math.cos(a)*dist,fy=-18+Math.sin(a)*dist*(ch/cw)*.82-t*14+24*t*t
        ctx.save()
        ctx.translate(fx,fy)
        ctx.rotate(a+t*7*(i%2?1:-1))
        const fs=(11+i%3*4)*(1-t*.45)
        polygon([0,-fs,fs*.85,fs*.65,-fs*.85,fs*.65],i%2?'#6af4d4cc':'#e6fffbcc','#dcfff8',1.1)
        ctx.restore()
      }
      if(t<.36)star(0,-16,44*(1-t/.36),'#ffffff')
      glow(0,-16,58*(1-t*.55),'#68f0d2')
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
