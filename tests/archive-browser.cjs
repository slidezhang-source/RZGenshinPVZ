// T5 独立离线冒烟：不依赖 check.cjs 的基线姿态覆盖门；
// 覆盖六章背景、纳塔/须弥/枫丹选人、图鉴、部署、守护、怪物与沙龙机制。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const shots=process.env.STARWATCH_SHOTS||'/tmp/starwatch-final-shots'
 fs.mkdirSync(shots,{recursive:true})
 const browser=await chromium.launch()
 try{
  const context=await browser.newContext({viewport:{width:1536,height:864}})
  await context.setOffline(true)
  const page=await context.newPage();page.setDefaultTimeout(15000)
  const errors=[],remote=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url())})
  await page.goto('file://'+process.cwd()+'/风起地.html')
  await page.waitForFunction(()=>typeof game!=='undefined'&&game.state==='ready')
  await page.waitForFunction(()=>document.getElementById('loader')?.hidden===true)
  assert.equal(await page.title(),'风起地 · 元素守卫战')
  assert.equal(await page.locator('#rotateMask').isVisible(),false)
  assert.equal(await page.locator('#titleScreen').isVisible(),true)
  await page.screenshot({path:path.join(shots,'title-desktop.png')})
  await page.click('#titleStart')
  await page.waitForFunction(()=>!modal&&!document.body.classList.contains('title-screen'))
  async function selectStage(code,{guard=null,recommend=true}={}){
   await page.evaluate(()=>{if(!document.getElementById('overlay').hidden)document.querySelector('#overlay footer button:last-child').click()})
   const meta=await page.evaluate(c=>{const i=Rules.levels.findIndex(l=>l.code===c),l=Rules.levels[i];return {i,chapter:l.chapter,name:Rules.chapters[l.chapter].name}},code)
   await page.click('#level')
   await page.locator('#overlay').getByText('第'+(meta.chapter+1)+'章 · '+meta.name,{exact:true}).click()
   await page.locator('.choice').filter({hasText:code}).click()
   if(await page.evaluate(()=>document.body.classList.contains('team-select'))){
    const ids=await page.evaluate(rec=>{
     const limit=Math.min(stage.teamSize,game.pool.length)
     return (rec&&stage.recommended?stage.recommended:game.pool).slice(0,limit)
    },recommend)
    for(const id of ids){const b=page.locator('[data-pick="'+id+'"]');if((await b.getAttribute('aria-pressed'))!=='true')await b.click()}
    if(guard){const gb=page.locator('[data-guard="'+guard+'"]');if(await gb.count()&&(await gb.getAttribute('aria-pressed'))!=='true')await gb.click()}
    await page.click('#confirmTeam')
   }
   await page.waitForFunction(c=>stage.code===c&&game.state==='ready'&&!modal,code)
   return page.evaluate(()=>({code:stage.code,region:stage.region,scene:stage.scene||'',team:game.team.slice(),guard:game.guardian,cards:document.querySelectorAll('.card').length,bg:getComputedStyle(document.getElementById('game')).backgroundImage}))
  }
  const states={}
  for(const [code,label] of [['1-1','mond'],['2-1','liyue'],['3-9','inazuma'],['4-1','sumeru-forest'],['4-9','sumeru-desert'],['5-1','fontaine'],['6-1','natlan']]){
   const st=await selectStage(code)
   assert.match(st.bg,/^url\("data:image\/(?:webp|png);base64,/)
   states[label]=st
   await page.screenshot({path:path.join(shots,label+'.png')})
  }
  assert.equal(states['sumeru-forest'].scene,'forest');assert.equal(states['sumeru-desert'].scene,'desert')
  assert.notEqual(states['sumeru-forest'].bg,states['sumeru-desert'].bg)
  assert.equal(states.inazuma.guard,'sara');assert.equal(states.natlan.team.length,9);assert.equal(states.natlan.cards,9)
  assert.equal(states.fontaine.cards,8)
  console.log('six chapters + both Sumeru scenes:',Object.fromEntries(Object.entries(states).map(([k,v])=>[k,{code:v.code,team:v.team.length,guard:v.guard,cards:v.cards}])))

  // 4-1: 图鉴弹窗、把提纳里放上棋盘并启动，再推进到实际怪物入场。
  const forest=await selectStage('4-1')
  await page.click('#codex');await page.waitForFunction(()=>modal==='codex')
  assert.equal(await page.textContent('#modalTitle'),'冒险图鉴')
  assert.match(await page.locator('#content').innerText(),/元素反应/)
  await page.locator('#overlay footer button').filter({hasText:'返回'}).click()
  assert.equal(await page.evaluate(()=>modal),null)
  assert.equal(await page.evaluate(()=>game.place('tighnari',2,1)),undefined)
  assert.equal(await page.evaluate(()=>game.units.length),1)
  await page.click('#start');await page.waitForFunction(()=>game.state==='running')
  await page.evaluate(()=>{for(let n=0;n<31*60;n++){game.tick(1/60);advanceEffects(1/60)};update()})
  const combat=await page.evaluate(()=>({state:game.state,time:Math.round(game.time),enemies:game.mobs.length,kinds:[...new Set(game.mobs.map(e=>e.kind))],units:game.units.length}))
  assert.ok(combat.enemies>0&&combat.units>0,JSON.stringify(combat))
  await page.screenshot({path:path.join(shots,'sumeru-combat.png')})
  console.log('codex/deploy/sumeru combat:',combat)

  // 5-3：启用推荐阵容中的芙宁娜并用真实 tick 维持三位不同沙龙成员。
  const f=await selectStage('5-3')
  assert.ok(f.team.includes('furina'),'5-3 推荐阵容应包含芙宁娜')
  const salon=await page.evaluate(()=>{
   const err=game.place('furina',2,2);if(err)throw Error(err)
   game.start();Object.assign(game.spawn(2,'scout'),{x:6,speed:0,hp:5000})
   for(let n=0;n<840;n++){game.tick(1/60);advanceEffects(1/60);if(n%4===0)FontaineFX.draw(game)}
   return {salons:game.salons.length,distinct:new Set(game.salons.map(s=>s.def.id)).size,time:Math.round(game.time)}
  })
  assert.equal(salon.salons,3);assert.equal(salon.distinct,3)
  await page.screenshot({path:path.join(shots,'fontaine-salons.png')})
  console.log('Fontaine salons:',salon)

  // 纳塔 6-1 选人已由 selectStage 确认九个出战位；再启动实际 tick 检查无异常。
  const nt=await selectStage('6-1')
  assert.equal(nt.team.length,9)
  assert.deepEqual(nt.team,await page.evaluate(()=>stage.recommended))
  assert.equal(await page.evaluate(()=>game.pool.includes('kachina')),false)
  const ntState=await page.evaluate(()=>{const err=game.place('kinich',2,1);if(err)throw Error(err);game.start();for(let n=0;n<5*60;n++){game.tick(1/60);advanceEffects(1/60)};update();return {state:game.state,units:game.units.length,time:Math.round(game.time)}})
  assert.ok(ntState.units>0);console.log('Natlan 6-1:',ntState)

  // 手机横屏独立加载（断网仍为 file://），不依赖 viewport-browser 的通过结论。
  const mobile=await context.newPage();mobile.setDefaultTimeout(15000);mobile.on('pageerror',e=>errors.push('mobile: '+e.message))
  await mobile.setViewportSize({width:844,height:390});await mobile.goto('file://'+process.cwd()+'/风起地.html')
  await mobile.waitForFunction(()=>typeof game!=='undefined'&&document.body.dataset.hud==='narrow')
  await mobile.waitForFunction(()=>document.getElementById('loader')?.hidden===true)
  assert.equal(await mobile.locator('#rotateMask').isVisible(),false)
  assert.equal(await mobile.locator('#titleScreen').isVisible(),true)
  await mobile.screenshot({path:path.join(shots,'title-mobile-landscape.png')})
  await mobile.click('#titleStart')
  await mobile.waitForFunction(()=>!modal&&!document.body.classList.contains('title-screen'))
  await mobile.screenshot({path:path.join(shots,'mobile-landscape.png')})
  await mobile.close()
  assert.deepEqual(remote,[],'断网模式仍有网络请求：'+remote.join(','))
  assert.deepEqual(errors,[])
  console.log('Offline desktop 1536x864 + mobile 844x390 OK; page errors 0; remote requests 0; shots:',shots)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
