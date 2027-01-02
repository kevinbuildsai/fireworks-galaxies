/**
 * @fireworks-galaxies/three-kit
 * 与具体场景无关的 Three.js 工具集：随机数、资源释放、WebGL/色彩兼容层、轨道相机。
 * Three.js 本体由场景应用从 npm 包 `three` 引入。
 */
export { createRng } from './rng.js';
export { disposeObject } from './dispose.js';
export { isWebGLAvailable, srgb, configureRenderer } from './compat.js';
export { createOrbitController } from './orbit.js';
