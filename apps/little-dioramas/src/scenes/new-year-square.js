import * as THREE from 'three';
import { createRng } from '../runtime/rng.js';
import { createStage } from '../runtime/stage.js';
import { createBuildTools } from '../runtime/build.js';
import { createLightRig } from '../runtime/lights.js';
import { createModeController } from '../runtime/mode.js';
import { createNavigation } from '../runtime/navigation.js';
import { startRenderLoop } from '../runtime/loop.js';
import { easeInOut } from '../runtime/easing.js';
import { extrudeUpGeometry, roundedSquareShape, roundedRectHole } from '../runtime/geometry.js';

/* ---------------------------------------------------------------------------
   Stage, seeded variation, build tools
--------------------------------------------------------------------------- */
const DUSK_BG = 0xd9cfe8, MID_BG = 0x5a4a7e;
const stage = createStage({
  background: DUSK_BG,
  fog: [85, 210],
  cameraFar: 240,
  exposure: 0.74,
  floor: { size: 260, y: -0.72, color: 0x685a84, opacity: 0.20 },
  controls: { minDistance: 3.0, maxDistance: 135 }
});
const { renderer, scene, camera, controls, floor, floorMat } = stage;
const { rbox, mat, glowMat, addMesh, instanced } = createBuildTools(scene);
const { rr, pick, jitter } = createRng(20270101);

const WHITE_MAT = mat(0xffffff);
const SOFT_MAT = mat(0xffffff);

const C = {
  stone: [0xe6ded2, 0xd8cfc2, 0xf0e8da, 0xcbc1b4],
  stoneDark: 0xb4aa9f,
  cream: 0xf6efe2,
  snow: [0xfbfcff, 0xf0f4fb, 0xe6eef8],
  snowDeep: 0xdce6f4,
  soil: 0xa57757,
  soilDark: 0x8a5f44,
  ice: 0x86c6d8,
  iceLight: 0xb4e0ec,
  wood: 0xad7c55,
  woodDark: 0x80573b,
  slate: 0x666079,
  slateLight: 0x77708a,
  sage: 0x6fa87a,
  sageDeep: 0x5d966b,
  white: 0xfcfaf6,
  raspberry: 0xe0647d,
  raspberryDeep: 0xc84e69,
  lavender: 0xa68dd4,
  lavenderDeep: 0x8f76c4,
  gold: 0xf6cd82,
  goldDeep: 0xe8b35e,
  bronze: 0xc08a52,
  iron: 0x4d4b5c,
  car: 0xdf5468,
  carDeep: 0xc34558,
  sky: 0x9eb4e2
};

/* ---------------------------------------------------------------------------
   LIGHT — 5 dusk lights + 6 sky lights, all casting soft shadows
--------------------------------------------------------------------------- */
const DUSK_POS = [
  [-7.5, 13.0, 8.5], [-5.5, 14.2, 9.8], [-8.8, 12.0, 7.0],
  [-6.4, 15.0, 7.6], [-4.4, 12.6, 10.5]
];
const SKY_POS = [
  [0.0, 18.0, 0.0], [10.0, 10.0, 4.0], [-10.0, 9.5, -4.0],
  [4.0, 9.0, -10.0], [-4.0, 9.0, 10.0], [9.5, 7.0, -9.0]
];
const {
  keyLights: duskLights,
  skyLights,
  hemisphere: hemi
} = createLightRig(scene, {
  key: { positions: DUSK_POS, color: 0xffdfc4, intensity: 3.5, radius: 6.5, mapSize: 1024 },
  sky: { positions: SKY_POS, color: 0xc9d6ff, intensity: 2.0, radius: 8.0, mapSize: 768 },
  hemi: { skyColor: 0xfff4ee, groundColor: 0xd9cfe8, intensity: 0.72 },
  shadow: { left: -10.5, right: 10.5, top: 13.5, bottom: -8.5, near: 1, far: 42, bias: -0.00055, normalBias: 0.022 }
});

const lanternLights = [], fireworkLights = [];
function addPointLight(x, y, z, color, range = 6.5, track = true){
  const pl = new THREE.PointLight(color, 0.2, range, 2);
  pl.position.set(x, y, z);
  scene.add(pl);
  if (track) lanternLights.push(pl);
  return pl;
}

/* ---------------------------------------------------------------------------
   Island: rounded square snow slab over a slightly smaller brown soil slab
--------------------------------------------------------------------------- */
const ISLAND = 6.5, CORNER = 2.0, SNOW_TOP = 1.00;
const RINK_X = 0, RINK_Z = 1.05, RINK_W = 4.10, RINK_D = 2.90;
addMesh(extrudeUpGeometry(roundedSquareShape(ISLAND - 0.32, CORNER - 0.16), 0.78, 0.12, 0.12, 16), mat(C.soil, 0.96), 0, -0.70, 0);
const snowShape = roundedSquareShape(ISLAND, CORNER);
snowShape.holes.push(roundedRectHole(RINK_X, -RINK_Z, RINK_W + 0.20, RINK_D + 0.20, 0.36));
addMesh(extrudeUpGeometry(snowShape, 0.86, 0.14, 0.14, 16), mat(C.snow[0], 0.94), 0, 0.00, 0);

/* ---------------------------------------------------------------------------
   1. Clock tower — 5-3-2 part 1
   Tower body: coursed cream blocks + plinth with two steps and wooden door
   Clock face: dial with 12 dots and midnight hands + stone ring, boss, keystone
   Belfry and roof: four real round-topped bell openings + stepped rounded roof
--------------------------------------------------------------------------- */
const TX = 0, TZ = -2.65;
const TW = 2.20, TY0 = 1.42, TY1 = 6.00;   // tower body vertical span
const towerStoneMat = SOFT_MAT.clone();
const doorMat = mat(C.woodDark, 0.92);
const brassMat = mat(C.goldDeep, 0.4, { metalness: 0.45 });

// chunky stone plinth + two rounded front steps
addMesh(rbox(2.85, 0.44, 2.85, 0.14, 4), mat(C.stone[0], 0.94), TX, 1.22, TZ);
addMesh(rbox(1.55, 0.22, 0.52, 0.08, 3), mat(C.stone[2], 0.94), TX, 1.10, TZ + 1.62);
addMesh(rbox(1.30, 0.22, 0.48, 0.08, 3), mat(C.stone[0], 0.94), TX, 1.30, TZ + 1.30);

