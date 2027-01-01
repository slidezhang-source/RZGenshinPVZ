(function(root){
  const {heroes,guardians,enemies,revenge,auraCooldown,auraElements,stage,reactions,breachX}=typeof module!=='undefined'?require('./rules.js'):root.Rules
  const iz=typeof module!=='undefined'?require('./islandbattle.js'):root.IslandBattle
  const sm=typeof module!=='undefined'?require('./sumerubattle.js'):root.SumeruBattle
  const ft=typeof module!=='undefined'?require('./fontainebattle.js'):root.FontaineBattle
  const nt=typeof module!=='undefined'?require('./natlanbattle.js'):root.NatlanBattle
  const epsilon=1e-8
  function auraTimers(){
    return Object.fromEntries(auraElements.map(k=>[k,-Infinity]))
  }
  function canAttach(target,element,now,hit){
    if(!auraElements.includes(element))return false
    if(hit?.ignoreAuraCooldown)return true
    return now+epsilon>=(target.auraUntil?.[element]??-Infinity)
  }
  function markAttached(target,element,now,hit){
    if(!auraElements.includes(element))return
    target.auraUntil??=auraTimers()
    target.auraUntil[element]=now+auraCooldown
    if(element==='ice')target.iceOwner=hit.skirkId
  }
  function setAura(target,element,amount){
    target.stacks=amount>epsilon?Math.min(stage.cap,amount):0
    target.aura=target.stacks?element:null
    target.grassStacks=0
  }
  // Ice is always the first pool. Keep a lone grass aura in the normal slot.
  function setIceGrass(target,ice,grass){
    if(ice<=epsilon)return setAura(target,'grass',grass)
    setAura(target,'ice',ice)
    if(grass>epsilon)target.grassStacks=Math.min(stage.cap,grass)
  }
  function resolve(target,hit,now=0){
    const {element,amount=0}=hit
    if(element&&element===enemies[target.kind]?.immuneElement)
      return {damage:0,immune:true,aura:target.aura,reaction:null,extraReaction:null}
    const ward=enemies[target.kind]?.ward
    if(target.ward>0&&ward?.element==='abyss'){
      const direct=!hit.indirect&&hit.damage>0
      const cost=direct?(hit.natlan?ward.natlan:element?ward.normal:0):0
      const spent=Math.min(target.ward,cost)
      target.ward-=spent
      return {damage:0,shield:ward.element,spent,broken:!target.ward}
    }
    // Commit every part of the impact before break/hit listeners see the target.
    if(hit.type==='meteor'){
      target.armor=target.armorBonus=0
      target.hp-=hit.damage
      target.stoneUntil=Math.max(target.stoneUntil||0,now+hit.stone)
      return {damage:hit.damage,aura:target.aura,reaction:null,extraReaction:null}
    }
    // Wards spend elemental units only. Even the breaking hit is fully blocked.
    if(target.ward>0){
      const shield=enemies[target.kind].ward.element
      const rule=amount>0 && reactions[element]?.[shield]
      const before=target.ward
      const spent=amount*(rule?.consume??0)
      target.ward=Math.max(0,before-spent)
      if(target.ward<epsilon)target.ward=0
      return {damage:0,shield,spent:before-target.ward,broken:!target.ward}
    }
    const selfAura=enemies[target.kind]?.selfAura
    if(selfAura){
      target.aura=selfAura
      target.stacks=stage.cap
      target.grassStacks=0
      if(element===selfAura)return {damage:0,immune:true,aura:selfAura,reaction:null,extraReaction:null}
    }
    const aura=target.aura
    let reaction=null,extraReaction=null
    if(element && amount>0){
      target.auraUntil??=auraTimers()
      const thaw=element==='fire' && target.frozenUntil>now+epsilon
      // Thaw determines the damage bonus. Spend against the actual remaining aura.
      const pair=reactions[element]?.[aura]
      reaction=thaw?reactions.fire.ice:pair??null
      if(thaw)target.frozenUntil=0
      // A permanent aura still triggers the reaction, but never spends or replaces its gauge.
      if(!selfAura){
        const persistent=element!=='wind'&&element!=='geo'
        const attachable=persistent&&canAttach(target,element,now,hit)
        if((aura==='ice'||aura==='grass')&&(element==='ice'||element==='grass')){
          if(attachable){
            const ice=aura==='ice'?target.stacks:0
            const grass=aura==='grass'?target.stacks:target.grassStacks||0
            setIceGrass(target,ice+(element==='ice'?amount:0),grass+(element==='grass'?amount:0))
            markAttached(target,element,now,hit)
          }
        }else if(pair&&target.grassStacks){
          const ice=target.stacks-amount*pair.consume
          const surplus=-ice/pair.consume
          const grassRule=reactions[element].grass
          if(surplus>epsilon&&grassRule){
            extraReaction=grassRule
            const grass=target.grassStacks-surplus*grassRule.consume
            if(grass<0){
              if(attachable){
                setAura(target,element,-grass/grassRule.consume)
                markAttached(target,element,now,hit)
              }else setAura(target,null,0)
            }else setAura(target,'grass',grass)
          }else setIceGrass(target,ice,target.grassStacks)
        }else if(pair){
          const remaining=target.stacks-amount*pair.consume
          const carry=pair.effect==='overload'||element==='water'||aura==='water'||element==='grass'||aura==='grass'
          if(remaining<0&&persistent&&carry){
            if(attachable){
              setAura(target,element,-remaining/pair.consume)
              markAttached(target,element,now,hit)
            }else setAura(target,null,0)
          }else setAura(target,aura,remaining)
        }else if(!thaw&&attachable&&(!aura||aura===element)){
          setAura(target,element,amount+(aura===element?target.stacks:0))
          markAttached(target,element,now,hit)
        }
      }
    }
    if(reaction?.effect==='freeze'){
      const count=target.freezeCount||0
      const duration=Math.max(reaction.minDuration,reaction.duration-count*reaction.decay)
      const until=now+duration
      target.frozenUntil=Math.max(target.frozenUntil||0,until)
      target.freezeCount=count+1
    }
    if(reaction?.effect==='shock'){
      target.shocks??=[]
      target.shocks.push({next:now+reaction.interval,left:reaction.count,rule:reaction,weapon:hit.weapon,antiAir:hit.antiAir,allowUnentered:!!hit.allowUnentered})
    }
    const raw=hit.damage*(reaction?.multiplier??1)
    // Only the fraction spent on armor is amplified. Overflow hits HP at base strength.
    const factor=hit.exactPlate?1:(1+(target.armorBonus??0))*(hit.armorFactor??1)
    const absorbed=Math.min(target.armor,raw*factor,hit.armorCap??Infinity)
    const direct=target.armor>absorbed?0:Math.max(0,raw-absorbed/factor)
    target.armor-=absorbed
    if(target.armor<epsilon){
      target.armor=0
      target.armorBonus=0
    }
    target.hp-=direct
    return {damage:absorbed+direct,reaction,extraReaction,aura}
  }
  function isRanged(h){
    return h.ranged===true||h.type==='shot'||h.type==='lightning'||h.type==='crane'||h.type==='shrine'||h.type==='bubble'||h.type==='judge'
  }
  // Count both previous hits and pending flights when distributing a volley.
  function craneTarget(mobs,from,volley){
    let best=null,load=Infinity,distance=Infinity
    for(const m of mobs){
      const n=volley.assigned.get(m)||0
      const d=Math.hypot(m.x-from.x,m.row-from.row)
      if(n<load||n===load&&d<distance){
        best=m;load=n;distance=d
      }
    }
    if(best)volley.assigned.set(best,load+1)
    return best
  }
  function healWeakest(g,u,lane,amount,extra){
    const ratio=a=>a.hp/(a.maxHp??heroes[a.kind].hp)
    const injured=lane.filter(a=>a.kind!=='arlecchino'&&a.hp<(a.maxHp??heroes[a.kind].hp)-epsilon)
    const target=injured.sort((a,b)=>ratio(a)-ratio(b)||b.col-a.col)[0]
    if(!target)return false
    const restored=Math.min(amount*ft.healScale(g,target),(target.maxHp??heroes[target.kind].hp)-target.hp)
    target.hp+=restored
    if(restored>epsilon)ft.onHeroHpChange(g,target,restored)
    g.emit('heal',target,{restored,shield:0,source:u,...(extra||{})})
    return true
  }
  function hutaoBonus(u,h){
    const maxHp=u.maxHp??h.hp
    return (Math.max(0,(maxHp-u.hp)/maxHp)/h.lossStep)*h.lossDamage
  }
  function checkHutaoSoother(g,u){
    if(u.kind!=='hutao'||u.sootherUsed||u.hp<epsilon)return
    const h=heroes.hutao
    const maxHp=u.maxHp??h.hp
    if(u.hp/maxHp>h.burstThreshold+epsilon)return
    u.sootherUsed=true
    const dmg=(h.burstDamage+hutaoBonus(u,h))*ft.buffScale(g,u,h.element)
    const targets=g.mobs.filter(m=>g.inRange(m,u,h))
    g.emit('soother',u,{range:h.range,element:h.element})
    sm.touch(g,h.element,p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+h.range)
    for(const m of targets)g.hit(m,{damage:dmg,element:h.element,amount:h.burstAmount,areaHit:true,weapon:h.weapon})
    if(u.hp>=epsilon){
      const restored=Math.min(maxHp*h.burstHeal,maxHp-u.hp)
      if(restored>epsilon){
        u.hp+=restored
        ft.onHeroHpChange(g,u,restored)
        g.emit('heal',u,{restored,shield:0,source:u})
      }
    }
  }
  const actions={
    ...iz.actions,...sm.actions,...ft.actions,...nt.actions,
    approval(g,u,h){
      if(g.time+epsilon<u.next)return
      u.next=g.time+h.period
      const until=g.time+h.buffDuration
      for(const ally of g.units){
        if(ally.hp<=0||ally.row!==u.row||Math.abs(ally.col-u.col)>1)continue
        if(ally!==u)ally.approvedUntil=until
        // One shared cadence per recipient, including overlapping casts.
        if(!ally.approvalHeal||ally.approvalHeal.until<g.time-epsilon){
          ally.approvalHeal={source:u,next:g.time+h.pulse,until}
        }else Object.assign(ally.approvalHeal,{source:u,until})
      }
      g.emit('approval',u)
    },
    mapleDive(g,u,h){
      if(g.time+epsilon<u.next)return
      const targets=g.area(u)
      const nearest=targets.filter(m=>reactions.wind[m.aura]).sort((a,b)=>
        Math.hypot(a.row-u.row,a.x-u.x)-Math.hypot(b.row-u.row,b.x-u.x))[0]
      const element=nearest?.aura||'wind'
      // Snapshot shields and colour before any swirl can change another target.
      const pulled=targets.filter(m=>!m.rooted&&!(m.armor>0||m.ward>0))
      const landing=g.time+h.flight
      for(const m of pulled){
        g.move(m,u.x,u.row,h.flight)
        m.heldUntil=Math.max(m.heldUntil,landing)
      }
      for(const m of targets)g.hit(m,{...h,areaHit:true,allowUnentered:true})
      g.emit('mapleRise',u,{element})
      u.hp=0
      g.delayed.push({maple:true,next:landing,interval:0,remaining:1,apply:()=>{
        const damage=heroes.kazuha.damage*ft.buffScale(g,u,element)
        g.touchCores(element,p=>Math.abs(p.row-u.row)<=1&&Math.abs(p.x-u.x)<=1.5)
        for(const m of g.area(u))g.hit(m,{...h,damage,element,amount:0,areaHit:true,allowUnentered:true})
        g.emit('mapleLand',u,{element})
      }})
    },
    iceShard(g,u,h,targets){
      if(!targets.length){u.charge=null;return}
      if(g.time+epsilon<u.next-h.windup)return
      u.charge??=g.time
      if(g.time+epsilon<u.charge+h.windup)return
      u.charge=null
      u.lastAttack=g.time
      u.next=g.time+h.period
      const main=targets.reduce((a,b)=>a.x<=b.x?a:b)
      const aimX=main.x
      for(const m of g.mobs){
        if(m.dead||m.row!==u.row||!g.entered(m)||!iz.canHit(m,h)||Math.abs(m.x-aimX)>h.radius+epsilon)continue
        const damage=m===main?h.damage:h.damage*h.splashDamage/heroes.escoffier.damage
        g.hit(m,{...h,damage,areaHit:true})
      }
      g.emit('slash',u,{element:h.element,range:aimX-u.x})
    },
    heal(g,u,h){
      if(g.time+epsilon<u.next)return
      const lane=g.units.filter(a=>a.row===u.row&&a.hp>0)
      if(!lane.length)return
      if(healWeakest(g,u,lane,h.heal)){
        u.next=g.time+h.period
        return
      }
      const front=lane.sort((a,b)=>b.col-a.col)[0]
      const added=h.barrierCap!=null?Math.max(0,Math.min(h.barrier,h.barrierCap-front.shield)):h.barrier
      if(added<=epsilon)return
      front.shield+=added
      u.next=g.time+h.period
      g.emit('heal',front,{restored:0,shield:added,source:u})
    },
    meteor(g,u,h){
      if(g.time+epsilon<u.next)return
      u.next=h.jadePeriod?g.time+h.jadePeriod:Infinity
      for(let row=0;row<g.stage.rows;row++){
        const front=g.units.filter(a=>a.row===row&&a.hp>0)
          .sort((a,b)=>b.col-a.col)[0]
        if(front){
          front.jade=h.jade
          g.emit('jade',front)
        }
      }
    },
    combo(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      u.next=g.time+h.period
      u.count=((u.count||0)+1)%h.every
      const focus=targets.reduce((a,b)=>Math.hypot(a.x-u.x,a.row-u.row)<=Math.hypot(b.x-u.x,b.row-u.row)?a:b)
      g.emit('combo',u,{burst:!u.count,x:focus.x,row:focus.row})
      g.hit(focus,h)
      if(u.count){
        g.emit('cut',focus,false)
        return
      }
      sm.touch(g,h.element,p=>Math.abs(p.row-u.row)<=1&&p.x>=u.x&&p.x<=u.x+h.range)
      for(const m of targets){
        g.hit(m,{...h,damage:h.bonus,amount:0,areaHit:true})
        g.emit('cut',m,true)
      }
    },
    shield(g,u,h){
      if(g.time+epsilon<u.next)return
      u.shield=h.shield+(u.thomaGrant||0)
      u.shieldMax=u.shield
      u.next+=h.period
      g.emit('refresh',u)
    },
    mint(g,u,h){
      if(g.time+epsilon<u.next)return
      const canDouble=h.doubleChance&&(!h.bonusRegion||g.stage.region===h.bonusRegion)
      let amount=h.fortune?sm.lampIncome(g,h):canDouble&&g.rng()<h.doubleChance?h.yield*2:h.yield
      if(u.bud?.until>g.time&&!u.bud.source.dead)amount=Math.max(0,amount-enemies.dendro.drain)
      u.bud=null
      g.money+=amount
      u.cycle=u.next===u.firstAt ? (h.second??h.period) : h.period
      if(h.rearRate&&u.col<2&&(!h.bonusRegion||g.stage.region===h.bonusRegion))u.cycle/=h.rearRate
      u.next+=u.cycle
      g.emit('income',u,amount)
    },
    shot(g,u,h,targets){
      if(u.kind==='venti'){
        if(!targets.length||g.time+epsilon<u.next)return
        const step=u.shotStep||0
        const empowered=step===3
        u.shotStep=(step+1)%4
        u.next=g.time+(empowered?(h.period-3*h.shotGap):h.shotGap)
        const scale=(1+(u.windBuff||0))*ft.buffScale(g,u,h.element)
        const damage=(empowered?h.empoweredDamage:h.damage)*scale
        const amount=(step===0||empowered)?h.amount:0
        const aim=targets.reduce((p,q)=>p.x<=q.x?p:q)
        g.arrows.push({id:++g.id,x:u.x,origin:u.x,aimX:aim.x,row:u.row,kind:'venti',source:u,damage,amount,empowered,pierceRow:empowered,hitIds:empowered?new Set():null,scale:1})
        g.emit('shoot',u,{step,empowered})
        return
      }
      if(!targets.length){u.charge=null;return}
      if(u.charge==null){
        if(g.time+epsilon<u.next-h.windup)return
        u.charge=Math.max(u.next-h.windup,g.time-(u.kind==='tighnari'?g.stepTime:0))
      }
      if(g.time+epsilon<u.charge+h.windup)return
      u.next=g.time+h.period
      u.charge=null
      const shotIndex=u.shots||0
      u.shots=shotIndex+1
      const windBlade=u.kind==='wanderer'
      if(windBlade){
        u.step=g.time-u.lastAttack>=h.reset?1:((u.step||0)%3)+1
        u.lastAttack=g.time
      }
      const double=windBlade&&u.step===3
      const amount=h.icd?(shotIndex%h.icd===0?h.amount:0):h.amount
      const aim=targets.reduce((p,q)=>p.x<=q.x?p:q)
      const scale=u.kind==='lyney'?ft.lyneyShot(g,u,h):(1+(u.windBuff||0))*ft.buffScale(g,u,h.element)
      const moving=u.kind==='xingqiu'&&aim.speed&&!aim.biting&&(aim.frozenUntil||0)<=g.time&&(aim.stoneUntil||0)<=g.time&&(aim.rootUntil||0)<=g.time&&(aim.heldUntil||0)<=g.time?aim.speed:0
      const aimX=u.kind==='xingqiu'?u.x+Math.max(.2,aim.x-u.x)*h.speed/(h.speed+moving):aim.x
      g.arrows.push({id:++g.id,x:u.x,origin:u.x,aimX,row:u.row,kind:u.kind,source:u,amount,pierce:double,scale})
      g.emit('shoot',u)
    },
    cleave(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      if(u.kind==='hutao'){
        const base=heroes.hutao
        u.lastAttack=g.time
        u.next=g.time+base.period
        const loss=u.hp*base.selfLoss
        if(loss>epsilon){
          u.hp-=loss
          ft.onHeroHpChange(g,u,-loss)
          g.emit('selfLoss',u,{loss})
        }
        const hit={...base,damage:(base.damage+hutaoBonus(u,base))*ft.buffScale(g,u,base.element),areaHit:true}
        sm.touch(g,'fire',p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+base.range)
        for(const m of targets)g.hit(m,hit)
        g.emit('slash',u,{range:base.range,element:hit.element})
        checkHutaoSoother(g,u)
        return
      }
      const charged=h.rest!=null&&g.rested(u)
      const hit=h.rest!=null
        ?(charged?{...h,damage:h.skillDamage??h.damage}:{damage:h.damage,amount:0,weapon:h.weapon})
        :h
      u.lastAttack=g.time
      u.next=g.time+h.period
      if(u.kind==='jean'&&charged){
        const pullX=u.x+h.pullTo
        const pulled=targets.slice()
        for(const m of pulled){
          if(m.dead||m.rooted)continue
          g.move(m,pullX,u.row,h.pullDuration)
          m.heldUntil=Math.max(m.heldUntil,g.time+h.pullDuration)
        }
        g.emit('slash',u,{range:h.range,element:hit.element,gale:true,pullDuration:h.pullDuration,pullTo:h.pullTo})
        g.delayed.push({next:g.time+h.pullDuration,interval:0,remaining:1,apply:()=>{
          for(const m of pulled){
            if(m.dead)continue
            g.hit(m,hit)
            if(!m.dead)g.knockback(m,h.push,{launch:true})
          }
        }})
        return
      }
      if(hit.element==='fire')sm.touch(g,'fire',p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+h.range)
      for(const m of targets)g.hit(m,hit)
      if(charged)for(const m of targets)g.knockback(m,h.push)
      g.emit('slash',u,{range:h.range,element:hit.element})
    },
    lightning(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      u.next=g.time+h.period
      const shotIndex=u.shots||0
      u.shots=shotIndex+1
      const amount=h.icd?(shotIndex%h.icd===0?h.amount:0):h.amount
      const first=targets.reduce((a,b)=>a.x<=b.x?a:b)
      g.emit('bolt',u,{x:first.x,row:first.row})
      g.hit(first,{...h,amount})
      const nearby=g.near(first).filter(m=>m!==first&&g.entered(m))
      if(!nearby.length)return
      const second=nearby[Math.floor(g.rng()*nearby.length)]
      g.emit('bolt',first,{x:second.x,row:second.row})
      g.hit(second,{...h,amount:0})
    },
    crane(g,u,h,targets){
      while(u.stored<h.capacity&&g.time+epsilon>=u.next){
        u.stored++
        u.next+=h.period
      }
      if(!targets.length||!u.stored){u.volley=null;return}
      const gap=h.releaseGap||0
      let volley=u.volley
      if(volley){
        if(g.time+epsilon<volley.nextAt)return
      }else{
        if(g.time+epsilon<(u.releaseAt||0))return
        // A full bank pauses generation until launch begins. Partial banks keep their current progress.
        if(u.stored===h.capacity)u.next=g.time+h.period
        volley={row:u.row,size:u.stored,assigned:new Map(),hits:new Set(),left:u.stored,nextSlot:0,nextAt:g.time}
      }
      const slot=volley.nextSlot++
      const m=craneTarget(targets,u,volley)
      u.stored--
      volley.left--
      u.releaseAt=g.time+gap
      g.cranes.push({id:++g.id,kind:u.kind,x:u.x,row:u.row,scale:(1+(u.windBuff||0))*ft.buffScale(g,u,h.element),target:m,volley,slot,vx:m.x-u.x,vy:m.row-u.row})
      if(volley.left>0&&u.stored>0){
        volley.nextAt=g.time+gap
        u.volley=volley
      }else u.volley=null
      g.emit('crane',u,[m])
    },
    bomb(g,u,h){
      if(g.time+epsilon<u.next)return
      sm.touch(g,'fire',p=>Math.abs(p.row-u.row)<=1&&Math.abs(p.x-u.x)<=1.5)
      for(const m of g.area(u))g.hit(m,{...h,allowUnentered:true})
      g.emit('blast',u)
      u.hp=0
    }
  }
  class Game{
    constructor(emit=()=>{},rng=Math.random,level=stage){
      this.emit=emit
      this.rng=rng
      this.stage=level
      this.id=this.time=this.wave=this.spawned=this.summoned=this.kills=this.melts=0
      this.nextWaveAt=null
      this.reactionCount=0
      this.lives=level.lives
      this.money=level.budget
      this.incomeAt=level.incomePeriod
      this.units=[];this.mobs=[];this.arrows=[];this.cranes=[];this.cool={}
      this.vortices=[];this.snow=[];this.tenko=[];this.fires=[]
      this.cores=[];this.flights=[];this.delayed=[];this.signals=[];this.sand={}
      ft.init(this)
      this.pool=level.roster.slice()
      this.team=this.pool.length<=level.teamSize?this.pool.slice():null
      this.setGuardian(level.guardians[0]??null)
      this.state='ready'
    }
    setGuardian(kind){
      this.guardian=kind
      const remaining=guardians[kind]?.uses??0
      this.guardRows=Array.from({length:this.stage.rows},()=>({remaining,readyAt:0}))
    }
    get protection(){return this.guardRows.map(g=>g.remaining>0)}
    chooseTeam(ids,guardian=null){
      if(this.state!=='ready'||this.units.length)return '已部署，无法更换阵容'
      if(ids.length!==Math.min(this.stage.teamSize,this.pool.length)||new Set(ids).size!==ids.length||
         ids.some(id=>!this.pool.includes(id)))return '请选择完整且不重复的阵容'
      const unlocked=this.stage.guardians??[]
      if(guardian!==null&&!unlocked.includes(guardian))return '守护尚未解锁'
      this.team=ids.slice()
      this.setGuardian(guardian)
    }
    add(kind,row,col){
      const h=heroes[kind]
      const firstAt=this.time+h.first
      const unit={id:++this.id,kind,row,col,x:col+.5,hp:h.hp,jade:0,shield:h.shield??0,firstAt,cycle:h.first,next:firstAt,lastAttack:this.time,charge:null}
      if(kind==='skirk')Object.assign(unit,{rifts:[],absorbAt:this.time+h.absorbPeriod,iceBonus:0,iceUntil:0})
      if(h.type==='crane')Object.assign(unit,{stored:0,volley:null,releaseAt:0})
      this.units.push(unit)
      sm.buffs(this)
      ft.onAdd(this,unit)
      if(h.type==='flame')actions.flame(this,unit,h)
    }
    burst(u){return iz.burst(this,u)}
    healWeakest(source,allies,amount,extra){return healWeakest(this,source,allies,amount,extra)}
    reduceCooldown(kind,seconds){
      if(this.cool[kind]>this.time)this.cool[kind]=Math.max(this.time,this.cool[kind]-seconds)
    }
    launchVentiUlt(u){
      const h=heroes.venti
      const scale=(1+(u.windBuff||0))*ft.buffScale(this,u,h.element)
      const stopX=Math.max(u.x,this.stage.cols-h.ultStopOffset)
      this.arrows.push({id:++this.id,x:u.x,origin:u.x,row:u.row,kind:'venti',source:u,ultimate:true,stopX,speed:h.ultSpeed,scale})
      this.emit('shoot',u,{ultimate:true})
    }
    exitSkill(u){
      if(u.kind==='venti'&&this.state==='running'&&!u.bursted){
        u.bursted=true
        this.launchVentiUlt(u)
        return true
      }
      if(u.kind==='skirk'&&this.state==='running'&&!u.bursted){
        u.bursted=true
        nt.starfall(this,u)
        return true
      }
      if(u.kind==='mavuika'&&this.state==='running'){nt.exit(this,u);return true}
      if(this.state!=='running'||u.bursted||!['zhongli','nahida'].includes(u.kind))return false
      u.bursted=true
      const h=heroes[u.kind]
      if(u.kind==='nahida'){
        sm.markAll(this,u,h)
        return true
      }
      const center={row:u.row,x:u.x}
      this.delayed.push({meteor:center,next:this.time+h.impactDelay,interval:0,remaining:1,apply:()=>{
        this.emit('meteor',u,center)
        for(const m of this.area(center))this.hit(m,{...h,allowUnentered:true})
      }})
      return true
    }
    touchCores(element,contains){sm.touch(this,element,contains)}
    at(row,col){return this.units.find(u=>u.col===col&&u.row===row)}
    available(kind){
      const h=heroes[kind]
      const isFin=!!h?.tags?.includes('终结技')
      if(!this.pool.includes(kind))return '本关未开放此角色'
      if(!this.team?.includes(kind))return '本局未选择此角色'
      if(kind==='mavuika'&&this.units.some(u=>u.kind===kind&&u.upgrades>=h.maxUpgrades))return '玛薇卡强化已满'
      if(!isFin && !h.recast && h.limit && this.units.filter(u=>u.kind===kind).length>=h.limit)return h.name+'最多 '+h.limit+' 名'
      if(this.cool[kind]>this.time+epsilon)return '部署冷却中'
      if(h.price>this.money)return '原石不足'
    }
    place(kind,row,col){
      if(!['ready','running'].includes(this.state))return '战斗已结束'
      if(row<0||row>=this.stage.rows||col<0||col>=this.stage.cols)return '超出战场'
      const u=this.at(row,col)
      if(kind==='remove'){
        if(!u)return '此处没有角色'
        if(iz.burst(this,u))return
        iz.detach(u)
        this.units.splice(this.units.indexOf(u),1)
        sm.buffs(this)
        if(this.exitSkill(u)||ft.onRemove(this,u))return
        this.emit('removed',u)
        return
      }
      const h=heroes[kind]
      const isFin=!!h?.tags?.includes('终结技')
      const error=this.available(kind)
      if(error)return error
      const existing=(isFin||h.recast)?this.units.find(a=>a.kind===kind&&a.hp>0):null
      if(kind==='mavuika'&&existing&&u!==existing)return '玛薇卡只能在原格强化'
      if(kind==='furina'&&existing&&u!==existing)return '芙宁娜只能在原格切换形态'
      if(u&&u!==existing)return '此处已有角色'
      if(kind==='thoma'&&this.units.some(a=>a.kind===kind&&a.row===row))return '每路限 1 名托马'
      if(kind==='nilou'&&this.units.some(a=>a.kind===kind&&a.row===row))return '每路限 1 名妮露'
      this.money-=h.price
      if(this.state==='running'||isFin||h.recast||h.once||h.sumeru)this.cool[kind]=this.time+h.cooldown
      if(existing&&kind==='mavuika'){
        existing.upgrades=(existing.upgrades||0)+1
        this.emit('natlan',existing,{action:'强化',x:u.x,row:u.row})
        return
      }
      if(existing&&h.recast){
        if(kind==='furina')ft.toggleFurinaForm(this,existing,h)
        else ft.returningTide(this,existing,h)
        return
      }
      const sameCellUlt=kind==='venti'&&existing&&u===existing&&this.state==='running'
      if(existing){
        existing.hp=0
        iz.detach(existing)
        this.units.splice(this.units.indexOf(existing),1)
        sm.buffs(this)
      }
      this.add(kind,row,col)
      const placed=this.units.at(-1)
      this.emit('deploy',placed)
      if(sameCellUlt)this.launchVentiUlt(placed)
      if(kind==='iansan'&&this.state==='running'){
        nt.actions.iansan(this,placed,h)
        this.units.pop()
        sm.buffs(this)
      }
    }
    start(){
      if(this.state!=='ready'||!this.team)return
      this.state='running'
      for(const u of this.units){
        const h=heroes[u.kind]
        if(h.type==='bomb')this.cool[u.kind]=h.cooldown
      }
    }
    get preparationLeft(){return Math.max(0,this.stage.firstWaveDelay-this.time)}
    beginWave(){
      if(this.wave>0)this.money+=this.stage.waveBonus
      this.spawned=0;this.wave++
      this.nextWaveAt=null
      this.nextSpawnAt=this.time
      this.waveHealth=0
      const p=this.stage.pacing
      const roll=([lo,hi])=>lo+(hi-lo)*this.rng()
      this.healthFraction=roll(p.remaining)
      this.naturalDelay=roll(p.natural)
      this.emit('wave',null,this.wave)
    }
    get warningLeft(){
      return this.wave===this.stage.waves.length-1 && this.nextWaveAt!=null
        ?Math.max(0,this.nextWaveAt-this.time):0
    }
    spawnNext(wave){
      const [offset,row,kind,group]=wave[this.spawned++]
      const m=this.spawn(row,kind)
      m.wave=this.wave
      m.group=group
      if(this.stage.paired&&kind==='raikou'){
        const partner=this.mobs.find(t=>t.wave===m.wave&&t.group===group&&t.kind==='enwai')
        if(partner){m.partner=partner;partner.partner=m}
        else m.revenge=revenge.duration
      }
      this.waveHealth+=m.hp+m.armor
      // Consume both entries together so lane recovery cannot split the pair.
      const partner=enemies[kind].partner
      if(partner){
        const next=wave[this.spawned]
        if(!next||next[0]!==offset||next[1]!==row||next[2]!==partner)
          throw Error('缺少同路同步出场的 '+enemies[partner].name)
        this.spawned++
        const rear=this.spawn(row,partner)
        rear.x=m.x+1
        rear.wave=m.wave
        rear.group=group
        this.waveHealth+=rear.hp+rear.armor
      }
      this.lastSpawnAt=this.time
      const next=wave[this.spawned]
      if(!next){
        if(this.wave<this.stage.waves.length-1)this.nextWaveAt=this.time+this.naturalDelay
        return
      }
      // Lock the next gap at entry. A delay shifts the rest of the queue too.
      const {cycle,rushLimit,crowdLimit=this.stage.rows,rushRecover=cycle}=this.stage.pacing
      const grouped=group!=null
      // Finish short groups on defended lanes, then restore the normal recovery threshold.
      const limit=grouped&&next[3]===group?rushLimit:(grouped?crowdLimit:this.stage.rows)
      const defended=this.units.some(u=>u.row===next[1]&&heroes[u.kind].damage>0)
      const recover=!defended||this.mobs.length>=limit
      this.nextSpawnAt=this.time+Math.max(next[0]-offset,recover?(grouped?rushRecover:cycle):0)
    }
    scheduleWave(){
      const p=this.stage.pacing
      const elapsed=this.time-this.lastSpawnAt
      if(this.wave===this.stage.waves.length-1){
        if(this.nextWaveAt!=null||(this.mobs.length&&elapsed+epsilon<p.finalTimeout))return
        this.nextWaveAt=this.time+p.warning
        this.emit('warning')
        return
      }
      // Only scripted enemies from this wave count, including physical armor.
      if(elapsed+epsilon<p.checkAfter||this.time+p.buffer>=this.nextWaveAt)return
      const left=this.mobs.reduce((sum,m)=>sum+(m.wave===this.wave?m.hp+m.armor:0),0)
      if(left<this.waveHealth*this.healthFraction){
        this.nextWaveAt=Math.max(this.lastSpawnAt+p.cycle,this.time+p.buffer)
      }
    }
    spawn(row,kind,source){
      const e=enemies[kind], [lo,hi]=e.secondsPerCell
      if(e.summonedBy && (!source||source.dead||source.kind!==e.summonedBy))return
      const x=source?source.x+enemies[source.kind].summon.behind:this.stage.cols+.5
      const m={id:++this.id,kind,row,x,hp:e.hp,armor:e.armor,
        stacks:e.selfAura?stage.cap:0,aura:e.selfAura??null,grassStacks:0,
        auraUntil:auraTimers(),
        speed:(e.pace??1)/(lo+(hi-lo)*this.rng()),biting:false,heldUntil:0,
        walked:0,ward:0,actionIn:e.summon?.period??e.rifle?.period}
      this.mobs.push(m)
      if(source)this.summoned++
      return m
    }
    damageHero(u,damage,continuous=false){
      if(u.hp<=0)return
      damage=iz.absorb(this,u,damage)
      const jade=Math.min(u.jade,damage)
      u.jade-=jade
      damage-=jade
      if(u.opal){
        const spent=Math.min(u.opal,damage)
        u.opal-=spent
        damage-=spent
        if(u.opal<epsilon)u.opal=0
      }
      const hpLoss=Math.min(u.hp,Math.max(0,damage))
      u.hp-=damage
      if(hpLoss>epsilon)ft.onHeroHpChange(this,u,-hpLoss)
      if(u.hp<epsilon){
        if(iz.burst(this,u))return
        u.hp=0;iz.detach(u)
        sm.buffs(this)
        if(u.kind==='candace')sm.wave(this,u)
        if(!this.exitSkill(u)&&!ft.onHeroDeath(this,u))this.emit('fallen',u)
      }
      else{
        ft.onHeroDamaged(this,u,hpLoss)
        checkHutaoSoother(this,u)
        if(!continuous)this.emit('hurt',u)
      }
    }
    shootRifle(m,rifle){
      m.actionIn=rifle.period
      let target
      for(const u of this.units){
        if(u.row===m.row&&u.hp>0&&u.x<=m.x+epsilon&&(!target||u.x>target.x))target=u
      }
      if(!target)return
      this.emit('rifle',m,target)
      this.damageHero(target,rifle.damage)
    }
    entered(m){
      return m.x<=this.stage.cols+epsilon
    }
    craneInRange(m,row,h){
      return !m.dead&&this.entered(m)&&Math.abs(m.row-row)<=h.rowRange
    }
    // The anticipation pose and the combat step must agree on eligible targets.
    inRange(m,u,h){
      if(h.type==='mark')return !m.dead&&this.entered(m)&&iz.canHit(m,h)
      if(h.type==='crane')return this.craneInRange(m,u.row,h)
      const needEntered=!h.once&&(h.sumeru||h.fontaine||h.natlanKit||isRanged(h)||h.tags?.includes('终结技')||enemies[m.kind].air)
      return !m.dead&&iz.canHit(m,h)&&(!needEntered||this.entered(m))&&
        Math.abs(m.row-u.row)<=(h.type==='combo'?1:0)&&m.x>=(u.surfX??u.x)&&m.x<=u.x+h.range
    }
    advanceEnemy(m,dt){
      const {rifle,ward,dps,island,air,fontaine}=enemies[m.kind]
      // A defender in the last column must not pin an enemy outside the board.
      const defender=!air&&this.entered(m)&&this.units.find(u=>u.kind!=='mualani'&&u.row===m.row&&u.hp>0&&m.x>=u.x&&m.x-u.x<=(u.kind==='kachina'?heroes.kachina.range:.63))
      if(enemies[m.kind].sumeru&&sm.advance(this,m,dt))return
      if(enemies[m.kind].natlan&&nt.advanceEnemy(this,m,dt))return
      if(fontaine&&ft.advanceEnemy(this,m,dt))return
      const drive=m.overclockUntil>this.time?enemies.clockAmp.boost:1
      if(island&&iz.advance(this,m,dt,defender))return
      m.biting=!!defender&&!rifle
      if(m.biting){
        this.damageHero(defender,(dps*drive+(island&&m.enraged?revenge.bonus:0))*dt,true)
        return
      }
      if(rifle){
        m.stationary=!!defender||m.walked>=rifle.steps
        if(m.stationary){
          m.actionIn-=dt
          if(m.actionIn<=epsilon)this.shootRifle(m,rifle)
          return
        }
      }
      // Count only voluntary walking, never pull or knockback displacement.
      const before=m.walked
      if(m.rootUntil>this.time)return
      const distance=before+dt*m.speed*Math.max(drive,m.sprintUntil>this.time?enemies.recordHound.boost:1,m.hasteUntil>this.time?enemies.anemo.boost:1,
        m.galeUntil>this.time?enemies.sporeGale.boost:1,m.huntUntil>this.time?enemies.boneFang.boost:1)
      m.walked=rifle&&distance+epsilon>=rifle.steps?rifle.steps:distance
      const oldX=m.x
      m.x-=m.walked-before
      if((island||fontaine||enemies[m.kind].natlan||enemies[m.kind].sumeru)&&oldX>this.stage.cols)m.walked=before+Math.max(0,this.stage.cols-m.x)
      if(rifle&&m.walked===rifle.steps)m.x=Math.round(m.x*1e9)/1e9
      if(rifle&&Math.floor(m.walked+epsilon)>Math.floor(before+epsilon)){
        m.stationary=m.walked===rifle.steps
        this.shootRifle(m,rifle)
      }
      const entering=oldX>this.stage.cols+epsilon&&this.entered(m)
      if(ward&&(ward.element==='abyss'?entering&&!m.wardOpened:before+epsilon<ward.after&&m.walked+epsilon>=ward.after)){
        m.wardOpened=true
        m.ward=ward.amount
        setAura(m,null,0)
        this.emit('wardUp',m,ward.element)
      }
    }
    // Nearby reactions use one unit of horizontal reach including diagonals.
    near(center,radius=1){
      return this.mobs.filter(m=>!m.dead && Math.abs(m.row-center.row)<=radius && Math.abs(m.x-center.x)<=radius+epsilon)
    }
    // A 3 by 3 footprint extends 1.5 cells from the center to its outer edges.
    area(center,width=3){
      return this.mobs.filter(m=>!m.dead && Math.abs(m.row-center.row)<=1 && Math.abs(m.x-center.x)<=width/2+epsilon)
    }
    move(m,x,row,duration,jump=0){
      if(m.cast&&enemies[m.kind].natlan)iz.interrupt(this,m)
      m.motion={x:m.x,row:m.row,start:this.time,duration,jump}
      m.x=x
      m.row=row
      m.biting=false
    }
    breakArmor(m,impact){
      const e=enemies[m.kind]
      m.armorBonus=0
      if(e.rage){
        m.speed*=e.rage/e.pace
        m.enraged=true
      }
      if(e.natlan&&m.cast)iz.interrupt(this,m)
      if(e.fontaine)ft.breakArmor(this,m)
      if(e.sumeru)sm.breakArmor(this,m)
      iz.breakArmor(this,m)
      this.emit('break',m,impact)
    }
    hit(m,h,ranged=isRanged(h)){
      const e=enemies[m.kind]
      const allowUnentered=!!h.allowUnentered
      if(m.dead||!iz.canHit(m,h)||(!allowUnentered&&(ranged||e.air||e.ward?.element==='abyss')&&!this.entered(m)))return
      if(h.type!=='meteor'){
        h=sm.direct(this,m,h)
        if(e.island||this.mobs.some(s=>s.links?.includes(m))){
          h=iz.modified(this,m,h)
          if(!h||m.dead)return
        }
      }
      // Sweeps and projectiles test their own footprint once. A point strike
      // only touches cores in the one-cell impact zone, even on a ward.
      const pointHit=!h.areaHit&&!h.uses&&(!h.type||['lightning','shrine','combo'].includes(h.type))
      if(this.cores.length&&pointHit&&!h.indirect){
        sm.touch(this,h.element,p=>p.row===m.row&&Math.abs(p.x-m.x)<=.5+epsilon)
        if(m.dead)return
      }
      const armor=m.armor
      const iceOwner=m.aura==='ice'?m.iceOwner:null
      const result=resolve(m,h,this.time)
      if(m.iceOwner&&m.aura!=='ice')delete m.iceOwner
      if(result.reaction)nt.rift(this,m,h,result,iceOwner)
      const impact=h.starHit!=null?{starHit:h.starHit}:h.columnCut?{columnCut:true}:h.plunge?{plunge:true}:undefined
      if(impact)Object.assign(result,impact)
      if(result.immune&&e.immuneElement){
        this.emit('hit',m,{...result,element:h.element})
        return true
      }
      if(result.shield){
        this.emit('wardHit',m,result)
        return
      }
      const {reaction,aura}=result
      if(armor&&!m.armor)this.breakArmor(m,impact)
      if(h.enhanced)result.enhanced=h.element==='grass'?'蔓激化':'超激化'
      this.emit('hit',m,{...result,element:h.element})
      if(m.hp<enemies[m.kind].critical){
        m.dead=true;this.kills++;this.emit('death',m,impact)
      }
      if(e.island)iz.afterHit(this,m)
      if(e.sumeru)sm.interrupt(this,m,h)
      sm.reaction(this,m,h,result)
      if(result.enhanced)this.reactionCount++
      if(!reaction)return true
      if(!h.enhanced||reaction.effect!=='quicken')this.reactionCount++
      if(result.extraReaction&&(!h.enhanced||result.extraReaction.effect!=='quicken'))this.reactionCount++
      if(!reaction.effect){if(reaction.name==='融化')this.melts++;return true}
      const nearby=this.near(m).filter(t=>iz.canHit(t,h)&&(allowUnentered||!(ranged||enemies[t.kind].air)||this.entered(t)))
      const secondary={weapon:h.weapon,antiAir:h.antiAir,indirect:true,damage:reaction.damage,allowUnentered}
      if(reaction.effect==='conduct'){
        for(const target of nearby){
          if(target.armor>0)target.armorBonus=reaction.bonus
        }
      }else if(reaction.effect==='overload'){
        ft.onOverload(this)
        for(const target of nearby)this.hit(target,secondary,ranged)
      }else if(reaction.effect==='swirl'){
        // Only neighbors receive a new unit. Never reapply it to the source.
        for(const target of nearby){
          this.hit(target,{...secondary,element:aura,amount:target===m?0:1},ranged)
        }
      }
      return true
    }
    inEllipse(m,center,radius=2){
      const dx=(m.x-center.x)/radius,dy=(m.row-center.row)/radius
      return dx*dx+dy*dy<=1+epsilon
    }
    pullVortex(v){
      for(const m of this.mobs){
        if(m.dead||!(this.entered(m)||v.h.allowUnentered)||!this.inEllipse(m,v,v.h.radius))continue
        if(m.rooted||(m.armor||0)>epsilon||(m.ward||0)>epsilon||(m.vortexKnockUntil||0)>this.time+epsilon)continue
        if(Math.abs(m.x-v.x)>epsilon||m.row!==v.row)this.move(m,v.x,v.row,.32)
        m.heldUntil=Math.max(m.heldUntil,v.start+v.h.duration)
      }
    }
    vortex(center,h){
      const vh={
        ...h,
        damage:(h.ultDamage??h.damage)*(h.ultScale??1),
        amount:h.ultAmount??h.amount??1,
        icd:h.ultIcd??3,
        pulses:h.ultPulses??h.pulses??12,
        interval:h.interval??.4,
        duration:h.ultDuration??h.duration??4.8,
        radius:h.ultRadius??2,
        knockback:h.ultKnockback??.5,
        element:h.element??'wind',
        weapon:h.weapon??'bow',
        antiAir:true,
        allowUnentered:true
      }
      const {row,x}=center
      for(const m of this.mobs){
        if(!m.dead&&m.row===row&&Math.abs(m.x-x)<=.5+epsilon){
          this.knockback(m,vh.knockback)
          m.vortexKnockUntil=this.time+.24
        }
      }
      const v={row,x,h:vh,start:this.time,pulses:0,ellipse2:true}
      this.vortices.push(v)
      this.pullVortex(v)
    }
    rested(u){
      return this.time+epsilon>=u.lastAttack+heroes[u.kind].rest
    }
    knockback(m,distance,impact){
      if(m.dead||m.rooted)return
      if(m.kind==='jintou'&&m.cast)iz.interrupt(this,m)
      const dur=impact?.launch?.42:.24
      const jump=impact?.launch?84:0
      this.move(m,Math.min(this.stage.cols+.5,m.x+distance),m.row,dur,jump)
      m.heldUntil=Math.max(m.heldUntil,this.time+dur)
      this.emit('push',m,impact)
    }
    triggerGuard(row,trigger){
      const guard=this.guardRows[row]
      if(!guard.remaining||this.time+epsilon<guard.readyAt)return
      const rule=guardians[this.guardian]
      if(trigger&&!iz.canHit(trigger,rule))return
      if(this.guardian==='cyno'&&trigger){
        trigger.clawLanes??=new Set()
        if(trigger.clawLanes.has(row))return
        trigger.clawLanes.add(row)
      }
      if(this.guardian==='sara'&&trigger){
        if(trigger.calledSara)return
        trigger.calledSara=true
      }
      guard.remaining--
      guard.readyAt=this.time+(rule.cooldown??0)
      if(this.guardian==='cyno')return sm.claws(this,row)
      if(this.guardian==='clorinde')return ft.clorindeGuard(this,row)
      sm.touch(this,rule.element,p=>p.x>=breachX&&p.x<=rule.range&&Math.abs(p.row-row)<=(this.guardian==='sara'?1:0))
      const origin={row,x:breachX,kind:this.guardian}
      if(this.guardian==='xiao'){
        this.emit('xiaoDash',origin,{reach:rule.range,index:rule.uses-guard.remaining,total:rule.uses})
      }else if(this.guardian==='sara'){
        this.emit('thunder',origin)
        for(const m of this.mobs){
          if(m.x<breachX-epsilon||m.x>rule.range+epsilon||Math.abs(m.row-row)>1)continue
          this.hit(m,m.row===row?rule:{...rule,damage:rule.adjacent,amount:0})
        }
        return
      }else this.emit('phoenix',origin)
      const impact=this.guardian==='xiao'?{plunge:true}:undefined
      const strike=impact?{...rule,...impact}:rule
      for(const m of this.mobs){
        if(m.dead||!iz.canHit(m,rule)||m.row!==row||m.x<breachX-epsilon||m.x>rule.range+epsilon)continue
        this.hit(m,strike)
        if(rule.push)this.knockback(m,rule.push,impact)
      }
    }
    updateProjectiles(dt){
      if(this.snow.length)iz.advanceSnow(this,dt)
      this.arrows=this.arrows.filter(a=>{
        const h=heroes[a.kind]
        if(a.ultimate){
          const speed=a.speed||h.ultSpeed||h.speed
          const end=a.x+speed*dt
          const m=this.mobs.filter(m=>!m.dead&&iz.canHit(m,{weapon:'bow',antiAir:true})&&m.row===a.row&&m.x>=a.x-.22&&m.x<=Math.min(end+.2,a.stopX+.2)).sort((p,q)=>p.x-q.x)[0]
          a.x=end
          if(m){
            this.vortex({row:a.row,x:m.x},{...h,ultScale:a.scale})
            return false
          }
          if(end>=a.stopX-epsilon){
            this.vortex({row:a.row,x:a.stopX},{...h,ultScale:a.scale})
            return false
          }
          return true
        }
        const end=a.x+h.speed*dt
        if(a.pierceRow){
          const list=this.mobs.filter(m=>!m.dead&&!a.hitIds.has(m.id)&&iz.canHit(m,h)&&this.entered(m)&&m.row===a.row&&m.x>=a.x-.22&&m.x<=end+.2).sort((p,q)=>p.x-q.x)
          for(const m of list){
            a.hitIds.add(m.id)
            this.hit(m,{...h,damage:a.damage,amount:a.amount,areaHit:true})
          }
          a.x=end
          return end<this.stage.cols
        }
        const m=this.mobs.filter(m=>!m.dead&&m!==a.passed&&iz.canHit(m,h)&&this.entered(m)&&m.row===a.row&&m.x>=a.x-.22&&m.x<=end+.2).sort((p,q)=>p.x-q.x)[0]
        if(h.element==='fire')sm.touch(this,'fire',p=>p.row===a.row&&p.x>=a.x-.2&&p.x<=end+.2)
        a.x=end
        if(m){
          const hit={...h,amount:a.amount??h.amount,damage:a.damage??h.damage*(a.scale||1)}
          if(h.duration)this.vortex({row:m.row,x:Math.min(this.stage.cols,m.x+(h.behind||0))},hit)
          else if(h.splash){
            const origin={x:m.x,row:m.row}
            this.hit(m,hit)
            this.emit('bloom',origin)
            if(h.bloomDamage!=null&&h.bloomDelay>0){
              const bloomHit={...h,damage:h.bloomDamage*(a.scale||1),amount:a.amount??h.amount,areaHit:true}
              this.delayed.push({next:this.time+h.bloomDelay,interval:0,remaining:1,apply:()=>{
                for(const target of this.near(origin,h.splash))this.hit(target,bloomHit)
              }})
            }else{
              for(const target of this.near(origin,h.splash))this.hit(target,hit)
            }
          }else if(a.kind==='faruzan'){
            sm.collapse(this,m,a.scale||1)
          }else{
            const landed=this.hit(m,hit)
            if(a.kind==='lyney')this.emit('lyneyTrick',m)
            if(a.pierce&&!m.dead)this.hit(m,hit)
            if(a.kind==='tighnari')sm.split(this,m)
            if(a.pierce&&!a.passed){a.passed=m;return true}
            if(landed&&h.healOnHit&&a.source?.hp>0&&this.units.includes(a.source)){
              const allies=this.units.filter(u=>u.hp>0&&Math.abs(u.row-a.row)<=1)
              healWeakest(this,a.source,allies,h.healOnHit)
            }
            if(a.kind==='yoimiya')iz.firework(this,a,m,h)
          }
        }
        return !m&&end<this.stage.cols
      })
      this.cranes=this.cranes.filter(c=>{
        const h=heroes[c.kind]
        const {volley}=c
        if(!this.craneInRange(c.target,volley.row,h)){
          volley.assigned.set(c.target,volley.assigned.get(c.target)-1)
          const targets=this.mobs.filter(m=>this.craneInRange(m,volley.row,h))
          c.target=craneTarget(targets,c,volley)
          if(!c.target)return false
        }
        const m=c.target
        const dx=m.x-c.x,dy=m.row-c.row,dist=Math.hypot(dx,dy),step=h.speed*dt
        if(dist>epsilon){c.vx=dx/dist;c.vy=dy/dist}
        if(dist<=step+.12){
          const damage=volley.hits.has(m)?h.damage/2:h.damage
          volley.hits.add(m)
          this.emit('windDrop',m,{x:m.x,row:m.row,vx:c.vx,vy:c.vy,slot:c.slot})
          this.hit(m,{...h,damage:damage*(c.scale||1),amount:c.slot===0?h.amount:0})
          return false
        }
        c.x+=dx/dist*step
        c.row+=dy/dist*step
        return true
      })
      this.vortices=this.vortices.filter(v=>{
        const {h}=v
        const elapsed=this.time-v.start
        const maxPulses=h.pulses??Math.ceil(h.duration/h.interval)
        if(elapsed+epsilon<h.duration)this.pullVortex(v)
        while(v.pulses<maxPulses && elapsed+epsilon>=v.pulses*h.interval){
          const icd=h.icd||3
          const hit={...h,amount:v.pulses%icd===0?h.amount:0,areaHit:true}
          for(const m of this.mobs){
            if(m.dead||!(this.entered(m)||h.allowUnentered)||!iz.canHit(m,hit)||!this.inEllipse(m,v,h.radius))continue
            this.hit(m,hit)
          }
          v.pulses++
        }
        if(elapsed+epsilon<h.duration){
          this.pullVortex(v)
          return true
        }
        return false
      })
    }
    tick(dt){
      if(this.state!=='running')return
      const level=this.stage
      this.stepTime=dt
      this.time+=dt
      if(this.time+epsilon>=this.incomeAt){
        this.incomeAt+=level.incomePeriod;this.money+=level.income
        this.emit('income',null,level.income)
      }
      if((!this.wave&&this.preparationLeft<=epsilon)||
         (this.nextWaveAt!=null&&this.time+epsilon>=this.nextWaveAt))this.beginWave()
      const wave=level.waves[this.wave-1]??[]
      if(this.spawned<wave.length&&this.time+epsilon>=this.nextSpawnAt)this.spawnNext(wave)
      for(const m of this.mobs){
        if(m.shocks?.length){
          m.shocks=m.shocks.filter(dot=>{
            while(dot.left && dot.next<=this.time+epsilon && !m.dead){
              this.hit(m,{damage:dot.rule.damage,element:'electro',amount:0,weapon:dot.weapon,antiAir:dot.antiAir,indirect:true,allowUnentered:dot.allowUnentered})
              dot.left--
              dot.next+=dot.rule.interval
            }
            return dot.left>0
          })
        }
        if(enemies[m.kind].selfAura)continue
        if(m.grassStacks)setIceGrass(m,m.stacks-level.decay*dt,m.grassStacks-level.decay*dt)
        else if(m.aura)setAura(m,m.aura,m.stacks-level.decay*dt)
      }
      if(this.fires.length)iz.burn(this)
      if(this.tenko.length)iz.advanceTenko(this)
      // Resolve support before attacks regardless of deployment order.
      if(this.team.includes('bennett'))for(const u of this.units){
        if(u.hp<=0)continue
        const heal=u.approvalHeal
        if(heal&&this.time+epsilon>=heal.next&&heal.next<=heal.until+epsilon){
          healWeakest(this,heal.source,[u],heroes.bennett.restore)
          heal.next+=heroes.bennett.pulse
        }
        if(heal&&this.time+epsilon>=heal.until)delete u.approvalHeal
        if(u.kind==='bennett'&&!(u.locks&&iz.sealed(this,u)))actions.approval(this,u,heroes.bennett)
      }
      for(const u of this.units.slice()){
        if(u.hp>0&&u.opal)nt.pulse(this,u)
        if(u.kind==='bennett')continue
        if(u.hp<=0||u.locks&&iz.sealed(this,u))continue
        const h=heroes[u.kind]
        if(h.jelly)iz.tide(this,u,h)
        if(u.hp<=0)continue
        const targets=this.mobs.filter(m=>this.inRange(m,u,h))
        const attack=u.windBuff&&u.kind==='jean'?{...h,damage:h.damage*(1+u.windBuff),skillDamage:h.skillDamage*(1+u.windBuff)}:h
        actions[h.type](this,u,h.natlanKit?h:ft.buffHero(this,u,attack),targets)
      }
      this.updateProjectiles(dt)
      sm.tickFields(this)
      ft.tick(this,dt)
      // Summoned units start at the exact spawn position until the next tick.
      for(let i=0,n=this.mobs.length;i<n;i++){
        const m=this.mobs[i]
        if(m.dead)continue
        if(Math.max(m.heldUntil,m.frozenUntil||0,m.stoneUntil||0)>this.time+epsilon){
          m.biting=false
          continue
        }
        this.advanceEnemy(m,dt)
        const summon=enemies[m.kind].summon
        if(summon&&m.x>breachX+epsilon){
          m.actionIn-=dt
          if(m.actionIn<=epsilon){
            m.actionIn+=summon.period
            for(let j=0;j<summon.count;j++)this.spawn(m.row,summon.kind,m)
            this.emit('summon',m,{row:m.row,x:m.x+summon.behind})
          }
        }
      }
      // Resolve all movement first. Only an enemy at or past the guard line
      // can trigger a strike, regardless of attack reach or cooldown expiry.
      for(const m of this.mobs){
        if(m.dead||m.x>epsilon)continue
        if(m.x>=breachX-epsilon)this.triggerGuard(m.row,m)
        if(!m.dead&&m.x<=breachX+epsilon){
          m.dead=true;this.lives--;this.emit('breach',m)
          if(!this.lives){this.state='lost';return}
        }
      }
      if(this.units.some(u=>u.hp<=0&&heroes[u.kind].natlanKit))sm.buffs(this)
      this.units=this.units.filter(u=>u.hp>0)
      this.mobs=this.mobs.filter(m=>!m.dead)
      if(this.wave&&this.spawned===wave.length){
        if(this.wave===level.waves.length){
          if(!this.mobs.length&&!this.delayed.some(f=>f.maple))this.state='won'
        }else this.scheduleWave()
      }
    }
  }
  const api={Game,resolve,actions}
  if(typeof module!=='undefined')module.exports=api
  else root.Engine=api
})(globalThis)
