import { eventState } from '../src/timeline.mjs';
import { camera, clamp, mix, add, rng, tau, backdrop, color, glow, star, sphere, circle } from './renderer.mjs';

export const percent = x => (100*x).toFixed(1)+'%';
export function money(x) {
  if(x===0)return '$0';
  return x>=1e9?'$'+(x/1e9).toFixed(2)+'B':'$'+(x/1e6).toFixed(1)+'M';
}
export const routeColor = (event,i) => event.kind==='reported'
  ? (i%2?'255,165,107':'120,214,252') : '210,163,255';
const bearings=[2.78,-.32,1.07];
const focusRadius=102;
const skyRandom=rng(97);
const sky=Array.from({length:1700},()=>[skyRandom(),skyRandom(),skyRandom()**3,skyRandom()]);
const belt=Array.from({length:1250},()=>[skyRandom()*tau,(skyRandom()+skyRandom()-1)*36,skyRandom()]);
const ease = x => x*x*(3-2*x);

function interpolate(a,b,t) {
  return a.map((v,i)=>mix(v,b[i],t));
}
function ringPoint(radius,theta,tilt=0) {
  return [radius*Math.cos(theta),radius*Math.sin(theta)*Math.sin(tilt),
    radius*Math.sin(theta)*Math.cos(tilt)];
}
function length(v) { return Math.hypot(...v) || 1; }

// The two reported trajectories are deliberately offset in height. Neither
// the bearing nor the passage near a business implies contact or causality.
function curve(index,t) {
  if(index===0)return [-595+1050*t, -203+155*t, 190-482*t+40*Math.cos(t*4)];
  if(index===1)return [580-930*t, 172-97*t, -150+560*t+76*Math.sin(t*4)];
  return [-510+1000*t, -35+80*Math.sin(t*tau+index*2), -360+720*t];
}

