import { srgb } from '@fireworks-galaxies/three-kit';
import { ATMOSPHERE_MODES } from '../config.js';

/**
 * 程序化纹理工厂：全部由 Canvas 生成，无外部图片依赖。
 * 通过 createTextures() 统一创建一次，供各场景模块共享复用。
 */

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function makeNeedleTexture(THREE, rng) {
  const [c, x] = canvas2d(128, 128);
  const cx = 64, cy = 64;
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + rng.range(0, 0.2);
    const r0 = rng.range(6, 14);
    const r1 = rng.range(45, 64);
    const shade = Math.floor(rng.range(65, 150));
    x.strokeStyle = `rgba(${(shade * 0.3) | 0},${shade},${(shade * 0.4) | 0},${rng.range(0.5, 1)})`;
    x.lineWidth = rng.range(0.8, 2);
    x.beginPath();
    x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    x.stroke();
  }
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, 38);
  g.addColorStop(0, 'rgba(38,96,52,0.95)');
  g.addColorStop(1, 'rgba(38,96,52,0)');
  x.fillStyle = g;
  x.beginPath();
  x.arc(cx, cy, 38, 0, Math.PI * 2);
  x.fill();
  return srgb(THREE, new THREE.CanvasTexture(c));
}

function makeNoiseNormal(THREE, rng) {
  const [c, x] = canvas2d(128, 128);
  const d = x.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    d.data[i * 4] = 128 + rng.range(-20, 20);
    d.data[i * 4 + 1] = 128 + rng.range(-20, 20);
    d.data[i * 4 + 2] = 255;
    d.data[i * 4 + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

function makeBarkNormal(THREE, rng) {
  const [c, x] = canvas2d(256, 256);
  x.fillStyle = '#8080ff';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    const px = rng.range(0, 256);
    x.strokeStyle = `rgba(${(100 + rng.range(0, 60)) | 0},${(100 + rng.range(0, 60)) | 0},255,0.3)`;
    x.lineWidth = rng.range(0.5, 2.5);
    x.beginPath();
    x.moveTo(px, 0);
    x.bezierCurveTo(px + rng.range(-10, 10), 85, px + rng.range(-10, 10), 170, px + rng.range(-5, 5), 256);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function makeSoftDot(THREE) {
  const [c, x] = canvas2d(64, 64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 夜空穹顶纹理：色标完全来自预设的 sky 字段 */
function makeNightSky(THREE, rng, spec) {
  const [c, x] = canvas2d(1024, 512);
  const g = x.createLinearGradient(0, 0, 0, 512);
  [0, 0.45, 0.75, 1].forEach((stop, i) => g.addColorStop(stop, spec.gradient[i]));
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 512);

  const w = x.createRadialGradient(512, 300, 10, 512, 300, 300);
  w.addColorStop(0, spec.glow[0]);
  w.addColorStop(0.45, spec.glow[1]);
  w.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = w;
  x.fillRect(0, 0, 1024, 512);

  const m = x.createRadialGradient(210, 150, 5, 210, 150, 150);
  m.addColorStop(0, spec.moonGlow[0]);
  m.addColorStop(1, spec.moonGlow[1]);
  x.fillStyle = m;
  x.fillRect(0, 0, 420, 320);

  for (let i = 0; i < spec.starCount; i++) {
    x.fillStyle = `rgba(${spec.starColor},${rng.range(spec.starAlpha[0], spec.starAlpha[1])})`;
    x.beginPath();
    x.arc(rng.range(0, 1024), rng.range(0, 330), rng.range(0.25, 1.35), 0, Math.PI * 2);
    x.fill();
  }
  return srgb(THREE, new THREE.CanvasTexture(c));
}

/** 程序化 HDRI 环境贴图：色标完全来自预设的 env 字段 */
function makeEnvTexture(THREE, spec) {
  const [c, x] = canvas2d(512, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  [0, 0.5, 1].forEach((stop, i) => g.addColorStop(stop, spec.gradient[i]));
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 256);
  const cool = x.createRadialGradient(110, 90, 5, 110, 90, 95);
  cool.addColorStop(0, spec.cool[0]);
  cool.addColorStop(1, spec.cool[1]);
  x.fillStyle = cool;
  x.fillRect(0, 0, 256, 256);
  const warm = x.createRadialGradient(390, 115, 5, 390, 115, 110);
  warm.addColorStop(0, spec.warm[0]);
  warm.addColorStop(1, spec.warm[1]);
  x.fillStyle = warm;
  x.fillRect(256, 0, 256, 256);
  const t = srgb(THREE, new THREE.CanvasTexture(c));
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

function makeWoodTexture(THREE, rng) {
  const [c, x] = canvas2d(512, 512);
  x.fillStyle = '#2b1b10';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const y = rng.range(0, 512);
    x.strokeStyle = `rgba(${(40 + rng.range(0, 30)) | 0},${(25 + rng.range(0, 15)) | 0},10,0.4)`;
    x.lineWidth = rng.range(1, 4);
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(170, y + rng.range(-5, 5), 340, y + rng.range(-5, 5), 512, y);
    x.stroke();
  }
  const t = srgb(THREE, new THREE.CanvasTexture(c));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

function makeFloorAlpha(THREE) {
  const [c, x] = canvas2d(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#ffffff');
  g.addColorStop(1, '#000000');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** 单颗彩灯的彩色光晕贴图（按颜色在灯串模块内局部复用） */
export function makeGlowTexture(THREE, color) {
  const [c, x] = canvas2d(64, 64);
  const col = new THREE.Color(color);
  const r = (col.r * 255) | 0, g = (col.g * 255) | 0, b = (col.b * 255) | 0;
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.35)`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeStarFlare(THREE) {
  const [c, x] = canvas2d(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,245,205,1)');
  g.addColorStop(0.18, 'rgba(255,215,120,0.65)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  for (const ang of [0, Math.PI / 2]) {
    x.save();
    x.translate(64, 64);
    x.rotate(ang);
    const lg = x.createLinearGradient(-64, 0, 64, 0);
    lg.addColorStop(0, 'rgba(255,220,140,0)');
    lg.addColorStop(0.5, 'rgba(255,240,190,0.85)');
    lg.addColorStop(1, 'rgba(255,220,140,0)');
    x.fillStyle = lg;
    x.fillRect(-64, -0.8, 128, 1.6);
    x.restore();
  }
  return new THREE.CanvasTexture(c);
}

/** 一次性生成并集中管理所有共享纹理；天空/HDRI 按预设 id 建索引 */
export function createTextures(THREE, rng) {
  const sky = {};
  const env = {};
  for (const preset of Object.values(ATMOSPHERE_MODES)) {
    sky[preset.id] = makeNightSky(THREE, rng, preset.sky);
    env[preset.id] = makeEnvTexture(THREE, preset.env);
  }
  const textures = {
    needle: makeNeedleTexture(THREE, rng),
    noiseNormal: makeNoiseNormal(THREE, rng),
    barkNormal: makeBarkNormal(THREE, rng),
    softDot: makeSoftDot(THREE),
    sky,
    env,
    wood: makeWoodTexture(THREE, rng),
    floorAlpha: makeFloorAlpha(THREE),
    starFlare: makeStarFlare(THREE),
  };
  textures.dispose = () => {
    for (const [key, value] of Object.entries(textures)) {
      if (key === 'dispose') continue;
      if (value && typeof value === 'object' && !value.isTexture) {
        Object.values(value).forEach((t) => t?.dispose?.());
      } else {
        value?.dispose?.();
      }
    }
  };
  return textures;
}
