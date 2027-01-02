// Offline end-to-end verification for Direction A 「提瓦特旅途星图」 level select UI
// across Desktop, Ultrawide, Pad (iPad 4:3 / Air), and Phone Landscape viewports.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')

const SHOT_DIR=process.env.LEVELSELECT_SHOT_DIR||null
if(SHOT_DIR)fs.mkdirSync(SHOT_DIR,{recursive:true})

async function waitForStage(page,width,height){
  await page.setViewportSize({width,height})
  await page.waitForFunction(({w,h})=>{
    const r=$('game').getBoundingClientRect()
    const wantW=Math.min(w,h*16/9)
    const wantH=Math.min(h,w*9/16)
    return Math.abs(r.width-wantW)<1&&Math.abs(r.height-wantH)<1
  },{w:width,h:height})
  await page.waitForTimeout(120)
}

function overlaps(a,b,pad=1){
  return !(a.right<=b.left+pad||a.left>=b.right-pad||a.bottom<=b.top+pad||a.top>=b.bottom-pad)
}

async function checkLayout(page,label,{isPhone=false}={}){
  const report=await page.evaluate(()=>{
    const modal=$('modal')
    const mr=modal.getBoundingClientRect()
    const shell=document.querySelector('.lsShell')
    const mapPane=document.querySelector('.lsMapPane').getBoundingClientRect()
    const drawer=document.querySelector('.lsDrawer').getBoundingClientRect()
    const cta=document.querySelector('.lsStartBtn').getBoundingClientRect()
    const footer=document.querySelector('#modal[data-mode=levels] > footer').getBoundingClientRect()
    const back=document.querySelector('#modal[data-mode=levels] > footer button:last-child').getBoundingClientRect()
    const nodes=[...document.querySelectorAll('.lsShell .choice')].map(el=>{
      const r=el.getBoundingClientRect()
      const avatar=el.querySelector('.lsAvatarBox').getBoundingClientRect()
      const star=el.querySelector('.lsStar').getBoundingClientRect()
      const canvas=el.querySelector('canvas')
      return {
        text:el.querySelector('strong b').textContent,
        r:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height},
        avatar:{left:avatar.left,right:avatar.right,top:avatar.top,bottom:avatar.bottom,width:avatar.width,height:avatar.height},
        starY:(star.top+star.bottom)/2,
        centerY:(r.top+r.bottom)/2,
        canvasLen:canvas.toDataURL().length
      }
    })
    const heroCanvas=$('lsHeroCanvas')
    const heroLen=heroCanvas?heroCanvas.toDataURL().length:0
    const bgImg=getComputedStyle(shell.querySelector('.lsBg')).backgroundImage
    const tabBtns=[...shell.querySelectorAll('.tabs button')]
    const tabTexts=tabBtns.map(b=>b.textContent)
    const tabsRect=shell.querySelector('.tabs').getBoundingClientRect()
    const scrollInfo={
      drawerScrollW:shell.querySelector('.lsDrawerScroll').scrollWidth,
      drawerClientW:shell.querySelector('.lsDrawerScroll').clientWidth,
      shellScrollW:shell.scrollWidth,
      shellClientW:shell.clientWidth,
      winScrollX:window.scrollX,
      contentScrollLeft:$('content').scrollLeft,
      innerW:window.innerWidth
    }
    return {
      tier:document.body.dataset.tier,
      hud:document.body.dataset.hud,
      layout:shell.dataset.layout,
      mr:{left:mr.left,right:mr.right,top:mr.top,bottom:mr.bottom,width:mr.width,height:mr.height},
      mapPane:{left:mapPane.left,right:mapPane.right,top:mapPane.top,bottom:mapPane.bottom},
      drawer:{left:drawer.left,right:drawer.right,top:drawer.top,bottom:drawer.bottom},
      cta:{left:cta.left,right:cta.right,top:cta.top,bottom:cta.bottom,width:cta.width,height:cta.height},
      footer:{left:footer.left,right:footer.right,top:footer.top,bottom:footer.bottom},
      back:{left:back.left,right:back.right,top:back.top,bottom:back.bottom,width:back.width,height:back.height},
      tabsRect:{left:tabsRect.left,right:tabsRect.right,top:tabsRect.top,bottom:tabsRect.bottom},
      nodes,
      heroLen,
      bgEmbedded:bgImg.startsWith('url("data:image/'),
      tabTexts,
      scrollInfo
    }
  })

  assert.equal(report.nodes.length,9,`${label}: must have 9 nodes`)
  assert.equal(report.bgEmbedded,true,`${label}: backdrop must be embedded data URI`)
  assert.ok(report.heroLen>5000,`${label}: #lsHeroCanvas must be rendered (${report.heroLen})`)
  assert.deepEqual(report.tabTexts,['第1章 · 蒙德','第2章 · 璃月','第3章 · 稻妻','第4章 · 须弥','第5章 · 枫丹','第6章 · 纳塔'],`${label}: exact chapter tab labels`)

  // Zero horizontal overflow & dead-center stage (no ancestor scroll drift)
  assert.ok(report.scrollInfo.shellScrollW<=report.scrollInfo.shellClientW+2,`${label}: shell horizontal overflow`)
  assert.ok(report.scrollInfo.drawerScrollW<=report.scrollInfo.drawerClientW+2,`${label}: drawer horizontal overflow`)
  assert.equal(report.scrollInfo.winScrollX,0,`${label}: window scrolled horizontally`)
  assert.equal(report.scrollInfo.contentScrollLeft,0,`${label}: #content scrolled horizontally`)
  const modalCenterX=(report.mr.left+report.mr.right)/2
  assert.ok(Math.abs(modalCenterX-report.scrollInfo.innerW/2)<2,`${label}: #modal off-center (${modalCenterX} vs ${report.scrollInfo.innerW/2})`)

  // CTA and back button strictly inside #modal
  assert.ok(report.cta.left>=report.mr.left-1&&report.cta.right<=report.mr.right+1&&report.cta.bottom<=report.mr.bottom+1,`${label}: CTA clipped`)
  assert.ok(report.back.left>=report.mr.left-1&&report.back.right<=report.mr.right+1&&report.back.top>=report.mr.top-1,`${label}: back button clipped`)
  assert.ok(report.footer.left>=report.mr.left-1&&report.footer.right<=report.mr.right+1&&report.footer.top>=report.mr.top-1,`${label}: footer buttons clipped`)
  assert.ok(report.tabsRect.right<=report.footer.left+1,`${label}: tabs overlap footer buttons (${report.tabsRect.right.toFixed(1)} vs ${report.footer.left.toFixed(1)})`)

  // Every node rendered, inside map pane, diamond star centered vertically, zero overlap
  for(const n of report.nodes){
    assert.ok(n.canvasLen>3000,`${label} ${n.text}: portrait canvas empty (${n.canvasLen})`)
    assert.ok(Math.abs(n.starY-n.centerY)<4,`${label} ${n.text}: diamond star not vertically centered (${n.starY} vs ${n.centerY})`)
    assert.ok(n.r.left>=report.mapPane.left-12&&n.r.right<=report.mapPane.right+12,`${label} ${n.text}: clipped horizontally in mapPane`)
    assert.ok(n.r.top>=report.mapPane.top-8&&n.r.bottom<=report.mapPane.bottom+8,`${label} ${n.text}: clipped vertically in mapPane`)
    if(isPhone){
      assert.ok(n.r.width>=44&&n.r.height>=44,`${label} ${n.text}: phone tap target < 44px (${n.r.width.toFixed(1)}×${n.r.height.toFixed(1)})`)
    }
  }
  for(let i=0;i<report.nodes.length;i++){
    for(let j=i+1;j<report.nodes.length;j++){
      const a=report.nodes[i],b=report.nodes[j]
      assert.equal(overlaps(a.avatar,b.avatar,0),false,`${label}: avatars overlap ${a.text} vs ${b.text}`)
      assert.equal(overlaps(a.r,b.r,6),false,`${label}: nodes overlap ${a.text} vs ${b.text}`)
    }
  }
  return report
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

    // Unlock up to 5-3 so Fontaine shows cleared (5-1~5-3), current target (5-4), boss (5-9).
    await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,39).map(l=>l.code))))
    await page.reload()
    await page.waitForSelector('#loader',{state:'hidden'})
    await page.click('#titleLevels')
    await page.waitForFunction(()=>modal==='levels')
    await page.waitForTimeout(250)

    // 1. Desktop 1536x864 — Fontaine 5-4 & Sumeru 4-1/4-6
    const desktop=await checkLayout(page,'desktop-fontaine-1536x864')
    assert.equal(desktop.tier,'desktop')
    assert.equal(desktop.layout,'wide')
    assert.equal(await page.textContent('.lsStageTitle'),'发条共振')
    assert.match(await page.textContent('.lsUnlockBadge'),/本关登场/)
    assert.doesNotMatch(await page.textContent('.lsUnlockBadge'),/首通解锁/)
    assert.match(await page.textContent('.lsStats'),/出战席位/)
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-desktop-fontaine.png')})

    // Guardian stage check (5-7 Clorinde)
    await page.locator('.lsShell .choice').nth(6).hover()
    await page.waitForTimeout(100)
    assert.match(await page.textContent('.lsUnlockBadge'),/克洛琳德/)
    assert.match(await page.textContent('.lsUnlockBadge'),/守护 · 不占出战位/)

    // Hover back to 5-4
    await page.locator('.lsShell .choice').nth(3).hover()
    await page.waitForTimeout(100)

    // Sumeru chapter: 4-1 forest vs 4-6 desert transition
    await page.locator('.lsShell .tabs button').filter({hasText:'第4章 · 须弥'}).click()
    await page.waitForTimeout(200)
    await checkLayout(page,'desktop-sumeru-1536x864')
    assert.equal(await page.locator('.choice').filter({hasText:'雨林'}).count(),4)
    assert.equal(await page.locator('.choice').filter({hasText:'沙漠'}).count(),5)
    await page.locator('.lsShell .choice').nth(0).hover()
    await page.waitForTimeout(160)
    const forestMeta=await page.evaluate(()=>({
      bg:document.body.dataset.levelBg,
      nation:getComputedStyle(document.querySelector('.lsShell')).getPropertyValue('--nation').trim()
    }))
    await page.locator('.lsShell .choice').nth(5).hover()
    await page.waitForTimeout(160)
    const desertMeta=await page.evaluate(()=>({
      bg:document.body.dataset.levelBg,
      nation:getComputedStyle(document.querySelector('.lsShell')).getPropertyValue('--nation').trim()
    }))
    assert.equal(forestMeta.bg,'forest')
    assert.equal(desertMeta.bg,'desert')
    assert.notEqual(forestMeta.nation,desertMeta.nation,'Sumeru desert must shift --nation accent')
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-desktop-sumeru-desert.png')})

    // Switch back to Fontaine for multi-viewport checks
    await page.locator('.lsShell .tabs button').filter({hasText:'第5章 · 枫丹'}).click()
    await page.waitForTimeout(180)

    // 2. Ultrawide 2560x1080
    await waitForStage(page,2560,1080)
    await checkLayout(page,'ultrawide-2560x1080')

    // 3. Pad 4:3 (1024x768) & Pad Air (1180x820)
    await waitForStage(page,1024,768)
    const pad43=await checkLayout(page,'pad-1024x768')
    assert.equal(pad43.tier,'pad')
    assert.equal(pad43.layout,'wide')
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-pad-1024x768.png')})

    await waitForStage(page,1180,820)
    const padAir=await checkLayout(page,'pad-1180x820')
    assert.equal(padAir.tier,'pad')

    // 4. Phone Landscape (844x390 & 667x375)
    await waitForStage(page,844,390)
    const ph844=await checkLayout(page,'phone-844x390',{isPhone:true})
    assert.equal(ph844.hud,'narrow')
    assert.equal(ph844.layout,'narrow')
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-phone-844x390.png')})

    await page.locator('.lsShell .tabs button').filter({hasText:'第4章 · 须弥'}).click()
    await page.waitForTimeout(200)
    await page.locator('.lsShell .choice').nth(5).focus()
    await page.waitForTimeout(180)
    await checkLayout(page,'phone-sumeru-844x390',{isPhone:true})
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-phone-sumeru-844x390.png')})

    await page.locator('.lsShell .tabs button').filter({hasText:'第5章 · 枫丹'}).click()
    await waitForStage(page,667,375)
    const ph667=await checkLayout(page,'phone-667x375',{isPhone:true})
    assert.equal(ph667.hud,'narrow')
    assert.equal(ph667.layout,'narrow')
    if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,'levelselect-phone-667x375.png')})

    // 5. Keyboard navigation: ArrowRight / ArrowLeft / Q / E / Escape
    await waitForStage(page,1536,864)
    const beforeKey=await page.textContent('.lsCodePill')
    await page.keyboard.press('ArrowRight')
    assert.notEqual(await page.textContent('.lsCodePill'),beforeKey,'ArrowRight moves stage')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.textContent('.lsCodePill'),beforeKey,'ArrowLeft moves back')
    await page.keyboard.press('KeyE')
    assert.match(await page.textContent('.lsShell .tabs .current'),/第6章/)
    await page.keyboard.press('KeyQ')
    assert.match(await page.textContent('.lsShell .tabs .current'),/第5章/)

    // 6. Touch simulation: first tap previews without entering, second tap enters
    await page.evaluate(()=>{
      const node=document.querySelectorAll('.lsShell .choice')[0]
      node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}))
      node.click()
    })
    assert.equal(await page.evaluate(()=>modal),'levels','first touch tap previews')
    assert.equal(await page.textContent('.lsCodePill'),'5-1')
    await page.evaluate(()=>{
      const node=document.querySelectorAll('.lsShell .choice')[0]
      node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}))
      node.click()
    })
    await page.waitForFunction(()=>modal==='team'&&stage.code==='5-1')

    // 7. In-battle switchAlert & "继续当前战局" CTA
    await page.evaluate(()=>{
      reset(0)
      game.place('ember',2,1)
    })
    await page.click('#level')
    await page.waitForFunction(()=>modal==='levels')
    assert.equal(await page.textContent('.lsStartBtn span'),'继续当前战局')
    assert.equal(await page.locator('.lsSwitchAlert').isVisible(),false)
    await page.locator('.lsShell .choice').nth(2).hover()
    await page.waitForTimeout(80)
    assert.equal(await page.locator('.lsSwitchAlert').isVisible(),true,'switchAlert visible when previewing another stage mid-battle')
    assert.equal(await page.textContent('.lsStartBtn span'),'重置并进入')
    await page.locator('.lsShell .choice').nth(0).hover()
    await page.waitForTimeout(80)
    await page.click('.lsStartBtn')
    await page.waitForFunction(()=>!modal&&stage.code==='1-1'&&game.units.length===1)

    // 8. Escape closes modal cleanly and clears body[data-level-bg]
    await page.click('#level')
    await page.waitForFunction(()=>modal==='levels'&&!!document.body.dataset.levelBg)
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>!modal&&!document.body.dataset.levelBg)

    assert.deepEqual(errors,[])
    assert.deepEqual(remote,[])
    console.log('关卡星图（桌面/超宽/iPad/手机横屏/触控/键盘/战中警告）验收全部通过')
  }finally{
    await browser.close()
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
