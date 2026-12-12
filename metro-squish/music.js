'use strict';
const MetroAudio = (() => {
  let ctx,bus,noise,enabled=true,nextBeat=0,beat=0;
  const rand=()=>Math.random();
  let speaking=null,serial=0;
  const announcements=new Map();
  function unlock() {
    if(!enabled)return;
    if(!ctx) {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ctx=new Audio();bus=ctx.createGain();bus.gain.value=.47;bus.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*1.1,ctx.sampleRate);
      const arr=noise.getChannelData(0);
      for(let i=0;i<arr.length;i++)arr[i]=rand()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume();
  }
  function note(freq,end,delay,duration,volume,wave='sine',attack=.006) {
    const at=ctx.currentTime+delay;
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;
    o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(end,at+duration*.85);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(g);g.connect(bus);o.start(at);o.stop(at+duration+.02);
  }
  function shh(hz,delay,len,volume,attack=.02) {
    const t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;
    f.type='bandpass';f.frequency.value=hz;f.Q.value=.7;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+len);
  }
  function bell(f,d,v=.22,len=.62) {
    note(f,f,d,len,v,'sine',.009);note(f*2.01,f*2,d,.22,v*.22);
  }
  function play(id,amt=1) {
    if(!enabled||!ctx)return;
    switch(id) {
      case 'grab':{
        const p=225+rand()*68;note(p,p*2,.01,.143,.34);note(p*2,p*3,.04,.109,.095);break;
      }
      case 'turn':note(370,920,0,.127,.25,'triangle');note(635,950,.055,.116,.16);break;
      case 'squeeze':{
        const f=340+240*amt;
        note(f*.77,f,0,.13,.085,'triangle');
        note(f*1.04,f*.87,.079,.125,.062);break;
      }
      case 'quack':{
        note(385,276,0,.13,.14,'triangle');
        note(774,550,0,.135,.075,'triangle');
        note(415,325,.14,.115,.11,'triangle');break;
      }
      case 'land':note(164,56,0,.185,.42*amt);shh(420,0,.13,.15*amt);break;
      case 'boing':{
        const f=205+47*rand();note(f*.73,f*1.7,0,.12,.22);note(f*1.68,f,.07,.22,.23);break;
      }
      case 'lock':shh(490,0,.23,.38,.01);note(132,54,0,.25,.42);note(87,44,.055,.14,.53);break;
      case 'close':bell(932,0,.15,.26);bell(740,.16,.16,.3);shh(2300,.2,.79,.145,.24);shh(610,.28,.63,.15,.21);break;
      case 'jam':note(196,131,0,.29,.25,'triangle');note(146,84,.17,.33,.26,'triangle');shh(260,.06,.28,.21);break;
      case 'pop':bell(800+rand()*90,0,.13,.23);note(510,640,0,.105,.18);break;
      case 'start':bell(659,0);bell(880,.15);shh(120,.16,.8,.09,.04);break;
      case 'win':case 'end':{
        const tune=id==='end'?[392,523,659,784,988,1046,1319]:[523,659,784,1046];
        tune.forEach((f,i)=>bell(f,i*.115,.26,.72));
        note(261,261,0,.6,.13,'triangle');note(392,392,.23,.73,.14,'triangle');break;
      }
    }
  }
  function cancel() {
    serial++;
    if(speaking){speaking.stop();speaking=null}
  }
  async function announce(id,finished) {
    cancel();
    if(!ctx||!enabled)return;
    const ticket=serial;
    if(!announcements.has(id)) {
      const data=Uint8Array.from(atob(PA[id]),c=>c.charCodeAt(0));
      const audio=await ctx.decodeAudioData(data.buffer);
      if(ticket!==serial)return;
      announcements.set(id,audio);
    }
    speaking=ctx.createBufferSource();
    speaking.buffer=announcements.get(id);
    const level=ctx.createGain();
    level.gain.value=.93;
    speaking.connect(level);level.connect(bus);
    speaking.onended=()=>{if(serial===ticket){speaking=null;finished?.()}};
    speaking.start();
  }
  function ambient() {
    if(!enabled||!ctx||ctx.state!=='running'||ctx.currentTime<nextBeat||speaking)return;
    const seq=[196,0,294,0,392,0,294,0,220,0,330,0,440,392,330,0,174.6,0,261.6,0,349,0,440,0,196,0,294,0,392,294,0,0];
    const i=beat++%seq.length,pitch=seq[i];
    if(pitch)note(pitch,pitch*.995,0,.41,i%4===0?.039:.027,'sine',.018);
    if(i%4===0)note(98+i%3*12,54,0,.24,.046);
    if(i%4===2)shh(2800,0,.15,.014);
    if(i===14||i===30)bell(784,0,.015,.52);
    nextBeat=ctx.currentTime+.293;
  }
  function set(v) {
    enabled=v;
    if(!v)cancel();
    if(bus)bus.gain.setTargetAtTime(v?.47:0,ctx.currentTime,.012);
  }
  function quiet(on){if(ctx&&enabled){if(on)ctx.suspend();else ctx.resume()}}
  return {unlock,play,set,ambient,quiet,cancel,announce,get speaking(){return !!speaking}};
})();
