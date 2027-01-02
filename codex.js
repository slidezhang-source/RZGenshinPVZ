'use strict'
function codexEntry(key){
  const enemy=enemies[key]
  if(enemy){
    const e=enemy
    const first=Rules.levels.find(l=>l.waves.some(w=>w.some(spawn=>spawn[2]===key)))
    if(e.natlan){
      const el=elements[e.immuneElement]
      const trait=el?'免疫'+el.name+'伤和'+el.name+'附着。':e.air?'飞越地面拦截。':''
      const timing=e.ward?'破盾当击免伤。':'蓄力 '+e.cast+' 秒，最多 '+e.uses+' 次。'+(e.armor?'破甲可打断。':'')
      return {name:e.name,art:key,enemy:true,compact:true,color:el?.color,
        source:'首登 '+first.code+' · 第 '+(1+first.waves.findIndex(w=>w.some(s=>s[2]===key)))+' 波　'+e.skill,
        stats:{本体生命:e.hp,实体护甲:e.armor,接触秒伤:e.dps,移动:e.secondsPerCell[0]+' 秒/格',类型:e.air?'飞行':'地面',...(e.ward?{深渊护盾:e.ward.amount+' 点'}:{冷却:e.cd?e.cd+' 秒':'仅一次'})},
        text:trait+e.description+timing+' <b>'+e.counter+'</b>'}
    }
    if(e.island||e.sumeru||e.fontaine){
      const rule=e.fontaine?(e.cast?'蓄力 '+e.cast+' 秒，最多 '+e.uses+' 次。'+(e.armor?'破甲打断蓄力。':''):''):e.sumeru?(e.air?'飞越地面拦截，可用弓箭、法器或守护拦截。':e.family==='圣骸兽'?'破甲打断，露核 3 秒，直伤提高 25%。':''):e.air?'飞越地面拦截，同属性减伤 50%。弓箭、法器、钟离、雷电影和所有守护可命中。':e.family==='海乱鬼'?'3-9 结对时，同伴倒下 4 秒后回复至多 240 生命，接触秒伤 +30。':''
      return {name:e.name,art:key,enemy:true,source:'首次出现 · '+first.code+'　'+e.skill,
        stats:{本体生命:e.hp,实体护甲:e.armor,接触秒伤:e.dps,移动:e.secondsPerCell[0]+' 秒/格',类型:e.air?'飞行':'地面',冷却:e.cd?e.cd+' 秒':'—'},
        text:(e.selfAura?'永久自挂'+elements[e.selfAura].name+'，免疫'+elements[e.selfAura].name+'伤，反应不消耗附着。':'')+e.description+(e.counter?' <b>'+e.counter+'</b> ':'')+rule,compact:true}
    }
    const details={
      scout:'沿当前路线前进，接触角色时停下攻击。可用安柏在后排持续射击。',
      guard:'棍棒护甲优先吸收伤害。护甲耗尽后变为普通丘丘人，移速不变。',
      rock:'岩盾能抵挡大量伤害。先用冰和雷触发超导，再集中火力破盾。',
      brute:'举盾缓慢推进，破盾后立即狂暴。提前在后排布置火力，留出拦截距离。',
      musketeer:`每走一格射击同路前方最近的角色，走满 ${e.rifle?.steps} 格后驻足，每 ${e.rifle?.period} 秒开火。用护盾保护前排。`,
      cicinMage:`每 ${e.summon?.period} 秒在身后一格召唤 ${e.summon?.count} 只雷莹。优先击倒她，已召出的雷莹仍会继续进攻。`,
      cicin:'仅通过愚人众雷莹召唤登场。成对飞行，速度快、生命低。用甘雨的霜华箭同时击落两只。',
      hammer:'走完一格开启雷盾一次。盾在时本体免伤。火、冰、水、草等量削盾，1 单位风或岩削去 0.5 单位雷盾。破盾后再集火。',
      cryoGunner:'走完一格开启冰盾一次。盾在时本体免伤。1 单位火削去 2 单位冰盾，水、雷等量消耗，1 单位风或岩削去 0.5 单位冰盾。'
    }
    const source=e.summonedBy?'仅由'+enemies[e.summonedBy].name+'召唤':first?'首次出现 · '+first.code:'尚未出场'
    const shield=e.ward?{元素护盾:elements[e.ward.element].name+'盾 '+e.ward.amount+' 单位'}:{物理护盾:e.armor}
    const attack=e.rifle?{每枪伤害:e.rifle.damage}:{接触秒伤:e.dps}
    return {name:e.name,art:e.sprite,enemy:true,source,text:details[key],
      stats:{本体生命:e.hp,...shield,...attack,倒下条件:'生命 < '+e.critical,
        基础步速:e.secondsPerCell.join('～')+' 秒/格',移速倍率:e.rage?e.pace+' → '+e.rage:(e.pace??1)+' 倍'}}
  }
  const source=Rules.unlockCondition(key)
  const h=heroes[key]||Rules.guardians[key]
  const stats=key==='diluc'?{守护次数:'每路一次',范围:'整行',部署:'不占格',对空:'可以'}
    : key==='clorinde'?{守护次数:'无限次',每路冷却:h.cooldown+' 秒',范围:'前方 '+h.range+' 格',对空:'可以'}
    : key==='cyno'?{守护次数:'每路 '+h.uses+' 次',冷却:h.cooldown+' 秒',对空:'可以'}
    : key==='sara'?{守护次数:'每路 '+h.uses+' 次',对空:'可以',部署:'不占格'}
    : key==='xiao'?{守护次数:'每路 '+h.uses+' 次',冷却:h.cooldown+' 秒',击退:h.push+' 格',对空:'可以'}
    : {部署:h.price+' 原石',生命:h.hp,冷却:h.cooldown+' 秒'}
  if(h.damage){
    stats[h.interval?'每段伤害':h.uses?'每次伤害':'伤害']=h.bloomDamage?h.damage+' + 绽放 '+h.bloomDamage:h.skillDamage?h.damage+' / 蓄力 '+h.skillDamage:h.count?h.damage+' × '+h.count:h.damage
    stats[h.rest&&h.skillDamage?'蓄力元素':'元素']=!h.element?'物理 · 无附着':elements[h.element].name+' · '+h.amount+' 单位'+(h.icd?'（每 '+h.icd+' 击）':'')
    if(h.period)stats[h.type==='crane'?'首鹤 / 间隔':'首击 / 间隔']=h.first+' / '+h.period+' 秒'
  }
  if(key==='chasca')Object.assign(stats,{伤害:'每发至少 '+h.damage,元素:'染色 / 风 · 奇数弹附 1'})
  if(key==='mualani')stats.伤害=h.damage+' 起，按人数均分'
  if(key==='mavuika'){
    delete stats['首击 / 间隔']
    Object.assign(stats,{伤害:'天火 '+h.damage+' / 碰撞 '+h.bikeDamage,元素:'火 · 终结技可对空','天火 / 驰轮车':h.period+' 秒/次 · '+h.turn+' 秒/圈'})
  }
  if(key==='nahida'){
    Object.assign(stats,{摩耶之殿:'全场 '+h.shrineDuration+' 秒 · 反应 +'+Math.round(h.shrineBonus*100)+'%',标记暴击:Math.round(h.critRate*100)+'% 暴率 / '+Math.round(h.critDamage*100)+'% 暴伤'})
  }
  if(key==='venti'){
    Object.assign(stats,{'普攻 / 强化':h.damage+' × 3 / '+h.empoweredDamage+' 贯穿',终结技:h.ultDamage+' × '+h.ultPulses+'（2×2 椭圆）',元素:'风 · 可对空'})
  }
  const descriptions={
    ningguang:()=> '登场 '+h.first+' 秒后首次产出，之后每 '+h.period+' 秒产出一次。在璃月放在最左两列，后续生产速度提高 '+Math.round((h.rearRate-1)*100)+'%，间隔缩短至 '+Number((h.period/h.rearRate).toFixed(2))+' 秒。',
    xingqiu:()=> '驭使水帘剑直线攻击前方同路的首名敌人，第 1、4、7…次攻击附着 '+h.amount+' 单位水。可配合冰、雷、火触发冻结、感电和蒸发。',
    ganyu:()=> '每次攻击先休息 '+Number((h.period-h.windup).toFixed(1))+' 秒、再蓄力 '+h.windup+' 秒射出霜华箭。命中同路首名敌人立即造成 '+h.damage+' 点冰伤，'+h.bloomDelay+' 秒后升空绽放，再对命中点 1.5×1 区域（同路前后各 '+h.splash+' 格）造成 '+h.bloomDamage+' 点范围冰伤。',
    baizhu:()=> '每 '+h.period+' 秒治疗一次。优先回复同路生命比例最低者（比例相同选最前排）；本行生命全满时，改为为本行最前排添加 '+h.barrier+' 点普通护盾（上限 '+h.barrierCap+' 点）；若生命与前排护盾均满则不触发治疗。',
    keqing:()=> '普攻只斩击本路及上下相邻路前方 '+h.range+' 格内最近的一名敌人。每第 '+h.every+' 击对范围内所有敌人追加 '+h.bonus+' 点雷伤，不附雷、不触发反应。',
    hutao:()=> '挥动护魔长枪向前冲刺并返回原位，攻击同路前方 '+h.range+' 格内所有敌人，造成基础 '+h.damage+' 点火伤并附着 '+h.amount+' 单位火。胡桃每损失 '+Math.round(h.lossStep*100)+'% 最大生命增加 '+h.lossDamage+' 点基础伤害；每次攻击前扣除自身 '+Math.round(h.selfLoss*100)+'% 当前生命。生命值首次降至 '+Math.round(h.burstThreshold*100)+'% 及以下时，释放一次「安神秘法」，挥动炽热魂灵对攻击范围内造成基础 '+h.burstDamage+' 点（同样享受低血增伤）、'+h.burstAmount+' 单位火元素伤害，并回复自身 '+Math.round(h.burstHeal*100)+'% 最大生命。',
    xianyun:()=> '首个鹤形机关在 '+h.first+' 秒后就绪，后续每 '+h.period+' 秒生成 1 个，最多 '+h.capacity+' 个。本行及上下相邻行遇敌时以 '+h.releaseGap+' 秒间隔依次发射，优先攻击不同目标。仅首个机关附风。同轮冲击波对每个目标首次造成 '+h.damage+' 点风伤，后续每次 '+h.damage/2+' 点，随后化为鹤形仙气消散。',
    ember:()=>`蓄力 ${h.windup} 秒射出火箭，命中前方同路的首名敌人。箭速每秒 ${h.speed} 格。`,
    gold:()=>`首次生产需要 ${h.first} 秒，再过 ${h.second} 秒生产第二次，此后每 ${h.period} 秒生产一次。在蒙德每次独立判定双倍产出。`,
    frost:()=>`挥剑攻击同路前方 ${h.range} 格内的所有敌人。对附着火元素的目标可触发融化。`,
    lisa:()=>`紫电攻击同路前方最近的敌人，第 1、4、7…次攻击附着 ${h.amount} 单位雷；并随机跳向其周围一格内的一名其他敌人，造成 ${h.damage} 点雷伤，跳跃攻击不附着元素，也不触发反应。`,
    klee:()=>`可部署在敌人脚下。开战或部署后，${h.first} 秒后引爆，攻击以自身为中心 3×3 格内的所有敌人，随后退场。`,
    jean:()=>`攻击同路前方 ${h.range} 格内的所有敌人。普攻造成 ${h.damage} 点无元素伤害，不击退。自部署或上次攻击起满 ${h.rest} 秒，下一击变为风压剑：先将范围内所有敌人吸引至身前，同时从剑柄向剑尖汇聚风能量，${h.pullDuration} 秒后向上挑飞击退 ${h.push} 格并造成 ${h.skillDamage} 点风伤、附带 ${h.amount} 单位风。`,
    venti:()=>`每 ${h.period} 秒射出可对空的旋风，以目标身后 ${h.behind} 格为中心，将周围 3 行 × ${h.width} 列内的敌人聚拢 ${h.duration} 秒，每 ${h.interval} 秒造成 ${h.damage} 点风伤（共 ${h.pulses} 段），仅首段附带元素量。场上最多 ${h.limit} 名。`,
    noelle:()=>`部署时获得普通护盾，优先吸收伤害。每 ${h.period} 秒将护盾恢复到 ${h.shield} 点，不叠加。只防守，不攻击。`,
    diluc:()=> '敌人抵达左边界时，迪卢克斩出火凤凰。从身后 1 格起攻击该路所有敌人，随后退场。幸存者再前进 1 格才会突破。',
    xiao:()=> `魈不占格。敌人抵线时跃起下落，攻击同路身后 1 格至前方 ${h.range} 格内的敌人，击退 ${h.push} 格后返回原位。冷却结束且有敌人抵线才再次出手，第 ${h.uses} 次后退场。`
  }
  if(key==='bennett')Object.assign(stats,{直伤增益:'+20%',持续:'12 秒',释放间隔:'20 秒',治疗:'50 × 3'})
  if(key==='kazuha')Object.assign(stats,{伤害:'40 + 40',元素:'风 2 / 染色 0',范围:'3×3 · 可对空'})
  if(h.heal)Object.assign(stats,{治疗:h.heal,...(h.barrier?{普通护盾:h.barrier+' / 上限 '+h.barrierCap}:{}),...(h.period?{治疗间隔:h.period+' 秒'}:{})})
  if(h.shield)Object.assign(stats,{普通护盾:h.shield,刷新间隔:key==='candace'?'不刷新':h.period+' 秒'})
  if(h.jade)Object.assign(stats,{玉璋护盾:h.jade,...(h.jadePeriod?{护盾刷新:h.jadePeriod+' 秒'}:{})})
  if(h.yield)Object.assign(stats,{每次产出:(h.payouts?.join(' / ')??h.yield)+' 原石'})
  if(h.doubleChance)stats.双倍概率=h.doubleChance*100+'%（仅蒙德）'
  if(h.rearRate)stats.后排间隔=Number((h.period/h.rearRate).toFixed(2))+' 秒（仅璃月）'
  if(h.tags?.length)stats.标签=h.tags.join(' / ')
  return {name:h.name,art:key,source,stats,text:h.description||descriptions[key]?.()||'',compact:!!h.description,color:h.color||'#ff986d'}
}

