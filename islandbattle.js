// Chapter III. All timers use simulation time. A cast owns its target until interrupted.
(function(root){
  const {heroes,enemies,revenge}=typeof module!=='undefined'?require('./rules.js'):root.Rules
  const eps=1e-8
  const leftmost=(a,b)=>a.x-b.x
  const nearest=m=>(a,b)=>Math.hypot(m.x-a.x,m.row-a.row)-Math.hypot(m.x-b.x,m.row-b.row)
  const adjacent=(a,b)=>Math.abs(a.x-b.x)<=1+eps&&Math.abs(a.row-b.row)<=1
  const sameLane=(g,m)=>g.units.filter(u=>u.hp>0&&m.row===u.row)
  const shielded=u=>u.shield>0||u.jade>0||u.opal>0
  const airWeapon=h=>h.weapon==='bow'||h.weapon==='catalyst'
  const canHitAir=h=>airWeapon(h)||!!h.antiAir
  function canHit(m,h){
    return !enemies[m.kind].air||canHitAir(h)
  }
  function detach(u){
    if(u.jelly)u.jelly=null
    if(u.holder){
      const v=u.holder
      v.shield=Math.max(0,v.shield-(v.thomaGrant||0))
      v.shieldMax=v.shield
      v.thomaGrant=0
      v.flareReady=false
      u.holder=null
    }
  }
  function flame(g,u,h){
    if(g.time+eps<u.next)return
    detach(u)
    u.holder=sameLane(g,u).sort(leftmost).at(-1)
    const v=u.holder
    v.shield+=h.barrier
    v.shieldMax=v.shield
    v.thomaGrant=h.barrier
    v.flareReady=true
    u.next=g.time+h.period
    g.emit('flame',u,u.holder)
  }
  function absorb(g,u,damage){
    if(u.kind==='itto'){
      const h=heroes.itto
      u.strain=(u.strain||0)+damage
      while(u.strain+eps>=h.threshold){
        u.strain-=h.threshold
        u.power=Math.min(h.capacity,(u.power||0)+1)
      }
    }
    // One ordinary shield pool. Track the unspent grant only for transfer.
    const spent=Math.min(damage,u.shield)
    u.shield-=spent
    if(u.thomaGrant)u.thomaGrant=Math.max(0,u.thomaGrant-spent)
    if(u.flareReady&&u.shield<eps){
      const h=heroes.thoma
      u.flareReady=false
      g.emit('flare',u,h.range)
      g.touchCores('fire',p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+h.range)
      for(const m of g.mobs)if(m.row===u.row&&m.x>=u.x&&m.x<=u.x+h.range)
        g.hit(m,{areaHit:true,damage:h.burst,element:h.element,amount:h.amount})
    }
    return damage-spent
  }
  function firework(g,a,m,h){
    const u=a.source
    u.streak=u.focus===m?u.streak+1:1
    u.focus=m
    if(u.streak===h.every){
      u.streak=0
      g.hit(m,{...h,damage:h.bonus,amount:0})
      g.emit('firework',m)
    }
  }
  function tenkoHit(g,row,hit,radius){
    const target=g.mobs.filter(m=>!m.dead&&g.entered(m)&&m.row===row).sort(leftmost)[0]
    if(!target)return null
    g.touchCores('electro',p=>p.row===row&&Math.abs(p.x-target.x)<=radius+eps)
    for(const m of g.mobs){
      if(!m.dead&&g.entered(m)&&m.row===row&&Math.abs(m.x-target.x)<=radius+eps)g.hit(m,hit)
    }
    return {row,x:target.x}
  }
  function advanceTenko(g){
    g.tenko=g.tenko.filter(item=>{
      if(item.at>g.time+eps)return true
      let hitRow=item.row
      if(!g.mobs.some(m=>!m.dead&&g.entered(m)&&m.row===hitRow)){
        const alt=item.rows.filter(r=>g.mobs.some(m=>!m.dead&&g.entered(m)&&m.row===r))
        if(!alt.length)return false
        hitRow=alt[Math.floor(g.rng()*alt.length)]
      }
      const hit={areaHit:true,damage:item.damage,element:item.element,amount:item.amount,weapon:item.weapon}
      const pos=tenkoHit(g,hitRow,hit,item.radius)
      if(pos)g.emit('tenko',item.origin,{strikes:[pos]})
      return false
    })
  }
  const actions={
    flame,
    snow(g,u,h){
      if(g.time+eps<u.next)return
      g.snow.push({x:u.x,row:u.row,strikes:0,nextHit:g.time,target:null})
      u.hp=0
      g.emit('snow',u)
    },
    torrent(g,u,h,targets){
      if(u.strikes>0&&u.lastSlash!=null&&g.time-u.lastSlash>h.rest+eps)u.strikes=0
      if(!targets.length||g.time+eps<u.next)return
      const index=u.strikes||0
      const last=index===h.maxStrikes-1
      const step=last?3:(index%2)+1
      const amount=(last||index%h.icd===0)?h.amount:0
      u.lastSlash=g.time
      if(last){
        u.strikes=0
        u.next=g.time+h.rest
      }else{
        u.strikes=index+1
        u.next=g.time+h.period
      }
      const ordered=targets.slice().sort(leftmost)
      const lead=ordered[0]
      g.emit('slash',u,{range:h.range,element:h.element,step,strike:index+1,final:last,targetX:lead?lead.x-u.x:h.range*.65})
      for(const m of last?targets:ordered.slice(0,1))
        g.hit(m,{...h,amount})
    },
    shrine(g,u,h){
      u.flowers??=[]
      const rows=[u.row,u.row-1,u.row+1].filter(r=>r>=0&&r<g.stage.rows)
      if(u.flowers.length<rows.length&&g.time+eps>=u.next){
        u.flowers.push({kind:u.kind,row:rows[u.flowers.length],x:u.x,next:g.time})
        u.next=g.time+h.interval
        g.emit('plant',u,u.flowers.at(-1))
        if(u.flowers.length>=rows.length)u.chargeStart=g.time
      }
      if(u.chargeStart!=null&&g.time-u.chargeStart>=h.charge-eps){
        const occupied=rows.filter(row=>g.mobs.some(m=>!m.dead&&g.entered(m)&&m.row===row))
        if(occupied.length){
          u.flowers=[]
          u.chargeStart=null
          u.next=g.time+h.first
          const slots=[u.row-1,u.row,u.row+1].slice(0,h.burstStrikes??3)
          const seenCount=new Map()
          const immediateStrikes=[]
          const origin={row:u.row,x:u.x,kind:u.kind}
          const gap=h.burstGap??.7,decay=h.burstDecay??.5
          for(const slot of slots){
            const targetRow=occupied.includes(slot)?slot:occupied[Math.floor(g.rng()*occupied.length)]
            const k=seenCount.get(targetRow)||0
            seenCount.set(targetRow,k+1)
            const dmg=h.burstDamage*(decay**k)
            if(k===0){
              const hit={areaHit:true,damage:dmg,element:h.element,amount:h.burstAmount,weapon:h.weapon}
              const pos=tenkoHit(g,targetRow,hit,h.burstRadius)
              if(pos)immediateStrikes.push(pos)
            }else{
              g.tenko.push({at:g.time+k*gap,row:targetRow,rows:rows.slice(),origin,damage:dmg,amount:h.burstAmount,radius:h.burstRadius,element:h.element,weapon:h.weapon})
            }
          }
          if(immediateStrikes.length)g.emit('tenko',u,{strikes:immediateStrikes})
          return
        }
      }
      for(const f of u.flowers){
        if(g.time+eps<f.next)continue
        const m=g.mobs.filter(m=>!m.dead&&g.entered(m)&&m.row===f.row).sort(leftmost)[0]
        if(!m)continue
        f.next=g.time+h.period
        g.emit('bolt',f,{row:m.row,x:m.x})
        g.hit(m,h)
      }
    },
    club(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      const sweep=u.power>0
      if(sweep)u.power--
      u.next=g.time+h.period
      g.emit('slash',u,{range:h.range,element:h.element,sweep})
      for(const m of sweep?targets:targets.sort(leftmost).slice(0,1)){
        const ward=m.ward
        g.hit(m,sweep?{...h,damage:h.sweep}:h)
        if(sweep&&!ward&&m.armor&&!m.dead){
          m.armor=Math.max(0,m.armor-h.shred)
          if(!m.armor)g.breakArmor(m)
        }
      }
    },
    resolve(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      if((u.wishes||0)<h.capacity){
        u.wishes=(u.wishes||0)+1
        if(u.wishes===h.capacity)g.reduceCooldown(u.kind,h.fullRefund)
      }
      g.emit('slash',u,{range:h.range,element:h.element})
      g.touchCores('electro',p=>p.row===u.row&&p.x>=u.x&&p.x<=u.x+h.range)
      for(const m of targets)g.hit(m,h)
    }
  }
  function jellyCenter(g,u){
    const first=g.mobs.filter(m=>!m.dead&&g.entered(m)&&m.x>=u.x&&Math.abs(m.row-u.row)<=1).sort(leftmost)[0]
    return first&&{x:first.x,row:u.row}
  }
  // A jellyfish is anchored to the field, never to its first target.
  function tide(g,u,h){
    const j=h.jelly
    if(!u.jelly&&g.time+eps>=(u.nextJelly??0)){
      const center=jellyCenter(g,u)
      if(!center)return
      u.nextJelly??=g.time+j.delay
      if(g.time+eps<u.nextJelly)return
      u.jelly={...center,next:g.time,left:j.pulses}
      u.nextJelly=g.time+j.period
      g.emit('jelly',u,center)
    }
    const f=u.jelly
    if(!f||g.time+eps<f.next)return
    f.next=g.time+j.interval
    f.left--
    g.emit('ripple',f,{x:f.x,row:f.row})
    for(const m of g.area(f)){
      if(u.hp<=0)break
      if(g.entered(m))g.hit(m,{...j,element:h.element,weapon:h.weapon},true)
    }
    if(u.hp>0&&j.heal>0){
      const allies=g.units.filter(a=>a.hp>0&&Math.abs(a.row-f.row)<=1&&Math.abs(a.x-f.x)<=1.5+eps)
      g.healWeakest(u,allies,j.heal,{origin:{x:f.x,row:f.row},fromJelly:true})
    }
    if(!f.left)u.jelly=null
  }
  function burst(g,u){
    const h=heroes.raiden
    if(g.state!=='running'||u?.kind!=='raiden'||u.bursted||!g.units.includes(u))return false
    u.bursted=true
    const column=u.wishes===h.capacity&&u.col+1<g.stage.cols?u.col+1:null
    g.emit('musou',u,{column})
    u.hp=0
    detach(u)
    g.units.splice(g.units.indexOf(u),1)
    // Both passes resolve at the caster's original position. A surviving enemy
    // in the intersection is eligible for the second, non-applying strike.
    const targets=g.mobs.filter(m=>!m.dead&&canHit(m,h))
    const blade={...h,damage:h.finisher,amount:h.burstAmount,allowUnentered:true}
    g.touchCores('electro',p=>p.row===u.row)
    for(const m of targets)if(m.row===u.row)g.hit(m,blade,true)
    if(column!=null){
      const inColumns=p=>{
        const c=Math.min(Math.floor(p.x),g.stage.cols-1)
        return c>=column&&c<column+h.columns
      }
      g.touchCores('electro',inColumns)
      const follow={...blade,amount:0,columnCut:true}
      for(const m of targets){
        // Include the rightmost entry line in the last playable column.
        if(!m.dead&&inColumns(m))g.hit(m,follow,true)
      }
    }
    return true
  }
  function advanceSnow(g,dt){
    const h=heroes.ayaka
    const maxX=g.stage.cols+.5
    g.snow=g.snow.filter(s=>{
      if(s.target&&(s.target.dead||s.target.row!==s.row||Math.abs(s.target.x-s.x)>h.radius+eps))s.target=null
      if(!s.target){
        const end=Math.min(maxX,s.x+dt*h.speed)
        const hit=g.mobs.filter(m=>!m.dead&&m.row===s.row&&canHit(m,h)&&m.x>=s.x-.3-eps&&m.x<=end+.3+eps).sort(leftmost)[0]
        if(hit){
          s.x=Math.min(end,Math.max(s.x,hit.x))
          s.target=hit
        }else{
          s.x=end
          return end<maxX-eps
        }
      }
      if(g.time+eps>=s.nextHit){
        const hitList=g.mobs.filter(m=>!m.dead&&m.row===s.row&&canHit(m,h)&&Math.abs(m.x-s.x)<=h.radius+eps)
        if(hitList.length){
          const amount=s.strikes%h.icd===0?h.amount:0
          for(const m of hitList){
            if(!m.ward)m.rootUntil=Math.max(m.rootUntil||0,g.time+h.root)
            g.hit(m,{...h,amount,allowUnentered:true})
          }
          s.strikes++
          s.nextHit=g.time+h.interval
          if(s.target?.dead)s.target=null
        }
      }
      return s.strikes<h.hits&&(!!s.target||s.x<maxX-eps)
    })
  }

  function halt(g,m,seconds){
    m.heldUntil=Math.max(m.heldUntil,g.time+seconds)
    m.biting=false
  }
  function endCast(g,m,stun=0){
    m.cast=null
    m.readyAt=g.time+enemies[m.kind].cd
    if(stun)halt(g,m,stun)
  }
  function interrupt(g,m,stun=0){
    endCast(g,m,stun)
    g.emit('cancel',m)
  }
  function begin(g,m,target){
    m.cast={left:enemies[m.kind].cast,target,count:0}
    m.biting=false
    g.emit('alert',m)
  }
  function connect(g,m){
    if(!m.links)return
    m.links=m.linkUntil>g.time&&!m.dead?m.links.filter(t=>!t.dead&&adjacent(m,t)):[]
    if(!m.links.length)m.links=null
  }
  function modified(g,m,h){
    const e=enemies[m.kind],c=m.cast
    const direct=!h.indirect
    let damage=h.damage,armorFactor=1,armorCap=Infinity
    const imbued=h.amount>0&&direct?h.element:null
    if(m.kind==='geo'&&m.armor){
      if(!direct)return null
      const target=sameLane(g,m).sort(nearest(m))[0]
      if(target)g.damageHero(target,e.reflect)
      return {damage:e.plate,exactPlate:true,amount:0}
    }
    if(c&&direct){
      switch(m.kind){
        case 'hitsuke':
          if(imbued==='water'){interrupt(g,m);g.hit(m,{damage:e.backfire,indirect:true})}
          break
        case 'kikou': if(++c.count>=e.hits)interrupt(g,m,e.stun);break
        case 'enwai':
          if(imbued==='water'&&(c.count+=h.amount)>=e.water)interrupt(g,m,e.stun)
          break
        case 'raikou':
          if(damage<e.threshold){
            c.count=Math.min(e.marks,c.count+1)
            g.emit('parry',m)
            return null
          }
          interrupt(g,m,e.stun)
          break
        case 'destroyer':
          if(h.weapon==='bow'){
            damage*=2
            if((c.count+=damage)>=e.threshold)interrupt(g,m,e.stun)
          }
          break
        case 'pyro':case 'hydro':if(imbued==='ice')interrupt(g,m);break
        case 'cryo':case 'dendro':if(imbued==='fire')interrupt(g,m);break
        case 'electro':if(h.element==='wind')interrupt(g,m);break
        case 'anemo':if(h.weapon==='bow')interrupt(g,m);break
      }
    }
    if(m.kind==='scout-machine'&&imbued==='electro'&&(m.cast||m.links)){
      m.links=null
      interrupt(g,m,e.stun)
    }
    if(m.kind==='dendro'&&imbued==='fire'&&m.host?.bud?.source===m)m.host.bud=null
    if(m.kind==='defender'&&m.armor&&direct){
      if(airWeapon(h))armorCap=e.cap
      if(h.weapon==='melee')armorFactor=e.melee
    }
    if(e.air&&h.element===e.air)damage/=2
    if(g.mobs.some(s=>s.links?.includes(m)&&!s.dead&&s.linkUntil>g.time&&adjacent(s,m)))damage*=enemies['scout-machine'].protection
    return {...h,damage,armorFactor,armorCap}
  }
  function afterHit(g,m){
    if(m.dead){
      if(m.partner&&!m.partner.dead){
        m.partner.revenge=revenge.duration
        m.partner.biting=false
        g.emit('alert',m.partner)
      }
      return
    }
    if(m.kind==='pyro'&&m.hp<=enemies.pyro.hp/2&&!m.used){
      m.used=true
      begin(g,m)
    }
  }
  function breakArmor(g,m){
    if(m.kind==='defender'||m.kind==='geo')halt(g,m,enemies[m.kind].stun)
  }
  function sealed(g,u){
    if(u.locks)u.locks=u.locks.filter(s=>s.until>g.time+eps&&(!s.source||!s.source.dead))
    return !!u.locks?.length
  }
  function seal(g,u,duration,source){
    u.locks??=[]
    u.locks.push({until:g.time+duration,source})
    u.charge=null
  }
  function impact(g,m,u,damage){
    if(!u||u.hp<=0)return
    g.emit('impact',m,u)
    g.damageHero(u,damage)
  }
  function finish(g,m,units){
    const e=enemies[m.kind]
    const {target:t,count}=m.cast
    endCast(g,m)
    const valid=t&&t.hp>0&&g.units.includes(t)
    const front=units.filter(u=>u.x<=m.x+eps).sort((a,b)=>b.x-a.x)
    m.strikeUntil=g.time+.38
    switch(m.kind){
      case 'jintou':{
        const end=Math.max(0,m.x-e.reach)
        const u=front.find(u=>u.x>=end-eps)
        if(m.rootUntil>g.time)break
        g.move(m,u?Math.min(m.x,u.x+.35):end,m.row,.22)
        if(u&&shielded(u))interrupt(g,m,e.stun)
        else impact(g,m,u,e.strike)
        break
      }
      case 'hitsuke':
        g.fires.push({...t,next:g.time+1,ticks:e.ticks})
        g.emit('impact',m,t)
        if(g.at(t.row,t.col))g.damageHero(g.at(t.row,t.col),e.strike)
        break
      case 'kikou':
        if(valid){
          const before=t.hp
          impact(g,m,t,e.strike)
          if(t.hp<before)seal(g,t,e.seal)
        }
        break
      case 'enwai':for(const u of front)if(m.x-u.x<=e.reach+eps)impact(g,m,u,e.strike);break
      case 'raikou':if(count)impact(g,m,units.sort(leftmost).at(-1),e.strike*count);break
      case 'scout-machine':
        m.links=g.near(m).filter(t=>t.kind!==m.kind&&!enemies[t.kind].air).sort(leftmost).slice(0,e.links)
        m.linkUntil=g.time+e.duration
        connect(g,m)
        break
      case 'destroyer':
        g.emit('beam',m,front.find(shielded)?.x??0)
        for(const u of front){
          const stop=shielded(u)
          g.damageHero(u,e.strike)
          if(stop)break
        }
        break
      case 'pyro':impact(g,m,units.sort(nearest(m))[0],e.strike);break
      case 'hydro':
        if(!t.dead&&adjacent(m,t)){
          t.hp=Math.min(enemies[t.kind].hp,t.hp+e.heal)
          g.emit('restore',t)
        }
        break
      case 'electro':
        if(valid){
          impact(g,m,t,e.strike)
          impact(g,m,g.units.filter(u=>u!==t&&u.hp>0&&adjacent(t,u)).sort(nearest(t))[0],e.jump)
        }
        break
      case 'cryo':if(valid)seal(g,t,e.seal,m);break
      case 'anemo':
        for(const ally of g.mobs)if(!enemies[ally.kind].air&&m.row===ally.row&&ally.x>=m.x&&ally.x<=m.x+e.reach)ally.hasteUntil=g.time+e.duration
        break
      case 'dendro':
        if(valid){m.host=t;t.bud={source:m,until:g.time+e.duration}}
        break
    }
  }
  function advance(g,m,dt,blocker){
    const e=enemies[m.kind]
    if(!g.entered(m))return false
    m.readyAt??=g.time+(e.delay||0)
    m.biting=false
    connect(g,m)
    if(m.revenge>0){
      m.revenge-=dt
      if(m.revenge<=eps){
        m.revenge=0
        m.hp=Math.min(e.hp,m.hp+revenge.heal)
        m.enraged=true
        g.emit('restore',m)
      }
      return true
    }
    if(m.cast){
      m.cast.left-=dt
      if(m.cast.left<eps)finish(g,m,sameLane(g,m))
      return true
    }
    if(m.used||!e.cast||g.time+eps<m.readyAt)return !!m.rooted
    if(e.steps&&m.walked+eps<e.steps&&!(m.kind==='destroyer'&&blocker))return false
    const units=sameLane(g,m)
    const front=units.filter(u=>u.x<=m.x+eps).sort((a,b)=>b.x-a.x)
    let t
    switch(m.kind){
      case 'jintou':m.used=true;break
      case 'hitsuke':
        t=units.sort(leftmost)[0]
        if(!t)return false
        m.used=true
        t={row:t.row,col:t.col,x:t.x}
        break
      case 'kikou':
        t=front.find(u=>airWeapon(heroes[u.kind])&&m.x-u.x<=e.reach+eps)
        if(!t)return false
        break
      case 'enwai':if(!front.length||m.x-front[0].x>e.reach+eps)return false;break
      case 'destroyer':
        m.rooted=true
        if(!front.length)return true
        break
      case 'hydro':{
        const missing=t=>enemies[t.kind].hp-t.hp
        t=g.near(m).filter(t=>t!==m&&missing(t)>0).sort((a,b)=>missing(b)-missing(a))[0]
        if(!t)return false
        break
      }
      case 'electro':t=units.sort(nearest(m))[0];if(!t)return false;break
      case 'cryo':t=units.filter(u=>heroes[u.kind].damage).sort(leftmost)[0];if(!t)return false;break
      case 'anemo':
        m.nextGust??=e.steps
        if(m.walked+eps<m.nextGust)return false
        m.nextGust+=e.steps
        break
      case 'dendro':
        t=units.filter(u=>heroes[u.kind].type==='mint').sort(nearest(m))[0]
        if(!t)return false
        m.used=true
        break
      case 'pyro':return false
    }
    begin(g,m,t)
    return true
  }
  function burn(g){
    g.fires=g.fires.filter(f=>{
      while(f.ticks&&g.time+eps>=f.next){
        const u=g.at(f.row,f.col)
        if(u?.hp>0)g.damageHero(u,enemies.hitsuke.burn)
        f.next++
        f.ticks--
      }
      return f.ticks
    })
  }
  const api={actions,tide,jellyCenter,advance,advanceSnow,advanceTenko,burst,firework,absorb,detach,canHit,canHitAir,modified,afterHit,breakArmor,seal,sealed,interrupt,burn}
  if(typeof module!=='undefined')module.exports=api
  else root.IslandBattle=api
})(globalThis)
