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
    if(a<.55)drawIn(f.data.rifts,f.x,f.y,a/.55)
    const lift=55*Math.sin(Math.PI*clamp((a-.36)/.83))
    const pose=a<.46?'汲取':dt<0?'寂灭':end<.06?'霜斩':'待机'
    const dash=dt<0?0:34*Math.sin(Math.PI*clamp(dt/.83))
    ctx.translate(cw/2,0)
    // A comet curves out of the blade before the five crossing fractures.
    if(dt<0){
      const q=clamp(a/h.impactDelay)
      for(let i=1;i<=40;i++){
        const t=q-i*.009
        if(t<0)break
        const x=-cw*.48+cw*1.95*t,y=-35-78*Math.sin(t*2.65)
        star(x,y,10*(1-i/41),i%3?'#877aff':'#dbfaff')
        if(i===1){glow(x,y,35,'#8583ff');star(x,y,24,'#ffffff')}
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
    if(dt<0){
      for(let i=0;i<13;i++){
        const angle=a*5+i*.24
        gemShard(-cw/2+106*Math.cos(angle),-lift+40*Math.sin(angle)-25*Math.cos(angle),5+(i%4)*2,angle,'#8eafff')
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
    battlePose('skirk',pose,116*unitScale,dash-cw/2,41*unitScale-lift)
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
      arc(0,-9,54,57,0,tau,'#8bdcff',3)
      arc(0,-9,51,54,g.time,3.6,'#f4fcff',2)
      for(let i=0;i<6;i++)diamond(53*Math.cos(i*tau/6),-9+56*Math.sin(i*tau/6),5,'#e2ffff')
      bar(18,u.opal/heroes.citlali.wardHp,'#83ceff')
    }
    const buff=(u.mixUntil>g.time?30:0)+(u.spiritUntil>g.time?50:0)+(u.upgrades||0)*25
    if(buff)label('+'+buff+'%',0,-56,15,'#ffec83')
    if(u.breaths)for(let i=0;i<u.breaths;i++)diamond(-18+12*i,32,5,'#b1ff50')
    if(u.kind==='chasca'&&u.charge!=null){
      bar(30,clamp((g.time-u.charge)/heroes.chasca.windup),heroes.chasca.color)
      label('蓄力',0,22,13,'#92ffe3')
    }
  }
  function paint(f){
    const {kind,t,data,x,y}=f,{action}=data
    const dx=X(data.x)-x,dy=Y(data.row)-y
    const color=elements[data.el]?.color||heroes[kind].color
    const p=ease(t),fade=1-t
    if(action==='汲取'){
      drawIn(data.rifts,x,y,t)
      seal(0,26,50*fade,'#93bcff',t*6,.54)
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
    if(action==='弹射'||action==='连射'||action==='吐息'){
      const ox=action==='弹射'?X(data.fromX)-x:34,oy=action==='弹射'?Y(data.fromRow)-y:action==='吐息'?-26:7
      ctx.save()
      ctx.translate(ox,oy)
      const len=Math.hypot(dx-ox,dy-oy)
      ctx.rotate(Math.atan2(dy-oy,dx-ox))
      if(action==='弹射'){
        ctx.beginPath();ctx.moveTo(0,0)
        for(let i=1;i<12;i++)ctx.lineTo(len*i/12,Math.sin(i*10+t*27)*9*fade)
        ctx.lineTo(len,0);stroke('#8843ff',7*fade);stroke('#f9edff',2.5*fade)
        glow(len*p,0,20*fade,'#936aff')
      }else if(action==='连射'){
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
        for(let i=-2;i<=2;i++)star(i*cw,7,28*fade,'#ddffff')
        return
      case '白曜':seal(0,0,54*p,'#c9faff',t*3,1);break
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
      ctx.save();ctx.scale(1,.42);sun(42+114*p,t*2);ctx.restore()
      ctx.save()
      ctx.rotate(-.13)
      for(let i=0;i<3;i++)fireArc(45+211*p,t*8+i*tau/3,t,40*(1-t))
      ctx.restore()
      glow(0,-12,110*(1-t),'#ff910d')
      burst(t,180,'#ff932c',30)
      battlePose('mavuika','坠日',116*unitScale)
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
        label('+'+Math.ceil(data.heal),0,-28-t*38,22,'#b8ffdb')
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
