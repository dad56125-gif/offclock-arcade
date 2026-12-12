/* 现场合成的打卡机、传送带、碎纸马达与四拍一份的配乐。 */
const FactorySound=(()=>{
  let ctx,master,bed,fx,noise,enabled=true,notes=[],nextNote=0;
  function create(){
    if(ctx)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio({latencyHint:'interactive'});
    master=ctx.createGain();bed=ctx.createGain();fx=ctx.createGain();
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-15;comp.knee.value=10;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.12;
    bed.gain.value=.68;fx.gain.value=.86;master.gain.value=enabled?.77:0;
    fx.connect(master);bed.connect(master);master.connect(comp).connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const d=noise.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=2*Math.random()-1;
  }
  function unlock(){
    if(!enabled)return;
    create();if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  }
  function ramp(gain,to){gain.cancelScheduledValues(ctx.currentTime);gain.setTargetAtTime(to,ctx.currentTime,.014)}
  function set(on){
    enabled=on;if(on)unlock();
    if(ctx)ramp(master.gain,on?.77:0);
  }
  function tone(type,hz,t,len,level,end=hz,dest=fx,attack=.004,cut=0){
    const osc=ctx.createOscillator(),g=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,t);if(end!==hz)osc.frequency.exponentialRampToValueAtTime(end,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    if(cut){
      const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(cut,t);lp.frequency.exponentialRampToValueAtTime(cut*.36,t+len);
      osc.connect(lp).connect(g);
    }else osc.connect(g);
    g.connect(dest);osc.start(t);osc.stop(t+len+.012);
  }
  function air(freq,t,len,level,q=.7,dest=fx,attack=.003){
    const n=ctx.createBufferSource(),g=ctx.createGain(),bp=ctx.createBiquadFilter();
    n.buffer=noise;bp.type='bandpass';bp.Q.value=q;bp.frequency.value=freq;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    n.connect(bp).connect(g).connect(dest);n.start(t,Math.random());n.stop(t+len+.01);
  }
  function phrase(pitches,t,speed=.085,gain=.11){
    pitches.forEach((m,i)=>{
      if(!m)return;
      const f=440*Math.pow(2,(m-69)/12);
      tone('triangle',f,t+i*speed,.32,gain);
      tone('square',f*2,t+i*speed+.012,.10,gain*.23,f*2,fx,.004,3500);
    });
  }
  function play(kind){
    if(!enabled||!ctx)return;
    const t=ctx.currentTime+.003;
    switch(kind){
      case 'hover':tone('sine',720,t,.032,.035,490);air(2800,t,.035,.035);break;
      case 'click':tone('triangle',620,t,.066,.13,260);air(2200,t,.05,.17);tone('triangle',380,t+.055,.05,.11,180);break;
      case 'start':air(2200,t,.08,.28);tone('sine',180,t,.2,.25,50);phrase([53,60,65,68,72],t+.035,.065,.14);break;
      case 'paper':air(2000,t,.16,.105,.8,fx,.025);air(4300,t+.02,.1,.06);tone('triangle',157,t+.077,.065,.1,93);break;
      case 'shred':
        tone('sine',175,t,.18,.31,50);air(750,t,.105,.37);
        tone('sawtooth',66,t+.026,.5,.22,127,fx,.065,680);
        tone('sawtooth',117,t+.17,.345,.16,42,fx,.055,970);
        air(1150,t+.025,.46,.26,.5,fx,.065);
        for(let i=0;i<13;i++){
          const p=t+.065+i*.028;
          air(1750+Math.random()*2200,p,.065,.12+Math.random()*.11,1.4);
          tone('triangle',210+(i%2)*60,p,.043,.1,68);
        }break;
      case 'pass':
        air(1500,t,.117,.37);tone('sine',190,t,.18,.4,40);
        tone('triangle',530,t+.042,.088,.09,170);air(4100,t+.04,.095,.09);
        air(2900,t+.13,.27,.125,.9,fx,.037);break;
      case 'good':phrase([72,79],t+.05,.048,.075);break;
      case 'beat':phrase([77,81,84],t+.05,.047,.096);break;
      case 'prize':phrase([65,69,72,77,84],t+.08,.058,.13);air(7100,t+.281,.32,.075);break;
      case 'bad':tone('square',155,t+.05,.25,.125,102,fx,.01,1400);tone('triangle',149,t+.06,.36,.16,95);break;
      case 'miss':tone('sawtooth',240,t,.36,.14,74,fx,.012,750);air(1500,t,.2,.13);break;
      case 'rule':tone('square',392,t,.13,.10,392,fx,.005,1800);tone('square',523.25,t+.1,.21,.10,523.25,fx,.005,1800);air(4100,t,.13,.08);break;
      case 'count':tone('sine',528,t,.155,.17);air(1900,t,.06,.075);break;
      case 'go':tone('sine',1056,t,.39,.17);tone('triangle',528,t,.3,.13);break;
      case 'clock':tone('sine',920,t,.12,.08);air(2300,t,.04,.06);break;
      case 'print':for(let i=0;i<9;i++){air(1700,t+i*.049,.079,.16);tone('triangle',198,t+i*.049,.065,.105,82)}break;
      case 'win':phrase([53,57,60,65,0,64,65,69,72],t,.107,.145);phrase([41,0,48,53,0,0,48,0,53],t,.107,.16);air(6600,t+.85,.47,.09);break;
      case 'loss':phrase([58,57,56,0,53,0,46],t,.142,.118);tone('triangle',77,t+.8,.75,.14,49);break;
    }
  }
  function score(rounds){
    notes=[];nextNote=0;
    for(let r=0;r<rounds.length;r++){
      const n=rounds[r].n, interval=10000/n;
      for(let i=0;i<n;i++){
        for(let div=0;div<8;div++){
          const offset=interval*(div+(div%2?.115:0))/8;
          notes.push({at:r*10000+i*interval+offset,div,i,r,unit:interval/4000});
        }
      }
    }
    running(true);
  }
  function running(on){
    if(ctx)ramp(bed.gain,on?.68:0);
  }
  const bass=[0,0,3,0,5,8,7,3],riff=[12,19,15,17,19,22,20,19];
  function step(e,t){
    const {div:d,i,r,unit:u}=e;
    const root=43.65*Math.pow(2,([0,0,2,2,4,5][r]+bass[i%8])/12);
    const stacc=u*.81;
    if(d===0||d===4){
      tone('sine',145,t,.206,.28,40,bed);
      tone('triangle',root*(d===0?1:1.5),t,stacc,.23,root*(d===0?1:1.5),bed);
      tone('sawtooth',root*(d===0?2:3),t,stacc,.075,root*(d===0?2:3),bed,.007,580);
      air(1500,t,.054,.104,.9,bed);
    }
    if(d===2||d===6){air(1450,t,.12,.115,.55,bed);tone('triangle',190,t,.091,.107,90,bed);air(3500,t+.019,.091,.064,1,bed)}
    if(d%2===1){
      air(6500,t,d===7?.11:.057,.058,.7,bed);
      if(d===3||d===7||r>1&&d===1){
        const n=root*4*(d===7?1.5:1);
        tone('square',n,t,u*.27,.041,n,bed,.005,1600);
        tone('triangle',n*1.2,t,u*.36,.061,n*1.2,bed);
      }
    }
    if((d===6&&i%2===1)||(r>=2&&d===3)||(r>=4&&d===5)){
      const high=root*2*Math.pow(2,riff[(i+d)%8]/12);
      tone('triangle',high,t,u*.7,.062,high,bed);
    }
  }
  function pump(ms){
    while(nextNote<notes.length&&notes[nextNote].at<ms+90){
      const e=notes[nextNote++];
      if(enabled&&ctx&&e.at>ms-70)step(e,ctx.currentTime+Math.max(0,e.at-ms)/1000);
    }
  }
  return {unlock,set,play,score,running,pump};
})();
