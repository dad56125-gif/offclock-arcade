'use strict';
/* Each toy has a skinned surface and a small, live face texture. */
const Toys = (() => {
  const {clamp} = Squish, TAU=Math.PI*2;
  const names={gao:'工牌哥',tang:'耳机小橘',mei:'花花姐',boss:'王总',frog:'青蛙同学',courier:'骑手阿飞',cat:'年糕',suitcase:'行李箱',boxy:'纸箱',plant:'发财树',cello:'大提琴',bike:'自行车'};
  function image(src) {
    const el=new Image();
    return new Promise((done,fail)=>{el.onload=()=>done(el);el.onerror=()=>fail(src.slice(0,65));el.src=src});
  }
  async function load() {
    const sprites={...MODELS,train:'art/train.webp',door:'art/door.webp',left:'art/pane0.webp',right:'art/pane1.webp'};
    for(let i=0;i<4;i++)sprites['chief'+i]='art/chief'+i+'.webp';
    const pairs=await Promise.all(Object.keys(sprites).map(async k=>[k,await image(sprites[k])]));
    return Object.fromEntries(pairs);
  }
  function ellipse(g,x,y,w,h,col,angle=0) {
    g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU);g.fillStyle=col;g.fill();
  }
  function stroke(g,pts,width,col,arc=false) {
    g.lineWidth=width;g.strokeStyle=col;g.beginPath();g.moveTo(...pts[0]);
    if(arc)g.quadraticCurveTo(...pts[1],...pts[2]);else for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
    g.stroke();
  }
  function face(g,name,mode,look,blink,t) {
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
    g.setTransform(2,0,0,2,132,-80);
    g.lineJoin=g.lineCap='round';
    const pupil='#2d1f2a',eyebrow='#4b2524',lip='#59202a';
    const cat=name==='cat',nerd=name==='gao',boss=name==='boss',frog=name==='frog',mei=name==='mei';
    let eyeY=cat?94:frog?87:nerd?80:81;
    const eyeX=cat?31:nerd?28:frog?22:25;
    const joy=mode==='joy',ouch=mode==='squish',tense=mode==='tense',air=mode==='air',surprise=mode==='shock'||air;
    const sleepy=mode==='rest'&&(nerd||cat);
    for(const k of [-1,1]){
      const x=eyeX*k,y=eyeY;
      const width=frog?6.1:cat?6.9:7.3;
      let h=mei?10.6:9.5;
      if(!cat) {
        let by=nerd?58:frog?74:boss?62:65;
        let tilt=boss?4:nerd?-2.6:0;
        if(ouch) tilt=4;
        if(tense||surprise) {tilt=-3;by-=frog?0:2}
        if(joy)by-=2;
        if(!frog && !(name==='tang'&&surprise&&k<0))
          stroke(g,[[x-k*7,by+tilt],[x-k*1,by-3.9],[x+k*7,by-tilt]],boss?5.7:3.5,eyebrow,true);
        else if(frog)stroke(g,[[x-4,by+1],[x,by-1],[x+5,by+1]],2.6,eyebrow,true);
      }
      if(ouch&&frog) {
        for(const s of [-1,1])stroke(g,[[x-5,y+5*s],[x+5,y-5*s]],3.8,pupil);
      } else if(ouch&&nerd){
        stroke(g,[[x-9,y+1],[x-4,y-4],[x+1,y+3],[x+8,y-2]],3.9,pupil);
      } else if(ouch) {
        stroke(g,[[x+k*7,y-7],[x-k*6,y],[x+k*7,y+5]],4.8,pupil);
        stroke(g,[[x+k*11,y-1],[x+k*16,y-2]],2.1,eyebrow);
      } else if(joy||blink||sleepy&&cat) {
        stroke(g,[[x-8,y+1],[x,y+(joy?-10:sleepy?6:3)],[x+8,y+1]],4.4,pupil,true);
      } else {
        const ex=x+look*2.6,ey=y+(surprise?-1:0);
        if(tense||surprise||boss) {
          ellipse(g,x,y,width+4,h+3,'#b26c4f80');
          ellipse(g,x,y-1,width+3.5,h+2.8,'#fffbeb');
          h*=surprise?.73:.85;
        }
        const ry=sleepy?6.6:h;
        const grad=g.createRadialGradient(ex-3,ey-4,.3,ex,ey,10);
        grad.addColorStop(0,'#544044');grad.addColorStop(.6,'#2f202b');grad.addColorStop(1,'#181728');
        ellipse(g,ex,ey,tense||surprise?width*.75:width,ry,grad);
        ellipse(g,ex-2.2,ey-ry*.44,2,2.35,'#fffbe9');
        ellipse(g,ex+1.7,ey+ry*.37,1.05,1.12,'#e7e9ffb8');
        if(sleepy)stroke(g,[[x-9,y-4],[x+8,y-3]],3.4,pupil);
        if(mei)stroke(g,[[x+k*4,y-6],[x+k*9,y-10]],2.4,pupil);
        if(tense||surprise) {
          const side=x+k*14;
          stroke(g,[[side,y+9],[side+k*3,y+12]],2.2,'#c34d46');
          stroke(g,[[side+k*5,y+7],[side+k*7,y+10]],1.5,'#c34d46');
        }
      }
    }
    let y=cat?114:boss?113:frog?108:107;
    if(cat&&!surprise&&!ouch) {
      stroke(g,[[-13,y],[-6,y+8],[0,y-3]],3,pupil,true);
      stroke(g,[[13,y],[6,y+8],[0,y-3]],3,pupil,true);
    } else if((ouch||tense)&&mei) {
      ellipse(g,0,y+1,7.5,7.4,lip);
      ellipse(g,0,y+4,3.8,2.9,'#ff9075');
    } else if(ouch&&frog) {
      stroke(g,[[-11,y+3],[-7,y-3],[-3,y+2],[0,y-2],[4,y+3],[9,y-3]],3.7,lip);
    } else if(ouch||tense) {
      const w=ouch?16:11;
      g.fillStyle='#fff6df';g.strokeStyle=lip;g.lineWidth=3;
      g.beginPath();g.roundRect(-w,y-3,w*2,ouch?11:8,4);g.fill();g.stroke();
      stroke(g,[[-w+2,y+2],[w-2,y+2]],1.3,'#b77c6d');
      for(let x=-w+7;x<w-2;x+=8)stroke(g,[[x,y-1],[x,y+5]],.9,'#b77c6d');
    } else if(surprise) {
      ellipse(g,0,y,air?8:6,air?10:7,lip);ellipse(g,0,y+4,air?5.2:3.2,air?4:2,'#fb6d62');
    } else if(joy||name==='tang') {
      const w=joy?14:11;
      g.beginPath();g.moveTo(-w,y-4);g.quadraticCurveTo(0,y-1,w,y-4);
      g.bezierCurveTo(w,y+12,-w,y+12,-w,y-4);g.fillStyle=lip;g.fill();
      g.lineWidth=2.5;g.strokeStyle=lip;g.stroke();
      ellipse(g,0,y+5,w*.64,3.5,'#ff7767');
      stroke(g,[[-6,y-2],[1,y],[6,y-2]],2.7,'#fffbe9',true);
    } else {
      const s=mei||frog?8:nerd?-6:-2;
      stroke(g,[[-9,y],[0,y+s],[9,y+1]],3.9,lip,true);
    }
    if(tense||ouch||surprise&&nerd) {
      g.save();g.translate(nerd?-57:49,75+Math.sin(t*6)*3);g.rotate(nerd?-.26:.2);
      g.beginPath();g.moveTo(0,-13);g.bezierCurveTo(-3,-6,-11,5,-6,9);
      g.bezierCurveTo(2,16,14,7,0,-13);
      g.fillStyle='#4fcffc';g.fill();g.strokeStyle='#d5fcff';g.lineWidth=1.6;g.stroke();
      ellipse(g,-2.6,3.8,1.6,3.3,'#fff');
      g.restore();
    }
  }
  function canvas(w,h) {
    const el=document.createElement('canvas');el.width=w;el.height=h;return el;
  }
  const pad=16, nx=17,ny=21, rows=(nx+1)*(ny+1);
  // Bind each vertex to a weighted neighbourhood of collision disks once.
  function bind(f) {
    const out=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++) {
      const u=i/nx*(f.w+pad*2)-pad, v=j/ny*(f.h+pad*2)-pad;
      const x=u-f.w/2+f.ox, y=v-f.h/2+f.oy;
      const dp=[];
      for(let k=0;k<f.c.length;k+=3){
        const dx=f.c[k]-x,dy=f.c[k+1]-y;
        const d=Math.hypot(dx,dy)-.43*f.c[k+2];
        dp.push({k:k/3,r:1/(330+Math.pow(Math.max(0,d),2))});
      }
      dp.sort((a,b)=>b.r-a.r);dp.length=5;
      const weights=dp.reduce((sum,p)=>sum+p.r*p.r,0);
      for(const p of dp)p.r=p.r*p.r/weights;
      out.push({x,y,u:u/f.w,v:v/f.h,dp});
    }
    return out;
  }
  function prepare(r,a) {
    if(!a.living)return;
    const blink=(r.time+a.seq*.633)%(2.63+.27*(a.seq%4))<.097;
    const wet=r.mode==='squish'||r.mode==='tense'||r.mode==='air';
    const key=[r.mode,r.look,blink,wet?Math.round(Math.sin(r.time*6)*3):0].join('/');
    if(a.skin?.id===key)return;
    if(!a.skin)a.skin={canvas:canvas(264,200)};
    a.skin.id=key;
    face(a.skin.canvas.getContext('2d'),a.name,r.mode,r.look,blink,r.time);
    a.skin.changed=true;
  }
  function jellyPose(a,s,t) {
    const idle=!a.held && a.living ? Math.sin(t*2.9+a.seq*1.58):0;
    const bounce=Math.sin((1-a.shock)*9.4)*a.shock*a.soft;
    const yk=1-.083*bounce+.008*idle;
    return {x:a.x,y:a.y+(1-yk)*a.height*s*.46,c:a.c,s:a.s,scale:s,
      fx:(1+.062*bounce-.005*idle)*a.sx*a.scale*s,fy:yk*a.sy*a.scale*s};
  }
  class Flat {
    constructor(el,art) {this.art=art;this.g=el.getContext('2d')}
    reset(){}
    begin(l) {
      const g=this.g;
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
      g.setTransform(l.k,0,0,l.k,l.ox,l.oy);
      g.imageSmoothingQuality='high';
    }
    paint(a,r) {
      prepare(r,a);
      const g=this.g,f=a.form,p=jellyPose(a,r.scale,r.time);
      g.save();
      if(r.clip){g.beginPath();g.rect(-260,0,520,320);g.clip()}
      if(r.pin) {
        g.translate(r.pin.x,r.pin.y);g.scale(r.pin.sx,r.pin.sy);g.translate(-p.x,-p.y);
      }
      g.transform(p.c,p.s,-p.s,p.c,p.x,p.y);g.scale(p.fx,p.fy);
      const d=a.held?22:8;
      g.shadowColor=a.held||r.focus?'#ffba16':'#0c1737aa';g.shadowBlur=d*r.pixel;
      g.shadowOffsetY=(a.held?11:4)*r.pixel;
      g.drawImage(this.art[a.name],f.ox-f.w/2,f.oy-f.h/2,f.w,f.h);
      g.shadowColor='transparent';
      if(a.living)g.drawImage(a.skin.canvas,f.ox-66,f.oy+40-f.cy,132,100);
      g.restore();
    }
  }
  const vs='attribute vec4 vertex;uniform vec4 view;uniform vec2 shift;varying vec2 uv;void main(){uv=vertex.zw; gl_Position=vec4((vertex.xy+shift)*view.xy+view.zw,0.,1.);}';
  const fs='precision mediump float;varying vec2 uv;uniform sampler2D body; uniform sampler2D eyes;uniform vec4 faceRect;uniform vec4 tint;uniform vec4 maskRect;uniform float outline;void main(){if(outline>0.) {float m=min(1.,texture2D(body,uv*maskRect.xy+maskRect.zw).a*outline);gl_FragColor=tint*m;} else {vec4 col=texture2D(body,uv);vec2 p=uv*faceRect.xy+faceRect.zw;vec4 f=texture2D(eyes,p);col=col*(1.-f.a)+f;gl_FragColor=col;}}';
  class Mesh {
    constructor(gl,art) {
      this.gl=gl;
      const program=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program,sh);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      this.vtx=new Float32Array(rows*4);
      this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
      const loc=gl.getAttribLocation(program,'vertex');
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,16,0);
      const indices=[];
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const k=j*(nx+1)+i;indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);
      }
      this.count=indices.length;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      for(const n of ['view','shift','faceRect','tint','maskRect','outline'])this[n]=gl.getUniformLocation(program,n);
      gl.uniform1i(gl.getUniformLocation(program,'body'),0);gl.uniform1i(gl.getUniformLocation(program,'eyes'),1);
      this.empty=this.tex(canvas(2,2));
      this.data={};this.faces=[];
      for(const [name,f] of Object.entries(FORMS)){
        const img=art[name];
        const blur=canvas(f.w+pad*2,f.h+pad*2),g=blur.getContext('2d');
        g.filter='blur(5px)';g.drawImage(img,pad,pad,f.w,f.h);
        this.data[name]={mesh:bind(f),tex:this.tex(img),mask:this.tex(blur)};
      }
    }
    tex(pic) {
      const gl=this.gl,t=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
      return t;
    }
    reset() {
      for(const t of this.faces)if(t)this.gl.deleteTexture(t);
      this.faces=[];
    }
    begin(l) {
      const gl=this.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      this.layout=l;
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(this.view,l.k*2/w,-l.k*2/h,l.ox*2/w-1,1-l.oy*2/h);
    }
    paint(a,r) {
      const gl=this.gl,f=a.form,m=this.data[a.name],p=jellyPose(a,r.scale,r.time);
      prepare(r,a);
      if(r.clip){
        const l=this.layout;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(l.ox-260*l.k),Math.floor(gl.drawingBufferHeight-l.oy-320*l.k),Math.ceil(520*l.k),Math.ceil(320*l.k));
      } else gl.disable(gl.SCISSOR_TEST);
      let k=0;
      for(const q of m.mesh) {
        let tx=0,ty=0;
        for(const w of q.dp) {
          const n=a.nodes[w.k]; tx+=n.dx*w.r;ty+=n.dy*w.r;
        }
        const x=q.x*p.fx,y=q.y*p.fy;
        const slack=a.soft*(a.held?clamp(-a.vx/105,-5,5):Math.sin(a.seq*2+r.time*2)*.58);
        const wave=slack*(q.y/f.h+.04)*r.scale;
        const dx=x*p.c-y*p.s+tx*p.scale+wave,dy=x*p.s+y*p.c+ty*p.scale;
        this.vtx[k++]=r.pin?r.pin.x+dx*r.pin.sx:p.x+dx;
        this.vtx[k++]=r.pin?r.pin.y+dy*r.pin.sy:p.y+dy;
        this.vtx[k++]=q.u; this.vtx[k++]=q.v;
      }
      gl.bufferData(gl.ARRAY_BUFFER,this.vtx,gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE1);
      if(a.living) {
        let t=this.faces[a.seq];
        if(!t)t=this.faces[a.seq]=this.tex(a.skin.canvas);
        else {
          gl.bindTexture(gl.TEXTURE_2D,t);
          if(a.skin.changed)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,a.skin.canvas);
        }
        a.skin.changed=false;
      } else gl.bindTexture(gl.TEXTURE_2D,this.empty);
      gl.uniform4f(this.faceRect,f.w/132,f.h/100,(66-f.w*.5)/132,(f.cy-40-f.h*.5)/100);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.mask);
      const mw=f.w+2*pad,mh=f.h+2*pad;
      gl.uniform4f(this.maskRect,f.w/mw,f.h/mh,pad/mw,pad/mh);
      gl.uniform1f(this.outline,1);
      gl.uniform2f(this.shift,a.held?6:2,a.held?15:6);
      gl.uniform4f(this.tint,.015,.04,.075,a.held?.33:.34);
      gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
      if(a.held||r.focus){
        gl.uniform2f(this.shift,0,0);
        gl.uniform1f(this.outline,a.held?6:3);
        gl.uniform4f(this.tint,.9,.67,.072,.91);
        gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
      }
      gl.bindTexture(gl.TEXTURE_2D,m.tex); gl.uniform1f(this.outline,0);
      gl.uniform2f(this.shift,0,0);gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
    }
  }
  function init(el,art) {
    const gl=el.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    return gl?new Mesh(gl,art):new Flat(el,art);
  }
  return {init,load,names,ellipse,stroke};
})();