export function createScene(canvas,layer,activate) {
  const g=canvas.getContext('2d');
  const skyTexture=backdrop();
  const controls=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let width,height,pixel,top,bottom,portrait,scale,cx,cy;
  let yaw=0,pitch=.53,zoom=1,focus=-1,focusLevel=0;
  let target=-1,hover='',time=0,previous=0,dirty=true,scene;
  let motion=!reduced.matches;
  let pointBook=new Map(),bodies=[],labels=[];
  const pointers=new Map();
  let pinchDistance=0;
  const view=()=>camera(yaw,pitch,portrait?Math.PI/2:0);

  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    pixel=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(width*pixel);canvas.height=Math.round(height*pixel);
    g.setTransform(pixel,0,0,pixel,0,0);
    portrait=width<690 && height>width*1.04;
    top=width<690?181:122;
    bottom=width<690?132:112;
    if (height<520) {top=71;bottom=81}
    const h=Math.max(190,height-top-bottom);
    scale=portrait?Math.min(width/630,h/1020):Math.min(width/1140,h/565);
    cx=width*.5;cy=top+h*.51;
    dirty=true;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  function paintSky(){
    g.fillStyle='#040914';g.fillRect(0,0,width,height);
    const z=Math.max(width/skyTexture.width,height/skyTexture.height)*1.12;
    const dx=20*Math.sin(yaw),dy=25*(pitch-.53);
    g.drawImage(skyTexture,(width-z*skyTexture.width)/2+dx,(height-z*skyTexture.height)/2+dy,z*skyTexture.width,z*skyTexture.height);
    for(const [x,y,b,t] of sky){
      const a=.12+b*.52;
      const u=(x*width+dx*(.4+t)+width)%width;
      const v=(y*height+dy*(.4+t)+height)%height;
      const k=.45+b*.94;
      g.fillStyle='rgba(188,211,235,'+a+')';
      g.fillRect(u,v,k,k);
      if(b>.97&&t>.65)glow(g,u,v,5,'168,215,243',.32);
    }
  }

  function line(points,ink,alpha,weight=1,dash=[]){
    g.save(); g.globalAlpha*=alpha;
    g.beginPath();
    points.forEach(([x,y],i)=>i===0?g.moveTo(x,y):g.lineTo(x,y));
    g.lineWidth=weight;g.strokeStyle='rgb('+ink+')';g.setLineDash(dash);g.stroke();g.restore();
  }

  function guide(project,origin,r,tilt,alpha,dashed=false){
    const path=[];
    for(let i=0;i<=144;i++) path.push(project(add(origin,ringPoint(r,i*tau/144,tilt))));
    line(path,'142,185,211',alpha,.88,dashed?[2,6]:[]);
  }

  function geometry(project,fade){
    const origin=[0,0,0];
    guide(project,origin,515,0,.31*fade);
    guide(project,origin,504,0,.19*fade,true);
    guide(project,origin,307,0,.28*fade,true);
    guide(project,origin,112,0,.28*fade);
    for(let i=0;i<120;i++){
      const a=tau*i/120;
      line([project(ringPoint(515,a)),project(ringPoint(i%10===0?531:521,a))],
        '155,197,223',fade*(i%10===0?.68:.34));
    }
    for(let i=0;i<4;i++)line([project(origin),project(ringPoint(520,i*tau/4))],
      '160,199,220',.19*fade,.7,[3,8]);
    for(const [a,dr,k] of belt){
      const [x,y]=project(ringPoint(304+dr,a+time*.0015,.02));
      g.fillStyle='rgba(144,196,226,'+(.37*fade*k)+')';
      g.fillRect(x,y,.4+k,.4+k);
    }
  }

  function eventPath(e,i,project,opacity) {
    const {phase,progress}=eventState(e,scene.day);
    const t=progress;
    const active=phase==='active',ink=routeColor(e,i);
    const route=u=>project(curve(i,u));
    const path=Array.from({length:97},(_,n)=>route(n/96));
    const selected=scene.pin===e.id||hover==='event-'+e.id;
    line(path,ink,opacity*(selected?.82:active?.46:.2),selected?1.6:1,[4,7]);
    const [x,y,z]=route(t);
    const trail=Math.min(t,.19);
    if(active||selected){
      const tracks=Array.from({length:35},(_,k)=>route(t-trail*(1-k/34)));
      for(let k=1;k<tracks.length;k++){
        const strength=k/34;
        line([tracks[k-1],tracks[k]],ink,strength**2*opacity*.20,9);
        line([tracks[k-1],tracks[k]],ink,strength*opacity*.92,1.8);
        const [a,b]=tracks[k];
        g.fillStyle='rgba('+ink+','+.72*strength*opacity+')';
        g.fillRect(a+Math.sin(k*41)*4,b+Math.cos(k*14)*4,1.1,1.1);
      }
    }
    const r=active?6:4;
    bodies.push({z,draw(){
      g.save();g.globalAlpha=opacity*(active||selected?1:.62);
      glow(g,x,y,active?52:23,ink,.53);
      g.translate(x,y);g.rotate(Math.PI/4);
      g.strokeStyle='rgb('+ink+')';g.lineWidth=1.45;
      g.strokeRect(-r,-r,r*2,r*2);
      circle(g,0,0,active?3:1,null,'#fffcf3');
      if(active)circle(g,0,0,14+1.5*Math.sin(time*1.8),'rgba('+ink+',.42)');
      g.restore();
    }});
    if(opacity>.35){
      mark('event-'+e.id,[x,y,z],13,e.name,phase==='closed'?'Closed':phase==='upcoming'?'Upcoming':e.kind==='reported'?'Acquisition':e.kind==='assumption'?'Assumption':'Observation',ink,'event',()=>activate('event',e.id),i===0?-1:1);
    }
  }

  function mark(key,xyz,r,name,sub,ink,kind,fn,side=1){
    pointBook.set(key,{xyz,r,name,sub,ink,kind,fn,side});
  }

  function business(f,i,xyz,project,rotate,alpha,size) {
    const [x,y,z]=project(xyz);
    const local=focus===i?focusLevel:0;
    const radius=focusRadius*scale;
    const r=mix(59*Math.sqrt(f.nicheSales/16.09e9)*size,radius*zoom,local);
    const ink=color(i);
    const pos=rotate(xyz);
    const toStar=pos.map(n=>-n/length(pos));
    const light=interpolate(toStar,[.68,-.56,.42],local);
    // A soft fill keeps the near side readable even when backlit.
    light[2]=clamp(light[2]+.26,-.34,.88);
    const bodyKey='firm-'+i;
    bodies.push({z,draw(){
      g.save();g.globalAlpha=alpha;
      glow(g,x,y,r*2.3,ink,.23);
      const image=sphere(i,light,yaw,pitch,r>75&&!pointers.size);
      g.drawImage(image,x-r,y-r,r*2,r*2);
      circle(g,x,y,r,'rgba('+ink+',.77)',null,1);
      if(hover===bodyKey || local>.3)circle(g,x,y,r+7,'rgba('+ink+',.7)',null,1);
      if(local>.3){
        g.beginPath();g.arc(x,y,r+12,-Math.PI/2,tau*f.share-Math.PI/2);
        g.strokeStyle='rgb('+ink+')';g.lineWidth=3;g.stroke();
      }
      g.restore();
    }});
    const data=scene.relative?percent(f.share)+' mix':money(f.nicheSales);
    if(alpha>.6)mark(bodyKey,[x,y,z],r,f.name,data,ink,'firm',()=>activate('firm',i),i===0?-1:1);

    f.dependencies.forEach((d,j)=>{
      const key='moon-'+i+'-'+j;
      const orbit=mix(r/size+(j?62:36),j?407:300,local);
      const inclination=(j===0?.24:.43)+.1*Math.sin(i);
      const base= i===0?-.55:i===1?-.94:2.52;
      const theta=mix(base,-.42,local)+j*Math.PI+time*(j?.022:.029);
      const offset=ringPoint(orbit,theta,inclination);
      const moon=project(add(xyz,offset));
      const mr=mix(14*Math.sqrt(d.high/16.09e9),52*Math.sqrt(d.highShare),local)*size;
      const [a,b,depth]=moon;
      guide(project,xyz,orbit,inclination,alpha*(.33+.13*local),j===1);
      bodies.push({z:depth,draw(){
        g.save();g.globalAlpha=alpha;
        const c=j?'239,189,124':'166,229,252';
        glow(g,a,b,Math.max(mr*2.9,8),c,.54);
        const shade=g.createRadialGradient(a-.3*mr,b-.4*mr,.07*mr,a,b,Math.max(mr,.1));
        shade.addColorStop(0,'#ffffff');shade.addColorStop(.42,'rgb('+c+')');shade.addColorStop(1,'#34455b');
        circle(g,a,b,mr,'rgba('+c+',.74)',shade,.8);
        if(hover===key||mr<4||local>.4)circle(g,a,b,Math.max(mr+4,6),'rgba('+c+',.6)');
        g.restore();
      }});
      if (alpha>.62 && !(depth<z&&Math.hypot(a-x,b-y)<r)){
        const title=scene.channels[d.channel];
        const fmt=scene.relative?percent:money;
        const lo=scene.relative?d.lowShare:d.low,hi=scene.relative?d.highShare:d.high;
        mark(key,moon,mr,title,fmt(lo)+' – '+fmt(hi),j?'239,189,124':'166,229,252','moon',()=>activate('moon',i,j),j?-1:1);
      }
    });
  }

  function paint(){
    dirty=false;
    paintSky();
    pointBook=new Map(); bodies=[];labels=[];
    const origin=[0,0,0],rotate=view();
    const coords=scene.firms.map((f,i)=>ringPoint(150+600*(1-f.share),bearings[i]??i*2.4));
    const shift=focus<0?origin:coords[focus].map(v=>v*focusLevel);
    const size=scale*zoom;
    const project=xyz=>{
      const [a,b,z]=rotate(xyz.map((v,i)=>v-shift[i]));
      return [cx+a*size,cy+b*size,z];
    };
    const fade=(1-focusLevel)**2;
    if(fade>.01){
      geometry(project,fade);
      const [x,y,z]=project(origin);
      bodies.push({z,draw(){
        g.save();g.globalAlpha=fade;star(g,x,y,32*size,time);
        circle(g,x,y,43*size,'rgba(255,213,143,.5)');
        g.restore();
      }});
      if(fade>.6)mark('center',[x,y,z],32*size,'Footwear','', '255,215,149','niche',()=>activate('summary'));

    }
    // Keep market events in the background of the company lens. Locally
    // scoped events appear only in the wider market and their assigned firm.
    scene.events.forEach((e,i)=>{
      if(focus>=0 && e.scope!=='market' && e.scope!==scene.firms[focus].id)return;
      const course=v=>project(add(v,shift));
      eventPath(e,i,course,1-focusLevel*(e.scope==='market'?.58:.05));
    });
    scene.firms.forEach((f,i)=>{
      const alpha=focus===i?1:fade;
      if(alpha>.01){
        if(fade>.01)guide(project,origin,length(coords[i]),0,fade*.51);
        business(f,i,coords[i],project,rotate,alpha,size);
      }
    });
    bodies.sort((a,b)=>a.z-b.z).forEach(b=>b.draw());
    positionLabels();
  }

  // Labels are native controls. Keep them upright as the camera rotates,
  // and choose an open quadrant instead of putting text over another body.
  function positionLabels(){
    const blocked=[
      [0,0,width<690?180:245,width<690?181:height<760?220:274],
      [width-86,height*.5-82,width,height*.5+82],
      [0,height-147,183,height],[width-158,height-160,width,height],
    ];
    for(const {xyz:[x,y],r} of pointBook.values()) {
      const half=Math.max(10,r+4);
      blocked.push([x-half,y-half,x+half,y+half]);
    }
    const ordered=[...pointBook.entries()].sort(([,a],[,b])=>{
      const order={firm:0,niche:1,event:2,moon:3};
      return order[a.kind]-order[b.kind];
    });
    for(const [id,m] of ordered) {
      const {xyz:[x,y],r,ink,kind,side}=m;
      let btn=controls.get(id);
      if(!btn){
        btn=document.createElement('button');btn.className='node '+kind;
        btn.dataset.node=id;
        btn.innerHTML='<span class="nameplate"><b></b><small></small></span>';
        btn.addEventListener('click',()=>pointBook.get(id)?.fn());
        const hoverOn=()=>{hover=id;dirty=true};
        const hoverOff=()=>{if(hover===id)hover='';dirty=true};
        btn.onpointerenter=hoverOn;btn.onfocus=hoverOn;
        btn.onpointerleave=hoverOff;btn.onblur=hoverOff;
        controls.set(id,btn); layer.append(btn);
      }

      const hit=Math.max(kind==='moon'?24:32,2*r+6);
      btn.style.cssText='left:'+x+'px;top:'+y+'px;width:'+hit+'px;height:'+hit+'px;--tint:'+ink+';z-index:'+(kind==='firm'?1:3);
      const plate=btn.firstChild;
      const show=kind!=='moon'||focusLevel>.65||hover===id;
      if(plate.firstChild.textContent!==m.name)plate.firstChild.textContent=m.name;
      if(plate.lastChild.textContent!==m.sub)plate.lastChild.textContent=m.sub;
      const aria=m.name+' '+m.sub;
      if(btn.getAttribute('aria-label')!==aria)btn.setAttribute('aria-label',aria);
      plate.hidden=!show;
      btn.hidden=x<-r||x>width+r||y<-r||y>height+r;
      if(!show||btn.hidden)continue;
      labels.push({btn,plate,x,y,r,side,ink,kind});
    }
    for(const [key,b] of controls)if(!pointBook.has(key)){if(hover===key)hover='';b.remove();controls.delete(key)}
    const boxes=labels.map(({plate})=>[plate.offsetWidth,plate.offsetHeight]);
    const lower=height-bottom+6;
    labels.forEach(({plate,x,y,r,side,ink,kind},i)=>{
      const [w,h]=boxes[i];
      const d=r+(width<640?10:16), gap=width<640?9:18;
      const u=kind==='event'?-1:1;
      const candidates=kind==='niche'?[[0,1],[0,-1],[1,0],[-1,0]]:
        [[side,u],[-side,u],[side,-u],[-side,-u],[0,u],[0,-u],[side,0],[-side,0]];
      let result,best=Infinity;
      for(const [sx,sy] of candidates){
        let a=x+sx*(d*.8+gap)-(sx===0?w/2:sx<0?w:0);
        let b=y+sy*(d*.72+10)-(sy===0?h/2:sy<0?h:0);
        const left=clamp(a,10,width-w-10),topEdge=clamp(b,top-9,lower-h);
        let cost=Math.abs(a-left)+Math.abs(b-topEdge);
        for(const [l,t,k,j] of blocked){
          const dx=Math.min(left+w+6,k)-Math.max(left-6,l);
          const dy=Math.min(topEdge+h+6,j)-Math.max(topEdge-6,t);
          if(dx>0&&dy>0)cost+=100+dx*dy;
        }
        if(cost<best){best=cost;result=[left,topEdge]}
        if(cost===0)break;
      }
      const [l,t]=result;
      blocked.push([l,t,l+w,t+h]);
      plate.style.transform='translate('+(l-x)+'px,'+(t-y)+'px)';
      const end=[clamp(x,l,l+w),clamp(y,t,t+h)];
      const dx=end[0]-x,dy=end[1]-y,len=Math.hypot(dx,dy);
      if(len>r+8&&kind!=='niche'){
        const start=[x+(r+4)*dx/len,y+(r+4)*dy/len];
        line([start,end],ink,.52,.8);
      }
    });
  }

  function frame(now){
    const dt=Math.min(.05,(now-previous)*.001);
    if(dt<.032&&!dirty){requestAnimationFrame(frame);return}
    previous=now;
    if(motion&&!document.hidden&&!hover&&!pointers.size){time+=dt;dirty=true}
    const level=target<0?0:1;
    if(focusLevel!==level){
      focusLevel=reduced.matches?level:mix(focusLevel,level,1-Math.exp(-dt*10));
      if(Math.abs(focusLevel-level)<.004)focusLevel=level;
      if(!focusLevel)focus=-1;
      dirty=true;
    }
    if(dirty&&scene)paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function magnify(ratio){zoom=clamp(zoom*ratio,.62,2.45);dirty=true}
  const separation=()=>{
    const [a,b]=[...pointers.values()];
    return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    pinchDistance=separation();
  };
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const {clientX:x,clientY:y}=e;
    pointers.set(e.pointerId,{x,y});
    if(pointers.size===2){
      const next=separation();
      if(pinchDistance)magnify(next/pinchDistance);
      pinchDistance=next;
    }else{
      yaw+=(x-prev.x)*.006;
      pitch=clamp(pitch+(y-prev.y)*.004,.25,1.36);
    }
    dirty=true;
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();magnify(Math.exp(-.001*e.deltaY));
  },{passive:false});
  return {
    set(data){scene=data;dirty=true},
    focus(i){target=i;if(i>=0)focus=i;hover='';zoom=1;dirty=true},
    home(){zoom=1;yaw=0;pitch=.53;dirty=true},
    magnify,
    turn(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,.25,1.36);dirty=true},
    toggle(){motion=!motion;return motion},
    get moving(){return motion},
  };
}
