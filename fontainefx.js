'use strict'

// Fontaine battlefield VFX. Strictly follows simulation clock g.time (and cutscene clock f.age).
const FontaineFX=(()=>{
  // A dark limb, reflected sky and a caustic at the base keep the sphere
  // readable against both the sunlit tiles and a water beam.
  function waterOrb(x,y,phase,scale=1){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(scale,scale)
    glow(0,0,20,'#27ceff')
    const lens=ctx.createRadialGradient(2,6,1,0,0,12)
    lens.addColorStop(0,'#c4ffff')
    lens.addColorStop(.27,'#5bf4ff')
    lens.addColorStop(.63,'#128cf3')
    lens.addColorStop(.9,'#1953bb')
    lens.addColorStop(1,'#082f80')
    oval(0,0,12,12,lens)
    stroke('#d5ffff',1.45)
    const sky=ctx.createLinearGradient(0,-11,0,3)
    sky.addColorStop(0,'#f5ffffed')
    sky.addColorStop(1,'#85dfff00')
    oval(-.5,-4.6,9.2,5.9,sky)
    arc(0,0,9.8,9.8,.4,1.75,'#98ffff',1.55)
    arc(0,0,9.3,9.3,3.62,.91,'#ffffff',2.2)
    oval(5,-6,1.3,1.3,'#ffffff')
    star(-5,-5,3.7+Math.sin(phase)*1.3,'#ffffff')
    star(4,5,2.6,'#f6ffff')
    ctx.restore()
  }
  function drawDroplet(d,clock){
    const phase=clock*3.5+d.id*1.27
    const left=d.expires-clock
    ctx.save()
    if(left<2.5)ctx.globalAlpha*=.45+.55*Math.abs(Math.sin(clock*9))
    waterOrb(X(d.x),Y(d.row+d.offset)+Math.sin(phase)*2,phase)
    ctx.restore()
  }
  // Each sheet narrows at the spring, fans out and folds over at its crest.
  function tideJet(x,h,w,bend,phase){
    ctx.save()
    ctx.translate(x,0)
    const tip=bend+3*Math.sin(phase)
    const water=ctx.createLinearGradient(0,0,0,-h)
    water.addColorStop(0,'#0849c8')
    water.addColorStop(.42,'#118df4')
    water.addColorStop(.76,'#26d6ff')
    water.addColorStop(.94,'#92ffff')
    water.addColorStop(1,'#ffffff')
    ctx.beginPath()
    ctx.moveTo(-w,0)
    ctx.bezierCurveTo(-w*.6,-h*.45,tip-w*.45,-h*.66,tip-w*1.5,-h*.93)
    ctx.quadraticCurveTo(tip-w*.95,-h*.9,tip-w*.65,-h*.81)
    ctx.quadraticCurveTo(tip-w,-h*.97,tip-w*1.36,-h*1.04)
    ctx.bezierCurveTo(tip-w*.22,-h*.98,tip-w*.3,-h*.88,tip,-h*.9)
    ctx.quadraticCurveTo(tip+w*.02,-h*.99,tip+w*.4,-h*1.06)
    ctx.quadraticCurveTo(tip+w*.35,-h*.91,tip+w*.6,-h*.85)
    ctx.quadraticCurveTo(tip+w*1.2,-h,tip+w*1.8,-h*.99)
    ctx.bezierCurveTo(tip+w*.46,-h*.83,w*.36,-h*.35,w,0)
    ctx.fillStyle=water;ctx.fill()
    stroke('#86faff',1.4)
    ctx.clip()
    const inner=ctx.createLinearGradient(-w,0,w,0)
    inner.addColorStop(0,'#51eaff00')
    inner.addColorStop(.52,'#e5ffffdc')
    inner.addColorStop(1,'#51eaff00')
    ctx.fillStyle=inner;ctx.fill()
    // Streaks travel up the water instead of moving with the crest.
    for(let i=0;i<9;i++){
      const q=(phase*.13+i*.382)%1
      const offset=w*Math.sin(i*11)
      const xAt=p=>bend*p+offset+3*Math.sin(8*p+phase+i)
      const end=q+.14+.2*(i%3)
      ctx.beginPath()
      ctx.moveTo(xAt(q),-h*q)
      ctx.quadraticCurveTo(xAt((q+end)/2),-h*(q+end)/2,xAt(end),-h*end)
      stroke(i%3?'#c4ffffaa':'#ffffff',i%3?2:4)
    }
    ctx.restore()
  }
  // Froth peels off the rising crown and falls away in broken spurts.
  function tideCrest(t,h){
    for(let i=0;i<52;i++){
      const p=(t*3+i*.618)%1,side=i%2?1:-1
      const x=side*(10+17*Math.cos(i*13)+p*(29+26*Math.sin(i*7)))
      const y=-h*(.86+.09*Math.sin(i*27)+.64*p-.69*p*p)
      const r=(1-p)*(.9+i%6)
      oval(x,y,r*1.1,r,i%3?'#f0ffff':'#89faff')
      if(i%4===0)star(x,y,r*2,'#ffffff')
    }
  }
  function tideProgress(age){
    const {surgeAt,duration}=heroes.neuvillette.recast
    return clamp((age-surgeAt)/(duration-surgeAt))
  }
  // The surge originates at the caster's feet. Keep the tall water behind
  // the actors so even the peak of the eruption leaves their poses visible.
  function tideBehind(g){
    for(const f of g.ftFx){
      if(f.kind!=='returningTide')continue
      const age=g.time-f.start,t=tideProgress(age)
      const y=Y(f.row)+26
      if(age<heroes.neuvillette.recast.surgeAt){
        const p=clamp(age/heroes.neuvillette.recast.surgeAt)
        const x=X(f.x)
        ctx.save()
        ctx.globalAlpha=ease(p*3)
        glow(x,y-40,86*p,'#057bfc')
        seal(x,y,96-54*p,'#92faff',p*2,.34)
        for(let i=0;i<12;i++){
          const angle=i*tau/12+p*.8
          const radius=(1-p)*(72+18*(i%3))
          const r=(2+i%3)*Math.sin(p*Math.PI)
          oval(x+Math.cos(angle)*radius,y-44+Math.sin(angle)*radius*.6,r,r,'#d5ffff')
        }
        ctx.restore()
        continue
      }
      const height=Math.min(216,y-136)
      const rise=ease(t/.32),fall=1-clamp((t-.38)/.5)**2
      ctx.save()
      ctx.translate(X(f.x),y)
      ctx.globalAlpha=clamp((1-t)*2.6)
      const radius=cw*1.48*ease(t*2.5)
      const pool=ctx.createRadialGradient(0,0,0,0,0,1)
      pool.addColorStop(0,'#0472ffc9')
      pool.addColorStop(.65,'#149aff7a')
      pool.addColorStop(1,'#56ecff00')
      ctx.save()
      ctx.scale(radius+1,radius*.54+1)
      oval(0,0,1,1,pool)
      ctx.restore()
      for(let i=0;i<2;i++){
        const r=radius*(1-.2*i)
        arc(0,0,r,r*.45,t*5+i*3,2.7,'#99faff',2.5*(1-t))
      }
      if(fall>0&&rise>0){
        glow(0,-height*rise*fall*.46,112*rise*fall,'#19bbff')
        for(const side of [-1,1]){
          ctx.save()
          ctx.scale(side,1)
          for(let i=0;i<3;i++){
            const p=ease((t-.018*i)/.32)*fall
            const reach=(88+i*37+7*side)*p
            const lift=height*p*(.7-i*.14+.055*Math.sin(t*17+i*4+side))
            ctx.beginPath()
            ctx.moveTo(3,0)
            ctx.bezierCurveTo(32,-lift*.32,reach*.54,-lift,reach,-lift*.94)
            ctx.bezierCurveTo(reach*.6,-lift*.83,49,-lift*.19,14,0)
            ctx.fillStyle=i===1?'#0dbefccc':'#71f9ffca'
            ctx.fill()
            stroke('#c9ffff',1.4)
            oval(reach+7,-lift*.94,4*p,2.7*p,'#e7ffff')
          }
          ctx.restore()
        }
        const h=height*rise*fall
        tideJet(0,h,35,3*Math.sin(12*t),20*t)
        for(const side of [-1,1]){
          tideJet(19*side,h*(.75+.08*Math.sin(t*25+side)),11,16*side,t*27)
          tideJet(8*side,h*(.97+.06*Math.sin(t*21+side)),9,6*side,t*21)
        }
        tideCrest(t,h)
      }
      ctx.restore()
    }
  }
  function tideSpray(t,height){
    // Ballistic paths with staggered launch times. The first burst is
    // vertical, the second breaks outwards along the surface.
    for(let i=0;i<90;i++){
      const high=i<54
      const age=t-(high?0:.09)-(i*37%53)/320
      if(age<0)continue
      const p=age/(high ? .78 : .55)
      if(p>=1)continue
      const vx=Math.sin(i*31.71)*(high?214:218)
      const peak=high?height*(1.16-.66*Math.abs(vx)/225):38+i%5*8
      const h=peak*(.66+.34*((i*67)%31)/30)
      const x=vx*p,y=-4*h*p*(1-p)
      if(Math.abs(x)<26&&y<-12&&y>-94)continue
      const size=(1.2+i%6*.42)*(1-.45*p)
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(Math.atan2(-4*h*(1-2*p),vx))
      const length=size*(1+2*Math.abs(1-2*p))
      oval(0,0,length,size,i%3?'#70ecff':'#ffffff')
      stroke('#eaffff',1)
      oval(length*.35,-size*.2,size*.56,size*.56,'#ffffff')
      ctx.restore()
    }
  }
  function returningTide(y,age){
    const skill=heroes.neuvillette.recast,t=tideProgress(age)
    if(age<skill.surgeAt){
      // The cane jewel rises from the waist to the chest with the hands.
      const raised=age>=skill.eyesAt
      const p=raised?clamp((age-skill.eyesAt)/(skill.surgeAt-skill.eyesAt)):0
      const jewelY=raised?-19:-4
      glow(0,jewelY,7+10*p,'#27dbff')
      star(0,jewelY,3+6*p,'#efffff')
      return
    }
    ctx.save()
    ctx.translate(0,26)
    const height=Math.min(216,y+26-136)
    const surge=ease(t*4)*(1-t*t)
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      const w=161*surge,h=(57+side*9)*surge
      const foam=ctx.createLinearGradient(0,-h,0,16)
      foam.addColorStop(0,'#f3ffff')
      foam.addColorStop(.36,'#38edff')
      foam.addColorStop(.82,'#127fef')
      foam.addColorStop(1,'#65efff')
      ctx.beginPath()
      ctx.moveTo(0,6)
      ctx.quadraticCurveTo(w*.43,5,w*.6,-h*.65)
      ctx.quadraticCurveTo(w*.59,-h*.27,w*.48,-h*.12)
      ctx.bezierCurveTo(w*.68,-h*.2,w*.65,-h,w,-h)
      ctx.bezierCurveTo(w*.74,-h*.88,w*.96,22,w*.31,17)
      ctx.quadraticCurveTo(w*.23,17,0,6)
      ctx.fillStyle=foam;ctx.fill()
      stroke('#e1ffff',2)
      for(let i=0;i<14;i++){
        const p=(t*2+i*.27)%1
        const r=(2+i%4)*surge
        oval(p*w,9-h*p**3+Math.sin(i*2+t*16)*6,r*1.8,r,'#dfffff')
      }
      ctx.restore()
    }
    glow(0,0,62*(1-t),'#49e6ff')
    tideSpray(t,height)
    ctx.restore()
    label(skill.name,0,y>Y(stage.rows-2)?-84-t*9:79-t*9,19,'#caffff')
  }
  // Full bodies, without badge backgrounds. Each row uses one scale across all poses.
  // Crops are [left,top,width,height] in salon-members.png, ordered idle / windup / strike.
  const salonArt=[
    {scale:.186,windup:.25,release:.15,frames:[[80,10,248,396],[480,10,252,376],[836,26,398,370]]},
    {scale:.218,windup:.46,release:.24,frames:[[59,430,292,372],[443,434,292,370],[826,441,412,357]]},
    {scale:.235,windup:.69,release:.31,frames:[[22,879,388,330],[431,853,376,363],[839,879,402,336]]}
  ]
  function spray(t,count,width,height){
    for(let i=0;i<count;i++){
      const side=i%2?1:-1
      const x=side*width*(.15+.85*(i*7%13)/12)*t
      const y=height*((.63+.16*Math.sin(i*17))*t*t-1.4*t*(.58+.42*Math.cos(i*7)))
      const r=(2+i%4)*(1-t*.55)
      oval(x,y,r*.73,r,i%3?'#72dfff':'#e8fcff')
      oval(x-r*.2,y-r*.4,r*.31,r*.28,'#ffffff')
    }
  }
  function waterArrow(x,y,dx,dy,p){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(dy,dx))
    const d=Math.hypot(dx,dy)*p
    const tail=Math.max(-5,d-66)
    polygon([tail,0,d-14,-5,d+6,0,d-14,5],'#37cfff','#dffeff',1.2)
    ray(d,0,Math.PI,d-tail,2.5,'#ffffff')
    glow(d,0,13,'#46daff')
    star(d,0,8,'#ffffff')
    for(let i=0;i<4;i++){
      const n=tail+(d-tail)*i/4
      oval(n,7*Math.sin(i*5+p*7),2,1.5,'#c2f8ff')
    }
    ctx.restore()
  }
  function waterWhip(x,y,dx,dy,p){
    // Sweep a curling ribbon from the outstretched tentacle through the victim.
    ctx.save()
    ctx.translate(x,y)
    const h=38-62*p
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(dx*.54,-18,dx*.76,dy+h,dx+18,dy+h*.21)
    ctx.quadraticCurveTo(dx+50,dy-8,dx+23,dy-34+p*11)
    ctx.quadraticCurveTo(dx+37,dy-5,dx+11,dy+h*.21-8)
    ctx.bezierCurveTo(dx*.73,dy+h-17,dx*.38,-20,0,0)
    const ribbon=ctx.createLinearGradient(0,0,dx,dy)
    ribbon.addColorStop(0,'#5879eb')
    ribbon.addColorStop(.58,'#527aff')
    ribbon.addColorStop(1,'#62ecff')
    ctx.fillStyle=ribbon;ctx.fill();stroke('#c7faff',1.8)
    for(let i=0;i<4;i++){
      const q=(i+1)*.18
      oval(dx*q,dy*q+(h*.52-7)*q-6,3,2,'#cfedff')
    }
    ctx.restore()
  }
  function drawSalon(s,clock){
    const img=islandSheets.salon
    if(!img.naturalWidth)return
    const art=salonArt[s.def.frame],kind=s.def.id
    const sea=kind==='chevalmarin',crab=kind==='crabaletta'
    const until=s.nextAtk-clock,since=clock-s.lastAtk
    const ready=s.target&&!s.target.dead&&s.target.x<=stage.cols&&s.nextAtk<s.expires-1e-8
    const wind=ready?phase(art.windup-until,0,art.windup):0
    const launch=smooth(phase(wind,sea?.38:.63,1))
    const recoil=1-smooth(phase(since,.06,art.release+.13))
    const strike=launch+recoil
    const pose=since<art.release||launch>(crab?.8:0)?2:wind>0?1:0
    const x=X(s.x),y=Y(s.row),targetX=cw*(s.target?Math.abs(s.target.x-s.x):s.def.offset)
    const air=s.target&&enemies[s.target.kind].air
    const targetY=air?-28:-7
    const age=heroes.furina.duration-(s.expires-clock)
    const enter=ease(age/.28)
    const bob=Math.sin(clock*(crab?3:4.6)+s.id)
    const pull=wind*(1-launch)
    const move=(sea?12:crab?48:29)*strike-13*pull
    const lift=crab?52*Math.sin(Math.PI*wind):12*pull
    const cy=(crab?-9:-17)+(crab?2:5)*bob-lift+(crab?6:0)*strike-22*(1-enter)-(air?12:0)
    const remain=clamp((s.expires-clock)/heroes.furina.duration)
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=enter*clamp((s.expires-clock)/.23)
    oval(0,31,31,6,'#091b4977')
    arc(0,30,31,6,0,tau,'#60caff90',1.5)
    box(-24,30,48,4,2,'#102346')
    box(-24,30,48*remain,4,2,remain<.2?'#ffde93':'#96f6ff')
    ctx.scale(s.facing,1)
    const [sx,sy,sw,sh]=art.frames[pose]
    const w=sw*art.scale,h=sh*art.scale
    const halo=sea?'#3dcaff':crab?'#8391ff':'#4778ff'
    haze(move,cy,w*.84,h*.71,halo+'82')
    ctx.drawImage(img,sx,sy,sw,sh,move-w/2,cy-h/2,w,h)
    if(sea){
      const tipX=move+w/2-3,tipY=cy+(pose===1?-17:pose===2?-11:-8)
      if(wind>0&&launch===0)glow(tipX,tipY,10*wind+4,'#65edff')
      if(launch>0||since<.09){
        if(since<.09)ctx.globalAlpha*=1-since/.09
        waterArrow(tipX,tipY,targetX-tipX,targetY-tipY,launch||1)
      }
    }else if(crab){
      if(wind>0&&pose===1){
        for(const side of [-1,1]){
          const px=move+side*27,py=cy-25
          glow(px,py,15*wind,'#768bff')
          star(px,py,10*wind,'#ffffff')
          ray(px,py+14,Math.PI/2,40*wind,2,'#9adaff')
        }
      }
    }else if(launch>0||since<art.release){
      const tipX=move+w/2-5,tipY=cy+6
      ctx.globalAlpha*=launch>0?launch:1-phase(since,.06,art.release)
      const reach=launch>0?launch:1
      waterWhip(tipX,tipY,(targetX-tipX)*reach,targetY-tipY,launch>0?launch*.55:.55+.45*since/art.release)
    }
    ctx.restore()
  }
  function crabWave(t,radius){
    const r=ease(t/.64)
    const w=radius*r
    // Both pincers drive one wave out to the two edges of the actual damage box.
    oval(0,3,w,w*.3,'#3f6bef66')
    arc(0,3,w,w*.3,0,tau,'#aff7ff',3)
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      const h=62*Math.sin(Math.PI*Math.sqrt(t))
      ctx.beginPath()
      ctx.moveTo(0,6)
      ctx.quadraticCurveTo(w*.53,6,w*.65,-h*.6)
      ctx.quadraticCurveTo(w*.84,-h*1.14,w,-h)
      ctx.quadraticCurveTo(w*.77,-h*.58,w*.94,-h*.24)
      ctx.quadraticCurveTo(w*.86,13,0,6)
      const crest=ctx.createLinearGradient(0,-h,0,8)
      crest.addColorStop(0,'#f5ffff')
      crest.addColorStop(.3,'#63eaff')
      crest.addColorStop(1,'#374bdfad')
      ctx.fillStyle=crest;ctx.fill();stroke('#dcfcff',2)
      star(w*.81,-h*.61,11*(1-t),'#ffffff')
      ctx.restore()
    }
    spray(t,17,radius,127)
  }
  function clipRayToBox(ox,oy,dx,dy,minX,maxX,minY,maxY){
    let tMax=Infinity
    if(Math.abs(dx)>1e-6){
      const t1=(minX-ox)/dx,t2=(maxX-ox)/dx
      tMax=Math.min(tMax,Math.max(t1,t2))
    }
    if(Math.abs(dy)>1e-6){
      const t1=(minY-oy)/dy,t2=(maxY-oy)/dy
      tMax=Math.min(tMax,Math.max(t1,t2))
    }
    return Math.max(0,isFinite(tMax)?tMax:2.5)
  }
  function beamEnvelope(len,r0,r1,clock,freq,amp,phase){
    const seg=20
    ctx.beginPath()
    for(let i=0;i<=seg;i++){
      const p=i/seg
      const x=len*p
      const r=r0+(r1-r0)*p+Math.sin(p*freq-clock*26+phase)*amp*(.3+.7*p)
      if(i===0)ctx.moveTo(x,-r)
      else ctx.lineTo(x,-r)
    }
    for(let i=seg;i>=0;i--){
      const p=i/seg
      const x=len*p
      const r=r0+(r1-r0)*p+Math.sin(p*freq-clock*26+phase+1.3)*amp*(.3+.7*p)
      ctx.lineTo(x,r)
    }
    ctx.closePath()
  }
  function drawCourtNozzle(clock,sw){
    // Vertical Fontaine judgement seal perpendicular to the beam mouth
    ctx.save()
    glow(0,0,58*sw,'#4ab4ff')
    const flat=.42
    ctx.scale(flat,1)
    arc(0,0,46*sw,46*sw,0,tau,'#9fe8ffaa',2.4)
    arc(0,0,34*sw,34*sw,clock*4,4.2,'#ffffffcc',2.8)
    arc(0,0,22*sw,22*sw,-clock*6,3.6,'#62c6ff',2.2)
    for(let i=0;i<6;i++){
      const a=clock*2.8+i*tau/6
      diamond(Math.cos(a)*46*sw,Math.sin(a)*46*sw,5.5*sw,'#e8fbff')
    }
    ctx.restore()
    glow(0,0,28*sw,'#e8fcff')
    star(0,0,24*sw,'#ffffff')
  }
  function drawBeamSplash(x,y,clock,sw,size,seed){
    ctx.save()
    ctx.translate(x,y)
    glow(0,0,size*1.45*sw,'#5ec4ff')
    const ring=(clock*4.2+seed)%1
    arc(0,0,size*(.35+.85*ease(ring))*sw,size*(.28+.68*ease(ring))*sw,0,tau,'#bdf0ff',(3.2*(1-ring)+.6)*sw)
    for(let i=0;i<10;i++){
      const a=i*tau/10+clock*2.5+seed
      const p=(clock*3.4+i*.19)%1
      const d=(size*.28+size*.92*ease(p))*sw
      const sx=Math.cos(a)*d,sy=Math.sin(a)*d*.78
      if(i%2===0)ray(sx,sy,a+Math.PI,14*(1-p)*sw,2.6*(1-p)*sw,'#d9f7ff')
      else oval(sx,sy,(4.2-2.6*p)*sw,(3.4-2*p)*sw,'#ffffffdd')
    }
    star(0,0,(18+5*Math.sin(clock*24+seed))*sw,'#ffffff')
    ctx.restore()
  }
  function drawBeam(g,b,clock){
    const u=b.owner
    const cx0=X(u.x),cy0=Y(u.row)-10
    const bAngle=b.angle!=null?b.angle:Math.atan2((b.aimRow??u.row)-u.row,(b.aimX??(u.x+2))-u.x)
    const uxCell=Math.cos(bAngle),uyCell=Math.sin(bAngle)
    const angle=Math.atan2(uyCell*ch,uxCell*cw)
    const ux=Math.cos(angle),uy=Math.sin(angle)
    const x0=cx0+ux*34,y0=cy0+uy*16
    // Soft 5x5 court domain glow centered on Neuvillette
    ctx.save()
    ctx.beginPath();ctx.rect(left,topY,cw*g.stage.cols,ch*g.stage.rows);ctx.clip()
    const pulseA=.8+.2*Math.sin(clock*5)
    box(X(u.x)-2.5*cw+2,Y(u.row)-2.5*ch+2,5*cw-4,5*ch-4,16,'rgba(42,134,242,'+(.075*pulseA).toFixed(3)+')','rgba(134,220,255,'+(.36*pulseA).toFixed(3)+')',1.8)
    ctx.restore()
    // Clip beam end precisely to the intersection of 5x5 range and board edge
    const rayStep=clipRayToBox(
      u.x,u.row,uxCell,uyCell,
      Math.max(0,u.x-2.5),Math.min(g.stage.cols,u.x+2.5),
      Math.max(-.5,u.row-2.5),Math.min(g.stage.rows-.5,u.row+2.5)
    )
    const endCellX=u.x+uxCell*rayStep
    const endCellRow=u.row+uyCell*rayStep
    const ex=X(endCellX),ey=Y(endCellRow)-10
    // Nearest living enemy inside 5x5 currently intersected by the rotating beam ray
    let hitMob=null,bestProj=Infinity
    const halfW=heroes.neuvillette.beamHalfWidth
    for(const m of g.mobs){
      const me=enemies[m.kind]
      if(m.dead||me?.selfAura==='water'||me?.immuneElement==='water'||Math.abs(m.row-u.row)>2||Math.abs(m.x-u.x)>2.5+1e-8)continue
      const mx=m.x-u.x,my=m.row-u.row
      const proj=mx*uxCell+my*uyCell
      const perp=Math.abs(mx*uyCell-my*uxCell)
      if(proj>=-.2&&perp<=halfW+1e-8&&proj<bestProj){bestProj=proj;hitMob=m}
    }
    const maxLen=Math.max(36,Math.hypot(ex-x0,ey-y0))
    const open=ease((clock-b.start)/.18)
    const close=clamp((b.expires-clock)/.22)
    const sw=open*close
    if(sw<=.01)return
    const len=maxLen*ease((clock-b.start)/.16)
    const throb=1+.08*Math.sin(clock*28)
    const r0=16*sw*throb,r1=28*sw*throb
    ctx.save()
    ctx.translate(x0,y0)
    ctx.rotate(angle)
    // Layer 1: Wide outer ocean-blue luminescent mist aura
    beamEnvelope(len,r0*1.75,r1*1.95,clock,9,5.5,0)
    const auraGrad=ctx.createLinearGradient(0,-r1*2,0,r1*2)
    auraGrad.addColorStop(0,'#0e4eb800')
    auraGrad.addColorStop(.26,'#1f84f542')
    auraGrad.addColorStop(.5,'#75dcff78')
    auraGrad.addColorStop(.74,'#1f84f542')
    auraGrad.addColorStop(1,'#0e4eb800')
    ctx.fillStyle=auraGrad;ctx.fill()
    // Layer 2: Undulating pressurized main hydro body
    beamEnvelope(len,r0*1.08,r1*1.12,clock,14,4.2,1.1)
    const bodyGrad=ctx.createLinearGradient(0,-r1*1.15,0,r1*1.15)
    bodyGrad.addColorStop(0,'#176cd8aa')
    bodyGrad.addColorStop(.22,'#2baeffe0')
    bodyGrad.addColorStop(.5,'#d4f8fff5')
    bodyGrad.addColorStop(.78,'#2baeffe0')
    bodyGrad.addColorStop(1,'#176cd8aa')
    ctx.fillStyle=bodyGrad;ctx.fill()
    // Layer 3: Twin counter-phased helical high-pressure water ribbons
    for(const ph of [0,Math.PI]){
      ctx.beginPath()
      const seg=28
      for(let i=0;i<=seg;i++){
        const p=i/seg
        const x=len*p
        const env=(r0+(r1-r0)*p)*.92
        const y=Math.sin(p*11-clock*19+ph)*env
        if(i===0)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      stroke('#94eeffaa',4.6*sw)
      stroke('#ffffffdd',1.7*sw)
    }
    // Layer 4: Blazing pressurized white-cyan core
    beamEnvelope(len,r0*.42,r1*.38,clock,18,1.8,2.4)
    const coreGrad=ctx.createLinearGradient(0,-r1*.45,0,r1*.45)
    coreGrad.addColorStop(0,'#8deaff00')
    coreGrad.addColorStop(.3,'#dffaffcc')
    coreGrad.addColorStop(.5,'#ffffffff')
    coreGrad.addColorStop(.7,'#dffaffcc')
    coreGrad.addColorStop(1,'#8deaff00')
    ctx.fillStyle=coreGrad;ctx.fill()
    // Layer 5: Rushing perspective court pressure rings + spray flecks along beam axis
    const ringCount=5
    for(let i=0;i<ringCount;i++){
      const p=((clock*2.2+i/ringCount)%1)
      const rx=len*p
      const rr=(r0+(r1-r0)*p)*1.24
      ctx.save()
      ctx.globalAlpha*=(1-p*.55)*sw
      arc(rx,0,rr*.34,rr,0,tau,'#e6fbff',2.4*(1-p*.45))
      arc(rx,0,rr*.44,rr*1.12,-1.1,2.2,'#62caff',1.8*(1-p*.5))
      ctx.restore()
    }
    for(let i=0;i<14;i++){
      const p=((clock*2.9+i*.071)%1)
      const side=i%2?1:-1
      const rx=len*p
      const env=r0+(r1-r0)*p
      const ry=side*(env*(.95+.45*Math.sin(i*3.7+clock*14)))
      if(i%3===0)star(rx,ry,(3.5+2.5*Math.sin(i+clock*18))*sw,'#ffffff')
      else ray(rx,ry,Math.PI,(12+10*(i%2))*sw,1.9*sw,'#c4f4ffdd')
    }
    // Ornate Fontaine Judgement seal at palm nozzle
    drawCourtNozzle(clock,sw)
    ctx.restore()
    // Impact vortex on enemy currently under the beam ray and endpoint spray at 5x5 boundary
    if(hitMob){
      const hx=X(hitMob.x),hy=Y(hitMob.row)-10
      drawBeamSplash(hx,hy,clock,sw,38,.1)
      if(len>40&&Math.hypot(x0+ux*len-hx,y0+uy*len-hy)>42){
        drawBeamSplash(x0+ux*len,y0+uy*len,clock,sw,30,.55)
      }
    }else if(len>40){
      drawBeamSplash(x0+ux*len,y0+uy*len,clock,sw,30,.55)
    }
  }
  // Both layers follow the same event clock and board coordinates.
  const phase=(age,from,to)=>clamp((age-from)/(to-from))
  function smooth(p){return p*p*(3-2*p)}
  function haze(x,y,w,h,color){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(w,h)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=g
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  function cinders(age){
    for(let i=0;i<78;i++){
      const a=i*2.4+age*.31
      const d=64+i*73%240
      const x=d*Math.cos(a),y=d*Math.sin(a)*ch/cw-26*age
      const r=1.4+1.2*Math.sin(i*19+age*5)
      if(i%6===0){
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(i+age*3)
        polygon([-r*3,0,0,-r*2,r*5,-r*.5,r*.6,r],i%4?'#b00a09':'#ff4921','#ff702c',1)
        ctx.restore()
      }else if(i%7===0){
        glow(x,y,r*6,'#ff3300')
        ray(x,y,2.3,r*5,r*.7,'#ffbf51')
      }else oval(x,y,r,r*.72,i%3?'#ff4619':'#ffdcb0')
    }
  }
  function curtain(age){
    const p=phase(age,.06,.52)
    ctx.save()
    ctx.rotate(-.27)
    ctx.globalAlpha*=Math.sin(Math.PI*p)
    for(const side of [-1,1]){
      const y=side*(105-210*p)
      haze(0,y,390,34,'#ff2005ea')
      ray(-280*side,y,side===1?0:Math.PI,560,4,'#ff6326')
      ray(-220*side,y,side===1?0:Math.PI,420,1.6,'#ffdc88')
    }
    ctx.restore()
  }
  function risingMoon(age,y){
    const rise=smooth(phase(age,0,Musou.balemoonHitAt))
    // Leave space below the battle notice when the caster is in the first lane.
    const room=y-148
    const r=Math.min(86,room*.41)
    ctx.save()
    ctx.translate(0,18-(18+Math.min(143,room-r))*rise)
    ctx.globalAlpha*=ease(age/.55)*(1-phase(age,Musou.balemoonHitAt,Musou.balemoonDuration))
    haze(0,0,r*2.2,r*2.2,'#ff1a05f5')
    const disk=ctx.createRadialGradient(r*.26,-r*.36,0,0,0,r)
    for(const [at,c] of [[0,'#53001d'],[.5,'#ae001a'],[.82,'#fa2217'],[.97,'#ff682c'],[1,'#ffe297']])disk.addColorStop(at,c)
    oval(0,0,r,r,disk)
    ctx.save()
    ctx.clip()
    // Overlapping patches of lunar basalt and a hot crescent along the limb.
    for(let i=0;i<66;i++){
      const a=i*2.4,d=r*Math.sqrt(i/66)
      const x=Math.cos(a)*d,y=Math.sin(a)*d,b=r*(.035+.13*Math.sin(i*11)**2)
      ctx.beginPath()
      for(let j=0;j<16;j++){
        const t=j*tau/16,q=b*(1+.52*Math.sin(i+21*j)+.32*Math.cos(i*6+j*9))
        ctx.lineTo(x+q*Math.cos(t),y+q*Math.sin(t))
      }
      ctx.fillStyle=i%4?'#40001726':'#ff715521'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(0,0,r,.05,Math.PI*1.37)
    ctx.bezierCurveTo(-r*1.3,-r*.28,-r*.18,r*1.42,r,0)
    ctx.fillStyle='#ff732d76';ctx.fill()
    ctx.restore()
    arc(0,0,r,r,0,tau,'#ffba63',1.7)
    for(let i=0;i<3;i++){
      const angle=i*tau/3+age*.35
      arc(0,0,r+5,r+5,angle,1.61,'#ff6045',1)
      star(Math.cos(angle)*(r+5),Math.sin(angle)*(r+5),6,'#ffebac')
    }
    for(let i=0;i<5;i++){
      const x=r*(i%2?1:-1)+r*.24*Math.sin(age+i*4)
      const y=r*(.19*i+.05)
      polygon([x-r*.82,y,x,y-4,x+r*.94,y-7,x+r*.19,y+4],'#3f00186e')
    }
    ctx.restore()
  }
  function balemoonGround({age,x,y}){
    const hit=Musou.balemoonHitAt
    const impact=phase(age,hit,Musou.balemoonDuration)
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=ease(age/.24)*(1-impact)
    haze(0,0,620,400,'#24000bd9')
    ctx.save()
    ctx.beginPath()
    ctx.rect(left-x,topY-y,cw*stage.cols,ch*stage.rows)
    ctx.clip()
    ctx.globalAlpha=ease((age-.08)/.34)*(1-impact)
    ctx.beginPath()
    ctx.ellipse(0,0,2*cw,2*ch,0,0,tau)
    ctx.fillStyle=impact?'#f2221366':'#fa371422'
    ctx.fill()
    ctx.strokeStyle=impact?'#ffb35e':'#ff86649c'
    ctx.lineWidth=2.5
    ctx.stroke()
    ctx.restore()
    risingMoon(age,y)
    if(age<.52)curtain(age)
    if(age<Musou.balemoonSnapAt)closingBlades(age)
    else if(age<hit)crossCut(phase(age,Musou.balemoonSnapAt,hit))
    ctx.restore()
  }
  function flareWing(age,scale){
    const spread=ease((age-.36)/.29)
    if(!spread)return
    ctx.save()
    ctx.scale(scale*spread,scale*spread)
    ctx.rotate(.24*(1-spread)+.06*Math.sin(age*8))
    haze(-237,-72,425,220,'#ee1502a0')
    // Each flight feather bends away from the shoulder at a different rate.
    for(let i=0;i<7;i++){
      ctx.save()
      ctx.rotate((.61-i*.161)*spread+.05*Math.sin(i+age*9))
      const len=(585-i*39)*(1+.1*Math.sin(i*3.5+age*8))
      const fill=ctx.createLinearGradient(-len,0,0,0)
      fill.addColorStop(0,'#25020b')
      fill.addColorStop(.38,i%2?'#68040a':'#a31008')
      fill.addColorStop(.85,'#fc4012')
      fill.addColorStop(1,'#fff3ad')
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.bezierCurveTo(-126,-107,-len*.74,-10,-len,-121)
      ctx.quadraticCurveTo(-len*.83,-16,-len*.53,-8)
      ctx.lineTo(-len*.67,2)
      ctx.quadraticCurveTo(-len*.5,28,0,0)
      ctx.fillStyle=fill;ctx.fill();stroke('#ff4b1b',2)
      ctx.beginPath()
      ctx.moveTo(-45,-9)
      ctx.quadraticCurveTo(-len*.5,-52,-len*.84,-69)
      stroke('#ff782a',2)
      polygon([-len*.24,-27,-len*.68,-54,-len*.47,-28,-len*.56,-32],i%2?'#ff501a':'#ffdc79')
      if(i%2)glow(-len*.6,-48,17+9*Math.sin(age*15+i),'#ff4804')
      ctx.restore()
    }
    glow(-143,-42,72+90*(1-spread),'#ff4200')
    ctx.restore()
  }
  function moonBlade(side,p){
    ctx.save()
    ctx.scale(side,1)
    ctx.translate(1000-453*p,171+55*p)
    haze(0,0,348,108,'#ff3700')
    glow(0,0,155,'#ff3600')
    ctx.rotate(-.26-.42*p)
    const blade=ctx.createLinearGradient(0,-760,0,0)
    blade.addColorStop(0,'#40010b')
    blade.addColorStop(.45,'#da1a05')
    blade.addColorStop(1,'#ff9318')
    polygon([0,28,-110,-217,-71,-192,-86,-363,0,-766,75,-375,54,-232,116,-267],blade,'#ff6030',4)
    polygon([0,-751,8,-388,64,-346,32,-479],'#ff681e')
    polygon([0,-751,-85,-363,-45,-302,-61,-397],'#ffb633')
    polygon([0,-519,56,-336,0,-202,-52,-332],'#ffce50','#ff641a',7)
    polygon([0,-463,35,-339,0,-248,-32,-339],'#ffffde')
    polygon([-135,-388,0,-230,125,-376,0,-152],'#4b0010','#ff7936',4)
    polygon([-68,-157,0,-98,75,-155,0,-8],'#fff6ad')
    polygon([0,0,267,-213,123,-33],'#b01106','#ff8028',2)
    ctx.globalCompositeOperation='lighter'
    haze(0,-328,128,284,'#ff6c0b')
    glow(0,-60,95,'#ff4200')
    ctx.restore()
  }
  function closingBlades(age){
    const close=smooth(phase(age,.91,1.33))
    if(!close)return
    ctx.save()
    ctx.globalAlpha*=ease(close*4)
    ctx.scale(.29,.29)
    for(const side of [-1,1])moonBlade(side,close)
    ctx.restore()
    if(age<1.21)return
    const lock=phase(age,1.21,Musou.balemoonSnapAt)
    ctx.save()
    ctx.globalAlpha*=ease(lock)
    haze(0,0,220,160,'#ff2203bb')
    for(const a of [.68,-.68]){
      ctx.save()
      ctx.rotate(a)
      for(const side of [-1,1]){
        const gap=(1-lock)*65*side
        polygon([-260,gap,-64,gap-12*side,0,gap-35*side,64,gap-12*side,260,gap,56,gap,0,gap-15*side,-56,gap],'#890c04','#ff6612',5)
        stroke('#ffe28a',1.5)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  function crossCut(p){
    const open=ease(p/.34)
    const flare=phase(p,.72,1)**2
    haze(0,0,385,264,'#ae0e08')
    ctx.save()
    ctx.scale(1,ch/cw)
    for(const side of [-1,1])for(const up of [-1,1]){
      ctx.save()
      ctx.scale(side,up)
      for(const a of [.61,.96]){
        ctx.save()
        ctx.rotate(a)
        const reach=365*open,w=6+flare*24
        polygon([0,-w,reach*.75,-w*4,reach,0,reach*.75,w*4,0,w],'#da070447')
        polygon([0,-w*.42,reach*.36,-w,reach*.32,-w*.5,reach*.59,-w*2,reach,0,reach*.58,w*1.2,reach*.28,w*.52,0,w*.18],'#ff2e12')
        polygon([0,-2,reach*.58,-3,reach,0,0,2],'#fff3ca')
        ctx.restore()
      }
      ctx.restore()
    }
    ctx.restore()
    glow(0,0,70+flare*155,'#ff2e0e')
    star(0,0,38+flare*115,'#fff7da')
  }
  function shatter(p){
    const travel=ease(p),fade=1-p
    ctx.save()
    ctx.globalAlpha=fade
    haze(0,0,320,232,'#fb1905bd')
    if(p<.24)glow(0,0,242*(1-p/.24),'#ff7c26')
    for(let i=0;i<44;i++){
      const a=i*2.4
      const d=42+(90+(i*71)%240)*travel
      const length=(68+(i*43)%145)*fade
      const w=(3+(i%5)**2*.73)*fade
      ctx.save()
      ctx.translate(Math.cos(a)*d,Math.sin(a)*d*ch/cw)
      ctx.rotate(a)
      polygon([-length*.22,0,0,-w,length,0,length*.18,w*.22,length*.29,w*.6,0,w],i%3?'#ec1808':'#6b020b','#ff8738',1)
      ray(0,0,0,length*.73,w*.47,'#ffdf91')
      ctx.translate(-d*.28,10)
      ctx.rotate(i+travel*5)
      polygon([-w,0,0,-w*.58,w*2,-w*.26,w*.5,w],i%2?'#54000a':'#ff3009','#ffcd76',1)
      ctx.restore()
    }
    for(const a of [-.57,.57]){
      ctx.save()
      ctx.rotate(a)
      for(let i=0;i<2;i++){
        ctx.scale(-1,1)
        polygon([22,0,120,-16*fade,340,-2,98,12*fade],'#a0000e','#ff3920',2)
        ray(40,0,0,290,4*fade,'#ffae53')
      }
      ctx.restore()
    }
    ctx.restore()
  }
  function paintBalemoon({age,t,x,y}){
    const {balemoonHitAt:hit,balemoonDuration:end}=Musou
    const action=BattlePoses.special('balemoon',t)
    const impact=phase(age,hit,end)
    const height=116*unitScale,foot=41*unitScale
    ctx.save()
    ctx.translate(x,y)
    if(age>=hit)shatter(impact)
    ctx.globalAlpha=ease(age/.16)*(1-impact)
    cinders(age)
    ctx.globalAlpha=1-phase(impact,.55,1)
    oval(0,foot,34,6,'#20000da0')
    if(action==='张翼'){
      ctx.save()
      ctx.translate(-height*.1,foot-height*.61)
      flareWing(age,height/414)
      ctx.restore()
    }
    battlePose('arlecchino',action,height,0,foot)
    if(action==='嘘声'){
      const gx=-height*.086,gy=foot-height*.68
      glow(gx,gy,12,'#ef1012')
      star(gx,gy,7,'#fff1ae')
    }
    if(age>=hit)label('如月长存',0,-83-14*impact,25,'#ffedcd')
    ctx.restore()
  }
  function enemyIntent(g,m,c){
    const e=enemies[m.kind],x=X(m.x),y=Y(m.row)
    const support=['repair','area','self'].includes(c.shape)
    const color=support?'#ffdd70':e.air?'#c58aff':'#ff7253'
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,topY,cw*g.stage.cols,ch*g.stage.rows)
    ctx.clip()
    if(c.shape==='line'){
      const w=e.reach*cw
      box(x-w,y-ch*.42,w,ch*.84,9,color+'44',color,2)
      for(let i=1;i<w/34;i++){
        const u=x-34*i
        polygon([u+9,y-9,u,y,u+9,y+9],color+'99')
      }
    }else if(c.shape==='tile'||c.shape==='repair'){
      const p=c.target||c,tx=X(p.x),ty=Y(p.row)
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);stroke(color,2)
      if(c.shape==='tile'){
        const h=ch*(1+c.spread*2)
        box(tx-cw/2+2,ty-h/2+2,cw-4,h-4,8,color+'38',color,2.5)
      }
      seal(tx,ty,34,color,g.time*3,.85)
    }else if(c.shape==='area'){
      box(x-1.5*cw,y-1.5*ch,3*cw,3*ch,10,color+'24',color,2)
    }
    arc(x,y+22,43,16,-Math.PI/2,tau*clamp(1-c.left/e.cast),color,4)
    ctx.restore()
  }
  function enemyStrike(f,t){
    const dx=X(f.fromX)-X(f.x),dy=Y(f.fromRow)-Y(f.row),k=f.style
    const support=['repair','gear','flash'].includes(k)
    const metal=support||enemies[k]?.mechanical
    const color=metal?'#ffbc48':k==='bubbleStallion'?'#d092ff':k==='galeRogue'?'#41f8bf':k==='ballOctopus'?'#ff7164':'#47ccff'
    const fade=1-t,r=ease(t)
    if(support){
      seal(0,0,18+32*r,color,t*4,1)
      if(k==='repair')label('补甲',0,-42-22*r,17,'#ffef95')
    }else if(k==='taintedSpout'||k==='taintedCrusher'||k==='geoProbe'){
      const dir=k==='geoProbe'?1:-1
      for(let i=-1;i<=1;i++)ray(i*19,dir*40,-dir*Math.PI/2,95*fade,11*fade,color)
      arc(0,21,60*r,18*r,0,tau,color,5*fade)
    }else if(k==='tideRogue'||k==='galeRogue'||k==='ballOctopus'){
      ctx.beginPath();ctx.moveTo(dx,dy-18);ctx.quadraticCurveTo(dx*.35,65,0,-24)
      stroke(color,13*fade);stroke('#ffffff',3*fade)
    }else{
      const angle=Math.atan2(dy,dx),len=Math.hypot(dx,dy)
      ray(0,0,angle,len,9*fade,color)
      ray(0,0,angle,len,2*fade,'#ffffff')
    }
    star(0,0,26*fade,'#fff8d6')
    burst(t,47,color,8)
  }
  function teaTreat(kind){
    const gold='#f3b451',ink='#47365e'
    oval(0,15,25,6,'#effcff');stroke(ink,1.8)
    arc(0,14,22,4,0,Math.PI,gold,2)
    if(kind==='cake'){
      for(const [y,w] of [[-4,21],[-18,14]]){
        box(-w,y,w*2,17,4,'#ffcc99',ink,2)
        box(-w,y+7,w*2,4,1,'#da405a')
        oval(0,y,w,5,'#fff6dc');stroke('#c5756e',1.3)
        for(let i=-2;i<=2;i++)oval(i*w*.4,y+2,w*.21,4+(i%2===0?2:0),'#fffbea')
        oval(w*.57,y-3,3.8,4.6,'#ff3955')
      }
      oval(-4,-24,6,7,'#ef294a');stroke(ink,1.2)
      oval(-6,-26,1.7,2,'#ffc5b3')
      polygon([-5,-30,-11,-35,-4,-33,2,-36,0,-30],'#57bd7a')
    }else if(kind==='tea'){
      arc(17,0,8,7,0,tau,ink,6)
      arc(17,0,8,7,0,tau,gold,3)
      box(-9,10,18,4,2,gold,ink,1)
      ctx.beginPath();ctx.moveTo(-18,-8);ctx.bezierCurveTo(-18,20,18,20,18,-8)
      ctx.closePath();ctx.fillStyle='#fffaf2';ctx.fill();stroke(ink,2)
      oval(0,-8,18,5,'#bc5734');stroke(gold,2.5)
      diamond(0,2,5,'#4183db')
      for(const x of [-5,5]){
        ctx.beginPath();ctx.moveTo(x,-17);ctx.bezierCurveTo(x+8,-24,x-8,-23,x,-31)
        stroke('#fffee8',2.6)
      }
    }else{
      for(const [y,color] of [[5,'#ff92b8'],[-10,'#82e5cd']]){
        box(-16,y-7,32,15,7,color,ink,2)
        box(-17,y-2,34,5,2,'#fff3cd','#9b6683',1)
        oval(-5,y-5,5,1.4,'#fffaf6')
      }
    }
  }
  function revelryField(x,y,clock,age,fade){
    const rx=1.5*cw,ry=1.5*ch
    ctx.save()
    ctx.beginPath();ctx.rect(left,topY,cw*stage.cols,ch*stage.rows);ctx.clip()
    ctx.translate(x,y)
    ctx.globalAlpha*=fade
    const wash=ctx.createRadialGradient(0,0,0,0,0,rx)
    wash.addColorStop(0,'#4080fc18');wash.addColorStop(1,'#2588f588')
    oval(0,0,rx,ry,wash)
    stroke('#316ed2',6);stroke('#fff1bf',2.6)
    arc(0,0,rx-9,ry-9,0,tau,'#b1ffff',1.8)
    for(let i=0;i<48;i++){
      const a=i*tau/48+clock*.14
      const px=(rx-5)*Math.cos(a),py=(ry-5)*Math.sin(a)
      if(i%4===0)star(px,py,7,'#ffed98')
      else oval(px,py,2,2,'#eeffff')
    }
    if(age!=null){
      for(let i=0;i<20;i++){
        const a=i*2.4+clock*.11,p=(i*.618+clock*.46)%1
        const bx=Math.cos(a)*rx*.79,by=Math.sin(a)*ry*.71-24*p
        const size=(3+i%6)*Math.sin(p*Math.PI)
        oval(bx,by,size,size,'#9feeff42');stroke('#d7ffffb5',1)
        star(bx-size*.43,by-size*.53,size*.64,'#fff')
      }
      const open=ease(age/.56)
      const side=y-ry<topY?1:-1
      const tray=y+ry>topY+ch*stage.rows?-1:1
      for(const [kind,dx,dy] of [['cake',0,side],['tea',-.86,tray*.44],['macaron',.86,tray*.44]]){
        const sx=dx*rx*open,sy=dy*(ry-21)*open+4*Math.sin(clock*3+dx*4)
        if(x+sx<left+22||x+sx>X(stage.cols)-22)continue
        ctx.save()
        ctx.translate(sx,sy)
        const scale=open*((dx===0?1.1:.86)+.35*(1-phase(age,.6,1.3)))
        ctx.scale(scale,scale)
        oval(0,-3,36,36,'#4896e3c2');stroke('#e8fffa',1.7)
        arc(0,-3,31,31,3.67,.86,'#ffffff',3)
        teaTreat(kind)
        star(24,-23,7+3*Math.sin(clock*4),'#fff3b2')
        ctx.restore()
      }
    }
    ctx.restore()
  }
  function revelryBehind(g){
    for(const u of g.units)if(u.kind==='furina'&&u.revelryUntil>g.time){
      const remaining=u.revelryUntil-g.time
      revelryField(X(u.x),Y(u.row),g.time,heroes.furina.revelryDuration-remaining,clamp(remaining/.45))
    }
  }
  // Subtle, ephemeral amber rose phantom that shimmers softly without obscuring enemies.
  function drawAmberRoseGhost(cx,cy,size,open,spin,roseAlpha){
    if(size<=1||open<=0||roseAlpha<=.005)return
    ctx.save()
    ctx.translate(cx,cy)
    ctx.globalAlpha*=roseAlpha
    glow(0,0,size*1.45,'#e08c1e')
    const drawPetal=(r,w,c0,c1,c2,edge)=>{
      const g=ctx.createLinearGradient(0,0,0,-r)
      g.addColorStop(0,c0)
      g.addColorStop(.55,c1)
      g.addColorStop(1,c2)
      ctx.beginPath()
      ctx.moveTo(0,-r*.06)
      ctx.bezierCurveTo(-w*1.1,-r*.38,-w*1.02,-r*.92,-w*.18,-r*.98)
      ctx.quadraticCurveTo(0,-r*.82,w*.18,-r*.98)
      ctx.bezierCurveTo(w*1.02,-r*.92,w*1.1,-r*.38,0,-r*.06)
      ctx.closePath()
      ctx.fillStyle=g
      ctx.fill()
      stroke(edge,.9)
    }
    // Outer sheer tier (5 wide petals).
    ctx.save()
    ctx.rotate(spin*.12)
    for(let i=0;i<5;i++){
      ctx.save()
      ctx.rotate(i*tau/5)
      drawPetal(size*(.58+.46*open),size*.44,'rgba(168,78,10,.20)','rgba(232,140,26,.18)','rgba(255,222,130,.24)','rgba(255,238,184,.58)')
      ctx.restore()
    }
    ctx.restore()
    // Middle sheer tier (5 cupped petals offset by 36°).
    ctx.save()
    ctx.rotate(Math.PI/5-spin*.18)
    for(let i=0;i<5;i++){
      ctx.save()
      ctx.rotate(i*tau/5)
      drawPetal(size*(.42+.34*open),size*.33,'rgba(192,94,14,.24)','rgba(244,162,38,.22)','rgba(255,234,158,.28)','rgba(255,244,204,.66)')
      ctx.restore()
    }
    ctx.restore()
    // Inner sheer spiral tier (5 delicate petals).
    ctx.save()
    ctx.rotate(Math.PI/10+spin*.26)
    for(let i=0;i<5;i++){
      ctx.save()
      ctx.rotate(i*tau/5)
      drawPetal(size*(.27+.22*open),size*.22,'rgba(214,116,18,.28)','rgba(250,186,58,.26)','rgba(255,246,198,.32)','rgba(255,250,224,.72)')
      ctx.restore()
    }
    ctx.restore()
    // Whisper-soft amber spiral core & gentle glint.
    arc(0,0,size*.14,size*.14,spin,tau*.78,'rgba(255,234,164,.68)',1.25)
    oval(0,0,size*.07,size*.07,'rgba(255,244,204,.55)')
    star(0,0,size*.18*open,'rgba(255,250,232,.72)')
    ctx.restore()
  }
  // Shell descends diagonally from high behind Navia and slams forward into the 1.5-cell zone.
  function drawNaviaSalvo(t){
    const startX=-cw*1.15,startY=-ch*2.25
    const impactX=cw*.80,impactY=8
    // Stage 1: High rear muzzle flash & accelerating plunging cannon shell (t: 0..0.27).
    if(t<.20){
      const fp=t/.20
      const mf=1-fp
      ctx.save()
      ctx.translate(startX,startY)
      ctx.globalAlpha*=mf*.65
      glow(0,0,46*mf+10,'#ffae33')
      star(0,0,22*mf+4,'#fff7d6')
      ctx.restore()
    }
    if(t<=.28){
      const p=clamp(t/.26)
      // Slight downward acceleration for a weighty aerial slam.
      const accel=q=>q*q*.35+q*.65
      const pos=q=>{
        const a=accel(q)
        return [startX+(impactX-startX)*a,startY+(impactY-startY)*a-Math.sin(a*Math.PI)*24]
      }
      // Long glowing amber comet trail stretching down from high rear sky.
      const tail=Math.max(0,p-.72)
      const steps=16
      const pts=[]
      for(let i=0;i<=steps;i++)pts.push(pos(tail+(p-tail)*(i/steps)))
      ctx.beginPath()
      ctx.moveTo(pts[0][0],pts[0][1])
      for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
      stroke('rgba(232,130,18,.26)',16)
      stroke('rgba(255,196,68,.55)',7.5)
      stroke('#fff7dc',2.6)
      // Angled supersonic air rings & amber ember motes along the plunge path.
      const [sx,sy]=pos(p)
      const [px,py]=pos(Math.max(0,p-.04))
      const ang=Math.atan2(sy-py,sx-px)
      for(let i=1;i<=3;i++){
        const q=p-i*.16
        if(q<0)continue
        const [rx,ry]=pos(q)
        ctx.save()
        ctx.translate(rx,ry)
        ctx.rotate(ang+Math.PI/2)
        ctx.globalAlpha*=(1-i*.26)*.65
        arc(0,0,10+i*4.5,3.5+i*1.4,0,tau,'#ffe7a2',1.6)
        ctx.restore()
        diamond(rx+((i%2)?-8:8),ry+((i%2)?6:-6),3.6-i*.5,'rgba(255,234,162,.75)')
      }
      // Heavy streamlined brass-and-amber shell oriented down its dive angle.
      ctx.save()
      ctx.translate(sx,sy)
      ctx.rotate(ang)
      glow(0,0,30,'#ffaa22')
      polygon([-22,-5,-2,-7,20,0,-2,7,-22,5],'#ffd262','#fff6d6',1.4)
      polygon([-12,-5.5,-4,-6.5,-4,6.5,-12,5.5],'#7d3808','#ffe398',1)
      polygon([-22,-5,-28,-9.5,-18,-1.5],'#e88d18')
      polygon([-22,5,-28,9.5,-18,1.5],'#e88d18')
      // Crisp bright Mach shock tip leading the nosecone.
      arc(15,0,7,11,-Math.PI*.48,Math.PI*.96,'rgba(255,248,220,.88)',2)
      star(18,0,10,'#ffffff')
      ctx.restore()
    }
    // Stage 2: 1.5-cell grounded impact shockwave & shimmering ephemeral amber rose.
    if(t>=.24){
      const bt=clamp((t-.24)/.76)
      // Expanding ground-perspective shockwave ellipses covering 0..1.5*cw (no hard box outline).
      const w1=ease(clamp(bt/.36))
      const groundGlow=Math.max(0,1-bt/.42)
      if(groundGlow>0){
        oval(impactX,impactY,cw*(.42+.36*w1),ch*(.26+.22*w1),'rgba(248,168,42,'+(.22*groundGlow).toFixed(3)+')')
      }
      arc(impactX,impactY,cw*(.18+.64*w1),ch*(.10+.36*w1),0,tau,'rgba(240,148,24,'+(.72*(1-w1)).toFixed(3)+')',6*(1-w1)+.8)
      arc(impactX,impactY,cw*(.10+.54*w1),ch*(.06+.29*w1),0,tau,'rgba(255,242,188,'+(.82*(1-w1)).toFixed(3)+')',2.6*(1-w1)+.5)
      // Impact burst flash & upward amber spark/shard spray.
      if(bt<.36){
        const ft=bt/.36
        ctx.save()
        ctx.translate(impactX,impactY)
        glow(0,0,74*(1-ft)+12,'#ffaa22')
        burst(ft,92,'#f7b33a',10)
        shards(ft,72,'#ffc048',6)
        ctx.restore()
      }
      // Single ethereal amber rose ghost shimmering gently, then fading away.
      const open=ease(clamp((bt-.05)/.34))
      const env=Math.sin(Math.pow(bt,.75)*Math.PI)
      const shimmer=.86+.14*Math.sin(bt*tau*2.4)
      const roseAlpha=.54*env*shimmer
      drawAmberRoseGhost(impactX,-12,48*(.86+.16*open),open,bt*.7,roseAlpha)
      // 6 delicate sheer amber petals slowly drifting & fading.
      for(let i=0;i<6;i++){
        const a=i*1.05+bt*1.5+.3
        const r=(.22+.78*ease(bt))*(cw*.62)
        const px=impactX+Math.cos(a)*r
        const py=impactY-6+Math.sin(a)*r*.48-Math.sin(bt*Math.PI)*28+bt*bt*22
        const ps=(8+(i%2)*2.5)*(1-bt*.45)
        ctx.save()
        ctx.translate(px,py)
        ctx.rotate(a+bt*2.8)
        ctx.globalAlpha*=.48*env
        ctx.beginPath()
        ctx.moveTo(0,-ps*.14)
        ctx.bezierCurveTo(-ps*.85,-ps*.5,-ps*.7,-ps*1.04,0,-ps*.9)
        ctx.bezierCurveTo(ps*.7,-ps*1.04,ps*.85,-ps*.5,0,-ps*.14)
        ctx.fillStyle=i%2?'rgba(235,134,22,.58)':'rgba(255,204,76,.62)'
        ctx.fill()
        stroke('rgba(255,242,190,.75)',.75)
        ctx.restore()
      }
    }
  }
  function drawSinger(s,clock){
    const img=islandSheets.singer
    if(!img||!img.naturalWidth)return
    const fw=Math.floor(img.naturalWidth/2),fh=img.naturalHeight
    const since=clock-s.lastHeal
    const singing=since>=0&&since<.58
    const bob=Math.sin(clock*3.6+s.id)*4.5
    const x=X(s.x),y=Y(s.row)
    const p=clamp(1-(s.nextHeal-clock)/heroes.furina.singerPeriod)
    const scale=.20
    const w=fw*scale,h=fh*scale
    ctx.save()
    ctx.translate(x,y)
    // Soft aqua water-ring pedestal & 2s healing cadence ring.
    oval(0,30,24,5.5,'#0f3b7055')
    arc(0,29,24,5.5,0,tau,'#9beeffa8',1.6)
    arc(0,29,28,7,-Math.PI/2,tau*p,'#ffe8a3cc',2.2)
    haze(0,-20+bob,w*.88,h*.75,singing?'#98f2ff99':'#66c8ff66')
    if(singing){
      const sp=since/.58
      arc(0,-18+bob,24+28*ease(sp),16+18*ease(sp),0,tau,'rgba(176,244,255,'+(1-sp).toFixed(3)+')',2.6)
      arc(0,-18+bob,18+22*ease(sp),12+14*ease(sp),0,tau,'rgba(255,244,196,'+((1-sp)*.85).toFixed(3)+')',1.5)
    }
    ctx.drawImage(img,singing?fw:0,0,fw,fh,-w/2,-20+bob-h/2,w,h)
    ctx.restore()
  }
  function draw(g){
    const clock=g.time
    // Overload and charge indicators.
    for(const u of g.units){
      if(u.kind==='chevreuse'&&u.overloadUntil>clock){
        const x=X(u.x),y=Y(u.row)
        ctx.save()
        ctx.beginPath();ctx.rect(left,topY,cw*g.stage.cols,ch*g.stage.rows);ctx.clip()
        box(x-1.5*cw+3,y-1.5*ch+3,3*cw-6,3*ch-6,14,'#ff6a3a18','#ffb06299',2)
        ctx.restore()
      }
      if(u.kind==='furina'&&u.revelryAt!=null){
        const x=X(u.x),y=Y(u.row)
        const p=clamp(1-(u.revelryAt-clock)/heroes.furina.revelryDelay)
        arc(x,y-8,32,32,-Math.PI/2,tau*p,'#ffe075',3.4)
        glow(x,y-8,26+16*p,'#ffd875')
      }
      if(u.kind==='neuvillette'&&u.chargeState==='charge'){
        const x=X(u.x),y=Y(u.row)
        const p=clamp(1-u.chargeLeft/heroes.neuvillette.chargeTime)
        seal(x,y+14,40+20*p,'#4ab4ff',clock*3.1,.38)
        seal(x,y+14,28+14*p,'#b6eeff',-clock*4.2,.38)
        arc(x,y-8,32,32,-Math.PI/2,tau*p,'#bceeff',3.2)
        glow(x+32,y-12,18+24*p,'#7bd8ff')
        star(x+32,y-12,8+10*p,'#ffffff')
      }
    }
    for(const b of g.bubbles){
      const p=clamp((clock-b.start)/Math.max(.05,b.flight))
      const x=X(b.fromX)+(X(b.toX)-X(b.fromX))*p
      const y=Y(b.fromRow)+(Y(b.toRow)-Y(b.fromRow))*p-Math.sin(p*Math.PI)*(b.step<0?55:76)
      ctx.save()
      glow(x,y,24,'#6ecbff')
      oval(x,y,15,15,'#87dfffbb')
      stroke('#e8faff',2.2)
      oval(x-5,y-5,4,3,'#ffffff')
      ctx.restore()
    }
    for(const s of g.salons)drawSalon(s,clock)
    if(g.singers)for(const s of g.singers)drawSinger(s,clock)
    for(const b of g.beams)drawBeam(g,b,clock)
    for(const f of g.ftFx){
      const t=clamp((clock-f.start)/f.duration),r=ease(t)
      const x=X(f.x),y=Y(f.row)
      ctx.save()
      ctx.translate(x,y)
      ctx.globalAlpha=clamp((1-t)*2.2)
      switch(f.kind){
        case 'returningTide':returningTide(y,clock-f.start);break
        case 'enemyStrike':enemyStrike(f,t);break
        case 'charlotte':
          ctx.beginPath();ctx.rect(left-x,topY-y,cw*g.stage.cols,ch*g.stage.rows);ctx.clip()
          box(-1.5*cw,-1.5*ch,3*cw,3*ch,12,'#bdf4ff44','#e4fbff',3)
          star(0,0,70*(1-t)+16,'#ffffff')
          shards(t,120,'#80ecff',14)
          break
        case 'navia':
          drawNaviaSalvo(t)
          break
        case 'clorindeShot':{
          const dx=X(f.tx)-x
          const dist=Math.max(48,Math.abs(dx))
          const ang=dx>=0?0:Math.PI
          glow(0,0,18*(1-t),'#a87dff')
          ray(0,0,ang,dist,5.5*(1-t),'#9b6bff')
          ray(0,0,ang,dist,2.2*(1-t),'#ffffff')
          star(Math.cos(ang)*dist,0,20*(1-t),'#f0e2ff')
          break
        }
        case 'clorindePierce':{
          const endX=f.toX!=null?(X(f.toX)-x):cw*((f.range??3)+.55)
          const dir=endX>=0?1:-1
          const absLen=Math.abs(endX)
          const front=ease(t/.26)
          const curLen=absLen*front
          const fade=1-t
          const seed=Math.floor(t*30)
          // High-energy straight piercing core ray behind the jagged bolt
          glow(curLen*dir*.5,0,54*fade,'#7c3eff')
          ray(0,0,dir>0?0:Math.PI,curLen,16*fade,'#8a4fff88')
          ray(0,0,dir>0?0:Math.PI,curLen,5.5*fade,'#fff7ff')
          // Main jagged lightning bolt (18 segments, 3 layered electro strokes)
          const seg=18
          const pts=[]
          for(let i=0;i<=seg;i++){
            const p=i/seg
            const lx=curLen*dir*p
            const amp=(i===0||i===seg)?0:(18+12*Math.sin(p*Math.PI))*fade
            const ly=(Math.sin(i*4.3+seed*2.1)*.62+Math.cos(i*2.7-seed*1.7)*.38)*amp
            pts.push([lx,ly])
          }
          const traceBolt=list=>{
            ctx.beginPath()
            ctx.moveTo(list[0][0],list[0][1])
            for(let i=1;i<list.length;i++)ctx.lineTo(list[i][0],list[i][1])
          }
          traceBolt(pts);stroke('rgba(108,44,255,'+(.56*fade).toFixed(3)+')',20*fade+2)
          traceBolt(pts);stroke('#c99dff',7.5*fade+1)
          traceBolt(pts);stroke('#ffffff',2.8*fade+.6)
          // 3 forked jagged sub-arcs branching off the main bolt
          for(const [idx,sign,lenF] of [[4,-1,.26],[9,1,.30],[13,-1,.22]]){
            const base=pts[Math.min(idx,pts.length-1)]
            const sub=[]
            for(let j=0;j<=5;j++){
              const sp=j/5
              const bx=base[0]+dir*absLen*lenF*sp*front
              const by=base[1]+sign*(sp*44+Math.sin(j*3.9+seed+idx)*11*sp)*fade
              sub.push([bx,by])
            }
            traceBolt(sub);stroke('#b27affcc',4.2*fade+.5)
            traceBolt(sub);stroke('#f8f0ff',1.4*fade+.3)
          }
          // Origin & leading-tip electro impact flares + crackling sparks
          star(0,0,28*fade,'#f3e5ff')
          star(curLen*dir,0,42*fade,'#ffffff')
          glow(curLen*dir,0,48*fade,'#a26bff')
          for(let i=0;i<10;i++){
            const p=((i*.11+t*.6)%1)
            const sx=curLen*dir*p
            const sy=Math.sin(i*5.3+seed)*28*fade
            star(sx,sy,(4+4*(i%2))*fade,'#e8d4ff')
          }
          break
        }
        case 'bondSlash':{
          const w=cw*f.range
          arc(0,0,w*r,46,-1.1+r*.4,2.2,f.powered?'#ff3648':'#ffd5b8',f.powered?14:8)
          if(f.powered)arc(0,0,w*r*.9,42,-1.1+r*.4,2.1,'#fff0e0',3)
          break
        }
        case 'revelry':
          ctx.beginPath();ctx.rect(left-x,topY-y,cw*g.stage.cols,ch*g.stage.rows);ctx.clip()
          arc(0,0,cw*1.5*r,ch*1.5*r,0,tau,'#efffff',5*(1-t))
          for(let i=0;i<32;i++){
            const a=i*2.4,d=r*(.58+.36*Math.sin(i*3.9)**2)
            const px=Math.cos(a)*d*1.5*cw,py=Math.sin(a)*d*1.5*ch
            if(i%3)gemShard(px,py,8*(1-t),i+t*5,i%2?'#ff9baa':'#67defc')
            else star(px,py,12*(1-t),'#fff7a8')
          }
          label('万众狂欢 +75% · 治疗 +30%',0,f.row===stage.rows-1?-49:63+t*9,16,'#fff0a8')
          break
        case 'furinaSwitch':{
          const white=f.form==='pneuma'
          glow(0,-6,62*(1-t)+14,white?'#9eeeff':'#2d6cff')
          arc(0,18,cw*(.2+.55*r),ch*(.12+.32*r),0,tau,white?'#fff2b8':'#5cc8ff',4*(1-t)+.8)
          arc(0,18,cw*(.12+.42*r),ch*(.08+.24*r),0,tau,white?'#b8f6ff':'#a0b8ff',2.4*(1-t)+.5)
          shards(t,68,white?'#b8f6ff':'#4c8eff',10)
          label(white?'白芙 · 众水的歌者':'黑芙 · 孤心沙龙',0,-52-t*14,16,white?'#e8fbff':'#b8d8ff')
          break
        }
        case 'singerIn':
          glow(0,-12,48*(1-t)+8,'#8beaff')
          arc(0,14,44*r,18*r,0,tau,'#d8fbff',3*(1-t)+.5)
          burst(t,52,'#a8f4ff',8)
          break
        case 'singerOut':
          arc(0,-6,38*r,22*r,0,tau,'#9ee6ff',3*(1-t))
          burst(t,42,'#b8efff',6)
          break
        case 'singerHeal':{
          if(f.fromX!=null){
            const fx0=X(f.fromX)-x,fy0=Y(f.fromRow)-y-16
            const q=ease(clamp(t/.45))
            const cx=fx0*(1-q),cy=fy0*(1-q)-Math.sin(q*Math.PI)*28
            glow(cx,cy,18*(1-t)+6,'#8eeeff')
            star(cx,cy,10*(1-t)+3,'#fff8d6')
            if(t<.48){
              ctx.beginPath()
              ctx.moveTo(fx0,fy0)
              ctx.quadraticCurveTo(fx0*.5,fy0*.5-32,0,-4)
              stroke('rgba(164,242,255,'+(.42*(1-t/.48)).toFixed(3)+')',2.5)
            }
          }
          arc(0,18,34*r,13*r,0,tau,'#a8f6ff',2.6*(1-t)+.4)
          for(let i=0;i<3;i++){
            const px=(i-1)*16,py=-8-t*28-(i%2)*8
            star(px,py,6*(1-t),'#fff6c8')
          }
          break
        }
        case 'bubbleBurst':
          arc(0,0,cw*.55*r,ch*.55*r,0,tau,'#9beeff',5*(1-t))
          burst(t,60,'#a6f3ff',10)
          break
        case 'seaBubble':
          arc(0,0,26*r,26*r,0,tau,'#a0e8ff',3*(1-t))
          break
        case 'waterDart':
          ctx.translate(0,f.air?-28:-7)
          ctx.scale(f.facing,1)
          ray(-3,0,Math.PI,54*(1-r),4*(1-t),'#99fcff')
          star(0,0,25*(1-t),'#ecffff')
          spray(t,9,46,65)
          break
        case 'tentacleWhip':
          ctx.translate(0,f.air?-28:-7)
          ctx.scale(f.facing,1)
          arc(0,0,28+18*r,11+7*r,t*5,4.6,'#6972ff',7*(1-t),-.53)
          arc(0,0,29+18*r,12+7*r,t*5,4.6,'#b4fcff',2*(1-t),-.53)
          star(0,0,24*(1-t),'#ffffff')
          spray(t,12,54,69)
          break
        case 'crabSplash':
          ctx.translate(0,f.air?-8:13)
          crabWave(t,cw*f.radius)
          break
        case 'beamPulse':
          arc(0,0,42*r,26*r,0,tau,'#69c9ff',4.5*(1-t))
          arc(0,0,28*r,18*r,0,tau,'#e6fbff',2.4*(1-t))
          burst(t,48,'#9ce8ff',8)
          break
        case 'absorb':{
          const tx=X(f.tx)-x,tr=Y(f.tr)-y-10
          const cx1=tx*.35,cy1=tr*.15-52
          const cx2=tx*.72,cy2=tr*.68-28
          ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(cx1,cy1,cx2,cy2,tx,tr)
          stroke('#4bbcff88',6*(1-t)+1.5)
          stroke('#e6faff',2.2*(1-t)+.6)
          const inv=1-t
          const bx=inv**3*0+3*inv*inv*t*cx1+3*inv*t*t*cx2+t**3*tx
          const by=inv**3*0+3*inv*inv*t*cy1+3*inv*t*t*cy2+t**3*tr
          waterOrb(bx,by,clock*5,1-.72*t*t)
          if(f.extend){
            arc(tx,tr,22+24*r,22+24*r,0,tau,'rgba(255,232,148,'+((1-t)*.82).toFixed(3)+')',2.6*(1-t)+.5)
            label('+1s',tx+32,tr-18-t*18,16,'#fff0a8')
          }
          break
        }
        case 'dropletUp':
          arc(0,0,20*r,20*r,0,tau,'#8de4ff',3*(1-t))
          break
        case 'selfLoss':
          label('−'+(Math.round(f.loss+1e-9)||0),0,-38-t*22,16,'#ff9696')
          break
        case 'chevreuseAura':
          seal(0,0,cw*1.45*r,'#ff8c4a',t*2,ch/cw)
          break
        case 'salonIn':case 'salonOut':
          ctx.translate(0,27)
          arc(0,0,47*r,10*r,0,tau,'#9ae3ff',3*(1-t))
          spray(t,10,46,95)
          break
      }
      ctx.restore()
    }
    for(const d of g.droplets)drawDroplet(d,clock)
  }
  return {draw,revelryBehind,revelryField,tideBehind,enemyIntent,balemoonGround,paintBalemoon}
})()
