import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const home = () => makeHass({
  areas:[{id:'salon', name:'Salon'}, {id:'sypialnia', name:'Sypialnia'}],
  entities:[
    {id:'light.salon', name:'Lampa salon', area:'salon', state:'on'},
    {id:'climate.salon', name:'Termostat salon', area:'salon', state:'heat', attrs:{current_temperature:21.5, temperature:22}},
    {id:'climate.sypialnia', name:'Termostat sypialnia', area:'sypialnia', state:'heat', attrs:{current_temperature:19.5, temperature:20}},
    {id:'sensor.co2_salon', name:'CO2 salon', area:'salon', state:'620', attrs:{unit_of_measurement:'ppm'}},
    {id:'switch.fontanna', name:'Fontanna', area:'salon', state:'off'},
    {id:'sensor.ogrod_wilg', name:'Wilgotność ogród', state:'58', attrs:{unit_of_measurement:'%'}},
    {id:'calendar.dom', name:'Kalendarz domowy', state:'off'},
  ],
});

const card = (cfg = {}) => {
  const c = cardWith(home(), {
    rooms:[
      {id:'salon', name:'Salon', lights:['light.salon'], climate:['climate.salon']},
      {id:'sypialnia', name:'Sypialnia', climate:['climate.sypialnia']},
    ],
    ...cfg,
  });
  c.queue = () => {};
  return c;
};

test('Dom „Dostosuj”: ukrywanie, przywracanie i kolejność kart zapisane w koncie HA', () => {
  const c = card();
  const k = c.dayKey(Date.now() + 864e5);
  c.calFor = `calendar.dom|${c.calDays()}`;
  c.calEvents = [{summary:'Spotkanie', start:{date:k}, end:{date:k}, cal:{entity:'calendar.dom'}}];
  const m = c.getModel();
  c.tabEdit = 'home';
  const editHtml = c.overview(m.rows, m.rooms);
  assert.match(editHtml, /tile-edit-item/);
  assert.match(editHtml, /data-act="tab-tile-hide" data-tab="home" data-val="lights"/);

  c.editTabTile('home', 'hide', 'lights');
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.hide), ['lights']);
  const afterHide = c.overview(m.rows, m.rooms);
  assert.doesNotMatch(afterHide, /data-card="lights"/);
  assert.ok(c.homeHidden.some(x => x.key === 'lights'));

  // ukryta domyślnie karta Kalendarz dostępna do pokazania w „Dostosuj”
  assert.ok(c.homeHidden.some(x => x.key === 'calendar'));
  c.editTabTile('home', 'show', 'calendar');
  assert.match(c.overview(m.rows, m.rooms), /data-card="calendar"/);

  // przesunięcie kart strzałkami w obrębie widocznych pozycji
  const keys = [...c.overview(m.rows, m.rooms).matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  assert.ok(keys.length >= 3);
  c.editTabTile('home', 'down', keys[0], keys);
  const moved = [...c.overview(m.rows, m.rooms).matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  assert.equal(moved[0], keys[1]);
  assert.equal(moved[1], keys[0]);

  c.editTabTile('home', 'reset');
  assert.equal(c.uiPrefs().tab_tiles, undefined);
});

test('kliknięcie strzałki w trybie „Dostosuj” nie przewija strony ani nie otwiera karty', () => {
  const c = card();
  c.ui.page = 'home';
  c.tabEdit = 'home';
  let opened = 0, navigated = 0;
  c.openGroup = () => { opened++; };
  c.navigate = () => { navigated++; };
  const bar = {};
  const slot = {};
  const btn = {
    dataset:{act:'tab-tile-down', tab:'home', val:'lights', order:JSON.stringify(['lights','climate','weather'])},
    closest: sel => sel === '.tile-edit-item' ? slot : sel === '.tile-edit-bar' ? bar : sel === 'button' ? btn : null,
  };
  c.click({target:btn, preventDefault(){}, stopPropagation(){}});
  assert.equal(opened, 0);
  assert.equal(navigated, 0);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.order), ['climate','lights','weather']);
});

