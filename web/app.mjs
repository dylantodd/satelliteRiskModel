import { snapshot, channels, rates } from '../markets/footwear.mjs';
import { events as reports } from '../markets/footwearEvents.mjs';
import { dayNumber, isoDate, eventState, extent } from '../src/timeline.mjs';
import { createScene, percent, money, routeColor } from './map.mjs';

const $=id=>document.getElementById(id);
const snapshots={2024:snapshot(2024),2025:snapshot(2025)};
const data={firms:snapshots[2025],channels,events:[...reports],relative:false,day:dayNumber('2025-07-08'),pin:null};
let year=2025, firmIndex=-1, serial=0, timer=null, span, milestones;
let picking=null;
const calendarFormat=new Intl.DateTimeFormat('en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const formatDate=d=>calendarFormat.format(new Date(d*86400000));
const labelDate=iso=>formatDate(dayNumber(iso));
const kindLabel={reported:'Reported',observation:'My observation',assumption:'My assumption'};
const scene=createScene($('space'),$('objects'),activate);

// Only controlled markup enters the templates. Encode all free-text notes.
function escapeText(value) {
  const node=document.createElement('span');
  node.textContent=value;
  return node.innerHTML;
}
const anchor=(url,name)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
const row=(label,value)=>`<div class="cardRow"><span>${label}</span><span>${value}</span></div>`;
const scopeLabel=e=>data.firms.find(f=>f.id===e.scope)?.name ?? 'Market';
const range=(d,relative)=>relative
  ? percent(d.lowShare)+' – '+percent(d.highShare)
  : money(d.low)+' – '+money(d.high);

function update(){
  const company=firmIndex>=0;
  $('back').hidden=!company;
  $('crumb').hidden=company;
  $('title').textContent=company ? data.firms[firmIndex].name : 'Footwear';
  $('basis').textContent=company
    ? 'Channel bounds · '+(data.relative?'% of group sales':'USD')
    : data.relative ? 'Footwear share of group sales' : 'Footwear sales · USD';
  $('usd').setAttribute('aria-pressed',String(!data.relative));
  $('relative').setAttribute('aria-pressed',String(data.relative));
  $('motion').setAttribute('aria-pressed',String(scene.moving));
  $('count').textContent=data.events.length;
  scene.set(data);
}

function dismiss() {
  $('inspector').hidden=true;
  data.pin=null;
  picking=null;
  scene.set(data);
}
function card(kicker,title,html) {
  $('content').innerHTML=`<div class="eyebrow">${kicker}</div><h2>${escapeText(title)}</h2>${html}`;
  $('inspector').hidden=false;
}
function focusFirm(i){
  dismiss();
  firmIndex=i;
  data.relative=firmIndex>=0;
  scene.focus(i);
  scene.home();
  update();
}

function showFirm(i) {
  const f=data.firms[i];
  data.pin=null;scene.set(data);
  picking={kind:'firm',i};
  card('FY '+year+' · Company',f.name,
    row('Footwear sales',money(f.nicheSales))+row('Group sales',money(f.companySales))+
    row('Footwear mix',percent(f.share))+
    f.dependencies.map((d,j)=>`<button data-moon="${j}">${channels[d.channel]} ↗</button>`).join('')+
    `<div class="links">${anchor(f.report,'Company disclosure')}</div>`);
  document.querySelectorAll('[data-moon]').forEach(b=>b.onclick=()=>showMoon(i,Number(b.dataset.moon)));
}
function showMoon(i,j){
  const f=data.firms[i],d=f.dependencies[j];
  data.pin=null;scene.set(data);
  picking={kind:'moon',i,j};
  card('FY '+year+' · '+f.name+' dependency',channels[d.channel]+' footwear',
    `<div class="big">${range(d,data.relative)}</div><p>${range(d,!data.relative)}${data.relative?' of annual sales':' of group sales'}</p>
    <p>Possible sales through this channel. The company reports product and channel totals separately.</p>
    <button id="math">Show bounds</button> <button id="inspect">Company</button>`);
  $('math').onclick=()=>windowPanel('FY '+year+' · '+f.name,'How the range works',`
    ${row('Group',money(f.companySales))}${row('Footwear',money(f.nicheSales))}${row(channels[d.channel],money(d.sales))}
    <p><b>Minimum · ${money(d.low)}</b><br>Footwear plus channel sales minus group sales, floored at zero.</p>
    <p><b>Maximum · ${money(d.high)}</b><br>The smaller of footwear and channel sales.</p>
    <p>The same sale can belong to both categories. Figures use the reported totals before display rounding. The range does not predict losses.</p>
    <p>${anchor(f.report,'Company disclosure')}</p>`);
  $('inspect').onclick=()=>firmIndex===i ? showFirm(i) : focusFirm(i);
}
function activate(kind,i,j){
  if(kind==='summary')return summary();
  if(kind==='firm')return firmIndex===i ? showFirm(i) : focusFirm(i);
  if(kind==='moon')return showMoon(i,j);
  if(kind==='event')return showEvent(i);
}

function showEvent(id){
  const e=data.events.find(x=>x.id===id);
  if(!e)return dismiss();
  picking={kind:'event',id};
  data.pin=id;
  scene.set(data);
  const source=e.kind==='reported';
  card(kindLabel[e.kind]+' · '+scopeLabel(e),e.title,`
    <div class="secondary">${e.category}</div>
    ${row(source?'Announced':'Start',labelDate(e.start))}
    ${row(source?'Closed':'End',labelDate(e.end))}
    <p id="phase"></p>
    <p>${escapeText(e.description)}</p>
    ${source ? '<div class="links">'+e.sources.map(link=>anchor(link.url,link.label)).join('')+'</div>' : ''}
    <button id="jump">Jump to start</button>
    ${source ? '' : '<button id="remove">Remove</button>'}`);
  $('jump').onclick=()=>seek(dayNumber(e.start));
  if(!source)$('remove').onclick=()=>{
    dismiss();data.events=data.events.filter(item=>item!==e);
    layoutTimeline();seek(data.day);update();
  };
  showPhase(e);
}
function showPhase(e){
  const {phase}=eventState(e,data.day);
  const days=Math.abs(dayNumber(e.end)-data.day);
  const length=days+' day'+(days===1?'':'s');
  const reported=e.kind==='reported';
  $('phase').textContent=phase==='upcoming'?(reported?'Before announcement':'Before start'):
    phase==='closed'?(reported?'Deal closed':'Window ended'):
    length+(reported?' to closing':' to end');
}

function playIcon(){
  $('play').setAttribute('aria-label',timer?'Pause event replay':'Play event replay');
  $('play').innerHTML='<svg viewBox="0 0 20 20"><path d="'+(timer?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 2L18 10L5 18Z')+'"/></svg>';
}
function pause(){clearInterval(timer);timer=null;playIcon()}
function seek(n,stop=true){
  if(stop)pause();
  data.day=Math.max(span.start,Math.min(span.end,n));
  $('day').value=data.day;
  $('date').textContent=formatDate(data.day);
  $('day').setAttribute('aria-valuetext',formatDate(data.day));
  $('day').style.setProperty('--fill',ratio(data.day)+'%');
  $('prev').disabled=data.day<=milestones[0];
  $('next').disabled=data.day>=milestones.at(-1);
  if(picking?.kind==='event')showPhase(data.events.find(e=>e.id===picking.id));
  scene.set(data);
}
const ratio=d=>100*(d-span.start)/(span.end-span.start);
function layoutTimeline() {
  span=extent(data.events);
  milestones=[...new Set(data.events.flatMap(e=>[dayNumber(e.start),dayNumber(e.end)]))].sort((a,b)=>a-b);
  $('day').min=span.start;
  $('day').max=span.end;
  $('ribbon').innerHTML=data.events.map((e,i)=>{
    const left=ratio(dayNumber(e.start));
    return `<i style="left:${left}%;width:${ratio(dayNumber(e.end))-left}%;top:${i%3*4}px;background:rgb(${routeColor(e,i)})"></i>`;
  }).join('');
  const narrow=innerWidth<690;
  const start=new Date(span.start*86400000);
  const months=[];
  for(let k=1;k<1200;k++){
    const n=Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+k,1)/86400000;
    if(n>span.end)break;
    if(ratio(n)>3&&ratio(n)<97)months.push(n);
  }
  const wide=span.end-span.start>310;
  const max=narrow?(wide?3:5):(wide?7:11);
  $('months').innerHTML=months.filter((_,i)=>i%Math.max(1,Math.ceil(months.length/max))===0).map(n=>{
    const s=new Date(n*86400000).toLocaleString('en-US',{month:'short',year:wide?'2-digit':undefined,timeZone:'UTC'});
    return `<span style="left:${ratio(n)}%">${s}</span>`;
  }).join('');
}
$('play').onclick=()=>{
  if(timer)return pause();
  if(data.day===span.end)seek(span.start);
  timer=setInterval(()=>{
    seek(data.day+Math.max(1,Math.ceil((span.end-span.start)/250)),false);
    if(data.day>=span.end)pause();
  },100);
  playIcon();
};
$('day').oninput=()=>seek(+$('day').value);
$('prev').onclick=()=>seek(milestones.filter(n=>n<data.day).at(-1)??span.start);
$('next').onclick=()=>seek(milestones.find(n=>n>data.day)??span.end);

function windowPanel(kicker,title,html){
  pause();
  $('kicker').textContent=kicker;
  $('heading').textContent=title;
  $('body').innerHTML=html;
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
}
function summary(){
  windowPanel('Annual snapshot · FY '+year,'Footwear positioning',`
    ${data.firms.map((f,i)=>{
      const other=snapshots[year===2025?2024:2025][i];
      return `<button class="dialogRow" data-firm="${i}"><span><b>${f.name}</b>
        <small>${money(f.companySales)} group sales</small></span><strong>${money(f.nicheSales)} · ${percent(f.share)}<small>FY ${year===2025?2024:2025} · ${money(other.nicheSales)}</small></strong></button>`;
    }).join('')}
    <p>Each percentage is footwear’s share of that company’s sales. Select a company to inspect its two sales channels.</p>
    <p>The annual snapshot stays fixed during event replay. Both years use the FY2025 reports, including their prior-year comparatives. This is a retrospective view.</p>
    <details id="compare"><summary>Compare channel dependence</summary>
    <p>Feasible footwear sales by channel, as a share of group sales and in USD.</p>
    ${data.firms.map(f=>f.dependencies.map(d=>`<div class="dialogRow"><span>${f.name}<small>${channels[d.channel]}</small></span><strong>${range(d,true)}<small>${range(d,false)}</small></strong></div>`).join('')).join('')}
    </details>
    <details><summary>Sources &amp; USD conversion</summary>
    ${data.firms.map(f=>'<p>'+anchor(f.report,f.name)+' · '+f.note+'</p>').join('')}
    <p>Source amounts use thousands of euros. The annual average rates are $${rates[2024].toFixed(4)} for 2024 and $${rates[2025].toFixed(4)} for 2025 per euro. USD changes include exchange-rate movement.</p>
    <p>${anchor('https://fred.stlouisfed.org/series/AEXUSEU','Federal Reserve · AEXUSEU')}</p></details>`);
  document.querySelectorAll('[data-firm]').forEach(b=>b.onclick=()=>{$('modal').close();focusFirm(+b.dataset.firm)});
}
function ledger(){
  windowPanel('Event replay · '+formatDate(data.day),'Market events',`
    ${data.events.map((e,i)=>`<button class="dialogRow" data-event="${i}">
      <span class="symbol" style="color:rgb(${routeColor(e,i)})">◇</span>
      <span><b>${escapeText(e.title)}</b><small>${kindLabel[e.kind]} · ${scopeLabel(e)} · ${labelDate(e.start)}</small></span>
      <strong>${eventState(e,data.day).phase}</strong></button>`).join('')}
    <p>Paths show elapsed time. A transaction’s close date says nothing about losses at another company.</p>
    <div class="actions"><button id="new" class="primary">Add event</button></div>`);
  document.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{
    const e=data.events[+b.dataset.event];$('modal').close();
    if(firmIndex>=0)focusFirm(-1);
    showEvent(e.id);
  });
  $('new').onclick=addEvent;
}

