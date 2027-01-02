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
  // Towering faceted obsidian-emerald standing diamond monolith echoed from Alhaitham's splash art.
  function diamondMonolith(x,y,w,h,phase=0,alpha=1){
    if(alpha<=.02)return
    ctx.save()
    ctx.globalAlpha*=alpha
    const body=ctx.createLinearGradient(x-w,y-h,x+w,y+h)
    body.addColorStop(0,'#126d5f')
    body.addColorStop(.45,'#073439')
    body.addColorStop(1,'#041b20')
    polygon([x,y-h,x+w,y,x,y+h,x-w,y],body,'#9effd8',1.25)
    // 3D beveled facet split: lit upper-left plane vs shadowed lower-right plane
    polygon([x,y-h,x-w,y,x,y+h*.16],'rgba(176,255,228,.34)')
    polygon([x,y-h,x+w,y,x,y+h*.16],'rgba(3,22,26,.48)')
    polygon([x-w,y,x,y+h*.16,x,y+h],'rgba(36,192,154,.26)')
    polygon([x+w,y,x,y+h*.16,x,y+h],'rgba(2,18,22,.44)')
    // Internal white-mint geometric leaf-vein ribs
    ctx.beginPath()
    ctx.moveTo(x,y-h*.86);ctx.lineTo(x,y+h*.86)
    ctx.moveTo(x,y-h*.38);ctx.lineTo(x-w*.58,y-h*.04)
    ctx.moveTo(x,y-h*.38);ctx.lineTo(x+w*.58,y-h*.04)
    ctx.moveTo(x,y+h*.06);ctx.lineTo(x-w*.62,y+h*.34)
    ctx.moveTo(x,y+h*.06);ctx.lineTo(x+w*.62,y+h*.34)
    stroke('rgba(196,255,232,.72)',.95)
    // Crisp inner glowing mini-diamond core
    const cw0=w*.30,ch0=h*.28
    polygon([x,y-ch0,x+cw0,y,x,y+ch0,x-cw0,y],'rgba(176,255,214,.32)','rgba(242,255,224,.68)',.7)
    // Starry specular glints inside the dark glass
    const g=(Math.sin(phase)*.5+.5)*.65+.25
    diamond(x-w*.26,y-h*.22,1.6,`rgba(232,255,244,${g.toFixed(2)})`)
    diamond(x+w*.22,y+h*.28,1.3,`rgba(196,255,156,${(g*.85).toFixed(2)})`)
    ctx.restore()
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
  // Luminous floating 3D Chisel-Light Mirror (琢光镜) with extruded thickness slab & leaf-vein core.
  function chiselMirror(x,y,w,h,rot=0,phase=0){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    // Extruded dark-emerald back slab for crisp 3D crystal thickness
    polygon([2.6,-h+3.0,w+2.6,3.0,2.6,h+3.0,-w+2.6,3.0],'rgba(6,82,70,.84)','rgba(116,255,220,.82)',1.0)
    // Side bevel bridge edge
    polygon([w,0,w+2.6,3.0,2.6,h+3.0,0,h],'rgba(14,126,108,.70)')
    // Bright saturated luminous glass front face
    const face=ctx.createLinearGradient(-w,-h,w,h)
    face.addColorStop(0,'#f8fff4')
    face.addColorStop(.32,'#ccff7c')
    face.addColorStop(.68,'#34eda2')
    face.addColorStop(1,'#0d8872')
    polygon([0,-h,w,0,0,h,-w,0],face,'#f6fffb',1.3)
    // Double-chevron internal white leaf-vein geometry
    ctx.beginPath()
    ctx.moveTo(0,-h*.88);ctx.lineTo(0,h*.88)
    ctx.moveTo(0,-h*.32);ctx.lineTo(-w*.68,h*.04)
    ctx.moveTo(0,-h*.32);ctx.lineTo(w*.68,h*.04)
    ctx.moveTo(0,h*.14);ctx.lineTo(-w*.54,h*.42)
    ctx.moveTo(0,h*.14);ctx.lineTo(w*.54,h*.42)
    stroke('rgba(255,255,248,.90)',1.05)
    // Sweeping specular glint band driven deterministically by phase
    const s=(phase*.42%1+1)%1
    const gy=-h*.68+h*1.36*s
    const half=(1-Math.abs(gy)/h)*w
    if(half>w*.22){
      polygon([-half*.8,gy-h*.08,half*.55,gy-h*.22,half*.8,gy-h*.04,-half*.55,gy+h*.10],'rgba(255,255,255,.52)')
    }
    star(0,-h*.82,Math.max(2.2,w*.34),'#ffffff')
    ctx.restore()
  }
  function floorEmblem(rx,ry,yOff,alpha=1){
    ctx.save()
    ctx.globalAlpha*=alpha
    // Glowing 6-point emerald-gold Sumeru lotus/star circuit inlaid flat on the hexagonal floor
    for(let i=0;i<hexCount;i++){
      const a=tau*i/hexCount
      const aPrev=a-tau/12,aNext=a+tau/12
      const ox=rx*.82*Math.cos(a),oy=ry*.82*Math.sin(a)+yOff
      const lx=rx*.34*Math.cos(aPrev),ly=ry*.34*Math.sin(aPrev)+yOff
      const rxp=rx*.34*Math.cos(aNext),ryp=ry*.34*Math.sin(aNext)+yOff
      const petal=ctx.createLinearGradient(0,yOff,ox,oy)
      petal.addColorStop(0,'rgba(248,255,204,.74)')
      petal.addColorStop(.52,'rgba(124,255,156,.42)')
      petal.addColorStop(1,'rgba(52,232,172,.12)')
      polygon([0,yOff,lx,ly,ox,oy,rxp,ryp],petal,'rgba(255,232,130,.72)',1.0)
    }
    // Inner luminous hexagon hub
    polygon(hexPoly(rx*.34,ry*.34,yOff),'rgba(218,255,192,.30)','rgba(255,238,148,.86)',1.2)
    ctx.restore()
  }
  function fieldClip(x,y){
    ctx.beginPath()
    ctx.rect(left-x,topY-y,cw*stage.cols,ch*stage.rows)
    ctx.clip()
  }
  // Ornate crystal-clear tall 3D hexagonal prism column domain fusing splash-art monoliths & circuits.
  function domain(t){
    const open=ease(clamp(t/.16))
    const V=prismVerts(open)
    const B=V.slice(0,6),T=V.slice(6,12)
    const floorPts=B.flat(),topPts=T.flat()
    const rx=cw*1.5,ry=ch*1.5,hx=rx*.85,hy=ry*.55,yBot=46
    const lerp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]

    // 1. Obsidian-jade crystal hexagonal floor + concentric gold-emerald circuit + radial spokes
    polygon(floorPts,'rgba(6,48,48,.26)','#9affdc',1.5)
    ctx.save()
    polyPath(floorPts);ctx.clip()
    const floorSweep=ctx.createLinearGradient(-hx,yBot-hy,hx,yBot+hy)
    const p=(t*.82)%1
    const band=(v,w)=>Math.max(0,1-Math.abs(v-p)/w)
    floorSweep.addColorStop(0,'rgba(216,255,248,'+(.04+.11*band(0,.35)).toFixed(3)+')')
    floorSweep.addColorStop(.5,'rgba(240,255,240,'+(.05+.15*band(.5,.24)).toFixed(3)+')')
    floorSweep.addColorStop(1,'rgba(130,248,255,'+(.04+.11*band(1,.35)).toFixed(3)+')')
    polygon(floorPts,floorSweep)
    ctx.restore()
    const innerPts=hexPoly(hx*.78,hy*.78,yBot)
    polygon(innerPts,'transparent','rgba(244,236,154,.58)',1.05)
    for(let i=0;i<hexCount;i++){
      strokeEdge(B[i],[innerPts[i*2],innerPts[i*2+1]],'rgba(196,255,226,.38)',.85)
    }
    floorEmblem(hx*.78,hy*.78,yBot,.88)

    // 2. Back 3 deeper translucent emerald-aqua glass walls (i = 3, 4, 5)
    for(const i of [3,4,5]){
      const j=(i+1)%hexCount
      const quad=[B[i][0],B[i][1],B[j][0],B[j][1],T[j][0],T[j][1],T[i][0],T[i][1]]
      const g=ctx.createLinearGradient(0,T[i][1],0,B[i][1])
      g.addColorStop(0,'rgba(156,255,236,.26)')
      g.addColorStop(.48,'rgba(16,138,128,.18)')
      g.addColorStop(1,'rgba(6,64,64,.20)')
      polygon(quad,g)
      // Subtle diagonal crystal crease across each back glass pane
      strokeEdge(B[i],T[j],'rgba(198,255,240,.22)',.8)
      // Drifting diagonal glass reflection strip strictly interpolated inside each back pane
      const u0=(t*.7+i*.29)%.78,u1=Math.min(1,u0+.18)
      const a0=lerp(T[i],T[j],u0),a1=lerp(T[i],T[j],u1)
      const b1=lerp(B[i],B[j],Math.min(1,u1+.04)),b0=lerp(B[i],B[j],Math.min(1,u0+.04))
      const gSheen=ctx.createLinearGradient(a0[0],a0[1],b1[0],b1[1])
      gSheen.addColorStop(0,'rgba(255,255,255,0)')
      gSheen.addColorStop(.5,'rgba(232,255,252,.22)')
      gSheen.addColorStop(1,'rgba(255,255,255,0)')
      polygon([a0[0],a0[1],a1[0],a1[1],b1[0],b1[1],b0[0],b0[1]],gSheen)
    }

    // 3. Multi-plane standing obsidian-emerald diamond monoliths (splash art motif)
    // Secondary deep-background monoliths behind back walls
    for(const side of [-1,1]){
      diamondMonolith(side*116,-46,11,24*open,t*3.8+(side>0?1.3:0),.50)
    }
    // Primary towering back-corner monoliths centered on back vertical edges (i = 4, 5)
    for(const i of [4,5]){
      diamondMonolith(B[i][0],(B[i][1]+T[i][1])*.5,16,36*open,t*4.2+i,.88)
    }
    // Primary towering side-corner monoliths anchored slightly inward on side edges (i = 0, 3)
    for(const side of [-1,1]){
      diamondMonolith(side*156,2,15,32*open,t*4.2+(side>0?0:3),.84)
    }

    // 4. Stepped 45° Sumeru circuit stems + glowing crystal nodes (splash art motif)
    for(const side of [-1,1]){
      ctx.beginPath()
      ctx.moveTo(side*164,42)
      ctx.lineTo(side*164,8*open)
      ctx.lineTo(side*154,-2*open)
      ctx.lineTo(side*154,-36*open)
      ctx.lineTo(side*146,-44*open)
      stroke('rgba(166,255,224,.64)',1.2)
      diamond(side*154,-2*open,2.1,'#9cffea')
      diamond(side*146,-46*open,3.4,'#deff9e')
      // Inner back stepped circuit accents
      ctx.beginPath()
      ctx.moveTo(side*118,4)
      ctx.lineTo(side*118,-36*open)
      ctx.lineTo(side*108,-46*open)
      ctx.lineTo(side*108,-68*open)
      stroke('rgba(148,255,228,.48)',1.0)
      diamond(side*108,-70*open,2.6,'#c8ffea')
    }

    // 5. Vertical emerald-cyan corner light pillars shooting up all 6 corners
    for(let i=0;i<hexCount;i++){
      const pGrad=ctx.createLinearGradient(B[i][0],B[i][1],T[i][0],T[i][1])
      pGrad.addColorStop(0,'rgba(104,255,214,.68)')
      pGrad.addColorStop(.55,'rgba(186,255,240,.22)')
      pGrad.addColorStop(1,'rgba(186,255,240,0)')
      polygon([B[i][0]-3.2,B[i][1],B[i][0]+3.2,B[i][1],T[i][0]+1.3,T[i][1],T[i][0]-1.3,T[i][1]],pGrad)
    }

    // 6. Front 3 whisper-sheer Fresnel glass walls (i = 0, 1, 2 — enemies & HP stay crisp!)
    for(const i of [0,1,2]){
      const j=(i+1)%hexCount
      const quad=[B[i][0],B[i][1],B[j][0],B[j][1],T[j][0],T[j][1],T[i][0],T[i][1]]
      const g=ctx.createLinearGradient(0,T[i][1],0,B[i][1])
      g.addColorStop(0,'rgba(186,255,246,.08)')
      g.addColorStop(.5,'rgba(120,248,224,.03)')
      g.addColorStop(1,'rgba(150,255,232,.07)')
      polygon(quad,g)
    }

    // Sleek sheer front corner monoliths rising upward from B[1], B[2]
    for(const i of [1,2]){
      diamondMonolith(B[i][0],B[i][1]-15*open,9,15*open,t*4.2+i,.44)
    }

    // 7. Razor-sharp hexagonal prism wireframe edges + gold-mint inner top cornice
    polyPath(floorPts);stroke('rgba(64,248,196,.38)',3.8)
    polyPath(floorPts);stroke('#c8fff0',1.4)
    for(let i=0;i<hexCount;i++){
      strokeEdge(B[i],T[i],'rgba(76,248,212,.34)',4.2)
      if(i===0||i===3){
        strokeEdge([B[i][0]+(i===0?1.4:-1.4),B[i][1]],[T[i][0]+(i===0?1.4:-1.4),T[i][1]],'rgba(120,252,255,.52)',1.05)
      }
      strokeEdge(B[i],T[i],'#f0fffa',1.45)
    }
    polyPath(topPts);stroke('rgba(110,255,224,.46)',4.4)
    polyPath(topPts);stroke('#f6fffc',1.7)
    polyPath(hexPoly(hx*.94,hy*.94,yBot-92*open));stroke('rgba(244,240,162,.42)',.85)

    // 8. Twelve crisp faceted vertex crystal nodes (6 bottom + 6 top corners)
    for(let i=0;i<hexCount;i++){
      const back=i>=3
      vertexGem(B[i][0],B[i][1],3.4,5.6,back?.76:.56)
      vertexGem(T[i][0],T[i][1],4.2,7.0,back?.94:.80)
    }

    // 9. Twelve rising crystalline diamond dust motes inside the prism volume
    for(let i=0;i<12;i++){
      const phase=((t*.55+i*.19)%1+1)%1
      const a=i*2.399+t*.35
      const rad=.22+.54*((i*37%10)/10)
      const dx=hx*rad*Math.cos(a)
      const dy=yBot-12-(84*open)*phase
      const s=1.5+(i%3)*.75
      const al=Math.sin(phase*Math.PI)*.78
      ctx.save()
      ctx.globalAlpha*=al
      diamond(dx,dy,s,i%2?'#e6ff98':'#9effea')
      ctx.restore()
    }

    // 10. Orbiting luminous 3D Chisel-Light Mirror triad hovering near upper crown
    for(let i=0;i<3;i++){
      const a=t*2.4+i*tau/3
      const mx=rx*.38*Math.cos(a)
      const my=-52+ry*.16*Math.sin(a)
      const depth=.78+.22*Math.sin(a)
      glow(mx,my,16*depth,'#3cf0a6')
      chiselMirror(mx,my,8.2*depth,13.8*depth,-.32+.28*Math.sin(a),t*4.2+i*1.9)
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
    const lerp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]

    ctx.save()
    ctx.globalAlpha*=fade

    // 1. Translucent refractive laser-glass triangular plane (△ABC — emitted first for tests!)
    ctx.save()
    polyPath(triPts);ctx.clip()
    const glass=ctx.createLinearGradient(A[0],A[1],midBC[0],midBC[1])
    glass.addColorStop(0,'rgba(248,255,252,.60)')
    glass.addColorStop(.38,'rgba(120,255,204,.38)')
    glass.addColorStop(.78,'rgba(18,176,154,.30)')
    glass.addColorStop(1,'rgba(196,255,248,.48)')
    polygon(triPts,glass)
    // High-contrast 3-way split-polarity internal crystal refraction facets across centroid G
    polygon([A[0],A[1],B[0],B[1],G[0],G[1]],'rgba(234,255,186,.34)')
    polygon([B[0],B[1],C[0],C[1],G[0],G[1]],'rgba(4,48,54,.40)')
    polygon([C[0],C[1],A[0],A[1],G[0],G[1]],'rgba(84,250,236,.18)')
    strokeEdge(A,G,'rgba(244,255,248,.60)',.95)
    strokeEdge(B,G,'rgba(244,255,248,.60)',.95)
    strokeEdge(C,G,'rgba(244,255,248,.60)',.95)
    // Sweeping razor specular glare strip interpolated strictly between A->B and A->C
    const gp=clamp(t*1.45)
    const u0=clamp(gp-.14),u1=clamp(gp+.10)
    const b0=lerp(A,B,u0),b1=lerp(A,B,u1)
    const c1=lerp(A,C,u1),c0=lerp(A,C,u0)
    if(u1>u0){
      const glare=ctx.createLinearGradient(b0[0],b0[1],c1[0],c1[1])
      glare.addColorStop(0,'rgba(255,255,255,0)')
      glare.addColorStop(.5,'rgba(255,255,255,.62)')
      glare.addColorStop(1,'rgba(255,255,255,0)')
      polygon([b0[0],b0[1],b1[0],b1[1],c1[0],c1[1],c0[0],c0[1]],glare)
    }
    ctx.restore()

    // Projected floor echo anchoring the floating 3D cleavage plane to the hexagonal floor
    const F0=V[ia%hexCount],F1=V[ib%hexCount],F2=V[ic%hexCount]
    polygon([F0[0],F0[1],F1[0],F1[1],F2[0],F2[1]],'rgba(110,255,204,.10)','rgba(148,255,212,.26)',1.4)

    // Double chromatic dispersion prism inset rims (aqua + Sumeru lime-gold)
    const inset=(P,k)=>[P[0]+(G[0]-P[0])*k,P[1]+(G[1]-P[1])*k]
    const iA=inset(A,.045),iB=inset(B,.045),iC=inset(C,.045)
    polyPath([iA[0],iA[1],iB[0],iB[1],iC[0],iC[1]]);stroke('rgba(96,252,255,.68)',1.2)
    const jA=inset(A,.078),jB=inset(B,.078),jC=inset(C,.078)
    polyPath([jA[0],jA[1],jB[0],jB[1],jC[0],jC[1]]);stroke('rgba(236,255,128,.58)',1.0)

    // 2. Three-layer razor-sharp perimeter laser beams (A -> B -> C -> A)
    for(const [p0,p1] of [[A,B],[B,C],[C,A]]){
      const ex=p0[0]+(p1[0]-p0[0])*inP
      const ey=p0[1]+(p1[1]-p0[1])*inP
      strokeEdge(p0,[ex,ey],'rgba(36,245,184,.48)',6.8)
      strokeEdge(p0,[ex,ey],'rgba(170,255,232,.92)',2.6)
      strokeEdge(p0,[ex,ey],'#ffffff',1.35)
    }

    // 3. Rich vertex lock-on bursts flashing miniature 3D Chisel-Light Mirrors at A, B, C
    const verts=[A,B,C]
    for(let idx=0;idx<3;idx++){
      const P=verts[idx]
      glow(P[0],P[1],20*fade,'#48ffb8')
      chiselMirror(P[0],P[1],5.6,9.8,Math.atan2(G[1]-P[1],G[0]-P[0])+Math.PI/2,t*7+idx)
      const fr=16*fade,fw=fr*.13
      polygon([P[0],P[1]-fr,P[0]+fw,P[1]-fw,P[0]+fr,P[1],P[0]+fw,P[1]+fw,P[0],P[1]+fr,P[0]-fw,P[1]+fw,P[0]-fr,P[1],P[0]-fw,P[1]-fw],'#ffffff')
    }

    // 4. Six flying faceted emerald/lime-gold crystal shards drifting outward
    for(let i=0;i<3;i++){
      const P=verts[i]
      const nx=P[0]-G[0],ny=P[1]-G[1],d=Math.hypot(nx,ny)||1
      const ox=(P[0]+G[0])*.5+(nx/d)*(10+22*t)
      const oy=(P[1]+G[1])*.5+(ny/d)*(10+22*t)
      const s=4.6*(1-t*.55)
      polygon([ox,oy-s*1.45,ox+s*.78,oy,ox,oy+s*1.45,ox-s*.78,oy],i%2?'#68ffe0':'#dcff94','#ffffff',.6)
    }
    for(let i=0;i<3;i++){
      const p0=verts[i],p1=verts[(i+1)%3]
      const mx=(p0[0]+p1[0])*.5,my=(p0[1]+p1[1])*.5
      const nx=mx-G[0],ny=my-G[1],d=Math.hypot(nx,ny)||1
      const ox=mx+(nx/d)*(6+18*t),oy=my+(ny/d)*(6+18*t)
      const s=3.6*(1-t*.6)
      polygon([ox,oy-s*1.35,ox+s*.72,oy,ox,oy+s*1.35,ox-s*.72,oy],i%2?'#dcff94':'#68ffe0','#ffffff',.55)
    }
    ctx.restore()
  }
  function casting(u,clock){
    const t=clamp(1-(u.next-clock)/heroes.alhaitham.first)
    const p=ease(t)
    const rx=cw*1.5,ry=ch*1.5
    const hx=rx*(.34+.51*p),hy=ry*(.24+.31*p),yBot=46,hTop=92*(.28+.72*p)
    const B=[],T=[]
    for(let i=0;i<hexCount;i++){
      B.push(hexPt(i,hx,hy,yBot))
      T.push(hexPt(i,hx,hy,yBot-hTop))
    }
    ctx.save()
    ctx.translate(X(u.x),Y(u.row))
    fieldClip(X(u.x),Y(u.row))
    // Expanding perspective hexagon floor seal + gold-mint inner ring + star emblem
    polygon(B.flat(),'rgba(8,64,60,.26)','#9affdc',1.55)
    polygon(hexPoly(hx*.74,hy*.74,yBot),'transparent','rgba(244,236,154,.54)',1.0)
    floorEmblem(hx*.74,hy*.74,yBot,.65+.3*t)
    // Emerging side obsidian-emerald diamond monolith silhouettes
    for(const side of [-1,1]){
      diamondMonolith(side*hx*.94,4,10+4*p,16+14*p,clock*4+(side>0?1:0),.35+.35*t)
    }
    // Six rising vertical emerald-cyan corner light shafts + ghosted 3D prism frame
    for(let i=0;i<hexCount;i++){
      const g=ctx.createLinearGradient(B[i][0],B[i][1],T[i][0],T[i][1])
      g.addColorStop(0,'rgba(116,255,214,.64)')
      g.addColorStop(1,'rgba(116,255,214,0)')
      polygon([B[i][0]-2.6,B[i][1],B[i][0]+2.6,B[i][1],T[i][0]+1.0,T[i][1],T[i][0]-1.0,T[i][1]],g)
    }
    ctx.save()
    ctx.globalAlpha=.30+.46*t
    for(let i=0;i<hexCount;i++)strokeEdge(B[i],T[i],'rgba(176,255,234,.78)',1.1)
    polyPath(T.flat());stroke('rgba(214,255,246,.86)',1.2)
    ctx.restore()
    // Orbiting triad of glowing 3D Chisel-Light Mirrors
    for(let i=0;i<3;i++){
      const a=t*4.6+i*tau/3
      const mx=hx*.58*Math.cos(a),my=-18+hy*.42*Math.sin(a)
      const depth=.78+.26*Math.sin(a)
      ctx.save()
      ctx.globalAlpha=.60+.38*(Math.sin(a)*.5+.5)
      glow(mx,my,15*depth,'#3cf0a6')
      chiselMirror(mx,my,8*depth,13.5*depth,-.28+.28*Math.sin(a),clock*5+i*1.7)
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
  return {fieldClip,domain,reflection,casting,windBlade,dendroCore,bountifulCore,bountifulBurst,blessing,seed,mark,shrineBehind,shrineFront,claw}
})()
