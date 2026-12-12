/* 桌边拟音、压力节拍和片尾动机。所有声音都由浏览器本地合成。 */
const Soundstage = (() => {
  let ctx, bus, noise, compress, next = 0, beat = 0, silent = false, active = true;
  let mode = 'office', pressure = 0, rate = 1, lastClick = 0, timer;
  const freq = n => 440 * 2 ** ((n - 69) / 12);
  const gain = (time, strength, decay, attack = .006) => {
    const node = ctx.createGain();
    node.gain.setValueAtTime(.0001, time);
    node.gain.linearRampToValueAtTime(strength, time + attack);
    node.gain.exponentialRampToValueAtTime(.0001, time + decay + attack);
    node.connect(bus);
    return node;
  };
  function tone(hz, end, delay, len, vol, type = 'sine', attack = .006) {
    const time = ctx.currentTime + delay;
    const voice = ctx.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(hz, time);
    if (end !== hz) voice.frequency.exponentialRampToValueAtTime(end, time + len);
    voice.connect(gain(time,vol,len,attack));
    voice.start(time); voice.stop(time + len + attack + .01);
  }
  function hiss(delay, len, center, q, vol, type = 'bandpass', attack = .004) {
    const time = ctx.currentTime + delay;
    const sound = ctx.createBufferSource();
    sound.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = center;
    filter.Q.value = q;
    sound.connect(filter);
    filter.connect(gain(time,vol,len,attack));
    sound.start(time, Math.random() * .32);
    sound.stop(time + len + attack);
  }
  function piano(key, delay, len, vol) {
    const n = freq(key);
    tone(n, n, delay, len, vol, 'sine', .008);
    tone(n*2.002,n*2,delay,len*.54,vol*.32,'sine',.007);
    tone(n*4.013,n*4,delay,len*.16,vol*.1,'sine');
  }
  function mallet(key, delay, vol = .063) {
    piano(key,delay,.72,vol); piano(key+12,delay + .002,.26,vol*.27);
    tone(freq(key)*3.94,freq(key)*3.94,delay,.17,vol*.12);
  }
  function knock(time, pitch, vol) {
    tone(pitch, pitch*.34,time,.19,vol,'sine',.002);
    hiss(time,.095,630,.45,vol*.86);
    hiss(time,.048,3650,.7,vol*.44);
  }
  function modeTrack() {
    if (!ctx || silent || !active || ctx.state !== 'running' || mode !== 'office') return;
    let now = ctx.currentTime;
    if (next < now - .1) next = now + .02;
    const dt = .283 / rate;
    while (next < now+.14) {
      const off = Math.max(0,next-now);
      const index = beat % 16, bar = Math.floor(beat/16) % 8;
      const root = [38,38,34,33,38,41,40,33][bar];
      // 低音与指针同拍，空拍留下纸张、按键的声音。
      if (index === 0 || index === 10 || (index === 6 && bar%2 === 1)) {
        const n = root + (index === 10 ? 7 : index === 6 ? 12 : 0);
        piano(n,off,.87,.054);
        tone(freq(n)*2,freq(n)*1.997,off,.45,.009,'triangle',.015);
      }
      if (index % 4 === 0) {
        hiss(off,.035,index % 8 === 0 ? 1620 : 2530,1.4,.030);
        tone(780,430,off,.032,.016);
      } else if (index % 4 === 2) hiss(off,.086,6400,1,.011);
      if (index === 12 && bar%2 === 0) {
        [12,15,21].forEach((step,i) => piano(root+step,off+.014*i,.81,.017));
      }
      const notes = {2:69,7:72,10:71,22:65,39:69,42:67,45:65,56:64,61:61};
      if (notes[beat%64]) mallet(notes[beat%64],off,.017);
      if (pressure > 1 && index % 4 === 0) {
        tone(115,42,off,.14,.02 + pressure*.007);
        tone(96,45,off+.13,.11,.017 + pressure*.005);
      }
      beat++; next += dt;
    }
  }
  function init() {
    if (silent || !active) return;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    bus = ctx.createGain();bus.gain.value=.61;
    compress = ctx.createDynamicsCompressor();
    compress.threshold.value = -15;
    compress.ratio.value = 4;
    compress.attack.value = .005;
    compress.release.value = .15;
    bus.connect(compress);compress.connect(ctx.destination);
    noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const out = noise.getChannelData(0);
    for (let i = 0; i < out.length; i++) out[i] = Math.random()*2-1;
    next = ctx.currentTime + .1;
    timer = setInterval(modeTrack,72);
    ctx.resume();
  }
  function enabled(on) {
    silent=!on;
    if (ctx) bus.gain.setTargetAtTime(silent?0:.61,ctx.currentTime,.018);
    if (!silent) init();
  }
  function freeze(on) {
    active = !on;
    if (ctx) {
      if (on) ctx.suspend();
      else if (!silent) {ctx.resume();next=ctx.currentTime+.08;}
    }
  }
  function cue(name) {
    if (!ctx || silent || !active) return;
    switch (name) {
      case 'tick':
        if (ctx.currentTime < lastClick + .048) break;
        lastClick = ctx.currentTime;
        hiss(0,.04,1970,.85,.068);
        tone(475,235,0,.045,.023,'triangle');
        break;
      case 'type':
        knock(0,460,.083);hiss(.036,.054,3190,1.8,.057);break;
      case 'cold':
        tone(189,123,0,.17,.055,'triangle');break;
      case 'red':
        tone(370,205,0,.22,.058,'triangle');
        tone(390,240,.055,.17,.032,'triangle');break;
      case 'yes':
        mallet(74,0,.057);mallet(81,.073,.057);break;
      case 'click':
        knock(0,290,.14);hiss(.046,.058,2470,1.2,.08);break;
      case 'page':
        hiss(0,.3,1280,.38,.13,'bandpass',.026);
        hiss(.054,.16,3080,.7,.075,'bandpass',.022);
        knock(.13,153,.11);break;
      case 'stamp':
        hiss(0,.11,3100,1,.055);knock(.068,178,.48);
        knock(.125,344,.14);mallet(65,.17);mallet(69,.29);mallet(74,.37,.09);break;
      case 'fail':
        knock(0,190,.36);tone(158,115,.06,.58,.08,'sawtooth');
        tone(149,113,.06,.65,.051,'square');
        [55,54,53,49].forEach((k,i)=>piano(k,.56+i*.17,i===3?1.6:.6,.087));break;
      case 'flip':
        // 闩锁落下，桌板升起，纸张散开，最后是压了七年的下班铃。
        knock(0,201,.55);hiss(.05,.12,780,.52,.42);
        tone(100,280,.05,.17,.14,'triangle');
        hiss(.09,.28,480,.7,.72,'bandpass',.15);
        knock(.235,126,.62);tone(144,33,.24,.82,.57);
        hiss(.24,.77,165,.24,.65,'lowpass');
        hiss(.28,.81,2200,.7,.32);
        knock(.52,167,.28);knock(.82,104,.36);
        for(let i=0;i<15;i++)hiss(.38+i*.077,.21,950+Math.random()*4000,.87,.105);
        [79,83,86,91].forEach((k,i)=>mallet(k,.81+i*.06,.12));
        [0,.135,.27,.405,.54].forEach(t=>{
          tone(998,995,1.24+t,.82,.066);tone(1553,1552,1.24+t,.62,.038);
          hiss(1.24+t,.07,3070,1.3,.1);
        });
        [50,57,62,66,69,74].forEach((k,i)=>piano(k,1.88+i*.069,1.62,.118));
        break;
      case 'contract':
        hiss(0,.31,1190,.48,.16);
        [50,57,62,65,69,73].forEach((k,i)=>piano(k,.15+i*.11,1.27,.076));
        break;
      case 'free':
        [50,57,62,66,69,74].forEach((k,i)=>piano(k,i*.093,1.49,.095));break;
    }
  }
  function setTrack(where, level = 0) {
    mode = where;pressure = level;rate = 1 + level*.047;
    if (ctx) next = ctx.currentTime+.05;
    if (level === 0) beat=0;
  }
  return {init, enabled, freeze, cue, setTrack};
})();
