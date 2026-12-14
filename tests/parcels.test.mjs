import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #110 Parcels tab: ha-parcel-integrations (Parcel Aggregator or per-carrier sensors), one shared parcel format
const parcel = (carrier, barcode, status, extra = {}) => ({carrier, barcode, sender:null, receiver:null, contents:null, status, raw_status:null,
  delivered:status === 'delivered', delivered_at:null, planned_from:null, planned_to:null, pickup:false, pickup_point:null,
  url:`https://track.example/${barcode}`, weight:null, dimensions:null, history:null, ...extra});
const sensor = (id, parcels, platform, tkey, extra = {}) => ({id, state:String(parcels.length), attrs:{parcels, by_carrier:{}}, platform, tkey, ...extra});
const plain = v => JSON.parse(JSON.stringify(v)); // the card runs in its own realm
const card = (entities, config = {}, services = {}) => { const hass = makeHass({entities}); hass.config.time_zone = 'Europe/Amsterdam'; hass.services = services; return cardWith(hass, config); };
// carrier services as ha-parcel-integrations registers them: track by number, some carriers can also untrack
const svc = {cainiao:{track_parcel:{fields:{tracking_code:{},contents:{}}},untrack_parcel:{fields:{tracking_code:{}}}},
  gls:{track_parcel:{fields:{tracking_code:{},contents:{},postal_code:{}}},untrack_parcel:{fields:{tracking_code:{}}}},
  dpd:{track_parcel:{fields:{tracking_code:{},contents:{}}}}, light:{turn_on:{fields:{}}}};

test('Parcel Aggregator is found by its registry key, also with a translated entity_id, and wins over carrier sensors', () => {
  const c = card([
    sensor('sensor.parcel_aggregator_inkomende_pakketten', [parcel('PostNL','3SA1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.parcel_aggregator_bezorgde_pakketten', [parcel('PostNL','3SA0','delivered')], 'parcel_aggregator', 'delivered'),
    sensor('sensor.postnl_inkomende_pakketten', [parcel('PostNL','3SA1','in_transit')], 'postnl', 'incoming'),
  ]);
  assert.deepEqual(plain(c.parcelSources()), ['sensor.parcel_aggregator_inkomende_pakketten']);
  assert.equal(c.parcelList().length, 1);
  assert.equal(c.tabAvailable('parcels'), true);
});

test('without the aggregator the incoming sensors of all carriers are merged, without duplicates', () => {
  const c = card([
    sensor('sensor.postnl_incoming_parcels', [parcel('PostNL','A1','in_transit'), parcel('PostNL','A2','out_for_delivery')], 'postnl', 'incoming'),
    sensor('sensor.dhl_incoming_parcels', [parcel('DHL','B1','at_pickup_point'), parcel('PostNL','A1','in_transit')], 'dhl_parcel', 'incoming'),
    sensor('sensor.dhl_delivered_parcels', [parcel('DHL','B0','delivered')], 'dhl_parcel', 'delivered'),
    {id:'sensor.something_incoming', state:'3', attrs:{}, platform:'other', tkey:'incoming'},
  ]);
  assert.deepEqual(plain(c.parcelSources()), ['sensor.dhl_incoming_parcels','sensor.postnl_incoming_parcels']);
  assert.deepEqual(plain(c.parcelList().map(p=>p.barcode)), ['A2','B1','A1']);
});

test('without a registry entry the _incoming_parcels suffix is used', () => {
  const c = card([sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('DPD','D1','registered')], null, null, {noRegistry:true}),
    sensor('sensor.parcel_aggregator_delivered_parcels', [parcel('DPD','D0','delivered')], null, null, {noRegistry:true})]);
  assert.deepEqual(plain(c.parcelSources()), ['sensor.parcel_aggregator_incoming_parcels']);
});

