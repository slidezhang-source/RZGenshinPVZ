// Run against the offline build with the simulation and render clocks stepped by hand.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {roster}=require('../assets/角色动作清单.json')
const ids=['ayaka','mavuika','raiden','keqing','furina','arlecchino']

async function exerciseEffects(ids){
  for(const id of ids){
    animationTime=0
    fx.length=0
    await battleImage(id).decode()
    const g=new Engine.Game(effect,()=>.32,{...Rules.levels.at(-1),roster:[id],budget:4000,firstWaveDelay:999})
    g.setGuardian(null)
    const col=id==='raiden'?7:4,row=id==='furina'?4:0
    const error=g.place(id,row,col)
    if(error)throw Error(error)
    if(id==='furina')draw(g,id,{row,col},0,0)
    g.start()
    const u=g.units[0]
    if(id==='raiden')u.wishes=heroes.raiden.capacity
    if(id==='keqing')u.count=heroes.keqing.every-1
    if(id==='furina')u.fanfare=heroes.furina.fanfareCap
    Object.assign(g.spawn(row,'scout'),{speed:0,x:col+1.25,hp:12000})
    if(['raiden','mavuika','arlecchino'].includes(id))g.place('remove',row,col)
    let seen=false
    for(let i=1;i<=340;i++){
      if(!Musou.frozen()){g.tick(1/60);animationTime+=1/60}
      advanceEffects(1/60)
      const cut=Musou.active()
      seen ||= g.snow.length>0||u.revelryUntil>g.time||!!motionOf(u).path||
        (cut&&cut.age>=(id==='raiden'?Musou.columnAt:Musou.hitAt(cut)))
      if(i%4===0)draw(g,null,null,0,animationTime)
      if(i===76||i===120){
        const before=field.toDataURL()
        draw(g,null,null,0,animationTime)
        if(field.toDataURL()!==before)throw Error(id+' 暂停时特效发生变化')
      }
    }
    if(!seen||Musou.active())throw Error(id+' 未触发或终结技未结束')
    reset(0)
    modal='capture'
    if(fx.length)throw Error(id+' 重开后仍有特效')
  }
}

;(async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage()
    await page.context().setOffline(true)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('file://'+process.cwd()+'/风起地.html')
    await page.waitForSelector('#loader',{state:'hidden'})
    await page.evaluate(async ids=>{
      modal='capture'
      sound=false
      await Promise.all(ids.map(id=>battleImage(id).decode()))
    },ids)
    const seen=await page.evaluate(require('./battleposes.cjs'),ids)
    const expected=roster.filter(m=>ids.includes(m.id)).flatMap(m=>m.frames.map(f=>m.id+'/'+f.action))
    assert.deepEqual(expected.filter(p=>!seen.includes(p)),[])
    for(const viewport of [{width:1536,height:864},{width:844,height:390}]){
      await page.setViewportSize(viewport)
      await page.evaluate(exerciseEffects,ids)
    }
    assert.deepEqual(errors,[])
    console.log(expected.length+' 个动作帧、离线特效、暂停与重开检查通过')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