test('tryb „Dostosuj” działa na pozostałych zakładkach (Pokoje, Pokój, Rolety, Ogrzewanie, Media, Pogoda, Kalendarz, Energia, Ochrona, Osoby, Kosze, F1, Piłka)', () => {
  const now = new Date();
  const calKey = d => new Date(Date.now() + d * 864e5).toISOString().slice(0,10);
  const h = makeHass({
    areas:[{id:'salon', name:'Salon'}, {id:'sypialnia', name:'Sypialnia'}],
    entities:[
      {id:'light.salon', name:'Lampa salon', area:'salon', state:'on'},
      {id:'climate.salon', name:'Termostat salon', area:'salon', state:'heat', attrs:{current_temperature:21.5, temperature:22}},
      {id:'climate.sypialnia', name:'Termostat sypialnia', area:'sypialnia', state:'heat', attrs:{current_temperature:19.5, temperature:20}},
      {id:'cover.roleta_salon', name:'Roleta salon', area:'salon', state:'open', attrs:{device_class:'shutter', current_position:80, supported_features:15}},
      {id:'cover.roleta_sypialnia', name:'Roleta sypialnia', area:'sypialnia', state:'closed', attrs:{device_class:'shutter', current_position:0, supported_features:15}},
      {id:'media_player.tv', name:'TV Salon', area:'salon', state:'playing', attrs:{media_title:'Film', supported_features:20927}},
      {id:'weather.dom', name:'Pogoda', state:'sunny', attrs:{temperature:18, temperature_unit:'°C', humidity:50, pressure:1015, wind_speed:12}},
      {id:'sun.sun', name:'Sun', state:'above_horizon', attrs:{next_rising:new Date(Date.now() + 12 * 36e5).toISOString(), next_setting:new Date(Date.now() + 4 * 36e5).toISOString()}},
      {id:'person.jan', name:'Jan', state:'home', attrs:{friendly_name:'Jan'}},
      {id:'sensor.power_now', name:'Moc domu', state:'450', attrs:{unit_of_measurement:'W', device_class:'power'}},
      {id:'sensor.energy_today', name:'Prąd dziś', state:'5.2', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
      {id:'calendar.dom', name:'Kalendarz', state:'off'},
      {id:'calendar.bins', name:'Waste Collection', state:'off'},
      {id:'binary_sensor.okno_salon', name:'Okno salon', area:'salon', state:'off', attrs:{device_class:'window'}},
      {id:'sensor.f1_next_race', name:'F1 Next', state:'5', attrs:{round:5, race_name:'Monaco GP', circuit_name:'Monaco', race_start:new Date(Date.now() + 864e5).toISOString()}},
      {id:'sensor.team_fav', name:'Arsenal', state:'PRE', attrs:{sport:'soccer', league:'EPL', league_name:'Premier League', team_name:'Arsenal', team_abbr:'ARS', opponent_name:'Chelsea', opponent_abbr:'CHE', date:new Date(Date.now() + 864e5).toISOString()}},
      {id:'sensor.ogrod_wilg', name:'Wilgotność ogród', state:'58', attrs:{unit_of_measurement:'%'}},
    ],
  });
  const c = cardWith(h, {
    rooms:[
      {id:'salon', name:'Salon', lights:['light.salon'], climate:['climate.salon'], covers:['cover.roleta_salon'], media:['media_player.tv']},
      {id:'sypialnia', name:'Sypialnia', climate:['climate.sypialnia'], covers:['cover.roleta_sypialnia']},
    ],
    heating_page:{source:'climate.salon', rooms:[{name:'Salon', climate:'climate.salon'}, {name:'Sypialnia', climate:'climate.sypialnia'}]},
    energy_page:{power_entity:'sensor.power_now', el_today:'sensor.energy_today'},
    security_page:{windows:['binary_sensor.okno_salon']},
    bins:{calendar:'calendar.bins', schedule:[{date:calKey(1), summary:'Zmieszane'}, {date:calKey(3), summary:'Papier'}]},
    f1:{next:'sensor.f1_next_race'},
    football:{teams:['sensor.team_fav']},
  });
  c.queue = () => {};
  const html = {};
  const intro = {textContent:''};
  c.$ = sel => sel === '#weather-intro' ? intro : sel === '#heating' ? {dataset:{}} : sel === '#energy-flow' ? {hidden:true} : null;
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderPageScene = () => {};
  const m = c.getModel();

  const cases = [
    ['rooms', () => { c.ui.page = 'rooms'; const fg = c.floorGroups(m.rooms); return fg.html + c.tabEditTools('rooms', fg.hidden); }],
    ['room:salon', () => { c.ui.page = 'room'; c.ui.area = 'salon'; c.editMode = true; c.renderRoom(m.rooms); return html['#room-body']; }],
    ['covers', () => { c.ui.page = 'covers'; c.renderCovers(); return html['#covers-body']; }],
    ['heating', () => { c.ui.page = 'heating'; c.renderHeating(); return html['#heating-body']; }],
    ['media', () => { c.ui.page = 'media'; c.renderMedia(); return html['#media-body']; }],
    ['weather', () => { c.ui.page = 'weather'; c.renderWeather(); return html['#weather-body']; }],
    ['calendar', () => { c.ui.page = 'calendar'; c.calFor = `${c.calIds().map(x=>x.entity).join(',')}|${c.calDays()}`; c.calEvents = [{summary:'Test', start:{date:now.toISOString().slice(0,10)}, end:{date:calKey(1)}, cal:{entity:'calendar.dom'}}]; c.renderCalendar(); return html['#calendar-body']; }],
    ['energy', () => { c.ui.page = 'energy'; c.renderEnergy(m.rows); return html['#energy-body']; }],
    ['security', () => { c.ui.page = 'security'; c.secEdit = true; c.renderSecurity(); return html['#security-body'] + html['#security-rest']; }],
    ['persons', () => { c.ui.page = 'persons'; c.renderPersons(); return html['#persons-body']; }],
    ['bins', () => { c.ui.page = 'bins'; c.renderBins(); return html['#bins-body']; }],
    ['f1', () => { c.ui.page = 'f1'; c.renderF1(); return html['#f1-body']; }],
    ['football', () => { c.ui.page = 'football'; c.renderFootball(); return html['#football-body']; }],
  ];

  for (const [tab, run] of cases) {
    c.tabEdit = tab.startsWith('room:') || tab === 'security' ? null : tab;
    c.editTabTile(tab, 'add', 'sensor.ogrod_wilg');
    const out = run();
    assert.match(out, new RegExp(`data-act="tab-add" data-val="${tab}"`), `brak + Dodaj kafelek dla ${tab}`);
    assert.match(out, /data-entity="sensor\.ogrod_wilg"/, `brak dodanego kafelka dla ${tab}`);
    assert.match(out, /data-act="tab-tile-hide"/, `brak kontrolki ukrywania dla ${tab}`);
  }
});

test('Dom „Dostosuj”: „+ Dodaj kafelek” z wyszukiwarką dodaje encję i usuwa po kliknięciu Usuń', () => {
  const c = card();
  const pick = c.pickOptions('tab_add', 'home');
  assert.equal(pick.search, true);
  assert.ok(pick.options.some(([id]) => id === 'sensor.co2_salon'));
  assert.ok(pick.options.some(([id]) => id === 'switch.fontanna'));

  c.picking = {kind:'tab_add', id:'home', selected:null};
  c.closePicker = () => {};
  c.choosePicked('sensor.co2_salon');
  c.picking = {kind:'tab_add', id:'home', selected:null};
  c.choosePicked('switch.fontanna');
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.add), ['sensor.co2_salon', 'switch.fontanna']);
  // już dodane encje nie dublują się na liście wyboru
  assert.ok(!c.pickOptions('tab_add', 'home').options.some(([id]) => id === 'sensor.co2_salon'));

  const m = c.getModel();
  const out = c.overview(m.rows, m.rooms);
  assert.match(out, /data-entity="sensor\.co2_salon"[\s\S]*CO2 salon[\s\S]*620/);
  assert.match(out, /data-entity="switch\.fontanna"[\s\S]*data-act="toggle"/);

  c.editTabTile('home', 'hide', 'ent:sensor.co2_salon');
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.add), ['switch.fontanna']);
});

test('Klimat „Dostosuj”: ukrywanie pokoju i termostatu, kolejność, dodanie własnego czujnika', () => {
  const c = card();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderPageScene = () => {};
  const m = c.getModel();

  c.tabEdit = 'climate';
  c.renderClimate(m.rooms);
  assert.match(html['#climate-body'], /data-act="tab-add" data-val="climate"/);
  assert.match(html['#climate-body'], /data-act="tab-tile-hide" data-tab="climate" data-val="room:salon"/);
  assert.match(html['#climate-body'], /data-act="tab-tile-hide" data-tab="climate" data-val="clim:climate\.salon"/);

  c.editTabTile('climate', 'hide', 'room:salon');
  c.editTabTile('climate', 'add', 'sensor.ogrod_wilg');
  c.renderClimate(m.rooms);
  assert.doesNotMatch(html['#climate-body'], /data-room="salon"/);
  assert.match(html['#climate-body'], /data-act="tab-tile-show" data-tab="climate" data-val="room:salon"/);
  assert.match(html['#climate-body'], /data-entity="sensor\.ogrod_wilg"[\s\S]*Wilgotność ogród/);

  // kolejność w grupie termostatów/dodanych kafelków działa bez mieszania z pokojami
  const grp = ['clim:climate.salon', 'clim:climate.sypialnia', 'ent:sensor.ogrod_wilg'];
  c.editTabTile('climate', 'up', 'ent:sensor.ogrod_wilg', grp);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.climate.order), ['clim:climate.salon', 'ent:sensor.ogrod_wilg', 'clim:climate.sypialnia']);
});

test('tryb „Dostosuj” na zakładce blokuje polecenia do urządzeń i kliknięcia kafelka', async () => {
  const c = card();
  const calls = [];
  c._hass.callService = async (...a) => { calls.push(a); };
  c.ui.page = 'home';
  c.tabEdit = 'home';
  assert.equal(await c.call('switch.fontanna', 'switch', 'turn_on', {entity_id:'switch.fontanna'}, 'err'), false);
  assert.equal(calls.length, 0);

  let opened = false;
  c.openGroup = () => { opened = true; };
  const slot = {dataset:{card:'lights'}, closest: sel => sel === '.tile-edit-item' ? slot : sel === '.tile-edit-bar' ? null : null};
  let prevented = false;
  c.click({target:slot, preventDefault(){ prevented = true; }, stopPropagation(){}});
  assert.equal(prevented, true);
  assert.equal(opened, false);
});

test('prefs: czyszczenie tab_tiles odrzuca nieznane zakładki i błędne encje', () => {
  const c = card();
  c.setPrefs(q => {
    q.ui.tab_tiles = {
      home: {hide:['lights'], add:['sensor.ok', 'zly wpis']},
      nieznana: {hide:['x']},
    };
  });
  assert.deepEqual(plain(c.uiPrefs().tab_tiles), {home:{hide:['lights'], add:['sensor.ok']}});
});

