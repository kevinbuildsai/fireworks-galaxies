/**
 * Render loop shared by the diorama scenes: advances navigation or orbit
 * controls, keeps the camera above the ground, runs per-scene frame hooks,
 * blends the mode transition and renders. Resize recentres the home view.
 */
export function startRenderLoop({ renderer, scene, camera, controls, navigation, mode, cameraFloorY, targetFloorY, onFrame }) {
  function animate(now) {
    requestAnimationFrame(animate);
    if (!navigation.step(now)) controls.update();
    // camera never goes under the ground or dips below the water/ice surface
    if (camera.position.y < cameraFloorY) camera.position.y = cameraFloorY;
    if (controls.target.y < targetFloorY) controls.target.y = targetFloorY;
    if (onFrame) onFrame(now);
    if (mode) mode.update(now);
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (navigation.isAtHome()) {
      const view = navigation.homeView();
      camera.position.copy(view.p);
      controls.target.copy(view.t);
      camera.lookAt(view.t);
    }
  });

  const initial = navigation.homeView();
  camera.position.copy(initial.p);
  controls.target.copy(initial.t);
  camera.lookAt(initial.t);
  requestAnimationFrame(animate);
}
