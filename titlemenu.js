// Title menu state model and lightweight Windrise atmosphere particles.
(function(root){
  const W=1536,H=864
  const SEEDS=26,MOTES=34,STARS=14
  let seeds=null,motes=null,stars=null

  function describeState(clearedCodes,levels,chapters,heroes,guardians){
    const clearedSet=clearedCodes instanceof Set?clearedCodes:new Set(clearedCodes||[])
    const totalLevels=levels.length
    const validCleared=levels.filter(l=>clearedSet.has(l.code)).length
    const allCleared=totalLevels>0&&validCleared===totalLevels
    const firstOpen=levels.findIndex(l=>!clearedSet.has(l.code))
    const nextIndex=firstOpen<0?Math.max(0,totalLevels-1):firstOpen
    const stage=levels[nextIndex]||levels[0]
    const chapter=chapters[stage.chapter]||chapters[0]
    const ctaLabel=validCleared===0?'开始游戏':allCleared?'重温征程':'继续征程'
    const ctaBadge=allCleared?'全通关':stage.code
    const lastLevel=levels[totalLevels-1]||stage
    const unlockedCount=(stage.roster?.length||0)+(stage.guardians?.length||0)
    const totalUnits=(lastLevel.roster?.length||0)+(lastLevel.guardians?.length||0)
    const featuredId=stage.unlock||null
    const featuredName=featuredId?(guardians?.[featuredId]?.name||heroes?.[featuredId]?.name||''):''
    const nations=chapters.map((ch,index)=>{
      const list=levels.filter(l=>l.chapter===index)
      const done=list.filter(l=>clearedSet.has(l.code)).length
      return {
        index,
        name:ch.name,
        region:ch.region,
        cleared:done,
        total:list.length,
        active:stage.chapter===index,
        complete:list.length>0&&done===list.length
      }
    })
    return {
      clearedCount:validCleared,
      totalLevels,
      progressPct:totalLevels?Math.round(validCleared/totalLevels*100):0,
      allCleared,
      nextIndex,
      stage,
      chapter,
      ctaLabel,
      ctaBadge,
      unlockedCount,
      totalUnits,
      featuredId,
      featuredName,
      nations
    }
  }

  function rand(n){return Math.sin(n*12.9898+78.233)*43758.5453%1}
  function seeded(n){const v=rand(n);return v<0?v+1:v}

  function initParticles(){
    seeds=Array.from({length:SEEDS},(_,i)=>({
      x:seeded(i*3+1)*W,
      y:seeded(i*3+2)*H,
      vx:-34-seeded(i*5+3)*44,
      vy:6+seeded(i*5+4)*16,
      r:2.2+seeded(i*7+5)*3.4,
      phase:seeded(i*11+6)*Math.PI*2,
      sway:14+seeded(i*13+7)*20,
      alpha:.35+seeded(i*17+8)*.48,
      tint:i%4===0?'#b2ffe8':'#fffdf0'
    }))
    motes=Array.from({length:MOTES},(_,i)=>({
      x:seeded(i*7+101)*W,
      y:seeded(i*7+102)*H,
      vx:-10-seeded(i*9+103)*18,
      vy:-7-seeded(i*9+104)*16,
      r:1.1+seeded(i*11+105)*2.5,
      phase:seeded(i*13+106)*Math.PI*2,
      alpha:.25+seeded(i*17+107)*.55,
      color:i%3===0?'#7be8d0':i%3===1?'#ffeab5':'#ffffff'
    }))
    stars=Array.from({length:STARS},(_,i)=>({
      x:680+seeded(i*5+201)*790,
      y:40+seeded(i*5+202)*520,
      size:3.5+seeded(i*7+203)*5.5,
      phase:seeded(i*11+204)*Math.PI*2,
      speed:.8+seeded(i*13+205)*1.1,
      color:i%2===0?'#fff4cf':'#a6ffea'
    }))
  }

  function drawFourPointStar(ctx,x,y,size,alpha,color){
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.translate(x,y)
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(0,-size)
    ctx.quadraticCurveTo(0,0,size,0)
    ctx.quadraticCurveTo(0,0,0,size)
    ctx.quadraticCurveTo(0,0,-size,0)
    ctx.quadraticCurveTo(0,0,0,-size)
    ctx.fill()
    ctx.restore()
  }

  function drawAtmosphere(canvas,dt,time){
    if(!canvas)return
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    if(!seeds)initParticles()
    const step=Math.min(.05,Math.max(0,dt||0))
    ctx.clearRect(0,0,W,H)

    // Soft pulsing afternoon sunbeam wash from the Windrise oak crown (upper right).
    const pulse=.075+.03*Math.sin(time*.55)
    ctx.save()
    const beam=ctx.createRadialGradient(W*.86,H*.08,20,W*.78,H*.18,620)
    beam.addColorStop(0,'rgba(255,244,198,'+(pulse*1.45).toFixed(3)+')')
    beam.addColorStop(.45,'rgba(255,232,162,'+(pulse*.55).toFixed(3)+')')
    beam.addColorStop(1,'rgba(255,232,162,0)')
    ctx.fillStyle=beam
    ctx.fillRect(0,0,W,H)
    ctx.restore()

    // Rising anemo-jade & golden pollen motes.
    for(const m of motes){
      m.x+=m.vx*step+Math.sin(time*.9+m.phase)*8*step
      m.y+=m.vy*step
      if(m.y<-16){m.y=H+16;m.x=seeded(m.phase*13+time)*W}
      if(m.x<-16){m.x=W+16}
      const tw=.55+.45*Math.sin(time*1.8+m.phase)
      ctx.save()
      ctx.globalAlpha=m.alpha*tw
      const g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r*3.6)
      g.addColorStop(0,m.color)
      g.addColorStop(.38,m.color)
      g.addColorStop(1,'rgba(255,255,255,0)')
      ctx.fillStyle=g
      ctx.beginPath()
      ctx.arc(m.x,m.y,m.r*3.6,0,Math.PI*2)
      ctx.fill()
      ctx.restore()
    }

    // Dandelion fluff drifting diagonally across the sky from the sacred tree.
    for(const s of seeds){
      s.x+=s.vx*step
      s.y+=(s.vy+Math.sin(time*1.25+s.phase)*s.sway)*step
      if(s.x<-40||s.y>H+40){
        s.x=W+20+Math.abs(Math.sin(time+s.phase))*120
        s.y=Math.max(20,(s.phase/6.28)*H*.82-60)
      }
      const tilt=-.35+.24*Math.sin(time*1.6+s.phase)
      ctx.save()
      ctx.translate(s.x,s.y)
      ctx.rotate(tilt)
      ctx.globalAlpha=s.alpha
      ctx.strokeStyle=s.tint
      ctx.lineWidth=1.1
      // Stem
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(s.r*2.2,s.r*2.7)
      ctx.stroke()
      // Plume rays
      for(let k=-2;k<=2;k++){
        const ang=-Math.PI*.68+k*.26
        ctx.beginPath()
        ctx.moveTo(0,0)
        ctx.lineTo(Math.cos(ang)*s.r*2.5,Math.sin(ang)*s.r*2.5)
        ctx.stroke()
      }
      // Glowing core
      ctx.fillStyle='#ffffff'
      ctx.beginPath()
      ctx.arc(0,0,1.45,0,Math.PI*2)
      ctx.fill()
      ctx.restore()
    }

    // Subtle shimmering four-point star glints near the sunlit canopy.
    for(const st of stars){
      const a=Math.max(0,Math.sin(time*st.speed+st.phase))
      if(a<.25)continue
      drawFourPointStar(ctx,st.x,st.y,st.size*(.65+.35*a),(a-.25)*.72,st.color)
    }
  }

  const api={describeState,drawAtmosphere}
  if(typeof module!=='undefined')module.exports=api
  else root.TitleMenu=api
})(typeof window!=='undefined'?window:globalThis)
