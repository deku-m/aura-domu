import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #126: low-carbon share and grid CO2 intensity from Electricity Maps (co2signal) on the Energy tab
const plain = v => JSON.parse(JSON.stringify(v));
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const intensity = (state = 363, extra = {}) => ({id:'sensor.co2_signal_co2_intensity', state:String(state), platform:'co2signal', tkey:'carbon_intensity', attrs:{unit_of_measurement:'gCO2eq/kWh', state_class:'measurement'}, ...extra});
const fossil = (state = 64.18, extra = {}) => ({id:'sensor.co2_signal_fossil', state:String(state), platform:'co2signal', tkey:'fossil_fuel_percentage', attrs:{unit_of_measurement:'%', state_class:'measurement'}, ...extra});
const GRID = [{type:'grid', flow_from:[{stat_energy_from:'sensor.t1'}, {stat_energy_from:'sensor.t2'}], flow_to:[]}];

function card({entities = [intensity(), fossil()], sources = GRID, day = {'sensor.t1':6, 'sensor.t2':4}, config = {}, energyPage, ws, prefs} = {}) {
  const hass = makeHass({entities});
  const calls = [];
  hass.callWS = async msg => { calls.push(msg); return ws ? ws(msg) : {}; };
  const c = cardWith(hass, {language:'en', ...(energyPage ? {energy_page:energyPage} : {}), ...config});
  if (prefs) c.prefs = () => prefs;
  c.energyPrefs = {energy_sources:sources, device_consumption:[]};
  c.energyAt = Date.now();
  c.energyDayFor = c.dayKey(Date.now()); c.energyDayAt = Date.now(); c.energyDay = day;
  return {c, calls};
}
function render(c) {
  const html = {}, nodes = {};
  c.fillDiagram = () => {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  c.$ = selector => nodes[selector] ??= {};
  c.renderEnergy(c.getModel().rows);
  return {html, hero:text(html['#energy-hero-copy']), body:text(html['#energy-body']), flow:html['#energy-flow'] || ''};
}
const withFossil = (c, kwh) => { c.fossilFor = `${c.dayKey(Date.now())}|sensor.co2_signal_fossil|sensor.t1,sensor.t2`; c.fossilAt = Date.now(); c.fossilDay = kwh; };

test('#126: Electricity Maps sensors are found by integration and translation key', () => {
  const {c} = card();
  assert.deepEqual(plain(c.co2Sensors()), {intensity:'sensor.co2_signal_co2_intensity', fossil:'sensor.co2_signal_fossil', source:'co2signal'});
  const other = card({entities:[{id:'sensor.room_co2', state:'600', attrs:{unit_of_measurement:'ppm'}}, {id:'sensor.humidity', state:'50', attrs:{unit_of_measurement:'%'}}]}).c;
  assert.equal(other.co2Sensors(), null);
  assert.equal(other.tabAvailable('energy'), true, 'grid from HA still shows the tab');
});

test('#126: low-carbon today asks HA for fossil energy with the grid meters and today in the HA time zone', async () => {
  const {c, calls} = card({ws:msg => msg.type === 'energy/fossil_energy_consumption' ? {'2026-12-13T23:00:00+00:00':6.8} : {}});
  await c.loadFossilDay();
  const msg = calls.find(m=>m.type === 'energy/fossil_energy_consumption');
  assert.deepEqual(plain(msg.energy_statistic_ids), ['sensor.t1','sensor.t2']);
  assert.equal(msg.co2_statistic_id, 'sensor.co2_signal_fossil');
  assert.equal(msg.period, 'day');
  assert.equal(Date.parse(msg.start_time), c.dayStart(0));
  assert.equal(Date.parse(msg.end_time), c.dayStart(1));
  const day = c.lowCarbonToday();
  assert.equal(day.fossil, 6.8);
  assert.ok(Math.abs(day.kwh - 3.2) < 1e-9);
  assert.equal(Math.round(day.pct), 32);
  await c.loadFossilDay();
  assert.equal(calls.filter(m=>m.type === 'energy/fossil_energy_consumption').length, 1, 'cached for 5 minutes');
});

test('#126: solar and battery count as consumed energy, like the HA Energy dashboard', () => {
  const sources = [...GRID, {type:'solar', stat_energy_from:'sensor.pv'}, {type:'battery', stat_energy_from:'sensor.bat_out', stat_energy_to:'sensor.bat_in'}];
  const {c} = card({sources, day:{'sensor.t1':6, 'sensor.t2':4, 'sensor.pv':5, 'sensor.bat_out':2, 'sensor.bat_in':1}});
  withFossil(c, 6);
  const day = c.lowCarbonToday();
  assert.equal(day.total, 16);
  assert.equal(day.kwh, 10);
  // solar without a reading for today: no share rather than a share that only counts the grid
  const missing = card({sources, day:{'sensor.t1':6, 'sensor.t2':4}}).c;
  withFossil(missing, 6);
  assert.equal(missing.lowCarbonToday().pct, null);
});

test('#126: the Energy tab shows the tile and a coloured "Grid now" chip', () => {
  const {c} = card();
  withFossil(c, 6.8);
  const r = render(c);
  assert.match(r.body, /Low-carbon energy today 32%/);
  assert.match(r.body, /Low-carbon today 3\.2 kWh/);
  assert.match(r.body, /From fossil fuels today 6\.8 kWh/);
  assert.match(r.body, /Grid now 363 gCO₂eq\/kWh/);
  assert.match(r.body, /Fossil fuels on the grid 64%/);
  assert.match(r.body, /Data: Electricity Maps/);
  assert.match(r.hero, /Grid now · 363 gCO₂eq\/kWh/);
  assert.match(r.html['#energy-hero-copy'], /co2-chip" data-level="mid"/);
});

test('#126: levels follow the thresholds, configurable in energy_page.co2', () => {
  assert.equal(card({entities:[intensity(120), fossil(20)]}).c.co2Now().level, 'low');
  assert.equal(card({entities:[intensity(450), fossil(70)]}).c.co2Now().level, 'high');
  assert.equal(card({energyPage:{co2:{low:400, high:600}}}).c.co2Now().level, 'low');
  // only the fossil sensor: 30% and 60% fossil
  assert.equal(card({entities:[fossil(45)]}).c.co2Now().level, 'mid');
  assert.equal(card({entities:[intensity('unavailable'), fossil('unavailable')]}).c.co2Now().level, null);
});

test('#126: without the fossil sensor only the grid intensity shows, and no WebSocket call is made', async () => {
  const {c, calls} = card({entities:[intensity(150)]});
  await c.loadFossilDay();
  assert.equal(calls.length, 0);
  const r = render(c);
  assert.match(r.body, /Grid CO₂ intensity 150 gCO₂eq\/kWh/);
  assert.match(r.html['#energy-hero-copy'], /data-level="low"/);
});

test('#126: a Low-carbon node sits above the grid in the flow, like the HA Energy dashboard; flow:false hides it', () => {
  const sources = [{type:'grid', flow_from:[{stat_energy_from:'sensor.t1'}], flow_to:[], power_config:{stat_rate:'sensor.grid_power'}}, {type:'solar', stat_energy_from:'sensor.pv', power_config:{stat_rate:'sensor.pv_power'}}];
  const entities = [intensity(500), fossil(70), {id:'sensor.grid_power', state:'800', attrs:{unit_of_measurement:'W', device_class:'power'}}, {id:'sensor.pv_power', state:'300', attrs:{unit_of_measurement:'W', device_class:'power'}}];
  const c = card({entities, sources, day:{}}).c;
  const d = c.energyDiagram(c.energyNow());
  assert.match(d.html, /data-k="lowc"/);
  assert.match(d.html, /path="M52 56V96"/, 'dots flow from the leaf into the grid while importing');
  assert.match(d.html, /viewBox="0 -28 340 264"/);
  assert.equal(d.labels.lowc, '30%');
  assert.equal(d.labels['lowc-s'], 'Low-carbon');
  assert.match(d.labels.aria, /Low-carbon 30%/);
  assert.doesNotMatch(d.html, /var\(--bad\)/, 'the grid line keeps its own colour');
  const off = card({entities, sources, day:{}, energyPage:{co2:{flow:false}}}).c;
  assert.doesNotMatch(off.energyDiagram(off.energyNow()).html, /data-k="lowc"/);
  const exporting = card({entities:[...entities.slice(0,2), {id:'sensor.grid_power', state:'-500', attrs:{unit_of_measurement:'W', device_class:'power'}}, entities[3]], sources, day:{}}).c;
  assert.doesNotMatch(exporting.energyDiagram(exporting.energyNow()).html, /path="M52 56V96"/, 'no dots while exporting');
});

test('#126: switched off in Settings or with energy_page.co2: false', () => {
  const {c} = card({prefs:{energy:{co2:false}, ui:{}, entities:{}, rooms:{}, cameras:{}, own:{}}});
  assert.equal(c.co2Sensors(), null);
  assert.ok(c.co2Sensors({all:true}), 'the Settings toggle still finds the sensors');
  assert.equal(card({energyPage:{co2:false}}).c.co2Sensors({all:true}), null);
  const own = card({entities:[{id:'sensor.my_intensity', state:'90', attrs:{unit_of_measurement:'g/kWh'}}], energyPage:{co2:{intensity:'sensor.my_intensity'}}}).c;
  assert.deepEqual(plain(own.co2Sensors()), {intensity:'sensor.my_intensity', fossil:null, source:'yaml'});
});
