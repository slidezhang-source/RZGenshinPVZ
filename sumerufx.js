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
  function bountifulCore(x,y,remaining){
    const p=clamp(remaining/heroes.nilou.bountiful.duration)
    const r=16+2*Math.sin(p*14)+3*(1-p)
    glow(x,y,34,'#ffd649')
    oval(x,y,r,r,'#084b52')
    lotus(x,y,r,-p*.9)
    star(x,y,9,'#fffde0')
    arc(x,y,r+2,r+2,-Math.PI/2,tau*p,'#ffdf65',3)
  }
  function bountifulBurst(t){
    const r=ease(t)
    glow(0,18,65*(1-t),'#ffe15d')
    arc(0,20,61*r,30*r,0,tau,'#ffea72',5*(1-t))
    lotus(0,18,54*r,t*.75)
    burst(t,67,'#ffde62',10)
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
  // Basic-attack mark: emerald-gold four-point star seal (no 5s countdown ring).
  function mark(clock){
    ctx.save()
    ctx.translate(24,8)
    const s=1+.06*Math.sin(clock*4.2)
    ctx.scale(s,s)
    glow(0,0,16,'#9aff4d')
    oval(0,0,12,12,'#11382ceb')
    arc(0,0,12.5,12.5,0,tau,'#b8ff6b',1.8)
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2)
      leaf(5.5,0,.6,6.5,'#caff6e')
    }
    star(0,0,6,'#fffde0')
    ctx.restore()
  }
  // Crisp curved four-point star echoing the glowing lime-gold Nahida motif.
  function mayaStar(x,y,r,color='#dcff85',edge='#ffffff'){
    if(r<=0)return
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    const k=r*.24
    ctx.moveTo(0,-r)
    ctx.quadraticCurveTo(k,-k,r,0)
    ctx.quadraticCurveTo(k,k,0,r)
    ctx.quadraticCurveTo(-k,k,-r,0)
    ctx.quadraticCurveTo(-k,-k,0,-r)
    ctx.fillStyle=color;ctx.fill()
    stroke(edge,.9)
    ctx.restore()
  }
  // 2x supersampled offscreen sprite faithfully capturing Nahida's Shrine of Maya:
  // broad sunlit glass dome with starburst ribs & diamond cutouts, iridescent rainbow rim,
  // central curling-sepal lotus bud crest with 3 ascending beads, teardrop openwork medallions
  // inlaid with Akasha glowing green dot matrices, cross-trussed arches, calyx pillars,
  // and a fading perspective diamond-dot carpet (no solid dais or 3x3 ring).
  let mayaPalaceSprite=null
  function getMayaPalaceSprite(){
    if(mayaPalaceSprite)return mayaPalaceSprite
    const canvas=document.createElement('canvas')
    const scale=2,lw=216,lh=196
    canvas.width=lw*scale;canvas.height=lh*scale
    const c=canvas.getContext('2d')
    c.scale(scale,scale)
    c.translate(lw/2,162)

    const line=(x1,y1,x2,y2,col,w=1)=>{
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2)
      c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()
    }
    const diamondHole=(x,y,rw,rh,fill='#144234',edge='#e6ffd2')=>{
      c.beginPath()
      c.moveTo(x,y-rh);c.lineTo(x+rw,y);c.lineTo(x,y+rh);c.lineTo(x-rw,y);c.closePath()
      c.fillStyle=fill;c.fill()
      c.strokeStyle=edge;c.lineWidth=.95;c.stroke()
    }
    // Delicate pale-celadon outer ribbon stroke with crisp dark-jade edge for contrast.
    const rib=(draw,w=3.2,inner='#d8f7b8',edge='#1a5742')=>{
      draw();c.strokeStyle=edge;c.lineWidth=w+1.8;c.lineJoin='round';c.lineCap='round';c.stroke()
      draw();c.strokeStyle=inner;c.lineWidth=w;c.stroke()
      draw();c.strokeStyle='#f6ffe6aa';c.lineWidth=Math.max(.65,w*.32);c.stroke()
    }

    // Helper: organic botanical pillar with unfolding leaf-calyx capital
    const drawCalyxPillar=(px,topY,botY,s=1)=>{
      c.save()
      c.translate(px,0)
      // Slender tapering stem with glowing central leaf vein
      const pg=c.createLinearGradient(-4*s,0,4*s,0)
      pg.addColorStop(0,'#469e62')
      pg.addColorStop(.5,'#e2ffbd')
      pg.addColorStop(1,'#3b8c58')
      c.beginPath()
      c.moveTo(-3.4*s,botY);c.lineTo(-2.6*s,topY+11*s)
      c.lineTo(-7.5*s,topY+1*s);c.lineTo(7.5*s,topY+1*s)
      c.lineTo(2.6*s,topY+11*s);c.lineTo(3.4*s,botY);c.closePath()
      c.fillStyle=pg;c.fill()
      c.strokeStyle='#154836';c.lineWidth=1;c.stroke()
      // Unfolding flared leaf-calyx petals at capital
      for(const side of [-1,1]){
        c.beginPath()
        c.moveTo(0,topY+14*s)
        c.quadraticCurveTo(side*8*s,topY+7*s,side*10*s,topY)
        c.quadraticCurveTo(side*4*s,topY+2*s,0,topY+6*s)
        c.fillStyle='#bcf0a2';c.fill()
        c.strokeStyle='#1e5c45';c.lineWidth=.8;c.stroke()
      }
      // Glowing central leaf-bud vein along pillar axis
      line(0,botY-2,0,topY+6*s,'#f4ffda',1.1*s)
      c.beginPath()
      c.moveTo(0,topY+4*s);c.quadraticCurveTo(-2.4*s,topY+8.5*s,0,topY+13*s)
      c.quadraticCurveTo(2.4*s,topY+8.5*s,0,topY+4*s)
      c.fillStyle='#edffc8';c.fill()
      c.restore()
    }

    // Helper: lattice crisscross arch spanning between two pillars
    const drawLatticeArch=(x1,x2,springY,peakY,thick=6.2)=>{
      const mx=(x1+x2)/2,span=(x2-x1)/2
      const pt=(t,oy=0)=>{
        const x=mx+(t*2-1)*span
        const u=Math.abs(t*2-1)
        return [x,peakY+(springY-peakY)*u*u+oy]
      }
      // Subtle translucent dark-emerald arch cavity fill behind Nahida
      c.beginPath()
      c.moveTo(x1,0);c.lineTo(x1,springY)
      for(let i=0;i<=16;i++){const [x,y]=pt(i/16,thick*.5);c.lineTo(x,y)}
      c.lineTo(x2,0);c.closePath()
      const cav=c.createLinearGradient(0,peakY,0,0)
      cav.addColorStop(0,'#08241db8')
      cav.addColorStop(.55,'#0c332978')
      cav.addColorStop(1,'#0c332910')
      c.fillStyle=cav;c.fill()

      // Outer & inner arch band
      c.beginPath()
      for(let i=0;i<=16;i++){const [x,y]=pt(i/16,-thick*.5);i?c.lineTo(x,y):c.moveTo(x,y)}
      for(let i=16;i>=0;i--){const [x,y]=pt(i/16,thick*.5);c.lineTo(x,y)}
      c.closePath()
      c.fillStyle='#a8e89644';c.fill()
      c.strokeStyle='#154836';c.lineWidth=1.1;c.stroke()
      c.strokeStyle='#e8ffd2';c.lineWidth=.95;c.stroke()

      // Crisscross triangular lattice trusswork inside the arch band
      const segs=8
      c.strokeStyle='#e8ffd0cc';c.lineWidth=.85
      for(let i=0;i<segs;i++){
        const a=pt(i/segs,-thick*.45),b=pt((i+1)/segs,thick*.45)
        const d=pt(i/segs,thick*.45),e=pt((i+1)/segs,-thick*.45)
        line(a[0],a[1],b[0],b[1],'#e4ffd0cc',.85)
        line(d[0],d[1],e[0],e[1],'#9ce688cc',.85)
      }
    }

    // Helper: signature pointed-tail teardrop openwork medallion with glowing green dot matrix
    const drawTeardropMedallion=(cx,cy,s=1)=>{
      c.save()
      c.translate(cx,cy)
      c.scale(s,s)
      const outerPath=()=>{
        c.beginPath()
        c.moveTo(0,-19)
        c.bezierCurveTo(13,-12,15,4,4,13)
        c.quadraticCurveTo(1,16,0,22)
        c.quadraticCurveTo(-1,16,-4,13)
        c.bezierCurveTo(-15,4,-13,-12,0,-19)
        c.closePath()
      }
      // Subtle translucent celadon outer petal halo
      outerPath()
      const og=c.createLinearGradient(0,-19,0,22)
      og.addColorStop(0,'#efffd8')
      og.addColorStop(.5,'#a6e892')
      og.addColorStop(1,'#5eb874')
      c.fillStyle=og;c.fill()
      c.strokeStyle='#154836';c.lineWidth=1.6;c.stroke()
      c.strokeStyle='#f2ffdf';c.lineWidth=.8;c.stroke()

      // Recessed dark-emerald teardrop cavity
      const innerPath=()=>{
        c.beginPath()
        c.moveTo(0,-13)
        c.bezierCurveTo(7.6,-7.5,8.5,3,2,9.5)
        c.quadraticCurveTo(0,11.5,0,13.5)
        c.quadraticCurveTo(0,11.5,-2,9.5)
        c.bezierCurveTo(-8.5,3,-7.6,-7.5,0,-13)
        c.closePath()
      }
      innerPath()
      c.fillStyle='#08231c';c.fill()
      c.strokeStyle='#bceea0';c.lineWidth=.85;c.stroke()

      // Symmetric 3-column glowing lime-dot matrix inside the dark cavity (Akasha motif)
      const dots=[
        [0,-7.5,1.85],[0,-3,2.05],[0,1.8,2.1],[0,6.2,1.5],
        [-3.6,-3.8,1.15],[-3.6,0.5,1.25],[-3.6,4.5,.95],
        [3.6,-3.8,1.15],[3.6,0.5,1.25],[3.6,4.5,.95]
      ]
      for(const [dx,dy,r] of dots){
        c.beginPath();c.arc(dx,dy,r*1.65,0,tau)
        c.fillStyle='#9eff4d44';c.fill()
        c.beginPath();c.arc(dx,dy,r,0,tau)
        c.fillStyle=r>=1.8?'#e9ffaa':'#a6ff58';c.fill()
      }
      c.restore()
    }

    // 1. Broad hemispherical sunlit glass dome (with subtle iridescent rainbow rim)
    const domeR=92,domeBaseY=-56
    const domeArc=()=>{
      c.beginPath()
      c.moveTo(-domeR,domeBaseY+4)
      c.bezierCurveTo(-domeR*1.02,domeBaseY-58,-domeR*.55,domeBaseY-86,0,domeBaseY-88)
      c.bezierCurveTo(domeR*.55,domeBaseY-86,domeR*1.02,domeBaseY-58,domeR,domeBaseY+4)
      c.closePath()
    }
    domeArc()
    const glass=c.createRadialGradient(0,domeBaseY-72,6,0,domeBaseY-36,domeR*1.12)
    glass.addColorStop(0,'#fffff4f2')
    glass.addColorStop(.26,'#d8ffdfca')
    glass.addColorStop(.62,'#62c29992')
    glass.addColorStop(.88,'#1b6254aa')
    glass.addColorStop(1,'#0b2f28cc')
    c.fillStyle=glass;c.fill()

    // Clip interior for diagonal sunlit beams + delicate rainbow chromatic dispersion rim
    c.save()
    domeArc();c.clip()
    // Diagonal radiant white-mint sunbeams streaming down from zenith
    for(const [xTop,xBot,w,a] of [[-12,-66,22,.28],[0,-18,28,.36],[10,36,24,.28],[22,82,16,.2]]){
      const bg=c.createLinearGradient(0,domeBaseY-82,0,domeBaseY+2)
      bg.addColorStop(0,`rgba(255,255,238,${a})`)
      bg.addColorStop(1,'rgba(190,255,196,0)')
      c.beginPath()
      c.moveTo(xTop-w*.25,domeBaseY-86);c.lineTo(xTop+w*.25,domeBaseY-86)
      c.lineTo(xBot+w,domeBaseY+6);c.lineTo(xBot-w,domeBaseY+6);c.closePath()
      c.fillStyle=bg;c.fill()
    }
    // Delicate prismatic rainbow dispersion arc along the right upper dome glass curve
    const rainbow=[
      ['rgba(255,135,120,.34)',5.5],
      ['rgba(255,230,115,.30)',3.5],
      ['rgba(120,255,180,.26)',2.2],
      ['rgba(125,205,255,.32)',1.4]
    ]
    for(const [col,lw2] of rainbow){
      c.beginPath()
      c.moveTo(domeR*.28,domeBaseY-83)
      c.bezierCurveTo(domeR*.74,domeBaseY-72,domeR*.98,domeBaseY-42,domeR*.96,domeBaseY)
      c.strokeStyle=col;c.lineWidth=lw2;c.stroke()
    }
    // Subtle dark-teal upper flank contrast matching Image 1
    const leftShade=c.createLinearGradient(-domeR,domeBaseY-62,-domeR*.25,domeBaseY-20)
    leftShade.addColorStop(0,'#08292488');leftShade.addColorStop(1,'#08292400')
    c.fillStyle=leftShade;c.fillRect(-domeR,domeBaseY-90,domeR*.8,96)
    c.restore()

    // Outer glass dome silhouette stroke
    rib(domeArc,2.1,'#d4f5b6','#154a37')

    // 2. Signature radial starburst-chevron ribs from zenith with diamond cutouts (Image 1!)
    const apexY=domeBaseY-86
    // Jagged white-green starburst collar crowning the apex
    const starZig=()=>{
      c.beginPath()
      c.moveTo(-66,domeBaseY-48)
      c.lineTo(-42,domeBaseY-58)
      c.lineTo(-22,apexY+16)
      c.lineTo(-8,domeBaseY-54)
      c.lineTo(0,apexY+10)
      c.lineTo(8,domeBaseY-54)
      c.lineTo(22,apexY+16)
      c.lineTo(42,domeBaseY-58)
      c.lineTo(66,domeBaseY-48)
    }
    rib(starZig,2.6,'#e8ffd4','#19523d')

    // 4 sweeping main ribs curving down from the starburst collar with sleek diamond holes
    const ribEnds=[[-66,domeBaseY-2,2],[-28,domeBaseY-4,1],[28,domeBaseY-4,1],[66,domeBaseY-2,2]]
    for(const [ex,ey,kind] of ribEnds){
      const sx=ex*.34,sy=apexY+16
      const mx=(sx+ex)*.52+(ex<0?-8:8),my=(sy+ey)*.48
      rib(()=>{
        c.beginPath()
        c.moveTo(sx,sy)
        c.quadraticCurveTo(mx,my,ex,ey)
      },kind===1?3.1:2.4,'#cff2b0','#144836')
      // Signature elongated diamond cutout halfway along each main rib
      diamondHole(mx*.92+sx*.08,my*.9+sy*.1,kind===1?3.4:2.8,kind===1?6.2:5,'#154836','#edffda')
    }
    // Central bright white-green spine flaring into upper apex light
    rib(()=>{c.beginPath();c.moveTo(0,apexY+12);c.lineTo(0,domeBaseY-6)},2.6,'#f6ffe4','#1f6147')

    // 3. Interlaced double pointed-arch glass ribs along lower dome rim (bridging bays)
    for(const [ax,bx,peak] of [[-86,-22,domeBaseY-36],[-50,50,domeBaseY-46],[22,86,domeBaseY-36]]){
      rib(()=>{
        const m=(ax+bx)/2
        c.beginPath()
        c.moveTo(ax,domeBaseY+4)
        c.quadraticCurveTo(ax+(m-ax)*.35,peak+8,m,peak)
        c.quadraticCurveTo(bx-(bx-m)*.35,peak+8,bx,domeBaseY+4)
      },2.6,'#d9f7bc','#144836')
    }

    // 4. Three-bay cross-trussed openwork arcade & organic botanical leaf-calyx pillars (Image 2!)
    drawLatticeArch(-78,-34,-34,-58,5.8)
    drawLatticeArch(34,78,-34,-58,5.8)
    drawLatticeArch(-34,34,-30,-66,6.8)

    // 4 slender calyx pillars grounding the arcade
    drawCalyxPillar(-76,-34,-2,.88)
    drawCalyxPillar(-34,-36,-2,1.02)
    drawCalyxPillar(34,-36,-2,1.02)
    drawCalyxPillar(76,-34,-2,.88)

    // 5. Symmetric pointed-tail teardrop openwork medallions with green dot matrices
    drawTeardropMedallion(-76,-48,.68)
    drawTeardropMedallion(-34,-52,1.02)
    drawTeardropMedallion(34,-52,1.02)
    drawTeardropMedallion(76,-48,.68)

    // 6. Central hanging lotus-bud crest (hovering clearly above Nahida's hair inside the dome!)
    c.save()
    c.translate(0,-84)
    c.scale(.92,.92)
    // Soft white-lime glow cradling the focal bud
    const fg=c.createRadialGradient(0,2,2,0,2,26)
    fg.addColorStop(0,'#f6ffdbcc');fg.addColorStop(1,'#8eff6a00')
    c.fillStyle=fg;c.beginPath();c.arc(0,2,26,0,tau);c.fill()
    // Dark emerald hollow behind the 3 ascending beads
    c.beginPath()
    c.moveTo(0,-28);c.bezierCurveTo(10,-16,11,-2,0,8);c.bezierCurveTo(-11,-2,-10,-16,0,-28)
    c.fillStyle='#0a2c23d8';c.fill()
    c.strokeStyle='#d4f7b4';c.lineWidth=1;c.stroke()
    // Outer upward-curling pale-celadon sepal arms
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      c.beginPath()
      c.moveTo(0,17)
      c.bezierCurveTo(19,11,22,-10,12,-24)
      c.bezierCurveTo(16,-9,12,5,0,10)
      c.closePath()
      c.fillStyle='#dffac2';c.fill()
      c.strokeStyle='#154836';c.lineWidth=1.1;c.stroke()
      // Inner smaller petal hug
      c.beginPath()
      c.moveTo(0,13)
      c.bezierCurveTo(11,8,13,-4,7,-14)
      c.bezierCurveTo(8,-3,5,4,0,7)
      c.closePath()
      c.fillStyle='#b8ee98';c.fill()
      c.restore()
    }
    // Central luminous white-lime drop/lotus bud heart
    const bg=c.createLinearGradient(0,-8,0,14)
    bg.addColorStop(0,'#ffffff')
    bg.addColorStop(.55,'#e6ff9e')
    bg.addColorStop(1,'#9ef070')
    c.beginPath()
    c.moveTo(0,-8);c.quadraticCurveTo(8,2,0,14);c.quadraticCurveTo(-8,2,0,-8)
    c.fillStyle=bg;c.fill()
    c.strokeStyle='#347548';c.lineWidth=.9;c.stroke()
    // Pendant glowing drop pearl hanging just below the central crest
    c.beginPath();c.arc(0,17.5,2.5,0,tau);c.fillStyle='#f8ffe2';c.fill()
    // 3 ascending glowing emerald-lime beads vertically stacked above the lotus heart
    for(const [by,r] of [[-12,2.6],[-17.5,2.0],[-22,1.45]]){
      c.beginPath();c.arc(0,by,r*1.8,0,tau);c.fillStyle='#a8ff5648';c.fill()
      c.beginPath();c.arc(0,by,r,0,tau);c.fillStyle='#ecffb2';c.fill()
    }
    c.restore()

    // 7. Fading Akasha perspective diamond-dot ground carpet (Image 2 — NO solid dais or ring!)
    for(let row=0;row<4;row++){
      const ry=2+row*4.6
      const cols=9-row
      const stepX=13.5+row*2.4
      for(let i=0;i<cols;i++){
        const rx=(i-(cols-1)/2)*stepX
        const dist=Math.hypot(rx/76,(ry-6)/22)
        const alpha=Math.max(0,1-dist*dist)*.85
        if(alpha<=.08)continue
        const dr=(2.3+row*.3)*alpha
        c.beginPath()
        c.moveTo(rx,ry-dr*.62);c.lineTo(rx+dr,ry);c.lineTo(rx,ry+dr*.62);c.lineTo(rx-dr,ry);c.closePath()
        c.fillStyle=`rgba(218,255,156,${alpha.toFixed(2)})`;c.fill()
      }
    }
    // Two tiny luminous meadow sprouts flanking the ground carpet (Image 2!)
    for(const [sx,sy] of [[-24,6],[24,7]]){
      line(sx,sy+2,sx,sy-4,'#b8ff82',1.2)
      c.beginPath();c.arc(sx,sy-5,2.6,0,tau);c.fillStyle='#f4ffe0';c.fill()
      c.beginPath();c.arc(sx-3,sy-2,1.4,0,tau);c.fillStyle='#c4ff88';c.fill()
      c.beginPath();c.arc(sx+3,sy-2,1.4,0,tau);c.fillStyle='#c4ff88';c.fill()
    }

    mayaPalaceSprite=canvas
    return canvas
  }
  function activeShrine(g){
    return g.units.find(u=>u.kind==='nahida'&&u.hp>0&&u.shrineUntil>g.time+1e-8)
  }
  function shrineTiming(g,u){
    const clock=g.state==='running'?g.time:animationTime
    const open=g.state==='running'
      ?(u.shrineStart===0?1:ease((g.time-u.shrineStart)/.55))
      :ease((animationTime-(motionOf(u).entry??0))/.55)
    const remainingSec=Math.max(0,u.shrineUntil-g.time)
    const remaining=clamp(remainingSec/heroes.nahida.shrineDuration)
    const fade=clamp(remainingSec/.6)
    return {clock,open,remaining,remainingSec,fade}
  }
  // Ornamental Sumeru pale-celadon filigree corner bracket for the global field perimeter.
  function drawCornerBracket(x,y,sx,sy,clock){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(sx,sy)
    ctx.beginPath()
    ctx.moveTo(0,38);ctx.lineTo(0,11);ctx.quadraticCurveTo(0,0,11,0);ctx.lineTo(38,0)
    stroke('#0f4434b0',4.2);stroke('#dcf7bbe8',1.6)
    ctx.beginPath()
    ctx.moveTo(5,27);ctx.lineTo(5,12);ctx.quadraticCurveTo(5,5,12,5);ctx.lineTo(27,5)
    stroke('#a6ff688c',1.1)
    glow(9,9,13,'#a8ff56')
    mayaStar(9,9,6.2+1.2*Math.sin(clock*3.2),'#e6ff9e','#ffffff')
    ctx.restore()
  }
  // Global field countdown banner centered just above the top edge of the 5x9 board.
  function drawShrineBanner(remaining,remainingSec,clock,open,fade){
    const bx=left,by=topY,bw=cw*stage.cols
    const cx=bx+bw/2,cy=by-23
    const w=304,h=29
    ctx.save()
    ctx.translate(cx,cy)
    ctx.globalAlpha*=fade*open
    const bg=ctx.createLinearGradient(0,-h/2,0,h/2)
    bg.addColorStop(0,'#0b352beb')
    bg.addColorStop(.5,'#114d3fe8')
    bg.addColorStop(1,'#082921ee')
    ctx.beginPath()
    ctx.moveTo(-w/2+11,-h/2);ctx.lineTo(w/2-11,-h/2);ctx.lineTo(w/2,0)
    ctx.lineTo(w/2-11,h/2);ctx.lineTo(-w/2+11,h/2);ctx.lineTo(-w/2,0);ctx.closePath()
    ctx.fillStyle=bg;ctx.fill()
    stroke('#144a38',2.8);stroke('#dcf7b8',1.35)
    for(const s of [-1,1]){
      glow(s*(w/2-14),0,10,'#a8ff56')
      mayaStar(s*(w/2-14),0,6+.8*Math.sin(clock*3.8),'#e2ff9c','#ffffff')
    }
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='600 13.5px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.fillStyle='#f4ffe0'
    ctx.fillText('摩耶之殿 · 全场反应 +20%',-22,-2)
    ctx.font='700 13.5px ui-monospace,SFMono-Regular,Menlo,monospace'
    ctx.fillStyle='#e6ff8a'
    ctx.fillText(remainingSec.toFixed(1)+'s',w/2-49,-2)
    // Integrated slim 20s global progress bar along the bottom edge
    const barW=w-48,barX=-barW/2,barY=h/2-6
    ctx.fillStyle='#062018cc'
    ctx.fillRect(barX,barY,barW,3.2)
    const fillG=ctx.createLinearGradient(barX,0,barX+barW,0)
    fillG.addColorStop(0,'#6ef5a4');fillG.addColorStop(.55,'#cbff7d');fillG.addColorStop(1,'#f8ffb8')
    ctx.fillStyle=fillG
    ctx.fillRect(barX,barY,barW*remaining,3.2)
    ctx.restore()
  }
  function shrineBehind(g){
    const u=activeShrine(g)
    if(!u)return
    const {clock,open,remaining,remainingSec,fade}=shrineTiming(g,u)
    const x=X(u.x),y=Y(u.row)
    const bx=left,by=topY,bw=cw*stage.cols,bh=ch*stage.rows

    // 1. Delicate global field perimeter + Sumeru celadon filigree corner brackets.
    ctx.save()
    ctx.globalAlpha*=fade*open
    ctx.strokeStyle='#88ff9c38';ctx.lineWidth=4
    ctx.strokeRect(bx+2,by+2,bw-4,bh-4)
    ctx.strokeStyle='#e4ffbd8c';ctx.lineWidth=1.1
    ctx.strokeRect(bx+2,by+2,bw-4,bh-4)
    drawCornerBracket(bx+1,by+1,1,1,clock)
    drawCornerBracket(bx+bw-1,by+1,-1,1,clock)
    drawCornerBracket(bx+1,by+bh-1,1,-1,clock)
    drawCornerBracket(bx+bw-1,by+bh-1,-1,-1,clock)
    ctx.restore()

    // 2. Global countdown banner above the board (no 3x3 ring around Nahida).
    drawShrineBanner(remaining,remainingSec,clock,open,fade)

    // 3. Miniature Sanctuary of Maya behind Nahida.
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha*=fade
    const s=ease(open)
    if(s>0){
      // Soft luminous mint zenith bloom behind the glass dome
      glow(0,-72*s,68*s,'#b8ffce')
      glow(0,-20*s,52*s,'#52e894')

      const sprite=getMayaPalaceSprite()
      const drawW=216*s,drawH=196*s
      ctx.drawImage(sprite,-drawW/2,38-162*s,drawW,drawH)

      // Live breathing diagonal white-mint volumetric light beam through the central arch
      const lp=.68+.32*Math.sin(clock*2.4)
      const beam=ctx.createLinearGradient(0,-84*s,0,34*s)
      beam.addColorStop(0,'#f8ffe8'+Math.round(62*lp).toString(16).padStart(2,'0'))
      beam.addColorStop(.6,'#c8ffad'+Math.round(28*lp).toString(16).padStart(2,'0'))
      beam.addColorStop(1,'#8aff7a00')
      ctx.beginPath()
      ctx.moveTo(-16*s,-80*s);ctx.lineTo(14*s,-80*s)
      ctx.lineTo(28*s,34*s);ctx.lineTo(-34*s,34*s);ctx.closePath()
      ctx.fillStyle=beam;ctx.fill()

      // Live soft pulsing glow on the central lotus crest & zenith starburst apex
      const pulse=1+.16*Math.sin(clock*3.6)
      glow(0,-106*s,22*s*pulse,'#eaffcc')
      mayaStar(0,-106*s,8.5*s*pulse,'#f2ffbe','#ffffff')
      for(const sx of [-34,34]){
        glow(sx*s,-14*s,8*s,'#a8ff56')
      }
    }
    ctx.restore()
  }
  function shrineFront(g){
    const u=activeShrine(g)
    if(!u)return
    const {clock,open,fade}=shrineTiming(g,u)
    const x=X(u.x),y=Y(u.row)
    const bx=left,by=topY,bw=cw*stage.cols,bh=ch*stage.rows
    ctx.save()
    ctx.globalAlpha*=fade
    // 1. Field-wide drifting fluorescent lime-green four-point stars echoing the GIF.
    for(let i=0;i<14;i++){
      const p=(clock*.22+i*.173)%1
      const px=bx+((i*.618034)%1)*bw
      const py=by+bh-p*bh
      const alpha=Math.sin(p*Math.PI)*.78
      if(alpha<=.06)continue
      ctx.save()
      ctx.globalAlpha*=alpha*open
      if(i%2===0){
        glow(px,py,10,'#a8ff56')
        mayaStar(px,py,5.2*alpha+1.6,'#dcff8c','#ffffff')
      }else{
        diamond(px,py,2.6*alpha+.8,'#d4ff9c')
      }
      ctx.restore()
    }
    // 2. Local rising lime-green four-point motes gently drifting inside the dome (no closed rim ring).
    ctx.save()
    ctx.translate(x,y)
    const s=ease(open)
    if(s>0){
      for(let i=0;i<7;i++){
        const p=(clock*.34+i*.19)%1
        const ang=i*2.2+clock*.2
        const px=Math.cos(ang)*52*s
        const py=Math.sin(ang)*10*s+22-p*88*s
        const a=Math.sin(p*Math.PI)
        if(a<=.06)continue
        ctx.save()
        ctx.globalAlpha*=a
        glow(px,py,9,'#a8ff56')
        mayaStar(px,py,4.4*a+1.1,'#e6ff9e','#ffffff')
        ctx.restore()
      }
    }
    // Brief one-shot emerald-white shimmer expanding outward upon combat deployment.
    if(g.state==='running'&&u.shrineStart>0){
      const age=g.time-u.shrineStart
      if(age>=0&&age<.75){
        const r=ease(age/.75)
        ctx.save()
        ctx.globalAlpha*=1-r
        arc(0,0,cw*(.7+4.2*r),ch*(.7+3.2*r),0,tau,'#c2ff88',4*(1-r))
        arc(0,0,cw*(.7+3.6*r),ch*(.7+2.8*r),0,tau,'#f6ffe4',2*(1-r))
        ctx.restore()
      }
    }
    ctx.restore()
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
  return {fieldClip,domain,reflection,casting,windBlade,bountifulCore,bountifulBurst,blessing,seed,mark,shrineBehind,shrineFront,claw}
})()
