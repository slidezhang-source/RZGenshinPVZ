(function(root) {
  const heroes = {
    ember: {name:'安柏', type:'shot', role:'单体', price:100, hp:300, cooldown:8, period:2.0, windup:0.65, speed:6, damage:20, element:'fire', amount:1, range:Infinity, color:'#ff8654'},
    gold: {name:'阿贝多', type:'mint', role:'产石', price:50, hp:300, cooldown:8, first:6, second:12, period:24, yield:25, doubleChance:0.25, bonusRegion:'mond', color:'#ffc443'},
    frost: {name:'凯亚', type:'cleave', role:'群攻', price:125, hp:750, cooldown:8, period:4.5, damage:40, element:'ice', amount:1, range:2, color:'#72deff'}
  }
  heroes.lisa = {
    name:'丽莎', type:'lightning', price:150, hp:heroes.ember.hp, cooldown:8,
    period:heroes.ember.period, damage:20, element:'electro', amount:0.5, icd:3, range:Infinity, color:'#ce92ff'
  }
  heroes.klee = {
    name:'可莉', type:'bomb', price:150, hp:750, cooldown:50, first:0.8,
    damage:900, element:'fire', amount:2, color:'#ff7862'
  }
  heroes.jean = {
    name:'琴', type:'cleave', price:150, hp:heroes.frost.hp, cooldown:7.5,
    period:heroes.frost.period, damage:40, skillDamage:80, element:'wind', amount:1, range:2,
    rest:7.5, push:0.5, color:'#82ecd8'
  }
  heroes.venti = {
    name:'温迪', type:'shot', price:300, hp:heroes.ember.hp, cooldown:50, limit:2,
    period:8, windup:0, speed:5, damage:10, element:'wind', amount:1, range:Infinity,
    duration:2, width:1.5, interval:0.4, pulses:5, behind:0.2, color:'#59e9a5'
  }
  heroes.noelle={name:'诺艾尔',type:'shield',price:75,hp:1200,shield:1200,first:30,period:30,cooldown:30,color:'#ffd88a'}
  const ranged={type:'shot',hp:heroes.ember.hp,cooldown:heroes.ember.cooldown,range:Infinity,speed:6,amount:.5}
  const liyue={
    ningguang:{name:'凝光',price:50,type:'mint',hp:heroes.ember.hp,cooldown:heroes.ember.cooldown,first:6,period:24,yield:25,rearRate:1.75,bonusRegion:'liyue',color:'#ffce62'},
    xingqiu:{...ranged,name:'行秋',price:100,period:1,windup:0,damage:10,element:'water',icd:3,color:'#54bcff'},
    ganyu:{...ranged,name:'甘雨',price:200,first:4.5,period:4.5,windup:1.5,damage:60,element:'ice',splash:.5,color:'#99eaff'},
    zhongli:{name:'钟离',price:200,type:'meteor',antiAir:true,hp:750,cooldown:50,damage:200,element:'geo',amount:0,stone:6,jade:750,first:1,range:3,color:'#ffc65d'},
    baizhu:{name:'白术',price:150,type:'heal',hp:300,cooldown:30,period:4,first:4,heal:50,barrier:50,barrierCap:150,color:'#71efae'},
    keqing:{name:'刻晴',price:150,type:'combo',hp:heroes.frost.hp,cooldown:heroes.frost.cooldown,period:2,range:2,damage:20,element:'electro',amount:.5,every:4,bonus:60,color:'#d09aff'},
    hutao:{name:'胡桃',price:175,type:'cleave',hp:heroes.frost.hp,cooldown:heroes.frost.cooldown,
      period:heroes.frost.period,range:2,damage:40,element:'fire',amount:1,color:'#ff704b'},
    xianyun:{name:'闲云',price:300,type:'crane',hp:heroes.ember.hp,cooldown:30,period:3.3,capacity:4,rowRange:1,speed:7,damage:30,element:'wind',amount:.5,range:Infinity,color:'#5be9c8'}
  }
  Object.assign(heroes,liyue)
  const {sara,...islanders}={
    thoma:{name:'托马',color:'#ec7341',cooldown:30,price:125,hp:750,type:'flame',first:0,period:30,barrier:600,burst:60,element:'fire',amount:1,range:2,
      title:'烈火护盾',description:'部署时为同路最前排（含自己）套上 600 点烈火盾，此后每 30 秒重新选人并刷新。盾被击破时，向持盾者同路前方 2 格喷火，对所有敌人造成 60 点火伤，附火 1 单位。同路限 1 名托马。',tip:'站在一斗身后，让一斗扛伤并触发反击。面对零散小怪时，护盾可能一直不破，换诺艾尔能省 50 原石。'},
    yoimiya:{name:'宵宫',color:'#fd9432',cooldown:8,price:150,hp:300,type:'shot',period:1,windup:0,speed:6,range:Infinity,damage:10,element:'fire',amount:.5,every:4,bonus:40,
      title:'焰硝连射',description:'每秒向同路前方射出一支烟花箭，命中首个敌人，造成 10 点火伤，附火 0.5 单位。连续 4 箭命中同一目标时引爆烟花，单体追加 40 点火伤，不附火，计数归零。换目标从第 1 箭重新计数。',tip:'优先放在岩盾、暴徒和雷腾出现的路上。安柏适合低成本铺开火力，宵宫持续集火单个目标收益更高。'},
    ayaka:{name:'神里绫华',color:'#79c2f4',cooldown:30,price:200,hp:750,type:'snow',first:1,range:Infinity,speed:3,damage:40,element:'ice',amount:.5,hits:20,interval:.2,icd:3,radius:.75,root:.25,once:true,
      title:'霜见雪关扉',description:'部署 1 秒后放出球形雪暴并退场。雪暴沿本路向右推进，命中敌人时停下直至将其击败，或达到 20 次攻击后消散。每 0.2 秒造成 40 点冰伤，第 1、4、7…次攻击附冰 0.5 单位，受雪暴攻击的敌人会被定身。',tip:'雪暴停驻并定身目标，4 秒内打满 20 段冰伤，适合拦截并秒杀重甲或高血量地面敌人。'},
    ayato:{name:'神里绫人',color:'#439be4',cooldown:8,price:150,hp:750,type:'torrent',period:.7,rest:4.5,range:2,damage:20,element:'water',amount:.5,maxStrikes:10,icd:3,
      title:'瞬水剑',description:'召唤残留水影，每 0.7 秒对同路前方 2 格最近一名敌人斩击，造成 20 点水伤，第 1、4、7、10 斩附水 0.5 单位。第 10 斩攻击范围内全体敌人，达上限后休息 4.5 秒。攻击间隔超过 4.5 秒重置水影计数。',tip:'把绫人放在拦截位后方，持续触发水影斩击并在第 10 斩对敌群挂水，配合凯亚冻结或八重神子感电。'},
    yae:{name:'八重神子',color:'#c682dd',cooldown:30,price:250,hp:300,type:'shrine',period:2,interval:4,charge:9,burstDamage:80,burstAmount:1,burstRadius:.5,range:Infinity,damage:20,element:'electro',amount:.5,limit:2,
      title:'杀生樱',description:'部署 1.2 秒后在本路召唤第一株杀生樱，再每隔 4 秒依次在上、下相邻路各召一株，每株每 2 秒落雷造成 20 点雷伤、附雷 0.5 单位。招齐后蓄力超过 9 秒时收回全部杀生樱，在本行和上下两行最近一格召唤大型落雷，造成 80 点雷伤、附雷 1 单位，随后重新召唤。',tip:'适合布在中间三路，集齐三株杀生樱后既能覆盖三路日常落雷，也能周期性召唤大型落雷清场。'},
    itto:{name:'荒泷一斗',color:'#dba531',cooldown:30,price:175,hp:1200,type:'club',period:3,range:2,damage:30,element:'geo',amount:0,threshold:300,capacity:2,sweep:60,shred:60,
      title:'乱神之怪力',description:'每 3 秒挥棒攻击同路前方 2 格内最近的敌人，造成 30 点岩伤。每累计承受 300 点伤害（含护盾吸收）获得 1 层怪力，最多 2 层。有怪力时消耗 1 层，改为对范围内全体造成 60 点岩伤，再各削减最多 60 点实体护甲。',tip:'让一斗站在最前排。托马的烈火盾既能保住他的生命，又能把敌人的攻击转化为下一棒的群体伤害。'},
    sara:{name:'九条裟罗',color:'#9e85ec',cooldown:6,uses:1,range:4,damage:750,element:'electro',amount:1,adjacent:120,
      title:'天狗咒雷',description:'敌人抵达守护线时，从左至右向身后 1 格至前方 4 格依次落雷。本路全体受到 750 点雷伤，附雷 1 单位；上下相邻路同范围各受 120 点雷伤，不附雷。每路守护 1 次，可对空，不击退。',tip:'单次本路爆发极高且可拦截飘浮灵。因为每路仅守护一次，需把握防线缺口。'},
    raiden:{name:'雷电影',color:'#9965eb',cooldown:30,price:350,hp:750,type:'resolve',antiAir:true,period:1.8,range:2,damage:50,element:'electro',amount:.5,limit:1,capacity:6,finisher:1500,burstAmount:2,
      title:'愿力与无想一刀',description:'每 1.8 秒斩击同路前方 2 格内的所有敌人，造成 50 点雷伤，附雷 0.5 单位。每次出手积 1 层愿力。战斗中阵亡或移除时横斩整行，满 6 层再纵斩身前紧邻的一列。每刀造成 1500 点雷伤，只有横斩附雷 2 单位。普攻和两刀均可对空。场上限 1 名。',tip:'未满愿力也能横斩。满层后等强敌进入身前一格再移除，交叉处可连中两刀。'},
    kirara:{name:'绮良良',color:'#85bc60',cooldown:30,price:50,hp:750,type:'parcel',first:.6,range:3,speed:5,damage:0,element:'grass',amount:0,slow:.5,slowDuration:6,once:true,
      title:'猫箱急件',description:'部署 0.6 秒后变为猫箱，沿同路向右冲刺最多 3 格。撞到首名地面敌人、抵达终点或右边界时，在落点 3×3 范围内施加 6 秒减速（移速减半）并退场，不造成伤害。',tip:'只需 50 原石即可大范围减速控场，拖延冲锋敌人与重甲推进，为输出争取时间。'}
  }
  Object.assign(heroes,islanders)
  const firstAttackDelay=1.2
  for(const h of Object.values(heroes)){
    if(h.damage&&h.period&&h.first==null)h.first=firstAttackDelay
  }
  const breachX=-1 // The guard triggers at x=0, one cell before a breach.
  const guardians={
    diluc:{name:'迪卢克',uses:1,range:Infinity,damage:900,element:'fire',amount:1,color:'#ff986d'},
    xiao:{name:'魈',damage:400,element:'wind',amount:1,uses:3,range:3,push:3,cooldown:1,color:'#36d9b7'}
  }
  guardians.sara=sara
  // Guard attacks can reach flyers without changing weapon-specific counters.
  for(const guard of Object.values(guardians))guard.antiAir=true
  for(const id of ['ember','ganyu','venti','yoimiya','sara'])(heroes[id]||guardians[id]).weapon='bow'
  for(const id of ['lisa','klee','xianyun','yae'])heroes[id].weapon='catalyst'
  for(const id of ['frost','jean','hutao','keqing','ayato','itto','raiden','xiao'])(heroes[id]||guardians[id]).weapon='melee'
  const phoenix=guardians.diluc
  const body = {hp:270, critical:90, armor:0, dps:100, secondsPerCell:[4,7]}
  const enemies = {
    scout: {...body, name:'丘丘人',sprite:'scout',walk:'step'},
    guard: {...body, name:'棍棒丘丘人',sprite:'guard',broken:'scout', armor:370},
    rock: {...body, name:'岩盾丘丘人', sprite:'rock', broken:'scout', armor:1100},
    brute:{...body,name:'丘丘人暴徒',sprite:'brute',hp:body.hp*2,critical:1,armor:370,pace:.5,rage:2},
    musketeer:{...body,name:'愚人众火枪',sprite:'musketeer',dps:0,
      rifle:{damage:60,steps:3,period:7}},
    cicinMage:{...body,name:'愚人众雷莹',sprite:'cicinMage',pace:.5,
      summon:{kind:'cicin',count:2,period:7,behind:1}},
    cicin:{...body,name:'雷莹',sprite:'cicin',pace:2,hp:40,critical:1,dps:body.dps/2,summonedBy:'cicinMage'},
    hammer:{...body,name:'愚人众雷锤',sprite:'hammer',ward:{element:'electro',amount:8,after:1}},
    cryoGunner:{...body,name:'愚人众冰胖',sprite:'cryoGunner',pace:.5,hp:body.hp*3,critical:1,
      ward:{element:'ice',amount:8,after:1}}
  }
  Object.assign(enemies,{
    'jintou':{island:true,sprite:'jintou',name:'野伏·阵刀番',family:'野伏',debut:'3-1',hp:300,armor:60,critical:1,dps:85,secondsPerCell:[5,5],cast:1.6,cd:0,steps:1.5,
      reach:2,strike:200,stun:2,skill:'拔刀突进',description:'走满 1.5 格后压低斗笠，蓄力 1.6 秒，向左突进 2 格。撞上第一名角色立即停下，造成 200 点伤害。每只仅突进一次。',counter:'冲锋撞到任何剩余护盾时，这一刀不造成伤害，阵刀番反被震晕 2 秒。蓄力期间的击退也会取消本次突进。',tip:'白光出现时，在突进路线上补一名诺艾尔就能挡刀。哪怕只剩 1 点盾，也能触发反震。没有拦截者时最多冲到守护线，不会直接穿过终点。'},
    'hitsuke':{island:true,sprite:'hitsuke',name:'野伏·火付番',family:'野伏',debut:'3-2',hp:320,armor:0,critical:1,dps:80,secondsPerCell:[5.5,5.5],cast:3,cd:0,steps:1,
      strike:240,ticks:3,burn:40,backfire:120,skill:'后排火药',description:'走满 1 格后点燃引线，锁定同路最靠左的角色。3 秒后向标记格投弹，造成 240 点伤害，并在接下来 3 秒每秒灼烧 40 点。每只只投一次。',counter:'点火期间受到带水附着量的攻击，火药立即哑火，火付番还会受到 120 点反噬。引线有橙色倒计时，熄灭后转为近战。',tip:'普通后排角色只有 300 生命，吃满 360 点会倒下。引线锁定格子而非角色，及时清空标记格可让火药落空。没有目标时保留投弹机会。'},
    'kikou':{island:true,sprite:'kikou',name:'野伏·机巧番',family:'野伏',debut:'3-2',hp:300,armor:90,critical:1,dps:65,secondsPerCell:[5,5],cast:2.4,cd:7,
      reach:4,strike:120,hits:2,stun:2,seal:3,skill:'封弦弩',description:'同路前方 4 格内有持弓或法器的攻击角色时，停步瞄准最近一名，2.4 秒后射出弩箭，造成 120 点伤害并封住其攻击 3 秒。技能冷却 7 秒。',counter:'瞄准时受到 2 段直接攻击，弩机卡住，取消射击并停步 2 秒。铠甲吸收的命中也计数。伤害被护盾完全吸收时不封攻。',tip:'紫色准星亮起后，第一段命中会打灭一个刻度。若攻击者在瞄准时已经部署好，行秋与宵宫的每秒一击都足以打断。目标消失则本次射击落空。'},
    'enwai':{island:true,sprite:'enwai',name:'海乱鬼·炎威',family:'海乱鬼',debut:'3-8',hp:850,armor:180,critical:1,dps:115,secondsPerCell:[6.5,6.5],cast:2.5,cd:8,
      reach:2,strike:450,stun:3,water:1,skill:'焚刃横扫',description:'同路前方 2 格内出现角色时举起火刀。2.5 秒后横扫该段内所有角色，各受 450 点伤害，冷却 8 秒。红色扇形标出危险区。',counter:'举刀时累计命中 1 单位水，立即熄刃并硬直 3 秒。只计算该次蓄力内的水附着量，不需要水元素留在身上。',tip:'绫人第 1、4 斩各附水 0.5，在 2.1 秒内便能熄刃。没有水系时可把诺艾尔顶到前面，让输出站在横扫范围外。'},
    'raikou':{island:true,sprite:'raikou',name:'海乱鬼·雷腾',family:'海乱鬼',debut:'3-8',hp:780,armor:240,critical:1,dps:100,secondsPerCell:[6,6],cast:4,cd:8,steps:1,
      threshold:40,marks:3,strike:100,stun:2,skill:'雷刃格挡',description:'走满 1 格后亮起紫刃，格挡 4 秒。每挡下一次不足 40 点的直接攻击，存 1 枚雷印，最多 3 枚。结束时对同路最前排造成每枚 100 点伤害，冷却 8 秒。',counter:'一次基础伤害达到 40 点的直接命中就会破势，照常结算该击，清空雷印并使他硬直 2 秒。被格挡的弱击也不会附着元素。',tip:'宵宫的 10 点箭会被挡，但连续第 4 箭触发的 40 点烟花或甘雨单箭 60 点能直接打破格挡。雷印结算时本路没有角色则消散。'},
    'scout-machine':{island:true,sprite:'scout-machine',name:'遗迹机兵·侦察者',family:'遗迹机兵',debut:'3-7',hp:320,armor:120,critical:1,dps:60,secondsPerCell:[5.5,5.5],cast:2,cd:8,delay:2,
      links:2,duration:6,stun:2,protection:.5,skill:'协同护场',description:'入场 2 秒后展开伞盖，扫描 2 秒。成功后用光线连接周围 1 格内最多 2 名其他地面敌人，使其减伤 50%，持续 6 秒。冷却 8 秒。',counter:'带雷附着量的攻击命中侦察者，会打断扫描或立即切断全部连线，使其瘫痪 2 秒。侦察者贴地悬行，近战也能命中。',tip:'优先连接最靠左的敌人，包含斜角，不连接另一台侦察者。目标离开范围或本机倒下即断线，减伤不叠加。丽莎的传导不附雷，须让主击命中。'},
    'destroyer':{island:true,sprite:'destroyer',name:'遗迹机兵·歼击者',family:'遗迹机兵',debut:'3-7',hp:420,armor:100,critical:1,dps:0,secondsPerCell:[6,6],cast:3,cd:7,steps:1,
      strike:180,threshold:100,stun:3,skill:'贯穿射线',description:'走满 1 格或被拦下便扎根。同路前方有角色时展开三瓣炮口，蓄力 3 秒，向左发射贯穿整路的射线，每名角色受 180 点伤害。冷却 7 秒。',counter:'射线遇到第一面护盾时，对持盾者正常结算后停止，即使该次击破护盾也不再穿透。蓄力时核心受到的弓箭直伤翻倍，累计 100 点即打断并瘫痪 3 秒。',tip:'甘雨一箭打中核心造成 120 点，可一次打断。护盾不足 180 点时余伤由持盾者承受。没有目标时原地待机，扎根期间不能被牵引。'},
    'defender':{island:true,sprite:'defender',name:'遗迹机兵·防卫者',family:'遗迹机兵',debut:'3-6',hp:480,armor:480,critical:1,dps:80,secondsPerCell:[7,7],
      cap:20,melee:2,stun:3,skill:'合拢盾扇',description:'入场时合拢双盾。实体护甲尚在时，弓箭和法器每段直接伤害最多削去 20 点护甲。近战武器的贴身斩击、横扫和冲刺对护甲造成双倍伤害。',counter:'击破护甲后盾扇脱落，露出核心并瘫痪 3 秒。双盾是机械装甲，钟离的天星可石化它，但无法直接拆盾。',tip:'一斗强化横扫先削 120 点甲，再额外削 60 点。胡桃每枪削 80 点。近战加成只作用于护甲，溢出回到原倍率。行秋的飞剑按普通伤害结算。'},
    'pyro':{island:true,sprite:'pyro',name:'火飘浮灵',family:'飘浮灵',debut:'3-3',hp:100,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'fire',cast:2.5,cd:0,
      strike:220,skill:'余火俯冲',description:'首次降至半血且仍存活时，眼核变红，悬停 2.5 秒后向同路最近的角色投下火球，造成 220 点伤害，随后继续飞行。',counter:'蓄力时受到带冰附着量的命中，火球立即熄灭。直接击败也可阻止投弹。每只最多投弹一次。',tip:'甘雨首箭造成 60 点伤害后，火灵才开始蓄力。第二箭需要等 4.5 秒，单靠一名甘雨来不及阻止火球。直接击败不会留下火球。'},
    'hydro':{island:true,sprite:'hydro',name:'水飘浮灵',family:'飘浮灵',debut:'3-3',hp:120,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'water',cast:2,cd:8,delay:5,
      heal:100,skill:'回潮水珠',description:'入场 5 秒后，寻找周围 1 格内损失生命最多的另一名敌人，悬停凝聚水珠 2 秒，为其恢复 100 点生命。冷却 8 秒。',counter:'水珠形成期间受到带冰附着量的命中，水珠立即冻结碎裂，取消本次治疗。它不会治疗自己，也不能恢复护甲。',tip:'没有受伤目标时继续前进，保留治疗机会。目标倒下或离开范围时水珠消散。被地面敌人挡住时，可用甘雨命中点前后 0.5 格的绽放触及它。'},
    'electro':{island:true,sprite:'electro',name:'雷飘浮灵',family:'飘浮灵',debut:'3-5',hp:120,armor:0,critical:1,dps:0,secondsPerCell:[4,4],air:'electro',cast:2,cd:7,delay:5,
      strike:100,jump:80,skill:'连锁放电',description:'入场 5 秒后锁定同路最近的角色，牵出紫线预警 2 秒，造成 100 点伤害，再向相邻一格内另一名角色跳电 80 点。冷却 7 秒。',counter:'紫线亮起时受到风元素直击会断线。相邻格包含斜角，角色之间留出一个空格，电弧就无法传递。',tip:'每次只跳一次，优先选择最近者。紫线锁定的角色被移除，放电取消。八重神子可以对空，但雷伤会减半，宜配火弓或风系。'},
    'cryo':{island:true,sprite:'cryo',name:'冰飘浮灵',family:'飘浮灵',debut:'3-4',hp:140,armor:0,critical:1,dps:0,secondsPerCell:[5,5],air:'ice',cast:2.5,cd:8,delay:4,
      seal:3,skill:'霜环封弓',description:'入场 4 秒后锁定同路最靠左的攻击角色，冰晶闪烁 2.5 秒后使其停攻 3 秒。冷却 8 秒。生产、护盾和治疗不受影响。',counter:'预警期间受到附火命中可打碎霜环。若封弓已生效，击败冰灵也能立即解除。',tip:'无可用目标时保留技能。封弓不会清除已蓄的鹤形机关，也不会回收飞行中的箭。若同一角色受到多次封弓，取最晚结束时间。'},
    'anemo':{island:true,sprite:'anemo',name:'风飘浮灵',family:'飘浮灵',debut:'3-4',hp:100,armor:0,critical:1,dps:0,secondsPerCell:[3.5,3.5],air:'wind',cast:2,cd:0,steps:2,
      reach:2,boost:1.5,duration:4,skill:'顺风急行',description:'每主动飞行 2 格，双翼张开并悬停 2 秒。随后让同路身后 2 格内的地面敌人加速 50%，持续 4 秒。加速只刷新时间。',counter:'展翼时受到弓箭直接命中，气流立即消散，本次加速取消。单次攻击无需达到伤害门槛。',tip:'身后指靠近右边界的一侧。被温迪拖动的距离不计入行程。若加速已经发出，击败风灵不会提前清除这次加速。'},
    'geo':{island:true,sprite:'geo',name:'岩飘浮灵',family:'飘浮灵',debut:'3-6',hp:110,armor:120,critical:1,dps:0,secondsPerCell:[5.5,5.5],air:'geo',
      plate:20,reflect:15,stun:2,skill:'六瓣岩壳',description:'外壳分 6 瓣，每瓣 20 点。每次可对空的直接命中固定震碎 1 瓣。破壳前不受元素附着和牵引。每破一瓣向同路最近角色反射 15 点碎石伤害。',counter:'每一段攻击都能震碎一瓣，多段攻击比单次爆发更快。外壳不向本体溢出伤害，最后一瓣脱落后停飞 2 秒。',tip:'岩壳上的直接命中也能累积宵宫的连射计数。烟花追加伤害同样破壳。温迪的 5 段风伤可拆 5 瓣。可莉爆炸只能破一瓣，钟离的天星也能破一瓣，一斗无法对空。'},
    'dendro':{island:true,sprite:'dendro',name:'草飘浮灵',family:'飘浮灵',debut:'3-5',hp:130,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'grass',cast:2,cd:0,delay:5,
      duration:8,drain:25,skill:'寄生花苞',description:'入场 5 秒后向同路最近的产石角色落下花苞，预警 2 秒后寄生 8 秒。期间下一次产石减少 25 ，花苞随即消失。每只限 1 次。',counter:'预警期或寄生期间，带火附着量的直接命中可烧掉花苞。击败草灵同样可以解救生产者。草灵不会持续给其他怪物挂草。',tip:'无产石角色则继续飞行，直到出现目标。每次产出最多被扣 25，双倍产出仍能获得 25。多个花苞只刷新时间，不会叠扣。'}
  })
  const revenge={duration:4,heal:240,bonus:30}
  const elements = {
    grass:{name:'草',color:'#aada67'},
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
  // One deployment cycle for setup and recovery. Established lanes can share a cycle.
  const pacing={
    cycle:heroes.ember.cooldown, minGap:heroes.ember.cooldown/2,
    rushGap:heroes.ember.cooldown/4,rushLimit:7,
    heavy:['rock','brute','hammer','cryoGunner','cicinMage','defender','destroyer','enwai','raikou'],
    natural:[25,31], remaining:[.50,.65], checkAfter:4.01, buffer:2,
    finalTimeout:45, warning:heroes.ember.cooldown
  }
  // Preserve the scripted order and lanes. Group times are earliest entry times.
  const kinds={s:'scout',g:'guard',r:'rock',b:'brute',f:'musketeer',m:'cicinMage',h:'hammer',c:'cryoGunner',
    j:'jintou',t:'hitsuke',k:'kikou',p:'pyro',w:'hydro',i:'cryo',a:'anemo',e:'electro',d:'dendro',o:'geo',
    v:'defender',n:'scout-machine',y:'destroyer',l:'enwai',z:'raikou'}
  function wave(step,groups){
    return groups.split(' ').flatMap((group,i)=>{
      if(!/^([a-z][1-5])+$/.test(group))throw Error('波次格式错误 '+group)
      return group.match(/../g).map(([code,lane])=>{
        if(!kinds[code])throw Error('未知怪物代号 '+code)
        return [step*i,Number(lane)-1,kinds[code]]
      })
    })
  }
  // In a rush each space starts a new group. Keep the group index for previews.
  function rush(step,groups){
    return wave(step,groups).map(([time,row,kind])=>[time,row,kind,time/step])
  }
  function stagger(wave,setup){
    const {cycle,minGap,rushGap,heavy}=pacing
    let last=-Infinity,lastHeavy=-Infinity,previousGroup
    const lanes=[]
    return wave.map(([earliest,row,kind,group])=>{
      const strong=heavy.includes(kind)
      const grouped=group!=null
      const gap=setup?cycle:grouped&&group===previousGroup?rushGap:minGap
      last=Math.max(earliest,last+gap,(lanes[row]??-Infinity)+cycle,
        strong?lastHeavy+(grouped?minGap:cycle):0)
      lanes[row]=last
      if(strong)lastHeavy=last
      previousGroup=group
      return grouped?[last,row,kind,group]:[last,row,kind]
    })
  }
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
      wave(4,'s2s3s4 s1s5 g3 s2s4 s1s5'),wave(4,'b3 g1g5 s2s4 s3 g2 s1s5'),
      rush(12,'r1s2g4s5 g1s3g5s2 b4g3s1s5'),
      rush(12,'b5g1s4g2 g5s3r2s1 b2g4g3s5 s1b3s4')]],
    ['疾风突围',400,[
      wave(4,'s1s3s5 g2 s3s4 g5 s1s2'),wave(4,'g1b4 s2s5 g3 s1s4 g5 s2s3'),
      rush(12,'r3g2s4g5 b1s3g5s2 g1g4s2 b5s1g3'),
      rush(12,'b2g1b5s3 r4g2s5g3 r4s3g1s2 b5g1g4 g5b3g2')]],
    ['风起决战',500,[
      wave(4,'s2s3s4 g1g5 s2s4 g3 s1s5'),wave(4,'b3 g2g4 s1s5 r5 s3s4 g1 s2s3'),
      wave(3,'r1 b4 g2g5 s1s3 b2 s4s5 g3 s1s2'),
      rush(14,'b1g3b5g2s4 r2g1s5g4s3 r4s2b3g1g5 r3g5b1s4s2'),
      rush(14,'r3g1b2g4r5 b5s1r3g4g2 r1g3b5s2r4 b4s5r2g3g1 r2g4b1s5g3 r3b1')]]
  ]
  // The harbor has its own wave progression.
  const harbor=[
    ['港口枪声',350,[
      wave(5,'f3 s2s4 s1s5 g3 s2s4'),
      wave(4,'g2 f4 s3s5 s1g3 s2s4 s5'),
      wave(4,'f1f5 g3 s2s4 g1g5 s3 f2s4 s1s5')]],
    ['紫灯引路',350,[
      wave(5,'m3 s1s5 s2s4 g1 s3s5'),
      wave(4,'g1s4 m2 s3s5 f4 s1g5 s2s3'),
      wave(4,'m4g2 f1s5 g3 s2s5 g4 s1s3 f5 s2s4')]],
    ['雷霆重卫',400,[
      wave(5,'h3 s2s4 s1s5 g2 s3s4'),
      wave(4,'g1g5 h2 s3f4 s1s2 g5 s4s5'),
      wave(4,'m3g4 s1s5 h4 g2s3 f1f5 s2s4 g3 s1s5')]],
    ['寒潮登岸',400,[
      wave(5,'c2 s3s4 s1s5 g4 s2s3'),
      wave(4,'g1h3 f5 s2s4 m4 s1s3 g2s5'),
      wave(4,'c5g1 s2f3 g4 s1s5 h2 s3s4 g1g5 f2s4')]],
    ['栈桥伏击',400,[
      wave(4,'f1s3m5 s2s4 g1 s3s5 g4'),
      wave(4,'h2g4 s1f3 s5 m1 s2s4 g5'),
      rush(12,'b3f2s4g1 g3s5m4f1 f4g2s5 b1f3g5'),
      rush(12,'c3f1g5s2 m2f4g3s1 h5g2f3g4 b1s3f5 g1h4')]],
    ['双盾压境',425,[
      wave(4,'h2s4 s1c5 s3 g4 f1s2'),
      wave(4,'f3m4 g1g5 s2s3 h1 s4s5 g2'),
      rush(12,'r4f1g5s2 h3g4f2s1 m2s3g1 f5g2g4'),
      rush(14,'h1g2c4f3s5 m5f1g4s2g3 r3g5h2f1s4 b3f1g2c5g4')]],
    ['群莹夜袭',450,[
      wave(4,'m2s3m4 s1s5 f3 g1g5 s2s4'),
      wave(4,'h1g5 s3s4 m3 f2f5 s1g4 s2s5'),
      rush(12,'r2g3m5s4 m1f5g2s3 h4s1g5f2 m3g4s2 f3g1'),
      rush(14,'c3g1b2s5f4 m1g3m5f2g4 b4g5h2s1f3 r5f4m3g2s1 b5g3m1g4')]],
    ['千帆拒敌',475,[
      wave(4,'f1c3s5 s2m4 g1g5 h2 s3s4'),
      wave(4,'b2f4 s1g3g5 h4 f2s3 m1 s4s5'),
      wave(3,'r3 h1h5 g2f4 s1s5 m3 s2g4 s3s5'),
      rush(14,'c1f5b4g3s2 m2g1h5f3g4 r3f2b1g5s4 r3f1g4m5'),
      rush(14,'h2f1c4g5r3 r3g2b5f4g1 m1f3m5g4r2 h2f5b1g3g4 r4g3c2f1g5 r4b1f3')]],
    ['璃月守望',500,[
      wave(4,'h2c3f4 g1g5 s2m4 g3 s1s5'),
      wave(3,'m1b3m5 g2g4 s1f5 h3 s2g4 f1s3 g5'),
      wave(3,'r1c4 h2f5 g3 s1s4 m2 b5 f3g4 s1s2s5'),
      rush(14,'b1f5b3g2s4 m2g1h4f3g5 r2s5c3g4f1 h2f4r5g1s3 r5g2m1f4'),
      rush(14,'c1f2h3g5r4 r4g3m2f1g5 r5g2b3f4r1 h1f3m4g5g2 c5f4r2g1b3 r3f5h2g4g1 b5g1m3f2r4')]]
  ]
  // Narukami approach: introduce one counter at a time, then combine them.
  const islands=[
    ['离岛刀光',425,[
      wave(8,'j3 s2 s4 s1 s5 j2 j4'),
      wave(5,'j1 s3 j5 g2 s4 j3 s1 s5 j2'),
      wave(5,'g3 j2 j4 s1 s5 j3 g2 j1 j5 s4 j2 j4')]],
    ['宿场暗火',450,[
      wave(8,'k3 s1 s5 j2 j4 t3 s2 s4'),
      wave(5,'t1 k5 s3 j4 k2 t5 g1 j3 s2 s4'),
      wave(4,'k2 j3 k4 t1 t5 j2 s4 k3 j1 j5 t4 g2 s3')]],
    ['绀田浮灯',450,[
      wave(8,'p3 w2 s4 s1 s5 j2 p4 w3'),
      wave(5,'j1 w1 k5 p2 s3 p4 t5 j3 w5 p1'),
      wave(4,'k3 w3 j1 p5 t4 j2 w2 p3 k5 w4 j4 p1 k2 p5')]],
    ['镇守之森',475,[
      wave(8,'i2 a4 s3 j4 s1 s5 p3 w2 k1'),
      wave(5,'a1 j1 i5 k3 t2 w3 p4 j5 i2 a4 s4'),
      wave(4,'i3 t3 a2 j2 a4 k4 p5 w1 j1 i4 p3 j5 k2 w5 i1')]],
    ['雷樱伏流',475,[
      wave(8,'e3 d1 s5 j4 k2 p5 w4 i2 e1'),
      wave(4,'j2 d2 t4 e3 i1 k5 a3 j3 p5 e2 w4'),
      rush(12,'e1k3d5j2 i4t2p3j5 a1e4k5 j1w3d2p4'),
      rush(14,'k2e3j4d1p5 a5i4j2w3 t1j5k3e2d4 p3w1j4i2 e5k1t3')]],
    ['荒海铁阵',500,[
      wave(8,'o3 s2 s4 j1 k5 v3 p4 e2 d1'),
      wave(4,'v2 k4 o1 j5 i3 v4 w2 a5 j3 t1 o5'),
      rush(12,'v3p2e4j1 o5k3a4j2 v1w3i2d5 j4o3k2e1'),
      rush(14,'v2a4o3p1k5 j4v5w2i3e1 o1k4v3d2j5 a2e3p5v1 k1j2w4o5i3')]],
    ['鸣神机雷',500,[
      wave(8,'n3 j3 s1 k5 s2 s4 y3 e4 i2 p1'),
      wave(4,'y2 j4 n3 v3 e1 o5 d2 w3 y4 k1 j5'),
      rush(14,'n2j3y5o4p1 v2w3e5k4 y1d4j2a3 n5v4i3e2k1'),
      rush(14,'v2n3o1v4i5 y2n4k5v3e1 v4o3n2y1p5 y4v3e5k2t1 v3n2o5v1i4 y3k2d4')]],
    ['踏鞴烽烟',525,[
      wave(8,'j3 s2 k4 i1 p5 l3 w2 e4 j1 o5'),
      wave(5,'z2 n4 j3 d5 k1 y4 w3 i2 l5 a1 j4'),
      wave(4,'v3 e2 k4 a1 l1 w4 p5 n2 z3 j2 o4 t5 y2'),
      rush(14,'z3e2j4o1k5 n4v5i3w1 l2p3d5j1k4 y3n2e4o5 z4j2w3i1'),
      rush(14,'l3a2k1o5v4 v3n4p2i5v1 z3n2w1t4k5 y1e5o3n2v4 l5w3j1t4v2 v5p2i4e1 z2v4n3')]],
    ['双刃鸣神',550,[
      wave(8,'j3 e4 i2 k1 p5 v3 w4 d2 n1 j5'),
      wave(4,'o1 y3 n2 j4 k5 v2 a1 e4 p3 i5 j1 w2'),
      wave(4,'n4 v3 e2 o5 k1 y4 i3 t5 a2 j2 v1 p4 w3 j5'),
      rush(12,'l2z3i5p1j4 n3v2o4k5v1 y2a5w3d4n1 l4z5k3e2p1 v4n5j1o3i2'),
      rush(12,'v3n2o1v4i5 l3z4p2j5o1 v3n4e2y5t1 v4o3k5a2v1 l1z2i5p3n4 v1n2w5o3v4 l4z5k3t2p1 y4v2e3')]]
  ]
  const tactics=[
    ['刀光亮起，给前排套盾。挡住突进会震晕阵刀番。','thoma','jean','klee'],
    ['用水浇灭引线。连续命中两次可打断机巧番瞄准。','yoimiya','xingqiu','thoma'],
    ['带弓或法器对空。冰箭能扑灭火球、冻结治疗水珠。','yoimiya','ayaka','noelle'],
    ['用火破封弓，用箭打断风灵。绫人可扑灭后排火药。','yoimiya','ayato','noelle'],
    ['生产者分散站位。火箭烧花苞，风伤切断雷灵连线。','yoimiya','yae','xianyun'],
    ['宵宫连射拆岩壳，一斗贴身破盾，托马护住前排。','yoimiya','itto','thoma'],
    ['雷击断开护场，甘雨瞄准炮口。前排护盾能截停射线。','yoimiya','yae','noelle'],
    ['炎威举刀时用水熄刃，甘雨破雷腾格挡。影离场横斩，满愿力追加纵斩。','ayato','raiden','noelle'],
    ['末两波双鬼结对。猫箱减速控场，同步压血，争取在 4 秒内双杀。','yae','kirara','raiden']
  ]
  const chapters=[
    {name:'蒙德',region:'mond',stages:campaign,
      unlocks:['ember','gold','frost','lisa','klee','diluc','noelle','jean','venti']},
    {name:'璃月',region:'liyue',stages:harbor,
      unlocks:['ningguang','xingqiu','ganyu','baizhu','keqing','xiao','hutao','xianyun','zhongli']},
    {name:'稻妻',region:'inazuma',stages:islands,
      unlocks:['thoma','yoimiya','ayaka','ayato','yae','itto','sara','raiden','kirara']}
  ]
  const levels=chapters.flatMap(({region,stages,unlocks},chapter)=>stages.map(([name,budget,waves],index)=>({
    name,budget,region,chapter,pacing,
    ...(region==='inazuma'?{tip:tactics[index][0],recommended:['gold','ember','ganyu',...tactics[index].slice(1)],paired:index===8}:{}),
    waves:waves.map((w,i)=>stagger(w,i===0||(chapter===0&&index<2))),
    code:(chapter+1)+'-'+(index+1),unlock:unlocks[index],
    reward:unlocks[index+1]??chapters[chapter+1]?.unlocks[0],decay:.2,
    rows:5,cols:9,firstWaveDelay:24,lives:3,cap:3,income:25,incomePeriod:8,waveBonus:100
  })))
  // Free selection and campaign progression use the same cumulative lineup.
  const available=[]
  const guards=[]
  for(const level of levels){
    if(heroes[level.unlock])available.push(level.unlock)
    if(guardians[level.unlock])guards.push(level.unlock)
    level.roster=available.slice()
    level.guardians=guards.slice()
  }
  function unlockCondition(id){
    const first=levels.find(level=>level.unlock===id)
    return first&&first!==levels[0]?'从 '+first.code+' 起可用':'初始角色'
  }
  const stage=levels[0]
  const rules={revenge,teamSize:6,firstAttackDelay,heroes,guardians,breachX,enemies,reactions,elements,stage,levels,chapters,phoenix,
    unlockCondition}
  if(typeof module!=='undefined') module.exports=rules
  else root.Rules=rules
})(globalThis)
