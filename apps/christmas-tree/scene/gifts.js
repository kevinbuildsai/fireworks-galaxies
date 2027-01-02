import { disposeObject } from '@fireworks-galaxies/three-kit';
import { starGeometry } from './geometry.js';

/**
 * 树下的礼物盒与红色手提袋。
 * 返回 { object, dispose }
 */
export function createGifts({ THREE }) {
  const group = new THREE.Group();
  group.name = 'Gifts';
  const ribbonMats = new Map();
  const ribbon = (color) => {
    if (!ribbonMats.has(color)) {
      ribbonMats.set(color, new THREE.MeshStandardMaterial({
        color, roughness: 0.28, metalness: 0.55, envMapIntensity: 1.3,
      }));
    }
    return ribbonMats.get(color);
  };

  function addGift(x, z, w, h, d, bodyCol, ribCol, rotY = 0) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.55, metalness: 0.05 })
    );
    box.position.y = h / 2;
    box.castShadow = box.receiveShadow = true;
    g.add(box);

    const ribMat = ribbon(ribCol);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, d * 0.12), ribMat);
    r1.position.y = h / 2;
    g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h * 1.02, d * 1.02), ribMat);
    r2.position.y = h / 2;
    g.add(r2);

    // 双环蝴蝶结
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(w * 0.11, w * 0.035, 6, 14), ribMat);
      loop.position.set(s * w * 0.1, h + 0.045, 0);
      loop.rotation.set(Math.PI / 2, 0, s * 0.45);
      g.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(w * 0.055, 8, 6), ribMat);
    knot.position.y = h + 0.03;
    g.add(knot);

    g.position.set(x, 0.01, z);
    g.rotation.y = rotY;
    group.add(g);
  }

  addGift(-1.3, 0.9, 0.5, 0.4, 0.4, 0xb51f24, 0xe3bb58, 0.2);
  addGift(1.2, 1.0, 0.4, 0.3, 0.35, 0xd9b14a, 0xb51f24, -0.25);
  addGift(0.9, -1.1, 0.45, 0.35, 0.4, 0x1e5a8a, 0xeec554, 0.4);
  addGift(-1.15, -0.6, 0.34, 0.26, 0.32, 0xf1e6d2, 0xb51f24, -0.15);
  addGift(1.5, -0.35, 0.3, 0.22, 0.3, 0x1e5a35, 0xe3bb58, 0.6);

  // 红色手提袋
  const bag = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.5, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xb02018, roughness: 0.7 })
  );
  body.position.y = 0.25;
  body.castShadow = true;
  bag.add(body);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.015, 6, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd9b14a, roughness: 0.3, metalness: 0.6 })
  );
  handle.position.y = 0.5;
  bag.add(handle);
  const badge = new THREE.Mesh(starGeometry(THREE, 0.06), ribbon(0xeec554));
  badge.position.set(0, 0.3, 0.13);
  bag.add(badge);
  bag.position.set(-1.0, 0.01, -0.9);
  bag.rotation.y = 0.3;
  group.add(bag);

  return {
    object: group,
    dispose() { disposeObject(group); },
  };
}
