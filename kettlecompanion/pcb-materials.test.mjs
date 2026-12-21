import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {makePcbSurfacesOpaque} from './pcb-materials.mjs';

function material(transparent = true) {
  return {transparent, opacity: .83, depthTest: true, depthWrite: true,
    clone() { return {...this}; }};
}

test('board surfaces use opaque depth-tested rendering, without altering geometry', () => {
  const silk = material(), mask = material(), board = material();
  const geometry = {};
  const mesh = {isMesh: true, name: 'board', geometry, material: [silk, mask, board]};
  assert.equal(makePcbSurfacesOpaque(mesh, []), 3);
  assert.equal(mesh.geometry, geometry);
  for (const m of mesh.material) {
    assert.equal(m.transparent, false);
    assert.equal(m.opacity, 1);
    assert.equal(m.depthTest, true);
    assert.equal(m.depthWrite, true);
  }
  assert.equal(silk.transparent, true, 'original/shared materials are untouched');
  assert.equal(makePcbSurfacesOpaque(mesh, []), 0, 'safe to apply again');
});

test('component glass and shared materials retain their original transparency', () => {
  const shared = material();
  const lens = {name: 'lens', isMesh: true, material: shared};
  const component = {name: 'D1', children: [lens]};
  const mesh = {isMesh: true, name: 'board', material: shared};
  assert.equal(makePcbSurfacesOpaque({children: [mesh, component]}, ['D1']), 1);
  assert.equal(mesh.material.transparent, false);
  assert.equal(lens.material, shared);
  assert.equal(lens.material.transparent, true);
});

test('exported model has five translucent PCB surfaces outside component subtrees', () => {
  const bytes = fs.readFileSync(new URL('./pcb-assembly.glb', import.meta.url));
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const manifest = JSON.parse(fs.readFileSync(new URL('./manifest.json', import.meta.url)));
  const refs = manifest.parts.map(p => p.id);
  const materials = doc.materials.map(m => ({...material(m.alphaMode === 'BLEND'), name: m.name}));
  const nodes = doc.nodes.map(n => ({name: n.name, children: []}));
  for (let i = 0; i < doc.nodes.length; i++) {
    const source = doc.nodes[i], node = nodes[i];
    node.children = (source.children || []).map(index => nodes[index]);
    if (source.mesh !== undefined) {
      node.isMesh = true;
      node.material = doc.meshes[source.mesh].primitives.map(p => materials[p.material]);
    }
  }
  const root = {children: doc.scenes[doc.scene || 0].nodes.map(index => nodes[index])};
  const changed = makePcbSurfacesOpaque(root, refs);
  assert.equal(changed, 5, 'front/back silk, front/back mask and substrate');
  const componentMaterials = refs.flatMap(ref => {
    const node = nodes.find(n => n.name === ref);
    assert.ok(node, `component ${ref} exists`);
    const collected = [];
    function visit(n) { if (n.material) collected.push(...n.material); n.children.forEach(visit); }
    visit(node);
    return collected;
  });
  assert.ok(componentMaterials.every(m => materials.includes(m)), 'all component materials unchanged');
});