test('ikonka trybika przy obrazku przełącza jednocześnie rozmiar obrazka i edycję kafelków, bez osobnego napisu „Dostosuj”', () => {
  const c = card();
  assert.doesNotMatch(c.pageHeroHeading('climate', 'Domowy komfort'), />Dostosuj</);
  assert.doesNotMatch(c.pageHeroHeading('climate', 'Domowy komfort'), /data-act="tab-edit"/);

  const sec = {id:'climate'};
  const details = {open:false, closest: sel => sel === '[data-hero-size]' ? sec : null};
  const summary = {dataset:{act:'hero-tools'}, parentElement:details, focus(){}};
  summary.closest = sel => sel === 'summary[data-act="hero-tools"]' ? summary : null;

  c.ui.page = 'climate';
  let prevented = false;
  c.click({target:summary, preventDefault(){ prevented = true; }, stopPropagation(){}});
  assert.equal(prevented, true);
  assert.equal(details.open, true);
  assert.equal(c.tabEdit, 'climate');

  // wybór rozmiaru obrazka zostawia otwarte menu i edycję na zakładce z kafelkami
  const sizeBtn = {
    dataset:{act:'page-hero-size', mode:'small'},
    closest: sel => sel === 'button' ? sizeBtn : sel === '[data-hero-size]' ? sec : sel === 'details' ? details : null,
  };
  c.click({target:sizeBtn, preventDefault(){}, stopPropagation(){}});
  assert.equal(c.pageHeroSize('climate'), 'small');
  assert.equal(details.open, true);
  assert.equal(c.tabEdit, 'climate');

  // ponowne kliknięcie trybika wyłącza edycję
  c.click({target:summary, preventDefault(){}, stopPropagation(){}});
  assert.equal(details.open, false);
  assert.equal(c.tabEdit, null);

  // w Ustawieniach kliknięcie rozmiaru zamyka menu
  const setSec = {id:'settings'};
  const setDetails = {open:true, querySelector: () => ({focus(){}}), closest: sel => sel === '[data-hero-size]' ? setSec : null};
  const setSizeBtn = {
    dataset:{act:'page-hero-size', mode:'small'},
    closest: sel => sel === 'button' ? setSizeBtn : sel === '[data-hero-size]' ? setSec : sel === 'details' ? setDetails : null,
  };
  c.click({target:setSizeBtn, preventDefault(){}, stopPropagation(){}});
  assert.equal(setDetails.open, false);
});

test('Domowy komfort ma piktogramy na kafelkach pokoi, a Rolety mają pasujący obrazek i poprawny SVG', () => {
  const c = card();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderPageScene = () => {};
  c.renderClimate(c.getModel().rooms);
  assert.match(html['#climate-body'], /class="tile room[^"]*"[\s\S]*class="tile-art"/);

  const hero = loadCard().run("pageScene('covers')");
  assert.match(hero, /data-scene="covers"[\s\S]*data-scene-img="covers"/);
  assert.match(hero, /data-scene="covers"[\s\S]*class="wx-scene illustration scene-img scene-dark"/);
  const h = makeHass({entities:[{id:'cover.roleta_salon', name:'Roleta Salon', area:'salon', state:'open', attrs:{current_position:75}}]});
  const blind = cardWith(h, {rooms:[{id:'salon', name:'Salon', covers:['cover.roleta_salon']}]}).blindTile({entity:'cover.roleta_salon'}, 'Salon');
  assert.match(blind, /class="blind-art"[\s\S]*class="blind-well"[\s\S]*class="blind-shutter"[\s\S]*class="blind-sill"/);
});

test('setHTML z zablokowanym przyciskiem z data-id (np. koniec ruchu rolety) nie rzuca błędu act?.startsWith', () => {
  const c = card();
  const focusBtn = {
    dataset:{id:'cover.roleta_salon', act:'cover'},
    disabled:true,
    focus(){},
  };
  const container = {
    innerHTML:'',
    contains: el => el === focusBtn,
    querySelectorAll: () => [focusBtn],
  };
  c.signatures = {};
  c.shadowRoot = {activeElement:focusBtn};
  c.$ = () => container;
  assert.doesNotThrow(() => c.setHTML('#covers-body', '<div>nowy</div>'));
});

test('tryb „Dostosuj” obejmuje wszystkie kafelki/bloki: pompa ciepła, EV, przepływ, urządzenia, pyłki, jakość powietrza, zwierzęta oraz ruch pionowy i poziomy', () => {
  const h = makeHass({
    entities:[
      {id:'climate.salon', name:'Termostat salon', state:'heat', attrs:{current_temperature:21.5, temperature:22, hvac_action:'heating'}},
      {id:'climate.kuchnia', name:'Głowica kuchnia', state:'heat', attrs:{current_temperature:21, temperature:22}},
      {id:'sensor.pc_moc', name:'Pompa ciepła moc', state:'1450', attrs:{unit_of_measurement:'W', device_class:'power'}},
      {id:'sensor.pc_zasilanie', name:'Pompa ciepła zasilanie', state:'34.5', attrs:{unit_of_measurement:'°C', device_class:'temperature'}},
      {id:'sensor.dom_moc', name:'Moc domu', state:'1240', attrs:{unit_of_measurement:'W', device_class:'power'}},
      {id:'sensor.siec_moc', name:'Sieć moc', state:'500', attrs:{unit_of_measurement:'W', device_class:'power'}},
      {id:'sensor.pv_moc', name:'PV moc', state:'2400', attrs:{unit_of_measurement:'W', device_class:'power'}},
      {id:'sensor.prad_dzis', name:'Prąd dziś', state:'9.8', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
      {id:'sensor.pralka_dzis', name:'Pralka dziś', state:'0.8', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
      {id:'sensor.auto_soc', name:'Auto bateria', state:'73', attrs:{unit_of_measurement:'%', device_class:'battery'}},
      {id:'sensor.auto_moc', name:'Auto moc', state:'7.4', attrs:{unit_of_measurement:'kW', device_class:'power'}},
      {id:'sensor.auto_stan', name:'Auto stan', state:'charging'},
      {id:'weather.dom', name:'Pogoda', state:'sunny', attrs:{temperature:18, temperature_unit:'°C', humidity:50, pressure:1015, wind_speed:12}},
      {id:'sun.sun', name:'Sun', state:'above_horizon', attrs:{next_rising:new Date(Date.now() + 12 * 36e5).toISOString(), next_setting:new Date(Date.now() + 4 * 36e5).toISOString()}},
      {id:'sensor.stacja_pm25', name:'PM2.5', state:'18', attrs:{unit_of_measurement:'µg/m³', device_class:'pm25'}},
      {id:'sensor.pollenflug_birke_124', name:'Pollenflug Birke 124', state:'2.5', attrs:{state_tomorrow:3}, platform:'dwd_pollenflug'},
      {id:'person.ania', name:'Ania', state:'home', attrs:{friendly_name:'Ania'}},
      {id:'device_tracker.mruczek', name:'Mruczek', state:'home', attrs:{friendly_name:'Mruczek', source_type:'gps'}},
    ],
  });
  const c = cardWith(h, {
    heating_page:{source:'climate.salon', heat_pump:{power:'sensor.pc_moc', flow_temp:'sensor.pc_zasilanie'}, rooms:[{name:'Salon', climate:'climate.salon'}, {name:'Kuchnia', climate:'climate.kuchnia'}]},
    energy_page:{power:'sensor.dom_moc', el_today:'sensor.prad_dzis', ev:[{name:'Tesla', soc:'sensor.auto_soc', power:'sensor.auto_moc', charging:'sensor.auto_stan', card:true}], devices:[{name:'Pralka', today:'sensor.pralka_dzis'}]},
    air_quality:{entities:['sensor.stacja_pm25']},
    pollen:{entities:['sensor.pollenflug_birke_124']},
    persons:['person.ania'],
    pets:['device_tracker.mruczek'],
  });
  c.energyPrefs = {device_consumption:[], energy_sources:[{type:'grid', stat_rate:'sensor.siec_moc'}, {type:'solar', stat_rate:'sensor.pv_moc'}]};
  c.queue = () => {};
  const html = {};
  c.$ = sel => sel === '#weather-intro' ? {textContent:''} : sel === '#heating' ? {dataset:{}} : sel === '#energy-flow' ? {hidden:true} : null;
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderPageScene = () => {};
  const m = c.getModel();

  // Ogrzewanie: pompa ciepła, tryby, praca dziś i plan mają kontrolki edycji i dają się ukryć
  c.tabEdit = 'heating';
  c.renderHeating();
  for (const key of ['heat:modes', 'heat:runtime', 'heat:pump', 'heat:plan']) {
    assert.match(html['#heating-body'], new RegExp(`data-act="tab-tile-hide" data-tab="heating" data-val="${key}"`), key);
  }
  c.editTabTile('heating', 'hide', 'heat:pump');
  c.renderHeating();
  assert.match(html['#heating-body'], /data-act="tab-tile-show" data-tab="heating" data-val="heat:pump"/);
  c.editTabTile('heating', 'show', 'heat:pump');

  // Energia: karta EV, przepływ energii i urządzenia mają kontrolki edycji i dają się ukryć
  c.tabEdit = 'energy';
  c.renderEnergy(m.rows);
  for (const key of ['ev:sensor.auto_soc', 'flow:home', 'flow:grid', 'flow:solar', 'edev:sensor.pralka_dzis']) {
    assert.match(html['#energy-body'], new RegExp(`data-act="tab-tile-hide" data-tab="energy" data-val="${key.replace('.', '\\.')}"`), key);
  }
  c.editTabTile('energy', 'hide', 'ev:sensor.auto_soc');
  c.renderEnergy(m.rows);
  assert.doesNotMatch(html['#energy-body'], /class="tile wide-tile ev-card"/);
  assert.match(html['#energy-body'], /data-act="tab-tile-show" data-tab="energy" data-val="ev:sensor\.auto_soc"/);
  // #94: panel „Ustawienia kosztów energii” da się schować i przywrócić z listy ukrytych kafelków
  assert.match(html['#energy-cost-settings'], /data-act="tab-tile-hide" data-tab="energy" data-val="eng:costsettings"/);
  c.editTabTile('energy', 'hide', 'eng:costsettings');
  c.renderEnergy(m.rows);
  assert.equal(html['#energy-cost-settings'], '');
  assert.match(html['#energy-body'], /data-act="tab-tile-show" data-tab="energy" data-val="eng:costsettings"/);
  c.tabEdit = null; c.renderEnergy(m.rows);
  assert.equal(html['#energy-cost-settings'], '');
  c.editTabTile('energy', 'show', 'eng:costsettings');
  c.renderEnergy(m.rows);
  assert.match(html['#energy-cost-settings'], /^<details class="tile wide-tile"/);
  c.tabEdit = 'energy';

  // Pogoda: jakość powietrza, pyłki, godziny i dni mają pionowe strzałki ▲ ▼ i ukrywanie
  c.tabEdit = 'weather';
  c.renderWeather();
  for (const key of ['wx:air', 'wx:pollen', 'wx:hourly', 'wx:daily']) {
    assert.match(html['#weather-body'], new RegExp(`data-act="tab-tile-hide" data-tab="weather" data-val="${key}"`), key);
  }
  assert.match(html['#weather-body'], /data-act="tab-tile-up" data-tab="weather" data-val="wx:pollen"[^>]*>▲/);
  assert.match(html['#weather-body'], /data-act="tab-tile-row-up" data-tab="weather" data-val="wx:wind"[^>]*>▲/);
  c.editTabTile('weather', 'up', 'wx:pollen', ['wx:air', 'wx:pollen', 'wx:hourly', 'wx:daily']);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.weather.order), ['wx:pollen', 'wx:air', 'wx:hourly', 'wx:daily']);

  // Osoby: zwierzęta również mają kontrolki edycji
  c.tabEdit = 'persons';
  c.renderPersons();
  assert.match(html['#persons-body'], /data-act="tab-tile-hide" data-tab="persons" data-val="pet:device_tracker\.mruczek"/);

  // Ruch pionowy w siatce wielokolumnowej (step = liczba kolumn)
  c.editTabTile('home', 'down', 'a', ['a', 'b', 'c', 'd', 'e', 'f'], 3);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.order), ['d', 'b', 'c', 'a', 'e', 'f']);
});

