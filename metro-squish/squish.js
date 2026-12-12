'use strict';
/* A pose is a translating, rotating frame with two elastic strain coordinates.
   Rounded contact samples add local dents. Each contact is projected onto
   translation, the two strains, and the two colliding surface samples. */
const Squish = (() => {
  const H = 320, W = 520, X = W/2, STEP = 1/90, HALF_PI = Math.PI/2;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const solids = {suitcase:.053, boxy:.105, plant:.146, cello:.044, bike:.038};

  class Body {
    constructor(name, scale, turns=0) {
      this.name=name;
      this.form=FORMS[name];
      this.scale=scale;
      this.slim=solids[name] || .188;
      this.soft=this.slim/.188;
      this.living=!(name in solids);
      this.width=this.form.size[0]*scale;
      this.height=this.form.size[1]*scale;
      this.mass=Math.sqrt(this.form.area/31000)*scale;
      this.nodes=[];
      const c=this.form.c;
      for(let i=0;i<c.length;i+=3) {
        this.nodes.push({u:c[i]*scale,v:c[i+1]*scale,r:c[i+2]*scale,
          x:0,y:0,rx:0,ry:0,dx:0,dy:0});
      }
      this.inside=false;
      this.held=false;
      this.turns=turns;
      this.angle=this.want=turns*HALF_PI;
      this.x=this.y=this.vx=this.vy=0;
      this.sx=this.sy=1;
      this.ax=this.ay=this.tilt=this.spin=this.lift=this.shock=0;
      this.pressure=this.peak=0;
      this.c=Math.cos(this.angle);
      this.s=Math.sin(this.angle);
      this.alive=0;
      this.sync();
    }
    turn(count=1) {
      this.turns+=count;
      this.want=this.turns*HALF_PI;
      this.shock=Math.max(.38,this.shock);
    }
    put(x,y) {
      this.x=x; this.y=y;
      this.vx=this.vy=0;
      this.inside=true;
      this.sync();
    }
    grip(x,y) {
      this.held=true;
      this.gx=x; this.gy=y;
    }
    drop() {
      this.held=false;
      this.vx*=.15;
      this.vy*=.25;
      this.shock=Math.max(this.shock,.5);
    }
    sync() {
      const c=this.c, s=this.s;
      let l=1e4,t=1e4,r=-1e4,b=-1e4;
      const fx=Math.hypot(this.sx*c,this.sy*s);
      const fy=Math.hypot(this.sx*s,this.sy*c);
      for(const n of this.nodes) {
        const u=n.u*this.sx, v=n.v*this.sy;
        n.x=this.x+u*c-v*s+n.dx;
        n.y=this.y+u*s+v*c+n.dy;
        n.rx=n.r*fx; n.ry=n.r*fy;
        if(n.x-n.rx<l) {l=n.x-n.rx;this.ln=n}
        if(n.x+n.rx>r) {r=n.x+n.rx;this.rn=n}
        if(n.y-n.ry<t) {t=n.y-n.ry;this.tn=n}
        if(n.y+n.ry>b) {b=n.y+n.ry;this.bn=n}
      }
      this.left=l; this.top=t; this.right=r; this.bottom=b;
    }
    contains(x,y,margin=0) {
      if(x<this.left-margin||x>this.right+margin||y<this.top-margin||y>this.bottom+margin)return false;
      for(const n of this.nodes){
        const u=(x-n.x)/(n.rx+margin), v=(y-n.y)/(n.ry+margin);
        if(u*u+v*v<=1) return true;
      }
      return false;
    }
    advance() {
      this.alive+=STEP;
      this.x0=this.x; this.y0=this.y;
      this.sx0=this.sx; this.sy0=this.sy;
      this.shock*=.935;
      this.spin+=-this.tilt*.105-this.spin*.28;
      this.tilt=clamp(this.tilt+this.spin,-.12,.12);
      this.angle+=(this.want-this.angle)*.247;
      if(Math.abs(this.want-this.angle)<.001)this.angle=this.want;
      this.c=Math.cos(this.angle+this.tilt); this.s=Math.sin(this.angle+this.tilt);
      this.ax+=.14*(1-this.sx+.23*(1-this.sy))-.30*this.ax;
      this.ay+=.14*(1-this.sy+.23*(1-this.sx))-.30*this.ay;
      this.sx=clamp(this.sx+this.ax,1-this.slim,1+this.slim*.47);
      this.sy=clamp(this.sy+this.ay,1-this.slim,1+this.slim*.47);
      for(const n of this.nodes) {n.dx*=.77;n.dy*=.77}
      this.weight=(this.held?.08:1)/this.mass;
      this.compliance=(this.held?.65:1)*this.soft/this.mass;
      if(this.held) {
        const dx=this.gx-this.x, dy=this.gy-this.y;
        const k=Math.min(.48,29/Math.max(1,Math.hypot(dx,dy)));
        this.x+=k*dx; this.y+=k*dy;
        this.spin-=clamp(dx*.00012,-.009,.009);
      } else if(this.inside) {
        this.vy+=1790*STEP;
        this.x+=this.vx*STEP;
        this.y+=this.vy*STEP;
      }
      this.sync();
    }
    finish() {
      const vy=this.vy;
      this.vx=clamp((this.x-this.x0)/STEP,-460,460)*.839;
      this.vy=clamp((this.y-this.y0)/STEP,-760,760)*.973;
      if(!this.held && vy>140 && this.vy<vy*.57) {
        this.shock=Math.max(this.shock,Math.min(1,vy/490));
        this.vy=-vy*(.08+this.soft*.16);
      }
      this.ax=clamp(this.sx-this.sx0,-.028,.028);
      this.ay=clamp(this.sy-this.sy0,-.028,.028);
      const force=Math.max(0,1-this.sx,1-this.sy)/this.slim;
      this.pressure+=(force-this.pressure)*.19;
      this.peak=Math.max(this.peak,this.pressure);
    }
  }
  function project(a,n,x,y,d) {
    const u=a.c*x+a.s*y, v=-a.s*x+a.c*y;
    const px=(n.u-n.r*u)*u, py=(n.v-n.r*v)*v;
    const disp=d*a.weight;
    a.x+=disp*x; a.y+=disp*y;
    const k=d*a.compliance;
    a.sx=clamp(a.sx+1.19*k*px/(a.width*a.width),1-a.slim,1+.4*a.slim);
    a.sy=clamp(a.sy+1.19*k*py/(a.height*a.height),1-a.slim,1+.4*a.slim);
    const maxDent=(1.5+.135*n.r)*a.soft;
    n.dx=clamp(n.dx+x*k*.36,-maxDent,maxDent);
    n.dy=clamp(n.dy+y*k*.36,-maxDent,maxDent);
    const torque=(n.x-a.x)*y-(n.y-a.y)*x;
    a.spin+=clamp(torque*disp*.000009,-.006,.006);
  }
  function walls(a,roof) {
    const k=.71/(a.weight+.36*a.compliance);
    if(a.left<-X)project(a,a.ln,1,0,(-X-a.left)*k);
    if(a.right>X)project(a,a.rn,-1,0,(a.right-X)*k);
    if(a.bottom>H)project(a,a.bn,0,-1,(a.bottom-H)*k);
    if(a.top<roof)project(a,a.tn,0,1,(roof-a.top)*k);
    a.sync();
  }
  function collide(a,b,resolve) {
    if(a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom)return 0;
    let worst=0, nx,ny,m,n;
    for(const p of a.nodes){
      if(p.x+p.rx<b.left||p.x-p.rx>b.right||p.y+p.ry<b.top||p.y-p.ry>b.bottom) continue;
      for(const q of b.nodes) {
        const dx=p.x-q.x, rx=p.rx+q.rx;
        if(Math.abs(dx)>=rx)continue;
        const dy=p.y-q.y, ry=p.ry+q.ry;
        if(Math.abs(dy)>=ry)continue;
        const dd=dx*dx/(rx*rx)+dy*dy/(ry*ry);
        if(dd>=1)continue;
        const dist=Math.sqrt(dx*dx+dy*dy);
        const pen=dist>.00001 ? dist/Math.sqrt(dd)-dist : Math.min(rx,ry);
        if(pen<=worst)continue;
        worst=pen; m=p;n=q;
        nx=dist>.00001?dx/dist:1;
        ny=dist>.00001?dy/dist:0;
      }
    }
    if(!resolve||worst===0)return worst;
    // A fast pointer may put a disk through a neighbour. Resolve the deep
    // intersection along their separating axis before surface contacts resume.
    if(worst>Math.min(a.width,b.width,a.height,b.height)*.122) {
      const u=(a.x-b.x)/(a.width+b.width),v=(a.y-b.y)/(a.height+b.height);
      if(u*nx+v*ny<.64*Math.hypot(u,v)) {
        const dx=Math.min(a.right-b.left,b.right-a.left);
        const dy=Math.min(a.bottom-b.top,b.bottom-a.top);
        if(dx<dy){nx=a.x>=b.x?1:-1;ny=0}
        else{nx=0;ny=a.y>=b.y?1:-1}
      }
    }
    const lifted=(a.held||b.held)&&worst>Math.min(a.width,b.width)*.094;
    const force=(lifted?.012:.79)*Math.min(worst,34)/(a.weight+b.weight+.29*(a.compliance+b.compliance));
    project(a,m,nx,ny,force);
    project(b,n,-nx,-ny,force);
    a.sync(); b.sync();
    return worst;
  }
  function rail(a,r,resolve) {
    const [x,y,w,h]=r;
    const l=x-w/2,t=y-h/2;
    if(a.right<=l||a.left>=l+w||a.bottom<=t||a.top>=t+h)return 0;
    let depth=0,n,fx=0,fy=0;
    // A full-height post partitions the car. A rack only blocks samples
    // over its footprint, so a neck or a handle can fit around its end.
    if(h>=H) {
      if(a.x<x) {depth=a.right-l;n=a.rn;fx=-1}
      else {depth=l+w-a.left;n=a.ln;fx=1}
    } else if(w>=W) {
      if(a.y<y) {depth=a.bottom-t;n=a.bn;fy=-1}
      else {depth=t+h-a.top;n=a.tn;fy=1}
    } else {
      for(const p of a.nodes) {
        const dx=p.x-clamp(p.x,l,l+w),dy=p.y-clamp(p.y,t,t+h);
        const len=Math.hypot(dx/p.rx,dy/p.ry);
        if(len>=1)continue;
        const dist=Math.hypot(dx,dy);
        const pen=dist>0?dist/len-dist:Math.min(p.rx,p.ry)+Math.min(w,h)/2;
        if(pen<=depth)continue;
        n=p;depth=pen;
        if(dist>0){fx=dx/dist;fy=dy/dist}
        else if(w>h){fx=0;fy=a.y<y?-1:1}
        else{fy=0;fx=a.x<x?-1:1}
      }
    }
    if(resolve&&depth>0){
      project(a,n,fx,fy,.74*depth/(a.weight+.37*a.compliance));
      a.sync();
    }
    return depth;
  }
  class World {
    constructor(rails=[]) {
      this.rails=rails;
      this.bodies=[];
      this.roof=-36;
      this.tick=0;
    }
    add(name,size=1,turns=0) {
      const a=new Body(name,size,turns);
      this.bodies.push(a);return a;
    }
    step() {
      const set=this.bodies.filter(a=>a.inside);
      for(const a of this.bodies)a.advance();
      for(let it=0;it<7;it++) {
        for(const a of set) {
          walls(a,this.roof);
          for(const r of this.rails)rail(a,r,true);
        }
        const last=set.length-1;
        for(let i=0;i<last;i++) {
          const a=set[it%2?last-i:i];
          for(let j=i+1;j<=last;j++)collide(a,set[it%2?last-j:j],true);
        }
      }
      for(const a of this.bodies)a.finish();
      this.tick++;
    }
    check() {
      let error=0,object=null,kind='';
      for(let i=0;i<this.bodies.length;i++) {
        const a=this.bodies[i];
        if(!a.inside)return {ok:false,kind:'waiting',object:a,error:0};
        const d=Math.max(-X-a.left,a.right-X,-a.top,a.bottom-H);
        if(d>error) {error=d;object=a;kind='edge'}
        for(const r of this.rails){
          const pen=rail(a,r,false);
          if(pen>error){error=pen;object=a;kind='rail'}
        }
        for(let j=0;j<i;j++) {
          const depth=collide(a,this.bodies[j],false);
          if(depth>error) {error=depth;object=a;kind='pinch'}
        }
      }
      return {ok:error<=2.8,error,object,kind};
    }
  }
  return {World,Body,STEP,H,W,X,HALF_PI,clamp};
})();
