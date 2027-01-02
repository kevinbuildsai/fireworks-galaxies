import * as THREE from 'three';
import { createRng } from '../runtime/rng.js';
import { createStage } from '../runtime/stage.js';
import { createBuildTools } from '../runtime/build.js';
import { createLightRig } from '../runtime/lights.js';
import { createModeController } from '../runtime/mode.js';
import { createNavigation } from '../runtime/navigation.js';
import { startRenderLoop } from '../runtime/loop.js';
import { extrudeUpGeometry } from '../runtime/geometry.js';
import { createFishSchool } from './stone-bridge-fish.js';

/* ---------------------------------------------------------------------------
   Stage, seeded variation, build tools
--------------------------------------------------------------------------- */
const DAY_BG = 0xf6d9df, EVE_BG = 0x6d5a86;
const stage = createStage({
  background: DAY_BG,
  fog: [80, 200],
  cameraFar: 200,
  exposure: 0.72,
  floor: { size: 240, y: -0.41, color: 0x7a6d8d, opacity: 0.26 },
  controls: { minDistance: 3.2, maxDistance: 130 }
});
const { renderer, scene, camera, controls, floorMat } = stage;
const { rbox, mat, addMesh, instanced } = createBuildTools(scene);
const { rr, pick, jitter } = createRng(20270102);

const WHITE_MAT = mat(0xffffff, 0.91);
const SOFT_MAT = mat(0xffffff, 0.82);

const C = {
  stone: [0xd4cabd, 0xc4b9aa, 0xe0d8ca, 0xb7ac9e],
  stoneDark: 0x9f9488,
  cream: 0xf0e6d2,
  creamPale: 0xf6ecdc,
  damp: 0x8b9390,
  dampDark: 0x747e7c,
  grass: 0x86c96a,
  grassLight: 0x9cdb7c,
  grassDeep: 0x6fb458,
  soil: 0x9a6845,
  soilDark: 0x7d5236,
  water: 0x3ba7ae,
  waterLight: 0x7dd0d3,
  wood: 0x9f6a42,
  woodLight: 0xb57e52,
  woodDark: 0x724a30,
  white: 0xf6f1e8,
  pink: 0xf08cae,
  pinkDeep: 0xdf759b,
  lavender: 0x8e72c7,
  lavenderDeep: 0x7459b6,
  raspberry: 0xd24c64,
  leaf: 0x6ab854,
  leafDeep: 0x549e45,
  iron: 0x44434f,
  reed: 0x76b85b,
  cattail: 0x8b5d3e,
  dragon: [0x74c6dc, 0xf09ab6, 0xf2cb70, 0x9cd8b0]
};

/* ---------------------------------------------------------------------------
   LIGHT — 5 sun lights + 6 sky lights, all casting soft shadows
--------------------------------------------------------------------------- */
const SUN_POS = [
  [-8.0, 13.5, 9.0], [-6.0, 14.8, 10.5], [-9.5, 12.4, 7.5],
  [-7.0, 15.5, 8.0], [-4.8, 13.0, 11.2]
];
const SKY_POS = [
  [0.0, 19.0, 0.0], [11.0, 10.5, 4.0], [-11.0, 10.0, -4.0],
  [4.0, 9.5, -11.0], [-4.0, 9.5, 11.0], [10.5, 7.5, -9.5]
];
const {
  keyLights: sunLights,
  skyLights,
  hemisphere: hemi
} = createLightRig(scene, {
  key: { positions: SUN_POS, color: 0xfff0da, intensity: 3.5, radius: 6.5, mapSize: 1024 },
  sky: { positions: SKY_POS, color: 0xdbe8ff, intensity: 2.0, radius: 8.0, mapSize: 768 },
  hemi: { skyColor: 0xfff8f0, groundColor: 0xe8dce6, intensity: 0.72 },
  shadow: { left: -11.5, right: 11.5, top: 11.5, bottom: -11.5, near: 1, far: 42, bias: -0.00055, normalBias: 0.022 }
});

/* ---------------------------------------------------------------------------
   Island: square grass layer + smaller soil layer, river channel cut through both
--------------------------------------------------------------------------- */
const ISLAND = 7.5, CH = 1.5, CORNER = 2.2;
function bankShape(side, shrink){
  const out = ISLAND - shrink;
  const r = CORNER - shrink * 0.5;
  const s = new THREE.Shape();
  if (side < 0){
    s.moveTo(-CH, -out);
    s.lineTo(-out + r, -out);
    s.quadraticCurveTo(-out, -out, -out, -out + r);
    s.lineTo(-out, out - r);
    s.quadraticCurveTo(-out, out, -out + r, out);
    s.lineTo(-CH, out);
    s.closePath();
  } else {
    s.moveTo(CH, -out);
    s.lineTo(CH, out);
    s.lineTo(out - r, out);
    s.quadraticCurveTo(out, out, out, out - r);
    s.lineTo(out, -out + r);
    s.quadraticCurveTo(out, -out, out - r, -out);
    s.closePath();
  }
  return s;
}
const grassMat = mat(C.grass, 0.94), soilMat = mat(C.soil, 0.96);
[-1, 1].forEach(side => {
  addMesh(extrudeUpGeometry(bankShape(side, 0), 0.90, 0.15, 0.15, 12), grassMat, 0, 0.50, 0);
  addMesh(extrudeUpGeometry(bankShape(side, 0.28), 0.85, 0.12, 0.12, 12), soilMat, 0, -0.41, 0);
});

/* River bed, chunky resin water slab, sloping grassy banks */
addMesh(rbox(3.06, 0.36, 15.0, 0.10, 3), mat(0x4f9a9c, 0.98), 0, 0.72, 0);
// small pebbles on the bed, visible through the resin
const pebbleRng = createRng(20270106);
const pebbleEntries = [];
for (let z = -6.9; z < 7.0; z += pebbleRng.rr(0.7, 1.25)){
  pebbleEntries.push({
    p: [pebbleRng.rr(-1.15, 1.15), 0.915, z],
    r: [0, pebbleRng.rr(0, 3), 0],
    s: [pebbleRng.rr(0.7, 1.4), pebbleRng.rr(0.8, 1.2), pebbleRng.rr(0.7, 1.4)],
    c: pebbleRng.jitter(pebbleRng.pick([...C.stone, C.damp, C.waterLight]), 0.03)
  });
}
instanced(rbox(0.16, 0.055, 0.13, 0.026, 2), WHITE_MAT, pebbleEntries, scene, false);
// semi-transparent resin slab so the river bed and the fish show through
const waterMat = new THREE.MeshStandardMaterial({
  color: C.waterLight, roughness: 0.24, metalness: 0.02,
  transparent: true, opacity: 0.36, depthWrite: false
});
addMesh(rbox(3.04, 0.40, 15.0, 0.12, 3), waterMat, 0, 1.10, 0);
const fishSchool = createFishSchool({ scene, rbox, mat });
// gentle grass slopes down to the water on both sides, running front-to-back
[-1, 1].forEach(side => {
  const slope = new THREE.Shape();
  slope.moveTo(0, 0);
  slope.lineTo(-side * 0.26, 0);
  slope.lineTo(-side * 0.26, 0.40);
  slope.lineTo(0, 0.07);
  slope.closePath();
  const g = new THREE.ExtrudeGeometry(slope, {
    depth: 14.9, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2
  });
  addMesh(g, grassMat, side * 1.50, 1.30, -7.45);
});