test('Własna zakładka „Dostosuj”: rozmiar obrazka z trybiku oraz ruch poziomy (◀ ▶), pionowy (▲ ▼) i usuwanie kafelków przez tabGridItems', () => {
  const h = makeHass({
    entities:[
      {id:'switch.ogrod_1', name:'Fontanna', state:'off'},
      {id:'switch.ogrod_2', name:'Zraszacz', state:'on'},
      {id:'switch.ogrod_3', name:'Pompa oczka', state:'off'},
      {id:'switch.ogrod_4', name:'Oświetlenie ścieżki', state:'off'},
    ],
  });
  const c = cardWith(h, {});
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderPageScene = () => {};
  c.setPrefs(q => {
    q.own.own1 = {
      name:'Ogród',
      icon:'tree',
      hero:'rooms',
      tiles:{add:['switch.ogrod_1', 'switch.ogrod_2', 'switch.ogrod_3', 'switch.ogrod_4']},
    };
  });

  // Trybik nagłówka otwiera jednocześnie wybór rozmiaru obrazka i tryb edycji kafelków
  assert.match(c.pageHeroHeading('own1', 'Własna zakładka'), /data-act="hero-tools"/);
  assert.match(c.pageHeroHeading('own1', 'Własna zakładka'), /data-act="page-hero-size" data-mode="small"/);
  const sec = {id:'own1'};
  const details = {open:false, closest: sel => sel === '[data-hero-size]' ? sec : null};
  const summary = {dataset:{act:'hero-tools'}, parentElement:details, focus(){}};
  summary.closest = sel => sel === 'summary[data-act="hero-tools"]' ? summary : null;
  c.ui.page = 'own1';
  c.click({target:summary, preventDefault(){}, stopPropagation(){}});
  assert.equal(details.open, true);
  assert.equal(c.tabEdit, 'own1');

  const sizeBtn = {
    dataset:{act:'page-hero-size', mode:'small'},
    closest: sel => sel === 'button' ? sizeBtn : sel === '[data-hero-size]' ? sec : sel === 'details' ? details : null,
  };
  c.click({target:sizeBtn, preventDefault(){}, stopPropagation(){}});
  assert.equal(c.pageHeroSize('own1'), 'small');
  assert.equal(details.open, true);
  assert.equal(c.tabEdit, 'own1');

  // Kafelki przechodzą przez tabGridItems + wrapEditableTile: ◀ ▶, ▲ ▼ oraz Usuń
  c.renderOwnTab('own1');
  const out = html['#own1-body'];
  assert.match(out, /data-act="tab-add" data-val="own1"/);
  assert.match(out, /data-act="tab-tile-up" data-tab="own1" data-val="ent:switch\.ogrod_1"[^>]*>◀/);
  assert.match(out, /data-act="tab-tile-down" data-tab="own1" data-val="ent:switch\.ogrod_1"[^>]*>▶/);
  assert.match(out, /data-act="tab-tile-row-up" data-tab="own1" data-val="ent:switch\.ogrod_1"[^>]*>▲/);
  assert.match(out, /data-act="tab-tile-row-down" data-tab="own1" data-val="ent:switch\.ogrod_1"[^>]*>▼/);
  assert.match(out, /data-act="tab-tile-hide" data-tab="own1" data-val="ent:switch\.ogrod_1"/);

  // Ruch pionowy (step = 2) i usuwanie zapisują się w own.own1.tiles
  const grp = ['ent:switch.ogrod_1', 'ent:switch.ogrod_2', 'ent:switch.ogrod_3', 'ent:switch.ogrod_4'];
  c.editTabTile('own1', 'down', 'ent:switch.ogrod_1', grp, 2);
  c.renderOwnTab('own1');
  assert.ok(html['#own1-body'].indexOf('switch.ogrod_3') < html['#own1-body'].indexOf('switch.ogrod_1'));

  c.editTabTile('own1', 'hide', 'ent:switch.ogrod_2');
  c.renderOwnTab('own1');
  assert.doesNotMatch(html['#own1-body'], /switch\.ogrod_2/);
});

