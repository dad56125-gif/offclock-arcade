(() => {
'use strict';
const $=id=>document.getElementById(id), one=s=>document.querySelector(s);
const S=FactorySound, P=Personnel, cabinet=$('cabinet');
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const signed=n=>(n>0?'+':'')+n;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORAGE='wolf-shredder.1', memory={sound:true,trained:false,best:null,found:[],last:null};
try{Object.assign(memory,JSON.parse(localStorage.getItem(STORAGE)||'{}'))}catch{}
let saved=true;
function save(){
  try{localStorage.setItem(STORAGE,JSON.stringify(memory))}
  catch{if(saved)notice('浏览器未开放存储，本次存档只在当前页面保留。');saved=false}
}
let state='home',dialog='',scene='home',rounds=[],cards=[],idx=0,log=[],combo=0,score=0,decided=false;
let clockOrigin=0,gameMs=0,freezeMs=0,goAt=0,count=0,freezeState='',pausedAt=0,roundId=-1,lastSec=-1;
let recap=null,progress=0,trainStep=0,trainUntil=0,trainReturn='',width=1440,height=810,compact=false,off=0;
let lastFrame=performance.now(),lastAction=-1,inkEnd=0,noticeTimer=0,newsFlash=0;
const dr=$('drift').getContext('2d'),fx=$('fx').getContext('2d');
let scraps=[],confetti=[],drifters=[],slips=[];
const random=(a,b)=>a+Math.random()*(b-a);
function fit(){
  const w=window.innerWidth,h=window.innerHeight;
  compact=w/h<1.10;
  width=compact?720:1440;
  height=Math.round(Math.min(compact?1660:981,Math.max(compact?1060:810,width*h/w)));
  off=height-(compact?1060:810);
  cabinet.classList.toggle('compact',compact);
  const scale=Math.min(w/width,h/height);
  cabinet.style.cssText='width:'+width+'px;height:'+height+'px;--width:'+width+'px;--height:'+height+'px;--extra:'+off+'px;transform:translate('+((w-width*scale)/2)+'px,'+((h-height*scale)/2)+'px) scale('+scale+')';
  for(const c of [$('drift'),$('fx')]){c.width=width;c.height=height}
  drifters=Array.from({length:compact?19:33},()=>newSlip(true));
  scraps=[];confetti=[];slips=[];
  fitOrder();
}
function fitOrder(){
  if(scene!=='floor')return;
  const t=$('directive');
  t.style.fontSize='';
  if(t.scrollWidth>t.clientWidth)t.style.fontSize=Math.floor((compact?30:35)*t.clientWidth/t.scrollWidth)+'px';
}
function show(name){
  scene=name;document.body.dataset.scene=name;
  for(const id of ['home','floor','result'])$(id).hidden=id!==name;
  $('full').hidden=name==='floor'||!document.fullscreenEnabled;
  $('pause').hidden=name!=='floor';
  $('notice').hidden=true;
  if(name!=='floor')S.running(false);
  closeDialog();
}
function highlight(el,cls){
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
}
function notice(text){
  $('notice').textContent=text;$('notice').hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2400);
}
function soundIcon(){
  $('audio').innerHTML=icon(memory.sound?'sound':'mute');
  $('audio').setAttribute('aria-label',memory.sound?'关闭声音':'开启声音');
  $('audio').setAttribute('aria-pressed',String(memory.sound));
  $('audio').title=(memory.sound?'关闭声音':'开启声音')+'  M';
}
function soundToggle(){
  memory.sound=!memory.sound;S.set(memory.sound);soundIcon();save();S.play('click');
}
function enterHome(){
  state='home';show('home');$('found').textContent=memory.found.length+'/4';
  $('floor').classList.remove('suspended');
  $('best').hidden=memory.best===null;
  $('best').innerHTML=icon('cup')+'最高绩效 <b>'+memory.best+'</b> 分';
  $('result').replaceChildren();
}
function newSlip(init){
  const big=Math.random()<.38;
  const a=big?random(.42,1.02):random(.06,1);
  return {big,x:width*a,y:init?random(-60,height):-50,
    size:big?random(13,34):random(.9,2.4),angle:random(0,6.28),va:random(-1.55,1.55),
    speed:big?random(26,68):random(5,23),alpha:big?random(.38,.87):random(.16,.6),phase:random(0,10)};
}
function drift(dt,t){
  dr.clearRect(0,0,width,height);
  for(let i=0;i<drifters.length;i++){
    const p=drifters[i];
    p.y+=p.speed*dt;
    p.angle+=p.va*dt;
    if(p.y>height+55)drifters[i]=newSlip(false);
    const x=p.x+Math.sin(p.phase+t*.001)*p.size*.85;
    dr.globalAlpha=p.alpha;
    if(!p.big){dr.fillStyle='#ffda85';dr.fillRect(x,p.y,p.size,p.size);continue}
    dr.save();dr.translate(x,p.y);dr.rotate(p.angle);
    const w=p.size,h=w*(.13+.19*Math.abs(Math.sin(p.angle*1.6)));
    dr.fillStyle='#ffedc5';dr.beginPath();dr.moveTo(0,0);dr.quadraticCurveTo(w*.57,-h,w,h*.12);
    dr.lineTo(w*.88,h*1.2);dr.quadraticCurveTo(w*.54,.8,w*.09,h);dr.closePath();dr.fill();dr.restore();
  }
  dr.globalAlpha=1;
}
function face(person,size=''){
  const id=person.id%20, x=(id%5*101.6+.8)/4.08, y=(Math.floor(id/5)*101.6+.8)/3.064;
  return '<i class="face '+(person.id<20?'a':'b')+'" aria-hidden="true" style="--x:'+x+'%;--y:'+y+'%;'+(size?'--p:'+size+'px':'')+'"></i>';
}
function specs(p){
  return [['school','第一学历',p.school],['star','星座',p.star],['age','年龄',p.age+'岁'],['years','工作经验',p.years+'年'],['pay','期望月薪',p.pay+'元']];
}
function page(card,next=false){
  const p=card.person;
  const fields=specs(p).map(([k,label,v])=>'<div class="field '+(card.rule.keys.includes(k)&&!next?'focus ':'')+(k==='age'||k==='years'?'num':'')+'" data-key="'+k+'"><small>'+label+'</small><b class="'+(v.length>=5?'wide':'')+'">'+v+'</b></div>').join('');
  return '<article class="paper'+(next?'':' incoming')+'" data-no="'+card.index+'">'+
    '<div class="id-top">'+face(p)+'<div class="identity"><header><small>HR &nbsp; / &nbsp; NO. '+String(card.index+1).padStart(3,'0')+'</small><i class="barcode"></i></header>'+
    '<div class="who"><b>'+p.name+'</b>'+(p.talent?'<i class="talent" title="高潜人才">★</i>':'')+'<span>'+p.role+'</span></div>'+
    '<p>'+p.bio+'</p></div></div><div class="fields">'+fields+'</div></article>';
}
function printCard(card){
  for(const old of $('current').querySelectorAll('.paper')){
    if(old.classList.contains('live')||Number(old.dataset.no)<card.index-1||performance.now()-lastAction>470)old.remove();
  }
  $('current').insertAdjacentHTML('beforeend',page(card));
  const curr=$('current').lastElementChild;
  curr.classList.add('live');
  const next=cards[idx+1];
  $('queue').classList.toggle('done',!next);
  $('queue').style.translate='';
  $('next').innerHTML=next?page(next,true):'';
  $('nextLabel').textContent=next?'下一份':'最后一份';
  $('output').replaceChildren();
  $('accept').removeAttribute('aria-disabled');$('reject').removeAttribute('aria-disabled');
  decided=false;progress=0;
}
function setOrder(card,practice=false){
  const r=card.rule;
  $('directive').innerHTML=r.headline;
  $('orderLabel').textContent=practice?'岗前实操':'上级指令';
  $('sectionNum').textContent=practice?pad(trainStep+1)+' / 02':pad(card.round+1)+' / 06';
  $('saying').textContent=practice?'练习不限时':r.voice;
  $('switchLabel').textContent=practice?'不限时':card.round===5?'秒后下班':'秒后变更';
  $('wheel').classList.remove('warn');
  $('counter').textContent=practice?'∞':'10';
  $('wheel').style.setProperty('--pct','100%');$('changeBar').style.transform='';
  highlight($('order'),'new');highlight(one('.call'),'on');fitOrder();
  roundId=card.round;
}
function resetFloor(){
  show('floor');
  $('floor').classList.remove('suspended');
  $('current').replaceChildren();
  $('receipt').className='receipt';$('receipt').style.visibility='';$('receipt').replaceChildren();
  $('output').replaceChildren();$('score').textContent='0';$('combo').textContent='×0';
  $('countIn').hidden=true;$('training').hidden=true;$('skip').hidden=true;$('queue').hidden=false;
  $('time').textContent='60';one('.shift-stat').classList.remove('rush');
  one('.hits').classList.remove('hot');
  $('mouth').classList.remove('rattle');
  for(const k of ['reject','accept'])$(k).classList.remove('lit','dim','pressed');
  scraps=[];confetti=[];slips=[];fx.clearRect(0,0,width,height);
  idx=0;log=[];score=0;combo=0;roundId=-1;lastSec=-1;lastAction=-1;inkEnd=0;decided=false;
  updateMeter(0);
}
function teach(from='home'){
  trainReturn=from;state='training';resetFloor();cards=P.practice();
  S.running(false);trainStep=0;trainUntil=0;
  $('training').hidden=false;$('skip').hidden=false;$('queue').hidden=true;
  $('time').textContent='∞';$('rhythm').textContent='先试两份 · 不计入正式绩效';
  $('receipt').innerHTML='<div class="caption">带教主管</div><div class="text">先看上级指令</div><div class="line">再看简历里标黄的字段。</div>';
  demo();
}
function demo(){
  idx=trainStep;
  setOrder(cards[idx],true);
  printCard(cards[idx]);
  $('training').innerHTML=trainStep===0?
    '<b>01　试试粉碎</b><p>白小满是普通本科，不符合 985 要求。按 <strong>A</strong> 或点左下方<strong>「粉碎」</strong>。</p>':
    '<b>02　试试放行</b><p>胡知夏的第一学历是 985。按 <strong>D</strong> 或点右下方<strong>「放行」</strong>。</p>';
  for(const k of ['reject','accept']){
    const target=k===(trainStep===0?'reject':'accept');
    $(k).classList.toggle('lit',target);$(k).classList.toggle('dim',!target);
  }
  S.play('paper');trainUntil=0;
}
function startGame(){
  memory.trained=true;save();
  state='count';resetFloor();({rounds,cards}=P.deck());
  S.score(rounds);S.running(false);
  $('rhythm').textContent='指针进入金区 · 踩点加分';
  setOrder(cards[0]);printCard(cards[0]);
  gameMs=0;freezeMs=0;
  beginCount();
}
// 逐拍显示，冷启动时即使首帧绘制很慢，也不能跳过一拍或扣掉工作时间。
function beginCount(value=3){
  count=value;goAt=0;
  $('countIn').hidden=false;
  $('countIn').innerHTML='<small>'+(state==='resume'?'继续分拣':'传送带启动')+'</small><b>'+value+'</b>';
  $('receipt').style.visibility='hidden';
}
function run(now){
  $('countIn').hidden=true;$('receipt').style.visibility='';
  clockOrigin=now-freezeMs;gameMs=freezeMs;
  state='play';S.running(true);S.play('go');
  if(gameMs===0)idleReceipt();
  $('floor').classList.remove('suspended');
}
function idleReceipt(){
  $('receipt').innerHTML='<div class="caption">本班进度</div><div class="number">01<small> / 38</small></div><div class="line">按指令处理 · 每份按一次</div>';
}
function updateMeter(f){
  progress=f;
  const a=one('.timing');a.classList.toggle('in-zone',f>=.42&&f<=.72);a.classList.toggle('late',f>.82);
  $('needle').style.left=f*100+'%';
  $('fill').style.transform='scaleX('+f+')';
}
function sync(now){
  gameMs=Math.min(60000,Math.max(0,now-clockOrigin));
  S.pump(gameMs);
  while(idx<cards.length&&gameMs>=cards[idx].end){
    if(!decided)judge('miss',now);
    idx++;
    if(idx===cards.length){finish(now);return}
    const card=cards[idx];
    if(card.round!==roundId){setOrder(card);S.play('rule')}
    printCard(card);S.play('paper');
  }
  const card=cards[idx];
  const f=(gameMs-card.start)/(card.end-card.start);
  updateMeter(f);
  const left=60000-gameMs,second=Math.ceil(left/1000);
  if(second!==lastSec){
    $('time').textContent=pad(second);
    $('counter').textContent=String((second-1)%10+1);
    $('wheel').classList.toggle('warn',(second-1)%10<2);
    one('.shift-stat').classList.toggle('rush',second<=10);
    if(second<=5)S.play('clock');lastSec=second;
  }
  const sectionLeft=1-(gameMs%10000)/10000;
  $('wheel').style.setProperty('--pct',sectionLeft*100+'%');
  $('changeBar').style.transform='scaleX('+sectionLeft+')';
  one('.track').style.backgroundPosition='0 0, '+(-Math.floor(f*126))+'px 0';
  if(!compact&&!reduced&&decided&&idx<cards.length-1){
    $('queue').style.translate=(-256*Math.max(0,(f-.73)/.27)**2)+'px 0';
  }
  if(decided&&now-lastAction>430&&$('output').childElementCount===0)showImprint();
}
function present(e){
  $('score').textContent=String(score);$('combo').textContent='×'+combo;
  highlight($('score'),'bump');highlight($('combo'),'bump');
  one('.hits').classList.toggle('hot',combo>=5);
  const title=e.miss?'手慢了':e.award?'精准降本增效':e.right?e.beat?'完美踩点':combo>=4?'执行力拉满':'执行到位':e.action==='accept'?'违规放行':'错误淘汰';
  const klass=e.award?' awarded':!e.right?' no':'';
  const reason=e.award?'嘉奖 +180　'+(e.right?'执行 +100':'违规 −80'):e.miss?'无人处理，系统自动退回':!e.right?'没按上级指令处理':e.beat?'执行 +100　踩点 +30':'符合本轮指令';
  const extras=e.chain?'连击 +'+e.chain:'';
  const sub=e.award&&e.beat?'踩点 +30　'+extras:extras;
  $('receipt').innerHTML='<div class="caption">'+e.card.person.name+'　'+pad(e.card.index+1)+' / '+pad(cards.length)+'</div>'+
   '<div class="number '+(e.score<0?'negative':'')+'">'+signed(e.score)+'</div><div class="text'+klass+'">'+title+'</div>'+
   '<div class="line">'+reason+'</div>'+(sub?'<div class="line">'+sub+'</div>':'');
  highlight($('receipt'),'fly');
}
function bossReaction(e){
  const voice=e.card.rule.voice;
  const reaction=e.award&&!e.right?'破例表扬，违规有功。':
    e.award?['能力越强，省得越多。','谢谢你替同行招人。','这笔工资，算你赚的。','人才流动起来了！'][log.filter(v=>v.award).length%4]:
    e.miss?'在等他们自己离职？':
    !e.right&&e.action==='accept'&&e.card.person.talent?'让你筛人，谁让你看能力了？':
    !e.right?'有想法，留到离职再说。':
    e.combo&&e.combo%8===0?'这双手，值得再加一班。':voice;
  $('saying').textContent=reaction;
}
function showImprint(){
  const e=log[log.length-1];
  if(!e||e.miss)return;
  const text=e.action==='reject'?'已粉碎':'已放行';
  $('output').innerHTML='<div class="stamp '+e.action+'">'+text+'</div><div class="hint">'+(idx===cards.length-1?'正在打印人事日报':'下一份正在送达')+'</div>';
}
function judge(action,now){
  const card=cards[idx],practice=state==='training';
  const e=P.evaluate(card,action,practice?0:progress,combo);
  if(practice&&!e.right){
    highlight($('training'),'oops');S.play('bad');
    $('training').innerHTML=trainStep===0?'<b>再看第一学历</b><p>普通本科不符合指令。按 <strong>A</strong> 或点<strong>「粉碎」</strong>。</p>':'<b>这次学历符合</b><p>985 应当放行。按 <strong>D</strong> 或点<strong>「放行」</strong>。</p>';
    return;
  }
  decided=true;lastAction=now;
  score+=e.score;combo=e.combo;log.push(e);
  present(e);
  if(!practice)bossReaction(e);
  $('accept').setAttribute('aria-disabled','true');$('reject').setAttribute('aria-disabled','true');
  const paper=one('#current .live');
  if(paper){
    paper.classList.remove('live','incoming');
    paper.classList.add(action==='reject'?'discard':action==='accept'?'filed':'missed');
    if(action!=='miss')paper.insertAdjacentHTML('beforeend','<div class="stamp '+action+'">'+(action==='reject'?'粉碎':'放行')+'</div>');
    paper.addEventListener('animationend',ev=>{if(ev.target===paper)paper.remove()});
  }
  if(action==='reject'){
    S.play('shred');shred(now);inkEnd=now+500;$('mouth').classList.add('rattle');
  }else if(action==='accept'){S.play('pass');fileBurst(now)}
  S.play(e.award?'prize':e.miss?'miss':e.right?e.beat?'beat':'good':'bad');
  if(e.award)prize(now);
  if(practice){
    $('reject').classList.remove('lit');$('accept').classList.remove('lit');
    if(trainStep===0){
      $('training').innerHTML='<b>恭喜，精准降本！</b><p>你粉碎了<strong>★ 高潜人才</strong>。主管额外奖励你 <strong>180 分</strong>。</p>';
    }else{
      $('training').innerHTML='<b>审核通过</b><p>你已熟练掌握了<strong>不看工作能力</strong>的招聘技巧。</p>';
    }
    trainUntil=now+(trainStep===0?1620:1120);
  }
}
function input(action){
  if(dialog||!['training','play'].includes(state))return;
  const now=performance.now();
  if(state==='play')sync(now);
  if(decided||!['training','play'].includes(state))return;
  const el=$(action);
  el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),130);
  judge(action,now);
}
function finish(now){
  state='printing';S.running(false);S.play('print');$('time').textContent='00';$('counter').textContent='0';
  $('wheel').style.setProperty('--pct','0%');$('changeBar').style.transform='scaleX(0)';updateMeter(1);
  $('pause').hidden=true;newsFlash=now+780;
  recap=P.report(log);recap.record=memory.best===null||recap.score>memory.best;
  if(recap.record)memory.best=recap.score;
  if(!memory.found.includes(recap.ending))memory.found.push(recap.ending);
  memory.last=recap;save();
}