/* ---------------------------------------------------------------------------
   BRIDGE CORE — real semicircular arch hole + real oculus hole
--------------------------------------------------------------------------- */
const SY = 1.05;         // arch springing line
const R_IN = 1.72;       // arch barrel inner radius
const R_BARREL = 2.00;   // arch barrel outer radius
const R_CORE = 1.98;     // core arch boundary
const R_VOUS = 2.30;     // arch ring outer radius
const BRIDGE_HALF = 3.20;
const DECK_BOT = 3.85, DECK_TOP = 4.21;
const OC_Y = 3.55, OC_R = 0.18;

function bridgeCoreShape(){
  const s = new THREE.Shape();
  s.moveTo(-BRIDGE_HALF, 0.95);
  s.lineTo(-R_CORE, 0.95);
  s.lineTo(-R_CORE, SY);
  s.absarc(0, SY, R_CORE, Math.PI, 0, true);
  s.lineTo(R_CORE, 0.95);
  s.lineTo(BRIDGE_HALF, 0.95);
  s.lineTo(BRIDGE_HALF, DECK_BOT);
  s.lineTo(-BRIDGE_HALF, DECK_BOT);
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, OC_Y, OC_R, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}
const coreGeo = new THREE.ExtrudeGeometry(bridgeCoreShape(), {
  depth: 2.32, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02,
  bevelSegments: 2, curveSegments: 28
});
coreGeo.translate(0, 0, -1.16);
addMesh(coreGeo, mat(0xb8afa4, 0.96), 0, 0, 0);

/* ---------------------------------------------------------------------------
   PART 1 — ARCH
   3 elements: Arch ring / Spandrel walls / Arch barrel
--------------------------------------------------------------------------- */
function wedgeGeom(rIn, rOut, ang0, ang1, depth, bevel = 0.028){
  const s = new THREE.Shape();
  s.moveTo(Math.cos(ang0) * rIn, Math.sin(ang0) * rIn);
  s.lineTo(Math.cos(ang0) * rOut, Math.sin(ang0) * rOut);
  s.absarc(0, 0, rOut, ang0, ang1, false);
  s.lineTo(Math.cos(ang1) * rIn, Math.sin(ang1) * rIn);
  s.absarc(0, 0, rIn, ang1, ang0, true);
  s.closePath();
  const d = depth - bevel * 2;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 5
  });
  g.translate(0, 0, -d / 2);
  return g;
}

// 1.1 Arch ring — 21 wedge-shaped voussoirs, alternating proud, recessed joints
const N_VOUS = 21, STEP = Math.PI / N_VOUS;
const vousGeom = wedgeGeom(R_BARREL - 0.14, R_VOUS, 0, STEP * 0.97, 2.66, 0.032);
const vousEntries = [];
for (let i = 0; i < N_VOUS; i++){
  if (i === 10) continue; // keystone
  const proud = (i % 2 === 0) ? 1.045 : 1.0;
  vousEntries.push({
    p: [0, SY, 0],
    r: [0, 0, i * STEP + rr(-0.003, 0.003)],
    s: [rr(0.985, 1.015), rr(0.99, 1.02), proud],
    c: jitter(pick(C.stone), 0.018)
  });
}
instanced(vousGeom, WHITE_MAT, vousEntries);

// Keystone: larger, cream, with small round boss on the front
const keyGeom = wedgeGeom(R_BARREL - 0.14, R_VOUS + 0.11, -STEP * 0.62, STEP * 0.62, 2.80, 0.035);
addMesh(keyGeom, mat(C.cream, 0.88), 0, SY, 0, 0, 0, Math.PI / 2);
const keyBoss = new THREE.DodecahedronGeometry(0.135, 2);
addMesh(keyBoss, mat(C.creamPale, 0.85), 0, SY + (R_BARREL + R_VOUS) * 0.5, 1.43, 0, 0, 0)
  .scale.set(1, 1, 0.62);

// Impost bands at springing line on both faces
[-1, 1].forEach(sx => [-1, 1].forEach(sz => {
  addMesh(rbox(0.96, 0.22, 0.17, 0.06, 3), mat(C.stone[2], 0.9), sx * (R_IN + 0.38), SY + 0.02, sz * 1.36);
}));

// 1.2 Spandrel walls — coursed blocks following the arch curve + oculus rims
const ashlarEntries = [];
const ROWH = 0.285;
function clippedSpan(x0, x1, y0, y1){
  // keep the parts of [x0,x1] that lie outside the arch ring; conservative at y0
  const dy = y0 - SY;
  let cut = 0;
  if (dy < R_VOUS + 0.05){
    const inner = Math.abs(dy) < R_VOUS + 0.05 ? Math.sqrt(Math.max(0, (R_VOUS + 0.05) ** 2 - dy * dy)) : 0;
    cut = inner + 0.02;
  }
  const spans = [];
  if (x1 <= -cut || x0 >= cut){
    spans.push([x0, x1]);
  } else {
    if (x0 < -cut) spans.push([x0, -cut]);
    if (x1 > cut) spans.push([cut, x1]);
  }
  return spans.filter(sp => sp[1] - sp[0] > 0.10);
}
let courseIdx = 0;
for (let y0 = 1.18; y0 < DECK_BOT - 0.02; y0 += ROWH){
  const y1 = Math.min(y0 + ROWH, DECK_BOT);
  const yc = (y0 + y1) / 2;
  let x = -BRIDGE_HALF + (courseIdx % 2 ? rr(0.18, 0.34) : 0.02);
  while (x < BRIDGE_HALF - 0.06){
    const w = rr(0.46, 0.78);
    const x0 = Math.max(-BRIDGE_HALF, x), x1 = Math.min(BRIDGE_HALF, x + w - 0.024);
    let spans = clippedSpan(x0, x1, y0, y1);
    // oculus cut-out in the top courses
    if (yc + ROWH / 2 > OC_Y - OC_R - 0.04){
      const dyO = Math.abs(yc - OC_Y);
      const ocCut = dyO < OC_R + 0.05 ? Math.sqrt(Math.max(0, (OC_R + 0.05) ** 2 - dyO * dyO)) : 0;
      if (ocCut > 0){
        const next = [];
        spans.forEach(sp => {
          if (sp[1] <= -ocCut || sp[0] >= ocCut) next.push(sp);
          else {
            if (sp[0] < -ocCut) next.push([sp[0], -ocCut]);
            if (sp[1] > ocCut) next.push([ocCut, sp[1]]);
          }
        });
        spans = next.filter(sp => sp[1] - sp[0] > 0.10);
      }
    }
    spans.forEach(sp => {
      const ww = sp[1] - sp[0], cx = (sp[0] + sp[1]) / 2;
      const isHeader = (courseIdx * 7 + Math.floor(cx * 3)) % 11 === 0;
      const col = isHeader ? C.stoneDark : pick(C.stone);
      [-1, 1].forEach(sz => ashlarEntries.push({
        p: [cx, yc, sz * 1.24 + rr(-0.008, 0.008)],
        r: [rr(-0.008, 0.008), rr(-0.012, 0.012), rr(-0.006, 0.006)],
        s: [ww / 0.62, (y1 - y0 - 0.024) / 0.265, 1],
        c: jitter(col, 0.016)
      }));
    });
    x += w;
  }
  courseIdx++;
}
// End faces of the bridge body (ashlar wrapping the two ends)
for (let y0 = 1.20; y0 < DECK_BOT - 0.02; y0 += ROWH){
  const yc = y0 + ROWH / 2;
  let z = -1.15 + ((Math.round(y0 / ROWH) % 2) ? 0.22 : 0);
  while (z < 1.12){
    const w = rr(0.44, 0.68);
    const z0 = Math.max(-1.15, z), z1 = Math.min(1.15, z + w - 0.024);
    if (z1 - z0 > 0.12){
      [-1, 1].forEach(sx => {
        const col = (Math.round(yc * 10) + Math.round(z * 5)) % 9 === 0 ? C.stoneDark : pick(C.stone);
        ashlarEntries.push({
          p: [sx * 3.24, yc, (z0 + z1) / 2],
          r: [0, rr(-0.01, 0.01), rr(-0.006, 0.006)],
          s: [0.9, (ROWH - 0.024) / 0.265, (z1 - z0) / 0.56],
          c: jitter(col, 0.016)
        });
      });
    }
    z += w;
  }
}
// Corner quoins: larger alternating blocks at the four corners
[-1, 1].forEach(sx => [-1, 1].forEach(sz => {
  for (let i = 0; i < 7; i++){
    const y = 1.34 + i * 0.36;
    const longX = i % 2 === 0;
    addMesh(rbox(longX ? 0.54 : 0.36, 0.32, longX ? 0.34 : 0.52, 0.055, 3),
      mat(i % 3 === 0 ? C.cream : C.stone[1], 0.9),
      sx * (3.17 - (longX ? 0.06 : 0)), y, sz * (1.27 - (longX ? 0 : 0.06)));
  }
}));
instanced(rbox(0.62, 0.265, 0.17, 0.045, 3), WHITE_MAT, ashlarEntries);

