// Title screen, pilot status, and mode transitions.
function setupDeck(){
 const holder=$('deck').querySelector('.drift'),rnd=rng(219)
 for(let n=0;n<44;n++){
  let mote=document.createElement('b')
  mote.style.cssText='left:'+rnd()*100+'%;top:'+rnd()*100+'%;animation-delay:-'+rnd()*20+'s;animation-duration:'+(8+rnd()*14)+'s'
  holder.append(mote)
 }
 syncDeck()
}
function syncDeck(){
 const rank=grade()
 $('pilotName').textContent=rank.title
 $('pilotGrade').textContent='Pilot  ·  '+pad(rank.level)
 $('pilotFill').style.width=rank.fill*100+'%'
 $('launchText').textContent=wasFlying?'Resume flight':'Free flight'
 $('saveNotice').textContent=!storageOK?'Local saving is unavailable. Export your pilot in Settings.':pilotNotice
 $('bank').textContent=run.credits
}
function showDeck(){
 if(screen)closePanel()
 wasFlying=started;deck=true
 clearInput();save();syncDeck()
 document.body.classList.add('home')
 $('space').setAttribute('aria-hidden','true')
 $('deck').inert=false
 $('toast').classList.remove('show');toastLife=0
 audio.pause(false)
}
function launchFlight(){
 deck=false;wasFlying=false;pilotNotice=''
 document.body.classList.remove('home')
 $('deck').inert=true;$('space').removeAttribute('aria-hidden')
 previous=performance.now();resize();render(0);hud();audio.pause(false)
}
function bossHUD(){
 let boss=objects.find(o=>o.boss&&!o.dead)
 let bar=$('adversary')
 bar.hidden=!boss
 document.body.classList.toggle('duel',!!boss)
 if(!boss)return
 let spec=threatSpecs[boss.special]
 $('bossName').textContent=spec?.name||'Warden'
 $('bossPhase').textContent=boss.phase?'Phase '+boss.phase+' / 3':Math.ceil(boss.hp/boss.max*100)+'%'
 $('bossHealth').style.cssText='background:'+(boss.tint||'#ff497d')+';width:'+clamp(boss.hp/boss.max)*100+'%'
}
function pauseMenu(){
 return topLine('Flight paused',op?chapters[op.index].name:sectorName()+' · Sector '+pad(run.sector+1))+score()+
 button('resume',icon('play')+'Resume flight','main')+
 '<div class="row">'+button('fleet',icon('ship')+'Fleet bay')+button('shop',icon('up')+'Upgrades')+'</div>'+
 (op?'':'<div class="row">'+button('map',icon('map')+'Sector map')+button('race',icon('wave')+(race?'Run · '+race.i+' / 8':'Beat Run'))+'</div>')+
 '<div class="row">'+button('help',icon('controls')+'Controls')+button('radio',icon('note')+'Radio')+'</div>'+
 '<div class="row">'+button('log',icon('medal')+'Pilot log')+button('options',icon('gear')+'Settings')+'</div>'+
 (op?button('leaveCheck','Leave mission'):button('deck','Main menu'))
}
function menuPanel(name){
 if(name==='pause')return pauseMenu()
 if(name==='log')return logMenu()
 if(name==='options')return optionsMenu()
 if(name==='review'){
  return topLine('Import pilot','Review save')+'<p>Replace your current pilot with this save? Export your current progress first if you want to keep both.</p><div class="stats">'+
   pendingImport.points.toLocaleString()+' points · '+pendingImport.credits+' shards · '+pendingImport.chapter+' / 6 missions</div>'+
   button('restore','Use this save','main')+button('options','Cancel')
 }
 if(name==='fleet')return fleetMenu()
 if(name==='campaign')return campaignMenu()
 if(name==='radio')return radioMenu()
 if(name==='result')return resultMenu()
 if(name==='leaveCheck')return topLine('Leave mission?','Campaign')+'<p>Current mission progress will reset. Your ship, shards and completed chapters will stay with you.</p>'+button('resume','Keep flying','main')+button('op-leave','Leave mission')
}
function panelPaint(){
 if(screen==='map')radar(true)
 if(screen==='campaign')campaignPaint()
 if(screen==='radio')radioPaint()
 if(screen==='fleet')fleetPaint()
}
function menuAction(a){
 if(a.startsWith('op-')){campaignAction(a);return true}
 if(screen==='result'||screen==='dead'&&a!=='respawn')return true
 if(a==='deck'){showDeck();return true}
 if(a==='launch'){if(screen)closePanel();launchFlight();return true}
 if(a==='next'&&screen==='radio'){radioAction('radio-next');return true}
 if(a.startsWith('radio-')){radioAction(a);return true}
 if(a.startsWith('fleet-')){fleetAction(a);return true}
 if(a.startsWith('opt-')||['import','export','restore'].includes(a)){profileAction(a);return true}
 if(['options','log','fleet','campaign','leaveCheck'].includes(a)){openPanel(a);return true}
 if(op&&(a==='map'||a==='race')){openPanel('pause');return true}
 return false
}
