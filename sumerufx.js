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
