import * as THREE from 'three';
import { easeInOut } from './easing.js';

/**
 * Shared miniature camera framing and the 5-3-2 detail navigation.
 * - homeView() fits the whole island for the current aspect ratio
 * - flyTo(view, fitAspect) eases the camera and orbit target to a preset
 * - builds the three bottom button rows from the NAV tree (5 parts → 3 elements → 2 details)
 * - Esc resets to the full view
 */
export function createNavigation({ camera, controls, nav, home, limits, rows }) {
  const homeDir = new THREE.Vector3(...home.dir).normalize();
  const homeTarget = new THREE.Vector3(...home.target);

  function homeDistance() {
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const radius = camera.aspect < home.narrowAspect ? home.narrowRadius : home.radius;
    const distance = radius / Math.sin(Math.min(vFov, hFov) / 2) * home.fill;
    return THREE.MathUtils.clamp(distance, home.minDistance, home.maxDistance);
  }
  function homeView() {
    return { p: homeTarget.clone().addScaledVector(homeDir, homeDistance()), t: homeTarget.clone() };
  }

  let fly = null;
  function flyTo(view, fitAspect) {
    const p = Array.isArray(view.p) ? new THREE.Vector3(...view.p) : view.p.clone();
    const t = Array.isArray(view.t) ? new THREE.Vector3(...view.t) : view.t.clone();
    if (fitAspect) {
      const k = Math.max(1, 1.05 / camera.aspect);
      if (k > 1) p.sub(t).multiplyScalar(Math.min(k, 2.1)).add(t);
    }
    fly = {
      start: performance.now(), dur: limits.flyDuration,
      p0: camera.position.clone(), t0: controls.target.clone(), p1: p, t1: t
    };
    controls.enabled = false;
  }
  function setHome() {
    flyTo(homeView());
  }

  // Keep every framed subject fully visible and comfortably above the bottom buttons.
  function normalizeView(view, minDist) {
    const p = new THREE.Vector3(...view.p);
    const t = new THREE.Vector3(...view.t);
    const d = p.distanceTo(t);
    if (d < minDist) p.sub(t).multiplyScalar(minDist / d).add(t);
    t.y -= limits.targetLift;
    p.y += limits.cameraLift;
    return { ...view, p, t };
  }
  Object.keys(nav).forEach((partKey) => {
    nav[partKey] = normalizeView(nav[partKey], limits.minDistances.part);
    Object.keys(nav[partKey].elements).forEach((elementKey) => {
      const part = nav[partKey];
      part.elements[elementKey] = normalizeView(part.elements[elementKey], limits.minDistances.element);
      Object.keys(part.elements[elementKey].details).forEach((detailKey) => {
        const element = part.elements[elementKey];
        element.details[detailKey] = normalizeView(element.details[detailKey], limits.minDistances.detail);
      });
    });
  });

  const [row1, row2, row3] = rows.map((id) => document.getElementById(id));

  function button(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nav';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function markActive(row, label) {
    [...row.children].forEach((b) => b.classList.toggle('active', b.textContent === label));
  }
  function showDetails(part, elementName) {
    row3.innerHTML = '';
    Object.entries(nav[part].elements[elementName].details).forEach(([name, view]) => {
      row3.appendChild(button(name, () => {
        markActive(row3, name);
        flyTo(view, true);
      }));
    });
  }
  function showElements(part) {
    row2.innerHTML = '';
    row3.innerHTML = '';
    Object.entries(nav[part].elements).forEach(([name, node]) => {
      row2.appendChild(button(name, () => {
        markActive(row2, name);
        flyTo(node, true);
        showDetails(part, name);
      }));
    });
    markActive(row1, part);
    flyTo(nav[part], true);
  }
  Object.keys(nav).forEach((part) => {
    row1.appendChild(button(part, () => showElements(part)));
  });
  function resetUI() {
    row2.innerHTML = '';
    row3.innerHTML = '';
    [...row1.children].forEach((b) => b.classList.remove('active'));
    setHome();
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') resetUI();
  });

  function step(now) {
    if (!fly) return false;
    const k = Math.min(1, (now - fly.start) / fly.dur);
    const e = easeInOut(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    camera.lookAt(controls.target);
    if (k >= 1) {
      fly = null;
      controls.enabled = true;
    }
    return true;
  }
  function isAtHome() {
    return !fly && row2.children.length === 0;
  }

  return { nav, homeView, flyTo, setHome, resetUI, step, isAtHome };
}
