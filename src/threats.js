// Rival squadrons. Their silhouettes, warning colors and movement all identify the attack.
const threatSpecs={
 lancer: {name:'Lancer',  type:3,color:'#ff355f',rim:'#ffae98',r:24,hp:9,  boss:false,range:265,speed:188},
 sniper: {name:'Sniper',  type:4,color:'#e74aff',rim:'#ffcaff',r:25,hp:10, boss:false,range:332,speed:118},
 bomber: {name:'Bomber',  type:5,color:'#ff8c26',rim:'#fff29c',r:32,hp:15, boss:false,range:232,speed:147},
 carrier:{name:'Monarch', type:6,color:'#ff4238',rim:'#ffcc82',r:86,hp:150,boss:true, range:270,speed:130},
 hydra:  {name:'Hydra',   type:7,color:'#b663ff',rim:'#f5baff',r:79,hp:185,boss:true, range:297,speed:137},
 eclipse:{name:'Eclipse', type:8,color:'#ff7438',rim:'#ffeb98',r:91,hp:225,boss:true, range:321,speed:122}
}
const threatTiles={}
function threatArt(){
 // All geometry is in a common 240-unit square, with the muzzle pointing east.
 for(let [kind,s] of Object.entries(threatSpecs)){
  threatTiles[kind]=stamp(240,s.boss?3:1.5,g=>{
   const ink='#080d1d',shadow='#20223c',silver='#cbd8ee',steel='#7886ae',h=s.color,edge=s.rim
   const hull=(vertices,tint,border=ink,w=1.8)=>poly(g,vertices,tint,border,w)
   const pin=(x,y,X,Y,tint,w=2)=>line(g,x,y,X,Y,tint,w)
   const disc=(x,y,r,color,w)=>circle(g,x,y,r,color,w)
   const plating=grad(g.createLinearGradient(0,-34,0,34),steel,silver,'#fdfafa','#acbbdc',shadow)
   const red=grad(g.createLinearGradient(0,-26,0,29),h,edge,h,ink)
   function lamp(x,y,r){
    disc(x,y,r+2,ink)
    disc(x,y,r,h)
    disc(x-1,y-1,r*.55,'#fff4eb')
    g.save();g.globalCompositeOperation='lighter';glow(g,x,y,r*3.6,h,.85);g.restore()
   }
   function radial(count,fn){
    g.save()
    for(let n=0;n<count;n++){fn(n);g.rotate(TAU/count)}
    g.restore()
   }
   function duct(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r)
    hull([-17,-10,-6,-13,19,-9,24,0,19,9,-6,13,-17,10],shadow,steel)
    for(let j=-12;j<0;j+=4)pin(j,-9,j,9,steel,2)
    pin(-16,-9,-16,9,h,5);pin(-17,-7,-17,7,'#fffde2',2)
    glow(g,-21,0,18,h,.9,.57);g.restore()
   }
   function cockpit(len,width){
    g.save();g.scale(len/72,width/30)
    hull([-34,-8,-19,-15,16,-13,38,0,16,13,-19,15,-34,8],ink,silver)
    hull([-23,0,-8,-10,12,-8,30,0,9,8,-9,10],red,h)
    pin(-8,-6,16,-3,'#fff8da',2.5);lamp(5,0,4);g.restore()
   }
   g.lineJoin='round'
   if(kind==='lancer'){
    mirror(g,top=>{
     // Swept stabilizers and a long split ram.
     hull([-79,4,-99,73,-54,47,39,16,74,4],shadow,edge)
     hull([-93,68,-67,27,19,20,-36,38],h)
     hull([-93,68,-49,36,-28,35],top?edge:h)
     hull([-61,62,-17,37,1,34,-22,50],steel)
     duct(-59,22,1.1)
     hull([-49,2,-57,27,-10,28,94,7,108,3,6,5],top?silver:steel)
     hull([-41,17,-45,28,-8,29,59,13,-11,16],h)
     hull([-44,21,-25,18,-4,19,-28,24],ink)
     pin(23,13,101,5,edge,3)
     pin(-84,62,-62,45,'#fff1dd',2)
    })
    hull([-79,0,-55,-15,-6,-19,72,0,-6,19,-55,15],red)
    cockpit(81,22)
   }else if(kind==='sniper'){
    mirror(g,top=>{
     // The long negative space between these fins is the rail channel.
     hull([-43,8,-89,22,-83,43,-47,65,8,73,-17,36,40,15],shadow,edge)
     hull([-85,35,-40,39,3,69,-39,59],h)
     hull([-81,26,-49,13,-2,28,-21,42,-60,34],top?silver:steel)
     pin(-55,29,-34,30,ink,5)
     hull([-24,7,76,6,102,11,48,18,-28,29],steel)
     hull([-12,15,21,8,68,11,18,20],ink)
     pin(11,13,89,10,h,4)
     for(let j=0;j<4;j++)pin(6+j*10,15,10+j*10,10,edge,2)
     duct(-48,11,.82);lamp(-39,43,5)
    })
    cockpit(58,33);lamp(31,0,7)
   }else if(kind==='bomber'){
    mirror(g,top=>{
     hull([-78,6,-64,63,-36,77,31,74,70,44,78,14,45,1],shadow,edge)
     duct(-68,38,1.3)
     hull([-59,16,-46,60,-13,70,35,62,62,45,69,25,18,13],top?silver:steel)
     hull([-43,49,-31,64,10,69,33,60,36,50],h)
     hull([-62,17,-50,38,36,41,62,18],ink)
     for(let j=0;j<3;j++){
      let x=-30+j*27
      disc(x,32,13,ink,2);disc(x,32,10,shadow);disc(x,32,9,h,2.4);lamp(x,32,3.7)
     }
     for(let x=-22;x<8;x+=9)pin(x,53,x+7,63,ink,4)
    })
    duct(-75,0,1.14)
    hull([-66,-15,57,-22,87,-9,87,9,57,22,-66,15],red)
    hull([-55,-19,-19,-24,22,-17,39,0,22,17,-19,24,-55,19],plating)
    cockpit(61,30)
    pin(61,-11,61,11,ink,7);pin(70,-11,70,11,edge)
   }else if(kind==='carrier'){
    // Armored flight deck with paired launch bays, runway lights and exposed turbines.
    mirror(g,top=>{
     let face=top?silver:steel
     hull([-88,8,-99,43,-89,73,-46,80,-21,92,31,88,78,51,95,22,61,0],shadow,edge)
     hull([-86,53,-39,63,32,74,56,58,35,81,-20,90,-63,73],top?h:'#b93632')
     for(let x=-16;x<=22;x+=8)pin(x,78,x+4,86,ink,3)
     duct(-87,24,.94);duct(-76,59,1.13);duct(-57,74,.51)
     hull([-85,12,-68,43,-24,40,39,27,60,4],steel)
     hull([-88,35,-69,49,-43,48,-22,29,-46,22],face)
     hull([-55,60,-43,70,23,74,70,51,79,28,60,19,-30,39],face)
     hull([-53,60,-41,66,26,63,58,52,62,38,-45,40],ink)
     hull([-40,58,29,58,53,48,25,43,-40,45],shadow)
     pin(-40,51,41,51,steel,.95)
     for(let x=-35;x<24;x+=10){
      pin(x,47,x+5,51,edge,1);pin(x,55,x+5,51,edge,1)
      pin(x,42,x+5,42,h,1.7);pin(x,60,x+5,60,h,1.7)
     }
     for(let x=-70;x<-51;x+=4)pin(x,31,x+7,41,ink,2)
     hull([3,18,52,11,93,23,66,37,46,24,20,30],h)
     hull([41,33,63,34,78,48,53,48],ink)
     pin(59,42,89,42,steel,6);pin(66,42,92,42,ink,2);pin(79,42,92,42,h,2)
     disc(58,41,9,ink);disc(58,41,7,steel);lamp(58,41,3)
     lamp(-78,45,2.5);lamp(-43,71,2)
    })
    duct(-83,0,.84)
    hull([-82,-11,-62,-23,48,-22,92,-13,104,0,92,13,48,22,-62,23,-82,11],plating)
    hull([-62,-12,-29,-20,27,-15,45,0,27,15,-29,20,-62,12],red)
    cockpit(53,23)
    for(let x=-58;x<-35;x+=5)pin(x,-10,x,10,shadow,2.4)
    hull([46,0,62,-10,90,-6,100,0,90,6,62,10],ink)
    pin(62,0,93,0,h,4);pin(70,0,94,0,'#fff3d7',1)
   }else if(kind==='hydra'){
    // Three coiled arms ending in independent plasma forks.
    disc(0,0,62,ink);disc(0,0,54,h,2);disc(0,0,58,steel,3)
    radial(3,()=>{
     hull([16,-23,26,-59,52,-83,46,-48,74,-30,94,-24,61,7,41,33,24,42],shadow,edge)
     hull([24,-25,27,-55,49,-78,36,-44,59,-26,42,-15],h)
     hull([24,8,40,32,77,42,48,48,11,25],plating)
     hull([36,0,49,-24,78,-31,103,-27,73,-11,62,12,36,24],plating)
     hull([55,-7,76,-18,105,-20,85,-8,71,4,59,16],ink)
     hull([52,9,73,4,99,11,79,23,40,17],h)
     pin(57,8,94,11,edge)
     for(let x=34;x<59;x+=6)pin(x,-6,x+4,-18,shadow,2.5)
     disc(65,-1,15,ink);disc(65,-1,13,steel,1.6);lamp(65,-1,9)
     lamp(86,-12,3)
    })
    disc(0,0,39,ink);disc(0,0,37,h,2)
    radial(12,()=>hull([25,-4,33,-7,33,5,25,3],silver))
    lamp(0,0,20);disc(0,0,17,ink);disc(0,0,14,shadow);lamp(0,0,9)
   }else{
    // Armored orbital segments surround a dark, gravitationally lensed core.
    disc(0,0,80,ink);disc(0,0,75,h,3);disc(0,0,86,steel,2)
    radial(12,n=>{
     hull([58,-16,85,-23,91,-14,90,11,78,22,58,15],n%2?steel:silver)
     hull([56,-8,73,-16,89,-7,76,9,56,15],shadow)
     if(n%2){
      hull([69,-15,88,-24,113,-9,91,-3,72,18,63,14],ink,edge,1.3)
      hull([73,-11,86,-19,107,-10,84,-6,69,8],red)
      lamp(75,2,3)
     }else{
      for(let a of [-8,0,8])pin(67,a,80,a-3,h,2)
      pin(83,-9,83,8,ink,2)
     }
    })
    disc(0,0,62,ink);disc(0,0,60,edge,1.8)
    radial(36,()=>pin(55,0,58,0,h,2))
    let well=g.createRadialGradient(0,0,28,0,0,56)
    well.addColorStop(0,'#fffde3');well.addColorStop(.12,edge);well.addColorStop(.35,h);well.addColorStop(1,ink)
    disc(0,0,55,well)
    disc(0,0,28,'#010314');disc(0,0,29,'#fff7bb',2)
    g.save();g.globalCompositeOperation='lighter'
    g.scale(1,.14);disc(0,0,83,'#ff93398f',5);disc(0,0,72,'#ffbc44db',4)
    g.restore()
   }
  })
 }
}

