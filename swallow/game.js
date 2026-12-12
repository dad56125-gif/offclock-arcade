'use strict';
const el=id=>document.getElementById(id),app=el('app');
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const gallery=new Gallery();
const mobile=matchMedia('(pointer:coarse)').matches;
app.classList.toggle('finger',mobile);
let w,h,dpr,game=null,board=null,tab=0,mode='home',modal='',clock=0,then=0,lastCover=-1;
const safeStore={
  read(){try{return JSON.parse(localStorage.getItem('swallow-toy-city-1'))||{}}catch{return {}}},
  write(){try{localStorage.setItem('swallow-toy-city-1',JSON.stringify(prefs))}catch{}}
};
const prefs={sound:true,map:0,best:[0,0,0],wins:[0,0,0],...safeStore.read()};
function fit(){
  w=innerWidth;h=innerHeight;
  if(!w||!h)return;
  dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3200000/(w*h)));
  stage.width=Math.round(w*dpr);stage.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  gallery.resize(w,h,dpr);
  if(board){board.resize(w,h,dpr);if(modal)board.paint(0,null)}
  else if(modal&&gallery.index!==-1)gallery.draw(clock,0)
}
function selectMap(index){
  tab=(index+MAPS.length)%MAPS.length;
  prefs.map=tab;safeStore.write();
  el('mapName').textContent=MAPS[tab].name;
  document.querySelectorAll('.dots i').forEach((dot,i)=>dot.classList.toggle('sel',i===tab));
  el('record').hidden=!prefs.best[tab];
  el('record').lastElementChild.textContent='最佳 '+roundScore(prefs.best[tab]);
  gallery.setMap(tab)
}
function loop(now){
  const dt=then?Math.max(0,(now-then)*.001):0;
  then=now;clock+=Math.min(dt,.1);
  if(!modal){
    if(mode==='game')runGame(dt);
    else if(clock-lastCover>=1/65||gallery.swap===0){
      gallery.draw(clock,Math.min(.08,clock-lastCover));lastCover=clock
    }
  }
  requestAnimationFrame(loop)
}
function loadImage(im,url){return new Promise((ok,bad)=>{im.onload=ok;im.onerror=bad;im.src=url})}
async function boot(){
  fit();addEventListener('resize',fit);
  await Promise.all([loadImage(art,'toys.webp'),...backdrops.map((im,i)=>loadImage(im,MAPS[i].bg+'.webp'))]);
  selectMap(prefs.map);
  el('loading').hidden=true;
  requestAnimationFrame(loop)
}

boot();


