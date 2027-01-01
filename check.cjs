const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {levels}=require('./rules')
const {planFor,play,teamFor}=require('./tests/round.cjs')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({viewport:{width:1536,height:864}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await page.context().setOffline(true)
  await page.goto('file://'+process.cwd()+'/风起地.html')
  await require('./tests/trio-browser.cjs')(page)
  await require('./tests/natlan-browser.cjs')(page)
  await require('./tests/fontaine-browser.cjs')(page)
  // Check the real offline sheets, including alpha, empty cels and stale crops.
  const {roster}=require('./assets/角色动作清单.json')
  const artwork=await page.evaluate(async formats=>{
    const {sheets,width,height}=poseAtlas
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const c=canvas.getContext('2d',{willReadFrequently:true})
    await portraitSheet.decode()
    if(!portraitSheet.src.startsWith('data:image/webp;base64,'))throw Error('立绘图集未内嵌')
    const card=document.createElement('canvas')
    card.width=270;card.height=200
    const cardCtx=card.getContext('2d',{willReadFrequently:true})
    const cards=new Set()
    for(const id of Rules.chapters.flatMap(ch=>ch.unlocks)){
      const [x,y,w,h]=poseAtlas.portraits.frames[id]
      if(x+w>portraitSheet.naturalWidth||y+h>portraitSheet.naturalHeight)throw Error('立绘越界 '+id)
      portrait(card,id)
      const pixels=cardCtx.getImageData(0,0,270,200).data
      if(pixels[(130*270+145)*4+3]<200||pixels.slice(0,270*4).some((v,i)=>i%4===3&&v>100))
        throw Error('卡面中心为空或头顶被截 '+id)
      const url=card.toDataURL()
      if(cards.has(url))throw Error('重复卡面 '+id)
      cards.add(url)
    }
    const result={}
    for(const [id,sheet] of Object.entries(sheets)){
      if(!sheet.src.startsWith('data:image/'+formats[id]+';base64,'))throw Error('未内嵌动作图集 '+id)
      const img=battleImage(id)
      await img.decode()
      for(const [action,[x,y]] of Object.entries(sheet.frames)){
        c.clearRect(0,0,width,height)
        c.drawImage(img,x,y,width,height,0,0,width,height)
        const pixels=c.getImageData(0,0,width,height).data
        if(pixels[3]||!pixels.some((v,i)=>i%4===3&&v>240))throw Error(id+' '+action)
      }
      result[id]=Object.keys(sheet.frames)
    }
    return result
  },Object.fromEntries(roster.map(m=>[m.id,m.ext||'webp'])))
  assert.deepEqual(artwork,Object.fromEntries(roster.map(m=>[m.id,m.frames.map(f=>f.action)])))
  const salonPoses=await page.evaluate(async()=>{
    const img=islandSheets.salon
    if(!img.src.startsWith('data:image/png;base64,'))throw Error('未内嵌沙龙成员')
    await img.decode()
    const original=ctx.drawImage,seen=new Set()
    ctx.drawImage=function(image,...rect){
      if(image===img){
        const [x,y,w,h]=rect
        if(x+w>img.naturalWidth||y+h>img.naturalHeight)throw Error('沙龙成员裁切越界')
        seen.add(x+','+y)
      }
      original.call(this,image,...rect)
    }
    try{
      const level=Rules.levels.find(l=>l.code==='5-3')
      for(const rng of [.1,.5,.9]){
        const g=new Engine.Game(()=>{},()=>rng,level)
        g.chooseTeam(level.recommended,null)
        g.place('furina',2,2)
        g.start()
        Object.assign(g.spawn(2,'scout'),{x:6,speed:0,hp:5000})
        for(let n=0;n<840;n++){
          g.tick(1/60)
          if(n%4===0)FontaineFX.draw(g)
          if(n===599||n===839){
            if(g.salons.length!==3||new Set(g.salons.map(s=>s.def.id)).size!==3)
              throw Error('未能维持三位不同沙龙成员')
          }
        }
      }
      return seen.size
    }finally{ctx.drawImage=original}
  })
  assert.equal(salonPoses,9,'沙龙成员的待机、蓄力与出手动作')
  const shown=await page.evaluate(require('./tests/battleposes.cjs'))
  const expected=roster.flatMap(m=>m.frames.map(f=>m.id+'/'+f.action))
  assert.deepEqual(expected.filter(name=>!shown.includes(name)),[],'Unseen poses')
  console.log(shown.length+' combat poses rendered from actual events.')
  const snapshot=async name=>page.screenshot({path:'/private/tmp/guard-'+name+'.png'})
  async function checkLayout(){
    // Viewport changes reach the page on the next resize event.
    await page.waitForFunction(()=>Math.abs(document.getElementById('game').getBoundingClientRect().width-
      Math.min(innerWidth,innerHeight*16/9))<1)
    const problems=await page.evaluate(()=>{
      const issues=[]
      const opts='#level,#wave,nav,#wallet,.card,#remove,#start,#notice,#modal'
      for(const node of document.querySelectorAll(opts)){
        const rect=node.getBoundingClientRect()
        if(!rect.width)continue
        if(rect.left<0||rect.right>innerWidth||rect.top<0||rect.bottom>innerHeight)issues.push(node.id||node.className)
        if(node.matches('.card')&&node.querySelector('label').scrollWidth>node.querySelector('label').clientWidth+1)issues.push(node.dataset.kind)
      }
      const wave=document.querySelector('#wave').getBoundingClientRect()
      if(wave.right>document.querySelector('nav').getBoundingClientRect().left)issues.push('tools overlap waves')
      const notice=document.querySelector('#notice').getBoundingClientRect()
      const field=document.querySelector('#field').getBoundingClientRect()
      if(notice.width&&notice.bottom>field.top+field.height*218/864)issues.push('notice overlaps board')
      const content=document.querySelector('#content')
      if(content.scrollWidth>content.clientWidth+1)issues.push('menu overflow')
      const stageWidth=Math.min(innerWidth,innerHeight*16/9)
      if(document.body.dataset.hud!==(stageWidth<800-1e-6?'narrow':'wide'))issues.push('HUD mode')
      return issues
    })
    assert.deepEqual(problems,[])
  }
  async function choose(ids){
    if(await page.evaluate(()=>document.body.classList.contains('team-select'))){
      await page.click('#clearTeam')
      const picks=ids||await page.evaluate(()=>{
        const limit=Math.min(stage.teamSize,game.pool.length)
        const order=stage.recommended||['ember','gold','ningguang','ganyu','noelle','klee','lisa','xingqiu',...game.pool]
        return [...new Set(order)].filter(k=>game.pool.includes(k)).slice(0,limit)
      })
      for(const id of picks)await page.locator('[data-pick='+id+']').click()
      if(!ids&&await page.evaluate(()=>!!stage.recommended&&stage.guardians.length)){
        const g=await page.evaluate(()=>stage.guardians.at(-1))
        if((await page.locator('[data-guard='+g+']').getAttribute('aria-pressed'))!=='true')await page.locator('[data-guard='+g+']').click()
      }
      await page.click('#confirmTeam')
    }
    assert.equal(await page.locator('.card').count(),await page.evaluate(()=>Math.min(game.stage.teamSize,game.pool.length)))
  }
  const enterFromTitle=async()=>{
    if(await page.locator('#titleStart').isVisible()){
      await page.click('#titleStart')
      await page.waitForFunction(()=>!document.body.classList.contains('title-screen'))
    }
  }
  const switchLevel=()=>page.locator('#overlay').isVisible().then(visible=>
    visible?page.locator('#overlay').getByText('选择关卡',{exact:true}).click():page.click('#level'))
  // Start screen smoke: visible, zero overflow, modal round-trips, and pause -> return to title.
  assert.equal(await page.locator('#titleScreen').isVisible(),true)
  await page.waitForSelector('#loader',{state:'hidden'})
  await snapshot('title')
  await page.click('#titleCodex')
  await page.waitForFunction(()=>modal==='codex')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))
  await page.click('#titleLevels')
  await page.waitForFunction(()=>modal==='levels')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))
  await enterFromTitle()
  assert.deepEqual(await page.evaluate(()=>game.team),['ember'])
  await checkLayout()
  await snapshot('opening')
  // HUD switches to the narrow phone layout below 800px of core stage width; portrait shows rotate mask.
  for(const [width,height,hud,orientation] of [[1024,768,'wide','landscape'],[800,450,'wide','landscape'],[799,450,'narrow','landscape'],[844,390,'narrow','landscape'],[390,844,'narrow','portrait'],[1536,864,'wide','landscape']]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(([wantHud,wantOri])=>document.body.dataset.hud===wantHud&&document.body.dataset.orientation===wantOri,[hud,orientation])
    assert.equal(await page.locator('#rotateMask').isVisible(),orientation==='portrait')
  }
  assert.equal(await page.locator('#book').count(),0)
  assert.ok(await page.locator('#notice').isHidden())
  await page.click('#pause')
  assert.ok(await page.locator('.summary').isHidden())
  await page.getByText('返回主菜单',{exact:true}).click()
  await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))
  await enterFromTitle()
  await page.click('#pause')
  assert.ok(await page.locator('.summary').isHidden())
  await page.keyboard.press('Escape')
  await page.click('#remove')
  assert.ok(await page.locator('#notice').isHidden())
  await page.click('#remove')
  await page.click('#level')
  assert.equal(await page.locator('.choice:disabled').count(),0)
  const levelNames=()=>page.locator('.choice small').allTextContents().then(entries=>
    entries.map(text=>text.replace(/^\+ /,'').split(' · ')[0]))
  assert.deepEqual(await levelNames(),['安柏','阿贝多','凯亚','丽莎','可莉','迪卢克（守护）','诺艾尔','琴','温迪'])
  await snapshot('menu')
  await page.locator('#overlay').getByText('第2章 · 璃月',{exact:true}).click()
  assert.deepEqual(await levelNames(),['凝光','行秋','甘雨','白术','刻晴','魈（守护）','胡桃','闲云','钟离'])
  assert.match(await page.locator('.choice').first().textContent(),/\+ 凝光/)
  await snapshot('harbor-menu')
  await page.locator('#overlay').getByText('第3章 · 稻妻',{exact:true}).click()
  assert.deepEqual(await levelNames(),['托马','宵宫','神里绫华','神里绫人','八重神子','荒泷一斗','九条裟罗（守护）','雷电影','珊瑚宫心海'])
  await page.locator('#overlay').getByText('第4章 · 须弥',{exact:true}).click()
  const sumeruNames=['提纳里','妮露','纳西妲','流浪者','赛诺（守护）','珐露珊','艾尔海森','多莉','迪希雅']
  assert.deepEqual(await levelNames(),sumeruNames)
  assert.equal(await page.locator('.choice').filter({hasText:'雨林'}).count(),4)
  assert.equal(await page.locator('.choice').filter({hasText:'沙漠'}).count(),5)
  await snapshot('sumeru-menu')
  await page.locator('#overlay').getByText('第3章 · 稻妻',{exact:true}).click()
  await snapshot('inazuma-menu')
  async function checkTeamGrid(){
    assert.equal(await page.locator('#regionFilter').count(),0)
    const report=await page.evaluate(()=>{
      const expectedRegions=Rules.factions.filter(c=>
        game.pool.some(id=>Rules.unitRegion(id)===c.region)||stage.guardians.some(id=>Rules.unitRegion(id)===c.region)
      ).map(c=>c.region)
      const groups=[...document.querySelectorAll('#pool .regionGroup')]
      const actualRegions=groups.map(g=>g.dataset.region)
      const orderIssues=[]
      const layoutIssues=[]
      for(const g of groups){
        const r=g.dataset.region
        const grid=g.querySelector('.regionGrid')
        const cols=getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length
        if(cols!==9)layoutIssues.push(r+' cols='+cols)
        const cards=[...grid.children]
        const wantHeroes=game.pool.filter(id=>Rules.unitRegion(id)===r)
        const wantGuards=stage.guardians.filter(id=>Rules.unitRegion(id)===r)
        const gotIds=cards.map(el=>el.dataset.pick||('guard:'+el.dataset.guard))
        const wantIds=[...wantHeroes,...wantGuards.map(id=>'guard:'+id)]
        if(JSON.stringify(gotIds)!==JSON.stringify(wantIds))orderIssues.push(r+' order mismatch')
        const visible=cards.filter(el=>!el.hidden)
        if(visible.length>=10){
          const rects=visible.map(el=>el.getBoundingClientRect())
          for(let i=1;i<9;i++)if(Math.abs(rects[i].top-rects[0].top)>1)layoutIssues.push(r+' card '+i+' not on row 1')
          if(rects[9].top<=rects[0].top+1)layoutIssues.push(r+' card 10 did not wrap')
          if(Math.abs(rects[9].left-rects[0].left)>1)layoutIssues.push(r+' card 10 not aligned to col 1')
        }
      }
      const deck=document.querySelector('#teamDeck')
      const pool=document.querySelector('#pool')
      if(deck.scrollWidth>deck.clientWidth+1)layoutIssues.push('deck overflow')
      if(pool.scrollWidth>pool.clientWidth+1)layoutIssues.push('pool overflow')
      return {expectedRegions,actualRegions,orderIssues,layoutIssues}
    })
    assert.deepEqual(report.actualRegions,report.expectedRegions)
    assert.deepEqual(report.orderIssues,[])
    assert.deepEqual(report.layoutIssues,[])
  }
  await page.click('.choice:nth-child(3)')
  assert.equal(await page.locator('[data-pick=ayato],[data-guard=sara]').count(),0)
  assert.equal(await page.locator('[data-pick=yoimiya] .airFlag').count(),1)
  await checkTeamGrid()
  for(const [width,height] of [[844,390],[799,450],[1024,768],[1536,864]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>Math.abs($('game').getBoundingClientRect().width-Math.min(innerWidth,innerHeight*16/9))<1)
    await checkTeamGrid()
  }
  for(const id of levels[20].recommended)await page.locator('[data-pick='+id+']').click()
  await snapshot('inazuma-team')
  await page.getByText('波次情报',{exact:true}).click()
  assert.equal(await page.textContent('.tactic'),'点击敌人查看对策')
  assert.ok(await page.locator('.scoutTip').isVisible())
  const airborne=await page.evaluate(()=>stage.waves[0].filter(([,,id])=>enemies[id].air).map(([,,id])=>enemies[id].name))
  assert.deepEqual((await page.locator('.routes .air').evaluateAll(nodes=>nodes.map(b=>b.title))).sort(),airborne.sort())
  await page.locator('.routes .air').first().click()
  assert.match(await page.textContent('.tactic'),/飘浮灵/)
  await page.getByText('返回选人',{exact:true}).click()
  assert.equal(await page.locator('[data-pick][aria-pressed=true]').count(),7)
  await switchLevel()
  await page.locator('#overlay').getByText('第2章 · 璃月',{exact:true}).click()
  await page.click('.choice:nth-child(7)')
  assert.equal(await page.locator('[data-pick=hutao]').count(),1)
  assert.equal(await page.locator('[data-pick=xianyun]').count(),0)
  await choose(['hutao','ningguang','ganyu','lisa','keqing','venti'])
  assert.match(await page.getAttribute('[data-kind=venti]','title'),/50 秒冷却/)
  await page.click('[data-kind=hutao]')
  await page.mouse.click(512,450)
  assert.equal(await page.evaluate(()=>game.money),275)
  await page.mouse.move(20,20)
  await page.waitForTimeout(400)
  await snapshot('hutao-idle')
  const thrust=await page.evaluate(()=>{
    start()
    const m=game.spawn(2,'scout')
    m.x=4.5
    m.speed=0
    for(let i=0;i<79;i++){
      if(i===71&&m.hp!==270)throw Error('胡桃首击早于 1.2 秒')
      game.tick(1/60)
      if(i===71&&m.hp!==226)throw Error('胡桃第 72 帧未出手')
      animationTime+=1/60
      advanceEffects(1/60)
    }
    draw(game,null,null,0,0)
    modal='snapshot'
    return [m.hp,m.aura,game.at(2,2).kind,fx.some(f=>f.type==='slash'&&f.kind==='hutao')]
  })
  assert.deepEqual(thrust,[226,'fire','hutao',true])
  await snapshot('hutao-dash')
  await page.click('#level')
  await page.click('.choice:first-child')
  assert.equal(await page.evaluate(()=>stage.code),'2-1')
  assert.equal(await page.evaluate(()=>document.body.dataset.region),'liyue')
  assert.ok(await page.evaluate(()=>getComputedStyle($('game')).backgroundImage.includes('data:image/png')))
  assert.deepEqual(await page.evaluate(()=>game.pool),levels[9].roster)
  await choose(['ember','gold','frost','lisa','klee','ningguang'])
  assert.equal(await page.evaluate(()=>game.place('ningguang',0,0)),undefined)
  assert.equal(await page.evaluate(()=>game.place('xingqiu',0,1)),'本关未开放此角色')
  assert.equal(await page.evaluate(()=>game.place('lisa',2,2)),undefined)
  await page.click('#start')
  assert.deepEqual(await page.evaluate(()=>{
    while(!game.wave)game.tick(1/60)
    const m=game.mobs[0]
    while(m.x>stage.cols+1e-8)game.tick(1/60)
    const before=m.hp
    game.tick(1/60)
    return [m.kind,before,m.hp]
  }),['musketeer',270,250])

  // Direct selection on a fresh save must work without playing the earlier levels.
  await page.click('#level')
  await page.locator('#overlay').getByText('第1章 · 蒙德',{exact:true}).click()
  await page.click('.choice:nth-child(6)')
  assert.deepEqual(await page.evaluate(()=>game.team),['ember','gold','frost','lisa','klee','bennett'])
  assert.equal(await page.evaluate(()=>game.guardian),'diluc')
  assert.deepEqual(await page.evaluate(()=>game.protection),[true,true,true,true,true])
  assert.equal(await page.locator('#editTeam').count(),0)
  await snapshot('direct-1-6')
  await page.click('#level')
  await page.click('.choice:nth-child(7)')
  await choose(['ember','gold','lisa','klee','bennett','noelle'])
  assert.match(await page.getAttribute('[data-kind=noelle]','title'),/30 秒冷却/)
  await page.click('[data-kind=noelle]')
  await page.mouse.click(256,450)
  assert.equal(await page.evaluate(()=>game.at(2,0).kind),'noelle')
  assert.equal(await page.evaluate(()=>stage.budget-game.money),75)
  assert.equal(await page.evaluate(()=>game.available('jean')),'本关未开放此角色')
  await page.click('#level')
  await page.click('.choice:nth-child(8)')
  assert.equal(await page.locator('[data-pick=venti]').count(),0)
  assert.equal(await page.locator('[data-guard=xiao]').count(),0)
  await page.click('#guardian')
  assert.doesNotMatch(await page.textContent('#content'),/魈/)
  await page.click('#guardian')
  await snapshot('team-1-8')
  await page.hover('[data-pick=jean]')
  assert.match(await page.getAttribute('[data-pick=jean]','title'),/普攻.*40.*7.5 秒.*80.*1 单位风.*0.5 格/)
  await choose(['ember','gold','lisa','klee','noelle','jean'])
  await page.click('[data-kind=jean]')
  await page.mouse.click(256,450)
  assert.equal(await page.evaluate(()=>game.at(2,0).kind),'jean')
  await snapshot('direct-1-8')
  assert.match(await page.getAttribute('[data-kind=jean]','title'),/^琴 · 风 · 蓄力击退 · 7\.5 秒冷却$/)
  const blade=await page.evaluate(()=>{
    start()
    const advanceFrames=n=>{
      for(let i=0;i<n;i++){
        game.tick(1/60)
        animationTime+=1/60
        advanceEffects(1/60)
      }
      draw(game,null,null,0,0)
    }
    advanceFrames(449)
    const enemy=Object.assign(game.spawn(2,'scout'),{x:2,speed:0})
    advanceFrames(8)
    const charged=[enemy.x,enemy.hp,fx.find(f=>f.type==='slash').data.element]
    advanceFrames(270)
    return [charged,enemy.x,enemy.hp,fx.find(f=>f.type==='slash').data.element??null]
  })
  assert.deepEqual(blade,[[2.5,190,'wind'],2.5,150,null])
  await page.click('#level')
  await page.click('.choice:nth-child(2)')
  assert.deepEqual(await page.evaluate(()=>game.team),['ember','gold'])
  assert.equal(await page.evaluate(()=>game.guardian),null)
  assert.equal(await page.evaluate(()=>cleared.size),0)
  await page.reload()
  await enterFromTitle()
  await page.click('#start')
  await page.waitForFunction(()=>$('phase').textContent.startsWith('首波 '))
  assert.equal(await page.textContent('#count'),'共 2 波')
  assert.equal(await page.textContent('#start'),'暂停')
  await page.click('#start')
  assert.ok(await page.locator('.summary').isVisible())
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{
    while(!game.wave)game.tick(1/60)
    until=0
    update()
  })
  assert.equal(await page.textContent('#phase'),'波次 1 / 2')
  assert.match(await page.textContent('#count'),/^击败 0 \/ /)
  assert.ok(await page.locator('#notice').isHidden())
  await page.evaluate(()=>{
    while(!game.warningLeft){
      for(const m of game.mobs)game.hit(m,{damage:999})
      game.tick(1/60)
      if(game.time>60)throw Error('最终波未预警')
    }
    update()
  })
  assert.match(await page.textContent('#notice.warning'),/^最终波 [78]s$/)
  await snapshot('warning')
  await page.reload()
  await enterFromTitle()
  await choose()
  await page.click('#codex')
  for(const [i,count] of [10,9,10,9,10,8,1,9,8,7,7,4,5,8,7,5,6,6,2].entries()){
    await page.locator('.tabs button').nth(i).click()
    const entries=page.locator('.entries button')
    assert.equal(await entries.count(),count)
    for(const entry of await entries.all()){
      await entry.click()
      assert.equal(await page.locator('article strong').textContent(),await entry.getAttribute('title'))
      assert.ok(await page.locator('article p').textContent())
      assert.doesNotMatch(await page.locator('article').textContent(),/undefined|NaN/)
      assert.ok(await page.evaluate(()=>content.scrollHeight<=content.clientHeight),await entry.textContent())
      assert.ok(await page.locator('article canvas').evaluate(c=>c.getContext('2d')
        .getImageData(0,0,c.width,c.height).data.some((v,j)=>j%4===3&&v>200)))
    }
    await snapshot('codex'+i)
  }
  await page.keyboard.press('Escape')
  await page.click('[data-kind=ember]')
  await page.mouse.click(1280,624)
  assert.equal(await page.evaluate(()=>game.at(4,8).kind),'ember')
  await page.click('#remove')
  await page.mouse.click(1280,624)
  assert.equal(await page.evaluate(()=>game.money),200)
  await page.click('#start')
  await page.click('#codex')
  const frozen=await page.evaluate(()=>game.time)
  await page.waitForTimeout(130)
  assert.equal(await page.evaluate(()=>game.time),frozen)
  await page.click('footer button')
  await page.click('#speed')
  await page.keyboard.press('Space')
  await checkLayout()
  await snapshot('pause')
  await page.getByText('重新开始',{exact:true}).click()
  // Drive the same legal placements as the combat tests through the live engine.
  for(const [i,level] of levels.entries()){
    assert.deepEqual(await page.evaluate(()=>game.pool),level.roster)
    if(i===5){
      await page.click('#pause')
      await page.getByText('调整阵容',{exact:true}).click()
    }
    if(i>=5){
      assert.equal(await page.isDisabled('#guardian'),false)
      const guards=await page.locator('[data-guard]').evaluateAll(buttons=>buttons.map(b=>b.dataset.guard))
      assert.deepEqual(guards,level.guardians,level.code)
      if(i>=14)assert.ok(await page.isEnabled('#guardianXiao'))
    }
    if(i===5){
      await page.click('#guardian')
      assert.equal(await page.getAttribute('#guardian','aria-pressed'),'false')
      await page.click('#guardian')
    }
    if(i===8){
      for(const id of ['ember','gold','ningguang','ganyu','noelle','klee'])await page.locator('[data-pick='+id+']').click()
      await snapshot('full-team')
      await page.click('#clearTeam')
    }
    await checkLayout()
    if(level.recommended){
      await choose()
      assert.deepEqual(await page.evaluate(()=>game.team),level.recommended)
      assert.equal(await page.evaluate(()=>game.guardian),level.guardians.at(-1))
    }else await choose(teamFor(level,planFor(level)))
    await checkLayout()
    assert.equal(await page.evaluate(()=>game.protection.every(Boolean)),i>=5)
    assert.equal(await page.evaluate(()=>levelIndex),i)
    const data=planFor(level)
    await page.evaluate(()=>{
      sound=false
      let seed=2
      game.rng=()=>((seed=seed*16807%2147483647)/2147483647)
    })
    await page.addScriptTag({content:play.toString()})
    const result=await page.evaluate(plan=>{
      if(['inazuma','sumeru','fontaine','natlan'].includes(stage.region)){
        const tick=game.tick.bind(game)
        const drawn=new Set()
        game.tick=dt=>{
          tick(dt)
          animationTime+=dt
          advanceEffects(dt)
          for(const m of game.mobs){
            const phase=m.kind+(m.revenge>0?'revenge':m.cast?'cast':m.biting?'bite':'walk')
            if(drawn.has(phase))continue
            drawn.add(phase)
            draw(game,null,null,0,0)
          }
        }
      }
      play(game,plan,stage)
      fx.length=0
      return game.state
    },data)
    assert.equal(result,'won')
    await page.waitForSelector('.reward')
    if(i===8)await snapshot('victory')
    if(i===8)assert.match(await page.textContent('.reward'),/已解锁 · 凝光/)
    if(i===17)assert.match(await page.textContent('.reward'),/已解锁 · 托马/)
    if(i===23)assert.match(await page.textContent('.reward'),/已解锁 · 九条裟罗（守护）/)
    if(i===26)assert.match(await page.textContent('.reward'),/已解锁 · 提纳里/)
    if(i>=27&&i<35)assert.ok((await page.textContent('.reward')).includes('已解锁 · '+sumeruNames[i-26]),level.code)
    if(i===35)assert.match(await page.textContent('.reward'),/已解锁 · 夏洛蒂/)
    if(i===levels.length-1)assert.match(await page.textContent('.reward'),/全部关卡通关/)
    if(i===13)assert.match(await page.textContent('.reward'),/已解锁 · 魈（守护）/)
    if(i===14)assert.match(await page.textContent('.reward'),/已解锁 · 胡桃/)
    if(i===0){
      assert.match(await page.textContent('.reward'),/已解锁 · 阿贝多/)
      await page.reload()
      await enterFromTitle()
      assert.deepEqual(await page.evaluate(()=>game.pool),['ember','gold'])
      assert.ok(await page.locator('#notice').isHidden())
    }else if(i<levels.length-1)await page.getByText('进入下一关',{exact:true}).click()
  }
  await page.getByText('再来一局',{exact:true}).click()
  assert.equal(await page.evaluate(()=>stage.code),'6-9')
  await page.evaluate(()=>reset(17))
  await choose(['gold','ember','noelle','xingqiu','ganyu','keqing'])
  await page.click('#codex')
  await page.getByText('怪物护盾',{exact:true}).click()
  assert.match(await page.locator('.manual:visible').textContent(),/1 单位火削去 2 单位冰盾/)
  assert.match(await page.locator('.manual:visible').textContent(),/1 单位风或岩削去 0.5 单位/)
  await page.getByText('元素反应',{exact:true}).click()
  await snapshot('reaction-table')
  await page.click('.tabs button:last-child')
  assert.match(await page.locator('.manual:visible').textContent(),/迪卢克/)
  await page.click('footer button')
  // Enter the first real wave of 2-9 using only its starting funds and income.
  const encounter=await page.evaluate(()=>{
    game.rng=()=>1/3
    const deploy=(...args)=>{const error=game.place(...args);if(error)throw Error(error)}
    for(const row of [0,1,4])deploy('gold',row,0)
    for(const row of [2,3])deploy('ember',row,1)
    deploy('noelle',3,4)
    start()
    const samples=[]
    for(let i=0;i<79*60;i++){
      if(i===6*60)deploy('ember',1,1)
      if(i===16*60)deploy('xingqiu',4,2)
      if(i===24*60)deploy('ember',0,1)
      game.tick(1/60)
      animationTime+=1/60
      advanceEffects(1/60)
      if(i===39*60-1)samples.push(game.spawned,game.summoned)
      if(i===42*60-1)samples.push(game.mobs.filter(m=>m.ward>0).length)
      if(i===55*60-1)samples.push(game.at(3,4).shield)
    }
    return [...samples,game.summoned]
  })
  assert.deepEqual(encounter,[2,0,2,1200-3*60,2])
  await page.waitForTimeout(80)
  await snapshot('harbor')
  // Deploy through the 2-8 card, charge through preparation, then release all four.
  await page.evaluate(()=>reset(Rules.levels.findIndex(l=>l.code==='2-8')))
  await choose(['ember','noelle','ningguang','xingqiu','ganyu','xianyun'])
  assert.match(await page.getAttribute('[data-kind=xianyun]','title'),/30 秒冷却/)
  await page.click('[data-kind=xianyun]')
  await page.mouse.move(384,450)
  await page.waitForSelector('[data-kind=xianyun].selected')
  assert.ok(await page.locator('#notice').isHidden())
  await checkLayout()
  await snapshot('crane-range')
  await page.mouse.click(384,450)
  assert.equal(await page.evaluate(()=>{
    start()
    modal='snapshot'
    for(let i=0;i<16*60;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    update()
    draw(game,null,null,0,0)
    return game.at(2,1).stored
  }),3)
  await snapshot('crane-ready')
  assert.deepEqual(await page.evaluate(()=>{
    for(const row of [0,1,2,3,4]){
      game.spawn(row,'scout')
      Object.assign(game.mobs.at(-1),{x:7,speed:0})
    }
    for(let i=0;i<27;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    draw(game,null,null,0,0)
    return game.cranes.map(c=>c.target.row)
  }),[2,1,3])
  await snapshot('crane-volley')
  await page.evaluate(()=>reset(Rules.levels.findIndex(l=>l.code==='5-9')))
  await choose(['ember','noelle','ningguang','xingqiu','ganyu','xianyun','gold','lisa'])
  await page.evaluate(()=>{
    game.place('noelle',2,3)
    game.place('ember',2,1)
    start()
    game.spawn(2,'brute')
    game.mobs[0].x=5
    game.spawn(3,'brute')
    game.mobs[1].x=6
    game.hit(game.mobs[1],{damage:370})
    game.spawn(1,'scout')
    game.mobs[2].x=0
  })
  await page.waitForTimeout(380)
  await snapshot('live')
  await page.click('#level')
  assert.equal(await page.locator('.choice:disabled').count(),0)
  await snapshot('clear')
  await page.locator('#overlay').getByText('第1章 · 蒙德',{exact:true}).click()
  await page.click('.choice:nth-child(2)')
  assert.deepEqual(await page.evaluate(()=>game.team),['ember','gold'])
  assert.deepEqual(await page.evaluate(()=>stage.guardians),[])
  assert.equal(await page.evaluate(()=>game.place('frost',0,0)),'本关未开放此角色')
  await page.click('#level')
  await page.click('.choice:first-child')
  assert.deepEqual(await page.evaluate(()=>game.team),['ember'])
  assert.ok(await page.evaluate(()=>game.chooseTeam(['ember'],'diluc')))
  await page.setViewportSize({width:844,height:390})
  await checkLayout()
  await page.click('#codex')
  await page.locator('.tabs button').nth(4).click()
  await page.click('.entries button:last-child')
  assert.equal(await page.locator('article strong').textContent(),'愚人众冰胖')
  await checkLayout()
  await snapshot('mobile-codex')
  await page.getByText('元素反应',{exact:true}).click()
  assert.match(await page.textContent('.manual'),/冻结.*感电.*蒸发.*融化.*超载.*超导.*扩散/)
  assert.equal(await page.locator('.reactionTable td').count(),49)
  assert.equal(await page.locator('.reactionTable [data-rate="0.5"]').count(),10)
  assert.match(await page.textContent('.manual'),/先消耗冰.*剩余.*草/)
  assert.ok(await page.locator('.manual').evaluate(m=>m.scrollWidth<=m.clientWidth))
  await snapshot('reaction-mobile')
  assert.doesNotMatch(await page.textContent('.manual'),/可莉|琴/)
  await page.getByText('关卡规则',{exact:true}).click()
  assert.doesNotMatch(await page.textContent('.manual'),/飘浮灵|海乱鬼|璃月防线/)
  await checkLayout()
  await snapshot('mobile-rules')
  await page.locator('.tabs button').first().click()
  assert.ok(await page.locator('.entries').isVisible())
  await page.keyboard.press('Escape')
  await page.click('[data-kind=ember]')
  await page.mouse.click(260,279)
  assert.equal(await page.evaluate(()=>game.money),200)
  await page.evaluate(()=>{
    localStorage.removeItem(saveKey)
    localStorage.setItem('starwatch.chapter1.cleared','2')
  })
  await page.reload()
  await enterFromTitle()
  await switchLevel()
  assert.equal(await page.evaluate(()=>levelIndex),2)
  await page.click('.choice:last-child')
  assert.ok(await page.locator('[data-pick=venti]').isVisible())
  await choose()
  await page.evaluate(()=>{game.state='won'})
  await page.waitForSelector('.reward')
  await page.reload()
  await enterFromTitle()
  await switchLevel()
  assert.deepEqual(await page.evaluate(()=>[...cleared]),['1-1','1-2','1-9'])
  assert.equal(await page.evaluate(()=>levelIndex),2)
  await page.locator('#overlay').getByText('第2章 · 璃月',{exact:true}).click()
  await page.click('.choice:nth-child(4)')
  assert.equal(await page.evaluate(()=>stage.code),'2-4')
  assert.ok(await page.locator('[data-pick=baizhu]').isVisible())
  assert.equal(await page.locator('[data-pick=keqing]').count(),0)
  await choose()
  await page.evaluate(()=>{game.state='won'})
  await page.waitForSelector('.reward')
  await page.reload()
  await enterFromTitle()
  assert.deepEqual(await page.evaluate(()=>[...cleared]),['1-1','1-2','1-9','2-4'])
  assert.deepEqual(await page.evaluate(()=>game.pool),['ember','gold','frost'])
  assert.equal(await page.evaluate(()=>stage.code),'1-3')
  // Freeze the game clock at the fourth slash, a production pulse and a bolt.
  await page.setViewportSize({width:1536,height:864})
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.map(l=>l.code))))
  await page.reload()
  await enterFromTitle()
  await page.click('#guardianXiao')
  assert.equal(await page.getAttribute('#guardianXiao','aria-pressed'),'true')
  assert.match(await page.getAttribute('#guardianXiao','title'),/每路 3 次.*400 风伤.*击退 3 格/)
  await snapshot('xiao-team')
  await page.setViewportSize({width:844,height:390})
  await checkLayout()
  await snapshot('mobile-team')
  await choose(['ningguang','keqing','lisa','zhongli','xianyun','baizhu','gold','ember'])
  await checkLayout()
  await snapshot('mobile-hud')
  await page.click('[data-kind=xianyun]')
  await page.waitForSelector('[data-kind=xianyun].selected')
  assert.ok(await page.locator('#notice').isHidden())
  await checkLayout()
  await snapshot('mobile-skill')
  await page.click('[data-kind=xianyun]')
  await page.setViewportSize({width:1536,height:864})
  const sample=await page.evaluate(()=>{
    game.money=1800
    for(const [id,r,c] of [['ningguang',0,0],['keqing',2,3],['lisa',4,1]]){
      if(game.place(id,r,c))throw Error(id)
    }
    start()
    for(const [row,x] of [[1,5],[2,5],[3,5],[4,7.5],[3,8]]){
      // The guard survives Zhongli's meteor, leaving all three lanes for the burst.
      game.spawn(row,row===1?'guard':'rock')
      if(row===1)game.mobs.at(-1).hp=500
      Object.assign(game.mobs.at(-1),{x,speed:0})
    }
    // Sample 12 frames after the fourth attack at 1.2 + 3 × 2 seconds.
    for(let i=0;i<444;i++){
      if(i===72&&fx.filter(f=>f.type==='cut'&&!f.data).length!==1)throw Error('刻晴普攻应只显示一次单体斩击')
      if(i===355)game.place('xianyun',1,1)
      if(i===330)game.place('zhongli',0,4)
      if(i===371)game.place('remove',0,4)
      if(i===427){
        game.spawn(3,'rock')
        Object.assign(game.mobs.at(-1),{x:0,speed:0})
      }
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    until=0
    update()
    draw(game,null,null,0,0)
    modal='snapshot'
    return [game.at(2,3).x,Number(game.at(0,0).next.toFixed(2)),fx.filter(f=>f.type==='cut'&&f.data).length,fx.some(f=>f.type==='bolt'),game.cranes.length===1,fx.some(f=>f.type==='xiaoDash')]
  })
  // Ningguang's production bonus only applies in Liyue. The fixture is in Inazuma.
  assert.deepEqual(sample,[3.5,6+24,3,true,true,true])
  await snapshot('skills')
  await page.evaluate(()=>{
    for(let i=0;i<8;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    draw(game,null,null,0,idle)
  })
  await snapshot('xiao-plunge')
  // The enemy is still within attack reach after knockback, but off the trigger line.
  assert.deepEqual(await page.evaluate(()=>{
    const rock=game.mobs.find(m=>m.row===3&&m.x===3)
    for(let i=0;i<112;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    update()
    draw(game,null,null,0,0)
    return [rock.armor,rock.x,game.guardRows[3].remaining,game.protection[3],game.lives]
  }),[700,3,2,true,3])
  await snapshot('xiao-return')
  // Enter the final warning with an empty field and verify the next group spawns silently.
  await page.evaluate(()=>reset(17))
  await choose(['gold','ember','ganyu','noelle','klee','frost'])
  const preview=await page.evaluate(()=>{
    for(let row=0;row<5;row++)game.place('ember',row,0)
    start()
    modal='snapshot'
    game.wave=stage.waves.length-1
    game.spawned=stage.waves[game.wave-1].length
    game.scheduleWave()
    update()
    const warning=$('notice').textContent
    for(let i=0;i<10*60;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    until=0
    update()
    draw(game,null,null,0,0)
    return [warning,$('notice').textContent,game.spawned,total]
  })
  assert.equal(preview[0],'最终波 8s')
  assert.equal(preview[1],'')
  assert.equal(await page.textContent('#bonus'),'+100')
  assert.ok(await page.evaluate(()=>$('bonus').getBoundingClientRect().bottom<=$('wallet').getBoundingClientRect().top))
  assert.deepEqual(preview.slice(2),[2,96])
  await snapshot('rush')
  assert.deepEqual(await page.evaluate(()=>{
    game.spawned=stage.waves.at(-1).length
    game.mobs.length=0
    const target=Object.assign(game.spawn(2,'hammer'),{ward:8,biting:true})
    const thunder=endgameHint()
    target.kind='cryoGunner'
    return [thunder,endgameHint()]
  }),['3路 破雷盾（火/水/冰/风）','3路 破冰盾（火/水/雷/风）'])
  await page.evaluate(()=>reset(26))
  await page.getByText('波次情报',{exact:true}).click()
  await page.click('.tabs button:last-child')
  assert.equal(await page.locator('.routes button').count(),38)
  await checkLayout()
  await snapshot('inazuma-intel')
  await page.keyboard.press('Escape')
  await page.click('#guardianSara')
  for(const id of ['venti','raiden','zhongli','kokomi'])assert.equal(await page.locator('[data-pick='+id+'] .airFlag').count(),1)
  assert.equal(await page.locator('[data-pick=xingqiu] .airFlag').count(),0)
  await snapshot('inazuma-full')
  await choose(['ayato','thoma','itto','yae','raiden','yoimiya','gold'])
  await checkLayout()
  // Capture canvas text separately from sprites, shields and particle effects.
  const labels=await page.evaluate(()=>{
    const texts=[],original=ctx.fillText
    ctx.save()
    ctx.fillText=(text,x,y)=>texts.push([String(text),x,y])
    try{
      const g=new Engine.Game(()=>{},Math.random,stage)
      g.add('raiden',2,3)
      const u=Object.assign(g.units[0],{wishes:heroes.raiden.capacity,locks:[{until:2}],bud:{until:2,source:{}}})
      drawHero(u,g,0)
      const m=Object.assign(g.spawn(2,'jintou'),{x:6,heldUntil:1,aura:'ice',stacks:2.2})
      Engine.resolve(m,{element:'grass',amount:1,damage:0})
      drawEnemy(m,g)
      m.cast={left:1.2}
      castLabels(g)
      crystalPrison(false,0)
      crystalPrison(true,0)
      const hit={damage:20,element:'water',amount:2.5}
      effect('hit',m,{...Engine.resolve(m,hit),element:hit.element})
      advanceEffects(0)
      paintLabels()
      return texts
    }finally{
      fx.length=0
      ctx.fillText=original
      ctx.restore()
    }
  })
  const words=labels.map(([text])=>text)
  assert.ok(['硬直','冰','草','突进 1.2','20','封攻','寄生','绽放'].every(t=>words.includes(t)))
  assert.equal(words.filter(t=>t==='冻结').length,1)
  assert.doesNotMatch(words.join('|'),/无想一刀|减速|石化|冰 2|拔刀突进/)
  assert.notDeepEqual(labels.find(a=>a[0]==='封攻').slice(1),labels.find(a=>a[0]==='寄生').slice(1))
  // Exercise the new battle art, enemy poses and live visual states.
  await page.evaluate(()=>{
    for(const [k,e] of Object.entries(enemies))if(e.island){
      const m=game.spawn(2,k)
      ctx.save();ctx.translate(300,300)
      drawEnemy(m,game)
      if(k==='raikou'){m.revenge=4;castLabels(game)}
      m.biting=true;motionOf(m).cast=animationTime
      drawEnemy(m,game)
      ctx.restore()
    }
    game.mobs.length=0
    game.money=2500
    for(const [id,row,col] of [['yoimiya',0,1],['thoma',0,4],['ayato',1,4],['yae',1,1],
      ['raiden',2,3],['itto',3,5],['yoimiya',4,1],['ayato',4,4]]){
      const error=game.place(id,row,col)
      if(error)throw Error(error)
    }
    start()
    const target=Object.assign(game.spawn(2,'rock'),{x:5.3,speed:0,hp:3000})
    for(let i=0;i<60*14;i++){
      game.tick(1/60)
      animationTime+=1/60
      advanceEffects(1/60)
    }
    if(!game.at(2,3).wishes)throw Error('missing energy')
    target.dead=true
    for(const [id,row,x,walked] of [['jintou',0,6.75,1.5],['hydro',0,8.3],['kikou',1,6.25],
       ['enwai',2,5.4],['cryo',2,7.4],['scout',2,.7],['scout',2,8.7],['defender',3,6.7],['scout-machine',3,7.65],
       ['raikou',4,6.1,1],['electro',4,8.35],['scout',4,4.5],['scout',0,4.5]]){
      Object.assign(game.spawn(row,id),{x,walked:walked||0})
    }
    game.tick(1/60)
    draw(game,null,null,0,0)
  })
  await page.waitForTimeout(260)
  await snapshot('inazuma-battle')
  await page.click('#remove')
  await page.mouse.move(640,450)
  await snapshot('musou-range')
  await page.mouse.click(640,450)
  assert.equal(await page.evaluate(()=>!!game.at(2,3)),false)
  assert.equal(await page.locator('#modal[data-mode=burst]').count(),0)
  await page.waitForFunction(()=>document.body.classList.contains('musou'))
  // Yae can also strike a scout while the cursor is over the board.
  assert.deepEqual(await page.evaluate(()=>fx.filter(f=>f.type==='hit'&&f.kind==='scout'&&f.y===Y(2)
    &&f.data.element==='electro'&&f.data.damage===1500).map(f=>f.x<X(3.5)?'rear':'front')),['rear','front'])
  const stoppedAt=await page.evaluate(()=>game.time)
  await page.waitForTimeout(120)
  assert.equal(await page.evaluate(()=>game.time),stoppedAt)
  await snapshot('inazuma-musou')
  await page.keyboard.press('Space')
  const pausedAt=await page.evaluate(()=>Musou.active().age)
  await page.waitForTimeout(80)
  assert.equal(await page.evaluate(()=>Musou.active().age),pausedAt)
  await page.keyboard.press('Space')
  // Sample the same effect clock as the live game, without screenshot timing drift.
  await page.evaluate(()=>{modal='capture'})
  for(const [name,age] of [['draw',.42],['row',.94],['column',1.22]]){
    const impacts=await page.evaluate(t=>{
      draw(game,null,null,Math.max(0,t-Musou.active().age),idle)
      return fx.filter(f=>f.type==='hit'&&f.data.columnCut&&f.age>=0).length
    },age)
    assert.equal(impacts>0,name==='column')
    await snapshot('musou-'+name)
  }
  await page.evaluate(()=>{modal=null})
  await page.waitForFunction(()=>!Musou.active()&&game.time>0&&!document.body.classList.contains('musou'))
  assert.ok(await page.evaluate(()=>game.time)>stoppedAt)
  // Removing an uncharged Raiden must not draw or damage a column.
  assert.deepEqual(await page.evaluate(()=>{
    game.mobs.length=fx.length=0
    game.add('raiden',2,3)
    const front=Object.assign(game.spawn(2,'hydro'),{x:4.5})
    const side=Object.assign(game.spawn(1,'hydro'),{x:4.5})
    game.place('remove',2,3)
    modal='capture'
    draw(game,null,null,Musou.columnAt+.12,idle)
    return [!!front.dead,!!side.dead,Musou.active().data.column,fx.some(f=>f.data?.columnCut)]
  }),[true,false,null,false])
  await snapshot('musou-single')
  await page.evaluate(()=>{modal=null})
  await page.waitForFunction(()=>!Musou.active())
  // A lethal hit on Raiden can finish the wave within one simulation step.
  // Victory must not hide either strike, even at double speed.
  assert.deepEqual(await page.evaluate(()=>{
    game.mobs.length=0
    game.wave=stage.waves.length
    game.spawned=stage.waves.at(-1).length
    game.nextWaveAt=null
    game.add('raiden',2,3)
    const u=game.at(2,3)
    u.wishes=6
    const last=Object.assign(game.spawn(1,'scout'),{x:4.5})
    $('speed').click()
    game.damageHero(u,1000)
    game.tick(1/60)
    return [last.dead,game.state,speed,Musou.frozen(),modal]
  }),[true,'won',2,true,null])
  await page.waitForFunction(()=>Musou.active()?.age>=Musou.rowAt)
  assert.equal(await page.evaluate(()=>modal),null)
  await page.waitForFunction(()=>modal==='won'&&!Musou.active())
  await page.evaluate(()=>reset(26))
  await choose(['kokomi','noelle','gold','ganyu','yae','raiden','ember'])
  await checkLayout()
  assert.deepEqual(await page.evaluate(()=>{
    for(const [id,row,col] of [['kokomi',2,1],['noelle',1,4],['gold',3,0],['ganyu',4,2]]){
      const error=game.place(id,row,col)
      if(error)throw Error(error)
    }
    start()
    modal='snapshot'
    const ally=game.at(1,4)
    ally.hp=740
    for(const [id,row,x] of [['rock',1,6.6],['scout',2,5.7],['cryo',3,6.9],['guard',4,7.7],['scout',0,8.4]]){
      Object.assign(game.spawn(row,id),{x,speed:0})
    }
    for(let i=0;i<128;i++){
      animationTime+=1/60
      game.tick(1/60)
      advanceEffects(1/60)
    }
    update()
    draw(game,null,null,0,0)
    return [ally.hp,game.at(2,1).jelly.left,game.mobs[2].aura]
  }),[780,3,'water'])
  await snapshot('kokomi')
  await page.setViewportSize({width:844,height:390})
  await checkLayout()
  await snapshot('kokomi-mobile')
  await page.setViewportSize({width:1536,height:864})
  // Simulate an older save that was complete before the addition of Chapter III.
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,18).map(l=>l.code))))
  await page.reload()
  await enterFromTitle()
  assert.equal(await page.evaluate(()=>stage.code),'3-1')
  assert.equal(await page.locator('[data-pick=thoma]').count(),1)
  assert.equal(await page.locator('[data-pick=yoimiya]').count(),0)
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,27).map(l=>l.code))))
  await page.reload()
  await enterFromTitle()
  assert.equal(await page.evaluate(()=>stage.code),'4-1')
  assert.equal(await page.locator('[data-pick=tighnari]').count(),1)
  await page.setViewportSize({width:844,height:390})
  // Jump backwards as well as forwards to catch stale cards and guardian buttons.
  for(const i of [34,29,32,30,31,33,35]){
    await page.evaluate(i=>reset(i),i)
    const picks=await page.locator('[data-pick]').evaluateAll(all=>all.map(b=>b.dataset.pick))
    assert.deepEqual(picks,levels[i].roster,levels[i].code)
    assert.equal(await page.locator('#guardianCyno').count(),i>=31?1:0)
    for(const id of levels[i].recommended)await page.locator('[data-pick='+id+']').click()
    if(i>=31)await page.locator('#guardianCyno').click()
    await checkLayout()
    if(i===35){
      assert.equal(await page.locator('[data-pick]').count(),34)
      assert.equal(await page.locator('#guardianCyno').getAttribute('aria-pressed'),'true')
      assert.doesNotMatch(await page.getAttribute('#guardianCyno','title'),/undefined|NaN/)
      await checkTeamGrid()
      for(const [width,height] of [[844,390],[799,450],[1024,768],[1536,864]]){
        await page.setViewportSize({width,height})
        await page.waitForFunction(()=>Math.abs($('game').getBoundingClientRect().width-Math.min(innerWidth,innerHeight*16/9))<1)
        await checkTeamGrid()
      }
      await page.setViewportSize({width:844,height:390})
      // Test element filter hides empty nation groups and restores cleanly.
      await page.locator('.teamFilter button[data-filter=grass]').click()
      assert.equal(await page.locator('.regionGroup[data-region=mond]').isHidden(),true)
      assert.equal(await page.locator('.regionGroup[data-region=inazuma]').isHidden(),true)
      assert.equal(await page.locator('.regionGroup[data-region=sumeru]').isVisible(),true)
      await page.locator('.teamFilter button[data-filter=grass]').click()
      assert.equal(await page.locator('.regionGroup:visible').count(),4)
      // Confirming without a primogem producer then returning clears active filters without errors.
      await page.locator('#clearTeam').click()
      const nonPrimo=await page.locator('[data-pick]').evaluateAll(all=>all.filter(b=>!b.querySelector('.primoFlag')).slice(0,8).map(b=>b.dataset.pick))
      for(const id of nonPrimo)await page.locator('[data-pick='+id+']').click()
      await page.locator('.teamFilter button[data-filter=fire]').click()
      assert.ok(await page.locator('.regionGroup[data-region=sumeru]').isVisible())
      await page.click('#confirmTeam')
      await page.waitForSelector('#teamWarn')
      await page.click('#teamWarn .warnBack')
      assert.equal(await page.locator('.teamFilter button[data-filter=all]').getAttribute('aria-pressed'),'true')
      assert.equal(await page.locator('.regionGroup:visible').count(),4)
      await page.locator('#clearTeam').click()
      for(const id of levels[i].recommended)await page.locator('[data-pick='+id+']').click()
      await page.locator('#guardianCyno').click()
    }
    await snapshot('sumeru-team-'+i)
    await page.getByText('波次情报',{exact:true}).click()
    await page.locator('.tabs button').last().click()
    await page.locator('.routes button').first().click()
    await checkLayout()
    await page.getByText('返回选人',{exact:true}).click()
    await page.click('#confirmTeam')
    await checkLayout()
    assert.equal(await page.evaluate(()=>document.body.dataset.scene),levels[i].scene)
    assert.ok(await page.evaluate(()=>getComputedStyle(document.getElementById('game')).backgroundImage.includes('data:image/webp')))
  }
  // Sample the live Sumeru effects with an isolated combat clock.
  await page.setViewportSize({width:1536,height:864})
  await page.evaluate(()=>reset(35))
  await page.click('#guardianCyno')
  await choose(['wanderer','faruzan','tighnari','nahida','alhaitham','dori','gold','ember'])
  const doriCard=await page.getAttribute('[data-kind=dori]','title')
  assert.match(doriCard,/神灯百货.*12 秒冷却/)
  const doriSkill=await page.evaluate(()=>skill(heroes.dori))
  assert.match(doriSkill,/12 秒.*25、50 或 75 原石/)
  assert.doesNotMatch(doriCard+doriSkill,/紧张|战局|概率/)
  assert.match(await page.getAttribute('[data-kind=nahida]','title'),/50 秒冷却/)
  for(const [key,id] of [['7','gold'],['8','ember']]){
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(()=>selected),id)
  }
  await page.keyboard.press('8')
  await page.evaluate(async()=>{
    await Promise.all([...keys,'cyno'].map(id=>battleImage(id).decode()))
    game.money=1600
    for(const [k,r,c] of [['wanderer',0,1],['faruzan',1,1],['tighnari',2,1],['nahida',3,2],['alhaitham',2,5],['dori',3,3]]){
      const err=game.place(k,r,c)
      if(err)throw Error(err)
    }
    start()
    modal='capture'
    for(const [r,x,k] of [[0,8,'sporeLeaf'],[1,5,'stretchStone'],[2,6,'boneCroc'],[3,5,'stretchVolt'],[4,0,'jintou'],[4,2.6,'defender']])
      Object.assign(game.spawn(r,k),{x,hp:3000,speed:0})
    Object.assign(game.spawn(1,'hammer'),{x:7.6,ward:8,speed:0})
    Object.assign(game.spawn(3,'sporeTide'),{x:6.6,hp:3000,speed:0})
  })
  for(const [n,name] of [[25,'claw'],[32,'mirror'],[38,'wind'],[38,'split'],[52,'mirror12'],[48,'double'],[125,'seed']]){
    const result=await page.evaluate(n=>{
      for(let i=0;i<n;i++){
        game.tick(1/60)
        if(Math.abs(game.time-.8)<1e-8)game.place('remove',3,2)
        animationTime+=1/60
        advanceEffects(1/60)
      }
      update()
      draw(game,null,null,0,idle)
      return [game.at(0,1).windBuff,game.signals.map(s=>s.kind),game.arrows.some(a=>a.kind==='wanderer'&&a.pierce),game.flights.length,game.mobs.some(m=>m.seedUntil>game.time),game.mobs.some(m=>m.ward>0&&m.seedUntil>game.time)]
    },n)
    assert.equal(result[0],.35)
    if(name==='claw')assert.ok(result[1].includes('cyno'))
    if(name==='mirror')assert.ok(result[1].includes('domain')&&result[4]&&result[5])
    if(name==='split'){
      assert.equal(result[3],4)
      assert.deepEqual(await page.evaluate(()=>game.flights.filter(f=>f.target?.kind==='sporeTide').map(f=>f.damage)),[8])
    }
    if(name==='mirror12'){
      assert.ok(await page.evaluate(()=>game.signals.some(f=>f.kind==='mirror'&&f.step===12)))
      // The blue fungus also takes the initial mark and one of the four split arrows.
      const hp=await page.evaluate(()=>game.mobs.find(m=>m.kind==='sporeTide').hp)
      assert.equal(hp,3000-10-8-12*60)
    }
    if(name==='wind')assert.ok(await page.evaluate(()=>game.arrows.some(a=>a.kind==='wanderer'&&!a.pierce)))
    if(name==='double')assert.ok(result[2])
    if(name==='seed')assert.ok(result[1].includes('seedBurst')&&!result[4])
    await snapshot('sumeru-'+name)
  }
  await page.evaluate(async()=>{
    reset(35)
    keys=['nilou','tighnari','faruzan','wanderer','dori','baizhu','gold','ember']
    if(game.chooseTeam(keys,'xiao'))throw Error('Nilou team')
    editingTeam=false
    buildCards()
    closeModal()
    await Promise.all([...keys,'xiao'].map(id=>battleImage(id).decode()))
    game.money=1000
    game.place('nilou',2,4)
    game.place('tighnari',2,1)
    start()
    modal='capture'
    Object.assign(game.spawn(2,'scout'),{x:5.28,hp:3000,speed:0})
  })
  for(const [n,name] of [[130,'lotus'],[56,'burst']]){
    const result=await page.evaluate(n=>{
      for(let i=0;i<n;i++){
        animationTime+=1/60
        game.tick(1/60)
        advanceEffects(1/60)
      }
      update()
      draw(game,null,null,0,idle)
      return [game.cores.some(p=>p.bountiful),game.signals.some(f=>f.kind==='丰穰之核')]
    },n)
    assert.ok(result[name==='lotus'?0:1],name)
    await snapshot('nilou-'+name)
  }
  await page.setViewportSize({width:844,height:390})
  await page.goto('file://'+process.cwd()+'/docs/catalog/风起地-角色汇总.html#sumeru')
  const sumeruOrder=levels.filter(l=>l.region==='sumeru').map(l=>[l.unlock,l.code])
  assert.deepEqual(await page.locator('#sumeru tr[data-id]:not([data-kind=留档]):visible').evaluateAll(rows=>rows.map(r=>[r.dataset.id,r.dataset.stage])),sumeruOrder)
  assert.match(await page.locator('#sumeru tr[data-id=candace]').textContent(),/留档/)
  await page.locator('#sumeru tr[data-id=dori] button').click()
  assert.match(await page.textContent('#sheetBody'),/战局紧张度.*产出概率/s)
  assert.equal(await page.locator('.trio figure:visible').count(),3)
  await page.keyboard.press('Escape')
  for(const scene of ['forest','desert']){
    await page.click('[data-scene='+scene+'].plate')
    for(const view of await page.locator('.view-buttons button').all()){
      await view.click()
      assert.ok(await page.locator('.scenePanel img:visible').evaluate(img=>img.naturalWidth>0))
    }
    await page.keyboard.press('Escape')
  }
  await page.goto('file://'+process.cwd()+'/docs/catalog/风起地-角色汇总.html#sumeru-monsters')
  await page.waitForFunction(()=>document.getElementById('beastCount').textContent==='16 种')
  await page.locator('.enemy-title').first().click()
  assert.match(await page.textContent('#beastBody'),/打断.*首遇/)
  await page.keyboard.press('Escape')
  await page.click('#beastViews [data-mode=links]')
  assert.equal(await page.locator('th button[data-mon]').count(),16)
  await page.goto('file://'+process.cwd()+'/archive/design/sumeru/须弥战斗图鉴.html')
  // The original chapter design archive retains Candace.
  const originalNames=sumeruNames.map(s=>s==='多莉'?'坎蒂丝':s)
  assert.deepEqual(await page.locator('.picks .pick').allTextContents(),originalNames.map(s=>s.replace('（守护）','')))
  for(const [i,name] of originalNames.entries()){
    await page.locator('.picks .pick').nth(i).click()
    assert.equal(await page.textContent('.intro h1'),name.replace('（守护）',''))
    assert.ok((await page.textContent('.intro .tag')).includes(sumeruOrder[i][1]))
  }
  assert.deepEqual(errors,[])
  console.log('All six chapters, 54 stages, Fatui, rewards, saved progress, replay, controls and landscape passed.')
 }finally{await browser.close()}
})()
