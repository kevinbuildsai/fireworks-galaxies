/**
 * 界面层：场景氛围切换、氛围开关、折叠面板、快捷键、点亮时刻、加载/错误遮罩。
 * 模式按钮由 ATMOSPHERE_MODES 自动生成；当前模式由调用方通过 getMode() 提供（单一状态源）。
 * 返回 { state, setOption, setMode, hideLoading, showError, dispose }
 */
import { ATMOSPHERE_MODES, MODE_IDS, nextModeId } from '../config.js';

const BINDINGS = [
  ['c_sss', 'sss'],
  ['c_snow', 'snow'],
  ['c_spin', 'spin'],
  ['c_dof', 'dof'],
  ['c_lights', 'lights'],
];

/** 将主题预设中的 UI 变量注入 body，与 3D 配色共用同一份数据 */
export function applyUiTheme(vars) {
  for (const [name, value] of Object.entries(vars || {})) {
    document.body.style.setProperty(name, value);
  }
}

export function createUI({ getMode, onCelebrate, onOptionChange, onModeChange }) {
  const state = {};
  const listeners = [];
  const inputs = new Map();

  // 以 HTML 中 checkbox 的 checked 作为唯一初始真相源
  for (const [id, key] of BINDINGS) {
    const el = document.getElementById(id);
    if (!el) continue;
    inputs.set(key, el);
    state[key] = el.checked;
    const handler = () => {
      state[key] = el.checked;
      onOptionChange?.(key, state[key]);
    };
    el.addEventListener('change', handler);
    listeners.push([el, 'change', handler]);
  }

  // 场景氛围切换按钮：从预设生成，新增主题无需改 HTML
  const switchEl = document.getElementById('modeSwitch');
  const modeButtons = MODE_IDS.map((id) => {
    const preset = ATMOSPHERE_MODES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-btn';
    btn.dataset.mode = id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.textContent = `${preset.icon} ${preset.label}`;
    const handler = () => onModeChange?.(id);
    btn.addEventListener('click', handler);
    listeners.push([btn, 'click', handler]);
    switchEl?.appendChild(btn);
    return btn;
  });

  const setMode = (modeId) => {
    modeButtons.forEach((b) => {
      const active = b.dataset.mode === modeId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
    });
  };

  const panel = document.getElementById('panel');
  const head = document.getElementById('panelHead');
  const toggle = document.getElementById('panelToggle');
  const onTogglePanel = () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? '▸' : '▾';
    head?.setAttribute('aria-expanded', String(!collapsed));
  };
  head?.addEventListener('click', onTogglePanel);
  if (head) listeners.push([head, 'click', onTogglePanel]);

  const celebrateBtn = document.getElementById('celebrate');
  const onCelebrateClick = () => onCelebrate?.();
  celebrateBtn?.addEventListener('click', onCelebrateClick);
  if (celebrateBtn) listeners.push([celebrateBtn, 'click', onCelebrateClick]);

  const onKeyDown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' ||
      (t.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(t.type)))) return;
    if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('ui-hidden');
    if (e.key === 'm' || e.key === 'M') onModeChange?.(nextModeId(getMode?.()));
  };
  window.addEventListener('keydown', onKeyDown);
  listeners.push([window, 'keydown', onKeyDown]);

  const loading = document.getElementById('loading');
  const err = document.getElementById('err');

  return {
    state,
    /** 同步氛围按钮高亮，但不触发回调（由 applyMode 统一调用） */
    setMode,
    /** 同步状态与 DOM，但不触发回调（用于场景预设联动 checkbox） */
    setOption(key, value) {
      if (!(key in state)) return;
      state[key] = value;
      const el = inputs.get(key);
      if (el) el.checked = value;
    },
    hideLoading() {
      if (loading) loading.style.display = 'none';
    },
    showError(message, hint = '') {
      if (loading) loading.style.display = 'none';
      if (!err) return;
      err.textContent = '';
      const line = document.createElement('div');
      line.textContent = message;
      err.appendChild(line);
      if (hint) {
        const code = document.createElement('code');
        code.textContent = hint;
        err.appendChild(code);
      }
      err.style.display = 'flex';
    },
    dispose() {
      listeners.forEach(([el, type, fn]) => el.removeEventListener(type, fn));
      modeButtons.forEach((b) => b.remove());
    },
  };
}
