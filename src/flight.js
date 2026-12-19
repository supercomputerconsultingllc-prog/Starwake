// Flight model, procedural sectors and encounter director
const $=id=>document.getElementById(id), dist=(a,b)=>hypot(a.x-b.x,a.y-b.y), bearing=(a,b)=>atan2(b.y-a.y,b.x-a.x),
 turn=(a,b)=>atan2(sin(b-a),cos(b-a)), mod=(x,n)=>(x%n+n)%n, pad=n=>(''+n).padStart(2,'0')
let lowMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
const perks=[
 ['Weapon systems','Faster fire and higher damage','fire'],
 ['Aegis plating','+25 shield and faster recovery','shield'],
 ['Ion drive','Faster flight and shorter boost cooldown','boost'],
 ['Gravity coil','Wider pickup and pulse radius','pulse']
]
const price=i=>[10,22,40,66,105][run.rank[i]], shieldMax=()=>100+run.rank[1]*25+shipStats().shield
const missions=[
 ['Collect shards','Fly near gold shards to draw them in. Try the trail beside the jump gate.',8,5,'shard'],
 ['Hunt raiders','Destroy raiders with your cannons or pulse. Red signals on the radar mark hostiles.',4,9,'enemy'],
 ['Open a cache','Blast open a gold cargo crate. Follow the marker to the nearest cache.',1,12,'crate'],
 ['Jump sectors','Fly through any blue jump gate to visit the next sector. Your upgrades travel with you.',1,15,'gate'],
 ['Defeat Warden','Destroy the sector Warden. Boost through its volleys and use pulse to clear incoming shots.',1,28,'boss']
]
const mission=()=>missions[run.contracts%missions.length],targetCount=()=>mission()[2]+(run.contracts%5<2?min(10,floor(run.contracts/5))*2:0)
function sectorName(n=run.sector){return worlds[n%worlds.length][0]+(n>=worlds.length?' '+(1+floor(n/worlds.length)):'')}
let viaGate=false,triggerBuffer=0,queuedAim=null
let ship, objects=[],shots=[],sparks=[],waves=[],floats=[],cells=new Set,spent=new Set
let W,H,D,zoom,viewW,viewH,originX,originY,touch,started=false,screen='',elapsed=0,clock=0,shake=0,damage=0,toastLife=0,previous=0,
 jump=0,destination=0,death=0,waypoint=null,streak=0,streakLife=0,nextSave=0,mapZoom=1,raidTime=0
