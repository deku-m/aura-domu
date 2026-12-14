// Uwagi testerów wersji 0.18: kamery z głośnikiem, brak odczytu, kolory, zamek, kolejność zakładek, ikona menu, energia
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = x => JSON.parse(JSON.stringify(x));
const text = h => String(h || '').replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- kamery UniFi z głośnikiem ---------- */
test('kamera z głośnikiem (media_player na tym samym urządzeniu) zostaje kamerą, a głośnik nie trafia do Multimediów', () => {
  const c = cardWith(makeHass({
    areas:[{id:'yard', name:'Backyard'}], devices:[{id:'g6', area:'yard', name:'G6 PTZ Garden', manufacturer:'Ubiquiti'}, {id:'tv', area:'yard', name:'TV'}],
    entities:[
      {id:'camera.g6_ptz_high_resolution_channel', name:'G6 PTZ Garden High resolution channel', state:'idle', device:'g6', platform:'unifiprotect'},
      {id:'media_player.g6_ptz_garden', name:'G6 PTZ Garden', state:'unavailable', device:'g6', platform:'unifiprotect'},
      {id:'media_player.g6_ptz_garden_speaker', name:'G6 PTZ Garden Speaker', state:'idle', device:'g6', platform:'unifiprotect'},
      {id:'media_player.tv', name:'TV', state:'off', device:'tv', platform:'cast'},
    ]}));
  c.getModel();
  const room = c.auto.rooms.find(r => r.id === 'yard');
  assert.deepEqual(plain(room.cameras.map(x => x.entity)), ['camera.g6_ptz_high_resolution_channel']);
  assert.deepEqual(plain(room.media.map(x => x.entity)), ['media_player.tv']);
  assert.deepEqual(plain(c.securityConfig().cameras.map(x => x.entity)), ['camera.g6_ptz_high_resolution_channel']);
});

/* ---------- brak odczytu ---------- */
test('pokój z niedostępnymi czujnikami i światłami: „Brak odczytu”, a w Klimacie zostaje z „—”', () => {
  const c = cardWith(makeHass({entities:[{id:'sensor.t', state:'unavailable'}, {id:'light.l', state:'unavailable'}]}),
    {rooms:[{id:'a', name:'Bathroom', temperature:'sensor.t', lights:['light.l']}, {id:'b', name:'Empty'}]});
  const [a, b] = c.getModel().rooms;
  assert.equal(c.roomStatus(a).text, 'Brak odczytu');
  assert.equal(c.roomStatus(b).text, 'Gotowy na pierwsze urządzenie');
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({});
  c.renderClimate(c.getModel().rooms);
  assert.match(text(html['#climate-body']), /Bathroom — Brak odczytu/);
  assert.doesNotMatch(text(html['#climate-body']), /Empty/);
});

/* ---------- kolory ---------- */
test('niedostępne urządzenie jest szare, a nie czerwone jak alarm; alarm nadal jest czerwony', () => {
  const c = cardWith(makeHass({entities:[{id:'light.l', state:'unavailable'}, {id:'binary_sensor.leak', state:'on', attrs:{device_class:'moisture'}}, {id:'light.on', state:'on'}]}));
  assert.match(c.entityTile(c.row('light.l')), /data-on="false" data-warn="false" data-off="true"/);
  assert.match(c.entityTile(c.row('binary_sensor.leak')), /data-warn="true" data-off="false"/);
  assert.match(c.entityTile(c.row('light.on')), /data-on="true" data-warn="false" data-off="false"/);
});

