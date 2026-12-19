// Versioned pilot records. Only known fields can enter the simulation.
const SAVE='starwake.flight.v2', RESERVE=SAVE+'.previous', LEGACY='starwake.flight.v1'
const defaults=()=>({
 sector:0,visited:0,races:0,wing:false,best:0,credits:0,points:0,kills:0,gems:0,contracts:0,progress:0,
 rank:[0,0,0,0],music:true,effects:true,silent:false,track:0,musicLevel:1,fxLevel:1,craft:0,owned:1,
 chapter:0,times:[0,0,0,0,0,0],bosses:0,pulses:0,mined:0,seconds:0,flight:0,combo:0,clears:0,
 difficulty:1,detail:1,shake:true,autoFire:false,lefty:false,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches
})
let run=defaults(),op=null,deck=true,wasFlying=false,pilotNotice='',storageOK=true,previousSave='',pendingImport=null,loadingImport=false
function unpack(value,legacy=false){
 const wrapped=JSON.parse(value)
 if(!legacy&&(wrapped?.format!=='starwake'||wrapped?.version!==2))throw Error('Unknown save version')
 const data=legacy?wrapped:wrapped.pilot,base=defaults()
 if(!data||!Array.isArray(data.rank)||data.rank.length!==4||!('credits' in data)||!('sector' in data))throw Error('Incomplete pilot record')
 const bounds={sector:10000000,visited:10000000,chapter:6,difficulty:2,detail:2,track:5,craft:3,owned:15,combo:8,musicLevel:1,fxLevel:1,progress:30}
 for(let key of Object.keys(base)){
  const v=data[key]
  if(v===undefined){
   if(legacy)continue
   throw Error('Missing profile field')
  }
  if(Array.isArray(base[key])){
   if(!Array.isArray(v)||v.length!==base[key].length||v.some(n=>!Number.isSafeInteger(n)||n<0||n>(key==='rank'?5:1e12)))throw Error('Invalid progress')
   base[key]=v.slice()
  }else if(typeof base[key]==='boolean'){
   if(typeof v!=='boolean')throw Error('Invalid option')
   base[key]=v
  }else{
   if(!Number.isFinite(v)||v<0||v>(bounds[key]??Number.MAX_SAFE_INTEGER)||(!['best','seconds','flight','musicLevel','fxLevel'].includes(key)&&!Number.isInteger(v)))throw Error('Invalid number')
   base[key]=v
  }
 }
 if(base.sector>base.visited||!(base.owned&1)||!(base.owned&(1<<base.craft))||base.wing&&!base.races)throw Error('Invalid pilot state')
 return base
}
function loadPilot(){
 try{
  for(let key of [SAVE,RESERVE,LEGACY]){
   let raw=localStorage.getItem(key)
   if(!raw)continue
   try{
    run=unpack(raw,key===LEGACY)
    if(key===SAVE)previousSave=raw
    if(key===RESERVE)pilotNotice='Recovered the previous checkpoint'
    if(key===LEGACY)pilotNotice='Original pilot progress carried over'
    return
   }catch{pilotNotice='Could not read the old save. Starting a new flight.'}
  }
 }catch{storageOK=false}
}
function serialize(){
 return JSON.stringify({format:'starwake',version:2,pilot:{...run,sector:op?op.home:run.sector}})
}
function save(){
 const raw=serialize()
 if(raw===previousSave&&storageOK)return
 try{
  if(previousSave)try{localStorage.setItem(RESERVE,previousSave)}catch{}
  localStorage.setItem(SAVE,raw)
  previousSave=raw;storageOK=true
 }catch{storageOK=false}
}
loadPilot()
const grades=['Cadet','Wingmate','Scout','Vanguard','Ace','Captain','Commander','Admiral','Starfarer']
const thresholds=[0,1000,3500,7500,14000,24000,40000,72000,120000]
function grade(){
 let level=thresholds.filter(n=>run.points>=n).length-1
 let fill=level===8?1:(run.points-thresholds[level])/(thresholds[level+1]-thresholds[level])
 return {title:grades[level],level:level+1,fill,next:thresholds[level+1]}
}
function badgeList(){
 return [
  ['First contact','Defeat 10 hostiles','fire',run.kills,10],
  ['Resonance','Trigger 8 pulses on the beat','pulse',run.pulses,8],
  ['Prospector','Mine 50 asteroids','gem',run.mined,50],
  ['Velocity','Win a Beat Run','boost',run.races,1],
  ['Fleet command','Own all 4 ships','ship',run.owned.toString(2).split('1').length-1,4],
  ['Head hunter','Defeat 3 bosses','target',run.bosses,3],
  ['Full throttle','Reach an 8× streak','up',run.combo,8],
  ['Pathfinder','Discover 6 sectors','map',run.visited+1,6],
  ['Daybreak','Complete Afterlight','sun',run.chapter,6],
  ['Clockwork','Complete 15 contracts','shield',run.contracts,15]
 ]
}
function timeLabel(s){
 return floor(s/60)+'m '+pad(floor(s%60))+'s'
}
function logMenu(){
 let badges=badgeList(),rank=grade(),level=rank.level
 let records=[[run.points.toLocaleString(),'Score'],[run.kills,'Hostiles'],[run.contracts,'Contracts'],[run.races,'Race wins'],[timeLabel(run.seconds),'Flight time'],[floor(run.flight/1000)+' km','Distance']]
 return topLine('Pilot log',rank.title+' · Rank '+pad(level))+
 '<div class="xp"><b style="width:'+rank.fill*100+'%"></b></div>'+
 '<p>'+(rank.next?(rank.next-run.points).toLocaleString()+' points to '+grades[level]:'Highest rank reached')+(run.best?' · Best run '+run.best.toFixed(1)+' beats':'')+'</p>'+
 '<div class="records">'+records.map(([n,k])=>'<div><b>'+n+'</b><span>'+k+'</span></div>').join('')+'</div>'+
 '<small>Medals · '+badges.filter(b=>b[3]>=b[4]).length+' / '+badges.length+'</small><div class="medals">'+
 badges.map(([title,desc,glyph,value,n])=>'<div class="medal '+(value>=n?'earned':'')+'">'+icon(glyph)+'<div><b>'+title+'</b><span>'+desc+'</span><div class="xp"><b style="width:'+min(100,value/n*100)+'%"></b></div></div></div>').join('')+'</div>'+
 button('options','Settings & saves')
}
function optionsMenu(){
 const option=(key,title,desc,list)=>button('opt-'+key,'<span>'+title+'<small>'+desc+'</small></span><b class="cyan">'+(list?list[run[key]]:run[key]?'On':'Off')+'</b>','choice')
 return topLine('Settings','Flight deck')+
 option('difficulty','Difficulty','Changes incoming damage',['Relaxed','Standard','Expert'])+
 option('autoFire','Auto-fire','Track visible threats in flight')+
 option('detail','Graphics','Render resolution and particle count',['Eco','Balanced','Ultra'])+
 option('motion','Motion','Background drift and light flashes')+
 option('shake','Camera shake','Impact and pulse feedback')+
 option('lefty','Left-handed touch','Swap stick and action buttons')+
 '<div class="row">'+button('radio',icon('note')+'Audio')+(document.fullscreenEnabled?button('full',icon('full')+(document.fullscreenElement?'Windowed':'Fullscreen')):'')+'</div>'+
 '<div class="sep"></div><small>Pilot data</small><p id="storageMsg" role="status">'+(storageOK?'Autosaves here. Export a copy before moving to another device.':'Storage unavailable. Export now to keep your progress.')+'</p>'+
 '<div class="row">'+button('export',icon('download')+'Export save')+button('import',icon('upload')+'Import save','',!!op||!!race)+'</div>'+
 (op||race?'<p>Finish or leave the event to import another save.</p>':'')+
 '<input type="file" id="profileFile" accept=".json,application/json" hidden>'
}
function profileAction(a){
 if(a.startsWith('opt-')){
  let k=a.slice(4)
  if(['detail','difficulty'].includes(k))run[k]=(run[k]+1)%3
  else if(['motion','shake','lefty','autoFire'].includes(k))run[k]=!run[k]
  else return
  syncSettings();resize();render(0);openPanel('options')
  return
 }
 if(a==='export'){
  let url=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}))
  let el=document.createElement('a');el.href=url;el.download='Starwake-'+new Date().toISOString().slice(0,10)+'.json'
  document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),8000)
 }else if(a==='import'&&!op&&!race&&!loadingImport){
  let input=$('profileFile')
  input.onchange=async()=>{
   if(!input.files[0])return
   loadingImport=true
   try{
    if(input.files[0].size>64000)throw Error()
    let value=unpack(await input.files[0].text())
    if(screen==='options'&&input.isConnected){pendingImport=value;openPanel('review')}
   }catch{if($('storageMsg'))$('storageMsg').textContent='Invalid save file. Your current pilot is safe.'}
   finally{loadingImport=false;input.value=''}
  }
  input.click()
 }else if(a==='restore'&&pendingImport&&!op&&!race&&screen==='review'){
  run=pendingImport;pendingImport=null;started=wasFlying=false
  newSector();syncSettings();resize();updatePlanet();audio.track(run.track);soundSync();closePanel();showDeck()
  pilotNotice='Pilot imported';syncDeck()
 }
}
function syncSettings(){
 lowMotion=!run.motion
 document.body.classList.toggle('quietMotion',lowMotion)
 document.body.classList.toggle('lefty',run.lefty)
}