// coursed ashlar blocks wrapping the tower body, staggered joints, corner quoins
const towerBlocks = [];
const COURSES = 11, CH_H = (TY1 - TY0) / COURSES;
for (let row = 0; row < COURSES; row++){
  const y = TY0 + (row + 0.5) * CH_H;
  const segs = 4;
  for (let s = 0; s < segs; s++){
    const w = TW / segs - 0.03;
    const x = -TW / 2 + (s + 0.5) * (TW / segs);
    // front and back faces
    [-1, 1].forEach(sz => {
      const z = TZ + sz * (TW / 2 - 0.11);
      if (sz === 1 && row < 5 && Math.abs(x) < 0.48) return; // door area
      towerBlocks.push({
        p: [TX + x + rr(-0.008, 0.008), y, z],
        r: [0, rr(-0.006, 0.006), 0],
        s: [1 + rr(-0.02, 0.02), 1, 1],
        c: jitter(pick(C.stone), 0.014)
      });
    });
    // left and right faces
    [-1, 1].forEach(sx => {
      const x2 = TX + sx * (TW / 2 - 0.11);
      towerBlocks.push({
        p: [x2, y, TZ + x],
        r: [0, rr(-0.006, 0.006), 0],
        s: [1, 1, 1 + rr(-0.02, 0.02)],
        c: jitter(pick(C.stone), 0.014)
      });
    });
  }
  // corner quoins: larger alternating blocks on the four corners
  if (row % 2 === 0){
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      towerBlocks.push({
        p: [TX + sx * (TW / 2 - 0.16), y, TZ + sz * (TW / 2 - 0.16)],
        r: [0, 0, 0], s: [1, 1, 1],
        c: jitter(row % 4 === 0 ? C.cream : C.stone[1], 0.012)
      });
    }));
  }
}
instanced(rbox(0.49, CH_H + 0.025, 0.24, 0.055, 3), towerStoneMat, towerBlocks);

// rounded wooden door with brass knob + wreath above it later
addMesh(rbox(0.78, 1.22, 0.14, 0.10, 4), doorMat, TX, 2.03, TZ + TW / 2 + 0.02);
addMesh(rbox(0.88, 0.14, 0.20, 0.05, 3), mat(C.stone[2], 0.94), TX, 2.70, TZ + TW / 2 + 0.03);
addMesh(new THREE.DodecahedronGeometry(0.055, 1), brassMat, TX + 0.25, 2.02, TZ + TW / 2 + 0.11);

// clock dial: cream disc, 12 dark hour dots, thick hands pointing to midnight
const FACE_Z = TZ + TW / 2 + 0.18, FACE_Y = 4.72;
const dialGeo = new THREE.CylinderGeometry(0.70, 0.70, 0.13, 28);
dialGeo.rotateX(Math.PI / 2);
addMesh(dialGeo, mat(C.cream, 0.9), TX, FACE_Y, FACE_Z);
const dotEntries = [];
for (let k = 0; k < 12; k++){
  const a = (k / 12) * Math.PI * 2;
  dotEntries.push({ p: [TX + Math.sin(a) * 0.55, FACE_Y + Math.cos(a) * 0.55, FACE_Z + 0.08],
    r: [0, 0, 0], s: [1, 1, 1], c: C.iron });
}
instanced(new THREE.DodecahedronGeometry(0.055, 1), WHITE_MAT, dotEntries);
const handMat = mat(C.iron, 0.72);
addMesh(rbox(0.11, 0.34, 0.07, 0.03, 3), handMat, TX - 0.03, FACE_Y + 0.15, FACE_Z + 0.11, 0, 0, -0.12);
addMesh(rbox(0.075, 0.56, 0.07, 0.03, 3), handMat, TX, FACE_Y + 0.25, FACE_Z + 0.125);
addMesh(new THREE.DodecahedronGeometry(0.065, 1), brassMat, TX, FACE_Y, FACE_Z + 0.15);

// chunky stone ring around the dial + top boss + cream keystone below
const ringEntries = [];
for (let k = 0; k < 16; k++){
  const a = (k / 16) * Math.PI * 2;
  ringEntries.push({
    p: [TX + Math.sin(a) * 0.79, FACE_Y + Math.cos(a) * 0.79, FACE_Z - 0.02],
    r: [0, 0, -a], s: [1, 1, 1],
    c: jitter(k % 4 === 0 ? C.cream : C.stone[2], 0.012)
  });
}
instanced(rbox(0.30, 0.15, 0.20, 0.055, 3), SOFT_MAT.clone(), ringEntries);
addMesh(new THREE.DodecahedronGeometry(0.115, 1), mat(C.cream, 0.9), TX, FACE_Y + 0.94, FACE_Z - 0.01);
addMesh(rbox(0.24, 0.26, 0.20, 0.07, 3), mat(C.cream, 0.9), TX, FACE_Y - 0.94, FACE_Z - 0.01);

