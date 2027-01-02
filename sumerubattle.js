// Chapter IV. World coordinates only. Delayed attacks belong to one Game instance.
(function(root){
  const {heroes,guardians,enemies,reactions,breachX}=typeof module!=='undefined'?require('./rules.js'):root.Rules
  const eps=1e-8
  const {water:bloom,fire:burn,electro:quicken}=reactions.grass
  const nearest=p=>(a,b)=>Math.hypot(a.x-p.x,a.row-p.row)-Math.hypot(b.x-p.x,b.row-p.row)
  const within=(a,b,w=1.5,r=1)=>Math.abs(a.row-b.row)<=r&&Math.abs(a.x-b.x)<=w+eps
  const point=({x,row})=>({x,row})
  const ground=(g,u)=>g.area(u).filter(m=>!enemies[m.kind].air&&g.entered(m))
  const forward=(u,t,range)=>t.row===u.row&&t.x>=u.x-eps&&t.x<=u.x+range+eps
  const at=(g,p,kind,duration=.45,extra={})=>{
    g.signals.push({...point(p),kind,start:g.time,duration,...extra})
  }
  // Sample once per lamp at payout time. Guardians and summons aren't grid units.
  function lampIncome(g,h){
    const f=h.fortune
    const foes=g.mobs.filter(m=>!m.dead&&g.entered(m))
    let pressure=0
    if(foes.length){
      const allies=g.units.filter(u=>u.hp>0).length-1
      const nearestX=Math.max(0,Math.min(g.stage.cols,...foes.map(m=>m.x)))
      pressure=f.allyWeight*Math.max(0,1-allies/f.allies)
        +f.enemyWeight*Math.min(1,foes.length/f.enemies)
        +f.advanceWeight*(1-nearestX/g.stage.cols)
    }
    const chance=([low,high])=>low+(high-low)*pressure
    const roll=g.rng()
    const [small,medium,large]=h.payouts
    return roll<chance(f.jackpot)?large:roll<chance(f.bonus)?medium:small
  }
  function buffs(g){
    const alive=g.units.filter(u=>u.hp>0)
    const fields=alive.filter(u=>u.kind==='dehya')
    for(const u of alive){
      const h=heroes[u.kind]
      u.windBuff=0
      const bonus=!h.once&&fields.some(d=>u!==d&&within(u,d))?heroes.dehya.buff:0
      const max=h.hp+h.hp*bonus
      if(max!==u.maxHp){
        u.hp=u.hp*max/(u.maxHp||h.hp)
        u.maxHp=max
      }
    }
    for(const u of alive)if(u.kind==='faruzan'){
      const h=heroes.faruzan
      u.linked=alive.filter(v=>v!==u&&!v.windBuff&&heroes[v.kind].element==='wind'&&within(u,v))
        .sort(nearest(u)).slice(0,h.capacity)
      for(const v of u.linked)v.windBuff=h.buff
    }
  }
  function direct(g,m,h){
    if(h.indirect)return h
    const exposed=m.exposedUntil>g.time+eps
    const windVuln=h.element==='wind'&&m.windVulnUntil>g.time+eps
    const bonus=m.quickUntil>g.time+eps&&(h.element==='grass'||h.element==='electro')
    if(!exposed&&!windVuln&&!bonus)return h
    const mult=(exposed?1.25:1)*(windVuln?1+heroes.faruzan.debuff:1)
    return {...h,damage:(h.damage+(bonus?quicken.bonus:0))*mult,enhanced:bonus}
  }
  function reaction(g,m,h,r){
    const type=r.extraReaction?.effect||r.reaction?.effect
    if(m.burnUntil>g.time&&h.amount>0){
      if(h.element==='grass')m.burnUntil+=h.amount
      if(h.element==='water')m.burnUntil=Math.max(g.time,m.burnUntil-2*h.amount)
    }else if(type==='burn'){
      m.burnUntil=g.time+burn.duration
      m.nextBurn=g.time+burn.interval
    }
    if(type==='quicken'&&!(m.quickUntil>g.time+eps)){
      m.quickUntil=g.time+quicken.duration
      if(!m.dead)g.hit(m,{damage:quicken.damage,antiAir:true,indirect:true})
    }
    if(type==='bloom'){
      // Capture the field at creation, regardless of who applied water or grass.
      const bountiful=g.units.some(u=>u.kind==='nilou'&&u.hp>0&&within(u,m))
      const lifetime=bountiful?heroes.nilou.bountiful.duration:bloom.duration
      const core={...point(m),bountiful,expires:g.time+lifetime}
      g.cores.push(core)
      if(g.cores.length>bloom.limit)explode(g,g.cores.shift(),false)
    }
  }
  const shrineActive=g=>g.units.some(u=>u.kind==='nahida'&&u.hp>0&&u.shrineUntil>g.time+eps)
  const isMarked=(g,m)=>Boolean(m.nahidaMark||m.seedUntil>g.time+eps)
  function reactionHit(g,m,base){
    const h=heroes.nahida
    let damage=shrineActive(g)?base*(1+h.shrineBonus):base
    const crit=isMarked(g,m)&&g.rng()<h.critRate
    if(crit)damage*=1+h.critDamage
    return {damage,antiAir:true,indirect:true,crit}
  }
  function explode(g,p,fire){
    const damage=fire?bloom.fire:p.bountiful?heroes.nilou.bountiful.damage:bloom.damage
    at(g,p,fire?'烈绽放':p.bountiful?'丰穰之核':'绽放')
    for(const t of g.area(p).filter(t=>g.entered(t)&&within(t,p,.5,0))){
      g.hit(t,reactionHit(g,t,damage))
    }
  }
  // Remove each core before resolving the hit. Secondary damage never triggers cores.
  function touch(g,element,contains,hostile=false){
    if(!g.cores.length||!['fire','electro'].includes(element))return
    for(const p of g.cores.slice()){
      if(p.bountiful&&element!=='fire')continue
      if(!contains(p)||!g.cores.includes(p))continue
      g.cores.splice(g.cores.indexOf(p),1)
      g.reactionCount++
      if(element==='fire'){explode(g,p,true);continue}
      const targets=hostile?g.units.filter(u=>u.hp>0):g.mobs.filter(t=>!t.dead&&g.entered(t))
      const target=targets.filter(t=>!g.flights.some(f=>f.core&&f.target===t)).sort(nearest(p))[0]
      g.flights.push({...point(p),target,core:true,hostile,start:g.time,duration:bloom.flight})
    }
  }
  function split(g,m){
    const h=heroes.tighnari
    const volley={counts:new Map()}
    for(let i=0;i<h.splitCount;i++){
      g.flights.push({...point(m),tighnari:true,sourceId:m.id,index:i,side:i-(h.splitCount-1)/2,
        phase:'spiral',target:null,damage:h.split,start:g.time+i*h.stagger,spiral:h.spiral,duration:h.delay,volley})
    }
  }
  function collapse(g,p,scale=1){
    const h=heroes.faruzan,origin=point(p)
    at(g,origin,'tetraCharge',h.collapseDelay)
    repeat(g,h.collapseDelay,0,1,()=>{
      at(g,origin,'tetraBurst',.62)
      const hit={damage:h.damage*scale,element:h.element,amount:h.amount,weapon:'bow',antiAir:true,areaHit:true}
      for(const m of g.area(origin)){
        if(m.dead||!g.entered(m))continue
        g.hit(m,hit)
        if(!m.dead)m.windVulnUntil=Math.max(m.windVulnUntil||0,g.time+h.debuffDuration)
      }
    })
  }
  function tickFields(g){
    g.signals=g.signals.filter(f=>g.time<f.start+f.duration)
    for(const m of g.mobs){
      while(!m.dead&&m.nextBurn<=g.time+eps&&m.nextBurn<=m.burnUntil+eps){
        m.nextBurn+=burn.interval
        g.hit(m,reactionHit(g,m,burn.damage))
      }
    }
    for(const p of g.cores.slice())if(p.expires<=g.time+eps){
      g.cores.splice(g.cores.indexOf(p),1)
      explode(g,p,false)
    }
    for(const f of g.flights.slice()){
      if(!g.flights.includes(f))continue
      if(f.tighnari&&f.phase==='spiral'){
        if(g.time+eps<f.start+f.spiral)continue
        const h=heroes.tighnari
        const neighbors=g.area(f).filter(t=>t.id!==f.sourceId&&g.entered(t)).sort(nearest(f))
        const primary=g.area(f).find(t=>t.id===f.sourceId&&g.entered(t))
        const targets=primary?[...neighbors,primary]:neighbors
        if(!targets.length){
          g.flights.splice(g.flights.indexOf(f),1)
          continue
        }
        const counts=f.volley.counts
        let chosen=targets[0],best=counts.get(chosen.id)||0
        for(const t of targets){
          const c=counts.get(t.id)||0
          if(c<best){chosen=t;best=c}
        }
        counts.set(chosen.id,best+1)
        f.target=chosen
        f.damage=best===0?h.split:h.split/2
        f.phase='homing'
        f.homingStart=g.time
        continue
      }
      const startAt=f.tighnari?f.homingStart:f.start
      if(g.time+eps<startAt+f.duration)continue
      g.flights.splice(g.flights.indexOf(f),1)
      const t=f.target
      if(!t||t.dead||t.hp<=0)continue
      if(f.hostile){
        if(g.units.includes(t))g.damageHero(t,bloom.electro)
      }else if(f.core)g.hit(t,reactionHit(g,t,bloom.electro))
      else g.hit(t,{damage:f.damage,weapon:'bow',element:'grass',amount:.5},true)
      if(f.core)at(g,t,'超绽放')
    }
    for(const f of g.delayed.slice()){
      while(f.remaining&&f.next<=g.time+eps){
        f.next+=f.interval
        f.remaining--
        f.apply(f.remaining)
      }
      if(!f.remaining)g.delayed.splice(g.delayed.indexOf(f),1)
    }
  }
  function repeat(g,delay,interval,remaining,apply){
    g.delayed.push({next:g.time+delay,interval,remaining,apply})
  }
  function claws(g,row){
    const h=guardians.cyno
    const lane=t=>t.row===row&&t.x>=breachX-eps&&t.x<=h.range+eps
    g.guardRows[row].clawAt=g.time
    repeat(g,h.first,h.interval,h.count,left=>{
      at(g,{x:0,row},'cyno',.25,{step:h.count-left})
      touch(g,'electro',lane)
      for(const m of g.mobs)if(lane(m))g.hit(m,{...h,amount:left===h.count-1?h.amount:0})
      g.emit('claw',{row,x:0})
    })
  }
  function wave(g,u){
    const h=heroes.candace
    at(g,u,'candace')
    for(const m of ground(g,u))g.hit(m,{damage:h.burst,element:'water',amount:h.burstAmount})
  }
  const actions={
    dance(g,u,h,targets){
      if(g.time-u.lastAttack>=h.reset)u.step=0
      if(g.time+eps<u.next)return
      const ring=u.step===2
      const victims=ring?ground(g,u):targets.sort(nearest(u)).slice(0,1)
      if(!victims.length)return
      u.next=g.time+h.period
      u.lastAttack=g.time
      u.step=((u.step||0)+1)%3
      for(const m of victims)g.hit(m,h)
      at(g,u,ring?'ring':'dance')
      g.emit('sumeruAttack',u,ring?'旋舞':'普攻')
    },
    spear(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      g.hit(targets.sort(nearest(u))[0],h)
      g.emit('sumeruAttack',u,'普攻')
      at(g,u,'spear')
    },
    punch(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      touch(g,'fire',p=>forward(u,p,h.range))
      for(const t of targets)g.hit(t,h)
      g.emit('sumeruAttack',u,'炎拳')
      at(g,u,'punch')
    },
    mirrors(g,u,h){
      if(g.time+eps<u.next)return
      const p=point(u)
      u.hp=0
      at(g,p,'domain',h.interval*(h.count-1)+.4)
      repeat(g,0,h.interval,h.count,left=>{
        const n=h.count-left
        at(g,p,'mirror',.23,{step:n})
        const slash=(n-1)%3===0?h:{...h,amount:0}
        for(const m of g.area(p))g.hit(m,{...slash,allowUnentered:true})
      })
      at(g,p,'alhaitham')
    },
    mark(g,u,h,targets){
      if(!targets.length||g.time+eps<u.next)return
      u.next=g.time+h.period
      g.emit('sumeruAttack',u,'赋种')
      // Strike the frontmost (leftmost) entered enemy in each row.
      const chosen=[]
      for(let row=0;row<g.stage.rows;row++){
        let front=null
        for(const m of targets){
          if(m.row===row&&(!front||m.x<front.x))front=m
        }
        if(front)chosen.push(front)
      }
      for(const m of chosen)if(!m.dead){
        at(g,m,'leaf')
        g.hit(m,h)
        if(!m.dead)m.nahidaMark=true
      }
    }
  }
  function markAll(g,u,h){
    at(g,u,'nahida')
    const finisher={...h,allowUnentered:true}
    for(const m of g.mobs)if(!m.dead){
      // The mark belongs to the target even when a shield absorbs the hit.
      g.hit(m,finisher)
      if(m.dead)continue
      at(g,m,'leaf')
      const expires=g.time+h.markDelay
      m.seedUntil=expires
      repeat(g,h.markDelay,0,1,()=>{
        if(m.seedUntil===expires)m.seedUntil=0
        if(m.dead||!g.mobs.includes(m))return
        at(g,m,'seedBurst',.6)
        g.hit(m,finisher)
      })
    }
  }
  function finish(g,m,stun=0){
    const e=enemies[m.kind]
    if(m.cast){
      m.cast=null
      m.casts=(m.casts||0)+1
      m.readyAt=g.time+e.cd
      if(stun){
        if(e.family==='镀金旅团')m.silentUntil=g.time+3
        g.emit('cancel',m)
      }
    }
    if(stun)m.heldUntil=Math.max(m.heldUntil,g.time+stun)
  }
  function breakArmor(g,m){
    const e=enemies[m.kind]
    if(m.hp<e.critical||m.unmasked)return
    m.unmasked=true
    if(e.family==='圣骸兽'){
      finish(g,m,3)
      m.exposedUntil=g.time+3
    }else if(m.cast)finish(g,m,1)
    if(m.kind==='stretchStone')m.speed=1/4.5
  }
  function interrupt(g,m,h){
    if(!m.cast||h.indirect||m.dead)return
    const e=enemies[m.kind],c=m.cast
    if(e.stop==='hits')c.count++
    if(e.stop==='damage')c.count+=h.damage
    if(e.stop==='single')c.count=Math.max(c.count,h.damage)
    if(e.stop==='water'&&h.element==='water'||e.stop==='catalyze'&&['grass','electro'].includes(h.element))c.count+=h.amount||0
    if(c.count+eps>=e.threshold)finish(g,m,1)
  }
  const front=(g,m,range)=>g.units.filter(u=>u.hp>0&&forward(u,m,range)).sort((a,b)=>b.x-a.x)
  const allies=(g,m)=>g.area(m).filter(t=>t!==m&&g.entered(t))
  const inside=(p,u)=>within(p,u,.5,0)
  const rim=(p,u)=>within(p,u)&&!inside(p,u)
  function target(g,m,e){
    switch(m.kind){
      case 'boneSerpent':case 'stretchGale':case 'boneFang':return m
      case 'sporeTide':return allies(g,m).filter(t=>t.hp<enemies[t.kind].hp)
        .sort((a,b)=>a.hp/enemies[a.kind].hp-b.hp/enemies[b.kind].hp)[0]
      case 'sporeGale':return allies(g,m)[0]
      case 'stretchStone':if(!m.armor)return
    }
    const list=front(g,m,e.reach)
    return m.kind==='galeHuntress'&&list.length>1?list[1]:list[0]
  }
  function leap(g,m,e){
    if(m.rootUntil>g.time)return
    const snake=m.kind==='boneSerpent',fang=m.kind==='boneFang'
    const end=Math.max(0,m.x-(m.unmasked?1:e.reach))
    const power=m.unmasked?e.weakDamage:e.power
    const list=front(g,m,e.reach+.63)
    if(snake){
      for(const u of list)if(u.x>=end-eps)g.damageHero(u,power)
      g.move(m,end,m.row,.26)
    }else if(list.length&&list[0].x+.63>=end-eps){
      g.move(m,Math.min(m.x,list[0].x+.63),m.row,.22)
      g.damageHero(list[0],power)
    }else{
      g.move(m,end,m.row,.22)
      if(fang&&!m.unmasked)m.huntUntil=g.time+e.duration
    }
  }
  function release(g,m,e,c){
    const t=c.target,p=c.point,live=t.hp>0&&g.units.includes(t)
    const damage=(match,n)=>{for(const u of g.units.slice())if(u.hp>0&&match(u))g.damageHero(u,n)}
    m.strikeUntil=g.time+.4
    at(g,p,'impact',.4,{sign:e.sign})
    switch(m.kind){
      case 'sporeLeaf':damage(u=>inside(p,u),e.power);break
      case 'sporeGale':
        for(const v of allies(g,m).sort((a,b)=>a.x-b.x).slice(0,2))v.galeUntil=g.time+e.duration
        break
      case 'sporeTide':
        if(!t.dead&&within(t,m)&&g.entered(t))t.hp=Math.min(enemies[t.kind].hp,t.hp+e.power)
        break
      case 'stretchStone':m.armor=Math.min(e.armor,m.armor+e.power);break
      case 'stretchGale':case 'boneSerpent':case 'boneFang':leap(g,m,e);break
      case 'stretchFlare':
        damage(u=>forward(u,m,e.reach),e.power)
        touch(g,'fire',v=>forward(v,m,e.reach),true)
        break
      case 'stretchVolt':case 'boneScorpion':{
        const poison=m.kind==='boneScorpion'&&!m.unmasked
        const victims=g.units.filter(u=>inside(p,u))
        damage(u=>inside(p,u),e.power)
        touch(g,'electro',v=>inside(p,v),true)
        if(poison)for(const u of victims){
          const token=u.poison={}
          repeat(g,1,1,3,()=>{if(u.poison===token&&g.units.includes(u))g.damageHero(u,e.tick)})
        }
        break
      }
      case 'galeHuntress':if(live)g.damageHero(t,e.power);break
      case 'scorchNarrator':{
        damage(u=>inside(p,u),e.power)
        touch(g,'fire',v=>inside(p,v),true)
        const key=p.row+'-'+p.x
        const stamp=g.sand[key]={}
        at(g,p,'sand',3)
        repeat(g,1,1,3,left=>{
          if(g.sand[key]!==stamp)return
          damage(u=>inside(p,u),e.tick)
          if(!left)delete g.sand[key]
        })
        break
      }
      case 'leafDancer':
        damage(u=>rim(p,u),e.power)
        m.heldUntil=g.time+e.delayEcho
        repeat(g,e.delayEcho,1,1,()=>{if(!m.dead){damage(u=>rim(p,u),e.echo);at(g,p,'echo')}})
        break
      case 'stoneEnchanter':
        if(live&&forward(t,m,e.reach))g.damageHero(t,e.power+Math.min(e.strip,t.shield+t.jade))
        break
      case 'boneVulture':{
        const hit=u=>within(u,p,.5,m.unmasked?0:1)
        damage(hit,e.power)
        touch(g,'fire',hit,true)
        break
      }
      case 'boneCroc':{
        const first=front(g,m,e.reach)[0]
        if(!first)break
        const back=g.at(first.row,first.col-1)
        const weak=m.unmasked
        g.damageHero(first,weak?e.weakDamage:e.power)
        if(back&&!weak)g.damageHero(back,e.wave)
      }
    }
  }
  function advance(g,m,dt){
    const e=enemies[m.kind]
    if(!g.entered(m)||m.x<=0)return false
    m.enteredAt??=g.time
    if(m.cast){
      const c=m.cast
      c.left-=dt
      if(c.left<=eps){
        finish(g,m)
        release(g,m,e,c)
      }
      return true
    }
    if((m.casts||0)>=e.uses||g.time+eps<(m.readyAt??m.enteredAt+(e.delay||0))||m.walked+eps<(e.steps||0))return false
    const t=target(g,m,e)
    if(!t)return false
    m.biting=false
    const center=['leafDancer','stretchStone','sporeGale'].includes(m.kind)?m:t
    m.cast={left:e.cast,count:0,target:t,point:point(center)}
    g.emit('alert',m)
    return true
  }
  const api={lampIncome,buffs,direct,reaction,touch,split,collapse,tickFields,claws,wave,markAll,actions,breakArmor,interrupt,advance,shrineActive,isMarked}
  if(typeof module!=='undefined')module.exports=api
  else root.SumeruBattle=api
})(globalThis)
