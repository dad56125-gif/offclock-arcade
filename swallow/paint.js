'use strict';
const art=new Image(),backdrops=MAPS.map(()=>new Image());
const stage=document.getElementById('stage'),ctx=stage.getContext('2d',{alpha:false});
const sysFont='"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?.32:1;
const palette=['#ff5375','#ffe338','#6bfff3','#ff8ad6','#ffffff','#9c60ff'];
function canvasOf(w,h){
  const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c;
}
function sprite(c,name,x,y,size,center=false){
  const [l,t,w,h,ox,oy,s]=TOYS[name],f=size/(center?Math.max(w,h):s);
  c.drawImage(art,l,t,w,h,x-(center?w*.5:ox)*f,y-(center?h*.5:oy)*f,w*f,h*f);
}
function glyph(c,name,x,y,size,rot=0){
  c.save();c.translate(x,y);c.rotate(rot);sprite(c,name,0,0,size,true);c.restore()
}
function fillGrad(g,stops){for(const [at,co] of stops)g.addColorStop(at,co);return g}
function oval(c,x,y,a,b,col,rotation=0){
  c.beginPath();c.ellipse(x,y,a,b,rotation,0,TAU);c.fillStyle=col;c.fill()
}
function rounded(c,x,y,w,h,r,col){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
}
function twinkle(c,x,y,r,color,rot=0){
  c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(.105*r,-.112*r,r,0);c.rotate(Math.PI/2)}
  c.fillStyle=color;c.fill();c.restore()
}
function brush(c,col,width){
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function crownIcon(c,x,y,w,lit=true){
  c.save();c.translate(x,y);c.scale(w/42,w/42);
  c.beginPath();c.moveTo(-14,13);c.lineTo(-19,-9);c.lineTo(-9,-3);c.lineTo(0,-15);c.lineTo(9,-3);c.lineTo(19,-9);c.lineTo(14,13);c.closePath();
  c.fillStyle=lit?'#ffca12':'#b4a8de';c.fill();brush(c,'#321449',3);
  c.beginPath();c.moveTo(-10,8);c.lineTo(10,8);brush(c,lit?'#fff58b':'#e8e6ff',2.6);
  c.rotate(.785);c.fillStyle=lit?'#ff5867':'#7969b6';c.fillRect(-3.3,-3.3,6.6,6.6);c.restore()
}
function label(c,word,x,y,px,fg='#fff',border='#261340',align='center',font=sysFont){
  c.font='1000 '+px+'px '+font;c.textBaseline='middle';c.textAlign=align;
  c.lineJoin='round';c.lineWidth=px*.275;c.strokeStyle=border;c.strokeText(word,x,y);
  c.fillStyle=fg;c.fillText(word,x,y);
}
function halo(c,x,y,r,r2,color){
  const g=c.createRadialGradient(x,y,r,x,y,r2);g.addColorStop(0,color);g.addColorStop(1,'#00000000');
  oval(c,x,y,r2,r2,g)
}
// Tapering brush strokes keep the vortex legible even at the coin scale.
function swoosh(c,r,a,arc,hue,w,spiral=0){
  c.beginPath();
  const steps=26;
  for(let i=0;i<=steps;i++){
    const k=i/steps,s=a+arc*k,d=r+spiral*k;
    c.lineTo(Math.cos(s)*d,Math.sin(s)*d);
  }
  for(let i=steps;i>=0;i--){
    const k=i/steps,s=a+arc*k,d=r+spiral*k-w*Math.sin(k*Math.PI);
    c.lineTo(Math.cos(s)*d,Math.sin(s)*d);
  }
  c.closePath();c.fillStyle=hue;c.fill()
}
function pit(c,x,y,r,aspect,t,hit=0,hero=false,dx=0,dy=0,boost=false,stretch=1){
  c.save();c.translate(x,y);c.scale(r,r*aspect*stretch);
  const pulse=Math.sin(t*2.9),spin=t*motion;
  const shine=boost?'#ffeb29':'#8e60ff';
  oval(c,0,.127,1.14,1.063,'#1c15442b');
  oval(c,0,.082,1.099,1.042,'#240c5799');
  oval(c,0,.069,1.055,1.027,'#180539');
  const rim=fillGrad(c.createLinearGradient(0,-1,0,1),[[0,'#291158'],[.4,'#6a2deb'],[.82,'#3e18b9'],[1,'#210a64']]);
  oval(c,0,0,1.052,1.034,rim);
  const neon=fillGrad(c.createLinearGradient(-1,-.6,1,.5),[[0,'#d1baff'],[.18,shine],[.46,'#ff6dec'],[.71,'#9b44ff'],[1,'#70fbff']]);
  oval(c,0,-.018,1.01,1.004,neon);
  const inside=fillGrad(c.createRadialGradient(.012,.11,.11,0,0,.99),[[0,'#08051c'],[.57,'#0d0827'],[.83,'#1b0b46'],[.96,'#541598'],[1,'#32126e']]);
  oval(c,0,-.014,.96,.947,inside);
  for(let i=0;i<(hero?8:4);i++)swoosh(c,.97-(i%3)*.07,spin*(.84+i%2*.46)+i*2.35,1.7+i%2*.57,['#c35afc88','#5630cd8c','#815bff88','#eb72fc85'][i%4],.028+(i%3)*.014,-.146);
  for(let i=0;i<3;i++){
    swoosh(c,1.02,spin*1.28+i*2.09,1.04,boost?'#fff89a':'#fff5fb',.04,-.044);
    swoosh(c,1.132,spin*1.64+i*2.09,.93,i%2?'#9cf2ff':'#ff9adb',.043,-.142);
  }
  c.translate(dx*.125,dy*.115);
  const open=1+.23*hit+.042*pulse;
  const blink=1-.95*Math.pow(Math.max(0,Math.cos(t*1.27+1.15)),260);
  const face=hero?1.01:.89;
  c.scale(face,face);
  const by=hero?-.053:0;
  c.translate(0,by);
  for(let s of [-1,1]){
    const ex=s*.262,ey=-.192-.018*pulse;
    if(hero){
      oval(c,ex,ey+.021,.14,.278*blink,'#29125b',s*.125);
      const e=fillGrad(c.createLinearGradient(0,-.37,0,.076),[[0,'#fff'],[.55,'#fff'],[1,'#bcb6ff']]);
      oval(c,ex,ey,.115,.241*blink,e,s*.142);
      oval(c,ex-.013,ey-.095*blink,.062,.079*blink,'#fff',s*.142);
      oval(c,s*.487,.093,.119,.056,'#ff5e9b',-s*.21);
      for(let j=0;j<2;j++)oval(c,s*(.467+j*.043),.09,.009,.036,'#ff9bc1',.34)
    }else{
      oval(c,s*.25,ey,.108,.203*blink,'#fff',s*.137);
      oval(c,s*.476,.046,.091,.052,'#ff739a',-s*.18)
    }
  }
  c.save();c.translate(0,.165);c.scale(1,open);
  c.beginPath();c.moveTo(-.417,-.045);
  c.bezierCurveTo(-.303,.034,.204,.051,.397,-.069);
  c.quadraticCurveTo(.468,-.098,.411,.044);
  c.bezierCurveTo(.208,.595,-.237,.579,-.424,.038);
  c.quadraticCurveTo(-.461,-.064,-.417,-.045);
  const mouth=fillGrad(c.createLinearGradient(0,-.08,0,.5),[[0,'#4e1048'],[.58,'#c71a58'],[1,'#fe4778']]);
  c.fillStyle=mouth;c.fill();brush(c,'#09041e',.03);c.clip();
  oval(c,.042,.444,.34,.239,'#ff5f8e',.088);
  oval(c,.105,.285,.071,.029,'#ff94ac',.21);
  for(let s of [-1,1]){
    c.beginPath();c.moveTo(s*.215,-.03);c.lineTo(s*.377,-.077);
    c.quadraticCurveTo(s*.343,.091,s*.288,.123);
    c.quadraticCurveTo(s*.254,.134,s*.215,-.03);c.fillStyle='#fff';c.fill()
  }
  c.restore();c.restore()
}
class Gallery {
  constructor(){
    this.bg=canvasOf(1,1);
    this.index=-1;this.swap=2;
  }
  setMap(id){this.index=id;this.swap=0;this.build()}
  build(){
    if(this.index<0||!backdrops[this.index].naturalWidth||!art.naturalWidth)return;
    const w=this.w,h=this.h,port=w<=h;
    const x=w*(port?.5:.71),y=h*(port?.489:.548);
    const r=port?Math.min(w*.302,h*.155):Math.min(w*.166,h*.291);
    this.X=x;this.Y=y;this.R=r;this.port=port;
    const g=this.bg.getContext('2d');
    const k=Math.max(w*1.016,h*1.68);
    const bx=clamp(x-k*.688,k*-1+w,0),by=clamp(y-k*.549,h-k/1.5,0);
    g.setTransform(this.dpr,0,0,this.dpr,0,0);
    g.imageSmoothingQuality='high';
    g.drawImage(backdrops[this.index],bx,by,k,k/1.5);
    const tint=this.index===2?'#1c133d':'#481767';
    const cool=g.createLinearGradient(0,0,0,h);
    cool.addColorStop(0,tint+'18');cool.addColorStop(.33,'#fff0');cool.addColorStop(.73,'#fff0');cool.addColorStop(1,'#13074640');
    g.fillStyle=cool;g.fillRect(0,0,w,h);
    if(!port){
      const veil=g.createLinearGradient(0,0,w*.64,0);
      veil.addColorStop(0,'#2811514a');veil.addColorStop(.6,'#34175745');veil.addColorStop(1,'#28175a00');g.fillStyle=veil;g.fillRect(0,0,w*.64,h);
    }
    g.save();g.translate(x,y);g.scale(r,r*.72);
    const halo=fillGrad(g.createRadialGradient(0,0,.66,0,0,1.75),[[0,'#440392de'],[.37,'#8534fa87'],[.71,'#be89ff2c'],[1,'#9747ff00']]);
    oval(g,0,0,1.75,1.75,halo);
    const rand=randomSeed(660);
    for(let i=0;i<60;i++){
      const angle=rand()*TAU,dist=1.169+rand()*1.68;
      g.save();g.rotate(angle);g.translate(dist,0);
      const width=rand()*.025+.003;
      g.beginPath();g.moveTo(0,0);g.lineTo(1.7,width);g.lineTo(1.7,-width);
      g.fillStyle=i%4?'#fffad640':'#ffe9a64a';g.fill();g.restore()
    }
    g.restore()
  }
  resize(w,h,dpr){
    this.w=w;this.h=h;this.dpr=dpr;
    this.bg.width=stage.width;this.bg.height=stage.height;this.build()
  }
  draw(t,dt){
    const c=ctx,r=this.R,x=this.X,y=this.Y,p=this.port;
    this.swap+=dt;
    c.drawImage(this.bg,0,0,this.w,this.h);
    const m=motion,pace=t*m,drift=Math.sin(t*2)*.023*m;
    c.save();c.translate(x,y+r*drift);c.scale(r,r);
    const sway=Math.sin(pace*.67)*.072;
    c.save();c.scale(1,.686);
    for(let i=0;i<7;i++){
      const theta=pace*(.57+(i%3)*.13)+i*2.59;
      swoosh(c,1.29+i%3*.193,theta,1.49,i%3===1?'#ffffffc4':i%2?'#a0faffbd':'#ffadfbd9',.038+i%3*.011,-.343);
    }
    for(let i=0;i<39;i++){
      const k=(pace*(.15+i%4*.04)+i*.367)%1,a=k*1.95+i*3.134,l=1.019+1.104*(1-k);
      c.globalAlpha=Math.sin(k*Math.PI)*.97;
      c.save();c.rotate(a);c.translate(l,0);c.rotate(-.88);
      rounded(c,-.024,-.014,.045+.066*(i%3),.014+.012*(i%3),.012,i%3?'#fff':'#ffde33');c.restore()
    }
    c.globalAlpha=1;c.restore();
    pit(c,0,.053,1,.703,t,0,true,sway-.19,-.35,false,1+drift*.44);
    const float=(name,px,py,w,a,i,trail=true)=>{
      const b=pace*1.88+i*7.1;
      c.save();c.translate(px+.029*Math.sin(b),py+.043*Math.cos(b));c.rotate(a+Math.sin(b)*.076);
      if(trail){
        const angle=Math.atan2(py,px)-a+.38;
        c.save();c.rotate(angle);
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(w*.283,j*w*.237);
          c.quadraticCurveTo(w*.58,j*w*.237+.057,w*(.8-.11*Math.abs(j)),j*w*.253+.138);
          brush(c,j===0?'#ffea69':'#ffffffd6',.012+(1-Math.abs(j))*.009)
        }
        c.restore()
      }
      sprite(c,name,0,.042,w,true);c.restore()
    };
    float('hflat',p?.9:.97,p?-.631:-.831,p?.746:.916,.016,3);
    float('htaxi',p?-.672:-.651,p?-.786:-.944,p?.848:1.031,-.165,1);
    float('hcoin',p?.193:.18,p?-.969:-1.342,p?.285:.368,.34,2,false);
    float('hcoin',-1.118,-.21,.264,-.233,6,false);
    float('hcone',1.072,.405,.526,-.531,4);
    float(this.index===2?'hph':'hcola',-.963,.568,.617,-.981,5);
    float(this.index===1?'hburger':'hdonut',.458,p?.804:.911,.468,.341,7,false);
    float('hcoin',-.485,.893,.238,-.545,8,false);
    for(let i=0;i<14;i++){
      const a=i*2.387+.165,dist=1.043+.562*((i*1.467)%1);
      const f=.053+.027*Math.cos(t*3+i*37);
      twinkle(c,Math.cos(a)*dist,Math.sin(a)*dist*.777,f,i%3?'white':'#fff552',.12)
    }
    c.restore();
    if(this.swap<.25){
      c.fillStyle='rgba(255,255,247,'+(.46*(1-this.swap/.25))+')';c.fillRect(0,0,this.w,this.h)
    }
  }
}