// belfry with four REAL round-topped openings (extruded shape with holes)
const BEL_Y0 = 6.00, BEL_H = 1.32, BEL_W = 2.36, BEL_T = 0.24;
function belfryWall(){
  const s = new THREE.Shape();
  s.moveTo(-BEL_W / 2, 0); s.lineTo(BEL_W / 2, 0);
  s.lineTo(BEL_W / 2, BEL_H); s.lineTo(-BEL_W / 2, BEL_H); s.closePath();
  const hole = new THREE.Path();
  const hw = 0.44, hh = 0.78, r = hw;
  hole.moveTo(-hw, 0.12);
  hole.lineTo(hw, 0.12);
  hole.lineTo(hw, hh - r);
  hole.absarc(0, hh - r, r, 0, Math.PI, false);
  hole.lineTo(-hw, 0.12);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: BEL_T, bevelEnabled: true,
    bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 12 });
  return g;
}
const belfryGeo = belfryWall();
[-1, 1].forEach(sz => {
  const g = belfryGeo.clone();
  addMesh(g, mat(C.stone[0], 0.94), TX, BEL_Y0, TZ + sz * (BEL_W / 2 - BEL_T / 2) - BEL_T / 2,
    0, sz > 0 ? 0 : Math.PI, 0);
});
[-1, 1].forEach(sx => {
  const g = belfryGeo.clone();
  addMesh(g, mat(C.stone[2], 0.94), TX + sx * (BEL_W / 2 - BEL_T / 2) - BEL_T / 2, BEL_Y0, TZ,
    0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
});
// corner piers of the belfry
[-1, 1].forEach(sx => [-1, 1].forEach(sz => {
  addMesh(rbox(0.36, BEL_H + 0.04, 0.36, 0.10, 3), mat(C.stone[1], 0.94),
    TX + sx * (BEL_W / 2 - 0.18), BEL_Y0 + BEL_H / 2, TZ + sz * (BEL_W / 2 - 0.18));
}));
// four chunky bronze bells hanging inside the openings
const bellGeo = new THREE.CylinderGeometry(0.12, 0.25, 0.34, 12);
const bellMat = mat(C.bronze, 0.55, { metalness: 0.25 });
[-1, 1].forEach(sz => addMesh(bellGeo, bellMat, TX, BEL_Y0 + 0.60, TZ + sz * (BEL_W / 2 - 0.12)));
[-1, 1].forEach(sx => addMesh(bellGeo, bellMat, TX + sx * (BEL_W / 2 - 0.12), BEL_Y0 + 0.60, TZ));

// stepped softly rounded hipped roof of dark slate blocks, flagpole and raspberry pennant
const ROOF_Y = BEL_Y0 + BEL_H;
const roofLayers = [
  [2.78, 0.30, 2.78],
  [2.40, 0.30, 2.40],
  [1.96, 0.30, 1.96],
  [1.48, 0.30, 1.48],
  [0.98, 0.28, 0.98],
  [0.52, 0.24, 0.52]
];
let ry = ROOF_Y + 0.15;
roofLayers.forEach(([w, h, d], i) => {
  addMesh(rbox(w, h, d, 0.11, 4), mat(i % 2 ? C.slate : C.slateLight, 0.92), TX, ry, TZ);
  ry += h * 0.88;
});
addMesh(rbox(0.09, 0.62, 0.09, 0.035, 3), mat(C.woodDark, 0.9), TX, ry + 0.28, TZ);
addMesh(rbox(0.42, 0.24, 0.06, 0.025, 3), mat(C.raspberry, 0.88), TX + 0.22, ry + 0.46, TZ);

/* ---------------------------------------------------------------------------
   2. Square — snowy paving, ice rink, string lights
--------------------------------------------------------------------------- */
const rinkMat = mat(C.ice, 0.42, { metalness: 0.04 });
addMesh(rbox(RINK_W + 0.08, 0.58, RINK_D + 0.08, 0.14, 3), mat(C.soilDark, 0.96), RINK_X, 0.49, RINK_Z);
addMesh(rbox(RINK_W, 0.16, RINK_D, 0.22, 4), rinkMat, RINK_X, SNOW_TOP - 0.14, RINK_Z);
// chunky rounded skate-mark bars on the ice
const skateEntries = [];
for (let k = 0; k < 5; k++){
  skateEntries.push({
    p: [RINK_X + rr(-1.2, 1.2), SNOW_TOP - 0.052, RINK_Z + rr(-0.8, 0.8)],
    r: [0, rr(-0.35, 0.35), 0],
    s: [rr(0.7, 1.5), 1, 1], c: C.iceLight
  });
}
instanced(rbox(0.90, 0.03, 0.08, 0.014, 2), SOFT_MAT.clone(), skateEntries, scene, false);

// low rim of rounded snow banks around the ice, meeting it with no gap
const rimEntries = [];
for (let x = -RINK_W / 2 - 0.16; x <= RINK_W / 2 + 0.16; x += 0.42){
  [-1, 1].forEach(sz => rimEntries.push({
    p: [RINK_X + x, SNOW_TOP + 0.04, RINK_Z + sz * (RINK_D / 2 + 0.15)],
    r: [0, rr(-0.2, 0.2), 0], s: [1 + rr(-0.1, 0.1), rr(0.85, 1.2), 1],
    c: jitter(pick(C.snow), 0.01)
  }));
}
for (let z = -RINK_D / 2 + 0.22; z <= RINK_D / 2 - 0.22; z += 0.42){
  [-1, 1].forEach(sx => rimEntries.push({
    p: [RINK_X + sx * (RINK_W / 2 + 0.15), SNOW_TOP + 0.04, RINK_Z + z],
    r: [0, rr(-0.2, 0.2), 0], s: [1, rr(0.85, 1.2), 1 + rr(-0.1, 0.1)],
    c: jitter(pick(C.snow), 0.01)
  }));
}
instanced(rbox(0.44, 0.26, 0.32, 0.12, 3), SOFT_MAT.clone(), rimEntries, scene, false);
// two small wooden benches on the near edge
[-1.25, 1.25].forEach(bx => {
  addMesh(rbox(1.05, 0.12, 0.32, 0.05, 3), mat(C.wood, 0.92), RINK_X + bx, SNOW_TOP + 0.34, RINK_Z + RINK_D / 2 + 0.48);
  [-0.36, 0.36].forEach(lx => addMesh(rbox(0.14, 0.28, 0.22, 0.05, 2), mat(C.woodDark, 0.94),
    RINK_X + bx + lx, SNOW_TOP + 0.16, RINK_Z + RINK_D / 2 + 0.48));
});

// 9 rows of rounded snow tiles across the square, skipping the rink and tower base
const tileEntries = [];
for (let row = 0; row < 9; row++){
  const z = -5.35 + row * 1.30;
  for (let col = 0; col < 10; col++){
    const x = -5.45 + col * 1.21 + (row % 2 ? 0.16 : 0);
    if (Math.abs(x) > 5.85 || Math.abs(z) > 5.85) continue;
    if (x > -2.35 && x < 2.35 && z > -1.55 && z < 3.75) continue; // rink + rim
    if (x > -1.75 && x < 1.75 && z > -4.30 && z < -0.95) continue; // tower + steps
    const worn = Math.abs(x) < 0.85;
    tileEntries.push({
      p: [x + rr(-0.02, 0.02), SNOW_TOP + 0.045, z + rr(-0.02, 0.02)],
      r: [0, rr(-0.025, 0.025), 0],
      s: [rr(0.96, 1.04), 1, rr(0.96, 1.04)],
      c: jitter(worn ? C.cream : pick(C.snow), 0.008)
    });
  }
}
instanced(rbox(1.12, 0.10, 1.18, 0.14, 3), SOFT_MAT.clone(), tileEntries, scene, false);
// rounded kerb stones along the square edges + small snow drifts
const kerbEntries = [];
for (let i = -5; i <= 5; i++){
  const p = i * 1.05;
  kerbEntries.push({ p: [p, SNOW_TOP + 0.09, -5.45], r: [0, 0, 0], s: [1, 1, 1], c: jitter(C.stone[2], 0.01) });
  if (Math.abs(p - 0.0) > 0.75) kerbEntries.push({ p: [p, SNOW_TOP + 0.09, 5.45], r: [0, 0, 0], s: [1, 1, 1], c: jitter(C.stone[2], 0.01) });
}
instanced(rbox(0.98, 0.20, 0.28, 0.09, 3), SOFT_MAT.clone(), kerbEntries, scene, false);

// lantern posts (also anchors for the string lights)
const LANTERN_POS = [[-3.5, -3.6], [3.5, -3.6], [-3.5, 3.4], [3.5, 3.4]];
const bulbMat = glowMat(C.gold, 0.6);
const lanternGlassMat = glowMat(0xffd99a, 0.5);
const stringBeadMat = mat(C.woodDark, 0.9);
LANTERN_POS.forEach(([lx, lz], i) => {
  addMesh(rbox(0.22, 2.20, 0.22, 0.07, 3), mat(C.woodDark, 0.94), lx, SNOW_TOP + 1.10, lz);
  addMesh(rbox(0.34, 0.16, 0.34, 0.06, 3), mat(C.wood, 0.92), lx, SNOW_TOP + 2.22, lz);
  addMesh(rbox(0.44, 0.50, 0.44, 0.17, 4), lanternGlassMat, lx, SNOW_TOP + 2.52, lz);
  addMesh(rbox(0.50, 0.10, 0.50, 0.04, 3), mat(C.iron, 0.85), lx, SNOW_TOP + 2.82, lz);
  addMesh(rbox(0.10, 0.18, 0.10, 0.04, 2), mat(C.raspberry, 0.9), lx, SNOW_TOP + 2.11, lz);
  addPointLight(lx, SNOW_TOP + 2.52, lz, 0xffb96a, 5.8);
});

// three sagging strands of chunky rounded beads + warm bulbs, attached to real posts
const beadEntries = [], bulbEntries = [];
const strandPairs = [
  [[-3.5, -3.6], [0, -1.55]],   // tower front left
  [[3.5, -3.6], [0, -1.55]],    // tower front right
  [[-3.5, 3.4], [3.5, 3.4]]     // front edge between the two front posts
];
strandPairs.forEach(([a, b], si) => {
  const topA = SNOW_TOP + 2.05, topB = si < 2 ? SNOW_TOP + 4.35 : SNOW_TOP + 2.05;
  const N = 18;
  for (let k = 0; k <= N; k++){
    const t = k / N;
    const sag = Math.sin(t * Math.PI) * (si < 2 ? 0.42 : 0.62);
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    const y = topA + (topB - topA) * t - sag;
    beadEntries.push({ p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], c: C.woodDark });
    if (k % 4 === 2) bulbEntries.push({ p: [x, y - 0.11, z], r: [0, 0, 0], s: [1, 1, 1], c: C.gold });
  }
});
instanced(new THREE.DodecahedronGeometry(0.055, 1), WHITE_MAT, beadEntries, scene, false);
instanced(new THREE.DodecahedronGeometry(0.095, 1), bulbMat, bulbEntries, scene, false);

