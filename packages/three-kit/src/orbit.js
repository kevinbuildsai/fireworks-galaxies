/**
 * 零依赖轨道相机控制器：拖拽旋转 / 滚轮缩放 / 右键平移 / 点击拾取。
 * 可复用于任意 Three.js 场景，返回 { update, dispose }。
 */
export function createOrbitController({ THREE, domElement, camera, config, onPick }) {
  const cam = config.camera;
  let camAng = 0;
  let camPitch = cam.pitch;
  let camDist = cam.distance;
  let tgx = cam.target[0];
  let tgy = cam.target[1];

  let dragging = false;
  let rmb = false;
  let px = 0, py = 0, downX = 0, downY = 0;

  const target = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  const onContextMenu = (e) => e.preventDefault();
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    dragging = true;
    px = downX = e.clientX;
    py = downY = e.clientY;
    rmb = e.button === 2;
  };
  const onPointerUp = (e) => {
    if (!dragging) return;
    const isClick = !rmb && Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && onPick;
    dragging = false;
    if (!isClick) return;
    const rect = domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    onPick(raycaster);
  };
  const onPointerCancel = () => { dragging = false; };
  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - px;
    const dy = e.clientY - py;
    px = e.clientX;
    py = e.clientY;
    if (rmb) {
      tgx += dx * 0.01;
      tgy = Math.max(1, Math.min(6, tgy - dy * 0.01));
    } else {
      camAng -= dx * 0.005;
      camPitch = Math.max(cam.minPitch, Math.min(cam.maxPitch, camPitch + dy * 0.005));
    }
  };
  const onWheel = (e) => {
    camDist = Math.max(cam.minDistance, Math.min(cam.maxDistance, camDist + e.deltaY * 0.01));
  };

  domElement.addEventListener('contextmenu', onContextMenu);
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('pointermove', onPointerMove);

  return {
    get cameraAngle() { return camAng; },
    update(dt, autoSpin) {
      if (autoSpin) camAng += cam.spinSpeed * Math.min(dt * 60, 2);
      const cx = Math.sin(camAng) * Math.cos(camPitch) * camDist + tgx;
      const cz = Math.cos(camAng) * Math.cos(camPitch) * camDist;
      const cy = Math.sin(camPitch) * camDist + cam.eyeHeight;
      target.set(cx, cy, cz);
      camera.position.lerp(target, 0.1);
      camera.lookAt(tgx, tgy, 0);
    },
    dispose() {
      domElement.removeEventListener('contextmenu', onContextMenu);
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('pointermove', onPointerMove);
    },
  };
}