// Oculus: open hole through the core + chunky stone rim on both faces
const oculusTube = new THREE.CylinderGeometry(OC_R, OC_R, 2.42, 20, 1, true);
oculusTube.rotateX(Math.PI / 2);
addMesh(oculusTube, mat(0x6f665d, 0.98, { side: THREE.DoubleSide }), 0, OC_Y, 0);
const rimEntries = [];
for (let k = 0; k < 10; k++){
  const a = (k / 10) * Math.PI * 2;
  [-1, 1].forEach(sz => rimEntries.push({
    p: [Math.cos(a) * (OC_R + 0.058), OC_Y + Math.sin(a) * (OC_R + 0.058), sz * 1.29],
    r: [0, 0, a + Math.PI / 2],
    s: [1, 1, 1],
    c: jitter(C.creamPale, 0.01)
  }));
}
const oculusRimMat = SOFT_MAT.clone();
instanced(rbox(0.13, 0.11, 0.14, 0.04, 3), oculusRimMat, rimEntries);

// 1.3 Arch barrel — thick radial segments with recessed grooves + damp band
const barrelGeom = wedgeGeom(R_IN, R_BARREL, 0, STEP * 0.975, 2.54, 0.025);
const barrelEntries = [];
for (let i = 0; i < N_VOUS; i++){
  const low = i <= 2 || i >= N_VOUS - 3;
  barrelEntries.push({
    p: [0, SY, 0], r: [0, 0, i * STEP],
    s: [1, 1, 1],
    c: low ? jitter(0x939b98, 0.015) : jitter(0xb5b0a7, 0.018)
  });
}
instanced(barrelGeom, WHITE_MAT, barrelEntries);

/* ---------------------------------------------------------------------------
   PART 3 — STONEWORK body details (foundation, damp band, weep hole, wing walls)
--------------------------------------------------------------------------- */
// Foundation: two tight rows of rounded boulders all around the bridge, below waterline
const boulderEntries = [];
function addBoulder(x, y, z, sx = 1){
  boulderEntries.push({
    p: [x + rr(-0.02, 0.02), y + rr(-0.02, 0.02), z + rr(-0.02, 0.02)],
    r: [rr(-0.12, 0.12), rr(-0.4, 0.4), rr(-0.12, 0.12)],
    s: [rr(0.88, 1.12) * sx, rr(0.85, 1.12), rr(0.88, 1.12)],
    c: jitter(pick(C.stone), 0.025)
  });
}
const boulderGeo = new THREE.DodecahedronGeometry(0.19, 1);
for (let row = 0; row < 2; row++){
  const y = 1.22 + row * 0.27, zOff = 1.44 - row * 0.10;
  [-1, 1].forEach(sz => {
    for (let x = -BRIDGE_HALF; x <= BRIDGE_HALF; x += 0.33){
      if (Math.abs(x) < R_IN + 0.06) continue; // keep the arch opening clear
      addBoulder(x, y, sz * zOff);
    }
  });
  [-1, 1].forEach(sx => {
    for (let z = -1.30; z <= 1.30; z += 0.33) addBoulder(sx * (BRIDGE_HALF + 0.05 - row * 0.08), y, z);
  });
}
instanced(boulderGeo, WHITE_MAT, boulderEntries);

// Darker damp band exactly where the stone meets the water
[-1, 1].forEach(sz => [-1, 1].forEach(sx => {
  const len = BRIDGE_HALF - R_IN - 0.04;
  addMesh(rbox(len, 0.19, 0.14, 0.05, 3), mat(C.dampDark, 0.95),
    sx * (R_IN + 0.04 + len / 2), 1.28, sz * 1.34);
}));
[-1, 1].forEach(sx => addMesh(rbox(0.14, 0.19, 2.55, 0.05, 3), mat(C.dampDark, 0.95), sx * 3.22, 1.28, 0));

// Small rounded weep hole low in the front face
addMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 14), mat(0x6d6761, 1), 2.72, 1.74, 1.33, Math.PI / 2);
addMesh(rbox(0.24, 0.24, 0.07, 0.06, 3), mat(C.stone[2], 0.9), 2.72, 1.74, 1.33);
addMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.10, 14), mat(0x6d6761, 1), 2.72, 1.74, 1.36, Math.PI / 2);

// Wing walls: splayed ~30 degrees, tying into the banks, with coping following the flare
function wingWall(sx, sz){
  const startX = sx * 1.62, startZ = sz * 1.38;
  const angle = sz * 0.51 * sx; // rotation about Y of the wall direction
  const dirX = sx * Math.sin(0.51), dirZ = sz * Math.cos(0.51);
  const len = 2.05, segs = 4;
  for (let i = 0; i < segs; i++){
    const t = (i + 0.5) / segs;
    const cx = startX + dirX * len * t, cz = startZ + dirZ * len * t;
    const h = 1.00 - t * 0.34;
    const w = 0.40;
    addMesh(rbox(w, h, len / segs + 0.03, 0.055, 3),
      mat(C.stone[(i + (sx > 0 ? 1 : 0)) % 4], 0.92),
      cx, 1.70 + h / 2 - 0.06, cz, 0, angle, 0);
    addMesh(rbox(w + 0.09, 0.12, len / segs + 0.02, 0.045, 3),
      mat(C.cream, 0.9), cx, 1.70 + h + 0.00, cz, 0, angle, 0);
  }
}
[-1, 1].forEach(sx => [-1, 1].forEach(sz => wingWall(sx, sz)));

