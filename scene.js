'use strict'
const {heroes,enemies,elements}=Rules
let stage=Rules.stage
const field=document.querySelector('#field')
const ctx=field.getContext('2d')
ctx.scale(1.5,1.5)
const atlas=new Image()
atlas.src='assets/runtime/units/cast.png'
const extraAtlas=new Image()
extraAtlas.src='assets/runtime/units/reinforcements.png'
const guardianAtlas=new Image()
guardianAtlas.src='assets/runtime/units/guardians.png'
const liyueAtlas=new Image()
liyueAtlas.src='assets/runtime/units/liyue.png'
const ningguangArt=new Image()
ningguangArt.src='assets/runtime/units/ningguang.png'
const keqingArt=new Image()
keqingArt.src='assets/runtime/units/keqing.png'
const hutaoArt=new Image()
hutaoArt.src='assets/runtime/units/hutao.png'
const xianyunArt=new Image()
xianyunArt.src='assets/runtime/units/xianyun.png'
const craneArt=new Image()
craneArt.src='assets/runtime/summons/crane.png'
const sakuraArt=new Image()
sakuraArt.src='assets/runtime/summons/sakura.png'
const xiaoArt=new Image()
xiaoArt.src='assets/runtime/units/xiao.png'
const meteorArt=new Image()
meteorArt.src='assets/runtime/effects/zhongli-meteor.png'
const fatuiAtlas=new Image()
fatuiAtlas.src='assets/runtime/units/fatui.png'
// These enemies already face left. Each row uses its own ground anchor.
// Entries are [left, top, width, height, horizontal pivot, optional scale].
const fatuiFrames={
  musketeer:[[12,5,295,332,.63],[25,338,290,312,.54],[6,659,302,286,.60,.91]],
  cicinMage:[[360,3,275,337,.53],[348,341,270,305,.54],[322,659,318,285,.50,.91]],
  cryoGunner:[[637,38,331,305,.55],[629,349,336,304,.56],[640,665,317,281,.58,.92]],
  hammer:[[995,38,328,304,.43],[980,346,330,307,.44],[958,662,339,300,.63,.93]],
  cicin:[[1324,124,293,127,.48],[1324,365,268,191,.48],[1304,733,301,162,.48]]
}
function fatuiPose(c,key,frame,x,y,size,portrait=false){
  if(!fatuiAtlas.naturalWidth)return
  const [sx,sy,sw,sh,pivot,scale=1]=fatuiFrames[key][frame]
  const flying=key==='cicin'
  const ratio=portrait?size/Math.max(sw,sh):flying?size/sw:size*scale/sh
  const w=sw*ratio,h=sh*ratio
  c.drawImage(fatuiAtlas,sx,sy,sw,sh,x-w*(portrait ? .5 : pivot),y-(flying||portrait?h/2:h),w,h)
}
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
const islandSheets={}
for(const [key,path] of Object.entries({
  dori:'assets/runtime/sumeru/dori.webp',
  sumeruUnits:'assets/runtime/sumeru/heroes.webp',sumeruMobs:'assets/runtime/sumeru/enemies.webp',
  abyssMobs:'assets/runtime/natlan/abyss.png',
  natlanMobs:'assets/runtime/natlan/enemies.webp',
  natlanUnits:'assets/runtime/natlan/heroes.png',
  skirk:'assets/runtime/natlan/skirk.png',
  fontaineMobs:'assets/runtime/fontaine/enemies.webp',
  fontaineUnits:'assets/runtime/fontaine/heroes.png',salon:'assets/runtime/fontaine/salon-members.png',
  'thoma':'assets/runtime/units/thoma.png',
  'yoimiya':'assets/runtime/units/yoimiya.png',
  'ayaka':'assets/runtime/units/ayaka.png',
  'ayato':'assets/runtime/units/ayato.png',
  'yae':'assets/runtime/units/yae.png',
  'itto':'assets/runtime/units/itto.png',
  'sara':'assets/runtime/units/sara.png',
  'raiden':'assets/runtime/units/raiden.png',
  'kokomi':'assets/runtime/units/kokomi.png',
  'nobushi':'assets/runtime/inazuma-enemies/nobushi.png',
  'kairagi':'assets/runtime/inazuma-enemies/kairagi.png',
  'sentinels':'assets/runtime/inazuma-enemies/sentinels.png',
  'specters-a':'assets/runtime/inazuma-enemies/specters-a.png',
  'specters-b':'assets/runtime/inazuma-enemies/specters-b.png'
})){
  const img=islandSheets[key]=new Image()
  img.src=path
}
const islandArt={
  ...Rules.natlanArt,
  kinich:{"sheet":"natlanUnits","frames":[[53,5,195,290]],"pivot":[0.5,0.5]},
  kachina:{"sheet":"natlanUnits","frames":[[361,5,178,290]],"pivot":[0.5,0.5]},
  mualani:{"sheet":"natlanUnits","frames":[[654,5,193,290]],"pivot":[0.5,0.5]},
  xilonen:{"sheet":"natlanUnits","frames":[[34,305,232,290]],"pivot":[0.5,0.5]},
  mavuika:{"sheet":"natlanUnits","frames":[[351,305,198,290]],"pivot":[0.5,0.5]},
  ororon:{"sheet":"natlanUnits","frames":[[647,305,206,290]],"pivot":[0.5,0.5]},
  citlali:{"sheet":"natlanUnits","frames":[[51,605,198,290]],"pivot":[0.5,0.5]},
  iansan:{"sheet":"natlanUnits","frames":[[343,605,214,290]],"pivot":[0.5,0.5]},
  chasca:{"sheet":"natlanUnits","frames":[[651,605,198,290]],"pivot":[0.5,0.5]},
  skirk:{sheet:'skirk',frames:[[0,0,219,300]],pivot:[.5,.5]},
  tighnari:{sheet:'sumeruUnits',frames:[[0,0,188,294]],pivot:[.5,.5]},
  nilou:{sheet:'sumeruUnits',frames:[[340,0,179,294]],pivot:[.5,.5]},
  dori:{sheet:'dori',frames:[[0,0,200,294]],pivot:[.5,.5]},
  candace:{sheet:'sumeruUnits',frames:[[680,0,225,294]],pivot:[.5,.5]},
  wanderer:{sheet:'sumeruUnits',frames:[[0,300,194,294]],pivot:[.5,.5]},
  faruzan:{sheet:'sumeruUnits',frames:[[340,300,224,294]],pivot:[.5,.5]},
  cyno:{sheet:'sumeruUnits',frames:[[680,300,194,294]],pivot:[.5,.5]},
  dehya:{sheet:'sumeruUnits',frames:[[0,600,215,294]],pivot:[.5,.5]},
  alhaitham:{sheet:'sumeruUnits',frames:[[340,600,172,294]],pivot:[.5,.5]},
  nahida:{sheet:'sumeruUnits',frames:[[680,600,191,294]],pivot:[.5,.5]},
  lyney:{sheet:'fontaineUnits',frames:[[80,3,180,294]],pivot:[.5,.5]},
  sigewinne:{sheet:'fontaineUnits',frames:[[447,3,126,294]],pivot:[.5,.5]},
  chevreuse:{sheet:'fontaineUnits',frames:[[748,3,204,294]],pivot:[.5,.5]},
  navia:{sheet:'fontaineUnits',frames:[[81,303,178,294]],pivot:[.5,.5]},
  charlotte:{sheet:'fontaineUnits',frames:[[450,303,120,294]],pivot:[.5,.5]},
  furina:{sheet:'fontaineUnits',frames:[[760,303,181,294]],pivot:[.5,.5]},
  clorinde:{sheet:'fontaineUnits',frames:[[67,603,206,294]],pivot:[.5,.5]},
  arlecchino:{sheet:'fontaineUnits',frames:[[388,603,244,294]],pivot:[.5,.5]},
  neuvillette:{sheet:'fontaineUnits',frames:[[782,603,135,294]],pivot:[.5,.5]},
  bubbleFoal:{sheet:'fontaineMobs',frames:[[0,0,205,294],[340,0,329,294]],pivot:[.5,0.55]},
  shellCrab:{sheet:'fontaineMobs',frames:[[680,0,330,294],[1020,0,334,248]],pivot:[.5,0.58]},
  ballOctopus:{sheet:'fontaineMobs',frames:[[0,300,230,294],[340,300,334,243]],pivot:[.5,0.62]},
  bubbleStallion:{sheet:'fontaineMobs',frames:[[680,300,159,294],[1020,300,257,294]],pivot:[.5,0.64]},
  galeRogue:{sheet:'fontaineMobs',frames:[[0,600,309,294],[340,600,334,269]],pivot:[.5,0.58]},
  tideRogue:{sheet:'fontaineMobs',frames:[[680,600,302,294],[1020,600,328,294]],pivot:[.5,0.55]},
  taintedSpout:{sheet:'fontaineMobs',frames:[[0,900,273,294],[340,900,334,291]],pivot:[.5,0.62]},
  taintedCrusher:{sheet:'fontaineMobs',frames:[[680,900,311,294],[1020,900,334,199]],pivot:[.5,0.64]},
  recordHound:{sheet:'fontaineMobs',frames:[[0,1200,324,294],[340,1200,334,211]],pivot:[.5,0.56]},
  clockAmp:{sheet:'fontaineMobs',frames:[[680,1200,267,294],[1020,1200,297,294]],pivot:[.5,0.55]},
  geoProbe:{sheet:'fontaineMobs',frames:[[0,1500,283,294],[340,1500,334,237]],pivot:[.5,0.58]},
  builderMek:{sheet:'fontaineMobs',frames:[[680,1500,266,294],[1020,1500,330,294]],pivot:[.5,0.65]},
  assaultMek:{sheet:'fontaineMobs',frames:[[0,1800,196,294],[340,1800,334,236]],pivot:[.5,0.64]},
  suppressionMek:{sheet:'fontaineMobs',frames:[[680,1800,229,294],[1020,1800,334,237]],pivot:[.5,0.64]},
  annihilationMek:{sheet:'fontaineMobs',frames:[[0,2100,170,294],[340,2100,334,221]],pivot:[.5,0.66]},
  boneVulture:{sheet:'sumeruMobs',frames:[[0,0,316,294],[340,0,334,257]],pivot:[.5,.5]},
  boneScorpion:{sheet:'sumeruMobs',frames:[[680,0,334,289],[1020,0,334,232]],pivot:[.5,.5]},
  boneSerpent:{sheet:'sumeruMobs',frames:[[0,300,179,294],[340,300,334,229]],pivot:[.5,.5]},
  boneCroc:{sheet:'sumeruMobs',frames:[[680,300,334,258],[1020,300,334,226]],pivot:[.5,.5]},
  boneFang:{sheet:'sumeruMobs',frames:[[0,600,334,267],[340,600,334,202]],pivot:[.5,.5]},
  scorchNarrator:{sheet:'sumeruMobs',frames:[[680,600,276,294],[1020,600,326,294]],pivot:[.5,.5]},
  galeHuntress:{sheet:'sumeruMobs',frames:[[0,900,306,294],[340,900,310,294]],pivot:[.5,.5]},
  stoneEnchanter:{sheet:'sumeruMobs',frames:[[680,900,236,294],[1020,900,334,254]],pivot:[.5,.5]},
  leafDancer:{sheet:'sumeruMobs',frames:[[0,1200,203,294],[340,1200,334,259]],pivot:[.5,.5]},
  sporeLeaf:{sheet:'sumeruMobs',frames:[[680,1200,322,294],[1020,1200,334,229]],pivot:[.5,.5]},
  sporeGale:{sheet:'sumeruMobs',frames:[[0,1500,334,294],[340,1500,334,221]],pivot:[.5,.5]},
  sporeTide:{sheet:'sumeruMobs',frames:[[680,1500,301,294],[1020,1500,334,233]],pivot:[.5,.5]},
  stretchGale:{sheet:'sumeruMobs',frames:[[0,1800,274,294],[340,1800,334,252]],pivot:[.5,.5]},
  stretchFlare:{sheet:'sumeruMobs',frames:[[680,1800,230,294],[1020,1800,334,266]],pivot:[.5,.5]},
  stretchVolt:{sheet:'sumeruMobs',frames:[[0,2100,244,294],[340,2100,334,284]],pivot:[.5,.5]},
  stretchStone:{sheet:'sumeruMobs',frames:[[680,2100,239,294],[1020,2100,334,291]],pivot:[.5,.5]},
  thoma:{sheet:'thoma',frames:[[68,52,458,682],[613,68,704,663]],pivot:[.5,.4]},
  yoimiya:{sheet:'yoimiya',frames:[[140,40,415,690],[751,50,529,679]],pivot:[.5,.4]},
  ayaka:{sheet:'ayaka',frames:[[121,49,433,685],[709,49,569,681]],pivot:[.5,.4]},
  ayato:{sheet:'ayato',frames:[[44,85,523,650],[612,115,677,620]],pivot:[.5,.4]},
  yae:{sheet:'yae',frames:[[65,33,472,702],[696,37,607,697]],pivot:[.5,.4]},
  itto:{sheet:'itto',frames:[[135,60,502,677],[643,86,667,638]],pivot:[.5,.4]},
  sara:{sheet:'sara',frames:[[124,43,484,690],[684,60,609,672]],pivot:[.5,.4]},
  raiden:{sheet:'raiden',frames:[[140,74,450,660],[696,73,572,661]],pivot:[.5,.4]},
  kokomi:{sheet:'kokomi',frames:[[20,20,303,399],[520,20,439,382]],pivot:[.62,.42]},
  'jintou':{sheet:'nobushi',frames:[[103,5,382,565],[4,575,561,445]],pivot:[0.53,0.62],mask:new Path2D('M4 575 H565 V672 H521 V835 H565 V1020 H4Z')},
  'hitsuke':{sheet:'nobushi',frames:[[628,51,321,519],[524,592,510,429]],pivot:[0.47,0.68],mask:new Path2D('M524 592 H1034 V1021 H583 V868 H524Z')},
  'kikou':{sheet:'nobushi',frames:[[1132,83,301,490],[1035,622,477,399]],pivot:[0.46,0.68]},
  'enwai':{sheet:'kairagi',frames:[[31,26,539,634],[4,717,597,502]],pivot:[0.63,0.66],mask:new Path2D('M4 717 H601 V936 H567 V1050 H601 V1219 H4Z')},
  'raikou':{sheet:'kairagi',frames:[[742,15,409,647],[574,699,669,515]],pivot:[0.49,0.66],mask:new Path2D('M574 699 H1243 V1214 H608 V1047 H574Z')},
  'scout-machine':{sheet:'sentinels',frames:[[57,60,414,429],[30,519,437,431]],pivot:[0.49,0.48]},
  'destroyer':{sheet:'sentinels',frames:[[559,14,359,485],[474,522,450,481]],pivot:[0.51,0.68]},
  'defender':{sheet:'sentinels',frames:[[975,108,549,385],[982,553,533,437]],pivot:[0.52,0.52]},
  'pyro':{sheet:'specters-a',frames:[[54,43,397,366],[12,472,430,348]],pivot:[0.5,0.58]},
  'hydro':{sheet:'specters-a',frames:[[485,54,390,355],[457,481,422,339]],pivot:[0.5,0.58]},
  'electro':{sheet:'specters-a',frames:[[908,15,410,407],[884,438,433,393]],pivot:[0.5,0.58]},
  'cryo':{sheet:'specters-a',frames:[[1357,18,397,401],[1322,454,449,372]],pivot:[0.5,0.58]},
  'anemo':{sheet:'specters-b',frames:[[80,22,447,437],[10,549,502,403]],pivot:[0.5,0.58]},
  'geo':{sheet:'specters-b',frames:[[584,22,427,438],[513,549,501,407]],pivot:[0.5,0.58]},
  'dendro':{sheet:'specters-b',frames:[[1080,23,444,425],[1017,555,516,397]],pivot:[0.5,0.58]}
}
function islandPose(c,key,active,x,y,height,maxWidth=Infinity,center=false){
  const {sheet,frames,pivot,mask}=islandArt[key]
  const img=islandSheets[sheet]
  if(!img.naturalWidth)return
  const n=active?1:0,[sx,sy,w,h]=frames[n]
  const scale=Math.min(height/h,maxWidth/w)
  c.save()
  c.translate(x-w*scale*(center?.5:pivot[n]),y-h*scale)
  c.scale(scale,scale)
  c.translate(-sx,-sy)
  if(active&&mask)c.clip(mask)
  c.drawImage(img,sx,sy,w,h,sx,sy,w,h)
  c.restore()
}
const guardHomeX=-.55
const left=192, topY=218, cw=1152/stage.cols,ch=464/stage.rows
const X=x=>left+x*cw, Y=row=>topY+(row+.5)*ch
const unitScale=Math.min(1,ch/116)
const tau=2*Math.PI
function sprite(c,key,x,y,h,flip=false){
  if(islandArt[key])return islandPose(c,key,false,x,y,h)
  if(fatuiFrames[key])return fatuiPose(c,key,0,x,y,h)
  let sheet=atlas
  if(key==='ningguang')sheet=ningguangArt
  else if(key==='keqing')sheet=keqingArt
  else if(key==='hutao')sheet=hutaoArt
  else if(key==='xianyun')sheet=xianyunArt
  else if(key==='crane')sheet=craneArt
  else if(key==='sakura')sheet=sakuraArt
  else if(key==='xiao')sheet=xiaoArt
  else if(liyueArt[key])sheet=liyueAtlas
  else if(guardianArt[key])sheet=guardianAtlas
  else if(newArt[key])sheet=extraAtlas
  if(!sheet.naturalWidth)return
  const box=sheet===ningguangArt?[100,6,700,878]
    : sheet===hutaoArt?[5,5,615,875]
    : sheet===xianyunArt?[112,29,457,703]
    : sheet===xiaoArt?[64,44,549,689]
    : sheet===keqingArt||sheet===craneArt||sheet===sakuraArt?[0,0,sheet.naturalWidth,sheet.naturalHeight]
    : liyueArt[key]||guardianArt[key]||newArt[key]||art[key]
  const w=h*box[2]/box[3]
  const pivot=key==='xianyun'?.56:key==='xiao'?.55:.5
  c.save();c.translate(x,y)
  if(flip)c.scale(-1,1)
  c.drawImage(sheet,...box,-w*pivot,-h,w,h)
  c.restore()
}
function portrait(canvas,key){
  const c=canvas.getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  c.clearRect(0,0,135,100)
  if(islandArt[key])islandPose(c,key,false,67,168,166,155,true)
  else if(key==='keqing')sprite(c,key,55,134,136)
  else if(key==='hutao')sprite(c,key,54,146,154)
  else if(key==='ember')sprite(c,key,56,156,154)
  else if(key==='xianyun')sprite(c,key,63,164,164)
  else if(key==='xiao')sprite(c,key,63,169,168)
  else sprite(c,key,61,161,163)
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
const BOARD_THEMES={
  mond:{top:'#104a4036',mid:'#24665216',bot:'#0f443e38',a:'#104a4034',b:'#f4ffe016',grid:'#f8dfab44',star:'#fff5c8d8',border:'#fff2bfbd',accent:'#6be8c8'},
  liyue:{top:'#78442436',mid:'#ffd69816',bot:'#7544313a',a:'#78442432',b:'#fff0c618',grid:'#ffe0984c',star:'#ffefb8de',border:'#ffe6b2bd',accent:'#f5be5b'},
  inazuma:{top:'#2e1e5244',mid:'#5648711c',bot:'#2b1d4e46',a:'#2e1e5242',b:'#f2e2ff1a',grid:'#dab0ff4d',star:'#f3dfffde',border:'#e3c7ffbc',accent:'#c792ff'},
  forest:{top:'#1652363a',mid:'#3a7a4218',bot:'#1246323c',a:'#16523638',b:'#dcffc41a',grid:'#c4f09c4a',star:'#e8ffcade',border:'#d9f5b8bc',accent:'#9cde59'},
  desert:{top:'#8a562234',mid:'#e8b66418',bot:'#7a491e3a',a:'#8a562232',b:'#ffecba1a',grid:'#ffde9454',star:'#fff3c4e6',border:'#ffe3a8c4',accent:'#eab45a'},
  natlan:{top:'#57252a45',mid:'#9e461a14',bot:'#65263255',a:'#70282140',b:'#fff6cd21',grid:'#ffe49975',star:'#fff9bc',border:'#ffddb6ca',accent:'#ffae55'},
  fontaine:{top:'#102a5244',mid:'#326ab01a',bot:'#0e244644',a:'#102a523c',b:'#d8eeff18',grid:'#9bd2ff4c',star:'#e8f7ffe6',border:'#d6ebffb8',accent:'#7bc8ff'}
}
function getBoardTheme(s){
  if(s.region==='sumeru')return BOARD_THEMES[s.scene==='desert'?'desert':'forest']
  return BOARD_THEMES[s.region]||BOARD_THEMES.mond
}
function drawBoardGuides(theme,right,bottom,rows,firstLane=null){
  ctx.save()
  const guardLine=ctx.createLinearGradient(0,topY,0,bottom)
  guardLine.addColorStop(0,'transparent')
  guardLine.addColorStop(.5,theme.accent+'8c')
  guardLine.addColorStop(1,'transparent')
  ctx.strokeStyle=guardLine
  ctx.lineWidth=2.4
  ctx.beginPath()
  ctx.moveTo(left-2,topY+10)
  ctx.lineTo(left-2,bottom-10)
  ctx.stroke()
  ctx.lineJoin='round'
  ctx.lineCap='round'
  for(let r=0;r<rows;r++){
    const cy=Y(r),lit=firstLane===r
    ctx.strokeStyle=lit?'#ffe59c':'rgba(255,235,190,.48)'
    ctx.lineWidth=lit?2.8:1.9
    ctx.beginPath()
    ctx.moveTo(right+16,cy-7)
    ctx.lineTo(right+9,cy)
    ctx.lineTo(right+16,cy+7)
    ctx.stroke()
    ctx.globalAlpha=lit?.9:.5
    ctx.beginPath()
    ctx.moveTo(right+23,cy-5)
    ctx.lineTo(right+18,cy)
    ctx.lineTo(right+23,cy+5)
    ctx.stroke()
    ctx.globalAlpha=1
  }
  ctx.restore()
}
function board(g,selected,hover){
  const theme=getBoardTheme(g.stage)
  const right=X(stage.cols),bottom=topY+ch*stage.rows
  const removing=selected==='remove'&&hover&&g.at(hover.row,hover.col)
  const burst=g.state==='running'&&removing?.kind==='raiden'
  const upgrade=selected==='mavuika'&&g.units.find(u=>u.kind==='mavuika'&&u.hp>0)
  const caster=heroes[selected]?.recast&&g.units.find(u=>u.kind===selected&&u.hp>0)
  const base=ctx.createLinearGradient(0,topY,0,bottom)
  base.addColorStop(0,theme.top)
  base.addColorStop(.55,theme.mid)
  base.addColorStop(1,theme.bot)
  box(left-4,topY-4,right-left+8,bottom-topY+8,7,base,'#0e243052',3)
  const jelly=hover&&heroes[selected]?.jelly&&IslandBattle.jellyCenter(g,{row:hover.row,x:hover.col+.5})
  for(let r=0;r<stage.rows;r++)for(let c=0;c<stage.cols;c++){
    const x=X(c),y=Y(r)-ch/2
    const active=hover?.row===r&&hover.col===c&&selected
    const hero=heroes[selected]
    const melee=hero&&['combo','cleave','club','torrent','resolve','snow','dance','spear','punch','bondSlash','navia'].includes(hero.type)
    const offset=hover?c-hover.col:0
    const range=!upgrade&&!caster&&hover&&hero&&(hero.natlanKit?NatlanFX.range(selected,hover,r,offset):hero.type==='mark'?true:hero.type==='shrine'||hero.type==='judge'?Math.abs(r-hover.row)<=1
      : hero.type==='flame'?r===hover.row
      : hero.type==='crane'
      ? Math.abs(r-hover.row)<=hero.rowRange
      : ['bomb','meteor','mirrors','snapshot','salon'].includes(hero.type)
      ? Math.abs(r-hover.row)<=1&&Math.abs(offset)<=1
      : hero.type==='heal'?hover.row===r
      : Math.abs(r-hover.row)<=(hero.type==='combo'?1:0)&&
        (melee?offset>=0&&offset<hero.range+.5:offset>0&&offset<=hero.range))
    const dark=(r+c)%2
    const tile=dark?theme.a:theme.b
    box(x,y,cw,ch,0,tile,theme.grid,1)
    if(range){
      const start=melee&&offset===0 ? .5 : 0
      const end=melee?Math.min(1,hero.range+.5-offset):1
      box(x+cw*start+1,y+1,cw*(end-start)-2,ch-2,8,hero.color+'56')
    }
    if(hero?.rearRate&&c<2&&(!hero.bonusRegion||g.stage.region===hero.bonusRegion))box(x+2,y+2,cw-4,ch-4,8,'#ffc44134','#ffedac',2)
    if(hover&&['faruzan','dehya','nilou','candace','chevreuse','furina'].includes(selected)&&Math.abs(r-hover.row)<=1&&Math.abs(offset)<=1)
      box(x+2,y+2,cw-4,ch-4,7,hero.color+'26',hero.color+'a8',2)
    if(hover&&selected==='sigewinne'&&Math.abs(r-hover.row)<=1)box(x+2,y+2,cw-4,ch-4,7,'#7bc8ff18','#96dcff66',1)
    if(caster&&Math.abs(r-caster.row)<=1&&Math.abs(c-caster.col)<=1)
      box(x+2,y+2,cw-4,ch-4,7,'#239af55c','#b9faff',2)
    if(!caster&&hover&&selected==='neuvillette'&&Math.abs(r-hover.row)<=2&&Math.abs(offset)<=2)box(x+2,y+2,cw-4,ch-4,7,'#3898ff28','#8ad4ffaa',2)
    if(g.state==='running'&&removing?.kind==='zhongli'&&Math.abs(r-hover.row)<=1&&Math.abs(offset)<=1)
      box(x+2,y+2,cw-4,ch-4,8,'#ffac204d','#ffe388',2)
    if(g.state==='running'&&removing?.kind==='skirk'&&NatlanBattle.inStarfall(removing,{row:r,x:c+.5}))
      box(x+2,y+2,cw-4,ch-4,8,'#705dff66','#a6faff',2)
    if(hover&&hero?.jelly&&Math.abs(r-hover.row)<=1)box(x+2,y+2,cw-4,ch-4,7,'#72ffce18','#82f7dc62',1)
    if(upgrade&&upgrade.col===c&&upgrade.row===r){
      box(x+2,y+2,cw-4,ch-4,8,'#ff832855','#fff088',3)
      label('强化 +25%',x+cw/2,y+18,16,'#fff1a5')
    }
    if(active){
      const existing=hero&&hero.type!=='bomb'&&g.at(r,c)
      const occupied=upgrade&&upgrade!==existing||existing&&existing!==caster&&!(hero.tags?.includes('终结技')&&existing.kind===selected)
      const fill=selected==='remove'?'#e5404985':occupied?'#e5404948':'#ffffc75e'
      const edge=selected==='remove'||occupied?'#ff9d95':'#fff7ca'
      box(x+2,y+2,cw-4,ch-4,9,fill,edge,3.4)
    }
    if(burst&&removing.wishes===heroes.raiden.capacity&&offset>=1&&offset<=heroes.raiden.columns)box(x+2,y+2,cw-4,ch-4,8,'#ad65ff73','#e7cbff',2)
    if(burst&&r===hover.row)box(x+2,y+2,cw-4,ch-4,8,'#c08aff77','#fff1ff',2)
    if(r&&c)diamond(x,y,2.8,theme.star)
  }
  if(g.state==='running'&&(removing?.kind==='mavuika'||removing?.kind==='arlecchino')){
    const isMav=removing.kind==='mavuika'
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,topY,right-left,bottom-topY)
    ctx.clip()
    ctx.beginPath()
    ctx.ellipse(X(removing.x),Y(removing.row),2*cw,2*ch,0,0,tau)
    ctx.fillStyle=isMav?'#ff651742':'#ff385042'
    ctx.fill()
    ctx.strokeStyle=isMav?'#ffcd76':'#ff9ea8'
    ctx.lineWidth=2.4
    ctx.stroke()
    ctx.restore()
  }
  if(typeof inspectedUnit!=='undefined'&&inspectedUnit&&!inspectedUnit.dead&&g.units.includes(inspectedUnit)){
    const ix=X(inspectedUnit.x),iy=Y(inspectedUnit.row)
    ctx.save()
    ctx.strokeStyle='#ffe7a6d9'
    ctx.lineWidth=2.4
    ctx.beginPath()
    ctx.ellipse(ix,iy+29*unitScale,38*unitScale,13*unitScale,0,0,tau)
    ctx.stroke()
    ctx.restore()
  }
  if(jelly)jellyArea(jelly,0)
  const firstLane=g.state==='running'&&!g.wave?g.stage.waves[0][0][1]:null
  drawBoardGuides(theme,right,bottom,stage.rows,firstLane)
  box(left-2,topY-2,right-left+4,bottom-topY+4,5,'transparent',theme.border,1.8)
  for(const x of [left,right])for(const y of [topY,bottom]){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(x===left?1:-1,y===topY?1:-1)
    ctx.beginPath()
    ctx.moveTo(0,40);ctx.lineTo(0,15);ctx.lineTo(15,0);ctx.lineTo(40,0)
    ctx.strokeStyle='#fff2bb';ctx.lineWidth=2.1;ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(5,28);ctx.lineTo(5,16);ctx.lineTo(16,5);ctx.lineTo(28,5)
    ctx.strokeStyle=theme.accent+'9e';ctx.lineWidth=1.1;ctx.stroke()
    diamond(0,0,8.5,'#14333d');diamond(0,0,6.2,'#ffe4a2');diamond(0,0,2.8,'#ad803d')
    ctx.restore()
  }
  if(!upgrade&&!caster&&hover&&heroes[selected]&&!g.at(hover.row,hover.col)){
    ctx.save()
    ctx.globalAlpha=.68
    const form=selected==='mavuika'?(hover.col<heroes.mavuika.rear?'焚曜':'驰轮'):'待机'
    battlePose(selected,form,116*unitScale,X(hover.col+.5),Y(hover.row)+41*unitScale)
    ctx.restore()
  }
}

