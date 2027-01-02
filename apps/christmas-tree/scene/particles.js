import { disposeObject } from '@fireworks-galaxies/three-kit';

/**
 * 可复用的粒子场工厂：支持下落/上升、方形/环形分布、帧率无关速度。
 * 用于细雪、前景柔焦大雪与上升金粉。
 */
export function createParticleField({
  THREE, rng, textures,
  count, size, opacity, color = 0xffffff,
  range = 14, height = 8,
  innerRadius = 0, outerRadius = 0,
  speed = [0.6, 1.8], direction = -1,
  additive = true, sway = 0.18,
}) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const ring = outerRadius > 0;

  const spawn = (i) => {
    if (ring) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(innerRadius, outerRadius);
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 2] = Math.sin(a) * r;
    } else {
      positions[i * 3] = rng.range(-range / 2, range / 2);
      positions[i * 3 + 2] = rng.range(-range / 2, range / 2);
    }
    positions[i * 3 + 1] = rng.range(0, height);
    speeds[i] = rng.range(speed[0], speed[1]);
  };
  for (let i = 0; i < count; i++) spawn(i);

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color, size, map: textures.softDot,
    transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'ParticleField';

  return {
    object: points,
    material,
    setVisible(v) { points.visible = v; },
    update(t, dt, { speedBoost = 1 } = {}) {
      const p = geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        p[i * 3 + 1] += direction * speeds[i] * dt * speedBoost;
        p[i * 3] += Math.sin(t + i) * sway * dt;
        if (direction < 0 && p[i * 3 + 1] < 0) spawn(i);
        else if (direction > 0 && p[i * 3 + 1] > height) spawn(i);
      }
      geometry.attributes.position.needsUpdate = true;
    },
    dispose() { disposeObject(points); },
  };
}

/**
 * 组合氛围粒子：细雪 + 前景柔焦大雪 + 上升金粉。
 * 返回 { object, update, setVisible, dispose }
 */
export function createAtmosphere({ THREE, config, rng, textures }) {
  const group = new THREE.Group();
  group.name = 'Atmosphere';
  const { fineSnow, nearSnow, goldenDust } = config.particles;
  let visible = true;

  const fields = [
    createParticleField({ THREE, rng, textures, count: fineSnow, size: 0.075, opacity: 0.85,
      range: 14, height: 8, speed: [0.6, 1.8] }),
    createParticleField({ THREE, rng, textures, count: nearSnow, size: 0.22, opacity: 0.45,
      range: 11, height: 8, speed: [0.5, 1.6] }),
    createParticleField({ THREE, rng, textures, count: goldenDust, size: 0.09, opacity: 0.55,
      color: 0xffd98a, height: 6.4, innerRadius: 0.5, outerRadius: 2.8,
      speed: [0.25, 0.85], direction: 1 }),
    // 壁炉上升的暖色火星（由 features.embers 控制）
    createParticleField({ THREE, rng, textures, count: 42, size: 0.065, opacity: 0.7,
      color: 0xff8b3c, height: 5.2, innerRadius: 3.0, outerRadius: 4.8,
      speed: [0.45, 1.25], direction: 1, sway: 0.35 }),
  ];
  fields.forEach((f) => group.add(f.object));

  const syncVisibility = (preset) => {
    fields[0].setVisible(visible);
    fields[1].setVisible(visible);
    fields[2].setVisible(visible);
    fields[3].setVisible(visible && Boolean(preset?.features.embers));
  };

  return {
    object: group,
    setVisible(v, preset) {
      visible = v;
      syncVisibility(preset);
    },
    setMode(preset) {
      fields[0].material.opacity = preset.particles.snowFineOpacity;
      fields[1].material.opacity = preset.particles.snowNearOpacity;
      fields[2].material.color.set(preset.colors.dust);
      // fields[2].material.opacity 由 update() 每帧计算，此处不重复赋值
      syncVisibility(preset);
    },
    update(t, dt, state = {}) {
      const boost = state.celebrateT || 0;
      fields[0].update(t, dt);
      fields[1].update(t, dt);
      fields[2].update(t, dt, { speedBoost: 1 + boost * 2.2 });
      if (state.preset) {
        fields[2].material.opacity = Math.min(0.95,
          state.preset.particles.dustOpacity + 0.12 * Math.sin(t * 1.5) + boost * 0.12);
        if (state.preset.features.embers) fields[3].update(t, dt);
      }
    },
    dispose() { fields.forEach((f) => f.dispose()); },
  };
}
