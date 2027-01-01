// This function runs inside Playwright. Use actual combat events and verify the
// image and source rectangle that reached canvas, without forcing a pose name.
module.exports=function checkBattlePoses(only){
  const before=animationTime,drawImage=ctx.drawImage
  const boardTransform=ctx.getTransform().inverse()
  const sheets=new Map(),seen=new Set()
  for(const [id,{frames}] of Object.entries(poseAtlas.sheets)){
    const regions=new Map()
    for(const [action,[x,y]] of Object.entries(frames))regions.set(x+','+y,id+'/'+action)
    sheets.set(battleImage(id),regions)
  }
  ctx.drawImage=function(image,x,y,...args){
    const regions=sheets.get(image)
    if(regions){
      const frame=regions.get(x+','+y)
      if(!frame)throw Error('Unexpected combat cel '+x+','+y)
      if(frame.startsWith('arlecchino/')&&Musou.active()?.type==='balemoon'){
        const cut=Musou.active()
        const [, ,dx,dy,dw,dh]=args
        const transform=boardTransform.multiply(ctx.getTransform())
        const foot=transform.transformPoint({
          x:dx+dw*poseAtlas.pivot[0]/poseAtlas.width,
          y:dy+dh*poseAtlas.pivot[1]/poseAtlas.height
        })
        const height=dh*transform.d*poseHeight/poseAtlas.height
        if(Math.hypot(foot.x-cut.x,foot.y-cut.y-41*unitScale)>.01||Math.abs(height-116*unitScale)>.01)
          throw Error('如月长存角色偏离部署格或尺寸变化 '+frame)
      }
      seen.add(frame)
    }
    drawImage.call(ctx,image,x,y,...args)
  }
  const level=Rules.levels.at(-1)
  const gameFor=(id,guard=null)=>{
    fx.length=0
    const stage=Rules.trial.roster.includes(id)?Rules.trial:['candace','kachina'].includes(id)?{...level,roster:[...level.roster,id]}:level
    const g=new Engine.Game(effect,()=>.5,stage)
    const team=[...new Set([id,...g.pool])].slice(0,g.stage.teamSize)
    const error=g.chooseTeam(team,guard)
    if(error)throw Error(error)
    return g
  }
  const advance=(g,n=1)=>{
    for(let i=0;i<n;i++){
      animationTime+=1/60
      g.tick(1/60)
      advanceEffects(1/60)
    }
  }
  const dummy=g=>Object.assign(g.spawn(2,'scout'),{hp:50000,x:3.9,speed:0})
  try{
    for(const id of only||Object.keys(heroes)){
      const g=gameFor(id)
      const error=g.place(id,2,2)
      if(error)throw Error(id+' '+error)
      const u=g.units[0]
      // Keep an idle period in the deployment phase, even for consumables.
      actors(g)
      advance(g,45)
      actors(g)
      if(id==='furina'){
        // Three nearby allies losing 70% HP reach 100 fanfare.
        for(const [row,kind] of ['ember','gold','frost'].entries()){
          const err=g.place(kind,row+1,1)
          if(err)throw Error(err)
        }
      }
      const m=dummy(g)
      if(id==='skirk')Object.assign(m,{aura:'water',stacks:1})
      if(id==='kachina')m.x=2.96
      if(id==='mavuika'){
        const rider=gameFor(id)
        rider.place(id,2,5)
        advance(rider,20);actors(rider)
      }
      if(id==='candace')m.x=3.35
      g.start()
      let last
      for(let frame=0;frame<(['noelle','thoma'].includes(id)?31:21)*60;frame++){
        if(id==='jean'&&frame===120)m.x=8
        if(id==='jean'&&frame===576)m.x=3.9
        // Leave Xianyun's three lanes empty for a generation cycle, then return.
        if(id==='xianyun'&&frame===120)m.row=0
        if(id==='xianyun'&&frame===390)m.row=2
        if(id==='furina'&&frame===150)for(const ally of g.units.slice(1))g.damageHero(ally,heroes[ally.kind].hp*.7)
        if(id==='hutao'&&frame===200)g.damageHero(u,heroes.hutao.hp*.7)
        if(id==='furina'&&frame===540){
          g.cool.furina=g.time
          g.money+=heroes.furina.price
          g.place('furina',u.row,u.col)
          for(const ally of g.units.slice(1))g.damageHero(ally,heroes[ally.kind].hp*.2)
          u.fanfare=heroes.furina.fanfareCap
        }
        if(id==='navia'&&(frame===60||frame===105))g.damageHero(u,heroes.navia.lossStep*(frame===60?.8:.2))
        if(id==='itto'&&frame===136)g.damageHero(u,300)
        if(id==='zhongli'&&frame===120)g.place('remove',2,2)
        if(id==='raiden'&&frame===960&&!g.burst(u))throw Error('Missing burst')
        if(id==='neuvillette'&&frame===185){
          g.cool[id]=g.time
          g.money+=heroes[id].price
          const error=g.place(id,u.row,u.col)
          if(error)throw Error(error)
        }
        if(id==='noelle'&&frame===175)g.damageHero(u,u.shield)
        if(frame===33&&!['klee','zhongli','ayaka'].includes(id))g.damageHero(u,1)
        advance(g)
        if(!g.units.length){
          if(id==='kazuha'){
            paintEffects()
            advance(g,42)
            paintEffects()
          }
          if(id==='zhongli')advance(g,59)
          sumeruEffects(g)
          paintEffects()
          if(id==='raiden'){
            advance(g,39)
            paintEffects()
            advance(g,11)
            paintEffects()
            break
          }
          if(id==='iansan'){advance(g,3);paintEffects()}
          advance(g,id==='zhongli'?34:20)
          paintEffects()
          break
        }
        const action=BattlePoses.hero(g,u,motionOf(u),animationTime,poseAtlas.sheets[id].frames)
        if(last!==action){
          actors(g)
          if(!seen.has(id+'/'+action))throw Error(id+' failed to render '+action)
          last=action
        }
      }
      if(g.units.length){
        g.damageHero(u,1e5);advance(g);sumeruEffects(g);paintEffects()
        if(id==='skirk'){
          for(const age of [.30,.78,1.25,1.98]){
            advanceEffects(age-Musou.active().age)
            paintEffects()
          }
        }
        if(id==='mavuika'){
          for(const age of [.39,.72,1.22,1.59,1.94]){
            advanceEffects(age-Musou.active().age)
            paintEffects()
          }
        }
        if(id==='arlecchino'){
          for(const age of [.78,Musou.balemoonSnapAt+.08,Musou.balemoonHitAt+.12]){
            advanceEffects(age-Musou.active().age)
            paintEffects()
          }
        }
      }
    }
    for(const id of only?[]:Object.keys(Rules.guardians)){
      const g=gameFor('ember',id)
      g.start()
      const m=dummy(g)
      for(const x of [3,1,.35,.1,0]){
        m.x=x
        advance(g)
        actors(g)
        paintEffects()
      }
      if(id==='clorinde'){
        advance(g,Math.round(Rules.guardians.clorinde.shots*Rules.guardians.clorinde.shotInterval*60)+1)
        actors(g)
      }
      if(id==='xiao'){
        // Sample the leap, the grounded spear strike and the return independently.
        for(const frames of [7,13,12]){
          advance(g,frames)
          actors(g)
          paintEffects()
        }
        continue
      }
      advance(g,Math.round(durations[id==='sara'?'thunder':'phoenix']*25))
      actors(g)
      paintEffects()
    }
    return [...seen].sort()
  }finally{
    ctx.drawImage=drawImage
    animationTime=before
    fx.length=0
    preparePoses(keys,game.guardian)
  }
}
