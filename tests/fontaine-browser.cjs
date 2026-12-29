// Offline artwork, chapter selection and saved progress, independent of the autoplay script.
const assert=require('node:assert/strict')
module.exports=async function checkFontaine(page){
  const saved=await page.evaluate(()=>localStorage.getItem(saveKey))
  await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify([...Rules.levels.slice(0,36).map(l=>l.code),'5-1-测试'])))
  await page.reload()
  await page.waitForSelector('#loader',{state:'hidden'})
  assert.equal(await page.evaluate(()=>stage.code),'5-1')
  await page.getByText('选择关卡',{exact:true}).click()
  assert.equal(await page.locator('.choice').count(),9)
  const order=['夏洛蒂','林尼','芙宁娜','娜维娅','夏沃蕾','阿蕾奇诺','克洛琳德','希格雯','那维莱特']
  const labels=await page.locator('.choice small').allTextContents()
  for(const [i,name] of order.entries())assert.ok(labels[i].includes(name),labels[i])
  await page.locator('.choice').last().click()
  await page.getByText('波次情报',{exact:true}).click()
  assert.match(await page.textContent('#modalTitle'),/5-9/)
  await page.locator('.tabs button').last().click()
  assert.equal(await page.locator('.routes button').count(),48)
  assert.equal(await page.locator('.routes .air').count(),0)
  await page.locator('.routes button[title="浊水喷吐幻灵"]').first().click()
  assert.match(await page.textContent('.tactic'),/永久自挂水.*免疫水伤/)
  await page.locator('.routes button').last().click()
  assert.doesNotMatch(await page.textContent('.tactic'),/undefined|NaN/)
  assert.ok(await page.evaluate(()=>$('content').scrollWidth<=$('content').clientWidth+1))
  await page.getByText('返回选人',{exact:true}).click()
  for(const id of await page.evaluate(()=>stage.recommended))await page.locator('[data-pick="'+id+'"]').click()
  await page.click('#confirmTeam')
  await page.click('#codex')
  for(const name of ['枫丹生灵','枫丹机关']){
    await page.getByText(name,{exact:true}).click()
    await page.locator('.entries button').last().click()
    assert.ok(await page.evaluate(()=>$('content').scrollWidth<=$('content').clientWidth+1&&$('content').scrollHeight<=$('content').clientHeight+1))
  }
  await page.keyboard.press('Escape')
  assert.deepEqual(await page.evaluate(()=>{
    const g=new Engine.Game(effect,()=>.5,stage)
    g.chooseTeam(stage.recommended,null)
    g.start()
    const m=Object.assign(g.spawn(2,'taintedCrusher'),{x:5})
    g.hit(m,{element:'water',amount:1,damage:500})
    g.hit(m,{element:'fire',amount:10,damage:20})
    draw(g,null,null,0,0)
    const result=[m.aura,m.hp,fx.some(f=>f.data?.immune&&f.data.damage===0)]
    fx.length=0
    return result
  }),['water',1174,true])
  const count=await page.evaluate(async()=>{
    const img=islandSheets.fontaineMobs
    await img.decode()
    if(!img.src.startsWith('data:image/webp')||!getComputedStyle($('game')).backgroundImage.includes(stageBackgroundUrl(stage)))throw Error('枫丹资源未内嵌')
    const canvas=document.createElement('canvas')
    canvas.width=360;canvas.height=320
    const c=canvas.getContext('2d',{willReadFrequently:true})
    let count=0
    for(const [key,e] of Object.entries(enemies)){
      if(!e.fontaine)continue
      for(const active of [false,true]){
        c.clearRect(0,0,360,320)
        islandPose(c,key,active,180,310,294,334,true)
        const pixels=c.getImageData(0,0,360,320).data
        if(!pixels.some((v,i)=>i%4===3&&v>240))throw Error('缺图 '+key)
        count++
      }
    }
    return count
  })
  assert.equal(count,30)
  await page.evaluate(value=>value==null?localStorage.removeItem(saveKey):localStorage.setItem(saveKey,value),saved)
  await page.reload()
  await page.waitForSelector('#loader',{state:'hidden'})
}

// Run the chapter independently of earlier campaign checks.
async function runChapter(){
  const {chromium}=require('playwright')
  const {levels}=require('../rules')
  const {planFor,play}=require('./round.cjs')
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.context().setOffline(true)
    await page.goto('file://'+process.cwd()+'/风起地.html')
    await module.exports(page)
    await page.addScriptTag({content:play.toString()})
    for(const [i,l] of levels.entries()){
      if(l.region!=='fontaine')continue
      await page.evaluate(index=>reset(index),i)
      for(const id of l.recommended)await page.locator('[data-pick="'+id+'"]').click()
      await page.click('#confirmTeam')
      const result=await page.evaluate(async plan=>{
        sound=false
        let seed=2
        game.rng=()=>((seed=seed*16807%2147483647)/2147483647)
        await Promise.all([...battleImages.values()].map(i=>i.decode()))
        const tick=game.tick.bind(game),drawn=new Set()
        game.tick=dt=>{
          tick(dt)
          animationTime+=dt
          advanceEffects(dt)
          for(const m of game.mobs){
            const phase=m.kind+(m.cast?'cast':m.strikeUntil>game.time?'hit':m.biting?'bite':'walk')
            if(drawn.has(phase))continue
            drawn.add(phase)
            draw(game,null,null,0,0)
          }
        }
        play(game,plan,stage)
        fx.length=0
        return game.state
      },planFor(l))
      assert.equal(result,'won',l.code)
      await page.waitForSelector('.reward')
    }
    assert.match(await page.textContent('.reward'),/枫丹全章通关/)
    assert.deepEqual(errors,[])
    console.log('枫丹九关离线横屏检查通过')
  }finally{await browser.close()}
}
if(require.main===module)runChapter().catch(e=>{console.error(e);process.exitCode=1})
