import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateVendor} from './stage-linux-vendor.mjs';
test('dependency lock pins one upstream version, safe destinations and licence',async()=>{
  const m=JSON.parse(await readFile(new URL('../linux-screen/vendor.json',import.meta.url)));
  assert.equal(validateVendor(m).files.length,6);
  for(const mutation of [v=>v.base='https://example.com/',v=>v.files[0][1]='../escape',v=>v.files[0][2]='unverified',v=>v.files.pop()]){
    const changed=structuredClone(m);mutation(changed);assert.throws(()=>validateVendor(changed));
  }
});