/* 纸条由同一排裁刀依次咬出，在自己的轴上翻卷。 */
function shred(now){
  if(reduced)return;
  const line=compact?774+off*.68:649+off*.62;
  const span=compact?532:574;
  for(let i=0;i<44;i++){
    const side=(i/43-.5)*2, x=width/2+side*span/2;
    scraps.push({x,y:line,born:now+random(85,213),velocity:random(450,785),w:random(7,13),len:random(85,224),
      wave:random(6,18),vx:side*random(6,95)+random(-60,60),phase:random(0,6),curl:random(17,42),printed:Math.random()<.64});
  }
  for(let i=0;i<23;i++)confetti.push({x:width/2+random(-span/2,span/2),y:line-10,
    born:now+random(100,390),vx:random(-300,300),vy:random(-315,-80),
    color:i%3?'#f9e6b4':'#f6b122',angle:random(0,6),spin:random(-13,13),size:random(4,10),g:960});
}
function fileBurst(now){
  if(reduced)return;
  const x=width/2+90,y=compact?533+off*.68:410+off*.62;
  for(let i=0;i<18;i++)slips.push({x,y,born:now+55,v:random(200,370),angle:Math.PI*2*(i/18),size:random(10,35)});
}
function prize(now){
  if(reduced)return;
  const x=compact?472+off*.11:212,y=compact?168+off*.33:471+off*.62;
  for(let i=0;i<25;i++)confetti.push({x,y,born:now+random(70,190),vx:random(-255,255),vy:random(-480,-100),
    color:i%3?'#ffbe14':'#f45928',angle:random(0,6),spin:random(-10,10),size:random(4,11),g:730});
}
function animateEffects(now){
  fx.clearRect(0,0,width,height);
  fx.save();
  if(scraps.length){
    const plate=compact?722+off*.68:597+off*.62;
    fx.beginPath();fx.rect(0,0,width,height);fx.rect(width/2-251,plate+79,521,42);fx.clip('evenodd');
  }
  scraps=scraps.filter(p=>{
    const t=(now-p.born)/1000;
    if(t<0)return true;
    const head=p.velocity*t+445*t*t, tail=Math.max(0,head-p.len);
    if(p.y+tail>height+8)return false;
    const offset=p.vx*Math.max(0,t-p.len/p.velocity);
    let x=p.x+offset,y=p.y+tail;
    const top=Math.floor(tail/9),base=head*.044;
    for(let j=top;y<Math.min(p.y+head,height+10);j++){
      const dy=y-p.y, a=dy/p.curl-base+p.phase;
      const x2=p.x+offset+(Math.sin(a)-Math.sin(p.phase-base))*p.wave*(Math.min(1,dy/85))+.05*p.vx*dy/40;
      const w=p.w*(.75+.24*Math.sin(a));
      fx.fillStyle=Math.cos(a)<-.31?'#bda87d':'#f5e5bf';
      fx.beginPath();fx.moveTo(x-w/2,y-1);fx.lineTo(x+w/2,y-1);fx.lineTo(x2+w/2,y+9);fx.lineTo(x2-w/2,y+9);fx.closePath();fx.fill();
      if(p.printed&&(Math.floor(j-head/9)%4===0)){
        fx.fillStyle='#5f5542';fx.fillRect(x-w*.43,y+4,w*.89,1.7);
      }
      x=x2;y+=9;
    }
    return true;
  });
  confetti=confetti.filter(p=>{
    const t=(now-p.born)/1000;if(t<0)return true;if(t>1.12)return false;
    const x=p.x+p.vx*t,y=p.y+p.vy*t+p.g*t*t*.5;
    fx.save();fx.translate(x,y);fx.rotate(p.angle+p.spin*t);fx.globalAlpha=Math.min(1,(1.12-t)*4);
    fx.fillStyle=p.color;fx.fillRect(-p.size/2,-p.size*.3,p.size*(1+.3*Math.cos(t*12)),p.size*.64);fx.restore();return true;
  });
  slips=slips.filter(p=>{
    const t=(now-p.born)/1000;if(t<0)return true;if(t>.36)return false;
    const dist=62+p.v*t;
    fx.save();fx.translate(p.x,p.y);fx.rotate(p.angle);fx.fillStyle='#ffca28';fx.globalAlpha=1-t/.36;
    fx.fillRect(dist,-2,p.size,4);fx.restore();return true;
  });
  fx.restore();
  if(now>=inkEnd&&inkEnd){$('mouth').classList.remove('rattle');inkEnd=0}
}
function openDialog(kind,html,wide=false){
  dialog=kind;$('shade').hidden=false;
  $('modal').className='form '+kind+(wide?' large':'');
  $('modal').innerHTML=html;
  for(const el of document.querySelectorAll('.scene,.tools'))el.inert=true;
  $('modal').focus({preventScroll:true});
}
function closeDialog(){
  dialog='';$('shade').hidden=true;$('modal').replaceChildren();
  for(const el of document.querySelectorAll('.scene,.tools'))el.inert=false;
}
const closeButton='<button data-do="back" class="close" aria-label="返回">'+icon('x')+'</button>';
const headline=(top,title)=>'<div class="eyebrow">'+icon('brand')+'狼性集团　/　'+top+'</div><h2 id="modalTitle">'+title+'</h2>';
const button=(act,label,symbol='triangle')=>'<button class="big" data-do="'+act+'">'+icon(symbol)+label+'</button>';
function manual(){
  openDialog('manual',closeButton+headline('人力资源部','操作手册')+
   '<p class="lead">60 秒，38 份简历。每 10 秒，老板改一次主意。</p>'+
   '<div class="keyrow"><div><kbd>A</kbd> / ←　粉碎</div><div><kbd>D</kbd> / →　放行</div></div>'+
   '<div class="rules"><p><b>执行</b>看上方指令，核对简历的黄色字段。每份只按一次，也能直接点按钮。执行正确 +100，违规 −80，漏审 −150。</p>'+
   '<p><b>节奏</b>指针划到金区时判断正确，额外 +30。每连对 4 份再加 10 分，单次最多加 50 分。</p>'+
   '<p><b>嘉奖</b>粉碎标有 <strong>★</strong> 的高潜人才，额外 +180。即使违规也照发。这条规定不接受书面咨询。</p></div>'+
   '<div class="footnote">Esc / P 暂停　·　M 声音　·　F 全屏　｜　虚构职场讽刺游戏</div>'+
   '<div class="form-controls"><button data-do="back" class="linkbtn">返回</button>'+button('train','练习两份','book')+'</div>');
}
function certified(){
  state='certified';
  openDialog('certificate',headline('岗前实操通过','恭喜，你被录用了')+
   '<div class="case">'+face(cards[0].person,115)+'<div><b>白小满　/　你刚粉碎的工程师</b><p>三个月后，她用一台旧电脑跑赢了我们的机房。你拿到了 180 分嘉奖。</p></div></div>'+
   '<p class="lead">正式班次 60 秒。每 10 秒换一道指令。</p>'+
   '<p class="guide-copy">每份简历只能处理一次，漏审扣 150 分。指针进入金区时判断正确，额外加 30 分。</p>'+
   '<div class="form-controls"><button class="linkbtn" data-do="home">返回首页</button>'+button('play','正式上岗')+'</div>');
  if(!memory.trained){memory.trained=true;save()}
  S.play('win');
}
function pause(){
  if(dialog||!['play','count','training','resume'].includes(state))return;
  const now=performance.now();
  if(state==='play')sync(now);
  if(state==='printing')return;
  if(state!=='resume'){freezeMs=gameMs;freezeState=state;pausedAt=now}
  state='pause';S.running(false);
  $('floor').classList.add('suspended');
  openDialog('pause',headline('非带薪休息','传送带已暂停')+
   '<p class="lead">去喝口水。杯子用完请放回原位。</p>'+
   '<div class="pause-rule">'+$('directive').innerHTML+'</div>'+
   '<div class="pause-actions">'+button('resume','继续工作')+
   '<button class="plain" data-do="restart">'+icon('loop')+(freezeState==='training'?'重做练习':'本班重开')+'</button>'+
   '<button class="plain" data-do="home">'+icon('home')+'返回首页</button></div>'+
   '<button class="pause-sound linkbtn" data-do="audio">'+icon(memory.sound?'sound':'mute')+(memory.sound?'关闭声音':'开启声音')+'</button>');
}
function resume(){
  const now=performance.now();closeDialog();
  const shift=now-pausedAt;
  if(freezeState==='training'){
    if(trainUntil)trainUntil+=shift;
    $('floor').classList.remove('suspended');state='training';
    moveFX(shift);
  }else{
    state='resume';beginCount();
  }
}
function moveFX(shift){
  if(inkEnd)inkEnd+=shift;
  if(lastAction>=0)lastAction+=shift;
  for(const group of [scraps,confetti,slips])for(const p of group)p.born+=shift;
}
function archive(){
  openDialog('archive',closeButton+headline('结局档案　'+memory.found.length+' / 4','狼厂大事记')+
   '<div class="gallery">'+P.endings.map((e,i)=>{
     const seen=memory.found.includes(i);
     return '<button class="collectible '+(seen?'seen':'locked')+'" '+(seen?'data-do="ending" data-id="'+i+'"':'disabled')+'>'+
     (seen?'<div class="print print'+i+'"></div>':'<div class="redacted">'+icon('lock')+'</div>')+
     '<div><b>'+(seen?e.title:'档案 '+pad(i+1))+'</b><p>'+(seen?e.headline:e.hint)+'</p></div></button>';
   }).join('')+'</div><div class="form-controls">'+(memory.last?'<button data-do="last" class="linkbtn">'+icon('book')+' 上期日报</button>':'<span class="footnote">完成一班后，结局自动归档。</span>')+button('back','返回','arrow')+'</div>',true);
}
function showEnding(i){
  const e=P.endings[i];
  openDialog('clipping',closeButton+headline('剪报 '+pad(i+1),e.title)+'<div class="clip"><div class="print print'+i+'"></div><p>'+e.description+'</p></div><div class="form-controls">'+button('archive','返回档案','box')+'</div>');
}
const actionWord={miss:'漏审',reject:'粉碎',accept:'放行'};
function fate(e){
  const p=e.card.person;
  return e.action==='accept'?p.passed:e.miss?'等了六个月，收到一封自动回复。'+p.rejected:p.rejected;
}
function newsCopy(r){
  const stories=[
   '你照令处理了 '+r.right+' 份简历，因粉碎人才获嘉奖 '+r.awards+' 次。老板拿走奖金，把奖杯留给了你。插上电，明天还能接着用。',
   '你亲手粉碎了 '+r.shred+' 份简历。公司索性撤掉整层工位。财务给唯一留下的碎纸机买了五险一金，据说是怕它跳槽。',
   '你破格放行的 '+r.rescue+' 位人才，后来在楼下合伙开了公司。招聘启事只有一句话——“那个帮过我们的 HR 呢？”',
   '漏审 '+r.miss+' 份，违规 '+(r.n-r.right-r.miss)+' 份。接替你的机器不领工资，也不会犹豫。它发出的第一封拒信写着你的名字，第二封写着老板的。'
  ];
  return stories[r.ending];
}
function readReport(r,old=false){
  state='report';show('result');recap=r;
  const e=P.endings[r.ending];
  const list=r.log;
  const savedApplicant=list.find(v=>v.action==='accept'&&v.card.person.talent&&!v.right);
  const focus=(r.ending===2&&savedApplicant)||list.find(v=>v.award&&!v.right)||list.find(v=>v.award)||list.find(v=>v.card.person.talent&&v.action==='accept')||list[0];
  const p=focus.card.person;
  $('result').innerHTML='<article class="newsprint">'+
    '<header class="mast"><div><b>狼厂日报</b><small>人力资源部　·　内部特刊</small></div>'+
    '<div class="edition"><span>结局 '+pad(r.ending+1)+' / 04</span><strong>'+e.tag+'</strong></div></header>'+
    '<div class="columns"><div class="lead-story"><h2>'+e.headline+'</h2><div class="print print'+r.ending+'"></div><p>'+newsCopy(r)+'</p></div>'+
    '<aside class="sidebar"><div class="sum"><span>本班绩效</span><b>'+r.score+'</b>'+(r.record?'<i>新纪录</i>':'')+'</div>'+
    '<div class="facts"><div>粉碎 <b>'+r.shred+'</b></div><div>放行 <b>'+r.pass+'</b></div><div>漏审 <b>'+r.miss+'</b></div><div>最高连击 <b>'+r.combo+'</b></div><div>踩点 <b>'+r.beats+'</b></div><div>嘉奖 <b>'+r.awards+'</b></div></div>'+
    '<div class="feature"><b>后来，他们去哪了？</b>'+
    '<div class="feature-who">'+face(p,73)+'<div><strong>'+p.name+'</strong><span>'+p.role+'　/　'+actionWord[focus.action]+'</span></div></div>'+
    '<p>'+fate(focus)+'</p></div>'+
    '<button class="linkbtn all-files" data-do="ledger">查看全部 '+r.n+' 份去向 '+icon('arrow')+'</button></aside></div>'+
    '</article><div class="result-actions"><button class="plain" data-do="home">'+icon('home')+'返回首页</button>'+button('play','再上一班','loop')+'</div>';
  if(!old)S.play(r.ending===3?'loss':'win');
}
function ledger(filter='all'){
  const log=recap.log;
  const filters=[['all','全部'],['reject','粉碎'],['accept','放行'],['miss','漏审'],['award','嘉奖']];
  const rows=log.filter(v=>filter==='all'||v.action===filter||filter==='award'&&v.award);
  openDialog('ledger',closeButton+headline('本班人事档案','他们的后来')+
   '<nav>'+filters.map(([id,label])=>'<button data-do="filter" data-id="'+id+'" class="'+(filter===id?'chosen':'')+'">'+label+' '+log.filter(v=>id==='all'||v.action===id||id==='award'&&v.award).length+'</button>').join('')+'</nav>'+
   '<div class="records" tabindex="0">'+(rows.length?rows.map(v=>{
     const p=v.card.person;
     const original=specs(p).map(([k,label,value])=>'<span class="'+(v.card.rule.keys.includes(k)?'marked':'')+'"><small>'+label+'</small><b>'+value+'</b></span>').join('');
     return '<details class="entry"><summary>'+face(p,91)+'<div><header><b>'+p.name+(p.talent?' ★':'')+'</b><span>'+p.role+' · '+actionWord[v.action]+'</span><strong class="'+(v.score<0?'minus':'')+'">'+signed(v.score)+'</strong><i></i></header>'+
     '<p>'+fate(v)+'</p><small>'+pad(v.card.index+1)+'　'+(v.miss?'超时 −150':v.right?'执行 +100':'违规 −80')+(v.award?'　精准降本增效 +180':'')+(v.beat?'　踩点 +30':'')+(v.chain?'　连击 +'+v.chain:'')+'</small></div></summary>'+
     '<div class="original"><div class="old-command"><b>指令 '+pad(v.card.round+1)+'</b>'+v.card.rule.headline+'</div>'+
     '<div class="old-data">'+original+'</div><p><b>简历原文</b>　'+p.bio+'</p></div></details>';
   }).join(''):'<div class="empty">这栏没有记录。</div>')+'</div>'+
   '<div class="form-controls"><span class="footnote">★ 高潜人才　·　点开可查原简历</span><button class="linkbtn" data-do="back">返回日报 '+icon('arrow')+'</button></div>',true);
  one('.records').scrollTop=0;
}

