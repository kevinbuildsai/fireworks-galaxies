import { disposeObject } from '@fireworks-galaxies/three-kit';
import { starGeometry } from './geometry.js';

/**
 * 树顶星：五角星、十字星芒、顶部照明点光源。
 * 返回 { object, starMesh, update, setLightsEnabled, dispose }
 */
export function createTopper({ THREE, config, textures }) {
  const group = new THREE.Group();
  group.name = 'Topper';
  const { topper: cfg, tree } = config;
  const y = tree.height + cfg.lift;
  const r = cfg.radius;

  const starMesh = new THREE.Mesh(starGeometry(THREE, r), new THREE.MeshStandardMaterial({
    color: 0xffe27a,
    roughness: 0.18,
    metalness: 0.6,
    emissive: 0xffc84a,
    emissiveIntensity: 1.1,
    envMapIntensity: 1.6,
  }));
  starMesh.position.y = y;
  starMesh.castShadow = true;
  group.add(starMesh);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.starFlare,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  }));
  glow.scale.set(1.65, 1.65, 1);
  glow.position.y = y;
  group.add(glow);

  const light = new THREE.PointLight(0xffd27a, 4.0, 7, 1.8);
  light.position.y = y + 0.02;
  group.add(light);

  let lightsEnabled = true;
  const baseLight = 4.0;

  return {
    object: group,
    starMesh,
    setLightsEnabled(v) {
      lightsEnabled = v;
      light.intensity = v ? baseLight : 1.5;
    },
    update(t, state = {}) {
      const boost = state.celebrateT || 0;
      starMesh.rotation.y = Math.sin(t * 0.4) * 0.1; // 轻微摆动，保持顶角垂直、星形端正
      glow.material.opacity = Math.min(1, 0.45 + 0.16 * Math.sin(t * 2) + boost * 0.1);
      const flare = 1.6 + 0.16 * Math.sin(t * 2) + boost * 0.28;
      glow.scale.set(flare, flare, 1);
      light.intensity = (lightsEnabled ? baseLight : 1.5) + Math.sin(t * 2) * 0.6 + boost * 2;
    },
    dispose() { disposeObject(group); },
  };
}
