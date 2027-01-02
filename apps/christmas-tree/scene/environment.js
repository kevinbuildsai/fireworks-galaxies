import { disposeObject } from '@fireworks-galaxies/three-kit';
import { DEFAULT_MODE, resolveMode } from '../config.js';

/**
 * 环境层：夜空穹顶、程序化 HDRI、灯光、地面、圣诞红地毯、远景虚化光斑。
 * 一切主题差异由 preset.features / preset.colors 驱动，不判断主题 id。
 * 返回 { object, update, setDof, setMode, dispose }
 */
export function createEnvironment({ THREE, scene, config, rng, textures }) {
  const group = new THREE.Group();
  group.name = 'Environment';
  let dofEnabled = true;
  const initial = resolveMode(DEFAULT_MODE);
  const c0 = initial.colors;

  scene.background = new THREE.Color(c0.night);
  scene.fog = new THREE.FogExp2(c0.night, initial.fog.on);
  scene.environment = textures.env[initial.id];

  // 夜空穹顶
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(65, 32, 24),
    new THREE.MeshBasicMaterial({ map: textures.sky[initial.id], side: THREE.BackSide, depthWrite: false, fog: false })
  );
  group.add(sky);

  // 光照：暖烛光/壁炉为主，冷月色为辅
  const hemi = new THREE.HemisphereLight(c0.hemiSky, c0.hemiGround, c0.hemiIntensity);
  group.add(hemi);
  const ambient = new THREE.AmbientLight(c0.ambient, c0.ambientIntensity);
  group.add(ambient);

  const moon = new THREE.DirectionalLight(c0.moon, c0.moonIntensity);
  moon.position.set(-6, 8, -4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 30;
  moon.shadow.camera.left = -8;
  moon.shadow.camera.right = 8;
  moon.shadow.camera.top = 8;
  moon.shadow.camera.bottom = -8;
  moon.shadow.bias = -0.0005;
  moon.shadow.radius = 4;
  group.add(moon);

  const warm = new THREE.SpotLight(c0.warmKey, c0.warmIntensity.on, 22, Math.PI / 3.4, 0.55, 1.4);
  warm.position.set(4.5, 7, 5.5);
  warm.castShadow = true;
  warm.shadow.mapSize.set(1024, 1024);
  warm.shadow.bias = -0.0005;
  group.add(warm);

  const fill = new THREE.PointLight(c0.fill, c0.fillIntensity, 14, 1.6);
  fill.position.set(-4.5, 2.8, 4.5);
  group.add(fill);

  const rim = new THREE.PointLight(c0.rim, c0.rimIntensity, 12, 1.6);
  rim.position.set(0.5, 4.2, -4.5);
  group.add(rim);

  // 壁炉火光：低位暖色点光源 + 地面摇曳光斑（由 features.fireplace 控制）
  const fireplace = new THREE.PointLight(0xff7a2a, 26, 12, 1.6);
  fireplace.name = 'FireplaceLight';
  fireplace.position.set(-4.2, 1.1, 2.2);
  group.add(fireplace);

  const fireSpots = [];
  for (let i = 0; i < 6; i++) {
    const baseScale = rng.range(1.8, 2.9);
    const sp = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: textures.softDot,
        color: i % 2 ? 0xffa844 : 0xff6f2c,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        fog: false,
      })
    );
    sp.name = `FireSpot${i}`;
    sp.rotation.x = -Math.PI / 2;
    sp.rotation.z = -0.55 + i * 0.12;
    sp.position.set(-3.7 + i * 1.05, 0.02 + i * 0.001, 2.7 - i * 0.42);
    sp.scale.set(baseScale, baseScale * 0.62, 1);
    sp.userData = { phase: rng.range(0, Math.PI * 2), baseOpacity: rng.range(0.2, 0.36), baseScale };
    group.add(sp);
    fireSpots.push(sp);
  }

  // 地面：边缘径向渐隐融入夜色，消除生硬地平线
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({
      map: textures.wood,
      alphaMap: textures.floorAlpha,
      transparent: true,
      color: c0.floor,
      roughness: c0.floorRoughness,
      metalness: 0.02,
      envMapIntensity: 0.5,
    })
  );
  floor.name = 'Floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  group.add(floor);

  // 圣诞红地毯 + 双金圈（由 features.rug 控制）
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(2.85, 56),
    new THREE.MeshStandardMaterial({ color: c0.rug, roughness: 0.94 })
  );
  rug.name = 'Rug';
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.008;
  rug.receiveShadow = true;
  group.add(rug);

  const goldTrim = new THREE.MeshStandardMaterial({
    color: c0.trim, roughness: 0.28, metalness: 0.78, envMapIntensity: 1.4,
  });
  const trimGroup = new THREE.Group();
  trimGroup.name = 'GoldTrim';
  for (const [r0, r1] of [[2.62, 2.68], [2.48, 2.505]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), goldTrim);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    trimGroup.add(ring);
  }
  group.add(trimGroup);

  // 雪地起伏（由 features.snowDrifts 控制）
  const snowDrifts = new THREE.Group();
  snowDrifts.name = 'SnowDrifts';
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xdbe9f7, roughness: 0.9, metalness: 0, envMapIntensity: 0.6,
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng.range(-0.2, 0.2);
    const r = rng.range(2.9, 5.4);
    const s = rng.range(0.55, 1.3);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), snowMat);
    mound.scale.set(s * 1.6, s * 0.22, s * 1.2);
    mound.position.set(Math.cos(a) * r, 0.01, Math.sin(a) * r);
    mound.receiveShadow = true;
    snowDrifts.add(mound);
  }
  group.add(snowDrifts);

  // 远景虚化光斑
  const bokeh = [];
  for (let i = 0; i < config.particles.bokeh; i++) {
    const a = (i / config.particles.bokeh) * Math.PI * 2 + rng.range(0, 0.3);
    const baseOpacity = rng.range(0.18, 0.32);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.softDot,
      color: c0.bokeh[i % c0.bokeh.length],
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const scale = rng.range(0.5, 1.2);
    sp.scale.set(scale, scale, 1);
    const baseY = rng.range(1.5, 6.5);
    sp.position.set(Math.cos(a) * rng.range(7, 11), baseY, -3 - rng.range(0, 5));
    sp.userData = { baseY, baseOpacity, phase: rng.range(0, Math.PI * 2) };
    group.add(sp);
    bokeh.push(sp);
  }

  /** 暖主光强度由柔焦开关决定的唯一计算入口 */
  const getWarmIntensity = (preset) =>
    dofEnabled ? preset.colors.warmIntensity.on : preset.colors.warmIntensity.off;

  const applyModeVisuals = (preset) => {
    const c = preset.colors;
    const f = preset.features;
    scene.background.set(c.night);
    scene.fog.color.set(c.night);
    scene.environment = textures.env[preset.id];
    sky.material.map = textures.sky[preset.id];
    sky.material.needsUpdate = true;

    hemi.color.set(c.hemiSky);
    hemi.groundColor.set(c.hemiGround);
    hemi.intensity = c.hemiIntensity;
    ambient.color.set(c.ambient);
    ambient.intensity = c.ambientIntensity;
    moon.color.set(c.moon);
    moon.intensity = c.moonIntensity;
    warm.color.set(c.warmKey);
    warm.intensity = getWarmIntensity(preset);
    fill.color.set(c.fill);
    fill.intensity = c.fillIntensity;
    rim.color.set(c.rim);
    rim.intensity = c.rimIntensity;

    floor.material.map = f.woodFloor ? textures.wood : null;
    floor.material.color.set(c.floor);
    floor.material.roughness = c.floorRoughness;
    floor.material.needsUpdate = true;
    rug.visible = f.rug;
    trimGroup.visible = f.rug;
    snowDrifts.visible = f.snowDrifts;
    fireplace.visible = f.fireplace;
    fireSpots.forEach((s) => { s.visible = f.fireplace; });

    bokeh.forEach((b, i) => {
      b.material.color.setHex(c.bokeh[i % c.bokeh.length]);
      b.material.opacity = Math.min(0.6, b.userData.baseOpacity * c.bokehGain);
    });
    scene.fog.density = dofEnabled ? preset.fog.on : preset.fog.off;
  };

  applyModeVisuals(initial);

  return {
    object: group,
    update(t, state = {}) {
      for (const b of bokeh) {
        b.position.y = b.userData.baseY + Math.sin(t * 0.5 + b.userData.phase) * 0.25;
      }
      const preset = state.preset;
      if (!preset?.features.fireplace) return;
      // 多频叠加的火光摇曳，比单一正弦更自然
      const flicker = 0.86 + 0.09 * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 11.7 + 1.2) + 0.03 * Math.sin(t * 19.1);
      fireplace.intensity = 26 * flicker;
      warm.intensity = getWarmIntensity(preset) * (0.94 + 0.06 * flicker);
      for (const s of fireSpots) {
        const f = 0.8 + 0.18 * Math.sin(t * (4.2 + s.userData.phase) + s.userData.phase) + 0.08 * Math.sin(t * 10.3 + s.userData.phase);
        s.material.opacity = s.userData.baseOpacity * f;
        const w = s.userData.baseScale * (0.94 + 0.08 * f);
        s.scale.set(w, w * 0.62, 1);
      }
    },
    setDof(enabled, preset = resolveMode(DEFAULT_MODE)) {
      dofEnabled = enabled;
      scene.fog.density = enabled ? preset.fog.on : preset.fog.off;
      warm.intensity = getWarmIntensity(preset);
    },
    setMode(preset) {
      applyModeVisuals(preset);
    },
    dispose() {
      disposeObject(group);
      scene.environment = null;
    },
  };
}
