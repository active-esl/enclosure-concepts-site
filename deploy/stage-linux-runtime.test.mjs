// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMember,validateManifest} from './stage-linux-runtime.mjs';
test('runtime archive accepts only the image and browser runtime tree',()=>{
  for(const name of ['./','./briar-desktop-image.ext4','./unkernel-web/','./unkernel-web/unkernel/web.mjs'])assert.doesNotThrow(()=>validateMember(name));
  for(const name of ['/etc/passwd','../escape','./unkernel-web/../escape','./.git/config','./private.log','./unkernel-web/./x','./unkernel-web\\x'])assert.throws(()=>validateMember(name));
});
test('release manifests cannot select another repository, image or unpinned artifact',()=>{
  const m={schema:1,runtime:{url:'https://github.com/active-esl/enclosure-concepts-site/releases/download/linux-screen-test/linux-screen-runtime.tar.gz',sha256:'a'.repeat(64),bytes:100},sources:{url:'https://github.com/active-esl/enclosure-concepts-site/releases/download/linux-screen-test/linux-screen-sources.tar.gz',sha256:'b'.repeat(64)},image:{sha256:'b57506c53f7e22919b8dbc0cc21bd532dd2f8e6e06ffc614485b6ea8b033a221',bytes:244212736}};
  assert.doesNotThrow(()=>validateManifest(m));
  for(const mutate of [x=>x.runtime.url=x.runtime.url.replace('active-esl','someone'),x=>x.runtime.sha256='',x=>x.image.bytes=1,x=>delete x.sources]){
    const bad=structuredClone(m);mutate(bad);assert.throws(()=>validateManifest(bad));
  }
});
