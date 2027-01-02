const {test}=require('node:test')
const assert=require('node:assert/strict')
const {heroes,guardians}=require('../rules.js')
const {canHitAir}=require('../islandbattle.js')
const TeamSelect=require('../teamselect.js')

const VISUAL_ELEMENT={gold:'geo',noelle:'geo',ningguang:'geo',baizhu:'grass',dori:'electro',candace:'water',diluc:'fire',xiao:'wind',sara:'electro',cyno:'electro',clorinde:'electro'}
const heroElement=id=>(heroes[id]||guardians[id])?.element||VISUAL_ELEMENT[id]||'geo'
const hasPrimo=id=>!!heroes[id]?.tags?.includes('原石')

test('全部角色与守护均有合法的 5×5 范围示意且椭圆不越界',()=>{
  const entries=[
    ...Object.entries(heroes).map(([id,h])=>[id,h,false]),
    ...Object.entries(guardians).map(([id,h])=>[id,h,true])
  ]
  assert.ok(entries.length>=56)
  for(const [id,h,isG] of entries){
    const r=TeamSelect.describeRange(id,h,isG)
    assert.ok(r&&typeof r.title==='string'&&r.title.length>0,id)
    assert.ok(Array.isArray(r.self)&&r.self.length===2,id)
    const [sr,sc]=r.self
    assert.ok(sr>=0&&sr<=4&&sc>=0&&sc<=4,`${id} self out of 5x5: ${r.self}`)
    assert.equal(typeof r.hit,'function',id)
    if(r.ellipse){
      const {left,top,w,h:eh}=r.ellipse
      assert.ok(left>=0&&top>=0&&left+w<=78&&top+eh<=78,`${id} ellipse out of 78px miniBoard: ${JSON.stringify(r.ellipse)}`)
      assert.ok(w>0&&eh>0,id)
    }
  }
})

test('阿蕾奇诺、玛薇卡、艾尔海森、可莉、丝柯克椭圆示意坐标精确匹配实战判定',()=>{
  for(const id of ['arlecchino','mavuika']){
    const r=TeamSelect.describeRange(id,heroes[id],false)
    assert.deepEqual(r.self,[2,2])
    assert.deepEqual(r.ellipse,{left:10,top:10,w:56,h:56})
    let count=0
    for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++)if(r.subHit(dr,dc))count++
    assert.equal(count,13,id+' 2×2 ellipse covers 13 cell centers')
  }
  for(const id of ['alhaitham','klee']){
    const r=TeamSelect.describeRange(id,heroes[id],false)
    assert.deepEqual(r.self,[2,2])
    assert.deepEqual(r.ellipse,{left:17,top:17,w:42,h:42})
    let count=0
    for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++)if(r.hit(dr,dc))count++
    assert.equal(count,9,id+' covers 3×3')
  }
  const sk=TeamSelect.describeRange('skirk',heroes.skirk,false)
  assert.deepEqual(sk.self,[2,1])
  assert.deepEqual(sk.ellipse,{left:3,top:17,w:56,h:42})
  let skCount=0
  for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(sk.subHit(r-sk.self[0],c-sk.self[1]))skCount++
  assert.equal(skCount,12,'skirk starfall covers 4×3 (12 cells)')
  const kk=TeamSelect.describeRange('kokomi',heroes.kokomi,false)
  assert.deepEqual(kk.ellipse,{left:24,top:17,w:42,h:42})
})

test('一次性角色判定与阵容协同统计准确',()=>{
  const onces=Object.keys(heroes).filter(TeamSelect.isOnce).sort()
  assert.deepEqual(onces,['alhaitham','charlotte','iansan','kazuha','klee','mualani','ayaka'].sort())
  const synWarn=TeamSelect.computeSynergy(['ember','ganyu'],'diluc',['ember','ganyu','gold'],heroElement,hasPrimo)
  assert.equal(synWarn.primoCount,0)
  assert.equal(synWarn.warnPrimo,true)
  assert.ok(synWarn.activeReactions.some(r=>r.name==='融化'))
  assert.equal(synWarn.airCount,3)
  assert.equal(synWarn.avgCost,138)
  const synOk=TeamSelect.computeSynergy(['gold','ember','ganyu'],null,['gold','ember','ganyu'],heroElement,hasPrimo)
  assert.equal(synOk.primoCount,1)
  assert.equal(synOk.warnPrimo,false)
  assert.equal(canHitAir(heroes.ganyu),true)
})
