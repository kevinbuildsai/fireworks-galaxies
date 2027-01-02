/**
 * 场景集中配置：改配色、密度或相机视角只需改这里。
 * 主题预设 ATMOSPHERE_MODES 是 3D 场景与 UI 样式的唯一真相源。
 */
export const CONFIG = {
  // 固定随机种子：每次刷新得到同一棵树，便于调试与定制
  seed: 20261225,
  exposure: 1.22,
  // 与氛围无关的共享色板（树体针叶、彩灯）
  colors: {
    foliageLow: 0x1b5732,
    foliageMid: 0x287d44,
    foliageTop: 0x42a85e,
    bulbPalette: [0xffcf5c, 0xff5342, 0xfff1c6, 0xffa63d, 0x8ee6a4],
  },
  camera: {
    fov: 45,
    near: 0.1,
    far: 200,
    distance: 11.0,
    minDistance: 5,
    maxDistance: 22,
    pitch: 0.15,
    minPitch: -0.2,
    maxPitch: 0.8,
    target: [0, 3.2, 0],
    eyeHeight: 3.2,
    spinSpeed: 0.003,
  },
  tree: {
    height: 5.2,
    layers: 19,
    clusters: 620,
    foliageDensity: 34, // 每层簇数 ≈ 该层周长 × 此系数，保证上下疏密一致
    baseRadius: 1.7,
    minRadius: 0.15,
    snowCount: 120,
    ornamentCount: 30,
    starCount: 11,
  },
  topper: {
    lift: 0.42, // 五角星中心高出树干顶端的距离，星底刚好挨着树尖
    radius: 0.3,
  },
  garland: {
    turns: 3.5,
    tubeRadius: 0.015,
    beadCount: 240,
    beadRadius: 0.026,
  },
  lights: {
    count: 96,
    turns: 5.5,
    spacing: 3, // 每 N 颗同色
    introDuration: 0.6,
  },
  particles: {
    fineSnow: 460,
    nearSnow: 70,
    goldenDust: 55,
    bokeh: 10,
  },
};

/** 树在某高度比例 t (0=底, 1=顶) 的轮廓半径，供松针、花环、彩灯共用 */
export function treeRadius(t, cfg = CONFIG.tree) {
  return (1 - t) * cfg.baseRadius * Math.pow(1 - t, 0.15) + cfg.minRadius;
}

/**
 * 可切换的场景氛围预设。
 * 每个预设同时声明：3D 视觉参数、行为特性（features）、程序纹理色标（sky/env）、
 * 粒子参数与 UI 主题变量（ui）。新增主题只需在此追加一份配置，无需改动场景/UI 代码。
 */