// Only the active party needs decoded combat sheets. All poses share a ground
// anchor and scale, so a crouch does not grow to the height of a standing pose.
const battleImages=new Map()
function battleImage(kind){
  if(!battleImages.has(kind)){
    const image=new Image()
    image.src=poseAtlas.sheets[kind].src
    battleImages.set(kind,image)
  }
  return battleImages.get(kind)
}
function preparePoses(team,guard){
  const active=new Set(team)
  if(guard)active.add(guard)
  for(const key of battleImages.keys())if(!active.has(key))battleImages.delete(key)
  for(const key of active)battleImage(key)
}
const poseHeight=207 // 414 px standing height in the source art at half resolution
function battlePose(kind,action,height=116,x=0,y=0){
  const image=battleImage(kind)
  if(!image.naturalWidth)return sprite(ctx,kind,x,y,height)
  const {width,height:frameHeight,pivot,sheets}=poseAtlas
  const frames=sheets[kind].frames
  const [sx,sy]=frames[action]||frames.普攻||frames.待机||frames.驻守||Object.values(frames)[0]
  const k=height/poseHeight
  ctx.drawImage(image,sx,sy,width,frameHeight,x-pivot[0]*k,y-pivot[1]*k,width*k,frameHeight*k)
}
function releaseOffset(kind,action,height=116){
  const frames=poseAtlas.sheets[kind]?.frames||{}
  const [,,x=72,y=-100]=frames[action]||frames.普攻||frames.待机||frames.驻守||Object.values(frames)[0]||[]
  return [x*height/poseHeight,y*height/poseHeight]
}
const strikeSheet=new Image()
strikeSheet.src='assets/runtime/units/strikes.png'
const preloadImages=[atlas,extraAtlas,guardianAtlas,liyueAtlas,ningguangArt,keqingArt,hutaoArt,xianyunArt,craneArt,sakuraArt,xiaoArt,meteorArt,fatuiAtlas,strikeSheet,...Object.values(islandSheets)]
const strikes={
  scout:[86,20,229,320,.5], guard:[375,22,312,318,.55],
  rock:[776,24,292,317,.51], brute:[1107,9,335,335,.51],
  scoutHit:[23,387,311,300,.44], guardHit:[372,393,342,304,.39],
  rockHit:[727,396,354,281,.42], bruteHit:[1090,385,356,298,.48],
  rage:[9,716,346,364,.52], rageHit:[366,737,389,341,.43],
}

