// Offline end-to-end verification for the start menu UI, state transitions, and responsive layout.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright')

async function checkLayout(page,label){
  const report=await page.evaluate(()=>{
    const screen=$('titleScreen')
    const r=$('game').getBoundingClientRect()
    const issues=[]
    for(const node of screen.querySelectorAll('#titleProgress,#titleSound,#titleStart,#titleLevels,#titleCodex,.titleNation,#titleStageCard')){
      const rect=node.getBoundingClientRect()
      if(!rect.width)continue
      if(rect.left<r.left-.5||rect.right>r.right+.5||rect.top<r.top-.5||rect.bottom>r.bottom+.5){
        issues.push((node.id||node.className)+' clipped')
      }
    }
    const hero=document.querySelector('.titleHero').getBoundingClientRect()
    const footer=document.querySelector('.titleFooter').getBoundingClientRect()
    if(hero.bottom>footer.top+1)issues.push('titleHero overlaps titleFooter')
    const nations=document.querySelector('.titleNations').getBoundingClientRect()
    const stageCard=$('titleStageCard').getBoundingClientRect()
    if(nations.right>stageCard.left+1)issues.push('titleNations overlaps titleStageCard')
    return {visible:!screen.hidden&&document.body.classList.contains('title-screen'),issues}
  })
  assert.equal(report.visible,true,label+' visible')
  assert.deepEqual(report.issues,[],label+' layout issues')
}

