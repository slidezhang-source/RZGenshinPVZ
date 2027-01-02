// Chapter VI. Placement cells stay stable while a rider travels.
(function(root){
  const node=typeof module!=='undefined'
  const {heroes,enemies}=node?require('./rules.js'):root.Rules
  const {canHit,seal}=node?require('./islandbattle.js'):root.IslandBattle
  const {buffScale,healScale,onHeroHpChange,inEllipse2}=node?require('./fontainebattle.js'):root.FontaineBattle
  const eps=1e-8
  const near=(a,b)=>Math.abs(a.row-b.row)<=1&&Math.abs(a.x-b.x)<=1+eps
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.row-b.row)
  const valid=(g,m,h)=>!m.dead&&g.entered(m)&&canHit(m,h)
  const live=(g,u)=>u.hp>0&&g.units.includes(u)
  const first=list=>list.sort((a,b)=>a.x-b.x)[0]
  const random=(g,list)=>list[Math.min(list.length-1,Math.floor(g.rng()*list.length))]
  const later=(g,delay,apply)=>g.delayed.push({next:g.time+delay,interval:0,remaining:1,apply})
  function show(g,u,action,target=u,extra={}){
    g.emit('natlan',u,{action,x:target.x,row:target.row,...extra})
  }
  function strike(g,u,m,damage,amount,element=heroes[u.kind].element,extra={}){
    const h=heroes[u.kind]
    const scale=buffScale(g,u,element)*(element==='wind'?1+(u.windBuff||0):1)
    g.hit(m,{damage:damage*scale,amount,element,natlan:h.natlan,weapon:h.weapon,...extra},true)
  }
  function area(g,u,contains,damage,amount,extra={}){
    const h=heroes[u.kind]
    g.touchCores(h.element,contains)
    for(const m of g.mobs)if(valid(g,m,h)&&contains(m))
      strike(g,u,m,damage,amount,h.element,{areaHit:true,...extra})
  }
  function kinich(g,u,h,targets){
    if(g.time+eps<u.next)return
    if(!u.breaths){u.breaths=h.breaths;show(g,u,'召唤')}
    const m=first(targets)
    if(!m)return
    show(g,u,'吐息',m)
    area(g,u,p=>distance(p,m)<=h.radius+eps,h.damage,h.amount)
    u.breaths--
    u.next=g.time+h.period
  }
  function kachina(g,u,h){
    if(g.time+eps<u.next)return
    u.next=g.time+h.period
    u.stomps=(u.stomps||0)+1
    show(g,u,'震地')
    area(g,u,p=>p.row===u.row&&Math.abs(p.x-u.x)<=h.range+eps,h.damage,
      (u.stomps-1)%h.icd?0:h.amount,{armorFactor:h.armorFactor})
  }
  function mualani(g,u,h,targets){
    const m=first(targets)
    const exitX=g.stage.cols+.5
    const x=(u.surfX??u.x)+h.speed*g.stepTime
    if(!m||m.x>x+eps){
      u.surfX=x
      if(x>=exitX){u.hp=0;show(g,u,'离场',{x,row:u.row})}
      return
    }
    const inside=p=>p.row===m.row&&Math.abs(p.x-m.x)<=h.width/2+eps
    const hitEligible=t=>!t.dead&&canHit(t,h)&&inside(t)
    const count=g.mobs.filter(hitEligible).length
    show(g,u,'突袭',m)
    const total=h.damage*(1+h.extraTarget*(count-1))
    g.touchCores(h.element,inside)
    for(const t of g.mobs)if(hitEligible(t))
      strike(g,u,t,total/count,h.amount,h.element,{areaHit:true,allowUnentered:true})
    u.hp=0
  }
  function xilonen(g,u,h){
    if(g.time+eps<u.next)return
    u.next=g.time+h.period
    const lane=g.units.filter(a=>a.hp>0&&a.row===u.row)
    const buffTargets=lane.filter(a=>a.x>u.x&&a.x<=u.x+h.range)
    const healTarget=lane.filter(t=>t.kind!=='arlecchino'&&t.hp<(t.maxHp??heroes[t.kind].hp)-eps).sort((a,b)=>a.hp-b.hp)[0]
    const track=!buffTargets.length&&!healTarget?'原石':random(g,['原石','增伤','治疗'])
    if(track==='原石'){
      g.money+=h.production
      g.emit('income',u,h.production)
    }else if(track==='增伤'){
      for(const a of buffTargets)a.mixUntil=g.time+h.buffDuration
    }else if(healTarget){
      const a=healTarget
      const heal=()=>{
        if(!live(g,a))return
        const maxHp=a.maxHp??heroes[a.kind].hp
        const restored=Math.min(h.heal*healScale(g,a),maxHp-a.hp)
        if(restored<=eps)return
        a.hp+=restored
        onHeroHpChange(g,a,restored)
        g.emit('heal',a,{source:u,restored,shield:0})
      }
      heal();later(g,h.healGap,heal)
    }
    show(g,u,'打碟',u,{track})
  }
  function ororon(g,u,h,targets){
    if(g.time+eps<u.next||!targets.length)return
    u.next=g.time+h.period
    const seen=new Set()
    function bounce(from,m,left){
      const center={x:m.x,row:m.row}
      seen.add(m)
      show(g,u,'弹射',m,{fromX:from.x,fromRow:from.row})
      strike(g,u,m,h.damage,h.amount)
      if(!left)return
      later(g,h.bounceGap,()=>{
        const next=g.mobs.filter(t=>t!==m&&valid(g,t,h)&&Math.abs(t.row-center.row)<=1&&Math.abs(t.x-center.x)<=1.5+eps)
          .sort((a,b)=>Number(seen.has(a))-Number(seen.has(b))||distance(a,center)-distance(b,center))[0]
        if(next)bounce(center,next,left-1)
      })
    }
    bounce(u,first(targets),h.bounces)
  }
  function citlali(g,u,h){
    if(g.time+eps<u.next)return
    u.next=g.time+h.period
    for(let row=u.row-1;row<=u.row+1;row++){
      const lane=g.units.filter(a=>a.row===row&&a.hp>0).sort((a,b)=>b.x-a.x)
      if(!lane.length)continue
      const front=lane[0]
      for(const a of lane)if(a!==front)a.opal=0
      if(!front.opal)front.opalAt=g.time+h.pulse
      front.opal=h.wardHp
      front.opalSource=u
      show(g,u,'白曜',front)
    }
  }
  function pulse(g,a){
    if(!a.opal||a.opalAt>g.time+eps)return
    const h=heroes.citlali
    a.opalAt=g.time+h.pulse
    const inside=p=>p.row===a.row&&Math.abs(p.x-a.x)<=h.reach+.5+eps
    if(!g.mobs.some(m=>valid(g,m,h)&&inside(m)))return
    show(g,a,'霜脉')
    area(g,a.opalSource,inside,h.pulseDamage,h.amount)
  }
  function iansan(g,u,h){
    for(const a of g.units)if(a.hp>0&&near(a,u))a.spiritUntil=g.time+h.buffDuration
    show(g,u,'鼓舞')
    u.hp=0
  }
  function chasca(g,u,h,targets){
    if(!targets.length){u.charge=null;return}
    u.charge??=g.time-g.stepTime
    if(g.time+eps<u.charge+h.windup)return
    u.charge=null
    const colors=g.units.filter(a=>a.hp>0&&near(a,u)).map(a=>heroes[a.kind].element)
      .filter(el=>['fire','water','ice','electro'].includes(el))
    const aim=first(targets)
    function shoot(i){
      if(!live(g,u))return
      const m=g.inRange(aim,u,h)?aim:first(g.mobs.filter(t=>g.inRange(t,u,h)))
      if(!m)return
      const dyed=i<h.infused&&colors.length
      const el=dyed?random(g,colors):h.element
      const damage=dyed?Math.max(h.damage,colors.length*h.perAlly):h.damage
      show(g,u,'连射',m,{el,index:i})
      strike(g,u,m,damage,i%2?0:h.amount,el)
    }
    shoot(0)
    for(let i=1;i<h.shots;i++)later(g,h.shotGap*i,()=>shoot(i))
  }
  // Only her direct freeze/conduct hits or a swirl of her applied ice count.
  function rift(g,m,hit,{reaction,aura},iceOwner){
    const effect=reaction.effect
    const id=effect==='swirl'&&aura==='ice'?iceOwner:
      effect==='freeze'||effect==='conduct'?hit.skirkId:null
    if(!id)return
    const u=g.units.find(a=>a.id===id&&a.hp>0)
    if(!u||u.rifts.length>=heroes.skirk.riftCap)return
    const i=u.rifts.length
    u.rifts.push({x:m.x+(i-1)*.24,row:m.row,born:g.time})
  }
  function absorb(g,u,h){
    const rifts=u.rifts.splice(0)
    if(u.iceUntil<=g.time+eps)u.iceBonus=0
    if(rifts.length){
      u.iceBonus+=rifts.length*h.riftBonus
      u.iceUntil=g.time+h.buffDuration
    }
    return rifts
  }
  const inRiftSlash=(u,p,h=heroes.skirk)=>Math.abs(p.row-u.row)<=1&&p.x>=u.x&&p.x<=u.x+h.range+eps
  function skirk(g,u,h,targets){
    if(g.time+eps>=u.absorbAt){
      u.absorbAt+=h.absorbPeriod
      const rifts=absorb(g,u,h)
      if(rifts.length){
        const riftSlash=i=>{
          if(i>0&&!live(g,u))return
          show(g,u,'汲取',u,{rifts:i===0?rifts:[],slashIndex:i,slashTotal:rifts.length})
          const inside=p=>inRiftSlash(u,p,h)
          g.touchCores(h.element,inside)
          for(const m of g.mobs)if(valid(g,m,h)&&inside(m))
            strike(g,u,m,h.riftSlashDamage,0,h.element,{areaHit:true})
        }
        riftSlash(0)
        for(let i=1;i<rifts.length;i++)later(g,h.riftSlashGap*i,()=>riftSlash(i))
      }
    }
    const liveTargets=targets.filter(m=>!m.dead)
    if(!liveTargets.length||g.time+eps<u.next)return
    u.next=g.time+h.period
    show(g,u,'霜斩')
    g.touchCores(h.element,p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+h.range)
    for(const m of liveTargets)strike(g,u,m,h.damage,h.amount,h.element,{areaHit:true,skirkId:u.id})
  }
  // Cell boundaries, relative to the second column of the 4 × 3 footprint.
  const inStarfall=(u,p)=>Math.abs(p.row-u.row)<=1&&p.x>=u.x-1.5&&p.x<u.x+2.5
  function starfall(g,u){
    const h=heroes.skirk,rifts=absorb(g,u,h)
    g.emit('starfall',u,{x:u.x,row:u.row,rifts})
    g.touchCores(h.element,p=>inStarfall(u,p))
    for(let i=0;i<h.hits;i++){
      for(const m of g.mobs)if(!m.dead&&inStarfall(u,m))
        strike(g,u,m,h.exitDamage,0,h.element,{areaHit:true,antiAir:true,starHit:i,allowUnentered:true})
    }
  }
  function mavuika(g,u,h){
    if(u.col>=h.rear)return ride(g,u,h)
    if(g.time+eps<u.next)return
    u.next=g.time+h.period
    for(let row=u.row-1;row<=u.row+1;row++){
      const m=first(g.mobs.filter(t=>t.row===row&&valid(g,t,h)))
      if(!m)continue
      show(g,u,'焚曜',m)
      strike(g,u,m,h.damage,h.amount)
    }
  }
  function ride(g,u,h){
    const b=u.bike??={x:u.x,row:u.row,contacts:new Set()}
    if(!b.target||!valid(g,b.target,h)){
      b.target=g.mobs.filter(m=>valid(g,m,h)&&Math.abs(m.row-u.row)<=1&&m.x>=u.x&&m.x-u.x<=h.range+eps)
        .sort((a,b)=>distance(a,u)-distance(b,u))[0]
      b.orbit=null;b.lastTurn=-1
    }
    const m=b.target
    if(b.orbit==null){
      const dest=m||u,d=distance(dest,b),f=d?Math.min(1,h.drive*g.stepTime/d):1
      b.x+=(dest.x-b.x)*f;b.row+=(dest.row-b.row)*f
      if(m&&f===1){b.orbit=g.time;b.angle=0}
    }else{
      b.angle=(g.time-b.orbit)*Math.PI*2/h.turn
      const r=h.radius*Math.min(1,(g.time-b.orbit)*h.drive)
      b.x=m.x+r*Math.cos(b.angle);b.row=m.row+r*Math.sin(b.angle)
    }
    if(!m){b.contacts.clear();return}
    // The inner flame sweeps the focus once per turn. Wheels hit on contact entry.
    const turn=b.orbit==null?-1:Math.floor((g.time-b.orbit+eps)/h.turn)
    for(const t of b.contacts)if(t.dead)b.contacts.delete(t)
    const contact=p=>distance(b,p)<=h.contact
    g.touchCores(h.element,contact)
    for(const t of g.mobs){
      if(!valid(g,t,h))continue
      const overlap=contact(t)
      const sweep=t===m&&turn>=0&&turn!==b.lastTurn
      if((overlap||sweep)&&!b.contacts.has(t)){
        show(g,u,'撞击',t)
        strike(g,u,t,h.bikeDamage,h.bikeAmount,h.element,{areaHit:true})
      }
      if(overlap)b.contacts.add(t)
      else b.contacts.delete(t)
    }
    b.lastTurn=turn
  }
  function exit(g,u){
    const h=heroes.mavuika
    const from=u.bike||u
    g.emit('solar',u,{x:u.x,row:u.row,from:{x:from.x,row:from.row}})
    const inside=p=>inEllipse2(u,p)
    g.touchCores(h.element,inside)
    for(const m of g.mobs){
      if(!m.dead&&inside(m))
        strike(g,u,m,h.exitDamage,h.exitAmount,h.element,{areaHit:true,antiAir:true,allowUnentered:true})
    }
  }
  // Keep telegraphs and impacts on the same cells even if a defender is replaced.
  function aimEnemy(g,m,e){
    if(e.heal){
      const missing=t=>enemies[t.kind].hp-t.hp
      const target=g.mobs.filter(t=>t!==m&&!t.dead&&g.entered(t)&&missing(t)>eps&&
        Math.abs(t.row-m.row)<=1&&Math.abs(t.x-m.x)<=e.reach+eps).sort((a,b)=>missing(b)-missing(a))[0]
      if(target)return {target}
      return
    }
    const front=g.units.filter(u=>u.hp>0&&u.kind!=='mualani'&&u.row===m.row&&
      m.x>=u.x&&m.x-u.x<=e.reach+eps).sort((a,b)=>e.far?a.x-b.x:b.x-a.x)[0]
    if(!front)return
    const {x,row}=front
    if(e.jump)return {cells:[{row,x:Math.max(.5,x-e.jump)}]}
    const cells=[]
    for(let r=0;r<g.stage.rows;r++)for(let c=.5;c<g.stage.cols;c++){
      const dx=Math.abs(c-x),dy=Math.abs(r-row)
      const inside=e.dash?!dy&&c>=x&&c<=m.x:
        e.shape==='line'?!dy&&c<=m.x&&m.x-c<=e.reach+eps:
        e.shape==='cross'?dx+dy<=1:e.shape==='square'?Math.max(dx,dy)<=1:
        e.shape==='column'?!dx&&dy<=1:!dx&&!dy
      if(inside)cells.push({x:c,row:r})
    }
    return {cells}
  }
  function fireEnemy(g,m,e,{target,cells}){
    if(e.heal){
      if(target.dead)return
      const heal=Math.min(e.heal,enemies[target.kind].hp-target.hp)
      if(heal<=0)return
      target.hp+=heal
      g.emit('natlanStrike',m,{cells:[{x:target.x,row:target.row}],heal})
      return
    }
    const victims=g.units.filter(u=>u.hp>0&&u.kind!=='mualani'&&cells.some(p=>p.row===u.row&&p.x===u.x))
    if(e.dash||e.jump){
      if(m.rootUntil>g.time)return
      if(e.dash){
        victims.sort((a,b)=>b.x-a.x).splice(1)
        if(victims.length)cells=[{x:victims[0].x,row:m.row}]
      }
      const end=e.jump?cells[0].x:Math.min(m.x,cells[0].x+.5)
      if(e.dash&&!victims.length)cells=[cells[0]]
      g.emit('natlanStrike',m,{cells})
      g.move(m,end,m.row,.28)
      m.motion.jump=!!e.jump
      m.heldUntil=g.time+.28
      if(e.jump)return
    }else g.emit('natlanStrike',m,{cells})
    for(const u of victims){
      const shielded=u.shield>0||u.jade>0||u.opal>0
      const power=e.power+(shielded?(e.shieldBonus||0):0)
      g.damageHero(u,power*(e.execute&&u.hp<(u.maxHp||heroes[u.kind].hp)/2?e.execute:1))
      if(e.lock&&u.hp>0)seal(g,u,e.lock)
    }
  }
  function advanceEnemy(g,m,dt){
    const e=enemies[m.kind]
    if(!g.entered(m))return false
    if(m.cast){
      const c=m.cast
      c.left-=dt
      if(c.left<=eps){
        m.cast=null
        m.readyAt=g.time+(e.cd||0)
        m.strikeUntil=g.time+.34
        fireEnemy(g,m,e,c)
      }
      return true
    }
    if((m.casts||0)>=e.uses||g.time+eps<m.readyAt||e.needsArmor&&!m.armor||
      (e.jump||e.dash)&&m.rootUntil>g.time)return false
    const aim=aimEnemy(g,m,e)
    if(!aim)return false
    m.biting=false
    m.casts=(m.casts||0)+1
    m.cast={...aim,left:e.cast}
    g.emit('alert',m)
    return true
  }
  const api={advanceEnemy,actions:{kinich,kachina,mualani,xilonen,mavuika,ororon,citlali,iansan,chasca,skirk},pulse,exit,rift,starfall,inStarfall,inRiftSlash}
  if(node)module.exports=api
  else root.NatlanBattle=api
})(globalThis)
