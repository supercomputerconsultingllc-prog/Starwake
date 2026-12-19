// Rhythm bonus, point-to-point checkpoint races and the unlockable escort
let race=null,wing=null,ringSprite,escortSprite
function rhythmArt(){
 ringSprite=stamp(216,3,g=>{
  for(let i=0;i<12;i++){
   g.rotate(TAU/12)
   for(let [r,width,color] of [[85,15,'#d756ef18'],[85,7,'#dd59ff66'],[85,3,'#fdcaff'],[76,1.75,'#9b6aff'],[92,1.25,'#ffa7ee']]){
    g.beginPath();g.arc(0,0,r,.03,.479);g.strokeStyle=color;g.lineWidth=width;g.stroke()
   }
   poly(g,[72,0,83,-5,90,0,83,5],'#fffafe')
   glow(g,85,0,21,'#fd57fa',.92)
  }
 })
 escortSprite=stamp(70,4,g=>{
  mirror(g,side=>{
   poly(g,[-22,0,-31,15,-17,23,19,6,24,0],side?'#f8f8ff':'#a1bbd6','#183043',1.4)
   poly(g,[-20,7,-28,14,-18,20,-8,14],'#ff8129')
   line(g,-17,13,4,4,'#1c2859',2)
   line(g,-28,6,-32,14,'#5bffff',3)
  })
  poly(g,[-23,0,-11,-8,9,-7,18,0,9,7,-11,8],'#0c1f3a','#486797')
  circle(g,0,0,6,'#20dfff');glow(g,0,0,13,'#c1ffff')
 })
}
function onBeat(){
 let phase=audio.phase()
 return phase!=null&&min(phase,1-phase)*60/audio.tracks[run.track].bpm<.115
}
function startRun(){
 if(screen)closePanel()
 if(deck)launchFlight()
 let a=ship.a,r=rng(513+(run.sector*26+run.races)*117)
 let points=[],x=ship.x,y=ship.y,dir=r()<.5?1:-1
 let tempo=audio.tracks[run.track].bpm
 for(let i=0;i<8;i++){
  if(i%3===0)dir=-dir
  a+=dir*(r()*.59+.36)*(i?1:0)
  let d=i?420+90*r():300
  points.push({x:x+=cos(a)*d,y:y+=sin(a)*d,kind:'ring'})
 }
 race={points,i:0,time:26*60/tempo,limit:26*60/tempo,tempo,bonus:0}
 started=true;waypoint=null;notify('Beat run  ·  Fly through the pink rings',2.75)
 audio.sfx('level');clearRoute()
}
function clearRoute(){
 // Bend the course around features as new cells come into range.
 let obstacles=objects.filter(o=>o.kind==='rock'||o.kind==='crate'||o.kind==='gate')
 for(let i=race.i;i<race.points.length;i++){
  let pt=race.points[i]
  if(obstacles.every(o=>dist(pt,o)>o.r+88))continue
  let start=i?race.points[i-1]:ship,len=dist(start,pt),angle=bearing(start,pt)
  for(let j=1;j<=16;j++){
   let a=angle+Math.ceil(j/2)*.21*(j%2?1:-1)
   let next={x:start.x+len*cos(a),y:start.y+len*sin(a)}
   if(obstacles.every(o=>dist(next,o)>o.r+88)&&(!race.points[i+1]||dist(next,race.points[i+1])>235)){
    Object.assign(pt,next);break
   }
  }
 }
}
function raceUpdate(dt){
 if(!race)return
 let a=race
 a.time-=dt
 if(a.time<=0){race=null;notify('Time up  ·  Try again from the map');return}
 let point=a.points[a.i]
 if(dist(ship,point)<80){
  let perfect=onBeat()
  if(perfect)a.bonus++
  burst(point.x,point.y,'#ff89fd',28,255,.48);wave(point,'#fc83ff',162)
  if(perfect)label(point,'ON BEAT','#ffb6fa')
  ship.boostWait=0;audio.sfx('gem')
  if(++a.i===a.points.length){
   race=null
   let result=(a.limit-a.time)*a.tempo/60
   let pay=18+2*a.bonus
   run.credits+=pay;run.points+=pay*50;run.races++
   let record=!run.best||result<run.best
   if(record)run.best=result
   if(run.races===1){run.wing=true;wing=null}
   audio.sfx('level')
   notify('Beat run complete  ·  +'+pay+' shards\n'+(run.races===1?'Escort drone unlocked':(record?'New best  ·  ':'')+result.toFixed(1)+' beats'),4)
   save()
  }
 }
}
function raceDraw(){
 let a=race
 if(!a)return
 let b=audio.beat()
 c.save()
 for(let i=min(a.i+1,a.points.length-1);i>=a.i;i--){
  let o=a.points[i],x=o.x-ship.x,y=o.y-ship.y
  if(i!==a.i){
   let p=a.points[i-1]
   c.setLineDash([4,12]);line(c,p.x-ship.x,p.y-ship.y,x,y,'#ffbbfb99',2.7);c.setLineDash([])
   c.globalAlpha=.43
  }
  sprite(c,ringSprite,x,y,201+13*b,clock*.28)
  c.save();c.translate(x,y);c.scale(1/zoom,1/zoom)
  textAt(''+(i+1),0,6,'#ffe7ff',18);c.restore();c.globalAlpha=1
 }
 c.restore()
}
function updateWing(dt){
 if(!run.wing||!run.races){wing=null;return}
 if(!wing)wing={x:ship.x-90,y:ship.y+66,a:ship.a,wait:.2}
 let a=wing,t=ship.a+2.23+.12*sin(clock*2.5),k=1-exp(-dt*4.7)
 a.x=mix(a.x,ship.x+cos(t)*99,k);a.y=mix(a.y,ship.y+sin(t)*99,k)
 let o=nearest('enemy',525,a)
 a.a+=turn(a.a,o?bearing(a,o):ship.a)*min(1,dt*11)
 a.wait-=dt
 if(o&&a.wait<=0){
  shoot(a,bearing(a,o),935,0,false,2+run.rank[0]*.4)
  a.wait=.56;audio.sfx('shot')
 }
}
function drawWing(){
 if(!wing||!run.wing||death)return
 c.save();c.translate(wing.x-ship.x,wing.y-ship.y);c.rotate(wing.a)
 jet(c,-13,0,42,5,'#00aaff');sprite(c,escortSprite,0,0,46);c.restore()
}
function raceMenu(){
 let s=topLine('Beat run','Time trial')
 s+='<p>Fly through eight pink rings in 26 beats. Every ring recharges boost. Cross on the beat for extra shards. The timer uses the tempo you start with.</p>'
 if(race){
  s+='<div class="balance">'+race.i+' / 8 rings · '+race.time.toFixed(1)+' s left</div>'+button('resume','Keep racing','main')+button('cancelRace','Leave race')
 }else{
  let song=audio.tracks[run.track]
  s+='<div class="balance">'+song.name+' · '+(26*60/song.bpm).toFixed(1)+' s</div>'
  s+=run.races?'<p>Completed '+run.races+' runs · Best time '+run.best.toFixed(1)+' beats</p>':'<p>Win your first race to unlock a permanent escort drone that helps fight raiders.</p>'
  s+=button('raceStart',icon('play')+'Start beat run','main')
 }
 return s+(deck?button('radio',icon('note')+'Choose soundtrack'):button('map',icon('map')+'Sector map'))
}
