// Starwake radio. Sixteenth-note scores, original sounds synthesized once per session.
const audio = (() => {
  const tracks = [
    { name:'Midnight Orbit', bpm:88, genre:'Boom bap' },
    { name:'Redshift', bpm:76, genre:'Trap' },
    { name:'High Noon', bpm:101, genre:'G-funk' },
    { name:'Cloud Nine', bpm:83, genre:'Lo-fi' },
    { name:'Night Drive', bpm:94, genre:'Phonk' },
    { name:'Jungle Heat', bpm:106, genre:'Latin breaks' }
  ];
  // Bass root, then the upper voicing of each chord.
  const changes = [
    [[29,57,60,64,67],[28,55,59,62,67],[38,53,57,60,64],[31,53,59,64,69]],
    [[29,56,60,63,67],[37,56,60,63,65],[39,55,58,61,65],[36,55,58,62,63]],
    [[31,58,62,65,69],[36,58,62,64,67],[29,57,60,64,67],[38,54,60,65,69]]
  ];
  // Note start, pitch and duration. The second four bars answer the first.
  const hooks = [
    [
      [2,76,2,5,72,1,6,69,3,10,67,2,14,64,3],
      [3,67,1,6,71,3,11,69,1,12,67,3],
      [0,69,3,6,72,2,9,76,2,12,74,3],
      [2,71,1,3,72,1,4,71,3,10,67,2,13,64,2],
      [2,76,2,5,72,1,6,69,3,10,67,1,12,69,2,14,71,1],
      [0,74,4,6,71,2,10,67,4],
      [2,64,2,5,65,1,6,69,3,10,72,2,14,76,1],
      [0,74,3,6,71,2,10,69,1,12,67,3]
    ],[
      [0,77,4,6,72,3,12,68,2,14,67,2],
      [0,65,4,6,68,3,11,72,2,14,75,2],
      [0,79,4,6,75,3,12,70,2,14,68,2],
      [0,67,5,8,63,2,10,67,2,14,72,2]
    ],[
      [2,74,3,6,72,1,7,70,1,8,67,4,14,65,1],
      [0,67,1,3,70,1,6,72,3,10,76,4],
      [2,76,3,6,74,1,7,72,1,8,69,4,14,67,1],
      [0,69,2,4,72,2,7,74,3,12,69,1,14,66,2]
    ]
  ];
  const kicks = [
    ['06ab','038ae','067a','039bd'],
    ['06b','037ad','06ac','057be'],
    ['038b','069ce','038a','0369b']
  ];
  const stabs = [['06b','03ae'],['0a','06c'],['269e','369b']];
  const kit = {}, last = {};
  const sin = Math.sin, exp = Math.exp, tau = 2*Math.PI;
  let ac, master, fx, radio, left, right, index=0, muted=false, quiet=false, paused=false;
  let epoch, tick, sixteenth, combo=0, musicLevel=1, fxLevel=1;
  function synth(name,len,fn) {
    const sr=32000, b=kit[name]=ac.createBuffer(1,Math.ceil(len*sr),sr);
    const a=b.getChannelData(0);
    for(let i=0;i<a.length;i++) a[i]=fn(i/sr)*Math.min(1,i/24,(a.length-i)/420);
  }
  function samples() {
    let seed=808, low=0;
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
    const hiss=k=>{ const n=noise(); low+=(n-low)*k; return n-low };
    synth('kick',.49,t=>Math.tanh(1.9*sin(tau*(48*t+4*(1-exp(-36*t))+.53*(1-exp(-440*t))))
      *exp(-10*t)+.25*noise()*exp(-370*t)));
    synth('snare',.32,t=>.62*sin(tau*(178*t+.55*(1-exp(-90*t))))*exp(-25*t)
      +.17*sin(2110*t)*exp(-22*t)+1.4*hiss(.21)*exp(-17*t));
    synth('rim',.15,t=>(sin(2970*t)+.65*sin(4730*t)+.38*sin(7068*t))*exp(-70*t)
      +.74*hiss(.33)*exp(-44*t));
    synth('clap',.29,t=>1.5*hiss(.26)*exp(-23*(t<.033?t%.011:t-.033)));
    synth('hat',.4,t=>hiss(.58)*(1.1+exp(-230*t))*exp(-9*t)
      +.06*(sin(39407*t)+sin(50243*t)+sin(57807*t))*exp(-28*t));
    synth('sub',3,t=>{
      const a=411*t+.68*(1-exp(-55*t));
      return Math.tanh(1.18*sin(a)+.32*sin(2*a)+.19*sin(3*a))*exp(-.67*t);
    });
    synth('keys',2.4,t=>{
      const a=1643.84*t;
      return (.57*sin(a+.62*sin(2*a)*exp(-9*t))+.31*sin(a*1.0025)
        +.12*sin(a*2)*exp(-3*t)+.16*sin(a*5.01)*exp(-13*t))*exp(-1.42*t);
    });
    synth('bell',2.5,t=>{
      const a=1643.84*t;
      return (.63*sin(a+1.15*sin(3.003*a)*exp(-7*t))+.25*sin(a*.5)
        +.13*sin(2.01*a)*exp(-4*t))*exp(-2*t);
    });
    synth('reed',1.8,t=>{
      const a=1643.84*t+.34*sin(33*t)*Math.min(1,t*6);
      return (.7*sin(a)+.2*sin(a*2)+.1*sin(a*3))*exp(-.9*t);
    });
    synth('shot',.15,t=>(sin(17*(1-exp(-28*t))*tau+815*t)*.72+hiss(.25)*.38)*exp(-26*t));
    synth('boom',.8,t=>{
      low+=(noise()-low)*(.14+.46*exp(-25*t));
      return (1.65*low+.65*sin(246*t+10*(1-exp(-40*t))))*exp(-5.5*t);
    });
    synth('rush',1,t=>{
      low+=(noise()-low)*(.03+.43*sin(Math.PI*t)**3);
      return (1.42*low+.23*sin(313*t+710*t*t))*sin(Math.PI*t)**1.2;
    });
    synth('pulse',.74,t=>sin(300*t+14*sin(38*t)*exp(-3*t)+185*(1-exp(-24*t)))*exp(-5*t));
  }
  // Only render the B-side instruments when their record first plays.
  function instruments() {
    let seed=447, low=0;
    const breath=()=>{
      const n=(seed=Math.imul(seed,1103515245)+12345|0)/2147483648;
      low+=(n-low)*.19;
      return low;
    };
    if(index===3&&!kit.guitar) {
      synth('guitar',1.8,t=>{
        const a=1644*t+.37*sin(19*t)+.12*sin(42*t);
        return (.68*sin(a)+.33*sin(2.001*a)*exp(-6*t)+.16*sin(4.011*a)*exp(-12*t)
          +.12*breath()*exp(-27*t))*exp(-2.1*t);
      });
      synth('flute',2.1,t=>{
        const a=1644*t+.48*sin(31*t)-.7*(1-exp(-47*t));
        return (.8*sin(a)+.19*sin(2*a)+breath()*.19)*Math.min(1,t*18)*exp(-.8*t);
      });
      synth('brush',.45,t=>breath()*sin(Math.PI*t/.45)**2);
    }
    if(index===4&&!kit.cow) {
      synth('cow',.8,t=>{
        const a=1644*t+.36*(1-exp(-350*t));
        return Math.tanh(1.85*sin(a)+1.14*sin(a*1.487)+.4*sin(a*3.96))*exp(-8.7*t);
      });
      synth('grit',2,t=>{
        const a=411*t+1.6*(1-exp(-82*t));
        return Math.tanh(2.1*sin(a)+.4*sin(2*a)+.12*sin(4*a)+.12*sin(3.987*a))*exp(-.75*t);
      });
      synth('choir',2.6,t=>{
        const a=1644*t+.25*sin(32*t);
        return (.34*sin(a)+.34*sin(.992*a)+.2*sin(2.007*a)+.15*sin(3.01*a))
          *Math.min(1,t*5)*exp(-.59*t);
      });
    }
    if(index===5&&!kit.brass) {
      synth('brass',1.3,t=>{
        const a=1644*t-1.8*(1-exp(-74*t))+.22*sin(42*t);
        return (.56*sin(a)+.26*sin(2*a)+.23*sin(3*a)+.23*sin(1.006*a)+.12*sin(5*a))
          *Math.min(1,t*50)*exp(-2*t);
      });
      synth('conga',.26,t=>(sin(1131*t+1.3*(1-exp(-210*t)))+.24*sin(1963*t)
        +breath()*exp(-57*t))*exp(-16*t));
      synth('clave',.09,t=>(sin(7910*t)+.28*sin(11681*t))*exp(-62*t));
    }
  }
  function bus(dest,volume) {
    const g=ac.createGain();
    g.gain.value=volume;
    g.connect(dest);
    return g;
  }
  function mix(node,on) {
    if(node) node.gain.setTargetAtTime(on?(node===fx?fxLevel:musicLevel):0,ac.currentTime,.012);
  }
  function deck() {
    instruments();
    if(radio) mix(radio,false);
    radio=bus(master,muted?0:musicLevel);
    const side=pan=>{
      if(!ac.createStereoPanner) return radio;
      const p=ac.createStereoPanner();
      p.pan.value=pan;
      p.connect(radio);
      return p;
    };
    left=side(-.36);
    right=side(.36);
    sixteenth=15/tracks[index].bpm;
    epoch=ac.currentTime+.035;
    tick=0;
    schedule();
  }
  function play(id,t,vol,pitch=0,length=5,dest=radio,slide=0) {
    const src=ac.createBufferSource(), gain=bus(dest,0), hz=2**(pitch/12);
    src.buffer=kit[id];
    src.playbackRate.setValueAtTime(hz,t);
    if(slide) src.playbackRate.exponentialRampToValueAtTime(hz*2**(slide/12),t+Math.min(.09,length*.6));
    const v=gain.gain, attack=id==='keys' ? .008 : .001;
    v.setValueAtTime(0,t);
    v.linearRampToValueAtTime(vol,t+attack);
    v.setValueAtTime(vol,t+length*.8);
    v.exponentialRampToValueAtTime(.0001,t+length+.008);
    src.connect(gain);
    src.start(t);
    src.stop(t+length+.01);
  }
  function barStep(n,t) {
    if(index>=3) return secondSide(n,t);
    const d=sixteenth, b=n>>4, s=n%16, hex=s.toString(16), trap=index===1, funk=index===2;
    const c=changes[index][b%4], fill=b%4===3, bridge=b%16>=12, drop=b%8===7 && s>=12;
    const groove=kicks[index][b%4], kick=groove.indexOf(hex);
    if(kick>=0 && !drop) {
      play('kick',t,.53,trap?-1:funk?2:0);
      if(!kick || ![3,7,11].includes(s) || funk) {
        const jump=s>=13?7:s===6&&b%2===0?12:0;
        const duration=Math.min((parseInt(groove[kick+1]||'10',16)-s)-.15,trap?8:funk?2.6:4.6);
        play('sub',t+.024,trap ? .43 : .34,c[0]-36+jump,d*duration,radio,trap&&fill&&s===5?7:0);
      }
    }
    if(!drop && s%8===4) {
      play(trap?'rim':'snare',t+.013,trap ? .26 : .31,funk?2:0);
      play('clap',t+.021,trap||funk ? .21 : .095,funk?3:trap?-2:0);
    } else if(fill && s>=13) play('snare',t,.08+(s-13)*.06,s-12,.1);
    else if(s===15 && b%2===0 || s===9 && !funk) play('snare',t+.01,.065,1,.095);
    if(!drop && (!(s%2) || trap || (s+b)%5===0)) {
      const open=s===14 || (s===6 && b%2===1);
      play('hat',t,s%2 ? .082 : s%4 ? .13 : .18,b%3+(open?-2:0),open ? .23 : s%4 ? .06 : .045,left);
      if(trap && (s===11 || s===6 && fill)) {
        for(let r=1;r<3;r++) play('hat',t+d*r/3,.105,5-r*3,.04,right);
      }
    }
    if(stabs[index][b%2].includes(hex) && (s===0 || !bridge) && !drop) {
      for(let i=1;i<5;i++) {
        const duration=trap?6:funk?1.6:s===0?4.8:2.7;
        play('keys',t+i*.007,s===0 ? .095 : .071,c[i]-60-(trap?12:0),duration*d,i%2?left:right);
      }
    }
    if(bridge && !s) play('keys',t,.11,c[0]-36,d*7);
    if(b%8===7 && s===10) play('rush',t,.12,0,d*6);
    if(bridge || b%8===5 && (trap || funk) || drop) return;
    const line=hooks[index][b%hooks[index].length];
    for(let i=0;i<line.length;i+=3) if(s===line[i]) {
      const id=funk?'reed':'bell', p=line[i+1]-60, bend=funk&&line[i+2]>2?2:0;
      play(id,t+.013,.143,p-bend,d*line[i+2],radio,bend);
      play(id,t+d*3,.038,p,d*1.8,right);
      if(b%8===4 || b%16>=8) play('keys',t+.021,.065,p-12,d*line[i+2],left);
      if(b%16>=8 && line[i+2]>2) play('bell',t+d*1.5,.035,p+12,d,right);
    }
  }
  // The second side has its own rhythm section and lead scores. Hex digits
  // place drum strikes on the sixteen positions of a bar.
  const sideB=[
    {
      roots:[31,35,40,38,36,35,33,38],
      harmony:[[55,59,62,66],[54,57,62,66],[55,59,62,66],[54,57,60,64],
        [55,59,62,64],[54,57,62,66],[55,59,60,64],[54,57,60,64]],
      kick:['07a','038b','06a','0279e'],
      bass:['06a','08e','06ab','079e'],
      line:[
        [3,74,2,6,71,3,10,69,2,14,67,3],[5,66,1,6,67,3,11,71,3],
        [1,69,2,4,67,5,10,64,3],[2,66,2,6,69,4,14,72,2],
        [0,71,2,3,67,4,8,64,3,13,62,2],[1,66,5,11,62,2,14,66,2],
        [0,67,4,6,64,2,10,60,3],[2,62,3,6,66,2,10,69,3]
      ]
    },{
      roots:[30,30,31,35,30,30,38,37],
      harmony:[[54,57,61],[55,59,62],[50,54,57],[49,52,55]],
      kick:['036be','057ab','039cf','067ae'],
      bass:['06b','057a','039c','06ae'],
      line:[
        [0,78,2,3,78,1,6,73,2,8,78,1,11,79,2,14,78,1],
        [1,73,2,4,69,1,7,73,1,10,76,2,13,73,1,15,69,1],
        [0,79,2,3,79,1,6,74,2,9,79,1,10,78,1,12,74,2],
        [0,71,3,6,74,1,8,71,1,10,67,2,14,73,1],
        [0,78,1,2,73,1,3,78,1,6,81,1,8,78,2,11,79,2,14,78,1],
        [0,73,2,3,73,2,7,69,1,10,73,1,12,66,1,14,69,1],
        [0,74,1,3,69,1,6,74,2,9,78,1,11,81,2,14,78,1],
        [0,73,3,6,76,1,8,73,1,10,70,2,14,73,1]
      ]
    },{
      roots:[33,31,29,40],
      harmony:[[57,60,64],[55,59,62],[53,57,60],[56,59,62]],
      kick:['036a','069b','038be','068a'],
      bass:['06ac','069e','038e','069c'],
      line:[
        [0,76,1,3,76,1,6,79,2,10,76,1,12,72,1,14,69,2],
        [2,71,1,4,74,1,6,76,2,10,71,1,13,67,2],
        [0,72,1,3,72,1,6,76,2,9,74,1,12,72,1,14,69,2],
        [2,68,2,6,71,2,10,76,1,11,74,1,12,71,1,14,68,2]
      ]
    }
  ];
  function secondSide(n,t) {
    const beat=sixteenth, bar=n>>4, s=n%16, step=s.toString(16), section=bar%16;
    const cloud=index===3, drive=index===4, score=sideB[index-3];
    const end=bar%8===7, fill=bar%4===3, rest=end&&s>=12, breakbeat=section>=12;
    const root=score.roots[bar%score.roots.length], pattern=score.bass[bar%4];
    const a=pattern.indexOf(step), plays=str=>str.includes(step);
    if(!rest && !((section===14||section===15)&&cloud)) {
      if(plays(score.kick[bar%4])) play('kick',t,drive ? .455 : cloud ? .455 : .54,drive?-3:cloud?-2:1);
      if(a>=0) {
        const len=parseInt(pattern[a+1]||'10',16)-s-.19;
        const octave=cloud&&s>11 || !drive&&!cloud&&a===1;
        const offset=octave?12:(!a||drive)?0:7;
        play(drive?'grit':'sub',t+.018,drive ? .257 : cloud ? .332 : .305,root-36+offset,
          beat*Math.min(len,drive?6:3.2),radio,drive&&s>=10&&fill?12:0);
      }
      if(s===4||s===12){
        if(cloud) play('rim',t+.028,.22,-6);
        play(drive?'clap':'snare',t+.01,cloud ? .17 : drive ? .268 : .31,cloud?-4:drive?1:3);
      } else if(plays(cloud?'9f':drive?'7':'79f')) play('snare',t,.061,4,.06);
    }
    if(cloud) {
      if(s===2||s===10) play('brush',t,.049,1,.38,left);
      if(!rest && s%2===0) play('hat',t,s%4 ? .115 : .074,-3,s===14 ? .17 : .048,right);
    }else if(drive) {
      if(plays(fill?'01234679abcd':'0245678abce')) play('hat',t,s%4 ? .1 : .16,2,s===2 ? .16 : .044,left);
      if((fill&&s===14)||s===6) for(let j=0;j<3;j++) play('hat',t+beat*j/3,.105,-1-j,.045,right);
    }else {
      if(plays(bar%2?'48':'036')) play('clave',t+.01,.142,2,.1,right);
      if(plays('279bcde')) play('conga',t+.004,s%2 ? .146 : .25,[5,-1,2,7][s%4],.2,left);
      if(plays('02468ace')) play('hat',t,.125,4,s===10 ? .17 : .065,right);
    }
    if(rest) {
      if(s===12) play('rush',t,.13,5);
      if(s>12) play(cloud?'rim':drive?'snare':'conga',t,(s-11)*.054,15-s*1.25);
      return;
    }
    const notes=score.harmony[drive?[0,0,1,1,0,0,2,3][bar%8]:bar%score.harmony.length];
    if(plays(cloud?(bar%2?'03b':'07a'):drive?'0':'267be')) {
      notes.forEach((key,i)=>{
        const delay=cloud ? i*.016 : i*.004;
        play(cloud?'guitar':drive?'choir':'keys',t+delay,cloud ? .14 : drive ? .068 : .108,
          key-60,beat*(drive?14:cloud?5:1.5),i%2?left:right);
      });
    }
    if(breakbeat && !fill) return;
    const line=score.line[bar%score.line.length];
    for(let i=0;i<line.length;i+=3) if(line[i]===s) {
      const key=line[i+1]-60, len=line[i+2], lead=cloud?'flute':drive?'cow':'brass';
      const pitch=key+(drive?-12:0), bend=cloud&&len>2?1:0;
      play(lead,t+.009,drive ? .131 : .15,pitch-bend,beat*len,radio,bend);
      play(lead,t+beat*3,.036,pitch,beat*len,right);
      if(section>=8 || !drive&&!cloud&&bar%8<4) play(cloud?'keys':lead,t+.02,.066,pitch-12,beat*len,left);
    }
  }
  function schedule() {
    if(paused) return;
    const now=ac.currentTime;
    tick=Math.max(tick,Math.floor((now-epoch)/sixteenth));
    while(epoch+tick*sixteenth<now+.145) {
      const swing=[.145,.045,.096,.205,.03,.077][index];
      const t=epoch+(tick+tick%2*swing)*sixteenth;
      if(!muted && t>=now-.012) barStep(tick,Math.max(now,t));
      tick++;
    }
  }
  function start() {
    if(!ac) {
      const Engine=window.AudioContext||window.webkitAudioContext;
      if(!Engine) return;
      try { ac=new Engine() } catch { return }
      master=ac.createDynamicsCompressor();
      master.threshold.value=-8;
      master.ratio.value=5;
      master.knee.value=9;
      master.attack.value=.003;
      master.release.value=.15;
      master.connect(ac.destination);
      fx=bus(master,quiet?0:fxLevel);
      samples();
      deck();
      setInterval(schedule,32);
      if(paused) ac.suspend().catch(()=>{});
    }
    if(!paused && ac.state!=='running') ac.resume().catch(()=>{});
  }
  function sfx(name) {
    if(!ac || paused || quiet) return;
    const t=ac.currentTime, gap=t-(last[name]??-10);
    if(gap<(name==='shot' ? .073 : name==='enemy' ? .15 : .035)) return;
    last[name]=t;
    const sound=(id,v,p=0,dt=0,len=2)=>play(id,t+dt,v,p,len,fx);
    switch(name) {
      case 'shot': sound('shot',.078,Math.random()*2); break;
      case 'enemy': sound('shot',.081,-8); break;
      case 'boom': sound('boom',.37,Math.random()*5-2); break;
      case 'hit': sound('boom',.24,9); sound('pulse',.16,11); break;
      case 'gem':
        combo=gap<.9?(combo+1)%7:0;
        sound('bell',.136,[12,16,19,21,24,28,31][combo],0,.19);
        break;
      case 'boost': sound('rush',.26,7); break;
      case 'pulse': sound('pulse',.3); sound('rush',.23,13); break;
      case 'warp':
        sound('rush',.36,-7);
        for(let i=0;i<6;i++) sound('bell',.12,i*5-8,.11*i);
        break;
      case 'level':
        [0,7,12,16,21].forEach((p,i)=>sound('bell',.14,p,i*.067));
        break;
      case 'select': sound('keys',.16,17,0,.11); break;
      case 'dead':
        sound('boom',.51,-8);
        [7,3,0,-5,-12].forEach((p,i)=>sound('keys',.23,p,i*.19));
        break;
    }
  }
  return {
    tracks, start, sfx,
    pause(on) {
      paused=on;
      if(ac) (on?ac.suspend():ac.resume()).catch(()=>{});
    },
    track(i) { if(tracks[i]) { index=i; if(ac) deck() } },
    music(on) { muted=!on; mix(radio,on) },
    effects(on) { quiet=!on; mix(fx,on) },
    volume(m=1,f=1) {
      musicLevel=Math.max(0,Math.min(1,m));
      fxLevel=Math.max(0,Math.min(1,f));
      mix(radio,!muted);
      mix(fx,!quiet);
    },
    phase() {
      if(!ac || muted || paused || ac.currentTime<epoch) return null;
      return (ac.currentTime-epoch)/(sixteenth*4)%1;
    },
    beat() {
      if(!ac || muted || paused || ac.currentTime<epoch) return 0;
      return (1-(ac.currentTime-epoch)/(sixteenth*4)%1)**4;
    }
  };
})();