function addEvent(){
  const date=isoDate(Math.min(dayNumber('2100-12-31'),Math.max(dayNumber('1900-01-01'),data.day)));
  windowPanel('Local overlay · This tab only','Add an event',`
    <form id="entry">
      <label>Event name<input id="name" maxlength="50" placeholder="New entrant in running shoes" required></label>
      <div class="row"><label>Evidence<select id="kind"><option value="assumption">Assumption</option><option value="observation">My observation</option></select></label>
        <label>Applies to<select id="scope"><option value="market">Whole market</option>
        ${data.firms.map((f,i)=>`<option value="${f.id}" ${firmIndex===i?'selected':''}>${f.name}</option>`).join('')}</select></label></div>
      <div class="row"><label>Start<input type="date" id="start" required min="1900-01-01" max="2100-12-31" value="${date}"></label>
        <label>End<input type="date" id="end" required min="1900-01-01" max="2100-12-31" value="${isoDate(Math.min(dayNumber('2100-12-31'),dayNumber(date)+30))}"></label></div>
      <p id="notice" role="alert"></p>
      <p>Temporary marker only. It changes no financial figures, stays in this tab and disappears when you reload.</p>
      <div class="actions"><button type="button" id="cancel">Cancel</button><button class="primary" type="submit">Place event</button></div>
    </form>`);
  $('name').focus();
  $('cancel').onclick=()=>$('modal').close();
  $('entry').onsubmit=ev=>{
    ev.preventDefault();
    const title=$('name').value.trim(), start=$('start').value, end=$('end').value;
    const scope=$('scope').value;
    if(!title){$('notice').textContent='Enter a name.';return}
    if(end<start){$('notice').textContent='The end cannot precede the start.';return}
    const e={id:'local-'+(++serial),name:title,title,kind:$('kind').value,category:'Local entry',start,end,scope,
      description:'The selected date window and scope are your inputs. Financial impact is unassessed.',sources:[]};
    data.events.push(e);
    $('modal').close();
    if(firmIndex>=0)focusFirm(-1);
    layoutTimeline();seek(dayNumber(start));update();showEvent(e.id);
  };
}
const guide=[
  ['◎','Company','Area = footwear sales. Closer = more specialized.'],
  ['○','Satellite','Sales channel. Size = upper bound. Click for range.'],
  ['◇','Event','Path = time. Proximity carries no risk score.'],
  ['◷','Replay','Moves events. FY changes the company snapshot.'],
];
$('key').onclick=()=>windowPanel('Market view','Map key',guide.map(([icon,title,desc])=>
  `<div class="dialogRow"><span class="symbol">${icon}</span><span><b>${title}</b><small>${desc}</small></span></div>`).join('')+
  '<p>In company view, satellite size uses share of group sales. Orbital drift is illustrative.</p>');