/* ---------------------------------------------------------------------------
   PART 2 — DECK
--------------------------------------------------------------------------- */
// Paving base
addMesh(rbox(6.44, 0.22, 2.66, 0.09, 3), mat(C.stone[3], 0.94), 0, 3.96, 0);
// Cobbles: 9 rows across the deck, pale worn path down the middle
const cobbleEntries = [];
const cobbleGeo = rbox(0.34, 0.145, 0.28, 0.055, 3);
const ROWS_Z = 9;
for (let rz = 0; rz < ROWS_Z; rz++){
  const z = -1.12 + rz * (2.24 / (ROWS_Z - 1));
  const worn = Math.abs(z) < 0.52;
  let x = -3.12 + (rz % 2 ? 0.16 : 0);
  while (x < 3.10){
    const w = rr(0.29, 0.38);
    const cx = x + w / 2;
    if (cx < 3.14){
      cobbleEntries.push({
        p: [cx, 4.14 + rr(-0.006, 0.006), z + rr(-0.012, 0.012)],
        r: [rr(-0.02, 0.02), rr(-0.055, 0.055), rr(-0.02, 0.02)],
        s: [w / 0.34, rr(0.94, 1.06), rr(0.95, 1.05)],
        c: jitter(worn ? pick([C.cream, C.creamPale, C.stone[2]]) : pick(C.stone), 0.018)
      });
    }
    x += w + 0.022;
  }
}
instanced(cobbleGeo, WHITE_MAT, cobbleEntries);

// Kerb stones standing slightly taller than the paving
[-1, 1].forEach(sz => {
  for (let x = -2.85; x <= 2.85; x += 0.72){
    addMesh(rbox(0.70, 0.18, 0.20, 0.055, 3), mat(jitter(pick(C.stone), 0.012), 0.92),
      x, 4.22, sz * 1.26);
  }
});

// Parapets: low chunky walls, recessed panels, rounded balusters, coping
[-1, 1].forEach(sz => {
  addMesh(rbox(6.24, 0.14, 0.24, 0.05, 3), mat(C.stone[1], 0.94), 0, 4.38, sz * 1.28);
  const balEntries = [];
  for (let x = -2.76; x <= 2.76; x += 0.46){
    balEntries.push({
      p: [x + rr(-0.008, 0.008), 4.75, sz * 1.29],
      r: [0, rr(-0.03, 0.03), rr(-0.02, 0.02)],
      s: [rr(0.94, 1.06), rr(0.96, 1.04), 1],
      c: jitter(pick(C.stone), 0.016)
    });
    if (x < 2.70){
      addMesh(rbox(0.32, 0.48, 0.10, 0.04, 3), mat(C.cream, 0.94), x + 0.23, 4.75, sz * 1.23);
    }
  }
  instanced(rbox(0.19, 0.60, 0.21, 0.075, 3), WHITE_MAT, balEntries);
  for (let x = -2.80; x <= 2.80; x += 0.80){
    addMesh(rbox(0.78, 0.17, 0.34, 0.065, 3), mat(jitter(pick(C.stone), 0.012), 0.9),
      x + 0.02, 5.11, sz * 1.29);
  }
});

// Newel posts at the four corners: stepped cap + squashed rounded ball finial
const finialGeo = new THREE.DodecahedronGeometry(0.165, 2);
[-1, 1].forEach(sx => [-1, 1].forEach(sz => {
  const x = sx * 3.08, z = sz * 1.30;
  addMesh(rbox(0.42, 0.96, 0.42, 0.09, 4), mat(C.stone[2], 0.9), x, 4.80, z);
  addMesh(rbox(0.52, 0.13, 0.52, 0.055, 3), mat(C.cream, 0.9), x, 5.34, z);
  addMesh(rbox(0.40, 0.11, 0.40, 0.05, 3), mat(C.stone[1], 0.9), x, 5.45, z);
  const f = addMesh(finialGeo, mat(C.creamPale, 0.85), x, 5.60, z);
  f.scale.set(1.0, 0.76, 1.0);
}));

/* ---------------------------------------------------------------------------
   PART 4 — APPROACH: steps, lamp posts, planters
--------------------------------------------------------------------------- */
// Smooth, strongly rounded grassy approach mounds at both ends so the two steps reach the ground
function roundedRectRing(cx, cz, w, d, r, segs){
  const pts = [];
  const hw = w / 2 - r, hd = d / 2 - r;
  const corners = [
    [cx + hw, cz + hd, 0], [cx - hw, cz + hd, Math.PI / 2],
    [cx - hw, cz - hd, Math.PI], [cx + hw, cz - hd, Math.PI * 1.5]
  ];
  corners.forEach(([ox, oz, a0]) => {
    for (let i = 0; i <= segs; i++){
      const a = a0 + (i / segs) * (Math.PI / 2);
      pts.push([ox + Math.cos(a) * r, oz + Math.sin(a) * r]);
    }
  });
  return pts;
}
function grassMound(cx, cz, w0, d0, r0, w1, d1, r1, h){
  const rings = 14, segs = 6, per = 4 * (segs + 1);
  const pos = [], idx = [];
  for (let j = 0; j <= rings; j++){
    const t = j / rings;
    // ease-out so the slope is gentle at the base and rounds softly into the flat top
    const e = 1 - Math.pow(1 - t, 1.35);
    const w = w0 + (w1 - w0) * e, d = d0 + (d1 - d0) * e, r = r0 + (r1 - r0) * e;
    const y = 1.70 + h * t;
    roundedRectRing(cx, cz, w, d, r, segs).forEach(p => pos.push(p[0], y, p[1]));
  }
  for (let j = 0; j < rings; j++){
    for (let i = 0; i < per; i++){
      const a0 = j * per + i, b0 = j * per + (i + 1) % per;
      const a1 = (j + 1) * per + i, b1 = (j + 1) * per + (i + 1) % per;
      idx.push(a0, a1, b0, b0, a1, b1);
    }
  }
  const top = pos.length / 3;
  pos.push(cx, 1.70 + h, cz);
  for (let i = 0; i < per; i++){
    idx.push(top, rings * per + (i + 1) % per, rings * per + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  addMesh(g, grassMat, 0, 0, 0);
}
[-1, 1].forEach(sx => grassMound(sx * 4.15, 0, 3.00, 3.40, 0.62, 1.80, 2.20, 0.42, 1.60));

// Two stone steps down at each end, treads overhanging risers, with low cheek walls
[-1, 1].forEach(sx => {
  // riser 1 (top 3.755), riser 2 (top 3.30 = mound top)
  addMesh(rbox(0.60, 0.46, 2.26, 0.055, 3), mat(C.stone[1], 0.93), sx * 3.48, 3.525, 0);
  addMesh(rbox(0.66, 0.13, 2.38, 0.055, 3), mat(C.cream, 0.9), sx * 3.48, 3.69, 0);
  addMesh(rbox(0.60, 0.18, 2.26, 0.055, 3), mat(C.stone[2], 0.93), sx * 4.08, 3.21, 0);
  addMesh(rbox(0.66, 0.12, 2.38, 0.055, 3), mat(C.cream, 0.9), sx * 4.08, 3.24, 0);
  [-1, 1].forEach(sz => {
    addMesh(rbox(1.42, 0.30, 0.22, 0.06, 3), mat(C.stone[3], 0.93), sx * 3.78, 3.52, sz * 1.19);
    addMesh(rbox(1.42, 0.10, 0.28, 0.045, 3), mat(C.cream, 0.9), sx * 3.78, 3.70, sz * 1.19);
  });
});

// Lamp posts on the front parapet coping, one near each end
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xffdfa6, emissive: 0xffb254, emissiveIntensity: 0.40, roughness: 0.42, metalness: 0
});
const lanternLights = [];
[-2.35, 2.35].forEach(x => {
  const z = 1.29;
  addMesh(rbox(0.30, 0.14, 0.30, 0.05, 3), mat(C.iron, 0.8), x, 5.265, z);
  addMesh(rbox(0.17, 0.88, 0.17, 0.06, 3), mat(C.iron, 0.78), x, 5.78, z);
  addMesh(rbox(0.44, 0.10, 0.38, 0.04, 3), mat(C.iron, 0.8), x, 6.20, z);
  addMesh(rbox(0.30, 0.38, 0.30, 0.09, 3), glassMat, x, 6.44, z);
  // dark chunky metal frame around the glowing glass
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    addMesh(rbox(0.055, 0.42, 0.055, 0.02, 2), mat(C.iron, 0.75), x + sx * 0.145, 6.44, z + sz * 0.145);
  }));
  addMesh(rbox(0.40, 0.10, 0.40, 0.045, 3), mat(C.iron, 0.8), x, 6.67, z);
  const cap = addMesh(new THREE.DodecahedronGeometry(0.09, 1), mat(C.iron, 0.8), x, 6.78, z);
  cap.scale.set(1, 0.8, 1);
  const pl = new THREE.PointLight(0xffb45e, 0.15, 11.0, 2);
  pl.position.set(x, 6.44, z);
  scene.add(pl);
  lanternLights.push(pl);
});

