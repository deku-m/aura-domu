import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #110 Parcels tile: a ha-parcel-integrations sensor (Parcel Aggregator or a carrier) added with "Add tile" shows its
// parcels as a list, on a custom tab or as an extra tile; plus an optional Parcels card on Home
const parcel = (carrier, barcode, status, extra = {}) => ({carrier, barcode, sender:null, receiver:null, contents:null, status, raw_status:null,
  delivered:status === 'delivered', delivered_at:null, planned_from:null, planned_to:null, pickup:false, pickup_point:null,
  url:`https://track.example/${barcode}`, weight:null, dimensions:null, history:null, ...extra});
const sensor = (id, parcels, platform, tkey, extra = {}) => ({id, state:String(parcels.length), attrs:{parcels, by_carrier:{}}, platform, tkey, ...extra});
const plain = v => JSON.parse(JSON.stringify(v)); // the card runs in its own realm
const card = (entities, config = {}, services = {}) => { const hass = makeHass({entities}); hass.config.time_zone = 'Europe/Amsterdam'; hass.services = services; const c = cardWith(hass, {language:'en', ...config}); c.queue = () => {}; return c; };
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const AGG = 'sensor.parcel_aggregator_inkomende_pakketten';
// carrier services as ha-parcel-integrations registers them: track by number, some carriers can also untrack
const svc = {cainiao:{track_parcel:{fields:{tracking_code:{},contents:{}}},untrack_parcel:{fields:{tracking_code:{}}}},
  gls:{track_parcel:{fields:{tracking_code:{},contents:{},postal_code:{}}},untrack_parcel:{fields:{tracking_code:{}}}},
  dpd:{track_parcel:{fields:{tracking_code:{},contents:{}}}}, light:{turn_on:{fields:{}}}};

test('a parcel sensor is its own tile type: grouped list instead of a number, on custom tabs and as an extra tile', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','in_transit'), parcel('DHL','B1','at_pickup_point',{pickup:true,pickup_point:'Kiosk 4'}), parcel('DPD','C1','problem',{contents:'Shoes'}), parcel('GLS','D1','out_for_delivery'), parcel('UPS','E1','delivered')], 'parcel_aggregator', 'incoming'),
    {id:'sensor.temp', state:'21', attrs:{unit_of_measurement:'°C'}}]);
  assert.equal(c.ownTileGroup(c.row(AGG)), 'parcels');
  assert.equal(c.ownTileGroup(c.row('sensor.temp')), 'sensors');
  const tile = c.ownEntityTile(AGG);
  assert.match(tile, /^<article class="tile wide-tile parcel-tile active" data-entity="sensor\.parcel_aggregator_inkomende_pakketten">/);
  const groups = [...tile.matchAll(/data-group="([a-z]+)"/g)].map(m=>m[1]);
  assert.deepEqual(groups, ['attention','today','pickup','way','delivered']);
  assert.match(text(tile), /Needs attention: 1/);
  assert.match(text(tile), /Shoes/);
  assert.match(tile, /<span class="when">Kiosk 4<\/span>/);
  assert.equal(c.customEntityTile(AGG), tile, 'the same tile as an extra tile on a built-in tab');
});

test('order inside the tile: problems first, then today, pickup, on the way; earlier delivery first; newest delivered first', () => {
  const t = h => new Date(Date.now() + h * 3600e3).toISOString();
  const c = card([sensor(AGG, [
    parcel('A','late','in_transit',{planned_from:t(48)}), parcel('B','soon','in_transit',{planned_from:t(2)}),
    parcel('C','odd','lost_in_space'), parcel('D','pick','at_pickup_point'), parcel('E','bad','problem'), parcel('F','today','out_for_delivery'),
    parcel('G','back','returning'), parcel('H','new','registered'), parcel('I','old','delivered',{delivered_at:t(-30)}), parcel('J','fresh','delivered',{delivered_at:t(-1)})], 'parcel_aggregator', 'incoming')]);
  assert.deepEqual(plain(c.parcelsOf([AGG]).map(p=>p.barcode)), ['bad','back','today','pick','soon','late','new','odd','fresh','old']);
  assert.equal(c.parcelsOf([AGG]).find(p=>p.barcode === 'odd').status, 'unknown');
});

