const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {planFor,play}=require('./round.cjs')
const {levels}=require('../rules')
const level=levels.find(l=>l.code==='6-1')

async function checkNatlan(page){
  const saved=await page.evaluate(()=>localStorage.getItem(saveKey))
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,45).map(l=>l.code))))
  await page.reload()
  await page.waitForSelector('#loader',{state:'hidden'})
  assert.equal(await page.evaluate(()=>stage.code),'6-1')
  await page.getByText('选择关卡',{exact:true}).click()
  await page.getByText('第6章 · 纳塔',{exact:true}).click()
  await page.locator('.choice').click()
  assert.equal(await page.locator('#regionFilter').count(),0)
  assert.equal(await page.locator('[data-pick]:visible').count(),level.roster.length)
  assert.equal(await page.locator('.regionGroup[data-region="natlan"] [data-pick]:visible').count(),9)
  await page.getByText('推荐阵容',{exact:true}).click()
  await page.click('#confirmTeam')
  assert.deepEqual(await page.evaluate(()=>game.team),level.recommended)
  await page.evaluate(async()=>{
    await Promise.all([...battleImages.values(),islandSheets.natlanUnits].map(img=>img.decode()))
    if(!getComputedStyle($('game')).backgroundImage.includes(stageBackgroundUrl(stage)))throw Error('峡谷背景缺失')
    sound=false
  })
  await page.click('#codex')
  await page.getByText('纳塔',{exact:true}).click()
  const entries=page.locator('.entries button')
  assert.equal(await entries.count(),9)
  for(const entry of await entries.all()){
    await entry.click()
    assert.doesNotMatch(await page.textContent('article'),/undefined|NaN/)
    assert.ok(await page.evaluate(()=>$('content').scrollHeight<=$('content').clientHeight+1&&$('content').scrollWidth<=$('content').clientWidth+1),await entry.textContent())
  }
  await page.keyboard.press('Escape')
  const viewport=page.viewportSize()
  for(const v of [{width:844,height:390},{width:1536,height:864}]){
    await page.setViewportSize(v)
    await page.waitForFunction(()=>{
      const r=$('game').getBoundingClientRect()
      return Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1
    })
    const cards=page.locator('.card')
    assert.equal(await cards.count(),9)
    assert.ok(await page.evaluate(()=>$('cards').lastChild.getBoundingClientRect().right<=$('remove').getBoundingClientRect().left))
    await cards.last().click()
    assert.equal(await page.evaluate(()=>selected),'chasca')
    await page.keyboard.press('9')
  }
  const seen=await page.evaluate(require('./battleposes.cjs'),level.recommended)
  const roster=require('../assets/角色动作清单.json').roster.filter(r=>r.code==='6-1')
  assert.deepEqual(roster.flatMap(m=>m.frames.map(f=>m.id+'/'+f.action)).filter(k=>!seen.includes(k)),[])
  await page.evaluate(async()=>{
    await Promise.all([...battleImages.values()].map(img=>img.decode()))
    for(const [id,r,c] of [['mavuika',2,5],['kinich',1,1],['kachina',1,5],['ororon',3,2],['citlali',2,1],['chasca',2,2],['xilonen',3,0]]){
      const err=game.place(id,r,c)
      if(err)throw Error(err)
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
  await page.evaluate(()=>reset(levelIndex))
  await page.getByText('推荐阵容',{exact:true}).click()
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
  },planFor(level)),['won',27])
  await page.waitForSelector('.reward')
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
    console.log('纳塔离线实战、图鉴、横屏、30 帧及终结技检查通过')
  }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
