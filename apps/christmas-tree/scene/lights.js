import { treeRadius } from '../config.js';
import { disposeObject } from '@fireworks-galaxies/three-kit';
import { makeGlowTexture } from '../textures/procedural.js';

/**
 * 彩灯串：电线、发光灯泡、按灯色生成的光晕、局部照明点光源。
 * 返回 { object, update, setEnabled, dispose }
 */
export function createLightString({ THREE, config, rng, textures }) {
  const group = new THREE.Group();
  group.name = 'LightString';
  const { lights: cfg, tree, colors } = config;
  const dummy = new THREE.Object3D();

  // 沿树轮廓的螺旋电线
  const wirePts = [];
  for (let i = 0; i <= 150; i++) {
    const t = 0.08 + (i / 150) * 0.86;
    const y = 0.45 + t * (tree.height - 0.65);
    const rad = treeRadius(t, tree) * 1.05;
    const a = t * Math.PI * 2 * cfg.turns;
    wirePts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  const wireCurve = new THREE.CatmullRomCurve3(wirePts);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 240, 0.007, 5, false),
    new THREE.MeshStandardMaterial({ color: 0x122018, roughness: 0.9 })
  );
  group.add(wire);

  const baseColors = colors.bulbPalette.map((c) => new THREE.Color(c));
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    cfg.count
  );
  bulbs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cfg.count * 3), 3);

  const glowTextures = new Map();
  const glows = [];
  const bulbColors = [];
  const phases = [];
  for (let i = 0; i < cfg.count; i++) {
    const p = wireCurve.getPointAt(i / (cfg.count - 1));
    dummy.position.copy(p);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);

    const colorHex = colors.bulbPalette[Math.floor(i / cfg.spacing) % colors.bulbPalette.length];
    const base = baseColors[Math.floor(i / cfg.spacing) % baseColors.length];
    bulbColors.push(base.clone());
    phases.push(rng.range(0, Math.PI * 2));
    bulbs.setColorAt(i, base);

    if (!glowTextures.has(colorHex)) glowTextures.set(colorHex, makeGlowTexture(THREE, colorHex));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTextures.get(colorHex),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }));
    sp.scale.set(0.5, 0.5, 1);
    sp.position.copy(p);
    group.add(sp);
    glows.push(sp);
  }
  bulbs.instanceColor.needsUpdate = true;
  group.add(bulbs);

  // 少量真实点光源让彩灯照亮松针与积雪
  const bulbLights = [
    new THREE.PointLight(0xff6a4a, 2.2, 4.2, 2),
    new THREE.PointLight(0xffd066, 2.4, 4.5, 2),
    new THREE.PointLight(0xffa04a, 2.0, 4.0, 2),
  ];
  bulbLights[0].position.set(-0.9, 2.1, 1.0);
  bulbLights[1].position.set(0.9, 3.3, 0.7);
  bulbLights[2].position.set(-0.4, 1.3, -0.9);
  bulbLights.forEach((l) => group.add(l));

  let enabled = true;
  let introT = 0;
  const tmp = new THREE.Color();

  return {
    object: group,
    setEnabled(v) {
      enabled = v;
      bulbs.visible = v;
      glows.forEach((g) => { g.visible = v; });
      bulbLights.forEach((l) => { l.visible = v; });
    },
    update(t, dt, state = {}) {
      introT += dt;
      if (!enabled) return;
      const boost = state.celebrateT || 0;
      for (let i = 0; i < cfg.count; i++) {
        // 开场自下而上依次点亮，保底 0.65 让首屏即璀璨
        const lit = 0.65 + 0.35 * Math.min(1, Math.max(0, (introT - (i / cfg.count) * cfg.introDuration) * 4));
        const b = (0.68 + 0.32 * Math.sin(t * 2.3 + phases[i])) * lit * (1 + boost * 0.22);
        tmp.copy(bulbColors[i]).multiplyScalar(Math.min(b, 1.6));
        bulbs.setColorAt(i, tmp);
        glows[i].material.opacity = Math.min(0.95, 0.25 + 0.65 * Math.min(b, 1.2));
        const gs = 0.45 + 0.18 * Math.min(b, 1.3) + (boost > 0 ? 0.1 : 0);
        glows[i].scale.set(gs, gs, 1);
      }
      bulbs.instanceColor.needsUpdate = true;
      bulbLights.forEach((l, i) => { l.intensity = 2.0 + 0.6 * Math.sin(t * 2.5 + i * 2) + boost * 1.2; });
    },
    dispose() {
      disposeObject(group); // 光晕贴图随 sprite 材质一并释放，避免重复 dispose
      glowTextures.clear();
    },
  };
}
