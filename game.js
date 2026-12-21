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
  return '本关新增 · '+unitName(level.unlock)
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
  if(type==='thunder'||type==='musou')tone(1200,.65,72,.13)
  if(type==='alert')tone(480,.22,760,.035)
  if(type==='cancel')tone(1320,.21,720,.055)
  if(type==='phoenix')tone(660,.7,62,.15)
  if(type==='xiaoDash')tone(980,.22,220,.11)
  if(type==='crane')tone(780,.18,1240,.04)
  if(type==='windDrop')tone(520,.14,190,.045)
  if(type==='warning'){tone(740,.65,240,.1);return}
  if(type==='wave'){
    tone(390,.6,780)
    const wave=stage.waves[data-1]
    if(wave[0][3]!=null){
      say('第 '+data+' 波　·　'+wave.length+' 只分批进攻　·　首批路线 '+groupRoutes(wave,0)+'　·　补给 +'+stage.waveBonus+' 原石')
      return
    }
    say('第 '+data+' 波  ·  '+(data===stage.waves.length?'最后的攻势':stage.region==='inazuma'?enemies[wave[0][2]].name+'来袭':stage.region==='liyue'?'愚人众来袭':'丘丘人来袭')+(data>1?'  ·  补给 +'+stage.waveBonus+' 原石':''))
    return
  }
  if(type==='rock'){
    // Keep the group preview visible when the next enemy is only two seconds away.
    if(stage.waves[game.wave-1]?.[0][3]!=null)return
    say('第 '+(u.row+1)+' 路  ·  岩盾丘丘人来袭',2000)
    return
  }
  if(type==='income'){
    tone(910,.24,1460)
    if(!u){$('money').animate([{color:'#78efff',transform:'scale(1.18)'},{}],{duration:450});return}
  }
  if(type==='hit'){
    if(data.reaction)tone(1320,.4,400)
    else tone(180,.1,60)
  }
  if(type==='rifle')tone(245,.16,43,.09)
  if(type==='summon')tone(510,.38,1180)
  if(type==='wardUp')tone(300,.48,670)
  if(type==='wardHit'&&data.broken)tone(1250,.36,210)
  if(type==='blast')tone(175,.48,30,.13)
  if(type==='bolt'&&u.kind==='lisa'){
    tone(1300,.17,145)
  }
  if(type==='shoot'||type==='slash'){
    type==='shoot'?tone(540,.16,130):tone(1180,.25,290)
  }
  if(type==='breach')tone(210,.55,48,.14)
  effect(type,u,data)
}
function reset(index=levelIndex){
  levelIndex=index
  stage=Rules.levels[index]
  game=new Engine.Game(onBattleEvent,Math.random,stage)
  document.body.dataset.region=stage.region
  total=stage.waves.flat().length
  keys=game.team||[]
  editingTeam=false
  draft=keys.slice()
  guardChoice=game.guardian
  document.querySelector('h1').innerHTML='<span>'+stage.code+'</span>'+stage.name
  buildCards()
  buildTrack()
  selected=modal=hover=null;until=acc=0;speed=1;fx.length=0
  $('overlay').hidden=true
  $('speed').textContent='1×'
  $('speed').classList.remove('fast')
  $('start').classList.remove('live')
  $('start').textContent='开始战斗'
  update()
  if(!game.team)openModal('team')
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
  if(h.description)return h.description.replace(/。$/,'')
  if(h===heroes.hutao)return '每 '+h.period+' 秒持枪冲刺，攻击同路前方 '+h.range+' 格内所有敌人，造成 '+h.damage+' 火伤并返回原位'
  if(h.type==='crane')return '首鹤 '+h.first+' 秒，之后每 '+h.period+' 秒蓄 1 鹤，最多 '+h.capacity+' 只。本行及相邻行遇敌齐射，优先攻击不同目标。每只 '+h.damage+' 风伤，仅首鹤附风，同轮重复命中减半'
  if(h.type==='heal')return '每 '+h.period+' 秒为同路生命比例最低者回复 '+h.heal+' 生命并增加 '+h.barrier+' 普通护盾（上限 '+h.barrierCap+'）'
  if(h.type==='meteor')return '蓄力 '+h.first+' 秒，以自身为中心 3×3 破岩盾、造成 '+h.damage+' 岩伤并石化 '+h.stone+' 秒，各路最前排获得 '+h.jade+' 玉璋护盾'
  if(h.type==='combo')return '每 '+h.period+' 秒攻击三路前方 '+h.range+' 格内最近一名敌人，造成 '+h.damage+' 雷伤。每第 '+h.every+' 击对范围内全体追加 '+h.bonus+' 雷伤（无附着）'
  if(h.splash)return '蓄力 '+h.windup+' 秒，每 '+h.period+' 秒发射霜华箭，命中点 1×1 范围造成 '+h.damage+' 冰伤'
  if(h.type==='shield')return '初始护盾 '+h.shield+'，每 '+h.period+' 秒恢复至满盾'
  if(h.type==='mint'){
    const second=h.second?'，再过 '+h.second+' 秒产出第二次':''
    const timing='首次 '+h.first+' 秒'+second+'，之后每 '+h.period+' 秒产出 '+h.yield+' 原石'
    if(h.rearRate)return timing+'，最左两列后续生产速度 +'+Math.round((h.rearRate-1)*100)+'%，间隔 '+Number((h.period/h.rearRate).toFixed(2))+' 秒'
    return h.doubleChance?timing+'，每次有 '+h.doubleChance*100+'% 概率产出 '+h.yield*2:timing
  }
  if(h.type==='lightning')return '每 '+h.period+' 秒对前方单体造成 20 雷伤，向附近一名敌人传导 20 雷伤，传导不附雷'
  if(h.type==='bomb')return '部署后 '+h.first+' 秒引爆，3×3 范围造成 '+h.damage+' 火伤并退场'
  if(h.rest)return '每 '+h.period+' 秒攻击同路前方 '+h.range+' 格，造成 '+h.damage+' 点伤害。普攻无元素，连续 '+h.rest+' 秒未攻击后，下一击附带 '+h.amount+' 单位风并击退 '+h.push+' 格'
  if(h.duration)return '限 '+h.limit+' 名，每 '+h.period+' 秒发射旋风，3 行 × '+h.width+' 列聚怪 '+h.duration+' 秒，每 '+h.interval+' 秒造成 '+h.damage+' 风伤，首段附风'
  return (h.type==='shot'?'远程单体':'前方 '+h.range+' 格群攻')+' / 每 '+h.period+' 秒造成 '+h.damage+' '+elements[h.element].name+'伤'
}
let draft,guardChoice,editingTeam=false
const fieldHints={
  thoma:'立即给本路最前排 600 点盾，每 10 秒刷新，破盾喷火。同路限 1 名',
  yoimiya:'每秒一箭，连续命中同一目标 3 次追加 30 点火伤',
  ayaka:'1 秒后沿本路向右释放雪暴并退场，400 冰伤，定身 3 秒',
  ayato:'前方 2 格连斩三次，末段群攻，首末两段附水',
  yae:'依次在本路和上下路召唤杀生樱，每株独立落雷，可对空',
  itto:'前方 2 格。每承伤 300 积 1 层怪力，强化横扫并额外破甲',
  raiden:'前方 2 格群攻。满 6 层愿力后点选本人，确认释放三路斩击',
  kirara:'向右冲刺最多 3 格，落点 3×3 草伤。4 秒内附雷可引爆猫草印'
}
$('editTeam').onclick=()=>{
  if(modal||game.state!=='ready'||game.units.length)return
  selected=hover=null
  draft=keys.slice()
  guardChoice=game.guardian
  openModal('team')
}
function buildCards(){
  preparePoses(keys,game.guardian)
  cards={}
  $('cards').replaceChildren()
  $('dock').classList.toggle('compact',keys.length>3)
  const shades={hutao:"#833434",ningguang:"#995825",xingqiu:"#134e9b",ganyu:"#506fbc",keqing:"#623794",zhongli:"#815122",baizhu:"#167764",xianyun:"#1b6d6c",noelle:'#973f5f',ember:'#a13637',gold:'#98652b',frost:'#2b5991',lisa:'#63369d',klee:'#af3930',jean:'#247885',venti:'#117556'}
  for(const [i,k] of keys.entries()){
    const h=heroes[k]
    const b=cards[k]=document.createElement('button')
    b.className='card'
    b.dataset.kind=k
    b.style.setProperty('--tint',h.color)
    b.style.setProperty('--dark',shades[k]||'#375879')
    const role=keys.length<=3?'<i>'+(h.element?elements[h.element].name+'元素 · ':'')+h.role+'</i>':''
    b.innerHTML='<canvas width="270" height="200"></canvas><label>'+h.name+'<span>'+gem+h.price+'</span></label>'+role+'<small>'+(i+1)+'</small><em></em>'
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
keqingArt.onload=paintCards
hutaoArt.onload=paintCards
ningguangArt.onload=paintCards
xianyunArt.onload=paintCards
xiaoArt.onload=()=>{if(modal==='team')paintTeam()}
window.addEventListener('load',()=>{
  if(modal==='team')paintTeam()
  paintCards()
  if(modal==='levels')for(const canvas of document.querySelectorAll('.choice canvas'))portrait(canvas,canvas.dataset.art)
})
$('remove').onclick=()=>select('remove')
$('start').onclick=start
$('speed').onclick=()=>{
  speed=speed===1?2:1
  $('speed').classList.toggle('fast',speed===2)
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
  const guide=game.pool.map(k=>{
    const h=heroes[k]
    const amount=h.element&&!h.rest?'，'+elements[h.element].name+'元素量 '+h.amount:''
    return '<p><b>'+h.name+'</b>　'+skill(h)+amount+'。生命 '+h.hp+'，冷却 '+h.cooldown+' 秒。</p>'
  }).join('')
  const extra=[
    '<p><b>超载</b>　火雷相遇等量抵消，目标和周围一格内的敌人额外受到 20 伤害。</p>',
    '<p><b>超导</b>　冰雷相遇，目标和周围一格内的敌人受到的护甲伤害提高 10%，持续到破甲，不叠加。</p>',
    '<p><b>扩散</b>　风不附着。风命中火、水、雷、冰会清空附着，造成 20 扩散伤害。周围一格内的其他敌人受到 20 点对应元素伤害并附着 1 单位，可继续触发反应。</p>',
    '<p>周围一格包含斜角。可莉可放到怪物脚下，开战前放置会在开战后立刻开始引爆倒计时。琴从部署或上次出剑时开始蓄力。</p>'
  ].join('')
  const tactics=stage.tip?'<p><b>'+stage.code+' · '+stage.name+'</b>　'+stage.tip+'</p>'+
    '<p><b>飘浮灵</b>　飞越地面防线，只能由弓箭或法器攻击，同属性伤害减半。行秋的飞剑无法对空，守护中只有九条裟罗能拦截。</p>'+
    (game.guardian==='sara'?'<p><b>九条裟罗</b>　'+Rules.guardians.sara.description+'</p>':'')+
    (stage.paired?'<p><b>海乱鬼结对</b>　一方倒下后另一方蓄势 4 秒，恢复最多 240 生命，接触秒伤增加 30 点。</p>':''):''
  const basics=tactics+'<p>先选角色，再点战场空格部署。开战 '+stage.firstWaveDelay+' 秒后出现第一波敌人。敌人到达左边界时触发守护，再走 1 格才扣 1 点生命。漏掉 3 只即失败。移除角色不返还原石。</p>'+
    '<p>常驻攻击角色部署后有 '+Rules.firstAttackDelay+' 秒首击前摇，开战前部署的角色从开战时起算。怪物中心到达最右格边界后，远程角色才开始索敌。瞄准蓄力可与前摇同时进行。</p>'+
    '<p>首波逐只入场，间隔至少 '+stage.pacing.cycle+' 秒。后续清怪越快，下一波越早来。最终波提前 '+stage.pacing.warning+' 秒预警。</p>'+
    (stage.waves.at(-1)[0][3]!=null?'<p>最后两波分批进攻。批内不同路线最快每 '+stage.pacing.rushGap+' 秒出一只，同一路至少相隔 '+stage.pacing.cycle+' 秒。注意上方的进攻顺序，提前留好补防角色。</p>':'')+
    '<p>每 8 秒获得 25 原石，后续每波补给 100 原石。</p>'+
    (game.guardian==='diluc'?'<p><b>迪卢克</b>　每路一次。火凤凰从身后 1 格起覆盖同路全程，造成 900 火伤，附火 1。</p>':
     game.guardian==='xiao'?'<p><b>魈</b>　每路可守护 3 次。敌人抵达左边界时，魈戴上面具冲刺，对同路身后 1 格至前方 3 格造成 400 风伤，附风 1，击退 3 格后返回。冷却 1 秒，须有敌人抵达守护线才会再次出手。</p>':'')+
    (levelIndex>=6?'<p><b>丘丘人暴徒</b>　540 生命，370 护盾。持盾时半速，破盾后狂暴至普通速度的 2 倍。</p>':'')+
    '<p><b>丘丘人</b>　270 生命，低于 90 倒下。'+(levelIndex>=2?'棍棒护甲 370。':'')+(levelIndex>=4?'岩盾护甲 1100。':'')+'每格行进 4～7 秒，接触伤害每秒 100 点。</p><hr>'+
    '<p>开战前选定阵容，守护不占名额。　1～'+keys.length+' 选角　 R 移除　 右键取消　 空格开战或暂停</p>'
  const reactions='<p><b>附着</b>　元素量上限 3，每秒衰减 0.2。元素量为 0 的伤害不会触发反应或改变附着。</p>'+
    '<p><b>冻结</b>　水冰等量消耗，首次定身 1 秒，此后每次 0.5 秒。带元素量的火伤会立即融化解冻，伤害翻倍。</p>'+
    '<p><b>感电</b>　水雷等量消耗，每次反应独立造成 3 次伤害，每秒 10 点。</p>'+
    '<p><b>蒸发</b>　水打火 2 倍，火打水 1.5 倍。1 单位水消耗 2 单位火。</p>'+
    '<p><b>融化</b>　冰打火造成 1.5 倍伤害，消耗 0.5 火。火打冰造成 2 倍伤害，消耗 2 冰。</p>'+extra
  const shields='<p><b>物理护盾</b>　棍棒、岩盾与暴徒木盾按伤害点数抵挡，溢出部分扣生命。超导增伤只作用于物理护盾。</p>'+
    '<p><b>元素护盾</b>　雷锤、冰胖走完一格后各开一次 8 单位护盾。开盾时清除附着，盾量不衰减。按反应消耗比例削盾，破盾这一击也不伤本体。</p>'+
    '<p><b>雷盾</b>　1 单位火、水或冰削去 1 单位雷盾。</p>'+
    '<p><b>冰盾</b>　1 单位火削去 2 单位冰盾，1 单位雷或水削去 1 单位冰盾。</p>'+
    '<p><b>风</b>　带元素量的风可一次清空两种盾。零附着、同元素和不发生反应的攻击无效。削盾本身不追加反应伤害。</p>'+
    '<p><b>璃月防线</b>　火枪瞄准同路前排，第三步后每 7 秒开火。优先集火召唤者，避免她每 7 秒唤来两只雷莹。</p>'
  return '<div class="tabs"><button>角色</button><button>元素反应</button><button>怪物护盾</button><button>关卡规则</button></div>'+
    [guide,reactions,shields,basics].map(page=>'<div class="manual">'+page+'</div>').join('')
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
function closeModal(){
  if(editingTeam||!game.team)return openModal('team')
  modal=null
  $('overlay').hidden=true
}
function invaders(level){
  const kinds=new Set(level.waves.flat().map(e=>e[2]))
  if(level.tip)return [level.tip,...[...kinds].map(k=>enemies[k].name)]
  return [...kinds].map(k=>enemies[k].name).filter(n=>n.startsWith('愚人众')).map(n=>n.slice(3))
}
function chapterMenu(){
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
        const status=cleared.has(level.code)?'已通关':'可挑战'
        const hint=levelUnlockHint(level)
        entry.title=invaders(level).join(' · ')
        entry.dataset.cleared=String(cleared.has(level.code))
        entry.innerHTML='<strong><b>'+level.code+'</b>'+level.name+'</strong><span>'+status+' · '+level.waves.length+' 波</span><small>'+hint+'</small><canvas width="270" height="200"></canvas>'
        entry.lastChild.dataset.art=level.unlock
        portrait(entry.lastChild,level.unlock)
        entry.onclick=()=>i===levelIndex&&!['won','lost'].includes(game.state)?closeModal():reset(i)
        choices.append(entry)
      }
    }
    tabs.append(tab)
  }
  tabs.children[stage.chapter].click()
  if(game.time||game.units.length)$('content').insertAdjacentHTML('beforeend','<p class="switchAlert">切换关卡会重置本局进度</p>')
}
function showIntel(){
  document.querySelector('h2').textContent=stage.code+' · '+stage.name
  $('content').innerHTML='<div class="tabs"></div><p class="scoutTip"></p><div class="routes"></div><p class="tactic"></p>'
  const [tabs,caption,routes,hint]=$('content').children
  hint.textContent=stage.tip
  for(const [i,wave] of stage.waves.entries()){
    const tab=document.createElement('button')
    tab.textContent='第 '+(i+1)+' 波 · '+wave.length+' 只'
    tab.onclick=()=>{
      tabs.querySelector('.current')?.classList.remove('current')
      tab.classList.add('current')
      const air=wave.some(e=>enemies[e[2]].air)
      caption.textContent='按各路入场顺序从左向右排列　·　'+(air?'紫色为飞行目标，仅弓箭和法器可攻击':'本波均为地面目标')
      routes.replaceChildren()
      for(let row=0;row<stage.rows;row++){
        const lane=document.createElement('div')
        lane.innerHTML='<b>第 '+(row+1)+' 路</b>'
        for(const [,r,key] of wave){
          if(row!==r)continue
          const e=enemies[key]
          const chip=document.createElement('button')
          chip.className=e.air?'air':''
          chip.innerHTML='<canvas width="96" height="96"></canvas>'+e.name.split('·').at(-1)
          const paint=()=>sprite(chip.firstChild.getContext('2d'),key,48,90,81,true)
          if(document.readyState==='complete')paint()
          else window.addEventListener('load',paint,{once:true})
          chip.onclick=()=>{
            routes.querySelector('.focus')?.classList.remove('focus')
            chip.classList.add('focus')
            hint.textContent=e.name+'　·　'+(e.counter||codexEntry(key).text)
          }
          lane.append(chip)
        }
        routes.append(lane)
      }
      hint.textContent=stage.tip+'　点击敌人查看对策。'
    }
    tabs.append(tab)
  }
  tabs.firstChild.click()
}
function openModal(mode){
  $('modal').dataset.mode=mode
  $('modal').classList.toggle('teamPanel',mode==='team')
  $('modal').classList.toggle('catalog',mode==='codex')
  modal=mode
  const end=mode==='won'||mode==='lost'
  $('overlay').hidden=false
  document.querySelector('h2').textContent=({codex:'冒险图鉴',levels:'选择关卡',pause:'战斗暂停',book:'作战手册',won:'守卫成功',lost:'防线失守'})[mode]
  $('content').innerHTML=mode==='book'?manual():
    '<div class="stageName">'+stage.code+'　'+stage.name+'</div><div class="summary">'+
    '<div>击败敌人<b>'+game.kills+'</b></div><div>元素反应<b>'+game.reactionCount+'</b></div>'+
    '<div>战斗用时<b>'+Math.floor(game.time/60)+' : '+String(Math.floor(game.time%60)).padStart(2,'0')+'</b></div></div>'
  if(mode==='won'&&!cleared.has(stage.code)){
    cleared.add(stage.code)
    let saved=true
    try{localStorage.setItem(saveKey,JSON.stringify([...cleared]))}catch{saved=false}
    const message=stage.reward?'已解锁 · '+unitName(stage.reward):stage.code+' 已通关'
    const done=Rules.levels.every(l=>l.chapter!==stage.chapter||cleared.has(l.code))
    const completion=cleared.size===Rules.levels.length?' · 全部关卡通关':done?' · '+Rules.chapters[stage.chapter].name+'全章通关':''
    $('content').insertAdjacentHTML('beforeend','<p class="reward">'+message+completion+'</p>')
    if(!saved)$('content').insertAdjacentHTML('beforeend','本次进度仅在当前页面有效')
  }
  if(mode==='book')initManual()
  $('content').scrollTop=0
  const footer=document.querySelector('footer')
  footer.replaceChildren()
  function button(text,fn,style=''){
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=style;footer.append(b)
  }
  if(mode==='intel'){
    showIntel()
    button('返回选人',closeModal)
    return
  }
  if(mode==='burst'){
    const u=game.units.find(u=>u.kind==='raiden')
    const h=heroes.raiden
    document.querySelector('h2').textContent='无想一刀'
    $('content').innerHTML='<div class="stageName">雷电影　·　愿力已满</div><p>对第 '+Math.max(1,u.row)+' 至 '+Math.min(stage.rows,u.row+2)+' 路所有已入场地面敌人造成 '+h.finisher+' 点雷伤。施放后雷电影退场。</p>'
    button('继续驻场',closeModal,'secondary')
    button('确认施放',()=>{game.burst(u);closeModal();update()})
    return
  }
  if(mode==='team')return showTeam(button)
  if(mode==='codex'){
    showCodex($('content'))
    button('返回',closeModal)
    return
  }
  if(mode==='levels'){
    chapterMenu()
    button('返回',closeModal)
    return
  }
  if(mode!=='book')button(end?'再来一局':'重新开始',()=>reset(),end?'':'secondary')
  if(mode==='won'&&levelIndex+1<Rules.levels.length)button('进入下一关',()=>reset(levelIndex+1))
  if(end)button('选择关卡',()=>openModal('levels'),'secondary')
  if(!end)button(mode==='book'?'了解了':game.state==='ready'?'继续布阵':'继续战斗',closeModal)
  if(end)mode==='won'?tone(523,.9,1568,.1):tone(330,1,82,.1)
}
function paintTeam(){
  for(const b of document.querySelectorAll('[data-pick]'))portrait(b.firstChild,b.dataset.pick)
  for(const b of document.querySelectorAll('[data-guard]'))portrait(b.firstChild,b.dataset.guard)
}
function showTeam(button){
  editingTeam=true
  const size=Math.min(Rules.teamSize,game.pool.length)
  const foes=[...new Set(stage.waves.flat().map(e=>enemies[e[2]].name.replace('愚人众','')))]
  const air=stage.waves.some(w=>w.some(e=>enemies[e[2]].air))
  document.querySelector('h2').textContent='出战阵容'
  $('content').innerHTML=`<div class="teamIntro"><strong>`+stage.code+' · '+stage.name+
    '</strong><span title="'+foes.join(' / ')+'">'+(stage.tip||foes.join(' / '))+'</span><b id="teamCount"></b></div>'+
    '<div id="pool"></div><div id="pickInfo"></div>'+
    '<div class="guardRow"><div>守护角色<small>独立席位 · 可不选</small></div>'+
    '<div class="guardList"></div><span id="guardInfo"></span></div>'
  for(const id of game.pool){
    const h=heroes[id],pick=document.createElement('button')
    pick.dataset.pick=id
    pick.style.setProperty('--tone',h.color)
    pick.innerHTML='<canvas width="270" height="200"></canvas><i></i><span>'+h.name+'<small>'+gem+h.price+'</small></span>'
    if(air&&['bow','catalyst'].includes(h.weapon))pick.insertAdjacentHTML('beforeend','<b class="airFlag">对空</b>')
    pick.title=h.name+' · '+h.cooldown+' 秒冷却 · '+skill(h)
    const describe=()=>write('pickInfo',h.name+'　·　'+h.cooldown+' 秒冷却　·　'+(fieldHints[id]||skill(h)))
    pick.onpointerenter=pick.onfocus=describe
    pick.onclick=()=>{
      const i=draft.indexOf(id)
      if(i>=0)draft.splice(i,1)
      else if(draft.length<size)draft.push(id)
      else return write('pickInfo','阵容已满，点击已选角色可取消选择')
      describe()
      refresh()
    }
    $('pool').append(pick)
  }
  const guardList=$('content').querySelector('.guardList')
  const guardBtns=stage.guardians.map(id=>{
    const b=document.createElement('button')
    b.id=id==='diluc'?'guardian':'guardian'+id[0].toUpperCase()+id.slice(1)
    b.className='guardBtn'
    b.dataset.guard=id
    b.innerHTML='<canvas width="270" height="200"></canvas>'+Rules.guardians[id].name
    b.title=Rules.unlockCondition(id)
    b.onclick=()=>{guardChoice=guardChoice===id?null:id;refresh()}
    guardList.append(b)
    return b
  })
  button('选择关卡',()=>openModal('levels'),'secondary')
  button('冒险图鉴',()=>openModal('codex'),'secondary')
  if(stage.tip)button('波次情报',()=>openModal('intel'),'secondary')
  button('推荐阵容',()=>{
    if(stage.recommended)guardChoice=stage.guardians.includes('sara')?'sara':'xiao'
    const order=stage.recommended||['ember','gold','ningguang','ganyu','noelle','klee','lisa','xingqiu',...game.pool]
    draft=[...new Set(order)].filter(k=>game.pool.includes(k)).slice(0,size)
    write('pickInfo','已选好推荐阵容，可取消已选角色并替换为其他角色。')
    refresh()
  },'secondary')
  button('确认出战',()=>{
    const err=game.chooseTeam(draft,guardChoice)
    if(err)return write('pickInfo',err)
    editingTeam=false
    keys=game.team
    buildCards()
    closeModal()
    update()
  })
  const confirm=document.querySelector('footer button:last-child')
  confirm.id='confirmTeam'
  function refresh(){
    write('teamCount','已选 '+draft.length+' / '+size)
    for(const b of $('pool').children){
      const index=draft.indexOf(b.dataset.pick)
      b.setAttribute('aria-pressed',index>=0)
      b.querySelector('i').textContent=index>=0?index+1:''
    }
    confirm.disabled=draft.length!==size
    for(const b of guardBtns)b.setAttribute('aria-pressed',guardChoice===b.dataset.guard)
    const info=guardChoice==='diluc'?'已选迪卢克　·　每路一次，火凤凰从身后 1 格起对整行造成 900 火伤'
      : guardChoice==='xiao'?'已选魈　·　每路 3 次，抵线触发，冷却 1 秒。身后 1 格至前方 3 格造成 400 风伤，击退 3 格'
      : guardChoice==='sara'?'九条裟罗 · 可对空。每路 2 次，间隔 6 秒，本路 450 雷伤，邻路 120 雷伤。'
      : stage.guardians.map(id=>Rules.guardians[id].name+' 可选').join('　·　')
    const hasAir=draft.some(id=>['bow','catalyst'].includes(heroes[id].weapon))
    write('guardInfo',air&&!hasAir&&draft.length===size?'本关有飘浮灵，请带上标有「对空」的弓箭或法器角色。':info)
  }
  const debut=[...new Set(stage.waves.flat().map(e=>enemies[e[2]]))].filter(e=>e.debut===stage.code)
  const briefing=debut.length?'初次登场　·　'+debut.map(e=>e.name).join(' / '):'海乱鬼结对　·　一方倒下后，另一方会蓄势复仇'
  write('pickInfo',stage.tip?briefing+'　　点击「波次情报」查看路线和对策。':'点击选择角色，再次点击取消。选择顺序决定战斗中的卡牌顺序。')
  paintTeam()
  refresh()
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
  if(modal)return
  const p=point(e)
  if(!p){selected=null;return}
  if(!selected){
    const u=game.at(p.row,p.col)
    if(u?.kind==='raiden'&&u.wishes===heroes.raiden.capacity)return openModal('burst')
    if(u)say(heroes[u.kind].name+(u.kind==='raiden'?'  ·  愿力 '+(u.wishes||0)+' / 6':'')+(u.flame?'  ·  烈火盾 '+Math.ceil(u.flame):'')+'  ·  生命 '+Math.ceil(u.hp)+' / '+heroes[u.kind].hp+(u.shield?'  ·  普通护盾 '+Math.ceil(u.shield):'')+(u.jade?'  ·  玉璋护盾 '+Math.ceil(u.jade):''))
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
  if(modal&&e.code==='Space'&&e.target.closest('#overlay button'))return
  if(e.code==='Space'||e.key==='Escape'){
    e.preventDefault()
    if(modal){if(['pause','book','levels','codex','burst','intel'].includes(modal))closeModal()}
    else if(e.code==='Space')start()
    else if(selected){selected=null;until=0}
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
function groupRoutes(wave,start){
  const group=wave[start][3],rows=[]
  for(let i=start;i<wave.length&&wave[i][3]===group;i++)rows.push(wave[i][1]+1)
  return rows.join(' → ')
}
function update(){
  const ready=game.state==='ready'
  $('editTeam').hidden=!ready||!!game.units.length||(!stage.guardians.length&&game.pool.length<=Rules.teamSize)
  if($('lives').dataset.n!==String(game.lives)){
    $('lives').dataset.n=game.lives
    $('lives').innerHTML=Array.from({length:stage.lives},(_,i)=>'<svg class="'+(i<game.lives?'':'empty')+'"><use href="#heart"/></svg>').join('')
  }
  write('money',game.money)
  write('phase',ready?'布阵中':game.wave?'第 '+game.wave+' 波':'备战 '+Math.ceil(game.preparationLeft-1e-8)+' 秒')
  write('count',game.wave+' / '+stage.waves.length)
  $('incomeBar').style.width=(1-(game.incomeAt-game.time)/stage.incomePeriod)*100+'%'
  const count=total+game.summoned
  const progress=(game.kills+stage.lives-game.lives)/count*100
  $('fill').style.width=progress+'%'
  for(const i of $('track').children)if(i.tagName==='I')i.classList.toggle('done',progress>=parseFloat(i.style.left)-.01)
  if(!ready)write('start','击败  '+game.kills+' / '+count)
  for(const k of keys){
    const b=cards[k],remain=Math.max(0,(game.cool[k]||0)-game.time)
    b.classList.toggle('dim',!!game.available(k))
    b.classList.toggle('selected',k===selected)
    if(b.getAttribute('aria-pressed')!==String(k===selected))b.setAttribute('aria-pressed',k===selected)
    const full=heroes[k].limit && game.units.filter(u=>u.kind===k).length>=heroes[k].limit
    const text=full?'已满':remain>1e-8?(Math.ceil(remain*10)/10).toFixed(1)+'s':''
    if(text!==b.lastChild.textContent)b.lastChild.textContent=text
    b.lastChild.style.background=remain?'linear-gradient(0deg,#0d1e31c9 '+remain/heroes[k].cooldown*100+'%,transparent 0)':''
  }
  $('remove').classList.toggle('selected',selected==='remove')
  field.style.cursor=selected?'crosshair':'default'
  let msg=''
  if(selected==='remove')msg='点击角色移除 · 不返还原石'
  else if(selected)msg=heroes[selected].name+'  ·  '+(fieldHints[selected]||skill(heroes[selected]))+'  ·  点击空地部署'
  else if(ready){
    msg='备战 '+stage.firstWaveDelay+' 秒　·　'+levelUnlockHint(stage)
  }else if(!game.wave)msg='首敌将从第 '+(stage.waves[0][0][1]+1)+' 路出现，提前部署防守'
  else if(game.spawned<stage.waves[game.wave-1].length){
    const wave=stage.waves[game.wave-1]
    const [,row,kind,group]=wave[game.spawned]
    const title=group==null?'下一只':'第 '+(group+1)+' 批'
    msg=title+' · 第 '+(row+1)+' 路　'+enemies[kind].name+'　'+Math.ceil(game.nextSpawnAt-game.time-1e-8)+' 秒后到达'
    if(group!=null&&wave[game.spawned+1]?.[3]===group)msg+='　·　随后路线 '+groupRoutes(wave,game.spawned+1)
  }
  else if(game.wave===stage.waves.length&&game.spawned===stage.waves.at(-1).length){
    const last=game.mobs.find(m=>m.stationary&&!game.units.some(u=>u.row===m.row&&u.x<=m.x))
    const shielded=game.mobs.find(m=>m.ward&&m.biting)
    if(game.mobs.some(m=>m.rooted))msg='歼击者已扎根，部署弓箭角色瞄准它的炮口'
    else if(last)msg='第 '+(last.row+1)+' 路仍有火枪驻守，在他左侧部署远程角色'
    else if(shielded)msg='第 '+(shielded.row+1)+' 路还有'+elements[enemies[shielded.kind].ward.element].name+'盾，试试'+(keys.includes('venti')?'安柏或温迪':'安柏')
  }
  const warning=game.warningLeft
  $('notice').classList.toggle('warning',warning>0)
  if(warning){
    const wave=stage.waves.at(-1)
    const info=wave[0][3]==null?'第 '+(wave[0][1]+1)+' 路先行':wave.length+' 只分批进攻　·　首批路线 '+groupRoutes(wave,0)
    write('notice','最终波将在 '+Math.ceil(warning-1e-8)+' 秒后到达　·　'+info)
  }else write('notice',performance.now()<until?toast:msg)
}
function frame(now){
  const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now
  if(!modal){
    idle+=dt
    animationTime+=dt*speed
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