/* ---------------------------------------------------------------------------
   3. Fireworks — chunky toy bursts, launch tubes, sparkles
--------------------------------------------------------------------------- */
const burstPetalGeo = rbox(0.17, 0.44, 0.17, 0.075, 3);
const burstTipGeo = new THREE.DodecahedronGeometry(0.085, 1);
const sparkGeo = rbox(0.12, 0.12, 0.12, 0.035, 2);
const haloGeo = new THREE.DodecahedronGeometry(0.055, 1);
const burstPalettes = [
  [C.gold, C.goldDeep, C.cream],
  [C.raspberry, 0xf0a0bc, C.gold],
  [C.lavender, C.lavenderDeep, C.iceLight]
];
const burstCoreMats = burstPalettes.map(p => glowMat(p[0], 1.2));
const burstPetalMats = burstPalettes.map(p => glowMat(p[0], 0.7));
const burstTipMats = burstPalettes.map(p => glowMat(p[2], 1.0));

function buildBurst(x, y, z, paletteIdx, scale = 1, withLight = true){
  const group = new THREE.Group();
  group.position.set(x, y, z);
  scene.add(group);
  const palette = burstPalettes[paletteIdx % 3];
  const N = 14;
  // soft round core
  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * scale, 2), burstCoreMats[paletteIdx % 3]);
  core.castShadow = false; group.add(core);
  const petalEntries = [], tipEntries = [], sparkEntries = [], haloEntries = [];
  for (let k = 0; k < N; k++){
    const a = (k / N) * Math.PI * 2;
    const tilt = (k % 2 ? 0.14 : -0.10) + rr(-0.06, 0.06);
    const len = (0.88 + (k % 3) * 0.12) * scale;
    const ang = a;
    const px = Math.sin(ang) * len, py = Math.cos(ang) * len;
    petalEntries.push({
      p: [px, py, tilt], r: [0, rr(-0.12, 0.12), -ang + Math.PI],
      s: [scale * rr(0.9, 1.12), scale * rr(0.9, 1.15), scale],
      c: jitter(pick(palette), 0.015)
    });
    tipEntries.push({
      p: [Math.sin(ang) * (len + 0.26 * scale), Math.cos(ang) * (len + 0.26 * scale), tilt],
      r: [0, 0, 0], s: [scale, scale, scale], c: palette[2]
    });
  }
  instanced(burstPetalGeo, burstPetalMats[paletteIdx % 3], petalEntries, group, false);
  instanced(burstTipGeo, burstTipMats[paletteIdx % 3], tipEntries, group, false);
  // drifting diamond beads below each burst
  for (let k = 0; k < 6; k++){
    sparkEntries.push({
      p: [rr(-0.95, 0.95) * scale, -rr(1.05, 1.75) * scale, rr(-0.2, 0.2)],
      r: [rr(-0.3, 0.3), rr(0, 3), Math.PI / 4], s: [scale, scale, scale], c: pick(palette)
    });
  }
  instanced(sparkGeo, glowMat(palette[1], 0.55), sparkEntries, group, false);
  // faint chunky halo ring around the burst
  for (let k = 0; k < 16; k++){
    const a = (k / 16) * Math.PI * 2;
    haloEntries.push({
      p: [Math.sin(a) * 1.42 * scale, Math.cos(a) * 1.42 * scale, -0.06],
      r: [0, 0, 0], s: [scale * 0.8, scale * 0.8, scale * 0.8], c: palette[2]
    });
  }
  instanced(haloGeo, glowMat(palette[2], 0.45), haloEntries, group, false);
  if (withLight){
    const pl = addPointLight(0, 0, 0, palette[0], 8.0, false);
    pl.intensity = 1.2;
    group.userData.light = pl;
    fireworkLights.push(pl);
    group.add(pl);
  }
  return group;
}
// a sky full of chunky toy bursts at rest, staggered in height, depth and size
// rows: x, y, z, palette, scale, withLight
[
  [-2.85, 10.9, -1.4, 0, 0.92, true],
  [2.55, 11.7, -2.2, 1, 1.00, true],
  [-5.20, 12.2, -2.6, 2, 0.90, true],
  [0.10, 11.4, -3.6, 0, 0.84, true],
  [-8.60, 11.6, -3.4, 1, 0.72, false],
  [-6.80, 14.2, -3.0, 2, 0.62, false],
  [-4.10, 14.2, -4.4, 1, 0.70, false],
  [-1.35, 14.7, -3.2, 2, 0.64, false],
  [1.55, 13.8, -4.8, 0, 0.68, false],
  [4.20, 14.8, -3.3, 2, 0.72, false],
  [6.20, 12.2, -3.9, 0, 0.78, false],
  [8.40, 10.5, -2.9, 1, 0.66, false],
  [-11.40, 13.4, -4.6, 0, 0.58, false],
  [-10.20, 9.9, -3.2, 2, 0.54, false],
  [-8.10, 14.8, -5.0, 0, 0.52, false],
  [9.80, 14.4, -4.8, 2, 0.58, false],
  [11.20, 11.8, -3.6, 1, 0.60, false],
  [6.40, 14.9, -5.2, 1, 0.54, false]
].forEach(([x, y, z, palette, scale, withLight]) => buildBurst(x, y, z, palette, scale, withLight));

// 3 launch tubes on the front right, tilted outward, cream and raspberry bands
const TUBE_BASE = [3.85, SNOW_TOP + 0.10, 3.55];
addMesh(rbox(1.35, 0.20, 0.72, 0.08, 3), mat(C.wood, 0.92), TUBE_BASE[0], TUBE_BASE[1], TUBE_BASE[2]);
[-0.42, 0, 0.42].forEach((ox, i) => {
  const tilt = -0.16 + i * 0.16;
  const tube = addMesh(new THREE.CylinderGeometry(0.15, 0.17, 0.86, 14), mat(i === 1 ? C.raspberry : C.cream, 0.9),
    TUBE_BASE[0] + ox, SNOW_TOP + 0.58, TUBE_BASE[2], 0, 0, tilt);
  addMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), mat(C.raspberryDeep, 0.88),
    TUBE_BASE[0] + ox - Math.sin(tilt) * 0.38, SNOW_TOP + 0.98, TUBE_BASE[2], 0, 0, tilt);
  // small rounded cap beside each tube
  addMesh(new THREE.DodecahedronGeometry(0.10, 1), mat(C.gold, 0.85),
    TUBE_BASE[0] + ox, SNOW_TOP + 0.28, TUBE_BASE[2] + 0.48);
});

