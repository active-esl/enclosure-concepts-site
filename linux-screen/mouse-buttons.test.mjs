import test from 'node:test';
import assert from 'node:assert/strict';
import {createMouseButtons} from './mouse-buttons.mjs';
test('button chording releases every mouse button without releasing keyboard modifiers',()=>{
  const events=[];
  const m=createMouseButtons(()=>({evdev:{tabletButton:(...e)=>events.push(e)}}),[272,274,273]);
  for(const mask of [1,3,2,0])m.sync(mask);
  m.release();assert.deepEqual(events,[[272,true],[273,true],[272,false],[273,false]]);
  m.sync(5);m.release();assert.deepEqual(events.slice(-4),[[272,true],[274,true],[272,false],[274,false]]);
});
