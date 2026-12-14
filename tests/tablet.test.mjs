// Dom na tablecie: dopasowanie górnej części do wysokości ekranu, skala, karty „Teraz” (prośba z #2)
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function card(config = {}, stored = {}) {
  const k = loadCard();
  for (const [key, v] of Object.entries(stored)) k.storage.set(`aura-domu:${key}`, v);
  const c = new k.AuraDomu();
  c.config = config; c._hass = makeHass({}); c.queue = () => {}; c.toast = () => {}; c.render = () => {};
  return {...k, c};
}
const shown = c => c.homeCards().filter(x=>x.on).map(x=>x.key).join();

test('górna część i skala: ekran ma pierwszeństwo przed YAML, złe wartości są pomijane', () => {
  assert.equal(card().c.headerMode(), 'auto');
  assert.equal(card({home_header:'compact'}).c.headerMode(), 'compact');
  assert.equal(card({home_header:'compact'},{header:'hidden'}).c.headerMode(), 'hidden');
  assert.equal(card({home_header:'xyz'},{header:'zle'}).c.headerMode(), 'auto');
  assert.equal(card().c.screenScale(), 1);
  assert.equal(card({scale:90}).c.screenScale(), .9);
  assert.equal(card({scale:90},{scale:'120'}).c.screenScale(), 1.2);
  for (const bad of ['', '0', '-100', '1000', '95', 'abc', 'null']) assert.equal(card({},{scale:bad}).c.screenScale(), 1, bad);
  for (const bad of [0, null, true, [], {}, 'x']) assert.equal(card({scale:bad}).c.screenScale(), 1, String(bad));
});

test('karty „Teraz”: domyślnie jak w `overview`, pozostałe można włączyć', () => {
  assert.equal(shown(card().c), 'lights,climate,energy,security,covers,shopping');
  const {c} = card({overview:['security','lights','nieznana','security']});
  assert.equal(shown(c), 'security,lights');
  assert.equal(c.homeCards().length, 10);
  c.editCards('card-toggle','energy');
  assert.equal(shown(c), 'security,lights,energy');
});

test('kolejność i ukrywanie kart zapisują się na tym ekranie, skrajne przesunięcia nic nie robią', () => {
  const {c, storage} = card();
  c.editCards('card-up','lights');
  c.editCards('card-down','bins');
  c.editCards('card-up','nieznana');
  assert.equal(storage.has('aura-domu:cards'), false);
  c.editCards('card-down','lights');
  c.editCards('card-toggle','covers');
  assert.equal(shown(c), 'climate,lights,energy,security,shopping');
  assert.equal(JSON.parse(storage.get('aura-domu:cards')).on.covers, false);
});

test('uszkodzony zapis kart nie psuje Domu', () => {
  for (const bad of ['{zepsute', 'null', '5', '"x"', '[]', '{"order":"x","on":5}', '{"order":["__proto__","constructor",null,7],"on":{"lights":"tak","__proto__":false}}']) {
    assert.equal(shown(card({},{cards:bad}).c), 'lights,climate,energy,security,covers,shopping', bad);
  }
});

test('reset ekranu przywraca też górną część, skalę i karty', () => {
  const {c, storage} = card({},{header:'hidden', scale:'80', cards:'{"order":[],"on":{"lights":false}}'});
  c.resetScreen();
  for (const key of ['header','scale','cards']) assert.equal(storage.has(`aura-domu:${key}`), false, key);
  assert.equal(c.headerMode(), 'auto');
  assert.equal(c.screenScale(), 1);
  clearTimeout(c.idleTimer);
});

