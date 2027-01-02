import * as THREE from 'three';
import { createRng } from '../runtime/rng.js';

/* Six chunky toy koi cruising under the resin water slab. Each fish keeps to
   its own elliptical lane, faces along the tangent of that lane, bobs a
   little and wags its tail. Lanes stay inside |x| <= 1.1 and |z| <= 6.3 so no
   fish pokes through the banks, the bed or the bridge foundation. */
const LANES = [
  { cx: -0.42, cz: 2.10, rx: 0.55, rz: 2.40, y: 1.05, speed: 0.52, dir: 1, phase: 0.3 },
  { cx: 0.48, cz: -1.60, rx: 0.42, rz: 2.80, y: 1.09, speed: 0.46, dir: -1, phase: 2.1 },
  { cx: 0.05, cz: 4.40, rx: 0.62, rz: 1.90, y: 1.06, speed: 0.58, dir: 1, phase: 4.2 },
  { cx: -0.35, cz: -4.20, rx: 0.52, rz: 2.00, y: 1.10, speed: 0.55, dir: 1, phase: 1.2 },
  { cx: 0.35, cz: 0.20, rx: 0.38, rz: 1.15, y: 1.05, speed: 0.72, dir: -1, phase: 5.0 },
  { cx: -0.05, cz: 1.00, rx: 0.74, rz: 1.35, y: 1.08, speed: 0.60, dir: 1, phase: 3.3 }
];

const TINTS = [
  { body: 0xf2843f, fin: 0xf7b27a },
  { body: 0xf5c95a, fin: 0xfbe0a0 },
  { body: 0xf7f0e2, fin: 0xf2b6a6 },
  { body: 0xe8604c, fin: 0xf59a86 },
  { body: 0x6f86a6, fin: 0xa9b8cf },
  { body: 0xef9a5a, fin: 0xf8c495 }
];

export function createFishSchool({ scene, rbox, mat }) {
  const { rr } = createRng(20270105);
  const school = new THREE.Group();
  school.name = 'fish-school';
  scene.add(school);

  const eyeGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b2a30, roughness: 0.35, metalness: 0 });

  // tail fin: flattened four-sided cone, apex towards the body at +X
  const tailGeo = new THREE.ConeGeometry(0.135, 0.29, 4, 1);
  tailGeo.rotateZ(-Math.PI / 2);
  tailGeo.scale(1, 1, 0.34);

  const fish = LANES.map((lane, i) => {
    const tint = TINTS[i % TINTS.length];
    const root = new THREE.Group();
    root.position.set(lane.cx + lane.rx, lane.y, lane.cz);

    const bodyMat = mat(tint.body, 0.62);
    const finMat = mat(tint.fin, 0.66);

    const body = new THREE.Mesh(rbox(0.68, 0.22, 0.19, 0.10, 3), bodyMat);
    body.position.y = 0.02;
    body.receiveShadow = true;
    root.add(body);

    const dorsal = new THREE.Mesh(rbox(0.22, 0.075, 0.042, 0.028, 2), finMat);
    dorsal.position.set(-0.04, 0.115, 0);
    dorsal.rotation.z = 0.32;
    root.add(dorsal);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.30, 0.015, 0);
    const tail = new THREE.Mesh(tailGeo, finMat);
    tail.position.x = -0.13;
    tailPivot.add(tail);
    root.add(tailPivot);

    [-1, 1].forEach((sz) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0.215, 0.07, sz * 0.088);
      root.add(eye);
    });

    const s = rr(0.88, 1.06);
    root.scale.setScalar(s);
    school.add(root);

    return {
      root,
      tail: tailPivot,
      ...lane,
      omega: lane.speed / ((lane.rx + lane.rz) * 0.5),
      wag: 4.6 + lane.speed * 3.2,
      bob: rr(0.7, 1.0)
    };
  });

  function update(now) {
    const t = now / 1000;
    for (const f of fish) {
      const theta = f.phase + f.dir * f.omega * t;
      const x = f.cx + f.rx * Math.cos(theta);
      const z = f.cz + f.rz * Math.sin(theta);
      const y = f.y + Math.sin(t * f.bob + f.phase * 2) * 0.022;
      const vx = -f.rx * Math.sin(theta) * f.dir * f.omega;
      const vz = f.rz * Math.cos(theta) * f.dir * f.omega;
      f.root.position.set(x, y, z);
      f.root.rotation.y = Math.atan2(-vz, vx);
      f.tail.rotation.y = Math.sin(t * f.wag + f.phase) * 0.46;
    }
  }

  update(0);
  return { update, group: school };
}
