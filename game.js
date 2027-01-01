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
function unitName(id){
  if(Rules.guardians[id])return Rules.guardians[id].name+'（守护）'
  return heroes[id].name
}
function levelUnlockHint(level){
  return '+ '+level.unlocks.map(unitName).join(' · ')
}
const gem='<svg><use href="#gem"/></svg>'

const VISUAL_ELEMENT={gold:'geo',noelle:'geo',ningguang:'geo',baizhu:'grass',dori:'electro',candace:'water',diluc:'fire',xiao:'wind',sara:'electro',cyno:'electro',clorinde:'electro'}
function heroElement(id){return (heroes[id]||Rules.guardians[id])?.element||VISUAL_ELEMENT[id]||'geo'}
function unitRegion(id){return Rules.unitRegion(id)}
const airIcon='<svg viewBox="0 0 24 24"><use href="#ic-air"/></svg>'
const shieldIcon='<svg viewBox="0 0 24 24"><use href="#ic-shield"/></svg>'
const finisherIcon='<svg viewBox="0 0 24 24"><use href="#ic-finisher"/></svg>'
const onceIcon='<svg viewBox="0 0 24 24"><use href="#ic-once"/></svg>'
const teamIcons={gem,air:airIcon,shield:shieldIcon,finisher:finisherIcon,once:onceIcon}
const ELEMENT_FILTERS=[['fire','火'],['water','水'],['electro','雷'],['ice','冰'],['wind','风'],['geo','岩'],['grass','草']]
let focusedTeamId=null,teamDragSlot=null,refreshTeamSpotlight=()=>{},refreshTeamDock=()=>{}