/* ---------- pomiar wysokości ---------- */
// uproszczony układ: wszystko poza górną częścią ma stałą wysokość `rest`; legacy = wymiary bez skali (starszy WebView)
function layout({w = 1244, h = 746, rest = 420, rows = 1, rowH = 220, stored = {}, legacy = false, bar = 0, content = [0, 0, 0]}) {
  const x = card({}, stored), {c} = x;
  x.run(`innerWidth = ${w}; innerHeight = ${h}; getComputedStyle = e => ({height: e.localHeight + 'px'})`);
  const attrs = new Set(), style = new Map(), z = c.screenScale(), k = legacy ? 1 : z;
  // content: najmniejsza wysokość treści w układzie zwykłym, ciaśniejszym i najmniejszym
  const stageH = () => Math.max(style.has('--stage-h') ? parseFloat(style.get('--stage-h')) : 379, content[attrs.has('data-mini') ? 2 : attrs.has('data-short') ? 1 : 0]);
  const rect = (top, height) => ({top:top * k, bottom:(top + height) * k, height:height * k});
  const stage = {get localHeight() { return stageH(); }, getBoundingClientRect:()=>rect(80, stageH())};
  const tiles = Array.from({length:rows}, (_, i) => ({getBoundingClientRect:()=>rect(stageH() + rest - rowH + i * rowH, rowH)}));
  Object.defineProperty(c, 'isConnected', {value:true});
  c.zoomNow = z; c.signatures = {}; c.ui = {page:'home', area:''}; c.headerOffset = () => bar;
  c.root = {hasAttribute:a=>attrs.has(a), toggleAttribute:(a, on)=>{ if (on) attrs.add(a); else attrs.delete(a); },
    style:{setProperty:(p, v)=>style.set(p, v), removeProperty:p=>style.delete(p)}, getBoundingClientRect:()=>({top:0})};
  c.$ = sel => sel === '.stage' ? stage : sel === '.overview' ? {children:tiles} : {hidden:false};
  return {c, attrs, stageH, total:()=>(stageH() + rest + (rows - 1) * rowH) * z + bar};
}

test('niski, szeroki ekran: karty mieszczą się, a kolejne pomiary nie zmieniają wysokości', () => {
  for (const o of [{}, {h:720}, {bar:56}, {stored:{scale:'90'}}, {stored:{scale:'110'}}, {stored:{scale:'110'}, legacy:true}, {stored:{scale:'80'}, legacy:true, h:600}]) {
    const l = layout(o);
    l.c.fitHome(true);
    const first = l.stageH();
    assert.ok(l.total() <= (o.h || 746), `${JSON.stringify(o)}: ${l.total()}`);
    for (let i = 0; i < 4; i++) { l.c.fitHome(true); assert.equal(l.stageH(), first, JSON.stringify(o)); }
  }
});

test('duży ekran, telefon, pion i tryb „Duża” zostają bez zmian', () => {
  for (const o of [{w:1920, h:1080}, {w:375, h:812}, {w:800, h:1280}, {stored:{header:'full'}}]) {
    const l = layout(o);
    l.c.fitHome(true);
    assert.equal(l.stageH(), 379, JSON.stringify(o));
    assert.equal(l.attrs.has('data-fit'), false);
  }
});

test('gdy wszystkie rzędy się nie zmieszczą, mieści się pierwszy; górna część nie schodzi poniżej minimum', () => {
  const two = layout({rows:2, h:700});
  two.c.fitHome(true);
  assert.equal(two.stageH(), 700 - 8 - 420);
  const tiny = layout({h:480, w:960});
  tiny.c.fitHome(true);
  assert.equal(tiny.stageH(), 164);
  for (const header of ['compact','hidden']) {
    const l = layout({stored:{header}, w:1920, h:1080});
    l.c.fitHome(true);
    assert.equal(l.stageH(), 164);
    assert.ok(l.attrs.has('data-mini'));
  }
});

test('przy przyklejonym menu nie mierzymy (menu ma wtedy inną wysokość)', () => {
  const l = layout({});
  l.attrs.add('data-stuck');
  l.c.fitHome(true);
  assert.equal(l.stageH(), 379);
});

test('ukryta górna część jest widoczna przy zdarzeniu i alarmie (reguła CSS)', () => {
  const {run} = card();
  assert.match(run('AURA_CSS'), /\[data-header=hidden\] \.stage:not\(\[data-awake=true\]\):not\(\[data-mood=alert\]\)\{display:none\}/);
});

test('treść wyższa niż miejsce: ciaśniejszy układ zamiast kart poza ekranem, bez skakania', () => {
  for (const [room, content, attr] of [[361, [376, 320, 190], 'data-short'], [385, [389, 320, 190], 'data-short'], [361, [376, 370, 190], 'data-mini'], [300, [376, 310, 190], 'data-mini']]) {
    const l = layout({h:room + 8 + 420, content});
    l.c.fitHome(true);
    const first = l.stageH();
    assert.ok(l.attrs.has(attr), `${room} ${attr}`);
    assert.ok(l.total() <= room + 8 + 420, `${room}: ${l.total()}`);
    for (let i = 0; i < 4; i++) { l.c.fitHome(true); assert.equal(l.stageH(), first); }
  }
  const roomy = layout({h:1000, content:[389, 320, 190]});
  roomy.c.fitHome(true);
  assert.equal(roomy.attrs.has('data-fit'), false);
});