// Planters: two wooden boxes on the parapet, one on each side, with 12+ lavender each
const lavenderStem = rbox(0.075, 0.22, 0.075, 0.028, 2);
function planter(side, x){
  const z = side * 1.52, y = 5.03;
  addMesh(rbox(1.04, 0.32, 0.34, 0.065, 3), mat(C.wood, 0.9), x, y, z);
  addMesh(rbox(1.10, 0.08, 0.40, 0.035, 3), mat(C.woodLight, 0.9), x, y + 0.17, z);
  // two wooden brackets under each box
  [-0.36, 0.36].forEach(dx => {
    addMesh(rbox(0.09, 0.30, 0.10, 0.035, 2), mat(C.woodDark, 0.92),
      x + dx, y - 0.22, side * 1.36, side * 0.45, 0, 0);
  });
  // greenery + 16 lavender blooms
  const greens = [], blooms = [];
  for (let i = 0; i < 16; i++){
    const bx = x + rr(-0.42, 0.42), bz = z + rr(-0.10, 0.10);
    const by = 5.21;
    greens.push({ p: [bx, by, bz], r: [0, rr(0, 3), 0], s: [rr(0.8, 1.4), rr(0.7, 1.2), rr(0.8, 1.4)], c: jitter(i % 2 ? C.leaf : C.leafDeep, 0.02) });
    blooms.push({
      p: [bx + rr(-0.03, 0.03), by + rr(0.13, 0.22), bz + rr(-0.03, 0.03)],
      r: [rr(-0.15, 0.15), rr(0, 3), rr(-0.15, 0.15)],
      s: [rr(0.85, 1.15), rr(0.9, 1.35), rr(0.85, 1.15)],
      c: jitter(i % 6 === 0 ? C.raspberry : (i % 2 ? C.lavender : C.lavenderDeep), 0.02)
    });
  }
  instanced(lavenderStem, WHITE_MAT, greens);
  instanced(rbox(0.09, 0.16, 0.09, 0.035, 2), WHITE_MAT, blooms);
}
planter(1, 1.35);
planter(-1, -1.35);

/* ---------------------------------------------------------------------------
   PART 5 — RIVER: ripples, rowing boat, bank boulders, reeds, landing
--------------------------------------------------------------------------- */
// Ripple bars near the arch
[[-0.55, 1.78, 0.82], [0.45, -1.85, 0.72], [0.70, 2.32, 0.55], [-0.60, -2.40, 0.60]].forEach(([x, z, w]) => {
  addMesh(rbox(w, 0.065, 0.13, 0.03, 3), mat(C.waterLight, 0.45), x, 1.315, z, 0, rr(-0.12, 0.12), 0);
});

// Little wooden rowing boat with two chunky oars laid across it
const boat = new THREE.Group();
boat.position.set(0.10, 1.30, 3.70);
boat.rotation.y = -0.10;
function boatPart(geo, material, x, y, z, ry = 0){
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  boat.add(m); return m;
}
boatPart(rbox(0.62, 0.22, 1.26, 0.08, 3), mat(C.wood, 0.88), 0, 0.04, 0);
boatPart(rbox(0.44, 0.06, 1.06, 0.04, 3), mat(C.raspberry, 0.86), 0, 0.15, 0);
[-1, 1].forEach(sx => boatPart(rbox(0.08, 0.14, 1.32, 0.04, 3), mat(C.woodLight, 0.88), sx * 0.30, 0.14, 0));
boatPart(rbox(0.56, 0.13, 0.16, 0.05, 3), mat(C.woodLight, 0.88), 0, 0.14, 0.62);
boatPart(rbox(0.56, 0.13, 0.16, 0.05, 3), mat(C.woodLight, 0.88), 0, 0.14, -0.62);
boatPart(rbox(0.36, 0.07, 0.14, 0.03, 3), mat(C.woodDark, 0.9), 0, 0.20, 0.12);
[-1, 1].forEach(sx => {
  const oar = boatPart(rbox(0.10, 0.075, 1.18, 0.032, 3), mat(C.woodLight, 0.88), sx * 0.20, 0.27, 0.02, sx * 0.18);
  oar.rotation.x = 0.04;
  boatPart(rbox(0.16, 0.05, 0.28, 0.025, 2), mat(C.woodDark, 0.9), sx * 0.30, 0.25, -0.52, sx * 0.18);
});
scene.add(boat);

// Bank boulders set into the water edge
const bankBoulders = [];
[[-1.62, 5.1], [-1.68, 4.6], [-1.60, -3.4], [-1.65, -3.9], [1.62, 2.4],
 [1.66, 1.9], [1.60, -4.8], [1.66, -5.3], [-1.64, -0.2], [1.64, -0.4]].forEach(([x, z]) => {
  bankBoulders.push({
    p: [x, 1.48, z], r: [rr(-0.1, 0.1), rr(0, 3), rr(-0.1, 0.1)],
    s: [rr(0.85, 1.3), rr(0.7, 1.0), rr(0.9, 1.25)],
    c: jitter(pick(C.stone), 0.022)
  });
});
instanced(boulderGeo, WHITE_MAT, bankBoulders);