let game,selected,hover,modal,speed=1,audio,sound=true,toast='',until=0,idle=0,acc=0,lastTime=0,inTitle=false,titleTime=0
let inspectedUnit=null,lastLives=null,pendingRemove=null,dragState=null,tipTimer=null,lastPointerType='mouse',cardAbort=null
let isPortrait=false,orientationTimer=null
function resize(){
  const vv=window.visualViewport
  const vw=vv?vv.width:innerWidth
  const vh=vv?vv.height:innerHeight
  if(vw<=0||vh<=0)return
  const nextPortrait=vw<vh
  if(nextPortrait&&!isPortrait){
    dragState=null;hover=null
    const ghost=$('dragGhost')
    if(ghost)ghost.hidden=true
    if($('cardTip'))hideTip()
  }
  isPortrait=nextPortrait
  document.body.dataset.orientation=isPortrait?'portrait':'landscape'
  const mask=$('rotateMask')
  if(mask)mask.hidden=!isPortrait
  const k=Math.min(vw/1536,vh/864)
  $('game').style.transform='scale('+k+') translate(-50%,-50%)'
  // HUD 分两档：舞台实际显示宽度不足 800px 用窄屏（手机），否则宽屏（PC / Pad）。
  document.body.dataset.hud=1536*k<800-1e-6?'narrow':'wide'
}
function onViewportChange(){
  resize()
  requestAnimationFrame(resize)
  clearTimeout(orientationTimer)
  orientationTimer=setTimeout(resize,250)
}
resize()
window.addEventListener('resize',resize)
window.addEventListener('orientationchange',onViewportChange)
screen.orientation?.addEventListener?.('change',onViewportChange)
window.visualViewport?.addEventListener('resize',resize)
window.visualViewport?.addEventListener('scroll',()=>{if(scrollX||scrollY)scrollTo(0,0);resize()})
// Prevent pinch-zoom & gesture zoom on iOS Safari / Android / trackpads while preserving single-finger scroll & drag.
for(const ev of ['gesturestart','gesturechange','gestureend']){
  document.addEventListener(ev,e=>e.preventDefault(),{passive:false})
}
for(const ev of ['touchstart','touchmove']){
  document.addEventListener(ev,e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
}
document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})
function tone(freq,len=.12,end=freq,volume=.045){
  if(!sound||!audio)return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.type='sine'
  osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+len)
}
function unlock(){
  if(document.fullscreenElement||window.matchMedia?.('(display-mode: standalone)').matches){
    screen.orientation?.lock?.('landscape')?.catch?.(()=>{})
  }
  if(!sound||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
}
document.addEventListener('pointerdown',unlock)
function say(msg,ms=1600){toast=msg;until=performance.now()+ms}
function onBattleEvent(type,u,data){
  if(type==='thunder'||type==='musou'||type==='tenko')tone(1200,.65,72,.13)
  if(type==='balemoon'){tone(220,.55,68,.12);tone(1280,.18,960,.06)}
  if(type==='claw')tone(730,.18,80,.06)
  if(type==='sumeruAttack'||type==='fontaineAttack')tone(u.kind==='dehya'||u.kind==='navia'?200:u.kind==='neuvillette'?420:640,.16,130,.04)
  if(type==='clorindeShot')tone(1120,.14,220,.06)
  if(type==='clorindePierce'){tone(1680,.18,180,.08);tone(320,.34,65,.10)}
  if(type==='approval'){tone(660,.22,990);tone(990,.14,1320,.035)}
  if(type==='mapleRise')tone(260,.32,820)
  if(type==='mapleLand')tone(520,.21,90)
  if(type==='fontaineBuff')tone(760,.18,1180,.05)
  if(type==='firework')tone(980,.26,240,.08)
  if(type==='soother'){tone(520,.34,110,.09);tone(940,.22,1360,.05)}
  if(type==='natlan'&&data.action==='汲取'){const shift=(data.slashIndex||0)*140;tone(980+shift,.16,260+shift*.3,.06);tone(1480+shift,.12,720+shift*.4,.04)}
  if(type==='natlanStrike')tone(data.heal?570:320,.16,data.heal?980:85,.035)
  if(type==='alert')tone(480,.22,760,.035)
  if(type==='cancel')tone(1320,.21,720,.055)
  if(type==='phoenix')tone(660,.7,62,.15)
  if(type==='xiaoDash')tone(980,.22,220,.11)
  if(type==='crane')tone(780,.18,1240,.04)
  if(type==='windDrop')tone(520,.14,190,.045)
  if(type==='warning'){tone(740,.65,240,.1);return}
  if(type==='wave'){
    tone(390,.6,780)
    if(data>1&&stage.waveBonus){
      const bonus=$('bonus')
      bonus.textContent='+'+stage.waveBonus
      bonus.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-32px)'}],{duration:1200})
    }
    return
  }
  if(type==='income'){
    tone(910,.24,1460)
    if(!u){$('money').animate([{color:'#78efff',transform:'scale(1.18)'},{}],{duration:450});return}
  }
  if(type==='hit'&&!Musou.active()){
    if(data.reaction)tone(1320,.4,400)
    else tone(180,.1,60)
  }
  if(type==='rifle')tone(245,.16,43,.09)
  if(type==='jelly')tone(620,.36,1240)
  if(type==='heal'&&data.source.kind==='kokomi')tone(880,.25,1320)
  if(type==='summon')tone(510,.38,1180)
  if(type==='wardUp')tone(300,.48,670)
  if(type==='wardHit'&&data.broken)tone(1250,.36,210)
  if(type==='blast')tone(175,.48,30,.13)
  if(type==='bolt'&&(u.kind==='lisa'||u.kind==='yae')){
    tone(u.kind==='yae'?1560:1300,.17,u.kind==='yae'?260:145)
  }
  if(type==='shoot'||type==='slash'){
    type==='shoot'?tone(540,.16,130):tone(1180,.25,290)
  }
  if(type==='breach')tone(210,.55,48,.14)
  effect(type,u,data)
}
function setStartLabel(live){
  $('start').classList.toggle('live',live)
  $('start').querySelector('span').textContent=live?'暂停':'开始战斗'
  $('startIcon').setAttribute('href',live?'#ic-pause':'#ic-battle')
}
function hideTip(){clearTimeout(tipTimer);tipTimer=null;$('cardTip').hidden=true}
function showTip(id){
  const h=heroes[id]
  if(!h||modal)return
  const tip=$('cardTip'),el=heroElement(id)
  tip.dataset.element=el
  const tags=h.tags?.length?h.tags.map(t=>'<span class="tipTag">'+t+'</span>').join(''):''
  const extra=id==='mavuika'?'':id==='venti'?'<p class="tipFinisher">终结技：原地再次部署立即释放「高天之歌」并刷新满状态；移至其他空地静默移位；移除或牺牲时释放「高天之歌」。</p>':h.tags?.includes('终结技')?'<p class="tipFinisher">终结技：在场时花费相同原石可再次部署，静默移至空地或当前格并刷新为全新状态。</p>':''
  tip.innerHTML='<strong>'+h.name+tags+'</strong><p>'+(fieldHints[id]||h.tip||skill(h))+'</p>'+extra
  tip.hidden=false
}
function hideInspector(){inspectedUnit=null;$('unitInspector').hidden=true}
function salonStatus(u){
  const remaining=end=>(Math.ceil((end-game.time-1e-8)*10)/10).toFixed(1)+' 秒'
  const fanfare='气氛值 '+Math.floor(u.fanfare)+' / '+heroes.furina.fanfareCap
  if(u.form==='pneuma'){
    const singer=game.singers.find(s=>s.owner===u)
    const heal=singer?'众水的歌者　'+remaining(singer.nextHeal)+'后治疗':'众水的歌者　准备中'
    return ['白芙 · 众水的歌者',fanfare,heal].join('\n')
  }
  const next=u.next>game.time+1e-8?'下次召唤　'+remaining(u.next):'召唤就绪，等待目标'
  const members=game.salons.filter(s=>s.owner===u)
  return ['黑芙 · 孤心沙龙',fanfare,next,
    ...members.map(s=>s.def.name+'　剩 '+remaining(s.expires))].join('\n')
}
function riftStatus(u){
  const bonus=u.iceUntil>game.time?Math.round(u.iceBonus*100):0
  return '虚境裂隙 '+u.rifts.length+' / '+heroes.skirk.riftCap+' · 冰伤 +'+bonus+'% · '+Math.max(0,u.absorbAt-game.time).toFixed(1)+' 秒后吸收'
}
function lampStatus(u){
  return '下次产石 '+Math.max(0,u.next-game.time).toFixed(1)+' 秒'
}
function hutaoStatus(u){
  const h=heroes.hutao,maxHp=u.maxHp??h.hp
  const bonus=Math.round(((Math.max(0,(maxHp-u.hp)/maxHp)/h.lossStep)*h.lossDamage)*10)/10
  return '低血增伤 +'+bonus+' · 安神秘法 '+(u.sootherUsed?'已释放':'待命')
}
function showInspector(u){
  if(!u||u.dead||!game.units.includes(u))return hideInspector()
  inspectedUnit=u
  const h=heroes[u.kind],el=heroElement(u.kind),ins=$('unitInspector')
  ins.dataset.element=el
  const stats=[]
  if(u.kind==='raiden')stats.push('愿力 '+(u.wishes||0)+' / '+h.capacity)
  if(u.kind==='arlecchino')stats.push('生命之契 '+Math.round(u.bond||0))
  if(u.kind==='hutao')stats.push('<span id="hutaoStatus">'+hutaoStatus(u)+'</span>')
  if(u.kind==='dori')stats.push('<span id="lampStatus">'+lampStatus(u)+'</span>')
  if(u.kind==='furina')stats.push('<span id="salonStatus">'+salonStatus(u)+'</span>')
  if(u.kind==='chevreuse'&&u.overloadUntil>game.time)stats.push('超载光环 +30%')
  if(u.kind==='neuvillette')stats.push('源水之滴 '+(game.droplets?.length||0)+' / '+heroes.sigewinne.dropletCap)
  if(u.kind==='skirk')stats.push('<span id="riftStatus">'+riftStatus(u)+'</span>')
  if(u.kind==='mavuika')stats.push((u.col<h.rear?'焚曜之环':'驰轮车')+' · 强化 '+(u.upgrades||0)+' / 2')
  if(stage.region==='natlan')stats.push('<span id="opalStatus">'+(u.opal?'白曜盾 '+Math.ceil(u.opal):'')+'</span>')
  if(u.shield)stats.push('普通盾 '+Math.ceil(u.shield))
  if(u.jade)stats.push('玉璋盾 '+Math.ceil(u.jade))
  ins.innerHTML='<div class="insHead"><canvas width="270" height="200"></canvas><div><strong>'+h.name+'</strong><small>生命 '+Math.ceil(u.hp)+' / '+h.hp+'</small></div></div>'+
    '<div class="insHp"><i style="width:'+Math.max(0,Math.min(100,u.hp/h.hp*100))+'%"></i></div>'+
    (stats.length?'<div class="insStats">'+stats.join(' · ')+'</div>':'')
  portrait(ins.querySelector('canvas'),u.kind)
  ins.hidden=false
}
function reset(index=levelIndex,options={}){
  levelIndex=index
  stage=index==='trial'?Rules.trial:Rules.levels[index]
  game=new Engine.Game(onBattleEvent,Math.random,stage)
  document.body.dataset.region=stage.region
  document.body.dataset.scene=stage.scene||''
  document.body.dataset.phase=game.state
  total=stage.waves.flat().length
  keys=game.team||[]
  editingTeam=false
  draft=keys.slice()
  guardChoice=game.guardian
  document.querySelector('h1').innerHTML='<span>'+stage.code+'</span>'+stage.name
  buildCards()
  buildTrack()
  selected=modal=hover=pendingRemove=null;lastLives=game.lives;until=acc=0;speed=1;fx.length=0
  hideTip();hideInspector()
  $('dragGhost').hidden=true
  document.body.classList.remove('musou','balemoon','team-select')
  $('teamDeck').hidden=true
  hideTeamWarn()
  $('game').classList.remove('hurt','removing')
  $('overlay').hidden=true
  $('speed').querySelector('span').textContent='1×'
  $('speed').classList.remove('fast')
  $('bonus').getAnimations().forEach(a=>a.cancel())
  setStartLabel(false)
  update()
  if(options.stayOnTitle){
    openTitle()
    return
  }
  inTitle=false
  document.body.classList.remove('title-screen')
  $('titleScreen').hidden=true
  if(!game.team)openModal('team')
}
function start(){
  if(modal)return
  if(game.state!=='ready'){openModal('pause');return}
  selected=null;until=0;hideTip();hideInspector();game.start()
  document.body.dataset.phase=game.state
  setStartLabel(true)
}
function deploymentError(error,k){
  tone(110)
  const target=error==='原石不足'?$('wallet'):error==='部署冷却中'?cards[k]:null
  if(target){
    target.animate([{translate:'0'},{translate:'-6px'},{translate:'5px'},{translate:'-3px'},{translate:'0'}],{duration:240})
    if(target===$('wallet')){target.classList.add('broke');setTimeout(()=>target.classList.remove('broke'),520)}
  }else say(error)
}
function select(k){
  if(modal||Musou.frozen())return
  hideTip()
  if(selected===k){selected=null;pendingRemove=null;until=0;return}
  const err=k!=='remove'&&game.available(k)
  if(err)return deploymentError(err,k)
  hideInspector()
  selected=k;pendingRemove=null;until=0;tone(520,.1,780)
}
function skill(h){
  if(h.description)return h.description.replace(/。$/,'')
  if(h===heroes.hutao)return '每 '+h.period+' 秒扣当前生命 '+Math.round(h.selfLoss*100)+'% 冲刺攻击同路前方 '+h.range+' 格，基础 '+h.damage+' 火伤（每损 '+Math.round(h.lossStep*100)+'% 生命 +'+h.lossDamage+'）；首达 '+Math.round(h.burstThreshold*100)+'% 血以下释放「安神秘法」，造成 '+h.burstDamage+'（享增伤）2 单位火伤并回复 '+Math.round(h.burstHeal*100)+'% 生命'
  if(h.type==='crane')return '首鹤 '+h.first+' 秒，之后每 '+h.period+' 秒蓄 1 鹤，最多 '+h.capacity+' 只。本行及相邻行遇敌间隔 '+h.releaseGap+' 秒依次发射，优先攻击不同目标。每只 '+h.damage+' 风伤，仅首鹤附风，同轮重复命中减半'
  if(h.type==='heal')return '每 '+h.period+' 秒治疗一次，优先回复同路生命最低者；生命全满时为最前排加 '+h.barrier+' 普通护盾（上限 '+h.barrierCap+'）；均满则不触发'
  if(h.type==='combo')return '每 '+h.period+' 秒攻击三路前方 '+h.range+' 格内最近一名敌人，造成 '+h.damage+' 雷伤。每第 '+h.every+' 击对范围内全体追加 '+h.bonus+' 雷伤（无附着）'
  if(h.splash)return '每次歇 '+Number((h.period-h.windup).toFixed(1))+' 秒、蓄力 '+h.windup+' 秒发射霜华箭，命中点 1×1 范围造成 '+h.damage+' 冰伤'
  if(h.type==='shield')return '初始普通护盾 '+h.shield+'，每 '+h.period+' 秒恢复至满盾'
  if(h.type==='mint'){
    const second=h.second?'，再过 '+h.second+' 秒产出第二次':''
    const timing='首次 '+h.first+' 秒'+second+'，之后每 '+h.period+' 秒产出 '+h.yield+' 原石'
    if(h.rearRate)return timing+'，在璃月最左两列后续生产速度 +'+Math.round((h.rearRate-1)*100)+'%，间隔 '+Number((h.period/h.rearRate).toFixed(2))+' 秒'
    return h.doubleChance?timing+'，在蒙德每次有 '+h.doubleChance*100+'% 概率产出 '+h.yield*2:timing
  }
  if(h.type==='lightning')return '每 '+h.period+' 秒对前方单体造成 20 雷伤（每 '+h.icd+' 击附雷 '+h.amount+'），向附近一名敌人传导 20 雷伤，传导不附雷'
  if(h.type==='bomb')return '部署后 '+h.first+' 秒引爆，3×3 范围造成 '+h.damage+' 火伤并退场'
  if(h.rest&&h.skillDamage)return '每 '+h.period+' 秒攻击同路前方 '+h.range+' 格，普攻 '+h.damage+' 伤无元素，连续 '+h.rest+' 秒未攻击后下一击造成 '+h.skillDamage+' 风伤、附带 '+h.amount+' 单位风并击退 '+h.push+' 格'
  if(h.duration)return '限 '+h.limit+' 名，每 '+h.period+' 秒发射旋风，命中后在目标身后 '+h.behind+' 格聚怪 '+h.duration+' 秒，每 '+h.interval+' 秒造成 '+h.damage+' 风伤共 '+h.pulses+' 段，首段附风'
  return (h.type==='shot'?'远程单体':'前方 '+h.range+' 格群攻')+' / 每 '+h.period+' 秒造成 '+h.damage+' '+elements[h.element].name+'伤'+(h.icd?'（每 '+h.icd+' 击附着 '+h.amount+'）':'')
}
let draft,guardChoice,editingTeam=false
const fieldHints={
  arlecchino:'每次普攻缩短 1 秒部署冷却。消耗生命之契提高伤害，牺牲或移除时释放「如月长存」',
  thoma:'立即给本路最前排 '+heroes.thoma.barrier+' 点盾，每 '+heroes.thoma.period+' 秒刷新，破盾喷火。同路限 1 名',
  yoimiya:'每秒一箭 10 火伤，连续命中同一目标 4 次引爆烟花追加 40 火伤',
  ayaka:'1 秒后放出球形雪暴，遇敌停驻并定身，每 '+heroes.ayaka.interval+' 秒 '+heroes.ayaka.damage+' 冰伤，最多 '+heroes.ayaka.hits+' 次',
  ayato:'水影每 '+heroes.ayato.period+' 秒斩击前方 2 格，第 10 斩群攻后休整 4.5 秒',
  yae:'每株杀生樱每 '+heroes.yae.period+' 秒落雷，招齐后蓄力 9 秒收回，三路共 3 次大型落雷 80 雷伤（空行随机补打，间隔 0.7 秒逐次衰减 50%）',
  itto:'1200 生命，前方 2 格。每承伤 300 积 1 层怪力，强化横扫并破甲',
  raiden:'每 '+heroes.raiden.period+' 秒斩击并积 1 层愿力，首次满层缩短 20 秒部署冷却。离场横斩整行，满 6 层追加身前两列纵斩，每刀 '+heroes.raiden.finisher+' 雷伤，可对空',
  kokomi:'每 '+heroes.kokomi.period+' 秒发射游鱼，命中为三行内生命比例最低的一人回复至多 '+heroes.kokomi.healOnHit+' 点。每 '+heroes.kokomi.jelly.period+' 秒召唤水母，在 3×3 范围挂水并治疗 1 名友方 '+heroes.kokomi.jelly.heal+' 点，共 '+heroes.kokomi.jelly.pulses+' 次。限 '+heroes.kokomi.limit+' 名'
}
function cardRole(h){
  if(h.title||h.role)return h.title||h.role
  if(h.duration)return '聚怪'
  if(h.splash)return '溅射'
  if(h.rest)return '蓄力击退'
  return {mint:'产石',shot:'单体',cleave:'群攻',lightning:'传导',bomb:'爆炸',shield:'护盾',
    meteor:'石化',heal:'治疗护盾',combo:'连击',crane:'三路蓄鹤'}[h.type]||'部署'
}
function bindCardInteractions(b,k){
  let longPressed=false,downX=0,downY=0,dragging=false,pid=null
  b.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'&&!dragState){
      clearTimeout(tipTimer)
      tipTimer=setTimeout(()=>showTip(k),220)
    }
  })
  b.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse')hideTip()
  })
  b.addEventListener('pointerdown',e=>{
    lastPointerType=e.pointerType||'mouse'
    if(modal||Musou.frozen()||(e.pointerType==='mouse'&&e.button!==0))return
    longPressed=false;dragging=false;pid=e.pointerId;downX=e.clientX;downY=e.clientY
    if(e.pointerType==='touch'){
      clearTimeout(tipTimer)
      tipTimer=setTimeout(()=>{
        if(!dragging){longPressed=true;showTip(k)}
      },340)
    }
  })
  const onMove=e=>{
    if(e.pointerId!==pid)return
    const dist=Math.hypot(e.clientX-downX,e.clientY-downY)
    if(!dragging&&dist>12&&!longPressed&&!game.available(k)){
      clearTimeout(tipTimer);hideTip()
      dragging=true
      selected=k;hideInspector();until=0
      const ghost=$('dragGhost')
      ghost.innerHTML='<canvas width="160" height="160"></canvas>'
      portrait(ghost.firstChild,k)
      ghost.hidden=false
      dragState={kind:k,pointerType:e.pointerType}
    }
    if(dragging){
      const yOff=e.pointerType==='touch'?-56:0
      const gr=$('game').getBoundingClientRect()
      const sx=(e.clientX-gr.left)*1536/gr.width
      const sy=(e.clientY+yOff-gr.top)*864/gr.height
      $('dragGhost').style.left=sx+'px'
      $('dragGhost').style.top=sy+'px'
      hover=point({clientX:e.clientX,clientY:e.clientY+yOff})
    }
  }
  const onUp=e=>{
    if(e.pointerId!==pid)return
    pid=null
    clearTimeout(tipTimer);tipTimer=null
    if(longPressed)setTimeout(hideTip,1400)
    if(dragging){
      const yOff=e.pointerType==='touch'?-56:0
      const p=point({clientX:e.clientX,clientY:e.clientY+yOff})
      $('dragGhost').hidden=true
      dragState=null;dragging=false
      if(p){
        const err=game.place(k,p.row,p.col)
        if(err)deploymentError(err,k)
        else{tone(410,.18,850);selected=null;until=0}
      }
      hover=null
      // Swallow trailing click after drag release
      const block=ev=>{ev.stopImmediatePropagation();ev.preventDefault()}
      b.addEventListener('click',block,{capture:true,once:true})
      setTimeout(()=>b.removeEventListener('click',block,{capture:true}),60)
    }
  }
  const signal=cardAbort.signal
  window.addEventListener('pointermove',onMove,{signal})
  window.addEventListener('pointerup',onUp,{signal})
  window.addEventListener('pointercancel',onUp,{signal})
  b.addEventListener('click',e=>{
    if(longPressed){e.stopImmediatePropagation();longPressed=false;return}
    select(k)
  })
}
function buildCardIconTags(k){
  const list=[]
  if(hasFinisherTag(k))list.push({cls:'fin',title:'终结技',svg:finisherIcon})
  if(TeamSelect.isOnce(k))list.push({cls:'once',title:'一次性角色',svg:onceIcon})
  return list.map((t,ti)=>'<b class="cardIconTag '+t.cls+(ti?' second':'')+'" title="'+t.title+'" aria-label="'+t.title+'">'+t.svg+'</b>').join('')
}
function buildCards(){
  cardAbort?.abort()
  cardAbort=new AbortController()
  preparePoses(keys,game.guardian)
  cards={}
  $('cards').replaceChildren()
  $('dock').classList.toggle('compact',keys.length>3)
  for(const [i,k] of keys.entries()){
    const h=heroes[k]
    const b=cards[k]=document.createElement('button')
    b.className='card'
    b.dataset.kind=k
    b.dataset.element=heroElement(k)
    const summary=(h.element?elements[h.element].name+' · ':'')+cardRole(h)
    const role=keys.length<=3?'<i>'+summary+'</i>':''
    const tag=(h.recast||h.tags?.includes('终结技'))?'<b class="cardTag" hidden></b>':''
    b.innerHTML='<canvas width="270" height="200"></canvas><label>'+h.name+'<span>'+gem+h.price+'</span></label>'+role+'<small>'+(i+1)+'</small>'+buildCardIconTags(k)+tag+'<em></em>'
    b.title=h.name+' · '+summary+' · '+h.cooldown+' 秒冷却'
    bindCardInteractions(b,k)
    $('cards').append(b)
  }
  paintCards()
}
function paintCards(){for(const k of keys)if(cards[k])portrait(cards[k].firstChild,k)}
function paintTitle(){
  if(!inTitle)return
  const state=TitleMenu.describeState(cleared,Rules.levels,Rules.chapters,heroes,Rules.guardians)
  if(state.featuredId&&$('titleHeroCanvas'))portrait($('titleHeroCanvas'),state.featuredId)
}
portraitSheet.onload=()=>{paintCards();paintTitle()}
window.addEventListener('load',()=>{
  if(modal==='team')paintTeam()
  paintCards()
  paintTitle()
  if(modal==='levels')for(const canvas of document.querySelectorAll('.choice canvas'))portrait(canvas,canvas.dataset.art)
})
$('remove').onclick=()=>select('remove')
$('cancelFab').onclick=()=>{selected=null;pendingRemove=null;until=0;hideTip()}
$('start').onclick=start
$('speed').onclick=()=>{
  speed=speed===1?2:1
  const sp=$('speed')
  sp.classList.toggle('fast',speed===2)
  sp.querySelector('span').textContent=speed+'×'
  sp.animate([{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:200})
  tone(450*speed)
}
function toggleSound(){
  sound=!sound
  const d=sound?'none':''
  $('mute').style.display=d
  if($('titleMute'))$('titleMute').style.display=d
  unlock();tone(660)
}
$('sound').onclick=toggleSound
$('titleSound').onclick=toggleSound
$('mute').style.display='none'
$('titleMute').style.display='none'
$('pause').onclick=()=>openModal('pause')
$('codex').onclick=()=>openModal('codex')
$('level').onclick=()=>openModal('levels')
$('titleStart').onclick=()=>enterGame()
$('titleStageCard').onclick=()=>enterGame()
$('titleLevels').onclick=()=>openModal('levels')
$('titleProgress').onclick=()=>openModal('levels')
$('titleCodex').onclick=()=>openModal('codex')
function reactionTable(){
  const keys=Object.keys(Rules.reactions)
  const columns=keys.map(k=>'<th scope="col">'+elements[k].name+'</th>').join('')
  const rows=keys.map(k=>{
    const cells=keys.map(base=>{
      const rate=Rules.reactions[k][base]?.consume
      return '<td data-rate="'+(rate??0)+'">'+(rate??'—')+'</td>'
    }).join('')
    return '<tr><th scope="row">'+elements[k].name+'</th>'+cells+'</tr>'
  }).join('')
  return '<table class="reactionTable" aria-label="每单位新附着消耗的底元素量"><thead><tr><th>附着 ↓　底 →</th>'+
    columns+'</tr></thead><tbody>'+rows+'</tbody></table>'
}
function rulePages(){
  const air=stage.waves.some(w=>w.some(e=>enemies[e[2]].air))
  const extra=[
    '<p><b>终结技标签</b>　带有「终结技」标签的角色（温迪、钟离、纳西妲、雷电影、阿蕾奇诺）在场且冷却结束后，花费相同原石可再次部署至空地或自身当前格，静默移位并以全新满状态登场（不触发旧位置的终结技）。仅主动移除或战斗阵亡时触发终结技；温迪原地再部署时额外释放「高天之歌」。</p>',
    '<p><b>纳塔</b>　玛薇卡只能原格再部署，保留生命，每次强化 25%，最多两次。白曜护盾每路仅一面，普通盾与玉璋盾先承伤。希诺宁与伊安珊的增伤可同时生效。</p>',
    '<p><b>枫丹机制</b>　希格雯泡泡结束产出源水之滴（上限 6），那维莱特每次蓄力最多吸收 3 枚，每枚缩短 2 秒并回血 20%。再次部署时原地释放「潮水啊，我已归来！」，攻击周围 3×3 敌人并召唤 6 枚源水之滴。阿蕾奇诺拒接治疗并持有生命之契，离场释放横纵半径各 2 格椭圆范围的厄月火爆。芙宁娜周围 3×3 内友方生命每变动 2%（受击/自扣/治疗）叠加 1 点气氛值，满 100 释放万众狂欢（+75% 伤 10 秒）。夏沃蕾超载触发 3×3 火雷 +30% 增伤（5 秒）。</p>',
    '<p><b>超载</b>　火雷相遇等量抵消，目标和周围一格内的敌人额外受到 20 伤害。</p>',
    '<p><b>超导</b>　冰雷相遇，目标和周围一格内的敌人受到的护甲伤害提高 10%，持续到破甲，不叠加。</p>',
    '<p><b>扩散</b>　1 单位风消耗 0.5 单位火、水、雷或冰，目标额外受到 20 伤害。周围一格内的其他敌人受到 20 点对应元素伤害并附着 1 单位，可继续触发反应。</p>',
    '<p><b>结晶与草反应</b>　岩与风的消耗量相同，均不残留。草与火、水、雷分别触发燃烧、绽放、激化，双向等量消耗。结晶只消耗元素。</p>',
    '<p><b>燃烧</b>　持续 2 秒，每 0.25 秒造成 2 点伤害。每单位草延长 1 秒，每单位水缩短 2 秒。</p>',
    '<p><b>激化</b>　触发时额外造成 20 点伤害。随后 5 秒内的草、雷直击分别触发蔓激化、超激化，每击增加 10 点伤害。</p>',
    '<p><b>绽放</b>　落下草原核，场上至多 5 枚。5 秒后或超过上限时，最早的核在 1×1 内造成 10 点伤害。</p>',
    '<p><b>丰穰之核</b>　妮露周围 3×3 内生成的核，1 秒后在 1×1 内造成 20 点伤害。雷、草无法触发，火可提前引爆。与普通核共用上限。</p>',
    '<p><b>烈绽放与超绽放</b>　火触核改为 20 点范围伤害。雷触核追踪最近且未被其他核锁定的敌人，造成 30 点伤害。敌方引雷时会反过来追踪我方角色。</p>',
    '<p>周围一格包含斜角。</p>'
  ].join('')
  const tactics=(stage.tip?'<p><b>'+stage.code+' · '+stage.name+'</b>　'+stage.tip+'</p>':'')+
    (stage.region==='natlan'?'<p><b>纳塔</b>　大灵按地面单位拦截，免疫对应元素的伤害和附着。绒翼龙、暝视龙能飞越前排。破甲或强制位移可打断蓄力，冻结与石化暂停倒计时。</p>':stage.region==='fontaine'?'<p><b>枫丹</b>　全章敌人均为地面单位。浊水喷吐幻灵和浊水粉碎幻灵永久自挂水，免疫水伤，元素反应不会消耗其水附着。</p>':air&&stage.region==='sumeru'?'<p><b>空中拦截</b>　浮游蕈兽与飞行圣骸兽越过前排，可用弓箭、法器、守护或艾尔海森的镜域拦截。</p>':air?'<p><b>飘浮灵</b>　飞越地面防线，同属性伤害减半。弓箭、法器、钟离、雷电影和所有守护均可对空。</p>':'')+
    (stage.paired?'<p><b>海乱鬼结对</b>　一方倒下后另一方蓄势 4 秒，恢复最多 240 生命，接触秒伤增加 30 点。</p>':'')
  const guardian=Rules.guardians[editingTeam?guardChoice:game.guardian]
  const slots=Math.min(game.pool.length,stage.teamSize)
  const basics=tactics+'<p>先选角色，再点战场空格部署。开战 '+stage.firstWaveDelay+' 秒后出现第一波敌人。敌人越过左边界 1 格扣 1 点生命，漏掉 '+stage.lives+' 只即失败。移除角色不返还原石。</p>'+
    '<p>常驻攻击角色（甘雨、纳西妲及纳塔角色除外）部署后有 '+Rules.firstAttackDelay+' 秒首击前摇，开战前部署的角色从开战时起算。怪物中心到达最右格边界后，远程角色才开始索敌。瞄准蓄力可与前摇同时进行。</p>'+
    '<p>首波逐只入场，间隔至少 '+(stage.pacing.setupGap??stage.pacing.cycle)+' 秒。后续清怪越快，下一波越早来。最终波提前 '+stage.pacing.warning+' 秒预警。</p>'+
    (stage.waves.at(-1)[0][3]!=null?'<p>后期大波分批进攻。批内不同路线最快每 '+stage.pacing.rushGap+' 秒出一只，同一路至少相隔 '+(stage.pacing.rushLaneGap??stage.pacing.cycle)+' 秒。</p>':'')+
    '<p>每 '+stage.incomePeriod+' 秒获得 '+stage.income+' 原石，后续每波补给 '+stage.waveBonus+' 原石。</p>'+
    (guardian?'<p><b>守护 · '+guardian.name+'</b>　敌人抵达左边界时触发，每路'+(Number.isFinite(guardian.uses)?' '+guardian.uses+' 次':'不限次数')+'。</p>':'')+
    '<p>'+(stage.guardians.length?'守护不占出战位。　':'')+(slots>1?'1～'+slots:'1')+' 选角　 R 移除　 右键取消　 空格开战或暂停</p>'
  const reactions='<p><b>元素消耗</b>　每 1 单位新附着（行）消耗表中数值的底元素（列）。横线表示不消耗。</p>'+
    reactionTable()+
    '<p><b>冰草共存</b>　先消耗冰，再用剩余的攻击元素量与草反应。每种附着上限 3，各自每秒衰减 0.2。零附着量不改变附着，草雷直击仍享受激化增伤，雷火直击也能触发普通草原核。</p>'+
    '<p><b>冻结</b>　水冰等量消耗，首次定身 3 秒，同一单位每次重复冻结减少 0.5 秒，最低 0.5 秒。带元素量的火伤会立即融化解冻，伤害翻倍。</p>'+
    '<p><b>感电</b>　水雷等量消耗，每次反应独立造成 3 次伤害，每秒 10 点。</p>'+
    '<p><b>蒸发</b>　水打火造成 2 倍伤害，1 水消耗 2 火。火打水造成 1.5 倍伤害，1 火消耗 0.5 水。</p>'+
    '<p><b>融化</b>　冰打火造成 1.5 倍伤害，消耗 0.5 火。火打冰造成 2 倍伤害，消耗 2 冰。</p>'+extra
  const shields='<p><b>物理护盾</b>　棍棒、岩盾与暴徒木盾按伤害点数抵挡，溢出部分扣生命。超导增伤只作用于物理护盾。</p>'+
    '<p><b>元素护盾</b>　雷锤、冰胖走完一格后各开一次 '+enemies.hammer.ward.amount+' 单位护盾。开盾时清除附着，盾量不衰减。按反应消耗比例削盾，破盾这一击也不伤本体。钟离的天星可直接伤害本体，元素盾量不变。</p>'+
    '<p><b>雷盾</b>　1 单位火、水、冰或草削去 1 单位雷盾。</p>'+
    '<p><b>冰盾</b>　1 单位火削去 2 单位冰盾，1 单位雷或水削去 1 单位冰盾。</p>'+
    '<p><b>风与岩</b>　1 单位风或岩削去 0.5 单位雷盾或冰盾。零附着、同元素和不发生反应的攻击无效。削盾本身不追加反应伤害。</p>'
  return {元素反应:reactions,怪物护盾:shields,关卡规则:basics}
}
function renderTitle(){
  const state=TitleMenu.describeState(cleared,Rules.levels,Rules.chapters,heroes,Rules.guardians)
  $('titleStartLabel').textContent=state.ctaLabel
  $('titleStartBadge').textContent=state.ctaBadge
  $('titleProgressText').textContent='通关 '+state.clearedCount+' / '+state.totalLevels
  $('titleProgressFill').style.width=state.progressPct+'%'
  const card=$('titleStageCard')
  if(state.featuredId)card.dataset.element=heroElement(state.featuredId)
  $('titleStageChapter').textContent='第'+(state.stage.chapter+1)+'章 · '+state.chapter.name
  $('titleStageName').textContent=state.stage.code+' '+state.stage.name
  $('titleStageUnits').textContent='已解锁 '+state.unlockedCount+' / '+state.totalUnits+' 名角色'
  const nationsEl=$('titleNations')
  nationsEl.replaceChildren()
  for(const n of state.nations){
    const b=document.createElement('button')
    b.type='button'
    b.className='titleNation'+(n.active?' active':'')+(n.complete?' complete':'')
    b.dataset.chapter=String(n.index)
    b.innerHTML='<i></i><span>'+n.name+'</span><small>'+n.cleared+'/'+n.total+'</small>'
    b.title='第'+(n.index+1)+'章 · '+n.name+'（'+n.cleared+'/'+n.total+'）'
    b.onclick=()=>openModal('levels',n.index)
    nationsEl.append(b)
  }
  paintTitle()
}
function openTitle(){
  const next=Rules.levels.findIndex(l=>!cleared.has(l.code))
  levelIndex=next<0?Rules.levels.length-1:next
  inTitle=true
  modal='title'
  editingTeam=false
  selected=hover=pendingRemove=null
  hideTip();hideInspector();hideTeamWarn()
  $('dragGhost').hidden=true
  $('overlay').hidden=true
  $('teamDeck').hidden=true
  document.body.classList.remove('team-select','musou','balemoon')
  $('game').classList.remove('hurt','removing')
  document.body.classList.add('title-screen')
  $('titleScreen').hidden=false
  renderTitle()
}
function enterGame(){
  if(!inTitle)return
  const state=TitleMenu.describeState(cleared,Rules.levels,Rules.chapters,heroes,Rules.guardians)
  if(levelIndex!==state.nextIndex||stage!==state.stage){
    reset(state.nextIndex)
    return
  }
  inTitle=false
  document.body.classList.remove('title-screen')
  $('titleScreen').hidden=true
  if(!game.team){
    openModal('team')
    return
  }
  modal=null
  update()
  draw(game,selected,hover,0,idle)
}
function closeModal(){
  if(inTitle){
    $('overlay').hidden=true
    modal='title'
    renderTitle()
    return
  }
  if(editingTeam||!game.team)return openModal('team')
  modal=null
  $('overlay').hidden=true
  $('teamDeck').hidden=true
  document.body.classList.remove('team-select')
}
function invaders(level){
  const kinds=new Set(level.waves.flat().map(e=>e[2]))
  if(level.region==='fontaine')return [...kinds].map(k=>enemies[k].name)
  if(level.tip)return [level.tip,...[...kinds].map(k=>enemies[k].name)]
  return [...kinds].map(k=>enemies[k].name).filter(n=>n.startsWith('愚人众')).map(n=>n.slice(3))
}
function chapterMenu(initialChapter=stage.chapter){
  $('content').innerHTML='<div class="tabs"></div><div class="choices"></div>'
  const [tabs,choices]=$('content').children
  for(const [chapter,map] of Rules.chapters.entries()){
    const tab=document.createElement('button')
    tab.textContent='第'+(chapter+1)+'章 · '+map.name
    tab.onclick=()=>{
      tabs.querySelector('.current')?.classList.remove('current')
      tab.classList.add('current')
      choices.replaceChildren()
      choices.dataset.region=map.region
      for(const [i,level] of Rules.levels.entries()){
        if(level.chapter!==chapter)continue
        const entry=document.createElement('button')
        entry.className='choice'+(i===levelIndex?' current':'')
        const status=cleared.has(level.code)?'已通关 · ':''
        const hint=levelUnlockHint(level)
        entry.title=invaders(level).join(' · ')
        entry.dataset.cleared=String(cleared.has(level.code))
        entry.innerHTML='<strong><b>'+level.code+'</b>'+level.name+'</strong><span>'+status+(level.scene?(level.scene==="forest"?"雨林 · ":"沙漠 · "):"")+level.waves.length+' 波</span><small>'+hint+'</small><canvas width="270" height="200"></canvas>'
        entry.lastChild.dataset.art=level.unlock
        portrait(entry.lastChild,level.unlock)
        entry.onclick=()=>inTitle?reset(i):(i===levelIndex&&!['won','lost'].includes(game.state)?closeModal():reset(i))
        choices.append(entry)
      }
    }
    tabs.append(tab)
  }
  tabs.children[Math.max(0,Math.min(Rules.chapters.length-1,initialChapter))].click()
  if(!inTitle&&(game.time||game.units.length))$('content').insertAdjacentHTML('beforeend','<p class="switchAlert">切换关卡会重置本局进度</p>')
}
function showIntel(){
  $('modalTitle').textContent=stage.code+' · '+stage.name
  $('content').innerHTML='<div class="tabs"></div><p class="scoutTip"></p><div class="routes"></div><p class="tactic"></p>'
  const [tabs,caption,routes,hint]=$('content').children
  for(const [i,wave] of stage.waves.entries()){
    const tab=document.createElement('button')
    tab.textContent='第 '+(i+1)+' 波 · '+wave.length+' 只'
    tab.onclick=()=>{
      tabs.querySelector('.current')?.classList.remove('current')
      tab.classList.add('current')
      const air=wave.some(e=>enemies[e[2]].air)
      caption.hidden=!air
      caption.textContent=air?'飞行（对空角色及守护可攻击）':''
      const mirrored=list=>list.length%2===0&&list.slice(0,list.length/2).every((e,i)=>e[1]===list[i+list.length/2][1]&&e[2]===list[i+list.length/2][2])
      const extra=stage.region==='natlan'&&!mirrored(wave)&&enemies[wave.at(-2)?.[2]]?.partner?2:0
      if(stage.region==='natlan'){
        caption.hidden=false
        caption.textContent=(air?'紫色为飞行单位，需对空攻击。':'')+(extra?'常规编队出场两轮，末尾追加一对深渊魔物。数字为最早入场秒数。':'每格代表两只同种敌人，标注两次最早入场时间（秒）。点击查看对策。')
      }
      // Each Natlan formation repeats in the same lane order.
      const half=(wave.length-extra)/2
      const formation=stage.region==='natlan'?wave.slice(0,half).concat(wave.slice(2*half)):wave
      routes.replaceChildren()
      for(let row=0;row<stage.rows;row++){
        const lane=document.createElement('div')
        lane.innerHTML='<b>第 '+(row+1)+' 路</b>'
        for(const [index,[offset,r,key]] of formation.entries()){
          if(row!==r)continue
          const e=enemies[key]
          const chip=document.createElement('button')
          chip.className=e.air?'air':''
          chip.title=e.name
          const title=e.immuneElement?e.name.split('·')[0]+' · '+elements[e.immuneElement].name+'免':e.name.split('·').at(-1).replace('特化型机关','特化型')
          if(!e.natlan)chip.innerHTML='<canvas width="96" height="96"></canvas>'+title
          else{
            const arrivals=index<half?[offset,wave[index+half][0]]:[offset]
            const times=arrivals.map(t=>Number(t.toFixed(2))).join(' / ')
            chip.innerHTML='<canvas width="96" height="96"></canvas><b>'+title+'</b><time>'+times+'</time>'
            chip.title=e.name+' ×'+arrivals.length+' · '+times+' 秒'
          }
          const paint=()=>{
            const c=chip.firstChild.getContext('2d')
            if(e.sumeru||e.fontaine||e.natlan)islandPose(c,key,false,48,90,82,92,true)
            else sprite(c,key,48,90,81,true)
          }
          if(document.readyState==='complete')paint()
          else window.addEventListener('load',paint,{once:true})
          chip.onclick=()=>{
            routes.querySelector('.focus')?.classList.remove('focus')
            chip.classList.add('focus')
            hint.textContent=e.name+'　·　'+(e.natlan?e.skill+'　'+e.description+e.counter:e.counter||codexEntry(key).text)
          }
          lane.append(chip)
        }
        routes.append(lane)
      }
      hint.textContent=stage.region==='natlan'?stage.tip:stage.region==='fontaine'?'点击敌人查看技能':'点击敌人查看对策'
    }
    tabs.append(tab)
  }
  tabs.firstChild.click()
}
function hasPrimoTag(id){return !!heroes[id]?.tags?.includes('原石')}
function hasFinisherTag(id){return !!heroes[id]?.tags?.includes('终结技')}
function hideTeamWarn(){$('teamWarn')?.remove()}
function showTeamWarn(onProceed,onAdjust){
  hideTeamWarn()
  const names=game.pool.filter(hasPrimoTag).map(id=>heroes[id].name).join('、')
  const wrap=document.createElement('div')
  wrap.id='teamWarn'
  wrap.setAttribute('role','alertdialog')
  wrap.setAttribute('aria-modal','true')
  wrap.innerHTML='<div class="warnCard"><h3>'+gem+'未选择原石生产角色</h3>'+
    '<p>当前出战阵容没有带「原石」标签的角色（'+names+'），战斗中将没有能生产原石的角色。是否仍要出战？</p>'+
    '<div class="warnActions"><button type="button" class="warnBack">返回调整</button><button type="button" class="warnGo">仍要出战</button></div></div>'
  wrap.querySelector('.warnBack').onclick=()=>{hideTeamWarn();onAdjust?.()}
  wrap.querySelector('.warnGo').onclick=()=>{hideTeamWarn();onProceed()}
  wrap.onclick=e=>{if(e.target===wrap){hideTeamWarn();onAdjust?.()}}
  $('teamDeck').append(wrap)
  wrap.querySelector('.warnBack').focus()
}
function openModal(mode,arg){
  hideTip();hideInspector();hideTeamWarn()
  if(mode==='team'){
    inTitle=false
    document.body.classList.remove('title-screen')
    $('titleScreen').hidden=true
    modal='team'
    $('overlay').hidden=true
    $('teamDeck').hidden=false
    document.body.classList.add('team-select')
    showTeam()
    return
  }
  $('modal').dataset.mode=mode
  $('modal').classList.toggle('teamPanel',false)
  $('modal').classList.toggle('catalog',mode==='codex')
  modal=mode
  const end=mode==='won'||mode==='lost'
  $('overlay').hidden=false
  $('modalTitle').textContent=({codex:'冒险图鉴',levels:'选择关卡',pause:'战斗暂停',won:'守卫成功',lost:'防线失守'})[mode]
  $('content').innerHTML='<div class="stageName">'+stage.code+'　'+stage.name+'</div>'
  if(game.state!=='ready')$('content').insertAdjacentHTML('beforeend','<div class="summary">'+
    '<div>击败敌人<b>'+game.kills+'</b></div><div>元素反应<b>'+game.reactionCount+'</b></div>'+
    '<div>战斗用时<b>'+Math.floor(game.time/60)+' : '+String(Math.floor(game.time%60)).padStart(2,'0')+'</b></div></div>')
  if(mode==='won'&&stage!==Rules.trial&&!cleared.has(stage.code)){
    cleared.add(stage.code)
    let saved=true
    try{localStorage.setItem(saveKey,JSON.stringify([...cleared]))}catch{saved=false}
    const message=stage.rewards.length?'已解锁 · '+stage.rewards.map(unitName).join('、'):stage.code+' 已通关'
    const done=Rules.levels.every(l=>l.chapter!==stage.chapter||cleared.has(l.code))
    const completion=cleared.size===Rules.levels.length?' · 全部关卡通关':done?' · '+Rules.chapters[stage.chapter].name+'全章通关':''
    $('content').insertAdjacentHTML('beforeend','<p class="reward">'+message+completion+'</p>')
    if(!saved)$('content').insertAdjacentHTML('beforeend','本次进度仅在当前页面有效')
  }
  $('content').scrollTop=0
  const footer=document.querySelector('footer')
  footer.replaceChildren()
  function button(text,fn,style='',host=footer){
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=style;host.append(b);return b
  }
  if(mode==='intel'){
    showIntel()
    button('返回选人',closeModal)
    return
  }
  if(mode==='team')return showTeam(button)
  if(mode==='codex'){
    showCodex($('content'),rulePages())
    button('返回',closeModal)
    return
  }
  if(mode==='levels'){
    chapterMenu(typeof arg==='number'?arg:stage.chapter)
    button('测试关 · '+Rules.trial.name,()=>reset('trial'),'secondary')
    button('返回',closeModal)
    return
  }
  button(end?'再来一局':'重新开始',()=>reset(),end?'':'secondary')
  if(mode==='won'&&stage!==Rules.trial&&levelIndex+1<Rules.levels.length)button('进入下一关',()=>reset(levelIndex+1))
  if(end)button('选择关卡',()=>openModal('levels'),'secondary')
  if(!end&&game.state==='ready'&&!game.units.length&&(stage.guardians.length||game.pool.length>stage.teamSize)){
    button('调整阵容',()=>{draft=keys.slice();guardChoice=game.guardian;openModal('team')},'secondary')
  }
  button('返回主菜单',()=>openTitle(),'secondary')
  if(!end)button(game.state==='ready'?'继续布阵':'继续战斗',closeModal)
  if(end)mode==='won'?tone(523,.9,1568,.1):tone(330,1,82,.1)
}
function paintTeam(){
  for(const b of document.querySelectorAll('[data-pick]'))portrait(b.firstChild,b.dataset.pick)
  for(const b of document.querySelectorAll('[data-guard]'))portrait(b.firstChild,b.dataset.guard)
  refreshTeamDock()
  refreshTeamSpotlight()
}
function showTeam(){
  editingTeam=true
  const size=Math.min(stage.teamSize,game.pool.length)
  if(!focusedTeamId||(!game.pool.includes(focusedTeamId)&&!stage.guardians.includes(focusedTeamId))){
    focusedTeamId=draft[0]||stage.recommended?.[0]||game.pool.at(-1)||stage.guardians[0]||null
  }
  const filterEl=$('teamFilter')
  let elSel=null
  function buildFilterBar(){
    const mk=(label,el)=>{
      const b=document.createElement('button')
      b.type='button'
      b.dataset.filter=el||'all'
      if(el){
        b.dataset.element=el
        b.innerHTML='<i class="filterDot"></i>'+label
      }else b.textContent=label
      b.setAttribute('aria-pressed',String(el?elSel===el:elSel===null))
      b.onclick=()=>{
        elSel=el?(elSel===el?null:el):null
        buildFilterBar()
        applyFilters()
      }
      return b
    }
    filterEl.replaceChildren(mk('全部',null),...ELEMENT_FILTERS.map(([k,n])=>mk(n,k)))
  }
  const navEl=$('deckNav')
  navEl.replaceChildren()
  const addNav=(text,fn)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=text;b.onclick=fn;navEl.append(b)
  }
  addNav('主菜单',()=>openTitle())
  addNav('选择关卡',()=>openModal('levels'))
  addNav('冒险图鉴',()=>openModal('codex'))
  if(stage.tip||stage.region==='fontaine')addNav('波次情报',()=>openModal('intel'))

  const poolEl=$('pool')
  poolEl.replaceChildren()
  const allPoolButtons=[]
  const guardBtns=[]
  const regionGroups=[]
  for(const chapter of Rules.factions){
    const chapterHeroes=game.pool.filter(id=>unitRegion(id)===chapter.region)
    const chapterGuards=stage.guardians.filter(id=>unitRegion(id)===chapter.region)
    if(!chapterHeroes.length&&!chapterGuards.length)continue
    const section=document.createElement('section')
    section.className='regionGroup'
    section.dataset.region=chapter.region
    const header=document.createElement('div')
    header.className='regionHeader'
    header.innerHTML='<h3>'+chapter.name+'</h3><span class="regionLine" aria-hidden="true"></span>'
    const grid=document.createElement('div')
    grid.className='regionGrid'
    const groupButtons=[]
    for(const id of chapterHeroes){
      const h=heroes[id],pick=document.createElement('button')
      pick.type='button'
      const canAir=IslandBattle.canHitAir(h)
      pick.dataset.pick=id
      pick.dataset.element=heroElement(id)
      pick.dataset.region=chapter.region
      pick.dataset.air=String(canAir)
      let badges=''
      if(canAir)badges+='<b class="airFlag" title="可攻击飞行敌人" aria-label="可攻击飞行敌人">'+airIcon+'</b>'
      if(hasPrimoTag(id))badges+='<b class="primoFlag" title="产原石" aria-label="产原石">'+gem+'</b>'
      if(hasFinisherTag(id))badges+='<b class="finisherFlag" title="终结技" aria-label="终结技">'+finisherIcon+'</b>'
      if(TeamSelect.isOnce(id))badges+='<b class="onceFlag" title="一次性角色" aria-label="一次性角色">'+onceIcon+'</b>'
      pick.innerHTML='<canvas width="270" height="200"></canvas><i></i><div class="poolBadges">'+badges+'</div><span><b>'+h.name+'</b><small>'+gem+h.price+'</small></span>'
      pick.title=h.name+' · '+h.cooldown+' 秒冷却 · '+(fieldHints[id]||h.tip||skill(h))
      pick.onpointerenter=()=>{focusedTeamId=id;refreshTeamSpotlight();syncFocus()}
      pick.onclick=()=>{
        focusedTeamId=id
        const i=draft.indexOf(id)
        if(i>=0){
          draft.splice(i,1)
          refresh()
          return
        }
        if(draft.length>=size)return say('阵容已满')
        const slotIndex=draft.length
        const targetSlot=$('cards').children[slotIndex]
        draft.push(id)
        syncPoolStates()
        refreshTeamSpotlight()
        refreshSynergy()
        TeamSelect.flyToSlot(pick,targetSlot,id,heroElement(id),portrait,()=>refreshDock(slotIndex))
      }
      allPoolButtons.push(pick)
      groupButtons.push(pick)
      grid.append(pick)
    }
    for(const id of chapterGuards){
      const g=Rules.guardians[id],b=document.createElement('button')
      b.type='button'
      b.id=id==='diluc'?'guardian':'guardian'+id[0].toUpperCase()+id.slice(1)
      b.dataset.guard=id
      b.dataset.element=heroElement(id)
      b.dataset.region=chapter.region
      b.dataset.air='true'
      const effect=id==='diluc'?'整行 '+g.damage+' 火伤'
        :id==='clorinde'?'无限次 · 3×80 雷枪 + 240 贯穿 · 冷却 '+g.cooldown+' 秒'
        :id==='cyno'?'三爪各 '+g.damage+' 雷伤 · 冷却 6 秒'
        :id==='xiao'?g.damage+' 风伤 · 击退 '+g.push+' 格'
        :'本路 '+g.damage+' / 邻路 '+g.adjacent+' 雷伤'
      b.innerHTML='<canvas width="270" height="200"></canvas><em class="pGuardIcon" title="守护 · 不占出战位" aria-label="守护">'+shieldIcon+'</em><div class="poolBadges"><b class="airFlag" title="可攻击飞行敌人" aria-label="可攻击飞行敌人">'+airIcon+'</b></div><span><b>'+g.name+'</b><small class="guardMark">×'+(Number.isFinite(g.uses)?g.uses:'∞')+'</small></span>'
      b.title=g.name+'（守护 · 不占出战位） · '+Rules.unlockCondition(id)+(Number.isFinite(g.uses)?' · 每路 '+g.uses+' 次':'')+' · '+effect
      b.onpointerenter=()=>{focusedTeamId=id;refreshTeamSpotlight();syncFocus()}
      b.onclick=()=>{
        focusedTeamId=id
        if(guardChoice===id){guardChoice=null;refresh();return}
        guardChoice=id
        syncPoolStates()
        refreshTeamSpotlight()
        refreshSynergy()
        TeamSelect.flyToSlot(b,$('guardSlot'),id,heroElement(id),portrait,()=>renderGuardSlot())
      }
      guardBtns.push(b)
      allPoolButtons.push(b)
      groupButtons.push(b)
      grid.append(b)
    }
    section.append(header,grid)
    poolEl.append(section)
    regionGroups.push({section,buttons:groupButtons})
  }
  const emptyEl=document.createElement('div')
  emptyEl.className='poolEmpty'
  emptyEl.hidden=true
  emptyEl.textContent='当前筛选条件下暂无角色'
  poolEl.append(emptyEl)

  function applyFilters(){
    for(const btn of allPoolButtons)btn.hidden=!(!elSel||btn.dataset.element===elSel)
    let anyVisible=false
    for(const {section,buttons} of regionGroups){
      const visible=buttons.filter(b=>!b.hidden).length
      section.hidden=visible===0
      if(visible>0)anyVisible=true
    }
    emptyEl.hidden=anyVisible
  }
  function syncFocus(){
    for(const btn of allPoolButtons){
      const id=btn.dataset.pick||btn.dataset.guard
      btn.classList.toggle('is-focused',id===focusedTeamId)
    }
  }
  function pulsePrimos(){
    let firstPrimo=null
    for(const b of poolEl.querySelectorAll('[data-pick]')){
      if(!hasPrimoTag(b.dataset.pick))continue
      if(!firstPrimo)firstPrimo=b
      b.classList.remove('primoPulse')
      void b.offsetWidth
      b.classList.add('primoPulse')
      setTimeout(()=>b.classList.remove('primoPulse'),1500)
    }
    firstPrimo?.scrollIntoView({block:'nearest'})
  }
  function pulseGuards(){
    let firstGuard=null
    for(const b of guardBtns){
      if(!firstGuard)firstGuard=b
      b.classList.remove('guardPulse')
      void b.offsetWidth
      b.classList.add('guardPulse')
      setTimeout(()=>b.classList.remove('guardPulse'),1500)
    }
    firstGuard?.scrollIntoView({block:'nearest'})
  }
  function renderGuardSlot(){
    const slot=$('guardSlot')
    const wMap={9:98,8:112,7:124}
    $('dock').style.setProperty('--guard-w',(wMap[size]||136)+'px')
    $('dock').classList.toggle('is-6',size<=6)
    if(guardChoice&&Rules.guardians[guardChoice]){
      const g=Rules.guardians[guardChoice]
      const uses=Number.isFinite(g.uses)?'×'+g.uses:'×∞'
      const btn=document.createElement('button')
      btn.type='button'
      btn.className='guardCard'
      btn.dataset.element=heroElement(guardChoice)
      btn.title=g.name+'（守护）· 点击卸下'
      btn.innerHTML='<canvas width="270" height="200"></canvas><em class="pGuardIcon" title="守护 · 不占出战位" aria-label="守护">'+shieldIcon+'</em><label>'+g.name+'<b>'+uses+'</b></label><span class="cardRemoveHint">点击卸下</span>'
      portrait(btn.querySelector('canvas'),guardChoice)
      btn.onpointerenter=()=>{focusedTeamId=guardChoice;refreshTeamSpotlight();syncFocus()}
      btn.onclick=()=>{guardChoice=null;refresh()}
      slot.replaceChildren(btn)
    }else if(stage.guardians.length){
      const empty=document.createElement('button')
      empty.type='button'
      empty.className='guardCard is-empty'
      empty.title='点击高亮可选守护'
      empty.setAttribute('aria-label','选择守护')
      empty.innerHTML=shieldIcon
      empty.onclick=()=>{elSel=null;buildFilterBar();applyFilters();pulseGuards()}
      slot.replaceChildren(empty)
    }else{
      slot.replaceChildren()
    }
  }
  function refreshDock(landedIndex=-1){
    const wrap=$('cards')
    wrap.replaceChildren()
    $('dock').classList.toggle('compact',size>3)
    for(let i=0;i<size;i++){
      const id=draft[i]
      if(!id){
        const empty=document.createElement('div')
        empty.className='card slot-empty'+(i===draft.length?' next-slot':'')
        empty.dataset.slot=i
        empty.innerHTML='<span class="slotIdx">'+(i+1)+'</span><span class="slotHint">'+(i===draft.length?'点击加入':'空位')+'</span>'
        wrap.append(empty)
        continue
      }
      const h=heroes[id]
      const b=document.createElement('button')
      b.type='button'
      b.className='card'+(i===landedIndex?' just-landed':'')
      b.dataset.kind=id
      b.dataset.slot=i
      b.dataset.element=heroElement(id)
      b.draggable=true
      b.innerHTML='<canvas width="270" height="200"></canvas><label>'+h.name+'<span>'+gem+h.price+'</span></label><small>'+(i+1)+'</small>'+buildCardIconTags(id)+'<span class="cardRemoveHint">点击卸下</span><em></em>'
      portrait(b.querySelector('canvas'),id)
      b.onpointerenter=()=>{focusedTeamId=id;refreshTeamSpotlight();syncFocus()}
      b.onclick=()=>{draft.splice(i,1);refresh()}
      b.ondragstart=e=>{teamDragSlot=i;b.classList.add('is-dragging');e.dataTransfer.effectAllowed='move'}
      b.ondragend=()=>{teamDragSlot=null;b.classList.remove('is-dragging');wrap.querySelectorAll('.drag-over').forEach(el=>el.classList.remove('drag-over'))}
      b.ondragover=e=>{if(teamDragSlot==null||teamDragSlot===i)return;e.preventDefault();b.classList.add('drag-over')}
      b.ondragleave=()=>b.classList.remove('drag-over')
      b.ondrop=e=>{
        if(teamDragSlot==null||teamDragSlot===i)return
        e.preventDefault()
        const [moved]=draft.splice(teamDragSlot,1)
        draft.splice(i,0,moved)
        teamDragSlot=null
        refreshDock(i)
        syncPoolStates()
      }
      wrap.append(b)
    }
    renderGuardSlot()
    const ready=draft.length===size
    const confirm=$('confirmTeam')
    confirm.disabled=!ready
    confirm.classList.toggle('incomplete',!ready)
    $('confirmLabel').innerHTML=ready?'确认出战':'待选满<span class="subBadge">'+draft.length+' / '+size+'</span>'
  }
  function syncPoolStates(){
    for(const b of poolEl.querySelectorAll('[data-pick]')){
      const index=draft.indexOf(b.dataset.pick)
      b.setAttribute('aria-pressed',index>=0)
      b.querySelector('i').textContent=index>=0?index+1:''
    }
    for(const b of guardBtns)b.setAttribute('aria-pressed',guardChoice===b.dataset.guard)
    syncFocus()
  }
  function refreshSynergy(){
    TeamSelect.renderSynergy($('synergyCard'),{draft,guardChoice,size,pool:game.pool},{
      heroElement,
      hasPrimo:hasPrimoTag,
      onPrimoClick:()=>{elSel=null;buildFilterBar();applyFilters();pulsePrimos()}
    })
  }
  refreshTeamDock=()=>{if(modal==='team')refreshDock()}
  refreshTeamSpotlight=()=>{if(modal==='team'&&focusedTeamId)TeamSelect.renderSpotlight($('spotlight'),focusedTeamId,{heroElement,hasPrimo:hasPrimoTag,hasFinisher:hasFinisherTag,portrait,icons:teamIcons})}
  function refresh(){
    syncPoolStates()
    refreshDock()
    refreshSynergy()
    refreshTeamSpotlight()
  }
  $('clearTeam').onclick=()=>{draft=[];refresh()}
  const commitTeam=()=>{
    const err=game.chooseTeam(draft,guardChoice)
    if(err)return say(err)
    editingTeam=false
    keys=game.team
    buildCards()
    closeModal()
    update()
  }
  $('confirmTeam').onclick=()=>{
    const poolHasPrimo=game.pool.some(hasPrimoTag)
    const draftHasPrimo=draft.some(hasPrimoTag)
    if(poolHasPrimo&&!draftHasPrimo){
      showTeamWarn(commitTeam,()=>{
        elSel=null
        buildFilterBar()
        applyFilters()
        pulsePrimos()
      })
      return
    }
    commitTeam()
  }
  buildFilterBar()
  applyFilters()
  paintTeam()
  refresh()
}
function point(e){
  const rect=field.getBoundingClientRect()
  const col=Math.floor(((e.clientX-rect.left)*1536/rect.width-left)/cw)
  const row=Math.floor(((e.clientY-rect.top)*864/rect.height-topY)/ch)
  return col>=0&&col<stage.cols&&row>=0&&row<stage.rows?{row,col}:null
}
field.onpointerdown=e=>{lastPointerType=e.pointerType||'mouse'}
field.onpointermove=e=>{hover=point(e)}
field.onpointerleave=()=>{hover=null}
field.oncontextmenu=e=>{e.preventDefault();selected=null;pendingRemove=null;until=0}
field.onclick=e=>{
  if(modal||isPortrait||Musou.frozen())return
  hideTip()
  const p=point(e)
  if(!p){selected=null;pendingRemove=null;hideInspector();return}
  if(!selected){
    const u=game.at(p.row,p.col)
    if(u){
      showInspector(u)
      const h=heroes[u.kind]
      const parts=[h.name+'　生命 '+Math.ceil(u.hp)+'/'+h.hp]
      if(u.kind==='raiden')parts.push('愿力 '+(u.wishes||0)+'/'+h.capacity)
      if(u.shield)parts.push('普通盾 '+Math.ceil(u.shield))
      if(u.jade)parts.push('玉璋盾 '+Math.ceil(u.jade))
      say(parts.join(' · '))
    }else{
      hideInspector()
      if(stage.code==='1-1'&&!game.units.length)say('先选角色，再点空地部署')
    }
    return
  }
  if(selected==='remove'&&lastPointerType==='touch'){
    const u=game.at(p.row,p.col)
    if(u&&(!pendingRemove||pendingRemove.row!==p.row||pendingRemove.col!==p.col||performance.now()>pendingRemove.until)){
      pendingRemove={row:p.row,col:p.col,until:performance.now()+2800}
      const finisher=game.state==='running'&&{zhongli:'天动万象',nahida:'所闻遍计',raiden:'无想一刀',arlecchino:'如月长存',mavuika:'恭听太阳的轰鸣',skirk:'群星寂灭'}[u.kind]
      say(finisher?'再次点击'+heroes[u.kind].name+'：触发'+finisher+'并退场':'再次点击移除 '+heroes[u.kind].name+'（不返还原石）',2800)
      return
    }
    pendingRemove=null
  }
  const error=game.place(selected,p.row,p.col)
  if(error)return deploymentError(error,selected)
  tone(410,.18,850)
  selected=null;until=0
}
document.addEventListener('keydown',e=>{
  if(isPortrait)return
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  unlock()
  if(modal==='title'){
    if((e.code==='Enter'||e.code==='Space')&&!e.target.closest('#titleLevels,#titleCodex,#titleSound,#titleProgress,.titleNations button')){
      e.preventDefault()
      enterGame()
    }
    return
  }
  if(e.key==='Tab'&&!modal){e.preventDefault();$('speed').click();return}
  if(modal&&e.code==='Space'&&e.target.closest('#overlay button'))return
  if(e.code==='Space'||e.key==='Escape'){
    e.preventDefault()
    if(modal){
      if(e.key==='Escape'&&$('teamWarn')){hideTeamWarn();return}
      if(['pause','levels','codex','intel'].includes(modal))closeModal()
    }
    else if(e.code==='Space')start()
    else if(selected){selected=null;pendingRemove=null;until=0}
    else if(inspectedUnit){hideInspector()}
    else openModal('pause')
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
function endgameHint(){
  if(stage===Rules.trial&&game.state==='ready')return '班尼特前后放爱可菲，万叶放进敌群'
  if(game.wave!==stage.waves.length||game.spawned!==stage.waves.at(-1).length)return ''
  const rooted=game.mobs.find(m=>m.rooted)
  if(rooted)return (rooted.row+1)+'路 歼击者扎根（弓箭可打断蓄力）'
  const gunner=game.mobs.find(m=>m.stationary&&!game.units.some(u=>u.row===m.row&&u.x<=m.x))
  if(gunner)return (gunner.row+1)+'路 火枪驻守（左侧部署远程）'
  const shielded=game.mobs.find(m=>m.ward&&m.biting)
  if(!shielded)return ''
  const shield=enemies[shielded.kind].ward.element
  if(shield==='abyss')return (shielded.row+1)+'路 深渊盾剩余 '+shielded.ward+' 点，纳塔角色每击削 3 点'
  const counters=['fire','water','ice','electro','wind'].filter(k=>Rules.reactions[k]?.[shield]).map(k=>elements[k].name)
  return (shielded.row+1)+'路 破'+elements[shield].name+'盾（'+counters.join('/')+'）'
}
function update(){
  const ready=game.state==='ready'
  document.body.dataset.phase=game.state
  if($('lives').dataset.n!==String(game.lives)){
    const lost=lastLives!==null&&game.lives<lastLives
    lastLives=game.lives
    $('lives').dataset.n=game.lives
    $('lives').innerHTML=Array.from({length:stage.lives},(_,i)=>'<svg class="'+(i<game.lives?'':(lost&&i===game.lives?'empty just-lost':'empty'))+'"><use href="#heart"/></svg>').join('')
    if(lost){
      $('game').classList.add('hurt')
      setTimeout(()=>$('game').classList.remove('hurt'),320)
    }
  }
  $('game').classList.toggle('removing',selected==='remove')
  $('cancelFab').hidden=!selected||!!modal||(document.body.dataset.hud!=='narrow'&&lastPointerType!=='touch')
  if(inspectedUnit&&(inspectedUnit.dead||!game.units.includes(inspectedUnit)))hideInspector()
  else if(inspectedUnit){
    const h=heroes[inspectedUnit.kind],bar=$('unitInspector').querySelector('.insHp i'),sm=$('unitInspector').querySelector('small')
    if(bar)bar.style.width=Math.max(0,Math.min(100,inspectedUnit.hp/h.hp*100))+'%'
    if(sm)sm.textContent='生命 '+Math.ceil(inspectedUnit.hp)+' / '+h.hp
    if($('opalStatus'))write('opalStatus',inspectedUnit.opal?'白曜盾 '+Math.ceil(inspectedUnit.opal):'')
    if(inspectedUnit.kind==='skirk')write('riftStatus',riftStatus(inspectedUnit))
    if(inspectedUnit.kind==='dori')write('lampStatus',lampStatus(inspectedUnit))
    if(inspectedUnit.kind==='hutao')write('hutaoStatus',hutaoStatus(inspectedUnit))
    if(inspectedUnit.kind==='furina')write('salonStatus',salonStatus(inspectedUnit))
  }
  write('money',game.money)
  const count=total+game.summoned
  write('phase',ready?'布阵中':game.wave?'波次 '+game.wave+' / '+stage.waves.length:'首波 '+Math.ceil(game.preparationLeft-1e-8)+'s')
  write('count',game.wave?'击败 '+game.kills+' / '+count:'共 '+stage.waves.length+' 波')
  $('incomeBar').style.width=(1-(game.incomeAt-game.time)/stage.incomePeriod)*100+'%'
  const progress=(game.kills+stage.lives-game.lives)/count*100
  $('fill').style.width=progress+'%'
  for(const i of $('track').children)if(i.tagName==='I')i.classList.toggle('done',progress>=parseFloat(i.style.left)-.01)
  for(const k of keys){
    const b=cards[k]
    if(!b)continue
    const remain=Math.max(0,(game.cool[k]||0)-game.time)
    b.classList.toggle('dim',!!game.available(k))
    b.classList.toggle('selected',k===selected)
    if(b.getAttribute('aria-pressed')!==String(k===selected))b.setAttribute('aria-pressed',k===selected)
    const isFin=!!heroes[k].tags?.includes('终结技')
    const onField=game.units.some(u=>u.kind===k)
    const recast=heroes[k].recast
    const maxed=k==='mavuika'&&game.units.some(u=>u.kind===k&&u.upgrades>=heroes[k].maxUpgrades)
    const redeployReady=!maxed&&!!(isFin||recast)&&onField&&remain<=1e-8
    b.classList.toggle('redeploy',redeployReady)
    const tagEl=b.querySelector('.cardTag')
    const furinaOnField=k==='furina'?game.units.find(u=>u.kind==='furina'&&u.hp>0):null
    if(tagEl){
      const label=maxed?'已满':k==='mavuika'&&onField?'强化':furinaOnField?(furinaOnField.form==='pneuma'?'黑芙':'白芙'):recast&&onField?'归来':redeployReady?'移位':''
      tagEl.hidden=!label
      tagEl.classList.toggle('forceShow',!!label)
      if(tagEl.textContent!==label)tagEl.textContent=label
      if(recast)b.title=heroes[k].name+' · '+(onField?(furinaOnField?(furinaOnField.form==='pneuma'?'切换黑芙':'切换白芙'):recast.name):cardRole(heroes[k]))+' · '+heroes[k].cooldown+' 秒冷却'
    }
    const full=!isFin && !recast && heroes[k].limit && game.units.filter(u=>u.kind===k).length>=heroes[k].limit
    const text=full?'已满':remain>1e-8?(Math.ceil(remain*10)/10).toFixed(1)+'s':''
    if(text!==b.lastChild.textContent)b.lastChild.textContent=text
    b.lastChild.style.background=remain?'linear-gradient(0deg,#0d1e31c9 '+remain/heroes[k].cooldown*100+'%,transparent 0)':''
  }
  $('remove').classList.toggle('selected',selected==='remove')
  field.style.cursor=selected?'crosshair':'default'
  const warning=game.warningLeft
  $('notice').classList.toggle('warning',warning>0)
  write('notice',warning?'最终波 '+Math.ceil(warning-1e-8)+'s':performance.now()<until?toast:endgameHint())
}
function frame(now){
  const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now
  if(inTitle&&!isPortrait){
    titleTime+=dt
    TitleMenu.drawAtmosphere($('titleFx'),dt,titleTime)
  }
  if(!modal&&!isPortrait){
    if(!Musou.frozen()){
      idle+=dt
      animationTime+=dt*speed
      if(game.state==='running'){
        acc+=dt*speed
        while(acc>=1/60){
          game.tick(1/60)
          acc-=1/60
          if(Musou.frozen()){acc=0;break}
        }
      }
    }
    const cut=Musou.active(),before=cut?.age
    update();draw(game,selected,hover,dt*speed,idle)
    if(cut?.type==='musou'){
      if(before<Musou.rowAt&&cut.age>=Musou.rowAt)tone(980,.32,63,.12)
      if(cut.data.column!=null&&before<Musou.columnAt&&cut.age>=Musou.columnAt)tone(540,.48,36,.14)
    }else if(cut?.type==='balemoon'){
      if(before<Musou.balemoonSnapAt&&cut.age>=Musou.balemoonSnapAt)tone(1450,.20,210,.11)
      if(before<Musou.balemoonHitAt&&cut.age>=Musou.balemoonHitAt)tone(165,.56,34,.16)
    }
    const frozen=Musou.frozen()
    document.body.classList.toggle('musou',frozen)
    document.body.classList.toggle('balemoon',frozen&&Musou.active()?.type==='balemoon')
    if(!Musou.active()&&['won','lost'].includes(game.state))openModal(game.state)
  }
  requestAnimationFrame(frame)
}
function stageBackgroundUrl(s){
  if(s.region==='sumeru')return s.scene==='desert'?'assets/runtime/sumeru/desert.webp':'assets/runtime/sumeru/forest.webp'
  if(s.region==='natlan')return 'assets/runtime/natlan/canyon.webp'
  if(s.region==='fontaine')return 'assets/runtime/fontaine/terrace.png'
  if(s.region==='liyue')return 'assets/runtime/scenes/harbor.png'
  if(s.region==='inazuma')return 'assets/runtime/scenes/inazuma.png'
  return 'assets/runtime/scenes/meadow.png'
}
function trackLoading(){
  const loader=$('loader'),fill=$('loaderFill'),text=$('loaderText')
  if(!loader)return
  const bg=new Image()
  bg.src=stageBackgroundUrl(stage)
  const titleBg=new Image()
  titleBg.src='assets/runtime/scenes/title.webp'
  const items=[...new Set([...preloadImages,...battleImages.values(),bg,titleBg])]
  const totalCount=items.length
  let done=0,finished=false
  const render=pct=>{
    if(fill)fill.style.width=pct+'%'
    if(text)text.textContent=pct>=100?'资源加载完成':'正在加载战场资源… '+pct+'%'
  }
  const finish=()=>{
    if(finished)return
    finished=true
    clearTimeout(guard)
    render(100)
    paintCards()
    paintTitle()
    if(modal==='team')paintTeam()
    draw(game,selected,hover,0,idle)
    loader.classList.add('done')
    setTimeout(()=>{loader.hidden=true},400)
  }
  const tick=()=>{
    done++
    const pct=Math.min(100,Math.round(done/Math.max(1,totalCount)*100))
    render(pct)
    if(done>=totalCount)finish()
  }
  const guard=setTimeout(finish,12000)
  for(const img of items){
    if(img.complete)tick()
    else{
      img.addEventListener('load',tick,{once:true})
      img.addEventListener('error',tick,{once:true})
    }
  }
}
reset(levelIndex,{stayOnTitle:true});trackLoading();requestAnimationFrame(frame)
