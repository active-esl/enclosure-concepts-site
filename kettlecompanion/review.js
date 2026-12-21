import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {CSS2DRenderer, CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {makePcbSurfacesOpaque} from './pcb-materials.mjs';

const $ = id => document.getElementById(id);
const controlsIds=['viewPcb','viewAssembled','viewExploded','fit','top','bottom','side','explode','spread','showPcb','showBody','showBase','showLabels','allParts','hideParts'];
controlsIds.forEach(id=>$(id).disabled=true);
const host=$('viewport');
try { await start(); } catch(error) {
  $('status').textContent=`Unable to load the review: ${error.message}. Try reloading, or use the model downloads below.`;
  $('status').dataset.state='error';console.error(error);
}

async function start(){
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
  renderer.setClearColor(0x111c2c);host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','3D populated PCB and kettle assembly');
  const labelsRenderer=new CSS2DRenderer();labelsRenderer.domElement.style.cssText='position:absolute;inset:0;pointer-events:none';host.append(labelsRenderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.05,3000);
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xdcecff,0x394252,1.0));
  for(const [x,y,z,power] of [[35,90,35,2.2],[-60,40,-20,.8],[15,-80,-50,1.7]]){
    const light=new THREE.DirectionalLight(0xffffff,power);light.position.set(x,y,z);scene.add(light);
  }
  const [manifest,gltf,bodyGeo,baseGeo]=await Promise.all([
    fetch('manifest.json').then(r=>{if(!r.ok)throw Error('Component manifest unavailable');return r.json();}),
    new GLTFLoader().loadAsync('pcb-assembly.glb'),new STLLoader().loadAsync('kettle-body.stl'),new STLLoader().loadAsync('kettle-base.stl')]);
  makePcbSurfacesOpaque(gltf.scene,manifest.parts.map(part=>part.id));
  const pcb=new THREE.Group();pcb.name='populated-pcb';pcb.rotation.y=Math.PI/2;pcb.scale.setScalar(1000);pcb.position.y=manifest.pcb_bottom_z_mm;pcb.add(gltf.scene);scene.add(pcb);
  const shellMaterial=new THREE.MeshStandardMaterial({color:0xc2d7e5,transparent:true,opacity:.25,roughness:.65,depthWrite:false,side:THREE.DoubleSide});
  const body=new THREE.Mesh(bodyGeo,shellMaterial);body.rotation.x=-Math.PI/2;body.visible=false;scene.add(body);
  const base=new THREE.Mesh(baseGeo,new THREE.MeshStandardMaterial({color:0x719cb8,roughness:.7,side:THREE.DoubleSide}));base.rotation.x=-Math.PI/2;base.visible=false;scene.add(base);
  const clashGeo=manifest.fit_checks?null:await new STLLoader().loadAsync('body-intersection.stl');
  const clash=clashGeo?new THREE.Mesh(clashGeo,new THREE.MeshBasicMaterial({color:0xff3344,depthTest:false,side:THREE.DoubleSide})):new THREE.Group();clash.rotation.x=-Math.PI/2;clash.renderOrder=10;clash.visible=false;scene.add(clash);
  if(manifest.fit_checks){$('showClashes').checked=false;$('showClashes').disabled=true;}
  const parts=new Map(),initial=new Map(),centres=new Map(),labelNodes=[];
  const root=gltf.scene.children[0];
  for(const record of manifest.parts){
    const node=gltf.scene.getObjectByName(record.id);
    if(!node)throw Error(`Missing fitted component ${record.id}`);
    parts.set(record.id,{node,record});initial.set(record.id,node.position.clone());
    scene.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(node);
    const centre=node.parent.worldToLocal(bounds.getCenter(new THREE.Vector3()));
    centres.set(record.id,centre);
    node.traverse(n=>{if(n.isMesh){n.userData.reference=record.id;if(n.material){n.material.side=THREE.DoubleSide;}}});
    const row=document.createElement('div');row.className='part-row';row.dataset.reference=record.id;
    const check=document.createElement('input');check.type='checkbox';check.id=`visible-${record.id}`;check.checked=true;check.setAttribute('aria-label',`Show ${record.id}`);
    check.addEventListener('change',()=>{node.visible=check.checked;updateCount();});
    const label=document.createElement('label');label.htmlFor=check.id;
    const strong=document.createElement('strong');strong.textContent=record.id;label.append(strong,document.createTextNode(` ${record.mpn}`));
    const spot=document.createElement('button');spot.textContent='Spot';spot.setAttribute('aria-label',`Inspect ${record.id}`);spot.addEventListener('click',()=>select(record.id,true));
    const solo=document.createElement('button');solo.textContent='Solo';solo.setAttribute('aria-label',`Isolate ${record.id}`);solo.addEventListener('click',()=>{
      body.visible=base.visible=false;$('showBody').checked=$('showBase').checked=false;setBoard(false);
      for(const [id,p] of parts){p.node.visible=id===record.id;$(`visible-${id}`).checked=p.node.visible;}select(record.id,true);updateCount();});
    row.append(check,label,spot,solo);$('parts').append(row);
    const labelElement=document.createElement('div');labelElement.className='label';labelElement.textContent=record.id;
    const labelNode=new CSS2DObject(labelElement);labelNode.visible=false;
    labelNode.position.copy(node.worldToLocal(new THREE.Vector3(bounds.getCenter(new THREE.Vector3()).x,bounds.max.y+1,bounds.getCenter(new THREE.Vector3()).z)));
    node.add(labelNode);labelNodes.push(labelNode);
  }
  const componentNodes=new Set([...parts.values()].map(p=>p.node));
  const substrateNodes=root.children.filter(n=>!componentNodes.has(n));
  function setBoard(visible){for(const node of substrateNodes)node.visible=visible;$('showPcb').checked=visible;clash.visible=visible&&$('showClashes').checked&&Number($('explode').value)===0;}
  let selected=null,highlight=null;
  function select(id,zoom=false){
    selected=id;const {node,record}=parts.get(id);node.visible=true;$(`visible-${id}`).checked=true;
    if(highlight){scene.remove(highlight);highlight.geometry.dispose();highlight.material.dispose();}
    highlight=new THREE.BoxHelper(node,0x56cfff);scene.add(highlight);
    $('selection').replaceChildren();const h=document.createElement('h2');h.textContent=`${id} · ${record.mpn}`;
    const details=[record.value,`Model: ${record.model}`,`Proposed board position: X ${record.position_mm[0]} mm, Y ${record.position_mm[1]} mm, rotation ${record.position_mm[2]}°`,record.registration||'Nominal package model. Manufacturer-specific body height, marks and details are not fully qualified.'];
    $('selection').append(h);for(const detail of details){const p=document.createElement('p');p.textContent=detail;$('selection').append(p);}
    const link=document.createElement('a');link.textContent=`Supplier part ${record.lcsc}`;link.href=`https://jlcpcb.com/partdetail/${record.lcsc}`;$('selection').append(link);
    if(zoom)fit(node);updateCount();
  }
  function updateCount(){const count=[...parts.values()].filter(p=>p.node.visible).length;$('count').textContent=`${count} / 35 fitted components visible`;if(highlight)highlight.visible=parts.get(selected).node.visible;}
  function fit(object){
    scene.updateMatrixWorld(true);const box=new THREE.Box3();
    if(object)box.setFromObject(object);else{
      for(const node of [body,base,...substrateNodes,...[...parts.values()].map(p=>p.node)])if(node.visible)box.union(new THREE.Box3().setFromObject(node));
    }
    if(box.isEmpty())return;const centre=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const extent=Math.max(size.x,size.y,size.z,3),distance=extent/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*1.45/Math.min(1,camera.aspect);
    const direction=new THREE.Vector3(.7,.95,.9).normalize();camera.up.set(0,1,0);camera.position.copy(centre).addScaledVector(direction,distance);orbit.target.copy(centre);camera.near=Math.max(.02,distance/1000);camera.far=Math.max(1000,distance*20);camera.updateProjectionMatrix();orbit.update();
  }
  function separation(){
    const e=Number($('explode').value)/100,s=Number($('spread').value)/100;
    $('explodeValue').textContent=`${Math.round(e*100)}%`;$('spreadValue').textContent=`${Math.round(s*100)}%`;
    body.position.y=e*75;pcb.position.y=manifest.pcb_bottom_z_mm+e*25;
    clash.visible=$('showClashes').checked&&e===0&&$('showPcb').checked;
    let index=0;
    for(const [id,{node}] of parts){const p=initial.get(id),c=centres.get(id);node.position.copy(p);node.position.x+=s*c.x*.9;node.position.z+=s*c.z*.9;node.position.y+=s*(.009+(index%4)*.003);index++;}
    if(highlight)highlight.update();
  }
  function preset(mode){
    body.visible=base.visible=mode!=='pcb';$('showBody').checked=body.visible;$('showBase').checked=base.visible;
    setBoard(true);for(const [id,p] of parts){p.node.visible=true;$(`visible-${id}`).checked=true;}
    $('explode').value=mode==='exploded'?80:0;$('spread').value=0;separation();
    for(const name of ['Pcb','Assembled','Exploded'])$(`view${name}`).setAttribute('aria-pressed',String(name.toLowerCase()===mode));
    updateCount();fit();
  }
  $('viewPcb').onclick=()=>preset('pcb');$('viewAssembled').onclick=()=>preset('assembled');$('viewExploded').onclick=()=>preset('exploded');$('fit').onclick=()=>fit();
  for(const [id,direction] of [['top',[0,1,0]],['bottom',[0,-1,0]],['side',[1,.04,0]]])$(id).onclick=()=>{
    const distance=Math.max(camera.position.distanceTo(orbit.target),25);camera.position.copy(orbit.target).add(new THREE.Vector3(...direction).multiplyScalar(distance));camera.up.set(0,0,-1);if(id==='side')camera.up.set(0,1,0);orbit.update();};
  $('showPcb').onchange=()=>setBoard($('showPcb').checked);$('showBody').onchange=()=>{body.visible=$('showBody').checked;};$('showBase').onchange=()=>{base.visible=$('showBase').checked;};
  $('showLabels').onchange=()=>{for(const n of labelNodes)n.visible=$('showLabels').checked;};
  $('explode').oninput=separation;$('spread').oninput=separation;
  $('showClashes').onchange=separation;
  $('opacity').oninput=()=>{shellMaterial.opacity=Number($('opacity').value)/100;shellMaterial.depthWrite=shellMaterial.opacity===1;$('opacityValue').textContent=`${$('opacity').value}%`;};
  $('allParts').onclick=()=>{for(const [id,p] of parts){p.node.visible=true;$(`visible-${id}`).checked=true;}setBoard(true);updateCount();fit();};
  $('hideParts').onclick=()=>{for(const [id,p] of parts){p.node.visible=false;$(`visible-${id}`).checked=false;}updateCount();};
  $('search').oninput=()=>{const q=$('search').value.toLowerCase();for(const row of $('parts').children){const r=parts.get(row.dataset.reference).record;row.hidden=!`${r.id} ${r.mpn} ${r.value}`.toLowerCase().includes(q);}};
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
  renderer.domElement.addEventListener('pointerdown',event=>{down=[event.clientX,event.clientY];});
  renderer.domElement.addEventListener('pointerup',event=>{
    if(!down||Math.hypot(event.clientX-down[0],event.clientY-down[1])>5)return;
    const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObjects([...parts.values()].filter(p=>p.node.visible).map(p=>p.node),true);
    const id=hits.find(h=>h.object.userData.reference)?.object.userData.reference;if(id)select(id);
  });
  new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);labelsRenderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}).observe(host);
  renderer.setAnimationLoop(()=>{orbit.update();if(highlight)highlight.update();renderer.render(scene,camera);labelsRenderer.render(scene,camera);});
  camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();
  controlsIds.forEach(id=>$(id).disabled=false);$('build').textContent=manifest.build_id;
  $('status').textContent='35 / 35 fitted models loaded · unrouted placement';$('status').dataset.state='ready';$('status').dataset.models='35';
  const mode=new URLSearchParams(location.search).get('view');
  preset(['pcb','assembled','exploded'].includes(mode)?mode:'pcb');
}
