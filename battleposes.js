// Read the combat clock for anticipation and the event clock for follow-through.
// No timers, damage, projectiles or target changes are scheduled by this module.
(function(root){
  const node=typeof module!=='undefined'
  const {heroes,guardians}=node?require('./rules.js'):root.Rules
  const {canHit}=node?require('./islandbattle.js'):root.IslandBattle

  function release(type,u,data){
    switch(type){
      case 'approval':return '点赞'
      case 'natlan':return data.action==='霜脉'?null:data.action
      case 'sumeruAttack':case 'fontaineAttack':return data
      case 'shoot':
        if(u.kind==='venti'&&data?.ultimate)return '演奏'
        return u.kind==='yoimiya'&&u.streak&&u.focus&&!u.focus.dead?'连射':'普攻'
      case 'slash':
        if(data.step)return ['一段斩','二段斩','三段斩'][data.step-1]
        if(data.sweep)return '强化横扫'
        return u.kind==='jean'&&data.element?'技能释放':'普攻'
      case 'combo':return data.burst?'技能释放':'普攻'
      case 'bolt':return u.kind==='lisa'?'普攻':null
      case 'income':return '产石'
      case 'soother':return '安神秘法'
      case 'heal':return data?.source?.kind==='bennett'||data?.fromJelly||data?.source?.kind==='hutao'||heroes[data?.source?.kind]?.fontaine||heroes[data?.source?.kind]?.natlanKit?null:'治疗'
      case 'refresh':return '护盾刷新'
      case 'crane':return '机关齐射'
      case 'jelly':case 'plant':case 'tenko':return '召唤'
      case 'flame':return '赋盾'
    }
    return null
  }
  // Relative cell coordinates. At an edge, fold the route into the playable lanes.
  const dashStep=.14
  function keqingPath(u,focus,stage){
    const far=Math.min(heroes.keqing.range,stage.cols-u.x-.07)
    const top=u.row>0?-1:0,bottom=u.row+1<stage.rows?1:0
    const near=far*.08
    const first=focus.row>u.row?bottom:top,last=first===top?bottom:top
    return [[0,0],[far,first],[near,last],[far,last],[near,first],
      [far,(first+last)*.5],[0,0]]
  }
  function keqingDash(path,elapsed){
    if(elapsed<0||elapsed>=(path.length-1)*dashStep)return null
    const i=Math.floor(elapsed/dashStep),t=elapsed/dashStep-i
    const [x,y]=path[i],[tx,ty]=path[i+1]
    const p=1-(1-Math.min(1,t*1.16))**2
    return {i,p,x:x+(tx-x)*p,y:y+(ty-y)*p,facing:tx>x?1:-1}
  }
  function recovering(kind,action,elapsed){
    if(kind==='keqing'&&action==='技能释放')return elapsed<5*dashStep?'技能释放':elapsed<7*dashStep?'技能收势':null
    if(!action||elapsed>=.75)return null
    if(kind==='hutao')return action==='安神秘法'?(elapsed<.72?'安神秘法':null):(elapsed<.18?'普攻':elapsed<.31?'收势':elapsed<.49?'折返':null)
    if(kind==='ayato'&&action!=='三段斩')return elapsed<.2?action:null
    if(kind==='venti'&&action==='演奏')return elapsed<.72?'演奏':null
    if(elapsed<.18)return action
    if(kind==='venti'&&elapsed>=.36)return '演奏'
    return elapsed<.4?'收势':null
  }
  function preparing(g,u,h,left){
    switch(h.type){
      case 'bomb':return left>.52?'起手':left>.32?'投掷':'收势'
      case 'snow':return left>.54?'起手':'蓄力'
      case 'meteor':return left>.6?'待机':left>.3?'起手':'蓄力'
      case 'mint':
        if(left<.32)return '聚晶'
        return left<.67?'准备':'待机'
      case 'heal':{
        const lane=g.units.filter(a=>a.row===u.row&&a.hp>0)
        const injured=lane.some(a=>a.hp<(a.maxHp??heroes[a.kind].hp)-1e-8)
        const front=lane.slice().sort((a,b)=>b.col-a.col)[0]
        const needShield=front&&(h.barrierCap==null||front.shield<h.barrierCap-1e-8)
        if(!injured&&!needShield)return '待机'
        if(left<.32)return '聚气'
        return left<.67?'准备':'待机'
      }
      case 'shrine':{
        const rows=1+Number(u.row>0)+Number(u.row<g.stage.rows-1)
        if((u.flowers?.length||0)>=rows)return u.chargeStart!=null&&g.time-u.chargeStart>=h.charge-1.2?'结印':'警戒'
        return left<.34?'结印':left<.72?'警戒':'待机'
      }
      case 'flame':return left<.26?'起手':left<.68?'警戒':'待机'
      case 'shield':return g.mobs.some(m=>!m.dead&&m.row===u.row&&m.x>=u.x&&m.x-u.x<=1.55&&canHit(m,h))?'警戒':'待机'
      case 'crane':
        if(u.stored<h.capacity&&left<.35)return '装配'
        if(u.stored)return '蓄力就绪'
        return g.mobs.some(m=>g.inRange(m,u,h))?'警戒':'待机'
    }
    if(u.charge!=null&&h.windup){
      const progress=(g.time-u.charge)/h.windup
      if(progress<.22)return '起手'
      return u.kind==='ganyu'&&progress<.67?'蓄力':'满弓'
    }
    const target=g.mobs.some(m=>g.inRange(m,u,h))
    if(u.kind==='jean'){
      if(g.rested(u))return '蓄力就绪'
      if(g.time-u.lastAttack>=h.rest-.18)return '技能起手'
    }
    if(target&&left<=.23){
      if(u.kind==='itto'&&u.power)return '强化起手'
      if(u.kind==='keqing'&&u.count===h.every-1)return '强化起手'
      if(h.weapon==='bow'&&!h.windup&&left<=.11)return '满弓'
      if(!h.windup)return '起手'
    }
    if(u.kind==='itto'&&u.power)return '怪力就绪'
    if(u.kind==='raiden'&&u.wishes===h.capacity)return '愿力已满'
    return target?'警戒':'待机'
  }
  function hero(g,u,m,now,frames){
    const age=now-m.cast
    const h=heroes[u.kind]
    if(h.type==='approval'){
      if(m.action==='点赞'&&age<.88)return '点赞'
      return g.state==='running'&&u.next-g.time<.55?'蓄势':'待机'
    }
    if(h.type==='mapleDive')return '待机'
    if(h.type==='iceShard'){
      if(m.action==='普攻'&&age<.34)return '普攻'
      return u.charge!=null?'起手':'待机'
    }
    if(h.natlanKit){
      if(u.kind==='mavuika'&&now-m.entry<.22)return '待机'
      if(g.state==='ready')return u.kind==='mavuika'?(u.col<h.rear?'焚曜':'驰轮'):'待机'
      if(m.action&&age<.42&&frames[m.action])return m.action
      switch(u.kind){
        case 'kinich':return u.breaths?'召唤':'待机'
        case 'kachina':return '腾跃'
        case 'mualani':return '冲浪'
        case 'xilonen':return u.next-g.time<.85?'调音':'待机'
        case 'mavuika':return u.col<h.rear?'焚曜':'驰轮'
        case 'ororon':return u.next-g.time<.65&&g.mobs.some(t=>g.inRange(t,u,h))?'聚雷':'待机'
        case 'citlali':return u.next-g.time<1?'怀抱':'待机'
        case 'chasca':return u.charge!=null?'蓄力':'待机'
      }
      return '待机'
    }
    if(h.fontaine){
      // A charge may turn into a beam mid-cast. Its event must not cut the pose short.
      if(u.kind==='neuvillette'&&u.tideAt!=null){
        const t=g.time-u.tideAt,{eyesAt,surgeAt,duration}=h.recast
        if(t>=0&&t<duration)return t<eyesAt?'敛目':t<surgeAt?'启眸':'归潮'
      }
      if(m.action&&age<.32&&frames[m.action])return m.action
      if(u.kind==='neuvillette'){
        if(u.chargeState==='beam')return '推裁'
        if(u.chargeState==='charge')return '起手'
      }
      if(u.kind==='furina'){
        const white=u.form==='pneuma'
        if(u.revelryUntil>g.time)return white?'白狂欢':'狂欢'
        return white?'白待机':'待机'
      }
      if(u.kind==='lyney'&&u.charge!=null)return '起手'
      if(g.state!=='running'||!frames.起手)return '待机'
      if(u.kind==='navia'&&u.hpLossAccum>=h.lossStep*.75)return '起手'
      if(h.once||((u.kind==='chevreuse'||u.kind==='sigewinne')&&u.next-g.time<.35&&g.mobs.some(t=>g.inRange(t,u,h))))return '起手'
      return '待机'
    }
    if(u.kind==='dori'){
      if(m.action==='产石'&&age<.8)return '产石'
      return g.state==='running'&&u.next-g.time<=.8?'擦灯':'待机'
    }
    if(h.sumeru){
      if(m.action&&age<.26)return m.action
      if(g.state!=='running'||!frames.起手)return '待机'
      if(h.once||u.charge!=null||u.kind==='dehya'&&now-m.entry<.8)return '起手'
      return u.next-g.time<.3&&g.mobs.some(t=>g.inRange(t,u,h))?'起手':'待机'
    }
    const recovery=recovering(u.kind,m.action,age)
    // Always show the release event, even if the last target died this tick.
    if(recovery&&(age<.18||recovery==='安神秘法'))return recovery
    if(now-m.entry<.21&&frames.部署)return '部署'
    if(now-m.hit<.2&&frames.受击)return u.kind==='noelle'&&u.shield?'格挡':'受击'
    if(recovery)return recovery
    if(g.state!=='running'||u.locks?.some(s=>s.until>g.time&&!s.source?.dead))return '待机'
    return preparing(g,u,heroes[u.kind],u.next-g.time)
  }
  function exit(kind,frames){
    if(frames.退场)return '退场'
    if(frames.受击)return '受击'
    return '待机'
  }
  function clorindeState(elapsed){
    if(!(elapsed>=0&&elapsed<2.45))return null
    const easeOut=t=>1-(1-Math.min(1,Math.max(0,t)))**3
    if(elapsed<.90)return {x:-.55,facing:1,action:'举铳',dash:0}
    if(elapsed<1.08)return {x:-.55+3.55*easeOut((elapsed-.90)/.18),facing:1,action:'贯刺',dash:1}
    if(elapsed<1.20)return {x:3.0,facing:elapsed<1.14?1:-1,action:'贯刺',dash:0}
    if(elapsed<2.10)return {x:3.0,facing:-1,action:'举铳',dash:0}
    if(elapsed<2.28)return {x:3.0-3.55*easeOut((elapsed-2.10)/.18),facing:-1,action:'贯刺',dash:1}
    return {x:-.55,facing:1,action:'贯刺',dash:0}
  }
  // A guardian can prepare only on its own lane. Its actual attack is event-driven.
  function guard(g,row){
    const kind=g.guardian
    const elapsed=g.time-g.guardRows[row].clawAt
    if(kind==='cyno'&&elapsed<.68)return elapsed<.1?'伏身':'雷爪'
    if(kind==='clorinde'){
      const cs=clorindeState(g.time-g.guardRows[row].clorindeAt)
      if(cs)return cs.action
    }
    if(!kind||g.guardRows[row].readyAt>g.time)return '驻守'
    let nearest=Infinity
    for(const m of g.mobs){
      if(m.row!==row||m.dead||m.x<0||!canHit(m,guardians[kind])||kind==='sara'&&m.calledSara)continue
      nearest=Math.min(nearest,m.x)
    }
    if(nearest>1.8)return '驻守'
    if(kind==='cyno')return '伏身'
    if(kind==='clorinde')return '举铳'
    if(nearest>.68)return '警戒'
    if(kind==='diluc')return nearest>.16?'起手':'举剑'
    if(kind==='xiao')return nearest>.16?'戴面具':'守护起手'
    return nearest>.16?'展翼':'引弓'
  }
  function special(type,t){
    switch(type){
      case 'phoenix':case 'thunder':return t<.27?'守护攻击':'收势'
      case 'xiaoDash':return t<.59?'守护攻击':'折返'
      case 'meteor':return t<.49?'天星':'退场'
      case 'blast':return '退场'
      case 'snow':return t<.51?'技能释放':'退场'
      case 'musou':return t<.38?'胸口拔刀':t<.50?'奥义起手':'无想一刀'
      case 'balemoon':return t<.14?'嘘声':t<.55?'张翼':t<.70?'厄月':'如月'
    }
  }
  const api={release,hero,guard,special,exit,clorindeState,keqingPath,keqingDash,dashStep}
  if(node)module.exports=api
  else root.BattlePoses=api
})(globalThis)