export const ATMOSPHERE_MODES = {
  indoor: {
    id: 'indoor',
    label: '室内壁炉',
    icon: '🔥',
    eyebrow: '✦   SILENT NIGHT   ✦',
    wish: '愿这个冬夜，有灯火、有壁炉、有你 ✦',
    exposure: 1.0,
    fog: { on: 0.03, off: 0.008 },
    snowDefault: false,
    // 行为特性：场景模块只读这里，不做主题 id 判断
    features: {
      woodFloor: true,
      rug: true,
      fireplace: true,
      snowDrifts: false,
      embers: true,
    },
    colors: {
      night: 0x0b1713,
      hemiSky: 0xe4ecff,
      hemiGround: 0x5a3c22,
      hemiIntensity: 0.78,
      ambient: 0xffe6c2,
      ambientIntensity: 0.42,
      moon: 0xa8c4ff,
      moonIntensity: 0.55,
      warmKey: 0xffb45c,
      warmIntensity: { on: 85, off: 62 },
      fill: 0xffd18a,
      fillIntensity: 24,
      rim: 0xffb46a,
      rimIntensity: 30,
      floor: 0x4a3020,
      floorRoughness: 0.58,
      rug: 0x741b22,
      trim: 0xd9b14a,
      bokeh: [0xffa040, 0xffc96e, 0xff8c44],
      bokehGain: 1.0,
      dust: 0xffd98a,
    },
    particles: {
      snowFineOpacity: 0.75,
      snowNearOpacity: 0.4,
      dustOpacity: 0.6,
    },
    // 夜空/HDRI 程序纹理的唯一色板来源
    sky: {
      gradient: ['#0d1f1c', '#152822', '#0e1b16', '#070f0c'],
      glow: ['rgba(255,186,102,0.30)', 'rgba(214,130,66,0.11)'],
      moonGlow: ['rgba(170,205,230,0.16)', 'rgba(170,205,230,0)'],
      starCount: 160,
      starColor: '255,235,195',
      starAlpha: [0.15, 0.7],
    },
    env: {
      gradient: ['#455363', '#3a2e22', '#160f0a'],
      cool: ['rgba(190,215,240,0.65)', 'rgba(190,215,240,0)'],
      warm: ['rgba(255,185,100,0.95)', 'rgba(255,185,100,0)'],
    },
    // UI 主题变量：由 applyUiTheme 注入，与 3D 配色同源
    ui: {
      '--page-bg': '#08120f',
      '--gold': '#e8c077',
      '--gold-soft': 'rgba(232,192,119,.32)',
      '--gold-faint': 'rgba(232,192,119,.16)',
      '--gold-dim': 'rgba(232,192,119,.45)',
      '--gold-glow': 'rgba(232,192,119,.45)',
      '--cream': '#f8edd6',
      '--muted-strong': 'rgba(248,237,214,.85)',
      '--muted': 'rgba(248,237,214,.72)',
      '--muted-soft': 'rgba(248,237,214,.55)',
      '--muted-dim': 'rgba(248,237,214,.62)',
      '--glass': 'rgba(10,27,21,.58)',
      '--hud-bg': 'rgba(10,27,21,.42)',
      '--vignette': 'radial-gradient(ellipse at 50% 48%,transparent 34%,rgba(4,10,8,.28) 70%,rgba(3,8,6,.72) 100%)',
      '--active-bg': 'linear-gradient(135deg,rgba(232,192,119,.28),rgba(176,42,38,.18))',
      '--active-shadow': '0 0 14px rgba(232,192,119,.16),inset 0 1px 0 rgba(255,235,190,.12)',
      '--btn-bg': 'linear-gradient(135deg,rgba(232,192,119,.22),rgba(176,42,38,.22))',
      '--btn-hover': 'linear-gradient(135deg,rgba(232,192,119,.36),rgba(176,42,38,.34))',
      '--btn-border': 'rgba(232,192,119,.5)',
      '--btn-shadow': '0 0 18px rgba(232,192,119,.22)',
      '--title-glow': '0 2px 28px rgba(255,190,95,.38),0 0 60px rgba(255,170,70,.18)',
      '--inset-highlight': 'rgba(255,235,190,.08)',
      '--accent': '#d9a94e',
    },
  },
  outdoor: {
    id: 'outdoor',
    label: '雪夜户外',
    icon: '❄',
    eyebrow: '✦   SNOWY NIGHT   ✦',
    wish: '愿这个雪夜，有灯火、有雪、有你 ✦',
    exposure: 0.96,
    fog: { on: 0.024, off: 0.006 },
    snowDefault: true,
    features: {
      woodFloor: false,
      rug: false,
      fireplace: false,
      snowDrifts: true,
      embers: false,
    },
    colors: {
      night: 0x081426,
      hemiSky: 0xc2dcff,
      hemiGround: 0x2b3d54,
      hemiIntensity: 0.96,
      ambient: 0xdceaff,
      ambientIntensity: 0.4,
      moon: 0xa9ccff,
      moonIntensity: 1.35,
      warmKey: 0xffc98a,
      warmIntensity: { on: 34, off: 24 },
      fill: 0x9bc4ff,
      fillIntensity: 16,
      rim: 0xc6e0ff,
      rimIntensity: 22,
      floor: 0xd6e6f5,
      floorRoughness: 0.92,
      rug: 0x1b3347,
      trim: 0xb9d6f2,
      bokeh: [0x9fc8ff, 0xcfe5ff, 0xffd9a0],
      bokehGain: 1.15,
      dust: 0xbfe2ff,
    },
    particles: {
      snowFineOpacity: 0.95,
      snowNearOpacity: 0.6,
      dustOpacity: 0.28,
    },
    sky: {
      gradient: ['#061126', '#0e2340', '#0a1a30', '#050c18'],
      glow: ['rgba(150,195,255,0.16)', 'rgba(120,165,235,0.06)'],
      moonGlow: ['rgba(185,220,255,0.30)', 'rgba(170,205,230,0)'],
      starCount: 220,
      starColor: '215,236,255',
      starAlpha: [0.2, 0.85],
    },
    env: {
      gradient: ['#2b4568', '#1b2d44', '#0a1422'],
      cool: ['rgba(205,230,255,0.9)', 'rgba(190,215,240,0)'],
      warm: ['rgba(255,205,140,0.45)', 'rgba(255,185,100,0)'],
    },
    ui: {
      '--page-bg': '#050c18',
      '--gold': '#bcd8f5',
      '--gold-soft': 'rgba(188,216,245,.34)',
      '--gold-faint': 'rgba(188,216,245,.18)',
      '--gold-dim': 'rgba(188,216,245,.50)',
      '--gold-glow': 'rgba(170,210,255,.45)',
      '--cream': '#eff6ff',
      '--muted-strong': 'rgba(224,238,255,.88)',
      '--muted': 'rgba(224,238,255,.78)',
      '--muted-soft': 'rgba(224,238,255,.60)',
      '--muted-dim': 'rgba(224,238,255,.68)',
      '--glass': 'rgba(9,24,42,.62)',
      '--hud-bg': 'rgba(9,24,42,.50)',
      '--vignette': 'radial-gradient(ellipse at 50% 48%,transparent 34%,rgba(6,16,32,.28) 70%,rgba(3,9,20,.74) 100%)',
      '--active-bg': 'linear-gradient(135deg,rgba(150,200,255,.28),rgba(60,110,180,.2))',
      '--active-shadow': '0 0 14px rgba(150,200,255,.2),inset 0 1px 0 rgba(220,240,255,.15)',
      '--btn-bg': 'linear-gradient(135deg,rgba(150,200,255,.22),rgba(45,95,165,.22))',
      '--btn-hover': 'linear-gradient(135deg,rgba(150,200,255,.36),rgba(45,95,165,.34))',
      '--btn-border': 'rgba(188,216,245,.5)',
      '--btn-shadow': '0 0 18px rgba(150,200,255,.22)',
      '--title-glow': '0 2px 28px rgba(160,205,255,.32),0 0 60px rgba(120,175,255,.16)',
      '--inset-highlight': 'rgba(220,240,255,.10)',
      '--accent': '#9fc8ff',
    },
  },
};

export const DEFAULT_MODE = 'indoor';
export const MODE_IDS = Object.keys(ATMOSPHERE_MODES);

/** 统一解析入口：未知 id 回退到默认主题，避免每个模块重复校验 */
export function resolveMode(modeId) {
  return ATMOSPHERE_MODES[modeId] || ATMOSPHERE_MODES[DEFAULT_MODE];
}

/** 按预设声明顺序循环切换，主题数变化自动适配 */
export function nextModeId(modeId) {
  const i = MODE_IDS.indexOf(modeId);
  return MODE_IDS[(i + 1) % MODE_IDS.length];
}
