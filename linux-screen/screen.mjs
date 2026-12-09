// SPDX-License-Identifier: MIT
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createKernel, MemoryFs, FsError, DOM_CODE_TO_LINUX, BTN_LEFT, BTN_MIDDLE, BTN_RIGHT } from '../unkernel-web/unkernel/web.mjs';
import { fitRect, uvToGuest } from './mapping.mjs';
import { createExchange } from './exchange.mjs';
import { attachFullscreen } from './fullscreen.mjs';
import {createMouseButtons} from './mouse-buttons.mjs';

const $ = id => document.getElementById(id);
const canvas = $('model'), status = $('status'), flat = $('flat');
$('browser-mode').textContent = `Browser isolation: ${crossOriginIsolated ? 'enabled' : 'disabled'}; single-CPU guest.`;
addEventListener('error', event => { status.textContent = `Page error: ${event.message}`; });
addEventListener('unhandledrejection', event => { status.textContent = `Page error: ${event.reason?.message ?? event.reason}`; });
const flatCtx = flat.getContext('2d');
const bridge = document.createElement('canvas');
bridge.width = 960; bridge.height = 600;
const ctx = bridge.getContext('2d', { alpha: false });
let rect = fitRect(960, 600, 1024, 768);
const texture = new THREE.CanvasTexture(bridge);
texture.colorSpace = THREE.SRGBColorSpace;
texture.flipY = false;
texture.minFilter = texture.magFilter = THREE.LinearFilter;
function message(text) {
  status.textContent = text;
  ctx.fillStyle = '#091827'; ctx.fillRect(0, 0, bridge.width, bridge.height);
  ctx.fillStyle = '#64dcd0'; ctx.font = 'bold 42px system-ui';
  ctx.fillText('Linux on the AESL Screen', 60, 260);
  ctx.fillStyle = '#e8f2f7'; ctx.font = '24px system-ui'; ctx.fillText(text, 60, 320);
  texture.needsUpdate = true;
}
message('Select Start Linux');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 2, .001, 20);
camera.position.set(.35, .31, .29);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.target.set(.122, 0, -.083);
controls.minDistance = .26; controls.maxDistance = 1.2;
controls.saveState();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;
scene.add(new THREE.HemisphereLight(0xddeeff, 0x182030, 1.7));
const key = new THREE.DirectionalLight(0xffffff, 3.1); key.position.set(-.4,.7,.55); scene.add(key);
const fill = new THREE.DirectionalLight(0x7fcfff, 1.7); fill.position.set(.7,.25,-.5); scene.add(fill);
const lcds = [];
let lcdCenter;
try {
  const gltf = await new GLTFLoader().loadAsync('./handheld.glb');
  gltf.scene.traverse(o => {
    if (o.isMesh && (o.name === 'LCD' || o.parent?.name === 'LCD')) {
      lcds.push(o);
      o.material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    }
  });
  if (!lcds.length) throw new Error('No LCD mesh in model');
  scene.add(gltf.scene);
  const bounds = new THREE.Box3().setFromObject(lcds[0]);
  lcdCenter = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  bridge.height = Math.round(bridge.width * size.z / size.x);
  rect = fitRect(bridge.width, bridge.height, 1024, 768);
  message('Select Start Linux'); $('start').disabled = false; $('face').disabled = false;
} catch (error) { message(`Model failed: ${error.message}`); throw error; }
new ResizeObserver(() => {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}).observe(canvas);

