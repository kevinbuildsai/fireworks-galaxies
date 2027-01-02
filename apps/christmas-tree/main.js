import * as THREE from 'three';
import { CONFIG, DEFAULT_MODE, resolveMode } from './config.js';
import {
  createRng,
  isWebGLAvailable,
  configureRenderer,
  createOrbitController,
} from '@fireworks-galaxies/three-kit';
import { createTextures } from './textures/procedural.js';
import { createEnvironment } from './scene/environment.js';
import { createTree } from './scene/tree.js';
import { createLightString } from './scene/lights.js';
import { createTopper } from './scene/topper.js';
import { createGifts } from './scene/gifts.js';
import { createAtmosphere } from './scene/particles.js';
import { createUI, applyUiTheme } from './ui/panel.js';

// 全局唯一的模式状态源；各场景模块只接收 preset，不各自保存 mode
const appState = { celebrateT: 0, mode: DEFAULT_MODE, preset: resolveMode(DEFAULT_MODE) };
let modules = null;
let renderer = null;

const ui = createUI({
  getMode: () => appState.mode,
  onCelebrate: () => { appState.celebrateT = 3.0; },
  onOptionChange: (key, value) => applyOption(key, value),
  onModeChange: (modeId) => applyMode(modeId, { updateHash: true }),
});

function applyOption(key, value) {
  if (!modules) return;
  switch (key) {
    case 'sss': modules.tree.setSSS(value); break;
    case 'snow': modules.atmosphere.setVisible(value, appState.preset); break;
    case 'dof': modules.environment.setDof(value, appState.preset); break;
    case 'lights':
      modules.lights.setEnabled(value);
      modules.topper.setLightsEnabled(value);
      break;
    case 'spin': break; // 在主循环中读取
  }
}

/** 统一主题应用管线：状态 → UI 变量 → 按钮/文案/hash → 曝光 → 3D 模块 */
function applyMode(modeId, { syncSnow = true, updateHash = false } = {}) {
  const preset = resolveMode(modeId);
  appState.mode = preset.id;
  appState.preset = preset;
  document.body.dataset.mode = preset.id;
  applyUiTheme(preset.ui);
  ui.setMode(preset.id);
  if (updateHash) history.replaceState(null, '', `#${preset.id}`);

  const eyebrow = document.querySelector('#greeting .eyebrow');
  const wish = document.querySelector('#greeting .wish');
  if (eyebrow) eyebrow.textContent = preset.eyebrow;
  if (wish) wish.textContent = preset.wish;

  if (!modules) return;
  if (renderer) renderer.toneMappingExposure = CONFIG.exposure * preset.exposure;
  modules.environment.setMode(preset);
  modules.atmosphere.setMode(preset);
  if (syncSnow) {
    ui.setOption('snow', preset.snowDefault);
    applyOption('snow', preset.snowDefault);
  }
}

async function boot() {
  const fatal = (message, hint = '') => {
    ui.showError(message, hint);
    console.error(message);
  };

  if (location.protocol === 'file:') {
    fatal('浏览器不允许直接以 file:// 打开 ES 模块，请通过本地静态服务访问：', 'npm start  →  http://127.0.0.1:4173/');
    return;
  }
  if (!isWebGLAvailable()) {
    fatal('当前浏览器未启用 WebGL，无法渲染 3D 场景。请检查浏览器硬件加速设置。');
    return;
  }

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  configureRenderer(THREE, renderer, CONFIG.exposure);
  document.getElementById('app').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = CONFIG.camera;
  const camera = new THREE.PerspectiveCamera(cam.fov, window.innerWidth / window.innerHeight, cam.near, cam.far);
  camera.position.set(0, cam.eyeHeight, cam.distance);

  const rng = createRng(CONFIG.seed);
  const textures = createTextures(THREE, rng);
  const ctx = { THREE, scene, config: CONFIG, rng, textures };

  modules = {
    environment: createEnvironment(ctx),
    tree: createTree(ctx),
    lights: createLightString(ctx),
    topper: createTopper(ctx),
    gifts: createGifts(ctx),
    atmosphere: createAtmosphere(ctx),
  };
  Object.values(modules).forEach((m) => scene.add(m.object));

  const controls = createOrbitController({
    THREE, domElement: renderer.domElement, camera, config: CONFIG,
    onPick: (raycaster) => {
      if (raycaster.intersectObject(modules.topper.starMesh).length) {
        appState.celebrateT = 3.0;
      }
    },
  });

  // 同步 UI 初始状态（首次加载保留 HTML 中的飘雪勾选，不套用预设默认值）
  for (const [key, value] of Object.entries(ui.state)) applyOption(key, value);
  applyMode(location.hash.slice(1) || DEFAULT_MODE, { syncSnow: false });

  const clock = new THREE.Clock();
  let rafId = 0;
  const renderFrame = () => {
    rafId = requestAnimationFrame(renderFrame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (appState.celebrateT > 0) appState.celebrateT = Math.max(0, appState.celebrateT - dt);

    controls.update(dt, ui.state.spin);
    modules.environment.update(t, appState);
    modules.tree.update(t, dt, appState);
    modules.lights.update(t, dt, appState);
    modules.topper.update(t, appState);
    modules.atmosphere.update(t, dt, appState);
    renderer.render(scene, camera);
  };

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId) {
      clock.getDelta(); // 丢弃后台积压时间
      renderFrame();
    }
  };
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize);

  ui.hideLoading();
  renderFrame();

  // 调试与卸载入口
  window.__XMAS__ = {
    scene, camera, renderer, modules, textures, config: CONFIG,
    dispose() {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      ui.dispose();
      Object.values(modules).forEach((m) => m.dispose?.());
      textures.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      delete window.__XMAS__;
    },
  };
}

boot().catch((err) => {
  console.error(err);
  ui.showError(`初始化失败：${err.message || err}`);
});
