import * as THREE from 'three';
import { createRng } from '../runtime/rng.js';

/* Six chunky toy koi cruising under the resin water slab. Each fish keeps to
   its own elliptical lane, faces along the tangent of that lane, bobs a
   little and wags its forked tail. Lanes stay inside |x| <= 1.1 and
   |z| <= 6.3 so no fish pokes through the banks, the bed or the foundation. */
const LANES = [
  { cx: -0.42, cz: 2.10, rx: 0.55, rz: 2.40, y: 1.06, speed: 0.52, dir: 1, phase: 0.3 },
  { cx: 0.48, cz: -1.60, rx: 0.42, rz: 2.80, y: 1.09, speed: 0.46, dir: -1, phase: 2.1 },
  { cx: 0.05, cz: 4.40, rx: 0.62, rz: 1.90, y: 1.07, speed: 0.58, dir: 1, phase: 4.2 },
  { cx: -0.35, cz: -4.20, rx: 0.52, rz: 2.00, y: 1.09, speed: 0.55, dir: 1, phase: 1.2 },
  { cx: 0.35, cz: 0.20, rx: 0.38, rz: 1.15, y: 1.06, speed: 0.72, dir: -1, phase: 5.0 },
  { cx: -0.05, cz: 1.00, rx: 0.74, rz: 1.35, y: 1.08, speed: 0.60, dir: 1, phase: 3.3 }
];

const TINTS = [
  { body: 0xf47a2f, fin: 0xf9ad6c },
  { body: 0xf5b93a, fin: 0xfcd98a },
  { body: 0xfbf3e3, fin: 0xf4b6a2 },
  { body: 0xe84f3d, fin: 0xf58a76 },
  { body: 0x4f76a3, fin: 0x9db6d4 },
  { body: 0xee8440, fin: 0xf7b480 }
];

const TAIL_PIVOT = [-0.372, 0.004, 0];
const PEDUNCLE = { pos: [-0.30, 0.004, 0], scale: [0.085, 0.050, 0.038] };

/* Fish body: a lofted teardrop along +X — rounded full head, widest girth just
   behind the head, then tapering smoothly to a slim tail root. */
function bodyGeometry(length, halfH, halfW) {
  const rings = 14, sides = 10;
  const xNose = length * 0.52, xTail = -length * 0.48;
  const girth = (u) => u >= 0.55
    ? Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2))
    : 0.22 + 0.78 * Math.sin((u / 0.55) * Math.PI / 2);
  const pos = [], idx = [];
  for (let i = 1; i < rings; i++) {
    const u = i / rings;
    const x = xTail + (xNose - xTail) * u;
    const g = girth(u);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      pos.push(x, Math.sin(a) * halfH * g, Math.cos(a) * halfW * g);
    }
  }
  for (let i = 0; i < rings - 2; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      const c = (i + 1) * sides + j, d = (i + 1) * sides + (j + 1) % sides;
      idx.push(a, c, b, b, c, d);
    }
  }
  const nose = pos.length / 3; pos.push(xNose, 0, 0);
  const tail = pos.length / 3; pos.push(xTail, 0, 0);
  const last = (rings - 2) * sides;
  for (let j = 0; j < sides; j++) {
    idx.push(nose, last + (j + 1) % sides, last + j);
    idx.push(tail, (j + 1) % sides, j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* Centred, softly bevelled fin sheet extruded from a 2D outline. */
function finGeometry(shape, { depth, bevelThickness, bevelSize, bevelSegments, curveSegments }) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness, bevelSize, bevelSegments, curveSegments
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/* Forked fan tail: a slim, thin-finned sheet in the vertical XY plane. The
   narrow root reaches forward into the peduncle so the fin grows out of the
   body instead of meeting it at a point. */
function tailGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.075, 0.012);
  s.quadraticCurveTo(0.02, 0.04, -0.045, 0.06);
  s.quadraticCurveTo(-0.10, 0.078, -0.155, 0.082);
  s.quadraticCurveTo(-0.125, 0.045, -0.095, 0.0);
  s.quadraticCurveTo(-0.125, -0.045, -0.155, -0.082);
  s.quadraticCurveTo(-0.10, -0.078, -0.045, -0.06);
  s.quadraticCurveTo(0.02, -0.04, 0.075, -0.012);
  s.closePath();
  return finGeometry(s, {
    depth: 0.01, bevelThickness: 0.0035, bevelSize: 0.003,
    bevelSegments: 2, curveSegments: 8
  });
}