// The music and effects are synthesized after the first gesture. No network or audio files.
class Jukebox{
  constructor(){this.ac=null;this.next=0;this.n=0;this.last=-1}
  wake(){
    if(!prefs.sound)return;
    if(!this.ac){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      this.ac=new AC();
      this.bus=this.ac.createGain();this.bus.gain.value=.48;this.bus.connect(this.ac.destination);
    }
    if(this.ac.state==='suspended')this.ac.resume().catch(()=>{})
  }
  note(start,end,duration,level=1,delay=0,type='sine'){
    if(!this.ac||!prefs.sound)return;
    const a=this.ac,t=a.currentTime+delay,o=a.createOscillator(),amp=a.createGain();
    o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(.25*level,t+.007);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(amp).connect(this.bus);o.start(t);o.stop(t+duration+.01)
  }
  arpeggio(arr,dt=.08,vol=.81){
    arr.forEach((f,i)=>this.note(f,f*1.014,.396,vol,dt*i,'triangle'))
  }
  click(){this.wake();this.note(510,774,.11,.59)}
  pop(r,combo){
    if(!this.ac||this.last+.055>this.ac.currentTime||r<.085)return;
    this.last=this.ac.currentTime;
    const f=[293.66,329.63,392,440,494,587,659,784][Math.floor(combo/2)%8];
    this.note(300+r*65,83,.217,.94);
    this.note(f*.72,f*1.65,.163,.82,.046)
  }
  beat(){
    if(!this.ac||!prefs.sound)return;
    const now=this.ac.currentTime;
    if(this.next>now)return;
    const step=this.n++%32,fast=game.time<11;
    const base=[146.83,196,174.61,220][Math.floor(step/8)];
    if(step%4===0)this.note(base,base*.988,.222,.262,0,'triangle');
    if(step%4===2)this.note(1296,515,.068,.19,0,'triangle');
    const tune=[1,0,1.5,0,2,0,1.5,1.25,1,1,0,1.5,0,2,0,0,1,.75,1.5,0,2,0,1.5,1.25,1,0,1.5,1.25,1,0,.75,0];
    if(tune[step])this.note(base*2*tune[step],base*2*tune[step],.22,.149,0,'triangle');
    this.next=now+(fast?.111:.146)
  }
  toggle(){
    prefs.sound=!prefs.sound;safeStore.write();
    if(prefs.sound)this.wake();
    if(this.ac)this.bus.gain.setTargetAtTime(prefs.sound?.48:0,this.ac.currentTime,.025);
    this.click();syncSound()
  }
}
const jukebox=new Jukebox();
function syncSound(){
  el('sound').innerHTML=icon(prefs.sound?'audio':'muted');
  el('sound').classList.toggle('off',!prefs.sound);
  el('sound').setAttribute('aria-label',prefs.sound?'关闭声音':'开启声音');
  const b=el('pauseSound');if(b){b.innerHTML=el('sound').innerHTML;b.setAttribute('aria-label',el('sound').getAttribute('aria-label'))}
}
syncSound();
el('sound').onclick=()=>jukebox.toggle();
const held=new Set();
let input=null,toastLeft=0,priority=0,lastTick=60,warned=false,clockPhase=0;
function clearControls(){input=null;held.clear()}
function hideModal(){
  modal='';el('shade').hidden=true;el('details').replaceChildren();el('actions').replaceChildren();
  then=performance.now()
}
function home(){
  clearControls();hideModal();game=null;board=null;mode='home';app.dataset.mode=mode;
  el('home').hidden=el('tools').hidden=false;el('hud').hidden=true;el('toast').hidden=true;
  selectMap(tab);
}
function start(){
  if(!art.complete||!el('loading').hidden)return;
  clearControls();hideModal();
  jukebox.wake();jukebox.arpeggio([392,523,659,784],.056,.68);jukebox.n=0;
  game=new Feast(tab,events);board=new Board(game);
  board.resize(w,h,dpr);
  mode='game';app.dataset.mode='game';
  priority=toastLeft=clockPhase=0;warned=false;lastTick=60;
  el('home').hidden=el('tools').hidden=true;el('hud').hidden=false;el('ready').hidden=false;el('toast').hidden=true;
  hud();board.paint(0);then=performance.now();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function say(a,b,life=1.24,p=1){
  if(priority>p&&toastLeft>0)return;
  toastLeft=life;priority=p;
  const toast=el('toast');
  toast.hidden=false;toast.classList.remove('pop');
  toast.innerHTML='<b>'+a+'</b>'+b;void toast.offsetWidth;toast.classList.add('pop')
}
function events(type,item){
  const g=game;
  switch(type){
    case 'go':
      el('ready').hidden=true;
      break;
    case 'gulp':
      board.gulp(item.o,item.ratio,item.value);
      jukebox.pop(item.ratio,g.combo);
      if([10,30,60,100,150,200].includes(g.combo)){
        say(g.combo+' 连吃','胃口大开！',1.02,1);
        jukebox.arpeggio([587,784,989],.054,.56)
      }
      break;
    case 'level':
      board.burst(item[2]);
      say('LV.'+(g.level+1),item[2],1.31,2);
      jukebox.arpeggio([440,659.25,880],.078,.77);
      break;
    case 'boost':
      say('加速带','加速冲！吸力增强',1.13,1);
      jukebox.note(246,976,.343,.44,0,'triangle');board.sprinkle(15,1.2);break;
    case 'crown':
      board.burst(item.mark,true);
      say('皇冠 '+g.eaten+'/3',item.mark+'，拿下！',1.46,4);
      jukebox.arpeggio([523,659,784,1047],.067,1.01);break;
    case 'clear':
      clearControls();el('hud').hidden=true;clockPhase=0;
      jukebox.note(63,294,1.03,1.37);
      if(navigator.vibrate&&mobile&&window===window.top)navigator.vibrate([22,26,39]);break;
    case 'end':
      clearControls();endCard(item);break
  }
}
function updateText(element,t){if(element.textContent!==t)element.textContent=t}
function hud(){
  const g=game;
  updateText(el('level'),'LV.'+(g.level+1));
  updateText(el('diam'),formatSize(g.size));
  const next=LEVELS[g.level+1]?.[0]||Math.max(29,g.city.marks.at(-1).size);
  el('meter').style.transform='scaleX('+(Math.max(.055,clamp((g.size-LEVELS[g.level][0])/(next-LEVELS[g.level][0]))))+')';
  updateText(el('taken'),g.eaten+'/3');
  const n=Math.ceil(g.time);
  updateText(el('clock').lastElementChild,String(n));
  el('clock').classList.toggle('urgent',n<=10);
  if(n<lastTick&&n<=10&&n>0){
    jukebox.note(860,740,.156,n<=3?.94:.52);if(n<=3)jukebox.note(1012,859,.132,.54,.148);
  }
  lastTick=n;
  updateText(el('score').lastElementChild,roundScore(g.score));
  el('combo').hidden=g.combo<3;
  if(g.combo>=3){
    updateText(el('combo').firstElementChild,'×'+g.combo);
    el('combo').querySelector('i').style.transform='scaleX('+clamp(g.comboTime/2.04)+')'
  }
}
function getDirection(){
  let x=(held.has('ArrowRight')||held.has('KeyD')?1:0)-(held.has('ArrowLeft')||held.has('KeyA')?1:0);
  let y=(held.has('ArrowDown')||held.has('KeyS')?1:0)-(held.has('ArrowUp')||held.has('KeyW')?1:0);
  if(!x&&!y&&input){
    if(input.finger){x=input.ux;y=input.uy}
    else{
      x=input.x-board.hx;y=input.y-board.hy;
      const len=Math.hypot(x,y),k=Math.min(1/Math.max(23,board.hr*.696),1/Math.max(len,.01));
      if(len<4){x=0;y=0}else{x*=k;y*=k}
    }
  }
  return [x,y/PITCH]
}
function runGame(dt){
  if(!game)return;
  const [x,y]=getDirection();
  let left=dt;
  while(left>0&&!modal){
    const step=Math.min(left,1/60);game.step(step,x,y);left-=step
  }
  if(game.state==='play'){
    jukebox.beat();
    if(game.stale>2.38&&!warned&&game.hint){
      const goal=game.hint.mark;
      say(goal?'追皇冠':'跟着绿箭头',goal?'吞掉'+goal:'先吃比洞口小的',1.79,1);warned=true;
    }else if(game.stale<1)warned=false;
    if(toastLeft>0){toastLeft-=dt;if(toastLeft<=0)el('toast').hidden=true}
  }else if(game.state==='finale'){
    if(game.wait>1&&clockPhase===0){clockPhase++;jukebox.note(103,879,1.824,.731);jukebox.arpeggio([220,330,440,659,880],.181,.94)}
    if(game.wait>2.707&&clockPhase===1){clockPhase++;jukebox.note(392,73,.412,1.42);jukebox.note(240,123,.316,.941,.21);jukebox.arpeggio([659,784,1047,1318],.066)}
  }
  if(!el('hud').hidden)hud();
  board.paint(Math.min(.09,dt),input)
}
const picture=n=>'<canvas width="168" height="168" data-toy="'+n+'" aria-hidden="true"></canvas>';
function showCard(kind,title,content,buttons,canClose=true,volume=false){
  clearControls();modal=kind;
  el('heading').textContent=title;
  el('details').innerHTML=(volume?'<button id="pauseSound" aria-label="声音" class="soundBtn"></button>':'')+content;
  el('actions').innerHTML=buttons;
  el('close').hidden=!canClose;
  el('shade').hidden=false;
  for(const c of el('details').querySelectorAll('canvas'))sprite(c.getContext('2d'),c.dataset.toy,84,84,154,true);
  if(volume){syncSound();el('pauseSound').onclick=()=>jukebox.toggle()}
}
const action=(key,title,kind='primary',sign='')=>'<button class="'+kind+'" data-act="'+key+'">'+(sign?icon(sign):'')+title+'</button>';
const pair=(a,b)=>'<div class="rowButtons">'+a+b+'</div>';
const hintList=arr=>arr.map((info,i)=>'<div class="tip"><i>'+(i+1)+'</i><span>'+info+'</span></div>').join('');
function help(){
  showCard('help','怎么玩',
    '<div class="explain">'+['coin','chair','taxi',MAPS[tab].landmarks[0][0]].map(picture).join('<svg class="flip"><use href="#i-back"/></svg>')+'</div>'+
    hintList([mobile?'按住任意位置拖动，松手就停。':'按住鼠标左键指路，或用方向键、WASD 移动。',
      '先吞比洞口小的东西。跟着绿箭头走，连续吞吃能加速成长。','踩紫色加速带，跑得更快，吸力更强。','60 秒内吞掉 3 座皇冠地标，整座城就归你了！']),
    action('start','开吃！','primary','play'))
}
function maps(){
  showCard('maps','挑座城开吃','<div class="maps">'+MAPS.map((m,i)=>
    '<button class="'+(i===tab?'current':'')+'" data-map="'+i+'">'+picture(m.landmarks[i][0])+'<div><b>'+m.name+'</b><small>'+(prefs.best[i]?'最佳 '+roundScore(prefs.best[i])+' 分':m.landmarks.map(l=>l[1].replace(/^(彩虹|摸鱼|欢乐|不夜|冲天|棉花糖|汽水)/,'').replace('甜圈大厦','甜圈店')).join(' · '))+'</small></div><span>'+(prefs.wins[i]?'已通关':m.tag)+'</span></button>').join('')+'</div>',action('start','开始吞噬','primary','play'))
}
function marksCard(){
  return '<div class="crowns">'+game.city.marks.map(o=>'<span class="'+(o.gone?'':'miss')+'">'+picture(o.name)+icon('crown')+'</span>').join('')+'</div>'
}
function pause(){
  if(modal||mode!=='game'||game.state==='finale')return;
  showCard('pause','暂停进食','<div class="pauseinfo">'+icon('pin')+MAPS[tab].name+'　'+Math.ceil(game.time)+' 秒</div>'+marksCard()+
    '<p class="note">已吞 '+game.eaten+' / 3 座皇冠地标<br>连吃长得快，紫色箭头能加速。</p>',
    action('resume','接着吃','primary','play')+pair(action('home','回首页','soft','home'),action('start','重新来','secondary','again')),true,true)
}
function endCard(won){
  const g=game,best=g.score>prefs.best[tab];
  if(best)prefs.best[tab]=g.score;
  if(won)prefs.wins[tab]++;
  safeStore.write();el('hud').hidden=true;
  const title=won?'全城打包！':g.eaten===2?'就差一座！':g.eaten?'还差两座！':'时间到！';
  const rest=g.city.marks.filter(o=>!o.gone).sort((a,b)=>a.size-b.size)[0];
  const tip=won?'用时 '+(60-g.time).toFixed(1)+' 秒，连地皮都没剩。':g.eaten===2?rest.mark+'逃过一劫，再追一次！':g.size<1.05?'别急着吃大件，转个弯，先清空零食摊。':g.size<rest.size?'再长到 '+formatSize(rest.size)+'，就能吃'+rest.mark+'！':'跟着皇冠走，下一口就是'+rest.mark+'！';
  const line='<div class="statline"><div><b>'+g.count+'</b>吞掉物件</div><div><b>'+g.bestCombo+'</b>最高连吃</div><div><b>'+g.eaten+'/3</b>皇冠地标</div></div>';
  showCard(won?'won':'lost',title,marksCard()+'<div class="points">'+roundScore(g.score)+'<small>分</small></div>'+
    '<div class="note">'+(best?'刷新纪录！ ':MAPS[tab].name+' · ')+'最佳 '+roundScore(prefs.best[tab])+' 分</div>'+line+'<p class="note">'+tip+'</p>',
    (won?action('next','下一座城','primary','play'):action('start','再吃一次','primary','again'))+
    pair(action('home','回首页','soft','home'),won?action('start','再来一局','secondary','again'):action('maps','换张地图','secondary','pin')),false);
  if(won)jukebox.arpeggio([523,659,784,1047,784,1047],.135,.97);
  else jukebox.arpeggio([392,330,294,220],.14,.73)
}
function closeDialog(){
  if(modal==='won'||modal==='lost')home();
  else hideModal()
}
el('details').addEventListener('click',e=>{
  const b=e.target.closest('[data-map]');if(!b)return;
  jukebox.click();selectMap(+b.dataset.map);hideModal()
});
el('actions').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  jukebox.click();
  switch(b.dataset.act){
    case 'start':start();break;
    case 'home':home();break;
    case 'next':selectMap(tab+1);start();break;
    case 'maps':home();maps();break;
    case 'resume':hideModal();break;
  }
});
el('start').onclick=start;
el('help').onclick=()=>{jukebox.click();help()};
el('map').onclick=()=>{jukebox.click();maps()};
el('pause').onclick=()=>{jukebox.click();pause()};
el('close').onclick=()=>{jukebox.click();closeDialog()};
el('prev').onclick=()=>{jukebox.click();selectMap(tab-1)};
el('next').onclick=()=>{jukebox.click();selectMap(tab+1)};
const steering=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'];
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!el('loading').hidden)return;
  const k=e.code,enter=k==='Space'||k==='Enter'||k==='NumpadEnter',move=steering.includes(k);
  if(enter&&document.activeElement?.tagName==='BUTTON'&&!document.activeElement.closest('[hidden]'))return;
  if(!enter&&!move&&!['Escape','KeyP','KeyM','KeyR'].includes(k))return;
  e.preventDefault();
  if(k==='KeyM'&&!e.repeat){jukebox.toggle();return}
  if(modal){
    if(e.repeat)return;
    if(k==='Escape'||(k==='KeyP'&&modal==='pause'))closeDialog();
    else if(enter||k==='KeyR')el('actions').querySelector('.primary')?.click();
    return
  }
  if(mode==='home'){
    if(enter&&!e.repeat)start();
    if(k==='ArrowLeft'||k==='ArrowRight'){jukebox.click();selectMap(tab+(k==='ArrowLeft'?-1:1))}
  }else if(k==='Escape'||k==='KeyP'){if(!e.repeat)pause()}
  else if(move){held.add(k);jukebox.wake()}
});
window.addEventListener('keyup',e=>held.delete(e.code));
stage.addEventListener('pointerdown',e=>{
  if(mode!=='game'||input||modal||game.state==='finale'||e.button!==0)return;
  e.preventDefault();stage.setPointerCapture(e.pointerId);
  input={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,ux:0,uy:0,finger:e.pointerType!=='mouse',span:clamp(Math.min(w,h)*.118,35,61)};
  jukebox.wake()
});
stage.addEventListener('pointermove',e=>{
  if(!input||input.id!==e.pointerId)return;
  input.x=e.clientX;input.y=e.clientY;
  if(input.finger){
    const dx=input.x-input.sx,dy=input.y-input.sy,dist=Math.hypot(dx,dy);
    const v=clamp((dist-3)/(input.span*.79));
    input.ux=dist?dx/dist*v:0;input.uy=dist?dy/dist*v:0;
    if(dist>input.span*1.17){
      input.sx=input.x-dx/dist*input.span*1.17;input.sy=input.y-dy/dist*input.span*1.17;
    }
  }
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,e=>{if(e.pointerId===input?.id)input=null});
stage.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearControls();pause()}then=performance.now()});
window.addEventListener('blur',()=>{clearControls();pause()});