/* ---------------------------------------------------------------------------
   4. Town — 4 cottages, 8 snowy trees, little red toy car
--------------------------------------------------------------------------- */
const windowMat = glowMat(0xffd79a, 0.55);
const cottageSpecs = [
  [-4.35, -3.30, 0.18, 0], [4.35, -3.30, -0.18, 1],
  [-4.45, 1.40, Math.PI / 2 - 0.10, 2], [4.45, 1.40, -Math.PI / 2 + 0.10, 3]
];
cottageSpecs.forEach(([cx, cz, ry, idx]) => {
  const g = new THREE.Group();
  g.position.set(cx, SNOW_TOP, cz);
  g.rotation.y = ry;
  scene.add(g);
  const wallCol = idx % 2 ? 0xdce8f5 : C.cream;
  addMesh(rbox(1.85, 1.45, 1.65, 0.16, 4), mat(wallCol, 0.94), 0, 0.72, 0, 0, 0, 0, g);
  // thick softly rounded snow-covered roof, two overlapping rounded blocks
  addMesh(rbox(2.15, 0.34, 1.95, 0.14, 4), mat(C.snow[1], 0.94), 0, 1.56, 0, 0, 0, 0, g);
  addMesh(rbox(1.55, 0.28, 1.42, 0.12, 4), mat(C.snow[0], 0.94), 0, 1.80, 0, 0, 0, 0, g);
  // glowing rounded square window + snow ledge + chunky wooden door, facing the square
  const front = 0.84;
  addMesh(rbox(0.52, 0.48, 0.10, 0.08, 3), windowMat, -0.42, 0.92, front, 0, 0, 0, g);
  addMesh(rbox(0.64, 0.09, 0.18, 0.04, 2), mat(C.snow[0], 0.94), -0.42, 0.62, front + 0.04, 0, 0, 0, g);
  addMesh(rbox(0.48, 0.86, 0.12, 0.09, 3), doorMat, 0.46, 0.43, front, 0, 0, 0, g);
  addMesh(new THREE.DodecahedronGeometry(0.04, 1), brassMat, 0.62, 0.44, front + 0.08, 0, 0, 0, g);
});
addPointLight(-4.6, SNOW_TOP + 1.2, -2.4, 0xffc986, 4.8);
addPointLight(4.6, SNOW_TOP + 1.2, -2.4, 0xffc986, 4.8);

// 8 rounded snowy evergreens built from stacked chunky rounded blocks (never cones)
const TREE_POS = [
  [-5.25, -4.85, 1.05], [5.25, -4.85, 1.15], [-2.05, -5.10, 0.92], [2.25, -5.10, 1.00],
  [-5.30, 3.70, 0.95], [5.30, 3.70, 1.00], [-2.60, 4.75, 0.82], [2.80, 4.75, 0.88]
];
const treeEntries = [], snowCapEntries = [], treeBeadEntries = [];
TREE_POS.forEach(([x, z, s]) => {
  addMesh(rbox(0.34 * s, 0.85 * s, 0.34 * s, 0.10 * s, 3), mat(C.woodDark, 0.94), x, SNOW_TOP + 0.42 * s, z);
  [0, 1, 2, 3].forEach(tier => {
    const w = (1.28 - tier * 0.24) * s;
    const h = 0.50 * s;
    const y = SNOW_TOP + (0.86 + tier * 0.40) * s;
    treeEntries.push({ p: [x + rr(-0.02, 0.02), y, z + rr(-0.02, 0.02)],
      r: [0, rr(-0.12, 0.12), 0], s: [1, 1, 1], c: jitter(tier % 2 ? C.sage : C.sageDeep, 0.014) });
    snowCapEntries.push({ p: [x, y + h * 0.44, z], r: [0, 0, 0], s: [s, 1, s], c: jitter(C.snow[0], 0.008) });
  });
  for (let b = 0; b < 3; b++){
    const a = (b / 3) * Math.PI * 2 + rr(0, 1);
    treeBeadEntries.push({
      p: [x + Math.cos(a) * 0.52 * s, SNOW_TOP + (1.05 + rr(0, 0.5)) * s, z + Math.sin(a) * 0.52 * s],
      r: [0, 0, 0], s: [s, s, s], c: C.gold
    });
  }
});
instanced(rbox(1.28, 0.50, 1.28, 0.20, 4), SOFT_MAT.clone(), treeEntries);
instanced(rbox(1.24, 0.14, 1.24, 0.05, 3), SOFT_MAT.clone(), snowCapEntries, scene, false);
instanced(new THREE.DodecahedronGeometry(0.065, 1), bulbMat, treeBeadEntries, scene, false);

// little red toy car parked beside the rink
const CAR_X = -1.95, CAR_Z = 4.25, CAR_RY = 0.48;
const car = new THREE.Group();
car.position.set(CAR_X, SNOW_TOP, CAR_Z);
car.rotation.y = CAR_RY;
scene.add(car);
addMesh(rbox(1.48, 0.46, 0.82, 0.17, 4), mat(C.car, 0.72), 0, 0.42, 0, 0, 0, 0, car);
addMesh(rbox(0.76, 0.38, 0.70, 0.15, 4), mat(C.carDeep, 0.72), -0.10, 0.78, 0, 0, 0, 0, car);
const wheelGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14);
wheelGeo.rotateX(Math.PI / 2);
[-0.48, 0.48].forEach(wx => [-0.42, 0.42].forEach(wz =>
  addMesh(wheelGeo, mat(C.iron, 0.88), wx, 0.22, wz, 0, 0, 0, car)));
[-0.30, 0.30].forEach(lz => addMesh(new THREE.DodecahedronGeometry(0.075, 1), bulbMat, 0.74, 0.44, lz, 0, 0, 0, car));
addMesh(rbox(0.24, 0.22, 0.24, 0.06, 3), mat(C.lavender, 0.9), -0.10, 1.07, 0, 0, 0.2, 0, car);
addMesh(rbox(0.26, 0.06, 0.06, 0.02, 2), mat(C.gold, 0.85), -0.10, 1.07, 0, 0, 0.2, 0, car);