let battlefield=[]
function clearHazards(){battlefield=[]}
function spawnThreat(x,y,kind){
 let spec=threatSpecs[kind]
 if(!spec)throw new TypeError('Unknown enemy archetype')
 let hp=spec.hp+(spec.boss?7:1)*min(14,run.sector)
 let o={kind:'enemy',special:kind,type:spec.type,boss:spec.boss,tint:spec.color,
  x,y,ax:x,ay:y,r:spec.r,hp,max:hp,seed:Math.random()*TAU,
  a:bearing({x,y},ship),orbit:Math.random()<.5?-1:1,phase:1,
  cool:spec.boss?.8:.31+Math.random()*.42,cycle:0,cast:null,dash:0,recoil:0}
 objects.push(o)
 return o
}
function threatRound(o,a,speed,power,offset=0,width=5){
 shoot(o,a,speed,offset,true,power)
 const b=shots[shots.length-1]
 b.color=o.tint;b.width=width;b.trail=speed>470?.65:.96
 b.life=min(b.life,1050/speed)
}
function threatPattern(o){
 let p=o.phase
 switch(o.special){
  case 'lancer':return ['ram',.86]
  case 'sniper':return ['rail',1.06]
  case 'bomber':return ['mine',.72]
  case 'carrier':return [['salvo','launch','strikes','salvo'][o.cycle%4],1.04-.055*p]
  case 'hydra':return [['fork','spiral','cross'][o.cycle%3],1.07-.06*p]
  case 'eclipse':return [['ring','strikes','rail','ring','cross'][o.cycle%5],1.14-.07*p]
 }
}
function armThreat(o,d){
 let [move,duration]=threatPattern(o),p=o.phase
 // The firing solution freezes before impact. Even offscreen snipers paint the whole lane.
 let heading=bearing(o,ship)
 let cast={move,duration,time:duration,a:heading,lines:[],points:[],length:960}
 if(move==='ring'){
  cast.a+=o.orbit*(.74+.045*p);cast.gap=.74-.05*p
 }else if(move==='strikes'||move==='mine'){
  let n=move==='mine'?1:2+p
  let span=move==='mine'?0:144
  for(let i=0;i<n;i++){
   let reach=i?span:0,dir=heading+o.orbit*(i-2)*1.44
   cast.points.push({x:ship.x+ship.vx*.23+reach*cos(dir),y:ship.y+ship.vy*.23+reach*sin(dir)})
  }
 }else if(move==='ram'){
  cast.length=min(685,d+154)
  cast.lines.push([0,0])
 }else if(move==='salvo'){
  for(let side of [-1,1])for(let i=-p;i<=p;i++)cast.lines.push([i*.155,side*43])
 }else if(move==='fork'||move==='cross'){
  let count=move==='fork'?3:6
  for(let i=0;i<count;i++)cast.lines.push([i*TAU/count,0])
 }else if(move==='rail'){
  let n=o.boss?p-1:0
  for(let i=-n;i<=n;i++)cast.lines.push([0,78*i])
 }
 o.cast=cast
}
function releaseThreat(o){
 const cast=o.cast,p=o.phase,a=cast.a
 o.cast=null;o.cycle++;o.recoil=.24
 o.cool=o.boss?1.22-.16*p:1.61
 audio.sfx('enemy')
 switch(cast.move){
  case 'ram':
   o.dash=cast.length/864;o.a=a;o.cool=1.16
   wave(o,o.tint,64,.22)
   break
  case 'rail':
   for(let [da,offset] of cast.lines)threatRound(o,a+da,820,24,offset,9)
   o.cool=o.boss?.85:1.54
   break
  case 'mine':
   for(let point of cast.points){
    battlefield.push({kind:'mine',x:o.x,y:o.y,tx:point.x,ty:point.y,originX:o.x,originY:o.y,
     r:95,t:0,duration:4.8,arm:0,tint:o.tint})
   }
   for(let side of [-1,1])threatRound(o,a+side*.24,224,10)
   o.orbit*=-1
   break
  case 'strikes':
   for(let point of cast.points){
    wave(point,o.tint,113,.36)
    burst(point.x,point.y,o.tint,15,202,.5)
    if(dist(point,ship)<=89)wound(21)
   }
   audio.sfx('boom')
   break
  case 'launch':{
   // A surviving wing occupies its launch slots, limiting reinforcement growth.
   let wingSize=objects.filter(v=>!v.dead&&v.carrier===o).length
   for(let i=wingSize;i<2;i++){
    let dir=o.a+(i?1:-1)*1.78,x=o.x+cos(dir)*112,y=o.y+sin(dir)*112
    let child=p>=2&&!i?spawnThreat(x,y,'lancer'):hostile(x,y)
    child.carrier=o;child.aggro=true
    burst(x,y,o.tint,12,125,.4)
   }
   wave(o,o.tint,152,.4)
   break
  }
  case 'salvo':
   for(let [da,offset] of cast.lines)threatRound(o,a+da,252+p*19,14,offset)
   break
  case 'fork':
   for(let [da] of cast.lines)for(let i=-p;i<=p;i++)threatRound(o,a+da+.185*i,258,14)
   break
  case 'cross':
   for(let [da] of cast.lines){
    threatRound(o,a+da,477,19,0,8)
    if(p>=2)for(let i of [-1,1])threatRound(o,a+da+.16*i,242,11)
   }
   break
  case 'spiral':
   o.spin={angle:a,left:4+p,wait:0}
   o.cool=1.85;o.orbit*=-1
   break
  case 'ring':
   battlefield.push({kind:'ring',owner:o,x:o.x,y:o.y,tint:o.tint,t:0,r:o.r,
    a,gap:cast.gap,speed:194+24*p,duration:3.6})
   o.orbit*=-1
   break
 }
}
function threatAI(o,d,dt){
 const spec=threatSpecs[o.special]
 if(!o.boss&&(d>935||d>690&&!o.aggro)){
  o.aggro=false;o.cast=null;o.dash=0
  return
 }
 if(death||jump)return
 o.aggro=true
 o.recoil=max(0,o.recoil-dt)
 const phase=o.boss?o.hp<o.max*.31?3:o.hp<o.max*.66?2:1:1
 if(phase>o.phase){
  o.phase=phase;o.orbit*=-1
  wave(o,o.tint,o.r*1.7,.55);burst(o.x,o.y,spec.rim,18,190,.61)
 }
 if(o.spin){
  let s=o.spin
  s.wait-=dt
  if(s.wait<=0){
   for(let i=0;i<3;i++)threatRound(o,s.angle+i*TAU/3,229,12)
   s.angle+=o.orbit*.245
   audio.sfx('enemy')
   s.wait=.175
   if(--s.left<=0)o.spin=null
  }
 }
 if(o.dash>0){
  let v=864*min(dt,o.dash)
  o.x+=cos(o.a)*v;o.y+=sin(o.a)*v;o.dash=max(0,o.dash-dt)
  return
 }
 if(o.cast){
  o.cast.time-=dt
  if(o.cast.move!=='ring')o.a+=turn(o.a,o.cast.a)*min(1,dt*10)
  if(o.cast.time<=0)releaseThreat(o)
  return
 }
 let a=bearing(o,ship)
 o.a+=turn(o.a,a)*min(1,dt*(o.boss?3.8:6))
 // Keep the player's target within the shorter dimension on a phone.
 let range=min(spec.range,max(211,min(viewW,viewH)*.42-o.r*.49))
 let speed=spec.speed+min(8,run.sector)*3
 let radial=clamp((d-range)/112,-.84,1)*speed
 if(o.boss&&d>810)radial+=min(330,(d-810)*.48)
 let arc=clamp(2-d/345)*o.orbit*(o.boss?46+11*phase:o.special==='bomber'?125:73)
 o.x+=dt*(cos(a)*radial-sin(a)*arc)
 o.y+=dt*(sin(a)*radial+cos(a)*arc)
 if(d<(o.special==='lancer'?436:o.boss?488:528)&&(o.cool-=dt)<=0)armThreat(o,d)
}
function threatEffects(dt){
 for(let h of battlefield){
  h.t+=dt
  if(h.owner?.dead||dist(h,ship)>1450){h.t=h.duration;continue}
  if(h.kind==='mine'){
   // The canister decelerates before its proximity fuse becomes live.
   let travel=1-(1-clamp(h.t/.56))**2
   h.x=mix(h.originX,h.tx,travel);h.y=mix(h.originY,h.ty,travel)
   if(h.t>.56&&(dist(h,ship)<114||h.arm>0||h.t>4.14))h.arm+=dt
   if(h.arm>=.58){
    if(dist(h,ship)<=h.r)wound(21)
    h.t=h.duration;wave(h,h.tint,h.r,.28);burst(h.x,h.y,h.tint,17,185,.45);audio.sfx('boom')
   }
  }else{
   h.r+=h.speed*dt
   let inGap=abs(turn(h.a,bearing(h,ship)))<h.gap
   if(!h.hit&&!inGap&&abs(dist(h,ship)-h.r)<21){
    wound(20);h.hit=true
   }
  }
 }
 if(battlefield.length)battlefield=battlefield.filter(h=>h.t<h.duration)
}
function pulseHazards(x,y,r){
 let p={x,y}
 battlefield=battlefield.filter(h=>{
  let d=dist(h,p)
  if((h.kind==='ring'?abs(h.r-d):d)>r+30)return true
  if(h.kind==='mine')burst(h.x,h.y,'#63faff',12,155,.4)
  else wave(h,'#63faff',h.r,.37)
  return false
 })
}

