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
const card = (entities, config = {}) => { const hass = makeHass({entities}); hass.config.time_zone = 'Europe/Amsterdam'; const c = cardWith(hass, {language:'en', ...config}); c.queue = () => {}; return c; };
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const AGG = 'sensor.parcel_aggregator_inkomende_pakketten';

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