/* ---------------------------------------------------------------------------
   5. New Year details — countdown board, wreath & gifts
--------------------------------------------------------------------------- */
const SEG_W = 0.19, SEG_H = 0.12, SEG_D = 0.08;
// bit order: top, upper-left, upper-right, middle, lower-left, lower-right, bottom
const SEG_MAP = {
  '0': [1,1,1,0,1,1,1], '1': [0,0,1,0,0,1,0], '2': [1,0,1,1,1,0,1],
  '7': [1,0,1,0,0,1,0], ':': [0,0,0,0,0,0,0]
};
function addDigit(ch, cx, cy, cz, s = 1, color = C.cream){
  const segs = SEG_MAP[ch];
  if (!segs) return;
  const digitMat = glowMat(color, color === C.gold ? 0.35 : 0.25);
  if (ch === ':'){
    addMesh(new THREE.DodecahedronGeometry(0.04 * s, 1), digitMat, cx, cy + 0.10 * s, cz);
    addMesh(new THREE.DodecahedronGeometry(0.04 * s, 1), digitMat, cx, cy - 0.10 * s, cz);
    return;
  }
  const a = 0.22 * s;
  const positions = [
    [0, a], [-a / 2, a / 2], [a / 2, a / 2], [0, 0],
    [-a / 2, -a / 2], [a / 2, -a / 2], [0, -a]
  ];
  const rots = [0, Math.PI / 2, Math.PI / 2, 0, Math.PI / 2, Math.PI / 2, 0];
  segs.forEach((on, i) => {
    if (!on) return;
    const horiz = rots[i] === 0;
    addMesh(rbox((horiz ? SEG_W : SEG_H) * s, (horiz ? SEG_H : SEG_W) * s, SEG_D * s, 0.025 * s, 2),
      digitMat, cx + positions[i][0], cy + positions[i][1], cz);
  });
}
const BOARD_X = 2.25, BOARD_Z = -1.35;
addMesh(rbox(2.95, 1.96, 0.18, 0.12, 4), mat(C.woodDark, 0.94), BOARD_X, SNOW_TOP + 1.43, BOARD_Z);
addMesh(rbox(3.08, 0.13, 0.28, 0.05, 3), mat(C.snow[0], 0.94), BOARD_X, SNOW_TOP + 2.46, BOARD_Z);
[-1.10, 1.10].forEach(lx => addMesh(rbox(0.20, 0.62, 0.20, 0.06, 3), mat(C.woodDark, 0.94),
  BOARD_X + lx, SNOW_TOP + 0.28, BOARD_Z));
'2027'.split('').forEach((ch, i) => addDigit(ch, BOARD_X - 0.93 + i * 0.62, SNOW_TOP + 1.84, BOARD_Z + 0.13, 1.75));
'00:00'.split('').forEach((ch, i) => addDigit(ch, BOARD_X - 0.72 + i * 0.48, SNOW_TOP + 0.92, BOARD_Z + 0.13, 1.15, C.gold));

// chunky round green wreath with 3 raspberry berries on the tower door
for (let k = 0; k < 10; k++){
  const a = (k / 10) * Math.PI * 2;
  addMesh(new THREE.DodecahedronGeometry(0.085, 1), mat(k % 2 ? C.sage : C.sageDeep, 0.92),
    TX + Math.cos(a) * 0.20, 2.38 + Math.sin(a) * 0.20, TZ + TW / 2 + 0.13);
}
[0, 1, 2].forEach(k => {
  const a = k * 2.1;
  addMesh(new THREE.DodecahedronGeometry(0.055, 1), mat(C.raspberry, 0.88),
    TX + Math.cos(a) * 0.20, 2.38 + Math.sin(a) * 0.20, TZ + TW / 2 + 0.21);
});
// 3 ribboned gift boxes beside the tower steps
[[-1.45, -0.80, C.raspberry, C.gold], [-1.02, -0.62, C.lavender, C.cream], [-1.22, -1.06, C.cream, C.raspberry]].forEach(([gx, gz, c1, c2]) => {
  addMesh(rbox(0.34, 0.30, 0.34, 0.08, 3), mat(c1, 0.9), gx, SNOW_TOP + 0.20, gz);
  addMesh(rbox(0.36, 0.06, 0.08, 0.025, 2), mat(c2, 0.88), gx, SNOW_TOP + 0.20, gz);
  addMesh(rbox(0.08, 0.06, 0.36, 0.025, 2), mat(c2, 0.88), gx, SNOW_TOP + 0.20, gz);
});

/* ---------------------------------------------------------------------------
   Surroundings: picket fence, snowy bushes, rocks, reeds, sled, snowflakes
--------------------------------------------------------------------------- */
const FENCE_Z = 6.02;
const picketEntries = [];
for (let x = -5.35; x <= 5.35; x += 0.40){
  if (x > -1.05 && x < 1.05) continue; // gap where the path crosses
  picketEntries.push({
    p: [x, SNOW_TOP + 0.28 + rr(-0.01, 0.01), FENCE_Z],
    r: [0, rr(-0.03, 0.03), rr(-0.025, 0.025)],
    s: [1, rr(0.96, 1.05), 1], c: jitter(C.white, 0.006)
  });
}
instanced(rbox(0.12, 0.58, 0.10, 0.048, 3), WHITE_MAT, picketEntries);
// taller end posts flank the gap in the picket fence
[-1.05, 1.05].forEach((x) => {
  addMesh(rbox(0.16, 0.66, 0.14, 0.055, 3), mat(C.white, 0.9), x, SNOW_TOP + 0.32, FENCE_Z);
});
[[-3.20, 4.30], [3.20, 1.02]].forEach(([cx, len]) => {
  addMesh(rbox(len, 0.08, 0.065, 0.025, 2), mat(C.white, 0.9), cx, SNOW_TOP + 0.20, FENCE_Z);
  addMesh(rbox(len, 0.08, 0.065, 0.025, 2), mat(C.white, 0.9), cx, SNOW_TOP + 0.42, FENCE_Z);
});

// Stone approach steps facing the clock tower: ground -> gap in the picket fence -> central path
const STEP_BASE = floor.position.y, STEP_W = 2.30, STEP_D = 0.66;
const STEP_COUNT = 7, STEP_H = (SNOW_TOP - STEP_BASE) / STEP_COUNT;
for (let i = 0; i < STEP_COUNT; i++){
  const top = STEP_BASE + (i + 1) * STEP_H;
  const h = top - STEP_BASE;
  const z = 10.32 - i * 0.60;
  addMesh(rbox(STEP_W, h, STEP_D, 0.09, 4), mat(i % 2 ? C.stone[0] : C.stone[2], 0.94),
    0, STEP_BASE + h / 2, z);
  addMesh(rbox(STEP_W - 0.10, 0.045, 0.12, 0.02, 3), mat(C.snow[0], 0.94),
    0, top + 0.012, z - STEP_D / 2 + 0.10);
}
// two flat stone pavers joining the top step to the worn central path through the fence gap
[6.12, 5.70].forEach(z => {
  addMesh(rbox(1.84, 0.10, 0.42, 0.05, 3), mat(C.cream, 0.92), 0, SNOW_TOP + 0.045, z);
});

