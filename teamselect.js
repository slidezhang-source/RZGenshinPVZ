// Shared team-selection helpers: 5x5 tactical range schematics, synergy readout, and FLIP flight.
(function(root){
  const node=typeof module!=='undefined'
  const {heroes,guardians,elements,factions,unitRegion}=node?require('./rules.js'):root.Rules
  const {canHitAir}=node?require('./islandbattle.js'):root.IslandBattle

  const FALLBACK_DESC={
    ember:['烈焰箭','每 2.0 秒蓄力射出火箭，命中本行首个敌人造成 20 点火伤并附火 1，可对空。'],
    gold:['阳华产石','第 6、12 秒及此后每 24 秒产出 25 原石；蒙德关卡有 25% 概率双倍产出。'],
    frost:['凛霜剑舞','每 4.5 秒挥斩本行前方 2 格全部地面敌人，造成 40 点冰伤并附冰 1。'],
    lisa:['苍雷引','每 2.0 秒雷击最近敌人造成 20 雷伤，每 3 击附雷 0.5，并传导 1 名邻近敌人。'],
    klee:['蹦蹦炸弹','部署 0.8 秒后在 3×3 范围（1.5×1.5 椭圆特效）造成 900 点火伤并附火 2，随后退场。'],
    jean:['风压剑','每 4.5 秒挥斩前方 2 格。蓄满 7.5 秒先吸引范围内敌人至身前，再向上击飞击退 1.75 格并造成 80 风伤。'],
    venti:['高天之歌','3 箭连射 + 1 支贯穿强化箭；离场、牺牲或原地再部署释放椭圆飓风聚怪挂风。'],
    noelle:['护心铠','1200 生命前排盾位，入场自带 1200 普通护盾，每 30 秒重新刷新护盾。'],
    ningguang:['天权产石','首次 6 秒、每 24 秒产 25 原石；璃月最左两列后续产石速度提高 75%。'],
    xingqiu:['古华剑雨','每秒射出水剑造成 10 点水伤，第 1、4、7… 击附水 0.5，可对空。'],
    ganyu:['霜华箭','歇 3 秒蓄力 1.5 秒射出冰箭，命中造成 20 冰伤，升空绽放再对前后 0.75 格造成 50 范围冰伤，可对空。'],
    baizhu:['灵脉疗愈','每 4 秒优先治疗受伤友军 50 点；满血时为前排叠加 50 点护盾（上限 150）。'],
    keqing:['星斗归位','每 2 秒斩击前方 2 格最近敌人 20 雷伤；第 4 击追加三路连斩 60 雷伤。'],
    hutao:['蝶引来生 · 安神秘法','每 4.5 秒扣 8% 当前生命横扫前方 2 格（每损 2% 生命 +1 伤害）；首达 30% 血释放安神秘法造成 2 单位火伤并回血 30%。'],
    xianyun:['机关巧鹤','每 2.2 秒蓄 1 枚鹤形机关（最多 3 枚），遇敌间隔 0.2 秒依次发射，每鹤 20 风伤。'],
    diluc:['黎明火凤','守护 · 敌人抵线时沿整行飞出火凤，造成 900 火伤并附火 1，每路 1 次。'],
    xiao:['靖妖傩舞','守护 · 敌人抵线时对身后 1 至前方 3 格造成 400 风伤并击退 3 格，每路 3 次。']
  }

  const REACTIONS=[
    {name:'蒸发',pair:['water','fire'],color:'#ffd89e'},
    {name:'融化',pair:['ice','fire'],color:'#ffbfa0'},
    {name:'冻结',pair:['water','ice'],color:'#a6f5ff'},
    {name:'超载',pair:['fire','electro'],color:'#ff9589'},
    {name:'超导',pair:['ice','electro'],color:'#c4cbff'},
    {name:'感电',pair:['water','electro'],color:'#ddbbff'},
    {name:'扩散',any:'wind',with:['fire','water','electro','ice'],color:'#8cffdb'},
    {name:'绽放',pair:['water','grass'],color:'#b2f98a'},
    {name:'激化',pair:['grass','electro'],color:'#d7ff7f'},
    {name:'燃烧',pair:['grass','fire'],color:'#ff9b55'},
    {name:'结晶',any:'geo',with:['fire','water','electro','ice'],color:'#ffd77a'}
  ]

  function isOnce(id){
    const h=heroes[id]
    return !!h&&(!!h.once||h.type==='bomb')
  }

  // 5×5 mini-board: pad=4px, cell=12px, gap=2px -> step=14px, cell (r,c) center = (10+c*14, 10+r*14)
  function ellipseBox(cxCol,cyRow,rxCells,ryCells){
    const cx=10+cxCol*14,cy=10+cyRow*14
    return {left:cx-rxCells*14,top:cy-ryCells*14,w:rxCells*28,h:ryCells*28}
  }

  function describeRange(id,h=heroes[id]||guardians[id],isG=!heroes[id]&&!!guardians[id]){
    if(!h)return {title:'范围示意',sub:'',self:[2,2],hit:()=>false}
    if(isG){
      if(id==='diluc')return {
        title:'本行全路火凤',sub:'抵线触发，贯穿本路全体敌人',
        self:[2,0],hit:(dr,dc)=>dr===0&&dc>=0
      }
      if(id==='sara')return {
        title:'三路身后 1 至前方 4 格',sub:'本路 750 雷伤，上下邻路 120 雷伤',
        self:[2,0],hit:dr=>dr===0,subHit:dr=>Math.abs(dr)===1
      }
      if(id==='xiao')return {
        title:'本行身后 1 至前方 3 格',sub:'400 风伤并击退 3 格（每路 3 次）',
        self:[2,1],hit:(dr,dc)=>dr===0&&dc>=-1&&dc<=3
      }
      if(id==='cyno')return {
        title:'本行身后 1 至前方 3 格',sub:'三爪各 160 雷伤（每路 2 次）',
        self:[2,1],hit:(dr,dc)=>dr===0&&dc>=-1&&dc<=3
      }
      if(id==='clorinde')return {
        title:'本行身后 1 至前方 3 格',sub:'两轮 3 枪 + 贯穿 3 格（无限次）',
        self:[2,1],hit:(dr,dc)=>dr===0&&dc>=-1&&dc<=3
      }
    }
    if(id==='arlecchino')return {
      title:'普攻前方 2 格 · 终结技 2×2 椭圆',sub:'离场以自身为中心，横纵半径各 2 格',
      self:[2,2],
      hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,
      subHit:(dr,dc)=>(dc/2)**2+(dr/2)**2<=1+1e-6,
      ellipse:ellipseBox(2,2,2,2)
    }
    if(id==='mavuika')return {
      title:'三路输出 · 终结技 2×2 椭圆',sub:'离场以自身为中心，横纵半径各 2 格',
      self:[2,2],
      hit:(dr,dc)=>Math.abs(dr)<=1&&dc>=0&&dc<=2,
      subHit:(dr,dc)=>(dc/2)**2+(dr/2)**2<=1+1e-6,
      ellipse:ellipseBox(2,2,2,2)
    }
    if(id==='bennett')return {
      title:'同路前后各一格',sub:'邻格直伤 +20%，自己和邻格每 4 秒恢复 50 生命',
      self:[2,2],hit:(dr,dc)=>dr===0&&Math.abs(dc)<=1
    }
    if(id==='escoffier')return {
      title:'本行远程 · 冰晶溅射',sub:'命中点前后 0.85 格，限同路地面敌人',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
    if(id==='kazuha')return {
      title:'3×3 风眼 · 两段范围伤害',sub:'可对空，有盾敌人不受牵引',
      self:[2,2],hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='alhaitham'||id==='klee')return {
      title:'3×3 范围 · 椭圆特效',sub:'实际 3×3 判定 / 1.5×1.5 椭圆绘制',
      self:[2,2],
      hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1,
      ellipse:ellipseBox(2,2,1.5,1.5)
    }
    if(id==='skirk')return {
      title:'普攻前方 2 格 · 终结技 4×3',sub:'裂隙斩击三路前 2 格 · 终结技后 1 前 2（2×1.5 椭圆）',
      self:[2,1],
      hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,
      subHit:(dr,dc)=>Math.abs(dr)<=1&&dc>=-1&&dc<=2,
      ellipse:ellipseBox(1.5,2,2,1.5)
    }
    if(id==='neuvillette')return {
      title:'衡平推裁 5×5 · 归来 3×3',sub:'5×5 高压水柱 / 再部署 3×3 爆发',
      self:[2,2],
      hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1,
      subHit:(dr,dc)=>Math.abs(dr)<=2&&Math.abs(dc)<=2
    }
    if(id==='nahida')return {
      title:'全场覆盖',sub:'普攻随机 3 敌 · 离场标记全场',
      self:[2,2],hit:()=>true
    }
    if(id==='raiden')return {
      title:'前方 2 格 · 无想一刀十字',sub:'离场横斩整行，满愿力再纵斩身前两列',
      self:[2,1],
      hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,
      subHit:(dr,dc)=>dr===0||(dc>=1&&dc<=2)
    }
    if(id==='keqing')return {
      title:'前方 2 格 · 四击三路连斩',sub:'每 4 击追加三路前方 2 格雷斩',
      self:[2,1],
      hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,
      subHit:(dr,dc)=>Math.abs(dr)<=1&&dc>=0&&dc<=2
    }
    if(id==='venti')return {
      title:'本行直击 · 终结技 2×2 椭圆',sub:'3 箭 + 贯穿强化箭 · 高天之歌牵引无盾敌人',
      self:[2,0],
      hit:(dr,dc)=>dr===0&&dc>0,
      subHit:(dr,dc)=>((dc-2)/2)**2+(dr/2)**2<=1+1e-6,
      ellipse:ellipseBox(2,2,2,2)
    }
    if(id==='baizhu')return {
      title:'本行友方治疗 / 护盾',sub:'优先回血，满血为同路前排加盾',
      self:[2,1],hit:dr=>dr===0
    }
    if(id==='thoma')return {
      title:'同路护盾 · 破盾喷火 2 格',sub:'同路前排套盾，破盾向其前方 2 格喷火',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,subHit:dr=>dr===0
    }
    if(id==='xianyun')return {
      title:'三路前方远程',sub:'覆盖本行及上下相邻路前方',
      self:[2,0],hit:(dr,dc)=>Math.abs(dr)<=1&&dc>0
    }
    if(id==='yae')return {
      title:'三路杀生樱',sub:'依次在本行及上下相邻路落雷',
      self:[2,1],hit:dr=>Math.abs(dr)<=1
    }
    if(id==='kokomi')return {
      title:'本行游鱼 · 三路化海月/治疗',sub:'主攻本行，化海月 3×3（1.5×1.5 椭圆示意）且三路治疗',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0,subHit:(dr,dc)=>Math.abs(dr)<=1&&dc>0,
      ellipse:ellipseBox(2.5,2,1.5,1.5)
    }
    if(id==='sigewinne')return {
      title:'本行水球 · 三路治疗',sub:'命中周围 3×3 弹射，并治疗三路友军',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0,subHit:(dr,dc)=>Math.abs(dr)<=1&&dc>0
    }
    if(id==='faruzan')return {
      title:'3×3 风四面体爆开 · 光环',sub:'周围 3×3 最多 3 名风系直伤 +10% · 箭矢 1.5s 后爆开并挂风弱 +15%',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>0,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='chevreuse')return {
      title:'本行远程 · 3×3 超载光环',sub:'触发超载时 3×3 火雷直伤 +30%',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>0,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='chasca')return {
      title:'本行连射 · 3×3 染色',sub:'读取周围 3×3 火水雷冰友方元素',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>0,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='dehya')return {
      title:'前方 1.5 格炎拳 · 3×3 光环',sub:'周围 3×3 常驻友军生命上限 +10%',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=2,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='nilou')return {
      title:'前方 1.5 格 · 3×3 丰穰域',sub:'第三拍及丰穰之核覆盖周围 3×3',
      self:[2,2],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=1,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='zhongli')return {
      title:'自身周围 3×3 天星',sub:'含斜角相邻格 · 赋盾覆盖各行前排',
      self:[2,2],hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='charlotte')return {
      title:'自身周围 3×3 冰伤/群疗',sub:'含斜角相邻格，随后退场',
      self:[2,2],hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='iansan')return {
      title:'自身周围 3×3 增伤',sub:'含斜角相邻格，直伤 +50%',
      self:[2,2],hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='furina')return {
      title:'自身周围 3×3 沙龙/狂欢',sub:'召唤物独立索敌，气氛与增益覆盖 3×3',
      self:[2,2],hit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='citlali')return {
      title:'三路最前排白曜盾',sub:'盾存期间每秒脉冲持盾者前后 2 格',
      self:[2,2],hit:dr=>Math.abs(dr)<=1
    }
    if(id==='xilonen')return {
      title:'前方 3 格 · 产石/增伤/治疗',sub:'随机产石、增伤前方 3 格或治疗本路',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>=1&&dc<=3
    }
    if(id==='kinich')return {
      title:'本行首敌 · 半径 1.5 格吐息',sub:'命中点半径 1.5 格内地面敌人',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
    if(id==='ororon')return {
      title:'本行首敌 · 3×3 弹射',sub:'命中后在落点 3×3 内最多弹射 4 次',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
    if(id==='tighnari')return {
      title:'本行远程 · 问号弧分裂细箭',sub:'命中后 4 支细箭先后画问号升空，展开后锁定 3×3',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
    if(id==='ganyu')return {
      title:'本行远程 · 溅射 0.75 格',sub:'霜华箭溅射命中点前后 0.75 格（1.5×1）',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
    if(id==='mualani')return {
      title:'本行冲浪推进',sub:'撞击前后 0.75 格同路敌人',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>=0
    }
    if(id==='ayaka')return {
      title:'本行雪暴推进',sub:'沿本路推进，命中定身 20 段冰伤',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>=0
    }
    if(id==='navia')return {
      title:'身前 1.5 格礼花反击',sub:'承伤每 600 点或牺牲时反击身前',
      self:[2,1],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=1
    }
    if(id==='candace')return {
      title:'前方 1 格 · 亡语 3×3 水浪',sub:'普攻前方 1 格，倒下时 3×3 强挂水',
      self:[2,2],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=1,subHit:(dr,dc)=>Math.abs(dr)<=1&&Math.abs(dc)<=1
    }
    if(id==='kachina')return {
      title:'自身格震击',sub:'同路前后各 0.5 格，破甲翻倍',
      self:[2,2],hit:()=>false
    }
    if(h.type==='mint'||h.type==='shield')return {
      title:h.type==='mint'?'自身格驻守产石':'自身格驻守护盾',
      sub:h.type==='mint'?'专注产出原石':'承伤并定期刷新护盾',
      self:[2,2],hit:()=>false
    }
    if(h.range&&Number.isFinite(h.range)){
      const n=Math.floor(h.range)
      return {
        title:'本行前方 '+h.range+' 格',sub:'同路近战范围攻击',
        self:[2,0],hit:(dr,dc)=>dr===0&&dc>=0&&dc<=n
      }
    }
    return {
      title:'本行前方远程',sub:'可拦截同路已入场敌人',
      self:[2,0],hit:(dr,dc)=>dr===0&&dc>0
    }
  }

  function computeSynergy(draft,guardChoice,pool,heroElement,hasPrimo){
    const elSet=new Set(draft.map(heroElement))
    if(guardChoice)elSet.add(heroElement(guardChoice))
    const activeReactions=REACTIONS.filter(r=>
      r.pair?r.pair.every(p=>elSet.has(p)):elSet.has(r.any)&&r.with.some(w=>elSet.has(w))
    )
    const primoCount=draft.filter(hasPrimo).length
    const airCount=draft.filter(id=>canHitAir(heroes[id])).length+(guardChoice?1:0)
    const avgCost=draft.length?Math.round(draft.reduce((s,id)=>s+heroes[id].price,0)/draft.length):0
    const warnPrimo=primoCount===0&&pool.some(hasPrimo)
    return {activeReactions,primoCount,airCount,avgCost,warnPrimo}
  }

  function traitIcons(id,isG,hasPrimo,hasFinisher,canAir,icons){
    return (isG?`<i class="spotTraitIcon guard" title="守护 · 不占出战位" aria-label="守护">${icons.shield}</i>`:'')+
      (hasPrimo(id)?`<i class="spotTraitIcon primo" title="产原石" aria-label="产原石">${icons.gem}</i>`:'')+
      (hasFinisher(id)?`<i class="spotTraitIcon fin" title="终结技" aria-label="终结技">${icons.finisher}</i>`:'')+
      (isOnce(id)?`<i class="spotTraitIcon once" title="一次性角色" aria-label="一次性角色">${icons.once}</i>`:'')+
      (canAir?`<i class="spotTraitIcon air" title="可攻击飞行敌人" aria-label="可攻击飞行敌人">${icons.air}</i>`:'')
  }

  function renderSpotlight(el,id,{heroElement,hasPrimo,hasFinisher,portrait,icons}){
    if(!el)return
    const h=heroes[id]||guardians[id]
    if(!h){el.innerHTML='';return}
    const isG=!heroes[id]&&!!guardians[id]
    const elem=heroElement(id)
    const faction=factions.find(f=>f.region===unitRegion(id))?.name||'其他'
    el.dataset.element=elem
    const fb=FALLBACK_DESC[id]
    const skillName=h.skillName||h.title||(fb?fb[0]:'专属招式')
    const desc=h.description||(fb?fb[1]:'提供稳定的元素与防线支持。')
    const tip=h.tip||''
    const canAir=isG||canHitAir(h)
    const rangeInfo=describeRange(id,h,isG)
    const [sr,sc]=rangeInfo.self
    let cells=''
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      const dr=r-sr,dc=c-sc
      const isSelf=dr===0&&dc===0
      const isHit=rangeInfo.hit(dr,dc)
      const isSub=!isHit&&rangeInfo.subHit?rangeInfo.subHit(dr,dc):false
      cells+=`<i class="miniCell${isHit?' hit':isSub?' sub':''}${isSelf?' self':''}"></i>`
    }
    const ellipseHtml=rangeInfo.ellipse
      ?`<span class="miniEllipse" style="left:${rangeInfo.ellipse.left}px;top:${rangeInfo.ellipse.top}px;width:${rangeInfo.ellipse.w}px;height:${rangeInfo.ellipse.h}px"></span>`
      :''
    el.innerHTML=
      `<div class="spotHead"><div class="spotArt"><canvas width="270" height="200"></canvas></div>`+
      `<div class="spotInfo"><div class="spotTitle"><strong>${h.name}</strong><span>${elements[elem]?.name||'元素'} · ${faction}</span></div>`+
      `<div class="spotStats">`+
      `<div class="spotStat"><small>${isG?'次数':'原石'}</small><b>${isG?(Number.isFinite(h.uses)?'×'+h.uses:'∞'):h.price}</b></div>`+
      `<div class="spotStat"><small>冷却</small><b>${h.cooldown??'-'}s</b></div>`+
      `<div class="spotStat"><small>${isG?'对空':'生命'}</small><b>${isG?'是':h.hp}</b></div>`+
      `</div></div></div>`+
      `<div class="spotSkill"><h4><span>${skillName}</span><span class="spotTraitRow">${traitIcons(id,isG,hasPrimo,hasFinisher,canAir,icons)}</span></h4>`+
      `<p>${desc}</p>${tip?`<div class="spotTip">${tip}</div>`:''}</div>`+
      `<div class="rangeBlock"><div class="rangeText"><b>${rangeInfo.title}</b><span>${rangeInfo.sub}</span></div>`+
      `<div class="miniBoard" aria-label="范围示意图">${cells}${ellipseHtml}</div></div>`
    portrait(el.querySelector('canvas'),id)
  }

  function renderSynergy(el,{draft,guardChoice,size,pool},{heroElement,hasPrimo,onPrimoClick}){
    if(!el)return
    const s=computeSynergy(draft,guardChoice,pool,heroElement,hasPrimo)
    const gName=guardChoice&&guardians[guardChoice]?guardians[guardChoice].name:'无'
    el.innerHTML=
      `<div class="synHead"><h4>阵容协同</h4><span>${draft.length} / ${size} 就绪</span></div>`+
      `<div class="synStats">`+
      `<div class="synStat${s.warnPrimo?' warn':''}" data-syn-primo title="${s.warnPrimo?'点击高亮产原石角色':''}"><small>产石</small><b>${s.primoCount?s.primoCount+' 名':'缺少'}</b></div>`+
      `<div class="synStat"><small>对空</small><b>${s.airCount} 名</b></div>`+
      `<div class="synStat"><small>均价</small><b>${s.avgCost||'-'}</b></div>`+
      `<div class="synStat"><small>守护</small><b>${gName}</b></div>`+
      `</div><div class="reactList">`+
      (s.activeReactions.length
        ?s.activeReactions.map(r=>`<span class="reactChip" style="color:${r.color}"><i></i>${r.name}</span>`).join('')
        :'<span class="reactEmpty">选择不同元素角色即可点亮可触发反应</span>')+
      `</div>`
    const ps=el.querySelector('[data-syn-primo]')
    if(ps&&s.warnPrimo&&onPrimoClick)ps.onclick=onPrimoClick
  }

  function flyToSlot(fromEl,targetEl,id,elKey,portrait,onDone){
    if(!fromEl||!targetEl||!fromEl.animate||!root.document){onDone();return}
    const fr=fromEl.getBoundingClientRect()
    const tr=targetEl.getBoundingClientRect()
    if(!fr.width||!tr.width){onDone();return}
    const clone=document.createElement('div')
    clone.className='flyingCard'
    clone.dataset.element=elKey
    clone.style.left=fr.left+'px'
    clone.style.top=fr.top+'px'
    clone.style.width=fr.width+'px'
    clone.style.height=fr.height+'px'
    const c=document.createElement('canvas')
    c.width=270;c.height=200
    portrait(c,id)
    clone.append(c)
    document.body.append(clone)
    const dx=tr.left+tr.width/2-(fr.left+fr.width/2)
    const dy=tr.top+tr.height/2-(fr.top+fr.height/2)
    const sx=tr.width/fr.width,sy=tr.height/fr.height
    const anim=clone.animate([
      {transform:'translate(0px,0px) scale(1,1)',opacity:1},
      {transform:`translate(${dx*.52}px,${dy*.42-34}px) scale(${1+(sx-1)*.45},${1+(sy-1)*.45})`,opacity:.96,offset:.48},
      {transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,opacity:.95}
    ],{duration:280,easing:'cubic-bezier(.22,.9,.32,1)'})
    let done=false
    const finish=()=>{if(done)return;done=true;clone.remove();onDone()}
    anim.onfinish=finish
    anim.oncancel=finish
    setTimeout(finish,340)
  }

  const api={FALLBACK_DESC,REACTIONS,isOnce,ellipseBox,describeRange,computeSynergy,renderSpotlight,renderSynergy,flyToSlot}
  if(node)module.exports=api
  else root.TeamSelect=api
})(globalThis)
