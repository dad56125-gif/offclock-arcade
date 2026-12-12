'use strict';
// Distances are in metres. Keep a fixed street grid and rotate it into the camera's axes.
const TAU=Math.PI*2, A=26*Math.PI/180, CA=Math.cos(A), SA=Math.sin(A), PITCH=Math.sin(53*Math.PI/180);
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const turn=(x,y)=>({x:x*CA-y*SA,y:x*SA+y*CA});
const street=(x,y)=>({x:x*CA+y*SA,y:y*CA-x*SA});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const randomSeed=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const MAPS=[
  {name:'甜圈海湾',tag:'热身',bg:'bay',seed:1244,
   info:'沿海滨大道绕一圈，顺路打包灯塔。',trees:['palm','tree','tree','pink'],parks:[[-1,1],[1,0],[0,2],[-2,-1]],
   landmarks:[['bigDonut','甜圈大厦',-1,-1,16],['lighthouse','汽水灯塔',2,-1,20],['sundae','冰淇淋塔',0,2,23]],
   palette:['#27c8ee','#58e6ef','#b4ed65','#80cf56','#8b99b9','#7887ab','#fffbdf','#fff0d5','#faac83','#ffe1b4','#ffcf90','#fff5d6','#ff7584','#12aa98']},
  {name:'云朵乐园',tag:'进阶',bg:'park',seed:9668,
   info:'抄近路穿过花园，再去坐摩天轮。',trees:['pink','pink','orange','tree'],parks:[[-1,0],[0,1],[0,-2],[1,1],[2,-1],[-2,-2]],
   landmarks:[['wheel','彩虹摩天轮',1,1,18],['castle','棉花糖城堡',-2,1,22],['rocket','冲天火箭',1,-2,26]],
   palette:['#4ba7f7','#75d6ff','#9ef4a6','#62d5aa','#a699cd','#8775b9','#fff7f6','#ffe1ec','#dc9cce','#fee7ec','#ffa2c7','#fff7e4','#f759a6','#7050e0']},
  {name:'霓虹夜市',tag:'挑战',bg:'night',seed:97946,
   info:'跟着霓虹加速带，关掉全城的灯。',trees:['pine','pink','pine','orange'],parks:[[1,0],[-1,1],[-2,-1],[1,2],[0,-2],[-2,2]],
   landmarks:[['arcade','欢乐街机',-2,0,20],['robot','摸鱼机甲',2,2,25],['spire','不夜电视塔',1,-2,29]],
   palette:['#293d90','#3270c7','#508eaa','#28648c','#53558a','#333565','#a3c8ff','#7e76be','#484083','#645595','#44367e','#97edff','#f675bc','#2eeadc']}
];
const SIZE={coin:.125,phone:.22,phoneB:.22,donut:.235,donutB:.235,burger:.28,soda:.322,tea:.322,gift:.42,pot:.54,cone:.51,hydrant:.59,chair:.725,chairB:.725,
  table:1.05,bench:1.33,benchB:1.33,lamp:.93,shade:1.74,shadeB:1.74,scoot:1.55,scootB:1.55,cart:1.96,cartB:1.96,
  tree:2.56,pine:2.69,orange:2.56,palm:2.47,pink:2.56,car:3.33,carG:3.33,carB:3.33,police:3.6,taxi:3.6,food:4.78,bus:5.28,busB:5.28,
  villa:5.75,villaB:5.75,villaP:5.75,villaG:5.75,villaY:5.75,store:6.95,diner:6.95,cafe:6.95,bakery:6.95,clinic:6.95,
  flat:8.25,flatB:9.3,flatP:9.3,flatR:9.3,flatV:8.25,high:13.5,highB:11.75,highY:13.5,highV:14.8,highP:11.75};
