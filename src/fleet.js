// One set of airframes supplies both the in-flight rendering and the bay.
const airframes=[
 {name:'Interceptor',role:'Multirole fighter',weapon:'Twin cannons',cost:0,
  description:'Two rapid streams of plasma keep pressure on moving targets.',
  speed:1,shield:0,boost:1,interval:.155,tint:'#65edff',plume:'#008fff',
  jets:[[-49,-15,8.6,1],[-49,15,8.6,1]]},
 {name:'Kestrel',role:'Light racer',weapon:'Rail lance',cost:35,
  description:'A high-speed bolt pierces three targets. Line up a convoy and fire.',
  speed:1.27,shield:-30,boost:.75,interval:.28,tint:'#73ffba',plume:'#06f79e',
  jets:[[-53,0,11,1.18],[-45,18,5,.57],[-45,-18,5,.57]]},
 {name:'Bastion',role:'Heavy gunship',weapon:'Siege cannon',cost:65,
  description:'Explosive rounds damage nearby targets. Aim for the center of a pack.',
  speed:.82,shield:70,boost:1.22,interval:.41,tint:'#ffd073',plume:'#ff830c',
  jets:[[-48,27,12,.85],[-48,-27,12,.85],[-48,0,7,.41]]},
 {name:'Mirage',role:'Guided strike craft',weapon:'Seeker volley',cost:90,
  description:'Three guided missiles bend toward raiders while you dodge their fire.',
  speed:1.05,shield:-10,boost:.92,interval:.305,tint:'#e0acff',plume:'#d755ff',
  jets:[[-44,0,10,1],[-27,-31,6,.71],[-27,31,6,.71]]}
]
function shipStats(){return airframes[run.craft]||airframes[0]}
function shipFire(p,a){
 const k=run.rank[0],power=1+k*.38
 function bolt(angle,speed,offset,payload,attrs){
  shoot(p,angle,speed,offset,false,power*payload)
  if(attrs)Object.assign(shots[shots.length-1],attrs)
 }
 switch(run.craft){
  case 1:
   bolt(a,1475,0,3.85,{color:'#58ffac',width:5,trail:2.2,pierce:2})
   break
  case 2:
   bolt(a,845,0,5.65,{color:'#ff993b',width:9,trail:.82,splash:107})
   break
  case 3:
   for(let i=-1;i<=1;i++)bolt(a+i*.19,792-abs(i)*53,i*14,1.45,
    {color:i?'#d668ff':'#f5c3ff',width:4,trail:1.42,homing:i?3.75:2.65})
   break
  default:
   for(let i of [-1,1])bolt(a,1040,i*11,1)
 }
 p.shot=shipStats().interval*(1-k*.013/.155)
}

