// Optional browser regression test. Run with Playwright and a Chromium browser.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {bundle}=require('./build.cjs')
const url=process.argv[2]
async function run(){
 const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||undefined})
 try{
  for(const [width,height,lefty] of [[390,844,false],[844,390,true],[360,740,false]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
   page.setDefaultTimeout(10000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   // Never submit test play counts. Expose flight coordinates only inside the local test.
   await page.route('**/api/arcade-events',r=>r.abort())
   if(!url)await page.route('https://starwake.test/',r=>r.fulfill({contentType:'text/html',
    body:bundle().replace('function frame(time){','window.flightTest=()=>[ship.y,stick.y,firing];function frame(time){')}))
   await page.goto(url||'https://starwake.test/')
   const cdp=await page.context().newCDPSession(page)
   const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
   const tap=a=>page.locator('button[data-action="'+a+'"]:visible').last().tap()
   const center=async(selector,id)=>{
    const r=await page.locator(selector).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2,id}
   }
   if(lefty){await tap('options');await tap('opt-lefty');await page.keyboard.press('Escape')}
   await tap('launch')
   const base=await center('#joystick',1),fire=await center('#fire',2)
   assert.equal(base.x>width/2,lefty)
   await page.evaluate(()=>{
    window.drags={cancelled:0,escaped:0,moves:0,shifted:false}
    const track=e=>{
     if(e.type==='pointercancel')drags.cancelled++
     if(e.type==='touchmove')drags.moves++
     if(e.cancelable&&!e.defaultPrevented)drags.escaped++
     if(scrollY||visualViewport.offsetTop)drags.shifted=true
    }
    for(const type of ['touchstart','touchmove','pointercancel'])addEventListener(type,track,{passive:true})
   })
   await touch('touchStart',base,fire)
   for(const dy of [6,16,28,40,55,65])await touch('touchMove',{...base,y:base.y+dy},fire)
   await page.waitForTimeout(430)
   const down=await center('#joystick b',1)
   assert.ok(down.y>base.y+23,'joystick must follow a downward drag')
   assert.deepEqual(await center('#joystick',1),base,'joystick base must not move with the page')
   if(!url){
    const [y,axis,firing]=await page.evaluate(()=>flightTest())
    assert.ok(y>25&&axis>.98&&firing,'down must move the ship while firing')
   }
   const drag=await page.evaluate(()=>window.drags)
   assert.ok(drag.moves>0&&!drag.cancelled&&!drag.shifted&&!drag.escaped,'browser took over the gesture '+JSON.stringify(drag))
   await touch('touchEnd')
   assert.deepEqual(await center('#joystick b',1),base)
   const field={x:lefty?width*.78:width*.22,y:height*.46,id:3}
   await touch('touchStart',field)
   await touch('touchMove',{...field,y:field.y+70})
   assert.ok((await center('#joystick b',1)).y>base.y+23,'free steering must work beyond the pad')
   await touch('touchCancel')
   assert.deepEqual(await center('#joystick b',1),base)
   await tap('pause')
   if(lefty){
    await tap('options')
    const panel=await page.locator('#panel').boundingBox()
    const start={id:4,x:panel.x+12,y:panel.y+panel.height-45}
    await touch('touchStart',start)
    for(const dy of [12,30,60,90,130])await touch('touchMove',{...start,y:start.y-dy})
    await touch('touchEnd')
    await page.waitForFunction(()=>document.querySelector('#panel').scrollTop>0)
   }
   assert.deepEqual(errors,[])
   console.log(width+'x'+height,'down, fire, capture, release, cancellation and pause passed')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1})
