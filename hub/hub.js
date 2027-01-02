// Workspace hub: fetch the auto-discovered app list, render one tab per app,
// and mount only the active app in an iframe (one WebGL context at a time).

const tabsEl = document.getElementById('tabs');
const stage = document.getElementById('stage');

let apps = [];
let current = null;
let frame = null;
let tabs = [];

function showMessage(title, detail, retry) {
  const box = document.createElement('div');
  box.className = 'hub-message';
  const h = document.createElement('h1');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = detail;
  box.append(h, p);
  if (retry) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '重新加载';
    btn.addEventListener('click', () => boot());
    box.appendChild(btn);
  }
  stage.replaceChildren(box);
}

function clearMessage() {
  stage.replaceChildren();
}

async function loadManifest() {
  const res = await fetch('/__apps.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.apps) ? data.apps : [];
}

function mount(key, updateHash = true) {
  if (!apps.length) return;
  const app = apps.find(item => item.key === key) || apps[0];
  const hash = `#${app.key}`;
  if (location.hash !== hash) {
    if (updateHash) history.pushState(null, '', hash);
    else history.replaceState(null, '', hash);
  }
  if (current === app.key && frame) return;

  current = app.key;
  document.title = `${app.title} · Fireworks-Galaxies`;
  tabs.forEach(btn => {
    const on = btn.dataset.key === app.key;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    btn.tabIndex = on ? 0 : -1;
  });

  const next = document.createElement('iframe');
  next.className = 'app-frame';
  next.title = app.title;
  next.src = app.entry;
  next.addEventListener('load', () => {
    next.classList.add('ready');
    try { next.contentWindow.focus(); } catch (_) { /* cross-origin fallback */ }
  });

  // Unload the previous app right away so only one WebGL context and one set
  // of shadow maps stays alive while browsing projects.
  if (frame) frame.remove();
  clearMessage();
  frame = next;
  stage.appendChild(next);
}

function buildTabs() {
  tabsEl.replaceChildren();
  tabs = apps.map((app, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.dataset.key = app.key;
    btn.textContent = app.title;
    if (app.description) btn.title = app.description;
    btn.addEventListener('click', () => mount(app.key));
    btn.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const neighbor = tabs[(index + step + tabs.length) % tabs.length];
      neighbor.focus();
      mount(neighbor.dataset.key);
    });
    tabsEl.appendChild(btn);
    return btn;
  });
}

async function boot() {
  try {
    apps = await loadManifest();
  } catch (err) {
    apps = [];
    showMessage(
      '无法加载项目清单',
      `读取 /__apps.json 失败（${err.message}）。请通过 npm start 启动工作区服务，然后重试。`,
      true
    );
    return;
  }
  if (!apps.length) {
    showMessage(
      '还没有可展示的项目',
      '在 apps/ 下新增一个带 index.html 或 pages/index.html 的项目（或在 package.json 里写 preview.entry），刷新本页即可看到。'
    );
    return;
  }
  buildTabs();
  mount(location.hash.slice(1), false);
}

window.addEventListener('popstate', () => mount(location.hash.slice(1), false));
window.addEventListener('hashchange', () => mount(location.hash.slice(1), false));

boot();
