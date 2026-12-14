// #79: own tabs. In Settings → Tabs in the menu the user can add up to 5 empty tabs with their own name and icon
// and fill them with the existing Customise mode (tiles from any entity). None by default: nothing changes for anyone else.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const hass = () => makeHass({entities:[
  {id:'light.garden', name:'Garden light', state:'on', attrs:{brightness:128, supported_color_modes:['brightness']}},
  {id:'switch.pump', name:'Pond pump', state:'off'},
  {id:'cover.shed', name:'Shed door', state:'closed', attrs:{current_position:0, supported_features:15}},
  {id:'sensor.soil', name:'Soil moisture', state:'41', attrs:{unit_of_measurement:'%'}},
  {id:'script.water_now', name:'Water now', state:'off'},
  {id:'scene.evening', name:'Evening', state:'2026-12-01T10:00:00Z'},
  {id:'climate.greenhouse', name:'Greenhouse', state:'heat', attrs:{current_temperature:18, temperature:20, hvac_modes:['off','heat']}},
  {id:'valve.zone1', name:'Zone 1', state:'closed'},
]});
function card() {
  const c = cardWith(hass(), {});
  c.queue = () => {}; c.render = () => {}; c.toast = () => {};
  return c;
}
function body(c, key) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderOwnTab(key);
  return html[`#${key}-body`];
}
const addTab = (c, key, tab, tiles = []) => c.setPrefs(q => { q.own[key] = {...tab, ...(tiles.length ? {tiles:{add:tiles}} : {})}; });

test('default: no own tab, tab order and Settings list stay as before', () => {
  const c = card();
  assert.equal(c.tabOrder().length, 14);
  assert.ok(!c.tabOrder().some(k => k.startsWith('own')));
  for (const k of ['own1', 'own2', 'own3', 'own4', 'own5']) assert.equal(c.tabVisible(k), false);
  assert.deepEqual(plain(c.ownTabs()), {});
});

test('prefs are cleaned: bad slot and values dropped, unsafe pictures refused, unknown icon kept but drawn as default', () => {
  const c = card();
  c.setPrefs(q => { q.own = {own1:{name:'Garden', icon:'tree'}, own2:{name:'x'.repeat(30), icon:'nope', hero:'https://evil.example/x.png'}, ownx:{name:'Bad'}, own3:'text', own4:{icon:'mdi:pool', hero:'/local/garden.jpg'}, own5:{icon:'/local/../secret.png'}}; });
  assert.deepEqual(plain(c.ownTabs()), {own1:{name:'Garden', icon:'tree'}, own2:{icon:'nope'}, own4:{icon:'mdi:pool', hero:'/local/garden.jpg'}, own5:{icon:'spark'}});
  assert.equal(c.tabLabel('own1'), 'Garden');
  assert.equal(c.tabLabel('own2'), 'Własna zakładka');
  assert.equal(loadCard().run(`ownIcon('nope') === icon('spark')`), true);
});

test('creating a tab in the dialog: saved in the HA account, shown in the menu and in the tab order, opens in Customise mode', () => {
  const c = card(), went = [];
  c.navigate = p => went.push(p);
  const dlg = {open:false, showModal() { this.open = true; }, close() { this.open = false; }};
  const input = {value:'  Garden  '};
  c.setHTML = () => {};
  c.$ = sel => sel === '.aura-dialog' ? dlg : sel === '.own-tab-name' ? input : null;
  c.click({target:{closest:() => ({dataset:{act:'own-tab-new'}, setAttribute() {}})}});
  assert.equal(c.editing.type, 'owntab');
  assert.equal(c.editing.key, 'own1');
  c.editorAction('ed-owntab-icon', 'tree');
  c.editorAction('ed-owntab-save');
  assert.deepEqual(plain(c.ownTabs()), {own1:{name:'Garden', icon:'tree', hero:'rooms'}});
  assert.equal(c.tabVisible('own1'), true);
  assert.equal(c.tabOrder().at(-1), 'own1');
  assert.equal(c.tabEdit, 'own1');
  assert.deepEqual(went, ['own1']);
  assert.equal(dlg.open, false);
});