let fleetSprites=[],fleetView=0
function fleetArt(){
 const ink='#0a1327',ice='#eefaff',steel='#647e9c',deep='#1e2a46'
 const make=(index,paint)=>stamp(144,4,g=>{
  const light=airframes[index].tint,hot=airframes[index].plume
  const panel=(ps,color,edge=ink,w=.9)=>poly(g,ps,color,edge,w)
  const seam=(x,y,u,v,color=ice,w=.85)=>line(g,x,y,u,v,color,w)
  const vents=(x,y,n,dx,dy,width=4)=>{
   for(let i=0;i<n;i++){
    seam(x,y,x+width,y-2,ink,1.65)
    seam(x,y+.86,x+width,y-1.14,steel,.6)
    x+=dx;y+=dy
   }
  }
  const strip=(x,y,w,h)=>{
   const alloy=grad(g.createLinearGradient(0,y-h,0,y+h),steel,ice,steel,deep,steel)
   panel([x,y-h,x+w,y-h,x+w,y+h,x,y+h],alloy)
  }
  function canopy(x,y,span,h){
   g.save();g.translate(x,y);g.scale(span/32,h/7)
   let glass=grad(g.createLinearGradient(0,-7,0,7),ink,'#62ffff','#1178a9','#0a325f',ink)
   panel([-4,0,2,-8,17,-8,35,0,17,8,2,8],ink,steel,.9)
   panel([-1,0,4,-6,16,-6,31,0,16,6,4,6],glass,'#b9fbff',.65)
   seam(4,-4.6,15,-4.6,'#eaffff',1.2);seam(7,-6,9,0,ink,1.15);seam(9,0,7,6,ink,1.15)
   seam(18,-4,26,-.5,'#72f4ff')
   g.restore()
  }
  paint(g,panel,seam,vents,strip,canopy)
  for(let [x,y,w] of airframes[index].jets){
   strip(x,y,8,w*.56)
   for(let i=1;i<8;i+=2)seam(x+i,y-w*.55,x+i,y+w*.55,ink,.88)
   seam(x,y-w*.53,x,y+w*.53,hot,3.6)
   seam(x,y-w*.4,x,y+w*.4,ice,2)
   glow(g,x,y,w,light,.6)
  }
 })
 // Kestrel has an exposed centerline rail and split swept fins.
 fleetSprites[0]=fighter
 fleetSprites[1]=make(1,(g,p,s,v,t,lens)=>{
  const mint='#49ffc5',teal='#028979'
  mirror(g,up=>{
   const body=up?'#fdfff9':'#becbd8',silver=up?'#94b6ce':'#6f879e'
   p([-54,0,-47,11,-39,16,-55,35,-38,33,12,13,36,7,64,0],ink,'#57d8ce')
   p([-41,16,-57,37,-22,27,11,13,-6,8],up?teal:'#125369')
   p([-51,31,-32,13,-13,14,-4,19,-26,27],body)
   p([-37,23,-51,28,-61,40,-36,31,-16,22],mint)
   p([-39,28,-23,23,-5,18,-17,17],deep)
   s(-55,35,-21,24,'#d6fffc',1.3)
   p([-43,13,-46,20,-34,22,-10,16,8,7,-12,6],deep,steel)
   p([-33,15,-12,8,2,8,-11,14,-32,20],mint)
   p([-23,12,-12,9,-16,14,-30,18],teal)
   p([-42,3,-42,11,-22,13,7,12,30,7,66,0],silver)
   p([-33,13,3,16,23,10,49,4,16,5],ink,steel,.6)
   s(-17,14,4,14,mint,1.9);s(10,12,30,7,mint,1.34)
   p([-43,5,-35,11,-12,14,17,10,59,3,69,0,11,0],body)
   p([-28,6,-21,12,-6,13,-1,9,-17,5],up?'#2d5265':deep)
   v(-22,11,4,3.6,.13,3)
   p([1,7,15,10,41,5,14,5],teal)
   p([5,7,16,9,41,5,19,6],mint)
   s(41,4,64,.7,ice);s(-31,4,-34,8,silver)
   p([-49,1,-39,8,-20,6,-12,0],silver)
   p([-45,0,-36,6,-32,5,-42,0],mint)
  })
  p([-51,0,-40,-5,-12,-4,1,0,-12,4,-40,5],ink,steel)
  for(let i=0;i<5;i++)s(-35+i*4,-2,-35+i*4,2,mint,2)
  t(17,0,45,2.1);s(19,0,65,0,teal,2.1);s(22,0,67,0,mint)
  lens(-12,0,39,6.8)
  glow(g,63,0,7,mint,.75)
 })
 // Bastion wraps an armored carriage around a hexagonal siege barrel.
 fleetSprites[2]=make(2,(g,p,s,v,t,lens)=>{
  const gold='#ffab2c',hazard='#f36916'
  mirror(g,up=>{
   const plate=up?'#fcbe42':'#d96517',shield=up?ice:'#c0cedc'
   p([-48,0,-44,14,-51,20,-49,38,-29,50,8,42,40,32,48,12,46,0],ink,steel)
   p([-41,31,-51,44,-30,49,10,44,27,35,-7,29],deep)
   p([-41,35,-42,43,-29,47,4,42,7,35],shield)
   p([-22,37,-27,47,-17,45,-13,37],hazard)
   p([-12,38,-16,45,-12,44,-8,38],gold)
   s(-38,43,-28,45,'#ffcc66',2)
   p([-44,16,-46,35,-25,41,20,38,45,28,46,15,14,11],steel)
   p([-42,18,-43,35,-23,38,-23,16],deep)
   for(let i=0;i<3;i++)s(-35+i*4,20,-35+i*4,35,'#9eacbe',1.6)
   p([-25,17,-30,36,-3,40,19,36,38,30,42,17],plate)
   p([-29,33,-22,20,-6,18,6,25,-1,33],up?'#ffda5d':gold)
   p([-16,21,-22,32,-6,33,-3,23],ink,steel)
   v(-20,30,4,3.6,.2)
   p([-25,36,3,39,24,34,37,30,8,31],hazard)
   p([6,20,11,32,32,30,43,23,38,14],shield)
   p([13,22,19,32,30,30,27,18],deep)
   s(17,23,29,21,gold,1.4);s(19,27,29,25,gold)
   p([-43,0,-44,14,-29,19,-5,15,24,20,42,13,46,0],deep,steel)
   p([-45,0,-32,12,-19,13,-7,10,-4,0],plate)
   p([-29,10,-8,19,13,16,17,9,5,2,-11,3],shield)
   p([-23,11,-8,17,-3,15,-18,9],hazard)
   t(23,9,23,3.5);s(27,9,43,9,gold,1.4)
   p([1,3,13,12,21,13,30,5],plate)
   for(let [x,y] of [[-24,28],[3,36],[37,20],[-35,41]]){
    circle(g,x,y,1.26,deep);circle(g,x+.2,y-.28,.66,ice)
   }
  })
  t(8,0,51,6)
  for(let i=0;i<4;i++)s(23+i*5,-6,23+i*5,6,deep,2.7)
  t(44,0,12,8.4)
  s(47,-8,47,8,gold,3)
  s(59,-5,59,5,hazard,3);s(59,-3,59,3,'#fff6ae',1.6)
  p([-45,0,-33,-8,-19,-8,-7,0,-19,8,-33,8],deep,steel)
  for(let x of [-35,-31,-27])s(x,-4,x,4,gold,2)
  lens(-22,0,35,9.4);glow(g,59,0,11,gold,.65)
 })
 // Mirage has swept forward launch racks above a wide flying wing.
 fleetSprites[3]=make(3,(g,p,s,v,t,lens)=>{
  const violet='#ac63ff',rose='#fc81ff'
  mirror(g,up=>{
   const plate=up?'#edecff':'#b8aed4',twilight=up?'#754cc8':'#492796'
   p([-40,0,-34,15,-21,21,-33,40,-23,49,16,58,40,52,5,30,22,19,45,6,47,0],deep,'#c997fc')
   p([-24,27,-31,40,-23,49,15,57,31,54,1,40,-5,27],twilight)
   p([-29,36,-30,43,-21,49,22,57,-6,45,-20,30],plate)
   p([-18,36,-12,47,8,54,18,51,-2,43],deep)
   p([-7,34,1,48,21,55,44,55,26,46,18,40],plate)
   p([3,38,24,50,44,55,31,50,9,38],violet)
   s(-16,44,4,51,rose,1.4);s(18,54,42,55,ice,1.2)
   p([-25,27,-25,35,-10,42,9,40,24,32,13,29,-10,23],deep)
   t(-18,33,32,4)
   p([-15,30,-3,41,10,39,27,30,12,31,-3,24],twilight)
   s(-6,32,19,32,rose,1.3)
   p([-37,4,-30,17,-17,27,3,35,7,26,24,17,34,9],plate)
   p([-32,12,-9,18,1,29,-11,26],steel)
   p([-24,14,-12,24,0,31,-5,21],twilight)
   p([-28,7,-14,21,-6,24,-15,12],violet)
   p([-11,12,0,26,15,22,26,13,10,9],ink,steel)
   for(let i=0;i<3;i++){
    circle(g,3+i*5,21-i*2,2.4,twilight)
    circle(g,3+i*5,21-i*2,1.2,rose)
   }
   p([-40,0,-20,10,9,16,23,11,49,1,32,0],twilight)
   p([-29,0,-11,9,12,13,44,5,49,0],plate)
   p([-33,0,-19,6,1,10,-11,2],deep)
   s(-26,4,-4,9,rose,1.7);s(18,10,44,3,violet,2)
  })
  p([-40,0,-29,-5,4,-8,16,0,4,8,-29,5],ink,violet)
  for(let x of [-29,-23,-17,-11]){
   p([x-3,-3,x,0,x-3,3,x,3,x+3,0,x,-3],rose,null)
  }
  lens(-6,0,37,7.5)
  s(30,0,49,0,'#754cc8',2.6);s(36,0,51,0,rose)
  glow(g,48,0,10,rose,.65)
 })
}
function fleetThrust(g,index,len,boosting=false){
 const model=airframes[index]
 for(let [x,y,w,m] of model.jets)jet(g,x,y,len*m,w,boosting?model.tint:model.plume)
}
function shipDraw(p,len){
 const i=run.craft,model=shipStats()
 fleetThrust(c,i,len,p.boost>0)
 for(let [x,y,w,m] of model.jets){
  for(let j=0;j<10;j++){
   let f=(j*.21+clock*1.77)%1,X=x-len*m*f*1.3,Y=y+sin(j*12.9+y)*(w*.6+f*10)
   c.globalAlpha=.76*(1-f)
   line(c,X,Y,X+5+j%5,Y,model.tint,j%2?1.3:.7)
  }
  c.globalAlpha=1
 }
 sprite(c,fleetSprites[i],0,0,144)
 c.save();c.globalCompositeOperation='lighter'
 for(let [x,y,w] of model.jets)glow(c,x,y,w*1.58,model.plume,.92)
 if(p.shot>model.interval*.64)glow(c,[0,65,59,49][i],0,14,model.tint,.6)
 c.restore()
}