function enemyPose(key,height){
  const sheet=strikeSheet
  const [sx,sy,sw,sh,pivot]=strikes[key]
  if(!sheet.naturalWidth){
    sprite(ctx,key.replace(/Hit$/,''),0,0,height,true)
    return
  }
  const width=height*sw/sh
  ctx.save()
  ctx.scale(-1,1)
  ctx.drawImage(sheet,sx,sy,sw,sh,-width*pivot,-height,width,height)
  ctx.restore()
}

let animationTime=0
const poses=new WeakMap()
function motionOf(unit){
  if(!poses.has(unit)){
    poses.set(unit,{cast:-10,hit:-10,entry:-10,contact:null})
  }
  return poses.get(unit)
}

function bar(y,fraction,color){
  box(-34,y,68,7,3.5,'#19243bef','#fff8dba8',1)
  if(fraction<=0)return
  const width=Math.min(1,fraction)*64
  box(-32,y+1.5,width,4,2,color)
  box(-32,y+1.5,width,1.4,.7,'#ffffff66')
}

function groundShadow(lift,width){
  const radius=width*(1-Math.min(.4,Math.max(0,lift)/100))
  oval(0,39,radius,10,'#2534213d')
  oval(0,39,radius*.72,7,'#172d2b55')
}

function drawHero(u,g,poseTime){
  const h=heroes[u.kind]
  const motion=motionOf(u)
  const elapsed=animationTime-motion.cast
  const entering=clamp(1-(animationTime-motion.entry)/.33)
  const hurt=clamp(1-(animationTime-motion.hit)/.29)
  const breath=Math.sin(poseTime*3.4)
  const charging=u.charge!=null && h.windup>0
  const charge=charging?clamp((g.time-u.charge)/h.windup):0
  const frames=poseAtlas.sheets[u.kind].frames
  const action=BattlePoses.hero(g,u,motion,animationTime,frames)
  const follow=clamp(1-elapsed/.43)
  const close=['cleave','club','torrent','resolve'].includes(h.type)
  const impulse=Math.sin(Math.PI*clamp(elapsed/.29))
  const jump=u.kind==='kachina'&&action==='腾跃'?22*Math.abs(Math.sin(Math.PI*(u.next-g.time)/1.5)):0
  const lift=jump+entering*entering*25+Math.max(0,breath)*1.35+impulse*(close?3:1)
  let lunge=close?impulse*13:0
  if(u.kind==='hutao'&&elapsed<.49){
    const [tip]=releaseOffset('hutao','普攻')
    const travel=h.range*cw/unitScale-tip
    lunge=travel*ease(Math.min(elapsed/.115,(.49-elapsed)/.28))
  }
  groundShadow(lift,45)
  heroCircle(h,poseTime,charge,follow)
  ctx.save()
  if(u.bike||u.surfX!=null)NatlanFX.rider(u,g)
  if(h.type==='combo'&&motion.destination&&follow>0){
    // The sprite travels, but the board anchor, health and shield stay at home.
    const target=motion.destination
    const dx=((target.x-u.x)*cw-52)/unitScale,dy=(target.row-u.row)*ch/unitScale
    const progress=ease(Math.min(elapsed/.085,(.43-elapsed)/.19))
    if(motion.combo)for(const f of [.3,.65]){
      ctx.save()
      ctx.globalAlpha=.24*progress
      battlePose(u.kind,action,116,dx*progress*f,dy*progress*f+41-lift)
      ctx.restore()
    }
    ctx.translate(dx*progress,dy*progress)
  }
  ctx.translate(lunge-hurt*5,41-lift)
  ctx.rotate(.012*breath+.04*hurt)
  if(entering)ctx.globalAlpha=1-.55*entering
  battlePose(u.kind,action)
  if(charging&&action!=='受击')chargeEffect(u.kind,h.color,charge,poseTime,action)
  ctx.restore()
  if(u.kind==='klee'&&g.state==='running'&&u.next-g.time<.32){
    const t=clamp(1-(u.next-g.time)/.32)
    const [x,y]=releaseOffset('klee','收势')
    sprite(ctx,'bomb',x*(1-t),41+y*(1-t)-55*Math.sin(t*Math.PI),36+t*15)
  }
  if(u.kind==='jean'&&g.rested(u))windReady(poseTime)
  if(h.type==='mint'||u.kind==='lisa'||u.kind==='baizhu'||u.kind==='xianyun'){
    const color=h.color
    for(let i=0;i<3;i++){
      const t=(poseTime*.56+i/3)%1
      star(36+12*Math.sin(t*tau),-2-t*46,5*Math.sin(t*Math.PI),color)
    }
  }
  if(h.type==='crane'){
    const progress=clamp(1-(u.next-g.time)/(u.next===u.firstAt?h.first:h.period))
    for(let i=0;i<h.capacity;i++){
      const x=(i-(h.capacity-1)/2)*16
      diamond(x,16,8,'#123c49')
      diamond(x,16,6,i<u.stored?'#8effe4':'#396765')
      if(i<u.stored)diamond(x,16,3,'#f3ffed')
      else if(i===u.stored)diamond(x,16,6*progress,h.color)
    }
  }
  if(u.kind==='ayato'&&u.strikes>0){
    // Shimmering water illusion clone accompanying Ayato's active strike sequence.
    const ripple=Math.sin(poseTime*7)
    ctx.save()
    ctx.translate(-34+ripple*2,41-lift+Math.cos(poseTime*5)*2)
    ctx.globalAlpha=.46
    seal(0,-4,44,'#53c6ff',poseTime*2.4,.3)
    battlePose('ayato',action==='收势'?'警戒':action,108)
    ctx.restore()
    bar(27,u.strikes/h.maxStrikes,'#58cfff')
  }
  if(u.kind==='yae'&&u.chargeStart!=null){
    const pct=clamp((g.time-u.chargeStart)/h.charge)
    seal(0,36,48+pct*10,'#f48cff',poseTime*2.6,.28)
    bar(27,pct,'#f28dff')
  }
  if((u.kind==='nilou'||u.kind==='wanderer')&&g.time-u.lastAttack<h.reset){
    for(let i=0;i<2;i++){
      diamond(-8+i*16,31,7,'#193741')
      if(i<(u.step||0)%3)diamond(-8+i*16,31,5,h.color)
    }
  }
  if(h.sumeru&&h.once)bar(26,clamp(1-(u.next-g.time)/h.first),h.color)
  if(h.fontaine&&h.once)bar(26,clamp(1-(u.next-g.time)/h.first),h.color)
  if(u.kind==='arlecchino'){
    bar(26,clamp((u.bond||0)/150),'#ff3c54')
    label('契 '+Math.round(u.bond||0),0,20,13,'#ff9da8')
  }
  if(u.kind==='furina'){
    bar(26,clamp((u.fanfare||0)/h.fanfareCap),u.revelryUntil>g.time?'#ffe075':'#70c8ff')
    if(u.fanfare>0)label('氛 '+Math.floor(u.fanfare),0,20,13,'#c8eeff')
  }
  if(u.kind==='neuvillette'&&u.chargeState==='charge'){
    bar(26,clamp(1-u.chargeLeft/h.chargeTime),'#6bc8ff')
  }
  if(u.kind==='chevreuse'&&u.overloadUntil>g.time){
    label('+30%',0,-56,14,'#ffb075')
  }
  if(u.kind==='keqing' && u.count){
    for(let i=0;i<u.count;i++){
      const x=(i-(u.count-1)/2)*13
      diamond(x,32,6,'#713caf')
      diamond(x,32,4,'#f9caff')
    }
  }
  if(action==='演奏')musicNotes(elapsed-.36)
  if(u.power||u.wishes){
    const n=u.power||u.wishes
    for(let i=0;i<n;i++){
      diamond((i-(n-1)/2)*13,27,7,'#251842')
      diamond((i-(n-1)/2)*13,27,5,h.color)
    }
  }
  const locked=u.locks?.some(s=>s.until>g.time&&!s.source?.dead)
  const infested=u.bud?.until>g.time&&!u.bud.source.dead
  if(locked)label('封攻',infested?-23:0,-62,18,'#bdefff')
  if(infested)label('寄生',locked?23:0,-62,18,'#d9ff90')
  NatlanFX.status(u,g)
  if(u.windBuff)SumeruFX.blessing(g.time)
  if(u.jade||u.shield)ward(u,poseTime,hurt)
  if(u.jade)bar(27,u.jade/heroes.zhongli.jade,'#ffb535')
  if(u.shield)bar(36,u.shield/Math.max(h.shield||0,heroes.baizhu.barrierCap,u.shieldMax||0),'#6df6ed')
  if(u.hp<(u.maxHp||h.hp))bar(45,u.hp/(u.maxHp||h.hp),'#6cffa4')
  else if(h.damage&&h.period&&h.type!=='crane'&&g.state==='running'&&g.time<u.firstAt)bar(45,1-(u.firstAt-g.time)/h.first,h.color)
  else if(h.type==='mint'&&g.state==='running')bar(45,1-(u.next-g.time)/u.cycle,'#ffdb53')
}

