# 烟火星河 · Fireworks-Galaxies

烟火是近处的温度，星河是远处的浩瀚。从一盏灯火开始。

| 🔥 室内壁炉 | ❄ 雪夜户外 |
|---|---|
| ![室内壁炉](docs/indoor.jpg) | ![雪夜户外](docs/outdoor.jpg) |

| 🌉 小石桥 | 🎆 元旦广场 |
|---|---|
| ![小石桥](docs/diorama-stone-bridge.jpg) | ![元旦广场](docs/diorama-new-year-square.jpg) |

## 场景

| 场景 | 项目目录 | 启动命令 | 内容 |
|---|---|---|---|
| 圣诞树 | `apps/christmas-tree` | `npm run start:christmas-tree` | 室内壁炉 / 雪夜户外双氛围圣诞树，可切换主题、点亮时刻、飘雪与柔焦 |
| 小小微缩场景 | `apps/little-dioramas` | `npm run start:little-dioramas` | 顶部 tab 切换两个玩具微缩场景：`pages/bridge.html` 小石桥柔光与傍晚灯影；`pages/new-year.html` 元旦广场雪夜、漫天烟花与 2027 倒数牌 |

## 快速开始

需要 **Node.js 18+**。首次运行先安装依赖（Three.js 通过 npm 包 `three` 引入，不再从 CDN 加载）：

```bash
npm install
npm start                          # 工作区总览：一个页面切换全部项目 → http://127.0.0.1:4173
npm run start:christmas-tree       # 只启动圣诞树（默认同样是 4173；同时运行时用 PORT=4174 覆盖）
npm run start:little-dioramas      # 只启动小石桥 & 元旦广场
```

项目没有构建步骤：浏览器通过原生 ES 模块 + `importmap` 直接加载源码。各应用入口页的 `importmap` 把 `three` 映射到本地 `node_modules/three/build/three.module.js`，用到共享包的应用再额外映射 `@fireworks-galaxies/*`（目前只有圣诞树映射了 `three-kit`）。不要直接用 `file://` 打开 `index.html`，请通过上面的本地静态服务访问；端口可用 `PORT=8080 npm start` 覆盖。

改完代码后可以运行 `npm run check`：对 `apps/`、`packages/`、`scripts/`、`hub/` 下的全部 JS 做 `node --check` 语法校验，同时检查相对 `import`、HTML 的 `src`/`href`、importmap 映射和场景页引用是否都指向真实文件，并确认 `apps/` 下每个项目都能在工作区总览里打开。

### 分支与合并

新功能在独立分支开发，例如 `git switch -c feat/xxx`；`npm run check` 通过后切回 `main`，用 `git merge --no-ff feat/xxx` 合并，保留合并提交以记录该分支的全部改动，再 `git push origin main`。已合并的分支可以直接删除；小修小改可直接在 `main` 上提交。

## 工作区总览（Hub）

`npm start` 只起一个静态服务和一个页面（`http://127.0.0.1:4173/`，自动跳转到 `/hub/`），顶部 tab 列出 `apps/` 下的全部项目，点哪个就在当前页用 iframe 挂载哪个，切走时立即卸载上一个，保证同一时间只有一个 WebGL 上下文与一套阴影贴图。

- **项目自动发现**：服务每次收到 `/__apps.json` 请求时扫描 `apps/*`，不需要手工维护清单，也不用重启。新增项目只要放进 `apps/<name>/` 并符合下面任一约定，刷新页面顶部就会多出一个 tab：
  - 在项目 `package.json` 里写 `preview` 字段（推荐）：`entry` 为入口路径，`title` 为 tab 名称，`description` 为悬停说明，`order` 可调排序（默认 100，小的靠前）；
  - 或直接提供 `index.html`，或沿用微缩场景的 `pages/index.html` 约定。
- **直达链接**：`/#christmas-tree`、`/#little-dioramas`，支持浏览器前进后退。
- **独立单项目**：`npm run start:christmas-tree`、`npm run start:little-dioramas` 仍然保留，只服务单个项目。
- **总览自身**：页面在 `hub/`（`index.html` / `hub.css` / `hub.js`），服务与发现逻辑在 `scripts/hub.mjs`，静态服务端仅新增了一个通用 `routes` 动态路由钩子。

## 交互 · 圣诞树

| 操作 | 效果 |
|---|---|
| 左键拖拽 / 滚轮 / 右键拖拽 | 旋转 / 缩放 / 平移视角 |
| 点击树顶五角星 | 触发「点亮时刻」 |
| `M` | 按顺序循环切换氛围 |
| `H` | 隐藏 / 显示界面 |
| 右上角「氛围调节」面板 | 氛围单选，及叶片透光、漫天飘雪、缓缓旋转、柔焦夜色、彩灯闪烁开关 |
| `#indoor` / `#outdoor` | 通过 URL hash 直达指定氛围 |

