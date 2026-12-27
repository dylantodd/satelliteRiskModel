import { projectResponse } from '../src/scenario.mjs';
import { baseline, calendar } from '../examples/scenarios.mjs';
import { firms, events, channels } from '../markets/footwear.mjs';
import { exposureFor } from '../src/channelExposure.mjs';
import { renderMap, updateTrajectory, amount, pct, footwearGrowth } from './map.mjs';

const $ = id => document.getElementById(id);
let selected = null;
let event = events[0];
let scale = 'amount';
let day = 0;
let timer;
const schedules = new Map();
const responses = new Map();
const schedule = () => schedules.get(event.id) ?? calendar;
const localKey = () => selected.id + '/' + event.channel;
const response = () => responses.get(localKey()) ?? baseline;
const units = d => Math.abs(d) + (Math.abs(d) === 1 ? ' day' : ' days');
const shareRange = x => pct(x.lowShare) + ' to ' + pct(x.highShare);
const euroRange = x => amount(x.low) + ' to ' + amount(x.high);
const groupChannel = (f,key) => f.dependencies.find(d => d.channel===key).sales;
const titles = {
  confirmationDay: 'Confirmation', startDay: 'Onset',
  bufferDays: 'Delay to first impact', leadDays: 'Response duration',
};
const compact = matchMedia('(max-width:620px)');
const view = $('map');

function draw() {
  renderMap(view,selected,event,compact.matches);
  updateTrajectory(view,day,schedule());
  if (selected) updateDecision();
}
function controls() {
  $('event').value = event.id;
  $('description').textContent = event.description;
  const source = event.origin.label;
  const reach = event.reach.industries?.length > 1 ? 'Cross-industry' : 'One niche';
  $('origin').innerHTML = '<span>Origin <b>'+source+'</b></span><span>Reach <b>'+reach+'</b></span>';
  $('title').textContent = selected ? selected.name : 'Footwear';
  $('subtitle').textContent = selected
    ? 'FY2025 · '+amount(selected.nicheSales)+' · '+footwearGrowth(selected)+' YoY'
    : 'FY2025 · Select a company to inspect';
  $('viewMode').hidden = Boolean(selected);
  $('back').hidden = !selected;
  const local = selected ? 'Footwear via channel (%)' : 'Footwear via channel (€)';
  $('legend').innerHTML = `
    <span><i class="key company"></i>${selected ? 'Footwear mix' : 'Footwear sales'}</span>
    <span><i class="key active"></i>${local}</span>
    <span><i class="key event"></i>Shared event</span>`;
}

function plotRows() {
  const data = firms.map(f => exposureFor(f,event));
  const relative = scale === 'share';
  const limit = relative ? 1 : Math.max(...data.map(x => x?.high ?? 0),1);
  $('rows').innerHTML = data.map((x,i) => {
    const label = x ? (relative ? shareRange(x) : euroRange(x)) : 'Unknown';
    const floor = x ? (relative ? x.lowShare : x.low)/limit : 0;
    const top = x ? (relative ? x.highShare : x.high)/limit : 0;
    return `<button class="firm" data-select="${i}"><span class="sectionTitle">
        ${firms[i].name}<span class="num">${label}<b>›</b></span></span>
        <span class="bar"><i style="width:${100*floor}%"></i><b style="width:${100*(top-floor)}%"></b></span></button>`;
  }).join('');
  $('basis').textContent = relative ? 'Share of all company sales · 0 to 100%' : 'Annual sales · scale from €0 to '+amount(limit);
  for (const b of document.querySelectorAll('[data-scale]')) {
    b.setAttribute('aria-pressed',String(b.dataset.scale===scale));
  }
  // Only claim a clear leader when its entire feasible interval is higher.
  const leader = data.findIndex((a,i) => a && data.every((b,j) => i===j ||
    (b && (relative ? a.lowShare>b.highShare : a.low>b.high))));
  const channel = channels[event.channel].toLowerCase();
  $('insight').textContent = leader<0
    ? 'The ranges overlap. Ask for footwear sales by channel before ranking the firms.'
    : relative
      ? firms[leader].name+' has the highest share of group sales tied to '+channel+' footwear, even at its minimum.'
      : 'Even the lowest possible '+channel+' footwear sales at '+firms[leader].name+' exceed both peers’ upper limits.';
}

