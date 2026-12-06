import test from 'node:test';
import assert from 'node:assert/strict';
import {attachFullscreen} from './fullscreen.mjs';
test('normal capture release preserves modifiers; unexpected loss releases all input',()=>{
  const handlers=new Map(),events=[];
  const flat={width:1024,height:768,focus(){},getBoundingClientRect:()=>({left:0,top:0,width:1024,height:768}),
    addEventListener:(type,fn)=>handlers.set(type,fn),setPointerCapture(){},hasPointerCapture:()=>true,
    releasePointerCapture(id){handlers.get('lostpointercapture')({pointerId:id});}};
  const old=globalThis.document;
  globalThis.document={fullscreenElement:flat,addEventListener(){}};
  try{
    attachFullscreen({flat,button:{},details:{},getVm:()=>({evdev:{releaseAll:()=>events.push('release'),moveTo(){},tabletButton(){},key:(code,down)=>events.push([code,down])}}),keyCodes:{ShiftLeft:42},buttons:[272],onError:assert.fail});
    handlers.get('keydown')({code:'ShiftLeft',preventDefault(){}});
    const e={pointerId:1,button:0,clientX:512,clientY:384,preventDefault(){}};
    for(let i=0;i<2;i++){handlers.get('pointerdown')(e);handlers.get('pointerup')(e);}
    assert.deepEqual(events,[[42,true]]);
    handlers.get('pointerdown')(e);handlers.get('lostpointercapture')(e);
    assert.equal(events.at(-1),'release');
    handlers.get('blur')();assert.equal(events.at(-1),'release');
  }finally{globalThis.document=old;}
});
