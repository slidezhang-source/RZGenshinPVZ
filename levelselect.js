// Direction A 「提瓦特旅途星图」 — Full-stage astral constellation level select UI.
(function(root){
  'use strict'
  const NATIONS={
    mond:{accent:'#5ee6c4',dark:'#103a38',quote:'风起之处，星途初启'},
    liyue:{accent:'#f3be5e',dark:'#442e18',quote:'岩岳千重，契约长存'},
    inazuma:{accent:'#be8aff',dark:'#2d1a4b',quote:'雷鸣彼岸，永恒一瞬'},
    sumeru:{accent:'#8bd858',dark:'#1c3c22',desertAccent:'#efb45b',desertDark:'#4c3116',quote:'雨林与赤沙，智慧双生'},
    fontaine:{accent:'#68bfff',dark:'#123054',quote:'众水之上，律令如镜'},
    natlan:{accent:'#ff924e',dark:'#4b211a',quote:'圣火灼原，曜石铭誓'}
  }

  // Wide layout: graceful sweeping constellation curve with zero bounding-box overlap on desktop & iPad.
  const WIDE_COORDS=[
    [7,67],[18.5,33],[30,69],[41.5,31],[53,66],
    [64.5,32],[76,69],[85.5,33],[93,67]
  ]
  // Sumeru wide layout: forest (4-1~4-4) left half, desert (4-5~4-9) right half with balanced spacing.
  const SUMERU_WIDE_COORDS=[
    [7,67],[18,32],[29.5,69],[40.5,33],[52,64],
    [63,31],[74,69],[84,33],[93,67]
  ]
  // Narrow (phone landscape) layout: 2-row 5+4 serpentine curve for large >= 44px touch targets.
  const NARROW_COORDS=[
    [11,30],[30.5,27],[50,32],[69.5,27],[89,30],
    [19,73],[39.6,76],[60.3,71],[81,74]
  ]

  let state=null
  let lastPointerType='mouse'

  function getCoords(region,isNarrow){
    if(isNarrow)return NARROW_COORDS
    return region==='sumeru'?SUMERU_WIDE_COORDS:WIDE_COORDS
  }

  function isNarrowMode(){
    return document.body.dataset.hud==='narrow'
  }

  function stripTags(html){
    return String(html||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim()
  }

  function firstStageForEnemy(enemyKey){
    return root.Rules.levels.find(l=>l.waves.some(w=>w.some(e=>e[2]===enemyKey)))
  }

  function stageEnemies(level){
    const {enemies,elements}=root.Rules
    const counts=new Map()
    for(const wave of level.waves){
      for(const spawn of wave){
        const k=spawn[2]
        counts.set(k,(counts.get(k)||0)+1)
      }
    }
    const items=[]
    for(const [key,count] of counts.entries()){
      const e=enemies[key]
      if(!e)continue
      const first=firstStageForEnemy(key)
      const debut=first?.code===level.code
      const air=!!e.air
      const immune=e.immuneElement||e.selfAura||null
      const ward=e.ward?.element||null
      const score=(debut?4:0)+(air?3:0)+(immune?3:0)+(ward?2:0)+((e.hp+(e.armor||0))/2000)
      items.push({
        key,
        name:e.name.replace(/^愚人众先遣队·/,'愚人众·').replace(/特化型机关$/,'特化型'),
        fullName:e.name,
        count,
        air,
        immune,
        immuneName:immune?elements[immune].name:null,
        ward,
        wardName:ward?elements[ward].name:null,
        debut,
        score
      })
    }
    items.sort((a,b)=>b.score-a.score||b.count-a.count)
    return items
  }

  function stageTactic(level){
    if(level.tip)return level.tip
    const {enemies}=root.Rules
    const kinds=[...new Set(level.waves.flat().map(e=>e[2]))]
    if(kinds.some(k=>k==='taintedSpout'||k==='taintedCrusher')){
      return '浊水幻灵永久自挂水且免疫水伤，元素反应不消耗其水附着，建议以火、雷、草、冰主攻。'
    }
    if(kinds.some(k=>k==='hammer'||k==='cryoGunner')){
      return '愚人众先遣队行进一格后将开启元素护盾（盾在免伤），建议编入对应克制元素快速破盾。'
    }
    if(kinds.some(k=>k==='cicinMage'||enemies[k]?.air)){
      return '本关包含空中威胁或召唤飞行单位，请配置弓箭、法器或可对空守护稳固防线。'
    }
    if(kinds.some(k=>k==='musketeer')){
      return '火枪手每走一格远程射击同路前排，建议部署护盾或高生命角色承伤并尽快清除。'
    }
    if(kinds.some(k=>k==='brute'||k==='rock')){
      return '重甲与岩盾敌人抗伤突出，可借助冰雷超导削盾，搭配高频元素反应集中击破。'
    }
    const debut=kinds.find(k=>firstStageForEnemy(k)?.code===level.code)
    if(debut&&state?.codexEntry){
      const entry=state.codexEntry(debut)
      const text=stripTags(entry?.text)
      if(text){
        const prefix=entry.name?entry.name+'：':''
        return prefix+(text.length>72?text.slice(0,71)+'…':text)
      }
    }
    return '本关共 '+level.waves.length+' 波敌潮，初始 '+level.budget+' 原石，合理搭配产石与元素反应角色稳步推进。'
  }

  function buildSegmentPath(a,b,idx,isNarrow){
    const x1=a[0]*10,y1=a[1]*7.2
    const x2=b[0]*10,y2=b[1]*7.2
    if(isNarrow&&idx===4){
      // Clean sweeping bridge along the middle corridor between top row and bottom row.
      const my=(y1+y2)/2
      return `M${x1},${y1} C${x1},${my+8} ${x2},${my-8} ${x2},${y2}`
    }
    const mx=(x1+x2)/2
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
  }

  function chapterLevels(chapter){
    const out=[]
    for(const [i,level] of root.Rules.levels.entries()){
      if(level.chapter===chapter)out.push({i,level})
    }
    return out
  }

  function chapterTargetIndex(chapter){
    const list=chapterLevels(chapter)
    const uncleared=list.find(x=>!state.cleared.has(x.level.code))
    return uncleared?uncleared.i:list[list.length-1].i
  }

  function bgKeyForLevel(level){
    if(level.region==='sumeru')return level.scene==='desert'?'desert':'forest'
    return level.region
  }

  function nationColors(level){
    const meta=NATIONS[level.region]||NATIONS.mond
    if(level.region==='sumeru'&&level.scene==='desert'){
      return {accent:meta.desertAccent,dark:meta.desertDark,quote:meta.quote}
    }
    return {accent:meta.accent,dark:meta.dark,quote:meta.quote}
  }

  function renderPaths(){
    if(!state?.shell)return
    const svg=state.shell.querySelector('.lsPathSvg')
    if(!svg)return
    const isNarrow=isNarrowMode()
    const list=chapterLevels(state.chapter)
    const map=root.Rules.chapters[state.chapter]
    const coords=getCoords(map.region,isNarrow)
    const targetIdx=chapterTargetIndex(state.chapter)

    const nodes=state.shell.querySelectorAll('.choice')
    nodes.forEach((btn,idx)=>{
      const [px,py]=coords[idx]
      btn.style.left=px+'%'
      btn.style.top=py+'%'
    })

    const defs=map.region==='sumeru'
      ?'<defs><linearGradient id="lsSumeruGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#8bd858"/><stop offset="46%" stop-color="#9ad86c"/><stop offset="56%" stop-color="#efb45b"/><stop offset="100%" stop-color="#f2b85e"/></linearGradient></defs>'
      :''

    let paths=''
    for(let idx=0;idx<list.length-1;idx++){
      const a=coords[idx],b=coords[idx+1]
      const d=buildSegmentPath(a,b,idx,isNarrow)
      const cA=state.cleared.has(list[idx].level.code)
      const cB=state.cleared.has(list[idx+1].level.code)
      const isNext=cA&&list[idx+1].i===targetIdx
      const cls=cA&&cB?'seg-cleared':isNext?'seg-next':'seg-dim'
      const glow=cls==='seg-cleared'?`<path class="lsSegGlow" d="${d}"/>`:''
      paths+=glow+`<path class="lsSeg ${cls}" d="${d}"/>`
    }
    svg.innerHTML=defs+paths
    state.shell.dataset.layout=isNarrow?'narrow':'wide'
  }

  function updateDrawer(){
    if(!state?.shell)return
    const i=state.previewIndex
    const level=root.Rules.levels[i]
    const {guardians,heroes}=root.Rules
    const colors=nationColors(level)
    state.shell.style.setProperty('--nation',colors.accent)
    state.shell.style.setProperty('--nation-dark',colors.dark)
    state.shell.dataset.region=level.region
    state.shell.dataset.scene=level.scene||''
    document.body.dataset.levelBg=bgKeyForLevel(level)

    const bg=state.shell.querySelector('.lsBg')
    if(bg)bg.style.backgroundImage=`url("${state.stageBackgroundUrl(level)}")`

    const orb=state.shell.querySelector('.lsHeroOrb')
    if(orb)orb.dataset.element=state.heroElement(level.unlock)
    const heroCanvas=state.shell.querySelector('#lsHeroCanvas')
    if(heroCanvas)state.portraitFull(heroCanvas,level.unlock)

    const isCleared=state.cleared.has(level.code)
    const isCurrentStage=i===state.levelIndex
    const statusText=isCurrentStage&&!state.inTitle?'当前战局':isCleared?'已通关':'待挑战'
    const statusCls=isCurrentStage&&!state.inTitle?'is-live':isCleared?'is-cleared':'is-open'
    const biomePill=level.scene?`<em class="lsBiomePill" data-biome="${level.scene}">${level.scene==='forest'?'翠林':'赤沙'}</em>`:''

    state.shell.querySelector('.lsStageTag').innerHTML=
      `<span class="lsCodePill">${level.code}</span><em class="lsStatusPill ${statusCls}">${statusText}</em>${biomePill}`
    state.shell.querySelector('.lsStageTitle').textContent=level.name

    const unlockParts=level.unlocks.map(id=>{
      const g=guardians[id]
      if(g){
        const uses=Number.isFinite(g.uses)?'×'+g.uses:'×∞'
        return `<span class="lsUnlockItem is-guard">${state.icons.shield}<b>${g.name}</b><small>守护 · 不占出战位 · ${uses}</small></span>`
      }
      const h=heroes[id]
      return `<span class="lsUnlockItem"><b>${h?h.name:id}</b></span>`
    }).join('<span class="lsUnlockSep">·</span>')
    state.shell.querySelector('.lsUnlockBadge').innerHTML=`<span class="lsUnlockLead">本关登场</span>${unlockParts}`

    const totalEnemies=level.waves.flat().length
    const guardBadge=level.guardians.length?'<small class="lsStatSub">+守护</small>':''
    state.shell.querySelector('.lsStats').innerHTML=
      `<div><small>起始原石</small><b>${state.icons.gem}${level.budget}</b></div>`+
      `<div><small>波次 · 敌数</small><b>${level.waves.length}波 · ${totalEnemies}敌</b></div>`+
      `<div><small>出战席位</small><b>${level.teamSize}位${guardBadge}</b></div>`

    const enemyList=stageEnemies(level)
    const isNarrow=isNarrowMode()
    const limit=isNarrow?14:8
    const shown=enemyList.slice(0,limit)
    const remain=enemyList.length-shown.length
    const chipsHtml=shown.map(item=>{
      const cls=['lsEnemyChip']
      if(item.air)cls.push('is-air')
      if(item.immune)cls.push('is-immune')
      if(item.debut)cls.push('is-debut')
      const airTag=item.air?state.icons.air:''
      const immuneTag=item.immune?`<i class="lsElDot" data-element="${item.immune}" title="${item.immuneName}免"></i>`:''
      const debutTag=item.debut?'<em class="lsNewDot">新</em>':''
      return `<span class="${cls.join(' ')}" title="${item.fullName} ×${item.count}">${airTag}${immuneTag}${item.name}${debutTag}</span>`
    }).join('')+(remain>0?`<span class="lsEnemyChip is-more">+${remain} 种</span>`:'')
    state.shell.querySelector('.lsEnemyChips').innerHTML=chipsHtml
    state.shell.querySelector('.lsEnemyCount').textContent=`共 ${enemyList.length} 种`

    state.shell.querySelector('.lsTactic').textContent=stageTactic(level)

    const switchAlert=state.shell.querySelector('.lsSwitchAlert')
    const showSwitch=state.inProgress&&i!==state.levelIndex
    switchAlert.hidden=!showSwitch

    const cta=state.shell.querySelector('.lsStartBtn')
    const ctaText=isCurrentStage&&!state.inTitle&&!['won','lost'].includes(state.stageState)
      ?'继续当前战局'
      :showSwitch?'重置并进入'
      :isCleared?'重温此关':'开始挑战'
    cta.querySelector('span').textContent=ctaText
    cta.querySelector('small').textContent=level.code

    state.shell.querySelectorAll('.choice').forEach(btn=>{
      const idx=Number(btn.dataset.index)
      btn.classList.toggle('is-selected',idx===i)
    })

    const activeBiome=state.shell.querySelector('.lsZoneLabels')
    if(activeBiome){
      activeBiome.dataset.active=level.scene||''
    }
  }

  function selectPreview(i){
    if(!state||i===state.previewIndex)return
    state.previewIndex=i
    updateDrawer()
  }

  function centerActiveTab(){
    if(!state?.shell||!isNarrowMode())return
    const tabsEl=state.shell.querySelector('.tabs')
    const cur=tabsEl?.querySelector('button.current')
    if(!tabsEl||!cur)return
    tabsEl.scrollLeft=Math.max(0,cur.offsetLeft-(tabsEl.clientWidth-cur.offsetWidth)/2)
  }

  function renderChapter(chapter){
    if(!state?.shell)return
    state.chapter=Math.max(0,Math.min(root.Rules.chapters.length-1,chapter))
    const map=root.Rules.chapters[state.chapter]
    const list=chapterLevels(state.chapter)
    const done=list.filter(x=>state.cleared.has(x.level.code)).length
    const targetIdx=chapterTargetIndex(state.chapter)

    const tabs=state.shell.querySelectorAll('.tabs button')
    tabs.forEach((t,idx)=>{
      t.classList.toggle('current',idx===state.chapter)
    })
    centerActiveTab()

    const meta=NATIONS[map.region]||NATIONS.mond
    const head=state.shell.querySelector('.lsChapterHead')
    head.innerHTML=
      `<div class="lsChapterTitle"><span>第${state.chapter+1}章</span><h3>${map.name}</h3><p class="lsChapterQuote">${meta.quote}</p></div>`+
      `<div class="lsChapterProg"><span>本篇进度 <b>${done} / ${list.length}</b></span><i><b style="width:${Math.round(done/list.length*100)}%"></b></i></div>`

    const zones=state.shell.querySelector('.lsZoneLabels')
    if(map.region==='sumeru'){
      zones.hidden=false
      zones.innerHTML='<span data-zone="forest">翠林境域 · 4-1 ~ 4-4</span><span data-zone="desert">赤沙境域 · 4-5 ~ 4-9</span>'
    }else{
      zones.hidden=true
      zones.innerHTML=''
    }

    const choices=state.shell.querySelector('.choices')
    choices.replaceChildren()
    choices.dataset.region=map.region

    list.forEach(({i,level},idx)=>{
      const isCleared=state.cleared.has(level.code)
      const isCurrent=i===state.levelIndex
      const isTarget=i===targetIdx
      const isBoss=idx===list.length-1
      const entry=document.createElement('button')
      entry.type='button'
      entry.className='choice'+(isCurrent?' current':'')+(isTarget?' is-target':'')+(isBoss?' is-boss':'')
      entry.dataset.cleared=String(isCleared)
      entry.dataset.index=String(i)
      entry.dataset.scene=level.scene||''
      entry.title=state.invaders(level).join(' · ')
      const status=isCleared?'已通关 · ':''
      const sceneLabel=level.scene?(level.scene==='forest'?'雨林 · ':'沙漠 · '):''
      const hint=state.levelUnlockHint(level)
      entry.innerHTML=
        `<div class="lsAvatarWrap">`+
          `<div class="lsAvatarBox">`+
            `<i class="lsReticle" aria-hidden="true"></i>`+
            `${isBoss?'<i class="lsBossCrown" aria-hidden="true"></i>':''}`+
            `${isCurrent&&!state.inTitle?'<em class="lsCurPill">战局</em>':(isTarget&&!isCleared)?'<em class="lsCurPill">当前</em>':''}`+
            `<canvas width="270" height="200" data-art="${level.unlock}"></canvas>`+
            `${isCleared?'<i class="lsClearedMark" aria-hidden="true">✓</i>':''}`+
          `</div>`+
        `</div>`+
        `<div class="lsStar" aria-hidden="true"></div>`+
        `<div class="lsMeta">`+
          `<strong><b>${level.code}</b>${level.name}</strong>`+
          `<span>${status}${sceneLabel}${level.waves.length} 波</span>`+
          `<small>${hint}</small>`+
        `</div>`
      state.portrait(entry.querySelector('canvas'),level.unlock)
      entry.addEventListener('pointerdown',e=>{lastPointerType=e.pointerType||'mouse'})
      entry.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')selectPreview(i)})
      entry.addEventListener('focus',()=>selectPreview(i))
      entry.addEventListener('click',()=>{
        if(lastPointerType==='touch'&&state.previewIndex!==i){
          selectPreview(i)
          return
        }
        state.onEnter(i)
      })
      choices.append(entry)
    })

    const preferred=list.some(x=>x.i===state.levelIndex)?state.levelIndex:targetIdx
    state.previewIndex=preferred
    renderPaths()
    updateDrawer()
  }

  function render(ctx){
    const {container,initialChapter,cleared}=ctx
    const initial=Math.max(0,Math.min(root.Rules.chapters.length-1,initialChapter))
    state={...ctx,chapter:initial,previewIndex:ctx.levelIndex,shell:null}
    lastPointerType='mouse'

    const totalCleared=cleared.size
    const totalLevels=root.Rules.levels.length

    const shell=document.createElement('div')
    shell.className='lsShell'
    shell.innerHTML=
      `<div class="lsBg" aria-hidden="true"></div>`+
      `<div class="lsVignette" aria-hidden="true"></div>`+
      `<div class="lsStars" aria-hidden="true"></div>`+
      `<svg class="lsAstrolabeBg" viewBox="0 0 400 400" aria-hidden="true">`+
        `<circle cx="200" cy="200" r="186" fill="none" stroke="rgba(248,223,171,.12)" stroke-width="1"/>`+
        `<circle cx="200" cy="200" r="160" fill="none" stroke="rgba(248,223,171,.08)" stroke-width="1" stroke-dasharray="3 10"/>`+
        `<circle cx="200" cy="200" r="118" fill="none" stroke="rgba(248,223,171,.10)" stroke-width="1" stroke-dasharray="10 8"/>`+
        `<path d="M200 10V390M10 200H390M66 66L334 334M334 66L66 334" stroke="rgba(248,223,171,.05)" stroke-width="1"/>`+
      `</svg>`+
      `<div class="lsTopBar">`+
        `<div class="lsBrand">`+
          `<svg class="lsBrandIcon" aria-hidden="true"><use href="#compass"/></svg>`+
          `<div><strong>旅途星图</strong><small>通关 ${totalCleared} / ${totalLevels}</small></div>`+
        `</div>`+
        `<div class="tabs" role="tablist" aria-label="六国篇章"></div>`+
        `<div class="lsBackSpacer" aria-hidden="true"></div>`+
      `</div>`+
      `<div class="lsBody">`+
        `<section class="lsMapPane">`+
          `<div class="lsChapterHead"></div>`+
          `<div class="lsZoneLabels" hidden></div>`+
          `<div class="lsConstellation">`+
            `<svg class="lsPathSvg" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"></svg>`+
            `<div class="choices"></div>`+
          `</div>`+
        `</section>`+
        `<aside class="lsDrawer" aria-label="关卡情报">`+
          `<div class="lsDrawerHero">`+
            `<div class="lsHeroOrb">`+
              `<svg class="lsOrbRing" viewBox="0 0 220 220" aria-hidden="true">`+
                `<circle cx="110" cy="110" r="106" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="4 9"/>`+
              `</svg>`+
              `<canvas id="lsHeroCanvas" width="360" height="360"></canvas>`+
            `</div>`+
            `<div class="lsHeroInfo">`+
              `<div class="lsStageTag"></div>`+
              `<h3 class="lsStageTitle"></h3>`+
              `<div class="lsUnlockBadge"></div>`+
            `</div>`+
          `</div>`+
          `<div class="lsStats"></div>`+
          `<div class="lsDrawerScroll">`+
            `<div class="lsSection">`+
              `<div class="lsSecHead"><h4>出没魔物</h4><span class="lsEnemyCount"></span></div>`+
              `<div class="lsEnemyChips"></div>`+
            `</div>`+
            `<div class="lsSection">`+
              `<div class="lsSecHead"><h4>作战星占</h4></div>`+
              `<p class="lsTactic"></p>`+
            `</div>`+
          `</div>`+
          `<div class="lsDrawerFoot">`+
            `<p class="lsSwitchAlert switchAlert" hidden>切换关卡会重置本局进度</p>`+
            `<button type="button" class="lsStartBtn"><svg aria-hidden="true"><use href="#ic-battle"/></svg><span>开始挑战</span><small></small></button>`+
          `</div>`+
        `</aside>`+
      `</div>`

    const tabsEl=shell.querySelector('.tabs')
    for(const [chapter,map] of root.Rules.chapters.entries()){
      const list=chapterLevels(chapter)
      const done=list.filter(x=>cleared.has(x.level.code)).length
      const tab=document.createElement('button')
      tab.type='button'
      tab.role='tab'
      tab.textContent='第'+(chapter+1)+'章 · '+map.name
      tab.dataset.chapter=String(chapter)
      tab.dataset.region=map.region
      tab.dataset.progress=done+'/'+list.length
      tab.dataset.complete=String(done===list.length)
      tab.onclick=()=>renderChapter(chapter)
      tabsEl.append(tab)
    }

    shell.querySelector('.lsStartBtn').onclick=()=>state.onEnter(state.previewIndex)

    container.replaceChildren(shell)
    state.shell=shell
    renderChapter(initial)
  }

  function repaint(){
    if(!state?.shell)return
    for(const canvas of state.shell.querySelectorAll('.choice canvas')){
      if(canvas.dataset.art)state.portrait(canvas,canvas.dataset.art)
    }
    const heroCanvas=state.shell.querySelector('#lsHeroCanvas')
    if(heroCanvas)state.portraitFull(heroCanvas,root.Rules.levels[state.previewIndex].unlock)
  }

  function syncLayout(){
    if(!state?.shell)return
    const next=isNarrowMode()?'narrow':'wide'
    if(state.shell.dataset.layout!==next){
      renderPaths()
      updateDrawer()
      if(next==='narrow'){
        centerActiveTab()
      }
    }
  }

  function handleKey(e){
    if(!state?.shell)return false
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault()
      const list=chapterLevels(state.chapter)
      const curPos=list.findIndex(x=>x.i===state.previewIndex)
      const delta=e.code==='ArrowRight'?1:-1
      const nextPos=(curPos+delta+list.length)%list.length
      selectPreview(list[nextPos].i)
      state.shell.querySelector(`.choice[data-index="${list[nextPos].i}"]`)?.focus({preventScroll:true})
      return true
    }
    if(e.code==='KeyQ'||e.code==='BracketLeft'||e.code==='KeyE'||e.code==='BracketRight'){
      e.preventDefault()
      const delta=(e.code==='KeyE'||e.code==='BracketRight')?1:-1
      const next=(state.chapter+delta+root.Rules.chapters.length)%root.Rules.chapters.length
      renderChapter(next)
      return true
    }
    if(e.code==='Enter'){
      const active=document.activeElement
      if(active&&active.closest('#modal[data-mode=levels] .tabs,#modal[data-mode=levels] > footer'))return false
      e.preventDefault()
      state.onEnter(state.previewIndex)
      return true
    }
    return false
  }

  function cleanup(){
    delete document.body.dataset.levelBg
    state=null
  }

  root.LevelSelect={render,repaint,syncLayout,handleKey,cleanup,stageTactic,stageEnemies}
})(typeof globalThis!=='undefined'?globalThis:this)
