// Chapter V (Fontaine). All timers use simulation time. Deterministic RNG via g.rng().
(function(root){
  const {heroes,guardians,enemies}=typeof module!=='undefined'?require('./rules.js'):root.Rules
  const eps=1e-8
  const tau=Math.PI*2
  function wrapAngle(a){
    a%=tau
    if(a>Math.PI)a-=tau
    if(a<-Math.PI)a+=tau
    return a
  }
  const within=(a,b,w=1.5,r=1)=>Math.abs(a.row-b.row)<=r&&Math.abs(a.x-b.x)<=w+eps
  const in5x5=(u,p)=>Math.abs(p.row-u.row)<=2&&Math.abs(p.x-u.x)<=2.5+eps
  const inEllipse2=(u,p)=>{
    const dx=(p.x-u.x)/2,dy=(p.row-u.row)/2
    return dx*dx+dy*dy<=1+eps
  }
  const canTarget=(g,m)=>!m.dead&&g.entered(m)
  const isWaterImmune=m=>{const e=enemies[m.kind];return e?.selfAura==='water'||e?.immuneElement==='water'}
  const inRevelry=(g,u)=>!!u&&g.units.some(f=>f.hp>0&&f.kind==='furina'&&f.revelryUntil>g.time+eps&&within(u,f))
  const salonDefs=[
    {id:'chevalmarin',name:'海薇玛夫人',period:1,damage:10,amount:.5,icd:3,splash:0,frame:0,offset:1.16},
    {id:'usher',name:'乌瑟勋爵',period:2,damage:20,amount:1,icd:3,splash:0,frame:1,offset:.99},
    {id:'crabaletta',name:'谢贝蕾妲小姐',period:4.5,damage:40,amount:1,icd:0,splash:.5,frame:2,offset:.91}
  ]

  function init(g){
    g.droplets=[]
    g.bubbles=[]
    g.salons=[]
    g.singers=[]
    g.beams=[]
    g.ftFx=[]
  }
  function pushFx(g,kind,x,row,duration=.5,extra={}){
    g.ftFx.push({kind,x,row,start:g.time,duration,...extra})
  }
  function spawnDroplet(g,x,row,offset=.24){
    const max=heroes.sigewinne.dropletCap||6
    const life=heroes.sigewinne.dropletLife||15
    const clampedX=Math.max(.1,Math.min(g.stage.cols-.1,x))
    g.droplets.push({id:++g.id,x:clampedX,row,offset,expires:g.time+life})
    if(g.droplets.length>max)g.droplets.shift()
    pushFx(g,'dropletUp',clampedX,row+offset,.45)
  }
  function returningTide(g,u,h){
    const skill=h.recast
    const hit={element:h.element,weapon:h.weapon,antiAir:h.antiAir,areaHit:true,
      damage:skill.damage*buffScale(g,u,h.element),amount:skill.amount}
    u.tideAt=g.time
    g.emit('fontaineAttack',u,'敛目')
    pushFx(g,'returningTide',u.x,u.row,skill.duration)
    for(const m of g.area(u))if(g.entered(m)&&!isWaterImmune(m))g.hit(m,hit)
    // Separate the two arcs even when only half a cell remains on the right.
    const edge=u.col===g.stage.cols-1
    for(let i=0;i<skill.droplets;i++){
      const y=i%3-1
      const x=(edge ? .14 : .48)+Math.floor(i/3)*.24+(y===0 ? (edge ? .02 : .07) : 0)
      spawnDroplet(g,u.x+x,u.row,y*.32)
    }
  }
  function onAdd(g,u){
    const h=heroes[u.kind]
    if(!h?.fontaine)return
    if(u.kind==='arlecchino'){
      u.bond=h.startBond
      u.noHeal=true
    }
    if(u.kind==='navia')u.hpLossAccum=0
    if(u.kind==='furina'){
      u.form='ousia'
      u.fanfare=0
      u.revelryUntil=0
      u.revelryAt=null
      u.next=g.time+h.first
    }
    if(u.kind==='neuvillette'){
      u.chargeState='idle'
      u.chargeLeft=0
      u.absorbed=0
      u.restUntil=0
    }
  }
  function buffScale(g,u,element){
    if(!u)return 1
    let bonus=(u.upgrades||0)*heroes.mavuika.upgrade
    if(u.approvedUntil>g.time+eps)bonus+=heroes.bennett.buff
    if(element==='ice'&&u.iceUntil>g.time+eps)bonus+=u.iceBonus
    if(u.mixUntil>g.time+eps)bonus+=heroes.xilonen.buff
    if(u.spiritUntil>g.time+eps)bonus+=heroes.iansan.buff
    // Chevreuse: 3x3 allies get +30% fire/electro direct dmg when overload happened in last 5s (non-stacking)
    if(element==='fire'||element==='electro'){
      const boosted=g.units.some(c=>c.hp>0&&c.kind==='chevreuse'&&c.overloadUntil>g.time+eps&&within(u,c))
      if(boosted)bonus+=heroes.chevreuse.buff
    }
    // Furina: 3x3 allies get +75% all direct dmg during Revelry (non-stacking)
    if(inRevelry(g,u))bonus+=heroes.furina.revelryBuff
    return 1+bonus
  }
  function healScale(g,target){
    return inRevelry(g,target)?1+(heroes.furina.revelryHealBuff||0):1
  }
  function buffHero(g,u,h){
    if(!h?.damage)return h
    const scale=buffScale(g,u,h.element)
    if(scale===1&&!(u.windBuff&&u.kind==='jean'))return h
    const out={...h,damage:h.damage*scale}
    if(h.skillDamage!=null)out.skillDamage=h.skillDamage*scale
    return out
  }
  function onOverload(g){
    const dur=heroes.chevreuse.buffDuration
    for(const u of g.units){
      if(u.hp>0&&u.kind==='chevreuse'){
        u.overloadUntil=g.time+dur
        pushFx(g,'chevreuseAura',u.x,u.row,.6)
        g.emit('fontaineBuff',u,'装药')
      }
    }
  }
  function roseSalvo(g,u){
    const h=heroes.navia
    pushFx(g,'navia',u.x,u.row,1.15)
    g.emit('fontaineAttack',u,'鸣礼')
    const targets=g.mobs.filter(m=>canTarget(g,m)&&!enemies[m.kind].air&&m.row===u.row&&m.x>=u.x-eps&&m.x<=u.x+h.range+eps)
    const scale=buffScale(g,u,h.element)
    g.touchCores(h.element,p=>p.row===u.row&&p.x>=u.x-eps&&p.x<=u.x+h.range+eps)
    for(const m of targets){
      g.hit(m,{damage:h.damage*scale,element:h.element,amount:h.amount,armorFactor:h.armorFactor,areaHit:true,weapon:h.weapon})
    }
  }
  function crimsonMoonBurst(g,u){
    const h=heroes.arlecchino
    const bond=u.bond||0
    const dmg=(h.exitBase+bond*h.exitPerBond)*buffScale(g,u,h.element)
    // Emit balemoon before hits/deaths so all impact effects & labels hold until the climax shatter.
    g.emit('balemoon',u,{bond,damage:dmg})
    g.touchCores(h.element,p=>inEllipse2(u,p))
    for(const m of g.mobs){
      if(!m.dead&&inEllipse2(u,pOrM(m))){
        g.hit(m,{damage:dmg,element:h.element,amount:h.amount,antiAir:true,areaHit:true,weapon:h.weapon,allowUnentered:true})
      }
    }
    u.bond=0
  }
  const pOrM=m=>({x:m.x,row:m.row})
  function onHeroHpChange(g,u,delta){
    const change=Math.abs(delta||0)
    if(change<=eps||!u)return
    const maxHp=u.maxHp??heroes[u.kind]?.hp
    if(!maxHp)return
    const gain=(change/maxHp)/.02
    if(gain<=eps)return
    for(const f of g.units){
      if(f.hp>0&&f.kind==='furina'&&within(u,f)){
        f.fanfare=Math.min(heroes.furina.fanfareCap,(f.fanfare||0)+gain)
        if(f.fanfare>=heroes.furina.revelryCost-eps&&f.revelryAt==null){
          f.revelryAt=g.time+heroes.furina.revelryDelay
        }
      }
    }
  }
  function onHeroDamaged(g,u,hpLoss){
    if(hpLoss<=eps)return
    if(u.kind==='arlecchino'){
      const maxHp=u.maxHp||heroes.arlecchino.hp
      u.bond=(u.bond||0)+(hpLoss/maxHp)*100
    }
    if(u.kind==='navia'&&u.hp>=eps){
      const step=heroes.navia.lossStep
      u.hpLossAccum=(u.hpLossAccum||0)+hpLoss
      while(u.hpLossAccum+eps>=step){
        u.hpLossAccum-=step
        roseSalvo(g,u)
      }
    }
  }
  function onHeroDeath(g,u){
    if(u.kind==='navia')roseSalvo(g,u)
    if(u.kind==='furina'){
      g.salons=g.salons.filter(s=>s.owner!==u)
      g.singers=g.singers.filter(s=>s.owner!==u)
    }
    if(u.kind==='neuvillette')g.beams=g.beams.filter(b=>b.owner!==u)
    if(u.kind==='arlecchino'){crimsonMoonBurst(g,u);return true}
    return false
  }
  function onRemove(g,u){
    if(u.kind==='furina'){
      g.salons=g.salons.filter(s=>s.owner!==u)
      g.singers=g.singers.filter(s=>s.owner!==u)
    }
    if(u.kind==='neuvillette')g.beams=g.beams.filter(b=>b.owner!==u)
    if(u.kind==='arlecchino'&&g.state==='running'){crimsonMoonBurst(g,u);return true}
    return false
  }
  function lyneyShot(g,u,h){
    const maxHp=u.maxHp||h.hp
    const floor=maxHp*.5
    const loss=Math.min(Math.max(0,u.hp-floor),maxHp*h.selfLoss)
    if(loss>eps){
      u.hp-=loss
      onHeroHpChange(g,u,-loss)
      pushFx(g,'selfLoss',u.x,u.row,.45,{loss})
    }
    const lostRatio=Math.max(0,(maxHp-u.hp)/maxHp)
    return (1+lostRatio)*buffScale(g,u,h.element)
  }
  function healLowestHp(g,source,rows,amount){
    const injured=g.units.filter(a=>a.hp>0&&a.kind!=='arlecchino'&&rows(a)&&a.hp<(a.maxHp??heroes[a.kind].hp)-eps)
    const target=injured.sort((a,b)=>a.hp-b.hp||b.col-a.col)[0]
    if(!target)return false
    const maxHp=target.maxHp??heroes[target.kind].hp
    const restored=Math.min(amount*healScale(g,target),maxHp-target.hp)
    target.hp+=restored
    if(restored>eps)onHeroHpChange(g,target,restored)
    g.emit('heal',target,{restored,shield:0,source})
    return true
  }
  function clorindeGuard(g,row){
    const h=guardians.clorinde
    const guard=g.guardRows[row]
    guard.clorindeAt=g.time
    const inLane=p=>p.row===row&&p.x>=-1-eps&&p.x<=h.range+eps
    const fireShot=(idx,dir)=>{
      const pool=g.mobs.filter(m=>canTarget(g,m)&&(dir>0?(m.row===row&&m.x>=-1-eps):inLane(m)))
      const t=pool.sort((a,b)=>dir>0?(a.x-b.x):(b.x-a.x))[0]
      const fxFrom=dir>0?0:(h.range-.45)
      pushFx(g,'clorindeShot',fxFrom,row,.24,{tx:t?t.x:(dir>0?h.range:0),dir})
      g.emit('clorindeShot',{row,x:dir>0?0:h.range},{index:idx,dir})
      if(!t)return
      const amt=idx===0?h.shotAmount:0
      g.hit(t,{damage:h.shotDamage,element:h.element,amount:amt,antiAir:true,weapon:h.weapon})
    }
    const firePierce=(dir)=>{
      const fromX=dir>0?-.55:h.range
      const toX=dir>0?h.range:-.55
      pushFx(g,'clorindePierce',fromX,row,.50,{toX,dir,range:h.range})
      g.emit('clorindePierce',{row,x:dir>0?0:h.range},{range:h.range,dir})
      g.touchCores(h.element,inLane)
      for(const m of g.mobs){
        if(!m.dead&&inLane(m))g.hit(m,{damage:h.pierceDamage,element:h.element,amount:h.pierceAmount,antiAir:true,areaHit:true,weapon:h.weapon})
      }
    }
    // Outbound leg: 3 shots right (0.0, 0.3, 0.6) -> lightning pierce dash to x=3 (0.9)
    for(let i=0;i<h.shots;i++){
      if(i===0)fireShot(0,1)
      else g.delayed.push({next:g.time+i*h.shotInterval,interval:0,remaining:1,apply:()=>fireShot(i,1)})
    }
    const outPierceAt=h.shots*h.shotInterval
    g.delayed.push({next:g.time+outPierceAt,interval:0,remaining:1,apply:()=>firePierce(1)})
    // Return leg: turn around (1.2) -> 3 shots left (1.2, 1.5, 1.8) -> lightning pierce dash back home (2.1)
    const turnAt=outPierceAt+(h.turnDelay??.3)
    for(let i=0;i<h.shots;i++){
      g.delayed.push({next:g.time+turnAt+i*h.shotInterval,interval:0,remaining:1,apply:()=>fireShot(i,-1)})
    }
    const retPierceAt=turnAt+h.shots*h.shotInterval
    g.delayed.push({next:g.time+retPierceAt,interval:0,remaining:1,apply:()=>firePierce(-1)})
  }
  function pickBubbleTarget(g,center,prev){
    const pool=g.mobs.filter(m=>canTarget(g,m)&&within(m,center))
    if(!pool.length)return null
    const others=pool.filter(m=>m!==prev)
    const list=others.length?others:pool
    return list.sort((a,b)=>Math.hypot(a.x-center.x,a.row-center.row)-Math.hypot(b.x-center.x,b.row-center.row))[0]
  }
  function triggerRevelry(g,u,h){
    u.fanfare=Math.max(0,(u.fanfare||0)-h.revelryCost)
    u.revelryAt=null
    u.revelryUntil=g.time+h.revelryDuration
    pushFx(g,'revelry',u.x,u.row,.9)
    g.emit('fontaineAttack',u,u.form==='pneuma'?'白狂欢':'狂欢')
  }
  function toggleFurinaForm(g,u,h){
    const toPneuma=u.form!=='pneuma'
    u.form=toPneuma?'pneuma':'ousia'
    pushFx(g,'furinaSwitch',u.x,u.row,.55,{form:u.form})
    if(toPneuma){
      for(const s of g.salons){
        if(s.owner===u)pushFx(g,'salonOut',s.x,s.row,.35)
      }
      g.salons=g.salons.filter(s=>s.owner!==u)
      const sx=Math.min(g.stage.cols-.4,u.x+.56)
      g.singers.push({
        id:++g.id,owner:u,x:sx,row:u.row,
        nextHeal:g.time+h.singerPeriod,lastHeal:-10
      })
      pushFx(g,'singerIn',sx,u.row,.48)
      g.emit('fontaineAttack',u,'白起手')
    }else{
      for(const s of g.singers){
        if(s.owner===u)pushFx(g,'singerOut',s.x,s.row,.35)
      }
      g.singers=g.singers.filter(s=>s.owner!==u)
      u.next=g.time+h.first
      g.emit('fontaineAttack',u,'起手')
    }
  }
  function drainSalonAllies(g,owner){
    for(const a of g.units){
      if(a.hp<=0||!within(a,owner))continue
      const maxHp=a.maxHp??heroes[a.kind].hp
      const floor=maxHp*.5
      if(a.hp<=floor+eps)continue
      const loss=Math.min(a.hp-floor,maxHp*.02)
      if(loss>eps){
        a.hp-=loss
        onHeroHpChange(g,a,-loss)
        onHeroDamaged(g,a,loss)
      }
    }
  }
  // Leave the closest positions to the shorter-range members when targets coincide.
  function followSalonTarget(g,s){
    const {target,def}=s
    if(!target||!canTarget(g,target))return
    const nearer=g.salons.filter(other=>other.def.offset<def.offset&&other.row===target.row)
    const preferred=s.facing||(def.id==='usher'&&g.salons.length>1?-1:1)
    // A deployed hero may occupy two adjacent candidate positions.
    const lastSlot=def.splash?0:nearer.length+2
    let best=Infinity
    for(let slot=0;slot<=lastSlot;slot++)for(const facing of [1,-1]){
      const x=target.x-facing*(def.offset+slot*.72)
      if(x<.36||x>g.stage.cols-.36)continue
      const score=slot+(facing===preferred?0:.2)
        +(g.units.some(a=>a.row===target.row&&Math.abs(a.x-x)<.6)?4:0)
        +(nearer.some(other=>Math.abs(other.x-x)<.68)?10:0)
      if(score>=best)continue
      best=score
      s.facing=facing
      s.x=x
    }
    s.row=target.row
  }
  function expireSalons(g){
    if(!g.salons.length)return
    g.salons=g.salons.filter(s=>{
      if(s.owner.hp<=0||!g.units.includes(s.owner))return false
      if(g.time+eps<s.expires)return true
      pushFx(g,'salonOut',s.x,s.row,.35)
      return false
    })
  }
  function summonSalon(g,u,h){
    const enemiesAlive=g.mobs.filter(m=>canTarget(g,m))
    if(!enemiesAlive.length)return
    // Hero actions run before the companion tick. Free a slot expiring on this very step.
    expireSalons(g)
    const available=salonDefs.filter(def=>!g.salons.some(s=>s.owner===u&&s.def===def))
    if(!available.length)return
    const pick=available[Math.floor(g.rng()*available.length)]
    const target=enemiesAlive[Math.floor(g.rng()*enemiesAlive.length)]
    const s={
      id:++g.id,owner:u,def:pick,x:u.x,row:u.row,target,
      expires:g.time+h.duration,nextAtk:g.time+pick.period,hits:0,lastAtk:-10
    }
    g.salons.push(s)
    u.next=g.time+h.interval
    followSalonTarget(g,s)
    pushFx(g,'salonIn',s.x,s.row,.45)
    g.emit('fontaineAttack',u,'起手')
  }
  function salonAttack(g,s){
    const owner=s.owner
    if(!s.target||!canTarget(g,s.target)){
      const list=g.mobs.filter(m=>canTarget(g,m))
      s.target=list.length?list[Math.floor(g.rng()*list.length)]:null
      followSalonTarget(g,s)
    }
    if(!s.target)return
    drainSalonAllies(g,owner)
    const def=s.def
    const idx=s.hits++
    const amt=def.icd?(idx%def.icd===0?def.amount:0):def.amount
    const scale=buffScale(g,owner,'water')
    const dmg=def.damage*scale
    s.lastAtk=g.time
    const impact={facing:s.facing,air:!!enemies[s.target.kind].air}
    if(def.splash){
      const hitBox=p=>p.row===s.target.row&&Math.abs(p.x-s.target.x)<=def.splash+eps
      pushFx(g,'crabSplash',s.target.x,s.target.row,.54,{...impact,radius:def.splash})
      for(const m of g.mobs){
        if(canTarget(g,m)&&hitBox(m))g.hit(m,{damage:dmg,element:'water',amount:amt,antiAir:true,areaHit:true,weapon:'catalyst'})
      }
    }else{
      pushFx(g,def.id==='chevalmarin'?'waterDart':'tentacleWhip',s.target.x,s.target.row,.38,impact)
      g.hit(s.target,{damage:dmg,element:'water',amount:amt,antiAir:true,weapon:'catalyst'})
    }
  }
  function lowestHpIn5x5(g,u){
    const list=g.mobs.filter(m=>canTarget(g,m)&&!isWaterImmune(m)&&in5x5(u,m))
    if(!list.length)return null
    return list.sort((a,b)=>a.hp-b.hp||a.x-b.x)[0]
  }
  function absorbBeamDroplets(g,b){
    const u=b.owner,h=heroes.neuvillette
    if(!inRevelry(g,u)||!g.droplets.length)return
    while(g.droplets.length){
      const d=g.droplets.shift()
      b.expires+=h.revelryDropletExtend||1
      const maxHp=u.maxHp||h.hp
      const restored=Math.min(maxHp*h.dropletHeal*healScale(g,u),maxHp-u.hp)
      if(restored>eps){
        u.hp+=restored
        onHeroHpChange(g,u,restored)
        g.emit('heal',u,{restored,shield:0,source:u})
      }
      pushFx(g,'absorb',d.x,d.row+d.offset,.42,{tx:u.x,tr:u.row,extend:true})
    }
  }
  function absorbDroplets(g,u,h){
    while(u.absorbed<h.maxDroplets&&g.droplets.length){
      const d=g.droplets.shift()
      u.absorbed++
      u.chargeLeft=Math.max(0,u.chargeLeft-h.dropletReduce)
      const maxHp=u.maxHp||h.hp
      const restored=Math.min(maxHp*h.dropletHeal*healScale(g,u),maxHp-u.hp)
      if(restored>eps){
        u.hp+=restored
        onHeroHpChange(g,u,restored)
        g.emit('heal',u,{restored,shield:0,source:u})
      }
      pushFx(g,'absorb',d.x,d.row+d.offset,.42,{tx:u.x,tr:u.row})
    }
  }
  function rotateBeam(g,b,dt){
    const u=b.owner,h=heroes.neuvillette
    if(!b.target||!canTarget(g,b.target)||isWaterImmune(b.target)||!in5x5(u,b.target)){
      b.target=lowestHpIn5x5(g,u)
    }
    if(b.target){
      const dx=b.target.x-u.x,dy=b.target.row-u.row
      if(Math.hypot(dx,dy)>1e-6){
        const want=Math.atan2(dy,dx)
        const diff=wrapAngle(want-b.angle)
        const step=(tau/h.turnPeriod)*dt
        b.angle=Math.abs(diff)<=step?want:wrapAngle(b.angle+Math.sign(diff)*step)
      }
    }
    b.aimX=u.x+Math.cos(b.angle)
    b.aimRow=u.row+Math.sin(b.angle)
  }
  function beamHit(g,b){
    const u=b.owner,h=heroes.neuvillette
    if(!b.target||!canTarget(g,b.target)||isWaterImmune(b.target)||!in5x5(u,b.target)){
      b.target=lowestHpIn5x5(g,u)
    }
    if(!b.target)return
    const maxHp=u.maxHp||h.hp
    const floor=maxHp*.5
    if(u.hp>floor+eps){
      const loss=Math.min(u.hp-floor,maxHp*h.beamHpCost)
      u.hp-=loss
      onHeroHpChange(g,u,-loss)
    }
    const ux=Math.cos(b.angle),uy=Math.sin(b.angle)
    const scale=buffScale(g,u,h.element)
    const dmg=h.beamDamage*scale
    let hitTarget=false
    for(const m of g.mobs){
      if(!canTarget(g,m)||isWaterImmune(m)||!in5x5(u,m))continue
      const mx=m.x-u.x,my=m.row-u.row
      const proj=mx*ux+my*uy
      const perp=Math.abs(mx*uy-my*ux)
      if(proj>=-.2&&perp<=h.beamHalfWidth+eps){
        g.hit(m,{damage:dmg,element:h.element,amount:h.beamAmount,antiAir:true,areaHit:true,weapon:h.weapon})
        if(m===b.target)hitTarget=true
      }
    }
    const want=Math.atan2(b.target.row-u.row,b.target.x-u.x)
    if(hitTarget||Math.abs(wrapAngle(want-b.angle))<.25){
      pushFx(g,'beamPulse',b.target.x,b.target.row,.34)
    }
    if(!canTarget(g,b.target)||!in5x5(u,b.target)){
      b.target=lowestHpIn5x5(g,u)
    }
  }

  const actions={
    snapshot(g,u,h){
      if(g.time+eps<u.next)return
      pushFx(g,'charlotte',u.x,u.row,.65)
      g.emit('fontaineAttack',u,'闪拍')
      for(const m of g.area(u)){
        if(!m.dead)g.hit(m,{...h,damage:h.damage*buffScale(g,u,h.element),areaHit:true,allowUnentered:true})
      }
      for(const a of g.units){
        if(a.hp<=0||a===u||a.kind==='arlecchino'||!within(a,u))continue
        const maxHp=a.maxHp??heroes[a.kind].hp
        const restored=Math.min(h.heal*healScale(g,a),maxHp-a.hp)
        if(restored>eps){
          a.hp+=restored
          onHeroHpChange(g,a,restored)
          g.emit('heal',a,{restored,shield:0,source:u})
        }
      }
      u.hp=0
    },
    bubble(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      const first=targets.sort((a,b)=>a.x-b.x)[0]
      g.bubbles.push({
        id:++g.id,source:u,x:u.x,row:u.row,fromX:u.x,fromRow:u.row,
        toX:first.x,toRow:first.row,anchor:{x:first.x,row:first.row},
        target:first,step:-1,start:g.time,flight:.35,nextAt:g.time+.35
      })
      g.emit('fontaineAttack',u,'普攻')
    },
    navia(g,u){
      // Pure reactive defender; damage triggered by HP loss thresholds and combat death.
    },
    salon(g,u,h){
      if((u.fanfare||0)>=h.revelryCost-eps){
        if(u.revelryAt==null)u.revelryAt=g.time+h.revelryDelay
        if(g.time+eps>=u.revelryAt)triggerRevelry(g,u,h)
      }
      if(u.form==='pneuma')return
      if(g.time+eps<u.next)return
      summonSalon(g,u,h)
    },
    bondSlash(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      g.reduceCooldown(u.kind,h.attackRefund)
      const idx=u.strikes||0
      u.strikes=idx+1
      const spent=(u.bond||0)*h.bondConsumeRate
      u.bond=Math.max(0,(u.bond||0)-spent)
      const amt=idx%h.icd===0?h.amount:0
      const base=h.damage+h.bondDmgPerPoint*spent
      const dmg=base*buffScale(g,u,h.element)
      pushFx(g,'bondSlash',u.x,u.row,.38,{range:h.range,powered:spent>1})
      g.emit('fontaineAttack',u,'赤镰')
      g.touchCores(h.element,p=>p.row===u.row&&p.x>=u.x-eps&&p.x<=u.x+h.range+eps)
      for(const m of targets){
        g.hit(m,{damage:dmg,element:h.element,amount:amt,areaHit:true,weapon:h.weapon})
      }
    },
    judge(g,u,h){
      if(u.chargeState==='beam')return
      if(u.chargeState==='rest'){
        if(g.time+eps<u.restUntil)return
        u.chargeState='idle'
      }
      const target=lowestHpIn5x5(g,u)
      if(u.chargeState==='idle'){
        if(!target)return
        u.chargeState='charge'
        u.chargeLeft=h.chargeTime
        u.absorbed=0
        absorbDroplets(g,u,h)
        g.emit('fontaineAttack',u,'起手')
        return
      }
      if(u.chargeState==='charge'){
        if(!target){u.chargeState='idle';u.chargeLeft=0;return}
        absorbDroplets(g,u,h)
        u.chargeLeft-=g.stepTime
        if(u.chargeLeft<=eps){
          u.chargeState='beam'
          u.chargeLeft=0
          const b={
            id:++g.id,owner:u,target,angle:Math.atan2(target.row-u.row,target.x-u.x),aimX:target.x,aimRow:target.row,start:g.time,expires:g.time+h.beamDuration,
            nextHit:g.time,hitsLeft:Math.round(h.beamDuration/h.beamInterval)
          }
          g.beams.push(b)
          g.emit('fontaineAttack',u,'推裁')
        }
      }
    }
  }

  function tick(g,dt){
    g.ftFx=g.ftFx.filter(f=>g.time<f.start+f.duration)
    g.droplets=g.droplets.filter(d=>d.expires>g.time+eps)
    // Sigewinne bouncing bubbles
    const hSig=heroes.sigewinne
    g.bubbles=g.bubbles.filter(b=>{
      if(g.time+eps<b.nextAt)return true
      const nextStep=b.step+1
      if(nextStep>=hSig.bounces.length)return false
      const victim=b.target&&canTarget(g,b.target)?b.target:pickBubbleTarget(g,b.anchor,null)
      if(victim){
        b.anchor={x:victim.x,row:victim.row}
        const dmg=hSig.bounces[nextStep]*buffScale(g,b.source,'water')
        const amt=(nextStep===0||nextStep===hSig.bounces.length-1)?hSig.amount:0
        const isLast=nextStep===hSig.bounces.length-1
        let landed=false
        if(isLast){
          const hitList=g.mobs.filter(m=>canTarget(g,m)&&m.row===victim.row&&Math.abs(m.x-victim.x)<=.5+eps)
          for(const m of hitList){g.hit(m,{damage:dmg,element:'water',amount:amt,antiAir:true,areaHit:true,weapon:'bow'});landed=true}
          pushFx(g,'bubbleBurst',victim.x,victim.row,.48)
        }else{
          landed=!!g.hit(victim,{damage:dmg,element:'water',amount:amt,antiAir:true,weapon:'bow'})
          pushFx(g,'seaBubble',victim.x,victim.row,.35)
        }
        if(landed&&b.source?.hp>0){
          healLowestHp(g,b.source,a=>Math.abs(a.row-b.source.row)<=1,hSig.heal)
        }
      }
      b.step=nextStep
      if(nextStep>=hSig.bounces.length-1){
        for(let i=0;i<hSig.droplets;i++){
          spawnDroplet(g,b.anchor.x+(i===0?-.32:.32),b.anchor.row)
        }
        return false
      }
      const nxt=pickBubbleTarget(g,b.anchor,victim)
      b.fromX=b.toX;b.fromRow=b.toRow
      b.target=nxt
      b.toX=nxt?nxt.x:b.anchor.x+.2
      b.toRow=nxt?nxt.row:b.anchor.row
      b.start=g.time
      b.flight=hSig.bounceInterval
      b.nextAt=g.time+hSig.bounceInterval
      return true
    })
    // Furina Salon companions
    expireSalons(g)
    // Position melee members first without changing the order of simultaneous attacks.
    const formation=g.salons.length>1?[...g.salons].sort((a,b)=>a.def.offset-b.def.offset):g.salons
    for(const s of formation)followSalonTarget(g,s)
    for(const s of g.salons){
      if(g.time+eps>=s.nextAtk){
        salonAttack(g,s)
        s.nextAtk=g.time+s.def.period
      }
    }
    // Furina Singer of Many Waters companions (Pneuma healing mode)
    const hFur=heroes.furina
    g.singers=g.singers.filter(s=>{
      const u=s.owner
      if(!u||u.hp<=0||!g.units.includes(u)||u.form!=='pneuma')return false
      s.x=Math.min(g.stage.cols-.4,u.x+.56)
      s.row=u.row
      if(g.time+eps>=s.nextHeal){
        s.nextHeal=g.time+hFur.singerPeriod
        const injured=g.units.filter(a=>a.hp>0&&a.kind!=='arlecchino'&&a.hp<(a.maxHp??heroes[a.kind].hp)-eps)
          .sort((a,b)=>a.hp-b.hp||b.col-a.col||a.row-b.row)
          .slice(0,hFur.singerTargets||3)
        if(injured.length){
          s.lastHeal=g.time
          for(const a of injured){
            const maxHp=a.maxHp??heroes[a.kind].hp
            const restored=Math.min(hFur.singerHeal*healScale(g,a),maxHp-a.hp)
            if(restored>eps){
              a.hp+=restored
              onHeroHpChange(g,a,restored)
              g.emit('heal',a,{restored,shield:0,source:u})
              pushFx(g,'singerHeal',a.x,a.row,.52,{fromX:s.x,fromRow:s.row})
            }
          }
        }
      }
      return true
    })
    // Neuvillette Equitas beams
    g.beams=g.beams.filter(b=>{
      if(b.owner.hp<=0||!g.units.includes(b.owner))return false
      absorbBeamDroplets(g,b)
      rotateBeam(g,b,dt)
      while(g.time+eps>=b.nextHit&&b.nextHit<b.expires-eps){
        beamHit(g,b)
        b.nextHit+=heroes.neuvillette.beamInterval
      }
      if(g.time+eps>=b.expires){
        b.owner.chargeState='rest'
        b.owner.restUntil=g.time+heroes.neuvillette.rest
        return false
      }
      return true
    })
  }

  // Enemy casts lock a cell, a supporting target, or a lane footprint.
  const frontLine=(g,m,e)=>g.units.filter(u=>u.hp>0&&u.row===m.row&&
    m.x>=u.x-eps&&m.x-u.x<=e.reach+eps).sort((a,b)=>b.x-a.x)
  const machinery=(g,m)=>g.area(m).filter(t=>t!==m&&g.entered(t)&&enemies[t.kind].mechanical)
  const missingArmor=t=>enemies[t.kind].armor-t.armor
  function aimEnemy(g,m,e){
    if(e.steps&&m.walked+eps<e.steps)return
    if(m.kind==='recordHound')return {shape:'self'}
    if(m.kind==='clockAmp')return machinery(g,m).length?{shape:'area'}:null
    if(m.kind==='builderMek'){
      const target=machinery(g,m).filter(t=>t.armor>0&&missingArmor(t)>0)
        .sort((a,b)=>missingArmor(b)-missingArmor(a))[0]
      return target&&{shape:'repair',target}
    }
    if(m.kind==='galeRogue')return {shape:'line'}
    const line=frontLine(g,m,e)
    if(!line.length)return
    if(m.kind==='tideRogue'||m.kind==='annihilationMek')return {shape:'line'}
    const target=m.kind==='taintedSpout'?line.at(-1):m.kind==='geoProbe'?line[1]||line[0]:line[0]
    const strong=e.boosted&&m.hp<=e.threshold*e.hp
    return {shape:'tile',x:target.x,row:target.row,spread:strong?1:e.spread||0,power:strong?e.boosted:e.power}
  }
  function fireEnemy(g,m,e,c){
    const flash=(t,style)=>pushFx(g,'enemyStrike',t.x,t.row,.38,{fromX:m.x,fromRow:m.row,style})
    m.strikeUntil=g.time+.38
    if(c.shape==='self'){
      m.sprintUntil=g.time+e.duration
      flash(m,'flash')
    }else if(c.shape==='area'){
      for(const t of machinery(g,m)){
        t.overclockUntil=g.time+e.duration
        flash(t,'gear')
      }
    }else if(c.shape==='repair'){
      const t=c.target
      if(t.armor>0&&machinery(g,m).includes(t)){
        t.armor+=Math.min(e.repair,missingArmor(t))
        flash(t,'repair')
      }
    }else if(c.shape==='line'){
      const targets=frontLine(g,m,e)
      if(m.kind==='galeRogue'){
        if(m.rootUntil>g.time)return
        const end=Math.max(0,targets[0]?.x??m.x-e.reach)
        flash({x:end,row:m.row},m.kind)
        g.move(m,end,m.row,.24)
        if(targets.length)g.damageHero(targets[0],e.power)
      }else{
        flash({x:Math.max(0,m.x-e.reach),row:m.row},m.kind)
        for(const u of targets)g.damageHero(u,e.power)
      }
    }else{
      for(let row=Math.max(0,c.row-c.spread);row<=Math.min(g.stage.rows-1,c.row+c.spread);row++){
        flash({row,x:c.x},m.kind)
        const u=g.at(row,Math.floor(c.x))
        if(u?.hp>0)g.damageHero(u,c.power*(e.shieldFactor&&(u.shield||u.jade||u.opal)?e.shieldFactor:1))
      }
    }
  }
  function endEnemyCast(g,m){
    m.cast=null
    m.readyAt=g.time+enemies[m.kind].cd
  }
  function breakArmor(g,m){
    if(!m.cast)return
    endEnemyCast(g,m)
    g.emit('cancel',m)
  }
  function advanceEnemy(g,m,dt){
    const e=enemies[m.kind]
    if(!e.cast||!g.entered(m))return false
    if(!m.cast){
      if((m.casts||0)>=e.uses||g.time+eps<m.readyAt)return false
      const aim=aimEnemy(g,m,e)
      if(!aim)return false
      m.casts=(m.casts||0)+1
      m.cast={...aim,left:e.cast,hits:e.hits||1}
      m.biting=false
    }else{
      const c=m.cast
      c.left-=dt
      if(c.left<=eps){
        fireEnemy(g,m,e,c)
        if(m.cast!==c)return true
        if(--c.hits)c.left+=e.interval
        else endEnemyCast(g,m)
      }
    }
    return true
  }

  const api={advanceEnemy,breakArmor,init,onAdd,onRemove,onHeroHpChange,onHeroDamaged,onHeroDeath,onOverload,buffScale,healScale,buffHero,lyneyShot,clorindeGuard,tick,actions,in5x5,inEllipse2,inDiamond13:inEllipse2,spawnDroplet,returningTide,toggleFurinaForm}
  if(typeof module!=='undefined')module.exports=api
  else root.FontaineBattle=api
})(globalThis)