test('YAML: parcels points at sensors, parcels: false turns the tab off', () => {
  const list = [sensor('sensor.my_parcels', [parcel('GLS','G1','in_transit')], 'template', null),
    sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('DPD','D1','in_transit')], 'parcel_aggregator', 'incoming')];
  assert.deepEqual(plain(card(list, {parcels:'sensor.my_parcels'}).parcelSources()), ['sensor.my_parcels']);
  assert.deepEqual(plain(card(list, {parcels:{entities:['sensor.my_parcels']}}).parcelSources()), ['sensor.my_parcels']);
  const off = card(list, {parcels:false});
  assert.deepEqual(plain(off.parcelSources()), []);
  assert.equal(off.tabAvailable('parcels'), false);
});

test('the tab hides itself when there are no parcels', () => {
  assert.equal(card([sensor('sensor.parcel_aggregator_incoming_parcels', [], 'parcel_aggregator', 'incoming')]).tabAvailable('parcels'), false);
  assert.equal(card([]).tabAvailable('parcels'), false);
});

test('order: problems first, then today, pickup, on the way; earlier delivery first; unknown statuses kept as unknown', () => {
  const t = h => new Date(Date.now() + h * 3600e3).toISOString();
  const c = card([sensor('sensor.parcel_aggregator_incoming_parcels', [
    parcel('A','late','in_transit',{planned_from:t(48)}), parcel('B','soon','in_transit',{planned_from:t(2)}),
    parcel('C','odd','lost_in_space'), parcel('D','pick','at_pickup_point'), parcel('E','bad','problem'), parcel('F','today','out_for_delivery'),
    parcel('G','back','returning'), parcel('H','new','registered')], 'parcel_aggregator', 'incoming')]);
  assert.deepEqual(plain(c.parcelList().map(p=>p.barcode)), ['bad','back','today','pick','soon','late','new','odd']);
  assert.equal(c.parcelList().find(p=>p.barcode === 'odd').status, 'unknown');
});

test('a row links to tracking only for http(s) addresses and escapes the parcel text', () => {
  const c = card([]);
  const ok = c.parcelRow(parcel('PostNL','X1','in_transit',{contents:'<img src=x onerror=alert(1)>'}));
  assert.match(ok, /^<div class="parcel-row" data-status="in_transit"><a class="parcel-main" href="https:\/\/track\.example\/X1" target="_blank" rel="noopener noreferrer"/);
  assert.ok(!ok.includes('<img'), 'contents must be escaped');
  const bad = c.parcelRow(parcel('PostNL','X2','in_transit',{url:'javascript:alert(1)'}));
  assert.match(bad, /^<div class="parcel-row" data-status="in_transit"><div class="parcel-main">/);
  assert.ok(!bad.includes('javascript:'));
  assert.match(c.parcelRow(parcel('DHL','X3','at_pickup_point',{pickup:true,pickup_point:'Kiosk 4'})), /<span class="when">Kiosk 4<\/span>/);
});

test('delivery window and summary', () => {
  const now = Date.now(), from = new Date(now).toISOString(), to = new Date(now + 60e3).toISOString();
  const c = card([sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('PostNL','T1','out_for_delivery',{planned_from:from,planned_to:to}), parcel('DHL','P1','at_pickup_point')], 'parcel_aggregator', 'incoming')], {language:'en'});
  assert.match(c.parcelWindow(c.parcelList()[0]), /^today \d\d:\d\d–\d\d:\d\d$/);
  assert.equal(c.parcelWindow(parcel('X','N','in_transit')), '');
  const sum = c.parcelSummary();
  assert.equal(sum.value, 'Out for delivery today: 1');
  assert.match(sum.note, /^Next delivery: today /);
  assert.equal(sum.active, true);
  const bad = card([sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('GLS','G','problem'), parcel('PostNL','T','out_for_delivery')], 'parcel_aggregator', 'incoming')], {language:'en'});
  assert.equal(bad.parcelSummary().value, 'Needs attention: 1');
});