/* ---------- zamek ---------- */
const lockBtns = (state, armed = false) => {
  const c = cardWith(makeHass({entities:[{id:'lock.front', state}]}));
  if (armed) c.lockArm = 'lock.front';
  return [...c.lockTile({entity:'lock.front'}).matchAll(/data-cmd="(\w+)"[^>]*?( disabled)?>(?:<svg.*?<\/svg>)?([^<]*)</gs)].map(m => `${m[1]}:${m[2] ? 'off' : 'on'}:${m[3]}`);
};
test('zamek: zawsze „Odblokuj” i „Zablokuj”; nieaktywny ten, który odpowiada stanowi', () => {
  assert.deepEqual(lockBtns('locked'), ['unlock:on:Odblokuj', 'lock:off:Zablokuj']);
  assert.deepEqual(lockBtns('unlocked'), ['unlock:off:Odblokuj', 'lock:on:Zablokuj']);
  assert.deepEqual(lockBtns('open'), ['unlock:off:Odblokuj', 'lock:on:Zablokuj']);
  assert.deepEqual(lockBtns('jammed'), ['unlock:on:Odblokuj', 'lock:on:Zablokuj']);
  assert.deepEqual(lockBtns('locked', true), ['unlock:on:Stuknij ponownie', 'lock:off:Zablokuj']);
  assert.deepEqual(lockBtns('locking'), []);
  assert.deepEqual(lockBtns('unavailable'), []);
});

test('zamek: odblokowanie nadal wymaga drugiego stuknięcia, a zablokowanie działa od razu', async () => {
  const c = cardWith(makeHass({entities:[{id:'lock.front', state:'locked'}]})), sent = [];
  for (const m of ['queue', 'render', 'toast', 'stopSectionEnter']) c[m] = () => {};
  c._hass.callService = async (...a) => { sent.push(a[1]); };
  await c.lockCmd('lock.front', 'unlock');
  assert.deepEqual(sent, []);
  await c.lockCmd('lock.front', 'unlock');
  assert.deepEqual(sent, ['unlock']);
  await c.lockCmd('lock.front', 'lock');
  assert.deepEqual(sent, ['unlock', 'lock']);
  clearTimeout(c.lockArmTimer);
});

/* ---------- kolejność zakładek ---------- */
test('kolejność zakładek: przesuwanie, `tab_order` z konfiguracji, wybór ekranu wygrywa, reset przywraca', () => {
  const {AuraDomu, storage} = loadCard(), c = new AuraDomu();
  for (const m of ['queue', 'render', 'toast', 'wake']) c[m] = () => {};
  c.config = {tab_order:['energy', 'xyz', 'rooms']}; c._hass = makeHass({});
  assert.deepEqual(plain(c.tabOrder()).slice(0, 3), ['energy', 'rooms', 'climate']);
  assert.equal(c.tabOrder().length, 14);
  c.moveTab('tab-down', 'energy');
  assert.deepEqual(plain(c.tabOrder()).slice(0, 2), ['rooms', 'energy']);
  c.moveTab('tab-up', 'rooms');
  assert.deepEqual(plain(c.tabOrder()).slice(0, 2), ['rooms', 'energy']);
  c.moveTab('tab-up', 'nieznana');
  storage.set('aura-domu:taborder', '{"zepsute"');
  assert.deepEqual(plain(c.tabOrder()).slice(0, 3), ['energy', 'rooms', 'climate']);
  storage.set('aura-domu:taborder', JSON.stringify(['f1']));
  assert.equal(c.tabOrder()[0], 'f1');
  c.resetScreen();
  assert.equal(storage.has('aura-domu:taborder'), false);
  clearTimeout(c.lockArmTimer); clearTimeout(c.idleTimer);
});

/* ---------- szybkie menu ---------- */
test('światła mają jeden przycisk: żarówka (przytrzymanie otwiera menu), bez drugiego w pasku', () => {
  const c = cardWith(makeHass({entities:[{id:'light.a', state:'on', attrs:{supported_color_modes:['brightness'], brightness:100}}]}), {room_menu:true, rooms:[{id:'r', name:'Room', lights:['light.a']}]});
  const html = c.roomTiles(c.getModel().rooms), bulb = html.match(/<button class="bulb".*?<\/button>/s)[0];
  assert.doesNotMatch(html, /data-act="ring" data-ring="light"/);
  assert.match(bulb, /data-ring="light"/);
  assert.match(bulb, /M8 16c0-2-3-3-3-7/);
});

