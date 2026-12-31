'use strict'

// Geometry is in board pixels. All phase changes use the simulation clock.
const SumeruFX=(()=>{
  const hexCount=6
  function hexPt(i,rx,ry,yOff=0){
    const a=tau*i/hexCount
    return [rx*Math.cos(a),ry*Math.sin(a)+yOff]
  }
  function hexPoly(rx,ry,yOff=0){
    const pts=[]
    for(let i=0;i<hexCount;i++){
      const [px,py]=hexPt(i,rx,ry,yOff)
      pts.push(px,py)
    }
    return pts
  }
  // Towering faceted obsidian-emerald standing diamond monolith echoed from Alhaitham's splash art.
  function diamondMonolith(x,y,w,h,phase=0,alpha=1){
    if(alpha<=.02)return
    ctx.save()
    ctx.globalAlpha*=alpha
    const body=ctx.createLinearGradient(x-w,y-h,x+w,y+h)
    body.addColorStop(0,'#0e5c52')
    body.addColorStop(.45,'#072f34')
    body.addColorStop(1,'#041a1f')
    polygon([x,y-h,x+w,y,x,y+h,x-w,y],body,'#8effd2',1.25)
    // 3D beveled facet split: lit upper-left plane vs shadowed lower-right plane
    polygon([x,y-h,x-w,y,x,y+h*.18],'rgba(148,255,214,.28)')
    polygon([x,y-h,x+w,y,x,y+h*.18],'rgba(3,22,26,.46)')
    polygon([x-w,y,x,y+h*.18,x,y+h],'rgba(26,164,132,.22)')
    polygon([x+w,y,x,y+h*.18,x,y+h],'rgba(2,18,22,.42)')
    // Internal geometric leaf-vein ribs
    ctx.beginPath()
    ctx.moveTo(x,y-h*.86);ctx.lineTo(x,y+h*.86)
    ctx.moveTo(x,y-h*.38);ctx.lineTo(x-w*.58,y-h*.04)
    ctx.moveTo(x,y-h*.38);ctx.lineTo(x+w*.58,y-h*.04)
    ctx.moveTo(x,y+h*.06);ctx.lineTo(x-w*.62,y+h*.34)
    ctx.moveTo(x,y+h*.06);ctx.lineTo(x+w*.62,y+h*.34)
    stroke('rgba(156,255,218,.58)',.95)
    // Starry specular glints inside the dark glass
    const g=(Math.sin(phase)*.5+.5)*.65+.25
    diamond(x-w*.26,y-h*.22,1.6,`rgba(232,255,244,${g.toFixed(2)})`)
    diamond(x+w*.22,y+h*.28,1.3,`rgba(196,255,156,${(g*.85).toFixed(2)})`)
    ctx.restore()
  }
  // Luminous floating 3D Chisel-Light Mirror (琢光镜) with extruded thickness slab & leaf-vein core.
  function chiselMirror(x,y,w,h,rot=0,phase=0){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    // Extruded back slab for crisp 3D crystal thickness
    polygon([2.6,-h+3.0,w+2.6,3.0,2.6,h+3.0,-w+2.6,3.0],'rgba(6,68,58,.86)','rgba(82,245,192,.78)',1.0)
    // Side bevel bridge edges
    polygon([w,0,w+2.6,3.0,2.6,h+3.0,0,h],'rgba(10,96,82,.72)')
    // Bright tilted front mirror face
    const face=ctx.createLinearGradient(-w,-h,w,h)
    face.addColorStop(0,'#f6fff0')
    face.addColorStop(.32,'#c8ff78')
    face.addColorStop(.68,'#30e69a')
    face.addColorStop(1,'#0c7c66')
    polygon([0,-h,w,0,0,h,-w,0],face,'#f4fff8',1.35)
    // Internal white leaf-vein geometry
    ctx.beginPath()
    ctx.moveTo(0,-h*.88);ctx.lineTo(0,h*.88)
    ctx.moveTo(0,-h*.32);ctx.lineTo(-w*.68,h*.04)
    ctx.moveTo(0,-h*.32);ctx.lineTo(w*.68,h*.04)
    ctx.moveTo(0,h*.14);ctx.lineTo(-w*.54,h*.42)
    ctx.moveTo(0,h*.14);ctx.lineTo(w*.54,h*.42)
    stroke('rgba(255,255,248,.88)',1.1)
    // Sweeping specular glint band driven deterministically by phase
    const s=(phase*.42%1+1)%1
    const gy=-h*.68+h*1.36*s
    const half=(1-Math.abs(gy)/h)*w
    if(half>w*.22){
      polygon([-half*.8,gy-h*.08,half*.55,gy-h*.22,half*.8,gy-h*.04,-half*.55,gy+h*.10],'rgba(255,255,255,.48)')
    }
    star(0,-h*.82,Math.max(2.2,w*.34),'#ffffff')
    ctx.restore()
  }
  function floorEmblem(rx,ry,yOff,alpha=1){
    ctx.save()
    ctx.globalAlpha*=alpha
    // Glowing 6-point emerald-gold lotus/star circuit inlaid flat on the hexagonal floor
    for(let i=0;i<hexCount;i++){
      const a=tau*i/hexCount
      const aPrev=a-tau/12,aNext=a+tau/12
      const ox=rx*.82*Math.cos(a),oy=ry*.82*Math.sin(a)+yOff
      const lx=rx*.34*Math.cos(aPrev),ly=ry*.34*Math.sin(aPrev)+yOff
      const rxp=rx*.34*Math.cos(aNext),ryp=ry*.34*Math.sin(aNext)+yOff
      const petal=ctx.createLinearGradient(0,yOff,ox,oy)
      petal.addColorStop(0,'rgba(244,255,196,.72)')
      petal.addColorStop(.52,'rgba(124,255,148,.42)')
      petal.addColorStop(1,'rgba(52,232,172,.12)')
      polygon([0,yOff,lx,ly,ox,oy,rxp,ryp],petal,'rgba(255,232,130,.64)',1.0)
    }
    // Inner luminous hexagon hub
    polygon(hexPoly(rx*.34,ry*.34,yOff),'rgba(218,255,186,.30)','rgba(255,236,142,.82)',1.2)
    ctx.restore()
  }
  function fieldClip(x,y){
    ctx.beginPath()
    ctx.rect(left-x,topY-y,cw*stage.cols,ch*stage.rows)
    ctx.clip()
  }
  // 3D Hexagonal Prism Mirror Domain inscribed inside the 3x3 ellipse (rx=1.5*cw, ry=1.5*ch).
  function domain(t){
    const rx=cw*1.5,ry=ch*1.5
    const open=ease(clamp(t/.18))
    const yFloor=16,fx=rx*.90,fy=ry*.74
    const yTop=16-42*open,tx=rx*.84,ty=ry*.66
    const floorPts=hexPoly(fx,fy,yFloor)
    const topPts=hexPoly(tx,ty,yTop)

    // 1. Hexagonal floor glass + recessed inner hexagon + inlaid emerald-gold star emblem
    polygon(floorPts,'rgba(6,44,46,.30)','#86ffd4',1.8)
    // Clipped diagonal glass reflection sweep across the hexagonal floor
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(floorPts[0],floorPts[1])
    for(let i=2;i<12;i+=2)ctx.lineTo(floorPts[i],floorPts[i+1])
    ctx.closePath();ctx.clip()
    const sweep=ctx.createLinearGradient(-fx*.9,yFloor-fy*.8,fx*.9,yFloor+fy*.8)
    const p=(t*.85)%1
    const band=(v,w)=>Math.max(0,1-Math.abs(v-p)/w)
    sweep.addColorStop(0,'rgba(216,255,244,'+(.04+.10*band(0,.35)).toFixed(3)+')')
    sweep.addColorStop(.5,'rgba(232,255,212,'+(.04+.14*band(.5,.24)).toFixed(3)+')')
    sweep.addColorStop(1,'rgba(128,248,255,'+(.04+.10*band(1,.35)).toFixed(3)+')')
    polygon(floorPts,sweep)
    ctx.restore()
    polygon(hexPoly(fx*.76,fy*.76,yFloor),'transparent','rgba(182,255,224,.48)',1.05)
    floorEmblem(fx*.76,fy*.76,yFloor,.88)

    // 2. Back translucent prism wall panes (i = 3, 4, 5 — deeper obsidian-jade for 3D depth)
    for(const i of [3,4,5]){
      const j=(i+1)%hexCount
      const [bx0,by0]=hexPt(i,fx,fy,yFloor),[bx1,by1]=hexPt(j,fx,fy,yFloor)
      const [tx0,ty0]=hexPt(i,tx,ty,yTop),[tx1,ty1]=hexPt(j,tx,ty,yTop)
      polygon([bx0,by0,bx1,by1,tx1,ty1,tx0,ty0],'rgba(10,72,68,.24)','rgba(148,255,220,.38)',.9)
    }

    // 3. Standing 3D obsidian-emerald diamond monoliths at back/side hexagonal vertices
    const monolithSpecs=[
      [4,15,28,.86],
      [5,15,28,.86],
      [3,14,29,.78],
      [0,14,29,.78]
    ]
    for(const [i,w,h,a] of monolithSpecs){
      const [px,py]=hexPt(i,fx*.94,fy*.94,yFloor)
      diamondMonolith(px,py-h*.56*open,w,h*open,t*4.2+i,a)
    }

    // Stepped 45-degree circuit stems rising beside left & right side vertices (splash art motif)
    for(const side of [-1,1]){
      const bx=side*fx*.96,by=yFloor-2
      ctx.beginPath()
      ctx.moveTo(bx,by)
      ctx.lineTo(bx,by-22*open)
      ctx.lineTo(bx-side*8,by-30*open)
      ctx.lineTo(bx-side*8,by-48*open)
      stroke('rgba(156,255,218,.56)',1.25)
      diamond(bx-side*8,by-50*open,3.2,'#d4ff9c')
    }

    // 4. Vertical corner light pillars & crystal rib edges at all 6 corners
    for(let i=0;i<hexCount;i++){
      const [bx,by]=hexPt(i,fx,fy,yFloor)
      const [tx0,ty0]=hexPt(i,tx,ty,yTop)
      const pGrad=ctx.createLinearGradient(bx,by,tx0,ty0-16*open)
      pGrad.addColorStop(0,'rgba(116,255,212,.72)')
      pGrad.addColorStop(.55,'rgba(164,255,232,.28)')
      pGrad.addColorStop(1,'rgba(164,255,232,0)')
      polygon([bx-2.8,by,bx+2.8,by,tx0+1.2,ty0-14*open,tx0-1.2,ty0-14*open],pGrad)
      ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(tx0,ty0)
      stroke('rgba(198,255,238,.52)',1.05)
    }

    // 5. Ultra-sheer front prism wall panes (i = 0, 1, 2 — keep enemies & HP bars crystal clear)
    for(const i of [0,1,2]){
      const j=(i+1)%hexCount
      const [bx0,by0]=hexPt(i,fx,fy,yFloor),[bx1,by1]=hexPt(j,fx,fy,yFloor)
      const [tx0,ty0]=hexPt(i,tx,ty,yTop),[tx1,ty1]=hexPt(j,tx,ty,yTop)
      polygon([bx0,by0,bx1,by1,tx1,ty1,tx0,ty0],'rgba(130,255,224,.07)','rgba(182,255,232,.28)',.8)
    }

    // Sleeker front standing diamond mirrors (low opacity so enemy HP bars stay crisp)
    for(const i of [1,2]){
      const [px,py]=hexPt(i,fx*.94,fy*.94,yFloor)
      diamondMonolith(px,py-10*open,9,15*open,t*4.2+i,.46)
    }

    // 6. Elevated upper hexagon cornice rim closing the 3D crystal cage
    polygon(topPts,'transparent','rgba(208,255,242,.72)',1.45)

    // 7. Orbiting triad of 3D Chisel-Light Mirrors (琢光镜) hovering near the upper crown
    for(let i=0;i<3;i++){
      const a=t*2.4+i*tau/3
      const mx=rx*.42*Math.cos(a)
      const my=-30+ry*.24*Math.sin(a)
      const depth=.82+.22*Math.sin(a)
      glow(mx,my,16*depth,'#38eb9e')
      chiselMirror(mx,my,8.5*depth,14.5*depth,-.35+.35*Math.sin(a),t*4.5+i*1.9)
    }
  }
  function reflection(step,t){
    // Six multi-bounce mirror-slicing cuts across opposing vertices of the 3D hexagonal prism.
    const paths=[[0,3,1,4],[1,4,2,5],[2,5,0,3],[0,4,1,5],[2,0,4,1],[3,1,5,2]]
    const offset=step>paths.length?1:0
    const rx=cw*1.5*.90,ry=ch*1.5*.72,midY=-6
    const path=paths[(step-1)%paths.length].map(i=>hexPt((i+offset)%hexCount,rx,ry,midY))
    for(let i=1;i<path.length;i++){
      const p=ease((t-(i-1)*.08)/.36)
      if(!p)continue
      const [x1,y1]=path[i-1],[x2,y2]=path[i]
      const ex=x1+(x2-x1)*p,ey=y1+(y2-y1)*p
      const vx=ex-x1,vy=ey-y1,d=Math.hypot(vx,vy)||1
      const nx=-vy/d,ny=vx/d
      const hw=(11-4.5*t)*Math.sin(clamp(p)*Math.PI*.85+.15)
      const mx=(x1+ex)*.5,my=(y1+ey)*.5

      // 1. Mirrored floor echo projected straight down onto the hexagonal floor
      ctx.beginPath()
      ctx.moveTo(x1,y1+22);ctx.lineTo(ex,ey+22)
      stroke('rgba(116,255,212,.26)',2.2*(1-t*.5))

      // 2. Split-polarity spatial mirror-slice plane (bright lime-white vs deep obsidian-jade!)
      polygon([x1,y1,mx+nx*hw,my+ny*hw,ex,ey],'rgba(224,255,200,.70)')
      polygon([x1,y1,ex,ey,mx-nx*hw,my-ny*hw],'rgba(4,38,42,.74)')

      // 3. Chromatic shifted mirror double-edge seams + blinding white razor cut line
      for(const [off,col,lw] of [
        [2.8,'rgba(112,255,240,.62)',1.35],
        [-2.8,'rgba(232,255,136,.52)',1.35]
      ]){
        ctx.beginPath()
        ctx.moveTo(x1+nx*off,y1+ny*off);ctx.lineTo(ex+nx*off,ey+ny*off)
        stroke(col,lw*(1-t*.35))
      }
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(ex,ey)
      stroke('#ffffff',1.8*(1-t*.3))

      // 4. Vertex Chisel-Mirror bounce flash + razor 4-point tip flare + flying mirror shards
      if(i===1||p>.05){
        glow(x1,y1,16*(1-t*.5),'#44f0a8')
        chiselMirror(x1,y1,6.5,11,Math.atan2(vy,vx)+Math.PI/2,t*7+i)
      }
      glow(ex,ey,18*(1-t*.4),'#6efad2')
      const fr=13*(1-t*.45)
      polygon([ex+fr,ey,ex+fr*.18,ey-fr*.18,ex,ey-fr,ex-fr*.18,ey-fr*.18,ex-fr,ey,ex-fr*.18,ey+fr*.18,ex,ey+fr,ex+fr*.18,ey+fr*.18],'#ffffff')
      for(const side of [-1,1]){
        const sx=mx+nx*(side*(10+20*t)),sy=my+ny*(side*(10+20*t))
        const ss=4.2*(1-t*.65)
        polygon([sx,sy-ss*1.4,sx+ss*.8,sy,sx,sy+ss*1.4,sx-ss*.8,sy],side>0?'#d4ff9c':'#58f5c4','#ffffff',.6)
      }
    }
  }
  function casting(u,clock){
    const t=clamp(1-(u.next-clock)/heroes.alhaitham.first)
    const p=ease(t)
    const fx=cw*(.32+.58*p),fy=ch*(.28+.48*p),yFloor=16
    ctx.save()
    ctx.translate(X(u.x),Y(u.row))
    fieldClip(X(u.x),Y(u.row))
    // Expanding perspective hexagon lock-in seal + inlaid star emblem
    polygon(hexPoly(fx,fy,yFloor),'rgba(10,72,68,.26)','#94ffd4',1.7)
    polygon(hexPoly(fx*.72,fy*.72,yFloor),'transparent','rgba(224,255,198,.58)',1.05)
    floorEmblem(fx*.72,fy*.72,yFloor,.65+.3*t)
    // Six rising corner light shafts signaling imminent 3D prism cage
    for(let i=0;i<hexCount;i++){
      const [px,py]=hexPt(i,fx,fy,yFloor)
      const sh=16+34*t
      const g=ctx.createLinearGradient(px,py,px,py-sh)
      g.addColorStop(0,'rgba(120,255,212,.68)')
      g.addColorStop(1,'rgba(120,255,212,0)')
      polygon([px-2.4,py,px+2.4,py,px+.9,py-sh,px-.9,py-sh],g)
    }
    // Orbiting triad of 3D Chisel-Light Mirrors in perspective
    for(let i=0;i<3;i++){
      const a=t*4.6+i*tau/3
      const mx=fx*.68*Math.cos(a),my=-18+fy*.52*Math.sin(a)
      const depth=.78+.28*Math.sin(a)
      ctx.save()
      ctx.globalAlpha=.62+.38*(Math.sin(a)*.5+.5)
      chiselMirror(mx,my,8*depth,14*depth,-.28+.3*Math.sin(a),clock*5+i*1.7)
      ctx.restore()
    }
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
