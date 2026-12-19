// Perspective layers, moving hardware and HUD instrumentation
const stage=$('space'),c=stage.getContext('2d',{alpha:false})
let sky,back,planet,moon,rocks,fighter,enemies,shard,gate,vortex,crate,shadow,stars,dust
function graphics(){
 sky=skyArt();moon=planetArt(0,true);rocks=Array.from({length:12},(_,i)=>rockArt(i,240))
 rhythmArt();fighter=interceptor();fleetArt();threatArt();enemies=[0,1,2].map(marauder);shard=prismArt()
 gate=gateArt();vortex=vortexArt();crate=cargoArt()
 shadow=stamp(128,1,q=>glow(q,0,0,64,'#01041c',.95))
 let R=rng(555)
 stars=Array.from({length:440},()=>({x:R(),y:R(),layer:R(),r:R()**6*1.5+.5}))
 dust=Array.from({length:76},(_,i)=>({x:R(),y:R(),r:2+R()**4*24,layer:.38+R()*.44,type:i%12}))
 updatePlanet()
}
function updatePlanet(){
 let n=run.sector%worlds.length
 planet=planetArt(n)
 back=sky
 if(n){
  back=canvas(sky.width,sky.height);let ctx=back.getContext('2d')
  if('filter' in ctx)ctx.filter='hue-rotate('+[0,93,42,-74,139,-14][n]+'deg)'
  ctx.drawImage(sky,0,0)
 }
}
function resize(){
 W=innerWidth;H=innerHeight;touch=matchMedia('(pointer:coarse)').matches||W<=750||H<=540
 document.body.classList.toggle('touch',touch)
 D=min(max(1,devicePixelRatio||1),[1.3,2.65,3][run.detail],sqrt([1900000,4300000,8700000][run.detail]/(W*H)))
 stage.width=round(W*D);stage.height=round(H*D)
 c.setTransform(D,0,0,D,0,0);c.imageSmoothingQuality='medium'
 zoom=clamp(min(W/1370,H/820),.4,2)
 if(W/H<1.42)zoom=clamp(min(W/(W<H?825:1160),H/850),.37,1.85)
 if(W/H>1.8)zoom=max(zoom,W/1640)
 viewW=W/zoom;viewH=H/zoom;originX=W/2;originY=H*(W<H?.485:.5)
 for(let id of ['radar','compass']){
  let a=$(id),w=a.clientWidth; a.width=round(w*D);a.height=id==='radar'?a.width:round(54*D)
 }
}
function backdrop(){
 c.imageSmoothingQuality='low'
 const w=max(W,H*1.6),h=w*.625
 let dx=(W-w)/2-ship.x*.03*zoom,dy=(H-h)/2-ship.y*.03*zoom
 dx=mod(dx,w)-w;dy=mod(dy,h)-h
 for(let x=dx;x<W;x+=w)for(let y=dy;y<H;y+=h)c.drawImage(back,round(x),round(y),Math.ceil(w)+1,Math.ceil(h)+1)
 let vx=ship.x*zoom,vy=ship.y*zoom
 let right=run.sector%2
 let r=min(H*.177,W*.253)*(run.sector===0?1:.85+.23*sin(run.sector*5))
 let px=(right?.78:.201)*W-.19*W*sin(vx*.56/W),py=H*(W<H?(W/H>.62?.306:.273):H<540?.366:.329)-H*.214*sin(vy*.48/H)
 let m=r*(.3+.09*sin(run.sector*7)),mx=px+(right?-1:1)*r*1.61+vx*.015,my=py-r*1.09+vy*.015
 if(mx>-m&&mx<W+m&&my>-m&&my<H+m)c.drawImage(moon,mx-m/2,my-m/2,m,m)
 drawPlanet(c,planet,px,py,r,(right?.34:-.34)+.06*sin(run.sector))
 c.save();c.globalCompositeOperation='lighter'
 let t=lowMotion?0:clock
 for(let i=0;i<(run.detail?stars.length:160);i++){
  let s=stars[i],l=.23+s.layer*.53
  let x=mod(s.x*W-vx*l+sin(i)*t*1.55,W),y=mod(s.y*H-vy*l+cos(i)*t*1.3,H)
  c.globalAlpha=.44+.28*sin(t*1.3+i)+.24*s.layer
  let size=s.r*clamp(W/1320,.7,1.6)
  if(i<8)flare(c,x,y,size*2,'#91bfff')
  else if(ship.boost||jump){
   let a=jump?ship.a:atan2(ship.dy,ship.dx),v=jump?(1.5-jump)*80:16*l
   line(c,x,y,x-v*cos(a),y-v*sin(a),'#86eaff',size*.67)
  }else{c.fillStyle='#c4d8ff';c.fillRect(x,y,size,size)}
 }
 c.restore()
 for(let o of dust){
  let x=mod(o.x*(W+80)-vx*o.layer,W+80)-40,y=mod(o.y*(H+80)-vy*o.layer,H+80)-40
  if(hypot(x-px,y-py)<r*1.22)continue
  c.globalAlpha=.21+o.layer*.42
  let size=o.r*zoom
  c.drawImage(rocks[o.type],x-size/2,y-size/2,size,size)
 }
 c.globalAlpha=1
}
function drawGate(o,x,y){
 let beat=audio.beat(),q=clock
 c.save();c.translate(x,y)
 c.globalCompositeOperation='lighter'
 glow(c,0,0,145,'#009dff',.46+.14*beat)
 glow(c,0,0,173,'#43dfff',.36,.034)
 c.globalCompositeOperation='source-over'
 c.transform(.76,0,-.115,1,0,0)
 sprite(c,vortex,0,0,166,q*.36)
 sprite(c,gate,0,0,211,-q*.14)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<40;i++){
  let a=i*13.761-q*.26,d=76+mod(43*i-q*14,43)
  c.globalAlpha=clamp(1-(d-75)/44)
  circle(c,cos(a)*d,sin(a)*d,i%3===0?1.6:.8,'#78faff')
 }
 c.restore()
}
function drawThing(o,x,y){
 let t=clock
 if(o.kind==='rock'){
  sprite(c,rocks[o.type],x,y,2.17*o.r,.35*sin(o.seed+t*.12))
 }else if(o.kind==='enemy'){
  if(o.special){threatDraw(o,x,y);return}
  let j=o.r*3.37
  sprite(c,shadow,x,y,j*1.5)
  sprite(c,enemies[o.type],x,y,j,o.a)
  if(o.cool<.48&&o.aggro){c.save();c.globalCompositeOperation='lighter';glow(c,x+cos(o.a)*o.r,y+sin(o.a)*o.r,25,'#ff4a4c');c.restore()}
  if(o.hp<o.max||o.boss){
   let k=o.boss?110:42
   line(c,x-k/2,y-o.r*1.26,x+k/2,y-o.r*1.26,'#371934',4)
   line(c,x-k/2,y-o.r*1.26,x-k/2+k*(o.hp/o.max),y-o.r*1.26,'#ff5172',3)
  }
 }else if(o.kind==='shard'){
  let a=t*1.9+o.seed,y1=y+sin(a)*3.7
  sprite(c,shard,x,y1,60+3*cos(a),.2+sin(a)*.19)
  if(sin(a*.68)>.9)flare(c,x-2,y1-8,(sin(a*.68)-.9)*24,'#fff1bd')
 }else if(o.kind==='repair'){
  glow(c,x,y,31,'#1dffa7',.76);circle(c,x,y,13,'#153543');circle(c,x,y,13,'#5affe5',2)
  line(c,x-7,y,x+7,y,'#afffe1',5);line(c,x,y-7,x,y+7,'#afffe1',5)
 }else if(o.kind==='crate')sprite(c,crate,x,y+3*cos(t),96,.31+.14*sin(t))
 if(o.flash){
  c.save();c.globalCompositeOperation='lighter';glow(c,x,y,o.r*2,'#ffefa8',.88);c.restore()
 }
}
function drawPlayer(){
 let p=ship,v=hypot(p.vx,p.vy)/352
 c.save();c.rotate(p.a)
 if(p.hurt>3.56||p.boost){
  let a=p.boost?1:(p.hurt-3.56)/.44
  c.globalAlpha=a;circle(c,0,0,59,'#42e9ff14');circle(c,0,0,59,p.shield||p.boost?'#66faff':'#ff748d',1.8)
  c.globalAlpha=1
 }
 sprite(c,shadow,0,0,170)
 let len=(p.boost||jump?235:started?59+82*v:113)+7*sin(clock*42)+9*audio.beat()
 if(run.craft){shipDraw(p,len);c.restore();return}
 for(let side of [-1,1]){
  let y=side*14.7
  jet(c,-49,y,len,8.6,p.boost?'#64eeff':'#008bff')
  for(let i=0;i<20;i++){
   let a=(i*.223+clock*1.63)%1,x=-48-a*len*1.38,k=y+sin(i*71+side)*(6+a*14)
   c.globalAlpha=(1-a)*.82
   line(c,x,k,x+3+5*(i%3),k,'#64cfff',i%3?.83:1.7)
  }
  c.globalAlpha=1
 }
 sprite(c,fighter,0,0,141)
 c.globalCompositeOperation='lighter'
 for(let s of [-1,1])glow(c,-48,s*14.8,14,'#00baff')
 if(sin(clock*3)>.78)flare(c,-41,-41,1.4,'#ff433d')
 c.restore()
}
function textAt(text,x,y,color='#fff',size=13){
 c.save();c.font='bold '+size+'px '+(size===11?'Consolas,monospace':'"Segoe UI",Arial,sans-serif')
 c.textAlign='center';c.fillStyle=color;c.shadowColor='#03051c';c.shadowBlur=5;c.fillText(text,x,y);c.restore()
}
function render(dt){
 backdrop()
 c.imageSmoothingQuality='medium'
 c.save()
 let offset=shake*(lowMotion||!run.shake?0:1)
 c.translate(originX+offset*(Math.random()-.5),originY+offset*(Math.random()-.5));c.scale(zoom,zoom)
 if(op)campaignDraw()
 let labels=[],things=[]
 for(let o of objects){
  if(o.dead)continue
  let x=o.x-ship.x,y=o.y-ship.y
  if(abs(x)>viewW/2+145||abs(y)>viewH*.55+145)continue
  if(o.kind==='gate'){
   if(race)c.globalAlpha=.28
   drawGate(o,x,y);c.globalAlpha=1;labels.push({x,y,text:race?'OFFLINE':'JUMP GATE',color:'#87f9ff',offset:98})
  }else if(o.kind==='rock')drawThing(o,x,y)
  else things.push(o)
 }
 for(let o of things){
  let x=o.x-ship.x,y=o.y-ship.y;drawThing(o,x,y)
  if(o.boss&&!o.special)labels.push({x,y,text:'WARDEN',color:'#ff95c2',offset:92})
  if(o.kind==='crate')labels.push({x,y,text:'CACHE',color:'#ffe19b',offset:51})
 }
 drawHazards()
 c.save();c.globalCompositeOperation='lighter'
 for(let a of shots){
  let x=a.x-ship.x,y=a.y-ship.y,color=a.color||(a.hostile?'#ff3158':'#1bdfff')
  let k=(a.hostile?.057:.023)*(a.trail||1)
  glow(c,x,y,18,color,.85)
  line(c,x-a.vx*k,y-a.vy*k,x,y,color,a.width||5)
  line(c,x-a.vx*k,y-a.vy*k,x,y,'#fff',2)
  if(a.hostile)circle(c,x,y,4.7,'#ffb370')
 }
 for(let w of waves){
  let p=1-w.life/w.duration,r=w.r*(1-(1-p)**3)
  c.globalAlpha=1-p
  circle(c,w.x-ship.x,w.y-ship.y,r,w.color,2.6)
  if(r>5){
   let g=c.createRadialGradient(w.x-ship.x,w.y-ship.y,r*.57,w.x-ship.x,w.y-ship.y,r)
   g.addColorStop(0,w.color+'00');g.addColorStop(1,w.color+'55');circle(c,w.x-ship.x,w.y-ship.y,r,g)
  }
 }
 for(let p of sparks){
  let x=p.x-ship.x,y=p.y-ship.y
  c.globalAlpha=p.life/p.duration
  line(c,x,y,x-p.vx*.034,y-p.vy*.034,p.color,p.r)
 }
 c.restore()
 raceDraw();drawWing()
 if(!death&&screen!=='dead')drawPlayer()
 c.restore()
 for(let o of labels){
  let x=originX+o.x*zoom,y=originY+(o.y-o.offset)*zoom
  if(y<(touch?86:116)||x<38||x>W-38||y>H-92||touch&&H>540&&y>H-235&&(x<110||x>W-105))continue
  c.letterSpacing='1.5px';textAt(o.text,x,y,o.color,touch?10:11);c.letterSpacing='0px'
 }
 for(let a of floats)textAt(a.text,originX+(a.x-ship.x)*zoom,originY+(a.y-ship.y)*zoom,a.color)
 if(started&&!jump&&!death){
  let obj=objective()
  if(obj)pointer(obj)
  if(streak>1&&streakLife>0)textAt('×'+streak+'   STREAK',W/2,touch?originY+max(55,zoom*87):H-103,'#ffd469',touch?11:13)
 }
 if(damage>0){
  let g=grad(c.createRadialGradient(originX,originY,H*.23,originX,originY,hypot(W,H)*.55),'#f3104100','#f3104133','#f3104199')
  c.globalAlpha=damage;c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1
 }
 if(jump>0&&!lowMotion){c.globalAlpha=clamp((1.45-jump)**2*.6);c.fillStyle='#a5faff';c.fillRect(0,0,W,H);c.globalAlpha=1}
}
function pointer(o){
 let x=(o.x-ship.x)*zoom,y=(o.y-ship.y)*zoom,t=atan2(y,x)
 let color=race?'#ff93fa':waypoint?'#c0a2ff':o.kind==='enemy'?'#ff7898':o.kind==='gate'?'#6beaff':'#ffda69'
 let rx=W*.5-30,ry=H*.5-(touch?max(98,min(H*.22,168)):123)
 if(abs(x)<rx&&abs(y)<ry){
  if(waypoint){c.save();c.translate(originX+x,originY+y);c.rotate(PI/4);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-8,-8,16,16);c.restore()}
  return
 }
 if(!waypoint&&abs(x)<W/2-10&&abs(y)<H/2-15)return
 let k=min(rx/max(.1,abs(x)),max(H*.21,ry)/max(.1,abs(y)))
 c.save();c.translate(originX+x*k,originY+y*k);c.rotate(t)
 poly(c,[-6,-8,9,0,-6,8,-2,0],color,'#0b1133',1)
 c.restore()
}
function effects(dt){
 shake=max(0,shake-28*dt);damage=max(0,damage-2.4*dt)
 for(let p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
 for(let w of waves)w.life-=dt
 for(let a of floats){a.life-=dt;a.y-=dt*42}
 sparks=sparks.filter(p=>p.life>0);waves=waves.filter(w=>w.life>0);floats=floats.filter(a=>a.life>0)
 if(toastLife>0&&(toastLife-=dt)<=0)$('toast').classList.remove('show')
}
function compass(){
 let a=$('compass'),w=a.width/D
 if(!w)return
 let g=a.getContext('2d');g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,w,54)
 g.textAlign='center';g.textBaseline='middle';g.font='bold 12px Consolas,monospace'
 let heading=mod(ship.a*180/PI+90,360),s=w/125
 for(let deg=floor(heading/5)*5-65;deg<=heading+65;deg+=5){
  let x=w/2+(deg-heading)*s,major=deg%45===0
  line(g,x,33,x,major?21:deg%15===0?24:28,major?'#ebf6ff':'#d4e0ff86',major?1.6:1)
  if(major){
   g.fillStyle='#f2fbff'
   g.fillText(['N','NE','E','SE','S','SW','W','NW'][mod(deg/45,8)],x,10)
  }
 }
 poly(g,[w/2-5,39,w/2+5,39,w/2,45],'#67efff')
 let o=objective()
 if(o){
  let x=w/2+turn(ship.a,bearing(ship,o))*180/PI*s
  poly(g,[x-5,27,x,20,x+5,27,x,34],race?'#ff87fa':'#ffdb5c','#ffefae')
 }
}
function radar(chart=false){
 let a=$(chart?'chart':'radar'),w=a.width,h=a.height,g=a.getContext('2d')
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.translate(w/2,h/2)
 let scale=w/(chart?380:144)
 g.scale(scale,scale)
 let rad=chart?190:70,k=rad/(chart?1850/mapZoom:880)
 g.save()
 if(!chart){
  circle(g,0,0,rad,'#060c22b8');circle(g,0,0,rad,'#a0d8ff8c',1)
  circle(g,0,0,rad-5,'#83c8ff2b',1)
  for(let i=0;i<72;i++){
   line(g,0,-rad+1,0,-rad+(i%9?3:7),i%9?'#9dc8ff5a':'#daefff',i%9?.85:1.6)
   g.rotate(TAU/72)
  }
  g.beginPath();g.arc(0,0,rad-6,0,TAU);g.clip()
 }
 for(let r of [.32,.64,.96])circle(g,0,0,rad*r,'#8bcfff31',.8)
 for(let i=0;i<4;i++){line(g,8,0,rad,0,'#87cfff38',.85);g.rotate(PI*.5)}
 if(!chart){
  g.save();g.rotate(ship.a)
  poly(g,[0,0,65,-38,65,38],grad(g.createLinearGradient(0,0,64,0),'#53cdff4a','#53cdff11'));g.restore()
 }
 for(let o of objects){
  let x=(o.x-ship.x)*k,y=(o.y-ship.y)*k
  if(abs(x)>rad||abs(y)>rad)continue
  if(o.kind==='rock'){if(o.r>42)circle(g,x,y,o.r*k*.72,'#728bb44c')}
  else if(o.kind==='shard')circle(g,x,y,chart?1.6:1.37,'#ffce59')
  else if(o.kind==='enemy')circle(g,x,y,o.boss?5:2.55,'#ff526a')
  else if(o.kind==='gate'){circle(g,x,y,4.25,'#37eaff',1.5);circle(g,x,y,1,'#f1ffff')}
  else if(o.kind==='crate')poly(g,[x-3,y,x,y-3,x+3,y,x,y+3],'#ffc436')
  else circle(g,x,y,2,'#6cffc8')
 }
 if(race)for(let i=race.i;i<race.points.length;i++){
  let o=race.points[i];circle(g,(o.x-ship.x)*k,(o.y-ship.y)*k,i===race.i?5:3,'#ff75e4',i===race.i?2.5:1)
 }
 if(op){
  let target=campaignTarget()
  if(target)circle(g,(target.x-ship.x)*k,(target.y-ship.y)*k,5.5,'#8affce',2)
 }
 if(waypoint)circle(g,(waypoint.x-ship.x)*k,(waypoint.y-ship.y)*k,5.5,'#ddafff',2)
 g.rotate(ship.a)
 poly(g,[-6,-5,9,0,-6,5,-3,0],'#bcfaff','#53e6ff',1)
 g.restore()
}