const term = new window.Terminal({ convertEol: true, fontSize: 13, scrollback: 1000 });
const fit = new window.FitAddon.FitAddon(); term.loadAddon(fit); term.open($('term'));
let vm = null, starting = false, generation = 0, screenMode = false, framePixels, lastFrame = 0;
let exchange, refreshQueued = false;
function refreshFiles() {
  const selected = $('download-file').value;
  $('download-file').replaceChildren();
  for (const file of exchange.list()) {
    const option = document.createElement('option'); option.value = file.name;
    option.textContent = `${file.name} (${file.size} bytes)`; $('download-file').append(option);
  }
  if ([...$('download-file').options].some(o=>o.value===selected)) $('download-file').value=selected;
  $('download').disabled = !$('download-file').value;
}
function newExchange() {
  exchange = createExchange(MemoryFs, FsError);
  exchange.put('README.txt',new TextEncoder().encode('Briar Linux file exchange\nUse /mnt/exchange in the guest. Download wanted files before Reset.\n'));
  exchange.onChange(()=>{
    if(refreshQueued)return; refreshQueued=true;
    setTimeout(()=>{refreshQueued=false;refreshFiles();},100);
  });
  refreshFiles();
}
newExchange();
$('upload').onchange = async () => {
  const file = $('upload').files[0]; if (!file) return;
  try {
    if(file.size>16*1024*1024)throw new Error('Maximum file size is 16 MiB.');
    exchange.put(file.name,new Uint8Array(await file.arrayBuffer())); refreshFiles();
    $('file-status').textContent = `Uploaded ${file.name}; available in /mnt/exchange when Linux is running.`;
  } catch(error) { $('file-status').textContent=error.message; }
  $('upload').value='';
};
$('download').onclick = () => {
  try {
    const name=$('download-file').value, data=exchange.read(name);
    const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
    const link=document.createElement('a'); link.href=url; link.download=name;
    link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('file-status').textContent=`Download requested: ${name}.`;
  } catch(error) { $('file-status').textContent=error.message; }
};
let pointerId = null, screenFocused = false;
const release = () => { mouse.release(); vm?.evdev?.releaseAll(); pointerId = null; screenFocused = false; };
term.onData(data => vm?.write(data));
$('diagnostics').addEventListener('toggle', () => {
  if ($('diagnostics').open) { fit.fit(); vm?.resize(term.cols, term.rows); }
});
async function start() {
  if (starting || vm) return;
  starting = true; $('start').disabled = true; $('reset').disabled = true; $('apps').disabled = true; $('fullscreen').disabled = true;
  const current = ++generation;
  let output = '', launched = false;
  const decoder = new TextDecoder();
  message('Booting Linux…'); term.reset(); framePixels = undefined;
  try {
    const kernel = await createKernel({
      distro: '../briar-desktop-image.ext4', memoryMiB: 2048, gpu: true,
      mounts: { '/mnt/exchange': exchange.fs },
      display: { width: 1024, height: 768 },
      consoleSize: { cols: 100, rows: 24 },
      onOutput(bytes) {
        if (current !== generation) return;
        term.write(bytes);
        output = (output + decoder.decode(bytes, { stream: true })).slice(-2048);
        if (!launched && output.includes('$ ')) {
          launched = true;
          setTimeout(() => {
            if (vm && current === generation)
              vm.write('briar-demo --self-test; sudo briar-desktop >/tmp/briar-desktop.log 2>&1 &\n');
          }, 0);
        }
      },
    });
    vm = kernel; starting = false; $('reset').disabled = false;
    kernel.exited.then(result => {
      if (current !== generation) return;
      release(); vm = null; $('start').disabled = false; $('reset').disabled = true; $('apps').disabled = true; $('fullscreen').disabled = true;
      message(`Linux stopped (${result.kind})`);
    });
  } catch (error) {
    starting = false; $('start').disabled = false;
    message(`Boot failed: ${error.message}`); term.writeln(String(error));
  }
}
$('start').onclick = start;
$('apps').onclick = () => {
  if (vm) vm.write('XDG_RUNTIME_DIR=/run/briar-desktop-user WAYLAND_DISPLAY=wayland-1 weston-terminal & XDG_RUNTIME_DIR=/run/briar-desktop-user WAYLAND_DISPLAY=wayland-1 weston-flower &\n');
};
$('reset').onclick = async () => {
  if (starting || !vm) return;
  $('reset').disabled = true; release(); ++generation;
  const old = vm; vm = null;
  try { await old.stop(); await old.exited; newExchange(); $('file-status').textContent='Exchange cleared by Reset.'; await start(); }
  catch (error) { message(`Reset failed: ${error.message}`); $('start').disabled = true; }
};
function setMode(useScreen) {
  release(); screenMode = useScreen; controls.enabled = !useScreen;
  $('screen-mode').setAttribute('aria-pressed', String(useScreen));
  $('orbit-mode').setAttribute('aria-pressed', String(!useScreen));
  $('hint').textContent = useScreen
    ? 'Use screen: first open a terminal with Open demo apps, or click the terminal icon at the top left of the Linux desktop. Click inside the terminal window on the device display, then type. Click Use screen again to orbit. Escape releases focus.'
    : 'Orbit model: drag to rotate, scroll to zoom. To type in Linux, choose Open demo apps to open a terminal, select Use screen, then click inside the terminal window on the device display.';
}
$('screen-mode').onclick = () => setMode(!screenMode);
$('orbit-mode').onclick = () => setMode(false);
$('home').onclick = () => { release(); camera.up.set(0, 1, 0); controls.reset(); };
$('face').onclick = () => {
  release(); controls.target.copy(lcdCenter);
  camera.up.set(0, 0, -1);
  camera.position.copy(lcdCenter).add(new THREE.Vector3(0, .34, .045));
  camera.lookAt(lcdCenter); controls.update();
};
const ray = new THREE.Raycaster(), point = new THREE.Vector2();
function locate(event) {
  const r = canvas.getBoundingClientRect();
  point.set(2 * (event.clientX - r.left) / r.width - 1, 1 - 2 * (event.clientY - r.top) / r.height);
  ray.setFromCamera(point, camera);
  // Occlusion matters: do not click the LCD through the enclosure's rear.
  const hit = ray.intersectObjects(scene.children, true)[0];
  return hit?.uv && lcds.includes(hit.object)
    ? uvToGuest(hit.uv.x, hit.uv.y, rect, bridge.width, bridge.height) : null;
}
function move(event) {
  if (!screenMode || !vm) return null;
  if(pointerId!==null)mouse.sync(event.buttons);
  const p = locate(event);
  if (p) vm.evdev?.moveTo(p.x, p.y);
  return p;
}
const buttons = [BTN_LEFT, BTN_MIDDLE, BTN_RIGHT];
const mouse=createMouseButtons(()=>vm,buttons);
attachFullscreen({flat,button:$('fullscreen'),details:$('diagnostics'),getVm:()=>vm,
  keyCodes:DOM_CODE_TO_LINUX,buttons,onError:text=>{status.textContent=text;}});