test('Energia „Dostosuj”: kafelek „Woda dziś” (eng:water_stats) wspiera ukrywanie, przywracanie i ruch ◀ ▶ / ▲ ▼', () => {
  const h = makeHass({
    entities:[
      {id:'sensor.prad_dzis', name:'Prąd dziś', state:'9.8', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
      {id:'sensor.gaz_licznik', name:'Gaz', state:'120', attrs:{unit_of_measurement:'m³', device_class:'gas'}},
      {id:'sensor.woda_licznik', name:'Woda', state:'450', attrs:{unit_of_measurement:'L', device_class:'water'}},
    ],
  });
  const c = cardWith(h, {energy_page:{el_today:'sensor.prad_dzis'}});
  c.energyPrefs = {
    energy_sources:[
      {type:'gas', stat_energy_from:'sensor.gaz_licznik'},
      {type:'water', stat_energy_from:'sensor.woda_licznik', stat_cost:'sensor.woda_koszt'},
    ],
    device_consumption:[],
  };
  c.energyDayFor = c.dayKey(Date.now());
  c.energyDay = {'sensor.gaz_licznik':3.2, 'sensor.woda_licznik':140, 'sensor.woda_koszt':0.42};
  c.queue = () => {};
  const html = {};
  c.$ = sel => sel === '#energy-flow' ? {hidden:true} : null;
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.renderPageScene = () => {};

  const m = c.getModel();
  c.ui.page = 'energy';
  c.tabEdit = 'energy';
  c.renderEnergy(m.rows);
  const out = html['#energy-body'];

  // Kontrolki ruchu poziomego (◀ ▶), pionowego (▲ ▼) i ukrywania na eng:water_stats
  assert.match(out, /data-act="tab-tile-up" data-tab="energy" data-val="eng:water_stats"[^>]*>◀/);
  assert.match(out, /data-act="tab-tile-down" data-tab="energy" data-val="eng:water_stats"[^>]*>▶/);
  assert.match(out, /data-act="tab-tile-row-up" data-tab="energy" data-val="eng:water_stats"[^>]*>▲/);
  assert.match(out, /data-act="tab-tile-row-down" data-tab="energy" data-val="eng:water_stats"[^>]*>▼/);
  assert.match(out, /data-act="tab-tile-hide" data-tab="energy" data-val="eng:water_stats"/);

  // Przesunięcie poziome (◀) i pionowe (▲, step = 2)
  const grp = ['eng:el_today', 'eng:gas_stats', 'eng:water_stats'];
  c.editTabTile('energy', 'up', 'eng:water_stats', grp);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.energy.order), ['eng:el_today', 'eng:water_stats', 'eng:gas_stats']);
  c.editTabTile('energy', 'up', 'eng:water_stats', ['eng:el_today', 'eng:gas_stats', 'eng:water_stats'], 2);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.energy.order), ['eng:water_stats', 'eng:gas_stats', 'eng:el_today']);
  c.renderEnergy(m.rows);
  assert.ok(html['#energy-body'].indexOf('Woda dziś') < html['#energy-body'].indexOf('Prąd dziś'));

  // Ukrywanie i przywracanie kafelka „Woda dziś”
  c.editTabTile('energy', 'hide', 'eng:water_stats');
  c.renderEnergy(m.rows);
  assert.doesNotMatch(html['#energy-body'], /data-act="tab-tile-hide" data-tab="energy" data-val="eng:water_stats"/);
  assert.match(html['#energy-body'], /data-act="tab-tile-show" data-tab="energy" data-val="eng:water_stats"/);

  c.editTabTile('energy', 'show', 'eng:water_stats');
  c.renderEnergy(m.rows);
  assert.match(html['#energy-body'], /data-act="tab-tile-hide" data-tab="energy" data-val="eng:water_stats"/);
});

test('#145: floor order is local to Rooms, preserves YAML and appends new floors', () => {
  const rooms = [{id:'salon',name:'Salon',floor:'Ground'}, {id:'sypialnia',name:'Bedroom',floor:'Upper'}];
  const c = card({rooms});
  const before = plain(c.config), model = c.getModel().rooms;
  assert.match(c.floorGroups(model).html,/Ground.*Upper/s);
  c.tabEdit = 'rooms';
  assert.match(c.floorGroups(model).html,/data-act="section-down" data-val="floor:Ground"/);
  c.moveSection('rooms','floor:Upper',-1,['floor:Ground','floor:Upper']);
  c.tabEdit = null;
  assert.match(c.floorGroups(c.getModel().rooms).html,/Upper.*Ground/s);
  assert.deepEqual(plain(c.getModel().rooms.map(r=>r.id)),plain(model.map(r=>r.id)));
  assert.deepEqual(c.sectionKeys('covers',['floor:Ground','floor:Upper']),['floor:Ground','floor:Upper']);
  assert.deepEqual(plain(c.sectionKeys('rooms',['floor:Ground','floor:New','floor:Upper'])),['floor:Upper','floor:Ground','floor:New']);
  c.moveSection('rooms',null,0);
  assert.match(c.floorGroups(model).html,/Ground.*Upper/s);
  assert.deepEqual(plain(c.config),before);
});

test('#145: Media follows detected areas, retains new players and never changes Home', () => {
  const hass = ids=>makeHass({
    areas:ids.map(id=>({id,name:id.toUpperCase()})),
    entities:ids.map(id=>({id:'media_player.'+id,name:'Player '+id,area:id,state:'idle',attrs:{device_class:'speaker'}}))
  });
  const c = cardWith(hass(['alpha','beta']));
  c.queue = c.renderPageScene = () => {};
  let html;
  c.setHTML = (sel,value)=>{ if (sel === '#media-body') html = value; };
  const rooms = c.getModel().rooms.map(r=>r.id).join();
  c.renderMedia();
  assert.match(html,/ALPHA.*BETA/s);
  c.moveSection('media','room:beta',-1,['room:alpha','room:beta']);
  assert.equal(c.getModel().rooms.map(r=>r.id).join(),rooms);
  c._hass = hass(['alpha','beta','gamma']);
  c.invalidate();
  c.renderMedia();
  assert.match(html,/BETA.*ALPHA.*GAMMA/s);
  c.moveSection('media',null,0);
  c.renderMedia();
  assert.match(html,/ALPHA.*BETA.*GAMMA/s);
});

test('#145: security keeps device visibility and legacy order when resetting account order', () => {
  const {AuraDomu,storage} = loadCard(), c = new AuraDomu();
  c.config = {};
  c._hass = home();
  c.queue = () => {};
  storage.set('aura-domu:secsections',JSON.stringify({order:['locks','guard'],off:{windows:true}}));
  c.editTabTile('security','add','switch.fontanna');
  const keys = ()=>c.secSections().map(s=>s.key);
  assert.equal(keys()[0],'locks');
  assert.equal(keys().at(-1),'extra');
  c.editSec('sec-up','extra');
  assert.equal(keys().at(-2),'extra');
  c.editSec('sec-down','locks');
  c.editSec('sec-toggle','cameras');
  assert.equal(keys()[0],'guard');
  c.moveSection('security',null,0);
  assert.equal(keys()[0],'locks');
  assert.ok(c.secSections().filter(s=>['windows','cameras'].includes(s.key)).every(s=>!s.on));
  assert.deepEqual(plain(c.tabCustom('security').add),['switch.fontanna']);
});