test('delivered and outgoing sensors: everything counts as delivered, outgoing shows the receiver', () => {
  const c = card([
    sensor('sensor.parcel_aggregator_delivered', [parcel('PostNL','D0','in_transit')], 'parcel_aggregator', 'delivered'),
    sensor('sensor.parcel_aggregator_outgoing', [parcel('PostNL','O1','in_transit',{receiver:'Oma'})], 'parcel_aggregator', 'outgoing'),
  ]);
  assert.match(c.parcelTile('sensor.parcel_aggregator_delivered'), /Delivered: 1[\s\S]*data-group="delivered"/);
  assert.match(text(c.parcelTile('sensor.parcel_aggregator_outgoing')), /Oma/);
});

test('a row links to tracking only for http(s) addresses and escapes the parcel text', () => {
  const c = card([]);
  const ok = c.parcelRow({...parcel('PostNL','X1','in_transit',{contents:'<img src=x onerror=alert(1)>'}),dir:'in'});
  assert.match(ok, /^<div class="parcel-row" data-status="in_transit"><a class="parcel-main" href="https:\/\/track\.example\/X1" target="_blank" rel="noopener noreferrer"/);
  assert.ok(!ok.includes('<img'), 'contents must be escaped');
  const bad = c.parcelRow({...parcel('PostNL','X2','in_transit',{url:'javascript:alert(1)'}),dir:'in'});
  assert.match(bad, /^<div class="parcel-row" data-status="in_transit"><div class="parcel-main">/);
  assert.ok(!bad.includes('javascript:'));
});

test('Home card: Parcel Aggregator wins over carriers (also with a translated entity_id), carriers are merged without duplicates', () => {
  const agg = card([
    sensor(AGG, [parcel('PostNL','3SA1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.postnl_inkomende_pakketten', [parcel('PostNL','3SA1','in_transit'), parcel('PostNL','3SA2','in_transit')], 'postnl', 'incoming_parcels'),
  ]);
  assert.deepEqual(plain(agg.parcelSensors().in), [AGG]);
  const carriers = card([
    sensor('sensor.postnl_incoming_parcels', [parcel('PostNL','A1','in_transit'), parcel('PostNL','A2','out_for_delivery')], 'postnl', 'incoming_parcels'),
    sensor('sensor.dhl_incoming_parcels', [parcel('DHL','B1','at_pickup_point'), parcel('PostNL','A1','in_transit')], 'dhl_parcel', 'incoming_parcels'),
    {id:'sensor.something_incoming', state:'3', attrs:{}, platform:'other', tkey:'incoming'},
  ]);
  assert.deepEqual(plain(carriers.parcelsOf(carriers.parcelSensors().in).map(p=>p.barcode)), ['A2','B1','A1']);
  const html = carriers.parcelHomeCard();
  assert.match(html, /data-card="parcels"/);
  assert.match(html, /<span class="value">3<\/span>/);
  // without a registry entry the suffix decides; YAML picks sensors or turns the card off
  const bare = card([sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('DPD','D1','registered')], null, null, {noRegistry:true})]);
  assert.deepEqual(plain(bare.parcelSensors().in), ['sensor.parcel_aggregator_incoming_parcels']);
  const own = [sensor('sensor.my_parcels', [parcel('GLS','G1','in_transit')], 'template', null), sensor(AGG, [parcel('DPD','D1','in_transit')], 'parcel_aggregator', 'incoming')];
  assert.deepEqual(plain(card(own, {parcels:'sensor.my_parcels'}).parcelSensors().in), ['sensor.my_parcels']);
  assert.equal(card(own, {parcels:false}).parcelHomeCard(), '');
  assert.equal(card([sensor(AGG, [parcel('UPS','U1','delivered')], 'parcel_aggregator', 'incoming')]).parcelHomeCard(), '', 'no card without open parcels');
});

test('Home card is off by default and its tap opens the custom tab with the tile, else a list dialog', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','in_transit')], 'parcel_aggregator', 'incoming')]);
  assert.equal(c.homeCards().find(x=>x.key === 'parcels').on, false);
  let opened = null, went = null;
  c.openEditor = what => { opened = what; };
  c.navigate = tab => { went = tab; };
  c.openGroup('parcels');
  assert.deepEqual(plain(opened), {type:'parcels'});
  assert.match(text(c.parcelDialog()), /Parcels .*On the way 1/);
  c.setPrefs(q => { q.own.own2 = {name:'Paczki', icon:'parcel', tiles:{add:[AGG]}}; });
  c.openGroup('parcels');
  assert.equal(went, 'own2');
});

