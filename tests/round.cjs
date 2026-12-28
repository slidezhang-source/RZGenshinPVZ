const {Game}=require('../engine')
function teamFor(level,plan){
 if(level.recommended)return level.recommended
 const {roster}=level
 return [...new Set([...plan.map(p=>p[1]),'klee','noelle',...roster])].filter(k=>roster.includes(k)).slice(0,level.teamSize)
}
function round(rng,plan,log=false,level){
 let g=new Game((type,u,data)=>{if(log&&['breach','wave','fallen'].includes(type))console.log(Math.round(g.time),type,u?.row,u?.kind,data)},rng,level)
 if(g.chooseTeam(teamFor(level,plan),level.recommended?level.guardians.at(-1):level.guardians[0]??null))throw Error(level.code)
 play(g,plan,level)
 return [g.state,g.kills,g.melts,g.money,Math.floor(g.time)]
}
function play(g,plan,level){
 const q=plan.slice()
 const finale=plan.length&&(level.code==='5-8'||level.code==='5-9')
 const order=level.waves[0].map(a=>a[1])
 for(let i=0;i<60*900;i++){
   while(q.length&&q[0][0]<=g.time){
     if(g.at(q[0][2],q[0][3])){q.shift();continue}
     if(g.place(...q[0].slice(1)))break
     q.shift()
   }
   if(!i)g.start()
   if(level.region==='natlan'&&plan.length&&i%60===0){
     // Reinforce threatened lanes after the opening economy and two archers.
     const threats=g.mobs.filter(m=>!m.dead&&m.x<8.5).sort((a,b)=>a.x-b.x)
     for(const m of threats){
       const r=m.row
       if(m.x<6.5&&m.kind!=='tideSpirit'&&m.hp+m.armor>170)g.place('mualani',r,Math.floor(m.x)-1)
       if(m.ward>0&&m.x<8){
         for(const [id,c] of [['chasca',2],['ororon',3],['kinich',4],['ororon',5]]){
           if(g.team.includes(id)&&!g.at(r,c)&&m.x>c+.5&&!g.place(id,r,c))break
         }
       }
       if(g.wave<2)continue
       for(const [id,c] of [['yoimiya',2],['ganyu',3],['kinich',4],['chasca',5],['ororon',6],['ganyu',5],['yoimiya',6]]){
         if(!g.at(r,c)&&m.x>c+.5&&!g.place(id,r,c))break
       }
     }
   }
   if(finale&&i%30===0){
     const last=level.code==='5-9'
     if(last&&g.time<110)for(const r of [2,1,3,0,4])for(const c of [4,5])g.place('gold',r,c)
     if(g.wave>=1)for(const r of order)g.place('yoimiya',r,0)
     if(g.wave>=2)for(const r of order)g.place(last?'xingqiu':'yoimiya',r,1)
     const targets=g.mobs.filter(m=>m.x<9&&!m.dead).sort((a,b)=>a.x-b.x)
     for(const m of targets){
       if(m.dead||m.x<0||m.x>8.7)continue
       const count=targets.filter(t=>!t.dead&&Math.abs(t.row-m.row)<=1&&Math.abs(t.x-m.x)<1.3).length
       const r=m.row,c=Math.floor(m.x)
       if(m.x>8.4&&count<3)continue
       if(count>2&&!g.place('arlecchino',r,c)){g.place('remove',r,c);continue}
       if((count>1||m.x<6.4)&&!g.place('alhaitham',r,c))continue
       if(m.x>6.5||m.hp+m.armor<170)continue
       if(!g.place('ayaka',r,c-1))continue
       if(last&&count>=2&&!g.place('zhongli',r,c-1))continue
       if(!g.place('klee',r,c))continue
       if((m.x<4||count>1)&&!g.place('arlecchino',r,c))g.place('remove',r,c)
     }
   }else if(level.region!=='natlan'&&plan.length&&i%60===0&&level.roster.includes('klee')){
     for(const m of g.mobs){
       if(level.region==='fontaine'){
         if(m.x>9||m.dead)continue
         const place=(k,r,c)=>g.team.includes(k)&&!g.at(r,c)&&!g.place(k,r,c)
         const row=m.row
         if(m.x<6.5&&m.x>=2&&m.armor+m.hp>330)place('alhaitham',row,Math.floor(m.x))
         if(m.x<7&&m.x>=3&&m.armor+m.hp>300)place('navia',row,Math.floor(m.x)-1)
         const col=[2,3,4,5,1,0].find(c=>!g.at(row,c)&&c+.5<m.x)
         if(col!=null){
           for(const k of ['yoimiya','ganyu','lyney','ember'])if(place(k,row,col))break
         }
         continue
       }
       if(level.region==='sumeru'){
         if(m.x>9)continue
         const row=m.row
         const place=(kind,col)=>g.team.includes(kind)&&!g.at(row,col)&&!g.place(kind,row,col)
         if(m.x<7&&m.hp+m.armor>390){
           if(!place('alhaitham',Math.floor(m.x)))place('candace',Math.max(0,Math.floor(m.x)-1))
         }
         if(g.units.filter(u=>u.row===row&&u.x<m.x&&u.kind!=='gold'&&u.kind!=='dori').length<3){
           const col=[2,3,1,4,5,0].find(c=>!g.at(row,c)&&c+.5<m.x)
           if(col!=null)for(const k of ['yoimiya','wanderer','tighnari','lisa','ember','ganyu'])if(place(k,col))break
         }
         if(m.x<7&&m.x>4){
           for(const k of ['nilou','dehya','candace','kokomi'])if(place(k,5))break
         }
         if(g.mobs.length>=4)place('nahida',7)
         continue
       }
       if(level.recommended){
         if(m.kind==='destroyer'&&m.cast&&m.x>6.5){
           for(const kind of ['noelle','thoma'])if(g.team.includes(kind)&&!g.place(kind,m.row,6))break
         }
         if(['defender','enwai','raikou','jintou'].includes(m.kind)&&m.x<=8.5&&m.x>=4.5){
           const col=Math.max(2,Math.min(6,Math.floor(m.x)-1))
           for(const kind of ['itto','raiden','noelle','thoma','ayato']){
             if(g.team.includes(kind)&&!g.place(kind,m.row,col))break
           }
         }
         for(const u of g.units){
           if(u.kind==='raiden'&&u.wishes===6&&g.mobs.some(e=>!e.dead&&e.row===u.row&&e.x>=u.x&&e.x<=u.x+2&&e.hp+e.armor>400)){
             g.place('remove',u.row,u.col)
           }
         }
         if(g.team.includes('ayaka')&&m.x<7.5&&m.x>2.5&&m.hp+m.armor>300){
           const col=[0,1,2,3].find(c=>!g.at(m.row,c)&&c+.5<m.x)
           if(col!=null)g.place('ayaka',m.row,col)
         }
         if(g.team.includes('yae')&&g.units.filter(u=>u.kind==='yae').length<2){
           for(const row of [1,3]){
             const col=[2,3,1,4].find(c=>!g.at(row,c))
             if(col!=null&&!g.place('yae',row,col))break
           }
         }
         if(g.team.includes('xianyun')&&g.money>=300){
           const row=[1,3,2].find(r=>!g.at(r,2))
           if(row!=null)g.place('xianyun',row,2)
         }
         if(g.team.includes('kokomi')&&m.x<9){
           const row=m.row<2?1:3
           const col=[1,0,2].find(c=>!g.at(row,c))
           if(col!=null&&!g.units.some(u=>u.kind==='kokomi'&&u.row===row))g.place('kokomi',row,col)
         }
         if(g.team.includes('raiden')&&!g.units.some(u=>u.kind==='raiden')&&m.x<8&&m.x>3&&['enwai','raikou','defender'].includes(m.kind)){
           const col=Math.max(2,Math.min(6,Math.floor(m.x)-1))
           g.place('raiden',m.row,col)
         }
         if(g.team.includes('klee')&&m.x<7.5&&m.x>1&&m.hp+m.armor>250)g.place('klee',m.row,Math.floor(m.x))
         if(m.x<9){
           const col=[3,4,5,2,1,0].find(c=>!g.at(m.row,c)&&c+.5<m.x)
           if(col!=null){
             for(const kind of ['yoimiya','ember','ganyu','ayato','xingqiu']){
               if(g.team.includes(kind)&&!g.place(kind,m.row,col))break
             }
           }
         }
         continue
       }
       // Restore fire against ranged and shielded enemies or when the front line falls.
       if((m.stationary||m.ward||m.x<6)&&!g.units.some(u=>u.row===m.row&&u.x<m.x&&u.kind==='ember')){
         const col=[0,1,2,3,4,5].find(c=>c+.5<m.x&&!g.at(m.row,c))
         if(col!=null)g.place('ember',m.row,col)
       }
       if(!q.length&&m.x<9){
         const col=[5,4,3,2,6].find(c=>!g.at(m.row,c)&&c+.5<m.x)
         if(col!=null){
           for(const kind of ['ganyu','ember'])if(g.team.includes(kind)&&!g.place(kind,m.row,col))break
         }
       }
       if(m.x>=7.8||m.x<1)continue
       if((m.kind==='rock'&&m.armor>200)||(['brute','cryoGunner','cicinMage'].includes(m.kind)&&m.x<7.5))g.place('klee',m.row,Math.floor(m.x))
       if(level.roster.includes('noelle')&&['rock','brute','cryoGunner'].includes(m.kind)&&(m.armor>0||m.ward>0)&&m.x>3.5){
         const col=Math.min(5,Math.floor(m.x)-1)
         if(col>=2&&!g.at(m.row,col))g.place('noelle',m.row,col)
       }
     }
   }
   g.tick(1/60)
   if(g.state!=='running')break
 }
}
function planFor(level){
  const {roster,region}=level
  const lanes=[...new Set(level.waves.flat().map(event=>event[1]))]
  if(region==='natlan')return [
    ...(level.code==='6-9'?[0,1]:[0,1,7]).flatMap(c=>lanes.map(r=>[0,'gold',r,c])),
    ...['yoimiya','ganyu','kinich'].flatMap((id,i)=>lanes.map(r=>[1,id,r,i+2]))
  ]
  const mint=region==='liyue'&&roster.includes('ningguang')?'ningguang':'gold'
  if(region==='fontaine'){
    if(level.code==='5-8'||level.code==='5-9')return [2,3].flatMap(c=>lanes.map(r=>[0,'gold',r,c]))
    const plan=[0,1].flatMap(col=>lanes.map(row=>[0,'gold',row,col]))
    for(const [col,id] of [[2,'yoimiya'],[3,'ganyu'],[4,'lyney']]){
      for(const row of lanes)plan.push([1,id,row,col])
    }
    return plan
  }
  if(region==='sumeru'){
    const plan=lanes.map(row=>[0,'gold',row,0])
    if(level.recommended.includes('dori'))plan[0][1]='dori'
    for(const row of lanes.slice(0,Math.floor((level.budget-250)/50)))plan.push([0,'gold',row,1])
    for(const row of lanes)plan.push([1,'ember',row,2])
    const main=['yoimiya','wanderer','tighnari','ganyu'].find(id=>level.recommended.includes(id))
    for(const row of lanes)plan.push([2,main,row,3])
    for(const row of lanes)plan.push([2,'ganyu',row,4])
    return plan
  }
  if(level.recommended){
    const rec=level.recommended
    const plan=lanes.map(row=>[0,'gold',row,0])
    const extra=Math.floor((level.budget-250)/50)
    for(const row of lanes.slice(0,extra))plan.push([0,'gold',row,1])
    for(const [i,row] of lanes.entries()){
      plan.push([1,rec.includes('yae')&&(row===1||row===3)?'yae':'ember',row,2])
      if(i+extra<lanes.length)plan.push([1,'gold',lanes[i+extra],1])
    }
    const mainDps=rec.includes('yoimiya')?'yoimiya':'ember'
    for(const row of lanes)plan.push([1,mainDps,row,3])
    if(rec.includes('xianyun'))plan.push([1,'xianyun',1,4],[1,'xianyun',3,4])
    if(rec.includes('thoma'))for(const row of lanes)plan.push([1,'thoma',row,4])
    if(rec.includes('itto'))for(const row of lanes)plan.push([1,'itto',row,5])
    if(rec.includes('ayato'))for(const row of lanes)plan.push([1,'ayato',row,4])
    if(rec.includes('xingqiu'))for(const row of lanes)plan.push([1,'xingqiu',row,4])
    if(rec.includes('raiden'))plan.push([1,'raiden',2,5])
    for(const row of lanes)plan.push([1,'ganyu',row,4])
    for(const row of lanes)plan.push([1,'ember',row,5])
    return plan
  }
  if(roster.includes('ganyu')){
    const plan=lanes.map(row=>[0,mint,row,0])
    const extra=Math.floor((level.budget-250)/50)
    for(const row of lanes.slice(0,extra))plan.push([0,mint,row,1])
    for(const [i,row] of lanes.entries()){
      plan.push([1,'ember',row,2])
      if(i+extra<lanes.length)plan.push([1,mint,lanes[i+extra],1])
    }
    for(const col of [3,4,5])for(const row of lanes)plan.push([1,col===3?'ember':col===4?'ganyu':'ember',row,col])
    return plan
  }
  if(!roster.includes('gold'))return lanes.map((row,i)=>[i<3?0:1,'ember',row,0])
  const plan=lanes.map(row=>[0,mint,row,0])
  let budget=level.budget-250
  for(const row of lanes){
    plan.push([budget>=100?0:1,'ember',row,1])
    budget-=100
  }
  const support=roster.includes('noelle')?'ember':roster.includes('lisa')?'lisa':'ember'
  // Reinforce lanes facing the opening guards before doubling up elsewhere.
  const guards=level.waves[0].filter(e=>e[2]==='guard').map(e=>e[1])
  for(const row of new Set([...guards,...lanes]))plan.push([1,support,row,2])

  for(const row of lanes)plan.push([1,'ember',row,3])
  for(const row of lanes)plan.push([1,'ember',row,4])
  if(roster.includes('venti'))plan.push([1,'venti',2,5],[1,'venti',1,5])
  return plan
}
module.exports={teamFor,round,planFor,play}