test('a slot hidden on this screen before deleting is visible again when a new tab takes it', () => {
  const {AuraDomu, storage} = loadCard(), c = new AuraDomu();
  c.config = {}; c._hass = hass(); c.applyLang();
  c.queue = () => {}; c.render = () => {}; c.toast = () => {}; c.navigate = () => {}; c.setHTML = () => {};
  const dlg = {close() {}};
  c.$ = sel => sel === '.aura-dialog' ? dlg : sel === '.own-tab-name' ? {value:'Kids'} : null;
  storage.set('aura-domu:tabs', JSON.stringify({own1:true, media:true}));
  c.editing = {type:'owntab', key:'own1', icon:'spark'};
  c.editorAction('ed-owntab-save');
  assert.equal(c.tabVisible('own1'), true);
  assert.deepEqual(JSON.parse(storage.get('aura-domu:tabs')), {media:true});
});

test('tiles are grouped by type and use the tiles Aura already has', () => {
  const c = card();
  addTab(c, 'own1', {name:'Garden', icon:'tree'}, ['sensor.soil', 'light.garden', 'switch.pump', 'cover.shed', 'script.water_now', 'scene.evening', 'climate.greenhouse', 'valve.zone1', 'sensor.missing']);
  const b = body(c, 'own1');
  const heads = [...b.matchAll(/<h2>.*?<\/svg>([^<]+)<\/h2>/g)].map(m => m[1]);
  assert.deepEqual(heads, ['Światła', 'Przełączniki', 'Rolety i bramy', 'Ogrzewanie', 'Sceny i skrypty', 'Czujniki', 'Inne']);
  assert.match(b, /class="dim"[^>]*data-id="light\.garden"/, 'light with dimmer');
  assert.match(b, /data-act="toggle" data-id="switch\.pump"/, 'switch toggles');
  assert.match(b, /data-act="cover" data-cmd="open"[^>]*data-id="cover\.shed"|data-act="cover"[^>]*data-id="cover\.shed"/, 'cover buttons');
  assert.match(b, /data-act="scene" data-id="script\.water_now"/, 'script runs with one tap');
  assert.match(b, /data-act="scene" data-id="scene\.evening"/, 'scene runs with one tap');
  assert.match(b, /data-entity="climate\.greenhouse"|climate\.greenhouse/, 'thermostat card');
  assert.match(b, /Zone 1/, 'valve shown with its state');
  assert.match(b, /Brak encji w HA/, 'missing entity shows a hint');
});

test('empty tab: hint and Add tile button, no reset button in Customise mode', () => {
  const c = card();
  addTab(c, 'own2', {icon:'spark'});
  const empty = body(c, 'own2');
  assert.match(empty, /Ta zakładka jest jeszcze pusta/);
  assert.match(empty, /data-act="tab-add" data-val="own2"/);
  addTab(c, 'own2', {icon:'spark'}, ['switch.pump']);
  c.tabEdit = 'own2';
  const edit = body(c, 'own2');
  assert.match(edit, /tile-edit-bar/);
  assert.match(edit, /data-act="tab-tile-hide" data-tab="own2" data-val="ent:switch\.pump"/);
  assert.doesNotMatch(edit, /data-act="tab-reset"/);
});

test('order inside a group follows the arrows, other groups keep their place', () => {
  const c = card();
  addTab(c, 'own1', {icon:'spark'}, ['switch.pump', 'script.water_now']);
  c.editTabTile('own1', 'add', 'scene.evening');
  let b = body(c, 'own1');
  assert.ok(b.indexOf('script.water_now') < b.indexOf('scene.evening'));
  c.editTabTile('own1', 'down', 'ent:script.water_now', ['ent:script.water_now', 'ent:scene.evening']);
  b = body(c, 'own1');
  assert.ok(b.indexOf('scene.evening') < b.indexOf('script.water_now'));
  assert.ok(b.indexOf('switch.pump') < b.indexOf('scene.evening'));
});

test('deleting needs a second tap and removes name, icon and tiles', () => {
  const c = card(), went = [];
  c.navigate = p => went.push(p); c.setHTML = () => {};
  const dlg = {close() {}};
  c.$ = sel => sel === '.aura-dialog' ? dlg : null;
  addTab(c, 'own1', {name:'Garden', icon:'tree'}, ['switch.pump']);
  addTab(c, 'own2', {name:'Kids', icon:'person'});
  c.ui.page = 'own1';
  c.editing = {type:'owntab', key:'own1', icon:'tree', name:'Garden'};
  c.editorAction('ed-owntab-del');
  assert.ok(c.ownTabs().own1, 'first tap only arms');
  c.editorAction('ed-owntab-del');
  assert.deepEqual(plain(c.ownTabs()), {own2:{name:'Kids', icon:'person'}});
  assert.deepEqual(went, ['settings']);
});