// The road layer can be sampled at city scale. Close up, the plaza tiles are redrawn in world space.
function ground(city){
  const img=canvasOf(2112,2112),c=img.getContext('2d'),p=city.map.palette,id=city.id;
  const rand=randomSeed(city.map.seed*9);
  c.setTransform(11,0,0,11,1056,1056);
  rounded(c,-96,-96,192,192,7,p[7]);
  rounded(c,-94.7,-94.7,189.4,189.4,6,p[4]);
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  for(let k=-3;k<=2;k++){
    const z=14+k*28;
    for(let n=0;n<2;n++){
      c.save();c.rotate(n*Math.PI/2);c.translate(0,z);
      box(-94,-3.9,188,.46,p[5]);box(-94,3.44,188,.46,p[5]);
      for(let j=-3;j<=3;j++){
        const a=j*28;
        for(let i=-3;i<=3;i++)box(a+i*2.82-.83,-.087,1.68,.174,p[6]);
        for(let s of [-1,1]){
          box(a-9.621,s*3.06,19.25,.138,id===2?'#6aeeeb':'#ffe590');
          for(let i=-3;i<=3;i++)box(a+s*9.112-1.036,i*.862-.232,2.072,.464,p[6])
        }
      }
      c.restore()
    }
  }
  for(const lot of city.lots){
    const {x,y,park,marker,variant}=lot;
    c.save();c.translate(x,y);
    rounded(c,-10.74,-10.36,21.63,21.57,2.31,'#1c144e55');
    rounded(c,-10.72,-10.81,21.44,21.6,2.13,p[7]);
    rounded(c,-9.33,-9.33,18.66,18.66,1.47,p[8]);
    for(let k=0;k<4;k++){
      c.rotate(Math.PI/2);
      for(let n=-4;n<=4;n++)box(n*2.074,-10.68,.068,1.45,p[8]+'94')
    }
    const grass=park||variant===1||variant===3;
    const colors=id===0?['#ffdaa7',p[2],'#fff2c1',p[3],'#f8c6ac']:id===1?['#ffdabc',p[2],'#fde0f8',p[3],'#f8c6ac']:['#7763af',p[2],'#5e70ab',p[3],'#8862ad'];
    rounded(c,-9.21,-9.21,18.42,18.42,1.38,park?p[2]:colors[variant]);
    if(grass){
      for(let i=0;i<46;i++){
        const X=rand()*17.8-8.9,Y=rand()*17.8-8.9;
        oval(c,X,Y,.19+rand()*.39,.23,i%3?'#1c9e421f':'#fffe9261')
      }
    }
    if(park){
      box(-9.4,-2.44,18.8,4.88,p[7]);box(-2.44,-9.4,4.88,18.8,p[7]);
      oval(c,0,0,5.29,5.29,p[7]);oval(c,0,0,4.81,4.81,p[11]);
      for(let i=0;i<26;i++){
        let x=3.2+rand()*5.26,y=3.4+rand()*5.151;
        c.rotate(Math.PI*.5);oval(c,x,y,.255,.254,['#fff9ed','#ffe34b','#ff74ad'][i%3])
      }
    }else if(marker){
      oval(c,0,0,9.75,9.75,p[12]);oval(c,0,0,9.24,9.24,'#ffcb38');
      for(let i=0;i<24;i++){c.rotate(TAU/24);oval(c,0,8.99,.244,.244,'#fff')}
    }else{
      box(-9.518,-.43,19.03,.86,p[7]);box(-.431,-9.56,.862,19.12,p[7]);
      for(let s of [-1,1])for(let d of [-1,1]){
        rounded(c,s*4.617-3.66,d*4.617-3.66,7.32,7.32,.6,'#fff3dd49')
      }
    }
    c.restore()
  }
  return img
}
const contactShadow=(()=>{
  const im=canvasOf(128,128),c=im.getContext('2d');
  const g=fillGrad(c.createRadialGradient(64,64,0,64,64,64),[[0,'#211543c4'],[.49,'#2115439b'],[.76,'#241b4e58'],[1,'#24134b00']]);
  c.fillStyle=g;c.fillRect(0,0,128,128);return im
})();
const casts=new Map();
function cast(o){
  if(casts.has(o.name))return casts.get(o.name);
  const [x,y,w,h]=TOYS[o.name];
  const a=canvasOf(160,160),c=a.getContext('2d');
  c.drawImage(art,x,y,w,h,7,7,146,146);
  c.globalCompositeOperation='source-in';c.fillStyle='#27164f';c.fillRect(0,0,160,160);
  const b=canvasOf(160,160),g=b.getContext('2d');g.filter='blur(3px)';g.drawImage(a,0,0);
  casts.set(o.name,b);return b
}
function pad(c,x,y,s,t,p,enabled){
  const len=p.length*s,b=p.width*s;
  if(b<5||b>Math.min(stage.width,stage.height)*.65)return;
  c.save();c.translate(x,y);c.scale(1,PITCH);c.rotate(p.a);
  c.globalAlpha=enabled?.94:.31;
  rounded(c,-len*.5,-b*.5,len,b,b*.193,'#3a166b');
  rounded(c,-len*.487,-b*.44,len*.974,b*.88,b*.175,enabled?'#743cf4':'#a797c6');
  for(let i=-1;i<=1;i++){
    c.beginPath();const dx=len*i*.25;
    c.moveTo(dx-b*.234,-b*.319);c.lineTo(dx+b*.229,0);c.lineTo(dx-b*.234,b*.319);
    brush(c,(Math.floor(t*6)+10-i)%3?'#ffdc1d':'#fff9ab',b*.167)
  }
  c.restore()
}
function plaza(c,p,X,Y,scale,radius){
  const lim=10.586;
  if(Math.abs(X)>lim+radius||Math.abs(Y)>lim+radius)return;
  c.save();c.beginPath();c.roundRect(-lim,-lim,lim*2,lim*2,2.03);c.clip();
  c.fillStyle=p[9];c.fillRect(-11,-11,22,22);
  const size=.485;
  const fromX=Math.max(-22,Math.floor((X-radius)/size)),toX=Math.min(22,Math.ceil((X+radius)/size));
  const fromY=Math.max(-22,Math.floor((Y-radius)/size)),toY=Math.min(22,Math.ceil((Y+radius)/size));
  if(scale>31){
    const k=smooth((scale-31)/44);
    c.globalAlpha=k*.27;
    for(let i=fromX;i<=toX;i++)for(let j=fromY;j<=toY;j++){
      const a=((i+23)*7+(j+32)*13+i*j)%17;
      if(a%3===0){
        c.fillStyle=a%2?p[11]:p[10];c.fillRect(i*size,j*size,size,size)
      }
    }
    c.globalAlpha=k*.62;
    for(let j=0;j<2;j++){
      c.beginPath();
      for(let i=fromX;i<=toX;i++){
        c.moveTo(i*size+.002*j,fromY*size);c.lineTo(i*size+.002*j,toY*size)
      }
      for(let i=fromY;i<=toY;i++){
        c.moveTo(fromX*size,i*size+.002*j);c.lineTo(toX*size,i*size+.002*j)
      }
      brush(c,j?p[11]:p[10],.0045)
    }
    c.globalAlpha=1
  }
  for(let i=0;i<3;i++){
    const r=[1.159,4.362,9.46][i];
    c.beginPath();c.arc(0,0,r,0,TAU);brush(c,p[10],.061+.058*i);
    c.beginPath();c.arc(0,0,r+.01,0,TAU);brush(c,p[11],.026+.015*i)
  }
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);c.fillStyle=p[7];c.fillRect(5.2,-.75,5.37,1.5);
    for(let j=-2;j<=2;j++)rounded(c,9.56,j*.34-.101,1.09,.204,.04,p[11]);
    for(let v of [-1,1]){
      oval(c,7.18,7.18*v,1.741,1.741,p[11]);oval(c,7.18,7.18*v,1.612,1.612,p[2])
    }
  }
  c.restore()
}
function pointerArrow(c,x,y,a,size,color='#ffee37'){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);
  c.beginPath();c.moveTo(1,0);c.lineTo(-.49,-.705);c.lineTo(-.234,0);c.lineTo(-.49,.705);c.closePath();c.fillStyle=color;c.fill();brush(c,'#291648',.212);c.restore()
}
function fillSea(c,w,h,p,t){
  const g=fillGrad(c.createLinearGradient(0,0,w*.31,h),[[0,p[0]],[1,p[1]]]);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<59;i++){
    const x=(.12343*i+.0017*t)%1*w, y=(.4314*i+.0011*t)%1*h;
    const l=w*(.004+.007*(1+Math.cos(t*1.5+i)));
    oval(c,x,y,l,l*.113,'#fff7',-.113)
  }
}
function castShadow(c,v){
  const {x,y,px,o,alpha}=v,[, ,w,h,ox,oy,s]=TOYS[o.name];
  const width=px*w/s,height=px*h/s;
  c.globalAlpha=.48*alpha;
  c.drawImage(contactShadow,x-width*.595,y-px*.401,width*1.29,px*.842);
  if(px>11){
    c.globalAlpha=.24*alpha;
    const left=x-px*ox/s+px*.123,top=y-px*oy/s*.59+px*.03;
    c.drawImage(cast(o),left-width*.048,top-height*.03,width*1.096,height*.646)
  }
}
function drop(c,f,x,y,s,r){
  const k=f.age/f.duration;
  const fall=smooth((k-.265)/.735),drift=(1-smooth(k/.73));
  const px=f.o.size*s,dir=f.dir;
  let dx=f.dx*s*drift,dy=f.dy*s*PITCH*drift;
  c.save();c.translate(x,y);
  if(k>.27){
    c.beginPath();
    c.ellipse(0,0,r*.96,r*PITCH*.96,0,0,Math.PI);
    c.lineTo(-r*3.65,-r*.014);c.lineTo(-r*3.65,-r*4.75);c.lineTo(r*3.65,-r*4.75);c.lineTo(r*3.65,-r*.014);c.closePath();c.clip()
  }
  const sh=1-.48*fall;
  c.translate(dx+dir*r*.098*Math.sin(k*Math.PI),dy+fall*(r*.95+px*.69)-Math.sin(Math.min(k*1.39,1)*Math.PI)*px*.186);
  c.rotate(-dir*(.06*k+smooth(k)*1.62));
  c.transform(sh,0,-dir*.24*Math.sin(k*Math.PI),sh*(1-.21*Math.sin(k*Math.PI)),0,0);
  sprite(c,f.o.name,0,0,px);
  c.restore()
}
class Board {
  constructor(g){
    this.g=g;this.map=g.city;this.terrain=ground(this.map);this.colors=this.map.map.palette;
    this.x=this.y=this.t=this.speedX=this.speedY=this.wobble=0;
    this.d=g.size;this.items=[];this.fx=[];this.points=[];this.swells=[];
    this.sincePoint=0;this.mini=canvasOf(160,160);this.makeMini();
  }
  resize(w,h,dpr){
    this.w=w;this.h=h;this.dpr=dpr;
    this.min=Math.min(w,h);this.port=w<=h;this.wide=w/h>1.96;
    this.baseline=h*(this.port?.477:.524)
  }
  makeMini(){
    const c=this.mini.getContext('2d');
    c.save();c.translate(80,80);c.rotate(A);c.fillStyle='#27134bbc';c.fillRect(-57,-57,114,114);
    c.strokeStyle='#fff7';c.lineWidth=3;c.strokeRect(-57,-57,114,114);
    c.strokeStyle='#bda8f36e';c.lineWidth=1.6;c.beginPath();
    for(let i=-2.5;i<3;i++){
      c.moveTo(i*16.62,-57);c.lineTo(i*16.62,57);c.moveTo(-57,i*16.62);c.lineTo(57,i*16.62)
    }
    c.stroke();c.restore()
  }
  radar(c){
    const w=this.w,h=this.h;
    const d=clamp(this.min*(this.port?.232:.225),72,166),x=w-d*.592,y=h-d*.59;
    c.drawImage(this.mini,x-d*.5,y-d*.5,d,d);
    const scale=d*.00369,g=this.g;
    for(const m of this.map.marks)if(!m.gone)crownIcon(c,x+m.x*scale,y+m.y*scale,d*.162,m.size<=g.size);
    oval(c,x+g.x*scale,y+g.y*scale,d*.048,d*.048,'#fff');
    oval(c,x+g.x*scale,y+g.y*scale,d*.031,d*.031,'#5b21ec')
  }
  sprinkle(n,size=1,celebrate=false){
    for(let i=0;i<n;i++){
      const a=Math.random()*TAU,vel=.47+Math.random()*.986;
      this.fx.push({a,vx:Math.cos(a)*vel,vy:Math.sin(a)*vel-.688,age:0,life:.31+Math.random()*.337+(celebrate?.55:0),size:(.047+Math.random()*.072)*size,r:.62+Math.random()*.42,color:palette[i%palette.length],celebrate})
    }
  }
  burst(word,crown=false){
    this.wobble=crown?.89:.29;this.sprinkle(crown?29:13,crown?1.37:1,crown);
    this.swells.push({age:0,crown})
  }
  gulp(o,ratio,value){
    if(ratio>.34&&this.fx.length<48)this.sprinkle(4,ratio);
    if(this.sincePoint>.237&&ratio>.21){
      this.points.push({age:0,word:'+'+value,dir:(o.x-this.g.x)>0?1:-1,x:o.x,y:o.y});
      this.sincePoint=0
    }
  }
  prepare(dt){
    const g=this.g;
    this.t+=dt;this.sincePoint+=dt;
    this.d=mix(this.d,g.size,1-Math.exp(-dt*5.4));
    this.x=mix(this.x,g.x+g.vx*.139,1-Math.exp(-dt*9.1));
    this.y=mix(this.y,g.y+g.vy*.139,1-Math.exp(-dt*9.1));
    this.wobble=Math.max(0,this.wobble-dt*3.851);
    this.speedX=mix(this.speedX,g.vx/g.size,.145);this.speedY=mix(this.speedY,g.vy/g.size,.145);
    const center=smooth((g.wait-.19)/1.15);
    const w=this.w,h=this.h,min=this.min;
    const base=(this.port?.209:this.wide?.191:.194)+.044*smooth((Math.log(this.d)+1.5)/5);
    const open=1-.186*(1-smooth(this.t/.53));
    this.s=mix(min*base/this.d*open,min/276,center);
    this.cx=w*.5-this.x*this.s*(1-center);
    this.cy=mix(this.baseline,h*.5,center)-this.y*this.s*PITCH*(1-center);
    const shake=min*this.wobble*motion*.0082;
    this.cx+=Math.sin(this.t*61)*shake;this.cy+=Math.cos(this.t*73)*shake;
    this.hx=this.cx+g.x*this.s*(1-center);this.hy=this.cy+g.y*this.s*PITCH*(1-center);
    this.hr=Math.min(this.d*1.25,g.size)*this.s*.5*(1+g.hit*.083);
    this.hr+=smooth((g.wait-.86)/1.49)*min*.364;
    this.endK=smooth((g.wait-1.64)/1.164);
    this.makeList();
  }
  makeList(){
    const {g,s,cx,cy,w,h}=this;
    let n=0;
    for(const o of this.map.items){
      if(o.gone)continue;
      const px=s*o.size;
      if(px<2.33||px>this.min*1.28)continue;
      const x=cx+o.x*s,y=cy+o.y*s*PITCH;
      if(x<-px||x>w+px||y<-px||y>h+px*2.22)continue;
      let alpha=1;
      const locked=o.size>g.size;
      if(locked&&g.state!=='finale'){
        const ratio=o.size/g.size;
        const near=Math.hypot((x-this.hx)/(.55*px+this.hr),(y-this.hy-px*.209)/(.675*px+this.hr*.737));
        alpha=(1-smooth((ratio-2.4)/2.43)*.91)*(.215+.785*smooth((near-.41)/.738));
      }
      const item=this.items[n]||(this.items[n]={});
      item.o=o;item.x=x;item.y=y;item.px=px;item.alpha=alpha;item.locked=locked;n++;
    }
    this.items.length=n
  }
  floor(c){
    const {g,s,cx,cy,w,h,colors:p}=this;
    c.save();c.translate(cx,cy);c.scale(s,s*PITCH);c.rotate(A);
    const screenHalf=Math.hypot(w,h/PITCH)*.565/s;
    const pos=street((w*.5-cx)/s,(h*.5-cy)/s/PITCH);
    if(screenHalf+Math.max(Math.abs(pos.x),Math.abs(pos.y))>8.86){
      const d=96;
      if(s<19){
        rounded(c,-96,-96,192,192,7,'#e7fdff');
        rounded(c,-95.76,-95.1,192.18,192.98,7,p[8]);
        rounded(c,-98,-98,196,196,8,'#e8ffff77');
      }
      c.drawImage(this.terrain,-d,-d,d*2,d*2)
    }
    plaza(c,p,pos.x,pos.y,s,screenHalf);c.restore();
    for(const a of this.map.pads){
      const px=cx+a.x*s,py=cy+a.y*s*PITCH;
      if(px>-s*10&&py>-s*10&&px<w+10*s&&py<h+10*s&&a.width>g.size*.099&&a.width<g.size*3.9)pad(c,px,py,s,this.t,a,a.wait<0||g.state==='ready')
    }
  }
  land(c){
    const {w,h,s,cx,cy,g,hr:r,t}=this;
    const p=g.wait;
    if(g.size>3.7||Math.hypot(this.x,this.y)>31||g.state==='finale'){
      fillSea(c,w,h,this.colors,t);
      if(p<2.37){
        for(let i=0;i<13;i++){
          const a=i*2.341,sx=i%2===0?111:104;
          const pt=turn(Math.cos(a)*sx/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),Math.sin(a)*sx/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))));
          const x=cx+pt.x*s,y=cy+pt.y*s*PITCH;
          if(x>-14*s&&y>-14*s&&x<w+14*s&&y<h+14*s)glyph(c,'boat',x,y+Math.sin(t*2.8+i)*s*.52,9*s,i%2?0:.64)
        }
      }
    }
    if(p>1.637){
      pit(c,w*.5,h*.5,r*.998,PITCH,t,.79,true,0,-.15,true);
      c.save();c.translate(w*.5,h*.5);c.scale(1-this.endK,1-this.endK);c.rotate(this.endK*1.367);c.translate(-w*.5,-h*.5)
    }
    if(this.endK<.999)this.floor(c);
    if(p>1.637)c.restore()
  }
  finishItems(c){
    const {g,hx:x,hy:y,hr:r}=this;
    for(const v of this.items){
      const {o,px}=v,dx=v.x-x,dy=v.y-y;
      const d=Math.hypot(dx,dy);
      const k=smooth((g.wait-.743-d/this.min*.59-o.spin*.524)/1.13);
      if(k>=.995)continue;
      const a=Math.atan2(dy,dx)+k*1.667;
      c.save();c.translate(x+Math.cos(a)*d*(1-k),y+Math.sin(a)*d*(1-k)-Math.sin(k*Math.PI)*this.min*.158);
      if(k>.01)c.rotate(k*3.16);
      sprite(c,o.name,0,0,px*(1+.31*Math.sin(k*Math.PI))*(1-k*k));c.restore()
    }
  }
  effects(c,dt){
    const {hx:x,hy:y,hr:r}=this;
    for(let i=this.fx.length-1;i>=0;i--){
      const f=this.fx[i];f.age+=dt;
      const k=f.age/f.life;
      if(k>=1){this.fx.splice(i,1);continue}
      const a=f.a,s=f.size*r*(1-k*k),m=(f.celebrate?3.6:1.43)*motion;
      const px=x+r*(Math.cos(a)*f.r+f.vx*k*m),py=y+r*(Math.sin(a)*.662*f.r+(f.vy*k+1.38*k*k)*m);
      if(i%3===1)twinkle(c,px,py,s*1.38,f.color,k*2.2);
      else{
        c.save();c.translate(px,py);c.rotate(a+k*4);
        rounded(c,-s,-s*.36,s*1.6,s*.72,s*.21,f.color);c.restore()
      }
    }
    for(let i=this.swells.length-1;i>=0;i--){
      const f=this.swells[i];f.age+=dt;
      const k=f.age/.483;if(k>=1){this.swells.splice(i,1);continue}
      c.globalAlpha=(1-k)*.8;
      c.beginPath();c.ellipse(x,y,r*(1+k*1.3),r*PITCH*(1+k*1.3),0,0,TAU);
      brush(c,f.crown?'#ffe833':'white',r*.105*(1-k))
    }
    for(let i=this.points.length-1;i>=0;i--){
      const f=this.points[i];f.age+=dt;
      const k=f.age/.724;if(k>=1){this.points.splice(i,1);continue}
      c.globalAlpha=Math.min(1,(1-k)*3);
      const sz=clamp(this.min*.0286,14,31)*(1+Math.sin(k*Math.PI)*.199);
      label(c,f.word,x+r*f.dir*(.922+.53*k),y-r*(.55+1.16*k),sz,'#ffeb50','#311751','center','Arial')
    }
    c.globalAlpha=1
  }

  markers(c){
    const {w,h,t,g,s,min,hx:x,hy:y,hr:r}=this;
    let shown=false;
    if(g.size>=4.25){
      for(const o of this.map.marks){
        if(o.gone)continue;
        const X=this.cx+o.x*s,Y=this.cy+o.y*s*PITCH;
        const ratio=o.size/g.size,l=TOYS[o.name];
        const above=Y-o.size*s*(l[5]/l[6])-.041*min+Math.sin(t*3)*.005*min;
        const can=ratio<=1;
        if(X>.047*w&&X<.953*w&&above>min*.128&&above<h-.066*min){
          if(ratio>2.2)continue;
          const radius=clamp(min*.0375,15,30);
          if(can)halo(c,X,above,radius*.61,radius*2.34,'#ffe7169c');
          crownIcon(c,X,above,radius*1.899,can);
          if(!can)label(c,o.size+'米',X,above+radius*1.1,radius*.792,'white','#401b6b');
          if(o===g.hint&&can)shown=true;
        }else if(can&&o===g.hint){
          const a=Math.atan2(Y-y,X-x);
          const loc=Math.min((w*.5-.1*min)/(Math.abs(Math.cos(a))+.00001),(.47*h-.166*min)/(Math.abs(Math.sin(a))+.00001));
          const tx=x+Math.cos(a)*loc,ty=y+Math.sin(a)*loc;
          pointerArrow(c,tx,ty,a,min*.032);
          crownIcon(c,tx-Math.cos(a)*min*.058,ty-Math.sin(a)*min*.058,min*.077);shown=true
        }
      }
    }
    const target=g.hint;
    if(!target||shown&&g.stale<1.35||g.state!=='play')return;
    const X=this.cx+target.x*s,Y=this.cy+target.y*s*PITCH;
    const angle=Math.atan2(Y-y,X-x),dist=Math.hypot(X-x,Y-y);
    const nx=Math.cos(angle),ny=Math.sin(angle);
    const guide=g.stale>.798||g.age<6||!!target.mark||dist>min*.33;
    if(dist<1.27*r)return;
    const k=1.29+.059*Math.sin(t*6);
    const px=x+r*k*nx,py=y+r*k*ny*PITCH;
    c.globalAlpha=guide?.99:.71;
    pointerArrow(c,px,py,angle,r*(guide?.237:.169),target.mark?'#ffe02f':'#62ffd5');
    c.globalAlpha=1;
    if(guide&&dist>r*2.18){
      for(let j=1;j<=3;j++){
        const f=(j+t*2%1)*.263;
        if((k+f)*r>dist-r*.41)continue;
        oval(c,px+nx*f*r,py+ny*f*r,.054*r,.054*r,'#ffffffcf')
      }
    }
    if(g.stale>1.89&&dist<min*.452&&!target.mark){
      const a=target.size*s*.69;
      c.beginPath();c.ellipse(X,Y,a,a*PITCH,0,0,TAU);
      brush(c,'#fff',clamp(r*.046,1.9,5));
      twinkle(c,X+a*.86,Y-a*.49,.144*r,'#ffff8e')
    }
  }
  paint(dt,input){
    this.prepare(dt);
    const c=ctx,{g,w,h,hx:x,hy:y,hr:r,s,t}=this;
    const finish=g.state==='finale'||g.state==='won';
    this.land(c);
    const scene=g.wait;
    if(!finish){
      for(const v of this.items)castShadow(c,v);
      c.globalAlpha=1;
      if(g.boost>0){
        c.save();c.translate(x,y);c.scale(r,r*PITCH);
        for(let i=0;i<6;i++)swoosh(c,1.31,t*3.38+i*TAU/6,.96,'#ffe937',.09,-.21);
        c.restore()
      }
    }
    if(scene<=1.637)pit(c,x,y,r,PITCH,t,g.hit,false,this.speedX,this.speedY,g.boost>0);
    if(finish)this.finishItems(c);
    else{
      for(const v of this.items){
        const o=v.o;
        c.globalAlpha=v.alpha;
        if(o.mark&&!v.locked)halo(c,v.x,v.y-v.px*.391,v.px*.35,v.px*.79,'#ffdd2282');
        sprite(c,o.name,v.x,v.y,v.px);
        if(o.name==='coin'&&v.px>13){
          const a=Math.sin(t*3.19+o.spin*79);
          if(a>.68)twinkle(c,v.x+v.px*.28,v.y-v.px*.349,v.px*(a-.68)*.686,'#fff',t*.484)
        }
      }
      c.globalAlpha=1;
    }
    for(const f of g.falling)drop(c,f,x,y,s,r);
    this.effects(c,dt);
    if(!finish){
      this.markers(c);
      if(g.size>4.25)this.radar(c);
      if(g.state==='ready'){
        const target=this.map.items.find(o=>o.name==='coin'&&o.x>.05&&o.y<0&&Math.hypot(o.x,o.y)<.4);
        if(target){
          const X=this.cx+target.x*s,Y=this.cy+target.y*s*PITCH;
          const a=Math.atan2(Y-y,X-x);
          pointerArrow(c,x+Math.cos(a)*r*(1.35+.174*Math.sin(t*4)),y+Math.sin(a)*r*(1.35+.174*Math.sin(t*4)),a,r*.304,'#79ffcb')
        }
      }
      if(input?.finger){
        const {sx,sy,ux,uy,span}=input;
        oval(c,sx,sy,span,span,'#32244966');brush(c,'#fff9',2.7);
        oval(c,sx+ux*span*.86,sy+uy*span*.86,span*.412,span*.412,'#f9feffde');brush(c,'#3c247476',3)
      }
    }else if(scene>.738&&scene<3.37){
      const k=smooth((scene-.79)/.31)*(1-smooth((scene-3.08)/.26));
      const word=scene>2.558?'全城清空！':'最后一口！';
      if(k>.005)label(c,word,w*.5,h*.144,this.min*.082*k,'#ffea46','#2b124e');
      if(scene>2.696){
        for(let i=0;i<59;i++){
          const px=(.5+Math.cos(4.45*i)*(scene-2.685)*(.527+i%5*.134))*w;
          const py=(.5+Math.sin(i*4.45)*(scene-2.685)*(.66+i%6*.16))*h;
          twinkle(c,px,py,this.min*(.009+i%4*.004),palette[i%palette.length],t+i)
        }
      }
    }
  }
}

