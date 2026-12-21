import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof EXTMeshoptCompression) e.dispose();
  // déquantifier : positions en float32
  for (const acc of doc.getRoot().listAccessors()) { if (acc.getNormalized() || !(acc.getArray() instanceof Float32Array)) { const t = acc.getType(); if (t !== 'SCALAR' || acc.getArray() instanceof Int8Array) { const n = acc.getCount(), sz = acc.getElementSize(), out = new Float32Array(n * sz), el = []; for (let i = 0; i < n; i++) { acc.getElement(i, el); out.set(el, i * sz); } if (t !== 'SCALAR') { acc.setArray(out); acc.setNormalized(false); } } } }
  for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof KHRMeshQuantization) e.dispose();
  await io.write(f.replace('.glb', '.raw.glb'), doc);
  console.log('ok', f, doc.getRoot().listMeshes().length, 'meshes');
}
