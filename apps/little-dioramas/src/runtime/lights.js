import * as THREE from 'three';

/**
 * Soft studio light rig: a tight cluster of warm key lights (sun / dusk), a
 * dome of weak cool sky lights, and one hemisphere fill. Every directional
 * light casts its own wide-radius shadow; intensities are authored as a whole
 * rig total and split evenly between the lights of that group.
 */
export function createLightRig(scene, config) {
  const { key, sky, hemi, shadow } = config;
  const keyLights = [];
  const skyLights = [];

  function makeShadowLight(color, intensity, position, radius, mapSize) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(position[0], position[1], position[2]);
    light.castShadow = true;
    light.shadow.mapSize.set(mapSize, mapSize);
    light.shadow.camera.left = shadow.left;
    light.shadow.camera.right = shadow.right;
    light.shadow.camera.top = shadow.top;
    light.shadow.camera.bottom = shadow.bottom;
    light.shadow.camera.near = shadow.near;
    light.shadow.camera.far = shadow.far;
    light.shadow.bias = shadow.bias;
    light.shadow.normalBias = shadow.normalBias;
    light.shadow.radius = radius;
    scene.add(light);
    return light;
  }

  key.positions.forEach((position) => {
    keyLights.push(makeShadowLight(key.color, key.intensity / key.positions.length, position, key.radius, key.mapSize));
  });
  sky.positions.forEach((position) => {
    skyLights.push(makeShadowLight(sky.color, sky.intensity / sky.positions.length, position, sky.radius, sky.mapSize));
  });

  const hemisphere = new THREE.HemisphereLight(hemi.skyColor, hemi.groundColor, hemi.intensity);
  scene.add(hemisphere);

  return { keyLights, skyLights, hemisphere };
}
