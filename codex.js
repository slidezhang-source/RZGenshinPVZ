'use strict'
function codexEntry(key){
  const enemy=enemies[key]
  if(enemy){
    const e=enemy
    const first=Rules.levels.find(l=>l.waves.some(w=>w.some(spawn=>spawn[2]===key)))
    const details={
      scout:'沿当前路线前进，接触角色时停下攻击。可用安柏在后排持续射击。',
      guard:'棍棒护甲优先吸收伤害。护甲耗尽后变为普通丘丘人，移速不变。',
      rock:'岩盾能抵挡大量伤害。先用冰和雷触发超导，再集中火力破盾。',
      brute:'举盾缓慢推进，破盾后立即狂暴。提前在后排布置火力，留出拦截距离。'
    }
    return {name:e.name,art:e.sprite,enemy:true,source:first?'首次出现 · '+first.code:'尚未出场',text:details[key],
      stats:{本体生命:e.hp,护甲:e.armor,每秒伤害:e.dps,倒下条件:'生命 < '+e.critical,
        基础步速:e.secondsPerCell.join('～')+' 秒/格',移速倍率:e.rage?e.pace+' → '+e.rage:'1 倍'}}
  }
  const reward=Rules.levels.find(l=>l.reward===key)
  const source=Rules.reserves.includes(key)?'璃月 · 全关卡可用':reward?'通关 '+reward.code+' 解锁':'初始角色'
  const h=heroes[key]||Rules.phoenix
  const stats=key==='diluc'?{守护次数:'每路一次',范围:'整行',部署:'不占格'}:
    {部署:h.price+' 原石',生命:h.hp,冷却:h.cooldown+' 秒'}
  if(h.damage){
    stats[h.interval?'每段伤害':'伤害']=h.damage
    stats.元素=elements[h.element].name+' · '+h.amount+' 单位'
    if(h.period)stats.攻击间隔=h.period+' 秒'
  }
  const descriptions={
    xingqiu:()=> '驭使水帘剑直线攻击前方同路的首名敌人。可配合冰、雷、火触发冻结、感电和蒸发。',
    ganyu:()=> '蓄力 '+h.windup+' 秒射出霜华箭，命中同路首名敌人后绽放，攻击目标及周围一格内的所有敌人，包含斜角。',
    zhongli:()=> '天星先击破前方三列、相邻三路内的岩盾，再造成岩伤并石化 '+h.stone+' 秒。各路最前排获得 '+h.jade+' 玉璋护盾，随后退场。普通护盾优先抵伤。',
    baizhu:()=> '优先照顾同路生命比例最低的角色，比例相同时选择最前排。满血也能累加普通护盾，可与玉璋护盾共存。',
    keqing:()=> '斩击本路及上下相邻路前方一格内的所有敌人。每第 '+h.every+' 次攻击额外造成 '+h.bonus+' 点范围雷伤，不附雷、不触发反应。',
    ember:()=>`蓄力 ${h.windup} 秒射出火箭，命中前方同路的首名敌人。箭速每秒 ${h.speed} 格。`,
    gold:()=>`首次生产需要 ${h.first} 秒，再过 ${h.second} 秒生产第二次，此后每 ${h.period} 秒生产一次。每次独立判定双倍产出。`,
    frost:()=>`挥剑攻击同路前方 ${h.range} 格内的所有敌人。对附着火元素的目标可触发融化。`,
    lisa:()=>`紫电攻击同路前方最近的敌人，随机跳向其周围一格内的一名其他敌人，造成 ${h.damage} 点雷伤，跳跃攻击不附着元素，也不触发反应。`,
    klee:()=>`放下蹦蹦炸弹，${h.first} 秒后引爆，攻击以自身为中心 3×3 格内的所有敌人，随后退场。`,
    jean:()=>`风压剑攻击同路前方 ${h.range} 格内的所有敌人。距部署或上次攻击超过 ${h.rest} 秒时，额外击退 ${h.push} 格。`,
    venti:()=>`直线射出旋风，将命中点周围 3×3 格内的敌人聚拢 ${h.duration} 秒，每 ${h.interval} 秒造成一次伤害，仅首段附带元素量。场上最多 ${h.limit} 名。`,
    noelle:()=>`部署时获得护盾，优先吸收伤害。每 ${h.period} 秒将护盾恢复到 ${h.shield} 点，不叠加。只防守，不攻击。`,
    diluc:()=> '自动守在每路最左侧。敌人抵达时，挥动大剑斩出火凤凰，攻击该路所有敌人，随后退场。'
  }
  if(h.heal)Object.assign(stats,{治疗:h.heal,普通护盾:h.barrier,治疗间隔:h.period+" 秒"})
  if(h.shield)Object.assign(stats,{护盾:h.shield,刷新间隔:h.period+' 秒'})
  if(h.yield)Object.assign(stats,{每次产出:h.yield+' 原石',双倍概率:h.doubleChance*100+'%'})
  return {name:h.name||'迪卢克',art:key,source,stats,text:descriptions[key]?.()||'',color:h.color||'#ff986d'}
}

function showCodex(container){
  const groups=[['蒙德',[...Object.keys(heroes).filter(k=>!Rules.reserves.includes(k)),'diluc']],['璃月',Rules.reserves],['怪物',Object.keys(enemies)]]
  container.innerHTML='<div class="tabs"></div><div class="pages"><div class="entries"></div><article></article></div>'
  const tabs=container.querySelector('.tabs'),list=container.querySelector('.entries'),detail=container.querySelector('article')
  function drawPortrait(canvas,item){
    const draw=()=>sprite(canvas.getContext('2d'),item.art,canvas.width/2,canvas.height-4,canvas.height-8,item.enemy)
    if([atlas,extraAtlas,guardianAtlas,liyueAtlas].every(sheet=>sheet.complete))draw()
    else window.addEventListener('load',draw,{once:true})
  }
  function select(item,button){
    list.querySelector('.current')?.classList.remove('current')
    button.classList.add('current')
    detail.style.setProperty('--accent',item.color||'#f4cf88')
    detail.innerHTML=`<div class="profile"><canvas width="350" height="350"></canvas><div><strong>${item.name}</strong><div>${item.source}</div></div></div>
      <dl>${Object.entries(item.stats).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${item.text}</p>`
    drawPortrait(detail.querySelector('canvas'),item)
  }
  for(const [title,keys] of groups){
    const tab=document.createElement('button')
    tab.textContent=title+' · '+keys.length
    tabs.append(tab)
    tab.onclick=()=>{
      tabs.querySelector('.current')?.classList.remove('current')
      tab.classList.add('current')
      list.replaceChildren()
      for(const key of keys){
        const item=codexEntry(key),b=document.createElement('button')
        b.innerHTML=`<canvas width="174" height="174"></canvas>${item.name}`
        b.onclick=()=>select(item,b)
        list.append(b)
        drawPortrait(b.firstChild,item)
      }
      list.firstChild.click()
    }
  }
  tabs.firstChild.click()
}
