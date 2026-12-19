// Afterlight. Chapter rewards persist, combat encounters restart at launch.
const chapters=[
 {name:'First signal',pay:24,brief:'The evacuation fleet has gone dark. Stay inside each of the three relay circles to restore the route.',hint:'Fly into the cyan circle and hold position'},
 {name:'Lifeline',pay:32,brief:'Escort the last freighter. Stay within its blue perimeter to keep it moving. Destroy raiders before their red beams drain the hull.',hint:'Stay with the freighter · Destroy linked raiders'},
 {name:'Monarch',pay:42,boss:'carrier',brief:'A command carrier is hunting the fleet. Destroy Monarch. Weave between its volleys and clear the fighters it launches.',hint:'Destroy Monarch · Avoid the marked lanes'},
 {name:'Lost voices',pay:48,brief:'Five escape pods are broadcasting. Fly close to recover them before their oxygen runs out. Each rescue adds five seconds and resets boost.',hint:'Recover the green pods before oxygen runs out'},
 {name:'Hydra',pay:60,boss:'hydra',brief:'Hydra guards the last safe passage. Circle its three plasma arms and use pulse to break its spiral attack.',hint:'Defeat Hydra · Pulse through the spiral'},
 {name:'Eclipse',pay:85,boss:'eclipse',brief:'The fleet is one jump from daylight. Destroy Eclipse. Boost through its expanding rings or fly into the opening between the cyan markers.',hint:'Defeat Eclipse · Find the gap or boost'}
]
let opPreview=null,opArt=[]
const opTime=ms=>(ms/1000).toFixed(2)+' s'
function campaignMenu(){
 let i=opPreview??min(5,run.chapter),ch=chapters[i]
 opPreview=null
 return topLine('Afterlight','Campaign  ·  '+run.chapter+' / 6 complete')+
 '<div class="chapters">'+chapters.map((m,j)=>'<button aria-label="Chapter '+(j+1)+' '+m.name+'" aria-pressed="'+(i===j)+'" class="'+(j<run.chapter?'done':j>run.chapter?'locked':'')+'" data-action="op-view'+j+'">'+pad(j+1)+'</button>').join('')+'</div>'+
 '<div class="opScene"><canvas width="900" height="286" id="opArt" data-index="'+i+'"></canvas><div><small>'+sectorName(i)+'</small><b>'+ch.name+'</b></div></div>'+
 '<p>'+ch.brief+'</p><div class="opLine"><span class="gold">'+credit(ch.pay)+' shards</span><span>'+(run.times[i]?'Best '+opTime(run.times[i]):ch.boss?'Boss battle':['Relay','Escort','','Rescue'][i])+'</span></div>'+
 button('op-start'+i,i>run.chapter?'Complete '+chapters[i-1].name+' first':icon('play')+(run.times[i]?'Replay':'Launch')+' chapter '+pad(i+1),'main',i>run.chapter)
}
function campaignPaint(){
 const el=$('opArt')
 if(!el)return
 let i=+el.dataset.index,g=el.getContext('2d'),kind=chapters[i].boss
 g.setTransform(2,0,0,2,0,0)
 g.drawImage(sky,0,0,sky.width,sky.height,0,-66,450,277)
 sprite(g,moon,193,35,61)
 for(let n=0;n<8;n++)sprite(g,rocks[n],215+n*34,126-63*sin(n*3.7),10+n*3)
 glow(g,344,67,135,kind?threatSpecs[kind].color:'#00e5ff',.73)
 sprite(g,kind?threatTiles[kind]:chapterArt(i),340,70,kind?166:i===1?191:144,kind?-2.75:-.39)
}
function resultMenu(){
 let i=op.index,won=!op.failure,last=i===5
 return topLine(won?last?'Fleet evacuated':'Chapter clear':'Mission failed',pad(i+1)+' · '+chapters[i].name,false)+
 '<p>'+(op.failure||(last?'Daybreak. The convoy is clear of Eclipse and every survivor is accounted for.':'Passage secured. Next chapter · '+chapters[i+1].name))+'</p>'+
 (won?'<div class="opLine"><span class="gold">'+credit(chapters[i].pay)+' shards</span><span>'+(op.record?'New best · ':'Time · ')+opTime(op.ms)+'</span></div>':'')+
 (won&&!last?button('op-start'+(i+1),icon('forward')+'Next chapter','main'):'')+
 button('op-retry',won?'Replay chapter':'Retry chapter',won?'':'main')+button('op-leave','Main menu',won&&last?'main':'')
}
function campaignAction(a){
 if(a==='op-leave'&&op){
  run.sector=op.home;op=null;started=wasFlying=false;newSector();updatePlanet();closePanel();showDeck()
 }else if(a==='op-retry'&&op)campaignStart(op.index)
 else if(a.startsWith('op-view')){opPreview=+a.slice(7);openPanel('campaign')}
 else if(a.startsWith('op-start'))campaignStart(+a.slice(8))
}
function campaignStart(i){
 if(!chapters[i]||i>run.chapter)return
 op={home:op?op.home:run.sector,index:i,time:0,count:0,points:[],charge:0,oxygen:36,finished:false}
 run.sector=i;newSector();updatePlanet()
 let a=op,ch=chapters[i]
 function stash(x,y,kind='repair'){
  objects.push({kind,x,y,seed:0,r:10})
 }
 if(ch.boss){
  a.boss=spawnThreat(min(464,viewW*.5-133),-187,ch.boss)
  stash(-330,-245);stash(214,344)
 }else if(i===1){
  a.cargo={x:125,y:-59,hull:100};a.wave=0
  stash(1080,133);stash(1840,-144)
 }else{
  const coords=i?[[281,-173],[1024,104],[388,669],[-672,369],[-644,-510]]:[[292,-122],[809,340],[90,712]]
  a.points=coords.map(([x,y])=>({x,y}))
  for(let p of a.points)for(let j=-1;j<2;j++)stash(p.x+j*39,p.y+68,'shard')
  hostile(-373,167)
  if(i){spawnThreat(701,322,'bomber');spawnThreat(-711,-284,'lancer');hostile(1092,-163)}
  else hostile(932,404)
 }
 // The edge of each arena has mineable cover.
 for(let n=0;n<22;n++){
  let t=n*2.4,r=25+n%4*11,x=round(1190*cos(t)),y=round(1010*sin(t))
  if(a.cargo){x=n*134;y=(n%2?1:-1)*(347+103*sin(t))}
  objects.push({kind:'rock',x,y,r,type:n%12,hp:5,max:5,seed:t})
 }
 closePanel();launchFlight();started=true;audio.sfx('warp');notify(ch.hint,3.6)
}
function campaignEnd(failure){
 const a=op,i=a.index
 a.finished=true;a.failure=failure
 if(!failure){
  a.ms=max(1,round(a.time*1000))
  a.record=!run.times[i]||run.times[i]>a.ms
  if(a.record)run.times[i]=a.ms
  run.clears++;run.chapter=max(i+1,run.chapter)
  run.credits+=chapters[i].pay;run.points+=chapters[i].pay*50
 }
 save();openPanel('result')
}
function campaignTarget(){
 if(!op)return
 return op.boss||op.cargo||op.points[0]
}
function campaignHUD(){
 let a=op
 if(a.boss)return [chapters[a.index].name,Math.ceil(100*max(0,a.boss.hp)/a.boss.max)+'%']
 if(a.cargo)return ['Escort',floor((a.cargo.x-125)/24)+'%']
 if(a.index===3)return ['Pods '+a.count+'/5',Math.ceil(max(0,a.oxygen))+'s']
 return ['Relays',a.count+' / 3']
}
function campaignTick(dt){
 let a=op,p=campaignTarget()
 if(!a||a.finished)return
 a.time+=dt
 if(a.boss){
  if(p.dead)campaignEnd()
 }else if(a.cargo){
  let d=dist(ship,p)
  p.moving=d<=275
  if(p.moving)p.x+=dt*143
  if(a.wave<4&&p.x>123+620*a.wave){
   let s=a.wave%2?1:-1
   hostile(p.x+400,p.y+195*s)
   if(a.wave===2)spawnThreat(p.x+515,p.y-220*s,'lancer')
   else hostile(p.x+325,p.y-270*s)
   a.wave++
  }
  p.links=objects.filter(o=>o.kind==='enemy'&&!o.dead&&dist(o,p)<375)
  p.hull-=p.links.length*dt*5
  if(p.hull<=0)return campaignEnd('The freighter was lost. Fire at the ships linked to it by red beams. A pulse will damage nearby attackers.')
  if(p.x>=2525)campaignEnd()
 }else{
  let rescue=a.index===3
  if(rescue&&(a.oxygen-=dt)<=0)return campaignEnd('Oxygen ran out. Boost between pods and follow the gold arrows. Each rescue refreshes your boost.')
  if(rescue)for(let o of a.points)if(dist(o,ship)<dist(p,ship))p=o
  if(rescue&&p!==a.points[0]){a.points.splice(a.points.indexOf(p),1);a.points.unshift(p)}
  if(dist(ship,p)<(rescue?88:119))a.charge+=dt
  if(a.charge>=(rescue?.001:1.45)){
   wave(p,'#64ffde',183);burst(p.x,p.y,'#79fff9',30);audio.sfx('level')
   label(p,rescue?'RESCUED  +5s':'ONLINE','#adfff4')
   a.points.shift();a.count++;a.charge=0;a.oxygen+=5;ship.boostWait=0
   if(!a.points.length)return campaignEnd()
   if(!rescue)hostile(p.x-361,p.y-140)
  }
 }
}
function chapterArt(i){
 if(opArt[i])return opArt[i]
 return opArt[i]=stamp(192,2,g=>{
  const ink='#09172d',blue='#54efff',mint='#68ffbb',gold='#ff992b'
  const plate=(xy,color)=>poly(g,xy,color,ink,2.5)
  const metal=grad(g.createLinearGradient(0,-39,0,39),'#ffffff','#bfd8e9','#52749b')
  g.lineJoin='round'
  if(i===1){
   plate([-78,-22,43,-28,82,0,43,28,-78,22],metal)
   mirror(g,top=>{
    plate([-82,12,27,10,49,30,29,45,-62,41,-82,28],top?'#f9ffff':'#6d90b1')
    for(let j=-60;j<16;j+=25){
     plate([j,11,j+23,11,j+21,39,j+3,39],gold)
     line(g,j+7,15,j+7,34,'#ffdf83',3)
     line(g,j+14,21,j+14,32,'#9e441c',4)
    }
    line(g,-80,14,-80,30,blue,6)
   })
   plate([26,-21,51,-23,81,-9,81,9,51,23,26,21],metal)
   plate([51,-13,71,-7,71,7,51,13,58,0],blue)
   line(g,-57,0,21,0,ink,7);line(g,-49,0,0,0,blue,2)
  }else if(i===3){
   plate([-40,-60,40,-60,54,-36,54,36,40,60,-40,60,-54,36,-54,-36],metal)
   mirror(g,()=>{
    line(g,-38,47,38,47,ink,15);line(g,-28,47,28,47,mint,6)
   })
   circle(g,0,0,40,ink);circle(g,0,0,32,mint,3)
   line(g,-20,0,20,0,mint,13);line(g,0,-20,0,20,mint,13);glow(g,0,0,68,mint,.72)
  }else{
   circle(g,0,0,52,ink);circle(g,0,0,47,blue,4)
   for(let j=0;j<3;j++){
    g.rotate(TAU/3)
    plate([15,0,43,-34,68,-29,83,0,68,29,43,34],metal)
    plate([38,0,59,-21,71,0,59,21],ink)
    line(g,56,-10,56,10,blue,6)
   }
   circle(g,0,0,32,ink);circle(g,0,0,23,blue,3);circle(g,0,0,13,'#f6ffff')
   glow(g,0,0,63,blue,.9)
  }
 })
}
function campaignDraw(){
 let a=op
 if(!a||a.boss)return
 const p=campaignTarget(),t=lowMotion?0:clock
 if(!p)return
 c.save();c.translate(-ship.x,-ship.y)
 if(a.cargo){
  let {x,y,hull,links,moving}=p,col=hull<35?'#ff6a69':'#61ffe2'
  for(let e of links||[])line(c,e.x,e.y,x,y,'#ff6377cb',3+sin(t*8))
  circle(c,x,y,275,'#45c5ff0d');circle(c,x,y,275,'#5eebff90',2)
  c.setLineDash([6,13]);line(c,x+90,y,2525,y,'#91f8ffc4',3);c.setLineDash([])
  circle(c,2525,y,114,'#4ef6fc',4)
  if(moving)for(let s of [-1,1])jet(c,x-55,y+s*15,59+9*sin(t*21),8,'#009dff')
  sprite(c,chapterArt(1),x,y,139)
  line(c,x-70,y-54,x+70,y-54,'#07112f',8)
  line(c,x-70,y-54,x-70+1.4*max(0,hull),y-54,col,6)
  textAt(moving?'ESCORT':'STAY CLOSE',x,y-71,col,max(15,10/zoom))
 }else{
  const rescue=a.index===3,r=rescue?88:119,col=rescue?'#77ffb8':'#55faff'
  for(let o of a.points){
   if(o!==p&&!rescue)continue
   let {x,y}=o
   glow(c,x,y,r,col,.32)
   circle(c,x,y,r,col+'99',2)
   if(!rescue)threatArc(x,y,r,-PI/2,-PI/2+min(1,a.charge/1.45)*TAU,'#fff9ad',9)
   sprite(c,chapterArt(a.index),x,y,rescue?77:133,rescue?-.33:.31*t)
   textAt(rescue?'RESCUE':'RELAY '+(a.count+1),x,y-r-13,col,max(16,10/zoom))
  }
 }
 c.restore()
}