test('#15: Ochrona „Dostosuj”: centrala alarmowa jako sekcja do ukrycia i przesuwania', () => {
  const {AuraDomu,storage} = loadCard(), c = new AuraDomu();
  const h = home();
  h.states['alarm_control_panel.dom'] = {entity_id:'alarm_control_panel.dom', state:'disarmed', attributes:{friendly_name:'Alarm', supported_features:3}, last_changed:'2026-11-30T10:00:00Z', last_updated:'2026-11-30T10:00:00Z'};
  c.config = {security_page:{alarm:'alarm_control_panel.dom', windows:['binary_sensor.x']}};
  c._hass = h;
  c.queue = () => {};
  storage.set('aura-domu:secsections',JSON.stringify({order:['locks','guard']}));
  const keys = ()=>c.secSections().map(s=>s.key);
  // nowa sekcja na górze także przy starej kolejności
  assert.equal(keys()[0],'alarm');
  c.editSec('sec-down','alarm');
  assert.equal(keys()[1],'alarm');
  c.editSec('sec-up','alarm');
  assert.equal(keys()[0],'alarm');
  c.editSec('sec-toggle','alarm');
  assert.equal(c.secSections().find(s=>s.key === 'alarm').on,false);
  // bez centrali sekcji nie ma na liście
  const d = new AuraDomu();
  d.config = {security_page:{windows:['binary_sensor.x']}};
  d._hass = home();
  assert.ok(!d.secSections().some(s=>s.key === 'alarm'));
});

function roomClick(c, dataset) {
  const bar = dataset.act.startsWith('tab-tile-');
  const btn = {dataset, closest:sel=>sel === 'button' || bar && ['.tile-edit-item','.tile-edit-bar'].includes(sel) ? btn : null};
  const get = c.$;
  c.$ = sel=>sel === '#room-body' ? {contains:el=>el === btn} : get.call(c,sel);
  try { c.click({target:btn, preventDefault(){}, stopPropagation(){}}); }
  finally { c.$ = get; }
}

test('Room Customise: Add tile opens the picker and Reset only clears this room', () => {
  const c = card(), val = 'room:salon';
  c.ui = {page:'room',area:'salon'};
  c.editMode = true;
  const dlg = {showModal(){ this.open = true; }, querySelector:()=>null};
  c.$ = sel=>sel === '.pick-dialog' ? dlg : null;
  roomClick(c,{act:'tab-add',val});
  assert.equal(dlg.open,true);
  assert.equal(c.picking.kind,'tab_add');
  assert.equal(c.picking.id,val);
  assert.match(dlg.innerHTML,/data-val="sensor.ogrod_wilg"/);
  c.editTabTile(val,'add','sensor.ogrod_wilg');
  c.editTabTile('home','add','switch.fontanna');
  roomClick(c,{act:'tab-reset',val});
  assert.deepEqual(plain(c.tabCustom(val).add),[]);
  assert.deepEqual(plain(c.tabCustom('home').add),['switch.fontanna']);
});

test('Room Customise: move and remove added tiles', () => {
  const c = card(), tab = 'room:salon';
  c.ui = {page:'room',area:'salon'};
  c.editMode = true;
  const ids = ['sensor.ogrod_wilg','switch.fontanna'];
  for (const id of ids) c.editTabTile(tab,'add',id);
  const keys = ids.map(id=>'ent:'+id);
  roomClick(c,{act:'tab-tile-down',tab,val:keys[0],order:JSON.stringify(keys)});
  assert.deepEqual(plain(c.tabCustom(tab).order),[keys[1],keys[0]]);
  roomClick(c,{act:'tab-tile-hide',tab,val:keys[0]});
  assert.deepEqual(plain(c.tabCustom(tab).add),[ids[1]]);
});

test('Room Customise: edit devices and room sensors, only toggle outside edit mode', () => {
  const c = card(), id = 'light.salon', opened = [], toggled = [];
  c.ui = {page:'room',area:'salon'};
  c.openEditor = data=>opened.push(data);
  c.toggle = entity=>toggled.push(entity);
  c.editMode = true;
  roomClick(c,{act:'toggle',id});
  roomClick(c,{act:'edit',id});
  roomClick(c,{act:'edit-room-sensor',kind:'humidity'});
  assert.deepEqual(plain(opened),[{type:'entity',id},{type:'entity',id},{type:'room',room:'salon',kind:'humidity'}]);
  assert.deepEqual(toggled,[]);
  c.editMode = false;
  roomClick(c,{act:'toggle',id});
  assert.deepEqual(toggled,[id]);
});

test('#165: Climate Fans section tiles can be reordered, hidden and restored from Customise', () => {
  const c = cardWith(makeHass({
    areas:[{id:'salon',name:'Salon'}],
    entities:[
      {id:'fan.a',name:'Wentylator A',area:'salon',state:'on'},
      {id:'fan.b',name:'Wentylator B',area:'salon',state:'off'},
      {id:'fan.c',name:'Wentylator C',area:'salon',state:'off'},
      {id:'sensor.salon_t',name:'Temp',area:'salon',state:'21',attrs:{device_class:'temperature',unit_of_measurement:'°C'}},
    ],
  }));
  c.queue = c.renderPageScene = () => {};
  let html = '';
  c.setHTML = (sel,value)=>{ if (sel === '#climate-body') html = value; };
  const draw = () => { c.renderClimate(c.getModel().rooms); return html; };
  c.tabEdit = 'climate';
  draw();
  assert.match(html,/data-act="section-up" data-val="fans"/);
  assert.match(html,/data-act="tab-tile-down" data-tab="climate" data-val="fan:fan\.a"/);
  assert.match(html,/data-act="tab-tile-row-down" data-tab="climate" data-val="fan:fan\.a"/);
  assert.match(html,/Wentylator A.*Wentylator B.*Wentylator C/s);
  const group = ['fan:fan.a','fan:fan.b','fan:fan.c'];
  c.editTabTile('climate','down','fan:fan.a',group);
  draw();
  assert.match(html,/Wentylator B.*Wentylator A.*Wentylator C/s);
  c.editTabTile('climate','hide','fan:fan.c');
  draw();
  assert.doesNotMatch(html,/data-id="fan\.c"/);
  assert.match(html,/data-act="tab-tile-show" data-tab="climate" data-val="fan:fan\.c"/);
  c.editTabTile('climate','show','fan:fan.c');
  draw();
  assert.match(html,/data-id="fan\.c"/);
  c.moveSection('climate','fans',-1,['rooms','fans']);
  draw();
  assert.match(html,/Wentylatory.*Pomieszczenia/s);
  clearTimeout(c.prefsTimer);
});

test('Dom „Dostosuj”: całą sekcję Pokoje można ukryć i przywrócić (home:rooms)', () => {
  const {AuraDomu} = loadCard();
  const c = new AuraDomu();
  c.config = {rooms:[{id:'salon', name:'Salon', lights:['light.salon']}, {id:'sypialnia', name:'Sypialnia'}]};
  c._hass = home();
  c.applyLang();
  const hiddenFlags = {};
  const node = sel => ({
    dataset:{}, style:{setProperty(){}, removeProperty(){}}, parentElement:{},
    setAttribute(){}, removeAttribute(){}, toggleAttribute(){},
    classList:{toggle(){}, remove(){}, add(){}},
    querySelector:()=>node(), querySelectorAll:()=>[], insertBefore(){},
    set hidden(v) { if (sel) hiddenFlags[sel] = v; }, get hidden() { return hiddenFlags[sel]; },
  });
  const root = node();
  root.querySelector = sel => node(sel);
  c.root = c.shadowRoot = root;
  c.$ = sel => node(sel);
  c.queue = c.tick = c.renderRing = c.renderStage = c.revealTab = c.fitHome = c.fitArt = c.playSectionEnter = c.scrollToCard = () => {};
  const html = {};
  c.setHTML = (key, value) => { html[key] = value; };
  c.render();
  assert.match(html['#home-rooms-sec'], /data-room="salon"/);
  assert.doesNotMatch(html['#home-rooms-sec'], /tab-tile-hide/);
  assert.equal(hiddenFlags['#home-rooms-sec'], false);

  c.tabEdit = 'home';
  c.render();
  assert.match(html['#home-rooms-sec'], /data-act="tab-tile-hide" data-tab="home" data-val="home:rooms"/);
  // jeden blok w grupie: bez wyszarzonych ▲ ▼
  assert.doesNotMatch(html['#home-rooms-sec'], /tab-tile-(up|down)/);
  c.editTabTile('home', 'hide', 'home:rooms');
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.hide), ['home:rooms']);
  c.render();
  assert.equal(html['#home-rooms-sec'], '');
  assert.equal(hiddenFlags['#home-rooms-sec'], true);
  assert.match(html['#home-edit'], /data-act="tab-tile-show" data-tab="home" data-val="home:rooms"/);

  c.tabEdit = null;
  c.render();
  assert.equal(html['#home-rooms-sec'], '');
  assert.equal(hiddenFlags['#home-rooms-sec'], true);

  c.editTabTile('home', 'show', 'home:rooms');
  c.render();
  assert.match(html['#home-rooms-sec'], /data-room="salon"/);
  assert.equal(hiddenFlags['#home-rooms-sec'], false);
  assert.equal(c.uiPrefs().tab_tiles?.home, undefined);
});

