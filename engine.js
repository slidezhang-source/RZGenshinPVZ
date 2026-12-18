(function(root){
  const {heroes,enemies,stage,reactions,phoenix}=typeof module!=='undefined'?require('./rules.js'):root.Rules
  const epsilon=1e-8
  function setAura(target,element,amount){
    target.stacks=amount>epsilon?Math.min(stage.cap,amount):0
    target.aura=target.stacks?element:null
  }
  function resolve(target,hit,now=0){
    const {element,amount=0}=hit
    const aura=target.aura
    let reaction=null
    if(element && amount>0){
      const thaw=element==='fire' && target.frozenUntil>now+epsilon
      reaction=thaw?reactions.fire.ice:reactions[element]?.[aura]??null
      if(thaw)target.frozenUntil=0
      if(reaction?.effect==='swirl'){
        setAura(target,null,0)
      }else if(reaction && (!thaw || aura==='ice')){
        const remaining=target.stacks-amount*reaction.consume
        if(remaining<0 && (reaction.effect==='overload'||element==='water'||aura==='water'))setAura(target,element,-remaining/reaction.consume)
        else setAura(target,aura,remaining)
      }else if(!thaw && element!=='wind' && element!=='geo'){
        setAura(target,element,amount+(aura===element?target.stacks:0))
      }
    }
    if(reaction?.effect==='freeze'){
      const until=now+reaction.duration*(target.wasFrozen ? .5 : 1)
      target.frozenUntil=Math.max(target.frozenUntil||0,until)
      target.wasFrozen=true
    }
    if(reaction?.effect==='shock'){
      target.shocks??=[]
      target.shocks.push({next:now+reaction.interval,left:reaction.count,rule:reaction})
    }
    const raw=hit.damage*(reaction?.multiplier??1)
    // Only the fraction spent on armor is amplified. Overflow hits HP at base strength.
    const factor=1+(target.armorBonus??0)
    const absorbed=Math.min(target.armor,raw*factor)
    const direct=Math.max(0,raw-absorbed/factor)
    target.armor-=absorbed
    if(target.armor<epsilon){
      target.armor=0
      target.armorBonus=0
    }
    target.hp-=direct
    return {damage:absorbed+direct,reaction,aura}
  }
  const actions={
    heal(g,u,h){
      if(g.time+epsilon<u.next)return
      u.next+=h.period
      const ratio=a=>a.hp/heroes[a.kind].hp
      const target=g.units.filter(a=>a.row===u.row&&a.hp>0)
        .sort((a,b)=>ratio(a)-ratio(b)||b.col-a.col)[0]
      const restored=Math.min(h.heal,heroes[target.kind].hp-target.hp)
      target.hp+=restored
      target.shield+=h.barrier
      g.emit('heal',target,{restored,shield:h.barrier})
    },
    meteor(g,u,h){
      const center={row:u.row,x:u.x+2}
      g.emit('meteor',u,center)
      for(const m of g.area(center)){
        if(m.kind==='rock'&&m.armor){
          m.armor=0
          g.emit('break',m)
        }
        m.stoneUntil=g.time+h.stone
        g.hit(m,h)
      }
      u.hp=0
      for(let row=0;row<g.stage.rows;row++){
        const front=g.units.filter(a=>a.row===row&&a.hp>0&&a.kind!==u.kind)
          .sort((a,b)=>b.col-a.col)[0]
        if(front)front.jade=h.jade
      }
    },
    combo(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      u.next=g.time+h.period
      u.count=((u.count||0)+1)%h.every
      for(const m of targets){
        g.hit(m,h)
        if(!u.count)g.hit(m,{damage:h.bonus,element:h.element,amount:0})
        g.emit('cut',m,!u.count)
      }
    },
    shield(g,u,h){
      if(g.time+epsilon<u.next)return
      u.shield=h.shield
      u.next+=h.period
      g.emit('refresh',u)
    },
    mint(g,u,h){
      if(g.time+epsilon<u.next)return
      const amount=g.rng()<(h.doubleChance??0)?h.yield*2:h.yield
      g.money+=amount
      u.cycle=u.next===u.firstAt ? (h.second??h.period) : h.period
      u.next+=u.cycle
      g.emit('income',u,amount)
    },
    shot(g,u,h,targets){
      if(!targets.length){u.charge=null;return}
      if(u.charge==null){
        if(g.time+epsilon<u.next-h.windup)return
        u.charge=g.time
      }
      if(g.time+epsilon<u.charge+h.windup)return
      u.next=g.time+h.period
      u.charge=null
      g.arrows.push({id:++g.id,x:u.x,row:u.row,kind:u.kind})
      g.emit('shoot',u)
    },
    cleave(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      const push=h.push && g.time-u.lastAttack>h.rest+epsilon
      u.lastAttack=g.time
      u.next=g.time+h.period
      for(const m of targets)g.hit(m,h)
      if(push){
        for(const m of targets){
          if(m.dead)continue
          g.move(m,Math.min(g.stage.cols+.5,m.x+h.push),m.row,.24)
          m.heldUntil=Math.max(m.heldUntil,g.time+.24)
          g.emit('push',m)
        }
      }
      g.emit('slash',u,h.range)
    },
    lightning(g,u,h,targets){
      if(!targets.length||g.time+epsilon<u.next)return
      u.next=g.time+h.period
      const first=targets.reduce((a,b)=>a.x<=b.x?a:b)
      g.emit('bolt',u,{x:first.x,row:first.row})
      g.hit(first,h)
      const nearby=g.near(first).filter(m=>m!==first)
      if(!nearby.length)return
      const second=nearby[Math.floor(g.rng()*nearby.length)]
      g.emit('bolt',first,{x:second.x,row:second.row})
      g.hit(second,{...h,amount:0})
    },
    bomb(g,u,h){
      if(g.time+epsilon<u.next)return
      for(const m of g.area(u))g.hit(m,h)
      g.emit('blast',u)
      u.hp=0
    }
  }
  class Game{
    constructor(emit=()=>{},rng=Math.random,level=stage){
      this.emit=emit
      this.rng=rng
      this.stage=level
      this.id=this.time=this.wave=this.spawned=this.kills=this.melts=0
      this.reactionCount=0
      this.lives=level.lives
      this.money=level.budget
      this.incomeAt=level.incomePeriod
      this.units=[];this.mobs=[];this.arrows=[];this.cool={}
      this.vortices=[]
      this.protection=Array(level.rows).fill(!!level.protection)
      this.state='ready'
    }
    add(kind,row,col){
      const h=heroes[kind]
      const firstAt=this.time+(h.first??0)
      this.units.push({id:++this.id,kind,row,col,x:col+.5,hp:h.hp,jade:0,shield:h.shield??0,firstAt,cycle:h.first,next:firstAt,lastAttack:this.time,charge:null})
    }
    at(row,col){return this.units.find(u=>u.col===col&&u.row===row)}
    available(kind){
      const h=heroes[kind]
      if(!this.stage.roster.includes(kind)&&!this.stage.reserves?.includes(kind))return '本关未开放此角色'
      if(h.limit && this.units.filter(u=>u.kind===kind).length>=h.limit)return '场上最多部署 '+h.limit+' 名'+h.name
      if(this.cool[kind]>this.time+epsilon)return '部署冷却中'
      if(h.price>this.money)return '原石不足'
    }
    place(kind,row,col){
      if(!['ready','running'].includes(this.state))return '战斗已结束'
      if(row<0||row>=this.stage.rows||col<0||col>=this.stage.cols)return '超出战场'
      const u=this.at(row,col)
      if(kind==='remove'){
        if(!u)return '请选择要移除的角色'
        this.units.splice(this.units.indexOf(u),1)
        return
      }
      const h=heroes[kind]
      const error=this.available(kind)
      if(error)return error
      if(u)return '该位置已有单位'
      this.money-=h.price
      if(this.state==='running'||h.type==='meteor')this.cool[kind]=this.time+h.cooldown
      this.add(kind,row,col)
      if(h.type==='meteor'){
        actions.meteor(this,this.units.pop(),h)
        this.mobs=this.mobs.filter(m=>!m.dead)
      }
    }
    start(){
      if(this.state!=='ready')return
      this.state='running'
      for(const u of this.units){
        const h=heroes[u.kind]
        if(h.type==='bomb')this.cool[u.kind]=h.cooldown
      }
    }
    get preparationLeft(){return Math.max(0,this.stage.firstWaveDelay-this.time)}
    beginWave(){
      if(this.wave>0)this.money+=this.stage.waveBonus
      this.since=this.time;this.spawned=0;this.wave++
      this.emit('wave',null,this.wave)
    }
    spawn(row,kind){
      const e=enemies[kind], [lo,hi]=e.secondsPerCell
      this.mobs.push({id:++this.id,kind,row,x:this.stage.cols+.5,hp:e.hp,armor:e.armor,stacks:0,aura:null,
        speed:(e.pace??1)/(lo+(hi-lo)*this.rng()),biting:false,heldUntil:0})
      if(kind==='rock')this.emit('rock',this.mobs.at(-1))
    }
    // Nearby reactions use one unit of horizontal reach including diagonals.
    near(center,radius=1){
      return this.mobs.filter(m=>!m.dead && Math.abs(m.row-center.row)<=radius && Math.abs(m.x-center.x)<=radius+epsilon)
    }
    // A 3 by 3 footprint extends 1.5 cells from the center to its outer edges.
    area(center){
      return this.mobs.filter(m=>!m.dead && Math.abs(m.row-center.row)<=1 && Math.abs(m.x-center.x)<=1.5)
    }
    move(m,x,row,duration){
      m.motion={x:m.x,row:m.row,start:this.time,duration}
      m.x=x
      m.row=row
      m.biting=false
    }
    hit(m,h){
      if(m.dead)return
      const armor=m.armor
      const result=resolve(m,h,this.time)
      const {reaction,aura}=result
      if(armor&&!m.armor){
        const e=enemies[m.kind]
        if(e.rage){
          m.speed*=e.rage/e.pace
          m.enraged=true
        }
        this.emit('break',m)
      }
      this.emit('hit',m,result)
      if(m.hp<enemies[m.kind].critical){
        m.dead=true;this.kills++;this.emit('death',m)
      }
      if(!reaction)return
      this.reactionCount++
      if(!reaction.effect){if(reaction.name==='融化')this.melts++;return}
      const nearby=this.near(m)
      if(reaction.effect==='conduct'){
        for(const target of nearby){
          if(target.armor>0)target.armorBonus=reaction.bonus
        }
      }else if(reaction.effect==='overload'){
        for(const target of nearby)this.hit(target,{damage:reaction.damage})
      }else if(reaction.effect==='swirl'){
        // The source loses its aura. Only neighbors receive a new, reactive unit.
        for(const target of nearby){
          this.hit(target,{damage:reaction.damage,element:aura,amount:target===m?0:1})
        }
      }
    }
    vortex(center,h){
      const targets=this.area(center)
      const {row,x}=center
      for(const m of targets){
        this.move(m,x,row,.32)
        m.heldUntil=this.time+h.duration
      }
      this.vortices.push({row,x,targets,h,start:this.time,pulses:0})
    }
    updateProjectiles(dt){
      this.arrows=this.arrows.filter(a=>{
        const h=heroes[a.kind],end=a.x+h.speed*dt
        const m=this.mobs.filter(m=>!m.dead&&m.row===a.row&&m.x>=a.x-.22&&m.x<=end+.2).sort((p,q)=>p.x-q.x)[0]
        a.x=end
        if(m){
          if(h.duration)this.vortex(m,h)
          else if(h.splash){
            this.emit('bloom',m)
            for(const target of this.near(m,h.splash))this.hit(target,h)
          }else this.hit(m,h)
        }
        return !m&&end<this.stage.cols+1
      })
      this.vortices=this.vortices.filter(v=>{
        const {h,targets}=v
        const elapsed=this.time-v.start
        while(v.pulses*h.interval<h.duration && elapsed+epsilon>=v.pulses*h.interval){
          const hit={...h,amount:v.pulses===0?h.amount:0}
          for(const m of targets)this.hit(m,hit)
          v.pulses++
        }
        return elapsed+epsilon<h.duration
      })
    }
    tick(dt){
      if(this.state!=='running')return
      const level=this.stage
      this.time+=dt
      if(this.time+epsilon>=this.incomeAt){
        this.incomeAt+=level.incomePeriod;this.money+=level.income
        this.emit('income',null,level.income)
      }
      if(!this.wave&&this.preparationLeft<=epsilon)this.beginWave()
      const wave=level.waves[this.wave-1]??[]
      while(this.spawned<wave.length&&this.time-this.since+epsilon>=wave[this.spawned][0]){
        const [,row,kind]=wave[this.spawned++]
        this.spawn(row,kind)
      }
      for(const m of this.mobs){
        if(m.shocks?.length){
          m.shocks=m.shocks.filter(dot=>{
            while(dot.left && dot.next<=this.time+epsilon && !m.dead){
              this.hit(m,{damage:dot.rule.damage,element:'electro',amount:0})
              dot.left--
              dot.next+=dot.rule.interval
            }
            return dot.left>0
          })
        }
        if(m.aura)setAura(m,m.aura,m.stacks-level.decay*dt)
      }
      for(const u of this.units){
        const h=heroes[u.kind]
        const targets=this.mobs.filter(m=>!m.dead&&Math.abs(m.row-u.row)<=(h.type==='combo'?1:0)&&m.x>=u.x&&m.x<=u.x+h.range)
        actions[h.type](this,u,h,targets)
      }
      this.updateProjectiles(dt)
      for(const m of this.mobs){
        if(m.dead)continue
        if(Math.max(m.heldUntil,m.frozenUntil||0,m.stoneUntil||0)>this.time+epsilon){
          m.biting=false
          continue
        }
        const u=this.units.find(u=>u.row===m.row&&u.hp>0&&m.x>=u.x&&m.x-u.x<=.63)
        m.biting=!!u
        if(u){
          const damage=enemies[m.kind].dps*dt
          const blocked=Math.min(u.shield,damage)
          u.shield-=blocked
          const jade=Math.min(u.jade,damage-blocked)
          u.jade-=jade
          u.hp-=damage-blocked-jade
          if(u.hp<epsilon){u.hp=0;this.emit('fallen',u)}
        }else m.x-=dt*m.speed
        if(m.x<=0 && this.protection[m.row]){
          this.protection[m.row]=false
          this.emit('phoenix',{row:m.row,x:-.55,kind:'diluc'})
          for(const enemy of this.mobs){
            if(enemy.row===m.row)this.hit(enemy,phoenix)
          }
          if(m.dead)continue
        }
        if(m.x<0){
          m.dead=true;this.lives--;this.emit('breach',m)
          if(!this.lives){this.state='lost';return}
        }
      }
      this.units=this.units.filter(u=>u.hp>0)
      this.mobs=this.mobs.filter(m=>!m.dead)
      if(this.wave&&this.spawned===wave.length){
        if(this.wave===level.waves.length){
          if(!this.mobs.length)this.state='won'
        }else if(!this.mobs.length||this.time-this.since>=wave.at(-1)[0]+20)this.beginWave()
      }
    }
  }
  const api={Game,resolve,actions}
  if(typeof module!=='undefined')module.exports=api
  else root.Engine=api
})(globalThis)
