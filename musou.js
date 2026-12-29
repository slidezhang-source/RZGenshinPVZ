'use strict'

// All poses and strikes share the battle clock, including pause and 2×.
const Musou=(()=>{
  const duration=1.56,rowAt=.78,columnAt=1.06
  const balemoonDuration=2.2,balemoonSnapAt=1.38,balemoonHitAt=1.63
  const active=()=>fx.find(f=>f.type==='musou'||f.type==='balemoon'||f.type==='solar'||f.type==='starfall')
  const hitAt=f=>!f?0:f.type==='starfall'?heroes.skirk.impactDelay:f.type==='solar'?heroes.mavuika.impactDelay:f.type==='balemoon'?balemoonHitAt:rowAt
  const lastHit=f=>f.data.column==null?rowAt:columnAt
  function frozen(){
    const f=active()
    if(!f)return false
    if(f.type==='starfall')return f.age<hitAt(f)+(heroes.skirk.hits-1)*heroes.skirk.hitGap+.20
    if(f.type==='solar')return f.age<hitAt(f)+.20
    return f.type==='balemoon'?f.age<balemoonHitAt+.20:f.age<lastHit(f)+.18
  }
  const mix=(age,start,end)=>clamp((age-start)/(end-start))

  function spark(x,y,size,angle){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    glow(0,0,size*1.8,'#984aff')
    ray(0,0,0,size*5,size*.09,'#f7eaff')
    ray(0,0,Math.PI,size*5,size*.09,'#f7eaff')
    star(0,0,size,'#ffffff')
    ctx.restore()
  }
  function filament(x,y,dx,dy,width,seed){
    const len=Math.hypot(dx,dy)||1
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let i=1;i<17;i++){
      const p=i/17
      const jitter=(Math.sin(i*3.7+seed)*.6+Math.cos(i*1.16-seed))*width*Math.sin(p*Math.PI)
      ctx.lineTo(x+dx*p-dy*jitter/len,y+dy*p+dx*jitter/len)
    }
    ctx.lineTo(x+dx,y+dy)
    stroke('#6f28fe75',5)
    stroke('#efdfff',1.4)
  }
  // Straighten the diagonal ink stroke once, preserving the circular crest.
  const eye=new Image()
  eye.src='assets/runtime/effects/raiden-slash.png'
  let ink
  function eyeTexture(){
    if(ink||!eye.naturalWidth)return ink
    ink=document.createElement('canvas')
    ink.width=1672;ink.height=450
    const c=ink.getContext('2d')
    c.setTransform(1,.152,0,1,0,-350)
    c.drawImage(eye,0,0,1672,941)
    c.resetTransform()
    c.globalCompositeOperation='destination-in'
    const mask=c.createLinearGradient(0,0,0,ink.height)
    for(const [p,a] of [[0,0],[.18,.18],[.32,1],[.68,1],[.82,.18],[1,0]])
      mask.addColorStop(p,'rgba(0,0,0,'+a+')')
    c.fillStyle=mask
    c.fillRect(0,0,ink.width,ink.height)
    // Feather the narrow tips so the straightened texture never shows its black corners.
    c.translate(ink.width/2,ink.height/2)
    c.scale(ink.width/2,ink.height/2)
    const taper=c.createRadialGradient(0,0,0,0,0,1.05)
    taper.addColorStop(.63,'#fff')
    taper.addColorStop(1,'#fff0')
    c.fillStyle=taper
    c.fillRect(-1,-1,2,2)
    return ink
  }
  function rowScar(x,y,len,breadth,elapsed){
    if(elapsed<0||elapsed>.50||len<=0)return
    const front=ease(elapsed/.15),tail=mix(elapsed,.21,.50)
    const radius=Math.min(48,breadth*.5)
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,-breadth/2,len*front,breadth)
    ctx.clip()
    ctx.globalAlpha*=1-tail
    const band=ctx.createLinearGradient(0,-breadth/2,0,breadth/2)
    band.addColorStop(0,'#632aff0d')
    band.addColorStop(.5,'#100538e6')
    band.addColorStop(1,'#632aff0d')
    ctx.fillStyle=band
    ctx.fillRect(0,-breadth/2,len,breadth)
    const seed=Math.floor(elapsed*21)
    const open=ease(elapsed/.12)*(1-tail**2)
    ctx.translate(len/2,0)
    // Only stretch the two brush tips. The pupil keeps its aspect ratio.
    const img=eyeTexture()
    if(img&&open>0){
      const s=radius/184
      const w=213*s,h=img.height*s*open
      ctx.drawImage(img,0,0,635,450,-len/2,-h/2,len/2-w,h)
      ctx.drawImage(img,635,0,426,450,-w,-h/2,w*2,h)
      ctx.drawImage(img,1061,0,611,450,w,-h/2,len/2-w,h)
    }
    for(const sign of [-1,1]){
      const offset=sign*radius*.7*open
      filament(sign*len*.5,0,-sign*len*.39,offset,4,seed+sign)
      for(let i=0;i<8;i++){
        const p=(.166+i*.071+elapsed*.28)%1
        const px=sign*len*p*.5,py=(i%2?1:-1)*radius*(.93-p*.55)
        star(px,py,3+3*Math.sin(i+elapsed*16),'#e8d6ff')
      }
    }
    spark(len*(front-.5),0,27*(1-tail),0)
    if(front>.6)spark(-len*.5,0,18*(1-tail),0)
    ctx.restore()
  }
  // The blade spans the column. The eye opens across it, in screen space.
  function columnScar(x,width,elapsed){
    if(elapsed<0)return
    const h=ch*stage.rows/2,front=ease(elapsed/.14),tail=mix(elapsed,.23,duration-columnAt)
    const open=ease((elapsed-.025)/.135)*(1-tail*tail)
    const w=width*.46,r=Math.min(35,w*.42)
    ctx.save()
    ctx.translate(x,topY+h)
    ctx.beginPath()
    ctx.rect(-width/2,-h,width,2*h*front)
    ctx.clip()
    ctx.globalAlpha*=1-tail
    const aura=ctx.createLinearGradient(-w,0,w,0)
    for(const [at,c] of [[0,'#5214fb00'],[.39,'#5415f9b0'],[.5,'#f4cfff'],[.61,'#5415f9b0'],[1,'#5214fb00']])aura.addColorStop(at,c)
    ctx.fillStyle=aura
    ctx.fillRect(-w,-h,2*w,2*h)
    for(const side of [-1,1]){
      const dx=side*w*open
      for(let i=0;i<2;i++){
        const end=i?h:-h
        filament(0,end,dx*.68,-end*.92,7,Math.floor(elapsed*24)+i+side)
        ray(dx*.24,end*.42,i?-Math.PI/2-.09*side:Math.PI/2+.09*side,h*.53,2,'#cca5ff')
      }
      for(let i=0;i<14;i++){
        const p=(i*.618+elapsed*1.3)%1
        const y=h*(p*2-1)
        gemShard(dx*(.16+.72*Math.sin(i*7.1)**2),y,3+7*Math.sin(Math.PI*p),side*.23,i%2?'#b275ff':'#5718d0')
      }
    }
    // Ink splinters follow the blade, tapering towards both ends.
    for(const side of [-1,1]){
      for(let i=0;i<36;i++){
        const p=(i*.618+elapsed*.66)%1
        const y=(2*p-1)*h
        const b=Math.sin(p*Math.PI)*open
        const x=side*(13+27*Math.sin(i*13.1)**2)*b
        const len=26+55*Math.cos(i*7)**2
        polygon([x*.64,y-len,x*1.12,y-4,x*.84,y-10,x*.98,y+len*.8,x*.32,y+len],
          i%4?'#20003f95':'#ad63ffad')
        ray(x,y,Math.PI*.5+side*.06,len*.88,1.2*b,i%3?'#5018bb':'#f6eaff')
      }
    }
    for(const [span,c] of [[21,'#ad6aff'],[16,'#ffffff'],[12,'#23034c'],[2,'#ffaaff']]){
      const b=span*open
      ctx.beginPath();ctx.moveTo(0,-h)
      ctx.quadraticCurveTo(b*2,0,0,h)
      ctx.quadraticCurveTo(-b*2,0,0,-h)
      ctx.fillStyle=c
      ctx.fill()
    }
    spark(0,h*(2*front-1),24,0)
    if(open>0){
      ctx.save()
      ctx.scale(open,open)
      ctx.beginPath();ctx.moveTo(-w,0)
      ctx.bezierCurveTo(-w*.48,-r*.24,-w*.26,-r*2.48,w,0)
      ctx.bezierCurveTo(w*.48,r*.24,w*.26,r*2.48,-w,0)
      const iris=ctx.createRadialGradient(0,0,r*.8,0,0,w)
      iris.addColorStop(0,'#080018');iris.addColorStop(.65,'#3d0d88');iris.addColorStop(1,'#d095ff')
      ctx.fillStyle=iris;ctx.fill()
      stroke('#7628ff',8);stroke('#f7eaff',2)
      const img=eyeTexture()
      if(img){
        // Take only the round seal from the original art at uniform scale.
        oval(0,0,r*1.1,r*1.1,'#100225')
        ctx.clip()
        ctx.drawImage(img,635,12,426,426,-r*1.18,-r*1.18,r*2.36,r*2.36)
      }else star(0,0,r,'#fff')
      ctx.restore()
    }
    ctx.restore()
  }
  function paint(f){
    if(f.type==='balemoon'){FontaineFX.paintBalemoon(f);return}
    const {age,x,y,data:{column}}=f
    const fade=1-mix(age,lastHit(f)+.12,duration)
    ctx.save()
    ctx.fillStyle='rgba(6,2,26,'+(.19*ease(age/.18)*fade)+')'
    ctx.fillRect(0,0,1536,864)
    if(age>=rowAt){
      rowScar(left,y,stage.cols*cw,ch,age-rowAt)
      if(column!=null){
        const width=Math.min(stage.cols-column,heroes.raiden.columns)
        columnScar(X(column+width/2),cw*width,age-columnAt)
      }
    }
    ctx.save()
    ctx.globalAlpha=fade
    const action=BattlePoses.special('musou',f.t)
    const draw=action==='胸口拔刀'
    const size=116*unitScale
    const foot=y+41*unitScale
    const aura=ctx.createRadialGradient(x,y,8,x,y,96)
    aura.addColorStop(0,'#f3e5ffdf')
    aura.addColorStop(.36,'#8437ffaa')
    aura.addColorStop(1,'#3603c300')
    oval(x,y,96,96,aura)
    for(let i=0;i<3;i++)arc(x,foot,41+6*i,11+2*i,age*6+i*2.1,2.7,'#d1a2ff',2)
    battlePose('raiden',action,size,x,foot)
    if(draw){
      const [dx,dy]=releaseOffset('raiden',action,size)
      const sx=x+dx,sy=foot+dy
      spark(sx,sy,12+4*Math.sin(age*14),-.18)
      for(let i=0;i<5;i++){
        const angle=i*tau/5+age*.7
        filament(sx,sy,90*Math.cos(angle),72*Math.sin(angle),7,i+Math.floor(age*20))
      }
    }
    ctx.restore()
    ctx.restore()
  }
  return {duration,rowAt,columnAt,balemoonDuration,balemoonSnapAt,balemoonHitAt,hitAt,active,frozen,paint}
})()