const LEVELS=[
  [.25,'硬币','零钱归我！','coin'],[.322,'奶茶','吸管也不放过','soda'],[.51,'路锥','此路很通！','cone'],[.725,'椅子','请起立！','chair'],
  [1.05,'餐桌','连桌端走！','table'],[1.74,'阳伞','露天自助餐','shade'],[2.56,'大树','吃点绿色的','tree'],
  [3.6,'出租车','打车？打包！','taxi'],[5.75,'房子','一口一套房','villa'],[8.25,'公寓','整栋带走！','flat'],
  [11.75,'高楼','天际线掉了','highB'],[16,'地标','瞄准皇冠！','bigDonut']
];
const formatSize=m=>m<1?Math.floor(m*100+.0001)+'厘米':(Math.floor(m*10+.0001)/10)+'米';
const roundScore=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
function makeCity(id){
  const map=MAPS[id],rand=randomSeed(map.seed),pick=list=>list[Math.floor(rand()*list.length)];
  const items=[],parks=[],pads=[],marks=[],lots=[];
  function add(name,x,y,scale=1,mark=''){
    const size=(SIZE[name]||1)*scale;
    const o={...turn(x,y),gx:x,gy:y,name,size,mark,spin:rand(),gone:false};
    if(mark) marks.push(o);
    items.push(o);return o;
  }
  function strip(x,y,a,length,width){
    pads.push({...turn(x,y),gx:x,gy:y,a:a+A,length,width,wait:0,cs:Math.cos(a+A),sn:Math.sin(a+A)})
  }
  for(const [name,title,i,j,size] of map.landmarks)add(name,i*28,j*28,size,title);
  // The first rings are spaced so any direction crosses a string of small bites.
  function ring(r,n,fn,offset=0,jitter=.03){
    for(let i=0;i<n;i++){
      const a=TAU*(i+offset+(rand()-.5)*jitter)/n+id*.46;
      const [name,scale=1]=fn(i);
      add(name,r*Math.cos(a),r*Math.sin(a),scale);
    }
  }
  ring(.328,7,i=>[i===2?'phone':'coin'],.24);
  ring(.57,12,i=>[i%3===0?(i%2?'donut':'phoneB'):'coin'],.12);
  ring(.889,15,i=>[[['burger','coin','soda','phone','donut'],['tea','coin','phone','burger','donutB'],['phoneB','soda','coin','burger','donut']][id][i%5]],.55,.21);
  ring(1.36,18,i=>[pick(i%3?['donut','phoneB','burger','tea','gift']:['cone','pot','soda'])],.06,.18);
  ring(1.99,20,i=>[pick(i%2?['cone','gift','hydrant','pot']:['gift','soda','phone','burger'])],.41,.15);
  ring(2.76,22,i=>[pick(i%3?['pot','cone','chair','chairB','hydrant']:['gift','soda','donutB'])],.64,.14);
  ring(3.72,23,i=>[pick(i%2?['chair','chairB','pot','chair']:['hydrant','table','gift','chairB'])],.51,.08);
  ring(4.96,25,i=>[pick(i%3?['table','lamp','chairB','table']:['bench','benchB','chair'])],.08,.18);
  ring(6.37,26,i=>[pick(i%3?['chair','chairB','pot','table','benchB']:['cart','shade','scoot','table'])],.51,.12);
  ring(8.29,26,i=>[pick(i%2?['shade','shadeB','cart','cartB','scootB']:['table','bench','benchB','scoot'])],.06,.13);
  for(let s of [-1,1]){
    for(let i=-3;i<=3;i++){
      add(pick(map.trees),i*3.02,s*10.34,i%2?.9:1.02);
      add(pick(map.trees),s*10.34,i*3.02,i%2?.9:1.02);
    }
    for(let k=-2;k<=2;k++){
      add(pick(['cone','pot','scoot','lamp']),k*3.02+1.46,s*9.99);
      add(pick(['cone','pot','scootB','lamp']),s*10.09,k*3.02-1.49);
    }
    strip(s*4,0,0,1.96,.78);strip(0,s*4,Math.PI/2,1.96,.78);
  }
  const villa=['villa','villaB','villaP','villaG','villaY'],shops=['cafe','bakery','diner','store','clinic'],flats=['flat','flatB','flatP','flatR','flatV'],high=['high','highB','highY','highP','highV'];
  const n=3,step=28;
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    const x=i*step,y=j*step,dist=Math.max(Math.abs(j),Math.abs(i));
    const park=map.parks.some(([ii,jj])=>i===ii&&j===jj),marker=marks.find(m=>m.gx===x&&m.gy===y);
    lots.push({x,y,park,marker,variant:Math.floor(rand()*5)});
    if(!dist||marker)continue;
    if(park){
      parks.push({x,y});
      for(let s of [-1,1])for(let k=-1;k<=1;k++){
        add(pick(map.trees),x+k*6.51,y+s*7.33,1.18);
        add(pick(map.trees),x+s*7.42,y+k*4.38);
      }
      for(let s of [-1,1]){
        add(pick(['food','cart','cartB']),x+4.67*s,y);
        add(pick(['bench','benchB']),x+4.61*s,y+3.86);
        add('shade',x+4.61*s,y-3.56);
      }
      strip(x,y,((i+j+id)%2)*Math.PI/2,13,4);
      continue;
    }
    if(dist===1||rand()<.32){
      for(let a of [-1,1])for(let b of [-1,1]){
        const type=rand();
        const choices=dist===1?(type<.55?villa:type<.88?shops:flats):(type<.21?villa:type<.57?shops:flats);
        add(pick(choices),x+a*5.12,y+b*5.12);
      }
      for(let s of [-1,1]){
        add(pick(map.trees),x+s*8.34,y,.91);
        add(pick(map.trees),x,y+s*8.34,.92)
      }
    }else if(rand()<.62){
      add(pick(high),x,y-1.638);
      for(let s of [-1,1]){
        add(pick(villa),x+s*5.861,y+7.15,.88);
        add(pick(map.trees),x+s*8.72,y-4.68);
        add(pick(map.trees),x+s*8.72,y+1.382);
      }
    }else{
      for(let a of [-1,1]){
        add(pick(flats),x+4.965*a,y+4.965*a);
        add(pick(shops),x-4.965*a,y+4.965*a);
      }
    }
  }
  // Small roads carry cars, while continuous express strips link the three crown districts.
  for(let i=-3;i<=2;i++){
    const q=14+i*28;
    for(let j=-3;j<=3;j++){
      const p=j*28;
      for(let s of [-1,1]){
        const near=Math.abs(q)<16&&Math.abs(p)<30;
        const h=near?['taxi','carG','police','food']:['taxi','carG','police','bus','food'];
        const v=near?['car','carB','car','carB']:['car','carB','busB'];
        add(pick(h),p+s*(3.4+rand()*5.2),q+(near?-.65:1.2)*s);
        add(pick(v),q+(near?.62:1.2)*s,p+s*(3.4+rand()*5.2));
        if(near){
          add(pick(['scoot','cart','bench','chair']),p+s*1.37,q-2.283*s);
          add(pick(['scootB','cartB','benchB','chairB']),q+2.126*s,p+s*1.38);
        }
        if(Math.abs(q)<=43){
          add(rand()<.5?'cone':'lamp',p+9*s,q+2.74*s);
          add(pick(['cone','hydrant','pot']),q-2.913*s,p+9*s)
        }
      }
      if(Math.abs(q)<43&&(j+i+id)%2===0){
        strip(p,q,0,10.8,3.9);strip(q,p,Math.PI/2,10.8,3.9);
      }
    }
  }
  items.sort((a,b)=>a.y-b.y);
  return {map,id,items,pads,marks,parks,lots};
}

