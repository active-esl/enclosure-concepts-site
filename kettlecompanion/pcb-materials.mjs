// KiCad exports the bare PCB's surfaces as translucent materials. In WebGL,
// transparent-object sorting can then hide silkscreen behind the solder mask.
// Keep normal depth testing and the exported surface separation; change only
// the board, never materials inside a fitted component's subtree.
export function makePcbSurfacesOpaque(root, componentReferences) {
  const components = new Set(componentReferences);
  const copies = new Map();
  let changed = 0;
  function visit(node) {
    if (components.has(node.name)) return;
    if (node.isMesh) {
      const opaque = material => {
        if (!material?.transparent) return material;
        if (copies.has(material)) return copies.get(material);
        const copy = material.clone();
        copy.transparent = false;
        copy.opacity = 1;
        copy.depthTest = true;
        copy.depthWrite = true;
        copy.needsUpdate = true;
        copies.set(material, copy);
        changed++;
        return copy;
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(opaque) : opaque(node.material);
    }
    for (const child of node.children || []) visit(child);
  }
  visit(root);
  return changed;
}