$('add').onclick=addEvent;
$('summary').onclick=summary;
$('events').onclick=ledger;
$('close').onclick=()=>$('modal').close();
$('dismiss').onclick=dismiss;
$('modal').onclick=e=>{if(e.target===$('modal')){
  const b=$('modal').getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close();
}};
$('back').onclick=()=>focusFirm(-1);
$('home').onclick=()=>scene.home();
$('closer').onclick=()=>scene.magnify(1.17);
$('farther').onclick=()=>scene.magnify(1/1.17);
$('motion').onclick=()=>{scene.toggle();update()};
function refresh(){
  update();
  if(picking?.kind==='firm')showFirm(picking.i);
  if(picking?.kind==='moon')showMoon(picking.i,picking.j);
}
$('year').onchange=()=>{year=+$('year').value;data.firms=snapshots[year];refresh()};
$('usd').onclick=()=>{data.relative=false;refresh()};
$('relative').onclick=()=>{data.relative=true;refresh()};
window.addEventListener('resize',layoutTimeline);
document.addEventListener('keydown',e=>{
  if($('modal').open)return;
  if(e.key==='Escape'){
    if(picking)dismiss();
    else if(firmIndex>=0)focusFirm(-1);
    else scene.home();
  }
  if(e.target.matches('select,input'))return;
  const move={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.07],ArrowDown:[0,-.07]}[e.key];
  if(move){e.preventDefault();scene.turn(...move)}
});
layoutTimeline();seek(data.day);update();