// Reeds & cattails: 3 chunky clumps
[[-1.70, 5.8], [1.70, -3.1], [-1.70, -5.5]].forEach(([cx, cz]) => {
  for (let i = 0; i < 5; i++){
    const x = cx + rr(-0.18, 0.18), z = cz + rr(-0.18, 0.18);
    const h = rr(0.48, 0.78);
    addMesh(rbox(0.075, h, 0.075, 0.03, 2), mat(C.reed, 0.94), x, 1.52 + h / 2, z, rr(-0.1, 0.1), 0, rr(-0.1, 0.1));
    if (i < 3) addMesh(rbox(0.10, 0.20, 0.10, 0.042, 2), mat(C.cattail, 0.95), x, 1.52 + h + 0.05, z);
  }
});

// Landing: flat rounded stepping stones from the steps toward the water + tiny plank landing
const STEPS_PATH = [
  [4.55, 2.45], [3.95, 2.95], [3.35, 3.45], [2.80, 4.00], [2.28, 4.45], [2.05, 5.55], [2.55, 6.45]
];
STEPS_PATH.forEach(([x, z], i) => {
  addMesh(rbox(rr(0.46, 0.58), 0.10, rr(0.40, 0.52), 0.045, 3),
    mat(jitter(C.stone[i % 4], 0.012), 0.92), x, 1.72, z, 0, rr(-0.25, 0.25), 0);
});
// tiny plank landing extending into the water
for (let i = 0; i < 3; i++){
  addMesh(rbox(0.72, 0.10, 0.22, 0.04, 3), mat(i % 2 ? C.woodLight : C.wood, 0.9),
    1.84 + i * 0.02, 1.37, 4.65 + i * 0.25);
}
[[1.62, 4.40], [2.14, 5.38]].forEach(([x, z]) => {
  addMesh(rbox(0.17, 0.68, 0.17, 0.065, 3), mat(C.woodDark, 0.92), x, 1.70, z);
  const cap = addMesh(new THREE.DodecahedronGeometry(0.10, 1), mat(C.woodLight, 0.9), x, 2.08, z);
  cap.scale.set(1, 0.78, 1);
});

/* ---------------------------------------------------------------------------
   SURROUNDINGS: trees, picket fence, bushes, flowers, tub, dragonflies
--------------------------------------------------------------------------- */
const trunkGeo = rbox(0.38, 1.02, 0.38, 0.14, 3);
const crownGeo = rbox(1.30, 1.10, 1.30, 0.46, 4);
const TREES = [
  [-5.55, -5.05, 1.12, 0], [-3.05, -5.80, 0.92, 1], [2.35, -5.85, 0.96, 0],
  [4.95, -5.10, 1.16, 1], [6.05, -2.45, 0.88, 0], [-6.00, -1.95, 0.94, 0],
  [-5.75, 2.65, 0.80, 1], [-5.95, 4.65, 0.76, 0]
];
TREES.forEach(([x, z, s, blossom], idx) => {
  const trunkH = 1.02 * s;
  addMesh(trunkGeo, mat(C.woodDark, 0.95), x, 1.70 + trunkH / 2 - 0.05, z,
    rr(-0.04, 0.04), rr(0, 3), rr(-0.04, 0.04)).scale.set(s, s, s);
  const baseCol = blossom ? pick([C.pink, C.pinkDeep]) : pick([C.leaf, C.grassDeep]);
  const cy = 1.70 + trunkH + 0.42 * s;
  const c = addMesh(crownGeo, mat(jitter(baseCol, 0.018), 0.94), x, cy, z, rr(-0.08, 0.08), rr(-0.2, 0.2), rr(-0.08, 0.08));
  c.scale.set(s * rr(0.90, 1.06), s * rr(0.86, 1.02), s * rr(0.90, 1.06));
  const c2 = addMesh(crownGeo, mat(jitter(baseCol, 0.022), 0.94),
    x + rr(-0.34, 0.34) * s, cy + 0.44 * s, z + rr(-0.34, 0.34) * s, rr(-0.1, 0.1), rr(-0.3, 0.3), 0);
  c2.scale.set(s * rr(0.52, 0.64), s * rr(0.48, 0.60), s * rr(0.52, 0.64));
  if (idx % 3 === 0){
    const c3 = addMesh(crownGeo, mat(jitter(baseCol, 0.02), 0.94),
      x + rr(-0.40, 0.40) * s, cy - 0.18 * s, z + rr(-0.40, 0.40) * s, 0, rr(-0.3, 0.3), 0);
    c3.scale.set(s * 0.48, s * 0.44, s * 0.48);
  }
});

// Low white picket fence along the front edge, broken by the river and by the stone path
const picketEntries = [];
const FENCE_Z = 6.85;
function fenceGap(x){ return (x > -1.60 && x < 1.60) || (x > 2.35 && x < 3.35); }
for (let x = -5.55; x <= 5.55; x += 0.40){
  if (fenceGap(x)) continue;
  picketEntries.push({
    p: [x, 1.99 + rr(-0.01, 0.01), FENCE_Z],
    r: [0, rr(-0.03, 0.03), rr(-0.025, 0.025)],
    s: [1, rr(0.96, 1.05), 1],
    c: jitter(C.white, 0.008)
  });
}
instanced(rbox(0.12, 0.60, 0.10, 0.048, 3), WHITE_MAT, picketEntries);
[-5.55, -1.60, 1.60, 2.35, 3.35, 5.55].forEach(x => {
  addMesh(rbox(0.16, 0.68, 0.14, 0.055, 3), mat(C.white, 0.9), x, 2.03, FENCE_Z);
});
[[-3.575, 3.95], [1.975, 0.75], [4.45, 2.20]].forEach(([cx, len]) => {
  addMesh(rbox(len, 0.08, 0.065, 0.025, 2), mat(C.white, 0.9), cx, 1.90, FENCE_Z);
  addMesh(rbox(len, 0.08, 0.065, 0.025, 2), mat(C.white, 0.9), cx, 2.13, FENCE_Z);
});

