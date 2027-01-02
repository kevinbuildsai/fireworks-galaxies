/**
 * 递归释放 Three.js 对象树的几何体、材质与贴图，避免热重载/卸载时泄漏。
 */
const TEXTURE_KEYS = ['map', 'alphaMap', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'envMap'];

export function disposeObject(root) {
  if (!root) return;
  const textures = new Set();
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of list) {
      if (!mat) continue;
      materials.add(mat);
      for (const key of TEXTURE_KEYS) {
        if (mat[key]) textures.add(mat[key]);
      }
    }
  });
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}