test('carrier sensors (translation_key incoming_parcels) are found by role, delivered and outgoing kept apart', () => {
  const c = card([
    sensor('sensor.cainiao_inkomende_pakketten', [parcel('Cainiao','CM1','unknown')], 'cainiao', 'incoming_parcels'),
    sensor('sensor.postnl_x_inkomende_pakketten', [parcel('PostNL','P1','out_for_delivery')], 'postnl', 'incoming_parcels'),
    sensor('sensor.postnl_x_bezorgde_pakketten', [parcel('PostNL','P0','delivered',{delivered_at:new Date().toISOString()})], 'postnl', 'delivered_parcels'),
    sensor('sensor.postnl_x_uitgaande_pakketten', [parcel('PostNL','O1','in_transit',{receiver:'Oma'})], 'postnl', 'outgoing_parcels'),
    sensor('sensor.postnl_x_uitgaande_bezorgde_pakketten', [parcel('PostNL','O0','delivered')], 'postnl', 'outgoing_delivered_parcels'),
  ]);
  assert.deepEqual(plain(c.parcelSources()), ['sensor.cainiao_inkomende_pakketten','sensor.postnl_x_inkomende_pakketten']);
  assert.deepEqual(plain(c.parcelList().map(p=>p.barcode)), ['P1','CM1']);
  assert.deepEqual(plain(c.parcelDone().map(p=>p.barcode)), ['P0']);
  assert.deepEqual(plain(c.parcelOut().map(p=>[p.barcode,p.status])), [['O1','in_transit'],['O0','delivered']]);
  assert.equal(c.parcelTitle(c.parcelOut()[0]), 'Oma');
});