function threatArc(x,y,r,a,b,color,width){
 c.beginPath();c.arc(x,y,r,a,b)
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function threatDraw(o,x,y){
 let spec=threatSpecs[o.special],a=o.a,t=lowMotion?0:clock
 let wind=o.cast?1-o.cast.time/o.cast.duration:0
 let size=o.r*2.82
 c.save();c.translate(x,y)
 sprite(c,shadow,0,0,size*1.65)
 if(o.special==='eclipse')a=t*.32*o.orbit
 if(o.special==='hydra'&&o.spin)a=o.spin.angle
 c.rotate(a)
 if(o.type<=6){
  let length=o.r*(o.dash?4.6:o.boss?.85:1.5)+sin(t*25)*3
  let engine=o.special==='carrier'?.27:o.special==='bomber'?.44:o.special==='lancer'?.25:.13
  for(let side of [-1,1])jet(c,-o.r*(o.type===4?.7:.96),o.r*side*engine,length,o.boss?12:5,o.tint)
 }
 sprite(c,threatTiles[o.special],o.recoil?-o.recoil*14:0,0,size)
 c.globalCompositeOperation='lighter'
 if(o.special==='eclipse'){
  // The two rims counter-rotate. A new satellite lights up with each phase.
  c.rotate(-a*1.68)
  for(let i=0;i<o.phase+2;i++){
   c.rotate(TAU/(o.phase+2))
   threatArc(0,0,111,-.53,.32,o.tint+'b2',1.8)
   glow(c,111,0,20,o.tint,.88);circle(c,111,0,4,spec.rim)
  }
 }else if(o.special==='hydra'){
  for(let i=0;i<3;i++){
   glow(c,61,-1,30+22*wind,o.tint,.49+.4*wind)
   c.rotate(TAU/3)
  }
 }else if(o.special==='carrier'){
  for(let side of [-1,1]){
   glow(c,58,side*41,17+22*wind,o.tint,.56+.44*wind)
   if(o.cast?.move==='launch')glow(c,2,side*51,56,o.tint,.92,.28)
  }
 }else if(o.cast){
  glow(c,o.r*.96,0,11+26*wind,o.tint,.52+.44*wind)
 }
 c.restore()
 if(o.hp<o.max&&!o.boss){
  let y1=y-o.r*1.32
  line(c,x-23,y1,x+23,y1,'#2a142d',5)
  line(c,x-23,y1,x-23+46*clamp(o.hp/o.max),y1,o.tint,3)
 }
}
function targetReticle(x,y,r,k,color){
 circle(c,x,y,r,color+'1d')
 circle(c,x,y,r,color+'a9',1.4)
 circle(c,x,y,r*(1-k)+1,color+'cb',2.2)
 threatArc(x,y,r+4,-PI/2,-PI/2+k*TAU,color,3)
 for(let i=0;i<4;i++){
  let a=PI*.5*i
  line(c,x+cos(a)*r*.72,y+sin(a)*r*.72,x+cos(a)*r*1.12,y+sin(a)*r*1.12,'#ffe3db',1.65)
 }
}
function drawThreatCast(o){
 let b=o.cast,tint=o.tint,k=clamp(1-b.time/b.duration)
 let x=o.x-ship.x,y=o.y-ship.y
 c.save()
 if(b.move==='strikes'||b.move==='mine'){
  for(let point of b.points)targetReticle(point.x-ship.x,point.y-ship.y,b.move==='mine'?38:89,k,tint)
 }else if(b.move==='ring'){
  // The dark opening is safe. Cyan chevrons point into it before the wave launches.
  c.translate(x,y);c.rotate(b.a)
  let radius=129+12*k
  threatArc(0,0,radius,b.gap,TAU-b.gap,tint+'bb',4)
  for(let side of [-1,1]){
   let a=b.gap*side
   line(c,cos(a)*radius,sin(a)*radius,cos(a)*426,sin(a)*426,'#59ffd382',2)
   poly(c,[150,side*38,164,side*38,157,side*21],'#75ffe7')
  }
 }else if(b.move==='launch'||b.move==='spiral'){
  let n=b.move==='launch'?2:3
  for(let i=0;i<n;i++){
   let a=b.a+i*TAU/n+(n===2?PI/2:0)
   threatArc(x,y,o.r+13,-.5+a,a+.51,tint+'b3',3)
   line(c,x+cos(a)*o.r,y+sin(a)*o.r,x+cos(a)*(o.r+51*k),y+sin(a)*(o.r+51*k),tint,4)
  }
 }else{
  let ram=b.move==='ram',rail=b.move==='rail'
  let weight=ram?43:rail?18:8
  for(let [da,offset] of b.lines){
   c.save();c.translate(x,y);c.rotate(b.a+da);c.translate(0,offset)
   let l=b.length,u=o.r*.91
   line(c,u,0,l,0,tint+(k>.7?'38':'1a'),weight)
   if(k<.78)c.setLineDash([11,7])
   line(c,u,0,l,0,k>.78?'#fff0cf':tint,ram||rail?2.25:1.28)
   c.setLineDash([])
   if(ram||rail){
    for(let side of [-1,1])line(c,u,side*weight*.5,l,side*weight*.5,tint+'bb',1.5)
    for(let j=1;j<5;j++){
     let z=u+(l-u)*(j-1+k)/4
     poly(c,[z,-9,z+9,0,z,9,z+4,0],'#ffdcdb')
    }
   }
   c.restore()
  }
 }
 c.restore()
}
function drawHazards(){
 for(let o of objects)if(o.special&&o.cast&&!o.dead)drawThreatCast(o)
 for(let h of battlefield){
  let x=h.x-ship.x,y=h.y-ship.y
  c.save()
  if(h.kind==='mine'){
   if(h.arm>0)targetReticle(x,y,h.r,clamp(h.arm/.58),h.tint)
   c.translate(x,y);c.rotate(lowMotion?0:h.t*1.85)
   glow(c,0,0,37,h.tint,.68)
   for(let i=0;i<6;i++){
    poly(c,[8,-4,20,0,8,4],h.tint,'#ffe398',1)
    c.rotate(TAU/6)
   }
   circle(c,0,0,12,'#221735');circle(c,0,0,9,h.tint,2);circle(c,0,0,h.arm?7:4,'#fff1bb')
  }else{
   let start=h.a+h.gap,end=h.a+TAU-h.gap
   c.globalAlpha=clamp((h.duration-h.t)*2)
   threatArc(x,y,h.r-11,start,end,h.tint+'2c',24)
   threatArc(x,y,h.r,start,end,h.tint,7)
   threatArc(x,y,h.r,start,end,'#fff5b9',2)
   for(let a of [start,end])glow(c,x+cos(a)*h.r,y+sin(a)*h.r,25,'#73ffd9')
  }
  c.restore()
 }
}