// small snowy bushes, rounded snow rocks, reeds at the pond, wooden sled
const bushEntries = [], rockEntries = [], reedEntries = [], cattailEntries = [];
for (let k = 0; k < 18; k++){
  const a = rr(0, Math.PI * 2), rad = rr(4.7, 5.8);
  const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
  if (x > -1.3 && x < 1.3 && z > 4.8) continue;
  bushEntries.push({ p: [x, SNOW_TOP + 0.18, z], r: [0, rr(0, 3), 0], s: [rr(0.8, 1.2), rr(0.7, 1.0), rr(0.8, 1.2)],
    c: jitter(k % 2 ? C.sage : C.sageDeep, 0.02) });
}
instanced(new THREE.DodecahedronGeometry(0.28, 1), SOFT_MAT.clone(), bushEntries, scene, false);
for (let k = 0; k < 14; k++){
  const x = rr(-5.5, 5.5), z = rr(-5.4, 5.4);
  if (Math.abs(x) < 2.6 && z > -1.7 && z < 3.0) continue;
  rockEntries.push({ p: [x, SNOW_TOP + 0.12, z], r: [0, rr(0, 3), 0], s: [rr(0.8, 1.3), rr(0.7, 1.0), rr(0.8, 1.2)],
    c: jitter(C.snowDeep, 0.01) });
}
instanced(new THREE.DodecahedronGeometry(0.20, 1), SOFT_MAT.clone(), rockEntries, scene, false);
// frozen pond in the back-left corner, flush with the snow
addMesh(rbox(1.55, 0.06, 1.20, 0.42, 4), mat(C.iceLight, 0.38), -4.55, SNOW_TOP + 0.015, -0.65);
for (let k = 0; k < 8; k++){
  const x = -5.25 + rr(0, 1.4), z = -1.35 + rr(0, 1.3);
  reedEntries.push({ p: [x, SNOW_TOP + 0.32, z], r: [rr(-0.12, 0.12), 0, rr(-0.12, 0.12)], s: [1, rr(0.8, 1.2), 1], c: C.sage });
  if (k % 2 === 0) cattailEntries.push({ p: [x, SNOW_TOP + 0.62, z], r: [0, 0, 0], s: [1, 1, 1], c: C.woodDark });
}
instanced(rbox(0.07, 0.58, 0.07, 0.025, 2), SOFT_MAT.clone(), reedEntries, scene, false);
instanced(new THREE.CylinderGeometry(0.055, 0.055, 0.20, 8), mat(C.woodDark, 0.92), cattailEntries, scene, false);
// small wooden sled leaning against the left cottage
addMesh(rbox(0.56, 0.08, 0.90, 0.04, 3), mat(C.wood, 0.9), -3.52, SNOW_TOP + 0.30, 0.65, 0.35, 0.25, 0);
[-0.22, 0.22].forEach(sx => addMesh(rbox(0.07, 0.07, 0.96, 0.03, 2), mat(C.woodDark, 0.9),
  -3.52 + sx, SNOW_TOP + 0.16, 0.65, 0.35, 0.25, 0));
// around 8 tiny chunky snowflakes hanging motionless above the square
const flakeEntries = [];
for (let k = 0; k < 8; k++){
  flakeEntries.push({ p: [rr(-4.2, 4.2), rr(6.8, 9.6), rr(-3.5, 3.5)],
    r: [rr(0, 1), rr(0, 3), Math.PI / 4], s: [1, 1, 1], c: C.snow[0] });
}
instanced(rbox(0.13, 0.13, 0.06, 0.02, 2), glowMat(C.snow[0], 0.25), flakeEntries, scene, false);

/* ---------------------------------------------------------------------------
   LIGHTING — Dusk / Midnight smooth transition
--------------------------------------------------------------------------- */
const duskBgColor = new THREE.Color(DUSK_BG), midBgColor = new THREE.Color(MID_BG);
const duskLightColor = new THREE.Color(0xffdfc4), midLightColor = new THREE.Color(0xa9b6e8);
const duskSkyColor = new THREE.Color(0xc9d6ff), midSkyColor = new THREE.Color(0x8794d0);
const duskFloorColor = new THREE.Color(0x685a84), midFloorColor = new THREE.Color(0x2c2246);
const duskHemiSky = new THREE.Color(0xfff4ee), midHemiSky = new THREE.Color(0x9ba8e0);
const duskHemiGround = new THREE.Color(0xd9cfe8), midHemiGround = new THREE.Color(0x65578c);

function applyLighting(t){
  // t = 0 dusk, 1 midnight
  scene.background.copy(duskBgColor).lerp(midBgColor, t);
  scene.fog.color.copy(scene.background);
  floorMat.color.copy(duskFloorColor).lerp(midFloorColor, t);
  floorMat.opacity = 0.20 + t * 0.08;
  duskLights.forEach(l => {
    l.intensity = (3.5 / 5) * (1 - t * 0.68);
    l.color.copy(duskLightColor).lerp(midLightColor, t);
  });
  skyLights.forEach(l => {
    l.intensity = (2.0 / 6) * (1 - t * 0.58);
    l.color.copy(duskSkyColor).lerp(midSkyColor, t);
  });
  hemi.intensity = 0.72 - t * 0.34;
  hemi.color.copy(duskHemiSky).lerp(midHemiSky, t);
  hemi.groundColor.copy(duskHemiGround).lerp(midHemiGround, t);
  windowMat.emissiveIntensity = 0.55 + t * 3.6;
  lanternGlassMat.emissiveIntensity = 0.50 + t * 4.2;
  bulbMat.emissiveIntensity = 0.60 + t * 4.0;
  burstCoreMats.forEach(m => { m.emissiveIntensity = 1.2 + t * 3.0; });
  burstPetalMats.forEach(m => { m.emissiveIntensity = 0.7 + t * 2.4; });
  lanternLights.forEach(l => { l.intensity = 0.20 + t * 16.0; });
  fireworkLights.forEach(l => { l.intensity = 1.2 + t * 7.0; });
  renderer.toneMappingExposure = 0.74 + t * 0.10;
}
const mode = createModeController({
  renderer,
  button: document.getElementById('modeBtn'),
  bodyClass: 'mode-on',
  offLabel: 'Midnight',
  onLabel: 'Dusk',
  apply: applyLighting
});

