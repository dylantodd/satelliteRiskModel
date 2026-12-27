import { firms, channels, market as industry } from '../markets/footwear.mjs';
import { dependencyRange } from '../src/channelExposure.mjs';

const teal = '#70dacb';
const amber = '#ffaf65';
const pale = '#b6cdd4';
const line = '#79a8b4';
const tau = 2 * Math.PI;
const angle = degrees => degrees * tau / 360;
export const pct = n => (100 * n).toFixed(1) + '%';
export const amount = n => '€' + (n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'm';
export const footwearGrowth = firm => (firm.nicheSales > firm.priorNicheSales ? '+' : '') + pct(firm.nicheSales / firm.priorNicheSales - 1);

function text(x, y, label, size, color = pale, align = 'start', weight = 400, cls = 'num') {
  return `<text class="label ${cls}" x="${x}" y="${y}" text-anchor="${align}" fill="${color}" font-size="${size}" font-weight="${weight}">${label}</text>`;
}
function segment(x, y, a, b, stroke = line, opacity = .5, width = 1) {
  return `<path d="M${x} ${y}L${a} ${b}" stroke="${stroke}" opacity="${opacity}" stroke-width="${width}"/>`;
}
function ring(x, y, r, color, opacity = 1, width = 1) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
}
function ticks(x,y,r,count,stroke) {
  return Array.from({length:count}, (_,i) => {
    const t = tau * i / count;
    const cos = Math.cos(t), sin = Math.sin(t);
    const length = i % 5 === 0 ? 7 : 3;
    return segment(x+r*cos,y+r*sin,x+(r+length)*cos,y+(r+length)*sin,stroke,.6);
  }).join('');
}
function cross(x,y,r,color) {
  return segment(x-r,y,x+r,y,color,.7) + segment(x,y-r,x,y+r,color,.7);
}
function body(x,y,r,share) {
  // Shading identifies a company. The rim sweeps through its footwear share.
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#0a303a"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#hatch)" stroke="${teal}"/>
    ${ring(x,y,r+4,teal,.22,2)}
    <circle cx="${x}" cy="${y}" r="${r+4}" fill="none" stroke="${teal}" stroke-width="3"
      pathLength="100" stroke-dasharray="${share*100} 100" transform="rotate(-90 ${x} ${y})"/>
    ${cross(x,y,Math.min(9,r*.42),teal)}`;
}
function satellite(x,y,range,scale,active,relative) {
  if (!range) return text(x,y,'?',16);
  const low = Math.sqrt(relative ? range.lowShare : range.low)*scale;
  const high = Math.sqrt(relative ? range.highShare : range.high)*scale;
  const ink = active ? amber : pale;
  return `<g opacity="${active ? 1 : .62}">
    <circle cx="${x}" cy="${y}" r="${high}" fill="#0b1c26"/>
    <circle cx="${x}" cy="${y}" r="${high}" fill="${ink}" fill-opacity=".17" stroke="${ink}" stroke-width="1.4"/>
    <circle cx="${x}" cy="${y}" r="${low}" fill="${ink}"/>
  </g>`;
}
const ellipse = (x,y,rx,ry,opacity=.5,dash='none') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${line}" stroke-opacity="${opacity}" stroke-dasharray="${dash}"/>`;

function market(event,cx,cy,compact) {
  const rx = compact ? 151 : 301, ry = compact ? 134 : 162;
  const inner = .49;
  const max = Math.max(...firms.map(f => f.nicheSales));
  const marks = [inner,1].map(k => ellipse(cx,cy,rx*k,ry*k,.52) + ellipse(cx,cy,rx*k+5,ry*k+5,.35,'1 6')).join('');
  const niche = ticks(cx,cy,compact?15:21,20,teal)+ring(cx,cy,compact?11:16,teal,.75)+cross(cx,cy,compact?8:12,teal)+
    `<circle cx="${cx}" cy="${cy}" r="3" fill="${teal}"/>` +
    text(cx,cy+(compact?35:45),'FOOTWEAR',compact?12:13,teal,'middle',600);

  // Bearings only separate labels. Close firms are more specialized, not better.
  const bearings = compact ? [203,19,125] : [197,25,124];
  const labels = compact ? [[19,258],[312,328],[123,362]] : [[53,325],[609,405],[401,389]];
  const nodes = firms.map((f,i) => {
    const share = f.nicheSales / f.companySales;
    const factor = share >= .8 ? inner : 1;
    const x = cx + Math.cos(angle(bearings[i]))*rx*factor;
    const y = cy + Math.sin(angle(bearings[i]))*ry*factor;
    const r = Math.sqrt(f.nicheSales/max)*(compact ? 35 : 59);
    const track = r+(compact?20:31);
    const [lx,ly] = labels[i];
    const align = compact && i === 1 ? 'middle' : 'start';
    const leader = segment(x,y+r+8,lx+(align==='middle'?0:6),ly-20,line,.8);
    const local = f.dependencies.map((d,j) => {
      const t = angle([[-38,142],[208,28],[-32,148]][i][j]);
      const range = dependencyRange(f,d);
      return satellite(x+track*Math.cos(t),y+track*Math.sin(t),range,
        (compact?10:16)/Math.sqrt(max),d.channel===event.channel,false);
    }).join('');
    const change = compact ? '' : '   '+footwearGrowth(f);
    return `<g class="hit" role="button" aria-label="Inspect ${f.name}, footwear sales ${amount(f.nicheSales)}" tabindex="0" data-select="${i}">
      ${leader}${ellipse(x,y,track,track,.62)}${body(x,y,r,share)}${local}
      <g class="focus" opacity="0">${ring(x,y,track+6,teal,.7)}</g>
      <circle cx="${x}" cy="${y}" r="${track+6}" fill="transparent"/>
      <rect x="${lx-(align==='middle'?65:0)}" y="${ly-19}" width="${compact?126:172}" height="46" fill="transparent"/>
      ${text(lx,ly,f.name,compact?19:21,'#edf7f9',align,600,'name')}
      ${text(lx,ly+21,amount(f.nicheSales)+change,compact?14:15,pale,align)}
    </g>`;
  }).join('');
  return marks+niche+nodes;
}

function company(f,event,cx,cy,compact) {
  const r = compact?48:78;
  const rx = compact?144:263, ry = compact?96:128;
  const basis = f.nicheSales / f.companySales;
  const nodes = f.dependencies.map((d,j) => {
    const active = event.channel===d.channel;
    const t = angle(j===0?201:21);
    const x = cx+rx*Math.cos(t), y = cy+ry*Math.sin(t);
    const range = dependencyRange(f,d);
    const ly = y+(compact?48:72);
    const lx = x+(j===0?1:-1)*(compact?5:0);
    const ink = active?amber:pale;
    const summary = range ? pct(range.lowShare)+'–'+pct(range.highShare) : 'Unknown';
    return `<g class="hit" role="button" tabindex="0" data-channel="${d.channel}" aria-pressed="${active}" aria-label="${channels[d.channel]} scenario, ${summary} of group sales">
      ${satellite(x,y,range,compact?42:65,active,true)}
      <g class="focus" opacity="0">${ring(x,y,compact?44:64,ink,.6)}</g>
      <rect x="${lx-(compact?78:96)}" y="${y-(compact?40:60)}" width="${compact?156:192}" height="${compact?120:172}" fill="transparent"/>
      ${text(lx,ly,channels[d.channel],compact?16:20,ink,'middle',600,'name')}
      ${text(lx,ly+22,summary,compact?14:17,'#e4eeef','middle')}
    </g>`;
  }).join('');
  return ellipse(cx,cy,rx,ry,.65)+ellipse(cx,cy,rx+6,ry+6,.38,'2 6')+
    ticks(cx,cy,r+11,60,teal)+body(cx,cy,r,basis)+
    `<circle cx="${cx}" cy="${cy}" r="${r*.80}" fill="#0a212b"/>
     <text id="daysLeft" class="num" text-anchor="middle" x="${cx}" y="${cy+(compact?1:3)}" fill="#fff" font-size="${compact?24:34}"></text>
     <text id="dialLabel" class="num" text-anchor="middle" x="${cx}" y="${cy+(compact?17:25)}" fill="${teal}" font-size="${compact?9:12}"></text>`+
    text(cx,cy+r+44,f.name,compact?19:23,'#eff', 'middle',600,'name')+
    text(cx,cy+r+68,pct(basis)+' footwear',compact?14:16,teal,'middle')+nodes;
}

// The same time coordinate drives the entire market. Positions on the
// trajectory have no relation to a company's likelihood of being affected.
function trajectory(compact,fromNiche,focused) {
  const outbound = compact ? 'M220 202 Q240 26 414 42' : 'M420 228 Q509 34 785 54';
  const incoming = compact ? 'M415 148 Q332 8 107 42' : 'M807 226 Q690 -21 268 45';
  const upperArc = compact ? 'M107 42 Q332 8 415 148' : 'M268 45 Q690 -21 807 226';
  const path = fromNiche ? (focused ? upperArc : outbound) : incoming;
  return `<path id="route" d="${path}" stroke="${amber}" stroke-opacity=".67" stroke-width="1.4" fill="none" stroke-dasharray="5 6"/>
    <path id="travel" d="${path}" stroke="${amber}" pathLength="90" stroke-width="1.9" fill="none"/>
    <g id="gates"></g>
    <g id="marker" pointer-events="none"><path d="M0 -9L9 0 0 9 -9 0Z" fill="#0b1c26" stroke="${amber}" stroke-width="2"/>
    <circle r="3" fill="${amber}"/><text id="clockLabel" class="num label" y="-16" fill="${amber}" font-size="${compact?13:14}"></text></g>`;
}

export function renderMap(root,firm,event,compact) {
  const width = compact ? 440 : 840, height = compact ? 408 : 462;
  const cx = width/2, cy = compact ? 202 : 228;
  const grid = segment(cx,12,cx,height-12,line,.22)+segment(12,cy,width-12,cy,line,.22);
  const frame = [0,1,2,3].map(i =>
    `<path transform="translate(${i%2?width-15:15},${i>1?height-15:15}) scale(${i%2?-1:1},${i>1?-1:1})" d="M0 15V0h15" stroke="${line}" opacity=".6" fill="none"/>`
  ).join('');
  root.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="group" aria-label="${firm ? 'Company dependencies' : 'Companies in footwear'}">
    <defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(36)">
      <path d="M0 0V5" stroke="${teal}" stroke-width="1.7" opacity=".72"/></pattern></defs>
    ${frame}${grid}
    ${firm ? company(firm,event,cx,cy,compact) : market(event,cx,cy,compact)}
    ${trajectory(compact,event.origin.kind==='market' && event.origin.id===industry.id,Boolean(firm))}
  </svg>`;
}

export function updateTrajectory(root,day,calendar) {
  const route = root.querySelector('#route');
  const length = route.getTotalLength();
  const point = d => route.getPointAtLength(length*d/90);
  const {x,y} = point(day);
  const label = root.querySelector('#clockLabel');
  root.querySelector('#travel').setAttribute('stroke-dasharray', day+' 100');
  root.querySelector('#marker').setAttribute('transform',`translate(${x} ${y})`);
  label.setAttribute('text-anchor',x>root.querySelector('svg').viewBox.baseVal.width*.83?'end':'middle');
  const probability = calendar.probability;
  label.textContent = 'D+'+day+(probability===null ? '' : ' · p '+Number((100*probability).toFixed(2))+'%');
  root.querySelector('#gates').innerHTML = [calendar.confirmationDay,calendar.startDay].map(d=>{
    const p=point(d);
    return ring(p.x,p.y,4,amber);
  }).join('');
}
