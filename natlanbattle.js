// Chapter VI. Placement cells stay stable while a rider travels.
(function(root){
  const node=typeof module!=='undefined'
  const {heroes}=node?require('./rules.js'):root.Rules
  const {canHit}=node?require('./islandbattle.js'):root.IslandBattle
  const {buffScale,onHeroHpChange,inDiamond13}=node?require('./fontainebattle.js'):root.FontaineBattle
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
    g.hit(m,{damage:damage*scale,amount,element,weapon:h.weapon,...extra},true)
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
    const x=(u.surfX??u.x)+h.speed*g.stepTime
    if(!m||m.x>x+eps){
      u.surfX=x
      if(x>=g.stage.cols){u.hp=0;show(g,u,'离场',{x,row:u.row})}
      return
    }
    const inside=p=>p.row===m.row&&Math.abs(p.x-m.x)<=h.width/2+eps
    const count=g.mobs.filter(t=>valid(g,t,h)&&inside(t)).length
    show(g,u,'突袭',m)
    const total=h.damage*(1+h.extraTarget*(count-1))
    area(g,u,inside,total/count,h.amount)
    u.hp=0
  }
  function xilonen(g,u,h){
    if(g.time+eps<u.next)return
    u.next=g.time+h.period
    const track=random(g,['原石','增伤','治疗'])
    if(track==='原石'){
      g.money+=h.production
      g.emit('income',u,h.production)
    }else{
      const lane=g.units.filter(a=>a.hp>0&&a.row===u.row)
      if(track==='增伤'){
        for(const a of lane)if(a.x>u.x&&a.x<=u.x+h.range)a.mixUntil=g.time+h.buffDuration
      }else{
        const a=lane.filter(t=>t.kind!=='arlecchino'&&t.hp<t.maxHp).sort((a,b)=>a.hp-b.hp)[0]
        if(a){
          const heal=()=>{
            if(!live(g,a))return
            const restored=Math.min(h.heal,a.maxHp-a.hp)
            if(restored<=eps)return
            a.hp+=restored
            onHeroHpChange(g,a,restored)
            g.emit('heal',a,{source:u,restored,shield:0})
          }
          heal();later(g,h.healGap,heal)
        }
      }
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
        strike(g,u,t,h.bikeDamage,0,h.element,{areaHit:true})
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
    const inside=p=>inDiamond13(u,p)
    g.touchCores(h.element,inside)
    for(const m of g.mobs){
      if(!m.dead&&g.entered(m)&&inside(m))
        strike(g,u,m,h.exitDamage,h.exitAmount,h.element,{areaHit:true,antiAir:true})
    }
  }
  const api={actions:{kinich,kachina,mualani,xilonen,mavuika,ororon,citlali,iansan,chasca},pulse,exit}
  if(node)module.exports=api
  else root.NatlanBattle=api
})(globalThis)
