import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Renderer, scene, camera, orbit controls and the soft shadow-catching floor.
 * Renderer setup is shared: ACES filmic tone mapping, PCF shadows with a
 * tunable radius, and static shadow maps that scenes refresh on mode switches.
 */
function showStageError(message) {
  const box = document.createElement('div');
  box.className = 'stage-error';
  box.setAttribute('role', 'alert');
  box.textContent = message;
  document.body.appendChild(box);
}

export function createStage(options) {
  const { background, fog, cameraFar, exposure, floor, controls: controlOpts } = options;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    showStageError('WebGL is unavailable — this diorama needs WebGL to render. Check that hardware acceleration is enabled in your browser, then reload.');
    throw err;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;      // radius works (PCFSoftShadowMap ignores it)
  renderer.shadowMap.autoUpdate = false;             // shadows are static except on mode switch
  renderer.shadowMap.needsUpdate = true;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, fog[0], fog[1]);

  const camera = new THREE.PerspectiveCamera(26, window.innerWidth / window.innerHeight, 0.1, cameraFar);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.5;
  controls.minDistance = controlOpts.minDistance;
  controls.maxDistance = controlOpts.maxDistance;
  controls.maxPolarAngle = 1.36;   // never go under the ground
  controls.minPolarAngle = 0.12;

  const floorMat = new THREE.ShadowMaterial({ color: floor.color, opacity: floor.opacity });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(floor.size, floor.size), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = floor.y;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  return { renderer, scene, camera, controls, floor: floorMesh, floorMat };
}