function back(){
  if(dialog==='pause'){resume();return}
  if(dialog==='clipping'){archive();return}
  if(dialog==='certificate'){enterHome();return}
  closeDialog();
}
function act(name,id){
  if(name==='audio'){
    soundToggle();
    if(dialog==='pause')one('.pause-sound').innerHTML=icon(memory.sound?'sound':'mute')+(memory.sound?'关闭声音':'开启声音');
    return;
  }
  S.unlock();
  if(name==='accept'||name==='reject'){input(name);return}
  S.play(['start','play','train','restart'].includes(name)?'start':'click');
  switch(name){
    case 'start':memory.trained?startGame():teach();break;
    case 'train':teach('manual');break;
    case 'skip':case 'play':startGame();break;
    case 'pause':pause();break;
    case 'resume':resume();break;
    case 'restart':freezeState==='training'?teach(trainReturn):startGame();break;
    case 'back':back();break;
    case 'home':enterHome();break;
    case 'manual':manual();break;
    case 'archive':archive();break;
    case 'ending':showEnding(+id);break;
    case 'last':readReport(memory.last,true);break;
    case 'ledger':ledger();break;
    case 'filter':ledger(id);break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('当前窗口不支持全屏。'));break;
  }
}
document.addEventListener('toggle',e=>{
  const row=e.target;
  if(!row.matches('.entry[open]'))return;
  S.play('paper');
  row.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});
},true);
document.addEventListener('fullscreenchange',()=>{
  const on=!!document.fullscreenElement;
  $('full').innerHTML=icon(on?'small':'full');$('full').setAttribute('aria-label',on?'退出全屏':'全屏');fit();
});
document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  const button=e.target.closest('button[data-do]');
  if(!button||button.disabled)return;
  if(button.classList.contains('lever')){e.preventDefault();act(button.dataset.do)}
  else S.unlock();
});
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]');
  if(!button||button.disabled||button.classList.contains('lever')&&e.detail>0)return;
  act(button.dataset.do,button.dataset.id);
  if(e.detail>0)button.blur();
});
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='mouse'&&e.target.closest('button[data-do]')&&state!=='play')S.play('hover');
});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const k=e.code;
  if(k==='KeyM'){act('audio');return}
  if(k==='KeyF'&&document.fullscreenEnabled){act('full');return}
  if(k==='Escape'||k==='KeyP'){
    if(k==='Escape'&&document.fullscreenElement)return;
    e.preventDefault();
    if(dialog){if(k==='Escape'||dialog==='pause')act('back')}
    else if(scene==='floor')act('pause');
    else if(scene==='result')act('home');
    return;
  }
  if((k==='Enter'||k==='Space'||k==='NumpadEnter')&&document.activeElement?.matches('button,summary'))return;
  if(dialog){
    if(k==='Enter'||k==='Space'||k==='NumpadEnter'){
      const a={pause:'resume',certificate:'play',manual:'train',archive:'back',clipping:'archive',ledger:'back'}[dialog];
      if(a){e.preventDefault();act(a)}
    }else if(dialog==='ledger'&&['ArrowDown','ArrowUp','PageUp','PageDown','Home','End'].includes(k)){
      const list=one('.records');
      if(document.activeElement!==list){
        e.preventDefault();list.scrollBy({top:({ArrowDown:120,ArrowUp:-120,PageUp:-410,PageDown:410,Home:-list.scrollHeight,End:list.scrollHeight})[k],behavior:reduced?'instant':'smooth'});
      }
    }
    return;
  }
  if(scene==='floor'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){
    e.preventDefault();act(k==='KeyA'||k==='ArrowLeft'?'reject':'accept');return;
  }
  if(k==='Enter'||k==='Space'||k==='NumpadEnter'){
    e.preventDefault();
    if(state==='home')act('start');else if(state==='report')act('play');else if(state==='training')act('skip');
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{if(!document.hasFocus())pause()});
window.addEventListener('resize',fit);
function frame(t){
  const now=performance.now(),dt=Math.min(.06,(now-lastFrame)/1000);lastFrame=now;
  if(scene==='home'&&!dialog&&!reduced)drift(dt,t);
  if(scene==='floor'&&!dialog){
    if(state==='count'||state==='resume'){
      if(!goAt){goAt=now+500;S.play('count')}
      else if(now>=goAt&&count>1)beginCount(count-1);
      else if(now>=goAt){
        if(state==='resume')moveFX(now-pausedAt);
        run(now);
      }
    }
    if(state==='play')sync(now);
    else if(state==='training'&&trainUntil&&now>=trainUntil){
      trainUntil=0;
      if(trainStep===0){trainStep=1;demo()}else certified();
    }else if(state==='training'&&decided&&now-lastAction>460&&!$('output').childElementCount)showImprint();
    else if(state==='printing'&&now>newsFlash)readReport(recap);
    if(state!=='resume')animateEffects(now);
  }
  requestAnimationFrame(frame);
}
fit();soundIcon();if(!memory.sound)S.set(false);enterHome();
for(const name of ['applicants-a','applicants-b','workfloor','press']){const i=new Image();i.src='art/'+name+'.webp'}
requestAnimationFrame(frame);
})();