// Numbers in the bay include the pilot's current upgrades.
function fleetMenu(){
 if(!panel.open||!$('fleetBay'))fleetView=run.craft||0
 const model=airframes[fleetView],current=run.craft===fleetView,owned=!!(run.owned&(1<<fleetView))
 const cost=model.cost,short=cost-run.credits
 const metric=(name,value,progress)=>'<div><span>'+name+'</span><em><b style="width:'+round(100*clamp(progress))+'%"></b></em><strong>'+value+'</strong></div>'
 const speed=(326+20*run.rank[2])*model.speed,shield=100+25*run.rank[1]+model.shield,boost=(2.1-.2*run.rank[2])*model.boost
 const cards=airframes.map((item,i)=>{
  let active=run.craft===i,available=!!(run.owned&(1<<i))
  let status=active?'In flight':available?'Owned':credit(item.cost)
  return '<button class="fleetCard" data-action="fleet-view-'+i+'" aria-pressed="'+(fleetView===i)+'" style="--ship:'+item.tint+'">'+
   '<canvas width="250" height="128" aria-hidden="true"></canvas><b>'+item.name+'</b>'+
   '<span class="'+(active?'cyan':available?'':'gold')+'">'+status+'</span></button>'
 }).join('')
 const take=current?button('resume','Return to flight','main'):
  owned?button('fleet-equip','Equip '+model.name,'main'):
  button('fleet-equip',short>0?'Need '+short+' more shard'+(short===1?'':'s'):'Buy & equip '+credit(cost),'main',short>0)
 return topLine('Fleet bay','Shipyard')+
  '<section id="fleetBay" style="--accent:'+model.tint+'">'+
  '<strong class="fleetFunds" aria-label="'+run.credits+' shards">'+credit(run.credits)+'</strong>'+
  '<div class="fleetDetail" aria-live="polite"><div class="fleetStage"><canvas id="fleetHero" aria-hidden="true"></canvas>'+
  '<small>SW &nbsp; / &nbsp; 0'+(fleetView+1)+'</small></div>'+
  '<div class="fleetSpecs"><small>'+model.role+'</small><h2>'+model.name+'</h2>'+
  '<div class="fleetMetrics">'+metric('Speed',round(speed)+' m/s',speed/550)+metric('Shield',shield,shield/295)+metric('Boost delay',boost.toFixed(1)+' s',1-boost/3.3)+'</div>'+
  '<b class="fleetWeapon">'+icon('fire')+model.weapon+'</b><p>'+model.description+'</p></div></div>'+
  '<div class="fleetChoices" aria-label="Preview a ship">'+cards+'</div>'+
  '<div class="fleetActions">'+button('shop',icon('up')+'Upgrades')+take+'</div></section>'
}
function fleetPaint(){
 const canvas=$('fleetHero')
 if(!canvas||!canvas.clientWidth)return
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=clamp(window.devicePixelRatio,1.5,3)
 canvas.width=round(w*dpr);canvas.height=round(h*dpr)
 const g=canvas.getContext('2d'),r=min(w,h),tint=airframes[fleetView].tint
 g.scale(dpr,dpr);g.imageSmoothingQuality='high'
 g.fillStyle='#060b21';g.fillRect(0,0,w,h)
 glow(g,.58*w,.45*h,w*.73,tint,.22)
 let R=rng(122)
 for(let i=0;i<135;i++){
  let x=w*R(),y=h*R()
  g.globalAlpha=.16+R()*.67
  if(i%23===0)flare(g,x,y,R()*1.46+.3,tint)
  else circle(g,x,y,.15+R()*.7,'#dfffff')
 }
 g.globalAlpha=1
 g.translate(w*.54,h*.49)
 for(let k of [.41,.44,.56])circle(g,0,0,k*r,tint+'2b',.8)
 for(let i=0;i<96;i++){
  let t=i*TAU/96,u=r*(i%8===0?.392:.424)
  line(g,cos(t)*u,sin(t)*u,cos(t)*r*.44,sin(t)*r*.44,tint+(i%8===0?'aa':'57'),.8)
 }
 const scale=min(1.95,w/151,h/[124,110,129,151][fleetView])
 g.translate(0,[-13,-14,-6,6][fleetView]*scale)
 g.rotate(-.41)
 g.scale(scale,scale)
 for(let i=0;i<18;i++){
  let x=(R()-.5)*w/scale,y=(R()-.5)*h/scale
  line(g,x,y,x-R()*37,y,tint+'27',.46)
 }
 fleetThrust(g,fleetView,68)
 sprite(g,fleetSprites[fleetView],0,0,144)
 document.querySelectorAll('.fleetCard canvas').forEach((a,i)=>{
  let q=a.getContext('2d');q.clearRect(0,0,a.width,a.height)
  q.translate(a.width*.53,a.height*.52);q.rotate(-.29)
  let k=[1.08,1.34,1.09,.97][i]
  q.scale(k,k);glow(q,0,0,87,airframes[i].tint,.27,.7)
  fleetThrust(q,i,54);sprite(q,fleetSprites[i],0,0,144)
  q.resetTransform()
 })
}
function fleetAction(a){
 if(screen!=='fleet')return
 if(/^fleet-view-[0-3]$/.test(a)){
  fleetView=Number(a.slice(-1))
 }else if(a==='fleet-equip'&&fleetView!==run.craft){
  const bit=1<<fleetView,cost=run.owned&bit?0:airframes[fleetView].cost
  if(run.credits<cost)return
  const previous=shipStats(),shieldRatio=clamp(ship.shield/shieldMax())
  run.credits-=cost;run.owned|=bit;run.craft=fleetView
  // An equipment swap should never give free repairs or reset a running cooldown.
  ship.shield=shieldRatio*shieldMax()
  ship.boostWait*=shipStats().boost/previous.boost
  save()
 }else return
 openPanel('fleet')
 const selected=document.querySelector('.fleetCard[aria-pressed="true"]')
 selected?.focus({preventScroll:true})
}
