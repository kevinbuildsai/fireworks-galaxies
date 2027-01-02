import { easeInOut } from './easing.js';

/**
 * Two-state mode toggle (Evening / Midnight) with a one-second eased blend.
 * The scene supplies apply(t): t = 0 is the resting look, t = 1 the alternate
 * mode. The controller owns the button label, the body class used by CSS and
 * the shadow-map refreshes that keep the soft shadows in step with the blend.
 */
export function createModeController({ renderer, button, bodyClass, offLabel, onLabel, apply, duration = 1000 }) {
  let active = false;
  let transition = null;
  button.textContent = offLabel;

  button.addEventListener('click', () => {
    active = !active;
    button.textContent = active ? onLabel : offLabel;
    document.body.classList.toggle(bodyClass, active);
    transition = { start: performance.now(), from: active ? 0 : 1, to: active ? 1 : 0, steps: 0 };
    renderer.shadowMap.needsUpdate = true;
  });

  apply(0);

  return {
    get active() { return active; },
    update(now) {
      if (!transition) return;
      const k = Math.min(1, (now - transition.start) / duration);
      apply(transition.from + (transition.to - transition.from) * easeInOut(k));
      transition.steps += 1;
      // refresh the static shadows at the start, middle and end of the blend
      if (transition.steps === 1 || transition.steps === 28 || k >= 1) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (k >= 1) transition = null;
    }
  };
}