test('#191: własna zakładka „Dostosuj”: nagłówek grupy przesuwany ▲ ▼, ukrywany i przywracany, kafelki z ◀ ▶ i „Przenieś do…”', () => {
  const c = cardWith(makeHass({entities:[{id:'sensor.a', name:'A', state:'1'}, {id:'sensor.b', name:'B', state:'2'}]}), {});
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderPageScene = () => {};
  c.setPrefs(q => { q.own.own1 = {name:'T', tiles:{add:['sensor.a', 'sensor.b']}}; });
  c.ownSepEdit('own1', 'add', '', 'Eins');
  c.ownSepEdit('own1', 'add', '', 'Zwei');
  c.ownSepEdit('own1', 'move-to', 'ent:sensor.b', 's2');
  c.tabEdit = 'own1';
  c.renderOwnTab('own1');
  const b = html['#own1-body'];
  assert.match(b, /data-act="own-sep-up" data-tab="own1" data-val="sep:s1"[^>]*disabled/);
  assert.match(b, /data-act="own-sep-down" data-tab="own1" data-val="sep:s1"/);
  assert.match(b, /data-act="tab-tile-hide" data-tab="own1" data-val="sep:s2"/);
  assert.match(b, /data-act="tab-tile-up" data-tab="own1" data-val="ent:sensor\.b"/);
  assert.match(b, /data-act="own-sep-moveto" data-tab="own1" data-val="ent:sensor\.a"/);
  c.editTabTile('own1', 'hide', 'sep:s2');
  c.renderOwnTab('own1');
  assert.match(html['#own1-body'], /data-act="tab-tile-show" data-tab="own1" data-val="sep:s2"/);
  c.editTabTile('own1', 'show', 'sep:s2');
  c.renderOwnTab('own1');
  assert.match(html['#own1-body'], /<h2>Zwei<\/h2>/);
});

test('#197: Ochrona „Dostosuj”: kamery z ◀ ▶ / ▲ ▼, zapis kolejności, ukrywanie i przywracanie', () => {
  const h = home();
  for (const [id, name] of [['camera.front','Front'], ['camera.garden','Garden'], ['camera.doorbell','Doorbell']])
    h.states[id] = {entity_id:id, state:'idle', attributes:{friendly_name:name, entity_picture:`/api/camera_proxy/${id}`}, last_changed:'2026-12-13T10:00:00Z', last_updated:'2026-12-13T10:00:00Z'};
  const c = cardWith(h, {security_page:{cameras:['camera.front','camera.garden','camera.doorbell']}});
  c.queue = () => {};
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.ui.page = 'security';
  const order = () => [...(html['#security-cams'] || '').matchAll(/data-act="camera" data-id="(camera\.[a-z]+)"|data-id="(camera\.[a-z]+)"/g)].map(m=>m[1] || m[2]).filter((x,i,a)=>a.indexOf(x) === i);
  c.renderSecurity();
  assert.deepEqual(order(), ['camera.front','camera.garden','camera.doorbell']);
  assert.doesNotMatch(html['#security-cams'], /tab-tile-up/);
  c.secEdit = true;
  c.renderSecurity();
  const cams = html['#security-cams'];
  assert.match(cams, /data-act="tab-tile-up" data-tab="security" data-val="cam:camera\.doorbell"[^>]*>◀/);
  assert.match(cams, /data-act="tab-tile-row-up" data-tab="security" data-val="cam:camera\.doorbell"/);
  assert.match(cams, /data-act="tab-tile-hide" data-tab="security" data-val="cam:camera\.garden"/);
  const keys = ['cam:camera.front','cam:camera.garden','cam:camera.doorbell'];
  c.editTabTile('security', 'up', 'cam:camera.doorbell', keys, 2);
  assert.deepEqual(plain(c.tabCustom('security').order), ['cam:camera.doorbell','cam:camera.garden','cam:camera.front']);
  c.renderSecurity();
  assert.deepEqual(order(), ['camera.doorbell','camera.garden','camera.front']);
  c.editTabTile('security', 'hide', 'cam:camera.garden');
  c.renderSecurity();
  assert.deepEqual(order(), ['camera.doorbell','camera.front']);
  assert.match(html['#security-body'], /data-act="tab-tile-show" data-tab="security" data-val="cam:camera\.garden"/);
  c.editTabTile('security', 'show', 'cam:camera.garden');
  c.renderSecurity();
  assert.deepEqual(order(), ['camera.doorbell','camera.garden','camera.front']);
  c.editTabTile('security', 'reset');
  c.renderSecurity();
  assert.deepEqual(order(), ['camera.front','camera.garden','camera.doorbell']);
});

test('#200: Dom: po ukryciu wszystkich kafelków „Teraz” sekcja z trybikiem zostaje, z podpowiedzią', () => {
  const {AuraDomu} = loadCard();
  const c = new AuraDomu();
  c.config = {rooms:[{id:'salon', name:'Salon', lights:['light.salon']}]};
  c._hass = home();
  c.applyLang();
  const flags = {};
  const node = sel => {
    const parent = {set hidden(v) { flags[`${sel}^`] = v; }, get hidden() { return flags[`${sel}^`]; }};
    return {
      dataset:{}, style:{setProperty(){}, removeProperty(){}}, parentElement:parent,
      setAttribute(){}, removeAttribute(){}, toggleAttribute(){},
      classList:{toggle(){}, remove(){}, add(){}},
      querySelector:()=>node(), querySelectorAll:()=>[], insertBefore(){},
      set hidden(v) { if (sel) flags[sel] = v; }, get hidden() { return flags[sel]; },
    };
  };
  const root = node();
  root.querySelector = sel => node(sel);
  c.root = c.shadowRoot = root;
  c.$ = sel => node(sel);
  c.queue = c.tick = c.renderRing = c.renderStage = c.revealTab = c.fitHome = c.fitArt = c.playSectionEnter = c.scrollToCard = () => {};
  const html = {};
  c.setHTML = (key, value) => { html[key] = value; };
  c.render();
  assert.equal(flags['.overview^'], false);
  const keys = c.homeCards().map(x=>x.key);
  c.setPrefs(q=>{ q.ui.tab_tiles = {home:{hide:keys}}; });
  c.render();
  assert.equal(c.overviewCount, 0);
  // sekcja „Teraz” (z trybikiem w nagłówku) zostaje widoczna i mówi, jak wrócić
  assert.equal(flags['.overview^'], false);
  assert.match(html['#home-edit'], /home-all-hidden[^>]*>Wszystkie kafelki są ukryte\. Stuknij trybik, aby je pokazać\.</);
  c.tabEdit = 'home';
  c.render();
  assert.match(html['#home-edit'], /data-act="tab-tile-show" data-tab="home"/);
  // bez niczego do pokazania ani przywrócenia sekcja dalej znika
  c.tabEdit = null;
  c.homeCards = () => [];
  c.setPrefs(q=>{ delete q.ui.tab_tiles; });
  c.overview = () => { c.homeHidden = []; c.overviewCount = 0; return ''; };
  c.render();
  assert.equal(flags['.overview^'], true);
  assert.equal(html['#home-edit'], '');
});

