'use strict'
const {heroes,enemies,elements}=Rules
let stage=Rules.stage
const field=document.querySelector('#field')
const ctx=field.getContext('2d')
ctx.scale(1.5,1.5)
const atlas=new Image()
atlas.src='assets/cast.png'
const extraAtlas=new Image()
extraAtlas.src='assets/reinforcements.png'
const guardianAtlas=new Image()
guardianAtlas.src='assets/guardians.png'
const liyueAtlas=new Image()
liyueAtlas.src='assets/liyue.png'
const liyueArt={ganyu:[16,4,610,618],xingqiu:[638,25,610,597],zhongli:[36,625,586,621],baizhu:[632,625,617,624]}
const guardianArt={
  noelle:[20,0,463,510],diluc:[520,6,497,504],phoenix:[1027,4,506,505],
  brute:[32,514,458,503],rage:[512,515,500,502],swing:[1025,519,511,499]
}
const newArt={
  lisa:[12,2,492,510],klee:[553,8,409,503],jean:[1034,5,484,507],
  venti:[33,516,437,506],rock:[505,516,506,505],bomb:[1129,591,286,340]
}
const art={
  ember:[7,0,490,522],gold:[524,7,468,515],frost:[1032,0,497,522],
  scout:[49,527,371,492],guard:[503,527,447,492],step:[1106,527,328,492]
}
const left=192, topY=218, cw=1152/stage.cols,ch=464/stage.rows
const X=x=>left+x*cw, Y=row=>topY+(row+.5)*ch
const unitScale=Math.min(1,ch/116)
const tau=2*Math.PI
function sprite(c,key,x,y,h,flip=false){
  if(key==='keqing'){
    c.save()
    c.translate(x,y-h*.5);c.scale(h/100,h/100)
    c.fillStyle='#603999';c.strokeStyle='#efdbff';c.lineWidth=3
    c.beginPath();c.arc(0,0,39,0,tau);c.fill();c.stroke()
    for(const angle of [-.72,.72]){
      c.save();c.rotate(angle)
      c.fillStyle='#fff';c.strokeStyle='#422484';c.lineWidth=2
      const sword=new Path2D('M0 -46 L7 -28 L4 16 L16 12 L12 22 L4 23 L4 37 L0 42 L-4 37 L-4 23 L-12 22 L-16 12 L-4 16 L-7 -28Z')
      c.fill(sword);c.stroke(sword)
      c.fillStyle='#b38eff';c.fill(new Path2D('M0 -40 L0 16 L4 -28Z'))
      c.restore()
    }
    c.restore();return
  }
  const sheet=liyueArt[key]?liyueAtlas:guardianArt[key]?guardianAtlas:newArt[key]?extraAtlas:atlas
  if(!sheet.naturalWidth)return
  const box=liyueArt[key]||guardianArt[key]||newArt[key]||art[key],w=h*box[2]/box[3]
  c.save();c.translate(x,y)
  if(flip)c.scale(-1,1)
  c.drawImage(sheet,...box,-w/2,-h,w,h)
  c.restore()
}
function portrait(canvas,key){
  const c=canvas.getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  c.clearRect(0,0,135,100)
  sprite(c,key,key==='ember'?56:61,key==='ember'?156:161,key==='ember'?154:163)
}
function oval(x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill()
}
function box(x,y,w,h,r,color,line,weight=2){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()
  if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke()}
}
function label(value,x,y,size,color='#fff'){
  ctx.font='bold '+size+'px "PingFang SC",sans-serif'
  ctx.textAlign='center';ctx.lineJoin='round'
  ctx.strokeStyle='#1b2944d9';ctx.lineWidth=4
  ctx.strokeText(value,x,y);ctx.fillStyle=color;ctx.fillText(value,x,y)
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#fffaca');g.addColorStop(.25,color);g.addColorStop(1,color+'00')
  oval(x,y,r,r,g)
}
function diamond(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath()
  ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.fill()
}
function board(g,selected,hover){
  box(left-4,topY-4,1160,472,18,'#4e863532','#49693281',5)
  for(let r=0;r<stage.rows;r++)for(let c=0;c<stage.cols;c++){
    const x=X(c),y=Y(r)-ch/2
    const active=hover?.row===r&&hover.col===c&&selected
    const hero=heroes[selected]
    const range=hover&&hero&&(hero.type==='bomb'
      ? Math.abs(r-hover.row)<=1&&Math.abs(c-hover.col)<=1
      : hero.type==='heal'?hover.row===r
      : Math.abs(r-hover.row)<=(['combo','meteor'].includes(hero.type)?1:0)&&c>hover.col&&c-hover.col<=hero.range)
    box(x+1,y+1,cw-2,ch-2,9,(r+c)%2?'#427f3944':'#fffca31c','#e0f39b4a',1.5)
    if(range)box(x+1,y+1,cw-2,ch-2,8,heroes[selected].color+'60')
    if(active)box(x+2,y+2,cw-4,ch-4,9,selected==='remove'?'#e5404985':'#ffffc768','#fff7ca',4)
    if(r&&c)diamond(x,y,4,'#fff7adc4')
  }
  box(left-3,topY-3,1158,470,16,'transparent','#fff8bcce',3)
  for(const x of [left,X(stage.cols)])for(const y of [topY,Y(stage.rows-.5)]){
    diamond(x,y,10,'#8a8042');diamond(x,y,8,'#fff7c7');diamond(x,y,4,'#d69845')
  }
  if(hover&&heroes[selected]&&!g.at(hover.row,hover.col)){
    ctx.globalAlpha=.66;sprite(ctx,selected,X(hover.col+.5),Y(hover.row)+41*unitScale,116*unitScale);ctx.globalAlpha=1
  }
}
const fx=[]
function effect(type,u,data){
  if(type==='hit'){
    // Combine simultaneous direct and reaction damage on each enemy.
    const previous=fx.find(f=>f.type==='hit'&&f.id===u.id&&f.t===0)
    if(previous){
      previous.data.damage+=data.damage
      previous.data.reaction??=data.reaction
      return
    }
  }
  const x=X(u.x),y=Y(u.row)
  let labelX=x+53
  if(type==='hit'){
    // Keep distinct hits readable when arrows and lightning arrive together.
    const occupied=fx.filter(f=>f.type==='hit'&&f.y===y&&f.t<.45)
    const offsets=[53,-53,122,-122]
    const free=offsets.find(dx=>occupied.every(f=>Math.abs(f.labelX-x-dx)>63))
    if(free!=null)labelX=x+free
  }
  fx.push({type,id:u.id,x,y,labelX,kind:u.kind,data,t:0})
}
function cyclone(x,y,radius,phase){
  ctx.save()
  ctx.translate(x,y)
  ctx.lineCap='round'
  for(let i=0;i<6;i++){
    const angle=phase*12+i*2.6
    ctx.beginPath()
    ctx.ellipse(0,radius*(.55-i*.26),radius*(.38+i*.12),radius*.23,0,angle,angle+4.4)
    ctx.lineWidth=radius*.11
    ctx.strokeStyle=i%2?'#d6fff7':'#20dbbfb5'
    ctx.stroke()
    diamond(Math.sin(angle)*radius,Math.cos(angle)*radius,4,'#caffef')
  }
  ctx.restore()
}
function drawBolt(x,y,endX,endY,t){
  const length=Math.hypot(endX-x,endY-y)
  const segments=Math.max(5,Math.ceil(length/24))
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(Math.atan2(endY-y,endX-x))
  ctx.beginPath()
  ctx.moveTo(0,0)
  for(let i=1;i<segments;i++){
    ctx.lineTo(length*i/segments,Math.sin(i*2.7+Math.floor(t*5))*10)
  }
  ctx.lineTo(length,0)
  ctx.lineJoin='round'
  for(const [width,color] of [[17,'#8a40ff66'],[8,'#a556ff'],[3,'#fae4ff']]){
    ctx.lineWidth=width
    ctx.strokeStyle=color
    ctx.stroke()
  }
  ctx.restore()
  glow(endX,endY,34,'#b75aff')
}
function explosion(x,y,t){
  ctx.save()
  ctx.translate(x,y)
  const radius=(1-(1-t)**4)*1.5
  ctx.scale(cw,ch)
  const gradient=ctx.createRadialGradient(0,0,0,0,0,radius+.01)
  gradient.addColorStop(0,'#fff6ae')
  gradient.addColorStop(.6,'#ffad33c0')
  gradient.addColorStop(1,'#ff421500')
  oval(0,0,radius,radius,gradient)
  ctx.strokeStyle='#fff99b'
  ctx.lineWidth=.04
  ctx.stroke()
  ctx.restore()
  for(let i=0;i<24;i++){
    const angle=i*tau/24
    diamond(x+cw*radius*Math.cos(angle),y+ch*radius*Math.sin(angle),10*(1-t),i%2?'#ff572a':'#fffab3')
  }
}
function drawFx(dt){
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i],{type,x,y,data,kind}=f
    f.t+=dt
    const t=f.t/({slash:.4,income:1.25,bolt:.24,push:.42,blast:.7}[type]??.8)
    if(t>=1){fx.splice(i,1);continue}
    ctx.save()
    ctx.globalAlpha=Math.min(1,(1-t)*3)
    if(type==='meteor'){
      const cx=X(data.x)
      sprite(ctx,kind,x,y+42,113)
      const cy=y-220*Math.max(0,1-t*4)
      glow(cx,cy,112,'#ffae26')
      diamond(cx,cy,49,'#ad6025');diamond(cx,cy,32,'#ffde76')
      if(t>.24){
        ctx.lineWidth=6;ctx.strokeStyle='#ffe0a0'
        oval(cx,y,190*t,139*t,'#ffc5333a');ctx.stroke()
      }
    }else if(type==='heal'){
      label((data.restored?'+'+Math.ceil(data.restored)+'  ':'')+'盾 +'+data.shield,x,y-36-45*t,20,'#99ffbf')
      glow(x,y,52*(1-t),'#65ed97')
    }else if(type==='cut'||type==='bloom'){
      const ice=type==='bloom'
      ctx.translate(x,y)
      ctx.strokeStyle=ice?'#b2fbff':'#dfb4ff'
      ctx.lineWidth=5
      ctx.shadowColor=ice?'#269dff':'#a117ff';ctx.shadowBlur=12
      for(let n=0;n<(ice?8:data?5:1);n++){
        ctx.rotate(.785)
        const d=ice?120*Math.min(1,t*3):60
        ctx.beginPath();ctx.moveTo(ice?0:-d,0);ctx.lineTo(d,0);ctx.stroke()
        diamond(d,0,12*(1-t),'#fff')
      }
    }else if(type==='phoenix'){
      const front=x+1400*t
      const fire=ctx.createLinearGradient(front-540,0,front,0)
      fire.addColorStop(0,'#ff360000')
      fire.addColorStop(1,'#ffb51ceb')
      box(front-540,y-24,540,48,24,fire)
      if(t<.42)sprite(ctx,'swing',x,y+44,107)
      glow(front,y,88,'#ff7118')
      sprite(ctx,'phoenix',front,y+75,168)
    }else if(type==='refresh'){
      label('护盾刷新',x,y-35-30*t,18,'#ffe484')
    }else if(type==='bolt'){
      drawBolt(x,y-8,X(data.x),Y(data.row)-8,t)
    }else if(type==='blast'){
      explosion(x,y,t)
    }else if(type==='push'){
      label('击退',x,y-22-40*t,22,'#83ffdd')
    }else if(type==='hit'){
      const r=data.reaction
      if(t<.22)glow(x,y,45*(1-t),r?'#ffbe42':'#fff49e')
      label((r?r.name+' ':'')+Number(data.damage.toFixed(2)),f.labelX,y-26-47*t,r?25:21,r?'#ffdb69':'#fff')
      if(r){
        for(let j=0;j<12;j++)diamond(x+Math.sin(j*7)*t*90,y+Math.cos(j*7)*t*75,7*(1-t),j%2?'#ffd56b':'#c6f8ff')
      }
    }else if(type==='income'){
      const doubled=data>heroes[kind].yield
      label((doubled?'双倍 ':'✦ ')+'+'+data,x,y-44-52*t,25,'#fff495')
    }else if(type==='slash'){
      ctx.translate(x,y)
      const wind=heroes[kind].element==='wind'
      for(let j=0;j<11;j++){
        const dx=(.18+j*.08)*cw*data
        const dy=Math.sin(j*2.3)*t*50
        diamond(dx,dy,10*(1-t),'#d9ffff')
      }
      ctx.scale(.8+.2*Math.min(1,t*5),.32)
      ctx.beginPath();ctx.moveTo(0,70);ctx.bezierCurveTo(cw*data*.8,146,cw*data+46,75,cw*data,-100)
      ctx.quadraticCurveTo(cw*data+44,48,0,70)
      ctx.fillStyle=wind?'#50f7bbdb':'#a4f3ffdb';ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.fill();ctx.stroke()
    }else if(type==='break')label(kind==='brute'?'狂暴':'破甲',x,y+27-20*t,21,'#ffd18e')
    else if(type==='breach')label('−1 ♥',x,y-40*t,32,'#ff8984')
    else if(type==='death'||type==='fallen'){
      for(let j=0;j<14;j++)diamond(x+Math.sin(j*7)*t*68,y+Math.cos(j*7)*t*55-27*t,7*(1-t),j%2?'#fff4bc':'#fff')
    }
    ctx.restore()
  }
}
function bar(x,y,f,color){
  box(x-34,y,68,8,4,'#202c3de6','#fff8db90',1)
  if(f>0)box(x-32,y+2,64*f,4,2,color)
}
function actor(a,clock,enemy=false,ready=false,offset=0){
  ctx.save()
  let x=X(a.x),y=Y(a.row)
  if(a.motion){
    const remaining=Math.max(0,1-(clock-a.motion.start)/a.motion.duration)**2
    x+=(X(a.motion.x)-x)*remaining
    y+=(Y(a.motion.row)-y)*remaining
  }
  ctx.translate(x+offset,y+Math.abs(offset)*.16)
  ctx.scale(unitScale,unitScale)
  paintActor(a,clock,enemy,ready)
  ctx.restore()
}
function paintActor(a,clock,enemy,ready){
  const x=0,y=0,phase=clock*3+a.id
  const arm=enemy&&a.armor>0
  const definition=enemies[a.kind]
  const form=enemy&&!arm&&definition.broken?enemies[definition.broken]:definition
  const status=a.stoneUntil>clock?'石化':a.frozenUntil>clock?'冻结':''
  const walking=!status&&enemy&&!a.biting&&Math.sin(phase*3)>0
  const key=a.enraged?'rage':enemy?(walking&&form.walk?form.walk:form.sprite):a.kind
  const size=a.kind==='brute'?131:enemy?(arm?118:101):116
  const hop=status?0:enemy?Math.abs(Math.sin(phase*2))*6:Math.sin(phase)*1.6
  const thrust=(a.biting?-1:1)*(a.biting?Math.max(0,Math.sin(clock*11))*16:Math.max(0,1-(clock-(a.actionAt??-1))*5)*15)
  oval(x,y+39,45,10,'#24332438');oval(x,y+39,31,6,'#27382250')
  if(!enemy){
    ctx.lineWidth=2.2;ctx.strokeStyle=heroes[key].color
    ctx.beginPath();ctx.ellipse(x,y+38,47,10,0,0,tau);ctx.stroke()
  }
  ctx.save()
  ctx.translate(x+thrust,y+41-hop)
  ctx.rotate(thrust*.008+(enemy&&!status?Math.sin(phase*2)*.044:0))
  if(status)ctx.filter='grayscale(1)'
  if(clock-a.hitAt<.1)ctx.filter='brightness(1.75)'
  sprite(ctx,key,0,0,size,enemy)
  ctx.restore()
  if(key==='klee'&&!ready){
    const t=Math.max(0,1-(a.next-clock)/heroes.klee.first)
    sprite(ctx,'bomb',39,20-70*Math.abs(Math.sin(2*Math.PI*t)),50)
  }
  if(key==='jean'&&!ready&&clock-a.lastAttack>heroes.jean.rest)glow(x+45,y-27,16,'#4cfcc2')
  if(a.charge!=null)glow(x+41,y-8,12+Math.min(1,(clock-a.charge)/heroes[key].windup)*30,heroes[key].color)
  if(enemy){
    if(status){
      const color=status==='冻结'?'#86eaff':'#ffbe6a'
      box(-43,-53,86,90,21,color+'52',color)
      label(status,0,22,20,color)
    }
    if(a.shocks?.length)label('ϟ',39,-22,32,'#ecacff')
    const e=enemies[a.kind]
    bar(x,y+44,(a.hp-e.critical+1)/(e.hp-e.critical+1),'#ff745b')
    if(arm)bar(x,y+36,a.armor/e.armor,a.armorBonus?'#df95ff':'#ffc651')
    if(a.aura){
      const el=elements[a.aura]
      box(x-33,y-80,66,26,13,'#182839df',el.color)
      label(el.name+' '+(Math.ceil(a.stacks*10-1e-7)/10).toFixed(1),x,y-61,16,el.color)
    }
  }else{
    const h=heroes[a.kind]
    if(a.jade>0){
      box(-54,-73,108,117,26,'#ffd54e21','#ffcb52',4)
      bar(0,27,a.jade/heroes.zhongli.jade,'#ffad29')
    }
    if(h.shield||a.shield>0){
      if(a.shield>0){
        ctx.lineWidth=3
        ctx.strokeStyle='#ffe37ddd'
        oval(0,-16,58,58,'#ffdf6717')
        ctx.stroke()
      }
      bar(0,36,Math.min(1,a.shield/(h.shield||h.hp)),'#75f7e4')
    }
    if(a.hp<h.hp)bar(x,y+45,a.hp/h.hp,'#6cffa4')
    else if(h.type==='mint'&&!ready&&a.next>clock)bar(x,y+45,1-(a.next-clock)/a.cycle,'#ffdb53')
  }
}
function draw(g,selected,hover,dt,idle){
  ctx.clearRect(0,0,1536,864)
  board(g,selected,hover)
  const ready=g.state==='ready',clock=ready?idle:g.time
  g.protection.forEach((active,row)=>{
    if(!active)return
    const x=X(-.55),y=Y(row)
    oval(x,y+35,40,9,'#33262665')
    sprite(ctx,'diluc',x,y+37+Math.sin(clock*3+row)*2,92)
  })
  for(const u of g.units)actor(u,clock,false,ready)
  // Fan out stacked sprites without changing their shared hit position.
  const stacks=new Map()
  for(const m of g.mobs){
    const key=m.row+':'+Math.round(m.x*2)
    if(!stacks.has(key))stacks.set(key,[])
    stacks.get(key).push(m)
  }
  for(const group of stacks.values()){
    const spacing=Math.min(54,112/Math.max(1,group.length-1))
    group.forEach((m,i)=>actor(m,clock,true,false,(i-(group.length-1)/2)*spacing))
  }
  for(const v of g.vortices)cyclone(X(v.x),Y(v.row),62,g.time-v.start)
  for(const a of g.arrows){
    const x=X(a.x)+18,y=Y(a.row)-7
    if(heroes[a.kind].element==='wind'){
      cyclone(x,y,28,g.time)
      continue
    }
    const trail=ctx.createLinearGradient(x-85,y,x,y)
    const tint=heroes[a.kind].color
    trail.addColorStop(0,tint+'00');trail.addColorStop(1,tint)
    if(a.kind==='xingqiu')box(x-45,y-14,6,28,3,'#c4ffff')
    box(x-85,y-5,90,10,5,trail)
    glow(x,y,28,tint)
    box(x-59,y-2,62,4,2,'#ffffff')
    ctx.beginPath();ctx.moveTo(x+16,y);ctx.lineTo(x-7,y-9);ctx.lineTo(x-2,y);ctx.lineTo(x-7,y+9)
    ctx.fillStyle='#fff';ctx.fill()
    for(let j=0;j<4;j++)diamond(x-19*j,y+Math.sin(clock*20+j*4)*9,3,tint)
  }
  drawFx(dt)
}