test('aggregator pickup sensors join the incoming list without duplicates', () => {
  const c = card([
    sensor('sensor.parcel_aggregator_incoming', [parcel('DHL','D1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.parcel_aggregator_awaiting_pickup', [parcel('DHL','D2','at_pickup_point',{pickup:true,pickup_point:'Kiosk'})], 'parcel_aggregator', 'awaiting_pickup'),
    sensor('sensor.parcel_aggregator_en_route', [parcel('DHL','D1','in_transit',{pickup:true})], 'parcel_aggregator', 'en_route_to_pickup_point'),
    sensor('sensor.parcel_aggregator_next', [], 'parcel_aggregator', 'next_delivery'),
  ]);
  assert.deepEqual(plain(c.parcelList().map(p=>p.barcode)), ['D2','D1']);
  assert.ok(!c.parcelSources().includes('sensor.parcel_aggregator_next'));
});

test('the list follows sensor updates even when Aura keeps its model (state-only update)', () => {
  const id = 'sensor.parcel_aggregator_incoming';
  const c = card([sensor(id, [parcel('GLS','G1','in_transit')], 'parcel_aggregator', 'incoming')]);
  assert.equal(c.parcelList().length, 1);
  const st = c._hass.states[id];
  c._hass = {...c._hass, states:{...c._hass.states, [id]:{...st, state:'2', attributes:{...st.attributes, parcels:[...st.attributes.parcels, parcel('GLS','G2','registered')]}}}};
  assert.deepEqual(plain(c.parcelList().map(p=>p.barcode)), ['G1','G2']);
});

test('track/untrack: carriers come from their services; the stop button only where the carrier can untrack', () => {
  const c = card([
    sensor('sensor.parcel_aggregator_incoming', [parcel('Cainiao','CM1','unknown'), parcel('DPD','D1','in_transit'), parcel('PostNL','P1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.cainiao_incoming', [parcel('Cainiao','CM1','unknown')], 'cainiao', 'incoming_parcels'),
  ], {}, svc);
  assert.deepEqual(plain(c.parcelTrackers().map(t=>[t.domain,t.name,t.postal,t.untrack])), [['cainiao','Cainiao',false,true],['dpd','DPD',false,false],['gls','GLS',true,true]]);
  const [cm, d1, p1] = ['CM1','D1','P1'].map(b=>c.parcelList().find(p=>p.barcode === b));
  assert.equal(c.parcelDomain(cm), 'cainiao');
  assert.match(c.parcelRow(cm), /data-act="parcel-untrack" data-val="cainiao\|CM1"/);
  assert.ok(!c.parcelRow(d1).includes('parcel-untrack'), 'DPD cannot untrack');
  assert.ok(!c.parcelRow(p1).includes('parcel-untrack'), 'PostNL parcels come from the account');
  assert.equal(c.tabAvailable('parcels'), true);
});

test('stop tracking needs two taps; adding sends the number, contents and postal code the carrier accepts', async () => {
  const c = card([], {}, svc), calls = [];
  c.call = async (key, domain, service, data) => { calls.push([domain, service, data]); return true; };
  for (const m of ['queue','toast','renderEditor']) c[m] = () => {};
  c.parcelUntrack('cainiao|CM1');
  assert.equal(calls.length, 0, 'first tap only arms');
  c.parcelUntrack('cainiao|CM1');
  await new Promise(r=>setTimeout(r,0));
  assert.deepEqual(plain(calls[0]), ['cainiao','untrack_parcel',{tracking_code:'CM1'}]);
  c.parcelUntrack('dpd|D1'); c.parcelUntrack('dpd|D1');
  assert.equal(calls.length, 1, 'no untrack service, no call');
  c.$ = sel => sel === '.aura-dialog' ? {close(){}} : null;
  c.editing = {type:'parcel-track', domain:'gls', code:' zz 12 34 ', contents:' Winter jacket ', postal:'5667 tg'};
  await c.parcelTrack();
  assert.deepEqual(plain(calls[1]), ['gls','track_parcel',{tracking_code:'zz1234',contents:'Winter jacket',postal_code:'5667TG'}]);
  c.editing = {type:'parcel-track', domain:'dpd', code:'0521', contents:'', postal:'1234AB'};
  await c.parcelTrack();
  assert.deepEqual(plain(calls[2]), ['dpd','track_parcel',{tracking_code:'0521'}], 'no postal code field for DPD');
});

test('Home card: number of parcels on the way and the most important one; no card without open parcels', () => {
  const c = card([sensor('sensor.parcel_aggregator_incoming', [parcel('GLS','G','problem',{sender:'IKEA'}), parcel('PostNL','T','in_transit')], 'parcel_aggregator', 'incoming')], {language:'en'});
  const html = c.parcelHomeCard();
  assert.match(html, /data-card="parcels"/);
  assert.match(html, /<span class="value">2<\/span><small>Problem: IKEA<\/small>/);
  assert.equal(card([sensor('sensor.parcel_aggregator_incoming', [], 'parcel_aggregator', 'incoming')]).parcelHomeCard(), '');
});

test('a carrier without parcels is named after its HA device, without the account in brackets', () => {
  const c = card([sensor('sensor.gofo_express_inkomende_pakketten', [], 'gofo', 'incoming_parcels', {device:'dev-gofo'}), sensor('sensor.gls_nl_x_inkomende_pakketten', [], 'gls', 'incoming_parcels', {device:'dev-gls'})], {}, {gofo:svc.cainiao, gls:svc.gls});
  c._hass.devices = {'dev-gofo':{id:'dev-gofo',name:'GOFO Express'},'dev-gls':{id:'dev-gls',name:'GLS (NL 5667TG)'}};
  c._hass.entities['sensor.gofo_express_inkomende_pakketten'].device_id = 'dev-gofo';
  c._hass.entities['sensor.gls_nl_x_inkomende_pakketten'].device_id = 'dev-gls';
  assert.deepEqual(plain(c.parcelTrackers().map(t=>t.name)), ['GLS','GOFO Express']);
});
