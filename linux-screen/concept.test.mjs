// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateManifest} from '../deploy/stage-linux-runtime.mjs';
import {runInNewContext} from 'node:vm';
const source = path => readFile(new URL(path,import.meta.url),'utf8');
test('Linux is linked from the public gallery and shared navigation',async()=>{
  const [gallery,nav,page]=await Promise.all([source('../index.html'),source('../site-nav.js'),source('./index.html')]);
  assert.match(gallery,/data-maturity="public" data-concept="linux-screen"/);
  assert.match(gallery,/src="linux-screen\/thumbnail.png"/);
  assert.match(nav,/id: "linux-screen"/);
  assert.match(page,/data-concept="linux-screen" data-mode="live"/);
  assert.match(page,/\.\.\/site-nav\.js/);
});
test('Linux navigation falls back to live from Inspect and Still views',async()=>{
  const nav=await source('../site-nav.js');
  for(const mode of ['inspect','still','live','look']){
    const el={dataset:{root:'../',concept:'eth',mode},innerHTML:''};
    runInNewContext(nav,{document:{getElementById:()=>el,body:{classList:{add(){}}}},window:{addEventListener(){}},localStorage:{getItem:()=>null}});
    assert.match(el.innerHTML,/href="\.\.\/linux-screen\/"[^>]*>Linux<\/a>/);
    assert.doesNotMatch(el.innerHTML,/href="undefined"/);
  }
});
test('runtime stays offline and uses only the explicit memory exchange mount',async()=>{
  const [js,page]=await Promise.all([source('./screen.mjs'),source('./index.html')]);
  assert.doesNotMatch(js,/wispBackend|fetchRoutes|hostLoopback|\bnet\s*:/);
  assert.match(js,/mounts: \{ '\/mnt\/exchange': exchange.fs \}/);
  assert.match(page,/No guest network or host-device access/);
  assert.doesNotMatch(page,/<script[^>]+src="https?:/);
});
test('full-screen exits explicitly and releases guest input',async()=>{
  const js=await source('./fullscreen.mjs');
  assert.match(js,/document.exitFullscreen\(\)/);
  assert.match(js,/fullscreenchange',release/);
  assert.match(js,/pointercancel/);
});
test('screen hints explain opening and focusing a terminal before typing',async()=>{
  const [js,page]=await Promise.all([source('./screen.mjs'),source('./index.html')]);
  const activeHint=js.match(/\? '(Use screen:[^']+)'/)[1];
  assert.match(activeHint,/open a terminal with Open demo apps/);
  assert.match(activeHint,/terminal icon at the top left/);
  assert.match(activeHint,/Click inside the terminal window on the device display, then type/);
  assert.match(page,/<div id="hint">[^<]*Open demo apps[^<]*terminal window[^<]*then type/);
  assert.match(page,/Choose <b>Open demo apps<\/b> to open a terminal/);
  assert.match(page,/terminal icon at the top left of the Linux desktop/);
  assert.match(page,/Use screen only redirects mouse and keyboard input to Linux; it does not open an app/);
});
test('PR-controlled workflows do not execute on the persistent deployment worker',async()=>{
  const workflow=await source('../.github/workflows/concept-tests.yml');
  assert.match(workflow,/\n  push:/);
  assert.doesNotMatch(workflow,/\n  pull_request(?:_target)?:/);
});
test('public notices contain no private workstation or infrastructure paths',async()=>{
  const notices=await source('./ASSETS.md');
  assert.doesNotMatch(notices,/\/data_drive\/|\/home\/[^/]+\/|192\.168\.|127\.0\.0\.1|development-proposals/);
  assert.match(notices,/b57506c53f7e22919b8dbc0cc21bd532dd2f8e6e06ffc614485b6ea8b033a221/);
});
test('the publish candidate pins its runtime, sources and accepted image',async()=>{
  const manifest=validateManifest(JSON.parse(await source('./runtime.json')));
  assert.equal(manifest.networking,false);
  assert.equal(manifest.sdk,'0.3.0-261202-b033dc7');
});