async function run(){
  const browser=await chromium.launch()
  try{
    const context=await browser.newContext({viewport:{width:1536,height:864}})
    await context.setOffline(true)
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const errors=[],remote=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url())})

    await page.goto('file://'+path.join(process.cwd(),'风起地.html'))
    await page.waitForSelector('#loader',{state:'hidden'})
    await page.waitForTimeout(300)

    // 1. Fresh save state & embedded assets/canvas rendering.
    assert.equal(await page.evaluate(()=>modal),'title')
    await checkLayout(page,'fresh-1536x864')
    const assets=await page.evaluate(()=>{
      const bg=getComputedStyle(document.querySelector('.titleBackdrop')).backgroundImage
      const heroCanvas=$('titleHeroCanvas')
      const heroPx=heroCanvas.getContext('2d').getImageData(0,0,heroCanvas.width,heroCanvas.height).data
      const fxCanvas=$('titleFx')
      const fxPx=fxCanvas.getContext('2d').getImageData(0,0,fxCanvas.width,fxCanvas.height).data
      return {
        embedded:bg.startsWith('url("data:image/webp;base64,'),
        heroNonEmpty:heroPx.some((v,i)=>i%4===3&&v>200),
        fxNonEmpty:fxPx.some((v,i)=>i%4===3&&v>10),
        cta:document.getElementById('titleStartLabel').textContent,
        badge:document.getElementById('titleStartBadge').textContent,
        progress:document.getElementById('titleProgressText').textContent,
        stageName:document.getElementById('titleStageName').textContent
      }
    })
    assert.equal(assets.embedded,true,'title.webp must be embedded as data URI')
    assert.equal(assets.heroNonEmpty,true,'titleHeroCanvas must render hero portrait')
    assert.equal(assets.fxNonEmpty,true,'titleFx canvas must render atmosphere particles')
    assert.equal(assets.cta,'开始游戏')
    assert.equal(assets.badge,'1-1')
    assert.equal(assets.progress,'通关 0 / 54')
    assert.match(assets.stageName,/^1-1 /)

    // 2. Codex & Levels overlays open cleanly over title and Escape returns to title.
    await page.click('#titleCodex')
    await page.waitForFunction(()=>modal==='codex')
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))

    await page.click('#titleLevels')
    await page.waitForFunction(()=>modal==='levels')
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))

    // 3. Clicking nation pill jumps straight to that chapter, entering 3-1 team deck -> 主菜单 returns.
    await page.click('.titleNation[data-chapter="2"]')
    await page.waitForFunction(()=>modal==='levels')
    assert.equal(await page.locator('#overlay .tabs .current').textContent(),'第3章 · 稻妻')
    await page.locator('#overlay .choice').first().click()
    await page.waitForFunction(()=>modal==='team'&&stage.code==='3-1'&&document.body.classList.contains('team-select'))
    await page.locator('#deckNav button').filter({hasText:'主菜单'}).click()
    await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))

    // 4. Sound toggle synchronizes between title screen and in-game HUD.
    assert.equal(await page.evaluate(()=>sound),true)
    await page.click('#titleSound')
    assert.equal(await page.evaluate(()=>sound),false)
    assert.equal(await page.evaluate(()=>getComputedStyle($('mute')).display),'inline')
    await page.click('#titleSound')
    assert.equal(await page.evaluate(()=>sound),true)
    assert.equal(await page.evaluate(()=>getComputedStyle($('mute')).display),'none')

    // 5. Enter / Space shortcuts enter game (when focus is not on a secondary button); Pause -> 返回主菜单 returns to title.
    await page.evaluate(()=>document.activeElement?.blur?.())
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>!modal&&!document.body.classList.contains('title-screen')&&stage.code==='1-1')
    await page.click('#pause')
    await page.waitForFunction(()=>modal==='pause')
    await page.locator('#overlay footer button').filter({hasText:'返回主菜单'}).click()
    await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))

    await page.evaluate(()=>document.activeElement?.blur?.())
    await page.keyboard.press('Space')
    await page.waitForFunction(()=>!modal&&!document.body.classList.contains('title-screen'))
    await page.click('#pause')
    await page.locator('#overlay footer button').filter({hasText:'返回主菜单'}).click()
    await page.waitForFunction(()=>modal==='title'&&document.body.classList.contains('title-screen'))

    // 6. Mid-progress save (27/54) -> 继续征程 / 4-1 / 3 completed chapters / 须弥 active.
    await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,27).map(l=>l.code))))
    await page.reload()
    await page.waitForSelector('#loader',{state:'hidden'})
    await page.waitForTimeout(200)
    const mid=await page.evaluate(()=>({
      cta:$('titleStartLabel').textContent,
      badge:$('titleStartBadge').textContent,
      progress:$('titleProgressText').textContent,
      complete:document.querySelectorAll('.titleNation.complete').length,
      activeName:document.querySelector('.titleNation.active span')?.textContent
    }))
    assert.deepEqual(mid,{cta:'继续征程',badge:'4-1',progress:'通关 27 / 54',complete:3,activeName:'须弥'})

    // Mobile landscape & portrait mask checks on mid-progress state.
    await page.setViewportSize({width:844,height:390})
    await page.waitForFunction(()=>document.body.dataset.hud==='narrow')
    await page.waitForTimeout(150)
    await checkLayout(page,'mid-844x390')
    await page.setViewportSize({width:390,height:844})
    await page.waitForFunction(()=>document.body.dataset.orientation==='portrait'&&!$('rotateMask').hidden)
    await page.setViewportSize({width:1536,height:864})
    await page.waitForFunction(()=>document.body.dataset.orientation==='landscape'&&$('rotateMask').hidden)

    // 7. Full clear save (54/54) -> 重温征程 / 全通关 / 6 completed chapters.
    await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.map(l=>l.code))))
    await page.reload()
    await page.waitForSelector('#loader',{state:'hidden'})
    await page.waitForTimeout(200)
    const all=await page.evaluate(()=>({
      cta:$('titleStartLabel').textContent,
      badge:$('titleStartBadge').textContent,
      progress:$('titleProgressText').textContent,
      complete:document.querySelectorAll('.titleNation.complete').length
    }))
    assert.deepEqual(all,{cta:'重温征程',badge:'全通关',progress:'通关 54 / 54',complete:6})

    assert.deepEqual(remote,[],'Unexpected network requests: '+remote.join(','))
    assert.deepEqual(errors,[],'Page errors: '+errors.join('; '))
    console.log('开始菜单离线端到端验收全部通过（初始态/进度态/全通态/弹窗往返/六国徽章/快捷键/静音同步/横竖屏）')
  }finally{
    await browser.close()
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