/* ---------------------------------------------------------------------------
   CAMERA — miniature framing, ground clamp, fly-to presets
--------------------------------------------------------------------------- */
// 5 parts × 3 elements × 2 details — each preset frames its exact subject above the buttons
const NAV = {
  'Clock tower': {
    p: [6.8, 7.0, 8.2], t: [0, 4.6, -2.6],
    elements: {
      'Tower body': {
        p: [4.8, 4.2, 5.4], t: [0, 3.2, -2.6],
        details: {
          'Coursed cream blocks': { p: [3.4, 5.0, 3.0], t: [0.85, 4.0, -2.6] },
          'Plinth and front door': { p: [3.2, 2.4, 3.4], t: [0, 1.85, -2.0] }
        }
      },
      'Clock face': {
        p: [3.0, 5.5, 3.8], t: [0, 4.72, -1.5],
        details: {
          'Dial and midnight hands': { p: [2.0, 5.0, 2.6], t: [0, 4.72, -1.5] },
          'Stone ring and boss': { p: [2.2, 5.9, 2.8], t: [0, 5.05, -1.5] }
        }
      },
      'Belfry and roof': {
        p: [4.6, 9.4, 5.0], t: [0, 7.5, -2.6],
        details: {
          'Round-topped bell openings': { p: [3.0, 7.6, 3.4], t: [0, 6.6, -2.6] },
          'Stepped rounded roof': { p: [3.2, 10.2, 3.4], t: [0, 8.2, -2.6] }
        }
      }
    }
  },
  'Square': {
    p: [6.8, 8.2, 8.2], t: [0, 1.4, 0.8],
    elements: {
      'Snowy paving': {
        p: [4.6, 6.8, 6.0], t: [-1.2, 1.0, 1.0],
        details: {
          'Rounded snow tiles': { p: [3.4, 5.0, 4.4], t: [-2.0, 1.0, 1.4] },
          'Kerbs and snow drifts': { p: [3.6, 3.4, 8.0], t: [0, 1.0, 5.3] }
        }
      },
      'Ice rink': {
        p: [4.2, 4.8, 6.4], t: [0, 1.0, 1.05],
        details: {
          'Pale blue ice slab': { p: [2.8, 3.8, 4.6], t: [0, 0.95, 1.05] },
          'Snow rim and benches': { p: [2.6, 3.2, 5.4], t: [0, 1.1, 2.7] }
        }
      },
      'String lights': {
        p: [4.6, 5.4, 6.2], t: [0, 3.0, 0.0],
        details: {
          'Bead strands and bulbs': { p: [3.2, 5.2, 4.0], t: [0, 3.2, -0.8] },
          'Wooden end posts': { p: [3.0, 4.2, 6.6], t: [-3.5, 2.4, 3.4] }
        }
      }
    }
  },
  'Fireworks': {
    p: [6.4, 12.2, 8.4], t: [0, 10.6, -0.8],
    elements: {
      'Launch tubes': {
        p: [6.2, 3.6, 7.4], t: [3.85, 1.5, 3.55],
        details: {
          'Cream and raspberry tubes': { p: [5.2, 2.8, 5.8], t: [3.85, 1.6, 3.55] },
          'Caps and wooden base': { p: [5.0, 2.3, 5.6], t: [3.85, 1.15, 3.85] }
        }
      },
      'Bursts': {
        p: [4.6, 12.8, 5.8], t: [0, 11.1, -1.8],
        details: {
          'Radiating rounded petals': { p: [6.4, 14.4, 7.4], t: [2.55, 12.6, -2.2] },
          'Tip beads': { p: [3.2, 12.8, 3.4], t: [-5.20, 12.2, -2.6] }
        }
      },
      'Sparkles': {
        p: [3.6, 11.6, 5.2], t: [-5.20, 11.1, -2.6],
        details: {
          'Drifting diamond beads': { p: [2.8, 10.4, 4.6], t: [-5.20, 10.8, -2.6] },
          'Soft bead halo': { p: [3.2, 12.2, 4.8], t: [-5.20, 12.2, -2.6] }
        }
      }
    }
  },
  'Town': {
    p: [7.4, 6.4, 7.8], t: [-0.8, 2.2, -0.6],
    elements: {
      'Cottages': {
        p: [5.2, 4.6, 5.6], t: [-4.35, 2.0, -3.3],
        details: {
          'Snow-covered roofs': { p: [4.0, 4.4, 4.0], t: [-4.35, 2.7, -3.3] },
          'Glowing windows and doors': { p: [3.4, 3.0, 4.2], t: [-4.35, 1.7, -2.5] }
        }
      },
      'Trees': {
        p: [5.0, 4.8, 7.4], t: [5.25, 2.3, -4.85],
        details: {
          'Stacked rounded blocks': { p: [3.6, 4.2, 5.6], t: [5.25, 2.4, -4.85] },
          'Snow caps and glow beads': { p: [3.2, 3.6, 5.2], t: [-5.3, 2.2, 3.7] }
        }
      },
      'Little red car': {
        p: [4.2, 3.4, 7.4], t: [-1.95, 1.35, 4.25],
        details: {
          'Rounded body and wheels': { p: [3.0, 2.4, 6.0], t: [-1.95, 1.3, 4.25] },
          'Headlights and roof gift': { p: [2.6, 2.6, 5.8], t: [-1.65, 1.9, 4.25] }
        }
      }
    }
  },
  'New Year details': {
    p: [5.6, 4.8, 6.4], t: [0.4, 2.3, -1.4],
    elements: {
      'Countdown board': {
        p: [2.35, 3.8, 3.8], t: [2.25, 2.35, -1.35],
        details: {
          '2027 raised blocks': { p: [2.25, 3.4, 2.2], t: [2.25, 2.70, -1.22] },
          'Legs and snow cap': { p: [2.30, 2.4, 2.6], t: [2.25, 1.65, -1.35] }
        }
      },
      'Lantern posts': {
        p: [5.4, 4.8, 6.6], t: [-3.5, 2.9, 3.4],
        details: {
          'Glowing paper lanterns': { p: [4.2, 4.2, 5.4], t: [-3.5, 3.5, 3.4] },
          'Stepped caps and tassels': { p: [4.0, 3.8, 5.2], t: [3.5, 3.3, 3.4] }
        }
      },
      'Wreath and gifts': {
        p: [3.4, 3.2, 3.8], t: [-0.7, 1.8, -1.7],
        details: {
          'Door wreath': { p: [2.4, 2.9, 1.8], t: [0, 2.38, -1.45] },
          'Ribboned gift boxes': { p: [2.6, 2.2, 2.0], t: [-1.25, 1.2, -0.85] }
        }
      }
    }
  }
};
/* ---------------------------------------------------------------------------
   Navigation
--------------------------------------------------------------------------- */
const navigation = createNavigation({
  camera, controls, nav: NAV, rows: ['row1', 'row2', 'row3'],
  home: {
    dir: [1.0, 0.74, 1.36], target: [0, 4.85, 0.55],
    radius: 12.0, narrowAspect: 0.85, narrowRadius: 12.6, fill: 1.04,
    minDistance: 28, maxDistance: 135
  },
  limits: {
    flyDuration: 950, targetLift: 0.22, cameraLift: 0.10,
    minDistances: { part: 8.5, element: 7.0, detail: 5.6 }
  }
});
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); celebrate(); }
});

/* ---------------------------------------------------------------------------
   Fireworks interaction: click open night sky to add a burst, Space for five
--------------------------------------------------------------------------- */
const dynamicBursts = [];
const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5); // z = -1.5
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;
renderer.domElement.addEventListener('pointerdown', e => { downPos = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
  downPos = null;
  if (moved > 6) return; // was a drag, not a click
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(skyPlane, hit)) return;
  if (hit.y < 8.8 || hit.y > 16.5) return; // open sky only, above rooftops
  addDynamicBurst(THREE.MathUtils.clamp(hit.x, -11.5, 11.5), hit.y, -1.5);
});
function addDynamicBurst(x, y, z){
  if (dynamicBursts.length >= 10){
    const old = dynamicBursts.shift();
    scene.remove(old.group);
    const li = fireworkLights.indexOf(old.group.userData.light);
    if (li >= 0) fireworkLights.splice(li, 1);
  }
  const idx = dynamicBursts.length % 3;
  const group = buildBurst(x, y, z, idx, 0.85);
  group.scale.setScalar(0.12);
  dynamicBursts.push({ group, start: performance.now() });
  renderer.shadowMap.needsUpdate = true;
}
function celebrate(){
  [[-6.2, 12.4, -2.4], [-3.4, 11.4, -2.0], [0.0, 13.2, -1.8],
   [3.2, 12.0, -1.4], [6.0, 11.6, -2.2]]
    .forEach(([x, y, z], i) => addDynamicBurst(x, y, z));
}

/* ---------------------------------------------------------------------------
   Render loop
--------------------------------------------------------------------------- */
function animateDynamicBursts(now){
  dynamicBursts.forEach(b => {
    const k = Math.min(1, (now - b.start) / 620);
    const s = easeInOut(k);
    b.group.scale.setScalar(0.12 + s * 0.73);
    b.group.position.y += 0.002 * (1 - s);
  });
}
startRenderLoop({
  renderer, scene, camera, controls, navigation, mode,
  cameraFloorY: 1.65, targetFloorY: 0.5,
  onFrame: animateDynamicBursts
});
