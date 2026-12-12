(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), dial = $('scale'), book = $('book');
  const audio = Soundstage;
  const script = InterviewScript, rules = InterviewRules;
  const count = n => String(n).padStart(2,'0');
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ledgerKey = 'tomorrow-off.v1';
  const full = script.rounds.length;
  const endingsCount = Object.keys(script.endings).length;
  const storage = (() => {
    let data = { unlocked:[], muted:false, previous:[], records:{} };
    let writable = true;
    try {
      const stored = localStorage.getItem(ledgerKey);
      if (stored) data = { ...data, ...JSON.parse(stored) };
    } catch {writable = false;}
    return {
      data,
      available:()=>writable,
      save() {
        try {localStorage.setItem(ledgerKey,JSON.stringify(data));}
        catch {writable=false;}
      }
    };
  })();
  const history = storage.data;
  const game = {
    phase:'play', index:0, deck:[], log:[], extra:0, question:null, spec:null,
    position:15, mood:'boss', elapsed:0, touched:false, frame:null,
    blockedUntil:0, kind:'', loss:null, flipTime:0, attempt:0
  };
  const motion = new Map();
  let dragging = null, held = 0, pressedFrame = null, speakingPointer = null, lastFrame = performance.now();
  let lastMoodSound = 0, lastTick = 0, keyElapsed = 0, lastPosition = 0;
  let autoTime = 0, modeBeforeDialog = 'play', openMenu = '', anchor;
  let tabNavigation = false;
  function phase(name) {
    game.phase = name;
    if (name === 'play') $('prompt').textContent = game.index<2 ? '拖动推杆，看到拇指再回答。' : '心跳会带偏指针，等他竖起拇指再按。';
    if (name === 'passed') $('prompt').textContent = '额外承诺 × '+game.extra+'　·　点击查看面试记录';
    if (name === 'lost') $('prompt').textContent = '面试已终止';
    stage.dataset.phase = name;
    if (name !== 'play') releaseControls();
    $('say').disabled = name !== 'play' && name !== 'passed';
    dial.tabIndex = name === 'play' ? 0 : -1;
  }
  function releaseControls() {
    if (dragging !== null && dial.hasPointerCapture(dragging)) dial.releasePointerCapture(dragging);
    dragging = null; held = 0; keyElapsed = 0; pressedFrame = null; speakingPointer = null;
    $('say').classList.remove('pressed');
  }
  function tween(node, frames, ms, options = {}) {
    if (reduced.matches) return;
    if (motion.has(node)) motion.get(node).cancel();
    const animation = node.animate(frames, {
      duration:ms,easing:'cubic-bezier(.2,.76,.27,.99)',...options
    });
    motion.set(node,animation);
    animation.onfinish = () => {
      if (motion.get(node) === animation && options.fill !== 'forwards') motion.delete(node);
    };
    return animation;
  }
  function clearMotion() {
    motion.forEach(a=>a.cancel());
    motion.clear();
  }
  function soundDisplay() {
    $('audio').querySelector('use').setAttribute('href',history.muted?'#i-off':'#i-on');
    $('audio').setAttribute('aria-label',history.muted?'开启声音':'关闭声音');
    $('audio').title = (history.muted?'开启':'关闭')+'声音  M';
  }
  function toggleAudio() {
    history.muted = !history.muted;
    audio.enabled(!history.muted);
    soundDisplay();storage.save();
    if (!history.muted) audio.cue('yes');
  }
  function announce(text) {
    $('announce').textContent = text;
  }
  const readings = {
    boss:['观察中','等你开口','贾总监双手交叠，等你回答'],
    cold:['眉头紧锁','太实在了，往右调 →','贾总监皱着眉头，你太诚实了'],
    yes:['竖起拇指','他信了！现在回答','贾总监竖起拇指，他相信了'],
    caught:['镜片泛红','← 往左调，演过了','贾总监推了推发红的眼镜，看穿了你的谎言'],
    shock:['信号中断','下班铃响了','贾总监吓得眼镜都掉了']
  };
  function showRadar(text, sub) {
    $('reading').textContent = text;
    $('advice').textContent = sub;
  }
  function pose(next, force=false) {
    if (game.mood === next && !force) return;
    game.mood = next;
    stage.dataset.mood = next;
    const [text,sub,alt] = readings[next];
    showRadar(text, sub);
    $('director').setAttribute('aria-label',alt);
    announce(text+'，'+sub);
    if (next === 'boss' || next === 'shock') return;
    const sequence = {
      cold:[{scale:'1.014',rotate:'-1.3deg'},{scale:'.983',rotate:'.65deg'},{scale:'1',rotate:'0deg'}],
      yes:[{scale:'1.015 .966'},{scale:'1.012 1.03'},{scale:'1'}],
      caught:[{scale:'1.1',rotate:'1.5deg'},{scale:'1',rotate:'0deg'}]
    };
    tween($('director'),sequence[next],next==='caught'?238:290);
    const now = performance.now();
    if (!force && (next === 'yes' || now > lastMoodSound + 160)) {
      audio.cue(next==='caught'?'red':next);
      lastMoodSound = now;
    }
  }
  function speech(text, reply=false) {
    const node = $('question');
    node.innerHTML = text;
    const length = Math.max(...text.split('<br>').map(row=>row.replace(/<[^>]*>/g,'').length));
    node.style.fontSize = length > 11 ? '.88em' : length > 10 ? '.95em' : '';
    $('count').textContent = count(game.index+1);
    [...$('progress').children].forEach((mark,i)=>{
      mark.className = i < game.index || (reply && i === game.index && game.phase==='passed')
        ? 'done' : i === game.index ? 'on' : '';
    });
    tween($('speech'),[{scale:'.7',opacity:0},{scale:'1.028',opacity:1,offset:.72},{scale:'1',opacity:1}],282);
  }
  function memo(title, line, sign) {
    $('memoTitle').textContent=title;
    $('memo').innerHTML=line;
    $('signs').textContent=sign;
    $('pad').setAttribute('aria-label',title+'。'+$('memo').innerText+'。'+sign+'。查看小抄与承诺记录');
  }
  function roundNote() {
    const costs = '额外承诺 × '+game.extra;
    switch (game.index) {
      case 0:
        memo('面试小抄','拖动推杆改口。<br>等他<em>竖起拇指</em>，<br>再按<em>「回答」</em>。','真话出局');
        break;
      case 1:
        memo('前任留条','他点头时，<br>试试<em>往左一点</em>。<br>少答应点事！',costs);
        break;
      case 2:
        memo('手心出汗','心跳带偏指针。<br>看到<em>拇指</em>，<br>抓紧按回答！',costs);
        break;
      case 3:
        memo('别急着签','同样竖拇指，<br><em>靠左</em>那句，<br>能留点余地。',costs);
        break;
      case 4:
        memo('稳住呼吸','先把话调好。<br>等他<em>竖拇指</em>，<br>一击即中！',costs);
        break;
      case 5:
        memo('最后一问','他说没录音。<br>红灯<em>一直亮着</em>。<br>字字都算数。',costs);
        break;
    }
  }
  function renderDraft(text, animate) {
    const out = $('response');
    out.textContent=text;
    out.classList.toggle('long',text.length>22);
    if (animate) tween(out,[{translate:'0 12%',opacity:.6},{translate:'0 0',opacity:1}],125);
  }
  function redraw(force=false) {
    const frame = rules.read(game.spec,game.position,game.elapsed);
    if (!game.touched) frame.mood='boss';
    const nextText = force || !game.frame || game.frame.tier !== frame.tier;
    const nextMood = force || !game.frame || game.frame.mood !== frame.mood;
    if (force || game.position !== lastPosition) {
      dial.style.setProperty('--val',game.position+'%');
      dial.setAttribute('aria-valuenow',String(Math.round(game.position)));
      lastPosition = game.position;
    }
    if (game.spec.swing) dial.style.setProperty('--live',frame.live+'%');
    if (nextText) {
      const line = game.question.answers[frame.tier];
      renderDraft(line,!force);
      if (!force) audio.cue('type');
    }
    if (nextMood || nextText) {
      pose(frame.mood,force);
      const [read,tip] = readings[frame.mood];
      dial.setAttribute('aria-valuetext',game.question.answers[frame.tier]+'，'+read+'，'+tip);
      if (frame.mood==='yes') {
        $('tuneTip').textContent = frame.extra?'这句会写进合同':'这句留了余地';
        $('draftName').textContent = '拟答';
      } else {
        $('tuneTip').textContent=game.spec.swing?'等他竖起拇指':'←　拖动推杆　→';
      }
    }
    game.frame = frame;
  }
  function tune(value) {
    if (game.phase!=='play' || book.open) return;
    const first = !game.touched;
    if (pressedFrame) return;
    game.touched = true;
    game.position = clamp(value,0,100);
    const newClick = Math.floor(game.position/3);
    if (lastTick!==newClick) audio.cue('tick');
    lastTick=newClick;
    if (first && game.spec.swing) stage.classList.add('moving');
    redraw();
  }
  function openRound() {
    phase('play');
    stage.classList.remove('moving');
    if (game.index===full-1) game.deck[game.index]=script.last(game.extra);
    game.question=game.deck[game.index];
    game.spec=rules.setup(game.index,game.question);
    game.elapsed=0;game.position=15;game.touched=false;game.frame=null;
    $('pupils').style.transform='';
    $('bargain').innerHTML=game.extra?'手先拿开。<br><em>合同可以重签！</em>':'手先拿开。<br><em>双休可以谈！</em>';
    $('draftName').textContent='拟答';
    $('action').textContent='回答';
    $('say').setAttribute('aria-label','说出当前回答');
    $('seal').textContent='通过';
    $('price').textContent='';
    speech(game.question.question);roundNote();redraw(true);
    audio.setTrack('office',game.index);
    if (game.index>0) audio.cue('page');
    lastFrame=performance.now();
  }
  function start() {
    clearMotion();releaseControls();
    $('ending').hidden=true;
    $('world').inert=false;$('keys').inert=false;
    $('cut').setAttribute('aria-hidden','true');
    $('skip').tabIndex=-1;
    $('smash').classList.remove('pressed');
    $('shrapnel').getContext('2d').clearRect(0,0,$('shrapnel').width,$('shrapnel').height);
    const previous = history.previous.map(name=>({name}));
    game.deck=script.deal(previous);
    history.previous=game.deck.map(q=>q.name);
    game.log=[];game.extra=0;game.index=0;game.loss=null;game.kind='';
    game.blockedUntil=0;game.attempt++;
    $('achievements').textContent=history.unlocked.length+'/'+endingsCount;
    openRound();
    if (game.attempt>1) {
      audio.cue('page');
      tween(world,[{opacity:.35,scale:'1.08'},{opacity:1,scale:'1'}],375);
      dial.focus({preventScroll:true});
    }
  }
  function seal(text,detail) {
    $('seal').textContent=text;$('price').textContent=detail;
    tween($('seal'),[{scale:'1.85',opacity:0},{scale:'.94',opacity:1,offset:.67},{scale:'1',opacity:1}],230);
  }
  function pass(frame) {
    const q=game.question;
    const [label,reply,line]=q.deals[Number(frame.extra)];
    game.extra+=Number(frame.extra);
    game.log.push({topic:q.name,answer:q.answers[frame.tier],label,extra:frame.extra,line});
    phase('passed');game.blockedUntil=performance.now()+320;
    audio.cue('stamp');
    pose('yes',true);showRadar('通过测试',frame.extra?'已追加合同条款':'成功留了一手');
    speech(reply,true);
    $('draftName').textContent='后果';
    renderDraft(line,true);
    $('action').textContent=game.index===full-1?'看合同':'下一问';
    $('say').setAttribute('aria-label',$('action').textContent);
    memo('面试记录','第 '+count(game.index+1)+' 问<br><em>'+label+'</em><br>'+(frame.extra?'自愿，已签字。':'口头约定。'),'额外承诺 × '+game.extra);
    seal('通过',label+'　·　'+(frame.extra?'写进合同':'留有余地'));
    announce('通过测试。'+line+'。按回车'+$('action').textContent);
  }
  function lose(frame) {
    const honest=frame.live<game.spec.min;
    phase('lost');game.blockedUntil=performance.now()+350;
    audio.setTrack('fail');audio.cue('fail');
    game.loss = { live:frame.live, spec:game.spec, reply:game.question.retorts[honest?0:1],
      answer:game.question.answers[frame.tier], honest };
    pose(honest?'cold':'caught',true);
    showRadar(honest?'真话警报':'谎言穿帮','本次面试已终止');
    speech(honest?'你说了<em>真话</em>。<br>这就很难办了。':'我干了这么多年，<br>也没你<em>敢编</em>。',true);
    seal(honest?'太诚实':'太假了',honest?'没达到最低奉承标准。':'演得太满，被他识破了。');
    $('draftName').textContent='口供';$('action').textContent='出局';
    tween(world,[{translate:'0 0'},{translate:'-.75% .62%'},{translate:'.8% -.55%'},{translate:'0 0'}],230);
    autoTime=0;lastFrame=performance.now();
  }
  function answer(snapshot) {
    if (book.open || performance.now() < game.blockedUntil) return;
    if (game.phase==='passed') {
      if (game.index===full-1) return finish(rules.ending(game.extra));
      game.index++;openRound();
      game.blockedUntil=performance.now()+220;
      return;
    }
    if (game.phase!=='play') return;
    const current = snapshot || game.frame;
    const good = current.live>=game.spec.min && current.live<=game.spec.max;
    if (good) pass(current); else lose(current);
  }

  // 桌面的推杆、夹板、显像管各自飞出，纸页按角速度翻滚。
  let scraps = [];
  function toss() {
    const sparse = innerWidth < 640;
    const clauses = game.log.filter(x=>x.extra).map(x=>x.topic.slice(0,2));
    const labels=['自愿','双休','年假','同意','作废','收到',...clauses];
    scraps = Array.from({length:sparse?30:49},(_,i)=>{
      const paper=i%4;
      const left=Math.random()<.5;
      return {
        x:.12+Math.random()*.76, y:.6+Math.random()*.18,
        vx:(left?-1:1)*(.13+Math.random()*.57), vy:-.92-Math.random()*1.45,
        delay:.18+Math.random()*.28, g:1.39+Math.random()*2.5,
        angle:Math.random()*Math.PI, turn:(Math.random()-.5)*12,
        roll:(Math.random()-.5)*16, curl:Math.random()*3, size:.031+Math.random()*.075,
        type:i%13===0?'badge':paper===0?'chip':paper===1?'strip':'paper',
        label:labels[i%labels.length],
        shade:['#ffe9ac','#e9bd6e','#fff5ce','#e44a1d','#f4dd9c'][i%5]
      };
    });
  }
  function debris(sec) {
    const view=$('shrapnel'), ctx=view.getContext('2d');
    const w=view.width,h=view.height;
    ctx.clearRect(0,0,w,h);
    if (reduced.matches) return;
    for (const piece of scraps) {
      const t=sec-piece.delay;
      if (t<=0) continue;
      const a=piece.angle+t*piece.turn, flip=Math.cos(t*piece.roll+piece.curl);
      const x=(piece.x+piece.vx*t*.84)*w;
      const y=(piece.y+piece.vy*t+piece.g*t*t*.5)*h;
      const s=w*piece.size*(.47+1.18*t);
      if (y>h+s||x<-s||x>w+s||y<-s) continue;
      ctx.save();
      const center = Math.hypot((x/w-.5)*1.7,y/h-.31);
      ctx.globalAlpha = Math.min(1,.16+center*3.15,Math.max(0,2.46-sec));
      ctx.translate(x,y);ctx.rotate(a);
      ctx.scale(s,s*(Math.abs(flip)*.97+.05));
      if (piece.type==='chip') {
        ctx.fillStyle=piece.shade;ctx.fillRect(-.08,-.07,.16,.37);ctx.restore();continue;
      }
      ctx.strokeStyle='#22180e';ctx.lineWidth=.019;
      if (piece.type==='strip'){
        ctx.fillStyle=piece.shade;
        ctx.beginPath();ctx.moveTo(-.11,-.55);ctx.lineTo(.14,-.44);ctx.lineTo(.03,.36);
        ctx.lineTo(-.13,.58);ctx.lineTo(-.07,-.07);ctx.closePath();ctx.fill();ctx.stroke();
      } else {
        const id=piece.type==='badge';
        ctx.fillStyle=flip<0?'#c79954':id?'#fff2cd':piece.shade;
        ctx.beginPath();
        ctx.moveTo(-.37,-.47); ctx.lineTo(.32,-.5);
        ctx.lineTo(.38,.36);ctx.lineTo(.23,.47);
        ctx.quadraticCurveTo(-.07,.5+.09*Math.sin(t*9),-.39,.48);
        ctx.lineTo(-.35,0);ctx.closePath();ctx.fill();ctx.stroke();
        if (id) {
          ctx.fillStyle='#135142';ctx.fillRect(-.35,-.45,.67,.22);
          ctx.fillStyle='#ba3216';ctx.fillRect(-.24,-.15,.24,.29);
        } else {
          ctx.fillStyle='#442918';ctx.fillRect(-.27,-.32,.42,.045);
          for(let j=0;j<6;j++)ctx.fillRect(-.27,-.2+j*.09,.42+(j%3)*.05,.012);
        }
        ctx.rotate(-.15);ctx.strokeStyle='#bc2c16';ctx.lineWidth=.022;ctx.strokeRect(-.13,.065,.46,.25);
        ctx.fillStyle='#bc2c16';ctx.scale(.01,.01);ctx.font='bold 18px sans-serif';ctx.fillText(piece.label,-8,26,38);
      }
      ctx.restore();
    }
  }
  function launch(node, x, y, z, spin, twist, delay, duration) {
    const rows = Array.from({length:13},(_,i)=>{
      const t=i/12;
      return {transform:'translate3d('+(x*t)+'cqw,'+(y*t+58*t*t)+'cqh,'+(z*t)+'cqw) rotateZ('+
        (spin*t)+'deg) rotateX('+(twist*t)+'deg)',opacity:t>.9?0:1};
    });
    const initial=getComputedStyle(node).transform;
    if (initial!=='none') rows[0].transform=initial;
    tween(node,rows,duration,{delay,easing:'linear',fill:'forwards'});
  }
  function flip() {
    if (!['play','passed','lost'].includes(game.phase) || book.open) return;
    phase('flip');game.flipTime=0;lastFrame=performance.now();
    audio.setTrack('flip');audio.cue('flip');
    $('smash').classList.add('pressed');
    $('world').inert=true;$('keys').inert=true;
    $('cut').setAttribute('aria-hidden','false');$('skip').tabIndex=0;
    pose('shock',true);toss();
    announce('你掀翻了桌子。下班铃响了。');
    if (reduced.matches) {
      $('impact').style.opacity='1';return;
    }
    tween($('director'),[
      {scale:'.93',translate:'0 2%'},{scale:'1.2',translate:'0 3.7%',offset:.21},
      {scale:'1.32',translate:'0 9%',rotate:'-2.6deg',offset:.51},{scale:'1.44',translate:'0 12%',rotate:'2.8deg'}],
      2360,{fill:'forwards',easing:'cubic-bezier(.24,.49,.22,.99)'});
    const flat = 'perspective(94cqw) translate3d(0,0,0) rotateX(0deg) rotateZ(0deg)';
    tween($('wood'),[
      {transform:flat},
      {transform:'perspective(94cqw) translate3d(0,2cqh,0) rotateX(3deg) rotateZ(0deg)',offset:.12},
      {transform:'perspective(94cqw) translate3d(-1cqw,-4cqh,21cqw) rotateX(34deg) rotateZ(-3deg)',offset:.29},
      {transform:'perspective(94cqw) translate3d(-2cqw,-28cqh,26cqw) rotateX(108deg) rotateZ(-6deg)',offset:.59},
      {transform:'perspective(94cqw) translate3d(4cqw,-150cqh,-6cqw) rotateX(211deg) rotateZ(-12deg)'}],
      909,{easing:'linear',fill:'forwards'});
    launch($('wires'),-37,-175,34,-99,183,144,847);
    launch($('machine'),-5,-175,36,16,157,173,765);
    launch($('meter'),78,-105,27,112,-64,131,976);
    launch($('pad'),-61,-128,39,-190,202,91,1024);
    launch($('smash'),53,-100,51,160,-60,187,743);
    tween(document.querySelector('.blink'),[{opacity:0},{opacity:.93,offset:.16},{opacity:0}],286,{delay:213});
    tween(document.querySelector('.speedlines'),[{opacity:0},{opacity:.92,offset:.23},{opacity:.49}],937,{delay:207,fill:'forwards'});
    tween($('bell'),[
      {scale:'2.1',opacity:0,rotate:'9deg'},{scale:'.92',opacity:1,rotate:'-6deg',offset:.4},
      {scale:'1.04',opacity:1,rotate:'1deg',offset:.68},{scale:'1',opacity:1,rotate:'0deg'}],
      305,{delay:1225,fill:'forwards'});
    tween($('impact'),[
      {opacity:0,scale:'3.1'},{opacity:1,scale:'.93',offset:.34},{opacity:1,scale:'1.05',offset:.46},
      {opacity:1,scale:'1'}],418,{delay:691,fill:'forwards'});
  }
  function receipt() {
    return '<div class="compact">'+game.log.map((item,i)=>
      '<span>'+count(i+1)+'　'+(item.extra?'<em>'+item.label+'</em>':item.label)+'</span>'
    ).join('')+'</div>';
  }
  function escapeStory() {
    const signed=game.log.filter(entry=>entry.extra);
    const undo = signed.length
      ? '写着“'+signed[0].label+'”的那页先飞了出去。你签下的 '+signed.length+' 条额外承诺，全部作废。'
      : game.log.length ? '你刚才小心保留的每一条退路，突然都通向了大门。'
        : '你一条承诺都没签。整栋楼却跟着你一起走了。';
    return '<p>'+undo+'</p><p>第二天，贾总监发来一份简历。</p><p><em>“请问您那边，周末真的能休息吗？”</em></p>';
  }
  function reviewLoss() {
    const {live,spec,answer,honest}=game.loss;
    const delta=Math.max(1,Math.ceil(honest?spec.min-live:live-spec.max));
    const direction=honest?'右':'左';
    const guide=spec.swing?'指针还在晃，等拇指出现再按。':'看到他竖起拇指再按。';
    return '<p class="recorded">你说过“'+answer+'”</p><div class="review-title"><b>第 '+count(game.index+1)+' 问　' +
      '<em>落点 '+ (Math.round(live*10)/10).toFixed(1)+'</em></b><b>可信区间 '+spec.min+' – '+spec.max+'</b></div>'+
      '<div class="snap"><i style="left:'+spec.min+'%;width:'+(2*spec.width)+'%"></i><b style="left:'+live+'%"></b></div>'+
      '<p>差了 <em>'+delta+'</em> 格，往<em>'+direction+'</em>调。'+guide+'</p>';
  }
  function finish(kind) {
    if (game.phase==='ending') return;
    const info=script.endings[kind];
    const fail=kind==='honest'||kind==='fake';
    game.kind=kind;
    phase('ending');game.blockedUntil=performance.now()+330;
    $('world').inert=true;$('keys').inert=true;
    $('skip').tabIndex=-1;$('cut').setAttribute('aria-hidden','true');
    $('impact').style.opacity='';
    const fresh=!history.unlocked.includes(kind);
    if(fresh) history.unlocked.push(kind);
    history.records[kind] = {
      passed:game.log.length,extra:game.extra,
      rows:fail?['你说“'+game.loss.answer+'”','贾总监说“'+game.loss.reply+'”'] :
        kind==='flip'? [game.extra?'已作废　'+game.log.filter(item=>item.extra).map(item=>item.label).join('、'):'零承诺，准点走人。','第二天，贾总监来问你们那儿招不招人。'] :
        game.log.map((item,i)=>count(i+1)+'　'+item.label+(item.extra?'　✓ 已签':'')),
    };
    storage.save();
    $('achievements').textContent=history.unlocked.length+'/'+endingsCount;
    $('documentTitle').textContent=fail?'不予录用通知书':kind==='flip'?'甲方淘汰通知书':'录用通知书';
    $('endingId').textContent=(fresh?'新结局 ':'结局 ') + info.id+' / '+count(endingsCount);
    $('chop').textContent=info.label;
    $('headline').textContent=info.name;
    $('story').innerHTML=(fail?'<blockquote>“'+game.loss.reply+'”</blockquote>':'')+'<p>'+info.line+'</p>';
    $('review').innerHTML=fail?reviewLoss():kind==='flip'?escapeStory():
      '<b>面试附件　</b>六问通过，额外承诺 <em>'+game.extra+'</em> 条。'+receipt();
    $('ending').classList.toggle('illustrated',!fail);
    $('finalArt').src='art/'+info.image+'.webp';
    $('finalArt').alt=info.alt;
    $('pullquote').textContent=info.caption;
    $('ending').dataset.kind=kind;
    $('ending').hidden=false;
    $('again').focus({preventScroll:true});
    if (kind!=='flip') {
      audio.setTrack('end');
      if(!fail) audio.cue(kind==='survivor'?'free':'contract');
    }
    tween($('report'),[{translate:'8% 114%',rotate:'-7deg'},{translate:'0 -2%',rotate:'1deg',offset:.74},{translate:'0 0'}],398);
    tween($('cover'),[{scale:'1.12'},{scale:'1'}],530);
    announce(info.name+'。'+info.line+'。按回车重新面试。');
  }

  function instructions() {
    return '<p>熬过 <em>六问</em> 就能拿到合同。左右拖动推杆改口，先看他的脸，再按「回答」。松开推杆不会提交。</p>'+
      '<div class="faces">'+[['cold','皱眉 · 太诚实','往右调 →'],['yes','竖拇指 · 他信了','现在按回答'],['caught','红镜片 · 太假','← 往左调']].map(
        ([img,title,tip])=>'<div><div class="sample"><img src="art/'+img+'.webp" alt=""></div><b>'+title+'</b><small>'+tip+'</small></div>'
      ).join('')+'</div>'+
      '<p>说真话或演过头都会直接出局。<em>第三问起</em>，心跳会带偏指针。按下回答的那一刻才算数。</p>'+
      '<p>他竖拇指时有两种说法。<em>靠左</em>的那句留有余地，另一句会往合同里添一条承诺。忍不住了，桌上还有那个红按钮。</p>'+
      '<p class="guide-keys">方向键 ← → 调整　·　回车或空格回答　·　X 掀桌　·　M 声音　·　Esc 收起</p>'+
      '<button type="button" id="logBtn">翻看刚才的承诺（'+game.log.length+'）</button>';
  }
  function archive() {
    return '<div class="archive">'+Object.entries(script.endings).map(([name,e])=>{
      const stamp='<i>NO. '+e.id+'</i>';
      if(!history.unlocked.includes(name)) {
        return '<div class="file-entry">'+stamp+'<b>未归档</b><p>'+e.hint+'</p></div>';
      }
      return '<button type="button" class="file-entry got'+(game.kind===name?' current':'')+
        '" data-view="'+name+'" aria-label="重温结局 '+e.name+'">'+stamp+
        '<span class="preview"><img src="art/'+e.image+'.webp" alt=""></span><b>'+e.name+'</b></button>';
    }).join('')+'</div>'+
      (storage.available()?'':'<p class="persistent-note">当前浏览器不允许本地保存，结局仅本次有效。</p>');
  }
  function readFile(name) {
    const entry=script.endings[name], record=history.records[name];
    audio.cue('page');openMenu='view';book.scrollTop=0;
    $('bookTitle').textContent=entry.id+'　'+entry.name;
    $('bookInner').innerHTML='<div class="case-file"><figure><img src="art/'+entry.image+'.webp" alt="'+entry.alt+
      '"><figcaption>'+entry.caption+'</figcaption></figure><div class="replay"><p>'+entry.line+
      '</p><div id="played"></div></div></div><button type="button" id="logBtn">← 回到结局档案</button>';
    if (record) {
      const block=$('played');
      const head=document.createElement('h3');
      head.textContent='上次记录　通过 '+record.passed+' 问　承诺 '+record.extra+' 条';
      block.append(head);
      for (const row of record.rows) {
        const detail=document.createElement('p');
        detail.textContent=row;
        block.append(detail);
      }
    }
    $('closeBook').focus({preventScroll:true});
  }
  function ledger() {
    return '<p>通过 '+game.log.length+' 问，额外承诺 <em>'+game.extra+'</em> 条。口头表态不算追加条款。</p>'+
      '<div class="ledger">'+(game.log.length?game.log.map((entry,i)=>
        '<p><b>'+count(i+1)+'　'+entry.label+'</b>'+(entry.extra?'<em>已写进合同</em>':'<span>口头约定</span>')+'</p>').join('')
        :'<p>这页还是空的。你还有退路。</p>')+
        '</div><button type="button" id="logBtn">翻回面试小抄</button>';
  }
  function openPage(page) {
    if (game.phase==='flip'||game.phase==='lost') return;
    if (!book.open) {
      releaseControls();
      modeBeforeDialog=game.phase;anchor=document.activeElement;
      book.showModal();audio.cue('page');audio.setTrack('paused');
    }
    openMenu = page;
    $('bookTitle').textContent=page==='files'?'结局档案　'+history.unlocked.length+'/'+endingsCount:page==='log'?'承诺记录':'面试小抄';
    $('bookInner').innerHTML=page==='files'?archive():page==='log'?ledger():instructions();
    $('resume').textContent=game.phase==='ending'?'返回通知书':'继续面试';
    book.scrollTop=0;$('closeBook').focus({preventScroll:true});
  }
  function leavePage() {
    book.close();openMenu='';
    audio.cue('page');
    if(modeBeforeDialog!=='ending') audio.setTrack('office',game.index);
    lastFrame=performance.now();
    if (tabNavigation && anchor && document.body.contains(anchor)) anchor.focus({preventScroll:true});
    else if (game.phase==='ending') $('again').focus({preventScroll:true});
    else if (game.phase==='play') dial.focus({preventScroll:true});
  }

  // 按下时锁住屏幕上刚刚显示的指针读数。移到按键外松开可以撤销。
  function unlock(e) {
    if (!history.muted && !e.target.closest?.('#audio')) audio.init();
  }
  window.addEventListener('pointerdown',e=>{tabNavigation=false;stage.classList.remove('by-key');unlock(e);},{capture:true});
  window.addEventListener('keydown',unlock,{capture:true});
  stage.addEventListener('pointermove',e=>{
    if(game.mood!=='boss' || game.phase!=='play' || reduced.matches || e.pointerType!=='mouse')return;
    const r=stage.getBoundingClientRect();
    const x=((e.clientX-r.left)/r.width-.5)*15;
    const y=((e.clientY-r.top)/r.height-.25)*5;
    $('pupils').style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  });
  stage.addEventListener('pointerleave',()=>{$('pupils').style.transform='';});
  const sayButton=$('say');
  sayButton.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary || sayButton.disabled) return;
    speakingPointer=e.pointerId;
    pressedFrame=game.frame;
    sayButton.setPointerCapture(speakingPointer);
    sayButton.classList.add('pressed');
  });
  function releaseAnswer(e) {
    if(e.pointerId!==speakingPointer) return;
    const snapshot=pressedFrame;
    pressedFrame=null; speakingPointer=null;
    sayButton.classList.remove('pressed');
    if(e.type==='pointerup' && sayButton.contains(document.elementFromPoint(e.clientX,e.clientY))) {
      answer(snapshot);
    }
  }
  sayButton.addEventListener('pointerup',releaseAnswer);
  sayButton.addEventListener('lostpointercapture',releaseAnswer);
  sayButton.addEventListener('pointercancel',releaseAnswer);
  sayButton.addEventListener('click',e=>{if(e.detail===0)answer();});
  $('smash').addEventListener('click',flip);
  $('again').addEventListener('click',()=>{if(performance.now()>=game.blockedUntil) start();});
  $('skip').addEventListener('click',()=>{if(game.phase==='flip')finish('flip');});
  $('files').addEventListener('click',()=>openPage('files'));
  $('shelf').addEventListener('click',()=>openPage('files'));
  $('help').addEventListener('click',()=>openPage('help'));
  $('motionNote').addEventListener('click',()=>openPage(game.log.length?'log':'help'));
  $('pad').addEventListener('click',()=>openPage(game.log.length?'log':'help'));
  $('audio').addEventListener('click',toggleAudio);
  $('bookInner').addEventListener('click',e=>{
    const file=e.target.closest('[data-view]');
    if (file) readFile(file.dataset.view);
    if(e.target.id==='logBtn'){
      audio.cue('page');
      openPage(openMenu==='view'?'files':openMenu==='log'?'help':'log');
    }
  });
  $('closeBook').addEventListener('click',leavePage);
  $('resume').addEventListener('click',leavePage);
  book.addEventListener('cancel',e=>{e.preventDefault();leavePage();});
  book.addEventListener('click',e=>{if(e.target===book)leavePage();});
  function slide(e) {
    const r=dial.getBoundingClientRect();
    tune((e.clientX-r.left)*100/r.width);
  }
  dial.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || game.phase!=='play' || pressedFrame) return;
    e.preventDefault();
    dragging=e.pointerId;
    dial.focus({preventScroll:true});dial.setPointerCapture(dragging);slide(e);
  });
  dial.addEventListener('pointermove',e=>{if (e.pointerId===dragging) slide(e);});
  dial.addEventListener('pointerup',e=>{
    if(e.pointerId!==dragging)return;
    slide(e);dial.releasePointerCapture(dragging);dragging=null;
  });
  dial.addEventListener('lostpointercapture',e=>{if(e.pointerId===dragging)dragging=null;});

  const directions = {ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1};
  document.addEventListener('keydown',e=>{
    if (e.altKey||e.ctrlKey||e.metaKey||e.isComposing) return;
    const key=e.code;
    if (key==='Tab'||key in directions) stage.classList.add('by-key');
    if (key==='Tab') tabNavigation=true;
    if (book.open) return;
    if (key==='KeyM') {if(!e.repeat)toggleAudio();return;}
    if (game.phase==='flip') {
      if (['Escape','Space','Enter','NumpadEnter'].includes(key)) {
        e.preventDefault();if(!e.repeat && game.flipTime>320) finish('flip');
      }
      return;
    }
    if (game.phase!=='ending') {
      if (key==='KeyX'&&!e.repeat) {flip();return;}
      if (key==='Slash'||key==='KeyH') {e.preventDefault();if(!e.repeat)openPage('help');return;}
      if (key in directions && game.phase==='play') {
        e.preventDefault();
        if(e.repeat) return;
        held=directions[key];keyElapsed=0;
        dial.focus({preventScroll:true});
        tune(game.position+held);return;
      }
      if (game.phase==='play' && (key==='Home'||key==='End')) {
        e.preventDefault();tune(key==='Home'?0:100);return;
      }
    }
    if (!['Space','Enter','NumpadEnter'].includes(key))return;
    if (tabNavigation && e.target.closest?.('button:focus-visible') && e.target!==$('say') && e.target!==$('again')) {
      if(e.repeat)e.preventDefault();return;
    }
    e.preventDefault();if(e.repeat) return;
    if (game.phase==='ending') {
      if(performance.now()>=game.blockedUntil)start();
    } else answer();
  });
  document.addEventListener('keyup',e=>{if (directions[e.code]===held)held=0;});
  window.addEventListener('blur',releaseControls);
  document.addEventListener('visibilitychange',()=>{
    releaseControls();lastFrame=performance.now();
    audio.freeze(document.hidden);
  });

  // 电子束扫描。每次采样在屏幕上留下一段衰减的轨迹。
  const tube=$('pulse'), pen=tube.getContext('2d');
  const motes=$('dust'), air=motes.getContext('2d');
  const colors={boss:'#7dffad',cold:'#ffce63',yes:'#70ff9d',caught:'#ff7952',shock:'#ff6847'};
  const dust=Array.from({length:57},()=>({
    x:Math.random(),y:Math.random(),speed:.005+Math.random()*.014,
    w:.4+Math.random()*1.7,a:.15+Math.random()*.49,
    phase:Math.random()*Math.PI*2
  }));
  function resize() {
    for(const el of [tube,motes,$('shrapnel')]){
      const r=(el===$('shrapnel')?stage:el).getBoundingClientRect();
      const pixel=Math.min(devicePixelRatio,el===tube?2.5:1.45);
      el.width=Math.max(1,Math.round(r.width*pixel));
      el.height=Math.max(1,Math.round(r.height*pixel));
    }
  }
  const spike=[[0,0],[.08,.01],[.15,.14],[.2,.04],[.25,.02],[.3,-.13],[.33,-.16],[.37,.97],[.405,-.51],[.44,.09],[.48,0],[.55,-.01],[.62,.24],[.68,.14],[.76,0],[1,0]];
  function signal(x) {
    const u=x-Math.floor(x);
    for(let i=1;i<spike.length;i++) {
      if(u>spike[i][0])continue;
      const [a,pa]=spike[i-1],[b,pb]=spike[i];
      return pa+(pb-pa)*(u-a)/(b-a);
    }
    return 0;
  }
  let sweep=0;
  function drawPulse(dt) {
    const w=tube.width,h=tube.height;
    const frequency = {cold:1.6,caught:1.93,yes:.93,boss:1.13,shock:0}[game.mood];
    const size = {cold:.36,caught:.46,yes:.43,boss:.45,shock:.02}[game.mood];
    if(!reduced.matches)sweep+=dt*.001*frequency;
    const color=colors[game.mood];
    const cycles=game.mood==='caught'?3.7:game.mood==='cold'?3.15:2.55;
    pen.clearRect(0,0,w,h);
    pen.save();pen.lineJoin='round';pen.lineCap='round';
    pen.beginPath();
    for(let x=0;x<=w;x+=1.45) {
      const u=x/w*cycles+sweep;
      const hum=Math.sin(u*70)*.017+Math.sin(u*27)*.027+Math.sin(u*6.28)*.045;
      const noise=game.mood==='caught'?Math.sin(u*127)*.073+Math.cos(u*10)*.12:0;
      const y=h*(.56-(signal(u)+hum+noise)*size);
      if(x===0)pen.moveTo(x,y);else pen.lineTo(x,y);
    }
    pen.strokeStyle=color;pen.lineWidth=Math.max(1.55,w*.007);
    pen.shadowColor=color;pen.shadowBlur=pen.lineWidth*3;pen.stroke();
    pen.shadowBlur=0;pen.globalAlpha=.65;pen.lineWidth*=.53;pen.strokeStyle='#f1ffe3';pen.stroke();
    pen.restore();
  }
  function drawDust(time) {
    const w=motes.width,h=motes.height,t=time*.001;
    air.clearRect(0,0,w,h);air.fillStyle='#ffe29d';
    for(const d of dust) {
      const x=((d.x+t*d.speed*.2)%1)*w + Math.cos(t*.33+d.phase)*w*.009;
      const y=((d.y+t*d.speed)%1)*h;
      const a=d.a*(.56+.44*Math.sin(t+d.phase));
      air.globalAlpha=a;air.beginPath();air.arc(x,y,d.w*w/1536,0,Math.PI*2);air.fill();
    }
  }
  let lastPaint=-100;
  function tick(now) {
    const elapsed=Math.max(0,now-lastFrame);
    const dt=Math.min(72,elapsed);
    lastFrame=now;
    if (!document.hidden && !book.open && game.phase!=='ending') {
      if (game.phase==='play') {
        if (held && !pressedFrame) {
          keyElapsed+=dt;
          if (keyElapsed>173) tune(game.position+dt*held*(keyElapsed>1030?.044:.027));
        }
        if (game.touched && game.spec.swing && !pressedFrame) {
          game.elapsed+=dt;redraw();
        }
      } else if (game.phase==='lost') {
        autoTime+=elapsed;
        if(autoTime>=1120)finish(game.loss.honest?'honest':'fake');
      } else if (game.phase==='flip') {
        game.flipTime+=elapsed;
        debris(game.flipTime/1000);
        if(game.flipTime>(reduced.matches?920:2880))finish('flip');
      }
      if (now-lastPaint>=32) {
        drawPulse(Math.min(76,now-lastPaint));
        if(!reduced.matches)drawDust(now);
        lastPaint=now;
      }
    }
    requestAnimationFrame(tick);
  }
  if(history.muted) audio.enabled(false);
  soundDisplay();
  start();resize();
  window.addEventListener('resize',resize,{passive:true});
  requestAnimationFrame(tick);
})();
