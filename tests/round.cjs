const {Game}=require('../engine')
function teamFor(level,plan){
 if(level.recommended)return level.recommended
 const {roster}=level
 return [...new Set([...plan.map(p=>p[1]),'klee','noelle',...roster])].filter(k=>roster.includes(k)).slice(0,6)
}
function round(rng,plan,log=false,level){
 let g=new Game((type,u,data)=>{if(log&&['breach','wave','fallen'].includes(type))console.log(Math.round(g.time),type,u?.row,u?.kind,data)},rng,level)
 if(g.chooseTeam(teamFor(level,plan),level.recommended?level.guardians.at(-1):level.guardians[0]??null))throw Error(level.code)
 play(g,plan,level)
 return [g.state,g.kills,g.melts,g.money,Math.floor(g.time)]
}
function play(g,plan,level){
 const q=plan.slice()
 for(let i=0;i<60*900;i++){
   while(q.length&&q[0][0]<=g.time){
     if(g.at(q[0][2],q[0][3])){q.shift();continue}
     if(g.place(...q[0].slice(1)))break
     q.shift()
   }
   if(!i)g.start()
   if(plan.length&&i%60===0&&level.roster.includes('klee')){
     for(const m of g.mobs){
       if(level.recommended){
         // Spend banked income actively. Intercept beams, break shield walls
         // and replace archers lost to stray bombs or a full-lane laser.
         if(m.kind==='destroyer'&&m.cast&&m.x>6.5)g.place('noelle',m.row,6)
         if(['defender','enwai','raikou'].includes(m.kind)&&m.x<=8.5&&m.x>=6.5){
           const col=Math.floor(m.x)-1
           for(const kind of ['kirara','itto','raiden','noelle']){
             if(g.team.includes(kind)&&!g.place(kind,m.row,col))break
           }
         }
         if(!q.length&&m.x<9){
           const col=[3,5,4,2,1,0].find(c=>!g.at(m.row,c)&&c+.5<m.x)
           if(col!=null)g.place('ganyu',m.row,col)
         }
         continue
       }
       // Restore fire against ranged and shielded enemies or when the front line falls.
       if((m.stationary||m.ward||m.x<6)&&!g.units.some(u=>u.row===m.row&&u.x<m.x&&u.kind==='ember')){
         const col=[0,1,2,3,4,5].find(c=>c+.5<m.x&&!g.at(m.row,c))
         if(col!=null)g.place('ember',m.row,col)
       }
       if(m.x>=7.8||m.x<1)continue
       if(m.kind==='rock'&&m.armor>200)g.place('klee',m.row,Math.floor(m.x))
       // Save Noelle's deployment cooldown for rock shields and brutes.
       if(level.roster.includes('noelle')&&['rock','brute'].includes(m.kind)&&m.armor>0&&m.x>5.5&&!g.at(m.row,5))g.place('noelle',m.row,5)
     }
   }
   g.tick(1/60)
   if(g.state!=='running')break
 }
}
function planFor(level){
  const {roster}=level
  const lanes=[...new Set(level.waves.flat().map(event=>event[1]))]
  if(roster.includes('ganyu')){
    // Two alchemists per lane fund alternating fire and frost volleys.
    const plan=lanes.map(row=>[0,'gold',row,0])
    const extra=Math.floor((level.budget-250)/50)
    for(const row of lanes.slice(0,extra))plan.push([0,'gold',row,1])
    for(const [i,row] of lanes.entries()){
      plan.push([1,'ember',row,2])
      if(i+extra<lanes.length)plan.push([1,'gold',lanes[i+extra],1])
    }
    for(const col of [3,4,5])for(const row of lanes)plan.push([1,col===4?'ember':'ganyu',row,col])
    return plan
  }
  if(!roster.includes('gold'))return lanes.map((row,i)=>[i<3?0:1,'ember',row,0])
  const plan=lanes.map(row=>[0,'gold',row,0])
  let budget=level.budget-250
  for(const row of lanes){
    plan.push([budget>=100?0:1,'ember',row,1])
    budget-=100
  }
  const support=roster.includes('lisa')?'lisa':'ember'
  // Reinforce lanes facing the opening guards before doubling up elsewhere.
  const guards=level.waves[0].filter(e=>e[2]==='guard').map(e=>e[1])
  for(const row of new Set([...guards,...lanes]))plan.push([1,support,row,2])

  for(const row of lanes)plan.push([1,'ember',row,3])
  if(roster.includes('venti'))plan.push([1,'venti',2,4],[1,'venti',1,4])
  return plan
}
module.exports={teamFor,round,planFor,play}