/* ---------- energia ---------- */
const pw = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W'}});
const pct = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}});
function energy(entities, sources, config = {}) {
  const c = cardWith(makeHass({entities}), config);
  c.energyPrefs = {energy_sources:sources, device_consumption:[]};
  c._hass.callWS = async () => ({change:null});
  c.invalidate();
  return c;
}
const gridNoPower = {type:'grid', stat_energy_from:'s.in', stat_energy_to:'s.out', cost_adjustment_day:0};

test('znane zużycie domu (Huawei EMMA) bez czujnika sieci: Aura liczy moc sieci', () => {
  const c = energy([pw('sensor.emma', 641), pw('sensor.pv', 0), pw('sensor.luna', 644)], [gridNoPower, {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'}, {type:'battery', stat_energy_from:'s.bd', stat_energy_to:'s.bc', stat_rate:'sensor.luna'}], {energy_page:{home_power:'sensor.emma'}});
  const n = c.energyNow();
  assert.equal(n.home, 641);
  assert.equal(n.grid, -3);
});

test('bez odczytu fotowoltaiki moc sieci nie jest zgadywana', () => {
  const c = energy([pw('sensor.emma', 641), {id:'sensor.pv', state:'unavailable', attrs:{device_class:'power', unit_of_measurement:'W'}}], [gridNoPower, {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'}], {energy_page:{home_power:'sensor.emma'}});
  assert.equal(c.energyNow().grid, undefined);
  const noRate = energy([pw('sensor.emma', 641)], [gridNoPower, {type:'solar', stat_energy_from:'s.pv'}], {energy_page:{home_power:'sensor.emma'}});
  assert.equal(noRate.energyNow().grid, undefined);
});

test('podpowiedź o czujniku mocy sieci tylko wtedy, gdy go brakuje; ikona słupa przy sieci', () => {
  const html = {};
  const render = c => { c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({}); c.fillDiagram = () => {}; c.renderEnergy(c.getModel().rows); return html['#energy-body']; };
  const without = render(energy([pw('sensor.pv', 100)], [gridNoPower, {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'}]));
  assert.match(without, /energy-hint/);
  assert.match(without, /M12 3 7\.5 21/);
  const withPower = render(energy([pw('sensor.pv', 100), pw('sensor.grid', 50)], [{...gridNoPower, stat_rate:'sensor.grid'}, {type:'solar', stat_energy_from:'s.pv', stat_rate:'sensor.pv'}]));
  assert.doesNotMatch(withPower, /energy-hint/);
});

test('stan naładowania jak w HA: średnia z magazynów, które go podają; pojemność także z encji', () => {
  const bat = (n, extra) => ({type:'battery', stat_energy_from:`s.${n}d`, stat_energy_to:`s.${n}c`, ...extra});
  const one = energy([pct('sensor.luna_soc', 38)], [bat('a', {stat_soc:'sensor.luna_soc'}), bat('b', {})]);
  assert.equal(one.energyNow().soc, 38);
  const cap = energy([pct('sensor.a', 80), pct('sensor.b', 40), {id:'sensor.cap', state:'30'}], [bat('a', {stat_soc:'sensor.a', capacity:10}), bat('b', {stat_soc:'sensor.b', entity_capacity:'sensor.cap'})]);
  assert.equal(cap.energyNow().soc, 50);
  const fill = energy([pct('sensor.a', 80), pct('sensor.b', 40)], [bat('a', {stat_soc:'sensor.a', capacity:10}), bat('b', {stat_soc:'sensor.b'})]);
  assert.equal(fill.energyNow().soc, 60);
  const none = energy([], [bat('a', {}), bat('b', {})]);
  assert.equal(none.energyNow().soc, null);
});