test('Settings: own tabs are listed with their icon, edit button, and the Add tab button stops at 5', () => {
  const c = card();
  const html = () => { const out = {}; c.setHTML = (s, v) => { out[s] = v; }; c.$ = () => null; c.renderSettings([], c.getModel().rows); return Object.values(out).join(''); };
  let s = html();
  assert.match(s, /data-act="own-tab-new"[^>]*>/);
  assert.doesNotMatch(s, /data-act="own-tab-new"[^>]*disabled/);
  assert.doesNotMatch(s, /data-act="own-tab-edit"/);
  addTab(c, 'own1', {name:'Garden', icon:'tree'});
  s = html();
  assert.match(s, /<b>Garden<\/b>/);
  assert.match(s, /data-act="own-tab-edit" data-val="own1"/);
  for (const k of ['own2', 'own3', 'own4', 'own5']) addTab(c, k, {icon:'spark'});
  assert.match(html(), /data-act="own-tab-new"[^>]*disabled/);
});

test('more icons: any mdi icon by name or an own picture from /local, drawn by Home Assistant', () => {
  const c = card();
  c.navigate = () => {};
  const inputs = {'.own-icon-img':{value:'/local/icons/garden.png'}, '.own-hero-img':{value:'/local/garden.jpg'}};
  let dialog = '';
  c.setHTML = (sel, v) => { if (sel === '.aura-dialog') dialog = v; };
  c.$ = sel => sel === '.aura-dialog' ? {close() {}} : inputs[sel] || null;
  c.openEditor = what => { c.editing = what; c.renderEditor(); };
  c.click({target:{closest:() => ({dataset:{act:'own-tab-new'}, setAttribute() {}})}});
  assert.match(dialog, /data-val="mdi:pool"[^>]*><ha-icon icon="mdi:pool">/, 'HA icons offered');
  assert.match(dialog, /own-icon-search/);
  assert.doesNotMatch(dialog, /data-act="ed-owntab-icon" data-val="tree"/, 'short dialog: Aura icons only after "Choose icon"');
  assert.match(dialog, /data-name="pool"[^>]*hidden>/, 'HA icons only shown as search results');
  c.editorAction('ed-owntab-pick');
  assert.match(dialog, /data-act="ed-owntab-icon" data-val="tree"/);
  c.editorAction('ed-owntab-icon', 'tree');
  assert.doesNotMatch(dialog, /data-val="tree"/, 'choosing an icon closes the list');
  c.editorAction('ed-owntab-icon', 'mdi:flower-tulip');
  assert.equal(c.editing.icon, 'mdi:flower-tulip');
  c.editorAction('ed-owntab-icon', 'mdi:<script>');
  assert.equal(c.editing.icon, 'mdi:flower-tulip', 'bad names ignored');
  c.editorAction('ed-owntab-img');
  assert.equal(c.editing.icon, '/local/icons/garden.png');
  c.editorAction('ed-owntab-heroimg');
  c.editorAction('ed-owntab-save');
  assert.deepEqual(plain(c.ownTabs().own1), {icon:'/local/icons/garden.png', hero:'/local/garden.jpg'});
  inputs['.own-icon-img'].value = 'https://tracker.example/x.png';
  c.editing = {type:'owntab', key:'own1', icon:'spark'};
  c.editorAction('ed-owntab-img');
  assert.equal(c.editing.icon, 'spark', 'only pictures from the HA www folder');
});

test('picture on top: Aura picture by default for new tabs, none or own picture', () => {
  const c = card();
  const hero = key => { const out = {}; c.setHTML = (sel, v) => { out[sel] = v; }; c.$ = () => null; c.renderOwnTab(key); return out[`#${key}-hero`]; };
  addTab(c, 'own1', {icon:'spark', hero:'rooms'}, ['switch.pump']);
  assert.match(hero('own1'), /data-scene="rooms"/);
  addTab(c, 'own1', {icon:'spark', hero:'none'});
  assert.equal(hero('own1'), '');
  addTab(c, 'own1', {icon:'spark', hero:'/local/garden.jpg'});
  assert.match(hero('own1'), /<img class="wx-scene illustration scene-img own-hero-pic" src="\/local\/garden.jpg"/);
});