function numberField(key, value) {
  return `<label>${titles[key]} <span class="number"><input type="number" id="${key}" min="0" max="90" step="1" value="${value}" required> days</span></label>`;
}
function marketPanel() {
  const s = schedule();
  $('panel').innerHTML = `
    <section class="block">
      <div class="sectionTitle"><h3>${channels[event.channel]} footwear</h3>
        <div class="switch" role="group" aria-label="Comparison units"><button data-scale="amount" aria-label="Euros">€</button><button data-scale="share" aria-label="Percentage">%</button></div>
      </div>
      <p class="muted" id="basis"></p>
      <div class="rows" id="rows"></div>
      <div class="rangeKey"><span><span class="bar"><i></i></span>Minimum</span><span><span class="bar"><b></b></span>Range up to maximum</span></div>
      <p class="note" id="insight" aria-live="polite"></p>
    </section>
    <section class="block">
      <div class="sectionTitle"><h3>Shared assumptions</h3><button class="micro" id="how">How it works</button></div>
      <div class="dates">${numberField('confirmationDay',s.confirmationDay)}${numberField('startDay',s.startDay)}</div>
      <label class="setting">Event probability
        <span class="number"><input type="number" id="probability" min="0" max="100" step="0.01" placeholder="Unknown" value="${s.probability===null?'':+(s.probability*100).toFixed(5)}"> %</span>
      </label>
      <p class="muted">Assume the event occurs. Sales through the channel measure dependence. Actual losses could be zero.</p>
    </section>`;
  plotRows();
  document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => {
    scale = b.dataset.scale;
    plotRows();
  });
  $('how').onclick = showSources;
  for (const key of ['confirmationDay','startDay','probability']) {
    const field = $(key);
    field.oninput = () => {
      stop();
      if (!field.validity.valid) return;
      const value = key === 'probability'
        ? (field.value==='' ? null : field.valueAsNumber/100) : field.valueAsNumber;
      schedules.set(event.id,{ ...schedule(), [key]: value });
      tick();
    };
    field.onblur = () => {
      if (field.validity.valid) return;
      const v=schedule()[key];
      field.value = key==='probability' ? (v===null?'':v*100) : v;
    };
  }
}

function slider(key,max) {
  return `<div class="setting"><label for="${key}">${titles[key]}</label><output id="${key}Value" for="${key}"></output></div>
    <input type="range" id="${key}" min="0" max="${max}" value="${response()[key]}">`;
}

function companyPanel() {
  const f = selected, x = exposureFor(f,event);
  const portion = f.nicheSales / f.companySales;
  $('panel').innerHTML = `
    <section class="block">
      <div class="sectionTitle"><h3>${channels[event.channel]} footwear</h3><button class="micro" id="how">Show math</button></div>
      <div class="large">${x ? shareRange(x) : 'Unknown'}</div>
      <p class="detail">${x ? euroRange(x)+' of '+amount(f.companySales)+' group sales' : 'No sales basis available'}</p>
      <div class="mix">
        <div class="setting">Footwear ${pct(portion)}<span>Other ${pct(1-portion)}</span></div>
        <div class="bar"><i style="width:${portion*100}%"></i></div>
      </div>
    </section>
    <section class="block">
      <div class="sectionTitle"><h3>Company assumptions</h3><button class="micro" id="undo">Restore</button></div>
      <p class="muted">Test a response for ${f.name}. Timing is illustrative.</p>
      ${slider('bufferDays',40)}${slider('leadDays',90)}
      <div class="result" id="result">
        <strong id="margin"></strong>
        <p id="interpret"></p>
        <p id="deadline"></p>
      </div>
    </section>`;
  $('how').onclick = showSources;
  $('undo').onclick = () => {
    stop();
    responses.delete(localKey());
    for(const key of Object.keys(baseline)) $(key).value = baseline[key];
    tick();
  };
  for (const key of Object.keys(baseline)) {
    $(key).oninput = () => {
      stop();
      responses.set(localKey(),{...response(),[key]:$(key).valueAsNumber});
      tick();
    };
  }
}