### 新增一套氛围

所有主题差异都由 `apps/christmas-tree/config.js` 中的 `ATMOSPHERE_MODES` 声明，场景、UI 按钮、纹理、快捷键和 CSS 变量全部数据驱动——**新增主题只需追加一份预设**，无需改动其他文件：

```js
export const ATMOSPHERE_MODES = {
  // ...现有主题
  dawn: {
    id: 'dawn', label: '雪后清晨', icon: '🌅',
    eyebrow: '✦   WINTER DAWN   ✦',
    wish: '愿这个清晨，有光、有雪、有你 ✦',
    exposure: 1.0,
    fog: { on: 0.03, off: 0.008 },
    snowDefault: true,
    features: { woodFloor: false, rug: false, fireplace: false, snowDrifts: true, embers: false },
    colors: { /* 灯光、雾色、地面、光斑等 */ },
    particles: { snowFineOpacity: 0.8, snowNearOpacity: 0.4, dustOpacity: 0.35 },
    sky: { gradient: [...], glow: [...], moonGlow: [...], starCount: 120, starColor: '...', starAlpha: [0.1, 0.6] },
    env: { gradient: [...], cool: [...], warm: [...] },
    ui: { '--gold': '#...', /* 页面 CSS 主题变量 */ },
  },
};
```

- `features` 控制模块显隐与动画：`woodFloor`（木纹地面）、`rug`（地毯与金圈）、`fireplace`（壁炉火光与摇曳光斑）、`snowDrifts`（雪堆）、`embers`（上升火星）。
- `sky` / `env` 是夜空与 HDRI 程序纹理的色标，启动时按预设 id 自动生成对应贴图。
- `ui` 中的 CSS 变量由 `applyUiTheme()` 注入页面，与 3D 配色共用同一份数据源。
- `treeRadius()` 供松针、花环、彩灯共用轮廓计算；`CONFIG.tree.foliageDensity` 控制每层簇数与周长之比，保证上下疏密一致。

## 交互 · 小石桥与元旦广场

顶部 tab 切换两个场景；同一时间只挂载当前场景，切走时卸载旧场景以释放 WebGL 上下文与阴影贴图。

| 操作 | 效果 |
|---|---|
| 顶部 tab / `#bridge` / `#new-year` | 切换小石桥与元旦广场，URL hash 同步，支持浏览器前进后退 |
| 小石桥 · 右上角 `Evening` | 约 1 秒平滑切到傍晚，点亮桥灯与拱洞烛光 |
| 小石桥 · 底部三级导航 | 5 部件 → 3 元素 → 2 细节，相机飞行到对应构件；`Esc` 回全景 |
| 小石桥 · 河里的鱼 | 半透明树脂水面下 6 条锦鲤沿各自椭圆轨道巡游、摆尾；系统开启「减弱动态效果」或地址加 `?motion=0` 时静止 |
| 元旦广场 · 右上角 `Midnight` | 约 1 秒平滑切到午夜，点亮灯笼、灯串与烟花 |
| 元旦广场 · 点击夜空 | 在点击位置加放一朵烟花 |
| 元旦广场 · `空格` | 齐放 5 朵烟花 |
| 元旦广场 · 底部三级导航 | 5 部件 → 3 元素 → 2 细节；`Esc` 回全景 |
| 两个场景 · 左键拖拽 / 滚轮 / 右键拖拽 | 旋转 / 缩放 / 平移视角 |

两个场景的完整建模规格见 `prompts/` 目录下的 `stone-bridge-diorama.prompt.md` 与 `new-year-square-diorama.prompt.md`；搁置的写实版元旦方案见 `TODO-new-year-realistic-diorama.md`。

## 仓库结构

npm workspaces monorepo。`apps/` 下每个目录是一个可独立启动的项目；通用能力沉淀到 `packages/`。`little-dioramas` 一个项目内用 tab 承载两个玩具微缩场景，两个场景页共用 `src/` 里的微缩运行时（舞台、建模工具、柔光灯组、模式切换、三级导航、主循环），各自的建模与机位数据放在 `src/scenes/`。