// Contact damage is continuous. Animate a repeating physical strike while
// the simulation reports contact, independently of the damage calculation.
function combatBeat(g,m,motion){
  if(!m.biting){
    motion.contact=null
    return 0
  }
  if(motion.contact==null)motion.contact=g.time
  const cycle=m.enraged ? .56 : m.kind==='brute' ? 1.17 : .89
  const beat=(g.time-motion.contact)/cycle
  const swing=beat%1
  if(swing>=.23 && motion.beat!==motion.contact+Math.floor(beat)*cycle){
    motion.beat=motion.contact+Math.floor(beat)*cycle
    const defender=g.units.find(u=>u.row===m.row && m.x>=u.x && m.x-u.x<=.64)
    if(defender){
      motionOf(defender).hit=animationTime
      effect('contact',{x:defender.x+.26,row:m.row},defender.shield||defender.jade)
    }
  }
  return swing
}

function drawEnemy(m,g){
  const motion=motionOf(m)
  const e=enemies[m.kind]
  const form=m.enraged&&m.kind==='brute'?'rage':(!m.armor && e.broken)||e.sprite
  const large=e.family==='特化机关'||m.kind==='taintedCrusher'||e.family==='圣骸兽'||e.family==='海乱鬼'||m.kind==='brute'||m.kind==='cryoGunner'
  const flying=!!e.air||m.kind==='cicin'
  const stone=m.stoneUntil>g.time
  const frozen=m.frozenUntil>g.time
  const stopped=frozen||stone
  const airborne=m.heldUntil>g.time && !stopped
  const phase=g.time*5+m.id*2.39
  const gait=g.time*(m.enraged?13:large?5:7.6)+m.id*2.39
  const step=Math.sin(gait)
  const casting=!stopped&&!airborne&&animationTime-motion.cast<.43
  const walking=!stopped&&!airborne&&!m.biting&&!m.stationary&&!casting&&!m.cast&&!m.rooted&&!(m.revenge>0||m.rootUntil>g.time)
  const beat=combatBeat(g,m,motion)
  const attack=casting||!!m.cast||m.strikeUntil>g.time||m.biting&&beat>=.19&&beat<.55
  const punch=Math.sin(Math.PI*clamp((beat-.13)/.5))
  const recoil=animationTime<motion.hit?0:clamp(1-(animationTime-motion.hit)/.23)
  const hit=recoil*recoil
  const windup=m.biting&&beat<.19?Math.sin(beat*16):0
  const lift=airborne?20+Math.sin(phase*2)*8:walking?Math.abs(step)*(large?5:8):0
  const sway=walking?step*.062:0
  const size=flying?64:large?132:m.kind==='hammer'?117:m.armor?115:102
  groundShadow(lift,flying?20:large?56:41)
  if(m.enraged)rageAura(phase)
  ctx.save()
  const bob=flying?(e.air?26:55)+(stopped?0:Math.sin(phase*1.6)*9):0
  ctx.translate(9*hit-15*punch+7*windup,40-lift-3*punch-bob)
  ctx.rotate(sway+hit*.13-punch*.11+windup*.07+(airborne ? .18*Math.sin(phase) : 0))
  if(e.island||e.sumeru||e.fontaine||e.natlan){
    islandPose(ctx,m.kind,attack,0,0,large?120:flying?75:e.family==='原海异种'||e.family==='蕈兽'||m.kind==='defender'&&!m.armor?86:110,large?154:flying?103:134)
  }else if(fatuiFrames[form]){
    const frame=attack?2:walking&&(flying?Math.sin(gait*3)>0:step>0)?1:0
    fatuiPose(ctx,form,frame,0,0,size)
  }
  else if(attack)enemyPose(form+'Hit',size*.91)
  else if(walking&&step>0)enemyPose(form,size)
  else sprite(ctx,form,0,0,size,true)
  ctx.restore()
  if(walking && !flying && Math.abs(step)<.54){
    const dust=1-Math.abs(step)/.54
    oval(22+12*dust,34-dust*7,8*dust,4*dust,'#fff0b364')
    oval(44+12*dust,32-dust*10,4*dust,3*dust,'#fff7ce7c')
  }
  if(e.island||e.sumeru||e.fontaine||e.natlan){
    if(e.air){
      ctx.beginPath();ctx.moveTo(-9,22);ctx.lineTo(0,17);ctx.lineTo(9,22);stroke('#fffbda',2.5)
    }
    if(m.unmasked&&e.family==='圣骸兽'){
      const lit=m.exposedUntil>g.time
      diamond(0,-27,lit?17:10,lit?'#fff6a0':'#5d3c2d')
      ctx.beginPath();ctx.moveTo(1,-38);ctx.lineTo(-4,-27);ctx.lineTo(3,-27);ctx.lineTo(-2,-16);stroke(lit?'#eb5519':'#ffd676',3)
    }
    if(m.unmasked&&e.family!=='圣骸兽'){
      ctx.beginPath();ctx.moveTo(-11,-49);ctx.lineTo(-19,-35);ctx.lineTo(-12,-36);ctx.lineTo(-21,-22)
      stroke('#5d2f20',5);stroke('#fce2a6',2)
    }
    if(m.overclockUntil>g.time||m.sprintUntil>g.time)seal(0,30,41,'#ffda65',phase,.35)
    if(m.kind==='taintedCrusher'&&m.hp<=e.hp*e.threshold)seal(0,30,48,'#30dfff',-phase,.4)
    if((e.fontaine||e.natlan)&&m.armor)arc(0,-7,48,43,2.18,1.92,'#ffda79',3)
    if(e.immuneElement){
      const el=elements[e.immuneElement]
      box(-62,-24,42,22,7,'#17203aef',el.color,1.6)
      label(el.name+'免',-41,-8,16,el.color)
    }
    if(m.silentUntil>g.time)label('沉寂',-45,-35,15,'#ffdf88')
    if(m.partner&&!m.partner.dead)label('结',-42,-34,18,'#ffd695')
    if(m.heldUntil>g.time)label(m.exposedUntil>g.time?'露核':'硬直',m.grassStacks?-51:m.aura?-37:0,-65,16,'#ffdf88')
    else if(m.hasteUntil>g.time||m.galeUntil>g.time||m.huntUntil>g.time)seal(0,31,37,'#9cffed',-phase*2,.35)
  }
  if(m.quickUntil>g.time)seal(0,29,41,'#d0ff72',phase,.35)
  if(m.burnUntil>g.time)for(let i=0;i<5;i++){
    const t=(phase*.3+i*.2)%1
    ray(-30+15*i,27-30*t,-1.55,10*(1-t),5,'#ff9025')
  }
  if(m.rootUntil>g.time)seal(0,35,43,'#90dfff',phase,.25)
  if(m.armorBonus)conductArmor(phase)
  if(m.shocks?.length)electricArc(phase)
  if(m.ward&&e.ward.element==='abyss'){
    const color=elements.abyss.color
    arc(0,-8,44,48,0,Math.PI*2,'#7050c88a',3)
    arc(0,-8,44,48,-Math.PI/2,Math.PI*2*m.ward/e.ward.amount,color,3)
    box(-29,-64,58,23,11,'#241443ee',color,1.5)
    label('盾 '+m.ward,0,-47,16,'#f1eaff')
  }else if(m.ward){
    const above=unit=>unit.row===m.row-1&&Math.abs(unit.x-m.x)<.55
    wardShell(m,e.ward,phase,g.mobs.some(above)||g.units.some(above))
  }
  if(!stopped&&!airborne&&!casting&&(e.rifle||e.summon))enemyTell(m,e,phase)
  if(stopped)crystalPrison(stone,phase)
  if(m.seedUntil>g.time)SumeruFX.seed(m.seedUntil-g.time)
  if(m.armor)bar(35,m.armor/e.armor,m.armorBonus?'#d692ff':'#ffc64a')
  if(flying){
    ctx.save();ctx.scale(.55,1);bar(27,m.hp/e.hp,'#ff695b');ctx.restore()
  }else bar(43,(m.hp-e.critical+1)/(e.hp-e.critical+1),'#ff695b')
  if(m.aura){
    const y=m.cast||m.revenge>0?0:flying?-85:-size+28
    function badge(el,x){
      box(x-13,y,26,23,11,'#1a2544ed',el.color,1.7)
      label(el.name,x,y+17,16,el.color)
    }
    badge(elements[m.aura],m.grassStacks?-14:0)
    if(m.grassStacks)badge(elements.grass,14)
  }
}

