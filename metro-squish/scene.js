'use strict';
const Station = (() => {
  const {ellipse,stroke}=Toys;
  const {clamp}=Squish,TAU=2*Math.PI,ink='#12344c';
  function rounded(g,x,y,w,h,r,fill,edge,th=2) {
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
    if(edge){g.strokeStyle=edge;g.lineWidth=th;g.stroke()}
  }
  function letters(g,txt,x,y,size,col,border,thick=0) {
    g.font='1000 '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    if(thick){g.lineWidth=thick;g.strokeStyle=border;g.strokeText(txt,x,y)}
    g.fillStyle=col;g.fillText(txt,x,y);
  }
  function shine(g,x,y,r,col) {
    g.save();g.translate(x,y);g.scale(r,r);
    g.beginPath();g.moveTo(0,-1);
    for(let k=0;k<4;k++){g.quadraticCurveTo(.1,-.09,.78,0);g.rotate(Math.PI/2)}
    g.fillStyle=col;g.fill();g.restore();
  }
  function title(g,y,scale) {
    g.save();g.translate(0,y);g.scale(scale,scale);g.lineJoin=g.lineCap='round';
    const sty=[[-178,3,-.093,55],[-119,-3,.036,60],[-61,1,-.067,58],[-6,-4,.032,59],
      [52,-1,-.077,57],[114,-3,.045,61],[175,-1,-.036,59]];
    for(const [offset,width,color] of [[6,180,'#102941'],[1,174,ink],[0,110,'#163750'],[0,6,'#fff9df']]){
      for(let i=0;i<7;i++) {
        const [x,dy,rot,s]=sty[i];
        g.save();g.translate(x,dy+offset);g.rotate(rot);g.scale(s*.001,-s*.001);g.transform(1,0,.052,1,-521,-364);
        let col=color;
        if(width<100){col=g.createLinearGradient(0,823,0,-70);col.addColorStop(0,i>3?'#fff06c':'#fffef1');col.addColorStop(1,i>3?'#ffb71b':'#ffedc8')}
        g.strokeStyle=g.fillStyle=col;g.lineWidth=width;
        g.stroke(MARK[i]);g.fill(MARK[i]);g.restore();
      }
    }
    for(const k of [-1,1]){
      g.save();g.scale(k,1);
      for(const [x0,y0,x1,y1] of [[212,-14,222,-21],[216,-1,230,-3],[214,11,223,15]]){
        stroke(g,[[x0,y0],[x1,y1]],11,ink);stroke(g,[[x0,y0],[x1,y1]],5.4,'#ffdc47');
      }
      g.restore();
    }
    g.restore();
  }
  function layout(width,height,ratio) {
    const r=width/height, tall=r<.94, compact=!tall&&r<1.36;
    let w,h,top,head,logo,uiScale,toolRow,buttonY,buttonX,qy,qh,qw;
    if(tall) {
      w=Math.max(600,990*r);h=w/r;
      top=Math.min(305,Math.max(215,h*.198));
      head=-top+clamp((top-106)*.5,54,80);logo=-top*.304;
      uiScale=Math.min(1.24,(w-65)/425);
      toolRow=head;
      buttonX=w*.245;qw=w-52;
    } else if(compact) {
      h=754;w=h*r;top=174;head=-126;logo=-54;
      uiScale=.94;toolRow=head;buttonY=h-top-83;buttonX=w*.5-124;
      qy=462;qh=205;qw=w-408;
    } else {
      h=666;w=h*r;top=104;head=toolRow=-60;logo=-61;
      uiScale=Math.min(1.08,(w-502)/430);buttonY=h-top-85;
      buttonX=Math.min(685,w*.5-145);qy=440;qh=212;qw=Math.min(680,w-471);
    }
    const scale=width/w,k=scale*ratio;
    const css=getComputedStyle(document.documentElement);
    const inset=side=>(parseFloat(css.getPropertyValue('--safe-'+side))||0)/scale;
    const safeX=Math.max(inset('left'),inset('right'));
    if(tall) {
      top+=Math.max(0,inset('top')+uiScale*32+5-(top+head));
      const room=h-top-inset('bottom');
      buttonY=room-105;
      qh=clamp(room-609,115,332);
      qy=(room+191)/2;
    } else if(safeX>20) {
      const move=Math.max(0,buttonX+121+safeX-w*.5);
      buttonX-=move;
      qw-=move*2;
    }
    return {width,height,w,h,top,k,scale,safeX,dpr:ratio,ox:width*ratio*.5,oy:top*k,head,logo,uiScale,buttonX,buttonY,
      tall,compact,toolRow,qy,qh,qw,mid:width/2,bottom:h-top,logoScale:tall?Math.min(1.17,w/535):compact?.95:.955};
  }
  function setUI(l) {
    const get=id=>document.getElementById(id);
    get('hud').style.transform='translate('+l.mid+'px,'+(l.top*l.scale)+'px) scale('+l.scale+')';
    function pos(id,x,y,w,h,s=1) {
      const el=get(id);
      el.style.left=(x-w*s*.5)+'px';el.style.top=(y-h*s*.5)+'px';
      el.style.transform='scale('+s+')';
    }
    const u=l.uiScale,edge=Math.min(l.w/2-Math.max(24,l.safeX+10),796);
    pos('station',-edge+100*u,l.head,199,57,u);
    ['reset','hint','sound'].forEach((key,i)=>pos(key,edge-(28+i*68)*u,l.toolRow,56,56,u));
    const btn=l.tall?1.2:l.compact?.9:1;
    pos('dispatch',l.buttonX,l.buttonY,224,140,btn);
    pos('help',-l.buttonX+(l.tall?-1:17),l.buttonY+(l.tall?14:18),171,80,btn*(l.tall?1.08:1));
  }
  function floor(g,l) {
    const x=l.w/2+1,y0=353,b=l.bottom;
    const col=g.createLinearGradient(0,y0,0,b);
    col.addColorStop(0,'#8298ae');col.addColorStop(.35,'#afc1d0');col.addColorStop(1,'#d4dce4');
    g.fillStyle=col;g.fillRect(-x,y0,l.w+2,b-y0+5);
    for(let yy=y0,step=56;yy<b;step*=1.24,yy+=step){
      stroke(g,[[-x,yy],[x,yy]],1.6,'#54769566');
      stroke(g,[[-x,yy+1.4],[x,yy+1.4]],1,'#ffffff6b');
    }
    for(let i=-13;i<=13;i++){
      const u=(i+.5)*113,v=u*(1+(b-y0)*.00143);
      stroke(g,[[u,y0],[v,b]],1.7,'#5a78955e');
      stroke(g,[[u+1.4,y0],[v+1.4,b]],1,'#ffffff75');
    }
    const stripe=384;
    g.fillStyle='#9b7627';g.fillRect(-x,stripe,l.w+2,30);
    g.fillStyle='#ffba19';g.fillRect(-x,stripe-1,l.w+2,28);
    g.fillStyle='#ffe783';g.fillRect(-x,stripe-1,l.w+2,2);
    g.fillStyle='#d7961e';g.fillRect(-x,stripe+22,l.w+2,2);
    for(let i=-73;i<74;i++) {
      if(i%8===4||i%8===-4){
        g.fillStyle='#ce8a24';g.fillRect(i*14+.4,stripe,2,27);
      }
      if(Math.abs(i*14)>x+7)continue;
      for(let j=0;j<2;j++){
        ellipse(g,i*14+7,stripe+7+j*11,4.7,3.3,'#d1801c');
        ellipse(g,i*14+7,stripe+5.8+j*11,4.5,2.7,'#ffd33f');
        ellipse(g,i*14+6.5,stripe+4.8+j*11,2.4,1.1,'#ffec86');
      }
    }
    const shade=g.createLinearGradient(0,356,0,393);
    shade.addColorStop(0,'#183047d9');shade.addColorStop(1,'#21375000');
    g.fillStyle=shade;g.fillRect(-x,356,l.w+2,39);
  }
  function subway(g,x,y,s,col) {
    g.save();g.translate(x,y);g.scale(s,s);
    rounded(g,-18,-18,36,32,8,col);
    rounded(g,-14,-13,28,14,3,'#129a9e');
    for(const j of [-1,1]){
      ellipse(g,10*j,7,3,3,'#129a9e');
      stroke(g,[[j*8,13],[13*j,20]],3.8,col);
    }
    stroke(g,[[-10,17],[10,17]],2,col);g.restore();
  }
  function commuters(g,art,width) {
    if(width<682)return;
    for(const side of [-1,1]){
      g.save();g.translate(469*side,81);
      g.beginPath();g.roundRect(-124,-86,248,173,39);g.clip();
      g.beginPath();g.rect(-127,-48.8,254,135);g.clip();
      g.globalAlpha=.58;
      g.drawImage(side<0?art.left:art.right,-133,-59,266,158);
      g.globalAlpha=.38;g.fillStyle=side>0?'#155486':'#0e546b';g.fillRect(-127,-56,254,150);
      g.globalAlpha=.2;
      for(const [dx,w] of [[-57,17],[-34,5],[58,18],[82,5]]){
        g.beginPath();g.moveTo(dx,-49);g.lineTo(dx+w,-49);
        g.lineTo(dx+w-40,89);g.lineTo(dx-40,89);
        g.closePath();g.fillStyle='#befdff';g.fill();
      }
      const shade=g.createLinearGradient(0,-49,0,88);
      shade.addColorStop(0,'#0c2137a4');shade.addColorStop(.18,'#13294705');
      shade.addColorStop(.8,'#13314902');shade.addColorStop(1,'#092c506c');
      g.globalAlpha=1;g.fillStyle=shade;g.fillRect(-128,-49,256,138);
      g.restore();
    }
  }
  function backdrop(g,l,art) {
    const w=l.w,h=l.h;
    g.setTransform(l.k,0,0,l.k,l.ox,l.oy);
    g.fillStyle='#159b9d';g.fillRect(-w/2-1,-l.top-1,w+2,h+3);
    floor(g,l);
    g.imageSmoothingQuality='high';
    for(let i=0;i<=Math.floor((w/2-900)/332);i++)for(const side of [-1,1]){
      g.drawImage(art.train,side>0?2840:96,0,664,1480,side>0?900+i*332:-1232-i*332,-370,332,740);
    }
    g.drawImage(art.train,-900,-370,1800,740);
    commuters(g,art,w);
    // Enamel decals on the flanks of the carriage
    g.save();g.globalAlpha=.86;
    subway(g,-521,277,1.02,'#ddfff0');
    letters(g,'早八号线',-455,270,18,'#effde3','#effde3',.76);
    letters(g,'M E T R O   0 8',-455,289,9.5,'#effde3');
    for(let i=0;i<3;i++)stroke(g,[[435+i*28,275],[448+i*28,275]],3.6,'#d7f9e1');
    for(let i=0;i<4;i++)ellipse(g,427+i*28,275,5.6,5.6,'#e8ffe9');
    ellipse(g,483,275,10,10,'#ffbf23');
    ellipse(g,483,275,4.5,4.5,'#fffbe3');
    subway(g,550,275,.87,'#d7f9e1');g.restore();
    const top=g.createLinearGradient(0,-l.top,0,-25);
    top.addColorStop(0,'#07526940');top.addColorStop(1,'#00576200');
    g.fillStyle=top;g.fillRect(-w/2,-l.top,w,l.top-24);
    title(g,l.logo,l.logoScale);
  }
  function grounding(g,a,s) {
    const d=a.inside?320-a.bottom:0;
    if(d>125)return;
    const w=(a.right-a.left)*.54*s;
    const y=a.inside?316:a.y+(a.bottom-a.y)*s-1;
    g.save();g.translate(a.x,y);g.scale(w,Math.min(16,w*.2));
    const col=g.createRadialGradient(0,0,0,0,0,1);
    col.addColorStop(0,'#0b233d8f');col.addColorStop(.55,'#1e31485b');col.addColorStop(1,'#1e314800');
    g.globalAlpha=a.held?.4:clamp(1-d/120,0,1);ellipse(g,0,0,1,1,col);g.restore();
  }
  function arrow(g,x,y,t) {
    g.save();g.translate(x,y-8*Math.sin(t*4.1));
    g.lineJoin=g.lineCap='round';
    const p=new Path2D('M-16 32V-3H-35L0-41 35-3H16V32Z');
    g.translate(0,5);g.strokeStyle='#112e50a6';g.lineWidth=14;g.stroke(p);
    g.translate(0,-5);g.strokeStyle='#fff7db';g.lineWidth=11;g.stroke(p);
    const col=g.createLinearGradient(0,-36,0,32);
    col.addColorStop(0,'#fff04b');col.addColorStop(1,'#ffb717');
    g.fillStyle=col;g.fill(p);g.strokeStyle='#f08a0b';g.lineWidth=2;g.stroke(p);
    for(let k=0;k<3;k++){g.globalAlpha=.9-k*.23;rounded(g,-14,45+k*13,28,6,3,'#fff8bf')}
    g.restore();
  }
  function balloon(g,x,y,text,side=0,size=20,fill='#fffbeb') {
    g.save();g.lineJoin='round';g.translate(x,y);g.rotate(side*-.052);
    g.font='1000 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    const w=g.measureText(text).width+size*1.75,h=size*2.26;
    const path=new Path2D();
    path.roundRect(-w/2,-h/2,w,h,Math.min(h*.48,22));
    const tip=new Path2D();
    if(side) {tip.moveTo(side*(w/2-8),-4);tip.lineTo(side*(w/2+17),13);tip.lineTo(side*(w/2-10),14);}
    else {tip.moveTo(-8,h/2-3);tip.lineTo(4,h/2+13);tip.lineTo(10,h/2-4)}
    for(const dy of [3,0]){
      g.save();g.translate(0,dy);g.lineWidth=3;g.strokeStyle=ink;g.fillStyle=dy?ink:fill;
      g.stroke(path);g.stroke(tip);g.fill(path);g.fill(tip);g.restore();
    }
    letters(g,text,0,-.8,size,ink,ink,.75);g.restore();
  }
  function doors(g,art,progress,mode,time) {
    if(progress<.001)return;
    g.save();
    g.beginPath();g.roundRect(-260,0,520,318,27);g.clip();
    const d=259*progress;
    for(const s of [-1,1]) {
      const edge=s*(260-d),x=s>0?edge-3:edge-281;
      const sh=g.createLinearGradient(edge,0,edge-17*s,0);
      sh.addColorStop(0,'#1220359c');sh.addColorStop(1,'#14274100');
      g.fillStyle=sh;g.fillRect(edge,0,-s*18,320);
      g.drawImage(art.door,x,-15,284,350);
      subway(g,edge+s*141,265,.87,'#e5fff2');
    }
    g.restore();
    for(const s of [-1,1]) {
      g.save();const good=mode==='win';const pulse=(Math.cos(time*29)+1)/2;
      g.globalAlpha=good?1:.46+pulse*.5;
      g.shadowBlur=14;g.shadowColor=good?'#4aff75':'#ff3d11';
      rounded(g,251*s-19,-40,38,10,5,good?'#73ff87':'#ff4e23');
      g.restore();
    }
  }
  function rails(g,items) {
    for(const [x,y,w,h] of items) {
      g.save();g.translate(x,y);
      if(w>h)g.rotate(Math.PI*.5);
      const r=Math.min(w,h)*.5,len=Math.max(w,h);
      const grad=g.createLinearGradient(-r,0,r,0);
      for(const [p,c] of [[0,'#b05c16'],[.21,'#ffb515'],[.33,'#fff972'],[.55,'#ffc930'],[1,'#d26515']])grad.addColorStop(p,c);
      g.shadowBlur=8;g.shadowColor='#10253680';g.shadowOffsetX=3;
      rounded(g,-r,-len*.5,r*2,len,r*.45,grad,'#54384b',1.5);
      g.shadowBlur=0;g.shadowColor='transparent';
      const metal=g.createLinearGradient(-r,0,r,0);
      for(const [p,c] of [[0,'#213a53'],[.27,'#687f88'],[.4,'#c8e2da'],[1,'#33455c']])metal.addColorStop(p,c);
      for(const s of [-1,1])rounded(g,-r-3,s*(len*.5-10)-9,2*r+6,18,4,metal,'#162e47',1.6);
      for(let i=-1;i<=1;i++)stroke(g,[[-.65*r,i*11+3],[r*.65,i*11-3]],4.4,'#45323c');
      g.restore();
    }
  }
  function chief(g,art,l,message,life,t,bad,talking) {
    const scale=Math.min(1.45,l.qw/352,l.qh/145)*(l.tall?1:.91);
    const y=l.qy+(l.tall?-2:16);
    const k=boundedIn(life/.235);
    if(k<.01)return;
    const pulse=1+Math.cos(t*5)*.017;
    const w=143*scale,h=138*scale*pulse;
    const x=-107*scale;
    const bob=Math.sin(k*Math.PI)*11;
    const frame=bad?3:(t%3.3<.113?2:(talking||life<1.25)&&Math.sin(t*25)>.03?1:0);
    g.save();g.globalAlpha=k;
    g.translate(x,y);g.translate(0,h*.4);
    g.scale(.76+.24*k, .78+.22*k);
    const grad=g.createRadialGradient(0,0,0,0,0,w*.5);
    grad.addColorStop(0,'#12284960');grad.addColorStop(1,'#12284900');
    g.save();g.scale(1,.15);ellipse(g,-.03*w,0,w*.47,w*.47,grad);g.restore();
    g.translate(0,-h*.45-bob);
    g.rotate(.04*Math.sin(t*3));
    g.drawImage(art['chief'+frame],-w*.5,-h*.5,w,h);
    g.restore();
    if(life>.145) {
      const size=clamp(22-(message.length-7)*1.25,16,22);
      g.save();g.translate(83*scale,y-17*scale+2.4*Math.sin(t*3));
      g.scale(scale,scale);balloon(g,0,0,message,-1,size,bad?'#ffe3b8':'#fffae7');
      g.restore();
    }
    return {x,y,r:w*.45};
  }
  function boundedIn(t){return Math.max(0,Math.min(1,t))}
  return {layout,setUI,rails,chief,backdrop,grounding,title,arrow,balloon,doors,letters,shine,rounded,subway};
})();