function updateDecision() {
  const values = response();
  const t = projectResponse(schedule(),values,day);
  for (const key of Object.keys(baseline)) {
    $(key+'Value').textContent = units(values[key]);
    $(key).setAttribute('aria-valuetext',units(values[key]));
  }
  const distance = t.impactDay - day;
  $('daysLeft').textContent = Math.abs(distance)+'d';
  $('dialLabel').textContent = distance>0?'TO IMPACT':distance===0?'IMPACT':'SINCE IMPACT';
  $('daysLeft').setAttribute('fill',distance<=0?'#ffaf65':'#f0fbfa');
  $('result').classList.toggle('late',t.slackDays<0);
  $('margin').textContent = t.slackDays===0 ? 'On time, no margin' : units(t.slackDays)+(t.canWait ? ' to spare' : ' late');
  $('interpret').textContent = 'If work begins on day '+t.actionDay+', it finishes on day '+t.finishIfWaitingDay+
    '. First possible impact is day '+t.impactDay+'.';
  $('deadline').textContent = t.latestStartDay<0 ? 'Even a day 0 start would be late.' :
    'Latest start · Day '+t.latestStartDay+(t.latestStartDay<day?' (passed)':'');
}

function tick() {
  const s = schedule();
  $('day').value = day;
  $('today').textContent = 'D+'+String(day).padStart(2,'0');
  $('day').setAttribute('aria-valuetext','Day '+day);
  $('phase').textContent = day>=s.startDay
    ? (day>=s.confirmationDay ? 'Disruption underway' : 'Underway · unconfirmed')
    : (day>=s.confirmationDay ? 'Confirmed · pending onset' : 'Awaiting confirmation');
  $('marks').innerHTML = `<span>Confirmation D${s.confirmationDay}</span><span>Onset D${s.startDay}</span>
    <i style="left:${100*s.confirmationDay/90}%"></i><i style="left:${100*s.startDay/90}%"></i>`;
  if (selected) updateDecision();
  updateTrajectory(view,day,s);
}

function show() {
  controls();
  if (selected) companyPanel();
  else marketPanel();
  draw();
  tick();
}
function inspect(i) {
  stop();
  const old = selected;
  const origin = view.querySelector('[data-select="'+i+'"] circle[fill="transparent"]');
  const frame = view.getBoundingClientRect();
  const rect = origin?.getBoundingClientRect();
  selected = i===null?null:firms[i];
  show();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const dx = rect ? rect.x + rect.width/2 - frame.x - frame.width/2 : 0;
    const dy = rect ? rect.y + rect.height/2 - frame.y - frame.height/2 : 0;
    view.querySelector('svg').animate([
      {transform: 'translate('+dx+'px,'+dy+'px) scale('+(rect ? .48 : 1.15)+')', opacity:.12},
      {transform: 'translate(0,0) scale(1)', opacity:1}
    ], {duration:340,easing:'cubic-bezier(.17,.7,.25,1)'});
  }
  const target = selected ? $('back') : view.querySelector('[data-select="'+firms.indexOf(old)+'"]');
  target?.focus({preventScroll:true});
  if (window.innerWidth<=960) window.scrollTo(0,0);
}
function switchEvent(next) {
  stop();
  event=next;
  show();
}
function activate(e) {
  const hit=e.target.closest('[data-select],[data-channel]');
  if (!hit) return;
  if (hit.dataset.channel) {
    switchEvent(events.find(x => x.channel===hit.dataset.channel));
    view.querySelector('[data-channel="'+event.channel+'"]').focus({preventScroll:true});
  } else inspect(Number(hit.dataset.select));
}
function playIcon(playing) {
  $('play').setAttribute('aria-label',playing?'Pause timeline':'Play timeline');
  $('play').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${playing?'M4 3h4v14H4zM12 3h4v14h-4z':'M5 2L18 10L5 18Z'}"/></svg>`;
}
function stop() {
  clearInterval(timer);
  timer=null;
  playIcon(false);
}

