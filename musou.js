'use strict'

// All poses and strikes share the battle clock, including pause and 2×.
const Musou=(()=>{
  const duration=1.56,rowAt=.78,columnAt=1.06
  const active=()=>fx.find(f=>f.type==='musou')
  const lastHit=f=>f.data.column==null?rowAt:columnAt
  function frozen(){
    const f=active()
    return !!f&&f.age<lastHit(f)+.18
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
  // Local +x is the strike direction. The second pass turns through 90 degrees.
  // The clipping rectangle spans precisely the cells used for damage.
  function scar(x,y,len,breadth,elapsed,vertical){
    if(elapsed<0||elapsed>.50||len<=0)return
    const front=ease(elapsed/.15),tail=mix(elapsed,.18,.50)
    const tilt=Math.min(breadth*.22,len*.07)
    ctx.save()
    ctx.translate(x,y)
    if(vertical)ctx.rotate(Math.PI/2)
    ctx.beginPath()
    ctx.rect(0,-breadth/2,len*front,breadth)
    ctx.clip()
    ctx.globalAlpha*=1-tail
    const band=ctx.createLinearGradient(0,-breadth/2,0,breadth/2)
    band.addColorStop(0,'#632aff0a')
    band.addColorStop(.35,'#3d1a9599')
    band.addColorStop(.5,'#100538')
    band.addColorStop(.65,'#3d1a9599')
    band.addColorStop(1,'#632aff0a')
    ctx.fillStyle=band
    ctx.fillRect(0,-breadth/2,len,breadth)
    const seed=Math.floor(elapsed*17)
    filament(0,tilt,len,-2*tilt,6,seed)
    if(!vertical){
      ray(0,tilt,-.035,len*.52,3,'#f9ecff')
      ray(len,-tilt,Math.PI-.035,len*.52,3,'#f9ecff')
    }
    for(let i=0;i<2;i++){
      const side=i===0?1:-1
      ctx.beginPath()
      ctx.moveTo(0,tilt)
      ctx.bezierCurveTo(.42*len,tilt+side*breadth*.36,.49*len,-tilt+side*breadth*.48,len,-tilt)
      stroke('#914bff65',10)
      stroke('#e2ceff',1.6)
    }
    spark(front*len,tilt*(1-2*front),32*(1-tail),-.15)
    ctx.restore()
  }
  function paint(f){
    const {age,x,y,data:{column}}=f
    const fade=1-mix(age,lastHit(f)+.12,duration)
    ctx.save()
    ctx.fillStyle='rgba(6,2,26,'+(.19*ease(age/.18)*fade)+')'
    ctx.fillRect(0,0,1536,864)
    if(age>=rowAt){
      scar(left,y,stage.cols*cw,ch,age-rowAt,false)
      if(column!=null)scar(X(column+.5),topY,ch*stage.rows,cw,age-columnAt,true)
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
  return {duration,rowAt,columnAt,active,frozen,paint}
})()