/* Rounded dorsal fin that leans back over the middle of the back. */
function dorsalGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.11, 0);
  s.quadraticCurveTo(0.05, 0.075, -0.04, 0.075);
  s.quadraticCurveTo(-0.10, 0.055, -0.13, 0);
  s.closePath();
  return finGeometry(s, {
    depth: 0.024, bevelThickness: 0.009, bevelSize: 0.008,
    bevelSegments: 2, curveSegments: 6
  });
}

/* Small side fin, root at the origin, fanning back and out. */
function pectoralGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(-0.02, 0.05, -0.10, 0.05);
  s.quadraticCurveTo(-0.085, 0.01, -0.02, -0.015);
  s.closePath();
  return finGeometry(s, {
    depth: 0.016, bevelThickness: 0.006, bevelSize: 0.006,
    bevelSegments: 1, curveSegments: 5
  });
}

export function createFishSchool({ scene, mat }) {
  const { rr } = createRng(20270105);
  const school = new THREE.Group();
  school.name = 'fish-school';
  scene.add(school);

  const bodyGeo = bodyGeometry(0.70, 0.11, 0.085);
  const tailGeo = tailGeometry();
  const dorsalGeo = dorsalGeometry();
  const pectoralGeo = pectoralGeometry();
  const peduncleGeo = new THREE.SphereGeometry(1, 12, 8);
  const eyeGeo = new THREE.SphereGeometry(0.026, 10, 8);
  const eyeMat = mat(0x2b2a30, 0.3);

  const fish = LANES.map((lane, i) => {
    const tint = TINTS[i % TINTS.length];
    const root = new THREE.Group();
    root.position.set(lane.cx + lane.rx, lane.y, lane.cz);

    const bodyMat = mat(tint.body, 0.58);
    const finMat = mat(tint.fin, 0.82);

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.receiveShadow = true;
    root.add(body);

    // Rounded tail stalk (peduncle) bridging the body tip and the fin.
    const peduncle = new THREE.Mesh(peduncleGeo, bodyMat);
    peduncle.position.fromArray(PEDUNCLE.pos);
    peduncle.scale.fromArray(PEDUNCLE.scale);
    peduncle.receiveShadow = true;
    root.add(peduncle);

    const dorsal = new THREE.Mesh(dorsalGeo, finMat);
    dorsal.position.set(-0.03, 0.072, 0);
    root.add(dorsal);

    const tailPivot = new THREE.Group();
    tailPivot.position.fromArray(TAIL_PIVOT);
    tailPivot.add(new THREE.Mesh(tailGeo, finMat));
    root.add(tailPivot);

    for (const sz of [-1, 1]) {
      const fin = new THREE.Mesh(pectoralGeo, finMat);
      fin.position.set(0.10, -0.015, sz * 0.068);
      fin.rotation.set(sz * 1.15, 0, -0.32);
      root.add(fin);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0.245, 0.032, sz * 0.056);
      root.add(eye);
    }

    root.scale.setScalar(rr(0.90, 1.04));
    school.add(root);

    return {
      root, tail: tailPivot, omega: lane.speed / ((lane.rx + lane.rz) * 0.5),
      cx: lane.cx, cz: lane.cz, rx: lane.rx, rz: lane.rz, y: lane.y,
      dir: lane.dir, phase: lane.phase,
      wag: 4.6 + lane.speed * 3.2, bob: rr(0.7, 1.0)
    };
  });

  function update(now) {
    const t = now / 1000;
    for (const f of fish) {
      const theta = f.phase + f.dir * f.omega * t;
      const sinT = Math.sin(theta), cosT = Math.cos(theta);
      const swing = Math.sin(t * f.wag + f.phase);
      f.root.position.set(
        f.cx + f.rx * cosT,
        f.y + Math.sin(t * f.bob + f.phase * 2) * 0.018,
        f.cz + f.rz * sinT
      );
      f.root.rotation.y =
        Math.atan2(-f.dir * f.rz * cosT, -f.dir * f.rx * sinT) + swing * 0.06;
      f.tail.rotation.y = swing * 0.44;
    }
  }

  update(0);
  return { update, group: school };
}