/* ---------- own tabs must never get lost: new Aura version, other device, cleared cache, older card ---------- */
function syncedPair() {
  let remote = null;
  const mk = () => {
    const {AuraDomu} = loadCard(), c = new AuraDomu();
    const h = hass();
    h.callWS = async m => m.type === 'frontend/get_user_data' ? {value:remote ? JSON.parse(JSON.stringify(remote)) : null} : m.type === 'frontend/set_user_data' ? (remote = JSON.parse(JSON.stringify(m.value)), {}) : {};
    c.config = {}; c._hass = h; c.applyLang();
    c.queue = () => {}; c.render = () => {}; c.toast = () => {};
    return c;
  };
  return {mk, get remote() { return remote; }, set remote(v) { remote = v; }};
}

test('saved in the HA account: a new device (or a cleared browser cache) gets name, icon, picture and tiles back', async () => {
  const pair = syncedPair(), a = pair.mk();
  addTab(a, 'own1', {name:'Garden', icon:'mdi:pool', hero:'covers'}, ['switch.pump', 'light.garden']);
  await a.savePrefs();
  assert.equal(typeof pair.remote.own, 'object', 'own tabs are a section of their own in the HA user data');
  assert.equal(pair.remote.ui?.own_tabs, undefined);
  const b = pair.mk();
  b.gotPrefs('user', pair.remote);
  assert.deepEqual(plain(b.ownTabs()), {own1:{name:'Garden', icon:'mdi:pool', hero:'covers', tiles:{add:['switch.pump', 'light.garden']}}});
  assert.equal(b.tabVisible('own1'), true);
});

test('a newer Aura version: unknown fields and more tabs are kept, editing one tab does not touch the rest', async () => {
  const pair = syncedPair(), a = pair.mk();
  pair.remote = {v:7, own:{own1:{name:'Garden', icon:'tree', hero:'rooms', layout:'wide', tiles:{add:['switch.pump']}}, own12:{name:'Future', icon:'star'}}, future_section:{x:1}};
  a.gotPrefs('user', pair.remote);
  a.editTabTile('own1', 'add', 'light.garden');
  await a.savePrefs();
  assert.equal(pair.remote.v, 7);
  assert.deepEqual(pair.remote.future_section, {x:1});
  assert.equal(pair.remote.own.own1.layout, 'wide');
  assert.deepEqual(pair.remote.own.own1.tiles.add, ['switch.pump', 'light.garden']);
  assert.deepEqual(pair.remote.own.own12, {name:'Future', icon:'star'});
});

test('an older Aura (without own tabs) keeps unknown top-level sections, so it cannot wipe own tabs', () => {
  const {run} = loadCard();
  // the cleaning every Aura version runs on load and save: known sections are cleaned, any other section is copied as it is
  const kept = JSON.parse(run(`JSON.stringify(normPrefs({v:1, ui:{theme:'dark'}, own:{own1:{name:'Garden', icon:'tree'}}}))`));
  assert.deepEqual(kept.own, {own1:{name:'Garden', icon:'tree'}});
  assert.match(run('String(normPrefs)'), /const out = isObj\(value\) \? \{\.\.\.value\} : \{\}/, 'unknown sections are spread into the result');
});

test('own tabs from the bundle45 test build (ui.own_tabs) are moved over, and deleting one does not bring it back', async () => {
  const pair = syncedPair(), a = pair.mk();
  pair.remote = {v:1, ui:{own_tabs:{own1:{name:'Garden', icon:'tree'}, own2:{name:'Kids', icon:'person'}}, tab_tiles:{own1:{add:['switch.pump']}, home:{hide:['energy']}}}};
  a.gotPrefs('user', pair.remote);
  assert.deepEqual(plain(a.ownTabs()), {own1:{name:'Garden', icon:'tree', tiles:{add:['switch.pump']}}, own2:{name:'Kids', icon:'person'}});
  a.navigate = () => {}; a.setHTML = () => {};
  a.$ = sel => sel === '.aura-dialog' ? {close() {}} : null;
  a.editing = {type:'owntab', key:'own2', icon:'person'};
  a.editorAction('ed-owntab-del'); a.editorAction('ed-owntab-del');
  await a.savePrefs();
  assert.equal(pair.remote.ui.own_tabs, undefined);
  assert.deepEqual(pair.remote.ui.tab_tiles, {home:{hide:['energy']}});
  assert.deepEqual(Object.keys(pair.remote.own), ['own1']);
  const b = pair.mk();
  b.gotPrefs('user', pair.remote);
  assert.deepEqual(Object.keys(plain(b.ownTabs())), ['own1']);
});
