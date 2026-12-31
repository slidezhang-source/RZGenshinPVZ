'use strict'
const NatlanFX=(()=>{
  function range(id,p,r,dx){
    const dy=Math.abs(r-p.row),h=heroes[id]
    switch(id){
      case 'skirk':return !dy&&dx>=0&&dx<=h.range
      case 'kachina':return !dy&&!dx
      case 'xilonen':return !dy&&dx>0&&dx<=h.range
      case 'mavuika':return dy<=1&&(p.col<h.rear||dx>=0&&dx<=h.range)
      case 'citlali':return dy<=1
      case 'iansan':return dy<=1&&Math.abs(dx)<=1
      case 'chasca':return dy<=1&&Math.abs(dx)<=1||!dy&&dx>0
      default:return !dy&&dx>=0
    }
  }
  // Draw the exhaust in the same coordinate system as wheel collision.
  function rider(u,g){
    if(u.surfX!=null){
      ctx.translate((u.surfX-u.x)*cw/unitScale,0)
      for(let i=0;i<5;i++)ray(0,32-i*3,Math.PI+.09*i,100+i*16,4,i%2?'#fff':'#36cbff')
      return
    }
    const b=u.bike
    if(b.orbit!=null){
      const a=b.angle,x=(b.target.x-u.x)*cw/unitScale,y=(b.target.row-u.row)*ch/unitScale+31
      const w=cw/unitScale,v=ch/unitScale
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(1,v/w/.43)
      fireArc(w,a-2.24,g.time,13)
      ctx.restore()
      for(let i=0;i<42;i++){
        const k=i/42,q=a-k*4.9
        if(q<0)break
        ctx.save()
        ctx.globalAlpha=(1-k)**1.2
        arc(x,y,w,v,q,.16,'#e83b12',27*(1-k))
        arc(x,y,w+4,v+4,q,.16,'#ffab15',16*(1-k))
        arc(x,y,w+6,v+6,q,.16,'#fff8ad',6*(1-k))
        if(i%3===0)ray(x+w*Math.cos(q),y+v*Math.sin(q),q-.54,16+23*Math.sin(i*7)**2,5,'#ffcc36')
        ctx.restore()
      }
    }
    ctx.translate((b.x-u.x)*cw/unitScale,(b.row-u.row)*ch/unitScale)
    if(b.orbit==null)return
    ctx.scale(-Math.sin(b.angle)<0?-1:1,1)
    ctx.rotate(.29*Math.cos(b.angle)-.1)
    glow(-45,24,31,'#ff650a')
    ray(-27,25,Math.PI,91,12,'#fff085')
  }
  function rift(x,y,time,size=1){
    ctx.save()
    ctx.translate(x,y+3*Math.sin(time*4))
    ctx.scale(size,size)
    ctx.rotate(.32+.12*Math.cos(time*3))
    glow(0,0,23,'#7060ff')
    polygon([0,-21,9,-4,4,3,6,7,0,21,-8,3,-4,-2,-7,-6],'#161144','#98deff',1.7)
    polygon([0,-18,6,-4,-2,7,2,0],'#8463ff')
    star(0,0,8,'#edffff')
    for(let i=0;i<3;i++)diamond(13*Math.cos(i*tau/3+time),19*Math.sin(i*tau/3+time),2.5,'#b7ffff')
    ctx.restore()
  }
  function field(g){
    for(const u of g.units)if(u.rifts)for(const p of u.rifts)
      rift(X(p.x),Y(p.row)-60,g.time,ease((g.time-p.born)*4))
  }
  function drawIn(rifts,x,y,t){
    const k=clamp(t)
    for(const p of rifts){
      const dx=(X(p.x)-x)*(1-k*k),dy=(Y(p.row)-y-60)*(1-k*k)-64*Math.sin(k*Math.PI)
      ray(dx,dy,Math.atan2(dy,dx),44*k,3,'#bcb4ff')
      rift(dx,dy,k*3,1-k*k)
    }
  }
  // Hold the grid in view while a star trail cuts a window through the target cells.
  function starGround(f){
    const a=f.age,fade=clamp(a*4)*clamp((1-f.t)*4)
    const rx=2*cw,ry=1.5*ch
    ctx.save()
    ctx.globalAlpha=fade
    ctx.fillStyle='#080b32a6'
    ctx.fillRect(0,0,1536,864)
    ctx.beginPath()
    ctx.rect(left,topY,cw*stage.cols,ch*stage.rows)
    ctx.clip()
    ctx.translate(f.x+cw/2,f.y)
    ctx.beginPath()
    ctx.ellipse(0,0,rx,ry,0,0,tau)
    ctx.fillStyle='#302d92a6'
    ctx.fill()
    ctx.strokeStyle='#a1cbff99'
    ctx.lineWidth=2.2
    ctx.stroke()
    const sky=ctx.createRadialGradient(0,0,0,0,0,rx)
    sky.addColorStop(0,'#b14fec')
    sky.addColorStop(.32,'#24135b')
    sky.addColorStop(.73,'#0f145fbb')
    sky.addColorStop(1,'#1f267700')
    ctx.save()
    ctx.scale(1,ry/rx)
    oval(0,0,rx,rx,sky)
    ctx.restore()
    for(let i=0;i<110;i++){
      const ang=i*2.399963,rad=Math.sqrt((i+.5)/110)*.96
      const x=Math.cos(ang)*rx*rad,y=Math.sin(ang)*ry*rad
      star(x,y,1.8+Math.sin(a*5+i)+(i%9===0?4:0),i%3?'#9cbfff':'#fff')
    }
    ctx.restore()
  }
  function starfall(f){
    const h=heroes.skirk,a=f.age,dt=a-h.impactDelay
    const end=dt-(h.hits-1)*h.hitGap
    const retreatEnd=.42,dashStart=.56,dashEnd=h.impactDelay
    const smooth=v=>{const k=clamp(v);return k*k*(3-2*k)}
    function motionAt(at){
      let offsetX
      if(at<retreatEnd)offsetX=-cw*smooth(at/retreatEnd)
      else if(at<dashStart)offsetX=-cw
      else if(at<dashEnd)offsetX=-cw+cw*1.5*ease((at-dashStart)/(dashEnd-dashStart))
      else offsetX=cw*.5+22*Math.sin(Math.PI*clamp((at-dashEnd)/.72))
      const lift=46*Math.sin(Math.PI*clamp((at-dashStart)/(dashEnd-dashStart+.24)))
      return {offsetX,lift}
    }
    const {offsetX,lift}=motionAt(a)
    ctx.save()
    ctx.globalAlpha=clamp(a*5)*clamp((1-f.t)*4)
    const count=Math.min(h.hits,Math.floor(dt/h.hitGap)+1)
    const titleY=topY-43
    for(const dir of [-1,1]){
      ray(768+dir*86,titleY-8,dir>0?0:Math.PI,115,1.5,'#adceff')
      star(768+dir*91,titleY-8,8,'#c6faff')
    }
    label(h.title,768,titleY,26,'#edfaff')
    for(let i=0;i<h.hits;i++)diamond(768+(i-2)*18,titleY+16,5,i<count?'#c0ffff':'#605490')
    ctx.translate(f.x,f.y)
    ctx.translate(cw/2,0)
    if(a<.46){
      ctx.save()
      ctx.translate(offsetX-cw/2,0)
      drawIn(f.data.rifts,f.x+offsetX,f.y,a/.46)
      ctx.restore()
    }
    const pose=a<retreatEnd?'汲取':dt<0?'寂灭':end<.06?'霜斩':'待机'
    // Frost-void slip streaks mark the one-cell retreat before charging back in.
    if(a<retreatEnd){
      const slide=clamp(a/retreatEnd),len=Math.max(12,-offsetX)
      for(let i=-1;i<=1;i++){
        ray(-cw/2,26+i*14,Math.PI,len*(.72+.18*Math.abs(i)),(i?2.6:4.2)*(1-slide*.4),i?'#9ebeff':'#e4ffff')
      }
      glow(-cw/2,18,28*(1-slide*.5),'#7c72ff')
    }
    // Afterimages and speed rays accentuate the forward surge into the starfall center.
    if(a>=dashStart&&dt<0){
      const q=clamp((a-dashStart)/(dashEnd-dashStart))
      for(let g=3;g>=1;g--){
        const gt=a-g*.048
        if(gt<retreatEnd)continue
        const gp=motionAt(gt)
        ctx.save()
        ctx.globalAlpha*=.34*(1-g/4)
        battlePose('skirk','寂灭',116*unitScale,gp.offsetX-cw/2,41*unitScale-gp.lift)
        ctx.restore()
      }
      for(let i=-1;i<=1;i++){
        ray(offsetX-cw/2-18,-lift+i*22,Math.PI,48+88*q,i?3:6,i?'#8a7aff':'#e6ffff')
      }
      // A comet curves out of the surging blade toward the starfall center.
      for(let i=1;i<=32;i++){
        const t=q-i*.012
        if(t<0)break
        const x=-cw*1.15+cw*1.15*t,y=-30-56*Math.sin(t*Math.PI)
        star(x,y,9*(1-i/33),i%3?'#877aff':'#dbfaff')
        if(i===1){glow(x,y,32,'#8583ff');star(x,y,22,'#ffffff')}
      }
    }
    const rx=2*cw,ry=1.5*ch
    for(let i=0;i<h.hits;i++){
      const since=dt-i*h.hitGap
      if(since<0)continue
      const angle=[-.44,.46,-.94,.12,.99][i]
      const power=clamp(1-since/.24)
      ctx.save()
      ctx.rotate(angle)
      const d=1/Math.hypot(Math.cos(angle)/rx,Math.sin(angle)/ry)
      const split=clamp(end*3)
      for(const s of [-1,1]){
        ctx.save()
        ctx.scale(s,s)
        ctx.translate(0,split*25)
        polygon([0,-10,d*.3,-6,d*.48,-9,d,0,d*.48,3,d*.35,7,0,9],'#0c0739','#b7aeff',1.4)
        ray(0,0,0,d*1.04,12*power,'#7467ff')
        ray(0,0,0,d*1.06,5*power,'#e9ffff')
        ray(d*.42,-3,-.45,d*.3,2,'#91deff')
        ctx.restore()
      }
      ctx.restore()
    }
    if(a>=retreatEnd&&dt<0){
      for(let i=0;i<13;i++){
        const angle=a*5+i*.24
        gemShard(offsetX-cw/2+94*Math.cos(angle),-lift+38*Math.sin(angle)-22*Math.cos(angle),5+(i%4)*2,angle,'#8eafff')
      }
    }
    if(dt>=0){
      const size=clamp(dt*1.9)
      glow(0,0,75*size,'#b45dff')
      star(0,0,34*size,'#f0edff')
    }
    if(end>=0){
      const t=clamp(end/.60),p=ease(t)
      glow(0,0,140*(1-t),'#8cb8ff')
      for(let i=0;i<44;i++){
        const angle=i*2.4,r=(.12+p)*(.5+.5*(i%7)/6)
        gemShard(cw*2.3*r*Math.cos(angle),ch*1.7*r*Math.sin(angle)+40*t*t,(7+i%11)*(1-t),angle+t*5,i%3?'#899aff':'#b8fbff')
      }
      burst(t,205,'#b0dfff',25)
    }
    battlePose('skirk',pose,116*unitScale,offsetX-cw/2,41*unitScale-lift)
    ctx.restore()
  }
  function status(u,g){
    if(u.kind==='skirk'){
      const h=heroes.skirk
      for(let i=0;i<h.riftCap;i++)diamond(-14+i*14,30,6,i<u.rifts.length?'#c4faff':'#342456')
      bar(39,1-(u.absorbAt-g.time)/h.absorbPeriod,'#a899ff')
      if(u.iceUntil>g.time)label('冰 +'+Math.round(u.iceBonus*100)+'%',0,-76,15,'#b4f6ff')
    }
    if(u.opal){
      opalShield(g.time)
      bar(18,u.opal/heroes.citlali.wardHp,'#92e4ff')
    }
    const buff=(u.mixUntil>g.time?30:0)+(u.spiritUntil>g.time?50:0)+(u.upgrades||0)*25
    if(buff)label('+'+buff+'%',0,-56,15,'#ffec83')
    if(u.breaths)for(let i=0;i<u.breaths;i++)diamond(-18+12*i,32,5,'#b1ff50')
    if(u.kind==='chasca'&&u.charge!=null){
      bar(30,clamp((g.time-u.charge)/heroes.chasca.windup),heroes.chasca.color)
      label('蓄力',0,22,13,'#92ffe3')
    }
  }
  function opalCrystal(x,y,w,h,outer,inner='#ffffff',rot=0,alpha=1){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    ctx.globalAlpha*=alpha
    ctx.beginPath()
    ctx.moveTo(0,-h);ctx.lineTo(w,0);ctx.lineTo(0,h);ctx.lineTo(-w,0);ctx.closePath()
    const grad=ctx.createLinearGradient(-w,-h,w,h)
    grad.addColorStop(0,'#9bf2ff')
    grad.addColorStop(.52,outer)
    grad.addColorStop(1,'#8b92ff')
    ctx.fillStyle=grad;ctx.fill()
    ctx.strokeStyle='#e8ffff';ctx.lineWidth=1;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0,-h*.58);ctx.lineTo(w*.52,0);ctx.lineTo(0,h*.58);ctx.lineTo(-w*.52,0);ctx.closePath()
    ctx.fillStyle=inner;ctx.fill()
    ctx.restore()
  }
  function opalWing(side,time){
    ctx.save()
    ctx.scale(side,1)
    const breathe=Math.sin(time*2.6)*.8
    ctx.beginPath()
    ctx.moveTo(22,-55+breathe)
    ctx.lineTo(60,-42+breathe)
    ctx.lineTo(48,-13+breathe)
    ctx.quadraticCurveTo(36,-27+breathe,20,-35+breathe)
    ctx.closePath()
    const fill=ctx.createLinearGradient(22,-55,60,-13)
    fill.addColorStop(0,'rgba(78,122,248,0.62)')
    fill.addColorStop(.55,'rgba(28,42,140,0.72)')
    fill.addColorStop(1,'rgba(116,226,255,0.52)')
    ctx.fillStyle=fill;ctx.fill()
    // Inner halftone crystal dots echoed from splash art
    ctx.fillStyle='rgba(204,248,255,0.76)'
    for(const [dx,dy,r] of [[32,-44,1.8],[40,-40,2.1],[48,-35,1.8],[36,-35,1.5],[43,-29,1.9],[49,-22,1.4]]){
      ctx.beginPath();ctx.ellipse(dx,dy+breathe,r,r,0,0,tau);ctx.fill()
    }
    // Tribal scroll curve inside wing frame
    ctx.beginPath()
    ctx.moveTo(27,-42+breathe)
    ctx.quadraticCurveTo(36,-48+breathe,42,-37+breathe)
    ctx.quadraticCurveTo(45,-29+breathe,37,-27+breathe)
    ctx.strokeStyle='#c2f9ff';ctx.lineWidth=2.0;ctx.stroke()
    // Outer neon-pink beveled frame & cyan inner edge
    ctx.beginPath()
    ctx.moveTo(21,-56+breathe)
    ctx.lineTo(61,-42+breathe)
    ctx.lineTo(48.5,-12+breathe)
    ctx.strokeStyle='#ff7ce0';ctx.lineWidth=3.0;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(23,-52.5+breathe)
    ctx.lineTo(56.5,-40.5+breathe)
    ctx.lineTo(46,-16.5+breathe)
    ctx.strokeStyle='#7ef0ff';ctx.lineWidth=1.6;ctx.stroke()
    ctx.restore()
  }
  function opalShield(time){
    const cx=0,cy=-11,rx=52,ry=54
    const shim=Math.sin(time*2.2)*.05
    ctx.save()
    ctx.translate(cx,cy)
    // Opalescent translucent sphere dome (keeps hero sprite crystal clear inside)
    const dome=ctx.createRadialGradient(0,-6,12,0,0,ry+5)
    dome.addColorStop(0,'rgba(240,252,255,0.03)')
    dome.addColorStop(.60,'rgba(156,226,255,0.14)')
    dome.addColorStop(.82,'rgba(116,216,255,0.34)')
    dome.addColorStop(.94,'rgba(255,136,226,0.30)')
    dome.addColorStop(1,'rgba(78,108,242,0.44)')
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau);ctx.fillStyle=dome;ctx.fill()
    // Outer crisp icy rim & iridescent pink-cyan sheen arcs
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau)
    ctx.strokeStyle='#72eeff';ctx.lineWidth=2.6;ctx.stroke()
    arc(0,0,rx-1.5,ry-1.5,-2.35+shim,.95,'#f4feff',2.2)
    arc(0,0,rx+1,ry+1,2.2-shim,1.35,'#ff8ae2',2.4)
    arc(0,0,rx+1,ry+1,-.55+shim,.95,'#ff9ce8',2.0)
    // Bottom crescent filigree cradle with scalloped wave cutouts
    ctx.beginPath()
    ctx.moveTo(-45,23)
    ctx.quadraticCurveTo(-25,36,-12.5,24.5)
    ctx.quadraticCurveTo(0,39,12.5,24.5)
    ctx.quadraticCurveTo(25,36,45,23)
    ctx.quadraticCurveTo(33,53,0,55)
    ctx.quadraticCurveTo(-33,53,-45,23)
    ctx.closePath()
    const base=ctx.createLinearGradient(-46,24,46,54)
    base.addColorStop(0,'rgba(122,226,255,0.46)')
    base.addColorStop(.5,'rgba(255,158,232,0.42)')
    base.addColorStop(1,'rgba(110,214,255,0.48)')
    ctx.fillStyle=base;ctx.fill()
    ctx.strokeStyle='#ccfaff';ctx.lineWidth=1.6;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-38,35);ctx.quadraticCurveTo(0,58,38,35)
    ctx.strokeStyle='#fface8';ctx.lineWidth=2.0;ctx.stroke()
    // Iconic twin upper-left & upper-right angular tribal wing frames
    opalWing(-1,time)
    opalWing(1,time)
    // Floating iridescent 4-point diamond crystals around shield
    const gems=[
      [-59,-14,4.8,8.2,'#ff8ce2'],
      [60,-5,5.2,8.8,'#7ef2ff'],
      [-40,35,4.2,7.2,'#969eff'],
      [44,30,4.4,7.4,'#ff9ce6'],
      [4,-58,3.8,6.6,'#9cf8ff']
    ]
    for(let i=0;i<gems.length;i++){
      const [gx,gy,gw,gh,col]=gems[i]
      const bob=Math.sin(time*3.1+i*1.4)*2.8
      opalCrystal(gx,gy+bob,gw,gh,col,'rgba(255,255,255,0.92)',Math.sin(time+i)*.1,.96)
    }
    ctx.restore()
  }
  function opalEye(x,y,rx,ry,rot,alpha){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    ctx.globalAlpha*=alpha
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau)
    ctx.fillStyle='#1d2a86';ctx.fill()
    ctx.strokeStyle='#9cf4ff';ctx.lineWidth=1.4;ctx.stroke()
    ctx.beginPath();ctx.ellipse(0,0,rx*.74,ry*.70,0,0,tau)
    ctx.fillStyle='#7cecff';ctx.fill()
    ctx.beginPath();ctx.ellipse(0,0,rx*.46,ry*.44,0,0,tau)
    ctx.fillStyle='#ffe2f8';ctx.fill()
    ctx.beginPath();ctx.ellipse(0,0,rx*.22,ry*.24,0,0,tau)
    ctx.fillStyle='#10144c';ctx.fill()
    ctx.restore()
  }
  function opalPlume(side,p,alpha){
    ctx.save()
    ctx.scale(side,1)
    ctx.globalAlpha*=alpha
    const reach=cw*(.78+1.66*p)
    const arch=ch*(.38+.30*Math.sin(p*Math.PI*.72))
    // Bold midnight-indigo Night-Soul smoke curl + tribal spiral tip (starts outside shield dome)
    ctx.beginPath()
    ctx.moveTo(46,-26)
    ctx.bezierCurveTo(reach*.36,-arch*1.36,reach*.74,-arch*1.02,reach,-arch*.36)
    ctx.bezierCurveTo(reach*1.10,-arch*.08,reach*.96,arch*.22,reach*.80,.02*arch)
    ctx.bezierCurveTo(reach*.72,-arch*.10,reach*.82,-arch*.30,reach*.68,-arch*.44)
    ctx.bezierCurveTo(reach*.50,-arch*.64,reach*.34,-arch*.34,46,-4)
    ctx.closePath()
    const darkGrad=ctx.createLinearGradient(46,-arch*1.1,reach,arch*.2)
    darkGrad.addColorStop(0,'rgba(22,30,118,0.88)')
    darkGrad.addColorStop(.5,'rgba(10,13,56,0.94)')
    darkGrad.addColorStop(1,'rgba(30,40,148,0.82)')
    ctx.fillStyle=darkGrad;ctx.fill()
    ctx.strokeStyle='#6e86ff';ctx.lineWidth=1.8;ctx.stroke()
    // Secondary sweeping indigo ink wisp curving outward below
    ctx.beginPath()
    ctx.moveTo(46,12)
    ctx.bezierCurveTo(reach*.36,arch*1.08,reach*.74,arch*.88,reach*.98,arch*.26)
    ctx.bezierCurveTo(reach*1.04,arch*.08,reach*.94,-.06*arch,reach*.84,.12*arch)
    ctx.bezierCurveTo(reach*.72,arch*.46,reach*.50,arch*.56,46,28)
    ctx.closePath()
    const lowGrad=ctx.createLinearGradient(46,22,reach,arch*.2)
    lowGrad.addColorStop(0,'rgba(116,232,255,0.78)')
    lowGrad.addColorStop(.45,'rgba(255,148,228,0.72)')
    lowGrad.addColorStop(1,'rgba(56,74,208,0.88)')
    ctx.fillStyle=lowGrad;ctx.fill()
    ctx.strokeStyle='#c4f8ff';ctx.lineWidth=1.4;ctx.stroke()
    // Bright neon-cyan sweeping upper mist streak & inner tribal scroll highlight
    ctx.beginPath()
    ctx.moveTo(50,-34)
    ctx.quadraticCurveTo(reach*.48,-arch*1.16,reach*.90,-arch*.48)
    ctx.strokeStyle='rgba(142,242,255,0.9)';ctx.lineWidth=2.8;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(50,22)
    ctx.quadraticCurveTo(reach*.50,arch*.88,reach*.88,arch*.34)
    ctx.strokeStyle='rgba(255,168,236,0.82)';ctx.lineWidth=2.0;ctx.stroke()
    // Embedded high-contrast Opal-Eye motifs riding outward along the plumes
    opalEye(reach*.66,-arch*.48,18+4*p,8.5+1.8*p,-.22,.98)
    opalEye(reach*.44,arch*.56,14+3*p,6.5+1.4*p,.18,.94)
    // Dotted opalescent bead arc echoing the splash art
    for(let i=0;i<7;i++){
      const s=i/6
      const bx=44+(reach*.82-44)*s
      const by=30+Math.sin(s*Math.PI)*arch*.88
      ctx.beginPath()
      ctx.ellipse(bx,by,3.0-s*1.2,3.0-s*1.2,0,0,tau)
      ctx.fillStyle=i%2?'#9bf4ff':'#ffa2e8'
      ctx.fill()
    }
    ctx.restore()
  }
  function opalPulse(dx,dy,t){
    const p=ease(t)
    const inFade=clamp(t/.12)
    const outFade=clamp((1-t)/.56)
    const alpha=inFade*outFade
    ctx.save()
    ctx.translate(dx,dy-10)
    // Soft deep-indigo aura backdrop around the shield so mist pops over warm sand
    const haze=ctx.createRadialGradient(0,0,26,0,0,104+56*p)
    haze.addColorStop(0,'rgba(116,226,255,0.22)')
    haze.addColorStop(.55,'rgba(72,88,224,0.16)')
    haze.addColorStop(1,'rgba(24,28,96,0)')
    ctx.globalAlpha=alpha
    ctx.beginPath();ctx.ellipse(0,0,104+56*p,64+24*p,0,0,tau);ctx.fillStyle=haze;ctx.fill()
    // Expanding pearlescent halo ripple from the Opal Shield
    const hr=52+66*p,hv=54+24*p
    arc(0,0,hr,hv,0,tau,'#7eeeff',2.8*outFade)
    arc(0,0,hr+6,hv+4,0,tau,'#ff8ce2',2.2*outFade)
    // Sweeping Night-Soul mist aura left & right across ±2 cells
    opalPlume(-1,p,alpha)
    opalPlume(1,p,alpha)
    // Iridescent floating diamond shards drifting across the 5-cell strike range
    const shards=[
      [-2.18,-.42,6.4,11.0,'#7ef2ff'],
      [-1.44,.32,5.6,9.5,'#ff8ce2'],
      [-.82,-.52,5.0,8.6,'#92a0ff'],
      [.86,-.48,5.2,8.8,'#ff9ee6'],
      [1.48,.28,5.8,9.8,'#7ef2ff'],
      [2.16,-.38,6.6,11.2,'#9aa2ff'],
      [-1.88,.14,4.2,7.4,'#a8f8ff'],
      [1.86,.12,4.4,7.6,'#ffa8ec']
    ]
    for(let i=0;i<shards.length;i++){
      const [sx,sy,sw,sh,col]=shards[i]
      const dist=.32+.68*p
      opalCrystal(sx*cw*dist,sy*ch+Math.sin(t*7+i)*5,sw*(.88+.25*outFade),sh*(.88+.25*outFade),col,'#ffffff',Math.sin(i*1.7)*.2,alpha)
    }
    ctx.restore()
  }
  function electroOrb(ox,oy,tx,ty,t){
    const travelSpan=.28
    const len=Math.hypot(tx-ox,ty-oy)
    let nx=-(ty-oy)/(len||1),ny=(tx-ox)/(len||1)
    if(ny>0){nx=-nx;ny=-ny}
    const lift=Math.min(22,len*.11)
    const pt=s=>[
      ox+(tx-ox)*s+nx*Math.sin(s*Math.PI)*lift,
      oy+(ty-oy)*s+ny*Math.sin(s*Math.PI)*lift
    ]
    if(t<.38){
      const u=clamp(t/travelSpan)
      const orbAlpha=t<.26?1:clamp(1-(t-.26)/.12)
      // Soft glowing slipstream wake (no jagged lightning arc)
      const tailStart=Math.max(0,u-.28)
      if(u>tailStart+.01){
        ctx.save()
        ctx.globalAlpha=orbAlpha*.26
        ctx.beginPath()
        for(let i=0;i<=10;i++){
          const s=tailStart+(u-tailStart)*(i/10)
          const [px,py]=pt(s)
          if(i===0)ctx.moveTo(px,py)
          else ctx.lineTo(px,py)
        }
        ctx.strokeStyle='#9b66ff';ctx.lineWidth=6;ctx.stroke()
        ctx.restore()
      }
      // Trailing luminous orb pearls along the flight curve
      for(let k=7;k>=1;k--){
        const s=Math.max(0,u-k*.042)
        if(s===0&&u<.04)continue
        const [px,py]=pt(s)
        const fall=(1-k/8)
        ctx.save()
        ctx.globalAlpha=orbAlpha*fall*.64
        const r=3.2+9.2*fall
        const tg=ctx.createRadialGradient(px,py,0,px,py,r)
        tg.addColorStop(0,'#f6eeff')
        tg.addColorStop(.5,'#9d6bff')
        tg.addColorStop(1,'rgba(92,38,216,0)')
        ctx.beginPath();ctx.ellipse(px,py,r,r,0,0,tau);ctx.fillStyle=tg;ctx.fill()
        ctx.restore()
      }
      // Main glowing shuttling Electro orb
      const [bx,by]=pt(u)
      ctx.save()
      ctx.translate(bx,by)
      ctx.globalAlpha=orbAlpha
      // Outer Electro aura
      const aura=ctx.createRadialGradient(0,0,3,0,0,32)
      aura.addColorStop(0,'rgba(246,232,255,0.95)')
      aura.addColorStop(.38,'rgba(156,96,255,0.72)')
      aura.addColorStop(.72,'rgba(94,36,216,0.3)')
      aura.addColorStop(1,'rgba(72,20,180,0)')
      ctx.beginPath();ctx.ellipse(0,0,32,32,0,0,tau);ctx.fillStyle=aura;ctx.fill()
      // Two tilted spinning plasma rings around the orb
      for(const [rot,rx,ry,col,lw] of [
        [t*20,20,8.2,'#dcc4ff',2.4],
        [-t*15+1.1,16.5,6.8,'#7b44ff',2.2]
      ]){
        ctx.save();ctx.rotate(rot)
        ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau)
        ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke()
        ctx.restore()
      }
      // Bright spherical core
      const core=ctx.createRadialGradient(-2,-2,1,0,0,13.5)
      core.addColorStop(0,'#ffffff')
      core.addColorStop(.45,'#efe2ff')
      core.addColorStop(.82,'#965cff')
      core.addColorStop(1,'#5c22d6')
      ctx.beginPath();ctx.ellipse(0,0,13.5,13.5,0,0,tau);ctx.fillStyle=core;ctx.fill()
      // 4 tiny crackling sparks orbiting the orb
      for(let i=0;i<4;i++){
        const a=t*19+i*tau/4
        const rad=18+3*Math.sin(t*31+i*2.1)
        diamond(rad*Math.cos(a),rad*Math.sin(a)*.85,4.2+(i%2)*1.1,i%2?'#f8efff':'#b786ff')
      }
      ctx.restore()
    }
    // Crisp arrival impact ripple when orb strikes the enemy
    if(t>=.24){
      const imp=clamp((t-.24)/.76),impFade=1-imp,impP=ease(imp)
      ctx.save()
      ctx.translate(tx,ty)
      glow(0,0,34*impFade,'#9a68ff')
      arc(0,0,11+33*impP,11+33*impP,0,tau,'#b58cff',3*impFade)
      arc(0,0,6+19*impP,6+19*impP,0,tau,'#f4ebff',2*impFade)
      for(let i=0;i<6;i++){
        const a=i*tau/6+.35
        const r=9+32*impP
        diamond(r*Math.cos(a),r*Math.sin(a)*.82,5*impFade,i%2?'#f8efff':'#9e68ff')
      }
      ctx.restore()
    }
  }
  function needleFlare(x,y,rx,ry,rot,color,core='#ffffff'){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    const spike=(a,b,fill)=>{
      ctx.beginPath()
      ctx.moveTo(-a,0);ctx.lineTo(-b*.42,-b*.42);ctx.lineTo(0,-b);ctx.lineTo(b*.42,-b*.42)
      ctx.lineTo(a,0);ctx.lineTo(b*.42,b*.42);ctx.lineTo(0,b);ctx.lineTo(-b*.42,b*.42)
      ctx.closePath();ctx.fillStyle=fill;ctx.fill()
    }
    spike(rx,ry*.28,color)
    spike(ry,rx*.22,color)
    spike(rx*.72,ry*.16,core)
    spike(ry*.68,rx*.13,core)
    ctx.restore()
  }
  function razorCrescent(cx,cy,rx,ry,startAng,sweepAng,maxThickness,fillStyle,edgeColor,edgeWidth){
    const n=28
    ctx.save()
    ctx.beginPath()
    for(let i=0;i<=n;i++){
      const u=i/n,a=startAng+sweepAng*u
      const x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a)
      if(i===0)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    }
    for(let i=n;i>=0;i--){
      const u=i/n,a=startAng+sweepAng*u
      const p=Math.sin(Math.pow(u,.78)*Math.PI)**1.45
      const t=maxThickness*p
      ctx.lineTo(cx+(rx-t)*Math.cos(a),cy+(ry-t)*Math.sin(a))
    }
    ctx.closePath()
    ctx.fillStyle=fillStyle
    ctx.fill()
    if(edgeColor&&edgeWidth>0){
      ctx.beginPath()
      for(let i=0;i<=n;i++){
        const u=i/n,a=startAng+sweepAng*u
        const x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a)
        if(i===0)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.lineCap='butt'
      ctx.lineJoin='miter'
      ctx.strokeStyle=edgeColor
      ctx.lineWidth=edgeWidth
      ctx.stroke()
    }
    ctx.restore()
  }
  function voidCut(cx,cy,len,angle,openWidth,progress,alpha,hasStars){
    if(alpha<=.01)return
    const half=len*.5*ease(clamp(progress*2.4))
    ctx.save()
    ctx.globalAlpha*=alpha
    ctx.translate(cx,cy)
    ctx.rotate(angle)
    ctx.lineCap='butt'
    ctx.lineJoin='miter'
    // Over-extended blinding razor hairlines ahead of and behind the tear.
    ctx.beginPath();ctx.moveTo(-half*1.16,0);ctx.lineTo(half*1.16,0)
    ctx.strokeStyle='#8eeeff';ctx.lineWidth=Math.max(1.2,openWidth*.32);ctx.stroke()
    ctx.beginPath();ctx.moveTo(-half*1.16,0);ctx.lineTo(half*1.16,0)
    ctx.strokeStyle='#ffffff';ctx.lineWidth=1.3;ctx.stroke()
    // Needle-tipped jagged dark-void spatial crack.
    const w=Math.max(.6,openWidth)
    ctx.beginPath()
    ctx.moveTo(-half,0)
    ctx.lineTo(-half*.52,-w*.62)
    ctx.lineTo(-half*.18,-w*.34)
    ctx.lineTo(half*.14,-w*.95)
    ctx.lineTo(half*.56,-w*.46)
    ctx.lineTo(half,0)
    ctx.lineTo(half*.50,w*.58)
    ctx.lineTo(half*.12,w*.42)
    ctx.lineTo(-half*.22,w*.88)
    ctx.lineTo(-half*.58,w*.32)
    ctx.closePath()
    ctx.fillStyle='#070324';ctx.fill()
    ctx.strokeStyle='#a8e8ff';ctx.lineWidth=1.2;ctx.stroke()
    if(hasStars&&openWidth>2.5){
      for(let i=0;i<4;i++){
        const sx=-half*.44+i*half*.29
        const sy=Math.sin(i*2.3)*w*.22
        star(sx,sy,1.5+(i%2)*.4,'#e8ffff')
      }
    }
    ctx.restore()
  }
  function paint(f){
    const {kind,t,data,x,y}=f,{action}=data
    const dx=X(data.x)-x,dy=Y(data.row)-y
    const color=elements[data.el]?.color||heroes[kind].color
    const p=ease(t),fade=1-t
    if(action==='汲取'){
      const index=data.slashIndex||0
      const total=Math.max(1,data.slashTotal||data.rifts?.length||1)
      const count=Math.max(1,total)
      const d=cw*heroes.skirk.range
      const first=index===0
      if(first&&t<.28){
        drawIn(data.rifts,x,y,clamp(t/.24))
        seal(0,10,44*(1-t/.28),'#9ed4ff',t*11,.52)
      }
      if(first&&t>=.12&&t<.34){
        const glint=Math.sin(clamp((t-.12)/.22)*Math.PI)
        needleFlare(26,-6,58*glint,18*glint,-.12,'#82e6ff')
      }
      ctx.save()
      if(index%2)ctx.scale(1,-1)
      const sw=first?clamp((t-.18)/.54):clamp(t/.54)
      const showSweep=first?t>=.18&&t<.72:t<.54
      if(showSweep){
        const swp=ease(sw),swf=1-sw
        const cx=d*(.24+.24*swp),rx=d*(.48+.26*swp),ry=ch*(1.08+.18*swp)
        const sweep=2.68*ease(clamp(sw*2.1)),start=-1.34
        ctx.save()
        ctx.globalAlpha*=clamp(sw*6)*clamp((1-sw)*2.2)
        razorCrescent(cx-8*swp,0,rx-4,ry-2,start,sweep,(22+count*2)*swf+2,'#090529e6','#7b68ff',1.3)
        const bladeGrad=ctx.createLinearGradient(cx-rx*.4,-ry,cx+rx,ry)
        bladeGrad.addColorStop(0,'#5d49ff')
        bladeGrad.addColorStop(.55,'#758dff')
        bladeGrad.addColorStop(1,'#89f2ff')
        razorCrescent(cx,0,rx,ry,start+.04,sweep*.96,(11+count*1.5)*swf+1.5,bladeGrad,'#bff8ff',1.2)
        razorCrescent(cx+3,0,rx+3,ry+2,start+.08,sweep*.92,4.2*swf+.8,'#f6ffff','#ffffff',1.0)
        razorCrescent(cx-4*swp,0,rx*.84,ry*.88,start+.18,sweep*.72,2.4*swf+.4,'#a8f4ff',null,0)
        ctx.restore()
      }
      const showCuts=first?t>=.22:true
      if(showCuts){
        const s=first?clamp((t-.22)/.78):clamp(t/.82)
        const cuts=[
          [d*.56,-ch*.84,d*.90,-.24,.00,5.2,false],
          [d*.58,0,d*1.04,-.07,.02,7.2,true],
          [d*.56,ch*.84,d*.90,.21,.04,5.2,false]
        ]
        if(total>=2&&index===total-1){
          cuts.push([d*.62,-ch*.26,d*.88,.44,.06,5.4,false])
        }
        for(const [cx,cy,len,ang,delay,maxW,hasStars] of cuts){
          if(s<=delay)continue
          const u=clamp((s-delay)/(1-delay))
          const open=maxW*(Math.sin(u*Math.PI)**.75)*(1-u*.3)
          const alpha=clamp(u*9)*clamp((1-u)*2.5)
          voidCut(cx,cy,len,ang,open,u,alpha,hasStars)
        }
        if(s<.48){
          const fScale=Math.sin((s/.48)*Math.PI)
          needleFlare(d*.78,-ch*.82,42*fScale,14*fScale,-.24,'#8eeeff')
          needleFlare(d*.88,0,64*fScale,20*fScale,-.07,'#a4b8ff')
          needleFlare(d*.78,ch*.82,42*fScale,14*fScale,.21,'#8eeeff')
        }
        const slivers=8+total*3
        for(let i=0;i<slivers;i++){
          const lane=(i%3)-1
          const ang=lane*.28+Math.sin(i*4.1+index*2.3)*.22
          const dist=d*(.18+.92*ease(s)*(.45+.55*((i*7)%11)/10))
          const px=dist*Math.cos(ang),py=lane*ch*.72+dist*Math.sin(ang)*.48
          const len=(10+(i%4)*2)*(1-s)+2
          const hw=1.6*(1-s)+.3
          ctx.save()
          ctx.globalAlpha*=clamp((1-s)*2.4)
          ctx.translate(px,py)
          ctx.rotate(ang)
          ctx.beginPath()
          ctx.moveTo(-len,0);ctx.lineTo(0,-hw);ctx.lineTo(len,0);ctx.lineTo(0,hw);ctx.closePath()
          ctx.fillStyle=i%3===0?'#f2ffff':i%3===1?'#9cf2ff':'#9788ff'
          ctx.fill()
          ctx.restore()
        }
      }
      ctx.restore()
      return
    }
    if(action==='霜斩'){
      const d=cw*heroes.skirk.range
      ctx.globalAlpha=fade
      arc(d*.45,8,d*.56,28,-1.65,3.45*p,'#696aff',13*fade,-.12)
      arc(d*.45,8,d*.56,28,-1.65,3.45*p,'#dfffff',4*fade,-.12)
      for(let i=0;i<9;i++)star((i+1)*d/9,8+Math.sin(i*4)*19-29*t,10*fade,'#adfaff')
      return
    }
    if(action==='鼓舞'||action==='突袭'||action==='离场'){
      ctx.translate(dx,dy+40)
      ctx.globalAlpha=fade
      battlePose(kind,action==='鼓舞'&&t<.2?'蹲踞':action==='离场'?'冲浪':action,94,0,-Math.sin(t*Math.PI)*29)
      if(action==='鼓舞'){
        seal(0,-26,180*p,color,t*4,.74)
        label('斗志 +50%',0,-105,17,'#ffe687')
      }else burst(t,102,color,22)
      return
    }
    if(action==='弹射'){
      const fromCaster=Math.abs(X(data.fromX)-x)<1&&Math.abs(Y(data.fromRow)-y)<1
      const ox=fromCaster?26:X(data.fromX)-x
      const oy=fromCaster?-14:Y(data.fromRow)-y-10
      electroOrb(ox,oy,dx,dy-10,t)
      return
    }
    if(action==='连射'||action==='吐息'){
      const ox=34,oy=action==='吐息'?-26:7
      ctx.save()
      ctx.translate(ox,oy)
      const len=Math.hypot(dx-ox,dy-oy)
      ctx.rotate(Math.atan2(dy-oy,dx-ox))
      if(action==='连射'){
        ctx.globalAlpha=clamp(1-t*2.6)
        ray(0,0,0,len,5,color);ray(0,0,0,len,1.5,'#fff')
        star(0,0,18*fade,color)
      }else{
        ray(0,0,0,len,15*fade,'#42ff76')
        for(let i=0;i<27;i++){
          ctx.fillStyle=i%2?'#cbff32':'#08373b'
          const size=4+6*fade
          ctx.fillRect(len*((i/27+t*2)%1),Math.sin(i*5)*11,size,size)
        }
      }
      ctx.restore()
    }
    ctx.translate(dx,dy)
    switch(action){
      case '焚曜':
        ray(0,-174,Math.PI/2,190,13*fade,'#ff5f1f')
        ray(0,-158,Math.PI/2,183,6*fade,'#fff693')
        seal(0,30,56*p,color,t*5);break
      case '吐息':arc(0,18,cw*1.5*p,ch*1.5*p,0,tau,'#afff69',3*fade);break
      case '震地':
        for(let i=0;i<3;i++)arc(0,38,63*p-i*6*p,35*p-i*5*p,0,tau,'#ffdc61',4*fade)
        break
      case '霜脉':
        opalPulse(0,0,t)
        return
      case '白曜':
        arc(0,-11,50*p+6,52*p+6,0,tau,'#8eeeff',2.6*fade)
        arc(0,-11,42*p+8,44*p+8,0,tau,'#ff9ce4',2.0*fade)
        for(let i=0;i<4;i++){
          const a=i*tau/4+t*2.4
          opalCrystal(52*p*Math.cos(a),-11+52*p*Math.sin(a),4.2,7.2,i%2?'#ff9ce4':'#90f2ff','#ffffff',0,fade)
        }
        return
      case '打碟':
        for(let i=-5;i<=5;i++)ray(i*10,27,-Math.PI/2,25+24*Math.sin(i*3+t*16),4,i%2?'#ffcf43':'#31ffdd')
        label(data.track,0,-58,17,'#ffe487');break
      case '强化':label('驰火 +25%',0,-48,16,'#ffdd60');break
    }
    burst(t,action==='连射'?25:59,color,10)
  }
  // Taper the leading edge and tear the outside of the flame into sparks.
  function fireArc(radius,angle,t,width){
    ctx.save()
    ctx.scale(1,.43)
    ctx.rotate(angle)
    const ribbon=(r,w,color)=>{
      ctx.beginPath()
      for(let i=0;i<=50;i++){
        const k=i/50,q=k*2.24,tip=i%4===2?1.2:0
        const d=r+w*Math.sin(k*Math.PI)*(.65+tip+.25*Math.cos(i*9+t*27))
        ctx.lineTo(d*Math.cos(q),d*Math.sin(q))
      }
      for(let i=50;i>=0;i--){
        const k=i/50,q=k*2.24,d=r-w*Math.sin(k*Math.PI)*.64
        ctx.lineTo(d*Math.cos(q),d*Math.sin(q))
      }
      ctx.closePath();ctx.fillStyle=color;ctx.fill()
    }
    ribbon(radius,width*1.55,'#c41b11cc')
    ribbon(radius+3,width,'#ff660b')
    ribbon(radius,width*.59,'#ffcf28')
    ribbon(radius-4,width*.24,'#fffcc8')
    for(let i=1;i<19;i++){
      const a=i/9,r=radius+width*(1.7+Math.sin(i*2.7))
      ray(r*Math.cos(a),r*Math.sin(a),a-.88,width*(1.6+.8*Math.cos(i)),3,i%2?'#fff89e':'#ff672b')
    }
    ctx.restore()
  }
  function sun(r,angle){
    ctx.save()
    ctx.rotate(angle)
    glow(0,0,r*1.45,'#fc5a09')
    for(let i=0;i<8;i++){
      ctx.rotate(tau/8)
      polygon([r*.73,-r*.21,r*1.35,0,r*.73,r*.21,r*.87,0],'#ff9715','#fff39b',3)
    }
    arc(0,0,r*.85,r*.85,0,tau,'#ffefa0',6)
    arc(0,0,r*.72,r*.72,0,tau,'#fff3bc',2)
    ctx.restore()
  }
  // The board stays fixed. The wheel returns to the anchor before backing up.
  function solarGround(f){
    const hit=heroes.mavuika.impactDelay
    const t=f.age-hit
    const cx=X(f.data.x),cy=Y(f.data.row)
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,topY,cw*stage.cols,ch*stage.rows)
    ctx.clip()
    ctx.globalAlpha=clamp((f.age-.35)*2.4)*clamp(1-t/.64)
    const flash=t>=0&&t<.26
    ctx.beginPath()
    ctx.ellipse(cx,cy,2*cw,2*ch,0,0,tau)
    ctx.fillStyle=flash?'#fff2ad66':'#ff6a1326'
    ctx.fill()
    ctx.strokeStyle=flash?'#fff6bb':'#ffbb66b0'
    ctx.lineWidth=flash?3.5:2.4
    ctx.stroke()
    if(t>=0&&t<.56){
      const p=ease(t/.56)
      ctx.beginPath()
      ctx.ellipse(cx,cy,2*cw*p,2*ch*p,0,0,tau)
      ctx.strokeStyle='rgba(255,232,140,'+(1-p)+')'
      ctx.lineWidth=8*(1-p)+2
      ctx.stroke()
      if(t<.24){
        for(let i=0;i<8;i++){
          const a=i*tau/8
          burstAtCell(cx+Math.cos(a)*1.3*cw*p,cy+Math.sin(a)*1.3*ch*p,t/.24)
        }
      }
    }
    ctx.restore()
  }
  function burstAtCell(x,y,t){
    ctx.save()
    ctx.translate(x,y)
    burst(t,52,'#ffb529',7)
    ctx.restore()
  }
  // Two sides of the same tilted swing, separated in depth by the rider.
  function solarSweep(t,front){
    const age=t-(front ? .07 : 0)
    const head=ease(age/.32),tail=clamp((age-.25)/.71)**1.5
    if(head<=tail)return
    const heat=1-clamp((age-.21)/.72)
    const radius=166+103*ease(age/.28)+23*age
    const sign=front?1:-1
    const width=front?38:26
    // Progress along the sweep, with the far blade travelling left to right.
    function point(p,offset){
      const a=.18+2.72*p+.34*(age-.28)
      const x=sign*(radius+offset)*Math.cos(a)
      const y=sign*(radius*.36+offset)*Math.sin(a)-x*.18-25
      return [x,y]
    }
    function band(start,end,offset,w,color,ragged=0){
      const lo=Math.max(tail,start),hi=Math.min(head,end)
      if(lo>=hi)return
      const steps=Math.ceil(56*(hi-lo))+3
      ctx.beginPath()
      for(const side of [1,-1])for(let i=0;i<=steps;i++){
        const k=side===1?i/steps:1-i/steps,p=lo+(hi-lo)*k
        const flicker=Math.sin(p*56-age*28)+.6*Math.sin(p*107-age*39)
        const taper=Math.sin(k*Math.PI)**.72
        const d=offset+side*w*taper*(.35+.65*heat)*(1+ragged*flicker)
        const [x,y]=point(p,d)
        ctx.lineTo(x,y)
      }
      ctx.closePath()
      ctx.fillStyle=color
      ctx.fill()
    }
    const blade=ctx.createLinearGradient(sign*radius,0,-sign*radius,0)
    const colors=front?['#ed1c34','#ff5a1c','#ffc042','#fffbda','#fff48b','#ff7312']
      :['#ff2649','#ff7568','#ffedb9','#ffffff','#deffff','#28faff']
    const stops=[0,.23,.55,.78,.90,1]
    colors.forEach((color,i)=>blade.addColorStop(stops[i],color))
    ctx.save()
    ctx.globalAlpha*=ease(age/.09)*clamp((1-t)*2.5)
    band(0,1,0,width*1.85,'#ff481629',.16)
    band(0,.97,2,width*1.35,'#e2102866',.22)
    band(.01,.95,4,width,'#8b071cf5',.24)
    band(.04,.99,-7,width*.76,'#ed132b',.17)
    band(.19,1,-1,width*.61,'#ff7817',.12)
    band(.24,.99,-2,width*.44,'#ffdb49',.12)
    // Tapered tongues run lengthwise with the blade and peel away as it cools.
    for(let i=0;i<15;i++){
      const p=(i*.37+age*.56)%1
      const side=i%2?1:-1
      const lift=side*width*(.53+.82*Math.sin(i*4.1)**2+age*.55)
      band(p-.17,p+.05,lift,3+i%8,i%3?'#df132ac4':'#ffaf37',.21)
    }
    band(0,1,0,width*.31,blade,.09)
    band(.37,.94,1,4,'#ffffe3')
    if(!front)band(.79,1,-2,7,'#77ffffbb')
    band(.09,.77,width*1.19,2,'#ffdb64')
    band(.44,.94,-width*.85,2.5,'#fff7a1')
    for(let i=0;i<30;i++){
      const p=(i*.618+age*.44)%1
      if(p<tail||p>head)continue
      const [x,y]=point(p,(i%2?1:-1)*(width+9+i%8*4+age*41))
      const [tx,ty]=point(p-.07,0)
      const [sx,sy]=point(p,0)
      ray(x,y,Math.atan2(ty-sy,tx-sx),heat*(10+i%7*5),1.8*heat,i%3?'#ffdb6a':'#fffde3')
    }
    const [x,y]=point(head*(.7+.18*age),0)
    ctx.globalAlpha*=heat
    ctx.translate(x,y)
    ctx.rotate(-.18)
    ctx.scale(1,.46)
    ctx.globalCompositeOperation='lighter'
    glow(0,0,118,front?'#ff6612':'#ffb400')
    star(0,0,48,'#fff8c3')
    for(const side of [-1,1])ray(0,0,side<0?Math.PI:0,122,9,'#fffeda')
    ctx.restore()
  }
  function solar(f){
    const a=f.age,hit=heroes.mavuika.impactDelay
    const x=X(f.data.x),y=Y(f.data.row)+30,from=f.data.from
    const height=Math.min(192,y-213)
    const launch=.46,apex=1.04,dive=1.39
    const returning=from.x!==f.data.x||from.row!==f.data.row
    const brake=returning?.14:0
    function position(at){
      const home=brake?ease(at/brake):1
      const back=clamp((at-brake)/(.39-brake))
      const up=clamp((at-launch)/(apex-launch)),down=clamp((at-dive)/(hit-dive))
      const h=1-(1-up)**2-down**2
      const ground=y+(Y(from.row)-Y(f.data.row))*(1-home)
      const dx=(X(from.x)-x)*(1-home)-cw*(back*back*(3-2*back)-up)
      return {x:x+dx,ground,y:ground-height*h,h}
    }
    ctx.save()
    if(a<hit){
      const v=position(a),light=clamp((a-.88)/.18)*clamp((1.52-a)/.14)
      ctx.save()
      ctx.translate(x,y);ctx.scale(1,.52)
      ctx.globalAlpha=.66*ease(a/.36)
      sun(41+light*26,-a*2)
      for(let i=0;i<3;i++)arc(0,0,85,85,a*4+i*tau/3,1.55,'#ffca37',3)
      ctx.restore()
      oval(v.x,v.ground,39-20*v.h,9-3*v.h,'#431b1866')
      for(let i=13;i>0;i--){
        const t=a-i*.016
        if(t<launch)continue
        const p=position(t),q=position(t+.016)
        const angle=Math.atan2(q.y-p.y,q.x-p.x),k=1-i/14
        const length=Math.hypot(q.x-p.x,q.y-p.y)
        if(length<.2)continue
        ray(q.x,q.y-28,angle+Math.PI,length*2.8,22*k,'#ff4715')
        ray(q.x,q.y-28,angle+Math.PI,length*3,11*k,'#ffdc48')
        star(p.x+16*Math.sin(i*6.8+a*18),p.y-30+17*Math.cos(i*4),5*k,'#fff69b')
      }
      ctx.translate(v.x,v.y)
      if(light>0){
        ctx.save()
        ctx.translate(0,-39)
        ctx.globalAlpha=light
        glow(0,0,162,'#ff8821')
        sun(60+18*light,a*1.45)
        oval(0,0,52,52,'#fff1a1')
        for(let i=0;i<16;i++){
          ctx.rotate(tau/16)
          ray(76,0,0,36+21*Math.cos(a*16+i),3,'#fff2a1')
        }
        ctx.restore()
      }
      const pose=a<launch?'驰轮':a<apex?'冲天':a<dive?'烈日':'坠日'
      // The plunge cel is anchored at the tip. Keep the rider above the
      // target while the sword swings forward, finishing on the cell center.
      const reach=pose==='坠日'?1-clamp((a-dive)/(hit-dive)):0
      battlePose('mavuika',pose,116*unitScale,32*reach,26*reach)
    }else{
      const t=clamp((a-hit)/.86),p=ease(t)
      ctx.translate(x,y)
      ctx.globalAlpha=clamp((1-t)*2)
      ctx.save()
      ctx.scale(1,.54)
      const haze=ctx.createRadialGradient(0,0,12,0,0,346)
      haze.addColorStop(0,'#ffb72354')
      haze.addColorStop(.62,'#9c001c91')
      haze.addColorStop(1,'#94001c00')
      oval(0,0,346,346,haze)
      ctx.globalAlpha*=1-p
      sun(42+114*p,t*2)
      ctx.restore()
      solarSweep(t,false)
      glow(0,-12,122*(1-t),'#ff910d')
      // A brief ground flash stretches from the point of impact.
      ctx.save()
      ctx.globalAlpha*=1-clamp(t/.5)
      ctx.scale(1,.085)
      glow(0,-30,270*p,'#ffb421')
      ctx.restore()
      for(let i=0;i<14;i++){
        const side=i%2?1:-1
        const d=side*(35+(i*79%183))*p
        const h=Math.sin(i*4.8)*21
        ray(d,h,Math.atan2(h*.5,d),p*(38+i*7),2.6*(1-t)**2,i%3?'#ffcb31':'#fffbe2')
      }
      burst(t,184,'#ff932c',30)
      battlePose('mavuika','坠日',116*unitScale)
      solarSweep(t,true)
    }
    ctx.restore()
  }
  function enemyColor(e){
    return elements[e.immuneElement]?.color||(e.jump?'#baff72':e.lock?'#d4a4ff':e.air?'#ffa0bc':'#ff925f')
  }
  function enemyIntent(g,m,c){
    const e=enemies[m.kind],color=enemyColor(e)
    const progress=clamp(1-c.left/e.cast)
    const x=X(m.x),y=Y(m.row)-16
    if(c.target?.dead)return
    const cells=c.target?[c.target]:c.cells
    ctx.save()
    for(const p of cells){
      const tx=X(p.x),ty=Y(p.row)
      if(e.heal||e.jump||e.far){
        ctx.setLineDash([8,6])
        ctx.lineDashOffset=-g.time*40
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+tx)/2,Math.min(y,ty)-56,tx,ty)
        stroke(color,2)
        ctx.setLineDash([])
      }
      if(!e.heal)box(tx-cw/2+4,ty-ch/2+4,cw-8,ch-8,10,color+'33',color,2)
      arc(tx,ty,32,19,-Math.PI/2,progress*tau,'#fff7cd',3)
      if(e.dash)for(const offset of [-8,8]){
        ctx.beginPath();ctx.moveTo(tx+offset+4,ty-10);ctx.lineTo(tx+offset-6,ty);ctx.lineTo(tx+offset+4,ty+10);stroke(color,4)
      }
      if(e.heal||e.far)seal(tx,ty,40,color,g.time*2,.84)
    }
    ctx.restore()
  }
  function enemyStrike({kind,x,y,t,data}){
    const e=enemies[kind],color=enemyColor(e)
    for(const p of data.cells){
      const dx=X(p.x)-x,dy=Y(p.row)-y
      ctx.save()
      if(e.far||e.air||e.heal||e.lock){
        const angle=Math.atan2(dy,dx),length=Math.hypot(dx,dy)
        ray(0,0,angle,length,7*(1-t),color)
        ray(0,0,angle,length,2,'#fff9e1')
      }
      ctx.translate(dx,dy)
      if(e.heal){
        petals(t,48,color)
        label('+'+(Math.round(data.heal+1e-9)||0),0,-28-t*38,22,'#b8ffdb')
      }else if(e.immuneElement==='electro'){
        ctx.beginPath();ctx.moveTo(7,-78);ctx.lineTo(-13,-38);ctx.lineTo(7,-42);ctx.lineTo(-4,16)
        stroke(color,9*(1-t));stroke('#fff',2)
      }else if(e.immuneElement==='fire'||e.jump)burst(t,55,color,9)
      else if(e.armor)shards(t,51,'#ffdc88',7)
      else arc(0,0,52,36,2+t*3,2.7,color,9*(1-t))
      star(0,0,17*(1-t),'#fff9cd')
      ctx.restore()
    }
  }
  return {enemyStrike,enemyIntent,range,rider,status,paint,solar,solarGround,field,starfall,starGround}
})()
