const assert=require('node:assert/strict')
module.exports=async function trio(page){
  await page.click('#titleLevels')
  await page.getByText('测试关 · 枫火霜宴',{exact:true}).click()
  assert.deepEqual(await page.evaluate(()=>[stage.code,...keys]),['T-1','bennett','escoffier','kazuha'])
  const seen=await page.evaluate(require('./battleposes.cjs'),['bennett','escoffier','kazuha'])
  for(const {id,frames} of require('../assets/角色动作清单.json').roster.filter(m=>['bennett','escoffier','kazuha'].includes(m.id))){
    for(const {action} of frames)assert.ok(seen.includes(id+'/'+action),id+'/'+action)
  }
  await page.evaluate(()=>reset('trial'))
  for(const width of [844,1536]){
    await page.setViewportSize({width,height:width===844?390:864})
    for(const [i,id] of ['bennett','escoffier','kazuha'].entries()){
      const b=page.locator('.card').nth(i)
      await b.click()
      assert.equal(await page.evaluate(()=>selected),id)
    }
    await page.click('#codex')
    for(const [region,name] of [['蒙德','班尼特'],['枫丹','爱可菲'],['稻妻','枫原万叶']]){
      await page.locator('.tabs button').getByText(region,{exact:true}).click()
      await page.locator('.entries button[title="'+name+'"]').click()
      assert.ok((await page.innerText('article')).includes('从 '+({班尼特:'1-5',枫原万叶:'3-5',爱可菲:'5-3'})[name]+' 起可用'))
    }
    await page.getByText('返回',{exact:true}).filter({visible:true}).last().click()
    await page.evaluate(()=>reset('trial'))
  }
  await page.evaluate(()=>{
    sound=false
    game.rng=()=>.5
    for(const [row,col] of [[2,1],[2,3],[1,1],[3,1]])game.place('escoffier',row,col)
    game.place('bennett',2,2)
    start()
    for(let frame=0;frame<1222;frame++){
      if(frame===1175)game.place('kazuha',2,6)
      game.tick(1/60)
      animationTime+=1/60
      advanceEffects(1/60)
    }
    update()
    draw(game,null,null,0,idle)
    if(!fx.some(f=>f.type==='mapleRise')||!fx.some(f=>f.type==='approval'))throw Error('缺少风眼或点赞')
  })
  await page.screenshot({path:'/private/tmp/trio-field-v2.png'})
  assert.deepEqual(await page.evaluate(()=>{
    for(let i=0;i<12000&&game.state==='running';i++){
      game.tick(1/60)
      for(const c of [4,5,6])if(!game.at(2,c))game.place('escoffier',2,c)
      const m=game.mobs.find(m=>!m.armor&&m.x<8&&m.row!==2)
      if(m)game.place('kazuha',2,Math.floor(m.x))
    }
    return [game.state,game.kills]
  }),['won',11])
  await page.getByText('再来一局',{exact:true}).click()
  assert.deepEqual(await page.evaluate(()=>[stage.code,game.units.length,cleared.has(stage.code),localStorage.getItem(saveKey)]),['T-1',0,false,null])
  for(const [code,id,partner] of [['1-5','bennett','klee'],['3-5','kazuha','yae'],['5-3','escoffier','furina']]){
    const reward=await page.evaluate(({code,id,partner})=>{
      const index=Rules.levels.findIndex(l=>l.code===code)
      reset(index-1)
      if(game.pool.includes(id))throw Error('提前开放 '+id)
      game.state='won'
      openModal('won')
      return '已解锁 · '+heroes[partner].name+'、'+heroes[id].name
    },{code,id,partner})
    assert.equal(await page.innerText('.reward'),reward)
    await page.getByText('进入下一关',{exact:true}).click()
    assert.equal(await page.evaluate(()=>stage.code),code)
    await page.evaluate(code=>{
      const index=Rules.levels.findIndex(l=>l.code===code)
      localStorage.setItem(saveKey,JSON.stringify(Rules.levels.slice(0,index).map(l=>l.code)))
    },code)
    await page.reload()
    await page.click('#titleStart')
    if(await page.evaluate(()=>!game.team)){
      await page.click('#clearTeam')
      const picks=await page.evaluate(({id,partner})=>[...new Set([partner,id,...game.pool])].slice(0,stage.teamSize),{id,partner})
      for(const pick of picks)await page.locator('[data-pick="'+pick+'"]').click()
      await page.click('#confirmTeam')
    }
    assert.equal(await page.evaluate(({id,partner,code})=>stage.code===code&&game.team.includes(partner)&&game.team.includes(id)&&!game.place(id,2,2),{id,partner,code}),true)
  }
  await page.evaluate(()=>localStorage.removeItem(saveKey))
  await page.reload()
}
if(require.main===module)(async()=>{
  const browser=await require('playwright').chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:1536,height:864}})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    await page.context().setOffline(true)
    await page.goto('file://'+process.cwd()+'/风起地.html')
    await module.exports(page)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})()