function showCodex(container,rules){
  const unlocked=Rules.chapters.flatMap(c=>c.unlocks)
  const groups=Rules.factions.map(({name,region})=>[name,unlocked.filter(id=>Rules.unitRegion(id)===region)]).filter(([,list])=>list.length)
  const ids=Object.keys(enemies)
  groups.push(['常见敌人',ids.filter(id=>!enemies[id].island&&!enemies[id].sumeru&&!enemies[id].fontaine&&!enemies[id].natlan)],
    ['稻妻地面',ids.filter(id=>enemies[id].island&&!enemies[id].air)],
    ['飘浮灵',ids.filter(id=>enemies[id].island&&enemies[id].air)],
    ...['蕈兽','镀金旅团','圣骸兽'].map(name=>[name,ids.filter(id=>enemies[id].family===name)]),
    ['枫丹生灵',ids.filter(id=>enemies[id].fontaine&&!enemies[id].mechanical)],
    ['枫丹机关',ids.filter(id=>enemies[id].mechanical)],
    ...['大灵显化身','部族勇士','纳塔龙类','深渊魔物'].map(name=>[name,ids.filter(id=>enemies[id].family===name)]))
  container.innerHTML='<div class="tabs"></div><div class="pages"><div class="entries"></div><article></article></div>'
  const tabs=container.querySelector('.tabs'),list=container.querySelector('.entries'),detail=container.querySelector('article')
  function drawPortrait(canvas,item){
    const draw=()=>{
      const c=canvas.getContext('2d')
      if(islandArt[item.art])islandPose(c,item.art,false,canvas.width/2,canvas.height-6,canvas.height-12,canvas.width-8,true)
      else if(fatuiFrames[item.art])fatuiPose(c,item.art,0,canvas.width/2,canvas.height/2,canvas.height-8,true)
      else sprite(c,item.art,canvas.width/2,canvas.height-4,canvas.height-8,item.enemy)
    }
    if(preloadImages.every(sheet=>sheet.complete))draw()
    else window.addEventListener('load',draw,{once:true})
  }
  function select(item,button){
    list.querySelector('.current')?.classList.remove('current')
    button.classList.add('current')
    detail.classList.toggle('islandEntry',!!item.compact)
    detail.style.setProperty('--accent',item.color||'#f4cf88')
    detail.innerHTML=`<div class="profile"><canvas width="350" height="350"></canvas><div><strong>${item.name}</strong><div>${item.source}</div></div></div>
      <dl>${Object.entries(item.stats).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${item.text}</p>`
    drawPortrait(detail.querySelector('canvas'),item)
  }
  const pages=container.querySelector('.pages'),manual=document.createElement('div')
  manual.className='manual'
  container.append(manual)
  function addTab(title,show){
    const tab=document.createElement('button')
    tab.textContent=title
    tabs.append(tab)
    tab.onclick=()=>{
      tabs.querySelector('.current')?.classList.remove('current')
      tab.classList.add('current')
      show()
    }
  }
  for(const [title,keys] of groups){
    addTab(title,()=>{
      pages.hidden=false
      manual.hidden=true
      list.replaceChildren()
      for(const key of keys){
        const item=codexEntry(key),b=document.createElement('button')
        const name=enemies[key]?.natlan?item.name.split('·')[enemies[key].immuneElement?0:1]||item.name:item.name
        b.title=item.name
        b.innerHTML=`<canvas width="174" height="174"></canvas>${name}`
        b.onclick=()=>select(item,b)
        list.append(b)
        drawPortrait(b.firstChild,item)
      }
      list.firstChild.click()
    })
  }
  for(const [title,html] of Object.entries(rules)){
    addTab(title,()=>{
      pages.hidden=true
      manual.hidden=false
      manual.innerHTML=html
      manual.scrollTop=0
    })
  }
  tabs.firstChild.click()
}