// Keep interrupt windows readable above sword trails and floating damage.
const castIntents={
  jintou:'突进',hitsuke:'投弹',kikou:'封攻',enwai:'横扫',raikou:'格挡',
  'scout-machine':'减伤',destroyer:'射线',pyro:'火球',hydro:'治疗',
  electro:'放电',cryo:'封攻',anemo:'加速',dendro:'寄生'
}
function castLabels(g){
  const right=[]
  for(const m of g.mobs.filter(m=>!m.dead&&(m.cast||m.revenge>0)).sort((a,b)=>a.x-b.x)){
    const e=enemies[m.kind],revenge=m.revenge>0
    const time=revenge?m.revenge:Math.ceil(m.cast.left*10)/10
    const amount=revenge?'':m.kind==='raikou'?' ×'+m.cast.count:m.kind==='kikou'?' '+m.cast.count+'/2':''
    const title=(revenge?'复仇':castIntents[m.kind]||e.sign||e.skill)+amount+' '+time.toFixed(1)
    const width=title.length*12+16
    const x=Math.max(X(m.x),(right[m.row]||0)+width/2+3)
    right[m.row]=x+width/2
    const y=Y(m.row)-58
    box(x-width/2,y-13,width,24,7,'#301739f5','#ffbf84',1.5)
    label(title,x,y+4,15,'#ffedc9')
    box(x-width/2+5,y+7,(width-10)*clamp(time/(revenge?Rules.revenge.duration:e.cast)),3,1.5,'#ff975a')
  }
}
function actors(g){
  const guard=g.guardian
  if(guard)g.guardRows.forEach(({remaining,readyAt},row)=>{
    const x=X(guardHomeX),y=Y(row),phase=animationTime*2.7+row
    const active=fx.find(f=>f.kind===guard&&f.y===y)
    const moving=active&&active.t<.58
    const claw=guard==='cyno'&&g.time-g.guardRows[row].clawAt<.68
    const cs=guard==='clorinde'?BattlePoses.clorindeState(g.time-g.guardRows[row].clorindeAt):null
    const clor=!!cs
    if(!remaining&&!moving&&!claw&&!clor)return
    const uses=Rules.guardians[guard].uses
    if(!Number.isFinite(uses)){
      const ready=g.time>=readyAt
      diamond(x-52,y,8,'#1b1636')
      diamond(x-52,y,5.5,ready?'#c2a4ff':'#534b6e')
      if(!ready)label(Math.ceil(readyAt-g.time)+'s',x-52,y+21,13,'#dcd0ff')
    }else if(uses>1&&remaining)for(let i=0;i<uses;i++){
      const cy=y+(i-(uses-1)/2)*16
      diamond(x-52,cy,7,'#123c49')
      diamond(x-52,cy,5,i>=remaining?'#41635f':g.time<readyAt?'#ffd580':guard==='sara'?'#dcbeff':'#80ffdb')
    }
    if(guard==='xiao'&&active)return // The plunge effect draws the guard through the landing and return.
    const action=moving?BattlePoses.special(active.type,active.t):BattlePoses.guard(g,row)
    const gx=cs?X(cs.x):x
    ctx.save()
    ctx.translate(gx,y+35)
    if(!remaining&&!claw)ctx.globalAlpha=clamp((.58-active.t)*6)
    oval(0,0,39,9,'#33262665')
    if(cs?.dash){
      for(const k of [2,1]){
        ctx.save()
        ctx.translate(-26*k*cs.facing,0)
        ctx.globalAlpha*=(k===2?.20:.38)
        if(cs.facing<0)ctx.scale(-1,1)
        battlePose(guard,action,92,0,0)
        ctx.restore()
      }
    }
    ctx.save()
    if(cs&&cs.facing<0)ctx.scale(-1,1)
    battlePose(guard,action,92,0,Math.sin(phase)*1.3)
    ctx.restore()
    if(guard!=='sara')for(let i=0;i<4;i++){
      const t=(phase*.25+i/4)%1
      star(27+7*Math.sin(i+t*7),-13-64*t,(action==='驻守'?4:7)*Math.sin(t*Math.PI),guard==='xiao'?'#68ffe2':'#ffe282')
    }
    ctx.restore()
  })
  for(const u of g.units){
    ctx.save()
    ctx.translate(X(u.x),Y(u.row))
    ctx.scale(unitScale,unitScale)
    drawHero(u,g,animationTime+u.id*1.37)
    ctx.restore()
  }
  // Fan out targets in a vortex without moving their hit positions.
  const stacks=new Map()
  for(const m of g.mobs){
    if(m.dead)continue
    const key=m.row+':'+Math.round(m.x*2)
    if(!stacks.has(key))stacks.set(key,[])
    stacks.get(key).push(m)
  }
  for(const group of stacks.values()){
    const spacing=Math.min(46,108/Math.max(1,group.length-1))
    group.forEach((m,index)=>{
      const offset=(index-(group.length-1)/2)*spacing
      let x=X(m.x),y=Y(m.row)
      if(m.motion){
        // Keep the simulation's hit and cooldown immediate. Only the sprite waits for impact.
        const delay=motionOf(m).plungeMotion===m.motion?plungeDelay:0
        const remaining=clamp(1-(g.time-m.motion.start-delay)/m.motion.duration)**2
        x+=(X(m.motion.x)-x)*remaining
        y+=(Y(m.motion.row)-y)*remaining
        if(m.motion.jump)y-=58*Math.sin(Math.PI*remaining)
      }
      ctx.save()
      ctx.translate(x+offset,y+Math.abs(offset)*.14)
      ctx.scale(unitScale,unitScale)
      drawEnemy(m,g)
      ctx.restore()
    })
  }
}