let keys=new Set,stick={x:0,y:0},aim=null,mouse=null,clicking=false,firing=false
const worldScale=1820
function createShip(){
 ship={narrow:viewW<1050,x:0,y:0,vx:0,vy:0,a:-.41,hp:100,shield:shieldMax(),inv:1.2,hurt:0,shot:0,boost:0,boostWait:0,pulse:0,dx:0,dy:0}
}
function newSector(){
 createShip();race=wing=null;objects=[];cells.clear();spent.clear();shots=[];sparks=[];waves=[];floats=[]
 waypoint=null;streak=0;streakLife=0;raidTime=22;shake=0;damage=0
 clearHazards()
 if(!op){terrain();ensureBoss()}
}
function enterCell(i,j,key){
 let first=!i&&!j&&!run.sector
 let R=rng((Math.imul(i,179423873)^Math.imul(j,3168283)^Math.imul(run.sector+1,961748927))>>>0)
 let x0=i*worldScale,y0=j*worldScale,id=0
 function place(kind,x,y,r,type=0){
  let index=key+':'+id++
  let a={kind,x:x+x0,y:y+y0,r,type,key,id:index,seed:R()*TAU}
  a.ax=a.x;a.ay=a.y
  if(kind==='enemy'){
   a.max=a.hp=(type==1?7:4)+min(14,run.sector)*.7
   a.cool=1.7+R()*1.5;a.a=bearing(a,ship);a.orbit=R()<.5?-1:1
  }
  if(kind==='rock'){a.max=a.hp=2+floor(r/14);a.type=floor(R()*12)}
  if(kind==='crate')a.max=a.hp=5
  objects.push(a);return a
 }
 function trail(x,y,n,dir){
  for(let a=0;a<n;a++){
   place('shard',x,y,10)
   x+=cos(dir)*62;y+=sin(dir)*62;dir+=.21
  }
 }
 if(first){
  let narrow=ship.narrow
  place('gate',narrow?306:446,narrow?-147:-134,60)
  const gems=[...(narrow?[[107,-41],[152,-73],[201,-98],[244,-112]]:[[131,-51],[196,-79],[262,-101],[331,-115]]),[-87,-145],[-92,-200],[-78,-254],[166,193],[228,222],[295,232],[361,225],[-430,183],[-483,202]]
  for(let v of gems)place('shard',...v,10)
  place('enemy',narrow?-327:-374,105,21);place('enemy',narrow?-239:-291,172,21);place('enemy',narrow?312:515,110,23,1)
  place('enemy',-525,-519,22);place('enemy',-391,-635,22,1)
  place('crate',narrow?53:220,narrow?407:545,29);place('crate',-765,-133,29)
  for(let v of [[-703,29,100],[-615,109,22],[-654,-56,37],[-423,271,46],[-373,271,10],[-205,264,29],[-243,287,13],[-192,235,8],[96,-266,53],[151,-219,15],[193,-237,8],[550,270,91],[426,291,29],[454,250,12],[629,173,26],[695,-222,48],[633,-252,17],[72,258,21],[-39,-350,13],[-801,714,76],[-662,-623,90],[516,-793,68],[242,-650,50],[546,673,63],[840,31,85]]){
   let a=place('rock',...v);if(a&&v[2]==116)a.type=2
  }
  trail(-586,-809,5,2.14);trail(832,265,7,2);trail(-709,572,5,.1)
 }else{
  let theta=R()*TAU
  place('gate',cos(theta)*572,sin(theta)*572,60)
  for(let k=0;k<8;k++){
   let t=theta+k*.78,r=200+R()*540
   trail(cos(t)*r,sin(t)*r,3+floor(R()*3),t+1.3)
  }
  for(let k=0;k<3;k++){
   let t=theta+2+k*1.55,r=350+R()*390
   place('crate',cos(t)*r,sin(t)*r,29)
   for(let l=-1;l<2;l++){
    let w=t+l*.19
    place('enemy',cos(w)*(r+105),sin(w)*(r+105),22,R()<.29?1:0)
   }
  }
  let fixed=objects.filter(o=>o.key===key)
  for(let k=0;k<47;k++){
   let x=(R()-.5)*worldScale,y=(R()-.5)*worldScale,r=16+R()**2*72
   if(hypot(x,y)<210||fixed.some(a=>hypot(a.x-x-x0,a.y-y-y0)<r+a.r+28))continue
   let a=place('rock',x,y,r);if(a)fixed.push(a)
  }
 }
}
function terrain(){
 const nx=round(ship.x/worldScale),ny=round(ship.y/worldScale)
 if(cells.has(nx+','+ny)&&cells.has((nx+1)+','+(ny+1))&&cells.has((nx-1)+','+(ny-1))&&nx===terrain.x&&ny===terrain.y)return
 terrain.x=nx;terrain.y=ny
 let live=new Set
 for(let i=nx-1;i<=nx+1;i++)for(let j=ny-1;j<=ny+1;j++){
  let k=i+','+j;live.add(k);if(!cells.has(k))enterCell(i,j,k)
 }
 cells=live;objects=objects.filter(o=>!spent.has(o.id)&&(o.boss||live.has(o.key)||(!o.key&&dist(o,ship)<1650)))
 if(race)clearRoute()
 if(spent.size>5000)spent=new Set([...spent].slice(-3000))
}
function hostile(x,y,boss=false){
 let hp=boss?68+6*min(16,run.sector):4+min(14,run.sector)*.7
 let o={x,y,ax:x,ay:y,kind:'enemy',seed:Math.random()*TAU,cool:1.5,orbit:1,type:boss?2:0,boss,r:boss?57:21,hp,max:hp}
 o.a=bearing(o,ship);objects.push(o);return o
}
function ensureBoss(){
 if(mission()[4]==='boss'&&!objects.some(o=>o.boss&&!o.dead))hostile(ship.x+720,ship.y-400,true)
}
function progress(what){
 if(op||what!==mission()[4])return
 run.progress++
 if(run.progress>=targetCount()){
  let pay=mission()[3];run.credits+=pay;run.points+=pay*50;run.progress=0;run.contracts++
  ensureBoss();audio.sfx('level')
  notify('Contract complete  ·  +'+pay+' shards\n'+(run.contracts===1?'Upgrade your ship '+(touch?'with the chevrons':'with U'):'Next up  ·  '+mission()[0]),4)
  save()
 }
}
function nearest(kind,range=1e5,from=ship,visible=false){
 let pick
 for(let o of objects){
  if(o.dead||!(o.kind===kind||(kind==='boss'&&o.boss)))continue
  if(visible&&(abs(o.x-ship.x)>viewW/2-6||abs(o.y-ship.y)>viewH/2-6))continue
  let d=dist(o,from)
  if(d<range){range=d;pick=o}
 }
 return pick
}
function objective(){
 if(op)return campaignTarget()
 if(race)return race.points[race.i]
 if(waypoint)return waypoint
 return nearest(mission()[4])
}
function notify(text,t=2.5){
 $('toast').textContent=text;$('toast').classList.add('show');toastLife=t
}
function burst(x,y,color,n,speed=170,life=.5){
 if(!run.detail||lowMotion)n=Math.ceil(n*.48)
 for(let i=0;i<n;i++){
  let a=Math.random()*TAU,v=(.25+Math.random()*.75)*speed,t=(.25+Math.random()*.75)*life
  sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v,life:t,duration:t,color,r:.55+Math.random()*1.9})
 }
}
function wave(o,color,r,duration=.4){
 waves.push({x:o.x,y:o.y,color,r,life:duration,duration})
}
function label(o,text,color){floats.push({x:o.x,y:o.y-28,text,color,life:1.1})}
function drop(o,n,kind='shard'){
 for(let i=0;i<n;i++){
  let t=TAU*i/n,d=13+Math.random()*min(90,n*11)
  objects.push({x:o.x+cos(t)*d,y:o.y+sin(t)*d,kind,r:10,seed:t,life:40})
 }
}
function remove(o){o.dead=true;if(o.id)spent.add(o.id)}
function hit(o,amount){
 if(o.dead||!o.hp)return
 o.hp-=amount;o.flash=.075
 if(o.hp>0)return
 remove(o)
 let enemy=o.kind==='enemy',crate=o.kind==='crate',boss=o.boss
 let color=enemy?'#ff606e':crate?'#ffcb4f':'#8aacee'
 burst(o.x,o.y,color,boss?85:23,enemy?265:185,.8)
 burst(o.x,o.y,'#fff2ad',9,140,.39)
 wave(o,color,boss?245:2.4*o.r+26);audio.sfx('boom');shake=max(shake,boss?12:3.6)
 if(enemy){
  run.kills++;streak=min(streak+1,8);streakLife=4.5
  run.combo=max(run.combo,streak);if(boss)run.bosses++
  let score=(boss?1000:o.type===1?150:100)*streak
  label(o,'+'+score+(streak>1?'  ×'+streak:''),'#ffebe7')
  run.points+=score
  drop(o,boss?16:2)
  if(boss||run.kills%4===0)drop(o,1,'repair')
  progress(boss?'boss':'enemy')
 }else if(crate){
  drop(o,8);drop(o,1,'repair');progress('crate')
 }else{
  run.mined++;drop(o,1+floor(o.r/43));run.points+=15
 }
}
function wound(amount){
 if(ship.inv>0||ship.boost>0||death||jump)return
 amount=round(amount*[.56,1,1.45][run.difficulty]);ship.inv=.52;ship.hurt=4;damage=1;shake=7
 audio.sfx('hit')
 ship.shield-=amount
 if(ship.shield<0){ship.hp+=ship.shield;ship.shield=0}
 burst(ship.x,ship.y,ship.shield?'#3eeaff':'#ff9262',16)
 if(ship.hp<=0){
  ship.hp=0;death=1.1;audio.sfx('dead');shake=13
  burst(ship.x,ship.y,'#ff9345',75,300,1.1);wave(ship,'#ffa15d',180,.75)
 }
}
function collect(o){
 remove(o)
 if(o.kind==='repair'){
  ship.hp=min(100,ship.hp+35);ship.shield=shieldMax();label(ship,'Repaired','#8cffe2');audio.sfx('level')
 }else{
  run.credits++;run.gems++;run.points+=10;progress('shard');audio.sfx('gem')
  burst(o.x,o.y,'#ffd453',8,135,.31)
 }
}
function boost(){
 if(ship.boostWait>0||death||jump||screen)return
 started=true
 let [x,y]=movement(),d=hypot(x,y)
 ship.dx=d?x/d:cos(ship.a);ship.dy=d?y/d:sin(ship.a)
 ship.boost=.24;ship.boostWait=(2.1-.2*run.rank[2])*shipStats().boost
 wave(ship,'#65edff',90,.28);audio.sfx('boost')
}
function pulse(){
 if(ship.pulse>0||death||jump||screen)return
 started=true
 let perfect=onBeat(),r=325+run.rank[3]*50+(perfect?80:0)
 if(perfect){run.pulses++;label(ship,'BASS DROP','#ffc0ff');wave(ship,'#ff62f7',r*1.13,.68)}
 ship.pulse=6.5-run.rank[3]*.4;ship.inv=max(.42,ship.inv)
 audio.sfx('pulse');wave(ship,'#5ff8ff',r,.56);wave(ship,'#7686ff',r*.86,.64)
 shake=5
 pulseHazards(ship.x,ship.y,r)
 shots=shots.filter(o=>!o.hostile||dist(o,ship)>r+55)
 for(let o of objects)if(o.hp&&dist(o,ship)<r+o.r)hit(o,(perfect?10:6)+run.rank[3])
}
function goTo(n,through=false){
 if(jump||death)return
 viaGate=through;jump=1.45;destination=n;started=true;audio.sfx('warp');wave(ship,'#6fffff',850,.8)
}
function shoot(o,a,velocity,offset,hostile,power){
 let reach=hostile?o.r*.86:19,cs=cos(a),sn=sin(a)
 shots.push({x:o.x+cs*reach-sn*offset,y:o.y+sn*reach+cs*offset,vx:cs*velocity,vy:sn*velocity,
  hostile,life:hostile?3.3:1.23,power})
}
function enemyAI(o,d,dt){
 let t=bearing(o,ship),boss=o.boss
 if(!boss&&d>675&&!o.aggro)return
 if(!boss&&d>920){o.aggro=false;return}
 o.aggro=true
 let pace=(boss?136:o.type?108:145)+min(8,run.sector)*5
 let speed=pace*clamp((d-(boss?340:o.type?310:226))*.019,-.84,1)
 let orbit= (boss?65:88)*o.orbit*clamp(2-d/300)
 o.a+=turn(o.a,t)*min(1,dt*4)
 o.x+=(cos(t)*speed-sin(t)*orbit)*dt
 o.y+=(sin(t)*speed+cos(t)*orbit)*dt
 if(d<630&&(o.cool-=dt)<=0&&!death){
  let speed=boss?255:o.type?267:218,aim=atan2(ship.y-o.y+ship.vy*.17,ship.x-o.x+ship.vx*.17)
  if(boss){
   for(let k=-2;k<=2;k++)shoot(o,aim+k*.21,speed,0,true,17)
   if(o.hp<o.max*.55)for(let k=0;k<14;k++)shoot(o,aim+k*TAU/14+elapsed,171,0,true,12)
  }else{
   shoot(o,aim,speed,0,true,o.type?16:11)
   if(o.type)for(let a of [-.21,.21])shoot(o,aim+a,speed,0,true,11)
  }
  audio.sfx('enemy');o.cool=(boss?1.65:1.95+Math.random()*1.15)/(1+min(.45,run.sector*.05))
 }
}
function movement(){
 let x=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 let y=stick.y+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
 let d=max(1,hypot(x,y));return [x/d,y/d]
}
function pilot(dt){
 const p=ship,[x,y]=movement(),speed=(326+run.rank[2]*20)*shipStats().speed
 for(let k of ['inv','shot','boost','boostWait','pulse','hurt'])p[k]=max(0,p[k]-dt)
 if(p.hurt===0)p.shield=min(shieldMax(),p.shield+(10+run.rank[1]*3)*dt)
 if(keys.has('Space'))boost()
 triggerBuffer=max(0,triggerBuffer-dt)
 const shooting=clicking||firing||keys.has('KeyF')||keys.has('KeyJ')||triggerBuffer>0||(run.autoFire&&!!nearest('enemy',730,p,true))
 let dir=p.a,snap=false
 if(aim){dir=atan2(aim.y,aim.x)}
 else if(clicking&&mouse||triggerBuffer&&queuedAim){
  let at=clicking?mouse:queuedAim
  dir=atan2(at.y-originY,at.x-originX)
  let lock=nearest('enemy',65/zoom,{x:p.x+(at.x-originX)/zoom,y:p.y+(at.y-originY)/zoom})
  if(lock)dir=bearing(p,lock)
 }else if(shooting){
  let target=nearest('enemy',780,p,true)||nearest('crate',730,p,true)||nearest('rock',640,p,true)||nearest('enemy',680)
  if(target){dir=bearing(p,target);snap=true}
  else if(x||y)dir=atan2(y,x)
 }else if(x||y)dir=atan2(y,x)
 p.a+=turn(p.a,dir)*min(1,dt*(shooting?24:12))
 if(shooting&&p.shot===0&&p.boost===0){
  let a=snap||abs(turn(p.a,dir))<.27?dir:p.a
  if(abs(turn(p.a,dir))<.65){
   shipFire(p,a);triggerBuffer=0;audio.sfx('shot')
  }
 }
 let k=1-exp(-dt*(x||y?9:7.5))
 p.vx=mix(p.vx,x*speed,k);p.vy=mix(p.vy,y*speed,k)
 p.x+=(p.boost>0?p.dx*1030:p.vx)*dt;p.y+=(p.boost>0?p.dy*1030:p.vy)*dt
 if(p.boost>0)burst(p.x,p.y,'#22ccff',3,116,.36)
}
function simulate(dt){
 elapsed+=dt;run.seconds+=dt
 if((streakLife-=dt)<=0)streak=0
 if((nextSave-=dt)<0){nextSave=4;save()}
 if(jump>0){
  jump-=dt
  if(jump<=0){
   jump=0;let fresh=destination>run.visited
   run.sector=destination;run.visited=max(run.visited,run.sector);newSector()
   updatePlanet()
   notify('Sector '+pad(run.sector+1)+'  ·  '+sectorName()+(fresh?'\nNew sector discovered':''),3)
   if(fresh)run.points+=500
   if(viaGate)progress('gate')
   save()
  }
  return
 }
 if(death){
  death=max(0,death-dt);if(!death)openPanel('dead')
  return
 }
 pilot(dt);run.flight+=dt*(ship.boost?1030:hypot(ship.vx,ship.vy))
 if(op){campaignTick(dt);if(screen||op?.finished)return}
 else{terrain();raceUpdate(dt)}
 updateWing(dt);threatEffects(dt)
 let nearby=[],p=ship
 if(!op&&(raidTime-=dt)<=0){
  raidTime=max(14,24-run.sector*.7)
  if(objects.filter(o=>o.kind==='enemy'&&dist(o,p)<790).length<4){
   let a=Math.random()*TAU
   for(let j=-1;j<2;j++){let t=a+j*.19,x=p.x+cos(t)*602,y=p.y+sin(t)*602
    if(j===0||run.sector>=3&&j===1)spawnThreat(x,y,['lancer','sniper','bomber'][floor(Math.random()*3)])
    else hostile(x,y)}
   notify('Incoming raiders',1.5)
  }
 }
 for(let o of objects){
  if(o.dead)continue
  if(o.life&&(o.life-=dt)<=0){remove(o);continue}
  let d=dist(o,p)
  if(d>1650&&!o.boss)continue
  if(o.flash)o.flash=max(0,o.flash-dt)
  if(o.kind==='enemy'){if(o.special)threatAI(o,d,dt);else enemyAI(o,d,dt)}
  if(o.kind==='shard'||o.kind==='repair'){
   let range=118+run.rank[3]*22
   if(d<range){
    let pull=clamp(dt*(8+12*(1-d/range)))
    o.x+=(p.x-o.x)*pull;o.y+=(p.y-o.y)*pull
    if(d<32)collect(o)
   }
  }else if(o.kind==='gate'){
   if(d<54&&!race){goTo(run.sector+1,true);break}
  }else{
   nearby.push(o)
   let gap=(o.kind==='rock'?.83*o.r:o.r)+18
   if(d<gap){
    if(p.boost>0){
     if(!o.rammed||elapsed-o.rammed>.3){hit(o,14);o.rammed=elapsed}
    }else{
     let a=bearing(o,p),x=cos(a),y=sin(a)
     p.x+=x*(gap-d);p.y+=y*(gap-d)
     let v=p.vx*x+p.vy*y
     if(v<0){p.vx-=x*v*1.35;p.vy-=y*v*1.35}
     if(o.kind==='enemy'||v<-193)wound(o.boss?30:o.kind==='rock'?9:15)
    }
   }
  }
 }
 for(let a of shots){
  if(a.homing){
   const target=nearest('enemy',650,a)
   if(target){
    let dir=atan2(a.vy,a.vx),v=hypot(a.vx,a.vy),delta=turn(dir,bearing(a,target))
    if(abs(delta)<2.2){
     dir+=clamp(delta,-dt*a.homing,dt*a.homing)
     a.vx=v*cos(dir);a.vy=v*sin(dir)
    }
   }
  }
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt
  if(a.hostile&&dist(a,p)<24){wound(a.power);a.life=0;continue}
  for(let o of nearby){
   if(o.dead||a.passed?.has(o)||(a.hostile&&o.kind!=='rock'))continue
   let r=o.r*(o.kind==='rock'?.86:1)+4
   if(abs(a.x-o.x)>r||abs(a.y-o.y)>r||dist(o,a)>r)continue
   if(!a.hostile){
    hit(o,a.power);if(o.kind==='enemy')o.aggro=true
    if(a.splash){
     wave(a,a.color,a.splash,.22)
     for(let other of nearby)if(other!==o&&dist(a,other)<a.splash+other.r)hit(other,a.power*.68)
    }
   }
   burst(a.x,a.y,a.color||(a.hostile?'#ff6d71':'#73f9ff'),4,93,.22)
   if(a.pierce>0){
    if(!a.passed)a.passed=new Set()
    a.passed.add(o);a.pierce--;continue
   }
   a.life=0;break
  }
 }
 shots=shots.filter(a=>a.life>0);objects=objects.filter(o=>!o.dead)
 if(waypoint&&dist(waypoint,ship)<53){waypoint=null;notify('Waypoint reached',1.25)}
}
