const assert = require('node:assert/strict')
const path = require('node:path')
const { chromium } = require('playwright')

async function checkViewport(page, shotDir) {
  // 1. Viewport meta tag & anti-zoom attributes.
  const metaContent = await page.getAttribute('meta[name="viewport"]', 'content')
  for (const token of ['width=device-width', 'initial-scale=1', 'maximum-scale=1', 'minimum-scale=1', 'user-scalable=no', 'viewport-fit=cover']) {
    assert.ok(metaContent.includes(token), 'Missing viewport token: ' + token)
  }

  // 2. Computed CSS touch-action / overscroll-behavior on body, scrollable panes, and canvas.
  const cssChecks = await page.evaluate(() => {
    const body = getComputedStyle(document.body)
    const field = getComputedStyle(document.getElementById('field'))
    const content = getComputedStyle(document.getElementById('content'))
    return {
      bodyTouch: body.touchAction,
      bodyOverscroll: body.overscrollBehavior,
      fieldTouch: field.touchAction,
      contentTouch: content.touchAction,
    }
  })
  assert.equal(cssChecks.bodyTouch, 'none')
  assert.equal(cssChecks.bodyOverscroll, 'none')
  assert.equal(cssChecks.fieldTouch, 'none')
  assert.equal(cssChecks.contentTouch, 'pan-y')

  // 3. Event prevention: gesture*, multi-touch, ctrl+wheel prevented; 1-finger touch and plain wheel allowed.
  const eventChecks = await page.evaluate(() => {
    const makeTouch = id => ({ identifier: id, target: document.body, clientX: 100 + id * 40, clientY: 100 })
    const dispatch = (type, init = {}) => {
      const e = new Event(type, { bubbles: true, cancelable: true })
      Object.assign(e, init)
      document.dispatchEvent(e)
      return e.defaultPrevented
    }
    const dispatchWheel = ctrlKey => {
      const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 50, ctrlKey })
      document.dispatchEvent(e)
      return e.defaultPrevented
    }
    return {
      gestureStart: dispatch('gesturestart'),
      gestureChange: dispatch('gesturechange'),
      gestureEnd: dispatch('gestureend'),
      twoTouchStart: dispatch('touchstart', { touches: [makeTouch(1), makeTouch(2)] }),
      twoTouchMove: dispatch('touchmove', { touches: [makeTouch(1), makeTouch(2)] }),
      oneTouchStart: dispatch('touchstart', { touches: [makeTouch(1)] }),
      oneTouchMove: dispatch('touchmove', { touches: [makeTouch(1)] }),
      ctrlWheel: dispatchWheel(true),
      plainWheel: dispatchWheel(false),
    }
  })
  assert.equal(eventChecks.gestureStart, true)
  assert.equal(eventChecks.gestureChange, true)
  assert.equal(eventChecks.gestureEnd, true)
  assert.equal(eventChecks.twoTouchStart, true)
  assert.equal(eventChecks.twoTouchMove, true)
  assert.equal(eventChecks.oneTouchStart, false)
  assert.equal(eventChecks.oneTouchMove, false)
  assert.equal(eventChecks.ctrlWheel, true)
  assert.equal(eventChecks.plainWheel, false)

  // Unlock all stages for testing multi-nation team modal as well.
  const saved = await page.evaluate(() => localStorage.getItem(saveKey))
  await page.evaluate(() => localStorage.setItem(saveKey, JSON.stringify(Rules.levels.slice(0, 45).map(l => l.code))))
  await page.reload()
  await page.waitForSelector('#loader', { state: 'hidden' })

  // Move to 1-1 for battle coordinate and HUD layout checks.
  await page.evaluate(() => reset(0))

  // 4. Full-screen landscape adaptation across aspect ratios (4:3, 16:9, narrow, 19.5:9, 21:9).
  const landscapeSizes = [
    [1024, 768, 'wide'],
    [1536, 864, 'wide'],
    [800, 450, 'wide'],
    [799, 450, 'narrow'],
    [844, 390, 'narrow'],
    [932, 430, 'narrow'],
    [2560, 1080, 'wide'],
  ]
  for (const [width, height, wantHud] of landscapeSizes) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(({ w, h }) => {
      const r = $('game').getBoundingClientRect()
      return Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1
    }, { w: width, h: height })

    const info = await page.evaluate(() => {
      const r = $('game').getBoundingClientRect()
      const issues = []
      const hudSel = '#level,#wave,nav,#wallet,.card,#remove,#start,#notice'
      for (const node of document.querySelectorAll(hudSel)) {
        const rect = node.getBoundingClientRect()
        if (!rect.width) continue
        if (rect.left < -0.5 || rect.right > innerWidth + 0.5 || rect.top < -0.5 || rect.bottom > innerHeight + 0.5) {
          issues.push((node.id || node.className) + ' out of viewport')
        }
      }
      const wave = $('wave').getBoundingClientRect()
      const nav = document.querySelector('nav').getBoundingClientRect()
      if (wave.right > nav.left + 0.5) issues.push('wave overlaps nav')
      const notice = $('notice').getBoundingClientRect()
      const fieldRect = field.getBoundingClientRect()
      if (notice.width && notice.bottom > fieldRect.top + fieldRect.height * (stageOffsetY + 218) / stageH + 0.5) {
        issues.push('notice overlaps board')
      }
      return {
        gameW: r.width,
        gameH: r.height,
        innerW: innerWidth,
        innerH: innerHeight,
        orientation: document.body.dataset.orientation,
        maskHidden: $('rotateMask').hidden,
        hud: document.body.dataset.hud,
        fieldW: field.width,
        fieldH: field.height,
        wantFieldW: Math.round(stageW * STAGE_DPR),
        wantFieldH: Math.round(stageH * STAGE_DPR),
        issues,
      }
    })
    assert.ok(Math.abs(info.gameW - info.innerW) < 1, `${width}x${height} width`)
    assert.ok(Math.abs(info.gameH - info.innerH) < 1, `${width}x${height} height`)
    assert.equal(info.orientation, 'landscape', `${width}x${height} orientation`)
    assert.equal(info.maskHidden, true, `${width}x${height} mask hidden`)
    assert.equal(info.hud, wantHud, `${width}x${height} hud`)
    assert.equal(info.fieldW, info.wantFieldW, `${width}x${height} field.width`)
    assert.equal(info.fieldH, info.wantFieldH, `${width}x${height} field.height`)
    assert.deepEqual(info.issues, [], `${width}x${height} HUD issues`)
  }

  // 5. Tile click coordinate accuracy across 4:3, 19.5:9, and 21:9.
  for (const [width, height, shotName] of [[1024, 768, 'ipad-4x3'], [844, 390, 'iphone-landscape'], [2560, 1080, 'ultrawide-21x9']]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(({ w, h }) => {
      const r = $('game').getBoundingClientRect()
      return Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1
    }, { w: width, h: height })
    await page.evaluate(() => { reset(0); game.money = 900 })
    for (const [row, col] of [[0, 0], [2, 4], [4, 8]]) {
      const pt = await page.evaluate(({ r, c }) => {
        const rect = field.getBoundingClientRect()
        return {
          x: rect.left + (stageOffsetX + left + (c + 0.5) * cw) * rect.width / stageW,
          y: rect.top + (stageOffsetY + topY + (r + 0.5) * ch) * rect.height / stageH,
        }
      }, { r: row, c: col })
      await page.keyboard.press('1')
      await page.mouse.click(pt.x, pt.y)
      const placed = await page.evaluate(({ r, c }) => !!game.at(r, c), { r: row, c: col })
      assert.equal(placed, true, `${width}x${height} failed to place at (${row},${col})`)
    }
    if (shotDir) {
      await page.waitForTimeout(120)
      await page.screenshot({ path: path.join(shotDir, `viewport-${shotName}.png`) })
    }
  }

  // 6. Portrait orientation blocks gameplay & freezes game.time; rotating back resumes cleanly.
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => document.body.dataset.orientation === 'landscape')
  await page.evaluate(() => { reset(0); start() })
  await page.waitForTimeout(250)
  const beforePortrait = await page.evaluate(() => game.time)
  assert.ok(beforePortrait > 0, 'battle clock should advance in landscape')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.body.dataset.orientation === 'portrait')
  const maskInfo = await page.evaluate(() => {
    const r = $('rotateMask').getBoundingClientRect()
    return {
      hidden: $('rotateMask').hidden,
      w: r.width,
      h: r.height,
      innerW: innerWidth,
      innerH: innerHeight,
    }
  })
  assert.equal(maskInfo.hidden, false)
  assert.ok(Math.abs(maskInfo.w - maskInfo.innerW) < 1)
  assert.ok(Math.abs(maskInfo.h - maskInfo.innerH) < 1)
  if (shotDir) {
    await page.waitForTimeout(120)
    await page.screenshot({ path: path.join(shotDir, 'viewport-portrait-mask.png') })
  }
  const t1 = await page.evaluate(() => game.time)
  await page.waitForTimeout(350)
  const t2 = await page.evaluate(() => game.time)
  assert.equal(t2, t1, 'game.time must freeze while portrait mask is active')

  // Rotate back to landscape and verify resume.
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => document.body.dataset.orientation === 'landscape' && $('rotateMask').hidden)
  await page.waitForTimeout(350)
  const afterRotate = await page.evaluate(() => game.time)
  assert.ok(afterRotate > t2, 'game.time must resume after rotating back to landscape')

  // Also check iPad portrait -> landscape transition.
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.waitForFunction(() => document.body.dataset.orientation === 'portrait' && !$('rotateMask').hidden)
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.waitForFunction(() => document.body.dataset.orientation === 'landscape' && $('rotateMask').hidden)

  // 7. Team selection modal retains fixed 8-column nation groups & zero overflow across landscape ratios.
  await page.evaluate(() => reset(45))
  const poolTouch = await page.evaluate(() => getComputedStyle($('pool')).touchAction)
  assert.equal(poolTouch, 'pan-y')
  for (const [width, height] of [[1024, 768], [844, 390], [1536, 864], [2560, 1080]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(({ w, h }) => {
      const r = $('game').getBoundingClientRect()
      return Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1
    }, { w: width, h: height })
    const modalInfo = await page.evaluate(() => {
      const groups = [...document.querySelectorAll('#pool .regionGroup')]
      const badCols = groups.filter(g => getComputedStyle(g.querySelector('.regionGrid')).gridTemplateColumns.trim().split(/\s+/).length !== 8).length
      const content = $('content')
      const pool = $('pool')
      const modalRect = $('modal').getBoundingClientRect()
      return {
        groupCount: groups.length,
        badCols,
        overflow: content.scrollWidth > content.clientWidth + 1 || pool.scrollWidth > pool.clientWidth + 1,
        clipped: modalRect.left < -0.5 || modalRect.right > innerWidth + 0.5 || modalRect.top < -0.5 || modalRect.bottom > innerHeight + 0.5,
      }
    })
    assert.equal(modalInfo.groupCount, 6)
    assert.equal(modalInfo.badCols, 0)
    assert.equal(modalInfo.overflow, false, `${width}x${height} modal overflow`)
    assert.equal(modalInfo.clipped, false, `${width}x${height} modal clipped`)
    if (shotDir && width === 844 && height === 390) {
      await page.waitForTimeout(120)
      await page.screenshot({ path: path.join(shotDir, 'viewport-team-iphone-landscape.png') })
    }
  }

  // Restore saved progress and default viewport.
  await page.evaluate(value => value == null ? localStorage.removeItem(saveKey) : localStorage.setItem(saveKey, value), saved)
  await page.setViewportSize({ width: 1536, height: 864 })
  await page.reload()
  await page.waitForSelector('#loader', { state: 'hidden' })
}

module.exports = checkViewport

async function run() {
  const shotDir = process.env.VIEWPORT_SHOT_DIR || null
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1536, height: 864 } })
    const errors = []
    page.on('pageerror', e => { errors.push(e.message); console.error(e) })
    await page.context().setOffline(true)
    await page.goto('file://' + path.join(process.cwd(), '风起地.html'))
    await page.waitForSelector('#loader', { state: 'hidden' })
    await checkViewport(page, shotDir)
    assert.deepEqual(errors, [])
    console.log('移动端防缩放、横屏满屏自适应与竖屏拦截检查全部通过')
  } finally {
    await browser.close()
  }
}

if (require.main === module) run().catch(e => { console.error(e); process.exitCode = 1 })
