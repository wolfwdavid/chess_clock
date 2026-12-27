// node test.mjs — runs the page script against a stub DOM and a fake clock
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('./index.html', import.meta.url), 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const els = {};
const document = { getElementById: id => (els[id] ??= {}) };
let clock = 0;
const performance = { now: () => clock };

const api = new Function('document', 'performance', 'setInterval', 'addEventListener',
  src + ';return {fmt, press, sync, state: () => ({t, active, over})}')(document, performance, () => {}, () => {});

assert.equal(api.fmt(300000), '5:00');
assert.equal(api.fmt(5400000), '1:30:00');
assert.equal(api.fmt(19900), '19.9');
assert.equal(api.fmt(0), '0.0');

assert.deepEqual(api.state().t, [300000, 300000]); // default 5+3
api.press(0);                                      // top player starts bottom's clock
assert.equal(api.state().active, 1);
clock = 10000; api.press(1);                       // bottom moves after 10s, gets +3s
assert.deepEqual(api.state(), { t: [300000, 293000], active: 0, over: false });
api.press(1);                                      // pressing out of turn does nothing
assert.equal(api.state().active, 0);
clock = 500000; api.sync();                        // top runs out
assert.deepEqual(api.state(), { t: [0, 293000], active: 0, over: true });
api.press(0);                                      // press after flag only re-renders
assert.equal(els.p0.className, 'side flag');
assert.equal(api.state().t[0], 0);                 // no increment after flag

els.min.value = '1.5'; els.min.onchange();         // 90s custom game
api.press(0);
assert.equal(els.p1.className, 'side on');         // green above 1 minute
clock += 30000; api.press(0);
assert.equal(els.p1.className, 'side on orange');  // 60s left
clock += 40000; api.press(0);
assert.equal(els.p1.className, 'side on red');     // 20s left
assert.equal(els.p0.className, 'side');            // waiting side stays neutral
console.log('ok');