function dialog(title,html) {
  stop();
  $('dialogTitle').textContent=title;
  $('notes').innerHTML=html;
  $('dialog').showModal();
  $('dialog').scrollTop=0;
}
function showSources() {
  const f = selected ?? firms[1];
  const x = exposureFor(f,event);
  const channel = groupChannel(f,event.channel);
  const exact = n => (n/1000).toLocaleString('en-US',{ maximumFractionDigits:3 });
  dialog('Sources & method',`
    <h3>${f.name} · ${channels[event.channel].toLowerCase()} footwear</h3>
    <p>Both totals come from the same year and company. The tables do not show their intersection. The lowest possible overlap is the part that cannot fit outside the channel. The highest is the smaller of the two totals.</p>
    <p><strong>Minimum</strong> = max(0, ${exact(f.nicheSales)} + ${exact(channel)} − ${exact(f.companySales)}) = €${exact(x.low)}m<br>
    <strong>Maximum</strong> = min(${exact(f.nicheSales)}, ${exact(channel)}) = €${exact(x.high)}m</p>
    <p>Dividing each endpoint by total group sales gives ${shareRange(x)}. These are feasible limits based on published figures. A product-by-channel breakdown would narrow them. They say nothing about how much revenue would actually be lost.</p>
    <h3>Reported sales · FY2025 · € millions</h3>
    <table><thead><tr><th>Source</th><th>Group</th><th>Shoes</th><th>Wholesale</th><th>Direct</th></tr></thead><tbody>
      ${firms.map(company => `<tr><td><a href="${company.report}" target="_blank" rel="noopener noreferrer">${company.name} ↗</a></td>
      ${[company.companySales,company.nicheSales,groupChannel(company,'wholesale'),groupChannel(company,'direct')].map(n=>'<td>'+exact(n)+'</td>').join('')}</tr>`).join('')}
    </tbody></table>
    <p>All three firms report for the year ending December 31, 2025. The comparison covers footwear of all types. Growth uses the reported FY2024 footwear comparatives in nominal euros.</p>
    ${firms.map(company=>'<p><strong>'+company.name+'</strong> · '+company.note+'</p>').join('')}
    <h3>Source and reach</h3>
    <p>Wholesale orders slow within the footwear niche. The payment outage starts outside it and could also reach banking. Only footwear is modeled here. The entire direct channel is a screening category. Which stores, partners or transactions actually use that network is unknown.</p>
    <h3>Scenario assumptions</h3>
    <p>The event, its dates and each response are hypothetical. Probability starts unknown. Any percentage entered describes the assumed chance of the event by day 90. The exercise follows the case in which it happens, with no probability weighting.</p>
    <p>First impact = onset + local delay. If no work has started, the earliest start under a wait-for-confirmation policy is the later of confirmation and the selected day. Margin = first impact − start − response duration. All deadlines use elapsed calendar days from day 0.</p>`);
}

$('key').onclick = () => dialog('Map key',`
  <h3>Company · position and composition</h3>
  <p>Circle area shows annual footwear sales across the three companies. The inner orbit is for firms earning at least 80% from footwear. The rim traces that share. A closer orbit means greater specialization. Bearings are for readability.</p>
  <h3>Satellite · local dependency</h3>
  <p>Each company has a wholesale and a direct channel. An amber satellite marks the channel touched by the selected event. Its filled core shows the smallest possible footwear overlap. Its outline shows the largest. A hollow circle can mean a zero minimum.</p>
  <p>Across the market, satellite areas use euros. Inside a company, areas use shares of group sales. Select a satellite in company view to change the scenario. The central dial counts the days to or since the assumed first impact.</p>
  <h3>Diamond · shared event</h3>
  <p>A niche event starts at the center of the market view. An external event comes from the edge. The company view keeps this event on a separate track above the local dependencies. Each position along the dashed path is one point in a 90-day scenario. Rings mark confirmation and onset. Passing near a company carries no meaning. The dependency match determines which sales are relevant.</p>
  <p>Changing a shared date affects every company in that scenario. Changing a local delay or response duration affects just that company and channel. The cursor assumes work has yet to start. Reset clears all edits.</p>`);
$('sources').onclick = showSources;
$('close').onclick = () => $('dialog').close();
$('back').onclick = () => inspect(null);
$('reset').onclick = () => {
  stop();
  schedules.clear(); responses.clear();
  selected=null; event=events[0]; day=0; scale='amount';
  show();
};
$('play').onclick = () => {
  if (timer) { stop(); return; }
  if (day===90) { day=0; tick(); }
  playIcon(true);
  timer=setInterval(() => {
    day++;
    tick();
    if(day>=90) stop();
  },185);
};
$('day').oninput = () => {
  stop();
  day=$('day').valueAsNumber;
  tick();
};
$('event').innerHTML = events.map(e => '<option value="'+e.id+'">'+e.title+'</option>').join('');
$('event').onchange = () => switchEvent(events.find(e=>e.id===$('event').value));
$('panel').addEventListener('click',activate);
view.addEventListener('click',activate);
view.addEventListener('keydown',e=>{
  if (e.key==='Enter'||e.key===' ') { e.preventDefault(); activate(e); }
});
document.addEventListener('keydown',e=>{
  if (e.key==='Escape'&&!$('dialog').open&&selected) inspect(null);
});
compact.addEventListener('change',draw);
stop();
show();
