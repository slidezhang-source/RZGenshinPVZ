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
  // Tall 12-vertex isometric hexagonal prism column inscribed cleanly inside the 3x3 ellipse.
  function prismVerts(open=1){
    const rx=cw*1.5,ry=ch*1.5
    const hx=rx*.85,hy=ry*.55
    const yBot=46,height=92*open
    const yTop=yBot-height
    const verts=[]
    for(let i=0;i<hexCount;i++)verts.push(hexPt(i,hx,hy,yBot))
    for(let i=0;i<hexCount;i++)verts.push(hexPt(i,hx,hy,yTop))
    return verts
  }
  function strokeEdge(a,b,color,width){
    ctx.beginPath()
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])
    stroke(color,width)
  }
  function polyPath(pts){
    ctx.beginPath()
    ctx.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
    ctx.closePath()
  }
  // Delicate faceted crystal vertex node marking each corner of the hexagonal column.
  function vertexGem(x,y,w,h,alpha=.85){
    if(alpha<=.02)return
    ctx.save()
    ctx.globalAlpha*=alpha
    polygon([x,y-h,x+w,y,x,y+h,x-w,y],'rgba(210,255,244,.65)','#ffffff',.9)
    polygon([x,y-h,x-w,y,x,y],'rgba(255,255,255,.72)')
    polygon([x,y+h,x+w,y,x,y],'rgba(20,164,142,.48)')
    ctx.restore()
  }
  // Luminous floating 3D Chisel-Light Mirror (琢光镜) with extruded crystal glass thickness.
  function chiselMirror(x,y,w,h,rot=0,phase=0){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    polygon([2.2,-h+2.6,w+2.2,2.6,2.2,h+2.6,-w+2.2,2.6],'rgba(12,118,108,.48)','rgba(130,255,228,.72)',.9)
    const face=ctx.createLinearGradient(-w,-h,w,h)
    face.addColorStop(0,'rgba(248,255,252,.92)')
    face.addColorStop(.35,'rgba(198,255,152,.78)')
    face.addColorStop(.72,'rgba(56,236,178,.68)')
    face.addColorStop(1,'rgba(16,144,128,.72)')
    polygon([0,-h,w,0,0,h,-w,0],face,'#f4fffb',1.2)
    ctx.beginPath()
    ctx.moveTo(0,-h*.86);ctx.lineTo(0,h*.86)
    ctx.moveTo(0,-h*.28);ctx.lineTo(-w*.64,h*.04)
    ctx.moveTo(0,-h*.28);ctx.lineTo(w*.64,h*.04)
    stroke('rgba(255,255,255,.88)',.95)
    const s=(phase*.42%1+1)%1
    const gy=-h*.66+h*1.32*s
    const half=(1-Math.abs(gy)/h)*w
    if(half>w*.22){
      polygon([-half*.8,gy-h*.07,half*.55,gy-h*.20,half*.8,gy-h*.03,-half*.55,gy+h*.09],'rgba(255,255,255,.52)')
    }
    star(0,-h*.80,Math.max(2,w*.32),'#ffffff')
    ctx.restore()
  }
  function floorEmblem(rx,ry,yOff,alpha=1){
    ctx.save()
    ctx.globalAlpha*=alpha
    for(let i=0;i<hexCount;i++){
      const a=tau*i/hexCount
      const aPrev=a-tau/12,aNext=a+tau/12
      const ox=rx*.82*Math.cos(a),oy=ry*.82*Math.sin(a)+yOff
      const lx=rx*.32*Math.cos(aPrev),ly=ry*.32*Math.sin(aPrev)+yOff
      const rxp=rx*.32*Math.cos(aNext),ryp=ry*.32*Math.sin(aNext)+yOff
      const petal=ctx.createLinearGradient(0,yOff,ox,oy)
      petal.addColorStop(0,'rgba(244,255,220,.56)')
      petal.addColorStop(.52,'rgba(124,255,182,.26)')
      petal.addColorStop(1,'rgba(72,240,204,.06)')
      polygon([0,yOff,lx,ly,ox,oy,rxp,ryp],petal,'rgba(224,255,212,.48)',.85)
    }
    polygon(hexPoly(rx*.32,ry*.32,yOff),'rgba(218,255,224,.18)','rgba(240,255,196,.68)',1.05)
    ctx.restore()
  }
  function fieldClip(x,y){
    ctx.beginPath()
    ctx.rect(left-x,topY-y,cw*stage.cols,ch*stage.rows)
    ctx.clip()
  }
  // Crystal-clear tall 3D hexagonal prism column domain (6 bottom + 6 top vertices).
  function domain(t){
    const open=ease(clamp(t/.16))
    const V=prismVerts(open)
    const B=V.slice(0,6),T=V.slice(6,12)
    const floorPts=B.flat(),topPts=T.flat()
    const rx=cw*1.5,ry=ch*1.5,hx=rx*.85,hy=ry*.55,yBot=46

    // 1. Ultra-sheer crystal hexagonal floor + inlaid star circuit + clipped glass sheen
    polygon(floorPts,'rgba(10,82,78,.16)','rgba(148,255,224,.42)',1.1)
    ctx.save()
    polyPath(floorPts);ctx.clip()
    const floorSweep=ctx.createLinearGradient(-hx,yBot-hy,hx,yBot+hy)
    const p=(t*.82)%1
    const band=(v,w)=>Math.max(0,1-Math.abs(v-p)/w)
    floorSweep.addColorStop(0,'rgba(216,255,248,'+(.04+.10*band(0,.35)).toFixed(3)+')')
    floorSweep.addColorStop(.5,'rgba(240,255,252,'+(.04+.14*band(.5,.24)).toFixed(3)+')')
    floorSweep.addColorStop(1,'rgba(130,248,255,'+(.04+.10*band(1,.35)).toFixed(3)+')')
    polygon(floorPts,floorSweep)
    ctx.restore()
    polygon(hexPoly(hx*.78,hy*.78,yBot),'transparent','rgba(196,255,238,.36)',.85)
    floorEmblem(hx*.78,hy*.78,yBot,.72)

    // 2. Back 3 translucent refractive crystal glass walls (i = 3, 4, 5)
    for(const i of [3,4,5]){
      const j=(i+1)%hexCount
      const quad=[B[i][0],B[i][1],B[j][0],B[j][1],T[j][0],T[j][1],T[i][0],T[i][1]]
      const g=ctx.createLinearGradient(0,T[i][1],0,B[i][1])
      g.addColorStop(0,'rgba(176,255,240,.22)')
      g.addColorStop(.48,'rgba(24,162,148,.13)')
      g.addColorStop(1,'rgba(10,86,82,.12)')
      polygon(quad,g)
      // Drifting diagonal glass reflection strip strictly interpolated inside each back pane
      const u0=(t*.7+i*.29)%.78,u1=Math.min(1,u0+.18)
      const lerp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]
      const a0=lerp(T[i],T[j],u0),a1=lerp(T[i],T[j],u1)
      const b1=lerp(B[i],B[j],Math.min(1,u1+.04)),b0=lerp(B[i],B[j],Math.min(1,u0+.04))
      const gSheen=ctx.createLinearGradient(a0[0],a0[1],b1[0],b1[1])
      gSheen.addColorStop(0,'rgba(255,255,255,0)')
      gSheen.addColorStop(.5,'rgba(232,255,252,.18)')
      gSheen.addColorStop(1,'rgba(255,255,255,0)')
      polygon([a0[0],a0[1],a1[0],a1[1],b1[0],b1[1],b0[0],b0[1]],gSheen)
    }

    // 3. Front 3 whisper-sheer prism glass walls (i = 0, 1, 2 — enemies & HP stay crisp!)
    for(const i of [0,1,2]){
      const j=(i+1)%hexCount
      const quad=[B[i][0],B[i][1],B[j][0],B[j][1],T[j][0],T[j][1],T[i][0],T[i][1]]
      const g=ctx.createLinearGradient(0,T[i][1],0,B[i][1])
      g.addColorStop(0,'rgba(186,255,246,.08)')
      g.addColorStop(.5,'rgba(120,248,224,.03)')
      g.addColorStop(1,'rgba(150,255,232,.07)')
      polygon(quad,g)
    }

    // 4. Razor-sharp hexagonal prism wireframe edges (bottom, vertical pillars, top)
    // Bottom hexagon
    polyPath(floorPts);stroke('rgba(72,248,204,.32)',3.6)
    polyPath(floorPts);stroke('#c8fff0',1.35)
    // Six strictly vertical crystal pillar edges
    for(let i=0;i<hexCount;i++){
      strokeEdge(B[i],T[i],'rgba(76,248,212,.30)',4.0)
      if(i===0||i===3){
        strokeEdge([B[i][0]+(i===0?1.4:-1.4),B[i][1]],[T[i][0]+(i===0?1.4:-1.4),T[i][1]],'rgba(120,252,255,.46)',1.0)
      }
      strokeEdge(B[i],T[i],'#ecfff9',1.4)
    }
    // Top hexagon cornice
    polyPath(topPts);stroke('rgba(110,255,224,.40)',4.2)
    polyPath(topPts);stroke('#f2fffb',1.65)

    // 5. Twelve crisp faceted vertex crystal nodes (6 bottom + 6 top corners)
    for(let i=0;i<hexCount;i++){
      const back=i>=3
      vertexGem(B[i][0],B[i][1],3.4,5.6,back?.72:.54)
      vertexGem(T[i][0],T[i][1],4.2,7.0,back?.92:.78)
    }

    // 6. Floating translucent 3D Chisel-Light Mirror triad hovering near upper crown
    for(let i=0;i<3;i++){
      const a=t*2.4+i*tau/3
      const mx=rx*.38*Math.cos(a)
      const my=-54+ry*.16*Math.sin(a)
      const depth=.78+.22*Math.sin(a)
      chiselMirror(mx,my,7.5*depth,12.5*depth,-.32+.28*Math.sin(a),t*4.2+i*1.9)
    }
  }
  // Curated pool of 18 cross-volume 3D triangles mixing bottom (0..5) & top (6..11) vertices.
  const TRI_POOL=[
    [0,8,10],[3,7,11],[1,9,11],[4,6,8],[2,6,10],[5,7,9],
    [0,4,8],[3,1,11],[6,2,10],[9,5,7],[0,9,5],[3,6,2],
    [1,7,10],[4,11,8],[2,8,11],[5,10,6],[0,7,4],[3,10,1]
  ]
  function pickTriangle(step,seed=0){
    const s=Math.abs(Math.round(seed*10))
    const idx=(s*7+step*5)%TRI_POOL.length
    return TRI_POOL[idx]
  }
  // Three-vertex triangular laser-glass cleavage plane cutting cleanly through the hexagonal column.
  function reflection(step,t,seed=0){
    const V=prismVerts(1)
    const [ia,ib,ic]=pickTriangle(step,seed)
    const A=V[ia],B=V[ib],C=V[ic]
    const G=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3]
    const inP=ease(clamp(t/.16))
    const fade=clamp((1-t)/.58)
    const triPts=[A[0],A[1],B[0],B[1],C[0],C[1]]
    const midBC=[(B[0]+C[0])*.5,(B[1]+C[1])*.5]

    ctx.save()
    ctx.globalAlpha*=fade

    // 1. Translucent refractive laser-glass triangular plane (△ABC)
    ctx.save()
    polyPath(triPts);ctx.clip()
    const glass=ctx.createLinearGradient(A[0],A[1],midBC[0],midBC[1])
    glass.addColorStop(0,'rgba(246,255,252,.56)')
    glass.addColorStop(.38,'rgba(116,255,214,.34)')
    glass.addColorStop(.78,'rgba(22,184,162,.28)')
    glass.addColorStop(1,'rgba(186,255,248,.44)')
    polygon(triPts,glass)
    // Faceted internal crystal refraction split across centroid G
    polygon([A[0],A[1],B[0],B[1],G[0],G[1]],'rgba(238,255,224,.24)')
    polygon([B[0],B[1],C[0],C[1],G[0],G[1]],'rgba(8,76,78,.22)')
    strokeEdge(A,G,'rgba(236,255,248,.48)',.85)
    strokeEdge(B,G,'rgba(236,255,248,.48)',.85)
    strokeEdge(C,G,'rgba(236,255,248,.48)',.85)
    // Clipped sweeping razor specular glare strip catching light across the glass plane
    const gp=clamp(t*1.45)
    const gx1=A[0]+(midBC[0]-A[0])*(gp-.18)
    const gy1=A[1]+(midBC[1]-A[1])*(gp-.18)
    const vx=C[0]-B[0],vy=C[1]-B[1]
    const glare=ctx.createLinearGradient(gx1-18,gy1-18,gx1+18,gy1+18)
    glare.addColorStop(0,'rgba(255,255,255,0)')
    glare.addColorStop(.5,'rgba(255,255,255,.58)')
    glare.addColorStop(1,'rgba(255,255,255,0)')
    polygon([gx1-vx*.7-12,gy1-vy*.7-12,gx1+vx*.7-12,gy1+vy*.7-12,gx1+vx*.7+12,gy1+vy*.7+12,gx1-vx*.7+12,gy1-vy*.7+12],glare)
    ctx.restore()

    // Subtle chromatic dispersion prism inset rim (aqua & lime-gold edges)
    const inset=(P,k)=>[P[0]+(G[0]-P[0])*k,P[1]+(G[1]-P[1])*k]
    const iA=inset(A,.045),iB=inset(B,.045),iC=inset(C,.045)
    polyPath([iA[0],iA[1],iB[0],iB[1],iC[0],iC[1]]);stroke('rgba(110,252,255,.54)',1.1)
    const jA=inset(A,.075),jB=inset(B,.075),jC=inset(C,.075)
    polyPath([jA[0],jA[1],jB[0],jB[1],jC[0],jC[1]]);stroke('rgba(232,255,138,.44)',.9)

    // 2. Razor-sharp perimeter laser beams (A -> B -> C -> A)
    for(const [p0,p1] of [[A,B],[B,C],[C,A]]){
      const ex=p0[0]+(p1[0]-p0[0])*inP
      const ey=p0[1]+(p1[1]-p0[1])*inP
      strokeEdge(p0,[ex,ey],'rgba(44,245,192,.42)',6.2)
      strokeEdge(p0,[ex,ey],'rgba(148,255,232,.88)',2.4)
      strokeEdge(p0,[ex,ey],'#ffffff',1.25)
    }

    // 3. Crisp prism anchor flashes locking onto the three selected column vertices
    for(const P of [A,B,C]){
      glow(P[0],P[1],16*fade,'#58ffd0')
      vertexGem(P[0],P[1],5.2,9.0,.95)
      const fr=15*fade,fw=fr*.13
      polygon([P[0],P[1]-fr,P[0]+fw,P[1]-fw,P[0]+fr,P[1],P[0]+fw,P[1]+fw,P[0],P[1]+fr,P[0]-fw,P[1]+fw,P[0]-fr,P[1],P[0]-fw,P[1]-fw],'#ffffff')
    }

    // 4. Three tiny razor glass slivers drifting outward as the cleavage plane dissolves
    for(let i=0;i<3;i++){
      const P=[A,B,C][i]
      const nx=P[0]-G[0],ny=P[1]-G[1],d=Math.hypot(nx,ny)||1
      const ox=(P[0]+G[0])*.5+(nx/d)*(10+22*t)
      const oy=(P[1]+G[1])*.5+(ny/d)*(10+22*t)
      const s=4.5*(1-t*.55)
      polygon([ox,oy-s*1.5,ox+s*.75,oy,ox,oy+s*1.5,ox-s*.75,oy],'rgba(196,255,240,.78)','#ffffff',.6)
    }
    ctx.restore()
  }
  function casting(u,clock){
    const t=clamp(1-(u.next-clock)/heroes.alhaitham.first)
    const p=ease(t)
    const rx=cw*1.5,ry=ch*1.5
    const hx=rx*(.34+.54*p),hy=ry*(.24+.32*p),yBot=46,hTop=94*(.28+.72*p)
    const B=[],T=[]
    for(let i=0;i<hexCount;i++){
      B.push(hexPt(i,hx,hy,yBot))
      T.push(hexPt(i,hx,hy,yBot-hTop))
    }
    ctx.save()
    ctx.translate(X(u.x),Y(u.row))
    fieldClip(X(u.x),Y(u.row))
    // Expanding perspective hexagon floor seal + inlaid star emblem
    polygon(B.flat(),'rgba(12,92,84,.20)','#a4ffe0',1.45)
    polygon(hexPoly(hx*.74,hy*.74,yBot),'transparent','rgba(224,255,232,.48)',.95)
    floorEmblem(hx*.74,hy*.74,yBot,.55+.35*t)
    // Ghosted preview of rising vertical edges & top hexagonal frame
    ctx.save()
    ctx.globalAlpha=.28+.44*t
    for(let i=0;i<hexCount;i++)strokeEdge(B[i],T[i],'rgba(168,255,232,.75)',1.05)
    polyPath(T.flat());stroke('rgba(208,255,244,.82)',1.15)
    ctx.restore()
    // Orbiting triad of translucent 3D Chisel-Light Mirrors
    for(let i=0;i<3;i++){
      const a=t*4.6+i*tau/3
      const mx=hx*.58*Math.cos(a),my=-18+hy*.42*Math.sin(a)
      const depth=.78+.26*Math.sin(a)
      ctx.save()
      ctx.globalAlpha=.58+.40*(Math.sin(a)*.5+.5)
      chiselMirror(mx,my,7.5*depth,13*depth,-.28+.28*Math.sin(a),clock*5+i*1.7)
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
