// Original sleeve art. Every detail scales with the cover, including the small
// versions in the record list. The full-size sleeve has separate gradient IDs.
function radioCover(i,large=false){
 const id='fm'+(large?'L':'S')+i
 const palettes=[
  ['08082d','292d9b','39eafa','e3ffff','77bfff','5e39c4'],
  ['190028','9c1332','25001e','ffebae','ff6b25','950129'],
  ['b83745','ff981f','ffde84','fffde0','fff3a2','ffab4a'],
  ['217abe','51ddda','ffb1ae','fffddd','ffdae6','c06ba8'],
  ['0a0231','78189d','ff157b','ffeca2','ff6879','fa10ab'],
  ['003f50','009983','eafd79','fffde3','ecff93','84fb9b']
 ]
 const c=palettes[i].map(v=>'#'+v)
 const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('')
 const grad=(key,j)=>'<linearGradient id="'+id+key+'" x2="0" y2="1">'+repeat(3,k=>'<stop offset="'+k*.5+'" stop-color="'+c[k+j]+'"/>')+'</linearGradient>'
 const path=(d,f='none',stroke='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
 const circle=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
 const group=(tr,inside)=>'<g transform="'+tr+'">'+inside+'</g>'
 const sun='url(#'+id+'b)',sky='url(#'+id+'a)'
 let art='<svg aria-hidden="true" viewBox="0 0 160 160"><defs>'+grad('a',0)+grad('b',3)+'</defs>'+
   path('M0 0H160V160H0Z',sky)+
   repeat(large?82:22,j=>circle((j*97+i*7)%159,(j*67+j*j*3)%133,(1+j%4)*.19,j%3?'#ffffff96':'#fff'))+
   repeat(3,j=>group('translate('+(18+58*j)+' '+(14+(i*23+j*31)%42)+')',path('M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z','#fff')))
 if(i===0){
  const orbit=(r,y,col,w)=>'<ellipse rx="'+r+'" ry="'+y+'" stroke="'+col+'" stroke-width="'+w+'" fill="none"/>'
  art+=group('translate(86 76) rotate(-26)',
   orbit(87,17,'#9ae7ff',.7)+orbit(70,13,'#a79cff',5)+circle(0,0,46,'#67faff33')+
   circle(0,0,43,sun)+path('M-24-35Q17-35 23-10T18 39A43 43 0 0 0-24-35Z','#200f8277')+
   path('M-39-17Q-9-4 41-12M-42-4Q-5 11 42 1M-38 19Q-8 29 33 26','none','#fff4',2)+
   path('M-73 0A73 14 0 0 0 73 0','none','#affdff',4)+path('M-84 0A84 16 0 0 0 84 0','none','#eeffff',1.3))+
   circle(29,46,9,sun)+circle(32,49,7,'#433388')+
   path('M0 119 20 106 48 131 84 118 91 122 112 115 160 96V160H0Z','#524ac2')+
   path('M0 112 36 137 48 134 86 147 160 114V160H0Z','#191557')
 }else if(i===1){
  art+=group('translate(80 81) rotate(-19)',repeat(16,j=>circle(0,0,70-j*2,'#ed350d14'))+
    circle(0,0,44,sun)+circle(0,2,40,'#12001d')+
    repeat(11,j=>path('M-101 '+(j*.7)+'Q-56 -3-43 -15C-25 '+(-58+j)+' 21 '+(-57+j)+' 43 -14Q55-4 101 '+(j*.7),'none',j<3?'#ffc880':'#f44122',1.6))+
    path('M-95 3Q0-3 95 3Q0 7-95 3Z','#fffde3')+
    repeat(8,j=>path('M-99 4C-42 4 -33 '+(12+j*2)+' 0 '+(12+j*2)+'S42 4 99 4','none',j%3?'#ff4124':'#ffb542',1.4)))
 }else if(i===2){
  const cactus=path('M-3 0V-39Q0-45 3-39V-18Q9-18 9-24V-30H13V-22Q13-13 3-13V0ZM0-23Q-9-23-9-29V-34H-13V-27Q-13-19 0-19Z','#331740')
  art+=circle(92,71,43,sun)+path('M0 86 18 82 26 67H42L49 88 77 94 101 86 119 89 130 61H147L160 79V160H0Z','#f07130')+
    path('M0 94 23 90 47 102 67 104 88 106 112 98 160 88V160H0Z','#bb3346')+
    path('M0 54H14L18 93 27 102 49 114 0 120ZM160 72H149L143 92 120 109 160 105Z','#7c2249')+
    path('M105 107Q58 113 80 125Q101 136 35 160H122Q153 143 100 125Q70 115 105 107Z','#ffba55')+
    path('M0 126 30 123 64 148 25 160H0ZM160 117 119 127 143 160H160Z','#331740')+
    group('translate(32 127) scale(1.4)',cactus)+group('translate(142 130) scale(.78)',cactus)
 }else if(i===3){
  const cloud=path('M-45 9Q-39-4-23 0C-21-31 9-31 15-11Q29-19 34-3Q48-3 51 9Z',sun)
  art+=circle(85,58,37,'#fff4')+circle(85,58,32,'#fff2')+
    path('M99 32A30 30 0 1 0 112 73A26 26 0 0 1 99 32Z','#fffbd8')+
    group('translate(23 84) scale(.72)',cloud)+group('translate(136 67) scale(.5)',cloud)+
    path('M101 89Q109 86 111 94Q115 88 122 92M79 98Q84 97 86 101Q89 97 93 99','none','#194c84',2)+
    repeat(7,j=>group('translate('+(j*51%180-4)+' '+(115+j*7)+') scale('+(1+j*.1)+')',cloud))
 }else if(i===4){
  art+=circle(80,72,46,sun)+repeat(7,j=>path('M31 '+(62+6*j)+'H129','none','#940e83',1+j*.68))+
    repeat(25,j=>{
      const x=j*7,y=92-((j*23)%29+17)*Math.abs(x-80)/80
      return path('M'+x+' '+y+'h8V99h-8Z','#180a45')+path('M'+(x+1)+' '+(y+3)+'v9','none','#d941e4')
    })+path('M0 96H160V160H0Z','#0d062e')+
    repeat(10,j=>path('M80 96L'+(j*34-71)+' 160M0 '+(97+j*j*.9)+'H160','none','#7729ba',1))+
    path('M68 96 9 160H151L91 96Z','#240d3c','#fe31a3',2)+
    path('M54 127 63 114H97L106 127 111 131V143H49V131Z','#0c0727','#fa66ee',1.8)+
    path('M57 127 65 117H95L103 127Z','#ac3be8')+path('M53 134H71M89 134H107','none','#ff3149',4)
 }else{
  const leaf=path('M0 0Q22-20 57 5L43 3 45 7 31 2 34 7 22 2 26 8 14 3 14 8Z','#073745')
  art+=circle(79,72,41,sun)+path('M0 77Q24 63 41 87Q55 68 70 92Q89 78 95 95Q135 53 160 74V160H0Z','#219867')+
    path('M0 89 43 84 97 107 160 94V160H0Z','#076251')+path('M55 101H160V160H33L87 140 59 139 111 123 52 124 91 113Z','#61e997')+
    repeat(8,j=>path('M'+(94+j*4)+' '+(107+j*6)+'h'+(16+j%3*17),'none','#d9fa8f',1.6))+
    group('translate(30 72)',path('M-13 88Q19 35 0 0Q10 51-30 88Z','#073745')+repeat(7,j=>group('rotate('+(j*47-180)+')',leaf)))+
    repeat(5,j=>group('translate(158 4) rotate('+(88+j*21)+') scale(1.3)',leaf))+
    repeat(5,j=>group('translate(151 165) rotate('+(180+j*24)+')',leaf))
 }
 return art+'</svg>'
}

function radioMenu(){
 const key=(cmd,glyph,label)=>'<button id="fm-'+cmd+'" data-action="radio-'+cmd+'" aria-label="'+label+'">'+icon(glyph)+'</button>'
 const slider=(id,label)=>'<div class="fm-level">'+key(id,'sound','Toggle '+label.toLowerCase())+
   '<label>'+label+'<output></output><input type="range" aria-label="'+label+' volume" id="'+id+'Level" min="0" max="100"></label></div>'
 return topLine('Starwake FM','Hip-hop radio')+
   '<section id="fm"><div class="fm-deck"><div id="fm-cover"></div><div><div id="fm-title" aria-live="polite"></div>'+
   '<div class="fm-keys">'+key('prev','next','Previous track')+key('toggle','play','Play music')+key('next','next','Next track')+'</div></div></div>'+
   '<div class="fm-list">'+audio.tracks.map((t,i)=>'<button data-action="radio-'+i+'">'+radioCover(i)+
    '<span>'+t.name+'<small>'+t.genre+' · '+t.bpm+' BPM</small></span><em aria-hidden="true"><b></b><b></b><b></b><b></b></em></button>').join('')+'</div>'+
   '<div class="fm-mix">'+slider('music','Music')+slider('fx','Effects')+'</div></section>'+
   button('resume','Return to flight','main')
}
function radioPaint(){
 const root=$('fm')
 if(!root)return
 const song=audio.tracks[run.track],playing=run.music&&!run.silent&&run.musicLevel>0
 if(root.dataset.record!==String(run.track)){
  root.dataset.record=run.track
  $('fm-cover').innerHTML=radioCover(run.track,true)
  $('fm-title').textContent=song.name
  root.style.setProperty('--tempo',60/song.bpm+'s')
  root.querySelectorAll('.fm-list button').forEach((el,i)=>el.setAttribute('aria-current',i===run.track?'true':'false'))
 }
 root.classList.toggle('fm-playing',playing)
 $('fm-toggle').setAttribute('aria-label',playing?'Pause music':'Play music')
 $('fm-toggle').innerHTML=icon(playing?'pause':'play')
 for(const name of ['music','fx']){
  const setting=name==='music'?'music':'effects',id=name+'Level'
  const el=$(id),button=$('fm-'+name),value=Math.round((run[id]??1)*100)
  const active=run[setting]&&!run.silent&&value>0
  button.innerHTML=icon(active?'sound':'mute')
  button.setAttribute('aria-pressed',String(active))
  el.value=value
  el.previousElementSibling.textContent=value+'%'
  el.style.setProperty('--volume',value+'%')
  el.oninput=()=>{
   listen()
   run[id]=+el.value/100
   if(run[id]){run[setting]=true;run.silent=false}
   soundSync();radioPaint()
  }
  el.onchange=()=>{save();if(name==='fx')audio.sfx('select')}
 }
}
function radioAction(a){
 const cmd=a.slice(6),n=audio.tracks.length
 if(cmd==='toggle'||cmd==='music'||cmd==='fx'){
  const key=cmd==='fx'?'effects':'music',id=cmd==='fx'?'fxLevel':'musicLevel'
  run[key]=!run[key]||run.silent||!run[id]
  if(run[key]){run.silent=false;if(!run[id])run[id]=.8}
  soundSync()
  if(cmd==='fx')audio.sfx('select')
 }else{
  const i=cmd==='prev'?(run.track+n-1)%n:cmd==='next'?(run.track+1)%n:+cmd
  if(!audio.tracks[i])return
  run.track=i;run.silent=false;run.music=true
  if(!run.musicLevel)run.musicLevel=.8
  soundSync();audio.track(i)
 }
 save();radioPaint()
}