test('the tile follows sensor updates even when Aura keeps its model (only states changed)', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','in_transit')], 'parcel_aggregator', 'incoming')]);
  assert.equal(c.parcelsOf([AGG]).length, 1);
  const st = c._hass.states[AGG];
  c._hass = {...c._hass, states:{...c._hass.states, [AGG]:{...st, state:'2', attributes:{...st.attributes, parcels:[...st.attributes.parcels, parcel('DHL','B1','in_transit')]}}}};
  assert.equal(c.parcelsOf([AGG]).length, 2);
});

test('the incoming tile has "Track a parcel" when a carrier has track_parcel; × only where the carrier can untrack', () => {
  const c = card([
    sensor(AGG, [parcel('Cainiao','CM1','unknown'), parcel('DPD','D1','in_transit'), parcel('PostNL','P1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.cainiao_incoming', [parcel('Cainiao','CM1','unknown')], 'cainiao', 'incoming_parcels'),
    sensor('sensor.parcel_aggregator_delivered', [], 'parcel_aggregator', 'delivered'),
  ], {}, svc);
  assert.deepEqual(plain(c.parcelTrackers().map(t=>[t.domain,t.name,t.postal,t.untrack])), [['cainiao','Cainiao',false,true],['dpd','DPD',false,false],['gls','GLS',true,true]]);
  const tile = c.parcelTile(AGG);
  assert.match(tile, /data-act="parcel-track-open"/);
  assert.doesNotMatch(c.parcelTile('sensor.parcel_aggregator_delivered'), /parcel-track-open/, 'not on a delivered tile');
  assert.match(tile, /data-act="parcel-untrack" data-val="cainiao\|CM1"/);
  assert.doesNotMatch(tile, /data-val="dpd\|D1"/, 'DPD cannot untrack');
  assert.doesNotMatch(tile, /data-val="[a-z]+\|P1"/, 'PostNL parcels come from the account');
  assert.doesNotMatch(card([sensor(AGG, [], 'parcel_aggregator', 'incoming')]).parcelTile(AGG), /parcel-track-open/, 'no carrier, no button');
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
  c.editing = {type:'parcel-track', domain:'gls'};
  assert.match(c.parcelTrackDialog(), /parcel-postal/);
  c.editing = {type:'parcel-track', domain:'dpd'};
  assert.doesNotMatch(c.parcelTrackDialog(), /parcel-postal/);
});

test('a carrier without parcels is named after its HA device, without the account in brackets', () => {
  const c = card([sensor('sensor.gofo_express_inkomende_pakketten', [], 'gofo', 'incoming_parcels', {device:'dev-gofo'}), sensor('sensor.gls_nl_x_inkomende_pakketten', [], 'gls', 'incoming_parcels', {device:'dev-gls'})], {}, {gofo:svc.cainiao, gls:svc.gls});
  c._hass.devices = {'dev-gofo':{id:'dev-gofo',name:'GOFO Express'},'dev-gls':{id:'dev-gls',name:'GLS (NL 5667TG)'}};
  c._hass.entities['sensor.gofo_express_inkomende_pakketten'].device_id = 'dev-gofo';
  c._hass.entities['sensor.gls_nl_x_inkomende_pakketten'].device_id = 'dev-gls';
  assert.deepEqual(plain(c.parcelTrackers().map(t=>t.name)), ['GLS','GOFO Express']);
});

test('custom tab header: the parcels picture, and the automatic text sums up the parcels like the old tab', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','out_for_delivery'), parcel('DHL','B1','in_transit'), parcel('UPS','U1','delivered')], 'parcel_aggregator', 'incoming')]);
  c.setPrefs(q => { q.own.own1 = {name:'Pakketten', icon:'mdi:package-variant', hero:'parcels', tiles:{add:[AGG]}}; });
  const scene = [], html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => null;
  c.renderPageScene = (...a) => scene.push(a);
  c.renderOwnTab('own1');
  assert.equal(scene[0][1], 'Paczki');
  assert.equal(scene[0][2], 'Out for delivery today: 1');
  assert.equal(scene[0][5], true);
  assert.match(html['#own1-hero'], /data-scene="parcels"[\s\S]*<svg/);
});
