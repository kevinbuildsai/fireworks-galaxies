import { treeRadius } from '../config.js';
import { disposeObject } from '@fireworks-galaxies/three-kit';
import { starGeometry } from './geometry.js';

/**
 * 树体层：树干、次表面散射松针、积雪、装饰球、红丝绒花环、金珠串、星形挂饰。
 * 返回 { object, setSSS, update, dispose }
 */
export function createTree({ THREE, config, rng, textures }) {
  const group = new THREE.Group();
  group.name = 'Tree';
  const { tree, garland, colors } = config;
  const dummy = new THREE.Object3D();

  // 树干（轻微弯曲）
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.28, tree.height, 12, 6);
  const pos = trunkGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + tree.height / 2) / tree.height;
    pos.setX(i, pos.getX(i) + Math.sin(t * 3) * 0.04 * t);
    pos.setZ(i, pos.getZ(i) + Math.cos(t * 2) * 0.03 * t);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, new THREE.MeshStandardMaterial({
    color: 0x2a1a10, roughness: 0.95, metalness: 0.02,
    normalMap: textures.barkNormal, normalScale: new THREE.Vector2(1.2, 1.2),
  }));
  trunk.position.y = tree.height / 2;
  trunk.castShadow = trunk.receiveShadow = true;
  group.add(trunk);

  // 松针簇：给标准材质注入透光(SSS)近似
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, // 由 instanceColor 决定最终颜色，避免双重相乘变暗
    map: textures.needle,
    roughness: 0.85,
    metalness: 0,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    normalMap: textures.noiseNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
  });
  const sss = { value: 1.0 };
  foliageMat.onBeforeCompile = (sh) => {
    sh.uniforms.uSSS = sss;
    sh.uniforms.uSunDir = { value: new THREE.Vector3(4.5, 7, 5.5).normalize() };
    sh.fragmentShader = 'uniform float uSSS;\nuniform vec3 uSunDir;\n' + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       #ifdef USE_MAP
         float sssDot=max(0.0,dot(normalize(normal),-uSunDir));
         vec3 sssCol=vec3(0.36,0.52,0.18)*pow(sssDot,2.0)*uSSS*diffuseColor.rgb*1.5;
         totalEmissiveRadiance+=sssCol;
       #endif`
    );
  };

  const foliage = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), foliageMat, tree.clusters);
  foliage.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colorArr = new Float32Array(tree.clusters * 3);
  const cLow = new THREE.Color(colors.foliageLow);
  const cMid = new THREE.Color(colors.foliageMid);
  const cTop = new THREE.Color(colors.foliageTop);
  const cc = new THREE.Color();
  let idx = 0;
  for (let l = 0; l < tree.layers; l++) {
    const t = l / (tree.layers - 1);
    const rad = treeRadius(t, tree);
    const y = 0.38 + t * (tree.height - 0.48) + rng.range(-0.06, 0.06) * (1 - t);
    // 簇数与该层周长成正比，保证从树底到树尖的弧向间距一致
    const count = Math.max(8, Math.round(rad * tree.foliageDensity));
    const taper = 0.78 + 0.22 * (1 - t); // 针叶尺寸随树尖自然收小
    for (let i = 0; i < count && idx < tree.clusters; i++) {
      const a = ((i + rng.range(-0.32, 0.32)) / count) * Math.PI * 2 + l * 0.37;
      // 近半数的簇填在内圈遮住树干，其余铺在外圈保持轮廓丰满
      const rr = rad * (rng.next() < 0.46 ? rng.range(0.04, 0.58) : rng.range(0.58, 1.08));
      dummy.position.set(Math.cos(a) * rr, y + rng.range(-0.05, 0.05), Math.sin(a) * rr);
      dummy.rotation.set(-0.4 + rng.range(0, 0.5) + (1 - t) * 0.3, a, rng.range(-0.3, 0.3));
      const sc = rng.range(0.62, 1.02) * taper;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      foliage.setMatrixAt(idx, dummy.matrix);
      if (t < 0.5) cc.copy(cLow).lerp(cMid, t * 2);
      else cc.copy(cMid).lerp(cTop, (t - 0.5) * 2);
      cc.offsetHSL(rng.range(-0.015, 0.015), rng.range(-0.05, 0.05), rng.range(-0.06, 0.06));
      colorArr[idx * 3] = cc.r;
      colorArr[idx * 3 + 1] = cc.g;
      colorArr[idx * 3 + 2] = cc.b;
      idx++;
    }
  }
  foliage.count = idx;
  foliage.instanceColor = new THREE.InstancedBufferAttribute(colorArr, 3);
  foliage.castShadow = foliage.receiveShadow = true;
  group.add(foliage);

  // 枝顶积雪
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf5f7fb, roughness: 0.58, metalness: 0.02,
    normalMap: textures.noiseNormal, normalScale: new THREE.Vector2(0.15, 0.15),
  });
  const snowMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), snowMat, tree.snowCount);
  let si = 0;
  for (let l = 1; l < tree.layers; l++) {
    const t = l / (tree.layers - 1);
    const y = 0.38 + t * (tree.height - 0.48);
    const rad = treeRadius(t, tree);
    const n = rng.int(4, 6);
    const taper = 0.72 + 0.28 * (1 - t);
    for (let i = 0; i < n && si < tree.snowCount; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rr = rad * rng.range(0.55, 1.0);
      dummy.position.set(Math.cos(a) * rr, y + rng.range(0.08, 0.22), Math.sin(a) * rr);
      dummy.rotation.set(0, 0, 0);
      const s = rng.range(0.05, 0.1) * taper;
      dummy.scale.set(s, s * 0.3, s);
      dummy.updateMatrix();
      snowMesh.setMatrixAt(si++, dummy.matrix);
    }
  }
  snowMesh.count = si;
  snowMesh.castShadow = true;
  group.add(snowMesh);

  // 装饰球（磨砂红 + 亮金，带金属帽与挂钩）
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe0d5b8, roughness: 0.28, metalness: 0.8 });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb51f24, roughness: 0.3, metalness: 0.12, envMapIntensity: 1.3,
  });
  const goldBallMat = new THREE.MeshStandardMaterial({
    color: 0xd9b14a, roughness: 0.12, metalness: 0.78, envMapIntensity: 1.6,
  });
  const ballGeo = new THREE.SphereGeometry(1, 20, 16);
  const capGeo = new THREE.CylinderGeometry(0.35, 0.4, 0.3, 10);
  const hookGeo = new THREE.TorusGeometry(0.15, 0.04, 6, 12);
  for (let i = 0; i < tree.ornamentCount; i++) {
    const t = rng.range(0.15, 0.9);
    const y = 0.6 + t * (tree.height - 1.0);
    const rad = treeRadius(t, tree) * rng.range(0.7, 1.1);
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(0.09, 0.16);
    const g = new THREE.Group();
    const ball = new THREE.Mesh(ballGeo, rng.next() < 0.55 ? redMat : goldBallMat);
    ball.scale.setScalar(r);
    ball.castShadow = ball.receiveShadow = true;
    g.add(ball);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.scale.setScalar(r);
    cap.position.y = r * 0.95;
    g.add(cap);
    const hook = new THREE.Mesh(hookGeo, capMat);
    hook.scale.setScalar(r);
    hook.position.y = r * 1.15;
    g.add(hook);
    g.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    group.add(g);
  }

  // 红丝绒花环（螺旋曲线）
  const garlandPts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const y = 0.55 + t * (tree.height - 0.95);
    const rad = treeRadius(t, tree) * 1.02;
    const a = t * Math.PI * 2 * garland.turns + Math.sin(t * 19) * 0.05;
    garlandPts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  const garlandMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 240, garland.tubeRadius, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x861922, roughness: 0.9, metalness: 0.02 })
  );
  garlandMesh.castShadow = true;
  group.add(garlandMesh);

  // 金色珠串（与红丝绒绳交错）
  const beads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(garland.beadRadius, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xe3bb58, roughness: 0.18, metalness: 0.8, envMapIntensity: 1.5 }),
    garland.beadCount
  );
  for (let i = 0; i < garland.beadCount; i++) {
    const t = i / garland.beadCount;
    const y = 0.5 + t * (tree.height - 0.9);
    const rad = treeRadius(t, tree) * 1.05;
    const a = t * Math.PI * 2 * garland.turns + Math.PI + Math.sin(t * 23) * 0.05;
    dummy.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    beads.setMatrixAt(i, dummy.matrix);
  }
  beads.castShadow = true;
  group.add(beads);

  // 星形挂饰
  const hangingStars = [];
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xeec554, roughness: 0.22, metalness: 0.75,
    emissive: 0x5a3e00, emissiveIntensity: 0.4, envMapIntensity: 1.4,
  });
  for (let i = 0; i < tree.starCount; i++) {
    const t = rng.range(0.3, 0.9);
    const y = 0.8 + t * (tree.height - 1.2);
    const rad = treeRadius(t, tree) * rng.range(0.6, 1.1);
    const a = rng.range(0, Math.PI * 2);
    const m = new THREE.Mesh(starGeometry(THREE, rng.range(0.08, 0.15)), starMat);
    m.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    m.rotation.set(rng.range(0, 3), rng.range(0, 3), rng.range(0, 3));
    m.castShadow = true;
    m.userData.spin = i % 2 ? 1 : -1;
    group.add(m);
    hangingStars.push(m);
  }

  return {
    object: group,
    setSSS(enabled) { sss.value = enabled ? 1 : 0; },
    update(_t, dt) {
      for (const s of hangingStars) s.rotation.y += dt * 0.3 * s.userData.spin;
    },
    dispose() { disposeObject(group); },
  };
}
