// Run with node test.cjs. Simulate the production flight code on a fixed timestep.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(require('node:path').join(__dirname,name),'utf8')
const src=['cosmos','profile','flight','rhythm','fleet','threats','campaign'].map(n=>read('src/'+n+'.js')).join('\n')
const build=read('Starwake.html')
assert.ok(Buffer.byteLength(build)>=164*1024)
assert.ok(build===require('./build.cjs').bundle(),'Rebuild the game with node build.cjs')
assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)="https?:/i.test(build))
for(let n of ['cosmos','flight','rhythm','render','interface','sprites','sound','rocks']){
 assert.ok(build.includes(read('src/'+n+'.js').replace(/\r\n/g,'\n')),n+' changes must be rebuilt')
}
const setup=`
const audio={sfx(){}, phase:()=>null,tracks:[{bpm:88},{bpm:76},{bpm:101}]}
function openPanel(name){screen=name}
function updatePlanet(){}
function effectsTick(){sparks=[];waves=[];floats=[]}
function closePanel(){screen=''}
function launchFlight(){deck=false}
function showDeck(){deck=true}
function step(count){
 for(let i=0;i<count;i++){
  simulate(1/90)
  if(i%18===0)effectsTick()
 }
}
`
const checks=`
viewW=1450;viewH=850;zoom=1
newSector()
assert.equal(cells.size,9)
const snapshot=()=>objects.filter(o=>o.key==='1,0').map(o=>[o.id,o.x,o.y,o.kind,o.type])
let snapshot0=snapshot(),pickup=objects.find(o=>o.key==='1,0'&&o.kind==='shard')
collect(pickup);ship.x=-6000;terrain();ship.x=0;terrain()
assert.deepEqual(snapshot(),snapshot0.filter(a=>a[0]!==pickup.id),'revisit must preserve positions and spent objects')
assert.equal(run.credits,1)
keys.add('KeyD');step(45);keys.clear()
assert.ok(ship.x>100)
assert.ok(run.credits>=2)
boost();assert.ok(ship.boost>0)
let x0=ship.x;step(24);assert.ok(ship.x>x0+210)
newSector();keys.add('KeyF');step(270);keys.clear()
assert.ok(run.kills>=2,'auto-fire should defeat the nearby pair')
newSector()
run.contracts=run.progress=0
for(let i=0;i<8;i++)collect(nearest('shard'))
assert.equal(run.contracts,1)
for(let i=0;i<4;i++)hit(nearest('enemy'),100)
assert.equal(run.contracts,2)
hit(nearest('crate'),100)
assert.equal(run.contracts,3)
goTo(0);step(134)
assert.equal(run.contracts,3,'map travel does not complete a flight contract')
let gate=nearest('gate')
ship.x=gate.x;ship.y=gate.y;step(135)
assert.equal(run.sector,1)
assert.equal(run.contracts,4)
assert.ok(nearest('boss'))
hit(nearest('boss'),999)
assert.equal(run.contracts,5)
newSector();ship.inv=0;wound(111)
assert.equal(ship.shield,0);assert.equal(ship.hp,89)
ship.inv=0;wound(100);step(110);assert.equal(screen,'dead')
screen='';newSector()
let rock=nearest('rock')
let enemy=hostile(10,10)
shoot(enemy,0,100,0,true,10)
pulse()
assert.ok(enemy.dead);assert.equal(shots.length,0)
assert.ok(ship.pulse>0)
newSector();ship.inv=0
run.sector=run.contracts=run.progress=0
newSector();let g=nearest('gate'),gx=g.x
startRun();assert.equal(g.x,gx)
let duration=0
while(race&&duration<90*20){
 let next=objective(),a=bearing(ship,next)
 stick.x=cos(a);stick.y=sin(a)
 keys.add('KeyF')
 if(dist(ship,next)>315&&!ship.boostWait)boost()
 step(1);duration++
}
console.log('Course time', (duration/90).toFixed(2),'seconds')
assert.equal(run.races,1,'race is finishable at base speed')
assert.ok(run.wing)
step(1);assert.ok(wing)
keys.clear();stick.x=stick.y=0
newSector()
for(let i=-24;i<30;i++){
 ship.x=i*worldScale;ship.y=i*worldScale*2
 terrain()
 assert.ok(objects.length<1500)
 assert.equal(cells.size,9)
 assert.ok(nearest('gate',1000))
 assert.ok(objects.every(o=>Number.isFinite(o.x+o.y)))
}
const recovered=unpack(serialize())
assert.equal(recovered.sector,run.sector)
assert.throws(()=>unpack('{"pilot":{}}'))
assert.throws(()=>unpack(JSON.stringify({version:2,format:'starwake',pilot:{...run,credits:-6}})))
assert.equal(unpack(JSON.stringify({sector:0,rank:[0,0,0,0],credits:22}),true).credits,22)
for(let craft=0;craft<4;craft++){
 run.craft=craft;run.owned=15;newSector()
 shipFire(ship,0)
 assert.equal(shots.length,[2,1,1,3][craft])
 assert.ok(ship.shot>0&&ship.shield===shieldMax())
}
run=defaults()
for(let i=0;i<6;i++){
 campaignStart(i)
 assert.equal(op.index,i)
 assert.equal(unpack(serialize()).sector,0)
 for(let j=0;j<90*45&&!screen;j++){
  const objective=campaignTarget()
  if(!op.boss){
   let a=bearing(ship,objective),scale=clamp((dist(ship,objective)-33)/99)
   stick.x=scale*cos(a);stick.y=scale*sin(a)
   }else{
   let a=bearing(ship,objective),s=clamp((dist(ship,objective)-245)/115,-.7,.7)
   stick.x=s*cos(a)-.68*sin(a);stick.y=s*sin(a)+.68*cos(a)
  }
  keys.add('KeyF')
  if(!ship.pulse&&nearest('enemy',305))pulse()
  step(1)
 }
 console.log('Chapter',i+1,chapters[i].name,screen,op.ms)
 assert.equal(screen,'result')
 assert.ok(!op.failure&&run.times[i]>0&&run.chapter===i+1)
}
campaignAction('op-leave')
assert.ok(!op&&deck&&run.sector===0)
console.log('Passed packaging, world streaming, loadouts, saves, combat, contracts, recovery, race and all six campaign checks.')
`
vm.runInNewContext(setup+src+checks,{
 assert,console,Math:Object.assign(Object.create(Math),{random:()=>.4}),matchMedia:()=>({matches:false}),
 document:{getElementById:()=>({classList:{add(){}}})},
 localStorage:{getItem:()=>null,setItem(){}}
})
