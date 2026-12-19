// Instrumentation, panels, pointer and keyboard controls
const panel=$('panel'),icon=name=>'<i><svg aria-hidden="true"><use href="#i-'+name+'"/></svg></i>'
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
const button=(act,text,cls='',disabled=false)=>'<button class="'+(cls.startsWith('choice')?'':'panel-btn ')+cls+'" data-action="'+act+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
const topLine=(title,kicker,close=true)=>'<small>'+kicker+'</small><h1 id="title">'+title+'</h1>'+(close?'<button aria-label="Return to flight" class="tile close" data-action="resume">'+icon('cross')+'</button>':'')
const credit=n=>icon('gem')+' '+n, score=()=>'<div class="stats"><span>'+run.points.toLocaleString()+'<small>Score</small></span><span>'+run.kills+'<small>Raiders</small></span><span>'+run.contracts+'<small>Contracts</small></span><span>'+(run.visited+1)+'<small>Sectors</small></span></div>'
let listening=false,soundOK=true,lastHUD=-2,moveId=null,fireId=null,stickOrigin,fireOrigin
function soundSync(){
 audio.volume(run.musicLevel,run.fxLevel)
 audio.music(run.music&&!run.silent)
 audio.effects(run.effects&&!run.silent)
 let playing=listening&&run.music&&!run.silent&&soundOK&&run.musicLevel>0
 let song=audio.tracks[run.track]
 $('song').textContent=song.name;$('bpm').textContent='HIP-HOP  /  '+song.bpm+' BPM'
 $('radio').classList.toggle('live',playing)
 $('play').innerHTML=icon(playing?'pause':'play')
 $('play').setAttribute('aria-label',$('play').title=playing?'Pause music':'Play music')
 $('mute').innerHTML=icon(run.silent||!run.music&&!run.effects?'mute':'sound')
}
function listen(){
 if(!soundOK)return
 try{
  audio.start()
  if(!listening){listening=true;soundSync()}
 }catch{soundOK=false;notify('Audio unavailable on this device')}
}
function changeTrack(n){
 run.track=n;run.silent=false;run.music=true;if(!run.musicLevel)run.musicLevel=.8;audio.track(n);soundSync()
 notify(audio.tracks[n].name+'  ·  '+audio.tracks[n].bpm+' BPM',1.9)
}
function hud(){
 for(let [id,v,maxVal] of [['shield',ship.shield,shieldMax()],['hp',ship.hp,100]]){
  $(id+'Bar').style.width=clamp(v/maxVal)*100+'%'
  $(id+'Num').textContent=Math.ceil(v)
 }
 $('bank').textContent=run.credits
 $('up').classList.toggle('ready',run.rank.some((v,i)=>price(i)<=run.credits))
 $('sector').textContent='Sector '+pad(run.sector+1);$('region').textContent=sectorName()
 $('goal').textContent=race?'Beat run':mission()[0];$('count').textContent=race?race.i+'/8 · '+race.time.toFixed(1)+'s':run.progress+' / '+targetCount()
 if(op){
  const [label,n]=campaignHUD()
  $('goal').textContent=label;$('count').textContent=n
 }
 bossHUD()
 $('mission').classList.toggle('racing',!!race)
 $('location').querySelector('em').style.display=op?'none':''
 $('location').setAttribute('aria-label',op?'Mission menu':'Open sector map')
 $('location').title=op?'Mission menu':'Sector map (M)'
 let phase=audio.beat()
 $('eq').style.transform='scaleY('+(.78+phase*.52)+')'
 $('pulse').style.borderColor='rgba(102,232,255,'+(.41+phase*.59)+')'
 for(let [name,time] of [['boost',ship.boostWait],['pulse',ship.pulse]]){
  let key=$(name+'Key'),pad=$(name)
  key.textContent=time>0?time.toFixed(1)+'s':name==='boost'?'Boost':'Pulse'
  key.parentElement.classList.toggle('wait',time>0)
  pad.classList.toggle('wait',time>0)
  pad.querySelector('strong').textContent=time?Math.ceil(time):''
 }
 radar();compass()
}
function clearInput(){
 keys.clear();triggerBuffer=0;clicking=firing=false;stick={x:0,y:0};mouse=aim=moveId=fireId=null
 $('joystick').firstElementChild.style.transform='';$('fire').style.transform=''
}
function openPanel(name){
 if(!name||jump>0||death>0||screen==='dead'&&name!=='dead')return
 let scroll=screen===name?panel.scrollTop:0
 clearInput();screen=name;panel.dataset.view=name;audio.pause(name!=='radio');save()
 let html=''
 if(name==='race')html=raceMenu()
 else if(name==='help'){
  html=topLine('Flight manual','Controls')+
  (touch?'<div class="help"><b>Move stick</b><span>Move in any direction</span><b>Crosshair</b><span>Hold to auto-fire or drag to aim</span><b>Lightning</b><span>Boost through danger</span><b>Pulse</b><span>Clear bullets and damage nearby targets</span><b>Radar</b><span>Open map and place a waypoint</span></div>':
   '<div class="help"><b>WASD / Arrows</b><span>Move in any direction</span><b>Mouse</b><span>Hold to aim and fire</span><b>Hold F</b><span>Auto-aim and fire</span><b>Space</b><span>Boost through danger</span><b>E</b><span>Pulse to clear bullets and hit nearby targets</span><b>M / U</b><span>Map / Upgrades</span><b>R / N / V</b><span>Radio / Next track / Mute</span><b>Esc</b><span>Pause or return</span></div>')+
   '<p>Collect gold shards, blast rocks and open cargo crates. Use shards to upgrade your ship. Your shield recharges after four seconds without a hit. Green pickups restore hull and shields.</p><p>Time your pulse with the beat for a stronger blast. Try a Beat run in the pause menu to unlock an escort drone.</p><p>Fly through a blue ring to jump to a new sector. The compass points along your ship’s nose. Its diamond tracks your contract.</p>'+button(deck?'resume':'pause','Back to menu')
 }else if(name==='shop'){
  html=topLine('Upgrade ship','Hangar')+'<div class="balance">'+credit(run.credits)+' available</div>'+
   perks.map(([title,desc,glyph],i)=>{
    let cost=price(i)
    return button('buy'+i,'<span class="row"><span class="cyan">'+icon(glyph)+'</span><span>'+title+' · '+run.rank[i]+'/5<small>'+desc+'</small></span></span><span class="gold row">'+(cost?credit(cost):'Max')+'</span>','choice',!cost||run.credits<cost)
   }).join('')+(run.races?button('wing','Escort drone '+(run.wing?'on':'off')):'')+button('heal','Repair hull & shield '+credit(5),'',run.credits<5||(ship.hp>=100&&ship.shield>=shieldMax()))+button('fleet',icon('ship')+'Fleet bay')+button('resume','Return to flight','main')
 }else if(name==='map'){
  let m=mission(),n=nearest('gate')
  html=topLine(sectorName(),'Sector '+pad(run.sector+1)+' · Local map')+
   (race?'<b class="gold">Beat run  ·  '+race.i+' / 8</b><p>Fly through the pink rings. Gates are offline during the race.</p>':'<b class="gold">'+m[0]+' &nbsp; '+run.progress+' / '+targetCount()+'</b><p>'+m[1]+' Earn '+m[3]+' bonus shards.</p>')+
   '<canvas id="chart" width="1140" height="712" class="map" aria-label="Click or tap the map to mark a waypoint"></canvas>'+
   '<p><span class="cyan">◎ Jump gate</span> &nbsp; <span class="gold">◆ Shards & cargo</span> &nbsp; <span class="coral">● Raiders</span></p>'+
   (race?'':'<p>Tap the map to set a waypoint. '+(n?'Next gate to '+sectorName(run.sector+1)+' · '+round(dist(ship,n))+' m':'')+'</p>')+
   '<div class="row">'+button('zoom',mapZoom===1?'Zoom in':'Zoom out')+(race?'':button('mark',waypoint?'Clear marker':'Mark gate'))+button('race',race?'Race info':'Beat run')+'</div>'+
   (!race&&run.sector>0?button('return','Jump back to '+sectorName(run.sector-1)):'')+
   (!race&&run.sector<run.visited?button('forward','Jump ahead to '+sectorName(run.sector+1)):'')+
   button('resume','Return to flight','main')
 }else if(name==='dead'){
  html=op?topLine('Ship lost','Campaign',false)+score()+button('op-retry','Retry mission','main')+button('op-leave','Main menu'):topLine('Ship lost','Emergency recovery',false)+score()+
   '<p>Your gear, shards and contracts are safe. Launch a replacement ship at the entrance to '+sectorName()+'.</p>'+button('respawn','Launch ship','main')
 }
 if(!html)html=menuPanel(name)
 if(deck)html=html.replaceAll('Return to flight','Back to menu')
 panel.innerHTML=html
 if(!panel.open)panel.showModal()
 panel.scrollTop=scroll
 panelPaint()
}
function closePanel(){
 screen='';clearInput();panel.close();audio.pause(false);previous=performance.now();hud();save()
 if(deck)syncDeck()
}
function action(a){
 if(!a)return
 let wasPlaying=listening&&run.music&&!run.silent&&run.musicLevel>0
 listen()
 if(menuAction(a))return
 if(a==='respawn'){
  newSector();started=false;screen='';closePanel();notify('Ship restored · Move to fly');return
 }
 if(screen==='dead')return
 if(a==='resume'){closePanel();return}
 if(a==='raceStart'){startRun();return}
 if(a==='cancelRace'){race=null;closePanel();notify('Free flight',1.3);return}
 if(a==='wing'){run.wing=!run.wing;save();openPanel('shop');return}
 if(['pause','map','shop','radio','help','race'].includes(a)){openPanel(a);return}
 if(a==='pulse'||a==='boost'){
  if(a==='pulse')pulse();else boost()
  return
 }
 if(a==='music'){
  run.music=!wasPlaying;if(run.music){run.silent=false;if(!run.musicLevel)run.musicLevel=.8}
 }else if(a==='fx'){
  run.effects=!run.effects||run.silent;if(run.effects)run.silent=false
 }else if(a==='sound'){
  if(!run.music&&!run.effects){run.music=run.effects=true;run.silent=false}
  else run.silent=!run.silent
 }else if(a==='next'||a.startsWith('track')){
  changeTrack(a==='next'?(run.track+1)%audio.tracks.length:+a.slice(5))
  if(screen==='radio'){closePanel();return}
 }else if(a.startsWith('buy')){
  let i=+a.slice(3),cost=price(i)
  if(cost&&run.credits>=cost){run.credits-=cost;run.rank[i]++;if(i===1)ship.shield=shieldMax()}
 }else if(a==='heal'&&run.credits>=5){
  run.credits-=5;ship.hp=100;ship.shield=shieldMax()
 }else if(a==='zoom')mapZoom=mapZoom===1?2:1
 else if(a==='mark'){
  let o=nearest('gate');waypoint=waypoint||!o?null:{x:o.x,y:o.y};closePanel();if(deck)launchFlight();return
 }else if(a==='return'||a==='forward'){
  closePanel();if(deck)launchFlight();goTo(run.sector+(a==='return'?-1:1));return
 }else if(a==='full'){
  let promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  promise.then(()=>{if(screen==='options')openPanel('options')}).catch(()=>{})
 }
 soundSync();save();if(screen)openPanel(screen)
}
addEventListener('click',e=>{
 let el=e.target.closest('button[data-action]')
 if(el){
  el.blur()
  if(el.dataset.action==='fire'||e.detail&&['pulse','boost'].includes(el.dataset.action))return
  action(el.dataset.action)
 }else if(e.target.id==='chart'&&!race&&!op){
  let rect=e.target.getBoundingClientRect(),f=3700/mapZoom/rect.width
  waypoint={x:ship.x+(e.clientX-rect.x-rect.width/2)*f,y:ship.y+(e.clientY-rect.y-rect.height/2)*f}
  closePanel();if(deck)launchFlight();notify('Waypoint set')
 }
})
panel.addEventListener('cancel',e=>{e.preventDefault();if(!['dead','result'].includes(screen))closePanel()})
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 let k=e.code
 if(e.target.closest('button')&&(k==='Space'||k==='Enter'))return
 if(['dead','result'].includes(screen))return
 if(!screen&&deck&&k==='Enter'){e.preventDefault();action('launch');return}
 let shortcut={Escape:deck?'options':'pause',KeyP:deck?'options':'pause',KeyL:'fleet',KeyO:'options',KeyI:'log',KeyU:'shop',KeyR:'radio',KeyM:'map',KeyV:'sound',KeyN:'next',KeyH:'help',KeyB:'race'}[k]
 if(shortcut){
  e.preventDefault();if(e.repeat)return
  if(screen&&(k==='Escape'||screen===shortcut)){closePanel();return}
  action(shortcut);return
 }
 if(screen)return
 if(!['KeyW','KeyS','KeyA','KeyD','KeyE','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyF','KeyJ'].includes(k))return
 e.preventDefault()
 if(e.repeat)return
 listen();started=true;keys.add(k)
 if(deck)launchFlight()
 if(k==='KeyF'||k==='KeyJ'){triggerBuffer=.24;queuedAim=null}
 if(k==='KeyE')pulse()
 if(k==='Space')boost()
})
addEventListener('keyup',e=>keys.delete(e.code))
// Keep downward steering out of the browser's scroll and pull-to-refresh gestures.
// Register on the controls themselves so dialogs and ordinary taps stay native.
function holdSurface(e){
 if(e.cancelable&&!deck&&!screen)e.preventDefault()
}
for(const surface of document.querySelectorAll('[data-arcade-touch]')){
 surface.addEventListener('touchstart',holdSurface,{passive:false})
 surface.addEventListener('touchmove',holdSurface,{passive:false})
}
function moveStick(x,y){
 let d=hypot(x,y),f=max(32,d)
 stick=d<4?{x:0,y:0}:{x:x/f,y:y/f}
 $('joystick').firstElementChild.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
}
function pointerInput(e){
 let {clientX:x,clientY:y,pointerId:id}=e
 if(id===moveId)moveStick(x-stickOrigin.x,y-stickOrigin.y)
 if(id===fireId){
  let dx=x-fireOrigin.x,dy=y-fireOrigin.y,d=hypot(dx,dy)
  aim=d>17?{x:dx,y:dy}:null
  $('fire').style.transform='translate('+dx/max(1,d/12)+'px,'+dy/max(1,d/12)+'px)'
 }
 if(clicking&&e.pointerType==='mouse')mouse={x,y}
}
addEventListener('pointerdown',e=>{
 if(screen||deck||e.button!==0)return
 let btn=e.target.closest('button'),act=btn?.dataset.action
 if(act==='boost'||act==='pulse'){action(act);e.preventDefault();return}
 if(btn&&act!=='fire')return
 let x=e.clientX,y=e.clientY,id=e.pointerId
 listen();started=true
 if(act==='fire'){
  triggerBuffer=.24;queuedAim=null;firing=true;fireId=id;fireOrigin={x,y};e.preventDefault()
 }else if(e.target.closest('#joystick')||e.pointerType!=='mouse'&&(run.lefty?x>W*.52:x<W*.48)){
  if(moveId!==null)return
  e.preventDefault()
  let r=$('joystick').getBoundingClientRect()
  moveId=id;stickOrigin=e.target.closest('#joystick')?{x:r.x+r.width/2,y:r.y+r.height/2}:{x,y}
 }else{
  clicking=true;mouse={x,y};triggerBuffer=.24;queuedAim=mouse
 }
 const surface=e.target.closest('[data-arcade-touch]')||e.target
 surface.setPointerCapture(id);pointerInput(e)
})
addEventListener('pointermove',pointerInput)
function pointerDone(e){
 if(e.pointerId===moveId){moveId=null;moveStick(0,0)}
 else if(e.pointerId===fireId){fireId=null;firing=false;aim=null;$('fire').style.transform=''}
 else clicking=false
}
addEventListener('pointerup',pointerDone)
addEventListener('pointercancel',pointerDone)
addEventListener('lostpointercapture',e=>{
 if(e.pointerId===moveId||e.pointerId===fireId)pointerDone(e)
})
addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('blur',clearInput)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  clearInput();save();if(!screen&&!deck&&started&&!jump&&!death)openPanel('pause')
  audio.pause(true)
 }else if(!screen||screen==='radio'){previous=performance.now();audio.pause(false)}
})
addEventListener('pagehide',save)
addEventListener('resize',()=>{resize();if(!deck)render(0);hud();panelPaint()})
function frame(time){
 let dt=clamp((time-previous)/1000,0,.07)
 previous=time
 if(!screen&&!deck){
  clock+=dt
  if(started)for(let rem=dt;rem>0&&!screen;rem-=1/90)simulate(min(rem,1/90))
  effects(dt);render(dt)
  if(clock-lastHUD>(started?1/25:.093)){hud();lastHUD=clock}
 }
 requestAnimationFrame(frame)
}
syncSettings();resize();newSector();hud();audio.track(run.track);soundSync();setupDeck()
graphics();showDeck()
previous=performance.now();requestAnimationFrame(frame)