test('#166: Pokój „Dostosuj”: wirtualne urządzenia z ◀ ▶, ukrywaniem i przywracaniem', () => {
  const {AuraDomu, location} = loadCard(), c = new AuraDomu();
  location.pathname = '/aura-domu/dom';
  Object.defineProperty(c, 'isConnected', {value:true});
  c.config = {};
  c._hass = makeHass({language:'en', areas:[{id:'garden', name:'Garden'}], entities:[
    {id:'sensor.ph', name:'Acidity', area:'garden', state:'7.2'},
    {id:'sensor.chlorine', name:'Chlorine', area:'garden', state:'1.1'},
  ]});
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.queue = c.toast = () => {};
  c.applyLang();
  c.virtualStorageKey = c.virtualDashboardKey();
  const a = 'virtual:' + 'a'.repeat(32), b = 'virtual:' + 'b'.repeat(32);
  c.receiveVirtualDevices({v:1, devices:{
    [a]:{name:'Pool', room:'garden', icon:'water', status:'', rows:[{entity:'sensor.ph', label:'pH'}]},
    [b]:{name:'Tablets', room:'garden', icon:'clock', status:'', rows:[{entity:'sensor.chlorine', label:''}]},
  }});
  const render = () => { c.ui.area = 'garden'; c.renderRoom(c.getModel().rooms); return html['#room-body']; };
  const order = () => [...render().matchAll(/<b>(?:[^<]*)<\/b>|label">.*?<\/svg>(Pool|Tablets)/g)].map(m=>m[1]).filter(Boolean);
  assert.deepEqual(order(), ['Pool','Tablets']);
  c.editMode = true;
  const body = render();
  assert.match(body, new RegExp(`data-act="tab-tile-down" data-tab="room:garden" data-val="${a}"[^>]*>▶`));
  assert.match(body, new RegExp(`data-act="tab-tile-hide" data-tab="room:garden" data-val="${b}"`));
  c.editTabTile('room:garden', 'down', a, [a, b], 1);
  c.editMode = false;
  assert.deepEqual(order(), ['Tablets','Pool']);
  c.editTabTile('room:garden', 'hide', b);
  assert.deepEqual(order(), ['Pool']);
  c.editMode = true;
  assert.match(render(), new RegExp(`data-act="tab-tile-show" data-tab="room:garden" data-val="${b}"`));
  c.editTabTile('room:garden', 'show', b);
  c.editMode = false;
  assert.deepEqual(order(), ['Tablets','Pool']);
});

test('#211: Dom „Dostosuj”: karta „Kalendarz: miesiąc” na pełną szerokość, pokazywanie, ukrywanie i przesuwanie', () => {
  const c = card();
  c.loadCalendarMonth = async () => {};
  const m = c.getModel();
  c.tabEdit = 'home';
  // domyślnie ukryta, do przywrócenia z listy ukrytych kafelków
  c.overview(m.rows, m.rooms);
  assert.ok(c.homeHidden.some(x => x.key === 'calendar_month'));
  c.editTabTile('home', 'show', 'calendar_month');
  const html = c.overview(m.rows, m.rooms);
  assert.match(html, /tile-edit-item wide[^>]*>[\s\S]*?cal-month-card/);
  assert.match(html, /data-act="tab-tile-hide" data-tab="home" data-val="calendar_month"/);
  assert.match(html, /data-act="tab-tile-up" data-tab="home" data-val="calendar_month"/);
  const keys = [...html.matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  const i = keys.indexOf('calendar_month');
  c.editTabTile('home', 'up', 'calendar_month', keys);
  const moved = [...c.overview(m.rows, m.rooms).matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  assert.equal(moved.indexOf('calendar_month'), i - 1);
  // pełna szerokość nie liczy się do liczby kolumn
  assert.equal(c.overviewNarrow, c.overviewCount - 1);
  c.editTabTile('home', 'hide', 'calendar_month');
  assert.doesNotMatch(c.overview(m.rows, m.rooms), /cal-month-card/);
});

test('#110: Paczki „Dostosuj”: kafelek paczek na własnej zakładce (przesuwanie, ukrywanie) i karta „Paczki” na Domu (pokaż, przesuń, ukryj)', () => {
  const parcels = [{carrier:'PostNL', barcode:'3SA1', status:'in_transit', url:'https://track.example/3SA1'}, {carrier:'DHL', barcode:'JV1', status:'out_for_delivery'}];
  const h = makeHass({
    entities:[
      {id:'sensor.parcel_aggregator_incoming', state:'2', attrs:{parcels}, platform:'parcel_aggregator', tkey:'incoming'},
      {id:'sensor.parcel_aggregator_delivered', state:'1', attrs:{parcels:[{carrier:'UPS', barcode:'1Z', status:'delivered'}]}, platform:'parcel_aggregator', tkey:'delivered'},
      {id:'switch.ogrod_1', name:'Fontanna', state:'off'},
      {id:'light.salon', name:'Lampa salon', state:'on'},
    ],
  });
  const c = cardWith(h, {});
  c.queue = () => {};
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderPageScene = () => {};
  c.setPrefs(q => { q.own.own1 = {name:'Paczki', icon:'parcel', hero:'none', tiles:{add:['switch.ogrod_1', 'sensor.parcel_aggregator_incoming', 'sensor.parcel_aggregator_delivered']}}; });

  // własna zakładka: kafelek paczek ma własną grupę „Paczki”, na całą szerokość, z narzędziami „Dostosuj”
  c.tabEdit = 'own1';
  c.renderOwnTab('own1');
  let out = html['#own1-body'];
  assert.match(out, /<div class="cards own-editing">[\s\S]*?parcel-tile/);
  // na całą szerokość: ▲ ▼ przesuwają kafelek (jak termostaty), bez osobnych strzałek wiersza
  for (const act of ['tab-tile-up', 'tab-tile-down', 'tab-tile-hide']) {
    assert.match(out, new RegExp(`data-act="${act}" data-tab="own1" data-val="ent:sensor\\.parcel_aggregator_incoming"`));
  }
  const keys1 = ['ent:sensor.parcel_aggregator_incoming', 'ent:sensor.parcel_aggregator_delivered'];
  c.editTabTile('own1', 'down', 'ent:sensor.parcel_aggregator_incoming', keys1);
  c.renderOwnTab('own1');
  out = html['#own1-body'];
  assert.ok(out.indexOf('data-entity="sensor.parcel_aggregator_delivered"') < out.indexOf('data-entity="sensor.parcel_aggregator_incoming"'), 'moved with ▶');
  c.editTabTile('own1', 'hide', 'ent:sensor.parcel_aggregator_incoming');
  c.renderOwnTab('own1');
  assert.doesNotMatch(html['#own1-body'], /data-entity="sensor\.parcel_aggregator_incoming"/);
  assert.match(html['#own1-body'], /data-entity="sensor\.parcel_aggregator_delivered"/);

  // Dom: karta „Paczki” domyślnie wyłączona, do przywrócenia z ukrytych, potem przesuwana i ukrywana
  c.tabEdit = 'home';
  const m = c.getModel();
  c.overview(m.rows, m.rooms);
  assert.ok(c.homeHidden.some(x => x.key === 'parcels'));
  c.editTabTile('home', 'show', 'parcels');
  let home = c.overview(m.rows, m.rooms);
  assert.match(home, /data-card="parcels"/);
  assert.match(home, /data-act="tab-tile-hide" data-tab="home" data-val="parcels"/);
  const keys = [...home.matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  const i = keys.indexOf('parcels');
  assert.ok(i > 0);
  c.editTabTile('home', 'up', 'parcels', keys);
  const moved = [...c.overview(m.rows, m.rooms).matchAll(/data-act="tab-tile-up"[^>]*data-val="([^"]+)"/g)].map(x => x[1]);
  assert.equal(moved.indexOf('parcels'), i - 1);
  c.editTabTile('home', 'hide', 'parcels');
  assert.doesNotMatch(c.overview(m.rows, m.rooms), /data-card="parcels"/);
});