function draw(g,selected,hover,dt,idle){
  ctx.clearRect(0,0,1536,864)
  board(g,selected,hover)
  meadowMotes(idle,g.stage.region==='liyue')
  advanceEffects(dt)
  paintGroundEffects(g)
  FontaineFX.tideBehind(g)
  islandField(g)
  const cut=Musou.active()
  if(cut?.type==='starfall')NatlanFX.starGround(cut)
  if(cut?.type==='solar')NatlanFX.solarGround(cut)
  if(cut?.type==='balemoon')FontaineFX.balemoonGround(cut)
  for(const u of g.units)if(u.kind==='alhaitham'&&g.state==='running')SumeruFX.casting(u,g.time)
  actors(g)
  NatlanFX.field(g)
  for(const u of g.units)if(u.jelly)drawJelly(u.jelly,g.time)
  for(const v of g.vortices)cyclone(X(v.x),Y(v.row),69,g.time-v.start)
  for(const a of g.arrows)projectile(a,g.time)
  for(const c of g.cranes)craneFlight(c,g.time)
  // Draw the swirling sky vortex, 3D monolith materialization and dive over the full delay.
  for(const {meteor:p,next} of g.delayed){
    if(!p)continue
    const t=clamp(1-(next-g.time)/heroes.zhongli.impactDelay)
    ZhongliMeteor.skyDescent(g,p,t)
  }
  if(selected==='remove'&&hover&&g.state==='running'&&g.at(hover.row,hover.col)?.kind==='nahida'){
    const targets=g.mobs.filter(m=>!m.dead)
    for(const m of targets)if(['water','fire','electro'].includes(m.aura))seal(X(m.x),Y(m.row),37,elements[m.aura].color,g.time*2,.85)
    label('所闻遍计 · '+targets.length+' 名',X(hover.col+.5),Y(hover.row)-46,18,'#efffc7')
  }
  sumeruEffects(g)
  FontaineFX.draw(g)
  paintEffects()
  if(cut&&cut.age<Musou.hitAt(cut))return
  paintLabels()
  castLabels(g)
}
