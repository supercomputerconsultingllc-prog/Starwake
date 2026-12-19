// All hardware is rendered oversized once, in local coordinates facing east.
function stamp(size,res,paint){
 let a=canvas(size*res),g=a.getContext('2d')
 g.scale(res,res);g.translate(size/2,size/2);paint(g)
 return a
}
function sprite(c,a,x,y,w,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(a,-w/2,-w/2,w,w);c.restore()
}
function mirror(c,f){for(let side of [-1,1]){c.save();c.scale(1,side);f(side===-1);c.restore()}}
function interceptor(){
 return stamp(144,4,c=>{
  const navy='#0e162a',ice='#bfeaff',blue='#1e5791',tangerine='#ff6428'
  const panel=(p,fill,b=navy,w=.9)=>poly(c,p,fill,b,w)
  let metal=grad(c.createLinearGradient(0,-10,0,10),'#6578a1','#fff','#f0f4ff','#acbde0','#415279')
  let lens=grad(c.createLinearGradient(0,-6,0,6),'#0b253f','#03cbff','#1591f5','#143789','#050e1e')
  mirror(c,top=>{
   const body=top?'#f6fbff':'#c6d4ef',mid=top?'#a9bedc':'#768eb6'
   panel([-46,6,28,6,5,19,-25,39,-45,42,-35,26,-49,18],navy,'#81bcf3')
   panel([-28,12,22,10,-8,30,-45,46,-39,30],body)
   panel([-11,12,17,10,-10,29,-40,39],mid,'#626f93',.5)
   panel([-40,31,-17,22,-28,30,-42,37],navy)
   panel([-21,18,-18,18,-32,34,-42,38],tangerine,'#9d2e24',.5)
   panel([-43,39,-22,32,-28,38,-46,45],tangerine)
   panel([-45,37,-38,36,-43,47,-50,50],mid)
   line(c,-46,45,-28,42,ice,1)
   panel([-43,39,-14,37,-8,38,-41,42],navy)
   line(c,-32,40,-11,38,ice,1.15)
   line(c,-43,41,-35,40,'#26eaff',1.75)
   panel([-36,19,-37,24,-14,20,0,13],navy)
   for(let j=0;j<5;j++)line(c,-29+3*j,21-j*.8,-26+3*j,18-j*.85,mid,1.2)
   panel([-45,7,-49,12,-47,21,-32,21,-16,17,-19,9],'#182842')
   panel([-45,10,-45,21,-33,20,-37,10],metal)
   panel([-51,11,-52,19,-43,20,-43,10],navy,'#6188af')
   for(let j=0;j<3;j++)line(c,-49+2.5*j,11,-49+2.5*j,19,'#526e8c',1)
   line(c,-51,10,-51,20,'#01cfff',2.7)
   line(c,-51,12,-51,18,'#fff',1.6)
   panel([-39,7,-39,17,-31,19,11,13,28,6,-16,5],body)
   panel([-39,15,-29,16,14,11,10,14,-30,20,-39,18],mid,'#56668a',.5)
   panel([-34,8,-38,14,-29,16,-12,13,-15,8],navy)
   for(let j=0;j<4;j++)line(c,-32+j*4,14,-29+j*4,9,'#52739b',1.6)
   panel([-13,8,-19,16,-9,15,0,7],tangerine,'#ad4126',.6)
   line(c,2,9,-4,14,tangerine,2)
   panel([-43,5,-36,12,-12,10,-5,6,39,6,47,3,-10,1],mid)
   panel([-49,3,-45,9,-29,10,2,3,-25,1],navy)
   panel([-45,4,-48,10,-29,8,-10,3],body)
   panel([-43,5,-46,10,-37,9,-27,5],top?'#ff9859':tangerine)
   line(c,-45,10,-39,9,'#ffdec8')
   panel([-33,0,-26,6,-16,9,21,9,39,6,66,0],body)
   poly(c,[-14,2,17,8,37,5,66,0],top?'#fff':'#a2b9dd')
   line(c,18,8,31,2,mid,.65)
   line(c,42,4,46,1,blue,.8)
   line(c,48,3,62,0,tangerine,1.5)
  })
  panel([-36,-4,-43,0,-36,4,2,3,9,0,2,-3],metal)
  panel([-29,-2,-34,0,-29,2,-4,1,1,0,-4,-1],navy)
  for(let i=0;i<3;i++)line(c,-23+i*4,-1,-23+i*4,1,'#2bfaff',2)
  panel([-9,0,0,-7,13,-7,34,0,13,7,0,7],navy,'#4f709b')
  panel([-3,0,3,-5.3,14,-5,30,0,12,5,3,4.6],lens,'#7ce7ff',.75)
  line(c,3,-3.7,16,-3.7,'#e1ffff',1)
  line(c,3,-4,6,2,'#152f5c',1.2)
  line(c,6,2,3,4,'#152f5c',1.2)
  line(c,35,0,60,0,'#fff',1.7)
  line(c,-42,-1,-42,1,ice,2)
 })
}
function marauder(type){
 return stamp(110,3,c=>{
  let hot=type===1?'#ff9625':type===2?'#d257ff':'#ff294d',metal='#384163',edge='#0b0e21'
  const p=(ps,color,stroke=edge)=>poly(c,ps,color,stroke,1.4)
  mirror(c,top=>{
   p([-36,4,-21,8,-32,27,-27,34,14,28,38,14,2,16,13,3],metal,'#ff89a1')
   p([3,11,39,14,18,25,-14,24,-5,18],hot)
   p([-26,31,-20,17,-1,11,19,16,-6,20,-17,29],top?'#d6c6dd':'#8c8ab0')
   p([-30,14,-23,5,6,6,-6,17,-31,22],hot)
   p([-32,5,-37,12,-30,16,0,8],edge)
   p([-27,1,-19,15,10,12,28,1],top?'#765d80':metal)
   line(c,-35,9,-35,15,'#fff',3)
   line(c,-14,24,19,23,hot,2.4)
   p([-24,1,-14,16,0,11,13,3],hot)
   if(type===2){
    p([-37,23,-42,45,11,41,36,25,-12,32],metal,'#d182ff')
    p([-27,30,-36,41,-16,37,-1,27],hot)
    line(c,-10,36,25,29,'#f5eaff',2)
   }
  })
  p([-22,0,-5,-9,20,-8,38,0,20,8,-5,9],edge,'#f095ae')
  p([-6,0,7,-6,28,0,7,6],hot)
  line(c,1,0,21,0,'#fff3b6',3)
  c.globalCompositeOperation='lighter'
  glow(c,9,0,23,hot)
  for(let i of [-1,1]){glow(c,-34,i*12,20,hot);glow(c,-46,i*12,21,hot,.94,.2)}
 })
}
function prismArt(){
 return stamp(64,3,c=>{
  glow(c,0,0,32,'#ff9904',.72);glow(c,0,0,18,'#ffbc15',.9)
  poly(c,[0,-13,8,-2,0,13,-8,-2],'#fc7a06','#ffdaa0',1)
  poly(c,[0,-13,2,-3,-8,-2],'#fffbd7')
  poly(c,[0,-13,2,-3,8,-2],'#ffda2b')
  poly(c,[-8,-2,2,-3,0,13],'#ffbc03')
  poly(c,[-8,-2,2,-3,-4,1],'#ffef66')
  poly(c,[2,-3,0,13,-3,2],'#fff280')
  line(c,0,-13,-8,-2,'#fff',1.3)
  flare(c,-3,-9,1.9,'#fff4b1')
 })
}
function vortexArt(){
 return stamp(190,3,c=>{
  let R=rng(8943)
  circle(c,0,0,76,grad(c.createRadialGradient(0,0,0,0,0,76),'#070624','#141546','#2452b5','#00c3ff','#015395'))
  c.globalCompositeOperation='lighter'
  for(let i=0;i<750;i++){
   let t=R()*TAU,r=R()**.69*69,l=R()*.88+.1
   c.save();c.rotate(t)
   c.strokeStyle=i%4?'#2867f5':'#5cffff'
   c.globalAlpha=.014+R()**5*.12;c.lineWidth=R()**3*3+.45
   c.beginPath();c.moveTo(r,0);c.quadraticCurveTo(r+r*l*.24,r*l*.59,r*cos(l)*1.35,r*sin(l)*1.35);c.stroke();c.restore()
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  circle(c,0,0,54,grad(c.createRadialGradient(0,0,0,0,0,54),'#040722','#05103799','#04082200'))
  for(let i=0;i<65;i++){
   let t=R()*TAU,r=R()*62;circle(c,r*cos(t),r*sin(t),R()*.9+.2,'#dbfeff')
  }
 })
}
function gateArt(){
 return stamp(246,3,c=>{
  let R=rng(8726)
  const arc=(r,a,b,col,w)=>{c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  for(let [r,col,w] of [[77,'#010f26',21],[83,'#58759b',4],[71,'#0a3a69',6],[69,'#efffff',3],[65,'#6affff',1],[89,'#6b94af',1],[94,'#57e7ff88',.8]])circle(c,0,0,r,col,w)
  for(let i=0;i<64;i++){
   c.rotate(TAU/64)
   let fill=R()<.5?'#3b5477':'#203354'
   arc(80,.006,.095,fill,7)
   arc(76,0,.055,'#acbdd9',1.2)
   arc(86,.003,.092,i%8>3?'#04cfff':'#667384',2)
   arc(72,.004,.076,'#15d7ff',1.8)
   if(i%8==0){
    poly(c,[68,-7,84,-11,96,-7,97,7,84,11,68,7,64,0],'#202e4c','#7594ae',1)
    poly(c,[70,-4,92,-6,93,4,72,5],'#4d7295')
    line(c,74,0,94,0,'#001632',6)
    line(c,75,0,92,0,'#52ffff',3)
    c.globalCompositeOperation='lighter'
    glow(c,68,0,28,'#0bebff',.82)
    glow(c,94,0,20,'#00ddff',.85)
    c.globalCompositeOperation='source-over'
   }
  }
  c.globalCompositeOperation='lighter'
  circle(c,0,0,68,'#12cfff',4)
  for(let w of [10,20,33])circle(c,0,0,68,'#02bfff25',w)
 })
}
function cargoArt(){
 return stamp(90,3,c=>{
  glow(c,0,0,45,'#ffbd11',.66)
  for(let i=0;i<4;i++){
   c.rotate(PI*.5)
   poly(c,[-24,-21,-22,-26,22,-26,24,-21,18,-8,-18,-8],'#182037','#677794',1.8)
   poly(c,[-23,-21,-16,-24,-16,-17,-22,-13],'#ffb526')
   line(c,-10,-20,10,-20,'#ffca37',3)
  }
  poly(c,[0,-17,17,0,0,17,-17,0],'#613614','#ffd85b',2)
  poly(c,[0,-9,9,0,0,9,-9,0],'#ffe995')
 })
}
function jet(c,x,y,len,width,col){
 c.save();c.translate(x,y);c.scale(len/100,width/8);c.globalCompositeOperation='lighter'
 glow(c,-28,0,70,col,.62,.22)
 let g=grad(c.createLinearGradient(-100,0,0,0),col+'00',col+'40',col+'c0','#eaffff')
 poly(c,[-105,0,-35,-3,0,-6,2,6,-35,3],g)
 poly(c,[-58,0,0,-4,0,4],g)
 glow(c,-4,0,23,col,.85,.65)
 glow(c,-2,0,18,'#99f7ff',.85,.23)
 c.restore()
}
