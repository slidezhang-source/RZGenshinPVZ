const {Game}=require('../engine')
function round(rng,plan,log=false,level){
 let g=new Game((type,u,data)=>{if(log&&['breach','wave','fallen'].includes(type))console.log(Math.round(g.time),type,u?.row,u?.kind,data)},rng,level)
 play(g,plan,level)
 return [g.state,g.kills,g.melts,g.money,Math.floor(g.time)]
}
function play(g,plan,level){
 const q=plan.slice()
 for(let i=0;i<60*400;i++){
   while(q.length&&q[0][0]<=g.time){
     if(g.at(q[0][2],q[0][3])){q.shift();continue}
     if(g.place(...q[0].slice(1)))break
     q.shift()
   }
   if(!i)g.start()
   if(i%60===0&&level.roster.includes('klee')){
     for(const m of g.mobs){
       if(m.x>=7.8||m.x<1)continue
       if(m.kind==='rock'&&m.armor>200)g.place('klee',m.row,Math.floor(m.x))
       if(level.roster.includes('noelle')&&m.armor>0&&m.x>5.5&&!g.at(m.row,5))g.place('noelle',m.row,5)
     }
   }
   g.tick(1/60)
   if(g.state!=='running')break
 }
}
function planFor(level){
  const lanes=[...new Set(level.waves.flat().map(event=>event[1]))]
  if(!level.roster.includes('gold'))return lanes.map((row,i)=>[i<3?0:1,'ember',row,0])
  const plan=lanes.map(row=>[0,'gold',row,0])
  let budget=level.budget-250
  for(const row of lanes){
    plan.push([budget>=100?0:1,'ember',row,1])
    budget-=100
  }
  const support=level.roster.includes('lisa')?'lisa':'ember'
  for(const row of lanes)plan.push([1,support,row,2])

  for(const row of lanes)plan.push([1,'ember',row,3])
  if(level.roster.includes('venti'))plan.push([1,'venti',2,4],[1,'venti',1,4])
  return plan
}
module.exports={round,planFor,play}
