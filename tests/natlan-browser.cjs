const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {planFor,play}=require('./round.cjs')
const {levels}=require('../rules')
const level=levels.at(-1)

async function checkNatlan(page){
  const saved=await page.evaluate(()=>localStorage.getItem(saveKey))
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,45).map(l=>l.code))))
  await page.reload()
  await page.waitForSelector('#loader',{state:'hidden'})
  assert.equal(await page.evaluate(()=>stage.code),'6-1')
  await page.click('#titleLevels')
  await page.locator('#overlay').getByText('第6章 · 纳塔',{exact:true}).click()
  assert.equal(await page.locator('.choice').count(),9)
  assert.ok(await page.locator('.choice canvas').evaluateAll(cs=>cs.every(c=>c.toDataURL().length>3000)))
  await page.locator('.choice').last().click()
  await page.getByText('波次情报',{exact:true}).click()
  await page.locator('.tabs button').last().click()
  assert.match(await page.textContent('.tabs .current'),/90 只/)
  assert.equal(await page.locator('.routes button').count(),45)
  assert.ok(await page.locator('.routes time').evaluateAll(nodes=>nodes.every(el=>el.textContent.includes(' / ')&&el.scrollWidth<=el.parentElement.clientWidth)))
  await page.locator('.routes button').last().click()
  assert.match(await page.textContent('.tactic'),/赤羽俯冲/)
  assert.ok(await page.evaluate(()=>$('content').scrollWidth<=$('content').clientWidth+1&&$('content').scrollHeight<=$('content').clientHeight+1))
  await page.getByText('返回选人',{exact:true}).click()
  assert.equal(await page.locator('#regionFilter').count(),0)
  assert.equal(await page.locator('[data-pick]:visible').count(),level.roster.length)
  assert.equal(await page.locator('.regionGroup[data-region="natlan"] [data-pick]:visible').count(),8)
  assert.equal(await page.locator('.regionGroup[data-region="other"] [data-pick]:visible').count(),1)
  assert.equal(await page.locator('[data-pick="kachina"]').count(),0)
  const ids=levels.slice(45).map(l=>l.unlock)
  for(const id of ids)await page.locator('[data-pick="'+id+'"]').click()
  await page.click('#confirmTeam')
  assert.deepEqual(await page.evaluate(()=>game.team),ids)
  await page.evaluate(async()=>{
    await Promise.all([...battleImages.values(),battleImage('skirk'),battleImage('kachina'),portraitSheet,islandSheets.abyssMobs].map(img=>img.decode()))
    if(!getComputedStyle($('game')).backgroundImage.includes(stageBackgroundUrl(stage)))throw Error('峡谷背景缺失')
    sound=false
  })
  await page.click('#codex')
  for(const [name,total] of [['大灵显化身',5],['部族勇士',6],['纳塔龙类',6],['深渊魔物',2]]){
    await page.getByText(name,{exact:true}).click()
    const mobs=page.locator('.entries button')
    assert.equal(await mobs.count(),total)
    for(const b of await mobs.all()){
      await b.click()
      assert.match(await page.textContent('article'),/首登 6-/)
      assert.ok(await page.locator('article canvas').evaluate(c=>c.toDataURL().length>3000))
    }
  }
  await page.locator('#overlay').getByText('纳塔',{exact:true}).click()
  const entries=page.locator('.entries button')
  assert.equal(await entries.count(),8)
  for(const entry of await entries.all()){
    await entry.click()
    assert.doesNotMatch(await page.textContent('article'),/undefined|NaN/)
    assert.ok(await page.evaluate(()=>$('content').scrollHeight<=$('content').clientHeight+1&&$('content').scrollWidth<=$('content').clientWidth+1),await entry.textContent())
  }
  await page.locator('#overlay').getByText('其他',{exact:true}).click()
  assert.equal(await page.locator('.entries button').count(),1)
  await page.locator('.entries button').first().click()
  assert.match(await page.textContent('article'),/丝柯克/)
  assert.match(await page.textContent('article'),/从 6-9 起可用/)
  assert.doesNotMatch(await page.textContent('article'),/undefined|NaN/)
  assert.ok(await page.evaluate(()=>$('content').scrollHeight<=$('content').clientHeight+1&&$('content').scrollWidth<=$('content').clientWidth+1),'其他/丝柯克')
  await page.keyboard.press('Escape')
  const viewport=page.viewportSize()
  assert.equal(await page.evaluate(()=>{
    if(!islandSheets.natlanMobs.src.startsWith('data:image/webp'))throw Error('缺失纳塔离线图集')
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=140
    const c=canvas.getContext('2d',{willReadFrequently:true})
    let count=0
    for(const e of Object.values(enemies).filter(e=>e.natlan)){
      const poses=new Set()
      for(const active of [false,true]){
        c.clearRect(0,0,140,140)
        islandPose(c,e.sprite,active,70,136,132,132,true)
        const buf=c.getImageData(0,0,140,140).data
        if(buf.filter((v,i)=>i%4===3&&v>128).length<1600)throw Error(e.name)
        poses.add(canvas.toDataURL())
      }
      count+=poses.size
    }
    return count
  }),38)
  for(const v of [{width:844,height:390},{width:1536,height:864}]){
    await page.setViewportSize(v)
    await page.waitForFunction(()=>Math.abs($('game').getBoundingClientRect().width-Math.min(innerWidth,innerHeight*16/9))<1)
    const cards=page.locator('.card')
    assert.equal(await cards.count(),9)
    assert.ok(await page.evaluate(()=>$('cards').lastChild.getBoundingClientRect().right<=$('remove').getBoundingClientRect().left))
    await cards.last().click()
    assert.equal(await page.evaluate(()=>selected),'skirk')
    await page.keyboard.press('9')
  }
  const seen=await page.evaluate(require('./battleposes.cjs'),[...ids,'kachina'])
  const roster=require('../assets/角色动作清单.json').roster.filter(r=>r.regionKey==='natlan'||r.id==='skirk')
  assert.deepEqual(roster.flatMap(m=>m.frames.map(f=>m.id+'/'+f.action)).filter(k=>!seen.includes(k)),[])
  await page.evaluate(async()=>{
    await Promise.all([...battleImages.values()].map(img=>img.decode()))
    for(const [id,r,c] of [['mavuika',2,5],['kinich',1,1],['kachina',1,5],['ororon',3,2],['citlali',2,1],['chasca',2,2],['xilonen',3,0]]){
      game.add(id,r,c) // Isolated pose fixture, independent of the campaign budget.
    }
    start()
    for(const [r,x] of [[1,5.96],[2,6.6],[3,7.1],[1,7.8],[3,8.4]])Object.assign(game.spawn(r,'rock'),{x,hp:9000,speed:0})
    for(let n=0;n<941;n++){
      animationTime+=1/60;game.tick(1/60);advanceEffects(1/60)
    }
    if(!game.at(2,5).bike.target)throw Error('没有追击目标')
    modal='capture'
    update();draw(game,null,null,0,0)
  })
  const shot=async name=>page.screenshot({path:'/private/tmp/guard-natlan-'+name+'.png'})
  await shot('ride')
  await page.evaluate(()=>game.place('remove',2,5))
  for(const [name,age] of [['back',.4],['rise',.79],['apex',1.22],['dive',1.66],['impact',1.96]]){
    await page.evaluate(age=>{
      advanceEffects(age-Musou.active().age)
      document.body.classList.toggle('musou',Musou.frozen())
      draw(game,null,null,0,0)
    },age)
    await shot(name)
  }
  await page.evaluate(()=>reset(47))
  await page.getByText('波次情报',{exact:true}).click()
  await page.locator('.tabs button').nth(1).click()
  for(const name of ['深邃摹结株','深邃拟覆叶']){
    const chip=page.locator('.routes button').filter({hasText:name})
    assert.equal(await chip.locator('time').textContent(),String(levels[47].waves[1].at(-1)[0]))
    await chip.click()
    assert.match(await page.textContent('.tactic'),/40 点深渊护盾/)
  }
  await page.evaluate(()=>reset(45))
  for(const id of levels[45].recommended)await page.locator('[data-pick="'+id+'"]').click()
  if(levels[45].guardians.length)await page.locator('[data-guard="'+levels[45].guardians.at(-1)+'"]').click()
  await page.click('#confirmTeam')
  await page.addScriptTag({content:play.toString()})
  assert.deepEqual(await page.evaluate(plan=>{
    let seed=2
    game.rng=()=>((seed=seed*16807%2147483647)/2147483647)
    const tick=game.tick.bind(game)
    game.tick=dt=>{
      tick(dt);animationTime+=dt;advanceEffects(dt)
      if(Math.round(game.time*60)%60===0)draw(game,null,null,0,0)
    }
    play(game,plan,stage)
    return [game.state,game.kills]
  },planFor(levels[45])),['won',54])
  await page.waitForSelector('.reward')
  // Exercise every reward and next-stage link without depending on team balance.
  for(const l of levels.slice(46)){
    await page.getByText('进入下一关',{exact:true}).click()
    assert.equal(await page.evaluate(()=>stage.code),l.code)
    await page.click('#clearTeam')
    for(const id of l.recommended)await page.locator('[data-pick="'+id+'"]').click()
    if(l.guardians.length&&(await page.locator('[data-guard="'+l.guardians.at(-1)+'"]').getAttribute('aria-pressed'))!=='true')await page.locator('[data-guard="'+l.guardians.at(-1)+'"]').click()
    await page.click('#confirmTeam')
    assert.deepEqual(await page.evaluate(()=>game.team),l.recommended)
    const kills=await page.evaluate(()=>{
      game.start()
      for(let i=0;i<60*900&&game.state==='running';i++){
        game.tick(1/60)
        advanceEffects(1/60)
        for(const m of game.mobs)if(!m.dead&&game.entered(m)){
          draw(game,null,null,0,0)
          game.hit(m,{damage:5000,element:m.ward?'fire':undefined,antiAir:true})
        }
      }
      return game.kills
    })
    assert.equal(kills,l.waves.flat().length)
    await page.waitForSelector('.reward')
  }
  assert.match(await page.textContent('.reward'),/全部关卡通关/)
  assert.equal(await page.getByText('进入下一关',{exact:true}).count(),0)
  await page.setViewportSize(viewport)
  await page.evaluate(value=>value==null?localStorage.removeItem(saveKey):localStorage.setItem(saveKey,value),saved)
  await page.reload()
  await page.waitForSelector('#loader',{state:'hidden'})
}
module.exports=checkNatlan
async function run(){
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:1536,height:864}})
    const errors=[]
    page.setDefaultTimeout(6000)
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
    await page.context().setOffline(true)
    await page.goto('file://'+process.cwd()+'/风起地.html')
    await checkNatlan(page)
    assert.deepEqual(errors,[])
    console.log('纳塔离线实战、图鉴、横屏、38 帧怪物及终结技检查通过')
  }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
