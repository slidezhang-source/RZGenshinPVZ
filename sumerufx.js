'use strict'

// Geometry is in board pixels. All phase changes use the simulation clock.
const SumeruFX=(()=>{
  function prism(x,y,w,h){
    polygon([x,y-h,x+w,y,x,y+h,x-w,y],'#0a665e','#b2ffd3',1.3)
    polygon([x,y-h,x+w,y,x,y+h],'#57f7ab')
    polygon([x,y-h,x-w,y,x,y-h*.35,x+w,y],'#e9ffad')
    diamond(x,y,w*.42,'#f5ffdb')
  }
  function leafStar(x,y,size,angle){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2)
      prism(0,-size*.53,size*.22,size*.47)
      ray(0,0,-Math.PI/4,size*.76,size*.08,'#e7ff9c')
    }
    diamond(0,0,size*.14,'#fafff0')
    ctx.restore()
  }
  function fieldClip(x,y){
    ctx.beginPath()
    ctx.rect(left-x,topY-y,cw*stage.cols,ch*stage.rows)
    ctx.clip()
  }
  const mirrorCount=10
  function mirrorPoint(i,rx,ry){
    const a=tau*i/mirrorCount-Math.PI/2
    return [rx*Math.cos(a),ry*Math.sin(a)]
  }
  // Suspended mirrors arranged along a 3x3-inscribed ellipse (rx = 1.5*cw, ry = 1.5*ch).
  function domain(t){
    const rx=cw*1.5,ry=ch*1.5
    const innerX=rx*.88,innerY=ry*.83
    const flash=1-ease(t/.25)
    oval(0,0,rx,ry,'#03293353')
    arc(0,0,rx,ry,0,tau,'#33dfab87',6)
    oval(0,0,rx,ry,'#08615a12')
    arc(0,0,rx,ry,0,tau,'#bcffd6',1.6)
    const wall=ctx.createLinearGradient(0,-ry,0,ry)
    wall.addColorStop(0,'#53ffb44a')
    wall.addColorStop(.5,'#076e7414')
    wall.addColorStop(1,'#18f68a46')
    ctx.beginPath()
    ctx.ellipse(0,0,rx,ry,0,0,tau)
    ctx.moveTo(innerX,0)
    ctx.ellipse(0,0,innerX,innerY,0,0,tau,true)
    ctx.fillStyle=wall
    ctx.fill('evenodd')
    arc(0,0,innerX,innerY,0,tau,'#74f9bb62',1)
    for(let i=0;i<mirrorCount;i++){
      const a=tau*i/mirrorCount-Math.PI/2
      const ox=rx*Math.cos(a),oy=ry*Math.sin(a)
      ctx.beginPath()
      ctx.moveTo(ox,oy)
      ctx.lineTo(innerX*Math.cos(a),innerY*Math.sin(a))
      stroke('#74f9bb62',1)
      prism(ox*.965,oy*.94,6,12)
      for(let j=1;j<=4;j++){
        const ang=a+tau/mirrorCount*(j/5)
        const px=rx*.97*Math.cos(ang),py=ry*.96*Math.sin(ang)
        diamond(px,py,j===2?4:2,'#baffce')
        ray(px,py,Math.atan2(-py,-px),8+9*(1+Math.sin(i+j+t*8)),1.2,'#7cffca80')
      }
    }
    for(let i=0;i<38;i++){
      const p=(i*.61+t*1.4)%1
      const ux=.88*Math.cos(i*2.4)
      const maxUy=Math.sqrt(Math.max(0,.92*.92-ux*ux))
      const x=rx*ux,y=ry*maxUy*(1-2*p)
      diamond(x,y,(2+i%3)*Math.sin(p*Math.PI),'#adffcebb')
    }
    const y=-ry*.77+flash*ry*.77
    glow(0,y,65+flash*60,'#19b179')
    leafStar(0,y,48+flash*38,t*.58)
  }
  function reflection(step,t){
    // Each strike bounces between opposing mirror stations on the ellipse.
    const paths=[[0,5,9,4],[3,7,2,8],[1,4,9,5],[7,3,8,2],[5,0,6,2],[8,3,7,1,5]]
    // Rotate the second volley two facets so the last six cuts cross new angles.
    const offset=step>paths.length?2:0
    const rx=cw*1.5*.965,ry=ch*1.5*.94
    const path=paths[(step-1)%paths.length].map(i=>mirrorPoint((i+offset)%mirrorCount,rx,ry))
    for(let i=1;i<path.length;i++){
      const p=ease((t-(i-1)*.12)/.4)
      if(!p)continue
      const [x,y]=path[i-1],[a,b]=path[i]
      const dx=(a-x)*p,dy=(b-y)*p
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy)
      stroke('#13ff9955',13);stroke('#71ffb896',6);stroke('#f2ffcd',2)
      ray(x+dx,y+dy,Math.atan2(-dy,-dx),Math.hypot(dx,dy),5*(1-t),'#dcffac')
      glow(x+dx,y+dy,23,'#57ff93')
      star(x+dx,y+dy,14,'#ffffff')
      prism(x,y,7,13)
    }
  }
  function casting(u,clock){
    const t=clamp(1-(u.next-clock)/heroes.alhaitham.first)
    ctx.save()
    ctx.translate(X(u.x),Y(u.row))
    fieldClip(X(u.x),Y(u.row))
    const p=ease(t)
    const rx=cw*(.28+.62*p),ry=ch*(.28+.62*p)
    oval(0,0,rx,ry,'#003d484f')
    arc(0,0,rx,ry,0,tau,'#83ffbf',2)
    for(let i=0;i<8;i++){
      const a=tau*i/8+t*.78
      prism(rx*Math.cos(a),ry*Math.sin(a),5,9)
    }
    leafStar(0,-44,26+21*t,t*1.8)
    ctx.restore()
  }

  function windBlade(double,clock){
    // Two distinct blades inside the same lane. Keep the gap visible on small screens.
    const pulse=Math.sin(clock*16)
    for(const side of double?[-1,1]:[0]){
      ctx.save()
      ctx.translate(0,side*(19+pulse*1.8))
      ctx.rotate(side?side*.08:pulse*.11)
      if(side)ctx.scale(.92,.46)
      const accent=side<0?'#79f7ff':'#70ffcf'
      const edge=side<0?'#296fdf':'#078974'
      const fill=ctx.createLinearGradient(-52,0,14,0)
      fill.addColorStop(0,edge+'00')
      fill.addColorStop(.54,edge+'c9')
      fill.addColorStop(.88,accent)
      fill.addColorStop(1,'#ffffff')
      ctx.beginPath()
      ctx.moveTo(-55,-33)
      ctx.bezierCurveTo(42,-22,42,22,-55,33)
      ctx.quadraticCurveTo(40,0,-55,-33)
      ctx.fillStyle=fill;ctx.fill()
      ctx.beginPath();ctx.moveTo(-42,-31);ctx.bezierCurveTo(37,-19,37,19,-42,31)
      stroke(edge+'aa',9);stroke(accent,6);stroke('#f6ffff',2.6)
      for(const s of [-1,1])ray(-20,s*15,Math.PI-s*.1,54,2,accent)
      star(16,0,10,'#ffffff')
      ctx.restore()
    }
    if(double){
      ray(-12,0,Math.PI,76,2,'#fff3a7')
      diamond(-13,0,9,'#005977')
      diamond(-13,0,6,'#fff6aa')
    }
  }
  function lotus(x,y,size,spin){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(spin)
    for(let i=0;i<6;i++){
      ctx.rotate(tau/6)
      const r=size
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.quadraticCurveTo(-r*.48,-r*.5,0,-r)
      ctx.quadraticCurveTo(r*.48,-r*.5,0,0)
      ctx.fillStyle=i%2?'#54dbb0':'#ffe66c'
      ctx.fill()
      stroke('#fff6b1',1.5)
    }
    ctx.restore()
  }
  // 3D ribbed seed-bud core silhouette matching Genshin's Dendro Core reference.
  // pro=true renders the ornate emerald-and-gold Bountiful Core ("草原核 Pro").
  function seedPod(r,pro,clock){
    // Base plump heart/lantern-bud contour with broad rounded shoulders and pointed tip.
    const bodyPath=()=>{
      ctx.beginPath()
      ctx.moveTo(0,-r*.50)
      ctx.bezierCurveTo(r*.78,-r*.56,r*1.04,-r*.06,r*.82,r*.42)
      ctx.bezierCurveTo(r*.62,r*.78,r*.20,r*.94,0,r*1.04)
      ctx.bezierCurveTo(-r*.20,r*.94,-r*.62,r*.78,-r*.82,r*.42)
      ctx.bezierCurveTo(-r*1.04,-r*.06,-r*.78,-r*.56,0,-r*.50)
      ctx.closePath()
    }
    const bg=ctx.createLinearGradient(-r*.92,-r*.35,r*.92,r*.65)
    if(pro){
      bg.addColorStop(0,'#1ea87c')
      bg.addColorStop(.32,'#62f0a8')
      bg.addColorStop(.68,'#eaff6a')
      bg.addColorStop(1,'#ffd84e')
    }else{
      bg.addColorStop(0,'#3cb81c')
      bg.addColorStop(.38,'#92f532')
      bg.addColorStop(.78,'#dfff54')
      bg.addColorStop(1,'#f2ff94')
    }
    bodyPath()
    ctx.fillStyle=bg
    ctx.fill()
    // Subtle luminous outer rim tracing the pod silhouette.
    bodyPath()
    stroke(pro?'#fff5b8dd':'#eaff9ccc',pro?1.7:1.25)

    // Left curved sepal lobe (cooler emerald shadow depth).
    ctx.beginPath()
    ctx.moveTo(0,-r*.48)
    ctx.bezierCurveTo(-r*.54,-r*.50,-r*.74,-r*.04,-r*.56,r*.42)
    ctx.bezierCurveTo(-r*.40,r*.76,-r*.12,r*.92,0,r*1.02)
    ctx.bezierCurveTo(-r*.20,r*.74,-r*.34,r*.32,-r*.30,-r*.12)
    ctx.bezierCurveTo(-r*.26,-r*.34,-r*.12,-r*.46,0,-r*.48)
    ctx.closePath()
    ctx.fillStyle=pro?'rgba(28,158,120,0.52)':'rgba(64,192,28,0.45)'
    ctx.fill()

    // Right curved sepal lobe (warm sunlit highlight).
    ctx.beginPath()
    ctx.moveTo(0,-r*.48)
    ctx.bezierCurveTo(r*.54,-r*.50,r*.74,-r*.04,r*.56,r*.42)
    ctx.bezierCurveTo(r*.40,r*.76,r*.12,r*.92,0,r*1.02)
    ctx.bezierCurveTo(r*.20,r*.74,r*.34,r*.32,r*.30,-r*.12)
    ctx.bezierCurveTo(r*.26,-r*.34,r*.12,-r*.46,0,-r*.48)
    ctx.closePath()
    ctx.fillStyle=pro?'rgba(255,232,110,0.52)':'rgba(232,255,108,0.44)'
    ctx.fill()

    // Raised forward central keel petal creating strong 3D bulbous volume.
    const kg=ctx.createLinearGradient(0,-r*.48,0,r*.96)
    if(pro){
      kg.addColorStop(0,'#ffffff')
      kg.addColorStop(.36,'#fff4a6')
      kg.addColorStop(.82,'#98ffba')
      kg.addColorStop(1,'#3cd49a')
    }else{
      kg.addColorStop(0,'#faffc8')
      kg.addColorStop(.45,'#c8ff4a')
      kg.addColorStop(1,'#62d624')
    }
    ctx.beginPath()
    ctx.moveTo(0,-r*.50)
    ctx.bezierCurveTo(r*.36,-r*.34,r*.42,r*.18,r*.20,r*.66)
    ctx.lineTo(0,r*1.02)
    ctx.lineTo(-r*.20,r*.66)
    ctx.bezierCurveTo(-r*.42,r*.18,-r*.36,-r*.34,0,-r*.50)
    ctx.closePath()
    ctx.fillStyle=kg
    ctx.fill()

    // Crisp recessed rib seam lines curving from crown to bottom tip.
    for(const side of [-1,1]){
      ctx.beginPath()
      ctx.moveTo(0,-r*.48)
      ctx.bezierCurveTo(side*r*.42,-r*.30,side*r*.46,r*.20,0,r*1.00)
      stroke(pro?'rgba(255,244,174,0.86)':'rgba(54,158,20,0.46)',pro?1.35:1.05)
      if(pro){
        ctx.beginPath()
        ctx.moveTo(0,-r*.46)
        ctx.bezierCurveTo(side*r*.72,-r*.28,side*r*.76,r*.24,0,r*.98)
        stroke('rgba(255,226,120,0.52)',.95)
      }
    }
    // Bright vertical specular spine & warm inner gleam.
    ctx.beginPath()
    ctx.moveTo(-r*.02,-r*.38)
    ctx.quadraticCurveTo(r*.06,r*.08,0,r*.78)
    stroke(pro?'#ffffffe8':'#faffd2cc',pro?2.2:1.6)
    if(pro)star(0,r*.08,r*.34*(.92+.08*Math.sin(clock*9)),'#ffffff')

    // Glowing horizontal calyx rim crowning the seed shoulders.
    oval(0,-r*.48,r*.46,r*.13,pro?'#fff4b0':'#d8ff66')
    arc(0,-r*.48,r*.46,r*.13,0,tau,pro?'#ffffff':'#72dc28',pro?1.3:1.0)

    if(pro){
      // Ornate 3-petal gilded lotus calyx crown.
      for(const side of [-1,1]){
        ctx.beginPath()
        ctx.moveTo(side*r*.12,-r*.48)
        ctx.bezierCurveTo(side*r*.62,-r*.58,side*r*.74,-r*1.02,side*r*.42,-r*1.12)
        ctx.bezierCurveTo(side*r*.26,-r*.92,side*r*.16,-r*.68,0,-r*.54)
        ctx.closePath()
        ctx.fillStyle=side<0?'#6dffbf':'#ffe46b'
        ctx.fill()
        stroke('#fffbe0',1.1)
      }
      // Tall luminous central crown bud spire.
      ctx.beginPath()
      ctx.moveTo(0,-r*.50)
      ctx.bezierCurveTo(r*.24,-r*.72,r*.22,-r*1.08,0,-r*1.34)
      ctx.bezierCurveTo(-r*.22,-r*1.08,-r*.24,-r*.72,0,-r*.50)
      ctx.closePath()
      ctx.fillStyle='#fff7bc'
      ctx.fill()
      stroke('#ffffff',1.2)
      star(0,-r*1.34,r*.28,'#ffffff')
    }else{
      // Iconic compact upright bud sprout on top of Dendro Core.
      ctx.beginPath()
      ctx.moveTo(0,-r*.48)
      ctx.bezierCurveTo(r*.22,-r*.66,r*.18,-r*.96,0,-r*1.14)
      ctx.bezierCurveTo(-r*.18,-r*.96,-r*.22,-r*.66,0,-r*.48)
      ctx.closePath()
      ctx.fillStyle='#c4ff4a'
      ctx.fill()
      stroke('#f8ffcf',1.0)
      oval(r*.03,-r*.80,r*.06,r*.16,'#ffffffbb')
    }
  }
  function dendroCore(x,y,remaining,clock=0){
    const p=clamp(remaining/5)
    const fast=remaining<1.2
    const pulse=1+(fast?.08:.04)*Math.sin(clock*(fast?16:6))
    const r=16.5*pulse
    ctx.save()
    ctx.translate(x,y)
    // Vibrant lime-emerald ambient aura.
    glow(0,2,r*1.9,'#86ff38')
    // Subtle circular fuse ring behind the seed pod.
    arc(0,2,r*1.26,r*1.26,-Math.PI/2,tau*p,'#e8ff9c99',1.8)
    // Floating lime pollen sparkles & tiny leaf flecks orbiting around the seed.
    for(let i=0;i<7;i++){
      const ft=(clock*.68+i/7)%1
      const ang=i*2.4+clock*1.4
      const dist=r*(1.05+.55*ft)
      const mx=Math.cos(ang)*dist
      const my=r*.4-ft*r*1.75+Math.sin(ang)*4
      const alpha=Math.sin(ft*Math.PI)
      ctx.save()
      ctx.globalAlpha*=alpha*.92
      if(i%3===0)leaf(mx,my,ang+1.2,4.4,'#8fff3e')
      else star(mx,my,3.4,i%2?'#f4ffba':'#9dff48')
      ctx.restore()
    }
    seedPod(r,false,clock)
    ctx.restore()
  }
  function bountifulCore(x,y,remaining,clock=0){
    const p=clamp(remaining/heroes.nilou.bountiful.duration)
    const pulse=1+.06*Math.sin(clock*14)+.12*(1-p)
    const r=20.5*pulse
    ctx.save()
    ctx.translate(x,y)
    // Lush dual emerald-jade & imperial-gold radiance.
    glow(0,2,r*2.25,'#ffe05c')
    glow(0,2,r*1.75,'#52ffba')
    // Rear half of the tilted rotating Sumeru golden orbital ring.
    ctx.save()
    ctx.rotate(-.20)
    ctx.beginPath()
    ctx.ellipse(0,r*.12,r*1.48,r*.44,0,Math.PI,tau)
    stroke('rgba(96,255,190,0.48)',3.2)
    stroke('rgba(255,232,120,0.82)',1.5)
    ctx.restore()
    // Snappy golden fuse ring for the 1s detonation window.
    arc(0,2,r*1.32,r*1.32,-Math.PI/2,tau*p,'#ffe366',2.8)
    // Floating shimmering emerald-gold micro-petals & pollen stars.
    for(let i=0;i<10;i++){
      const ft=(clock*.92+i/10)%1
      const ang=i*1.95+clock*2.2
      const dist=r*(1.12+.66*ft)
      const mx=Math.cos(ang)*dist
      const my=r*.45-ft*r*2.0+Math.sin(ang)*5
      const alpha=Math.sin(ft*Math.PI)
      ctx.save()
      ctx.globalAlpha*=alpha
      if(i%3===0)leaf(mx,my,ang+1.1,5.2,i%2?'#ffe66d':'#5ef7b8')
      else star(mx,my,4.2,i%2?'#fffbe0':'#ffd84f')
      ctx.restore()
    }
    seedPod(r,true,clock)
    // Front half of the tilted orbital ring + two bright orbiting golden jewels.
    ctx.save()
    ctx.rotate(-.20)
    ctx.beginPath()
    ctx.ellipse(0,r*.12,r*1.48,r*.44,0,0,Math.PI)
    stroke('rgba(255,212,78,0.62)',3.4)
    stroke('#fffbe0',1.4)
    for(let i=0;i<2;i++){
      const a=clock*3.4+i*Math.PI
      if(Math.sin(a)<0)continue
      const jx=Math.cos(a)*r*1.48
      const jy=r*.12+Math.sin(a)*r*.44
      glow(jx,jy,8,'#ffdf68')
      star(jx,jy,5.2,'#ffffff')
    }
    ctx.restore()
    ctx.restore()
  }
  function bountifulBurst(t){
    const r=ease(t)
    glow(0,18,72*(1-t),'#ffe15d')
    arc(0,20,64*r,32*r,0,tau,'#ffea72',5*(1-t))
    arc(0,20,48*r,24*r,0,tau,'#6affc0',3*(1-t))
    lotus(0,18,56*r,t*.75)
    burst(t,70,'#ffde62',12)
  }
  function blessing(clock){
    ctx.save()
    ctx.translate(0,-9)
    const a=clock*2.5
    for(let i=0;i<3;i++){
      const rot=a+i*tau/3
      arc(0,43,51,13,rot,1.75,'#0b7e83',6)
      arc(0,43,51,13,rot,1.75,'#65fff2',3)
      arc(0,43,51,13,rot,.65,'#f9ffcf',1.7)
      star(51*Math.cos(rot),43+13*Math.sin(rot),6,'#fffccf')
    }
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const p=(clock*.85+i/3)%1
      const x=side*(46+6*Math.sin(p*Math.PI)),y=41-p*86
      const size=7*Math.sin(Math.PI*p)
      polygon([x-size,y,x,y-size,x+size,y,x,y-size*.42],'#72ffea','#ddfff1',1)
    }
    ctx.translate(-38,-44+3*Math.sin(a))
    glow(0,0,22,'#16dbd9')
    polygon([0,13,-13,-10,13,-10],'#083743','#eeffd8',2)
    polygon([0,7,-8,-7,8,-7],'#4fffe0')
    diamond(0,-4,4,'#ffffff')
    ctx.restore()
  }
  function seed(remaining){
    ctx.save()
    ctx.translate(24,8)
    const pulse=Math.sin(remaining*(remaining<1?16:5))
    ctx.scale(1+pulse*.07,1+pulse*.07)
    oval(0,0,15,15,'#123c30eb')
    arc(0,0,16,16,-Math.PI/2,tau*remaining/heroes.nahida.markDelay,'#eaff83',2.6)
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2)
      leaf(7,0,.6,8,'#bcff61')
    }
    diamond(0,0,4,'#ffffdf')
    ctx.restore()
  }

  // Three separate gestures: descending rake, rising rake and hooked slam.
  function claw(step,t){
    const heavy=step===3
    const len=(Rules.guardians.cyno.range+1)*cw
    const front=ease(t/.54)
    ctx.translate(-cw,0)
    ctx.beginPath();ctx.rect(0,-ch*.56,len,ch*1.12);ctx.clip()
    if(step===1)ctx.scale(1,-1)
    const center=p=>heavy?-29+67*p*p-12*Math.sin(p*Math.PI):29-56*Math.sin(p*Math.PI*.78)
    const trail=ctx.createLinearGradient(0,0,len,0)
    trail.addColorStop(0,'#501bc000');trail.addColorStop(.29,'#4908989c')
    trail.addColorStop(.7,'#ab61ff');trail.addColorStop(1,'#fff2a3')
    for(let j=-1;j<=1;j++){
      const end=front*(1-.09*Math.abs(j))
      const points=[]
      for(let i=0;i<=26;i++){
        const p=i/26*end
        const x=len*p,y=center(p)+j*(6+19*Math.sin(p*Math.PI))
        points.push([x,y])
      }
      const [x,y]=points.at(-1)
      const edge=sign=>points.map(([x,y],i)=>[x,y+sign*(heavy?14:10)*Math.sin(Math.PI*i/26)])
      polygon([...edge(1),...edge(-1).reverse()].flat(),trail)
      ctx.beginPath()
      for(const [x,y] of points)ctx.lineTo(x,y)
      stroke('#5e14d278',13);stroke('#d689ff',5);stroke('#fff5d7',1.8)
      // A hooked, beveled talon leads each luminous trail.
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(Math.atan2(center(end)-center(end-.12),len*.12))
      ctx.scale(1,j<0?-1:1)
      polygon([-106,-4,-65,-12,-28,-9,-9,-2,1,12,-18,4,-38,3,-64,6],'#51289d','#d99dff',1.7)
      polygon([-72,-10,-34,-8,-14,-3,1,12,-25,0,-55,-2],'#ffe5a2')
      polygon([-75,3,-58,-9,-34,-6,-47,4],'#9951f1','#eedbff',1)
      ray(-65,-2,Math.PI,76,3,'#f6bbff')
      ctx.restore()
      glow(x,y,14,'#a057ff')
      star(x,y,11,'#ffeda2')
      ctx.beginPath()
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i]
        ctx.lineTo(x,y+Math.sin(i*7.3+t*35+j)*Math.sin(i*1.7)*12)
      }
      stroke('#ecaaff',1.35)
    }
    // A gold-rimmed jackal eye at the point where the claw opens.
    ctx.translate(cw*1.02,-4)
    glow(0,0,41,'#893ff6')
    const size=heavy?1.22:1
    ctx.scale(size,size)
    polygon([-40,-6,-17,-5,0,-18,22,-4,38,-7,19,6,0,14,-19,4],'#29105e','#ffd788',2)
    diamond(0,-2,12,'#b966ff');diamond(0,-2,7,'#fff7c8')
    for(const s of [-1,1])ray(s*14,3,s>0?1.15:1.99,20,3,'#ffcf74')
    if(heavy)for(let i=0;i<22;i++){
      const p=(i*.618)%1
      const x=front*len*p,y=35-86*Math.sin(t*Math.PI)*((i*7)%13)/13
      diamond(x,y,3+i%4,i%3?'#e8b6ff':'#ffec8a')
    }
  }
  return {fieldClip,domain,reflection,casting,windBlade,dendroCore,bountifulCore,bountifulBurst,blessing,seed,claw}
})()
