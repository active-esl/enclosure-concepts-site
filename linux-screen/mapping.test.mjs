import assert from 'node:assert/strict';
import { fitRect, uvToGuest } from './mapping.mjs';
const rect = fitRect(960, 600, 1024, 768);
assert.deepEqual(rect, { x: 80, y: 0, w: 800, h: 600 });
assert.deepEqual(uvToGuest(.5, .5, rect, 960, 600), { x: .5, y: .5 });
assert.deepEqual(uvToGuest(80/960, 0, rect, 960, 600), { x: 0, y: 0 });
assert.deepEqual(uvToGuest(880/960, 1, rect, 960, 600), { x: 1, y: 1 });
for (const [u,v] of [[0,.5],[1,.5],[.5,-.1],[.5,1.1],[NaN,.5]])
  assert.equal(uvToGuest(u,v,rect,960,600), null);
assert.deepEqual(fitRect(600, 960, 1024, 768), { x: 0, y: 255, w: 600, h: 450 });
const physical = fitRect(960, 657, 1024, 768);
assert.equal(physical.w / physical.h, 4 / 3);
assert.deepEqual(uvToGuest(.5, .5, physical, 960, 657), { x: .5, y: .5 });
console.log('PASS: aspect preservation, UV corners, centre, padding, invalid input, portrait');
