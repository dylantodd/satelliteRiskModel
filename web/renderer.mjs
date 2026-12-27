// Orthographic 3D camera. Screen depth increases toward the observer.
// Orthographic projection preserves cross sectional area at different depths.
export const tau = 2 * Math.PI;
export const clamp = (n,a,b) => Math.max(a,Math.min(n,b));
export const mix = (a,b,t) => a+(b-a)*t;
export const add = (a,b) => a.map((v,i)=>v+b[i]);
export function camera(yaw,pitch,roll) {
  const c=Math.cos(yaw), s=Math.sin(yaw), h=Math.cos(pitch), v=Math.sin(pitch);
  const a=Math.cos(roll), b=Math.sin(roll);
  return ([x,y,z])=>{
    const left = x*c+z*s, front = z*c-x*s, down = y*h+front*v;
    return [left*a-down*b, left*b+down*a, front*h-y*v];
  };
}

export function rng(seed) {
  return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}
const random=rng(522);
const values=Float32Array.from({length:256*256},random);
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;
  u=u*u*(3-2*u);
  v=v*v*(3-2*v);
  const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
  return mix(mix(values[c+a],values[c+b],u),mix(values[d+a],values[d+b],u),v);
}
function terrain(x,y,n=5) {
  let amp=.51,sum=0;
  for(let i=0;i<n;i++){
    sum+=amp*noise(x,y);
    const xx=1.72*x-1.13*y+5;
    y=1.13*x+1.72*y-3;
    x=xx;
    amp*=.5;
  }
  return sum;
}
function buffer(w,h) {
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  return el;
}
export function glow(g,x,y,r,ink,alpha) {
  const light=g.createRadialGradient(x,y,0,x,y,r);
  for (const [t,k] of [[0,1],[.12,.7],[.31,.32],[.60,.075],[1,0]]) {
    light.addColorStop(t,'rgba('+ink+','+alpha*k+')');
  }
  g.fillStyle=light;
  g.fillRect(x-r,y-r,2*r,2*r);
}

// A faint, deterministic dust field, independent of measurements.
export function backdrop() {
  const w=980,h=620;
  const out=buffer(w,h),ctx=out.getContext('2d'),im=ctx.createImageData(w,h);
  for(let j=0,k=0;j<h;j++) for(let i=0;i<w;i++,k+=4){
    const u=i/w, v=j/h;
    const cloud=terrain(u*4,v*5);
    const d=v+u*.61-.83+(cloud-.48)*.52;
    const filaments=terrain(11*u+cloud,12*v-cloud,6);
    const gas=Math.exp(-13*d*d)*filaments*filaments;
    const glint=gas*cloud*cloud*175;
    const hue=.5+.48*Math.sin(7*u+cloud*.6);
    const pale=random()*2;
    im.data[k]=4+pale+glint*(.3+.28*hue);
    im.data[k+1]=9+pale+glint*(.59+.11*hue);
    im.data[k+2]=18+pale+glint*(1-.25*hue);
    im.data[k+3]=255;
  }
  ctx.putImageData(im,0,0);
  return out;
}

const palettes = [[78,207,188],[103,160,245],[215,151,234]];
export const color = index => palettes[index%palettes.length].join(',');
const caches=new Map();

// Cast one parallel ray per texel. The hit normal gives both lighting and
// spherical texture coordinates. Cache the result while the camera is still.
export function sphere(index,light,yaw,pitch,large) {
  const key=[index,...light.map(v=>Math.round(v*14)),Math.round(yaw*16),Math.round(pitch*12),large].join('/');
  if (caches.has(key)) return caches.get(key);
  const n=large?396:192;
  const out=buffer(n,n),ctx=out.getContext('2d'),im=ctx.createImageData(n,n);
  const base=palettes[index%palettes.length];
  const [lx,ly,lz]=light;
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  for (let j=0,k=0;j<n;j++) for(let i=0;i<n;i++,k+=4){
    const x=(2*i+1)/n-1,y=(2*j+1)/n-1,q=1-x*x-y*y;
    if(q<=0)continue;
    const z=Math.sqrt(q);
    const lat=Math.asin(clamp(y*cp-z*sp,-1,1));
    const lon=Math.atan2(x,z*cp+y*sp)+yaw;
    const a=3*Math.cos(lon)*Math.cos(lat)+index*32;
    const b=3*Math.sin(lon)*Math.cos(lat)+Math.sin(lat)*4;
    const coast=terrain(a,b,4);
    const detail=terrain(a*2+coast*2,b*2+coast,5);
    const level=(coast*.65+detail*.35);
    const contour = Math.pow(Math.abs(Math.cos(level*54)),14);
    const grid = Math.min(Math.abs(Math.sin(lon*9)),Math.abs(Math.sin(lat*12)))<.039;
    const diffuse=Math.pow(Math.max(0,.09+.91*(lx*x+ly*y+lz*z)),.78);
    const relief=.44+level*.64+(level>.518?.17:0)+.16*contour;
    const rim=Math.pow(1-z,2.2);
    for (let c=0;c<3;c++){
      const rock=base[c]*relief*(.09+diffuse);
      const air=base[c]*(rim*.82+(grid?.095:0)+.024)+diffuse*diffuse*47;
      im.data[k+c]=rock+air+[3,7,15][c]+(random()-.5)*7;
    }
    im.data[k+3]=255*clamp(q*n*.5,0,1);
  }
  ctx.putImageData(im,0,0);
  if(caches.size>14)caches.delete(caches.keys().next().value);
  caches.set(key,out);
  return out;
}

export function circle(g,x,y,r,stroke,fill,width=1) {
  g.beginPath();g.arc(x,y,r,0,tau);
  if (fill){g.fillStyle=fill;g.fill()}
  if (stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
export function star(g,x,y,r,time) {
  g.save();
  g.translate(x,y);
  g.globalCompositeOperation='lighter';
  glow(g,0,0,r*6.5,'249,156,69',.25);
  glow(g,0,0,r*2.8,'255,186,96',.67);
  glow(g,0,0,r*1.64,'255,215,133',.85);
  g.save();
  g.scale(1,.018);
  glow(g,0,0,r*7,'255,197,115',.54);
  g.restore();
  g.globalCompositeOperation='source-over';
  const sun=g.createRadialGradient(-r*.15,0,0,0,0,r);
  sun.addColorStop(0,'#fffef3');sun.addColorStop(.72,'#fff3c2');sun.addColorStop(1,'#ffbd69');
  circle(g,0,0,r,'#ffefbd',sun);
  for(let i=0;i<270;i++){
    const phi=i*2.39996;
    const d=r*(.99+.09*Math.sin(i*77)+.08*Math.sin(time+phi*6));
    circle(g,d*Math.cos(phi),d*Math.sin(phi),.38+.28*Math.sin(i),'#fffbd75c');
  }
  g.restore();
}