// Scatter small lavender bushes, grass tufts, flowers and rocks across empty areas
function clearSpot(x, z){
  if (Math.abs(x) < 1.95) return false;                       // river + banks
  if (Math.abs(z) < 1.65 && Math.abs(x) < 5.55) return false; // bridge + approach mounds
  if (Math.abs(x) > 6.45 || Math.abs(z) > 6.45) return false;
  if (Math.abs(x) + Math.abs(z) > 11.6) return false;         // rounded corners
  if (z > 6.15) return false;                                 // fence strip
  for (const [tx, tz] of TREES) if (Math.hypot(x - tx, z - tz) < 1.05) return false;
  for (const [px, pz] of STEPS_PATH) if (Math.hypot(x - px, z - pz) < 0.55) return false;
  if (Math.hypot(x - 4.2, z - 4.6) < 0.75) return false;      // watering tub
  return true;
}
const scatter = [];
let tries = 0;
while (scatter.length < 125 && tries < 2200){
  tries++;
  const x = rr(-6.3, 6.3), z = rr(-6.3, 6.3);
  if (clearSpot(x, z)) scatter.push([x, z]);
}
const bushBase = [], lavenderHeads = [], tufts = [], flowers = [], rocks = [];
scatter.forEach(([x, z], i) => {
  const kind = i % 5;
  if (kind === 0 || kind === 1){
    bushBase.push({ p: [x, 1.80, z], r: [0, rr(0, 3), 0], s: [rr(0.9, 1.3), rr(0.8, 1.1), rr(0.9, 1.3)], c: jitter(kind ? C.leaf : C.leafDeep, 0.022) });
    for (let k = 0; k < 3; k++){
      lavenderHeads.push({
        p: [x + rr(-0.13, 0.13), 2.00 + rr(0.02, 0.12), z + rr(-0.13, 0.13)],
        r: [rr(-0.12, 0.12), rr(0, 3), rr(-0.12, 0.12)],
        s: [rr(0.85, 1.15), rr(0.9, 1.25), rr(0.85, 1.15)],
        c: jitter(k % 3 === 0 ? C.lavenderDeep : C.lavender, 0.022)
      });
    }
  } else if (kind === 2){
    for (let k = 0; k < 3; k++){
      tufts.push({
        p: [x + rr(-0.11, 0.11), 1.79, z + rr(-0.11, 0.11)],
        r: [rr(-0.15, 0.15), rr(0, 3), rr(-0.15, 0.15)],
        s: [rr(0.8, 1.2), rr(0.85, 1.35), rr(0.8, 1.2)],
        c: jitter(k === 0 ? C.grassLight : C.grassDeep, 0.02)
      });
    }
  } else if (kind === 3){
    flowers.push({
      p: [x, 1.83, z], r: [0, rr(0, 3), 0], s: [1, rr(0.9, 1.2), 1],
      c: jitter(pick([C.white, C.pink, C.raspberry, C.lavender]), 0.018)
    });
    tufts.push({ p: [x, 1.77, z + 0.07], r: [0, rr(0, 3), 0], s: [0.8, 0.9, 0.8], c: C.leaf });
  } else {
    rocks.push({
      p: [x, 1.78, z], r: [rr(-0.1, 0.1), rr(0, 3), rr(-0.1, 0.1)],
      s: [rr(0.8, 1.25), rr(0.55, 0.85), rr(0.8, 1.2)],
      c: jitter(pick(C.stone), 0.02)
    });
  }
});
instanced(rbox(0.30, 0.20, 0.30, 0.08, 2), WHITE_MAT, bushBase);
instanced(rbox(0.085, 0.17, 0.085, 0.03, 2), WHITE_MAT, lavenderHeads);
instanced(rbox(0.11, 0.20, 0.11, 0.045, 2), WHITE_MAT, tufts);
instanced(rbox(0.12, 0.11, 0.12, 0.045, 2), WHITE_MAT, flowers);
instanced(boulderGeo, WHITE_MAT, rocks);

// Small wooden watering tub on the front bank
const tubX = 4.20, tubZ = 4.60;
addMesh(new THREE.CylinderGeometry(0.30, 0.25, 0.42, 12), mat(C.wood, 0.92), tubX, 1.91, tubZ);
addMesh(new THREE.CylinderGeometry(0.315, 0.315, 0.055, 12), mat(C.iron, 0.82), tubX, 2.03, tubZ);
addMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.045, 12), mat(C.iron, 0.82), tubX, 1.78, tubZ);
addMesh(rbox(0.045, 0.24, 0.045, 0.018, 2), mat(C.iron, 0.82), tubX - 0.28, 2.14, tubZ);
addMesh(rbox(0.045, 0.24, 0.045, 0.018, 2), mat(C.iron, 0.82), tubX + 0.28, 2.14, tubZ);
addMesh(rbox(0.62, 0.055, 0.055, 0.024, 2), mat(C.woodDark, 0.9), tubX, 2.24, tubZ);

// 8 tiny chunky dragonflies hovering motionless above the water
const dragonBodies = [], dragonWings = [];
for (let i = 0; i < 8; i++){
  const x = rr(-1.05, 1.05), z = rr(-5.6, 5.6);
  const y = rr(1.72, 2.15), ry = rr(0, Math.PI * 2);
  const col = pick(C.dragon);
  dragonBodies.push({ p: [x, y, z], r: [0, ry, rr(-0.1, 0.1)], s: [1, 1, 1], c: col });
  for (let k = 0; k < 2; k++){
    dragonWings.push({
      p: [x, y + 0.03, z], r: [0, ry + (k ? 0.28 : -0.28), 0],
      s: [1, 1, 1], c: C.white
    });
  }
}
instanced(rbox(0.24, 0.07, 0.07, 0.03, 2), WHITE_MAT, dragonBodies);
instanced(rbox(0.07, 0.025, 0.30, 0.012, 2), WHITE_MAT, dragonWings);

/* ---------------------------------------------------------------------------
   LIGHTING — day / evening smooth transition
--------------------------------------------------------------------------- */
const dayBgColor = new THREE.Color(DAY_BG), eveBgColor = new THREE.Color(EVE_BG);
const daySunColor = new THREE.Color(0xfff0da), eveSunColor = new THREE.Color(0xb9c0e8);
const daySkyColor = new THREE.Color(0xdbe8ff), eveSkyColor = new THREE.Color(0x8f9bd6);
const dayFloorColor = new THREE.Color(0x7a6d8d), eveFloorColor = new THREE.Color(0x30254a);
const dayHemiSky = new THREE.Color(0xfff8f0), eveHemiSky = new THREE.Color(0x9ba6dd);
const dayHemiGround = new THREE.Color(0xe8dce6), eveHemiGround = new THREE.Color(0x6b5d8c);
const rimEmissive = new THREE.Color(0xffb86b);

function applyLighting(t){
  // t = 0 day, 1 evening
  scene.background.copy(dayBgColor).lerp(eveBgColor, t);
  scene.fog.color.copy(scene.background);
  floorMat.color.copy(dayFloorColor).lerp(eveFloorColor, t);
  floorMat.opacity = 0.26 + t * 0.10;
  sunLights.forEach(l => {
    l.intensity = (3.5 / 5) * (1 - t * 0.72);
    l.color.copy(daySunColor).lerp(eveSunColor, t);
  });
  skyLights.forEach(l => {
    l.intensity = (2.0 / 6) * (1 - t * 0.66);
    l.color.copy(daySkyColor).lerp(eveSkyColor, t);
  });
  hemi.intensity = 0.72 - t * 0.38;
  hemi.color.copy(dayHemiSky).lerp(eveHemiSky, t);
  hemi.groundColor.copy(dayHemiGround).lerp(eveHemiGround, t);
  glassMat.emissiveIntensity = 0.40 + t * 5.0;
  oculusRimMat.emissive.copy(rimEmissive);
  oculusRimMat.emissiveIntensity = t * 1.0;
  lanternLights.forEach(l => { l.intensity = 0.15 + t * 28.0; });
  renderer.toneMappingExposure = 0.72 + t * 0.10;
}
const mode = createModeController({
  renderer,
  button: document.getElementById('modeBtn'),
  bodyClass: 'mode-on',
  offLabel: 'Evening',
  onLabel: 'Day',
  apply: applyLighting
});