```text
├── package.json                  # workspace 根：统一启动脚本、workspaces 与仓库元信息
├── package-lock.json
├── docs/                         # README 预览图
├── hub/                          # 工作区总览页：顶部 tab 切换 apps/ 下所有项目
│   ├── index.html
│   ├── hub.css
│   └── hub.js
├── scripts/
│   ├── hub.mjs                   # npm start：单服务 + 项目自动发现 + /__apps.json + /hub/
│   └── check.mjs                 # npm run check：语法、引用与项目可达性校验
├── apps/
│   ├── christmas-tree/           # 圣诞树 · @fireworks-galaxies/christmas-tree
│   │   ├── package.json          # 依赖 three 与 three-kit，独立启动脚本
│   │   ├── index.html            # 页面骨架 + importmap
│   │   ├── main.js               # 启动流程、统一 applyMode 主题管线、主循环
│   │   ├── config.js             # 全局配置 + ATMOSPHERE_MODES 主题预设（唯一真相源）
│   │   ├── styles/main.css       # 样式（主题变量由预设注入）
│   │   ├── textures/             # 全部 Canvas 程序化纹理
│   │   ├── scene/                # 树体、彩灯、五角星、礼物、环境、氛围粒子、几何工具
│   │   └── ui/panel.js           # 模式按钮生成、面板交互、快捷键、UI 主题注入
│   └── little-dioramas/          # 小石桥 & 元旦广场 · @fireworks-galaxies/little-dioramas
│       ├── package.json          # 依赖 three，独立启动脚本
│       ├── pages/
│       │   ├── index.html              # tab 外壳：懒加载场景 iframe、hash 路由、窄屏避让
│       │   ├── bridge.html             # 小石桥场景页：只保留标题、模式按钮、导航行与 importmap
│       │   └── new-year.html           # 元旦广场场景页：只保留标题、模式按钮、导航行与 importmap
│       ├── src/
│       │   ├── runtime/                    # 两个场景共用的微缩运行时
│       │   │   ├── stage.js                # 渲染器、场景、相机、轨道控制、接影地面、WebGL 不可用提示
│       │   │   ├── build.js                # 圆角几何缓存、标准/发光材质、网格与实例化
│       │   │   ├── lights.js               # 5 主光 + 6 天空光柔光阴影灯组与半球补光
│       │   │   ├── mode.js                 # 昼夜 / 午夜切换：按钮文案、过渡与阴影刷新
│       │   │   ├── navigation.js           # 全景取景、相机飞行、5-3-2 三级按钮
│       │   │   ├── loop.js                 # 主循环、相机离地限制、窗口缩放
│       │   │   ├── geometry.js             # 圆角轮廓、开洞路径与向上挤出板体
│       │   │   └── rng.js / easing.js      # 确定性随机与缓动
│       │   ├── scenes/
│       │   │   ├── stone-bridge.js         # 小石桥建模、灯光配色与导航机位
│       │   │   ├── stone-bridge-fish.js    # 小石桥河底鱼群：轨道巡游、朝向与摆尾动画
│       │   │   └── new-year-square.js      # 元旦广场建模、烟花交互、灯光配色与导航机位
│       │   └── styles/diorama.css          # 两个场景页共用的界面样式（按 body[data-scene] 换色）
│       ├── prompts/                        # 场景建模提示词
│       │   ├── stone-bridge-diorama.prompt.md
│       │   └── new-year-square-diorama.prompt.md
│       └── TODO-new-year-realistic-diorama.md  # 搁置的写实版元旦方案
└── packages/
    ├── three-kit/                # @fireworks-galaxies/three-kit
    │   └── src/                  # 随机数、资源释放、WebGL/色彩兼容层、轨道相机
    └── static-server/            # @fireworks-galaxies/static-server
        ├── bin/serve.mjs         # 零依赖静态服务 CLI（--root / --entry / --port / --host）
        └── src/server.mjs        # createStaticServer / startStaticServer（含可选 routes 动态路由钩子）
```

- **包引入方式**：每个场景在 `package.json` 里声明 `three`，源码中直接 `import * as THREE from 'three'`；需要共享工具的再声明 `@fireworks-galaxies/three-kit`（圣诞树）或使用自己的 `src/runtime/`（微缩场景）。场景入口页的 `importmap` 把 `three` 指向本地 `node_modules/three/build/three.module.js`（npm workspaces 提升到根 `node_modules`），用到 `three-kit` 时再把它指向 `../../packages/three-kit/src/index.js`。静态服务以仓库根为根，因此依赖与包源码都能被浏览器直接加载，不需要打包器。
- **新增场景项目**：在 `apps/` 下新建目录（如 `apps/fireworks/`），添加 `package.json`（`name` 用 `@fireworks-galaxies/<场景名>`，依赖 `three`，需要共享工具再加 `@fireworks-galaxies/three-kit`，并写上 `preview` 的 `title` / `entry` / `description`）和入口页（含与既有应用一致的 importmap 映射）；刷新 `npm start` 的总览页即可切换查看，无需修改总览页或根本地启动配置。仅当想单独启动该项目时，再按需添加 `start` 脚本。
- **新增共享包**：在 `packages/` 下新建目录，在应用的 `index.html` importmap 中增加一条映射即可，无需构建步骤。

## 许可证

[MIT](LICENSE) © 2026 Kevin (kevinbuildsai)
