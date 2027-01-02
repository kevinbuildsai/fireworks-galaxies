import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Scene-building helpers shared by the diorama scenes: cached rounded boxes,
 * matte and glowing materials, shadowed meshes and instanced colour batches.
 * Every mesh added through here casts and receives the soft studio shadows.
 */
export function createBuildTools(scene) {
  const geoCache = new Map();
  const dummy = new THREE.Object3D();

  function rbox(w, h, d, r = 0.06, seg = 3) {
    const rad = Math.min(r, w * 0.46, h * 0.46, d * 0.46);
    const key = [w, h, d, rad, seg].map((v) => v.toFixed(3)).join('|');
    if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, seg, rad));
    return geoCache.get(key);
  }

  function mat(color, rough = 0.92, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  }

  function glowMat(color, intensity = 0.6) {
    return new THREE.MeshStandardMaterial({
      color, roughness: 0.72, metalness: 0,
      emissive: new THREE.Color(color), emissiveIntensity: intensity
    });
  }

  function addMesh(geo, material, x, y, z, rx = 0, ry = 0, rz = 0, parent = scene) {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function instanced(geo, material, entries, parent = scene, casts = true) {
    if (!entries.length) return null;
    const im = new THREE.InstancedMesh(geo, material, entries.length);
    entries.forEach((e, i) => {
      dummy.position.set(e.p[0], e.p[1], e.p[2]);
      dummy.rotation.set(e.r ? e.r[0] : 0, e.r ? e.r[1] : 0, e.r ? e.r[2] : 0);
      const s = e.s || [1, 1, 1];
      dummy.scale.set(s[0], s[1], s[2]);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (e.c !== undefined) {
        im.setColorAt(i, e.c instanceof THREE.Color ? e.c : new THREE.Color(e.c));
      }
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = casts;
    im.receiveShadow = true;
    parent.add(im);
    return im;
  }

  return { rbox, mat, glowMat, addMesh, instanced };
}