/* ---------------------------------------------------------------------------
   CAMERA — miniature framing, ground / water clamp, fly-to presets
--------------------------------------------------------------------------- */
// 5 parts × 3 elements × 2 details — each preset frames its exact subject above the buttons
const NAV = {
  'Arch': {
    p: [6.4, 4.4, 7.6], t: [0, 2.0, 0],
    elements: {
      'Arch ring': {
        p: [4.2, 3.1, 5.4], t: [0, 2.05, 0],
        details: {
          'Voussoirs': { p: [3.0, 2.7, 4.2], t: [-0.95, 2.05, 0] },
          'Keystone & imposts': { p: [3.0, 3.9, 4.4], t: [0, 2.65, 0] }
        }
      },
      'Spandrel walls': {
        p: [4.5, 4.5, 5.5], t: [0, 3.15, 0],
        details: {
          'Coursed blocks': { p: [3.6, 4.1, 4.3], t: [1.1, 3.05, 0] },
          'Oculus rim': { p: [2.0, 4.2, 3.4], t: [0, 3.35, 0] }
        }
      },
      'Arch barrel': {
        p: [3.6, 2.3, 4.4], t: [0, 1.75, 0],
        details: {
          'Radial grooves': { p: [2.4, 2.4, 3.1], t: [0, 2.05, 0] },
          'Damp-grey band': { p: [2.4, 1.9, 3.2], t: [0, 1.45, 0] }
        }
      }
    }
  },
  'Deck': {
    p: [6.0, 7.0, 7.2], t: [0, 4.0, 0],
    elements: {
      'Paving': {
        p: [4.0, 6.9, 4.6], t: [0, 3.95, 0],
        details: {
          'Rounded cobbles': { p: [2.6, 6.0, 3.0], t: [-0.7, 3.95, 0] },
          'Worn path & kerbs': { p: [2.4, 6.2, 3.1], t: [0.5, 3.95, 0] }
        }
      },
      'Parapets': {
        p: [4.8, 5.6, 5.4], t: [0, 4.6, 0],
        details: {
          'Balusters & panels': { p: [2.8, 5.3, 3.8], t: [-0.4, 4.55, 0.7] },
          'Coping stones': { p: [2.9, 6.0, 3.7], t: [0.2, 4.95, 0.9] }
        }
      },
      'Newel posts': {
        p: [5.6, 6.2, 4.6], t: [2.6, 4.8, 0.8],
        details: {
          'Stepped cap': { p: [4.8, 6.0, 3.6], t: [2.9, 5.15, 1.1] },
          'Ball finial': { p: [4.5, 6.3, 3.2], t: [3.0, 5.45, 1.1] }
        }
      }
    }
  },
  'Stonework': {
    p: [7.4, 4.5, 7.8], t: [0, 2.15, 0],
    elements: {
      'Ashlar': {
        p: [5.4, 4.0, 5.8], t: [1.7, 2.45, 0],
        details: {
          'Coursed blocks': { p: [4.5, 3.6, 4.4], t: [2.3, 2.5, 0.8] },
          'Quoins & headers': { p: [5.2, 3.8, 3.7], t: [3.0, 2.4, 1.0] }
        }
      },
      'Foundation': {
        p: [5.6, 2.9, 5.6], t: [2.0, 1.4, 0],
        details: {
          'Rounded boulders': { p: [4.6, 2.5, 4.2], t: [2.3, 1.4, 1.1] },
          'Damp band & weep hole': { p: [4.2, 2.4, 3.8], t: [2.6, 1.5, 1.1] }
        }
      },
      'Wing walls': {
        p: [5.6, 3.8, 6.5], t: [2.1, 2.0, 1.8],
        details: {
          'Splayed faces': { p: [4.7, 3.3, 5.2], t: [2.1, 2.0, 2.0] },
          'Sloped coping': { p: [4.5, 3.9, 5.0], t: [2.1, 2.3, 2.0] }
        }
      }
    }
  },
  'Approach': {
    p: [8.2, 5.0, 6.2], t: [3.5, 3.7, 0],
    elements: {
      'Steps': {
        p: [7.0, 4.7, 4.8], t: [3.8, 3.5, 0],
        details: {
          'Overhanging treads': { p: [6.2, 4.5, 3.6], t: [3.8, 3.5, 0] },
          'Cheek walls': { p: [6.1, 4.3, 3.8], t: [3.8, 3.5, 0.9] }
        }
      },
      'Lamp posts': {
        p: [5.6, 7.6, 5.2], t: [1.9, 5.9, 1.0],
        details: {
          'Glowing lantern': { p: [4.5, 7.3, 3.8], t: [2.2, 6.35, 1.2] },
          'Bracket & finial': { p: [4.4, 7.9, 3.6], t: [2.2, 6.65, 1.2] }
        }
      },
      'Planters': {
        p: [4.4, 6.8, 5.0], t: [1.0, 5.05, 1.0],
        details: {
          'Lavender blooms': { p: [3.2, 6.5, 3.6], t: [1.35, 5.25, 1.4] },
          'Wooden brackets': { p: [3.3, 5.8, 3.7], t: [1.35, 4.9, 1.4] }
        }
      }
    }
  },
  'River': {
    p: [3.8, 5.8, 10.5], t: [0, 1.4, 2.6],
    elements: {
      'Water': {
        p: [3.0, 4.8, 8.0], t: [0, 1.3, 2.8],
        details: {
          'Ripple bars': { p: [2.4, 3.4, 5.2], t: [0, 1.3, 1.9] },
          'Rowing boat & oars': { p: [2.4, 3.5, 6.3], t: [0.1, 1.35, 3.7] }
        }
      },
      'Banks': {
        p: [5.0, 4.4, 7.8], t: [1.5, 1.5, 4.2],
        details: {
          'Slopes & boulders': { p: [4.2, 3.3, 6.4], t: [1.6, 1.45, 4.8] },
          'Reeds & cattails': { p: [4.0, 3.6, 8.4], t: [-1.7, 1.8, 5.8] }
        }
      },
      'Landing': {
        p: [5.0, 4.2, 8.2], t: [2.1, 1.5, 4.7],
        details: {
          'Stepping stones': { p: [4.3, 3.9, 6.8], t: [3.0, 1.55, 3.6] },
          'Plank & mooring posts': { p: [3.8, 3.2, 6.6], t: [1.9, 1.55, 4.8] }
        }
      }
    }
  }
};
/* ---------------------------------------------------------------------------
   Navigation and render loop
--------------------------------------------------------------------------- */
const navigation = createNavigation({
  camera, controls, nav: NAV, rows: ['row1', 'row2', 'row3'],
  home: {
    dir: [1.0, 0.84, 1.32], target: [0, 1.75, 0],
    radius: 9.6, narrowAspect: 0.85, narrowRadius: 10.8, fill: 1.04,
    minDistance: 24, maxDistance: 125
  },
  limits: {
    flyDuration: 950, targetLift: 0.22, cameraLift: 0.10,
    minDistances: { part: 9.0, element: 8.0, detail: 7.4 }
  }
});
// fish keep cruising unless the visitor asked for reduced motion (?motion=0 too)
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOff = motionQuery.matches ||
  new URLSearchParams(window.location.search).get('motion') === '0';

startRenderLoop({
  renderer, scene, camera, controls, navigation, mode,
  cameraFloorY: 1.72, targetFloorY: 0.2,
  onFrame(now) {
    if (!motionOff) fishSchool.update(now);
  }
});
