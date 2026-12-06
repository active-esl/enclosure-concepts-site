// SPDX-License-Identifier: MIT
import { fitRect, uvToGuest } from './mapping.mjs';
export function attachFullscreen({flat,button,details,getVm,keyCodes,buttons,onError}) {
  const active = () => document.fullscreenElement === flat;
  const release = () => getVm()?.evdev?.releaseAll();
  let pointerId = null;
  button.onclick = async () => {
    if (!getVm()) return;
    try { details.open = true; await flat.requestFullscreen(); flat.focus(); }
    catch(error) { onError(`Full-screen unavailable: ${error.message}`); }
  };
  document.addEventListener('fullscreenchange',release);
  function move(event) {
    if (!active()) return null;
    const r = flat.getBoundingClientRect();
    const fit = fitRect(r.width,r.height,flat.width,flat.height);
    const p = uvToGuest((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height,fit,r.width,r.height);
    if (p) getVm()?.evdev?.moveTo(p.x,p.y);
    return p;
  }
  flat.addEventListener('pointermove',move);
  flat.addEventListener('pointerdown',event => {
    if (!move(event)) return;
    flat.focus(); pointerId = event.pointerId; flat.setPointerCapture(event.pointerId);
    if (buttons[event.button] !== undefined) getVm()?.evdev?.tabletButton(buttons[event.button],true);
    event.preventDefault();
  });
  flat.addEventListener('pointerup',event => {
    if (!active()) return;
    move(event);
    if (buttons[event.button] !== undefined) getVm()?.evdev?.tabletButton(buttons[event.button],false);
    pointerId = null;
    if (flat.hasPointerCapture(event.pointerId)) flat.releasePointerCapture(event.pointerId);
  });
  flat.addEventListener('wheel',event => {
    if (move(event)) { getVm()?.evdev?.tabletWheel(-Math.sign(event.deltaY)); event.preventDefault(); }
  },{passive:false});
  flat.addEventListener('contextmenu',event=>{if(active())event.preventDefault();});
  for(const type of ['keydown','keyup']) flat.addEventListener(type,event=>{
    if (!active()) return;
    if (event.code === 'Escape') {
      release();
      if (type === 'keydown') document.exitFullscreen().catch(error=>onError(`Could not exit full-screen: ${error.message}`));
      return;
    }
    const code = keyCodes[event.code];
    if (code !== undefined) { getVm()?.evdev?.key(code,type==='keydown'); event.preventDefault(); }
  });
  for(const type of ['blur','pointercancel']) flat.addEventListener(type,()=>{pointerId=null;release();});
  flat.addEventListener('lostpointercapture',event=>{if(pointerId===event.pointerId){pointerId=null;release();}});
}
