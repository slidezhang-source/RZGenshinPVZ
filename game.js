'use strict'
const $=id=>document.getElementById(id)
const saveKey='starwatch.chapter1.completed'
const cleared=new Set()
try{
  const saved=JSON.parse(localStorage.getItem(saveKey))
  const old=Number(localStorage.getItem('starwatch.chapter1.cleared'))
  Rules.levels.forEach((level,i)=>{
    if(Array.isArray(saved)?saved.includes(level.code):Number.isInteger(old)&&i<old)cleared.add(level.code)
  })
}catch{}
const nextLevel=Rules.levels.findIndex(l=>!cleared.has(l.code))
let keys=[],cards={},levelIndex=nextLevel<0?Rules.levels.length-1:nextLevel,total=0
function rewardName(level){
  if(!level.reward)return '章节决战'
  return level.reward==='diluc'?'迪卢克的庇护':heroes[level.reward].name
}
const gem='<svg><use href="#gem"/></svg>'

let game,selected,hover,modal,speed=1,audio,sound=true,toast='',until=0,idle=0,acc=0,lastTime=0
function resize(){
  const k=Math.min(innerWidth/1536,innerHeight/864)
  $('game').style.transform='scale('+k+') translate(-50%,-50%)'
}
resize()
window.addEventListener('resize',resize)
function tone(freq,len=.12,end=freq,volume=.045){
  if(!sound||!audio)return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.type='sine'
  osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+len)
}
function unlock(){
  if(!sound||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
}
document.addEventListener('pointerdown',unlock)
function say(msg,ms=1600){toast=msg;until=performance.now()+ms}
function onBattleEvent(type,u,data){
  if(type==='phoenix')tone(660,.7,62,.15)
  if(type==='wave'){
    tone(390,.6,780)
    say('第 '+data+' 波  ·  '+(data===stage.waves.length?'最后的攻势':'丘丘人来袭')+(data>1?'  ·  补给 +'+stage.waveBonus+' 原石':''))
    return
  }
  if(type==='rock'){
    say('第 '+(u.row+1)+' 路  ·  岩盾丘丘人来袭',2000)
    return
  }
  if(type==='income'){
    tone(910,.24,1460)
    if(!u){$('money').animate([{color:'#78efff',transform:'scale(1.18)'},{}],{duration:450});return}
  }
  if(type==='hit'){
    u.hitAt=game.time
    if(data.reaction)tone(1320,.4,400)
    else tone(180,.1,60)
  }
  if(type==='blast')tone(175,.48,30,.13)
  if(type==='bolt'&&u.kind==='lisa'){
    u.actionAt=game.time
    tone(1300,.17,145)
  }
  if(type==='shoot'||type==='slash'){
    u.actionAt=game.time
    type==='shoot'?tone(540,.16,130):tone(1180,.25,290)
  }
  if(type==='breach')tone(210,.55,48,.14)
  effect(type,u,data)
}
function reset(index=levelIndex){
  levelIndex=index
  const level=Rules.levels[index]
  const earned=Rules.levels.filter(l=>cleared.has(l.code)).map(l=>l.reward)
  const roster=Rules.rosterFor(Rules.levels.length).filter(k=>level.roster.includes(k)||earned.includes(k))
  stage={...level,roster,protection:level.protection||earned.includes('diluc')}
  game=new Engine.Game(onBattleEvent,Math.random,stage)
  total=stage.waves.flat().length
  keys=stage.roster
  document.querySelector('h1').textContent=stage.code+' · '+stage.name
  buildCards()
  buildTrack()
  selected=modal=hover=null;until=acc=0;speed=1;fx.length=0
  $('overlay').hidden=true
  $('speed').textContent='1×'
  $('start').classList.remove('live')
  $('start').innerHTML='<svg viewBox="0 0 28 28"><path fill="currentColor" d="M6 3L25 14L6 25Z"/></svg>开始战斗'
  update()
}
function start(){
  if(modal)return
  if(game.state!=='ready'){openModal('pause');return}
  selected=null;until=0;game.start()
  $('start').classList.add('live')
}
function select(k){
  if(modal)return
  if(selected===k){selected=null;until=0;return}
  const err=k!=='remove'&&game.available(k)
  if(err){say(err);tone(110);return}
  selected=k;until=0;tone(520,.1,780)
}
function skill(h){
  if(h.type==='heal')return '每 '+h.period+' 秒为同路生命比例最低者回复 '+h.heal+' 生命并增加 '+h.barrier+' 普通护盾'
  if(h.type==='meteor')return '前方 3×3 破岩盾、造成 '+h.damage+' 岩伤并石化 '+h.stone+' 秒，各路最前排获得 '+h.jade+' 玉璋护盾'
  if(h.type==='combo')return '每 '+h.period+' 秒攻击三路前方一格，造成 '+h.damage+' 雷伤，每 '+h.every+' 次追加 '+h.bonus+' 雷伤（无附着）'
  if(h.splash)return '蓄力 '+h.windup+' 秒，每 '+h.period+' 秒发射霜华箭，命中点周围一格造成 '+h.damage+' 冰伤'
  if(h.type==='shield')return '初始护盾 '+h.shield+'，每 '+h.period+' 秒恢复至满盾'
  if(h.type==='mint'){
    const second=h.second?'，再过 '+h.second+' 秒产出第二次':''
    const timing='首次 '+h.first+' 秒'+second+'，之后每 '+h.period+' 秒产出 '+h.yield+' 原石'
    return h.doubleChance?timing+'，每次有 '+h.doubleChance*100+'% 概率产出 '+h.yield*2:timing
  }
  if(h.type==='lightning')return '每 '+h.period+' 秒对前方单体造成 20 雷伤，向附近一名敌人传导 20 雷伤，传导不附雷'
  if(h.type==='bomb')return '部署后 '+h.first+' 秒引爆，3×3 范围造成 '+h.damage+' 火伤并退场'
  if(h.push)return '每 '+h.period+' 秒对前方一格造成 80 风伤，休息超过 '+h.rest+' 秒可击退 '+h.push.toFixed(1)+' 格'
  if(h.duration)return '限 '+h.limit+' 名，每 '+h.period+' 秒发射旋风，3×3 聚怪 '+h.duration+' 秒，每 '+h.interval+' 秒造成 '+h.damage+' 风伤，首段附风'
  return (h.type==='shot'?'远程单体':'前方 '+h.range+' 格群攻')+' / 每 '+h.period+' 秒造成 '+h.damage+' '+elements[h.element].name+'伤'
}
function switchRegion(next){
  if(modal||next===keys)return
  keys=next
  selected=null
  until=0
  buildCards()
  update()
}
$('mond').onclick=()=>switchRegion(stage.roster)
$('liyue').onclick=()=>switchRegion(stage.reserves)
function buildCards(){
  $('mond').setAttribute('aria-pressed',keys===stage.roster)
  $('liyue').setAttribute('aria-pressed',keys===stage.reserves)
  cards={}
  $('cards').replaceChildren()
  $('dock').classList.toggle('compact',keys.length>3)
  $('cards').classList.toggle('scroll',keys.length>8)
  $('dock').classList.toggle('eight',keys.length===8)
  const shades={xingqiu:"#134e9b",ganyu:"#506fbc",keqing:"#623794",zhongli:"#815122",baizhu:"#167764",noelle:'#973f5f',ember:'#a13637',gold:'#98652b',frost:'#2b5991',lisa:'#63369d',klee:'#af3930',jean:'#247885',venti:'#117556'}
  for(const [i,k] of keys.entries()){
    const h=heroes[k]
    const b=cards[k]=document.createElement('button')
    b.className='card'
    b.dataset.kind=k
    b.style.setProperty('--tint',h.color)
    b.style.setProperty('--dark',shades[k]||'#375879')
    b.innerHTML='<canvas width="270" height="200"></canvas><label>'+h.name+'<span>'+gem+h.price+'</span></label><small>'+(i+1)+'</small><em></em>'
    b.title=h.name+' · '+skill(h)+' · '+h.cooldown+' 秒冷却'
    b.onclick=()=>select(k)
    $('cards').append(b)
  }
  paintCards()
}
function paintCards(){for(const k of keys)portrait(cards[k].firstChild,k)}
atlas.onload=paintCards
extraAtlas.onload=paintCards
guardianAtlas.onload=paintCards
liyueAtlas.onload=paintCards
$('remove').onclick=()=>select('remove')
$('start').onclick=start
$('speed').onclick=()=>{
  speed=speed===1?2:1
  $('speed').textContent=speed+'×';tone(450*speed)
}
$('sound').onclick=()=>{
  sound=!sound;$('mute').style.display=sound?'none':''
  unlock();tone(660)
}
$('mute').style.display='none'
$('pause').onclick=()=>openModal('pause')
$('codex').onclick=()=>openModal('codex')
$('book').onclick=()=>openModal('book')
$('level').onclick=()=>openModal('levels')
function manual(){
  const guide=[...stage.roster,...stage.reserves].map(k=>{
    const h=heroes[k]
    const amount=h.element?'，'+elements[h.element].name+'元素量 '+h.amount:''
    return '<p><b>'+h.name+'</b>　'+skill(h)+amount+'。生命 '+h.hp+'，冷却 '+h.cooldown+' 秒。</p>'
  }).join('')
  const extra=[
    '<p><b>超载</b>　火雷相遇等量抵消，目标和周围一格内的敌人额外受到 20 伤害。</p>',
    '<p><b>超导</b>　冰雷相遇，目标和周围一格内的敌人受到的护甲伤害提高 10%，持续到破甲，不叠加。</p>',
    '<p><b>扩散</b>　风不附着。风命中火、水、雷、冰会清空附着，造成 20 扩散伤害。周围一格内的其他敌人受到 20 点对应元素伤害并附着 1 单位，可继续触发反应。</p>',
    '<p>周围一格包含斜角。可莉可放到怪物脚下，开战前放置会在开战后立刻开始引爆倒计时。琴的首次击退从部署时计时。</p>'
  ].join('')
  const basics='<p>先选角色，再点草地部署。开战 '+stage.firstWaveDelay+' 秒后出现第一波敌人。漏掉 3 只即失败。移除角色不返还原石。</p>'+
    '<p>每 8 秒获得 25 原石，后续每波补给 100 原石。</p>'+
    (stage.protection?'<p><b>迪卢克</b>　每路一次，敌人抵达左端时释放火凤凰，对整行造成 900 火伤，附火 1。</p>':'')+
    (levelIndex>=6?'<p><b>丘丘人暴徒</b>　540 生命，370 护盾。持盾时半速，破盾后狂暴至普通速度的 1.5 倍。</p>':'')+
    '<p><b>丘丘人</b>　270 生命，低于 90 倒下。'+(levelIndex>=2?'棍棒护甲 370。':'')+(levelIndex>=4?'岩盾护甲 1100。':'')+'每格行进 4～7 秒，接触伤害每秒 100 点。</p><hr>'+
    '<p>Q 切换蒙德与璃月卡组　1～'+keys.length+' 选角　 R 移除　 右键取消　 空格开战或暂停</p>'
  const reactions='<p><b>附着</b>　元素量上限 3，每秒衰减 0.2。元素量为 0 的伤害不会触发反应或改变附着。</p>'+
    '<p><b>冻结</b>　水冰等量消耗，首次定身 1 秒，此后每次 0.5 秒。带元素量的火伤会立即融化解冻，伤害翻倍。</p>'+
    '<p><b>感电</b>　水雷等量消耗，每次反应独立造成 3 次伤害，每秒 10 点。</p>'+
    '<p><b>蒸发</b>　水打火 2 倍，火打水 1.5 倍。1 单位水消耗 2 单位火。</p>'+
    '<p><b>融化</b>　冰打火造成 1.5 倍伤害，消耗 0.5 火。火打冰造成 2 倍伤害，消耗 2 冰。</p>'+extra
  return '<div class="tabs"><button>角色</button><button>元素反应</button><button>关卡规则</button></div>'+
    [guide,reactions,basics].map(page=>'<div class="manual">'+page+'</div>').join('')
}
function initManual(){
  const tabs=$('content').querySelectorAll('button')
  const pages=$('content').querySelectorAll('.manual')
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>{
      pages.forEach((page,j)=>{
        page.hidden=i!==j
        tabs[j].classList.toggle('current',i===j)
      })
    }
  })
  tabs[0].click()
}
function closeModal(){modal=null;$('overlay').hidden=true}
function openModal(mode){
  $('modal').classList.toggle('catalog',mode==='codex')
  modal=mode
  const end=mode==='won'||mode==='lost'
  $('overlay').hidden=false
  document.querySelector('h2').textContent=({codex:'冒险图鉴',levels:'选择关卡',pause:'战斗暂停',book:'作战手册',won:'守卫成功',lost:'防线失守'})[mode]
  $('content').innerHTML=mode==='book'?manual():'击败 '+game.kills+'　 ·　元素反应 '+game.reactionCount+' 次　 ·　用时 '+Math.floor(game.time)+' 秒'
  if(mode==='won'&&!cleared.has(stage.code)){
    cleared.add(stage.code)
    let saved=true
    try{localStorage.setItem(saveKey,JSON.stringify([...cleared]))}catch{saved=false}
    const message=stage.reward?'已解锁 · '+rewardName(stage):stage.code+' 已通关'
    $('content').insertAdjacentHTML('beforeend','<p class="reward">'+message+(cleared.size===Rules.levels.length?' · 第一章全部通关':'')+'</p>')
    if(!saved)$('content').insertAdjacentHTML('beforeend','本次进度仅在当前页面有效')
  }
  if(mode==='book')initManual()
  $('content').scrollTop=0
  const footer=document.querySelector('footer')
  footer.replaceChildren()
  function button(text,fn,style=''){
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=style;footer.append(b)
  }
  if(mode==='codex'){
    showCodex($('content'))
    button('返回',closeModal)
    return
  }
  if(mode==='levels'){
    $('content').innerHTML='<div class="choices"></div>'
    const choices=$('content').firstChild
    Rules.levels.forEach((level,i)=>{
      const entry=document.createElement('button')
      entry.className='choice'+(i===levelIndex?' current':'')
      const status=cleared.has(level.code)?'已通关':'可挑战'
      entry.innerHTML='<strong>'+level.code+'　'+level.name+'</strong><span>'+status+' · '+level.waves.length+' 波</span><small>'+(level.reward?'奖励 · ':'')+rewardName(level)+'</small>'
      entry.onclick=()=>i===levelIndex&&!['won','lost'].includes(game.state)?closeModal():reset(i)
      choices.append(entry)
    })
    if(game.time||game.units.length)$('content').insertAdjacentHTML('beforeend','<p>切换关卡会重置本局进度</p>')
    button('返回',closeModal)
    return
  }
  if(mode!=='book')button(end?'再来一局':'重新开始',()=>reset(),end?'':'secondary')
  if(mode==='won'&&levelIndex+1<Rules.levels.length)button('进入下一关',()=>reset(levelIndex+1))
  if(end)button('选择关卡',()=>openModal('levels'),'secondary')
  if(!end)button(mode==='book'?'了解了':game.state==='ready'?'继续布阵':'继续战斗',closeModal)
  if(end)mode==='won'?tone(523,.9,1568,.1):tone(330,1,82,.1)
}
function point(e){
  const rect=field.getBoundingClientRect()
  const col=Math.floor(((e.clientX-rect.left)*1536/rect.width-left)/cw)
  const row=Math.floor(((e.clientY-rect.top)*864/rect.height-topY)/ch)
  return col>=0&&col<stage.cols&&row>=0&&row<stage.rows?{row,col}:null
}
field.onpointermove=e=>{hover=point(e)}
field.onpointerleave=()=>{hover=null}
field.oncontextmenu=e=>{e.preventDefault();selected=null;until=0}
field.onclick=e=>{
  const p=point(e)
  if(!p){selected=null;return}
  if(!selected){
    const u=game.at(p.row,p.col)
    if(u)say(heroes[u.kind].name+'  ·  生命 '+Math.ceil(u.hp)+' / '+heroes[u.kind].hp+(u.shield?'  ·  普通护盾 '+Math.ceil(u.shield):'')+(u.jade?'  ·  玉璋护盾 '+Math.ceil(u.jade):''))
    else say('先选择下方角色，再点击空地部署')
    return
  }
  const error=game.place(selected,p.row,p.col)
  if(error){say(error);tone(120);return}
  tone(410,.18,850)
  selected=null;until=0
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  unlock()
  if(e.code==='Space'||e.key==='Escape'){
    e.preventDefault()
    if(modal){if(['pause','book','levels','codex'].includes(modal))closeModal()}
    else if(e.code==='Space')start()
    else if(selected){selected=null;until=0}
    else openModal('pause')
  }else if(e.key.toLowerCase()==='q'){
    switchRegion(keys===stage.roster?stage.reserves:stage.roster)
  }else if(keys[Number(e.key)-1])select(keys[Number(e.key)-1])
  else if(e.key.toLowerCase()==='r')select('remove')
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!modal&&game.state==='running')openModal('pause')
})
function buildTrack(){
  $('track').replaceChildren($('fill'))
  for(let i=1;i<=stage.waves.length;i++){
    const marker=document.createElement('i')
    marker.style.left=100*stage.waves.slice(0,i).flat().length/total+'%'
    $('track').append(marker)
  }
}
function write(id,value){
  const node=$(id)
  if(node.textContent!==String(value))node.textContent=value
}
function update(){
  const ready=game.state==='ready'
  if($('lives').dataset.n!==String(game.lives)){
    $('lives').dataset.n=game.lives
    $('lives').innerHTML=Array.from({length:stage.lives},(_,i)=>'<svg class="'+(i<game.lives?'':'empty')+'"><use href="#heart"/></svg>').join('')
  }
  write('money',game.money)
  write('phase',ready?'布阵中':game.wave?'第 '+game.wave+' 波':'备战 '+Math.ceil(game.preparationLeft-1e-8)+' 秒')
  write('count',game.wave+' / '+stage.waves.length)
  $('incomeBar').style.width=(1-(game.incomeAt-game.time)/stage.incomePeriod)*100+'%'
  const progress=(game.kills+stage.lives-game.lives)/total*100
  $('fill').style.width=progress+'%'
  for(const i of $('track').children)if(i.tagName==='I')i.classList.toggle('done',progress>=parseFloat(i.style.left)-.01)
  if(!ready)write('start','击败  '+game.kills+' / '+total)
  for(const k of keys){
    const b=cards[k],remain=Math.max(0,(game.cool[k]||0)-game.time)
    b.classList.toggle('dim',!!game.available(k))
    b.classList.toggle('selected',k===selected)
    const full=heroes[k].limit && game.units.filter(u=>u.kind===k).length>=heroes[k].limit
    const text=full?'已满':remain>1e-8?(Math.ceil(remain*10)/10).toFixed(1)+'s':''
    if(text!==b.lastChild.textContent)b.lastChild.textContent=text
    b.lastChild.style.background=remain?'linear-gradient(0deg,#101c34a8 '+remain/heroes[k].cooldown*100+'%,transparent 0)':''
  }
  $('remove').classList.toggle('selected',selected==='remove')
  field.style.cursor=selected?'crosshair':'default'
  const msg=selected==='remove'?'点击角色移除 · 不返还原石':
    selected?heroes[selected].name+'  ·  '+skill(heroes[selected])+'  ·  点击空地部署':ready?'备战 '+stage.firstWaveDelay+' 秒　·　'+(cleared.has(stage.code)?'已通关':stage.reward?'通关解锁 '+rewardName(stage):'最终决战'):!game.wave?'第一波即将到来，选择角色部署到草地上':''
  write('notice',performance.now()<until?toast:msg)
}
function frame(now){
  const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now
  if(!modal){
    idle+=dt
    if(game.state==='running'){
      acc+=dt*speed
      while(acc>=1/60){game.tick(1/60);acc-=1/60}
    }
    update();draw(game,selected,hover,dt*speed,idle)
    if(['won','lost'].includes(game.state))openModal(game.state)
  }
  requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