canvas.addEventListener('pointerdown', event => {
  if (!screenMode || !vm || pointerId !== null || !move(event)) return;
  screenFocused = true; pointerId = event.pointerId;
  canvas.focus(); canvas.setPointerCapture(event.pointerId);
  mouse.sync(event.buttons);
  event.preventDefault();
});
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== pointerId) return;
  move(event);
  mouse.release();
  pointerId = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
});
canvas.addEventListener('wheel', event => {
  if (screenMode && vm && move(event)) { vm.evdev?.tabletWheel(-Math.sign(event.deltaY)); event.preventDefault(); }
}, { passive: false });
canvas.addEventListener('contextmenu', event => { if (screenMode) event.preventDefault(); });
for (const type of ['keydown', 'keyup']) canvas.addEventListener(type, event => {
  if (event.code === 'Escape') { release(); return; }
  const code = DOM_CODE_TO_LINUX[event.code];
  if (screenMode && screenFocused && vm && code !== undefined) {
    vm.evdev?.key(code, type === 'keydown'); event.preventDefault();
  }
});
canvas.addEventListener('blur', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', event => { if (pointerId === event.pointerId) release(); });
addEventListener('blur', release);
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
addEventListener('pagehide', () => { release(); vm?.stop(); });
function render(now) {
  if (vm && now - lastFrame >= 33) {
    lastFrame = now;
    try {
      const frame = vm.frame(framePixels);
      if (frame) {
        framePixels = frame.data;
        if (flat.width !== frame.width || flat.height !== frame.height) {
          flat.width = frame.width; flat.height = frame.height;
        }
        flatCtx.putImageData(new ImageData(frame.data, frame.width, frame.height), 0, 0);
        rect = fitRect(bridge.width, bridge.height, frame.width, frame.height);
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, bridge.width, bridge.height);
        ctx.drawImage(flat, rect.x, rect.y, rect.w, rect.h); texture.needsUpdate = true;
        status.textContent = `Linux display active · ${frame.width} × ${frame.height} · one CPU · 2 GiB`;
        $('apps').disabled = false;
        $('fullscreen').disabled = false;
      }
    } catch (error) { status.textContent = `Display failed: ${error.message}`; vm?.stop(); }
  }
  if (controls.enabled) controls.update();
  renderer.render(scene, camera); requestAnimationFrame(render);
}
requestAnimationFrame(render);