class Feast {
  constructor(id,emit=()=>{}){
    this.city=makeCity(id);
    this.emit=emit;
    this.x=this.y=this.vx=this.vy=this.age=this.score=this.combo=this.bestCombo=this.count=this.boost=this.comboTime=this.hit=this.eaten=this.wait=this.stale=0;
    this.size=LEVELS[0][0];
    this.level=0;
    this.time=60;
    this.state='ready';
    this.goal=null;
    this.falling=[];
    this.last='';this.biggest=null;
    this.hint=null;this.hintTime=0;
  }
  seek(){
    let best=Infinity,chosen=null;
    for(const o of this.city.items){
      if(o.gone||o.size>this.size||o.size<this.size*.12&&!o.mark)continue;
      const dx=o.x-this.x,dy=o.y-this.y;
      const w=o.mark?.018:1;
      const cost=(dx*dx+dy*dy+.75*this.size*this.size)*w/(o.size**1.66);
      if(cost<best){best=cost;chosen=o}
    }
    this.hint=chosen;this.hintTime=.25;
  }
  take(o){
    o.gone=true;
    const ratio=o.size/this.size;
    this.count++;
    if(!this.biggest||o.size>this.biggest.size)this.biggest=o;
    if(ratio>.085||o.mark){
      this.combo=this.comboTime>0?this.combo+1:1;
      this.bestCombo=Math.max(this.bestCombo,this.combo);
      this.comboTime=2.04;
      this.stale=0;
    }
    const gain=Math.sqrt(this.size**2+o.size**2*(.302-.022*this.city.id)*(1+Math.min(this.combo,16)*.012));
    this.size=Math.min(44,gain);
    const value=Math.ceil((12+Math.pow(o.size,1.32)*20)*(1+Math.min(this.combo,30)*.061))+(o.mark?5000:0);
    this.score+=value;
    this.hit=Math.max(this.hit,Math.min(1,ratio+.18));
    const dx=o.x-this.x,dy=o.y-this.y;
    if(ratio>.034||o.mark)this.falling.push({o,age:0,dx,dy,duration:o.mark?.65:.238+ratio*.19,dir:dx>.0?1:-1});
    this.emit('gulp',{o,ratio,value});
    const old=this.level;
    while(this.level<LEVELS.length-1&&this.size>=LEVELS[this.level+1][0])this.level++;
    if(this.level>old)this.emit('level',LEVELS[this.level]);
    if(o.mark){
      this.eaten++;this.last=o.mark;
      this.emit('crown',o);
      if(this.eaten===3){
        this.state='finale';this.wait=0;
        this.score+=Math.floor(this.time*1000)+10000;
        this.emit('clear');
      }
    }
  }
  step(dt,ux,uy){
    if(this.state==='ready'){
      if(ux*ux+uy*uy<.005)return;
      this.state='play';this.emit('go');
    }
    if(this.state!=='play'&&this.state!=='finale')return;
    this.age+=dt;
    this.hit=Math.max(0,this.hit-dt*4.35);
    for(let i=this.falling.length-1;i>=0;i--){
      const f=this.falling[i];
      f.age+=dt;if(f.age>=f.duration)this.falling.splice(i,1);
    }
    if(this.state==='finale'){
      this.wait+=dt;
      if(this.wait>3.62){this.state='won';this.emit('end',true)}
      return;
    }
    this.time=Math.max(0,this.time-dt);
    if(this.time<=0){this.state='lost';this.emit('end',false);return}
    this.comboTime=Math.max(0,this.comboTime-dt);
    if(!this.comboTime)this.combo=0;
    this.stale+=dt;
    this.boost=Math.max(0,this.boost-dt);
    const d=this.size;
    const cruise=d*(1.45-.714*smooth((Math.log(d)+.25)/3.2));
    const speed=cruise*(this.boost?1.45:1)*(1+Math.min(15,this.combo)*.007);
    const mag=Math.max(1,Math.hypot(ux,uy));
    const drag=1-Math.exp(-dt*(ux||uy?14:22));
    this.vx=mix(this.vx,speed*ux/mag,drag);
    this.vy=mix(this.vy,speed*uy/mag,drag);
    let pos=street(this.x+dt*this.vx,this.y+dt*this.vy);
    const limit=94-Math.min(9,d*.25);
    Object.assign(this,turn(clamp(pos.x,-limit,limit),clamp(pos.y,-limit,limit)));
    for(const strip of this.city.pads){
      strip.wait-=dt;
      if(strip.wait>0||strip.width<d*.1||strip.width>d*2.5)continue;
      const dx=this.x-strip.x,dy=this.y-strip.y;
      if(Math.abs(dx*strip.cs+dy*strip.sn)<strip.length*.5&&Math.abs(-dx*strip.sn+dy*strip.cs)<strip.width*.5+d*.17){
        strip.wait=5.5;
        if(this.boost<.46)this.emit('boost');
        this.boost=1.69;
      }
    }
    const reach=d*(.505+(this.boost?.19:0)+Math.min(12,this.combo)*.005);
    for(const o of this.city.items){
      if(o.y>this.y+reach)break;
      if(o.gone||o.y<this.y-reach||o.size>d||Math.abs(o.x-this.x)>reach)continue;
      const r=reach+o.size*(o.mark?.046:-.063);
      if((o.x-this.x)**2+(o.y-this.y)**2<=r*r){
        this.take(o);
        if(this.state==='finale')break;
      }
    }
    this.hintTime-=dt;
    if(this.hintTime<=0||!this.hint||this.hint.gone)this.seek()
  }
}

