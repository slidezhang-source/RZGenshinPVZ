(function(root) {
  const heroes = {
    ember: {name:'安柏', type:'shot', role:'单体', price:100, hp:300, cooldown:8, period:2.0, windup:0.65, speed:6, damage:20, element:'fire', amount:1, range:Infinity, color:'#ff8654'},
    gold: {name:'阿贝多', type:'mint', role:'产石', price:50, hp:300, cooldown:8, first:6, second:12, period:24, yield:25, doubleChance:0.25, color:'#ffc443'},
    frost: {name:'凯亚', type:'cleave', role:'群攻', price:175, hp:750, cooldown:8, period:4.5, damage:40, element:'ice', amount:1, range:2, color:'#72deff'}
  }
  heroes.lisa = {
    name:'丽莎', type:'lightning', price:150, hp:heroes.ember.hp, cooldown:8,
    period:heroes.ember.period, damage:20, element:'electro', amount:1, range:Infinity, color:'#ce92ff'
  }
  heroes.klee = {
    name:'可莉', type:'bomb', price:150, hp:750, cooldown:50, first:0.8,
    damage:900, element:'fire', amount:2, color:'#ff7862'
  }
  heroes.jean = {
    name:'琴', type:'cleave', price:150, hp:heroes.frost.hp, cooldown:7.5,
    period:heroes.frost.period, damage:80, element:'wind', amount:1, range:1,
    rest:6, push:1.0, color:'#82ecd8'
  }
  heroes.venti = {
    name:'温迪', type:'shot', price:250, hp:heroes.ember.hp, cooldown:30, limit:2,
    period:3, windup:0, speed:5, damage:10, element:'wind', amount:1, range:Infinity,
    duration:1.5, interval:0.5, color:'#59e9a5'
  }
  heroes.noelle={name:'诺艾尔',type:'shield',price:50,hp:2000,shield:2000,first:20,period:20,cooldown:20,color:'#ffd88a'}
  const ranged={type:'shot',hp:heroes.ember.hp,cooldown:heroes.ember.cooldown,range:Infinity,speed:6,amount:.5}
  const liyue={
    xingqiu:{...ranged,name:'行秋',price:100,period:1,windup:0,damage:10,element:'water',color:'#54bcff'},
    ganyu:{...ranged,name:'甘雨',price:200,period:3,windup:1,damage:60,element:'ice',splash:1,color:'#99eaff'},
    zhongli:{name:'钟离',price:250,type:'meteor',hp:750,cooldown:50,damage:200,element:'geo',amount:0,stone:4,jade:2000,range:3,color:'#ffc65d'},
    baizhu:{name:'白术',price:150,type:'heal',hp:300,cooldown:30,period:2,first:2,heal:50,barrier:50,color:'#71efae'},
    keqing:{name:'刻晴',price:150,type:'combo',hp:heroes.frost.hp,cooldown:heroes.frost.cooldown,period:2,range:1,damage:20,element:'electro',amount:.5,every:4,bonus:60,color:'#d09aff'}
  }
  const reserves=Object.keys(liyue)
  Object.assign(heroes,liyue)
  const phoenix={damage:900,element:'fire',amount:1}
  const body = {hp:270, critical:90, armor:0, dps:100, secondsPerCell:[4,7]}
  const enemies = {
    scout: {...body, name:'丘丘人',sprite:'scout',walk:'step'},
    guard: {...body, name:'棍棒丘丘人',sprite:'guard',broken:'scout', armor:370},
    rock: {...body, name:'岩盾丘丘人', sprite:'rock', broken:'scout', armor:1100},
    brute:{...body,name:'丘丘人暴徒',sprite:'brute',hp:body.hp*2,critical:1,armor:370,pace:.5,rage:1.5}
  }
  const elements = {
    fire:{name:'火',color:'#ff8049'}, ice:{name:'冰',color:'#6fe4ff'},
    electro:{name:'雷',color:'#daafff'}, wind:{name:'风',color:'#79ffcf'},
    geo:{name:'岩',color:'#ffc65d'}, water:{name:'水',color:'#76bfff'}
  }
  const overload={name:'超载',effect:'overload',consume:1,damage:20}
  const conduct={name:'超导',effect:'conduct',consume:1,bonus:0.1}
  const swirl={name:'扩散',effect:'swirl',damage:20}
  // Incoming element first, then existing aura.
  const freeze={name:'冻结',effect:'freeze',consume:1,duration:1}
  const shock={name:'感电',effect:'shock',consume:1,damage:10,count:3,interval:1}
  const reactions = {
    water:{ice:freeze,electro:shock,fire:{name:'蒸发',multiplier:2,consume:2}},
    ice:{water:freeze,fire:{name:'融化',multiplier:1.5,consume:0.5},electro:conduct},
    fire:{water:{name:'蒸发',multiplier:1.5,consume:.5},ice:{name:'融化',multiplier:2,consume:2},electro:overload},
    electro:{water:shock,fire:overload,ice:conduct},
    wind:{fire:swirl,water:swirl,electro:swirl,ice:swirl}
  }
  // Each group spawns together. Digits are lanes from top to bottom.
  const kinds={s:'scout',g:'guard',r:'rock',b:'brute'}
  function wave(step,groups){
    return groups.split(' ').flatMap((group,i)=>group.match(/[sgrb][1-5]/g).map(token=>
      [step*i,Number(token[1])-1,kinds[token[0]]]))
  }
  const rewards=['gold','frost','lisa','klee','diluc','noelle','jean','venti']
  const campaign=[
    ['初巡',300,[
      wave(9,'s3 s2 s4'),wave(7,'s1 s5 s3 s2s4')]],
    ['林间小径',300,[
      wave(6,'s3 s2 s4 s1 s5'),wave(5,'s2s4 s3 s1s5 s2 s4 s3')]],
    ['棍棒先遣',300,[
      wave(5,'s3 s1 s5 s2 s4'),wave(5,'g3 s2s4 s1s5 s3 s2s4'),wave(5,'s1s5 g2 s3s4 s1s5 s2s3')]],
    ['双线夹击',350,[
      wave(5,'s2s3 s4 s1s5 s3 s4'),wave(5,'g4 s3s5 s1s2 g1 s4s5'),wave(4,'s1s2 g3 s4s5 s2s3 g5 s1s4')]],
    ['岩盾来袭',400,[
      wave(5,'s2s3 s1s4 s5 g3 s2s4'),wave(4,'g1 s2s3 s4s5 g5 s1s3 s2s4'),wave(4,'r3 s2s4 g1g5 s3 s1s4 s2s5 s3')]],
    ['烽火防线',350,[
      wave(4,'s2s4 s1s3 s5 g2 s3s4'),wave(4,'g1g4 s2s3s5 s4 g5 s1s2'),wave(4,'r2 s1s3 g4 s2s5 g3 s1s4'),wave(4,'g1g2 r4 s3s5 g5 s2s4 s1s3')]],
    ['破盾狂潮',400,[
      wave(4,'s2s3s4 s1s5 g3 s2s4 s1s5'),wave(4,'b3 g1g5 s2s4 s3 g2 s1s5'),wave(4,'r1 s2s3 g4g5 s1s2 g3 s4s5'),wave(4,'b5 g1g4 r2 s3s5 g3 s1s4 s2s5')]],
    ['疾风突围',400,[
      wave(4,'s1s3s5 g2 s3s4 g5 s1s2'),wave(4,'g1b4 s2s5 g3 s1s4 g5 s2s3'),wave(3,'r3 g2g4 b1 s3s5 g5 s1s2 s3s4'),wave(3,'b2b5 g1g3 r4 s2s5 g3 s1s4 r1 s3s5')]],
    ['风起决战',500,[
      wave(4,'s2s3s4 g1g5 s2s4 g3 s1s5'),wave(4,'b3 g2g4 s1s5 r5 s3s4 g1 s2s3'),
      wave(3,'r1 b4 g2g5 s1s3 b2 s4s5 g3 s1s2'),
      wave(3,'b1b5 g2g3g4 r2 s1s5 r4 s2s3 g1g5 s3s4'),
      wave(3,'r3 b2b4 g1g5 s2s3s4 r1r5 g3 b3 g2g4 s1s3s5')]]
  ]
  function rosterFor(cleared){
    return ['ember',...rewards.slice(0,cleared).filter(key=>key!=='diluc')]
  }
  const levels=campaign.map(([name,budget,waves],index)=>({
    name,budget,waves,code:'1-'+(index+1),reward:rewards[index],
    reserves,roster:rosterFor(index),protection:index>=5,decay:.2,
    rows:5,cols:9,firstWaveDelay:24,lives:3,cap:3,income:25,incomePeriod:8,waveBonus:100
  }))
  const stage=levels[0]
  const rules={reserves,heroes,enemies,reactions,elements,stage,levels,phoenix,rosterFor}
  if(typeof module!=='undefined') module.exports=rules
  else root.Rules=rules
})(globalThis)
