// Starwake / procedural deep space
const PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,hypot,abs,floor,round,min,max,atan2,pow,exp}=Math
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,k)=>a+(b-a)*k
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
function canvas(w,h=w){let a=document.createElement("canvas");a.width=w;a.height=h;return a}
function grad(g,...colors){colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function circle(c,x,y,r,color,stroke=0){
 c.beginPath();c.arc(x,y,r,0,TAU)
 if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function line(c,x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function poly(c,p,color,edge,w=1){
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath()
 if(color){c.fillStyle=color;c.fill()}if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function glow(c,x,y,r,col,al=1,thin=1){
 c.save();c.translate(x,y);c.scale(1,thin);c.globalAlpha*=al
 let g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,col);g.addColorStop(.14,col+'a0');g.addColorStop(.4,col+'3b');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
const field=Float32Array.from({length:65536},rng(98756))
function noise(x,y){
 let i=floor(x),j=floor(y),a=(j&255)<<8,b=((j+1)&255)<<8,k=i&255,l=(i+1)&255
 x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
 return mix(mix(field[a+k],field[a+l],x),mix(field[b+k],field[b+l],x),y)
}
function fb(x,y,n=5){
 let v=0,a=.54
 for(let i=0;i<n;i++){
  v+=a*noise(x,y);a*=.5
  let u=x*1.63+y*1.28;x=u+8;y=y*1.63-(u-y*1.28)*.785+3
 }
 return v
}
function flare(c,x,y,r,color,scale=1){
 c.save();c.translate(x,y);c.scale(scale,1)
 glow(c,0,0,6*r,color,.76)
 for(let i=0;i<2;i++){
  let l=r*(i?2.7:4.5)
  poly(c,[-l,0,0,-r*.29,l,0,0,r*.29],color+'cc')
  c.rotate(PI/2)
 }
 circle(c,0,0,.65*r,'#fff');c.restore()
}
const worlds=[
 ['Azure Reach', [32,193,238],[210,255,255],[5,16,55], 'a1f9ff'],
 ['Cinder Vale',[235,100,37],[255,226,166],[37,9,33],'ffcf92'],
 ['Orchid Rift',[178,94,255],[255,210,233],[26,8,45],'ffb6ec'],
 ['Jade Abyss',[14,200,160],[218,255,200],[3,18,49],'8cfbd4'],
 ['Solar Reef',[220,173,82],[255,255,203],[26,12,58],'fff6bb'],
 ['Frost Divide',[112,151,251],[227,251,255],[12,13,58],'d2f5ff']
]
function skyArt(){
 const W=2048,H=1280,s=canvas(W,H),c=s.getContext('2d'),iw=W/2,ih=H/2,
 t=canvas(iw,ih),tc=t.getContext('2d'),im=tc.createImageData(iw,ih),d=im.data,R=rng(401)
 for(let j=0,k=0;j<ih;j++)for(let i=0;i<iw;i++,k+=4){
  let u=i/iw,v=j/ih,x=10*u,y=v*6.25
  let bend=fb(x+.4,y+7,4),w=fb(x*.85+11,y+.8,4)
  let a=x+1.7*bend,b=y+1.8*w
  let z=fb(a*1.7,b*1.7,6),strand=fb(a*3.1+z*1.7,b*3.1+w*.75,6)
  let r=v-.92+.74*u+.37*(bend-.52)+.056*sin(11*u)
  let band=1/(1+r*r*82), cloud=clamp(.46*strand+.84*z+.32*w-.54)
  let strength=pow(cloud,2.35)*band*2.65
  let lane=clamp((fb(8+a*1.2,b*1.8+.8*z,5)-.4)*4.7)
  let edge=clamp(min(u,1-u,v,1-v)*10)
  let q=(.185*band+.24*cloud+strength*1.67)*(.27+.73*lane)*edge
  let hot=q*q*1.4, purple=clamp(.44+.63*sin(u*8-2.9+v*2)+.48*(w-.5))
  let far=clamp(.4-abs(v-.17-u*.55+.24*(z-.5)))*cloud*edge
  let tint=cos(TAU*u)*sin(TAU*v)
  d[k]=4+tint+q*(24+102*purple)+hot*57+far*29
  d[k+1]=6+q*(53-26*purple)+hot*58+far*45
  d[k+2]=19+tint*4+q*(129+38*purple)+hot*62+far*108
  d[k+3]=255
 }
 tc.putImageData(im,0,0);c.drawImage(t,0,0,W,H)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<22000;i++){
  let x=R()*W,y=R()*H,m=R()**6,sz=.32+R()*.86+m*.78
  if(i>14500)y=(.92-.74*x/W+.08*sin(x/163)+(R()+R()+R()-1.5)*.24)*H
  c.globalAlpha=(.21+.79*m)*(i>14500?.38:1)
  let color=['#c8e0ff','#96bdff','#fff6eb','#a997f6','#73cdff'][floor(R()*5)]
  if(i<185&&i%4==0)flare(c,x,y,1.2+R()*2.9,color)
  else if(i<580){glow(c,x,y,sz*4.8,color,.67);circle(c,x,y,sz*.78,color)}
  else{c.fillStyle=color;c.fillRect(x,y,sz,sz)}
 }
 return s
}
// A lit spheroid with turbulent cloud belts, atmospheric scattering and foreshortened rings.
function planetArt(index,moon=false){
 let [_,tone,hi,shade,ice]=worlds[index%worlds.length]
 const r=moon?108:345,side=2*r,s=canvas(side),c=s.getContext('2d'),im=c.createImageData(side,side),data=im.data,R=rng(51+index)
 if(moon){tone=[166,156,191];hi=[255,240,233];shade=[16,13,43]}
 for(let y=0,k=0;y<side;y++) for(let x=0;x<side;x++,k+=4){
  let a=(x-r+.5)/r,b=(y-r+.5)/r,rho=a*a+b*b
  if(rho>1)continue
  let z=sqrt(1-rho),u=atan2(a,z)*2+index*3,v=b*3,light=.81*a-.56*b-.16*z
  let sw=fb(u*1.33+29,v+1,5),lat=v+.28*sw-.11*z
  let g=fb(1.7*u+sw*2,lat*6+1.5,5),h=fb(u*4+g*1.7,lat*14+g*3,5)
  let p=moon?fb(5*u,g+v*6,6):clamp(.34*noise(lat*5,9)+.56*g+.44*h+.11*sw-.18)
  let rim=1-z,illum=clamp((light+.19)*1.32),air=pow(rim,4)*(.22+.78*clamp(light*2+.7))
  let cloud=clamp((p-.48)*3.2),shadow=clamp(.5+light*.74)
  let dust=(R()-.5)*(.3+illum)*(moon?32:8)
  let ringShade=(!moon&&b>-.01&&b<.46&&z>.4&&b-.32*z>-.13&&b-.32*z<.04)?.84:1
  for(let j=0;j<3;j++){
   let stuff=mix(tone[j]*(.36+.78*p),hi[j],cloud*cloud*.82)
   let base=shade[j]*(.55+.68*shadow)+(j===2?26:6)*shadow
   let val=mix(base,stuff*ringShade,illum**.84)+dust
   val+=tone[j]*(.09*shadow+.14*illum*rim+.24*rim**3)+hi[j]*air
   data[k+j]=val
  }
  data[k+3]=clamp((1-rho)*r/2)*255
 }
 c.putImageData(im,0,0)
 if(moon)return s
 const rings=canvas(1570,398),cc=rings.getContext('2d')
 cc.translate(785,199);cc.scale(345,79)
 let color='#'+ice
 for(let j=410;j<773;j++){
  let q=j/345,opacity=(R()*.52+.35)*(.64+.34*sin(.23*j)+.14*sin(j*.91))
  if(j<470)opacity*=.18+.16*sin(.2*j)
  if(j>645)opacity*=.35
  if(j>705)opacity*=.19
  if((j>579&&j<595)||(j>651&&j<679)||(j>486&&j<492))opacity*=.06
  cc.globalAlpha=opacity
  cc.beginPath();cc.arc(0,0,q,0,TAU)
  cc.strokeStyle=j>574?'#a198e4':j>523?'#d5deff':color;cc.lineWidth=.0044;cc.stroke()
 }
 for(let j of [399,422,480,502,571,597,612,649,690,699,758]){
  cc.globalAlpha=.64;circle(cc,0,0,j/345,'#ecf4ff',.002)
 }
 for(let j=0;j<5600;j++){
  let t=R()*TAU,q=1.18+R()*1.05
  cc.globalAlpha=R()*.7;cc.fillStyle='#d9f4ff';cc.fillRect(q*cos(t),q*sin(t),.002+.006*R(),.013)
 }
 cc.setTransform(1,0,0,1,0,0)
 cc.globalCompositeOperation='destination-out';cc.globalAlpha=.57
 let shadow=grad(cc.createLinearGradient(385,0,670,0),'#0000','#000','#0000')
 cc.fillStyle=shadow;cc.fillRect(0,199,785,199)
 return {s,rings,color}
}
function drawPlanet(c,art,x,y,r,tilt){
 c.save();c.translate(x,y);c.rotate(tilt)
 let {s,rings,color}=art,w=r*1570/345,h=r*199/345
 let g=c.createRadialGradient(0,0,.97*r,0,0,r*1.49)
 g.addColorStop(0,color+'9a');g.addColorStop(.1,color+'32');g.addColorStop(.35,color+'0f');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1.5*r,-1.5*r,3*r,3*r)
 c.drawImage(rings,0,0,1570,199,-w/2,-h,w,h+.6)
 c.drawImage(s,-r,-r,2*r,2*r)
 c.drawImage(rings,0,199,1570,199,-w/2,0,w,h)
 c.globalCompositeOperation='lighter';glow(c,0,-r,r*.42,color,.35);glow(c,.24*r,-r*.97,r*.16,'#d7feff',.62)
 c.restore()
}
