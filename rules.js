(function(root) {
  const heroes = {
    ember: {name:'安柏', type:'shot', role:'单体', price:100, hp:300, cooldown:8, period:2.0, windup:0.65, speed:6, damage:20, element:'fire', amount:1, range:Infinity, color:'#ff8654'},
    gold: {name:'阿贝多', type:'mint', role:'产石', tags:['原石'], price:50, hp:300, cooldown:8, first:6, second:12, period:24, yield:25, doubleChance:0.25, bonusRegion:'mond', color:'#ffc443'},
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
    name:'琴', type:'cleave', price:150, hp:heroes.frost.hp, cooldown:8,
    period:heroes.frost.period, damage:40, skillDamage:80, element:'wind', amount:1, range:2,
    rest:7.5, pullTo:.75, pullDuration:.34, push:1.75, color:'#82ecd8'
  }
  heroes.venti = {
    name:'温迪', type:'shot', tags:['终结技'], limit:1, price:300, hp:heroes.ember.hp, cooldown:50,
    first:1.2, period:2, shotGap:1/3, windup:0, speed:13, range:Infinity,
    damage:15, empoweredDamage:40, element:'wind', amount:.5,
    ultSpeed:9, ultDamage:10, ultAmount:1, ultIcd:3, ultPulses:12, interval:.4,
    ultDuration:4.8, ultRadius:2, ultKnockback:.5, ultStopOffset:2.5, color:'#59e9a5',
    title:'高天之歌',
    description:'限 1 名（终结技）。每 2 秒一循环：前 1 秒直线连射 3 支飓风箭矢，每箭 15 单体风伤（仅首箭附风 0.5）；后 1 秒直线射出 1 支强化箭，40 风伤贯穿一整行（附风 0.5），均可对空。离场、牺牲或原地重复部署时释放终结技「高天之歌」：向前直线射出强力飓风，在首个敌人或战场尽头前 3 格处展开横纵半径各 2 格的椭圆飓风（可对空、可命中未入场敌人）。展开时击退命中格所有敌人 0.5 格，随后持续牵引范围内无物理护甲且无元素/深渊盾的敌人；每 0.4 秒造成 10 点风伤，共 12 次（第 1、4、7、10 次附风 1）。',
    tip:'3 箭连射 + 1 支贯穿强化箭循环输出；原地再部署、移除或牺牲时释放椭圆飓风聚怪并持续挂风。'
  }
  heroes.noelle={name:'诺艾尔',type:'shield',price:75,hp:1200,shield:1200,first:30,period:30,cooldown:30,color:'#ffd88a'}
  const ranged={type:'shot',hp:heroes.ember.hp,cooldown:heroes.ember.cooldown,range:Infinity,speed:6,amount:.5}
  const liyue={
    ningguang:{name:'凝光',price:50,type:'mint',tags:['原石'],hp:heroes.ember.hp,cooldown:heroes.ember.cooldown,first:6,period:24,yield:25,rearRate:1.75,bonusRegion:'liyue',color:'#ffce62'},
    xingqiu:{...ranged,name:'行秋',price:100,period:1,windup:0,damage:10,element:'water',icd:3,color:'#54bcff'},
    ganyu:{...ranged,name:'甘雨',price:175,first:4.5,period:4.5,windup:1.5,damage:20,bloomDamage:50,bloomDelay:.24,element:'ice',splash:.75,color:'#99eaff'},
    zhongli:{name:'钟离',tags:['终结技'],limit:1,price:200,type:'meteor',antiAir:true,hp:750,cooldown:50,damage:200,element:'geo',amount:0,stone:8,jade:750,jadePeriod:50,first:.6,impactDelay:1,range:3,color:'#ffc65d',
      title:'天动万象',description:'全场限 1 名。登场 0.6 秒后，为每行最前排角色（含自己）提供 750 点玉璋护盾，此后每 50 秒刷新一次。战斗中牺牲或移除时召唤天星，1 秒后落在原位。天星覆盖周围 3×3，落地瞬间击破普通护盾和岩盾，同时直接对本体造成 200 点岩伤并石化 8 秒。可对空，元素盾量不变。'},
    baizhu:{name:'白术',price:150,type:'heal',hp:300,cooldown:30,period:4,first:4,heal:50,barrier:50,barrierCap:150,color:'#71efae'},
    keqing:{name:'刻晴',price:150,type:'combo',hp:heroes.frost.hp,cooldown:heroes.frost.cooldown,period:2,range:2,damage:20,element:'electro',amount:.5,every:4,bonus:60,color:'#d09aff'},
    hutao:{name:'胡桃',price:150,type:'cleave',hp:heroes.frost.hp,cooldown:heroes.frost.cooldown,
      period:heroes.frost.period,range:2,damage:40,element:'fire',amount:1,color:'#ff704b',
      selfLoss:.08,lossStep:.02,lossDamage:1,burstThreshold:.3,burstDamage:40,burstAmount:2,burstHeal:.3},
    xianyun:{name:'闲云',price:300,type:'crane',hp:heroes.ember.hp,cooldown:30,period:2.2,releaseGap:.2,capacity:3,rowRange:1,speed:7,damage:20,element:'wind',amount:.5,range:Infinity,color:'#5be9c8'}
  }
  Object.assign(heroes,liyue)
  const {sara,...islanders}={
    thoma:{name:'托马',color:'#ec7341',cooldown:30,price:75,hp:750,type:'flame',first:0,period:30,barrier:450,burst:60,element:'fire',amount:1,range:2,
      title:'烈火护盾',description:'部署时为同路最前排（含自己）套上 450 点普通护盾，此后每 30 秒重新选人并刷新。普通护盾耗尽时，向持盾者同路前方 2 格喷火，对所有敌人造成 60 点火伤，附火 1 单位。同路限 1 名托马。',tip:'站在一斗身后，让一斗扛伤并触发反击。破盾可触发前方 2 格火伤与挂火。'},
    yoimiya:{name:'宵宫',color:'#fd9432',cooldown:8,price:150,hp:300,type:'shot',period:1,windup:0,speed:6,range:Infinity,damage:10,element:'fire',amount:.5,every:4,bonus:40,
      title:'焰硝连射',description:'每秒向同路前方射出一支烟花箭，命中首个敌人，造成 10 点火伤，附火 0.5 单位。连续 4 箭命中同一目标时引爆烟花，单体追加 40 点火伤，不附火，计数归零。换目标从第 1 箭重新计数。',tip:'优先放在岩盾、暴徒和雷腾出现的路上。安柏适合低成本铺开火力，宵宫持续集火单个目标收益更高。'},
    ayaka:{name:'神里绫华',color:'#79c2f4',cooldown:30,price:125,hp:750,type:'snow',first:1,range:Infinity,speed:2.25,damage:80,element:'ice',amount:.5,hits:20,interval:.2,icd:3,radius:.75,root:.25,once:true,
      title:'霜见雪关扉',description:'部署 1 秒后放出球形雪暴并退场。雪暴沿本路向右推进（每秒 2.25 格），命中敌人时停下直至将其击败，或达到 20 次攻击后消散。每 0.2 秒造成 80 点冰伤，第 1、4、7…次攻击附冰 0.5 单位，受雪暴攻击的敌人会被定身。',tip:'雪暴停驻并定身目标，4 秒内打满 20 段冰伤，适合拦截并秒杀重甲或高血量地面敌人。'},
    ayato:{name:'神里绫人',color:'#439be4',cooldown:8,price:150,hp:750,type:'torrent',period:.6,rest:4.5,range:2,damage:20,element:'water',amount:.5,maxStrikes:10,icd:3,
      title:'瞬水剑',description:'召唤残留水影，每 0.6 秒对同路前方 2 格最近一名敌人斩击，造成 20 点水伤，第 1、4、7、10 斩附水 0.5 单位。第 10 斩攻击范围内全体敌人，达上限后休息 4.5 秒。攻击间隔超过 4.5 秒重置水影计数。',tip:'把绫人放在拦截位后方，持续触发水影斩击并在第 10 斩对敌群挂水，配合凯亚冻结或八重神子感电。'},
    yae:{name:'八重神子',color:'#c682dd',cooldown:30,price:250,hp:300,type:'shrine',period:2,interval:4,charge:9,burstDamage:80,burstAmount:1,burstRadius:.5,burstStrikes:3,burstGap:.7,burstDecay:.5,range:Infinity,damage:20,element:'electro',amount:.5,limit:2,
      title:'杀生樱',description:'部署 1.2 秒后在本路召唤第一株杀生樱，再每隔 4 秒依次在上、下相邻路各召一株，每株每 2 秒落雷造成 20 点雷伤、附雷 0.5 单位。招齐后蓄力超过 9 秒时收回全部杀生樱，召唤 3 次大型落雷，依次对应上、中、下三行最前方敌人所在格内的所有敌人（基础 80 雷伤、附雷 1 单位）；若某一行没有敌人，则随机指定有敌人的一行补打，同一行的重复打击间隔 0.7 秒且伤害逐次衰减 50%（80 → 40 → 20），随后重新召唤。',tip:'适合布在中间三路，集齐三株杀生樱后覆盖三路日常落雷；空行的大落雷会随机补打有敌行，对单路强敌可连续落雷三次。'},
    itto:{name:'荒泷一斗',color:'#dba531',cooldown:30,price:175,hp:1200,type:'club',period:3,range:2,damage:30,element:'geo',amount:0,threshold:300,capacity:2,sweep:60,shred:60,
      title:'乱神之怪力',description:'每 3 秒挥棒攻击同路前方 2 格内最近的敌人，造成 30 点岩伤。每累计承受 300 点伤害（含护盾吸收）获得 1 层怪力，最多 2 层。有怪力时消耗 1 层，改为对范围内全体造成 60 点岩伤，再各削减最多 60 点实体护甲。',tip:'让一斗站在最前排。托马的普通护盾既能保住他的生命，又能把敌人的攻击转化为下一棒的群体伤害。'},
    sara:{name:'九条裟罗',color:'#9e85ec',cooldown:6,uses:1,range:4,damage:750,element:'electro',amount:1,adjacent:120,
      title:'天狗咒雷',description:'敌人抵达守护线时，从左至右向身后 1 格至前方 4 格依次落雷。本路全体受到 750 点雷伤，附雷 1 单位；上下相邻路同范围各受 120 点雷伤，不附雷。每路守护 1 次，可对空，不击退。',tip:'单次本路爆发极高且可拦截飘浮灵。因为每路仅守护一次，需把握防线缺口。'},
    raiden:{name:'雷电影',tags:['终结技'],color:'#9965eb',cooldown:50,fullRefund:20,price:250,hp:750,type:'resolve',columns:2,antiAir:true,period:1.8,range:2,damage:60,element:'electro',amount:.5,limit:1,capacity:6,finisher:1500,burstAmount:2,
      title:'愿力与无想一刀',description:'每 1.8 秒斩击同路前方 2 格内的所有敌人，造成 60 点雷伤，附雷 0.5 单位。每次出手积 1 层愿力。首次达到 6 层时，部署冷却缩短 20 秒。战斗中阵亡或移除时横斩整行，满 6 层再纵斩身前两列。每刀造成 1500 点雷伤，只有横斩附雷 2 单位。普攻和两刀均可对空。场上限 1 名。',tip:'未满愿力也能横斩。满层后等强敌进入身前两列再移除，交叉处可连中两刀。'},
    kokomi:{...ranged,name:'珊瑚宫心海',color:'#69e3ff',price:150,cooldown:30,limit:2,period:2,windup:0,damage:8,element:'water',healOnHit:25,
      jelly:{delay:1.8,period:12,interval:2,pulses:4,damage:4,amount:1,heal:25},
      title:'游鱼疗愈',
      get description(){
        const j=this.jelly
        return '每 '+this.period+' 秒发射游鱼攻击本行前方。造成伤害后，为本行及相邻行生命比例最低的一人回复至多 '+this.healOnHit+' 点。首次遇敌 '+j.delay+' 秒后，在三行前方最近敌人对应的本行位置召唤化海月，冷却 '+j.period+' 秒。立即及每 '+j.interval+' 秒对 3×3 范围造成 '+j.damage+' 水伤、附水 '+j.amount+'，并为覆盖区域内生命比例最低的一名友方回复至多 '+j.heal+' 点生命，共 '+j.pulses+' 次。均可对空，限 '+this.limit+' 名。'
      },
      tip:'放在第 2 或第 4 行后排，配合甘雨冻结敌群。游鱼被格挡或被元素盾吸收时无法治疗。'}
  }
  Object.assign(heroes,islanders)
  Object.assign(heroes,{
    tighnari:{name:'提纳里',sumeru:true,color:'#9cde59',price:175,hp:300,cooldown:8,type:'shot',period:4.5,range:Infinity,weapon:'bow',speed:6,windup:1.2,damage:40,element:'grass',amount:1,split:8,splitCount:4,spiral:.6,stagger:.07,delay:.35,
      title:'藤引花箭',description:'同路向右至场边，蓄力 1.2 秒，每 4.5 秒发一箭，弹速 6。主箭命中首敌造成 40 草伤、附草 1，随后依次分裂出 4 支细箭飞向天空，沿问号形弧线绕行 0.6 秒后再锁定落点周围 3×3 内敌人（优先分散）。每支 8 草伤、附草 0.5，同轮对同一目标仅首支全伤，后续每支 4 草伤。主副箭均可对空。',tip:'单敌可吃满四支藤箭，共 20 点额外草伤。敌群越密，越容易打出四次全额伤害。'},
    nilou:{name:'妮露',sumeru:true,color:'#53bbff',price:150,hp:1200,cooldown:30,type:'dance',bountiful:{duration:1,damage:20},period:.8,range:1.5,weapon:'melee',damage:8,element:'water',amount:.5,reset:3,
      title:'莲步三拍',description:'自身 3×3 内生成的草原核变为丰穰之核，1 秒后在 1×1 内造成 20 点伤害，雷、草无法触发。每 0.8 秒一步，前两步斩击本路前方 1.5 格内最近的地面敌人，第三步以自身为中心攻击 3×3 内所有地面敌人。每步 8 水伤、附水 0.5，停手 3 秒重置，每路限 1 名。',tip:'将水草反应留在妮露周围 3×3 内，丰穰之核 1 秒后爆炸，雷击不会带走它。'},
    dori:{name:'多莉',sumeru:true,color:'#df8dfb',price:125,hp:300,cooldown:8,type:'mint',tags:['原石'],first:12,period:12,yield:25,
      fortune:{allies:10,enemies:10,allyWeight:.3,enemyWeight:.3,advanceWeight:.4,bonus:[.20,.85],jackpot:[.02,.50]},
      get payouts(){return [this.yield,this.yield*2,this.yield*3]},
      title:'神灯百货',get description(){return '每 '+this.period+' 秒，灯灵随机送来 '+this.payouts[0]+'、'+this.payouts[1]+' 或 '+this.payouts[2]+' 原石。多莉不攻击，每名多莉独立计时。'},
      tip:'放在后排保护神灯。开战前部署，首波到来前能收到两次原石。'},
    candace:{name:'坎蒂丝',sumeru:true,color:'#53bbff',price:100,hp:1200,cooldown:30,type:'spear',period:2.5,range:1,weapon:'melee',damage:12,amount:0,shield:150,burst:40,burstAmount:2,
      title:'守誓决潮',description:'入场自带 150 普通护盾，不自刷。每 2.5 秒刺击本路前方 1 格内最近的地面敌人，造成 12 物理伤害，无附着。生命归零时立即以原格为中心释放一次 3×3 水浪，范围内地面敌人各受 40 水伤、附水 2。',tip:'把她放在预计会失守的位置，倒下时为反击铺水。'},
    wanderer:{name:'流浪者',sumeru:true,color:'#68ebc9',price:200,hp:300,cooldown:8,type:'shot',period:1.2,range:Infinity,weapon:'catalyst',speed:7,windup:0,damage:16,element:'wind',amount:.5,reset:4,
      title:'空居三刃',description:'同路向右至场边，每 1.2 秒出手，风刃速度 7 格／秒。前两击各发单刃，命中首敌即停。第三击双刃齐发，贯穿前两名敌人。每刃 16 风伤、附风 0.5。均可对空。停手 4 秒重置。',tip:'第三击的双刃穿过前排，打到同路第二名敌人。'},
    faruzan:{name:'珐露珊',sumeru:true,color:'#68ebc9',price:125,hp:300,cooldown:30,type:'shot',period:3,range:Infinity,weapon:'bow',speed:6,windup:0,damage:12,element:'wind',amount:.5,limit:2,buff:.1,capacity:3,collapseDelay:1.5,debuff:.15,debuffDuration:6,
      title:'多面风仪',description:'部署即展开风仪。自身周围 3×3 内，最多三名其他未被增幅的常驻风系角色直接风伤提高 10%（不叠加、不重复）。自身每 3 秒向同路前方射 1 箭，弹速 6，命中后在落点生成风四面体，1.5 秒后爆开，对周围 3×3 敌人（含对空）造成 12 风伤、附风 0.5，并施加 6 秒「风弱」：受到的风元素伤害增加 15%。',tip:'在多名风系输出之间布阵提升风伤，并借助风四面体爆开为敌群挂上「风弱」易伤。'},
    dehya:{name:'迪希雅',sumeru:true,color:'#ff7447',price:100,hp:1200,cooldown:30,type:'punch',period:3,range:1.5,weapon:'melee',damage:24,element:'fire',amount:1,limit:2,buff:.1,
      title:'炽砂护域',description:'部署即立领域。以自身为中心的 3×3 内，其他常驻角色生命上限提高基础值的 10%，保持生命比例，不叠加。每 3 秒向同路前方 1.5 格打出炎拳，范围内地面敌人各受 24 火伤、附火 1。拳路中的草原核可被引爆。',tip:'在两名前排之间插剑，让相邻三路多扛一轮。'},
    alhaitham:{name:'艾尔海森',sumeru:true,color:'#9cde59',price:200,hp:750,cooldown:30,type:'mirrors',first:.8,once:true,limit:1,weapon:'melee',antiAir:true,damage:60,element:'grass',amount:1,interval:.2,count:12,
      title:'裁叶镜域',description:'以部署格为中心固定 3×3，含斜角。0.8 秒成域并释放占格，随后镜域独立存在。第 1 斩在成域当刻，此后每 0.2 秒一斩，共 12 斩。每斩对域内地面和飞行敌人（含未入场目标）造成 60 草伤，第 1、4、7、10 斩各附草 1。',tip:'瞄准地面敌群和漂浮怪物重叠的位置，镜域可连续斩击 12 次。'},
    nahida:{name:'纳西妲',sumeru:true,color:'#9cde59',price:150,hp:750,cooldown:50,type:'mark',tags:['终结技'],markDelay:5,shrineDuration:20,shrineBonus:.2,critRate:.2,critDamage:1,first:6,period:6,range:Infinity,limit:1,weapon:'catalyst',damage:10,element:'grass',amount:2,
      title:'所闻遍计',description:'全场限 1 名。登场后展开「摩耶之殿」领域，全场覆盖并维持 20 秒（离场或阵亡时立即结束），提高燃烧、绽放（含丰穰之核）、超绽放、烈绽放反应伤害 20%。每 6 秒攻击每行最前方的已入场敌人，各造成 10 点草伤、附草 2 并留下标记（护盾无法阻止，不引爆）。战斗中牺牲或移除时，对所有敌人（含未入场目标）造成 10 点草伤、附草 2，留下 5 秒草之印（护盾无法阻止），5 秒后印记引爆再造成 10 点草伤、附草 2。被纳西妲标记或带草之印的敌人受到燃烧、绽放（含丰穰之核）、超绽放、烈绽放反应伤害时可暴击，暴击率固定 20%，暴击伤害固定 100%。可对空。',tip:'搭配水、火、雷队伍，在摩耶之殿期间叠加 +20% 反应增伤与标记暴击爆发。'}
  })
  Object.assign(heroes,{
    lyney:{name:'林尼',fontaine:true,color:'#e85a68',price:200,hp:300,cooldown:8,type:'shot',weapon:'bow',first:4.5,period:4.5,windup:1.5,speed:6,range:Infinity,damage:60,element:'fire',amount:.5,selfLoss:.25,
      title:'隐具魔术箭',description:'休息 3 秒后蓄力 1.5 秒射出（周期 4.5 秒），命中同路前方首名敌人造成 60 点基础火伤，附着 0.5 单位火，可对空。每次攻击损失 25% 最大生命（最低降至 50%），实际伤害为：基础伤害 × (1 + 已损生命值百分比)。',tip:'满血射出后先扣至 75%（增伤 25%），再射扣至 50%（增伤 50%），配治疗可将血线拉高反复压榨伤害。'},
    charlotte:{name:'夏洛蒂',fontaine:true,color:'#7be4ff',price:50,hp:300,cooldown:30,type:'snapshot',weapon:'catalyst',first:.6,once:true,limit:1,damage:40,element:'ice',amount:2,heal:200,
      title:'广角确证',description:'一次性角色。部署 0.6 秒后对以自身为中心的 3×3 范围敌人（含对空）造成 40 点冰伤并附着 2 单位冰，同时为范围内所有受伤常驻友军（跳过阿蕾奇诺）回复 200 点生命，随后退场。',tip:'兼顾救场群疗与 3×3 强挂冰，可配合水队瞬间冻结敌群。'},
    sigewinne:{name:'希格雯',fontaine:true,color:'#7bc8ff',price:150,hp:300,cooldown:30,type:'bubble',weapon:'bow',first:1.2,period:6,limit:2,range:Infinity,element:'water',amount:.5,bounces:[5,5,5,20],bounceInterval:.45,heal:20,droplets:2,dropletCap:6,dropletLife:15,
      title:'弹跳激愈水球',description:'每 6 秒发射抛物线水泡泡，在敌人附近 3×3 范围内缓慢弹射 4 次（间隔 0.45 秒），前三次各造成 5 点水伤、末次造成 20 点水伤（可对空），首次与末次附着 0.5 单位水，末次造成 1×1 范围伤害。每次命中治疗本行及上下两行生命最低的受伤友军 20 点生命（跳过阿蕾奇诺）。结束时生成 2 枚源水之滴（场上上限 6 枚）。',tip:'兼顾挂水、群疗与为那维莱特生产源水之滴。'},
    chevreuse:{name:'夏沃蕾',fontaine:true,color:'#d94b54',price:150,hp:300,cooldown:30,type:'shot',weapon:'musket',antiAir:true,first:1.2,period:4.5,windup:0,speed:8,range:Infinity,damage:40,element:'fire',amount:1,limit:2,buff:.3,buffDuration:5,
      title:'超载特巡',description:'使用铳枪攻击，填充 4.5 秒，单体造成 40 点火伤并附着 1 单位火（可对空）。全场任意位置触发超载时，自身 3×3 范围内友方角色的火、雷直接伤害提高 30%，持续 5 秒，同名增益不叠加。',tip:'站在火雷主力附近，由队友触发超载即可维持光环。'},
    navia:{name:'娜维娅',fontaine:true,color:'#f3c14b',price:100,hp:1200,cooldown:30,type:'navia',weapon:'melee',damage:80,element:'geo',amount:1,armorFactor:2,lossStep:300,range:1.5,
      title:'玫瑰礼花',description:'不主动普攻。生命值每减少 300 点以及战斗牺牲时，从后方召唤玫瑰礼花炮击身前 1.5 格区域内所有地面敌人，造成 80 点岩伤并附岩 1，对实体物理护甲造成双倍伤害。',tip:'极低价高血量前排反击盾位，擅长应对棍棒与岩盾丘丘人。'},
    furina:{name:'芙宁娜',fontaine:true,color:'#4e9bff',price:250,hp:300,cooldown:8,type:'salon',weapon:'sword',antiAir:true,first:1.2,interval:4,duration:12,limit:1,element:'water',fanfareCap:100,revelryCost:100,revelryDelay:.6,revelryBuff:.75,revelryHealBuff:.3,revelryDuration:10,singerPeriod:2,singerHeal:20,singerTargets:3,recast:{name:'切换形态'},
      title:'孤心沙龙',description:'以黑芙（荒性）登场，首次召唤需 1.2 秒。有敌人入场时，从尚未在场的成员中随机召唤 1 位，随即开始 4 秒冷却。三位可同时在场，各自持续 12 秒，独立索敌、攻击，可对空。海薇玛夫人每秒 10 水伤（第 1、4、7…击附水 0.5），乌瑟勋爵每 2 秒 20 水伤（第 1、4、7…击附水 1），谢贝蕾妲小姐每 4.5 秒造成 1×1 范围 40 水伤并附水 1。每次攻击扣减芙宁娜 3×3 友方 2% 最大生命（最低至 50%）。冷却结束后可原格再部署支付原价切换为白芙（芒性），撤回孤心沙龙并召唤「众水的歌者」，每 2 秒治疗全场生命最低的 3 名受伤友方 20 点生命（跳过阿蕾奇诺）；再次原格部署切回黑芙。周围 3×3 内友方角色（含自身）生命值每变动 2% 最大生命，均为芙宁娜提供 1 点气氛值（上限 100）。气氛值满 100 后 0.6 秒立即释放万众狂欢：消耗 100 点气氛值，令 3×3 友方（含自身召唤物）直伤提高 75%、受到治疗效果提高 30%，持续 10 秒。',tip:'黑芙召唤孤心沙龙输出压血，原格再部署切换白芙召唤众水的歌者群疗。搭配林尼、希格雯、夏洛蒂、那维莱特等迅速攒满气氛值开启万众狂欢。'},
    arlecchino:{name:'阿蕾奇诺',tags:['终结技'],fontaine:true,color:'#d83244',price:225,hp:750,cooldown:50,attackRefund:1,type:'bondSlash',weapon:'melee',first:1.2,period:2,range:2,damage:40,element:'fire',amount:.5,icd:2,limit:1,startBond:100,bondConsumeRate:.1,bondDmgPerPoint:5,exitBase:200,exitPerBond:10,
      title:'赤月血契',description:'攻击前方 2 格地面敌人，基础 40 点火伤（第 1、3、5…斩附火 0.5）。每次普攻使部署冷却缩短 1 秒。登场自带 100 点生命之契，每次普攻消耗当前契约的 10% 并追加「5 × 消耗点数」伤害。无法接受任何友方治疗，本体每损失 1% 生命增加 1 点生命之契。战斗中移除或牺牲时，时停展开终结技「如月长存」，对自身为中心横半径 2 格、竖半径 2 格的椭圆形区域（可对空）敌人造成「200 + 生命之契点数 × 10」火伤并附火 1。',tip:'压血攒契后撤下或牺牲可打出极高范围火爆。'},
    neuvillette:{name:'那维莱特',fontaine:true,color:'#3898ff',price:300,hp:750,cooldown:50,type:'judge',weapon:'catalyst',antiAir:true,first:0,chargeTime:7,maxDroplets:3,dropletReduce:2,dropletHeal:.2,revelryDropletExtend:1,beamDuration:3.2,beamInterval:.4,beamDamage:30,beamAmount:1,beamHpCost:.08,beamHalfWidth:.45,turnPeriod:.3,rowRange:2,colRange:2.5,rest:1.5,limit:1,element:'water',
      recast:{name:'潮水啊，我已归来！',damage:200,amount:1,droplets:6,eyesAt:.22,surgeAt:.45,duration:1.3},
      title:'衡平推裁',description:'全场限 1 名。在场时再次部署，改为原地释放「潮水啊，我已归来！」。对周围 3×3 内所有非水免疫敌人造成 200 点水伤、附水 1，再在身前召唤 6 枚源水之滴。以自身为中心的 5×5 范围内有非水免疫敌人时开始蓄力 7 秒，期间自动吸收场上最多 3 枚源水之滴，每枚缩短 2 秒蓄力并回复自身 20% 最大生命。蓄力完成发射持续 3.2 秒的高压水柱：锁定 5×5 范围内生命最低的非水免疫敌人并连线喷涌（不会攻击水免疫敌人），攻击连线上的非水免疫地面与飞行敌人，每 0.4 秒造成 30 点水伤并附水 1；目标击杀或离开范围后，水柱以 0.3 秒/一圈的角速度平滑转向 5×5 内另一名最低血敌人。处于芙宁娜「万众狂欢」状态下，高压水柱期间可持续吸收场上源水之滴，每吸收 1 滴延长 1 秒喷射时长并回复生命。每段攻击扣减自身 8% 最大生命（最低至 50%），喷涌后休整 1.5 秒。',tip:'衡平推裁覆盖 5×5 且跳过水免疫敌人。万众狂欢期间高压水柱可持续吸收源水之滴，每滴延长 1 秒喷射时长。'}
  })
  const natlanHeroes={
    kinich:{name:'基尼奇',price:200,hp:300,cooldown:8,color:'#9ce844',element:'grass',weapon:'claymore',first:4.5,period:4.5,damage:40,amount:1,breaths:4,radius:1.5,
      title:'数码龙息',description:'登场 4.5 秒后召唤阿乔，立即向本路前方首敌吐息。以命中点为中心，半径 1.5 格内所有地面敌人各受 40 草伤，附草 1。每 4.5 秒吐息一次，无目标时等待。第 4 次后退场，再过 4.5 秒重新召唤。'},
    kachina:{name:'卡齐娜',price:100,hp:1200,cooldown:8,color:'#ffbf38',element:'geo',weapon:'polearm',first:4.5,period:4.5,damage:20,amount:.5,icd:3,armorFactor:2,range:.5,
      title:'冲天转转',description:'乘上冲天转转，每 4.5 秒震击所在格（同路前后各 0.5 格），对全部地面敌人造成 20 岩伤，对普通物理护甲伤害翻倍。第 1、4、7… 次震击附岩 0.5。'},
    mualani:{name:'玛拉妮',price:100,hp:750,cooldown:30,color:'#37cbff',element:'water',weapon:'catalyst',first:0,damage:1200,extraTarget:.5,amount:0,speed:3.2,width:1.5,once:true,
      title:'鲨鲨冲浪板',description:'开战后沿本路向前冲浪，撞到首敌时，攻击碰撞点前后各 0.75 格内的同路敌人。基础水伤 1200，每多命中一人增加 600 总伤害，再均分给所有命中目标，不附水。撞击或驶出战场后退场，建议等敌人靠近再部署。'},
    xilonen:{name:'希诺宁',price:125,hp:300,cooldown:8,color:'#ffd256',element:'geo',weapon:'sword',first:15,period:15,tags:['原石'],production:50,buff:.3,buffDuration:12,heal:50,healGap:1,range:3,
      title:'节拍混音',description:'每 15 秒等概率随机播放一段。① 生产 50 原石。② 本路前方三格友方直伤 +30%，持续 12 秒，同类增益只刷新时间。③ 对本路当前生命值最低的受伤友方治疗 50 点，1 秒后再治疗该角色 50 点。若前方三格无角色且本路角色生命值均满，则必定生产 50 原石。'},
    mavuika:{name:'玛薇卡',price:350,hp:750,cooldown:50,color:'#ff652b',element:'fire',weapon:'claymore',first:2,period:2,damage:20,amount:.5,limit:1,tags:['终结技'],rear:4,range:2,bikeDamage:30,bikeAmount:.5,radius:1,turn:1,drive:6,contact:.52,exitDamage:900,exitAmount:2,impactDelay:1.8,upgrade:.25,maxUpgrades:2,
      title:'恭听太阳的轰鸣',tip:'左四列天火 20，其余列骑车碰撞 30。原格强化每次 +25%，最多两次。离场重砸原格周围横纵半径各 2 格的椭圆区域，900 火伤，可对空。',description:'限 1 名。左四列焚曜之环每 2 秒打击本路及相邻两路首敌，20 火伤。其余列驰轮车追击这三路前方 2 格内的敌人，半径 1 格，每秒 1 圈，碰撞 30 火伤。两者每击附火 0.5。原格再部署增伤 25%，最多两次。移除或牺牲时骑车持剑后撤一格，冲天砸回本格。横半径 2 格、竖半径 2 格的椭圆形区域，900 火伤，附火 2，可对空。'},
    ororon:{name:'欧洛伦',price:150,hp:300,cooldown:8,color:'#907bff',element:'electro',weapon:'bow',first:2,period:2,damage:10,amount:.5,bounces:4,bounceGap:.16,
      title:'雷电球',description:'每 2 秒向本路前方首敌释放雷电球，命中后在当前落点的 3×3 内向其他敌人弹射，最多再弹 4 次。优先未命中的近敌，每击造成 10 雷伤，附雷 0.5。'},
    citlali:{name:'茜特菈莉',price:250,hp:300,cooldown:30,color:'#a8eaff',element:'ice',weapon:'catalyst',first:15,period:15,limit:2,wardHp:300,pulse:1,pulseDamage:5,amount:1,reach:2,
      title:'白曜护盾',description:'最多 2 名。每 15 秒为本路和相邻两路最前方友方各施加 300 点白曜护盾。每路最多一面，转移时替换旧盾。普通盾和玉璋盾优先承伤。白曜盾存在时，每秒对持盾者本格及同路前后各两格的敌人造成 5 冰伤，附冰 1。'},
    iansan:{name:'伊安珊',price:100,hp:750,cooldown:30,color:'#c083ff',element:'electro',weapon:'polearm',first:0,once:true,buff:.5,buffDuration:12,
      title:'斗志激发',description:'登场立即激励自身及周围 3×3 内的友方，直伤 +50%，持续 12 秒，随后自己退场。备战部署在开战时触发。'},
    chasca:{name:'恰斯卡',price:200,hp:300,cooldown:8,color:'#47dec3',element:'wind',weapon:'bow',first:4.5,period:4.5,windup:4.5,damage:10,amount:1,shots:6,infused:4,shotGap:.12,perAlly:5,
      title:'追影六连射',description:'本路前方有敌时蓄力 4.5 秒，向首敌连射 6 发。前四发各自随机抽取周围 3×3 中一名火、水、雷、冰友方的元素，每发伤害为符合条件人数 ×5，至少 10。无人可染色时及末两发为 10 风伤。仅第 1、3、5 发附对应元素 1。'},
    skirk:{name:'丝柯克',natlan:false,region:'other',price:300,hp:750,cooldown:50,color:'#9da9ff',element:'ice',weapon:'melee',first:.8,period:.8,range:2,damage:16,amount:.5,limit:1,tags:['终结技'],
      riftCap:3,absorbPeriod:12,riftBonus:.25,buffDuration:12,riftSlashDamage:40,riftSlashGap:.14,exitDamage:150,hits:5,impactDelay:1.08,hitGap:.18,
      title:'群星寂灭',description:'限 1 名。每 0.8 秒横斩本路前方 2 格地面敌人，16 冰伤，附冰 0.5。触发冻结、超导或自身冰被扩散时生成虚境裂隙，最多 3 枚。每 12 秒吸收全部裂隙，每枚 +25% 冰伤（持续 12 秒），并按裂隙数连斩等次裂隙斩击，每次对本路及上下相邻路前方 2 格地面敌人造成 40 冰伤。移除或牺牲时立刻吸收，退后一格再前冲释放「群星寂灭」，对后 1 前 2 三路连斩 5 段 × 150 冰伤，可对空。',tip:'每 0.8 秒 16 冰伤；每 12 秒吸裂隙增伤并按裂隙数连斩三路前 2 格（每次 40 冰伤）。离场后撤前冲释放 4×3 五段 150 冰伤。'}
  }
  for(const [id,h] of Object.entries(natlanHeroes))heroes[id]={type:id,natlan:true,natlanKit:true,range:Infinity,...h}
  const trialHeroes={
    bennett:{name:'班尼特',skillName:'班尼特的肯定',type:'approval',region:'mond',role:'点赞增伤',price:150,hp:750,cooldown:30,
      first:20,period:20,element:'fire',color:'#ff8245',buff:.2,buffDuration:12,pulse:4,restore:50,
      description:'班尼特的肯定 · 不攻击。每 20 秒为同路前后各一格的角色增加 20% 直伤，持续 12 秒。自身及这两格的角色在第 4、8、12 秒各回复 50 生命。同类效果刷新，不叠加。'},
    escoffier:{type:'iceShard',weapon:'melee',windup:.35,name:'爱可菲',skillName:'霜糖碎冰',region:'fontaine',role:'冰晶溅射',ranged:true,price:175,hp:300,cooldown:8,range:Infinity,
      period:3,damage:40,element:'ice',amount:.5,color:'#72dfff',radius:.85,splashDamage:20,
      description:'霜糖碎冰 · 每 3 秒对同路前方最近的已入场地面敌人造成 40 冰伤，同路距其不超过 0.85 格的其他已入场地面敌人受到 20 冰伤。每个目标附冰 0.5。'},
    kazuha:{name:'枫原万叶',skillName:'千早振',type:'mapleDive',region:'inazuma',role:'风眼聚怪',price:125,hp:650,cooldown:30,
      once:true,first:.7,flight:.65,weapon:'melee',antiAir:true,damage:40,element:'wind',amount:2,color:'#55e2bd',
      description:'千早振 · 一次性。0.7 秒后跃起，脚下 3×3 风眼造成 40 风伤、附风 2，吸引无实体护甲且无元素盾的敌人。0.65 秒后下落再造成 40 伤害，取最近敌人可扩散的火、水、雷、冰附着染色，未染色为风，均不附着。两段均可对空，有盾也会被命中。'}
  }
  Object.assign(heroes,trialHeroes)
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
  guardians.cyno={name:'赛诺',sumeru:true,color:'#bf86f9',cooldown:6,uses:2,range:3,damage:160,element:'electro',amount:1,count:3,first:.1,interval:.2,
      title:'冥裁雷爪',description:'敌人抵达守护线 x＝0 时，本路立即消耗一次。收杖伏身，在触发后 0.10、0.30、0.50 秒各挥一爪。每爪对本路 x＝−1 至 3 的所有合法敌人造成 160 雷伤，可对空。仅首爪附雷 1，其余附雷 0。',tip:'用两次短距离拦截，守住先后抵达的两批漏怪。'}
  guardians.clorinde={name:'克洛琳德',fontaine:true,color:'#7f6bff',cooldown:30,uses:Infinity,range:3,shots:3,shotInterval:.3,shotDamage:80,shotAmount:.5,pierceDamage:240,pierceAmount:1,dashDuration:.18,turnDelay:.3,element:'electro',weapon:'gunblade',
      title:'狩夜契铳',description:'无限次守护（每路独立冷却 30 秒）。敌人抵达守护线 x＝0 时，立即对本路最靠左敌人连射 3 次雷枪（间隔 0.3 秒，每次 80 点单体雷伤，首枪附雷 0.5），随后化作闪电贯穿前方 3 格所有地面与飞行敌人（240 点雷伤、附雷 1）并突进至 3 格处；转身再连射 3 次雷枪（每次 80，首枪附雷 0.5），再次化作闪电贯穿 3 格（240 点雷伤、附雷 1）返回原位。',tip:'去程与返程两轮「3 枪＋闪电贯穿」，总计 960 点爆发与两次贯穿清场。'}
  // Guard attacks can reach flyers without changing weapon-specific counters.
  for(const guard of Object.values(guardians))guard.antiAir=true
  for(const id of ['ember','ganyu','venti','yoimiya','sara'])(heroes[id]||guardians[id]).weapon='bow'
  for(const id of ['lisa','klee','xianyun','yae','kokomi'])heroes[id].weapon='catalyst'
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
    hammer:{...body,name:'愚人众雷锤',sprite:'hammer',ward:{element:'electro',amount:4,after:1}},
    cryoGunner:{...body,name:'愚人众冰胖',sprite:'cryoGunner',pace:.5,hp:body.hp*3,critical:1,
      ward:{element:'ice',amount:4,after:1}}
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
      threshold:40,marks:3,strike:100,stun:2,skill:'雷刃格挡',description:'走满 1 格后亮起紫刃，格挡 4 秒。每挡下一次不足 40 点的直接攻击，存 1 枚雷印，最多 3 枚。结束时对同路最前排造成每枚 100 点伤害，冷却 8 秒。',counter:'一次基础伤害达到 40 点的直接命中就会破势，照常结算该击，清空雷印并使他硬直 2 秒。被格挡的弱击也不会附着元素。',tip:'宵宫的 10 点箭会被挡，但连续第 4 箭触发的 40 点烟花或甘雨绽放的 50 点冰伤能直接打破格挡。雷印结算时本路没有角色则消散。'},
    'scout-machine':{island:true,sprite:'scout-machine',name:'遗迹机兵·侦察者',family:'遗迹机兵',debut:'3-7',hp:320,armor:120,critical:1,dps:60,secondsPerCell:[5.5,5.5],cast:2,cd:8,delay:2,
      links:2,duration:6,stun:2,protection:.5,skill:'协同护场',description:'入场 2 秒后展开伞盖，扫描 2 秒。成功后用光线连接周围 1 格内最多 2 名其他地面敌人，使其减伤 50%，持续 6 秒。冷却 8 秒。',counter:'带雷附着量的攻击命中侦察者，会打断扫描或立即切断全部连线，使其瘫痪 2 秒。侦察者贴地悬行，近战也能命中。',tip:'优先连接最靠左的敌人，包含斜角，不连接另一台侦察者。目标离开范围或本机倒下即断线，减伤不叠加。丽莎的传导不附雷，须让主击命中。'},
    'destroyer':{island:true,sprite:'destroyer',name:'遗迹机兵·歼击者',family:'遗迹机兵',debut:'3-7',hp:420,armor:100,critical:1,dps:0,secondsPerCell:[6,6],cast:3,cd:7,steps:1,
      strike:180,threshold:100,stun:3,skill:'贯穿射线',description:'走满 1 格或被拦下便扎根。同路前方有角色时展开三瓣炮口，蓄力 3 秒，向左发射贯穿整路的射线，每名角色受 180 点伤害。冷却 7 秒。',counter:'射线遇到第一面护盾时，对持盾者正常结算后停止，即使该次击破护盾也不再穿透。蓄力时核心受到的弓箭直伤翻倍，累计 100 点即打断并瘫痪 3 秒。',tip:'甘雨霜华箭命中与绽放合计对核心造成 140 点，可一次打断。护盾不足 180 点时余伤由持盾者承受。没有目标时原地待机，扎根期间不能被牵引。'},
    'defender':{island:true,sprite:'defender',name:'遗迹机兵·防卫者',family:'遗迹机兵',debut:'3-6',hp:480,armor:480,critical:1,dps:80,secondsPerCell:[7,7],
      cap:20,melee:2,stun:3,skill:'合拢盾扇',description:'入场时合拢双盾。实体护甲尚在时，弓箭和法器每段直接伤害最多削去 20 点护甲。近战武器的贴身斩击、横扫和冲刺对护甲造成双倍伤害。',counter:'击破护甲后盾扇脱落，露出核心并瘫痪 3 秒。钟离的天星可同时击破双盾、伤及本体并石化。',tip:'一斗强化横扫先削 120 点甲，再额外削 60 点。胡桃每枪削 80 点。近战加成只作用于护甲，溢出回到原倍率。行秋的飞剑按普通伤害结算。'},
    'pyro':{island:true,sprite:'pyro',name:'火飘浮灵',family:'飘浮灵',debut:'3-3',hp:100,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'fire',cast:2.5,cd:0,
      strike:220,skill:'余火俯冲',description:'首次降至半血且仍存活时，眼核变红，悬停 2.5 秒后向同路最近的角色投下火球，造成 220 点伤害，随后继续飞行。',counter:'蓄力时受到带冰附着量的命中，火球立即熄灭。直接击败也可阻止投弹。每只最多投弹一次。',tip:'甘雨首箭造成 20 点直伤并绽放 50 点范围冰伤，可在绽放瞬间熄灭或压入半血。直接击败不会留下火球。'},
    'hydro':{island:true,sprite:'hydro',name:'水飘浮灵',family:'飘浮灵',debut:'3-3',hp:120,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'water',cast:2,cd:8,delay:5,
      heal:100,skill:'回潮水珠',description:'入场 5 秒后，寻找周围 1 格内损失生命最多的另一名敌人，悬停凝聚水珠 2 秒，为其恢复 100 点生命。冷却 8 秒。',counter:'水珠形成期间受到带冰附着量的命中，水珠立即冻结碎裂，取消本次治疗。它不会治疗自己，也不能恢复护甲。',tip:'没有受伤目标时继续前进，保留治疗机会。目标倒下或离开范围时水珠消散。被地面敌人挡住时，可用甘雨命中点前后 0.5 格的绽放触及它。'},
    'electro':{island:true,sprite:'electro',name:'雷飘浮灵',family:'飘浮灵',debut:'3-5',hp:120,armor:0,critical:1,dps:0,secondsPerCell:[4,4],air:'electro',cast:2,cd:7,delay:5,
      strike:100,jump:80,skill:'连锁放电',description:'入场 5 秒后锁定同路最近的角色，牵出紫线预警 2 秒，造成 100 点伤害，再向相邻一格内另一名角色跳电 80 点。冷却 7 秒。',counter:'紫线亮起时受到风元素直击会断线。相邻格包含斜角，角色之间留出一个空格，电弧就无法传递。',tip:'每次只跳一次，优先选择最近者。紫线锁定的角色被移除，放电取消。八重神子可以对空，但雷伤会减半，宜配火弓或风系。'},
    'cryo':{island:true,sprite:'cryo',name:'冰飘浮灵',family:'飘浮灵',debut:'3-4',hp:140,armor:0,critical:1,dps:0,secondsPerCell:[5,5],air:'ice',cast:2.5,cd:8,delay:4,
      seal:3,skill:'霜环封弓',description:'入场 4 秒后锁定同路最靠左的攻击角色，冰晶闪烁 2.5 秒后使其停攻 3 秒。冷却 8 秒。生产、护盾和治疗不受影响。',counter:'预警期间受到附火命中可打碎霜环。若封弓已生效，击败冰灵也能立即解除。',tip:'无可用目标时保留技能。封弓不会清除已蓄的鹤形机关，也不会回收飞行中的箭。若同一角色受到多次封弓，取最晚结束时间。'},
    'anemo':{island:true,sprite:'anemo',name:'风飘浮灵',family:'飘浮灵',debut:'3-4',hp:100,armor:0,critical:1,dps:0,secondsPerCell:[3.5,3.5],air:'wind',cast:2,cd:0,steps:2,
      reach:2,boost:1.5,duration:4,skill:'顺风急行',description:'每主动飞行 2 格，双翼张开并悬停 2 秒。随后让同路身后 2 格内的地面敌人加速 50%，持续 4 秒。加速只刷新时间。',counter:'展翼时受到弓箭直接命中，气流立即消散，本次加速取消。单次攻击无需达到伤害门槛。',tip:'身后指靠近右边界的一侧。被温迪拖动的距离不计入行程。若加速已经发出，击败风灵不会提前清除这次加速。'},
    'geo':{island:true,sprite:'geo',name:'岩飘浮灵',family:'飘浮灵',debut:'3-6',hp:110,armor:120,critical:1,dps:0,secondsPerCell:[5.5,5.5],air:'geo',
      plate:20,reflect:15,stun:2,skill:'六瓣岩壳',description:'外壳分 6 瓣，每瓣 20 点。天星可直接击碎全部岩瓣并伤及本体，其他对空直击每次震碎 1 瓣。破壳前不受元素附着和牵引。每破一瓣向同路最近角色反射 15 点碎石伤害。',counter:'每一段攻击都能震碎一瓣，多段攻击比单次爆发更快。外壳不向本体溢出伤害，最后一瓣脱落后停飞 2 秒。',tip:'岩壳上的直接命中也能累积宵宫的连射计数。烟花追加伤害同样破壳。温迪的 5 段风伤可拆 5 瓣。可莉爆炸只能破一瓣，钟离的天星可直接击碎全部岩瓣，一斗无法对空。'},
    'dendro':{island:true,sprite:'dendro',name:'草飘浮灵',family:'飘浮灵',debut:'3-5',hp:130,armor:0,critical:1,dps:0,secondsPerCell:[4.5,4.5],air:'grass',cast:2,cd:0,delay:5,
      duration:8,drain:25,skill:'寄生花苞',description:'入场 5 秒后向同路最近的产石角色落下花苞，预警 2 秒后寄生 8 秒。期间下一次产石减少 25 ，花苞随即消失。每只限 1 次。',counter:'预警期或寄生期间，带火附着量的直接命中可烧掉花苞。击败草灵同样可以解救生产者。草灵不会持续给其他怪物挂草。',tip:'无产石角色则继续飞行，直到出现目标。每次产出最多被扣 25，双倍产出仍能获得 25。多个花苞只刷新时间，不会叠扣。'}
  })
  const sumeruEnemies={
    sporeLeaf:{name:'浮游草蕈兽',family:'蕈兽',debut:'4-1',hp:150,armor:0,dps:0,secondsPerCell:[5,5],air:true,
      cast:2,cd:8,uses:2,reach:3,power:60,stop:'hits',threshold:2,steps:1,
      skill:'垂露孢子',sign:'落种',description:'给前方 3 格内首人所在格落一枚草孢，1×1 造成 60 点伤害。走满 1 格后锁格，蓄力 2 秒。冷却 8 秒，最多 2 次。无甲。投孢后继续漂浮。',counter:'打断 · 累计 2 段直击。 用同路弓手打帽尖，尽量让它与旁路敌人处在同一列。'},
    stretchGale:{name:'伸缩风蕈兽',family:'蕈兽',debut:'4-1',hp:270,armor:0,dps:65,secondsPerCell:[5,5],
      cast:1.8,cd:0,uses:1,reach:1.5,power:75,stop:'single',threshold:40,steps:1.5,
      skill:'伞面弹跃',sign:'弹跃',description:'压低伞帽后向左跃进最多 1.5 格，遇到拦截位即停，对拦截者造成 75 点伤害。主动走满 1.5 格即蓄力 1.8 秒，无需目标，仅 1 次。起跳瞬间重查路径，定身中原地落下。无甲。跃进不穿人，不计主动步数。',counter:'打断 · 单次直伤至少 40。 把盾位放在伞帽落地前，或对准缩身时机打出重击。'},
    stretchFlare:{name:'伸缩火蕈兽',family:'蕈兽',debut:'4-2',hp:310,armor:0,dps:75,secondsPerCell:[5.5,5.5],
      cast:2.4,cd:8,uses:2,reach:1.5,power:130,stop:'water',threshold:1,
      skill:'熔帽拍击',sign:'热帽',description:'前方 1.5 格内出现角色时，把帽沿朝前砸下。范围内每人受 130 点火伤，触碰区内草原核。首次进入射程即蓄力 2.4 秒，按释放时位置向前扫 1.5 格。冷却 8 秒，最多 2 次。无甲。冷却时两侧红角熄灭。',counter:'打断 · 累计施水 1 单位。 在帽沿发白前连续挂水，也可让前排与后排相隔两格。'},
    sporeTide:{name:'浮游水蕈兽',family:'蕈兽',debut:'4-2',hp:165,armor:0,dps:0,secondsPerCell:[5.5,5.5],air:true,
      cast:2,cd:9,uses:2,reach:0,power:80,stop:'single',threshold:40,delay:4,
      skill:'悬泉泡',sign:'回春',description:'为周围 3×3 中另一只生命比例最低的受伤怪物恢复至多 80 点生命，不补甲。入场 4 秒后锁人，蓄力 2 秒。冷却 9 秒，最多 2 次。目标离开范围、倒下或回满时不转移。无甲。没有受伤同伴时只前进，不能自疗。',counter:'打断 · 单次直伤至少 40。 优先射掉随队的蓝帽，避免刚打出的伤害被补回。'},
    stretchStone:{name:'伸缩岩蕈兽',family:'蕈兽',debut:'4-3',hp:320,armor:180,dps:70,secondsPerCell:[6,6],
      cast:2.5,cd:0,uses:1,reach:0.63,power:90,stop:'armor',threshold:1,
      skill:'岩盖封路',sign:'固壳',description:'带甲首次接触时扎根，试图修补 90 点岩壳，最多恢复至 180。首次接触蓄力 2.5 秒，仅 1 次。读条时即使失去拦截者仍会完成修补。岩壳归零后帽顶裂开，固定改为 4.5 秒／格，不再修补。',counter:'打断 · 破壳即取消。钟离可在天星命中时直接破壳。 等棕帽停步再集中破壳，留出对付加速本体的距离。'},
    stretchVolt:{name:'伸缩雷蕈兽',family:'蕈兽',debut:'4-3',hp:300,armor:0,dps:70,secondsPerCell:[5,5],
      cast:2.2,cd:9,uses:2,reach:2.5,power:90,stop:'hits',threshold:3,
      skill:'引雷菌丝',sign:'引雷',description:'锁定前方 2.5 格内首人所在格，落雷对 1×1 造成 90 雷伤，触发其中的普通草原核。首次进入射程蓄力 2.2 秒。冷却 9 秒，最多 2 次。落点无人也会劈雷。无甲。尾灯由金转暗表示放电完毕。',counter:'打断 · 累计 3 段直击。 让落点远离积核格，或在落雷前先由己方触核。'},
    sporeGale:{name:'浮游风蕈兽',family:'蕈兽',debut:'4-4',hp:155,armor:0,dps:0,secondsPerCell:[4.5,4.5],air:true,
      cast:2,cd:10,uses:2,reach:0,power:0,stop:'hits',threshold:2,delay:5,boost:1.3,duration:4,
      skill:'顺风孢粉',sign:'顺风',description:'令自身 3×3 内另两只最靠左的怪物移速提高 30%，持续 4 秒。不增加攻击或施法速度。入场 5 秒后有同伴才蓄力 2 秒。释放时重选，最多 2 个目标。冷却 10 秒，最多 2 次。无甲。同类加速只刷新时长，多种加速取最高倍率。',counter:'打断 · 累计 2 段直击。 先打薄荷色卷帽，尤其留意它与快走的破壳岩帽同路时。'},
    galeHuntress:{name:'镀金旅团·灵风猎手',family:'镀金旅团',debut:'4-4',hp:430,armor:60,dps:60,secondsPerCell:[5,5],
      cast:2.5,cd:8,uses:3,reach:4,power:145,stop:'hits',threshold:3,steps:1,
      skill:'隼目穿杨',sign:'鹰眼',description:'风隼标记前方 4 格内第二名角色。若仅一人则锁首人，箭矢越过拦截者，对标记者造成 145 点伤害。走满 1 格后锁人，拉弓 2.5 秒，松弦当刻判定。冷却 8 秒，最多 3 次。失甲后风隼仍会回来，金弓护片脱落。',counter:'打断 · 累计 3 段直击，或蓄力中破甲。 第二位留给耐打的角色，让主力站在第三位或射程外。'},
    scorchNarrator:{name:'镀金旅团·炽沙叙事人',family:'镀金旅团',debut:'4-5',hp:480,armor:80,dps:65,secondsPerCell:[5.5,5.5],
      cast:3,cd:10,uses:2,reach:3,power:100,stop:'water',threshold:1,steps:1,tick:35,
      skill:'蝎尾焚沙',sign:'焚沙',description:'火蝎在前方 3 格内首人脚下画印，1×1 立即炸出 100 火伤并触核，随后每秒再灼烧 35 点，共 3 次。走满 1 格后锁格，吟唱 3 秒。冷却 10 秒，最多 2 次。火场留在原格，重叠只刷新时长，余焰不触核。破甲后肩饰脱落。已经点燃的火场不随施术者倒下消失。',counter:'打断 · 累计施水 1 单位，或蓄力中破甲。 圈内别急着补人。用水母在后排远程打断，或靠近后用水环压制。'},
    leafDancer:{name:'镀金旅团·叶轮舞者',family:'镀金旅团',debut:'4-5',hp:460,armor:90,dps:65,secondsPerCell:[5,5],
      cast:2.6,cd:9,uses:2,reach:2,power:110,stop:'hits',threshold:4,echo:55,delayEcho:.6,
      skill:'灵蛇回轮',sign:'回轮',description:'前方 2 格内有角色时，以自身为中心挥扫 3×3 外圈。中心 1×1 安全，外圈每名角色受 110 点，0.6 秒后回轮再受 55 点。首次进入射程蓄力 2.6 秒，起手锁区。回轮前停步停攻，重查外圈。冷却从首击起算 9 秒，最多 2 次。失甲后金环缺角，回轮范围不缩小。',counter:'打断 · 首击前累计 4 段直击或破甲。首击后击杀可阻止回轮。 错开相邻路的站位，避开环边。用高速多段攻击截断首击。'},
    stoneEnchanter:{name:'镀金旅团·魔岩役使',family:'镀金旅团',debut:'4-6',hp:620,armor:150,dps:95,secondsPerCell:[6,6],
      cast:3,cd:9,uses:2,reach:1,power:190,stop:'damage',threshold:120,strip:300,
      skill:'岩蜥崩拳',sign:'崩拳',description:'锁定前方 1 格内首人。先扣最多 300 点护盾，再打 190 点伤害。拆盾部分按护盾顺序逐层扣除，不溢出到生命。首次近身蓄力 3 秒，释放时原目标仍在 1 格内才命中。冷却 9 秒，最多 2 次。金臂外板落下，岩蜥沉入沙地。契灵恢复后仍可打拳。',counter:'打断 · 累计直伤 120 点或破甲。 把厚盾留作缓冲，利用 3 秒蓄力集中攻击金臂。'},
    boneSerpent:{name:'圣骸飞蛇',family:'圣骸兽',debut:'4-6',hp:330,armor:100,dps:0,secondsPerCell:[5.5,5.5],air:true,
      cast:2.5,cd:0,uses:1,reach:2,power:90,stop:'hits',threshold:3,steps:1.5,weakDamage:60,
      skill:'蜿风掠行',sign:'掠行',description:'盘身后向左掠过最多 2 格，路径上每名角色受 90 点伤害，每人只计一次。走满 1.5 格后蓄力 2.5 秒，无需目标，仅 1 次。定身中无法掠行。终点最远到 x＝0，照常触发守护。破甲后仍飞行，掠行距离缩至 1 格，伤害降为 60。',counter:'打断 · 累计 3 段对空直击或破甲。 在边路单独留一名对空输出。优先在它盘身时破甲，消耗唯一突进。'},
    boneVulture:{name:'圣骸赤鹫',family:'圣骸兽',debut:'4-7',hp:390,armor:120,dps:0,secondsPerCell:[6,6],air:true,
      cast:3,cd:10,uses:2,reach:3,power:150,stop:'water',threshold:1,delay:5,
      skill:'灼羽俯冲',sign:'俯冲',description:'锁定前方 3 格内首人所在列。俯冲扫过该列本路与上下邻路共 3 格，各受 150 火伤并触核，随后回到原位。入场 5 秒后锁格，蓄力 3 秒。冷却 10 秒，最多 2 次。俯冲全过程仍算飞行，位置不变。失甲后翼尖暗淡，俯冲只打本路 1 格，保留触核。',counter:'打断 · 累计施水 1 单位或破甲。 把三路前排摆成阶梯，给水母留出覆盖赤鹫的位置。'},
    boneScorpion:{name:'圣骸毒蝎',family:'圣骸兽',debut:'4-7',hp:750,armor:190,dps:95,secondsPerCell:[6,6],
      cast:3,cd:10,uses:2,reach:2,power:150,stop:'hits',threshold:5,tick:20,
      skill:'毒棘落雷',sign:'尾刺',description:'以前方 2 格内首人为中心锁定 1×1，刺下造成 150 雷伤，只能触发普通草原核。被刺者随后每秒受 20 点毒伤，持续 3 秒。首次进入射程蓄力 3 秒。冷却 10 秒，最多 2 次。毒伤只跟随当次被刺者，重复中毒刷新，不触核。尾晶碎裂，后续尾刺失去毒伤，仍可触发普通草原核。',counter:'打断 · 累计 5 段直击或破甲。 核堆在前排时先消耗它们。留一张多段爆发牌，在紫尾立起时用。'},
    boneCroc:{name:'圣骸角鳄',family:'圣骸兽',debut:'4-8',hp:860,armor:250,dps:110,secondsPerCell:[6.5,6.5],
      cast:3.2,cd:10,uses:2,reach:1,power:260,stop:'damage',threshold:150,weakDamage:180,wave:100,
      skill:'裂潮重咬',sign:'重咬',description:'前方 1 格内有角色时咬住首人，造成 260 点伤害。水浪继续打向其身后一格，对该格造成 100 点。首次近身蓄力 3.2 秒。释放时重选首人，若无人则整招落空。冷却 10 秒，最多 2 次。下颌骨板脱落，不再发出水浪，咬击降为 180。',counter:'打断 · 累计直伤 150 点或破甲。 盾后空一格。骨甲将尽时留住镜域，等核心亮起再打满 12 斩。'},
    boneFang:{name:'圣骸牙兽',family:'圣骸兽',debut:'4-9',hp:820,armor:200,dps:105,secondsPerCell:[5,5],
      cast:2.8,cd:11,uses:2,reach:2,power:220,stop:'catalyze',threshold:1.5,steps:1,weakDamage:150,boost:1.4,duration:3,
      skill:'棘尾扑杀',sign:'伏猎',description:'压身后向左扑进最多 2 格。撞上首个拦截者即停，造成 220 点伤害。没有撞人时，落地后移速提高 40%，持续 3 秒。走满 1 格后蓄力 2.8 秒，无需目标。冷却 11 秒，最多 2 次。定身中扑杀落空且不加速。最多扑至守护线。尾钩折断，扑距缩短为 1 格，撞击降为 150，扑空不再提速。',counter:'打断 · 累计施雷或施草合计 1.5 单位，或破甲。 看到爪印再在路径上补盾。满蓄花箭回射或全屏赋种都能截停。'}
  }
  for(const [sprite,unit] of Object.entries(sumeruEnemies))enemies[sprite]={sumeru:true,sprite,critical:1,...unit}
  const fontaineEnemies={
    bubbleFoal:{name:'泡泡海马',family:'原海异种',hp:259,armor:0,dps:46,secondsPerCell:[4.6,4.6],
      skill:'浮沫弹',sign:'吐泡',cast:1.3,cd:8,reach:3,power:65,uses:2,
      description:'锁定同路前方 3 格内首人的格子，泡弹命中造成 65 点伤害。'},
    shellCrab:{name:'重甲蟹',family:'原海异种',hp:371,armor:220,dps:75,secondsPerCell:[6,6],pace:1,rage:1.6,
      skill:'弃壳疾走',description:'护甲耗尽后永久提高 60% 移速，只触发一次。'},
    ballOctopus:{name:'球球章鱼',family:'原海异种',hp:364,armor:0,dps:58,secondsPerCell:[4.8,4.8],
      skill:'双腕抽击',sign:'连腕',cast:1.4,cd:6,reach:1.6,power:55,uses:3,hits:2,interval:.4,
      description:'锁定同路前方 1.6 格内首人格，间隔 0.4 秒抽击两次，每次 55 点伤害。'},
    bubbleStallion:{name:'泡泡雄海马',family:'原海异种',hp:378,armor:0,dps:60,secondsPerCell:[5.4,5.4],
      skill:'海霆串珠',sign:'放电',cast:2.1,cd:9,reach:3,power:95,uses:2,spread:1,
      description:'锁定同路前方 3 格内首人所在列，对该格及上下相邻格各造成 95 点伤害。'},
    galeRogue:{name:'丘丘风行游侠',family:'丘丘游侠',hp:525,armor:0,dps:86,secondsPerCell:[4.5,4.5],
      skill:'逐风跃斩',sign:'跃斩',cast:1.6,cd:9,reach:2,power:145,uses:2,steps:1,
      description:'走满 1 格后向前跃进至多 2 格，遇首人停下并造成 145 点伤害。定身中跃斩落空。'},
    tideRogue:{name:'丘丘水行游侠',family:'丘丘游侠',hp:595,armor:0,dps:85,secondsPerCell:[5.2,5.2],
      skill:'回潮镰',sign:'回潮',cast:1.8,cd:8,reach:2,power:125,uses:3,
      description:'挥镰横扫释放时同路前方 2 格内的所有角色，每人受到 125 点伤害。'},
    taintedSpout:{name:'浊水喷吐幻灵',family:'浊水幻灵',selfAura:'water',hp:476,armor:0,dps:75,secondsPerCell:[5.6,5.6],
      skill:'浊雨坠落',sign:'浊雨',cast:2.4,cd:8,reach:5,power:130,uses:3,
      description:'锁定同路前方 5 格内最远角色的格子，浊雨落地造成 130 点伤害。'},
    taintedCrusher:{name:'浊水粉碎幻灵',family:'浊水幻灵',selfAura:'water',hp:1204,armor:0,dps:115,secondsPerCell:[5.8,5.8],
      skill:'怒潮重拳',sign:'碎浪',cast:2.2,cd:7,reach:1.5,power:185,uses:4,threshold:.5,boosted:255,
      description:'锁定同路前方 1.5 格内首人格，重拳造成 185 点伤害。起手时生命不高于一半则强化为 255 点，波及上下相邻格。'},
    recordHound:{name:'机关·侦察记录型',family:'发条机关',hp:315,armor:55,dps:62,secondsPerCell:[4,4],
      skill:'快门疾驰',sign:'快门',cast:1,cd:0,uses:1,steps:1,boost:1.85,duration:3,
      description:'入场走满 1 格后拍摄闪光，移速提高 85%，持续 3 秒。'},
    clockAmp:{name:'机关·算力增幅器',family:'发条机关',hp:364,armor:85,dps:40,secondsPerCell:[5,5],
      skill:'协同超频',sign:'超频',cast:1.8,cd:9,uses:3,boost:1.45,duration:5,
      description:'释放时使周围 3×3 内其他机关的移速与接触秒伤提高 45%，持续 5 秒，再次生效刷新时间。'},
    geoProbe:{name:'机关·地质勘探型',family:'发条机关',hp:455,armor:155,dps:72,secondsPerCell:[5.2,5.2],
      skill:'地层穿钻',sign:'钻探',cast:2,cd:8,reach:3,power:120,uses:2,
      description:'锁定同路前方 3 格内第二名角色的格子，仅有一人时锁定首人格。钻击造成 120 点伤害。'},
    builderMek:{name:'建造特化型机关',family:'特化机关',hp:574,armor:185,dps:78,secondsPerCell:[5.6,5.6],
      skill:'现场焊接',sign:'补甲',cast:1.6,cd:7,uses:3,repair:150,
      description:'锁定周围 3×3 内缺甲最多且护甲尚存的其他机关，修复至多 150 点护甲。破甲、离场或离开范围时失效。'},
    assaultMek:{name:'攻坚特化型机关',family:'特化机关',hp:651,armor:235,dps:100,secondsPerCell:[5.1,5.1],
      skill:'破阵冲锤',sign:'冲锤',cast:1.9,cd:7,reach:1.6,power:165,uses:3,shieldFactor:2,
      description:'锁定同路前方 1.6 格内首人格，冲锤造成 165 点伤害。命中时目标有普通盾或玉璋盾则伤害翻倍。'},
    suppressionMek:{name:'压制特化型机关',family:'特化机关',hp:574,armor:160,dps:70,secondsPerCell:[5.4,5.4],
      skill:'三联炮击',sign:'齐射',cast:2.1,cd:9,reach:4,power:70,uses:3,hits:3,interval:.3,
      description:'锁定同路前方 4 格内首人格，每隔 0.3 秒轰击一次，共 3 次，每次 70 点伤害。'},
    annihilationMek:{name:'歼灭特化型机关',family:'特化机关',hp:742,armor:260,dps:108,secondsPerCell:[4.8,4.8],
      skill:'终幕贯刺',sign:'贯刺',cast:2.5,cd:9,reach:3.5,power:190,uses:3,
      description:'刺穿释放时同路前方 3.5 格内的所有角色，每人受到 190 点伤害。'}
  }
  for(const [sprite,unit] of Object.entries(fontaineEnemies)){
    const mechanical=['发条机关','特化机关'].includes(unit.family)
    enemies[sprite]={fontaine:true,sprite,mechanical,critical:1,...unit}
  }
  const natlanArt={
    abyssPlant:{sheet:'abyssMobs',frames:[[90,48,438,544],[570,76,580,500]],pivot:[.5,.61]},
    abyssLeaf:{sheet:'abyssMobs',frames:[[4,690,604,416],[610,723,612,376]],pivot:[.5,.49]},
    flameSpirit:{sheet:'natlanMobs',frames:[[2,2,187,244],[302,2,296,227]],pivot:[.5,0.53]},
    tideSpirit:{sheet:'natlanMobs',frames:[[602,2,208,244],[902,2,296,232]],pivot:[.5,0.53]},
    stoneSpirit:{sheet:'natlanMobs',frames:[[1202,2,172,244],[1502,2,274,244]],pivot:[.5,0.53]},
    stormSpirit:{sheet:'natlanMobs',frames:[[2,250,159,244],[302,250,296,224]],pivot:[.5,0.53]},
    frostSpirit:{sheet:'natlanMobs',frames:[[602,250,182,244],[902,250,296,236]],pivot:[.5,0.53]},
    brawlWarrior:{sheet:'natlanMobs',frames:[[1202,250,197,244],[1502,250,296,221]],pivot:[.5,0.67]},
    galeScout:{sheet:'natlanMobs',frames:[[2,498,168,244],[302,498,290,244]],pivot:[.5,0.44]},
    featherBlade:{sheet:'natlanMobs',frames:[[602,498,139,244],[902,498,296,232]],pivot:[.5,0.62]},
    spiritGuide:{sheet:'natlanMobs',frames:[[1202,498,166,244],[1502,498,296,209]],pivot:[.5,0.68]},
    crystalStriker:{sheet:'natlanMobs',frames:[[2,746,172,244],[302,746,288,244]],pivot:[.5,0.63]},
    waveArcher:{sheet:'natlanMobs',frames:[[602,746,191,244],[902,746,280,244]],pivot:[.5,0.64]},
    tatankasaur:{sheet:'natlanMobs',frames:[[1202,746,291,244],[1502,746,296,212]],pivot:[.5,0.53]},
    qucusaur:{sheet:'natlanMobs',frames:[[2,994,224,244],[302,994,282,244]],pivot:[.5,0.53]},
    koholasaur:{sheet:'natlanMobs',frames:[[602,994,296,238],[902,994,296,223]],pivot:[.5,0.53]},
    yumkasaur:{sheet:'natlanMobs',frames:[[1202,994,247,244],[1502,994,296,211]],pivot:[.5,0.53]},
    iktomisaur:{sheet:'natlanMobs',frames:[[2,1242,226,244],[302,1242,296,220]],pivot:[.5,0.53]},
    tepetlisaur:{sheet:'natlanMobs',frames:[[602,1242,215,244],[902,1242,296,204]],pivot:[.5,0.64]},
  }
  // Natlan locks a footprint when winding up. All ranges are in board cells.
  const abyssEnemy={
    family:'深渊魔物',hp:1200,dps:50,seconds:6,uses:0,skill:'深渊护盾',
    ward:{element:'abyss',amount:40,normal:1,natlan:3},
    description:'同路相邻两列成对出现，各有 40 点深渊护盾。普通元素直伤每击削 1 点，纳塔角色每击削 3 点。聚变反应不额外削盾。',
    counter:'用基尼奇、欧洛伦、恰斯卡等纳塔角色快速破盾，破盾后再打本体。'
  }
  const natlanEnemies={
    abyssPlant:{...abyssEnemy,name:'深邃摹结株',partner:'abyssLeaf'},
    abyssLeaf:{...abyssEnemy,name:'深邃拟覆叶'},
    flameSpirit:{name:'焚燃·大灵显化身',immuneElement:'fire',hp:430,dps:58,seconds:4.9,
      skill:'焚羽火环',sign:'火环',cast:2,cd:8,reach:3,power:95,shape:'cross',
      description:'锁定前方 3 格内首人，灼烧目标格和上下左右各一格，每格 95 伤害。',counter:'错开邻路前排，避免十字连烧。'},
    tideSpirit:{name:'溯流·大灵显化身',immuneElement:'water',hp:390,dps:46,seconds:5,
      skill:'回溯涌泉',sign:'回春',cast:2,cd:8,reach:2,heal:140,
      description:'为本路及邻路、横距 2 格内损失生命最多的另一只怪物回复 140 生命。',counter:'优先击倒被水环标记的怪物。'},
    stoneSpirit:{name:'窟岩·大灵显化身',immuneElement:'geo',hp:420,armor:260,dps:72,seconds:5.6,
      needsArmor:true,skill:'岩棱震荡',sign:'震地',cast:2.3,cd:9,reach:2,power:120,shape:'line',
      description:'须有护甲。震击同路前方 2 格内所有角色，各受 120 伤害。',counter:'用冰雷超导破甲，永久封住震荡。'},
    stormSpirit:{name:'雳震·大灵显化身',immuneElement:'electro',hp:410,dps:55,seconds:4.6,
      skill:'连岚落雷',sign:'连雷',cast:1.8,cd:8,reach:3,power:85,shape:'column',
      description:'锁定前方 3 格内首人，雷击其所在列的本路及邻路，每格 85 伤害。',counter:'相邻两路分列部署。'},
    frostSpirit:{name:'凛冽·大灵显化身',immuneElement:'ice',hp:405,dps:52,seconds:5,
      skill:'寒锋噤声',sign:'禁攻',cast:1.8,cd:8,reach:3,power:70,lock:3,
      description:'锁定前方 3 格内首名角色所在格，造成 70 伤害并封攻 3 秒。',counter:'用前排吸引寒锋，保护后排输出。'},
    brawlWarrior:{name:'横蛮勇士·摔跤客',family:'部族勇士',hp:340,armor:100,dps:65,seconds:5.2,
      skill:'破盾重摔',sign:'重摔',cast:1.5,cd:7,reach:1,power:110,shieldBonus:110,
      description:'重摔前方 1 格内首名角色所在格，造成 110 伤害。命中有护盾的角色时再加 110。',counter:'蓄力时破甲，或用高生命角色承伤。'},
    galeScout:{name:'疾迅勇士·荡风斥候',family:'部族勇士',hp:235,dps:48,seconds:3.6,
      skill:'抢步突袭',sign:'抢步',cast:1,uses:1,reach:2.5,power:65,dash:true,
      description:'突向前方 2.5 格内首人，在拦截者面前停下并造成 65 伤害。',counter:'预留一名近战拦住冲刺。'},
    featherBlade:{name:'结羽勇士·削羽人',family:'部族勇士',hp:285,dps:56,seconds:4.1,
      skill:'削羽连斩',sign:'连斩',cast:1.4,cd:6,reach:1.7,power:80,shape:'line',
      description:'横斩同路前方 1.7 格内所有角色，各受 80 伤害。',counter:'前后排之间留一格。'},
    spiritGuide:{name:'灵觉勇士·控念师',family:'部族勇士',hp:270,dps:42,seconds:4.8,
      skill:'念刃缚心',sign:'缚心',cast:1.6,cd:8,reach:4,power:40,lock:2,far:true,
      description:'锁定同路前方 4 格内最远角色所在格，造成 40 伤害并封攻 2 秒。',counter:'把主力放在射程之外。'},
    crystalStriker:{name:'嵴锋龙武士·碎晶打者',family:'部族勇士',hp:460,armor:180,dps:76,seconds:5.3,
      skill:'碎晶重锤',sign:'重锤',cast:2.3,cd:9,reach:1.5,power:130,shape:'square',
      description:'锁定前方 1.5 格内首人，锤击其周围 3×3，每格 130 伤害。',counter:'集中破甲，避免密集站位。'},
    waveArcher:{name:'鳍游龙武士·穿浪之梭',family:'部族勇士',hp:335,dps:44,seconds:4.7,
      skill:'穿浪狙射',sign:'狙射',cast:2,cd:8,reach:5,power:145,far:true,
      description:'狙击同路前方 5 格内最远角色所在格，造成 145 伤害。',counter:'后排留盾，瞄准框出现后可撤走目标。'},
    tatankasaur:{name:'突角龙',family:'纳塔龙类',hp:430,armor:150,dps:66,seconds:5.1,
      skill:'角冠冲顶',sign:'冲顶',cast:1.8,uses:1,reach:3,power:155,dash:true,
      description:'冲向前方 3 格内首人，遇阻停下并造成 155 伤害。',counter:'蓄力时破甲可取消这次冲顶。'},
    qucusaur:{name:'绒翼龙',family:'纳塔龙类',hp:245,dps:0,air:true,seconds:4.1,
      skill:'赤羽俯冲',sign:'俯冲',cast:1.3,cd:7,reach:1.8,power:95,
      description:'俯冲攻击前方 1.8 格内首名角色所在格，造成 95 伤害。',counter:'用恰斯卡迎击，别只布置地面拦截。'},
    koholasaur:{name:'鳍游龙',family:'纳塔龙类',hp:365,dps:64,seconds:4.4,
      skill:'逐浪噬咬',sign:'噬咬',cast:1.2,cd:6,reach:1,power:85,execute:2,
      description:'噬咬前方 1 格内首名角色所在格，造成 85 伤害。命中时目标生命低于一半则伤害翻倍。',counter:'及时治疗残血前排。'},
    yumkasaur:{name:'匿叶龙',family:'纳塔龙类',hp:220,dps:40,seconds:4,
      skill:'卷叶飞跃',sign:'飞跃',cast:1.4,uses:1,reach:1.2,jump:1,
      description:'越过前方 1.2 格内首人，落在其身后一格，落点不越过第一列。',counter:'在前排身后补一名拦截者。'},
    iktomisaur:{name:'暝视龙',family:'纳塔龙类',hp:260,dps:0,air:true,seconds:4.6,
      skill:'暝光散射',sign:'散射',cast:1.7,cd:8,reach:2.5,power:55,shape:'column',
      description:'锁定前方 2.5 格内首人，攻击该列本路及邻路，每格 55 伤害。',counter:'分列布置弓手或法器角色。'},
    tepetlisaur:{name:'嵴锋龙',family:'纳塔龙类',hp:325,armor:145,dps:60,seconds:5.2,
      needsArmor:true,skill:'钻岩猛凿',sign:'钻岩',cast:1.8,cd:7,reach:1.2,power:135,pace:1,rage:1.6,
      description:'有甲时钻击前方 1.2 格内首名角色所在格，造成 135 伤害。破甲后失去钻击，移速变为 1.6 倍。',counter:'破甲前先布置拦截。'}
  }
  for(const [sprite,{seconds,...unit}] of Object.entries(natlanEnemies)){
    enemies[sprite]={natlan:true,sprite,critical:1,armor:0,cd:0,family:'大灵显化身',uses:2,...unit,secondsPerCell:[seconds,seconds]}
  }
  const revenge={duration:4,heal:240,bonus:30}
  const elements = {
    abyss:{name:'深渊',color:'#bf9aff'},
    grass:{name:'草',color:'#aada67'},
    fire:{name:'火',color:'#ff8049'}, ice:{name:'冰',color:'#6fe4ff'},
    electro:{name:'雷',color:'#daafff'}, wind:{name:'风',color:'#79ffcf'},
    geo:{name:'岩',color:'#ffc65d'}, water:{name:'水',color:'#76bfff'}
  }
  const overload={name:'超载',effect:'overload',consume:1,damage:20}
  const conduct={name:'超导',effect:'conduct',consume:1,bonus:0.1}
  const swirl={name:'扩散',effect:'swirl',consume:.5,damage:20}
  const crystallize={name:'结晶',consume:.5}
  const burn={name:'燃烧',consume:1,effect:'burn',duration:2,interval:.25,damage:2}
  const bloom={name:'绽放',consume:1,effect:'bloom',duration:5,limit:5,damage:10,fire:20,electro:30,flight:.45}
  const quicken={name:'激化',consume:1,effect:'quicken',duration:5,damage:20,bonus:10}
  const freeze={name:'冻结',effect:'freeze',consume:1,duration:3,decay:.5,minDuration:.5}
  const shock={name:'感电',effect:'shock',consume:1,damage:10,count:3,interval:1}
  // Rows are incoming elements. consume is aura (or ward) spent per incoming unit.
  const reactions = {
    fire:{water:{name:'蒸发',multiplier:1.5,consume:.5},electro:overload,ice:{name:'融化',multiplier:2,consume:2},grass:burn},
    water:{fire:{name:'蒸发',multiplier:2,consume:2},electro:shock,ice:freeze,grass:bloom},
    electro:{fire:overload,water:shock,ice:conduct,grass:quicken},
    ice:{fire:{name:'融化',multiplier:1.5,consume:.5},water:freeze,electro:conduct},
    wind:{fire:swirl,water:swirl,electro:swirl,ice:swirl},
    grass:{fire:burn,water:bloom,electro:quicken},
    geo:{fire:crystallize,water:crystallize,electro:crystallize,ice:crystallize}
  }
  // One deployment cycle for setup and recovery. Established lanes can share a cycle.
  const pacing={
    cycle:heroes.ember.cooldown, minGap:heroes.ember.cooldown/2,
    rushGap:heroes.ember.cooldown/4,rushLimit:7,
    heavy:['rock','brute','hammer','cryoGunner','cicinMage','defender','destroyer','enwai','raikou',...Object.keys(sumeruEnemies).filter(id=>sumeruEnemies[id].hp>=400),
      ...Object.keys({...fontaineEnemies,...natlanEnemies}).filter(id=>enemies[id].hp+enemies[id].armor>=400)],
    natural:[25,31], remaining:[.50,.65], checkAfter:4.01, buffer:2,
    finalTimeout:45, warning:heroes.ember.cooldown
  }
  const latePacing={
    ...pacing,
    setupGap:11, earlyGap:5.5,
    rushGap:0.7, rushLaneGap:3, rushHeavyGap:1.2,
    rushLimit:16, crowdLimit:12, rushRecover:3,
    natural:[28,34]
  }
  // Preserve the scripted order and lanes. Group times are earliest entry times.
  const kinds={s:'scout',g:'guard',r:'rock',b:'brute',f:'musketeer',m:'cicinMage',h:'hammer',c:'cryoGunner',
    j:'jintou',t:'hitsuke',k:'kikou',p:'pyro',w:'hydro',i:'cryo',a:'anemo',e:'electro',d:'dendro',o:'geo',
    v:'defender',n:'scout-machine',y:'destroyer',l:'enwai',z:'raikou'}
  function wave(step,groups,codes=kinds){
    return groups.split(' ').flatMap((group,i)=>{
      if(!/^([a-z][1-5])+$/.test(group))throw Error('波次格式错误 '+group)
      return group.match(/../g).map(([code,lane])=>{
        if(!codes[code])throw Error('未知怪物代号 '+code)
        return [step*i,Number(lane)-1,codes[code]]
      })
    })
  }
  // In a rush each space starts a new group. Keep the group index for previews.
  function rush(step,groups,codes){
    return wave(step,groups,codes).map(([time,row,kind])=>[time,row,kind,time/step])
  }
  function stagger(wave,setup,p=pacing){
    const {cycle,minGap,rushGap,heavy}=p
    const setupGap=p.setupGap??cycle
    const earlyGap=p.earlyGap??minGap
    const rushLaneGap=p.rushLaneGap??cycle
    const rushHeavyGap=p.rushHeavyGap??minGap
    let last=-Infinity,lastHeavy=-Infinity,previousGroup
    const lanes=[]
    return wave.flatMap(([earliest,row,kind,group])=>{
      const strong=heavy.includes(kind)
      const grouped=group!=null
      const gap=setup?setupGap:grouped?(group===previousGroup?rushGap:minGap):earlyGap
      const laneGap=grouped?rushLaneGap:cycle
      const heavyGap=grouped?rushHeavyGap:cycle
      last=Math.max(earliest,last+gap,(lanes[row]??-Infinity)+laneGap,
        strong?lastHeavy+heavyGap:0)
      lanes[row]=last
      if(strong)lastHeavy=last
      previousGroup=group
      const entry=id=>grouped?[last,row,id,group]:[last,row,id]
      const partner=enemies[kind].partner
      return partner?[entry(kind),entry(partner)]:[entry(kind)]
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
  // The harbor has its own wave progression: calm opening, heavy late surges.
  const harbor=[
    ['港口枪声',350,[
      wave(11,'f3 s2 s4 s1 g5'),
      wave(6,'g2 f4 s3 g1 s5 f2 s4'),
      rush(7,'f1g2s3f4g5 g1f3g4s2f5 f1g3f5g2g4s3')]],
    ['紫灯引路',350,[
      wave(11,'m3 s1 s5 g2 s4'),
      wave(6,'g1 m2 f4 s3 g5 s2 f1'),
      rush(7,'m1g2f3m4g5 f1m3g4f2g5 m1f2g3m4f5g1')]],
    ['雷霆重卫',400,[
      wave(11,'h3 s2 s4 g1 s5'),
      wave(6,'g1 h2 f4 s3 m5 g2 s4'),
      rush(7,'h1g2f3m4h5 m1h2g3f4g5 h1f2m3h4f5g3')]],
    ['寒潮登岸',400,[
      wave(11,'c2 s3 s5 g4 s1'),
      wave(6,'g1 h3 f5 c2 m4 s3 g5'),
      rush(7,'c1g2h3f4m5 h1c2f3g4h5 c1f2m3h4c5g2f4')]],
    ['栈桥伏击',400,[
      wave(11,'f3 s2 m5 g1 s4'),
      wave(6,'h2 g4 f1 m3 s5 c2 g1'),
      rush(7,'b1f2c3m4g5 h1g2b3f4r5 r1m2c3h4b5f3'),
      rush(6,'c1b2h3f4m5r3 r1m2c3b4h5f2 h1c2r3b4m5f1 b1h2r3c4m5f4r2')]],
    ['双盾压境',425,[
      wave(11,'h2 c4 s1 g5 f3'),
      wave(6,'f3 m4 r1 h5 g2 c3 s4'),
      rush(7,'r1h2c3m4b5 b1r2f3h4c5 m1c2r3b4h5r2'),
      rush(6,'h1r2c3m4b5f1 c1b2h3r4f5m2 r1c2b3h4m5f3 b1h2c3r4f5m1c4 r2h3b4c5m1')]],
    ['群莹夜袭',450,[
      wave(11,'m2 s4 f1 g3 c5'),
      wave(6,'h1 m3 r5 b2 f4 c1 g3'),
      rush(7,'m1c2h3r4b5 m1f2b3c4m5 r1h2m3f4b5c3'),
      rush(6,'c1m2h3b4r5m3 m1b2r3c4h5f2 r1m2c3b4h5m4 b1h2m3r4c5f1 m2c3h4b5r1f3')]],
    ['千帆拒敌',475,[
      wave(11,'f1 c3 g5 m2 h4'),
      wave(6,'b2 h4 c1 m3 r5 f2 g4'),
      rush(7,'r1h2c3m4b5 f1c2b3h4r5 m1r2h3c4b5f3'),
      rush(6,'c1b2h3m4r5f2 r1c2m3b4h5f3 h1r2c3b4m5f1 b1h2r3c4m5f4r2'),
      rush(6,'h1c2b3r4m5f1 r1b2c3h4m5f2 m1h2r3c4b5f3 c1r2b3h4m5f4 b1h2c3r4m5f5 h1r2c3b4m5f1c4')]],
    ['璃月守望',500,[
      wave(11,'h2 c3 m4 r1 b5'),
      wave(6,'m1 b3 h5 c2 r4 f1 g3'),
      rush(7,'r1c2h3m4b5 b1h2r3c4m5f2 h1m2c3r4b5f3'),
      rush(6,'b1c2h3m4r5f1 m1b2r3c4h5f2 r1h2c3b4m5f3 c1r2h3m4b5f4 h1m2b3c4r5f5 b1c2h3r4m5f2'),
      rush(6,'c1h2r3b4m5f1 r1m2c3h4b5f2 b1c2h3r4m5f3 h1r2b3c4m5f4 m1h2c3r4b5f5 c1b2r3h4m5f1h3 r1c2b3h4m5f2b4 r2h3c4b5m1f3')]]
  ]
  // Narukami approach: calm opening, dense late armored/air/twin-samurai surges.
  const islands=[
    ['离岛刀光',425,[
      wave(11,'j3 s2 s4 g1 s5'),
      wave(6,'j1 g3 j5 s2 g4 j2 s3'),
      rush(7,'j1g2j3s4j5 g1j2g3j4j5 j1j2g3j4s5j3')]],
    ['宿场暗火',450,[
      wave(11,'k3 s1 j4 t2 s5'),
      wave(6,'t1 k5 j3 g2 k4 t2 j1'),
      rush(7,'k1j2t3k4j5 t1k2j3g4t5 k1t2j3k4j5t3')]],
    ['绀田浮灯',450,[
      wave(11,'p3 w2 s4 j1 s5'),
      wave(6,'j1 w3 k5 p2 t4 w1 j3'),
      rush(7,'k1p2w3j4t5 p1w2k3t4j5 w1k2p3j4t5p2')]],
    ['镇守之森',475,[
      wave(11,'i2 a4 j3 p1 w5'),
      wave(6,'a1 i3 k5 t2 w4 p1 j3'),
      rush(7,'i1a2k3t4p5 a1w2i3j4k5 p1t2a3i4w5k2')]],
    ['雷樱伏流',475,[
      wave(11,'e3 d1 j4 k2 p5'),
      wave(6,'j2 d4 t1 e3 i5 k2 a4'),
      rush(7,'e1k2d3t4p5 a1e2i3w4j5 d1t2e3k4p5a2'),
      rush(6,'k1e2d3i4a5p2 t1a2e3w4j5d3 p1k2e3i4d5a1 e1t2k3w4a5p3 d1j2e3k4i5a4')]],
    ['荒海铁阵',500,[
      wave(11,'o3 j1 v4 p2 d5'),
      wave(6,'v2 k4 o1 i3 e5 v4 a2'),
      rush(7,'v1o2k3p4d5 o1v2e3a4j5 v1k2o3i4t5e2'),
      rush(6,'v1o2a3e4d5k2 k1v2o3i4p5t3 o1v2e3a4k5d1 v1p2o3k4w5i3 o1v2d3a4e5k4')]],
    ['鸣神机雷',500,[
      wave(11,'n3 y1 v4 e2 p5'),
      wave(6,'y2 n4 v1 o3 e5 d2 y4'),
      rush(7,'v1n2y3o4e5 y1v2k3p4a5 n1y2v3d4i5o2'),
      rush(6,'v1y2n3o4e5k1 y1v2o3n4d5p2 n1v2y3a4i5w3 v1n2y3o4k5t4 y1v2n3e4p5d1 v2y3o4n5k1i4')]],
    ['踏鞴烽烟',525,[
      wave(11,'l3 z1 v4 y2 n5'),
      wave(6,'z2 l4 v1 y3 n5 o2 e4'),
      rush(7,'v1l2y3n4o5 z1v2n3y4e5 l1o2v3z4p5y2'),
      rush(6,'l1z2v3y4n5o1 v1y2l3n4z5e2 n1v2o3y4l5p3 z1v2y3n4o5k4 l1v2z3y4n5d1'),
      rush(6,'l1z2v3y4n5o1 y1v2l3n4z5e2 v1o2y3l4n5p3 z1v2n3y4o5k4 l1z2y3v4n5a1 v1y2o3z4l5i2 n1l2z3v4y5d3')]],
    ['双刃鸣神',550,[
      wave(11,'l3 z1 v4 y2 o5'),
      wave(6,'y1 v3 n5 l2 z4 o1 e3'),
      rush(7,'l1z2v3y4n5 o1v2l3z4y5e2 v1n2l3z4o5y3'),
      rush(6,'l1z2v3y4n5o1 y1l2z3v4e5a2 v1n2l3z4o5p3 l1z2y3v4n5k4 v1l2z3o4y5d1 n1y2l3z4v5i2'),
      rush(6,'l1z2v3y4n5o1 v1y2l3z4o5e2 n1l2z3v4y5p3 l1z2o3y4v5d4 v1n2l3z4y5a1 l1z2y3n4v5i2 o1l2z3v4y5k3 v1y2l3z4n5p4')]]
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
    ['末两波双鬼结对。用心海挂水配合甘雨冻结，同步压血，争取在 4 秒内双杀。','yae','kokomi','raiden']
  ]
  // Chapter-local alphabet keeps two-character lane entries unambiguous.
  const sumeruKinds={'s':'scout','g':'guard','c':'sporeLeaf','a':'stretchGale','f':'stretchFlare','w':'sporeTide','r':'stretchStone','e':'stretchVolt','v':'sporeGale','h':'galeHuntress','p':'scorchNarrator','d':'leafDancer','m':'stoneEnchanter','b':'boneSerpent','j':'boneVulture','q':'boneScorpion','k':'boneCroc','t':'boneFang'}
  const sumeruWave=(step,line)=>wave(step,line,sumeruKinds)
  const sumeruRush=(step,line)=>rush(step,line,sumeruKinds)
  const sumeru=[
    ['林间初芽',475,[
      sumeruWave(11,'c3 s2 a4 s1 g5'),
      sumeruWave(6,'s2 c3 a4 g1 c5 a2 s4'),
      sumeruRush(7,'a1c2g3a4c5 c1a2g3c4a5 a1c2a3g4c5a2')]],
    ['莲池余火',475,[
      sumeruWave(11,'f3 s2 c4 a1 w5'),
      sumeruWave(6,'a2 f4 w3 c1 a5 f2 s4'),
      sumeruRush(7,'f1a2w3c4f5 w1f2a3c4w5 f1w2c3a4f5w2')]],
    ['菌岩回响',500,[
      sumeruWave(11,'r2 c3 a4 f1 e5'),
      sumeruWave(6,'r4 e2 w3 f1 c5 r2 a4'),
      sumeruRush(7,'r1e2f3w4c5 r1f2e3a4r5 w1r2e3f4r5c2')]],
    ['飞隼越林',500,[
      sumeruWave(11,'v3 a2 e4 h1 r5'),
      sumeruWave(6,'h2 r4 v1 e3 f5 w2 a4'),
      sumeruRush(7,'h1r2v3e4f5 w1h2r3a4e5 r1v2h3w4f5e2'),
      sumeruRush(6,'h1r2e3v4f5w2 r1h2f3v4a5e3 w1r2h3e4f5v1 h1r2v3e4a5f3')]],
    ['赤沙密契',525,[
      sumeruWave(11,'p4 d2 r1 h5 a3'),
      sumeruWave(6,'h3 p5 d2 r4 e1 f3 v5'),
      sumeruRush(7,'p1d2h3r4e5 d1p2r3f4w5 h1p2d3v4r5e2'),
      sumeruRush(6,'p1d2h3r4e5f2 d1p2r3h4v5w3 h1d2p3r4f5a1 r1p2d3h4e5v3 p1h2d3r4w5f4')]],
    ['风廊伏击',525,[
      sumeruWave(11,'m3 b1 h4 p5 d2'),
      sumeruWave(6,'b5 m2 d4 h1 p3 r5 v2'),
      sumeruRush(7,'m1b2p3d4h5 b1m2r3h4v5 p1d2m3b4e5r2'),
      sumeruRush(6,'m1b2p3d4h5r1 b1m2d3p4v5h2 p1r2m3b4h5d3 m1b2h3p4d5e4 b1m2p3r4d5h1')]],
    ['赤羽与雷棘',550,[
      sumeruWave(11,'j2 q4 m1 b5 p3'),
      sumeruWave(6,'q4 j2 m5 b1 p3 d5 h2'),
      sumeruRush(7,'q1j2m3b4p5 b1q2d3j4h5 m1b2q3j4p5d2'),
      sumeruRush(6,'q1j2m3b4p5d1 m1q2b3j4h5r2 b1p2q3m4j5d3 q1b2j3m4p5h4 m1q2d3b4j5r1 q1j2m3b4p5h2')]],
    ['裂颚潮痕',550,[
      sumeruWave(11,'k3 q1 j4 m5 b2'),
      sumeruWave(6,'k3 j5 q2 m4 p1 d3 b5'),
      sumeruRush(7,'k1q2j3m4b5 p1k2d3q4j5 m1b2k3q4h5j2'),
      sumeruRush(6,'k1q2j3m4b5p1 m1k2b3q4j5d2 b1p2k3m4q5h3 k1q2j3b4m5d4 p1k2m3j4q5r1'),
      sumeruRush(6,'k1q2j3m4b5p1 m1k2b3q4j5d2 b1p2k3m4q5h3 k1q2j3b4m5d4 p1k2m3j4q5r1 k1b2q3j4m5d3 q1k2p3b4j5h4')]],
    ['金砂归林',575,[
      sumeruWave(11,'t1 k3 q5 m2 j4'),
      sumeruWave(6,'t2 k4 m1 q3 b5 p2 j4'),
      sumeruRush(7,'t1k2q3m4j5 b1t2p3k4d5 q1m2t3k4b5j2'),
      sumeruRush(6,'t1k2q3m4b5j1 k1t2b3q4m5p2 q1j2t3k4d5h3 t1m2k3q4b5p4 k1q2t3j4m5d1 t1k2b3q4m5h2'),
      sumeruRush(6,'t1k2q3m4b5j1 k1t2b3q4m5p2 q1j2t3k4d5h3 t1m2k3q4b5p4 k1q2t3j4m5d1 t1k2b3q4m5h2 q1t2k3m4j5p3 k1t2q3b4m5d4')]]
  ]
  const sumeruTips=[
    ['花箭主副两段能打断落种。盾位挡在弹跃的终点前。','tighnari','lisa','noelle'],
    ['妮露贴身两拍浇灭火帽。蓝帽蓄力时用花箭主箭破泡。','tighnari','nilou','lisa'],
    ['岩壳扎根时集中破甲。纳西妲全场挂草后，用丽莎触发激化。','nahida','tighnari','lisa'],
    ['顺风孢粉会加速同伴。猎手瞄准第二人，主力靠后站。','wanderer','tighnari','nilou'],
    ['水母干扰火蝎。用提纳里挂草，漏怪抵线时由赛诺雷爪拦截。','wanderer','tighnari','kokomi'],
    ['珐露珊贴近流浪者增幅风刃。飞蛇盘身时集中破甲。','wanderer','yoimiya','faruzan'],
    ['前排错开躲避俯冲。毒蝎立尾时放下艾尔海森的镜域，连斩打断。','alhaitham','tighnari','kokomi'],
    ['多莉在后排每 12 秒产出原石。角鳄破甲露核时再放镜域。','alhaitham','tighnari','dori'],
    ['迪希雅提高周围队友的生命上限。趁角鳄露核时集中爆发。','nahida','tighnari','dehya']
  ]
  const fontaineKinds={
    b:'bubbleFoal',c:'shellCrab',o:'ballOctopus',h:'bubbleStallion',
    g:'galeRogue',w:'tideRogue',s:'taintedSpout',t:'taintedCrusher',
    d:'recordHound',a:'clockAmp',p:'geoProbe',m:'builderMek',
    l:'assaultMek',f:'suppressionMek',x:'annihilationMek'
  }
  // First two waves are staggered lanes. Each space thereafter separates rush groups.
  const fontaine=[
    ['白露港潮声',500,[
      'b3 o2 b4 c1 o5',
      'c3 b2 o4 c5 b1 o3 b5',
      'c2o4b1o5b3 o1c4b2b5o3 c3c1o5b4o2b3']],
    ['双帆过隙',500,[
      'h2 c4 o3 g5 b1',
      'g1 b3 h5 o2 c4 g3 b2',
      'c1g5h3b2o4 g1o5c3h4b2 h1c5g2b4o3g5']],
    ['巡轨警报',525,[
      'd4 b2 p3 o5 d1',
      'p2 d4 c3 d1 h5 p4 b2',
      'p2d3d4b1h5 d1c3p5g2o4 p4g3h2d5c1d4']],
    ['发条共振',525,[
      'p3 a2 d4 c1 w5',
      'w4 p2 a3 d1 g5 p3 d2',
      'p1a2d3w4c5 w1g3d5p4a4 c2p3a2d4h5w1',
      'p1a2p3d5g4d1 w5d3h1p2a3c4 g3p4a5d2w1d4 p3p2a3g1h5w4']],
    ['铆钉工坊',550,[
      'l3 d1 p5 m4 b2',
      'p1 m2 d4 l5 a4 w3 h2',
      'l1d4p3a2m3 p5w1d2m4g3 l2p4m3h1d5a4',
      'l3p2m3d4w5g1 p5l4a5d2m4o1 w3g5p1d2m1h4 l1l5a2d3p4m5 p3l4m3w2g1d5']],
    ['陆桥封锁',550,[
      'f2 o4 p3 h1 d5',
      'c3 f3 l5 d2 m4 g1 f4',
      'l1f1d3a2w5 p4f4m3d5h2 l2w1f2g4d3a5',
      'c1f1p5a4d2g3 l3f3h2d4p1m2 p4w5f4a3g1d2 l5f5g4d3h1m4 l2p3f2a3d1w5']],
    ['浊流回廊',575,[
      's4 p3 c2 h5 g1',
      'w2 s2 l4 d3 f1 s5 a4',
      'c3s3g2h4o1 p5s5w1d4f2 l3s2h1a4p5d3',
      'w1s1l5d2h3g4 p2a3s2f5m3d4 c4s4h5g1w3d2 l2f2p3a4s5g1 p5m4s3g2d1w5 l3s3h1d5f4p2']],
    ['深水重压',600,[
      't3 d2 h4 p1 s5',
      'l4 s4 t2 g1 w3 a5 d2',
      't1s1p3d5a4 t5f5w2h3g4 l2p4m3d1t3s5',
      't2w4s2d1h5p3 l5a4m5g2f3d1 p1s1t4w3g5h2 l3f3a2d4p5m2 t1t5s3g2d4w3',
      't3s3p2a1d5h4 l1m2f1w4p5g3 t5h1s5d3g4w2 p3m3a2d4l1f5 t2s2t4h3w5g1 l5f5g1d2p3a4 t1t3t5s2s4h3']],
    ['终幕裁决',625,[
      'x3 p5 g1 h2 d4',
      'l2 x2 m3 t4 s5 d1 a4',
      'x1p2a1g3h5 l5m4x5s2d3 t3f3w4o1d5x2',
      'l1x1a2p3m4d5 t5s5w3g2h1p4 x4f4d1p2m3a5 t2g1s2c5w4h3 l3x3f5p1a2d4 x1x5m4g2d3w4',
      'p2l3m2a4f3d5 x1s1t5g4h2w3 l4x4m5a3p2d1 t3s3f1w5g2h4 x5p4m5l1a2d3 t1t4s4w3h5g2 x2f2l5m4d1p3 x3t1t5s2s4x3']]
  ].map(([name,budget,lines])=>[name,budget,lines.map((line,i)=>
    i<2?wave(i?6:11,line,fontaineKinds):rush(i===2?7:6,line,fontaineKinds))])
  const natlanKinds={
    f:'flameSpirit',w:'tideSpirit',g:'stoneSpirit',e:'stormSpirit',i:'frostSpirit',
    b:'brawlWarrior',s:'galeScout',d:'featherBlade',m:'spiritGuide',h:'crystalStriker',a:'waveArcher',
    v:'abyssPlant',t:'tatankasaur',q:'qucusaur',k:'koholasaur',y:'yumkasaur',o:'iktomisaur',p:'tepetlisaur'
  }
  // Repeat the full formation, preserving the opening pace and doubling rush speed.
  const natlanPacing={
    ...latePacing, earlyGap:6,
    minGap:latePacing.minGap/2, rushGap:latePacing.rushGap/2,
    rushLaneGap:latePacing.rushLaneGap/2, rushHeavyGap:latePacing.rushHeavyGap/2,
    rushRecover:latePacing.rushRecover/2
  }
  function natlanWave(line,i){
    const [formation,extra]=line.split('|')
    const doubled=formation+' '+formation+(extra?' '+extra:'')
    return i<2?wave(i?6:11,doubled,natlanKinds):rush(i===2?4:3.5,doubled,natlanKinds)
  }
  // Each rush group covers all five lanes once. Keep its order in the scouting panel.
  const natlan=[
    ['悬木初巡',650,'斥候从中路突进。先布远程输出，匿叶龙出现时在前排身后再留一名拦截者。',[
      's3 d2 s4 y1 d5',
      'd1 y4 s2 b3 d5 s1 y2',
      's2d4y1b3s5 y3s1d5s4b2 b5s3y2d1d4']],
    ['钻岩隘口',675,'嵴锋龙破甲后加速，突角龙会冲锋。用冰雷超导破甲打断，等敌群聚集再让玛拉妮冲浪清场。',[
      'p2 s4 d3 y5 b1',
      't3 d1 p5 s2 b4 y3 p1',
      'p1s2d3s4b5 t4y3s1p2d5 b3s5p4d2y1 t2s3b1p5d4']],
    ['流泉伏击',700,'穿浪之梭瞄准五格内最后一人。深渊魔物成对入场并开启深渊护盾，用欧洛伦弹射与基尼奇快速破盾。',[
      'k4 s2 p1 d5 y3',
      'a2 b5 k3 s1 y4 a5 p2|v3',
      'k3d1s5p4a2 y5s4k2d3b1 a1p3k5s2d4 t3k4s1a5y2']],
    ['烟谜回声',725,'控念师会封攻，暝视龙会越过前排，本关还将出现大量深渊魔物。用恰斯卡六连射快速破除深渊护盾并拦截空中目标。',[
      'm1 d3 k5 s2 p4',
      'o3 s4 m2 v1 y5 a3 k2',
      'o2v4p3m5k1 d5v2s1a4o3 y3m1k4s2v5',
      'm3o1v5v2b4 a2k3v1o5y4 o4s1m2b5v3']],
    ['花羽焚风',750,'绒翼龙从空中俯冲，焚燃免疫火伤。用冰箭掩护地面，避开火环十字范围，玛薇卡与纳塔角色可速破深渊盾。',[
      'q5 s3 m1 d4 k2',
      'f3 q1 y4 o2 b5 a1 d3',
      'q4s2k3m1p5 f2o5d4v3y1 b1q3s5a2k4',
      'f4d2s3q1p5 o3k1a5s4y2 q2m4v3f1d5 f5s1o4k2q3']],
    ['溯流雷阵',775,'溯流会给邻路残血同伴回血，雳震免疫雷伤。分列避雷，让茜特菈莉为前排套上白曜盾持续挂冰破盾。',[
      'w3 k4 s2 q1 d5',
      'e2 y1 b3 w4 a5 o2 m3',
      'k2q5s1w3p4 e1d4a2v3b5 w5k4o3y2m1 f3s5q2e4d1',
      'e3s2p1m5q4 k5w4d3b2s1 a1o2f4v3y5 e5q3s4w2p1']],
    ['回声重锤',800,'窟岩免疫岩伤，碎晶重锤覆盖九格。前排多留空位，把希诺宁放在主力身后提供增伤、治疗或原石。',[
      'h2 s4 m3 q5 k1',
      'g3 o1 b5 w2 d4 t1 s3',
      'p1s2h3d4k5 t4q2m1w5v3 g2a3y4b1o5',
      'h5k4s3p2m1 w4o1t3d5v2 e3b4q5a1k2 g1s5y3h2d4',
      'g4m2k5s1o3 h1d3w2q4b5 t5v4p3e2a1 h3k2s5g1y4']],
    ['寒锋夜袭',825,'凛冽免疫冰伤并封攻前排。用前排吸引寒锋，再以伊安珊强化周围友方迅速击穿深渊防线。',[
      'i4 s2 q3 a1 p5',
      'm1 t3 o5 k2 i4 y3 h5',
      'i1s3b4q2d5 o4p2a3w1k5 f3v2y1m5t4 e5s4k3i2q1',
      'h3s5m1o2k4 i5a2p3w4d1 g2q4t1v3b5 o1k2e4m3y5 i3d4h5q2s1',
      'i2q5h4s3k1 f1m4o3b2a5 t3s5w2p1v4 e4k3q1i5y2 g5s1h2o4m3']],
    ['圣火长明',850,'本关有大量深渊魔物，收官波第 2、10 批从上到下免疫火、水、岩、雷、冰。每路搭配多种输出，用纳塔多段攻击速破深渊盾。',[
      't3 q1 m5 p2 s4',
      'h4 v2 o3 a5 b1 v4 d2',
      't1v4m2q5p3 w2k1o4a3v5 f5v2s3h4y1 e3q2t5d1k4',
      'g3m4o1v5s2 h2v3q4a1i5 t4w5v1d3b2 e1p3o2m5v4 f2y4h5s3q1 i3v2t1d4o5',
      'p1t3b5d4s2 f1w2g3e4i5 q4m3v2k5o1 h3v1a4t2b5 e2v4o5w3d1 i1q3h4v5k2 g5a2v3f4m1 o2k1q5b3d4']]
  ].map(([name,budget,tip,lines])=>[name,budget,lines.map(natlanWave),tip])
  const companions={klee:'bennett',yae:'kazuha',furina:'escoffier'}
  const unlockGroup=id=>companions[id]?[id,companions[id]]:[id]
  const chapters=[
    {name:'蒙德',region:'mond',stages:campaign,
      featured:['ember','gold','frost','lisa','klee','diluc','noelle','jean','venti']},
    {name:'璃月',region:'liyue',stages:harbor,
      featured:['ningguang','xingqiu','ganyu','baizhu','keqing','xiao','hutao','xianyun','zhongli']},
    {name:'稻妻',region:'inazuma',stages:islands,
      featured:['thoma','yoimiya','ayaka','ayato','yae','itto','sara','raiden','kokomi']},
    {name:'须弥',region:'sumeru',stages:sumeru,
      featured:['tighnari','nilou','nahida','wanderer','cyno','faruzan','alhaitham','dori','dehya']},
    {name:'枫丹',region:'fontaine',stages:fontaine,
      featured:['charlotte','lyney','furina','navia','chevreuse','arlecchino','clorinde','sigewinne','neuvillette']},
    {name:'纳塔',region:'natlan',stages:natlan,
      featured:['kinich','mualani','ororon','chasca','mavuika','citlali','xilonen','iansan','skirk']}
  ].map(c=>({...c,unlocks:c.featured.flatMap(unlockGroup)}))
  const factions=[...chapters.map(({name,region})=>({name,region})),{name:'其他',region:'other'}]
  const chapterRegion=Object.fromEntries(chapters.flatMap(c=>c.unlocks.map(id=>[id,c.region])))
  function unitRegion(id){
    return (heroes[id]||guardians[id])?.region||chapterRegion[id]||'mond'
  }
  const levels=chapters.flatMap(({region,stages,featured:unlocks},chapter)=>stages.map(([name,budget,waves,tip],index)=>{
    const levelPacing=region==='natlan'?natlanPacing:chapter>=1?latePacing:pacing
    return {
    name,budget,region,chapter,pacing:levelPacing,teamSize:chapter>=3?8:chapter>=2?7:6,
    ...(region==='natlan'?{teamSize:9,tip,recommended:[
      'gold','yoimiya','ganyu','kinich',unlocks[index],'chasca','ororon','mualani','mavuika','citlali','xingqiu','ayaka','klee','zhongli'
    ]}:{}),
    ...(region==='fontaine'?{recommended:index>=7?
      ['gold','yoimiya','alhaitham','arlecchino','ayaka','klee',unlocks[index],index===7?'ganyu':'zhongli']:
      ['gold','yoimiya','ganyu','alhaitham',...unlocks.slice(0,index+1).filter(k=>heroes[k]).reverse(),'ember','xingqiu','klee']}:{}),
    ...(region==='sumeru'?{scene:index<4?'forest':'desert',tip:sumeruTips[index][0],
      recommended:['gold','ember','ganyu',...sumeruTips[index].slice(1)]}:{}),
    ...(region==='inazuma'?{tip:tactics[index][0],recommended:['gold','ember','ganyu',...tactics[index].slice(1)],paired:index===8}:{}),
    waves:waves.map((w,i)=>stagger(w,i===0||(chapter===0&&index<2),levelPacing)),
    code:(chapter+1)+'-'+(index+1),
    unlock:unlocks[index],
    unlocks:unlockGroup(unlocks[index]),
    decay:.2,
    rows:5,cols:9,firstWaveDelay:chapter>=1?28:24,lives:3,cap:3,income:25,incomePeriod:8,waveBonus:100
  }}))
  // Free selection and campaign progression use the same cumulative lineup.
  const available=[]
  const guards=[]
  for(const [i,level] of levels.entries()){
    level.rewards=levels[i+1]?.unlocks.slice()??[]
    level.reward=level.rewards[0]
    for(const id of level.unlocks){
      if(heroes[id]&&!available.includes(id))available.push(id)
      if(guardians[id]&&!guards.includes(id))guards.push(id)
    }
    level.roster=available.slice()
    if(level.recommended){
      const choices=level.region==='fontaine'?level.recommended:[...level.recommended,'noelle','xingqiu','lisa','klee']
      level.recommended=[...new Set(choices)].filter(id=>available.includes(id)).slice(0,level.teamSize)
    }
    level.guardians=guards.slice()
  }
  // A replayable sandbox, outside the campaign reward and save sequence.
  const trial={...levels[0],code:'T-1',name:'枫火霜宴',budget:1000,firstWaveDelay:6,
    unlock:null,unlocks:[],reward:null,rewards:[],roster:Object.keys(trialHeroes),teamSize:3,guardians:[],
    waves:['s2s4 g3','s2s4 g3','s2s4 r3 s2s4'].map(group=>stagger(rush(6,group,kinds),false,latePacing)),
    pacing:latePacing,tip:'班尼特前后各放一名爱可菲。敌人靠拢时，把万叶放在敌群中央。'}
  function unlockCondition(id){
    const first=levels.find(level=>level.unlocks.includes(id))
    return first&&first!==levels[0]?'从 '+first.code+' 起可用':'初始角色'
  }
  const auraCooldown=2.5
  const auraElements=['fire','water','electro','ice','grass']
  const stage=levels[0]
  const rules={trial,natlanArt,revenge,firstAttackDelay,auraCooldown,auraElements,heroes,guardians,breachX,enemies,reactions,elements,stage,levels,chapters,factions,unitRegion,phoenix,
    unlockCondition}
  if(typeof module!=='undefined') module.exports=rules
  else root.Rules=rules
})(globalThis)
