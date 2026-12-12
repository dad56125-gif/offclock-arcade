'use strict';
const $=id=>document.getElementById(id);
const {clamp,STEP}=Squish;
const SFX=MetroAudio;
const storageKey='early8.metro.clay.1';
const two=n=>String(n).padStart(2,'0');
const ease=t=>t*t*(3-2*t);
const bounded=t=>clamp(t,0,1);
class Commute {
  constructor(art) {
    this.art=art;
    this.game=$('game');
    this.fg=$('effects').getContext('2d');
    this.bg=$('scene').getContext('2d');
    this.floor=$('floor').getContext('2d');
    this.players=$('riders');
    this.render=Toys.init(this.players,art);
    this.time=0;this.acc=0;this.last=0;this.frozen=false;
    this.save={passed:0,index:0,sound:true,records:[]};
    try{
      const data=JSON.parse(localStorage.getItem(storageKey));
      if(data)Object.assign(this.save,data);
    }catch{}
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sound(this.save.sound);
    this.events();this.resize();
    this.start(clamp(this.save.index,0,STOPS.length-1));
    $('loading').hidden=true;$('hud').hidden=false;
    this.draw();
    requestAnimationFrame(t=>this.frame(t));
  }
  persist() {
    try{localStorage.setItem(storageKey,JSON.stringify(this.save))}
    catch{this.volatile=true}
  }
  sound(v) {
    this.save.sound=v;SFX.set(v);$('sound').setAttribute('aria-pressed',String(v));
  }
  resize() {
    const w=this.game.clientWidth,h=this.game.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2.8,Math.sqrt(4500000/(w*h)));
    const l=this.l=Station.layout(w,h,dpr);
    for(const id of ['floor','riders','scene','effects']){
      const cv=$(id);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    }
    Station.setUI(l);Station.backdrop(this.bg,l,this.art);
    if(this.world){this.cancelDrag();this.queue(true);this.draw()}
  }
  start(index) {
    this.hideDialog();
    this.drag=null;this.hover=null;this.focus=null;this.players.style.cursor='default';
    this.index=index;this.stop=STOPS[index];this.world=new Squish.World(this.stop.rails);
    this.world.roof=0;this.elapsed=0;this.stage='play';this.door=0;
    this.history=[];this.moves=0;this.misses=0;this.peak=0;this.tripTime=0;
    this.chiefArea=null;this.chiefAt=null;this.advice=0;this.badMove=-1;this.creakAt=0;this.chimed=false;
    this.bad=null;this.bubble=null;this.particles=[];this.z=20;
    this.render.reset();
    this.stop.items.forEach(([name,scale,x,y,turns=0],i)=>{
      const a=this.world.add(name,scale,turns);
      a.seq=i;a.z=i;a.visual=1;a.slot=1;a.focus=0;a.impact=0;
      if(x!=null)a.put(x,y);
    });
    for(let i=0;i<48;i++)this.world.step();
    this.queue(true);this.changed();this.quiet=1;
    this.save.index=index;this.persist();
    $('stationNo').textContent=two(this.index+1);
    $('stationName').textContent=this.stop.name;
    $('station').setAttribute('aria-label','第'+(index+1)+'站 '+this.stop.name+'，选择车站');
    this.say('第'+(this.index+1)+'站，'+this.stop.name);
  }
  changed() {
    const all=this.world.bodies,n=all.filter(a=>a.inside).length;
    $('countText').textContent=n+'/'+all.length;
    $('dispatch').classList.toggle('ready',n===all.length);
    $('dragLabel').hidden=!!this.history.length;
    $('undo').hidden=!this.history.length;
    this.quiet=0;
  }
  snapshot() {
    // Save positions and strain as well as turns. Undo restores the entire pile.
    return {moves:this.moves,items:this.world.bodies.map(a=>({
      pose:{x:a.x,y:a.y,inside:a.inside,angle:a.angle,want:a.want,turns:a.turns,
        c:a.c,s:a.s,sx:a.sx,sy:a.sy,tilt:a.tilt,z:a.z,pressure:a.pressure},
      dents:a.nodes.flatMap(n=>[n.dx,n.dy])
    }))};
  }
  restore(state) {
    this.moves=state.moves;
    this.world.bodies.forEach((a,i)=>{
      const item=state.items[i];
      Object.assign(a,item.pose);
      a.held=false;a.visual=1;
      a.shock=a.vx=a.vy=a.ax=a.ay=a.focus=a.spin=0;
      a.nodes.forEach((n,j)=>{n.dx=item.dents[2*j];n.dy=item.dents[2*j+1]});
      a.sync();
    });
    this.queue(true);this.changed();
  }
  undo() {
    if(this.stage!=='play'||this.dialog||this.drag||!this.history.length)return;
    this.restore(this.history.pop());
    this.bubble=this.focus=this.hover=null;this.badMove=-1;
    SFX.unlock();SFX.cancel();SFX.play('boing');this.say('已撤销上一步');
  }
  queue(immediate=false) {
    const {qw,qh,qy}=this.l;
    const waiting=this.world.bodies.filter(a=>!a.inside&&!a.held);
    if(!waiting.length)return;
    const rows=waiting.length>=5?2:1;
    const count=Math.ceil(waiting.length/rows);
    for(let j=0;j<rows;j++) {
      const group=waiting.slice(j*count,(j+1)*count);
      const dims=group.map(a=>Math.abs(a.turns)%2?[a.height,a.width]:[a.width,a.height]);
      const sum=dims.reduce((total,[w])=>total+w,0);
      const pad=Math.min(22,qw*.055);
      const k=Math.min(1.05,(qw-pad*(group.length-1))/sum,(qh/rows-2)/Math.max(...dims.map(v=>v[1])));
      const span=sum*k+pad*(group.length-1);
      let x=-span/2;
      for(let i=0;i<group.length;i++) {
        const a=group[i],w=dims[i][0]*k;
        a.homeX=x+w*.5;
        a.homeY=qy+(j-(rows-1)/2)*qh*.5+Math.min(21,(qh/rows-dims[i][1]*k)*.24);
        a.slot=k;x+=w+pad;
        if(immediate) {
          a.visual=k;a.x=a.homeX;a.y=a.homeY;a.sync();
        }
      }
    }
  }
  say(text){$('announcement').textContent=text}
  notify(text,duration=1.55) {
    this.bubble={text,end:this.time+duration};this.say(text);
  }
  point(e) {
    return {x:(e.clientX-this.l.mid)/this.l.scale,y:e.clientY/this.l.scale-this.l.top};
  }
  ordered() {
    return this.world.bodies.slice().sort((a,b)=>(a.held-b.held)*100000+(b.inside-a.inside)*10000+a.z-b.z);
  }
  pick(x,y,touch=false) {
    const list=this.ordered().reverse();
    for(const margin of [1,touch?18:6])for(const a of list) {
      if(a.contains(a.x+(x-a.x)/a.visual,a.y+(y-a.y)/a.visual,margin/a.visual))return a;
    }
    for(const a of list) if(!a.inside) {
      const u=(x-a.x)/a.visual,v=(y-a.y)/a.visual;
      if(Math.abs(u)<(a.right-a.left)*.51 && Math.abs(v)<(a.bottom-a.top)*.51)return a;
    }
    return null;
  }
  rotate(a,dir=1) {
    if(!a||this.stage!=='play'||this.dialog)return;
    if(!this.drag?.moved)this.history.push(this.snapshot());
    this.focus=a;this.bubble=null;a.turn(dir);this.moves++;this.changed();
    this.quiet=0;this.queue();a.z=++this.z;
    a.focus=.41;this.burst(a.x,a.y,6,'spark');SFX.play('turn');
    this.say(Toys.names[a.name]+'已旋转');
  }
  press(e) {
    if(this.stage!=='play'||this.dialog)return;
    SFX.unlock();
    if(this.drag){
      if(e.pointerId!==this.drag.id)this.rotate(this.drag.a);
      return;
    }
    const {x,y}=this.point(e),a=this.pick(x,y,e.pointerType==='touch');
    if(!a) {
      const c=this.chiefArea;
      if(c&&Math.hypot(c.x-x,c.y-y)<c.r) {
        this.advice++;this.chiefAt=this.time-.29;
        if(this.advice%5===1)SFX.announce(STOPS.length+2);else SFX.play('quack');
        this.burst(c.x,c.y-c.r*.28,5,'spark');
      }
      return;
    }
    if(e.button===2){this.rotate(a,-1);return}
    this.bubble=null;this.focus=a;
    this.drag={a,id:e.pointerId,x,y,moved:false,touch:e.pointerType==='touch',startX:a.x,startY:a.y,wasIn:a.inside,
      dx:x-a.x,dy:y-a.y};
    this.players.setPointerCapture(e.pointerId);this.players.style.cursor='grabbing';
  }
  move(e) {
    const d=this.drag,{x,y}=this.point(e);
    this.cursor={x,y};
    if(!d) {
      if(this.stage==='play'&&e.pointerType!=='touch') {
        this.hover=this.pick(x,y);
        const c=this.chiefArea;
        this.players.style.cursor=this.hover?'grab':c&&Math.hypot(c.x-x,c.y-y)<c.r?'pointer':'default';
      }
      return;
    }
    if(d.id!==e.pointerId)return;
    const a=d.a;
    if(!d.moved) {
      if(Math.hypot(x-d.x,y-d.y)*this.l.scale<5)return;
      d.before=this.snapshot();d.moved=true;a.z=++this.z;a.grip(a.x,a.y);
      a.shock=.58;this.queue();SFX.play('grab');
    }
    const tx=x-d.dx*.86,ty=y-d.dy*.86-(d.touch?11:0);
    const inside=tx>=-278&&tx<=278&&ty<=(a.inside?355:333);
    const gx=inside?clamp(tx,-260+a.width*.25,260-a.width*.25):tx;
    const gy=inside?clamp(ty,Math.min(a.height*.28,55),291):ty;
    if(a.inside!==inside) {
      if(inside) {
        a.put(gx,gy);
        SFX.play('boing');
      }
      a.inside=inside;
      this.changed();
    }
    if(a.inside) for(const [x,y,w,h] of this.world.rails) {
      if(h>=320&&(gx-x)*(a.x-x)<0)a.put(gx,gy);
      if(w>=520&&(gy-y)*(a.y-y)<0)a.put(gx,gy);
    }
    a.grip(gx,gy);this.quiet=0;
  }
  release(e) {
    if(!this.drag||e.pointerId!==this.drag.id)return;
    this.move(e);
    const {a,moved,wasIn,before}=this.drag;
    this.drag=null;this.players.style.cursor='default';
    if(!moved){this.rotate(a);return}
    if(Math.hypot(a.gx-a.x,a.gy-a.y)>22) {
      a.x=a.gx;a.y=a.gy;a.sync();
    }
    this.history.push(before);a.drop();this.moves++;this.quiet=0;
    if(a.inside) {
      a.visual=1;a.focus=.28;a.impact=.45;
      this.burst(clamp(a.x,-210,210),Math.min(304,a.bottom-5),9,'dust');
      SFX.play('land',.83);
      if(!wasIn)this.say(Toys.names[a.name]+'已上车');
    } else {
      SFX.play('boing');a.focus=.3;
    }
    this.queue();this.changed();
  }
  cancelDrag() {
    if(!this.drag)return;
    if(this.drag.before)this.restore(this.drag.before);
    this.drag=null;
    this.players.style.cursor='default';
  }
  attempt() {
    if(this.stage!=='play'||this.drag||this.dialog)return;
    SFX.cancel();
    this.stage='close';this.elapsed=0;this.bad=null;this.verdict=null;this.jamAt=.8;
    this.bubble=null;this.hover=null;this.players.style.cursor='default';
    this.quiet=0;SFX.play('close');
    $('close').disabled=true;
  }
  burst(x,y,n,kind) {
    if(this.reduced)return;
    for(let i=0;i<n;i++) {
      const t=Math.random()*Math.PI*2, s=kind==='confetti'?135+Math.random()*280:50+Math.random()*100;
      const life=kind==='confetti'?1.38+Math.random()*.74:.29+Math.random()*.22;
      this.particles.push({x,y,vx:Math.sin(t)*s,vy:kind==='confetti'?-100-s*Math.random():Math.cos(t)*s-47,
        size:3+Math.random()*6,t:0,life,kind,angle:t,color:['#ffae23','#ff5d62','#51e6c1','#ffe94d','#fffbe1','#7a86ff'][i%6]});
    }
  }
  victory() {
    this.stage='win';this.door=1;this.elapsed=0;
    this.save.passed=Math.max(this.save.passed,this.index+1);
    const old=this.save.records[this.index];
    this.save.records[this.index]=old?Math.min(old,this.moves):this.moves;
    this.save.index=Math.min(STOPS.length-1,this.index+1);this.persist();
    SFX.play('lock');
    this.burst(-180,280,39,'confetti');this.burst(180,280,39,'confetti');
    this.say('车门已关闭，'+this.stop.name+'通关');
  }
  jam() {
    this.stage='jam';this.elapsed=0;this.misses++;
    this.badMove=this.moves;this.advice=0;
    SFX.announce(this.verdict.kind==='waiting'?STOPS.length+1:STOPS.length);
    this.bad=this.verdict.object;this.bad.focus=1.75;this.bad.shock=1;
    this.burst(0,151,16,'spark');SFX.play('jam');
    const msg=this.verdict.kind==='waiting'?'等等，'+Toys.names[this.bad.name]+'还没上车！':
      '还差 '+Math.max(1,Math.ceil(this.verdict.error*.54))+' 厘米，再挤挤！';
    this.notify(msg,1.7);
  }
  update(dt) {
    this.elapsed+=dt;this.quiet+=dt;
    const t=this.elapsed;
    if(this.stage==='play') {
      if(this.moves)this.tripTime+=dt;
      this.world.roof=this.moves||this.drag?.moved?-22:0;
    } else if(this.stage==='close') {
      this.world.roof=-22+22*ease(bounded(t/.41));
      if(t>=.605&&!this.verdict){
        this.verdict=this.world.check();
        const hit=this.verdict.object;
        if(!this.verdict.ok) {
          this.jamAt=this.verdict.kind==='waiting'?.83:1-clamp(.47*(hit.right-hit.left),60,111)/520;
          this.bad=hit;hit.shock=1;
        }
      }
      const p=ease(bounded((t-.156)/.85));
      this.door=p;
      if(this.verdict&&!this.verdict.ok&&p>this.jamAt)this.jam();
      else if(p===1)this.victory();
    } else if(this.stage==='jam'){
      this.world.roof=-22*ease(bounded((t-.29)/.32));
      this.door=(this.jamAt+Math.sin(t*51)*.03*Math.exp(-7*t))*(1-ease(bounded((t-.46)/.41)));
      if(t>.87) {
        this.stage='play';this.door=0;this.elapsed=0;
        SFX.play('boing');this.bad.shock=.9;this.bad.focus=1.3;this.bad=null;
        $('close').disabled=false;
      }
    } else if(this.stage==='win') {
      if(t>.12&&!this.chimed){this.chimed=true;SFX.play(this.index===STOPS.length-1?'end':'win')}
      if(t>.76&&!this.dialog)this.show('result');
    }
    const dynamic=this.quiet<2.2||this.drag||this.stage!=='play';
    if(dynamic) {
      for(const a of this.world.bodies) {
        const k=a.inside||a.held?1:a.slot;
        a.visual+=(k-a.visual)*.27;
        if(!a.inside&&!a.held) {
          a.x+=(a.homeX-a.x)*.263;a.y+=(a.homeY-a.y)*.263;
        }
      }
      this.world.step();
    }
    for(const a of this.world.bodies){
      a.focus=Math.max(0,a.focus-dt);a.impact=Math.max(0,a.impact-dt);
      if(a.inside&&this.stage==='close')this.peak=Math.max(this.peak,a.pressure);
    }
    if(this.drag?.moved&&this.drag.a.inside&&this.time>this.creakAt) {
      const strain=Math.max(...this.world.bodies.map(a=>a.pressure));
      if(strain>.26&&Math.hypot(this.drag.a.vx,this.drag.a.vy)>85) {
        this.creakAt=this.time+.26;SFX.play('squeeze',strain);
      }
    }
    for(const p of this.particles){
      p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=660*dt;p.angle+=dt*8;
    }
    this.particles=this.particles.filter(p=>p.t<p.life);
    if(this.bubble&&this.bubble.end<=this.time)this.bubble=null;
  }
  mood(a) {
    if(this.stage==='win')return 'joy';
    if(a===this.bad)return 'squish';
    if(a.held)return 'air';
    if(a.pressure>.57)return 'squish';
    if(a.impact>.24||a.shock>.63)return 'shock';
    if(a.pressure>.29||this.stage==='close'&&a.inside)return 'tense';
    if(this.drag?.moved&&a.inside)return 'shock';
    if(!a.inside&&a.name==='tang')return 'smile';
    return 'rest';
  }
  draw() {
    const g=this.fg,b=this.floor,l=this.l,t=this.time;
    for(const c of [g,b]){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
      c.setTransform(l.k,0,0,l.k,l.ox,l.oy);c.lineJoin='round';c.lineCap='round';
    }
    const order=this.ordered(),outside=order.filter(a=>!a.inside);
    if(this.drag?.moved) {
      const good=this.drag.a.inside;
      b.save();b.setLineDash([10,9]);b.lineDashOffset=-t*43;
      Station.rounded(b,-255,7,510,305,24,good?'#bdfb7a16':'#ffca4f14',good?'#a5ff8f':'#ffe773',4.5);b.restore();
    }
    if(this.index===0&&this.moves===0&&!this.drag?.moved&&this.stage==='play'){
      Station.arrow(b,-3,144,t);
    }
    Station.rails(b,this.world.rails);
    this.render.begin(l);
    if(this.bad)order.push(order.splice(order.indexOf(this.bad),1)[0]);
    for(const a of order) {
      Station.grounding(b,a,a.visual);
      let aim=this.drag?.moved?this.drag.a.x:(this.cursor?.x??0);
      const look=clamp(Math.round((aim-a.x)/58),-1,1);
      this.render.paint(a,{time:t,scale:a.visual,mode:this.mood(a),look,
        clip:this.door>.07&&a.inside,pin:a===this.bad&&a.inside?this.pinch(a):null,
        focus:a.focus>0||a===this.hover&&!this.drag,pixel:l.k});
    }
    Station.doors(g,this.art,this.door,this.stage,t);
    if(this.bubble){
      Station.balloon(g,0,this.stage==='jam'?46:48,this.bubble.text,0,20,'#fff0ba');
    }else if(this.stage==='play'&&!this.drag?.moved){
      if(!this.moves&&(this.index===0||this.index===1)&&outside.length===1) {
        const a=outside[0],sx=clamp(a.width*a.visual*.5+96,127,l.w*.5-99);
        const sy=a.y-67+Math.sin(t*3.5)*3.5;
        if(this.index===0)Station.balloon(g,-sx,sy,'拉我一把！',1,21);
        else Station.balloon(g,0,284+Math.sin(t*3.5)*3,'轻点行李箱，让它转个身',0,18);
      }
    }
    if(!outside.length&&!this.drag?.moved) {
      if(this.chiefAt===null)this.chiefAt=t;
      const wrong=this.badMove===this.moves;
      const quips=['关门试试！','下一班也一样挤。','请收好你的肚子。','别看我，我走路。','下一站，带薪呼吸。'];
      let text=this.advice?quips[this.advice%quips.length]:wrong?'转一转，换个位置！':this.index===0?'人齐啦，关门！':'齐了！关门发车！';
      if(this.stage==='close')text='都收一收！';
      if(this.stage==='win')text='准予超载！';
      this.chiefArea=Station.chief(g,this.art,l,text,t-this.chiefAt,t,wrong,SFX.speaking);
    }else{this.chiefAt=null;this.chiefArea=null;this.advice=0}
    for(const p of this.particles) {
      g.save();g.translate(p.x,p.y);g.rotate(p.angle);
      g.globalAlpha=1-Math.pow(p.t/p.life,2);
      if(p.kind==='confetti')Station.rounded(g,-p.size/2,-4,p.size,12,2,p.color);
      else if(p.kind==='spark')Station.shine(g,0,0,p.size*1.6,'#ffed62');
      else Toys.ellipse(g,0,0,p.size,p.size*.53,'#fffcdd');
      g.restore();
    }
  }
  pinch(a) {
    const t=this.elapsed;
    const w=(a.right-a.left),h=a.bottom-a.top;
    const k=this.stage==='close'?ease(bounded((t-.605)/.16)):1-ease(bounded((t-.381)/.37));
    const gap=(1-this.jamAt)*520;
    const squeeze=clamp(gap*1.1/w,1-.58*a.soft,.92);
    const bounce=this.stage==='jam'?Math.sin(t*38)*Math.exp(-4*t):0;
    return {x:a.x*(1-k)+k*7*bounce,y:a.y+(157-a.y)*k+4*bounce,
      sx:1-(1-squeeze)*k-.045*bounce,
      sy:1+(Math.min(310/h,1+(1-squeeze)*.59)-1)*k+.052*bounce};
  }
  frame(now) {
    const dt=Math.min(.075,Math.max(0,(now-this.last)/1000));
    this.last=now;
    if(!this.dialog&&!document.hidden) {
      this.time+=dt;this.acc+=dt;
      while(this.acc>=STEP){this.update(STEP);this.acc-=STEP}
      if(this.quiet<2||this.drag||this.stage!=='play'||now-(this.painted||0)>32) {
        this.draw();this.painted=now;
      }
      SFX.ambient();
    }
    requestAnimationFrame(t=>this.frame(t));
  }
  hideDialog() {
    SFX.cancel();$('shade').hidden=true;this.dialog=null;
    $('hud').inert=false;
    $('close').disabled=false;
  }
  show(kind) {
    this.cancelDrag();
    this.dialog=kind;
    const paper=$('paper'),last=this.index===STOPS.length-1;
    $('hud').inert=true;
    $('shade').hidden=false;
    const heading=t=>'<h2 id="heading">'+t+'</h2>';
    paper.className=kind;
    let html='<div class="lineName">早 八 号 线</div>';
    if(kind==='menu') {
      html+=heading('选择车站')+'<div class="grid">';
      STOPS.forEach((s,i)=>{
        const locked=i>this.save.passed;
        html+='<button type="button" data-index="'+i+'" '+(locked?'disabled':'')+' class="'+(i===this.index?'here ':'')+(i<this.save.passed?'done':'')+'"><b>'+two(i+1)+'</b><span>'+s.name+'</span>'+(this.save.records[i]?'<small>最佳 '+this.save.records[i]+' 步</small>':'')+'</button>';
      });
      html+='</div><p class="note">已通关 '+this.save.passed+' / '+STOPS.length+' 站</p><button class="primary" data-do="back">回到车厢</button>';
    }else if(kind==='hint') {
      html+=heading('站长提示')+'<p class="advice">'+this.stop.hint+'</p><p>拖进车厢，轻点转动 90°。<br>摆不下时，可以先拖回站台。</p><button class="primary" data-do="back">再试试看</button>';
    }else{
      const riders=this.world.bodies.filter(a=>a.living).length;
      const pct=100+Math.round(this.peak*66+this.world.bodies.length*3);
      const crest='<svg viewBox="0 0 44 44" width="26" height="26" aria-hidden="true"><rect fill="#ffda5e" x="1" y="1" width="42" height="42" rx="21"/><rect x="10" y="8" width="24" height="24" rx="6" fill="#1a4255"/><rect x="13.5" y="12" width="17" height="9" rx="2" fill="#ffda5e"/><path d="M17 31l-4 5m14-5 4 5" stroke="#1a4255" stroke-width="3" stroke-linecap="round"/><circle cx="16.5" cy="26" r="2" fill="#ffda5e"/><circle cx="27.5" cy="26" r="2" fill="#ffda5e"/></svg>';
      const stamp=last?'全勤<br>认证':this.misses?'特批<br>发车':'准予<br>超载';
      const serial=two(this.index+1)+' / '+STOPS.length;
      html='<div class="ticketTop">'+crest+'<span>早八号线 · 乘车凭证</span><b>'+serial+'</b></div>'+
        '<div class="arrival"><img src="art/chief0.webp" alt=""><div class="stationText">'+
        '<div class="ticket">第 '+two(this.index+1)+' 站 · '+this.stop.name+'</div>'+heading(last?'全线通关！':'车门已关闭')+
        '</div><b class="cancelSeal">'+stamp+'</b></div>'+
        '<div class="stats"><div>实际载客<b>'+riders+' 位</b></div><div>拥挤指数<b>'+pct+'%</b></div><div>本次挪动<b>'+this.moves+' 次</b></div></div>'+
        '<div class="bulletin"><button type="button" id="listen" data-do="listen" aria-label="播放或停止本站播报">'+
        '<i class="voiceBars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i>本站播报</button>'+
        '<p>'+this.stop.bulletin+'</p></div>';
      if(last)html+='<div class="complete">全线 '+STOPS.length+' 站，打卡成功！</div>';
      if(this.volatile)html+='<p class="note">当前浏览器只保留本次游玩的进度。</p>';
      html+='<div class="actions"><button class="replay" data-do="retry"><svg viewBox="0 0 26 26" width="20" height="20"><path d="M6 8a9 9 0 1 1-1 9M5 3v6l6-1"/></svg>再玩一次</button>'+
        '<button class="primary" data-do="'+(last?'all':'next')+'">'+(last?'回到始发站':'下一站 ›')+'</button></div>';
    }
    paper.innerHTML=html;paper.scrollTop=0;
    paper.querySelector('.primary')?.focus({preventScroll:true});
    if(kind==='result'&&this.save.sound)this.readTicket();
  }
  readTicket() {
    const button=$('listen');
    if(SFX.speaking) {
      SFX.cancel();button.classList.remove('playing');return;
    }
    if(!this.save.sound){this.sound(true);this.persist()}
    SFX.unlock();
    button.classList.add('playing');
    SFX.announce(this.index,()=>button.classList.remove('playing'));
  }
  restart(i=this.index) {
    SFX.unlock();SFX.play('start');this.chimed=false;
    this.start(i);
  }
  events() {
    addEventListener('resize',()=>this.resize());
    addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('blur',()=>this.cancelDrag());
    document.addEventListener('visibilitychange',()=>SFX.quiet(document.hidden));
    const p=this.players;
    p.addEventListener('pointerdown',e=>this.press(e));
    p.addEventListener('pointermove',e=>this.move(e));
    p.addEventListener('pointerup',e=>this.release(e));
    p.addEventListener('pointercancel',()=>this.cancelDrag());
    p.addEventListener('lostpointercapture',e=>{if(this.drag?.id===e.pointerId)this.cancelDrag()});
    p.addEventListener('pointerleave',()=>{if(!this.drag){this.cursor=null;this.hover=null}});
    p.addEventListener('webglcontextlost',e=>e.preventDefault());
    p.addEventListener('webglcontextrestored',()=>{this.render=Toys.init(p,this.art);this.draw()});
    // Some touch browsers suppress the synthetic click just after a drag.
    $('hud').addEventListener('touchend',e=>{
      const button=e.target.closest('button');
      if(!button||button.disabled||e.changedTouches.length!==1)return;
      const {clientX,clientY}=e.changedTouches[0];
      if(!button.contains(document.elementFromPoint(clientX,clientY)))return;
      e.preventDefault();
      button.click();
    },{passive:false});
    $('undo').onclick=()=>this.undo();
    $('close').onclick=()=>{SFX.unlock();this.attempt()};
    $('sound').onclick=()=>{this.sound(!this.save.sound);SFX.unlock();SFX.play('pop');this.persist()};
    $('reset').onclick=()=>this.restart();
    $('station').onclick=()=>{if(this.stage==='play'){SFX.unlock();SFX.play('pop');this.show('menu')}};
    $('hint').onclick=()=>{if(this.stage==='play'){SFX.unlock();SFX.play('pop');this.show('hint')}};
    $('shade').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn) {
        if(e.target===$('shade')&&this.dialog!=='result')this.hideDialog();
        return;
      }
      SFX.unlock();
      if(btn.dataset.index!=null){this.restart(+btn.dataset.index);return}
      switch(btn.dataset.do) {
        case 'listen':this.readTicket();break;
        case 'retry':this.restart();break;
        case 'all':this.restart(0);break;
        case 'next':this.restart(this.index+1);break;
        case 'back':SFX.play('pop');this.hideDialog();break;
      }
    };
    addEventListener('keydown',e=>{
      if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key==='Escape'){
        if(this.dialog&&this.dialog!=='result')this.hideDialog();
        else this.cancelDrag();
        return;
      }
      if(this.dialog)return;
      SFX.unlock();
      if(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();this.attempt()}
      if(e.code==='KeyR')this.restart();
      if(e.code==='KeyZ')this.undo();
      if(e.code==='KeyQ'||e.code==='KeyE')this.rotate(this.drag?.a||this.hover||this.focus,e.code==='KeyQ'?-1:1);
    });
  }
}
let ride;
Toys.load().then(art=>{ride=new Commute(art)}).catch(err=>{
  $('loading').querySelector('span').textContent='请把游戏文件放在同一目录后重新打开';
  console.error(err);
});
