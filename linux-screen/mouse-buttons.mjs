// SPDX-License-Identifier: MIT
// Pointer Events buttons bits differ from event.button ordering.
export function createMouseButtons(getVm,codes){
  let held=0;
  const bits=[1,4,2];
  function sync(mask){
    mask=Number(mask)||0;
    for(let i=0;i<codes.length;i++)if(Boolean(mask&bits[i])!==Boolean(held&bits[i]))getVm()?.evdev?.tabletButton(codes[i],Boolean(mask&bits[i]));
    held=mask;
  }
  return {sync,release:()=>sync(0)};
}
